# Known gaps and gotchas

Verified against master code and docs on 2026-12-31. Another change may land auth or webhook hardening on a separate branch; this article describes current master.

## No auth on the dashboard or APIs

`src/server.js` serves `/`, `/api/*`, `/api/events`, and `/api/analyze` with no session, token, or IAP check. Anyone who can reach the process can read the graph, trigger fixture analysis, and refresh the graph. Hosted Cloud Run is public so GitHub can deliver webhooks (`infra/README.md`).

## Webhook signature is optional

`verifySignature` in `src/github/client.js` returns true when `GITHUB_WEBHOOK_SECRET` is empty. The server then logs `webhook signatures are not verified`. With a secret set, a missing or wrong `X-Hub-Signature-256` gets `401`. `infra/README.md` describes unsigned requests as always `401`; that is only true when the secret is configured.

Webhook events other than `pull_request` (and `ping`) are ignored. There is no handler for `check_suite`, `check_run`, or `status`.

## CI state is read only at the PR event

`GitHubClient.loadPr` calls `ciState` once while handling the webhook. If CI is still pending, the score gets no CI points. A later CI failure does not re-run Ripple unless GitHub sends another handled `pull_request` action. Fixture analyses use the `ci` object in `meta.json`.

## Missing-ticket penalty on Dependabot PRs

`findTicketKey` uses `/\b([A-Z][A-Z0-9]{1,9}-\d{1,6})\b/` on title, then branch, then body. Typical Dependabot titles (`Bump lodash from 4.17.20 to 4.17.21`) and branches (`dependabot/npm_and_yarn/...`) contain no Jira-style key, so intent status is `missing` and the gate adds +1.

## GHSA IDs and the ticket regex

The same regex can treat some advisory strings as ticket keys. `GHSA-1234-5678-90ab` matches `GHSA-1234`. A typical GHSA id with letters in the first group, such as `GHSA-p6mc-m468-83gw`, does **not** match. `CVE-2024-12345` matches `CVE-2024`. There is no Dependabot or GHSA allowlist in code.

## Unmapped files are unused

`analyzeChange` returns `unmappedFiles` for paths that match no catalog prefix and are not `.proto`. Nothing else in `src/` reads that field. Unmapped files do not appear in the comment and do not change the score. Shared `.proto` files can still map through contract ownership.

## Analyses kept in memory only

`src/server.js` keeps the newest 50 analyses in a process array. Restart clears the dashboard feed. Terraform pins Cloud Run to one instance for that reason. Postgres stores the dependency graph when enabled; it does not store analyses.

## README and JUMPSTART test counts are stale

README: "20 tests (1 needs Postgres)". JUMPSTART: "`# pass 19`, `# fail 0` and `# skipped 1`". Current `npm test`: 45 tests, 44 pass, 1 skipped. JUMPSTART also still says `git checkout claude/hackathon-product-pitch-v40oqj`.

## Other verified mismatches

- README scoring table omits +1 for other contract files and +1 for runtime exposure without an interface change, and says the API-handler +2 requires no contract change. Code awards that +2 when there is no breaking contract change. See [Scoring model](scoring-model.md).
- `RIPPLE_INCIDENT_SOURCE` is read in config; `src/app.js` always uses seeded incidents.
- Live graph JSON is `schema_version: 1`. The v2 mapping schema and SDLC ontology are docs/schema only.
- README clone instructions target a personal fork of `open-telemetry/opentelemetry-demo`. The org target repo is `Foundestra/opentelemetry-demo`, whose default-branch collector extras file does not yet contain Ripple's overlay.
- Application CI runs on `push`, not on `pull_request`. Docs-only pushes skip `deploy.yml`.
- Incident adapter comment mentions PagerDuty / incident.io; no such adapter exists on master.
- Catalog owners in `data/catalog.yaml` are demo logins, not necessarily real GitHub users. `RIPPLE_REQUEST_REVIEWERS` defaults to false.

## Evidence limits

No observed edge proves a dependency is absent. Static and contract discovery are not implemented on master (`coverage_note` in `src/core/dependencyEvidence.js`). Mock telemetry and sample experiments never validate production failure behavior.
