# Dashboard performance and workload resilience

Environment Hub displays a [saved extract](../evidence/dashboard-performance.json) from 17 December 2026. The numbers describe historical test sessions. They do not count connected users or change when the live cluster feed refreshes.

## Dashboard observations

| Concurrent sessions | Peak outstanding API requests | Usable responses | Successful visits | Observed API failures | Mean initial readiness |
|---:|---:|---:|---:|---:|---:|
| 1 | 5 | 12/12 | 7/7 | 0 | 3.277 s |
| 2 | 10 | 24/24 | 14/14 | 0 | 3.633 s |
| 3 | 15 | 36/36 | 21/21 | 0 | 4.299 s |

Across three runs, all **72 dashboard responses** were usable and all **42 workspace visits** succeeded. Six separate availability probes also succeeded and are excluded from those totals. The three-session run took about 1.02 seconds longer on average to reach initial readiness than the one-session run.

### How the measurements were collected

The lab ran revision `3d6b33a` on Windows using headless Chrome 159 at 1440 × 900, Vite 5.4.21 in development mode and React StrictMode. A Kali Linux VM hosted the observation API for two local Kind contexts. Browser profiles were isolated, caches cleared and external font requests blocked.

Each configuration ran once. The two- and three-session runs synchronized initial navigation. Each session visited the seven workspaces once, advancing after readiness and a 700 ms pause. A visit succeeded when the expected view appeared, its loading control resolved where applicable and the expected requests completed. Supply Chain Integrity displayed saved artifacts. Integrations reused the existing cluster observation.

- **Readiness** measures time from browser navigation until the Command Center reported all five sources as current. Collection began before the launch overlay closed. For each row, average the session values in `readinessMs`, divide by 1,000 and round to three decimal places.
- **Usability** required HTTP 200 and usable endpoint data, including the expected source, a collection timestamp and the required inventories or checks. Each session made 12 dashboard requests. Separate API-only experiments and availability probes are outside this count.
- **Concurrency** counts overlapping requests at the frontend proxy. In the three-session run all 15 upstream requests were outstanding together for about 105 ms. All 12 corresponding groups of three responses matched on collection timestamp and body hash, consistent with shared collection work. Collector counts and simultaneous server execution were not measured.

Three sessions was the highest tested configuration. One run per configuration on shared hardware cannot establish maximum capacity, sustained availability or resource overhead. The browser and proxy used monotonic timing because the guest and host clocks differed. Earlier HTTP 503 observations during aggressive navigation remain documented in [limitations](limitations.md).

## Protected workload assessment — incomplete

The operator reported that the authorized BusyBox client received HTTP 200 and the expected NGINX welcome page through the protected Service. A first instrumented attempt produced no recognizable HTTP output. A later attempt captured an HTTP 200 status line and 1,156 bytes before the seven-second watchdog terminated the client with exit 137. This was an instrumentation failure. The status line and byte count alone cannot establish a complete response or a valid timing sample.

The assessment produced no qualified workload throughput, latency or resilience result. The [earlier security enforcement records](../evidence/README.md) cover separate experiments, including an unexpected unauthorized success and a direct-Pod HTTP 503. Neither those experiments nor the authorized HTTP 200 establish enforcement under increasing traffic.

## Evidence integrity

The release includes only the compact dashboard extract. Its SHA-256 over the repository file with LF line endings is `8baf0bcda59be18810168c112078bcf4c5e424fa660b113fc00dd149c9ad1405`. Each row includes a UTC start time and the SHA-256 of its original private browser capture. These hashes were checked against the retained files before consolidation.

| Browser capture | SHA-256 |
|---|---|
| One session | `f9314165cebed05a49626f6d4a8a92afc891c2f37936a071c798855b9fa2e292` |
| Two sessions | `bff5bd477aaedb1877f7a09f7f3a4eae7d9f4c6690da27974b1a5c19d8e754b7` |
| Three sessions | `921e42f61a25208826836382b6b59a67807abfced2c27949e949fff1e9d148b5` |

The workload account uses operator-reported diagnostic output. The Kali diagnostic logs were unavailable for independent hashing. The browser hashes apply only to dashboard measurements.
