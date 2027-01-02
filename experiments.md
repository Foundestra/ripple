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

---

# AST extraction fix run

Branch: `loop/2027-01-02`
Started: 2027-01-02T00:27:53Z
Stop rule: success only when every Done-when item is verified; otherwise 25 experiments or 6 hours wall time.

Keep decisions during the loop use existing tests (`node --test` excluding `test/ast-fallback-guard.test.js`). The fallback guard is the Done-when gate: reported every experiment, required to pass only at the end.

## Frozen checksums (SHA-256)

- `fixtures/ast/` aggregate: `269eb6d89c8f3a7b862a05c6602b20c18b2f7c45edc89dfd64c631aff0fffa3b`
- `fixtures/ast-holdout/` aggregate: `5e557c691b22c6d71e1b3e6a5f50ef363201cb78320486f6d11b7f924f8b5e40`
- `scripts/eval-ast.js`: `fad902f088d95da5778f8539615a6c65d5bf173fd36c9a9ad9bf4afc307efc80`
- `src/eval/astEval.js`: `c1b207ac715d9ac9a333691b8b5ace04f66d399d4a72234d8fcff7623b357f88`

## Baseline

- `npm ci`: pass
- Existing tests: 66 passed, 1 skipped, 0 failed
- `npm test` (includes guard): 68 passed, 9 failed, 1 skipped
- `npm run eval:ast`: **95.2% (40/42)** overall, **88.2% (15/17)** non-empty-only
- Guard: java pass, python pass; go/javascript/typescript/csharp/cpp/ruby/rust/kotlin/php fail

## Fallback-guard deliberate faults (disposable copy `/tmp/ripple-guard-fault`, not committed)

| fault | result | after removal |
|---|---|---|
| Route Java back to `scanDefinitions` | java guard FAIL (`java must be in TREE_SITTER_LANGUAGES`) | java pass, python pass |
| Route Python back to `scanDefinitions` | python guard FAIL | java pass, python pass |
| Keep Java in the Tree-sitter set but still call `scanDefinitions` | java guard FAIL (`must call the Tree-sitter parse path`) | java pass, python pass |
| Java extraction ignores the provided parser and uses a source-text name | java guard FAIL | java pass, python pass |
| `loadTreeSitterParse` does not load/advertise the Java grammar | java guard FAIL (`must load grammar tree-sitter-java`) | java pass, python pass |

## Experiments

| # | idea | type | result | score | kept |
|---|---|---|---|---|---|
| 1 | Convert Go symbol extraction to tree-sitter-go, qualifying receiver methods from the syntax tree. | structural | Tests passed. Go guard passed. Tuning fixtures unchanged. Checksums frozen. | 95.2% → 95.2% (non-empty 88.2% → 88.2%) | kept (`c30697b`) |
| 2 | Convert JavaScript symbol extraction to tree-sitter-javascript, including `module.exports` assignments. | structural | Tests passed. JavaScript guard passed. Tuning unchanged. Checksums frozen. | 95.2% → 95.2% (non-empty 88.2% → 88.2%) | kept (`0eb23c7`) |
| 3 | Convert TypeScript symbol extraction to tree-sitter-typescript, qualifying object/factory methods by the assigned binding. | structural | Tests passed. TypeScript guard passed. Tuning unchanged. Checksums frozen. | 95.2% → 95.2% (non-empty 88.2% → 88.2%) | kept (`8372d3c`) |
| 4 | Convert C# symbol extraction to tree-sitter-c-sharp so methods with multiple modifiers are class-qualified. | structural | Tests passed. C# guard passed. `syn-csharp-cart-additem-grpc` now matches. Checksums frozen. | 95.2% → 97.6% (non-empty 88.2% → 94.1%) | kept (`c9a7326`) |
| 5 | Convert C++ symbol extraction to tree-sitter-cpp, qualifying in-class methods from class/struct nodes. | structural | Tests passed. C++ guard passed. Tuning unchanged. Checksums frozen. | 97.6% → 97.6% (non-empty 94.1% → 94.1%) | kept (`e95cdf3`) |
| 6 | Convert Ruby symbol extraction to tree-sitter-ruby, treating top-level `def` as functions. | structural | Tests passed. Ruby guard passed. Tuning unchanged. Checksums frozen. | 97.6% → 97.6% (non-empty 94.1% → 94.1%) | kept (`2831683`) |
| 7 | Convert Rust symbol extraction to tree-sitter-rust, qualifying functions inside impl/struct/trait. | structural | Tests passed. Rust guard passed. Tuning unchanged. Checksums frozen. | 97.6% → 97.6% (non-empty 94.1% → 94.1%) | kept (`491512b`) |
| 8 | Convert Kotlin symbol extraction to tree-sitter-kotlin, including extension function names from the syntax tree. | structural | Tests passed. Kotlin guard passed. Tuning unchanged. Checksums frozen. | 97.6% → 97.6% (non-empty 94.1% → 94.1%) | kept (`c8fc78e`) |
| 9 | Convert PHP symbol extraction to tree-sitter-php, including classes and visibility-prefixed methods. | structural | Tests passed. PHP guard passed. All 11 guard languages now pass. Rename fixture still emits add+remove. Checksums frozen. | 97.6% → 97.6% (non-empty 94.1% → 94.1%) | kept (`d5b34c5`) |
| 10 | Detect renames by pairing removed and added definitions with the same kind, owner, and body after blanking the identifier. | structural | Tests passed, including new rename and qualification tests. Guard still 11/11. `syn-php-quote-rename` now matches. Checksums frozen. | 97.6% → 100.0% (non-empty 94.1% → 100.0%) | kept (`51d95f5`) |
| 11 | Remove the regex/brace/indent `scanDefinitions` fallback so every supported language extracts only through Tree-sitter. | structural | Tests passed. Guard 11/11. `npm ci` succeeded. Tuning unchanged. Checksums frozen. | 100.0% → 100.0% (non-empty 100.0% → 100.0%) | kept (`a370c31`) |
| 12 | Qualify Kotlin extension functions by receiver type from the syntax tree. | structural | Tests passed, including the new extension and generic-method cases. Guard 11/11. Tuning unchanged. Checksums frozen. | 100.0% → 100.0% (non-empty 100.0% → 100.0%) | kept (`787aaaa`) |

Attempts: 12. Kept: 12. Undone: 0.

## Final

Stopped: 2027-01-02T00:34:31Z
Stop condition fired: **success** — every Done-when item verified.

- Frozen checksums: unchanged
- `npm test`: 79 passed, 1 skipped, 0 failed
- Guard: 11/11 languages pass
- `npm run eval:ast`: **100.0% (42/42)** overall, **100.0% (17/17)** non-empty-only
- `npm run eval:ast:holdout` (reported once, not used for decisions): **88.9% (16/18)** overall, **88.2% (15/17)** non-empty-only
