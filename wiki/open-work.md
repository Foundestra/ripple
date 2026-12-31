# Open work

Master is `2b412dd` (merge of PR #9, ontology and v2 dependency mapping schema). Open items below were checked on GitHub on 2026-12-31.

## Draft demo-only stack (PRs #5–#8)

These stay drafts. They do not change master runtime behavior.

| PR | Branch | Base | Title |
|---|---|---|---|
| [#5](https://github.com/Foundestra/ripple/pull/5) | `bpanigrahi/platform-p0-contracts` | `master` | Define V1 service platform contracts and safety decisions |
| [#6](https://github.com/Foundestra/ripple/pull/6) | `bpanigrahi/platform-p0-fixtures` | `bpanigrahi/platform-p0-contracts` | Add reviewed demo registry and shadow policy fixtures |
| [#7](https://github.com/Foundestra/ripple/pull/7) | `bpanigrahi/platform-p1-snapshots` | `bpanigrahi/platform-p0-fixtures` | Add immutable demo graph snapshots and bounded traversal |
| [#8](https://github.com/Foundestra/ripple/pull/8) | `bpanigrahi/platform-p1-assessments` | `bpanigrahi/platform-p1-snapshots` | Add persisted demo impact assessments and shadow decisions |

PR bodies describe contracts, demo fixtures, immutable snapshots, and persisted shadow assessments. They state that enforcement stays off and that merge/deploy need separate approval. Treat those PRs as unmerged design work until they land on master.

GitHub reported PR #5 `base.sha` as `42b13579` (pre-#9 master). Whether that metadata is stale is **uncertain**; the PR base ref is still `master`.

## Draft PR #10: Tree-sitter static adapter

[#10](https://github.com/Foundestra/ripple/pull/10) is draft, head `feat/cold-path-static-analysis` (`36abdf3`), base `master`. It adds `src/adapters/static/*`, a `staticSymbolFactor` hook, tests, and optional dependencies `tree-sitter@^0.21.1`, `tree-sitter-java@^0.23.2`, `tree-sitter-python@^0.23.4`.

The PR body says the changeRisk hook is not wired into `classifyRisk` / the orchestrator.

CI on that head failed at `npm ci` ([run 44997210180](https://github.com/Foundestra/ripple/actions/runs/44997210180)):

```text
While resolving: tree-sitter-python@0.23.6
Found: tree-sitter@0.21.1
peerOptional tree-sitter@"^0.22.1" from tree-sitter-python@0.23.6
```

`tree-sitter-java@0.23.5` wants `tree-sitter@^0.21.1`. The Python grammar wants `^0.22.1`. That is a version conflict, so tests never ran.

## Unmerged Python Tree-sitter extractor

Branch `feat/cold-path-static-adapter` is **not** an open PR. It currently points at the same commit as `feat/v2-dependency-ontology`: `b927c57` (`feat(extractors): add Tree-sitter gRPC/Protobuf queries and Python extractor runner`), two commits ahead of master:

- `docs/architecture/cold_path_static_pipeline.md`
- `extractors/grpc_extractor.py`
- `extractors/queries/java_grpc.scm`
- `extractors/queries/python_grpc.scm`

The extractor is a Python CLI (`tree-sitter>=0.23`) that prints schema version 2.0 JSON. It is not on master and is not wired into the Node server.

The branch name `feat/v2-dependency-ontology` was the head of merged PR #9; it has since moved forward to include the extractor commits. Master does not contain those commits.

## Roadmap still listed in README

README next steps: real Jira and incident-tool adapters; static analysis for dependencies with no traffic; a learning loop from post-merge incidents; later deploy-time gating. Static discovery is also named as follow-up in the dependency-evidence section.
