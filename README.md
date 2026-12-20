# PawLift

A donation planner for rescue clinics. Pick a budget, choose the pets and compare three ways to unlock sponsor money. This is an independent AI Fur Good prototype. The animals, donors and pledges are fictional. There is no payment integration.

[Live app](https://territoriasmeha8-rgb.github.io/pawlift-ai-fur-good/) · [Try the RM5 limit](https://territoriasmeha8-rgb.github.io/pawlift-ai-fur-good/#limit) · [Replay one decision](https://territoriasmeha8-rgb.github.io/pawlift-ai-fur-good/#replay) · [Evidence](https://territoriasmeha8-rgb.github.io/pawlift-ai-fur-good/#evidence) · [Kaggle notebook](https://www.kaggle.com/code/aleksamirkhanyan/pawlift-forecasting-and-routing-rescue-pledges) · [Browser checks](https://territoriasmeha8-rgb.github.io/pawlift-ai-fur-good/checks.html)

## Try a sponsor round

[Watch the 2:41 walkthrough](https://www.youtube.com/watch?v=y8fOsE1XNE0) · [Plan a round](https://territoriasmeha8-rgb.github.io/pawlift-ai-fur-good/?v=6f1138f5#sponsor) · [Open the example donor link](https://territoriasmeha8-rgb.github.io/pawlift-ai-fur-good/#match1-50-30-15-en) · [Method, test cases and limits](SPONSOR.md)

1. A business has RM50. Set the planned gift to **None**. Kopi and Milo get offers totaling RM40. Change the gift to **RM30**. Oyen, Luna and Milo get offers totaling RM50. Without that gift the second set would release an estimated RM7.23.
2. Choose **Open donor demo**. Try a smaller **RM10** gift. Review the breakdown and simulate. Oyen’s RM20 sponsor bonus is released once.
3. Choose **See sponsor report → End round → End and reconcile**. With no further gifts, RM30 returns to the sponsor. Export the CSV and check that RM20 released plus RM30 returned equals the RM50 reserved.

The link carries the proposed setup only. Every visit starts a separate simulation. No live offer, money, personal details or shared ledger exists.

## Does the forecast travel?

[Compare forecasts with real records](https://territoriasmeha8-rgb.github.io/pawlift-ai-fur-good/#external) · [Notebook](FieldCheck.ipynb) · [Method and data](FIELD.md)

The existing forest predicted whether the next 24 hours would have zero gifts on Goteo, a civic crowdfunding platform. Across 584 observations from 146 later campaigns, Brier error was **0.2068** versus **0.2148** for a gift count rule and **0.2343** for the historical average. A comparison against logistic regression was inconclusive. The check covers timing only. All rescue outcomes and payments remain simulated.

## Try it

Open `index.html` in a modern browser. All page assets and the trained model are embedded. No server, keys, account, CDN or package installation is needed.

1. Leave all four cases selected. At RM30, **Most now** directs RM10 to Oyen and RM20 to Kopi. The sponsors add RM55.
2. Choose **Compare**. Kopi has 26 hours left. Luna has four. Choose **RM5 limit**. The same donor now funds RM80 in total, including RM50 from sponsors. The limit applies only to the immediate bonus. **Protect** optimizes forecast gains without a cap on the trade-off. The two estimates overlap and must never be added.
3. **Review gift** and simulate. Oyen’s invoice closes. See balances in **Receipts** and save a plain-text record. A second gift cannot repeat a released bonus. Reload to clear this session.
4. In **Rescue desk**, try a bill of RM200 with RM60 left, a RM20 target, a RM30 bonus, four gifts in 24 hours, two in six hours, and two hours remaining. Change the hours to 36. Apply the case, then choose it alone. Try a gift of RM100. Only RM30 fits.
5. Switch between English and Bahasa Melayu in the main app. The wide-screen **Event view** is a separate English demonstration for a presentation or adoption drive. It starts with fresh data and discards its independent session on exit. On desktop the fragment `#event` opens it directly. The narrated walkthrough shows the main planner, where all three choices are available. The event display keeps the two original strategies.
6. **Evidence** contains the forecast results and a scenario calculator. The planner uses synthetic behavior. A separate section tests the zero-gift probability against historical observations.

7. In **What if others give later?**, compare **No one**, **Likely targets** and **All targets**. Change one pet’s future support to see exactly which bonuses depend on this donor. These hypothetical inputs leave balances untouched.
8. After a simulated payment, open **Receipts**. Reconcile the sponsor reserve and export a CSV. Editing a case archives it and returns its unused reserve in the simulation. Each replacement receives a fresh bill ID.

## Would you risk RM5 of the immediate bonus?

At RM30, Most now selects Oyen and Kopi. The limited option selects Oyen, Luna and Milo. Open **What if others give later?** after selecting **RM5 limit**. With another RM20 for Kopi, the limited route saves RM30 more by expiry. With no later gifts it loses RM5. Try RM50 and see both routes agree.

The limit is optional and resets to Most now after a completed simulation. Its planner keeps the best immediate reward and the next lower RM5 level at each spend. Among eligible splits it chooses the greatest expected additional sponsorship. Only a forecast improvement of RM5 or more over Most now qualifies. Otherwise it keeps the original plan. No changes happen until the donor chooses a strategy and confirms a simulated gift.

The [decision study](DecisionStudy.ipynb) compares a compact model with the deployed forest and tests the new policy on a separate 30,000 boards. The smaller model was less robust to sudden changes in activity. The demo retains the original forest. In **Evidence**, change the probability that today's gift deters later donors. Each button shows one previously computed stress test. [Methods, trade-offs and limitations](VALIDATION.md).

## How it works

The app has no backend or persistent tracking. It computes sponsor allocations locally in RM5 increments. Case controls are deliberately bounded. A fixed offer pays once when cumulative gifts cross its threshold. Money beyond a bill's capacity stays with the donor. Offer deadlines represent a frozen snapshot. Editing a case deliberately replaces it with a new example. Sponsor amounts never come from views or shares.

The model is a forest of 16 shallow regression partitions. Each leaf contains a distribution of future gifts estimated with independent data. The forecast uses only past counts and hours remaining. The decision rule optimizes immediate or expected incremental sponsor RM. Money never relies on predicted future revenue to settle a bill. See the notebook for assumptions, checks, counterexamples, stress tests and a pilot design.

## Reproduce

Run the cells in `PawLift.ipynb` or run the equivalent Python file. All 31 scalar invoice values and all random seeds are included. No Kaggle data attachment, network or GPU is needed. Local reference environment was Python 3.12.16 with the versions in requirements.txt. Node 20 or newer is sufficient for the tests, with no external Node dependencies. The demo itself needs only a browser.

```sh
python -m pip install -r requirements.txt
python pawlift.py
node replay.cjs
python build.py
node engine.test.cjs
node event.test.cjs
node impact.test.cjs
node interface.test.cjs
node round.test.cjs
python test_settlement.py
```

Run **DecisionStudy.ipynb** separately to generate the comparison script and fixtures, then run `node verify.cjs` inside its output directory. The 2,000 boards check 8,000 allocations, including the new policy. The notebook needs the same Python packages and threadpoolctl, a scikit-learn dependency.

The build embeds the exported model and metrics. Regenerate both together. Minor results can vary across scikit-learn releases. The browser tests compare full integer prediction vectors and exact allocations for both strategies. The interface unit test uses a DOM stub. For a second check, serve the repository over HTTP and open `checks.html`. Select Run checks to exercise the real page at seven widths. The suite uses isolated simulations and needs no backend. The [supplementary study](VALIDATION.md) changes the donation process, tests a pace baseline and measures the specific contribution of the forecast to tie-breaking.

## Deployment

Publish the static file `index.html` on a free static host. For this GitHub Pages release use the main branch and its root. Keep checks.html alongside index.html to run the optional browser suite. Serve over HTTPS, keep the link stable through judging and test it in a signed-out tab. Do not enable payments on a client-only page. This is a project demonstration.

The page is about 0.67 MB uncompressed, or 0.67 GB for 1,000 first loads. The first release was 3.66 MB. Encoding the original portraits as WebP and sharing the same embedded fonts between views reduced the payload by about 82%. The original PNG is kept for provenance and is never fetched by the app. Browser inference uses no paid service. [Cloudflare Pages static asset pricing](https://developers.cloudflare.com/pages/functions/pricing/) and [GitHub Pages limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits) support a zero-hosting-cost demo within applicable terms. The fee illustration uses [Stripe Malaysia domestic card pricing](https://stripe.com/en-my/payments/pricing). These are planning assumptions. The [pilot notes](PILOT.md) describe authorizations and costs excluded from the static demo.

## Sources and credits

- Senabre Hidalgo and Rodríguez, [Goteo.org data](https://doi.org/10.7910/DVN/KTIX3D), Harvard Dataverse v3.0. [External evaluation, attribution and replication](FIELD.md).
- Andy Koh, Addison Howard and Martyna Plomecka. [PetFinder.my – AI Fur Good](https://www.kaggle.com/competitions/petfinder-ai-fur-good), Kaggle, 2026.
- [Pawsitive Vibes Kuching](https://pawsitivevibesborneo.com/fundraisers/), accessed 20 December 2026. Only 31 public invoice amounts are used. No affiliation, fundraising relationship or endorsement is implied.
- [Karlan & List (2007)](https://doi.org/10.1257/aer.97.5.1774) motivates testing matching offers. No estimated effect is transferred to these scenarios.
- AI-assisted programming, drafting and illustrative pet portraits. No live PetFinder.my data. The narrated walkthrough shows edited screen captures of the browser application with a scripted pointer, original music and synthetic English narration using Hibari. It is a simulated transaction.
- Original code and model are offered under MIT. Original documentation and presentation materials are offered under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The generated portraits can be reused with the project under CC BY 4.0 to the extent rights exist. DM Sans and Fraunces are distributed under their respective SIL Open Font Licenses alongside the fonts. Source facts and linked materials retain their original terms.
