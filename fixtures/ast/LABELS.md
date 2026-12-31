# AST fixture labels (REVIEWED)

Labels follow Bajrang's reviewed rules. They are no longer DRAFT.

Scoring uses exact set match on `{file, language, kind, name, change, service}`, plus `old_name` when `change` is `renamed`. Services come from `data/catalog.yaml`.

## Labeling rules

1. An edit inside a method counts as both the method and its enclosing class. Nested-class convention: include every enclosing class from the innermost class out to the outermost class.
2. An edit in an unnamed callback, goroutine, or closure counts as the nearest enclosing named function. If there is no named enclosing function, count none.
3. A field or constant change in a class body outside any method counts as a change to the class.
4. A rename is `change: "renamed"` with `old_name` and `name`, not remove+add.
5. Comment-only or whitespace-only changes mean no changed symbols. A trailing comment added to a code line still counts as a change to that code.
6. Count every named function, method, or class whose own code changed, including callers whose own code changed.

Go receiver methods have no class body in the Java/C# sense, so a Go method edit lists the method only. Top-level functions list the function only.

PHP `/getquote` call: the call site sits in an unnamed closure passed to `$app->post`, nested in an unnamed top-level `return function (App $app)`. Rule 2 therefore adds no named caller symbol. The fixture expects only the rename of `calculateQuote` to `computeQuote`.

| id | source | languages | expected changed symbols |
|---|---|---|---|
| `pr-otel-01` | https://github.com/Foundestra/opentelemetry-demo/pull/1 | dockerfile | none |
| `pr-otel-02` | https://github.com/Foundestra/opentelemetry-demo/pull/2 | gradle | none |
| `pr-otel-05` | https://github.com/Foundestra/opentelemetry-demo/pull/5 | ruby-manifest | none |
| `pr-otel-06` | https://github.com/Foundestra/opentelemetry-demo/pull/6 | gradle | none |
| `pr-otel-07` | https://github.com/Foundestra/opentelemetry-demo/pull/7 | dockerfile, javascript-manifest | none |
| `pr-otel-08` | https://github.com/Foundestra/opentelemetry-demo/pull/8 | python-manifest | none |
| `pr-otel-09` | https://github.com/Foundestra/opentelemetry-demo/pull/9 | dockerfile | none |
| `pr-otel-10` | https://github.com/Foundestra/opentelemetry-demo/pull/10 | python-manifest | none |
| `pr-otel-11` | https://github.com/Foundestra/opentelemetry-demo/pull/11 | dockerfile | none |
| `pr-otel-12` | https://github.com/Foundestra/opentelemetry-demo/pull/12 | dockerfile | none |
| `pr-otel-13` | https://github.com/Foundestra/opentelemetry-demo/pull/13 | gradle | none |
| `pr-otel-14` | https://github.com/Foundestra/opentelemetry-demo/pull/14 | dockerfile | none |
| `pr-otel-15` | https://github.com/Foundestra/opentelemetry-demo/pull/15 | dockerfile, rust-manifest | none |
| `pr-otel-16` | https://github.com/Foundestra/opentelemetry-demo/pull/16 | dockerfile, javascript-manifest, ruby-manifest | none |
| `pr-otel-18` | https://github.com/Foundestra/opentelemetry-demo/pull/18 | php-manifest | none |
| `pr-otel-19` | https://github.com/Foundestra/opentelemetry-demo/pull/19 | go-manifest | none |
| `pr-otel-20` | https://github.com/Foundestra/opentelemetry-demo/pull/20 | go-manifest | none |
| `pr-otel-21` | https://github.com/Foundestra/opentelemetry-demo/pull/21 | python-manifest | none |
| `pr-otel-22` | https://github.com/Foundestra/opentelemetry-demo/pull/22 | javascript-manifest | none |
| `pr-otel-23` | https://github.com/Foundestra/opentelemetry-demo/pull/23 | dockerfile, javascript-manifest | none |
| `pr-otel-26` | https://github.com/Foundestra/opentelemetry-demo/pull/26 | dockerfile | none |
| `pr-otel-29` | https://github.com/Foundestra/opentelemetry-demo/pull/29 | javascript-manifest | none |
| `pr-otel-31` | https://github.com/Foundestra/opentelemetry-demo/pull/31 | python-manifest | none |
| `pr-otel-33` | https://github.com/Foundestra/opentelemetry-demo/pull/33 | dockerfile | none |
| `syn-cpp-currency-convert-grpc` | synthetic | cpp | method CurrencyService.Convert (modified, currency); class CurrencyService (modified, currency) |
| `syn-csharp-accounting-class` | synthetic | csharp | class Consumer (modified, accounting) |
| `syn-csharp-cart-additem-grpc` | synthetic | csharp | method CartService.AddItem (modified, cart); class CartService (modified, cart) |
| `syn-go-catalog-getproduct-grpc` | synthetic | go | method productCatalog.GetProduct (modified, product-catalog) |
| `syn-go-catalog-nested-function` | synthetic | go | function triggerLockContentionLoop (modified, product-catalog) |
| `syn-go-checkout-placeorder-body` | synthetic | go | method checkout.PlaceOrder (modified, checkout) |
| `syn-java-ad-added-method` | synthetic | java | method AdService.adsToServe (added, ad); class AdService (modified, ad) |
| `syn-java-ad-getads-body` | synthetic | java | method AdService.AdServiceImpl.getAds (modified, ad); class AdService.AdServiceImpl (modified, ad); class AdService (modified, ad) |
| `syn-java-recommendation-class` | synthetic | java | class RecommendationService (modified, recommendation) |
| `syn-js-payment-charge-body` | synthetic | javascript | function charge (modified, payment) |
| `syn-js-payment-comment-only` | synthetic | javascript | none |
| `syn-kotlin-fraud-flag` | synthetic | kotlin | function getFeatureFlagValue (modified, fraud-detection) |
| `syn-multifile-payment-checkout` | synthetic | javascript, go | function charge (modified, payment); method checkout.chargeCard (modified, checkout) |
| `syn-php-quote-rename` | synthetic | php | function calculateQuote→computeQuote (renamed, quote) |
| `syn-python-loadgen-removed-function` | synthetic | python | function get_flagd_value (removed, load-generator); method WebsiteUser.flood_home (modified, load-generator); class WebsiteUser (modified, load-generator) |
| `syn-ruby-email-send-email` | synthetic | ruby | function send_email (modified, email) |
| `syn-rust-shipping-get-quote` | synthetic | rust | function get_quote (modified, shipping) |
| `syn-ts-frontend-nested-function` | synthetic | typescript | function ApiGateway.get (modified, frontend) |

Counts: 24 real PRs, 18 synthetic, 42 total.

Real PRs are the Foundestra/opentelemetry-demo pull requests with a confirmed Ripple comment from `foundestra-ripple-pr-risk[bot]`. Open Dependabot PRs #36, #38, #39, and #40 had no Ripple comment and are omitted.
