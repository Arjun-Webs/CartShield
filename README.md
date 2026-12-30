# CartShield

CartShield is a Chrome extension that tracks the price of an item from the product page to checkout. It shows what changed, which charges explain the difference and where the shop displayed them.

On Amazon India, Flipkart and the ShieldMart demo, click the floating shield to open the price breakdown. On other websites, click the CartShield icon in Chrome’s toolbar to scan the page.

## Try it on ShieldMart

[Open the demo store](http://127.0.0.1:4173/) and select **PureTone Studio Headphones**. The store uses test products and a simulated checkout.

1. Click **CartShield · Protection active**. The first unit price should be ₹2,999.
2. Click **Add to Cart**. With the default settings, the total is ₹3,357.
3. Open **Overview**. The ₹358 increase comes from delivery (₹49), a platform fee (₹10) and a protection plan (₹299).
4. Continue to checkout and open **Evidence**. Click **Show evidence** to highlight the wording that triggered a finding.
5. Try the cart controls to change the quantity, apply a coupon or add a fee. The panel updates as the page changes.

The **Quick jump** menu includes a price drop, a multi-item cart, a missing price and a product with several pressure tactics. Use **Reset Demo State** to restore the store defaults.

### Start the demo locally

The ShieldMart store and its server live outside this project folder. On this Mac, run the following from the CartShield folder if port 4173 is free.

```sh
python3 -B /tmp/cartshield-preview.py
```

This preview loads the panel directly into the store, including in ChatGPT’s browser. The preview script lives in a temporary directory. If it has been cleared, start the original store with the command below and use the Chrome extension to see the panel.

```sh
python3 -B ~/Documents/Codex/2026-12-29/bu/work/gemini-review/demo-site/server.py
```

## Install the Chrome extension

1. Open `chrome://extensions` in Google Chrome and switch on **Developer mode**.
2. Click **Load unpacked** and choose the [extension](extension/) folder containing `manifest.json`.
3. Refresh any shopping tabs you already have open. After editing the extension, click **Reload** on its Chrome extensions card first.

Start on a product page and use the same tab for checkout. CartShield can also follow a related tab opened from the shopping journey. The toolbar popup lets you pause protection and clear shopping history.

## How the price comparison works

CartShield saves the first observed unit price for each product. At checkout it multiplies that price by the current quantity, then compares the result with the amount payable. It uses integer paise for the calculations.

The breakdown includes visible fees, applied coupons and selected extras. **Unmatched difference** shows the amount left after accounting for the current merchandise price, charges and coupons. Savings estimates assume the other charges stay fixed.

The extension keeps baselines in browser session storage. They expire after two hours of inactivity. A missing product ID, a different variant or a cart with several items can prevent a reliable comparison.

## What the score means

The score measures shopping practices on the current page. A score of **100** means CartShield found no reasons to deduct points. Each category counts once.

| Finding | Points deducted |
| --- | ---: |
| Urgency, scarcity or social pressure | 5 each |
| Wording that shames the shopper for declining an offer | 10 |
| Paid add-on already selected when first seen | 20 |
| Newly displayed mandatory fee | 10 |
| Unexplained increase in the total | 15 |

Scores of 80–100 indicate low concern, 50–79 suggest a review and 0–49 indicate high concern. When the page lacks enough information, the panel shows **Insufficient data**.

## Scan another website

Open the toolbar popup to check for English wording about stock, deadlines, shopper activity, renewals and fees. The scanner also checks selected extras such as insurance and gift wrapping.

Click **Save checkpoint**, continue shopping in the same tab, then click **Analyse page** at checkout. The popup shows new or changed quotes and changes to labelled fees. Hidden content and inaccessible frames can limit the scan.

## Run the local assistant

Price tracking and page scans work on their own. The assistant uses local Ollama and requires no API key or paid credits.

On this Mac, the Ollama executable and model are in `.ollama/`. Start the server from the project folder in one terminal.

```sh
OLLAMA_NO_CLOUD=1 OLLAMA_MODELS="$PWD/.ollama/models" .ollama/ollama serve
```

For a fresh install, [install Ollama](https://ollama.com/download/mac), start it and run `ollama pull smollm2:135m-instruct-q4_K_M`. The same pull command works with `.ollama/ollama` in place of `ollama` for the project copy.

In a second terminal, set up Python 3.11 or newer once.

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r backend/requirements.txt
```

Start the backend from the project folder.

```sh
.venv/bin/python -m uvicorn backend.main:app --host 127.0.0.1 --port 8766
```

Open **Assistant** and type a question. CartShield sends the question and up to four recent messages to Ollama. Shopping questions can include the page assessment. For score and purchase questions, Ollama chooses from answers based on CartShield’s calculations. General questions use the model’s own wording. The small model can repeat itself or get facts wrong.

On other sites, **Explain with Ollama** sends the selected quote and signal type to the local backend. If Ollama is unavailable, the assistant shows a status message.

## Tests

Use Node.js 22 or newer and Google Chrome. The browser tests use a temporary profile. Set `CHROME` to the executable path if Chrome is installed elsewhere.

```sh
node --test tests/logic.mjs
.venv/bin/python -m unittest discover -s tests
node tests/fixtures.mjs
node tests/amazon-timers.mjs
```

With Ollama and the backend running, `TEST_OLLAMA=1 node tests/fixtures.mjs` also checks the popup, chat and follow-up messages. Run `node tests/live.mjs` for live price checks and `node tests/installed.mjs` for the installed panel on Amazon and Flipkart.

The [test report](TEST-RESULTS.md) records earlier observations. Prices and retailer layouts can change.
