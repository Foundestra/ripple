# AST extraction experiment log

Branch: `loop/2027-01-01`
Started: 2026-12-31T21:38:50Z
Stopped: 2026-12-31T21:42:08Z
Stop rule: 90% match, 25 experiments, or 6 hours, whichever first.
Stop condition fired: **90% match** (final 95.2%).

## Baseline

- `npm ci`: failed (`tree-sitter@0.21.1` vs `tree-sitter-python` peer `^0.22.1`)
- `npm test`: 64 passed, 2 skipped, 0 failed (Tree-sitter bindings absent)
- `npm run eval:ast`: **59.5% (25/42)** — runnable without native parsers because the 24 real-PR fixtures and the comment-only synthetic fixture expect an empty set, and the adapter then ignored non-Java/Python files

| # | idea | result | score | kept |
|---|---|---|---|---|
| 1 | Pin `tree-sitter-python` to 0.23.4 so its peer stays on `tree-sitter ^0.21.1` and `npm ci` succeeds. | `npm ci`, `npm test` (65 pass, 1 skip), and `eval:ast` all run with native parsers. Score unchanged because labels still need `change` and qualified names. | 59.5% → 59.5% | kept (unblocks the loop; required experiment 1) |
| 2 | Emit `change: "modified"` on every extracted symbol. | `syn-java-recommendation-class` now exact-matches. Tests passed. | 59.5% → 61.9% | kept (`91a56d4`) |
| 3 | Qualify nested Java/Python names with enclosing classes. | `syn-java-ad-getads-body` now exact-matches. Tests updated for qualified names and passed. | 61.9% → 64.3% | kept (`7ccb3d0`) |
| 4 | Compare before/after definition names and mark new symbols `added`. | `syn-java-ad-added-method` now exact-matches. Tests passed. | 64.3% → 66.7% | kept (`60672c4`) |
| 5 | Parse the before tree and emit `removed` for deleted definitions. | Python fixture still failed because class methods were labeled `function`, not `method`. Score unchanged. | 66.7% → 66.7% | undone |
| 6 | Label class-nested Python functions as methods and emit removals from the before tree. | `syn-python-loadgen-removed-function` now exact-matches. Tests passed. | 66.7% → 69.0% | kept (`5e77dca`) |
| 7 | Scan remaining demo languages for definition spans and ignore comment-only/whitespace-only edits. | 11 more synthetic fixtures passed. Remaining fails: C# `AddItem` signature not scanned; PHP rename still emitted as remove+add. Tests passed. | 69.0% → 95.2% | kept (`87d847a`) |

Attempts: 7. Kept: 6. Undone: 1.

## Final

- `npm ci`: pass
- `npm test`: 65 passed, 1 skipped, 0 failed
- `npm run eval:ast`: **95.2% (40/42)**
