"""Serve the candidate on loopback with the verification suite's mocked kubectl."""
import argparse

from test_server_verification import VerificationTests, server


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=0)
    args = parser.parse_args()
    fixture = VerificationTests()
    fixture.setUp()
    try:
        with server.ObservationServer(("127.0.0.1", args.port), server.Handler) as api:
            print(f"Fixture API on http://127.0.0.1:{api.server_port}", flush=True)
            api.serve_forever()
    finally:
        fixture.doCleanups()
