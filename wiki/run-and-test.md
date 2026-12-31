# How to run and test

Requires Node.js 20 or newer. Offline demo needs no keys.

## npm scripts

From `package.json`:

| Script | Command | Purpose |
|---|---|---|
| `start` | `node src/server.js` | Server using `.env` / environment (`RIPPLE_GRAPH_SOURCE` defaults to `auto`) |
| `dev` | `node --watch src/server.js` | Same, with file watch |
| `demo` | `RIPPLE_GRAPH_SOURCE=seeded node src/server.js` | Offline dashboard on seeded snapshot, catalog, tickets, incidents |
| `demo:full` | `node scripts/full-demo.js` | Starts the OTel mock, records `paymentFailure` and `adFailure` unless already present, then starts Ripple with 5s graph refresh |
| `mock:otel` | `node src/mock/otelMock.js` | Mock Prometheus/Jaeger/flagd APIs on port 9091 |
| `analyze` | `node src/cli.js analyze` | CLI analysis |
| `experiment` | `node src/cli.js experiment` | flagd failure-injection experiment |
| `webhook:replay` | `node scripts/replay-webhook.js` | Deliver a real PR to local Ripple as a webhook |
| `test` | `node --test test/*.test.js` | Unit and integration tests |

CLI extras not in npm scripts: `node src/cli.js analyze --all`, `--fixture pr1|pr2|pr3`, `--patch file.patch`, `node src/cli.js graph`, `node src/cli.js graph snapshot`.

Default listen port is 4000 (`PORT`). Cloud Run sets `PORT` to the container port 8080.

## Demo modes

1. **Offline:** `npm install && npm run demo` → http://localhost:4000
2. **Laptop full demo:** `npm run demo:full` uses the mock. Mock output is labelled mock.
3. **Real GitHub:** token or App credentials, webhook to `/webhook/github`. `scripts/create-demo-prs.sh` pushes the three fixture branches.
4. **Real OpenTelemetry Demo:** copy `deploy/otelcol-config-extras.yml` into the demo collector extras file, `make start`, then `npm start`. See [Telemetry](telemetry.md).

Longer walkthroughs: `docs/JUMPSTART.md`, `docs/DEMO.md`, `infra/README.md`. Config keys: `.env.example`. Nothing is required for the offline demo.

## Docker Compose

`docker-compose.yml` builds Ripple, starts Postgres 16, sets `RIPPLE_GRAPH_STORE=postgres`, and joins the external Docker network `opentelemetry-demo`. Start the demo first. Without the demo, Ripple falls back to the seeded snapshot. Compose points Prometheus at `http://prometheus:9090` and Jaeger at `http://jaeger:16686/jaeger/ui`.

Postgres parity test: `RIPPLE_TEST_DATABASE_URL=postgres://... npm test`.

## Tests (verified 2026-12-31 on master)

`npm test` on this checkout: **45 tests, 44 passed, 1 skipped** (the Postgres test skips without `RIPPLE_TEST_DATABASE_URL`). Files: `test/core.test.js` (11), `test/dependency-evidence.test.js` (15), `test/server.test.js` (4), `test/live-sources.test.js` (4), `test/deploy.test.js` (4), `test/postgres.test.js` (1).

README says 20 tests (1 needs Postgres). `docs/JUMPSTART.md` says `# pass 19` and `# skipped 1`. Both counts are stale.

## CI

There is no dedicated `ci.yml`.

`.github/workflows/deploy.yml` runs on `push` (ignores `docs/**`, `infra/**`, `**.md`) and `workflow_dispatch`:

- Job `test`: Node 22, `npm ci`, `npm test`. Postgres URL is unset, so the Postgres test skips.
- Job `deploy`: only when `vars.GCP_WIF_PROVIDER` is set and the ref is the repository default branch (`master`).

`.github/workflows/infra.yml` runs on pull requests that touch `infra/**` or that workflow: `terraform fmt -check`, `terraform init -backend=false`, `terraform validate`, and `bash -n` on `infra/scripts/*.sh`.

Gaps: application tests do not run on `pull_request` events, only on `push`. Markdown-only pushes skip the deploy workflow. See [Known gaps](known-gaps.md) and [Deployment](deployment.md).
