# Architecture

[App.tsx](../src/App.tsx) switches between seven React workspaces and owns the launch, theme, navigation and session-local finding state. TypeScript clients validate the observation responses. The browser sends same-origin GETs to Vite; the development server and preview proxy forward `/api` to the configured Python process. A separately served static build needs a same-origin reverse proxy for connected operation.

[The backend](../backend/server.py) calls kubectl with explicit contexts and JSON output. The policy context, `kind-trustmesh-lab`, holds the three Gatekeeper constraints. The separate `kind-trustmesh-network-lab` context supplies Calico ingress policies, Istio PeerAuthentication and Pod sidecar status, SPIRE components and ClusterSPIFFEID registration. Integration workloads run in `trustmesh-integration-test`. Istio handles mesh transport identity and encryption with its own CA. SPIRE issues the verifier's workload identity through the Workload API. Their evidence addresses different security properties.

## What happens on refresh

A backend process admits up to 16 HTTP handlers. Concurrent reads of the same route share one in-flight collection and its timestamp. Different routes can collect concurrently, with at most five direct kubectl children, one per route. Within a route kubectl calls are serial (8-second Kubernetes request timeout, 12-second subprocess timeout). Verification reuses raw reads within its own request. After a collection settles, the next backend request starts a new one. Excess handlers can receive HTTP 503.

The frontend also shares pending requests to the same source and detaches subscribers on navigation. [Observation state](../src/hooks/useCommandSources.ts) keeps the last successful snapshot during a refresh or subsequent failure. Loading without a previous response, stale/last-known data and an unavailable source have distinct UI states. Age, failed refreshes and request deadlines affect individual sources. Use the displayed collection timestamp when citing a result.

## Evidence sources

| Source | What it can establish |
|---|---|
| Current API response | Resource fields visible to kubectl in the selected lab at collection time |
| Automated verification response | Evaluation of collected configuration and readiness against 15 expected conditions |
| Historical evidence | Recorded admission decisions, client exit codes, verifier outputs and a dated API snapshot |
| Saved supply-chain JSON | The contents of two Trivy records and a Cosign record, including recorded digest strings |
| Demonstration fixtures | Findings, session triage and teaching examples used to demonstrate the interface |

The topology visualizes relationships. Neither its edges nor a posture check are packet captures. For original records and their scope see the [evidence index](../evidence/README.md).
