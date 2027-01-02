# AST hold-out fixtures, set 2

This set is frozen and must never be used for tuning.

These fixtures exist only to measure whether AST extraction generalizes beyond `fixtures/ast/` and `fixtures/ast-holdout/`. Do not change labels, diffs, or sources here to raise a score. Score them with `npm run eval:ast:holdout2` (or `npm run eval:ast -- --set holdout2`).

The first hold-out set in `fixtures/ast-holdout/` is no longer independent. This folder is the fresh independent set.
