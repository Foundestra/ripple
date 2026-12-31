# Ripple wiki

Agents must read this index and the articles it lists before answering questions or changing code. After each task, update the relevant articles and this index so they still match the repository.

- [Architecture](architecture.md): how a PR becomes a LOW/MEDIUM/HIGH verdict, from webhook through graph, catalog, gate, agents, and GitHub publish
- [How to run and test](run-and-test.md): npm scripts, demo modes, Docker Compose, CI workflows, and current test counts
- [Scoring model](scoring-model.md): exact riskGate factors, point values, MEDIUM/HIGH thresholds, and the HIGH cap
- [Telemetry and the OpenTelemetry Demo](telemetry.md): Prometheus, Jaeger, snapshot fallback, failure experiments, and Foundestra/opentelemetry-demo
- [Deployment](deployment.md): Cloud Run via infra/terraform, GitHub Actions deploy, and the 2026-11-22 billing failure
- [Open work](open-work.md): draft PRs #5–#8 and #10, plus the unmerged Python Tree-sitter extractor branch
- [Known gaps and gotchas](known-gaps.md): auth, webhook signatures, CI timing, ticket matching, unused fields, in-memory analyses, stale docs
- [Decisions log](decisions.md): dated project decisions in `YYYY-MM-DD: decision because reason` form
- [Dependency evidence](dependency-evidence.md): schema version 1 evidence fields, freshness windows, and what still cannot validate failure behavior
- [SDLC graph ontology](sdlc-graph-ontology.md): v2.0 node/edge types on master versus the live service graph
