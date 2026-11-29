# Academic demonstration guide

Use [local setup](setup.md) to start the frontend. Start the backend only where the existing labs are available. Enter the workspace from the launch screen. Use the sidebar destinations below; the views are selected in application state.

| Step | Workspace | Demonstrate and explain |
|---|---|---|
| 1 | Command Center | Open the source/freshness details. Select a topology resource to inspect its evidence. Open the Findings Explorer, filter a finding and inspect its drawer. Findings and risk scores are fixtures; triage is session-only. |
| 2 | Identity & Access | Inspect the integration Pods, their dedicated accounts, SPIRE controllers and registration. Read the verifier check and compare it with a [historical SVID result](../evidence/spire/x509-svid-verification-final.excerpt.log). Registration alone gives no current certificate validity. |
| 3 | Policies & Workloads | Inspect the three constraints, their actions, match scope and webhook posture. Open the collapsed historical/demonstration section and identify the simulated entries. For an actual denial, show the [saved webhook transcript](../evidence/gatekeeper/first-admission-test.excerpt.log). |
| 4 | Trust Architecture | Inspect the server selector, authorized client labels, TCP 8080 allowance, workload STRICT mode and the sidecar inventory. Compare these observations with the [historical plaintext reset](../evidence/istio/strict-mtls-connectivity-final.log). |
| 5 | Supply Chain Integrity | Inspect the vulnerable and clean scan records, image names and saved Cosign digest. Expand the teaching sequence to explain the proposed pipeline. The workspace reads repository files. |
| 6 | Security Verification | Select a check and show status, source, observed time, reason and evidence. Explain UNKNOWN and FAIL using the [check definitions](verification.md). Compare the displayed collection time with the [November 24 snapshot](../evidence/verification/security-verification.json). Re-verify starts a read-only observation. |
| 7 | Integrations | Inspect reachability and node readiness for both local contexts. Distinguish the disconnected cloud environments from the existing Kubernetes labs. |

**Recovery during a demo.** Pause rapid navigation. Keep a retained observation labeled last-known and read its timestamp aloud. After pending reads settle, check the API listener, Vite proxy target and each context's node read from [setup](setup.md). Refresh once. If a source remains unavailable, show the dated evidence file and identify it as historical. Admission experiments, policy changes and cluster restarts are unnecessary for this sequence.
