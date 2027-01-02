# Decisions

2027-01-02: fix run approved; all 11 languages must use real Tree-sitter, structural conversions are kept when tests pass and the tuning score doesn't drop, because the 95.2% tuning result overfit (61.1% on held-out).

2027-01-02: biggest recurring problem in the fix run was grammar-specific definition shape. A shared `childForFieldName('name')` walk is not enough: C++ names live on the declarator, Kotlin names are `simple_identifier` children, JavaScript `module.exports.fn = ...` is an assignment, TypeScript factory/object methods hang off a `const` binding, Go/Kotlin methods need the receiver type, and Rust impl blocks have no `name` field. Each language conversion had to teach the walker that shape before the fallback guard and tuning fixtures would pass.
