# Tree-sitter AST extraction experiment

## Goal

For every PR, Ripple extracts changed functions, methods, and classes from code with Tree-sitter and maps each one to its service.

## Scope

Work is limited to the static-analysis adapter from PR #10 and its Tree-sitter dependencies in `package.json`, plus `fixtures/ast/` and `test/`. Experiments run on branches built on #10, and only as draft PRs. The Python extractor on `feat/cold-path-static-adapter` (commit `b927c57`) is reference only. Do not change riskGate weights, the server, `infra/`, `deploy/`, Terraform, or secrets.

## Score

`npm run eval:ast` prints the percentage of fixtures where the extracted set of changed symbols exactly matches the expected set. `npm test` must stay green for any change to be kept. Experiment 1 fixes the `npm ci` failure on #10.

Hold-out measurement: `fixtures/ast-holdout/` is a separate scored set. Run it with `npm run eval:ast -- --set holdout` or `npm run eval:ast:holdout`. The loop must never tune on or edit `fixtures/ast-holdout/`.

## Stop rule

Stop at 90% match, 25 experiments, or 6 hours, whichever comes first. Report the top 3 results in the morning.

## Guardrails

Never merge, deploy, force-push, run destructive database commands, or touch secrets without Bajrang's explicit approval.
