# Architecture

Ripple is a Node.js PR review orchestrator (`package.json` version 0.1.0, Node >= 20). It reads a diff, the service catalog, the dependency graph, tickets, and incidents, then posts an advisory LOW / MEDIUM / HIGH comment. A human still makes the merge call.

## Request path

`src/server.js` serves the dashboard (`public/`), JSON APIs, SSE at `GET /api/events`, and `POST /webhook/github`.

Webhook handling:

1. Verify `X-Hub-Signature-256` when `GITHUB_WEBHOOK_SECRET` is set. If the secret is empty, `verifySignature` returns true.
2. Accept `pull_request` actions `opened`, `reopened`, `synchronize`, `ready_for_review`, and `edited` (title or body only).
3. Reply `202`, then analyze asynchronously. Work for the same PR is serialized.
4. Load PR files and CI state, run the orchestrator, upsert one comment, and publish a check or commit status.

Dashboard analysis uses `POST /api/analyze` with a fixture id or a patch. Analyses live in a process-local array capped at 50.

## Orchestrator

`src/core/orchestrator.js` runs change-risk locally, then fetches planning, code, and build signals in parallel:

| Family | Code | What it produces |
|---|---|---|
| Planning | `src/adapters/planning.js`, `src/core/intent.js` | Ticket key from title, branch, or body; match / partial / mismatch / missing |
| Code | `src/core/graph.js` or `src/adapters/postgresGraphStore.js` | N-hop upstream blast radius (`RIPPLE_MAX_HOPS`, default 3) |
| Build | `src/core/changeRisk.js`, `src/adapters/incidents.js` | Contract diffs, handlers, migrations, size, CI, similar incidents |

`src/core/riskGate.js` scores the result. LOW skips specialist agents. MEDIUM and HIGH run the agents in `src/core/agents.js` that the signals need: blast radius, incident historian, intent verifier, reviewer router, checks planner, and (LLM only) narrator. `src/core/comment.js` renders one markdown comment marked `<!-- ripple:risk-review -->`.

## Diff and change risk

`src/core/diff.js` parses unified diffs and GitHub PR file payloads into `{ path, hunks, additions, deletions }`.

`src/core/changeRisk.js` maps files to services through the catalog, diffs `.proto` fields (removed, renamed, renumbered, retyped, added) and removed RPCs, detects API-handler symbols, migrations, docs-only and copy-only changes, and records CI state. Shared proto files are attributed with `catalog.ownerOfContract`. Generated paths are excluded from size scoring.

## Catalog mapping

`src/adapters/catalog.js` loads `data/catalog.yaml`. Longest matching path prefix wins. Unknown services default to tier 3. Catalog also holds `shared_contract_files`, `generated_paths`, `edge_overrides`, and `manual_edges`.

## Telemetry and graph store

`src/core/graphService.js` refreshes on `RIPPLE_GRAPH_REFRESH_SEC` (default 60). With `RIPPLE_GRAPH_SOURCE=auto` it tries Prometheus servicegraph metrics, then Jaeger dependencies, then `data/graph-snapshot.json`. See [Telemetry](telemetry.md).

Default store is in-memory (`RIPPLE_GRAPH_STORE=memory`). `postgres` mirrors services and edges into Postgres and answers blast radius with a recursive CTE (`src/adapters/postgresGraphStore.js`). The in-memory graph is still required for edge descriptions.

Hard vs soft routing (`src/core/graph.js`): sync HTTP/gRPC/SQL start hard; Kafka and cache start soft; failure experiments can reclassify; catalog `edge_overrides` win last. Legacy `kind` is a routing hypothesis. Validated failure behavior is separate; see [Dependency evidence](dependency-evidence.md).

## GitHub publishing

`src/github/client.js` authenticates with a GitHub App (`GITHUB_APP_ID` + private key) or `GITHUB_TOKEN`. App mode posts check run `Ripple risk review`: `success` for LOW, `neutral` for MEDIUM/HIGH. Token mode posts commit status `ripple/risk` with `state: success` and the verdict in the description. Ripple never sets a failing check.

## Dashboard, LLM, Jira

`public/` is a no-build presenter dashboard. Optional LLM commentary uses Gemini or Anthropic (`src/adapters/llm.js`) with a timeout (default 12s) and silent fallback. Planning defaults to seeded `data/jira/tickets.json`. `RIPPLE_PLANNING_SOURCE=jira` uses Jira Cloud REST. Incidents stay on the seeded adapter: `src/app.js` always constructs `SeededIncidents`, even though config reads `RIPPLE_INCIDENT_SOURCE`.

## Ontology vs runtime

Master includes `docs/ontology/sdlc_graph_ontology.md` and `docs/schemas/service_dependency_mappings_v2.json`. The live `/api/graph` payload still reports `schema_version: 1`. See [SDLC graph ontology](sdlc-graph-ontology.md).
