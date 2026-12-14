# Expenses for DeepSeek Harness

A DeepSeek Harness UI plugin that adds a **«Расходы» (Expenses)** section to the left sidebar.
It shows token usage and estimated cost for every session, with totals for today and all time,
and lets you set token prices per model.

## What it does

- Adds an **Expenses** entry to the left sidebar with its own main panel.
- Lists every session with:
  - user-facing session title (from the session-title projection, not the raw id);
  - models used, shown as `provider / model`;
  - last activity date;
  - input tokens and output tokens;
  - number of model requests;
  - number of tool calls;
  - estimated cost.
- Shows summary cards at the top:
  - **Today** — cost, token split bar, requests, tools, sessions;
  - **All time** — the same aggregates for the full history.
- Price editor for models:
  - separate prices for **input** and **output**, per **1 million tokens**;
  - keyed by the **provider + model** pair, so the same model from different
    providers can have different prices;
  - prices are stored in the browser's `localStorage` under the key
    `dsh.expenses.model-prices` and survive page reloads and app restarts.
- Truncated table cells (session title, model, date) reveal their full text
  in a delayed hover tooltip; the row itself never expands.

## How costs are estimated

For every assistant message the plugin reads the logged usage
(`inputTokens`, `outputTokens`) and attributes it to the `provider / model`
pair from the message source. Cost per session is:

```
cost = Σ  input_tokens / 1e6 × input_price  +  output_tokens / 1e6 × output_price
```

summed over every provider+model pair used in that session. Sessions without
provider usage fall back to the active model with zero counted tokens.

## Installation

The plugin is a local DSH bundle. Install it from this directory:

1. Open **Plugins** in the DeepSeek Harness sidebar.
2. Use **Add plugin** and pick this directory
   (`~/Development/harness/expenses`), or install it through the
   `plugin_manager` tool with the absolute path as the target.
3. Restart DSH if prompted (required when the package location changed).

## Usage

1. Click the **Expenses** entry in the left sidebar.
2. Review the **Today** and **All time** cards.
3. Open **Цены моделей** (Model prices) and enter your prices:
   - `Вход` — input price per 1M tokens;
   - `Выход` — output price per 1M tokens.
4. Costs recalculate immediately as you type.
5. Use **Обновить** (Refresh) to re-scan sessions; the panel also refreshes
   automatically when sessions are added or become active.

## Files

| File | Purpose |
|---|---|
| `package.json` | Bundle manifest (`dsh.bundle`, `dsh.client`) |
| `cordis.patch.yml` | Bundle patch inserting the plugin row |
| `index.js` | Host half (no host-side behavior) |
| `client.js` | Browser half: sidebar entry, panel, tables, price editor |
| `icon.svg` | Sidebar icon |
| `locale/*.json` | Plugin Manager metadata (English, Russian) |
| `docs/DETAIL.md` | Plugin detail page shown in Plugin Manager |

## Notes and limitations

- Cost figures are **estimates**: they rely on usage data logged by the
  provider and on the prices you enter.
- Prices live in the browser profile's `localStorage`; clearing site data
  resets them to defaults (input `1`, output `3` per 1M tokens).
- The plugin reads session data through the Harness session API and does not
  modify session logs.
