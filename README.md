# PawLift

A donation planner for rescue clinics. Pick a budget, choose the pets and compare two ways to unlock sponsor money. This is an independent AI Fur Good prototype. The animals, donors and pledges are fictional. There is no payment integration.

## Try it

Open `index.html` in a modern browser. All page assets and the trained model are embedded. No server, keys, account, CDN or package installation is needed.

1. Leave all four cases selected. At RM30, **Most now** directs RM10 to Oyen and RM20 to Kopi. The sponsors add RM55.
2. Choose **Compare**. Kopi has 26 hours left. Luna has four. Try **Protect pledges** to trade RM5 of immediate bonus for an estimated increase in sponsor money protected by expiry. The two estimates overlap and must never be added.
3. **Review gift** and simulate. Oyen’s invoice closes. See balances in **Receipts** and save a plain-text record. A second gift cannot repeat a released bonus. Reload to clear this session.
4. In **Rescue desk**, try a bill of RM200 with RM60 left, a RM20 target, a RM30 bonus, four gifts in 24 hours, two in six hours, and two hours remaining. Change the hours to 36. Apply the case, then choose it alone. Try a gift of RM100. Only RM30 fits.
5. Switch between English and Bahasa Melayu in the main app. The wide-screen **Event view** is a separate English demonstration for a presentation or adoption drive. It starts with fresh data and discards its independent session on exit. On desktop the fragment `#event` opens it directly. This is the view used for the walkthrough.
6. **Evidence** contains the forecast results and a scenario calculator. The estimates reflect synthetic behavior. They do not predict donations to a real rescue.

## How it works

The app has no backend or persistent tracking. It computes sponsor allocations locally in RM5 increments. Case controls are deliberately bounded. A fixed offer pays once when cumulative gifts cross its threshold. Money beyond a bill's capacity stays with the donor. Offer deadlines represent a frozen snapshot. Editing a case deliberately replaces it with a new example. Sponsor amounts never come from views or shares.

The model is a forest of 16 shallow regression partitions. Each leaf contains a distribution of future gifts estimated with independent data. The forecast uses only past counts and hours remaining. The decision rule optimizes immediate or expected incremental sponsor RM. Money never relies on predicted future revenue to settle a bill. See the notebook for assumptions, checks, counterexamples, stress tests and a pilot design.

## Reproduce

Run the cells in `PawLift.ipynb` or run the equivalent Python file. All 31 scalar invoice values and all random seeds are included. No Kaggle data attachment, network or GPU is needed. Local reference environment was Python 3.12.16 with the versions in requirements.txt. Node 20 or newer is sufficient for the tests, with no external Node dependencies. The demo itself needs only a browser.

```sh
python -m pip install -r requirements.txt
python pawlift.py
python build.py
node engine.test.cjs
node event.test.cjs
node interface.test.cjs
python test_settlement.py
```

The build embeds the exported model and metrics. Regenerate both together. Minor results can vary across scikit-learn releases. The browser tests compare full integer prediction vectors and exact allocations for both strategies. The interface unit test uses a DOM stub. It does not test rendering in a particular browser.

## Deployment

Publish the static file `index.html` on a free static host. For GitHub Pages choose the main branch and the /docs folder. A separate flat release with index.html in the root can use that root instead. Serve over HTTPS, keep the link stable through judging and test it in a signed-out tab. Do not enable payments on a client-only page. This is a project demonstration.

The page is about 3.65 MB uncompressed, or 3.65 GB for 1,000 first loads. Browser inference uses no paid service. [Cloudflare Pages static asset pricing](https://developers.cloudflare.com/pages/functions/pricing/) and [GitHub Pages limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits) support a zero-hosting-cost demo within applicable terms. The fee illustration uses [Stripe Malaysia domestic card pricing](https://stripe.com/en-my/payments/pricing). These are planning assumptions. The [pilot notes](PILOT.md) describe authorizations and costs excluded from the static demo.

## Sources and credits

- Andy Koh, Addison Howard and Martyna Plomecka. [PetFinder.my – AI Fur Good](https://www.kaggle.com/competitions/petfinder-ai-fur-good), Kaggle, 2026.
- [Pawsitive Vibes Kuching](https://pawsitivevibesborneo.com/fundraisers/), accessed 20 December 2026. Only 31 public invoice amounts are used. No affiliation, fundraising relationship or endorsement is implied.
- [Karlan & List (2007)](https://doi.org/10.1257/aer.97.5.1774) motivates testing matching offers. No estimated effect is transferred to these scenarios.
- AI-assisted programming, drafting and illustrative pet portraits. No live PetFinder.my data. The walkthrough replays the event component using the same exported model and a scripted pointer. It is a simulated transaction.
- Original code and model are offered under MIT. Original documentation and presentation materials are offered under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The generated portraits can be reused with the project under CC BY 4.0 to the extent rights exist. DM Sans and Fraunces are distributed under their respective SIL Open Font Licenses alongside the fonts. Source facts and linked materials retain their original terms.
