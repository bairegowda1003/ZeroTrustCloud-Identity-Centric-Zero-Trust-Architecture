"""Loopback admission tests and deterministic overlapping collection tests."""
import http.client
import json
import unittest
from concurrent.futures import Future, ThreadPoolExecutor
from threading import Barrier, Event, Thread
from unittest.mock import Mock, patch

from backend import server


class ObservationTests(unittest.TestCase):
    def test_overlapping_result_and_failure_release_followers(self):
        for failure in (False, True):
            with self.subTest(failure=failure):
                flights = server.InFlightCollections()
                started, joined = Event(), Event()
                observation = (200, {"collectedAt": "first"})

                class TrackedFuture(Future):
                    def result(self, timeout=None):
                        joined.set()
                        return super().result(timeout=5)

                def collect():
                    started.set()
                    self.assertTrue(joined.wait(5))
                    if failure:
                        raise ValueError("collector failure")
                    return observation

                with patch.object(server, "Future", TrackedFuture), ThreadPoolExecutor(2) as pool:
                    leader = pool.submit(flights.collect, "/one", collect)
                    self.assertTrue(started.wait(5))
                    follower = pool.submit(flights.collect, "/one", self.fail)
                    for task in (leader, follower):
                        if failure:
                            with self.assertRaisesRegex(ValueError, "collector failure"):
                                task.result(5)
                        else:
                            self.assertIs(task.result(5), observation)
                self.assertFalse(flights.active)
                self.assertEqual(flights.collect("/one", lambda: "new"), "new")

    def test_five_independent_collectors_and_bounded_admission(self):
        routes = {
            "/api/cluster/status": "cluster_observation",
            "/api/identity/workloads": "identity_workloads",
            "/api/policies/gatekeeper": "gatekeeper_policies",
            "/api/security/network": "network_security",
            "/api/security/verification": "automated_verification",
        }
        api = server.ObservationServer(("127.0.0.1", 0), server.Handler)
        self.addCleanup(api.server_close)
        thread = Thread(target=api.serve_forever, daemon=True)
        thread.start()
        self.addCleanup(thread.join, 5)
        self.addCleanup(api.shutdown)
        release = Event()
        started = Barrier(len(routes) + 1, timeout=8)
        duplicates = api.max_handlers - len(routes)
        joined = Barrier(duplicates + 1, timeout=8)

        class TrackedFuture(Future):
            def result(self, timeout=None):
                joined.wait()
                return super().result(timeout=8)

        def collect():
            started.wait()
            if not release.wait(8):
                raise TimeoutError("test collector was not released")
            return 200, {"collectedAt": "shared"}

        def get(path):
            connection = http.client.HTTPConnection(*api.server_address, timeout=12)
            try:
                connection.request("GET", path)
                response = connection.getresponse()
                return response.status, response.read()
            finally:
                connection.close()

        collectors = [self.enterContext(patch.object(server, name, side_effect=collect))
                      for name in routes.values()]
        path = next(iter(routes))
        with patch.object(server, "Future", TrackedFuture), ThreadPoolExecutor(api.max_handlers) as pool:
            try:
                calls = [pool.submit(get, route) for route in routes]
                started.wait()
                calls.extend(pool.submit(get, path) for _ in range(duplicates))
                joined.wait()
                self.assertEqual(get(path), (503, b""))
                self.assertEqual(len(api.collections.active), 5)
            finally:
                release.set()
            for call in calls:
                status, body = call.result(8)
                self.assertEqual((status, json.loads(body)), (200, {"collectedAt": "shared"}))
        self.assertFalse(api.collections.active)
        for collector in collectors:
            collector.assert_called_once_with()
        collectors[0].side_effect = None
        collectors[0].return_value = (200, {"collectedAt": "new"})
        self.assertEqual(json.loads(get(path)[1]), {"collectedAt": "new"})

    def test_disconnect_is_handled_only_during_response_output(self):
        for operation, error in (("end_headers", ConnectionResetError), ("wfile.write", BrokenPipeError)):
            handler = Mock()
            handler.server.collections.collect.return_value = (200, {})
            handler.configure_mock(**{operation + ".side_effect": error()})
            server.Handler.do_GET(handler)
            self.assertIs(handler.close_connection, True)
            handler.server.collections.collect.side_effect = error("collector failed")
            with self.assertRaisesRegex(error, "collector failed"):
                server.Handler.do_GET(handler)
