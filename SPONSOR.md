# A sponsor’s RM50 decision

A local business could put a ceiling on its contribution, back named clinic bills, and reconcile each payment. A clinic would have to confirm the invoice and the rescue would have to secure the funds before any public offer. This working [simulation](https://territoriasmeha8-rgb.github.io/pawlift-ai-fur-good/#sponsor) uses four fictional invoices and cannot accept money.

## What changes when a donor steps forward?

Keep all four offers eligible. Set a RM50 cap. Try the two scenarios below.

| One additional donor | Offers selected | Reserved | Released immediately | Estimated total released by expiry | Estimate for this selection if the donor drops out |
| --- | --- | ---: | ---: | ---: | ---: |
| No planned gift | Kopi and Milo | RM40 | RM0 | RM30.73 | RM30.73 |
| RM30 gift | Oyen, Luna and Milo | RM50 | RM50 | RM50.00 | RM7.23 |

The two plans solve different planning problems. With no additional donor, Kopi has substantial recent support and a long deadline. With RM30 in hand, three targets can all be met today. The model forecasts other gifts in both scenarios. **The donor may change their mind.** The estimated RM7.23 if they drop out explains why a sponsor should check the shortfall before committing.

### Follow the money

Open the [second donor demo](https://territoriasmeha8-rgb.github.io/pawlift-ai-fur-good/#match1-50-30-15-en). Leave **Most now** selected, change the gift to RM10 and simulate it. Oyen receives RM10 plus a RM20 bonus. Open the sponsor report and end the round. This explicitly advances past all deadlines assuming no further gifts. The RM25 for Luna and RM5 for Milo go back to the sponsor. The CSV shows one row per bill. **Released + held + returned = reserved**. Unreserved budget never enters the ledger. After closing, no further gifts are possible unless the simulation is reset.

## How the model is used

The planner enumerates each nonempty subset of eligible offers. Each offer is indivisible. It rejects sets whose total bonuses exceed the sponsor cap. For each affordable set, the existing Most now rule routes the planned gift across the proposed bills. If the gift exceeds their capacity, the surplus stays with the donor.

For each offer let **t** be its remaining threshold, **b** its bonus and **x** its proposed share of the planned gift. In the same units, **F(k)** is the forest’s estimated probability that other donors give less than k before expiry. The expected release is **b × [1 − F(max(0, t − x))]**. Sum this across offers and choose the largest total. Ties favor more immediate sponsor funds, more funded offers, a smaller reserve and then the lower four-bit selection number. All comparisons use integer model scores. Totals are rounded only for display.

The sponsor cares here about how much of a fixed budget will reach eligible bills. The donor planner separately asks how much funding depends on this particular gift. These quantities overlap. They must never be added. The objective estimates reserve use under fixed demand. It says nothing about clinical need, donor acquisition, net new funding, or causal sponsor impact. The immediate-first donor rule can change its split discontinuously as the gift grows. Its expected release by expiry need not rise at every step.

## Repeatable checks

Run `node round.test.cjs` after installing Node. It independently enumerates feasible gift splits and ranks every eligible offer subset. Across 17 caps, 11 planned gifts and 15 nonempty eligibility selections, it checks all **2,805 inputs**. It finds 2,519 configurations with an affordable plan. Six donor budgets for each plan give **15,114 reconciliations**. These are deterministic correctness checks on the four fixtures. They do not measure model accuracy.

[Browser tests](https://territoriasmeha8-rgb.github.io/pawlift-ai-fur-good/checks.html) cover the builder and the linked round, including an unfulfilled gift, closing and restarting the simulation, English and Bahasa Melayu and seven viewport widths.

## Link and settlement boundaries

A versioned fragment contains only the cap, planned gift, an eligibility mask for the original four offers, and display language. The page parses bounded integers and recomputes the plan with the bundled model. It discards query parameters when generating hosted links. A malformed round link shows a warning. Copying a link cannot carry receipts, change a live balance or prove payment. Anyone can create a different simulation. If the planned gift is zero, the linked visitor starts with an editable RM10 suggestion.

The linked tab starts with only the sponsored cases selected. The donor may also give directly to the other cases. Editing invoices and using the separate event display stay in the main sandbox. Each browser visit has isolated state. Reloading restarts the simulation. A real implementation would require [verified reserves, independent payment confirmation and server-side settlement](PILOT.md).
