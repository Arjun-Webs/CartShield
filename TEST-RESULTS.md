# CartShield verification report

## Live Flipkart product pages

The Chrome test ran the production extraction code against each live DOM. It required a product name and ID, then compared integer paise with the rupee-denominated amount in the visible price-details control. These amounts describe the test run. Prices can change.

| Product page | Expected visible selling price | Extracted selling price | Extracted ID | MRP | Result |
| --- | ---: | ---: | --- | ---: | --- |
| [Apple iPhone 16 (Black, 128 GB)](https://www.flipkart.com/apple-iphone-16-black-128-gb/p/itmb07d67f995271) | ₹69,900 | ₹69,900 | MOBH4DQFG8NKFRDY | Unavailable | PASS |
| [Samsung Galaxy M06 5G (Blazing Black, 64 GB) (4 GB RAM)](https://www.flipkart.com/samsung-galaxy-m06-5g-blazing-black-64-gb/p/itm0c7e356cd6ad6) | ₹14,771 | ₹14,771 | MOBHDEYCZHZJWCNH | ₹14,999 | PASS |
| [MOTOROLA g45 5G (Pantone Moss, 128 GB) (8 GB RAM)](https://www.flipkart.com/motorola-g45-5g-pantone-moss-128-gb/p/itm2c05672b9a986) | ₹11,999 | ₹11,999 | MOBHC7EW9YTZVZG4 | ₹14,999 | PASS |
| [boAt Rockerz 450, 40mm Drivers, 15 Hours Battery Bluetooth Headse...more](https://www.flipkart.com/boat-bluetooth-headset/p/itmb3a87c939ee82) | ₹1,899 | ₹1,899 | ACCFQKK85DSZSDHC | ₹3,990 | PASS |
| [Apple iPhone 18 Pro (Black, 256 GB)](https://www.flipkart.com/apple-iphone-17-pro-black-256-gb/p/itm63a95e8ef1485) | ₹1,64,900 | ₹164,900 | MOBHQT5QXWHHWVEQ | Unavailable | PASS |

The installed-extension smoke test independently loaded the unpacked package into Chrome and opened the shield on the live Motorola listing. The panel displayed ₹11,999 for the selling price, ₹14,999 for MRP, a 20% discount, the SKU and ₹129 for the displayed protection fee. Its baseline survived the initial page assessment.

Fixes from live inspection included reading the SKU from the price-details link, recognising struck-through MRPs without a rupee prefix, and including the purchase section containing the Protect Promise Fee. The last product’s heading differed from its link slug. CartShield used the page heading.

## Installed extension on controlled pages

Each check below ran in a real, isolated Chrome profile with the production Manifest V3 extension loaded. The harness supplied controlled retailer-shaped HTML through Chrome document interception. The expected column names the behaviour under test. The actual column records its checked value.

| Expected behaviour | Actual observation | Result |
| --- | --- | --- |
| Product, selling price | Current unit price · ₹999 | Pass |
| MRP / EMI separation | MRP · ₹1,299 | Pass |
| Unique categories and initial selected option | 55 · HEURISTIC SCORE | Pass |
| Exact evidence | Only 2 left | Pass |
| Highlight original node | 1 | Pass |
| Manual choice | Selected add-on | Pass |
| Score after manual choice | 55 · HEURISTIC SCORE | Pass |
| Minimize | true | Pass |
| Journey price change | Your total increased by ₹158 (15.82%). | Pass |
| Late mandatory fee scored once | 90 · HEURISTIC SCORE | Pass |
| Quantity and coupon | Your total increased by ₹138 (6.91%). | Pass |
| Coupon credit | −₹20 | Pass |
| Offline answer | Local assistant | Pass |
| Grounded arithmetic | ₹138 (6.91%) | Pass |
| Checkout baseline | First unit price · ₹999 | Pass |
| Refresh persistence | First unit price · ₹999 | Pass |
| Order review SPA navigation | ORDER REVIEW | Pass |
| Unexplained difference | Unmatched difference · ₹5 | Pass |
| Multi-item limitation | Multiple items detected. | Pass |
| Missing price | Current unit price · Unavailable | Pass |
| Insufficient data | Insufficient data | Pass |
| Amazon ASIN and price | Current unit price · ₹8,999 | Pass |
| Amazon ID | B000000001 | Pass |
| Detached evidence retained | Previously observed | Pass |
| Evidence fallback | recorded text and stage | Pass |
| Cross-tab baseline | ₹999 in child cart | Pass |
| Unsupported site has no widget | true | Pass |
| Unsupported popup | availability message | Pass |
| Clear history | confirmed | Pass |
| Disabled protection | false | Pass |

The initial product fixture had four pressure categories and one checked ₹99 warranty. Duplicate scarcity text counted once. Selecting a second add-on through a trusted browser mouse event kept the score at 55. The cart contained a ₹999 item, ₹49 delivery, a ₹10 mandatory platform fee and a ₹99 plan. Its ₹1,157 total was reconciled exactly. At quantity two with a ₹20 coupon, the payable amount was ₹2,136. An additional ₹5 at review appeared as an unexplained difference.

Additional implementation checks retained detached evidence separately from active deductions, rejected ambiguous cart matches, and kept the first price when the same page updated. No outstanding failures in the executed fixture suite.

## Deterministic unit and backend checks

| Test | Expected | Actual | Result |
| --- | --- | --- | --- |
| Indian currency parsing | Preserve paise and reject missing, malformed or mixed amounts | ₹1,23,456.70 → 12,345,670 paise and ₹0.01 → 1 paise. Invalid examples returned null. | Pass |
| Decrease and selected option | Calculate item decrease and count a matching option/fee once | Unit difference −₹50, total difference +₹49, residual ₹0, estimated payable after removal ₹949 | Pass |
| Missing unit price | Suppress numerical score | Null score | Pass |
| Session identity | Related tabs share baseline. Different retailer, family or conflicting variant cannot inherit it. | All identity and preserved-price assertions passed | Pass |
| Missing Groq key | Endpoint signals fallback | HTTP 503 | Pass |
| Privacy schema | Reject additional personal fields | Address field returned HTTP 422 | Pass |
| Model-assisted response | Accept a valid selection of verified topics | Mock Groq reply returned price and fee topic keys through FastAPI | Pass |
| Invalid model response | Reject unknown topics | Mock invalid provider reply returned HTTP 503 | Pass |

## Checkout update (1.0.1)

On a signed-in Flipkart /viewcheckout page, the updated panel read the item name, quantity, ₹899 MRP, ₹425 current price, ₹10 in fees and ₹435 payable. The page did not expose a matching SKU for the previous product visit. The extension kept the historical comparison unavailable. The checkout layout is covered by seven additional Chrome regression checks.

## Live checks still unverified

| Scenario | Expected | Actual | Status |
| --- | --- | --- | --- |
| Full Flipkart cart-to-payment journey | Match the selected SKU, quantity and rendered payable total | A signed-in order summary was verified separately. The later payment flow was not exercised. | Unverified |
| Amazon India product extraction | Read a visible product title and current purchase price | The installed panel recognised ASIN B003D8ZT0C. A second live attempt recognised B09B8V1LZ3. Neither page exposed a usable title and price to the extractor. The controlled Amazon DOM passed. | Unverified |
| Groq network inference | Accept a real model response and show Groq-assisted output | No provider key in the environment. Mock provider success, rejection, missing key and browser offline fallback were tested. | Unverified |

No cart changes, purchases or payments were made on live websites. To repeat the tests, follow the commands in [the README](README.md).
