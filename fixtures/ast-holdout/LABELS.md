# AST hold-out fixture labels

These labels follow Bajrang's six reviewed rules, using the same conventions as `fixtures/ast/LABELS.md`.

The loop must never tune on or edit this folder.

Scoring uses exact set match on `{file, language, kind, name, change, service}`, plus `old_name` when `change` is `renamed`. Services come from `data/catalog.yaml`.

## Labeling rules

1. An edit inside a method counts as both the method and its enclosing class. Nested-class convention: include every enclosing class from the innermost class out to the outermost class.
2. An edit in an unnamed callback, goroutine, or closure counts as the nearest enclosing named function. If there is no named enclosing function, count none.
3. A field or constant change in a class body outside any method counts as a change to the class.
4. A rename is `change: "renamed"` with `old_name` and `name`, not remove+add.
5. Comment-only or whitespace-only changes mean no changed symbols. A trailing comment added to a code line still counts as a change to that code.
6. Count every named function, method, or class whose own code changed, including callers whose own code changed.

Go receiver methods have no class body in the Java/C# sense, so a Go method edit lists the method only. Top-level functions list the function only.

TypeScript gateway factories (`SessionGateway`, `CurrencyGateway`) follow the tuning convention that labels object methods as `kind: "function"` with a qualified `Factory.method` name, matching `ApiGateway.get`.

| id | source | languages | expected changed symbols |
|---|---|---|---|
| `hold-go-catalog-opamp-multiline` | synthetic hold-out | go | function startOpAMPClient (modified, product-catalog) |
| `hold-go-checkout-kafka-goroutine` | synthetic hold-out | go | function CreateKafkaProducer (modified, checkout) |
| `hold-java-ad-cpuload-inner` | synthetic hold-out | java | method CPULoad.Logarithmizer.run (modified, ad); class CPULoad.Logarithmizer (modified, ad); class CPULoad (modified, ad) |
| `hold-java-recommendation-listrecs` | synthetic hold-out | java | method RecommendationService.listRecommendations (modified, recommendation); class RecommendationService (modified, recommendation) |
| `hold-python-loadgen-browse-decorator` | synthetic hold-out | python | method WebsiteUser.browse_product (modified, load-generator); class WebsiteUser (modified, load-generator) |
| `hold-js-payment-handler` | synthetic hold-out | javascript | function chargeServiceHandler (modified, payment) |
| `hold-ts-frontend-session-generic` | synthetic hold-out | typescript | function SessionGateway.setSessionValue (modified, frontend) |
| `hold-csharp-cart-valkey-getcart` | synthetic hold-out | csharp | method ValkeyCartStore.GetCartAsync (modified, cart); class ValkeyCartStore (modified, cart) |
| `hold-csharp-accounting-helpers-field` | synthetic hold-out | csharp | class Helpers (modified, accounting) |
| `hold-csharp-accounting-entity-property` | synthetic hold-out | csharp | class ShippingEntity (modified, accounting) |
| `hold-cpp-currency-outofclass` | synthetic hold-out | cpp | method CurrencyService.getDouble (modified, currency); class CurrencyService (modified, currency) |
| `hold-ruby-email-helper` | synthetic hold-out | ruby | function confirmation_subject (added, email); function send_email (modified, email) |
| `hold-rust-shipping-display-impl` | synthetic hold-out | rust | method Quote.fmt (modified, shipping); class Quote (modified, shipping) |
| `hold-kotlin-fraud-extension` | synthetic hold-out | kotlin | function main (modified, fraud-detection); function isHighValue (added, fraud-detection) |
| `hold-php-quote-settings-get` | synthetic hold-out | php | method Settings.get (modified, quote); class Settings (modified, quote) |
| `hold-rename-go-money-iszero` | synthetic hold-out | go | function IsZero→IsZeroAmount (renamed, checkout) |
| `hold-comment-only-java-memoryutils` | synthetic hold-out | java | none |
| `hold-multifile-shipping-frontend` | synthetic hold-out | rust, typescript | function create_quote_from_float (modified, shipping); function CurrencyGateway.convert (modified, frontend) |

Counts: 18 hold-out fixtures.

## Labels with residual uncertainty

- `hold-ts-frontend-session-generic` and the TypeScript half of `hold-multifile-shipping-frontend`: factory object methods are labeled like tuning `ApiGateway.get` (`kind: function`, qualified name). A reviewer could instead treat them as methods of an anonymous object.
- `hold-rust-shipping-display-impl`: `impl fmt::Display for Quote` is labeled as method `Quote.fmt` plus class `Quote`. Tuning labeled free function `get_quote` as `kind: function`. Trait-impl methods have no tuning precedent.
- `hold-kotlin-fraud-extension`: the new extension is labeled `kind: function`, name `isHighValue`. A reviewer could prefer `OrderResult.isHighValue`.
- `hold-php-quote-settings-get`: class method labeled `Settings.get` with `kind: method`, following Java/C# method qualification. Tuning PHP only had a top-level function rename.
- `hold-cpp-currency-outofclass`: moving the definition out of the class still counts as a modified method and class, because the method's own code (and the class body) changed.
- `hold-rename-go-money-iszero`: the doc comment was updated with the new name. That is part of the rename, not a second symbol.
- `hold-comment-only-java-memoryutils`: a new comment line inside `getHeapUsage` is comment-only, so the expected set is empty.
