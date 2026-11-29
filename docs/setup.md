# Local setup

Run commands from the directory containing `package.json`. Use Node.js 22 LTS and npm with the checked-in lockfile. The API requires Python 3 (standard library), kubectl on PATH, and a readable kubeconfig on the API host. Keep kubeconfig and credentials outside the repository.

## Frontend only

```sh
npm ci
npm run dev
```

Open the address printed by Vite. The configured dev port is 3000. The dashboard can display demonstration findings and saved supply-chain artifacts while API-backed areas report unavailable data. To check a built bundle with the same proxy locally:

```sh
npm run build
npm run preview -- --host 127.0.0.1 --port 4173
```

## With existing laboratories

On the API host, confirm that both named contexts are accessible:

```sh
kubectl config get-contexts
kubectl --context kind-trustmesh-lab get nodes
kubectl --context kind-trustmesh-network-lab get nodes
python3 backend/server.py
```

The collector reads Nodes in both contexts. It also reads the three Gatekeeper constraint kinds, NetworkPolicies, PeerAuthentications, ClusterSPIFFEIDs, namespaces, Pods, ServiceAccounts and the named controller Deployments, DaemonSets and StatefulSet. Use an existing kubeconfig with permission for the required GET/list operations. There is no application login.

Keep the frontend running in a separate terminal. Windows PowerShell users can use `python backend/server.py` and `npm.cmd run dev`. The API always selects the two contexts explicitly; changing the current context does not select different labs in the dashboard.

| Process variable | Default | Use |
|---|---|---|
| `TRUSTMESH_BIND_HOST` | `127.0.0.1` | Python listener address |
| `TRUSTMESH_BIND_PORT` | `8766` | Python listener port |
| `TRUSTMESH_API_TARGET` | `http://127.0.0.1:8766` | HTTP upstream used by Vite dev and preview |

For separate hosts, bind the API to a private interface reachable from the frontend host and set the proxy target **before** starting Vite. Replace the example address 192.0.2.10 with the VM interface address. On the lab host:

```sh
TRUSTMESH_BIND_HOST=192.0.2.10 TRUSTMESH_BIND_PORT=8766 python3 backend/server.py
```

On the frontend host in PowerShell (replace the example lab address with yours):

```powershell
$env:TRUSTMESH_API_TARGET = 'http://192.0.2.10:8766'
npm.cmd run dev
```

The API serves unauthenticated HTTP. Prefer loopback where both processes share a host. Keep a remote listener on a trusted private network. For an offline regression run use the commands in the [root README](../README.md).

## Troubleshooting

- **Dashboard opens, live data unavailable.** Check the Python terminal, Vite target, route and collection time. From the API host, read `curl http://127.0.0.1:8766/api/cluster/status` with the default bind. Inspect both contexts with the read-only commands above.
- **Partial or UNKNOWN observations.** Confirm the API user's kubeconfig permits the relevant reads, including cluster-scoped constraints and ClusterSPIFFEIDs. A successful HTTP response can contain unavailable sub-observations.
- **503 or timeouts during navigation.** Let pending reads finish, then refresh one workspace. See [operating limits](limitations.md).
- **Dependency install fails.** Use the project lockfile with `npm ci`; registry access is required for uncached packages.

Starting TrustMesh reads **existing** laboratories. Installing controllers, applying manifests and running admission or connectivity experiments are separate operations. The [lab inventory](../k8s/labs/README.md) names the available inputs and the gaps in fresh-cluster reproduction.
