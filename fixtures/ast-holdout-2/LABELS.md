# AST hold-out fixture labels, set 2

These labels follow Bajrang's six reviewed rules, using the same conventions as `fixtures/ast/LABELS.md`.

This set is frozen and must never be used for tuning. The loop must never tune on or edit this folder.

Scoring uses exact set match on `{file, language, kind, name, change, service}`, plus `old_name` when `change` is `renamed`. Services come from `data/catalog.yaml`.

## Labeling rules

1. An edit inside a method counts as both the method and its enclosing class. Nested-class convention: include every enclosing class from the innermost class out to the outermost class.
2. An edit in an unnamed callback, goroutine, or closure counts as the nearest enclosing named function. If there is no named enclosing function, count none.
3. A field or constant change in a class body outside any method counts as a change to the class.
4. A rename is `change: "renamed"` with `old_name` and `name`, not remove+add.
5. Comment-only or whitespace-only changes mean no changed symbols. A trailing comment added to a code line still counts as a change to that code.
6. Count every named function, method, or class whose own code changed, including callers whose own code changed.

Go receiver methods have no class body in the Java/C# sense, so a Go method edit lists the method only. Top-level functions list the function only.

TypeScript gateway factories follow the tuning convention that labels object methods as `kind: "function"` with a qualified `Factory.method` name, matching `ApiGateway.get`. Fixtures that use this convention are tagged `UNCONFIRMED: TS factory methods named like ApiGateway.get`.

PHP class and trait methods follow the draft convention `Settings.get` with `kind: method`. Fixtures that use this convention are tagged `UNCONFIRMED: PHP methods labeled Settings.get`.

Rust impl and trait methods follow the draft convention `method Quote.fmt` plus `class Quote`. Kotlin companion members use nested-class qualification. Neither of those two drafts is one of the four still-unconfirmed conventions named for this set, but both are recorded under residual uncertainty.

A class rename lists the renamed class only when method bodies are untouched. A method rename lists the renamed method and every caller whose own code changed. Wholesale file deletion lists every named function, method, or class in the deleted file as `removed`.

| id | source | languages | expected changed symbols |
|---|---|---|---|
| `hold2-java-ad-nested-entry` | synthetic hold-out 2 | java | method GarbageCollectionTrigger.Entry.finalize (modified, ad); class GarbageCollectionTrigger.Entry (modified, ad); class GarbageCollectionTrigger (modified, ad) |
| `hold2-java-recommendation-class-rename` | synthetic hold-out 2 | java | class FeatureFlagConfiguration→FlagdFeatureFlagConfiguration (renamed, recommendation) |
| `hold2-python-loadgen-stacked-decorators` | synthetic hold-out 2 | python | method WebsiteBrowserUser.open_cart_page_and_change_currency (modified, load-generator); class WebsiteBrowserUser (modified, load-generator) |
| `hold2-python-loadgen-unnamed-lambda` | synthetic hold-out 2 | python | method WebsiteBrowserUser.add_product_to_cart (modified, load-generator); class WebsiteBrowserUser (modified, load-generator) |
| `hold2-go-checkout-generic-ptr-receiver` | synthetic hold-out 2 | go | function newKeyedStore (added, checkout); method keyedStore.put (added, checkout) |
| `hold2-go-checkout-method-rename` | synthetic hold-out 2 | go | method checkout.getUserCart→checkout.loadUserCart (renamed, checkout); method checkout.prepareOrderItemsAndShippingQuoteFromCart (modified, checkout) |
| `hold2-js-payment-logger-mixin` | synthetic hold-out 2 | javascript | function mixin (modified, payment) |
| `hold2-ts-frontend-abstract-interface` | synthetic hold-out 2 | typescript | interface ShippingQuoteClient (added, frontend); method ShippingQuoteClient.getShippingCost (added, frontend); class AbstractShippingGateway (added, frontend); method AbstractShippingGateway.getShippingCost (added, frontend); method AbstractShippingGateway.endpoint (added, frontend); class ShippingQuoteGateway (added, frontend); method ShippingQuoteGateway.getShippingCost (added, frontend); function ShippingGateway.getShippingCost (modified, frontend). UNCONFIRMED: TS factory methods named like ApiGateway.get |
| `hold2-ts-frontend-cart-factory` | synthetic hold-out 2 | typescript | function CartGateway.getCart (modified, frontend). UNCONFIRMED: TS factory methods named like ApiGateway.get |
| `hold2-csharp-cart-partial-expr` | synthetic hold-out 2 | csharp | method Log.HasRedisLogs (added, cart); class Log (modified, cart) |
| `hold2-cpp-currency-template-namespace` | synthetic hold-out 2 | cpp | function nonNegative (added, currency); method CurrencyService.GetSupportedCurrencies (modified, currency); class CurrencyService (modified, currency) |
| `hold2-ruby-email-class-self` | synthetic hold-out 2 | ruby | class EmailNotifier (added, email); method EmailNotifier.confirmation_from (added, email); function send_email (modified, email) |
| `hold2-rust-shipping-trait-default` | synthetic hold-out 2 | rust | class TrackingId (added, shipping); method TrackingId.as_tracking_id (added, shipping); class UuidTracking (added, shipping); function create_tracking_id (modified, shipping) |
| `hold2-rust-shipping-generic-impl` | synthetic hold-out 2 | rust | class Wrapper (added, shipping); method Wrapper.get (added, shipping) |
| `hold2-kotlin-fraud-companion` | synthetic hold-out 2 | kotlin | class FraudRuntime (added, fraud-detection); class FraudRuntime.Companion (added, fraud-detection); method FraudRuntime.Companion.consumerGroup (added, fraud-detection) |
| `hold2-php-quote-trait-static` | synthetic hold-out 2 | php | class QuoteRuntime (added, quote); method QuoteRuntime.serviceName (added, quote); class Settings (modified, quote). UNCONFIRMED: PHP methods labeled Settings.get |
| `hold2-comment-only-go-catalog-search` | synthetic hold-out 2 | go | none |
| `hold2-whitespace-only-csharp-cart-program` | synthetic hold-out 2 | csharp | none |
| `hold2-multifile-cart-health-frontend` | synthetic hold-out 2 | typescript, csharp | function CartGateway.emptyCart (modified, frontend); method HealthServiceImpl.MatchesService (modified, cart); class HealthServiceImpl (modified, cart). UNCONFIRMED: TS factory methods named like ApiGateway.get |
| `hold2-multifile-shipping-healthcheck-deleted` | synthetic hold-out 2 | rust | function main (removed, shipping); function create_tracking_id (modified, shipping) |

Counts: 20 hold-out fixtures. 18 expect at least one symbol.

Language coverage: java 2, python 2, go 3, javascript 1, typescript 3, csharp 3, cpp 1, ruby 1, rust 3, kotlin 1, php 1. Multi-file fixtures count toward every language they touch.

## Labels with residual uncertainty

- `hold2-java-recommendation-class-rename`: only the class identifier changed. A reviewer could also list `flagdProvider` and `featureFlagClient` as modified because their qualified names changed.
- `hold2-go-checkout-method-rename`: rename `name` and `old_name` use the same `checkout.Method` qualification as other Go methods. A reviewer could prefer bare `loadUserCart` / `getUserCart`, matching the function rename fixtures.
- `hold2-js-payment-logger-mixin`: `mixin` is labeled `kind: function`, name `mixin`, matching other JavaScript fixtures. A reviewer could prefer `logger.mixin`.
- `hold2-ts-frontend-abstract-interface`: interface members are labeled `kind: method` and the interface is labeled `kind: interface`. `ShippingGateway.getShippingCost` follows the unconfirmed factory convention. Abstract and concrete class methods use `Class.method`.
- `hold2-ts-frontend-cart-factory` and the TypeScript half of `hold2-multifile-cart-health-frontend`: factory object methods are labeled like tuning `ApiGateway.get`.
- `hold2-cpp-currency-template-namespace`: the namespaced template is labeled `kind: function`, name `nonNegative`. A reviewer could prefer `currency.nonNegative`.
- `hold2-ruby-email-class-self`: the `class << self` method is labeled `kind: method`, name `EmailNotifier.confirmation_from`, plus class `EmailNotifier`. Existing Ruby fixtures only had top-level functions.
- `hold2-rust-shipping-trait-default` and `hold2-rust-shipping-generic-impl`: trait, struct, and impl members are labeled `Type.method` plus `class Type`, following the draft Rust impl convention.
- `hold2-kotlin-fraud-companion`: the companion method is labeled `FraudRuntime.Companion.consumerGroup` with enclosing classes `FraudRuntime.Companion` and `FraudRuntime`.
- `hold2-php-quote-trait-static`: the trait is labeled `kind: class`. The static method uses the unconfirmed PHP `Class.method` convention.
- `hold2-multifile-shipping-healthcheck-deleted`: deleting `healthcheck.rs` removes `main`. The tracking edit is a separate modified function.
