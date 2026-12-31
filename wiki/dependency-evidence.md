# Dependency evidence

Master graph API and blast-radius paths include additive evidence fields. Runtime scoring still uses legacy hard/soft `kind`. Source: README dependency-evidence section, `src/core/dependencyEvidence.js`, `src/core/graph.js`.

## Fields

Each edge can carry `dependency_types`, `failure_behavior`, `confidence`, `freshness`, and `evidence`. Allowed types: `runtime`, `shared_code`, `contract`, `data`, `deployment`. Catalog `manual_edges` may declare several types and can add edges with no observed traffic.

`/api/graph` returns `schema_version: 1` and `evidence_summary`. `/api/status` returns a `dependency_evidence` summary. Analyses mark dependency lookup failure as `incomplete`. Comments disclose partial coverage and mock data.

## What `kind` means

Legacy `kind` (`hard` / `soft`) is a routing hypothesis. Protocol defaults and owner assertions keep `failure_behavior: unknown`. Only a fresh recorded non-sample experiment whose environment matches `RIPPLE_ENVIRONMENT` validates behavior.

Defaults:

- `RIPPLE_ENVIRONMENT=unknown` (blocks cross-environment validation)
- `RIPPLE_EDGE_MAX_AGE_SEC=3600`
- `RIPPLE_EXPERIMENT_MAX_AGE_SEC=604800`

Confidence is categorical: `medium` for a fresh real runtime observation, `high` only with an applicable experiment, otherwise `unknown`. Mock telemetry and sample experiments never validate production behavior.

## Coverage

`coverage` is always `partial`. The coverage note says no observed edge proves absence of a dependency, and static/contract discovery is not implemented on master.

Risk scores and advisory GitHub checks are unchanged by this evidence layer.
