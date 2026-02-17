# Pricing & Discount Logic Review

## Current State

The Add Listing form collects price and discount **configuration data** only. There is **no pricing engine** yet—no logic that uses this data to calculate totals for a booking. This review identifies flaws and edge cases for when that engine is built.

---

## 1. Multi-Period Price Calculation

### Data Model
- Multiple period prices: Daily, Weekly, Fortnightly, Monthly
- Each period has a single price
- No explicit relationship (e.g., weekly ≠ 7× daily)

### Logical Flaws & Edge Cases

| Issue | Risk | Example |
|-------|------|---------|
| **Greedy longest-first can overcharge** | Highest | 5 nights: 1 weekly ($500) + 5 daily ($100 each) = $1000 vs 5× daily = $500. Longest-first picks weekly when daily is cheaper for 5 nights. |
| **Greedy shortest-first can overcharge** | Medium | 14 nights: 14 daily ($50) = $700 vs 1 fortnightly ($600). Shortest-first overcharges. |
| **No price-per-night normalization** | Medium | Admin cannot compare Daily $100 vs Weekly $500 (is weekly a deal or not?). |
| **Missing required period** | High | Booking 30 nights but no Monthly price → engine must fall back. Unclear fallback = inconsistent results. |
| **Remainder handling** | High | 10 nights with Weekly + Daily: 1 week + 3 days vs 10 daily? Different strategies = different totals. |
| **Price jump at threshold** | Medium | 6 nights at weekly rate vs 7 nights—sudden drop in per-night price at exactly 7. |

### Recommendations

1. **Require Daily price** – Always have a Daily price as fallback for remainders.
2. **Show per-night equivalent** – Display computed per-night for each period to help admins spot bad config (e.g. weekly more expensive than 7× daily).
3. **Define clear algorithm** – Document and implement: "Try all valid period combinations, pick the lowest total."
4. **Validation** – Warn if Weekly < 7× Daily or Monthly < 4× Weekly when that would create odd incentives.

---

## 2. Night Discount Logic

### Data Model
- Up to 3 rules: `moreNights` (threshold) + `discountPercent`
- Higher `moreNights` → higher discount (conceptually)

### Logical Flaws & Edge Cases

| Issue | Risk | Example |
|-------|------|---------|
| **Rule selection ambiguity** | High | Rules: 3 nights/10%, 5 nights/15%, 7 nights/20%. For 7 nights, all 3 match. Engine must pick the **highest qualifying** (20%), not the first match. |
| **Non-progressive tiers** | High | Rules: 3 nights/20%, 5 nights/10%. 5 nights gets lower discount than 3. Unintuitive and likely a config error. |
| **Exact threshold semantics** | Medium | 7 nights with rule "7 nights → 20%": does 7 qualify? Must be "≥ 7" for predictability. |
| **Empty rules** | Medium | Discounts enabled but no night rules → no discount applied. Should be explicit. |

### Recommendations

1. **Sort by `moreNights` ascending** – Engine should apply the rule with the **largest** `moreNights` where `nights >= moreNights`.
2. **Enforce progressive tiers** – Validate: if Rule A has higher `moreNights` than Rule B, then A’s discount must be ≥ B’s. Warn if not.
3. **Form UX** – Sort rules by `moreNights` in the UI so admins see the ladder (e.g. 3 → 5 → 7).
4. **Use ≥ semantics** – "More nights" means "nights stayed ≥ this value".

---

## 3. Guest Discount Logic

### Data Model
- Up to 3 rules: `lessGuests` (threshold) + `discountPercent`
- Intended meaning: "fewer guests than max" → discount

### Logical Flaws & Edge Cases

| Issue | Risk | Example |
|-------|------|---------|
| **Semantic confusion** | High | "Less guests" is unclear: does it mean "booked guests < X" or "X = number of guests that triggers discount"? Need clear definition. |
| **maxGuests vs rule threshold** | High | maxGuests=6. Rule "less guests: 4 → 10%". Does this apply when 1–4 guests book, or when exactly 4 book? |
| **Overlapping rules** | Medium | Rules: 2 guests/5%, 4 guests/15%. For 4 guests both match. Apply highest qualifying. |
| **Direction of discount** | Medium | Discount for fewer guests (reward small groups) vs more guests (reward large groups)? Must be documented. |

### Recommendations

1. **Rename for clarity** – Use "Up to X guests" (discount when guest count ≤ X) or "At least X guests" (discount when ≥ X). Label explicitly in the form.
2. **Define semantics** – e.g. "Up to X guests" = discount when `bookedGuests ≤ X`. Apply the rule with the **largest** X where `bookedGuests ≤ X`.
3. **Enforce consistency** – Same validation as night discounts: larger threshold → larger or equal discount.

---

## 4. Discount Combination Policy

### Current State
- Night discounts and guest discounts exist independently.
- No defined combination rule.

### Logical Flaws & Edge Cases

| Issue | Risk | Example |
|-------|------|---------|
| **Stacking (additive)** | High | 7 nights/20% + 4 guests/10% → 30% off? Can over-discount and hurt revenue. |
| **Stacking (multiplicative)** | Medium | 20% then 10% → 1 - (0.8 × 0.9) = 28% off. Order of application matters. |
| **Take highest only** | Low | Apply max(nightDiscount, guestDiscount). Predictable but may feel limiting. |
| **Unspecified behavior** | High | No policy = inconsistent behavior and confusion. |

### Recommendations

1. **Define policy** – Recommend: **apply only the highest qualifying discount** (no stacking).
2. **Add to form** – When discounts enabled, show: "Only the best discount (night or guest) applies."
3. **Optional override** – If stacking is ever needed, add an explicit "Allow stacking" toggle and document the formula.

---

## 5. Form & Validation Improvements

### Form Changes

| Change | Purpose |
|--------|---------|
| Require at least Daily price | Guarantee a fallback for any stay length |
| Validate night discounts are progressive | Avoid "more nights, less discount" |
| Validate guest discounts are progressive | Same as above |
| Sort night/guest rules by threshold in UI | Clear ladder for admins |
| Clarify "Less guests" → "Up to X guests" or similar | Avoid misinterpretation |
| Add discount combination note | Make policy explicit |

### Engine Requirements (When Built)

1. **Price calculation**
   - Require Daily price
   - Try all valid period combinations for the stay length
   - Choose the minimum total
   - Document remainder handling (e.g. always use daily for leftover nights)

2. **Night discount**
   - Use semantics: nights stayed ≥ rule threshold
   - Pick rule with largest threshold that matches
   - Apply only one rule

3. **Guest discount**
   - Define semantics (e.g. booked guests ≤ rule threshold)
   - Pick rule with largest threshold that matches
   - Apply only one rule

4. **Combination**
   - Apply at most one of: best night discount or best guest discount (no stacking by default)

---

## Summary

| Area | Main risk | Key fix |
|------|-----------|---------|
| Multi-period prices | Wrong total from greedy splitting | Require Daily; use min-over-all-combinations |
| Night discounts | Wrong rule chosen or non-progressive | Apply highest qualifying; validate progressive |
| Guest discounts | Ambiguous "less guests" | Rename; define threshold semantics |
| Combination | Accidental stacking | Define and document: apply only highest discount |
