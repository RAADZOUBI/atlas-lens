# Atlas Lens → Atlas Engine: two asks (7 Dec 2026)

From the Lens chat. The Lens computes nothing, so both of these have to come from the engine. The Lens is already built to show them: it reads the fields below as soon as they appear in the map files.

## 1. A one-line verdict per key: `verdict_en`, `verdict_ar`

**Why.** Today a building can show **Buy 9.8** next to **20% of deals in profit** (The Vogue, Business Bay), with nothing saying how both can be true. Agents will read that as a mistake. The engine already has the reason in its fields (`forward_reasons`, `path_vs_usual_pts`, `cs_*`). It just doesn't put it in one sentence.

**What.** For every scored key in `creek-island-map.geojson`, `business-bay-map.geojson` and `jvc-map.geojson` (and `forward-scores-dubai.csv` where the fields exist), add:

- `verdict_en`: one sentence, 25 words at most, written only from the key's own fields, in the same voice as `note_en`.
- `verdict_ar`: the same sentence in Arabic.
- `verdict_flags`: the clashes it names, as a short list of codes (for example `low_conf`, `buy_vs_history`, `rating_vs_forward`, `thin_deals`).

**What the sentence must do:**
1. **Lead with the call and how sure the engine is.** "Buy, low confidence:" when `forward_conf_pct` is 20–40, and "Pending:" under 20. This follows the engine's display rule.
2. **Name the main reason**, from `forward_reasons` or `path_vs_usual_pts`.
3. **When the signals disagree, say so and say why.** Cases to cover:
   - Timing Buy/Hold but `cs_successful_pct` < 35: the history is weak, so the bet is a catch-up.
   - A Rating of A or above, but Forward is negative vs its area.
   - `cs_deals` < 30: too few deals to judge its history.
4. **No new numbers.** Use only the values already in the key's fields.

**Example**, from The Vogue's own `note_facts`:

> Buy as a catch-up, low confidence: 46% cheaper than its area and far behind its usual path, but only 20% of past deals are in profit.

**Where the Lens shows it:** as the row's line in the Projects lists (in place of "+5.9 pts vs its area · 21%"), and first in the building's card.

## 2. Publish the engine's test results as a file: `engine-accuracy.json`

The Lens now shows the engine's track record on every list: Forward tested 2017–2025, with the top tenth beating the bottom tenth by 8.1 pts and the right order 9 of 9 years; Buy beating Wait by 10.3 pts; and the Rating below its bar. For now the Lens carries a copy taken by hand from `atlas-engine-health.md` (5 Dec), at `data/engine/engine-accuracy.json` in this repo.

**Ask.** Write that file with every run, in the same shape, next to the map files: `engine`, `report`, `data_as_of`, then `forward`, `timing`, `learning`, `rating`, `gravity` and `fair_price`, with each section's `result`, `bar`, `status` and `note`. The Lens copy shows the exact keys. That way the track record the Lens shows can never drift from the engine's own report.
