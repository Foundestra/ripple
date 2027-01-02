# Tree-sitter AST extraction experiment

Approved by Bajrang on 2027-01-02. This run starts from `cursor/ast-holdout-eval-f963` (draft PR #16).

## Goal

Real Tree-sitter parsing for all 11 languages, with class/impl-qualified methods and rename detection.

## Done when

Each item is verified as follows:

- (a) All 11 languages (Java, Python, Go, JavaScript, TypeScript, C#, C++, Ruby, Rust, Kotlin, PHP) parse with real Tree-sitter grammars, with no regex/brace/indent fallback for symbol extraction. Checked by the step 2 fallback-guard test under `test/`.
- (b) Methods record their enclosing class, impl, trait, or struct. Checked by tests and the tuning fixtures (`npm run eval:ast`).
- (c) Renames are emitted as `renamed` with old and new names. Checked by tests and the rename fixtures.
- (d) The fallback-guard check exists and is proven with a deliberate fault.

## Scope

Work is limited to `src/adapters/static/`, Tree-sitter grammar dependencies in `package.json` / `package-lock.json`, and `test/`. Fixtures, labels, and the eval harness are frozen.

Do not change riskGate weights, `src/server.js`, `infra/`, `deploy/`, Terraform, or secrets. Use only local data.

## Score

`npm run eval:ast` (tuning). Tests: `npm test`.

## Evaluation

- Tuning: `fixtures/ast/`
- Old held-out: `fixtures/ast-holdout/` (not independent; reported only, never used for keep/undo decisions)
- Fresh frozen held-out: kept by an independent evaluator

Tune only on `fixtures/ast/`. Do not open, read, or fetch any other fixture folder or branch whose name contains `holdout`. Run `npm run eval:ast:holdout` only once at the very end for the report.

## Structural work

Converting each language to Tree-sitter, qualification, and rename detection.

## Stop rule

Success only when every Done-when item is verified. Otherwise stop at 25 experiments or 6 hours wall time. Stop immediately if a grammar cannot be installed at all without breaking `npm ci` for existing languages; report why.

## Guardrails

Never merge, deploy, force-push, or touch `infra/`, `deploy/`, Terraform, secrets, `src/server.js`, or riskGate weights.
