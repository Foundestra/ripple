# AST fixture labels (DRAFT)

Every label is **DRAFT** for human review. Correct `expected.json` in the fixture directory; this table is the review index.

Scoring uses exact set match on `{file, language, kind, name, change, service}`. Services come from `data/catalog.yaml`.

| id | source | languages | expected changed symbols | unsure |
|---|---|---|---|---|
| `pr-otel-01` | https://github.com/Foundestra/opentelemetry-demo/pull/1 | dockerfile | none |  |
| `pr-otel-02` | https://github.com/Foundestra/opentelemetry-demo/pull/2 | gradle | none |  |
| `pr-otel-05` | https://github.com/Foundestra/opentelemetry-demo/pull/5 | ruby-manifest | none |  |
| `pr-otel-06` | https://github.com/Foundestra/opentelemetry-demo/pull/6 | gradle | none |  |
| `pr-otel-07` | https://github.com/Foundestra/opentelemetry-demo/pull/7 | dockerfile, javascript-manifest | none |  |
| `pr-otel-08` | https://github.com/Foundestra/opentelemetry-demo/pull/8 | python-manifest | none |  |
| `pr-otel-09` | https://github.com/Foundestra/opentelemetry-demo/pull/9 | dockerfile | none |  |
| `pr-otel-10` | https://github.com/Foundestra/opentelemetry-demo/pull/10 | python-manifest | none |  |
| `pr-otel-11` | https://github.com/Foundestra/opentelemetry-demo/pull/11 | dockerfile | none |  |
| `pr-otel-12` | https://github.com/Foundestra/opentelemetry-demo/pull/12 | dockerfile | none |  |
| `pr-otel-13` | https://github.com/Foundestra/opentelemetry-demo/pull/13 | gradle | none |  |
| `pr-otel-14` | https://github.com/Foundestra/opentelemetry-demo/pull/14 | dockerfile | none |  |
| `pr-otel-15` | https://github.com/Foundestra/opentelemetry-demo/pull/15 | dockerfile, rust-manifest | none |  |
| `pr-otel-16` | https://github.com/Foundestra/opentelemetry-demo/pull/16 | dockerfile, javascript-manifest, ruby-manifest | none |  |
| `pr-otel-18` | https://github.com/Foundestra/opentelemetry-demo/pull/18 | php-manifest | none |  |
| `pr-otel-19` | https://github.com/Foundestra/opentelemetry-demo/pull/19 | go-manifest | none |  |
| `pr-otel-20` | https://github.com/Foundestra/opentelemetry-demo/pull/20 | go-manifest | none |  |
| `pr-otel-21` | https://github.com/Foundestra/opentelemetry-demo/pull/21 | python-manifest | none |  |
| `pr-otel-22` | https://github.com/Foundestra/opentelemetry-demo/pull/22 | javascript-manifest | none |  |
| `pr-otel-23` | https://github.com/Foundestra/opentelemetry-demo/pull/23 | dockerfile, javascript-manifest | none |  |
| `pr-otel-26` | https://github.com/Foundestra/opentelemetry-demo/pull/26 | dockerfile | none |  |
| `pr-otel-29` | https://github.com/Foundestra/opentelemetry-demo/pull/29 | javascript-manifest | none |  |
| `pr-otel-31` | https://github.com/Foundestra/opentelemetry-demo/pull/31 | python-manifest | none |  |
| `pr-otel-33` | https://github.com/Foundestra/opentelemetry-demo/pull/33 | dockerfile | none |  |
| `syn-go-checkout-placeorder-body` | synthetic | go | method checkout.PlaceOrder (modified, checkout) | Go receiver methods are labeled Type.Method. Confirm whether the enclosing file-level funcs should stay out of the set. |
| `syn-go-catalog-getproduct-grpc` | synthetic | go | method productCatalog.GetProduct (modified, product-catalog) |  |
| `syn-go-catalog-nested-function` | synthetic | go | function triggerLockContentionLoop (modified, product-catalog) | The edit is inside an anonymous goroutine nested in triggerLockContentionLoop. Labeled the enclosing named function only. |
| `syn-java-ad-getads-body` | synthetic | java | method AdService.AdServiceImpl.getAds (modified, ad) | Did not also list enclosing classes AdService / AdServiceImpl. Confirm whether class symbols should be included for method-body edits. |
| `syn-java-ad-added-method` | synthetic | java | method AdService.adsToServe (added, ad) | Class AdService is modified by the insertion; labeled only the added method. |
| `syn-java-recommendation-class` | synthetic | java | class RecommendationService (modified, recommendation) | Constant change is inside the class body but not inside a method. Labeled the class only. |
| `syn-python-loadgen-removed-function` | synthetic | python | function get_flagd_value (removed, load-generator); method WebsiteUser.flood_home (modified, load-generator) | Call site in WebsiteUser.flood_home was updated so the file stays realistic. Confirm both symbols belong in the set. |
| `syn-js-payment-charge-body` | synthetic | javascript | function charge (modified, payment) | Exported as module.exports.charge. Labeled charge. Also confirm random() is untouched. |
| `syn-ts-frontend-nested-function` | synthetic | typescript | function ApiGateway.get (modified, frontend) | Edit is inside the anonymous function returned by the Proxy get trap. Labeled ApiGateway.get. Nested anonymous function has no stable name. |
| `syn-csharp-cart-additem-grpc` | synthetic | csharp | method CartService.AddItem (modified, cart) | The same user.id tag also appears in GetCart and EmptyCart; the replacement is limited to the first occurrence in AddItem. |
| `syn-csharp-accounting-class` | synthetic | csharp | class Consumer (modified, accounting) | Field initializer change on class Consumer. Confirm this is a class change rather than no symbol. |
| `syn-cpp-currency-convert-grpc` | synthetic | cpp | method CurrencyService.Convert (modified, currency) |  |
| `syn-ruby-email-send-email` | synthetic | ruby | function send_email (modified, email) |  |
| `syn-rust-shipping-get-quote` | synthetic | rust | function get_quote (modified, shipping) |  |
| `syn-kotlin-fraud-flag` | synthetic | kotlin | function getFeatureFlagValue (modified, fraud-detection) |  |
| `syn-php-quote-rename` | synthetic | php | function calculateQuote (removed, quote); function computeQuote (added, quote) | Rename labeled as remove+add. The /getquote closure is also modified because it calls the function. Not listed separately. |
| `syn-js-payment-comment-only` | synthetic | javascript | none | Expected empty because no function behavior changed. A span-based extractor may still report charge. |
| `syn-multifile-payment-checkout` | synthetic | javascript, go | function charge (modified, payment); method checkout.chargeCard (modified, checkout) |  |

Counts: 24 real PRs, 18 synthetic, 42 total.

Real PRs are the Foundestra/opentelemetry-demo pull requests with a confirmed Ripple comment from `foundestra-ripple-pr-risk[bot]`. Open Dependabot PRs #36, #38, #39, and #40 had no Ripple comment and are omitted.
