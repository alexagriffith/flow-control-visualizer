# Operational dashboard example

Local preview: `http://127.0.0.1:8919/?example=1#progress`.
Run `npm run dev -- --port 8919 --strictPort` first.

The Example badge applies to every value and configuration on this page.
Fixtures are illustrative, not historical measurements or recommended limits.
Example mode makes no progress API calls and runs no traffic or cluster commands.

## Reading order

- Intended use: observe an active benchmark. The preview title is Benchmark
  dashboard; saved export polling alone does not implement real-time monitoring.
- Resources: Serving, Routing, Objectives, Runner. One serving row per workload;
  expand for pods within a fixed-height scroll area. Readiness and restart counts
  describe the example snapshot.
- No overview latency or queue charts. Client results belong to completed repeats.
- Traffic: a synthetic partial series for the running example repeat. The shared
  chart renders exported starts in real mode; no live heartbeat is implied.
- Test plan: status and repeat counts. Rates belong in Config, not repeated in the list.
- View: Traffic, Objectives, Plugins, Repeats. Repeat count opens Repeats directly.

## Harness mapping and remaining integration

Checked against `rh-aiservices-bu/inference-benchmark-harness` at
local checkout `fd15767e8420e8e1cfa4a505de7360ac0cc5b067`:
`bench/runner.py`, `bench/evidence.py`, `bench/kubernetes.py`, `bench/routing.py`.

| View | Source | Integration status |
| --- | --- | --- |
| Plan and repeat progress | expanded config.json and state.json | Existing saved-artifact adapter |
| Repeat / attempt detail | next_repeat and matching attempt directories | Integrated checkpoint identity and attempt list; not a heartbeat |
| Rate/concurrency mode | streams' load.rates or load.concurrency | Existing safe projection; new table is example-only |
| Client in-flight cap | load.max_concurrency | Distinct from the router detector's maxConcurrency |
| Objective mapping | endpoint.headers; optional kubernetes.routing.objectives | Not inferred from stream name; needs safe explicit projection |
| Plugin config | observed serving-profile artifact | Needs allowlisted adapter; never dump arbitrary config/headers |
| Repeat statistics | each attempt's AIPerf export, including errors | Needs adapter, preserving partial vs final and attempts vs repeats |
| Resource checks | optional kubernetes preflight/postflight | Snapshot adapter needed; not a continuous watcher |
| Pod details | raw Kubernetes observation plus pod/container identity | Ready/state require explicit projection; observed_pods is not ready_pods |

The runner disables GPU telemetry and server metrics unless metric producers are
configured. Attempt summaries are written after execution, not every ten seconds.
Mixed-run full-attempt statistics and shared-window statistics are different
populations. Do not merge them. Running repeats have no fabricated result values.

## Resource scope and diagnostics

Only show resources explicitly associated with the tested pool/deployments.
Multiple model deployments remain separate rows; replicas expand under their
own deployment. Objective names come from configuration, not a fixed tier list.
The runner may be local; never assume it has a Kubernetes pod.

Events/logs are not collected or served by this release. A future integration
should be opt-in, read-only and on-demand, scoped to a selected pod/container.
Bound lines/bytes and request timeouts; surface permission failures; never store
or publish raw logs by default. Logs can contain prompts, credentials and user data.
No background tail, cluster-wide log fan-out or new Kubernetes access is added.

No data must display as unavailable, never as zero or ready. Keep all views scoped
to the tested deployments/pool. Client config alone does not prove resolved priority.
Keep settings keyed by their source group; do not conflate traffic generation,
InferenceObjective priority, latency goals, detector limits or routing plugins.

Technology remains React/TypeScript, CSS, and the existing read-only Vite API.
No charting dependency, Kubernetes credentials or production data added.
Review the example before extending the real-data adapter.
