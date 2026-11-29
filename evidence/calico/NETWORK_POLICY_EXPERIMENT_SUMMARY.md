# TrustMesh Phase 6.4 — Network Microsegmentation

## Environment

- Platform: KinD Kubernetes v1.37.0
- Cluster: trustmesh-network-lab
- CNI: Calico v3.33.0 installation
- Namespace: trustmesh-network-test
- Target: network-server
- Target port: TCP 8080
- Authorized client label: role=authorized
- Unauthorized client label: role=unauthorized

## Experiment 1 — Baseline

Policy: No NetworkPolicy applied.

- Authorized client: HTTP request succeeded, exit code 0
- Unauthorized client: HTTP request succeeded, exit code 0

Result: PASS

## Experiment 2 — Default Deny

Policy: trustmesh-default-deny-server

- Authorized client: request timed out, exit code 1
- Unauthorized client: request timed out, exit code 1
- Target nginx Pod remained Running

Result: PASS

## Experiment 3 — Selective Allow

Policies:
- trustmesh-default-deny-server
- trustmesh-allow-authorized-client

Allowed source selector: role=authorized
Allowed destination: app=network-server
Allowed port: TCP 8080

- Authorized client: HTTP request succeeded, exit code 0
- Unauthorized client: request timed out, exit code 1
- nginx access log recorded a new HTTP 200 for authorized client

Result: PASS

## Verified Security Property

Namespace-local, label-based ingress microsegmentation
for the selected nginx Pod on TCP port 8080.

## Limitations

- No cluster-wide network isolation claim
- No egress isolation demonstrated
- No mTLS demonstrated
- No cross-namespace traffic experiment
- No resistance to unauthorized Pod-label modification demonstrated
- Connection timeouts are supported by successful baseline and
  selective-allow controls, but no packet-level capture was performed

## Evidence

See the accompanying Kubernetes resource exports, nginx logs,
and connectivity test logs.
