# Scoring model

Source of truth: `src/core/riskGate.js`. Thresholds: `THRESHOLDS = { medium: 3, high: 7 }`. Score is the sum of factor points. Level is HIGH if score >= 7, MEDIUM if score >= 3, otherwise LOW.

Docs-only changes (`change.docsOnly`) add 0 points and return LOW immediately.

## Factors

Only the highest-tier changed service (`change.services[0]`, sorted by tier then name) contributes the tier points.

| Factor | Points | Condition in code |
|---|---|---|
| Tier of changed service | +3 / +1 / 0 | tier 1 / tier 2 / otherwise, including unknown services which catalog treats as tier 3 |
| Breaking contract change | +3 | any `change.breakingChanges` |
| Additive contract change | +1 | contract changes exist and none are breaking |
| Other contract files | +1 | `change.otherContractFiles` (OpenAPI, Avro, GraphQL; `.proto` is handled above) |
| API handler changed | +2 | `change.apiSurface[0]` exists and there is no breaking contract change. Additive contract changes still allow this +2. README says "no contract change". |
| Migrations | +2 | `change.migrations` non-empty |
| Diff size | +2 / +1 | `change.size.changed > 1000` / `> 400` (generated lines excluded) |
| CI failing | +2 | `change.ci.state === 'failure'` |
| Interface change with hard callers | +3 | interface change and at least one blast-radius row with `allHard` |
| Those hard callers include tier 1 | +1 | extra, same branch |
| Interface change with soft callers only | +1 | interface change, no hard callers, at least one soft caller |
| Runtime exposure | +1 | no interface change, at least one hard tier-1 caller, and not `copyOnly` |
| Incident match | +2 | best incident `strength === 'match'` |
| Incident related | +1 | best incident `strength === 'related'` |
| Ticket mismatch | +2 | `intent.status === 'mismatch'` |
| Ticket partial | +1 | `intent.status === 'partial'` |
| Ticket missing | +1 | `intent.status === 'missing'` (no key, or key not found) |

An interface change is any breaking or additive contract change, any API handler hit, or any other contract file.

Incident match/related thresholds default to 0.30 and 0.15 (`RIPPLE_INCIDENT_MATCH`, `RIPPLE_INCIDENT_RELATED`) in `src/config.js`. Recall keeps the top 3 incidents (`src/adapters/incidents.js`).

## HIGH cap

If the score would be HIGH, the gate still requires a way to break something:

```text
escalates = (interfaceChange && hardTier1.length > 0) || breaking.length > 0 || migrations.length > 0
```

If `level === 'high'` and `escalates` is false, the level becomes MEDIUM and `capped` is true. Soft edges can warn; they do not by themselves keep HIGH.

## Demo fixtures

On the seeded graph, `node src/cli.js analyze --all` is expected to yield:

| Fixture | Verdict | Score |
|---|---|---|
| pr1 Spring sale ad copy (AD-31) | low | 0 |
| pr2 Return up to 10 stable recommendations (REC-88) | medium | 6 |
| pr3 PAY-142: currency code on charge response | high | 14 |

Verified on master with `node src/cli.js analyze --all` on 2026-12-31. `test/core.test.js` asserts the three levels.

## What the gate does not score

`change.unmappedFiles` is computed in `analyzeChange` and never read by the gate, comment, or orchestrator. CI `pending` and `unknown` add no points. README's scoring table omits the +1 "other contract files" factor and the +1 runtime-exposure factor, and describes the API-handler +2 as applying when there is no contract change. Code applies that +2 whenever there is no breaking contract change.
