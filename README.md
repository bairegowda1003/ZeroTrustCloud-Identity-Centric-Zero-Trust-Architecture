# ZeroTrustCloud

**TrustMesh** · PRJ-34 · *Implementing and Automating Identity-Centric Zero-Trust Architecture for Cloud-Native Environments*

Which workloads can reach a service, which identities do they use, and what evidence shows that a control took effect? TrustMesh brings those questions into one dashboard for two local Kubernetes research laboratories. It reads workload bindings, admission rules and transport policies, evaluates 15 posture checks, and preserves the experiments that tested enforcement.

![TrustMesh Command Center showing the two laboratories, their security controls and source freshness](docs/images/command-center.png)

[Research objectives](#research-objectives) · [Architecture](#architecture) · [Workspaces](#workspaces) · [Getting started](#getting-started) · [API reference](#api-reference) · [Automated verification](#automated-verification) · [Experimental results](#experimental-results) · [Performance and resilience](#performance-and-resilience) · [Repository structure](#repository-structure) · [Testing](#testing) · [Limitations](#limitations) · [Documentation](#documentation) · [Academic context](#academic-context)

## Project overview

ZeroTrustCloud, presented as **TrustMesh**, is an MCA cybersecurity project focused on identity-centric Zero Trust security for cloud-native workloads. The prototype brings workload identity, Kubernetes admission policies, service-to-service network controls and security evidence into one dashboard. Its current demonstrated environment consists of two local Kubernetes research laboratories; AWS EKS and Azure AKS remain future deployment targets.

## Problem statement

Traditional perimeter-based security is not sufficient for dynamic Kubernetes environments. Pods are created and rescheduled, services communicate across changing network boundaries, and a workload's network location alone does not prove that it should be trusted. Weak workload identity, over-permissive access, unencrypted service communication, unsafe container images and configuration drift can create opportunities for unauthorized access and lateral movement.

TrustMesh addresses these concerns by examining workload identity and access, admission-policy enforcement, service communication controls and the evidence collected from the running laboratories. The current prototype reports observed configuration and historical experiment results separately so that planned capabilities are not presented as completed live integrations.

## Project objectives

- **Workload identity:** inspect Kubernetes ServiceAccount bindings and SPIRE workload registration evidence.
- **Policy enforcement:** evaluate OPA Gatekeeper constraints and inspect admission-webhook status.
- **Service communication security:** examine Calico ingress controls and Istio mutual TLS configuration for selected workloads.
- **Continuous verification:** expose timestamped, evidence-backed checks through read-only API endpoints.
- **Supply-chain evidence:** inspect saved Trivy and Cosign artifacts while clearly identifying the limits of historical records.
- **Security visibility:** bring the observations, findings and experiment evidence together in the TrustMesh dashboard.
- **Experimental evaluation:** document controlled admission, connectivity, transport and identity tests, including anomalies and limitations.


## Research objectives

A network perimeter says little about the identity of a newly scheduled Pod, the policy that admitted its Deployment or the credentials a client presents to a service. TrustMesh investigates these questions at three points in a workload's lifecycle: admission, service communication and observation after deployment.

| Research area | Implemented capability and scope |
|---|---|
| Perimeterless security | Calico isolates ingress to a selected server. Istio requires mTLS for that workload. Controlled clients exercised both layers. |
| Workload identity and access | Dedicated Kubernetes ServiceAccounts bind Pods to roles. SPIRE registers a verifier workload, and historical X.509 SVID records identify its SPIFFE URI. |
| Policy-as-code | Three OPA Gatekeeper constraints check dedicated accounts, container security and workload hardening on selected Deployments. Server-side dry runs exercised the admission webhook. |
| Software supply-chain integrity | Partial. Two saved Trivy reports and a Cosign record support inspection and digest comparison. Live scanning and signature admission remain outside the prototype. |
| Automated verification and visibility | Five read-only API routes expose current lab observations, including 15 configuration and readiness checks. The dashboard displays source, status and collection time. |

## Architecture

```mermaid
flowchart LR
    subgraph front[Frontend host - Windows in the split setup]
        browser[Browser] --> ui[React and TypeScript frontend]
        ui --> proxy[Vite API proxy]
        artifacts[Saved Trivy and Cosign JSON] --> ui
    end
    subgraph lab[Laboratory host - Linux VM in the split setup]
        api[Python read-only API] --> kubectl[kubectl get]
        kubectl --> policy["kind-trustmesh-lab: Gatekeeper"]
        kubectl --> network["kind-trustmesh-network-lab: Calico, Istio and SPIRE"]
    end
    proxy --> api
    records[Historical experiments and API snapshot] --> review[Offline evidence review]
```

The API explicitly selects each Kind context. Gatekeeper handles admission in the policy lab. In the network lab, Calico evaluates ingress selectors, Istio supplies mesh certificates through its own CA, and SPIRE supplies the verifier's workload identity through the Workload API. The frontend reads their state through the proxy. Both frontend and API can also run on one host. [Architecture and request lifecycle](docs/architecture.md)

| Purpose | Technology |
|---|---|
| Dashboard and development proxy | React 18, TypeScript, Lucide React, Vite |
| Observation | Python 3 standard library, kubectl, Kubernetes API |
| Laboratories and controls | Kind, Kubernetes ServiceAccounts, OPA Gatekeeper, Calico, Istio, SPIRE |
| Historical artifacts | SPIFFE X.509 verifier in Go, Trivy JSON reports, Cosign signature record |

## Workspaces

The Command Center preview above shows the relationships between the labs and their controls. Source details expose collection time and freshness. The Findings Explorer uses demonstration records with session-local triage. All screenshots capture the application as it appeared in November 2026.

| Security Verification | Identity & Access |
|---|---|
| ![Verification grid with checks grouped by control](docs/images/security-verification.png) | ![Workload Identity view with Pods grouped by ServiceAccount](docs/images/identity.png) |
| Select a check to inspect its source, observed time, reason and evidence. | Inspect Pod bindings, SPIRE controller readiness and verifier registration. |

| Policies & Workloads | Trust Architecture |
|---|---|
| ![Policy Enforcement Studio showing admission constraints](docs/images/policies.png) | ![Workload boundary with Calico ingress and Istio mTLS](docs/images/trust-architecture.png) |
| Inspect each constraint's action, match scope and reported webhook state. | Follow the selected server, authorized client labels, allowed port and sidecar posture. |

<details>
<summary>Supply Chain Integrity and Integrations (Environment Hub)</summary>

| Supply Chain Integrity | Integrations |
|---|---|
| ![Supply Chain Integrity showing the vulnerable image record](docs/images/supply-chain.png) | ![Environment Hub showing both local Kind contexts](docs/images/environment-hub.png) |
| Explore the saved artifacts, image names and digests. The pipeline walkthrough is a teaching example. | Check reachability and node readiness, review historical dashboard performance and identify future cloud integrations. |

</details>

## Getting started

### Frontend only

Install Node.js 22 and npm. From a shell with Git available:

```sh
git clone https://github.com/HithaishiSP2004/ZeroTrustCloud-A-Zero-Trust-Architecture-Framework.git
cd ZeroTrustCloud-A-Zero-Trust-Architecture-Framework
npm ci
npm run dev
```

Open the address Vite prints (default port `3000`) and enter TrustMesh. All seven workspaces support navigation. Demo findings and saved supply-chain records work locally. Live panels report unavailable sources until the backend can read the labs. On Windows, use `npm.cmd` if PowerShell restricts the `npm` script.

### Connect existing laboratories on the same machine

The API host needs Python 3, `kubectl` on PATH and a readable kubeconfig with GET/list access to the lab resources. The expected Gatekeeper, Calico, Istio, SPIRE and integration workloads must already exist. Starting the dashboard does not create them. Check the two fixed contexts in a second terminal:

```sh
kubectl --context kind-trustmesh-lab get nodes
kubectl --context kind-trustmesh-network-lab get nodes
```

From the repository root on Linux run `python3 backend/server.py`. On Windows run `python backend/server.py`. Leave Vite running in the first terminal. The default proxy and listener both use loopback.

### Windows frontend and Linux VM backend

On Linux, replace the example address `192.0.2.10` with the VM's actual private interface address. Run from the repository root:

```sh
TRUSTMESH_BIND_HOST=192.0.2.10 python3 backend/server.py
```

On Windows, use the same reachable VM address and start Vite from PowerShell:

```powershell
$env:TRUSTMESH_API_TARGET = 'http://192.0.2.10:8766'
npm.cmd run dev
```

| Variable | Process | Default |
|---|---|---|
| `TRUSTMESH_BIND_HOST` | Python listener address | `127.0.0.1` |
| `TRUSTMESH_BIND_PORT` | Python listener port | `8766` |
| `TRUSTMESH_API_TARGET` | Vite proxy upstream | `http://127.0.0.1:8766` |

The API serves unauthenticated HTTP. Keep a split-host listener on a trusted private network. For required permissions, installation order and missing original installation inputs, see the [setup guide](docs/setup.md) and [laboratory inventory](k8s/labs/README.md).

### Build and preview

```sh
npm run build
npm run preview -- --host 127.0.0.1 --port 4173
```

Open `http://127.0.0.1:4173`. Preview supports the configured API proxy. Serving `dist/` with a separate static server requires a same-origin `/api` reverse proxy for connected operation.

## API reference

| GET endpoint | Observation |
|---|---|
| `/api/cluster/status` | Context reachability, node readiness and integration Pod summary |
| `/api/identity/workloads` | Pods, ServiceAccounts, SPIRE controllers and ClusterSPIFFEID registration |
| `/api/policies/gatekeeper` | Constraint inventory, scope, actions and webhook status |
| `/api/security/network` | NetworkPolicies, PeerAuthentication, workloads and sidecar status |
| `/api/security/verification` | Timestamped evaluation of 15 conditions with reasons and evidence |

Each route collects observations through read-only Kubernetes requests. Refreshing a workspace does not submit a workload, alter a policy or generate test traffic.

## Automated verification

**PASS** means the observed fields met the check's condition. **FAIL** means the collector found a contradiction or confirmed a required object was absent. **UNKNOWN** means the evidence was insufficient, for example because a read failed or a required status field was missing.

| Checks | Conditions evaluated |
|---|---|
| 1–2 · Kubernetes | Node readiness in the policy context and independently in the network context |
| 3–6 · Gatekeeper | Expected constraints present, deny actions, Deployment scope, reported webhook enforcement |
| 7–8 · Calico | Default-deny ingress for the selected server, precise authorized-client allowance on TCP 8080 |
| 9–11 · Istio | Control-plane readiness, workload-specific STRICT policy, expected sidecar presence and readiness |
| 12–13 · SPIRE | Server/agent/CSI readiness, verifier registration selectors and registration statistics |
| 14–15 · Workloads | Dedicated accounts present, expected Pod lifecycle and ServiceAccount bindings |

Use these checks to answer what was configured at collection time. Use the admission, connectivity and verifier transcripts below for observed enforcement outcomes. [Check IDs and decision rules](docs/verification.md)

## Experimental results

| Historical experiment | Recorded outcome |
|---|---|
| Gatekeeper admission | Dedicated-account, container-security and hardening violations triggered webhook denials. Compliant server-side dry runs were admitted. Kubernetes itself rejected the first contradictory privileged fixture before admission policy could be evaluated. A corrected fixture then triggered Gatekeeper. |
| Calico ingress | Both clients connected at baseline. Both timed out under default deny. With selective allowance, the authorized client connected and the unauthorized client timed out. |
| Istio transport | The mesh client connected to the selected STRICT server. The plaintext client received a reset. The integrated plaintext control later succeeded under PERMISSIVE and failed again after STRICT was restored. |
| SPIFFE identity | Standalone and integrated verifiers reported the expected SPIFFE URI and URI SAN within their recorded X.509 SVID validity windows on November 16 and 17. Those certificates have expired. |
| Integrated controls | In the final record the authorized client succeeded, the unauthorized client timed out, plaintext reset and the verifier succeeded. An earlier STRICT run allowed the unauthorized client. Another diagnostic returned HTTP 503 on the authorized direct-Pod path. The causes remain unresolved. |
| Supply chain | The vulnerable report identifies `trustmesh/mysql-proxy:cache` and CVE-2024-21508 in mysql2 3.9.2. The separate v1.2 order-api report lists zero package-lock vulnerabilities. Its digest matches the saved Cosign record. The reports describe different images. |
| Automated posture | At `2026-11-24T11:12:39.047710+00:00` the saved API response recorded 15 PASS results. It documents readiness and configuration at that instant. |

The evidence inventory links the original public records, explains excerpt boundaries and lists SHA-256 hashes. [Experiments, timestamps and provenance](evidence/README.md)

## Performance and resilience

**Environment Hub → Performance & Resilience** shows measurements from 17 December 2026. Each isolated Chrome session visited all seven workspaces once. Mean time from navigation to the Command Center reporting all five sources was **3.277 s**, **3.633 s** and **4.299 s** with one, two and three sessions respectively.

Across those runs, **72/72 dashboard API responses were usable**, **42/42 workspace visits succeeded** and **zero dashboard API failures** were observed. The three-session run peaked at **15 outstanding API requests**. Three was the highest session count tested. Maximum capacity remains unknown.

The authorized workload client received HTTP 200 from the protected NGINX Service. Client termination errors interrupted the resilience assessment, leaving workload performance under increasing traffic unmeasured.

[Methodology and limitations](docs/performance.md) · [Dashboard measurements and raw SHA-256 hashes](evidence/dashboard-performance.json)

## Repository structure

```text
backend/server.py       Read-only observation API and verification logic
docs/                   Technical guides and application screenshots
evidence/               Admission, ingress, transport, identity and verification records
k8s/labs/               Reconciled policy and network/identity laboratory inputs
k8s/policies/tests/     Historical policy fixtures and runner referenced by the UI
k8s/supply-chain/       Saved Trivy and Cosign artifacts imported by the dashboard
public/                 Runtime brand, cloud and launch assets
src/                    React workspaces, data clients, types and styles
tests/                  Node/Python regressions and optional browser harnesses
package-lock.json       Locked npm dependency tree
vite.config.ts          Frontend build and API proxy configuration
```

## Testing

```sh
npm run build
node --test "tests/*.test.cjs"
python -B -m unittest discover -s tests
git diff --check
```

Release validation on November 29, 2026 passed the production build, all 90 Node tests and all 22 Python tests in an isolated copy installed with `npm ci`. On Linux use `python3` where required. These suites exercise software behavior with fixtures, including observation sharing, proxy handling, response interpretation and verification decisions. For enforcement results use the dated experiment records.

## Limitations

TrustMesh observes two local Kind labs. Multi-cloud deployment, production authentication and a comprehensive security-overhead benchmark remain outside the demonstrated scope. STRICT mTLS selects the integration server. SPIRE registration alone cannot establish current SVID validity. Supply-chain evidence is historical and a complete live CI/CD enforcement pipeline remains unimplemented.

Original Kind inputs, installation overrides and the verifier image recipe are incomplete. Fresh-cluster reproduction remains untested. Aggressive navigation previously produced HTTP 503 responses on the network and verification routes. Check collection timestamps when a workspace retains an earlier observation. [Detailed limitations](docs/limitations.md)

## Documentation

| Guide | Use it to |
|---|---|
| [Architecture](docs/architecture.md) | Trace a refresh from the browser to the selected context |
| [Setup](docs/setup.md) | Configure the proxy, permissions and listener |
| [Verification](docs/verification.md) | Interpret each check and its evidence |
| [Performance and resilience](docs/performance.md) | Review dashboard timings, evidence hashes and the incomplete workload assessment |
| [Laboratory configurations](k8s/labs/README.md) | Inspect provenance, installation dependencies and reproduction gaps |
| [Historical evidence](evidence/README.md) | Inspect experiment transcripts, anomalies and artifact hashes |
| [Limitations](docs/limitations.md) | Understand the boundaries of the results |
| [Academic demonstration](docs/demo-guide.md) | Walk through the seven workspaces and explain the evidence |

## Academic context

PRJ-34 · Master of Computer Applications, final year, semester III · Department of SOE · Academic year 2025/2026.

**Contributors:** [Hithaishi S P](https://github.com/HithaishiSP2004) (project lead), [Baire Gowda](https://github.com/bairegowda1003) and [Sanjay](https://github.com/sanju722002).

**Licensing:** This repository currently contains no project software license.
