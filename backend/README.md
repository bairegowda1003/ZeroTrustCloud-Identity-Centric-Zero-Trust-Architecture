# TrustMesh read-only API

Run `python3 backend/server.py` on the host with access to the two existing Kind contexts. The Python collector uses the standard library and kubectl. See [setup](../docs/setup.md) for prerequisites, environment variables, remote proxy configuration and troubleshooting, and [verification](../docs/verification.md) for the checks.

The server's five fixed GET routes use bounded handler admission and share concurrent observations per route. [Architecture and freshness](../docs/architecture.md)

The local regression fixture in [tests/serve_observation_fixture.py](../tests/serve_observation_fixture.py) serves synthetic subprocess responses for software tests. Historical experiment evidence is indexed [separately](../evidence/README.md).
