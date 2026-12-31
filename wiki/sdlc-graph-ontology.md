# SDLC graph ontology

Master contains design docs for a hybrid static-plus-runtime graph. They are not the live Ripple graph.

## What is on master

- `docs/ontology/sdlc_graph_ontology.md` — Ripple v2.0 ontology: nodes `Symbol`, `Route`, `Service`, `PullRequest`, `ReviewFinding`, `ConfigSetting`; edges such as `CALLS`, `EXPOSES`, `INVOKES_RUNTIME`, `MODIFIES`; unresolved-call reason codes; a sample Cypher impact query.
- `docs/schemas/service_dependency_mappings_v2.json` — JSON Schema `ServiceDependencyMappingV2`, `schema_version` const `"2.0"`, mappings with caller/callee symbols and `edge_classification` hard/soft.

These landed with merged PR #9.

## What runtime still does

`DependencyGraph.toJSON()` and evidence summaries emit `schema_version: 1`. The live graph is service-to-service edges from traces, catalog manual edges, and experiment/owner classification. There is no Tree-sitter symbol graph, route node, or CodeRabbit finding join on master.

`fixtures/coderabbit_sample_finding.json` exists as sample data. Master analysis does not load CodeRabbit findings.

## Unmerged follow-on

Branch `feat/cold-path-static-adapter` (same tip as current `feat/v2-dependency-ontology`) adds a Python Tree-sitter gRPC extractor and `docs/architecture/cold_path_static_pipeline.md`. Draft PR #10 adds a Node Tree-sitter import adapter and currently fails `npm ci`. Neither is on master. See [Open work](open-work.md).
