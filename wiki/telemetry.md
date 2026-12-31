# Telemetry and the OpenTelemetry Demo

Ripple builds the service dependency graph from OpenTelemetry traffic. The live target repository is [Foundestra/opentelemetry-demo](https://github.com/Foundestra/opentelemetry-demo) (private, default branch `main`). README and JUMPSTART still describe forking `open-telemetry/opentelemetry-demo`.

## Source order

`RIPPLE_GRAPH_SOURCE=auto` (the default in `src/config.js`) tries:

1. **Prometheus** `PrometheusServiceGraphSource` — metrics `traces_service_graph_request_total` and `traces_service_graph_request_failed_total` (override with `RIPPLE_SERVICEGRAPH_*`). Lookback default 60 minutes. Protocol: `messaging_system` → kafka, `database` → sql, otherwise grpc.
2. **Jaeger** `JaegerDependencySource` — `GET {JAEGER_URL}/api/dependencies`. Protocol inferred from the child name (`kafka`, `valkey`/`redis`, else grpc). Error rate is null.
3. **Snapshot** `SnapshotSource` — `data/graph-snapshot.json`. Used for `npm run demo`. If auto falls back here, the graph is marked `stale`.

A specific source still falls back to the snapshot on failure. Mock Prometheus/Jaeger responses identify as `ripple-otel-mock`; Ripple then sets `mock: true`.

Default URLs: `PROMETHEUS_URL=http://localhost:9090`, `JAEGER_URL=http://localhost:8080/jaeger/ui`.

## Collector overlay

`deploy/otelcol-config-extras.yml` adds the Collector `servicegraph` connector and rewrites traces/metrics pipelines. The demo collector replaces arrays when merging, so the overlay repeats upstream exporters and appends `servicegraph`. README says the overlay was validated with `otelcol-contrib` v0.160.0; that validation was not re-run for this wiki.

On Foundestra/opentelemetry-demo `main`, `src/otel-collector/otelcol-config-extras.yml` is still the upstream empty customization stub (comment-only, no `servicegraph` connector). The Ripple overlay is **not committed** there. Operators copy `deploy/otelcol-config-extras.yml` over that path before `make start`. Other branches of the demo repo were not inspected.

## Failure experiments

`src/experiments/runner.js` flips a flagd flag, samples Prometheus before/during/after, restores the flag, and writes `data/runtime/experiments/<flag>.json` (git-ignored). Bundled samples live in `data/experiments/` with `origin: "sample"`. Runtime recordings override samples per flag.

An edge is judged by **propagation**: extra failed requests on the caller divided by extra failed calls to the callee. `HARD_PROPAGATION = 0.4`. The runner only emits a verdict when calls to the callee started failing. Experiments look at callers of the target and one extra hop.

Protocol defaults and owner overrides leave `failure_behavior: unknown`. Only a fresh recorded non-sample experiment in the configured `RIPPLE_ENVIRONMENT` validates behavior. Default environment is `unknown`, which blocks validation. See [Dependency evidence](dependency-evidence.md).

## Hosted demo

Cloud Run runs an OTel mock sidecar on localhost:9091 that speaks the same Prometheus and Jaeger APIs. Terraform defaults `prometheus_url` and `jaeger_url` to that sidecar. Pointing at real Managed Prometheus still needs an OAuth bearer token; `infra/README.md` records that the Prometheus adapter does not send one yet.

## Manual edges

Traces miss uninstrumented or idle dependencies. Catalog `manual_edges` can declare them, including `dependency_types`. Master accepts explicit declarations; it does not discover imports automatically.
