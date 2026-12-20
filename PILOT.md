# From a demo to a small rescue pilot

## What is working

A deterministic local planner, three allocation policies, a receipt, editable cases, local caps, one-time bonus state, a sponsor-risk preview and a scenario calculator. Everything resets on reload. A presenter view is isolated from the donor session. Neither has authority over money.

[The sponsor round](SPONSOR.md) lets a business test a fixed cap, compare possible payouts and close an isolated round. A demo URL reconstructs an example only. A pilot would need a server-issued round reference, verified sponsor identity and cleared funds, clinic-approved offer terms, a deadline based on server time, and an audit trail shared across visitors. A link must never confer settlement authority. A sponsor should see a shortfall scenario and explicitly approve every offer before it becomes visible.

The separate SQLite example in `settlement.py` tests atomic multi-bill changes. It expects a trusted, stored quote, prior payment-provider verification, an immutable sponsor reserve per bill and amounts in RM5 units. It rejects stale revisions, duplicate bill rows, invoice overflow, payment mismatches, expired bonuses and replayed event or charge IDs. Its disbursement rows are simulated allocations, never bank transfers. It is not connected to the static page. Run the tests on disposable data only.

## What a sponsor can inspect

The Receipts view shows a simulated reserve for each bill. Reserved = released + held + returned. Opening amount due = gifts + released + amount still due. The CSV retains earlier bills when a case is replaced. Each new example gets a fresh ID. Money remaining on an archived offer counts as returned. Page views and shares earn nothing. Every change is local and can be discarded.

A small business could sponsor one named invoice with a fixed maximum, a deadline, and an agreed policy for unused funds. A rescue would provide a redacted receipt and a statement reconciling reserved, paid and unused money. A first sponsor test should record how many prospects agree to a fixed cap, how many reserves actually settle and whether sponsors renew. Count no promised or held money in net funding.

## Proposed live process

1. A participating rescue and clinic verify beneficiary identity, bank details and invoice ownership through a second channel. A reviewer checks for duplicates across rescuers and removes personal details. Sponsor funding must settle before publication. Each promise has its own balance and expiry. Show the terms, unclaimed-balance policy and cancellation rights.
2. A visitor chooses eligible cases. Show the exact donor charge and estimated bonuses separately. Store a short-lived server-side quote and place temporary holds on invoice capacity and sponsor reserves in one transaction. Record consent. Use a hosted payment page, never a card field in this app.
3. The server validates the provider's signed notification, retrieves settlement state and matches merchant, amount, currency and intent. Limit requests per client and intent, rate-limit reservation creation, expire holds, and flag clusters of small repeated charges or sponsor self-funding. No rewards for clicks. A frontend event cannot release money.
4. Apply the ledger transaction once under the unique event and charge IDs. A mismatch or late payment goes to reconciliation and, where needed, a refund. Never substitute another animal without consent. Retain records of retries and investigate duplicate invoice references. Reconcile the ledger to actual funds daily.
5. After checks, a rescue pays the clinic against the named invoice. The sponsor receives an aggregate, redacted reconciliation report. Publish the redacted paid invoice to donors. Handle disputes with corrective ledger entries and a reserve. Stop new promises if sponsor funds or verification lapse. Unclaimed sponsor balances follow the written agreement. Clinical decisions stay with the rescue and veterinarian.

Before any pilot, review applicable fundraising, privacy, safeguarding, payment-provider and tax requirements locally. Set access controls, minimization and retention rules. Separate donors' personal data from analytics. Do not treat simulated receipts as proof of payment.

## Measure real impact

The [Goteo check](FIELD.md) covers only the arrival of gifts over one day. Run a shadow forecast first on permission-cleared, timestamped data. Record past-only snapshots and censored cases. Split by rescue and time. Check calibration, missingness and distribution shifts. Disable the forecasted route if the inputs fall outside the supported range or calibration degrades.

Randomize independent sponsor pools or matched rescue-weeks with separate reserves. Compare Most now with Protect pledges and retain a direct-giving comparison where feasible. Pre-register the outcome, minimum worthwhile difference, pilot duration and stopping rule after obtaining baseline variance. Study net settled RM per eligible visitor after fees, refunds and displaced gifts. Also measure raw bonus use, matched bill completion, concentration by rescue, checkout abandonment, verification time and disputes. Follow all challenges through expiry and refunds. Do not count a sponsor dollar twice or describe earlier payout as new income.

## Monthly unit economics

For 1,000 active visitors, the static demo estimates RM0 for hosting on a qualifying free plan plus RM0 for paid inference. It collects zero ringgit. In the illustrative pilot below, each donor pays once, sponsor deposits are fee-free transfers and the operator covers fees separately so the full amount can reach bills. Card fees assume 3% plus RM1. There is no observed conversion rate.

| Scenario | Donors × mean gift | Sponsor reserve × fraction released | Gross RM | Card fees RM | After fees RM |
| --- | --- | --- | ---: | ---: | ---: |
| No gifts | 0 × 25 | 0 | 0 | 0 | 0 |
| Small pilot | 5 × 15 | 100 × 25% | 100 | 7.25 | 92.75 |
| Example | 20 × 25 | 300 × 80% | 740 | 35 | 705 |
| Larger pilot | 40 × 30 | 500 × 90% | 1,650 | 76 | 1,574 |

If a live service requires RM100 per month in additional fixed costs, the small scenario would fall RM7.25 short. The example would have RM605 left before staff time, refunds, taxes, foreign exchange, compliance and other operations. RM100 is a sensitivity assumption and not a provider quote. No scenario assumes the simulated policy lift increases conversion. Actual sponsor release cannot exceed the reserved balance or eligible remaining bills.
