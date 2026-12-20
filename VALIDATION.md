# How much work does the forecast do?

[Try the interactive replay](https://territoriasmeha8-rgb.github.io/pawlift-ai-fur-good/#replay) · [Reproduce the original training study](https://www.kaggle.com/code/aleksamirkhanyan/pawlift-forecasting-and-routing-rescue-pledges) · [See all paired intervals](replay.json)

PawLift can use a forecast even if the donor cares only about the largest bonus available today. If two splits release the same amount, which one leaves less sponsor money unused? Here we switch that tie-breaker on and off while keeping the rest of the allocator fixed.

## One gift, three possible futures

Try the original RM30 gift in the replay. Both plans use the same donor budget. The figures below are sponsor money above what would be released without this donor under identical future offers. Each pledge can pay only once.

| Future offers before expiry | Without the donor | Most now adds | Protect adds |
| --- | ---: | ---: | ---: |
| Nobody else gives | RM0 | RM55 | RM50 |
| Another donor offers Kopi RM20 | RM35 | RM20 | RM50 |
| Every target is met independently | RM85 | RM0 | RM0 |

For example, Kopi’s RM35 is paid in either plan if RM20 arrives later. That leaves only Oyen’s RM20 as an additional bonus under Most now. Protect unlocks Oyen, Luna and Milo for RM50. The RM30 difference belongs to this example. In the first row Most now wins instead. A later offer beyond the target makes no additional difference to that bonus.

## A second simulation with a different process

Run `node replay.cjs` with Node 20 or newer. It loads the unchanged 16-tree model and the exact production JavaScript allocator, then regenerates [replay.json](replay.json). This supplementary sensitivity study is separate from the original notebook’s 3,000 boards. Its results must not be pooled with those estimates.

- The generator draws 10,000 new four-case boards. It uses the notebook’s second group of invoice face values, budgets and RM5 steps. There are 29,952 active simulated challenges. All giving behavior, offers and outcomes are invented.
- Each channel has an hourly chance of receiving at most one gift. A recent burst lasts through the first six future hours. A common multiplier affects all four channels after the decision. This creates dependence within a board. The original notebook uses Poisson counts and a continuous latent rate.
- The fixed seed 2929301 creates 16,000 independent reference rows for a deadline-only forecast. Seed 2929302 creates test boards. Seed 2929303 supplies 1,000 paired bootstrap resamples for each comparison. The 95% percentile intervals resample whole boards. They quantify Monte Carlo variability conditional on this simulator, without accounting for model selection, real-world uncertainty or multiple comparisons.
- The planner sees only currently visible inputs. Traffic shifts affect future gifts after allocation. Each route gets the same realized stream. Quiet and surge multiply arrival probabilities by 0.35 and 3 respectively, capped at 1. Reversal deliberately turns high historical activity into low future activity and vice versa.
- In each scenario we score a sponsor bonus only if the target would have been missed without the donor and is met with the donor. The code checks identical spend across all methods and identical immediate bonus with and without the forecast tie-breaker on every board.

## Controls and results

Immediate only maximizes current bonuses, then completed bills and fewer splits. Most now adds a forecast tie-breaker just after the immediate reward. Deadline, Pace and Protect all maximize expected additional sponsor money with the same solver. Deadline uses a six-hour band and target. Pace uses smoothed 24-hour and six-hour arrival rates weighted 2 to 1 and a compound Poisson distribution. It gets the actual simulator ticket distribution, a strong assumption for a new rescue. Protect uses the unchanged trained forest.

| Traffic | Immediate only | Most now | Deadline | Pace | Protect |
| --- | ---: | ---: | ---: | ---: | ---: |
| Normal | 18.11 | 20.12 | 20.43 | 21.38 | 21.23 |
| Quiet | 28.65 | 30.64 | 30.54 | 29.85 | 31.28 |
| Surge | 9.14 | 10.44 | 11.08 | 11.96 | 11.41 |
| Reversal | 18.44 | 20.72 | 21.75 | 18.96 | 20.10 |

Values are mean additional sponsor RM by expiry per board. They exclude the donor amount and the bonuses that would have been paid anyway. Quiet conditions leave more opportunities to rescue a pledge.

- **Tie-breaking matters.** Under normal traffic the tie-breaker alone added RM2.014 on average (95% interval RM1.81 to RM2.23). Most now won 559 times, tied 9,384 times and lost 57 times. It maximized immediate sponsor RM throughout. It can close fewer bills than the alternative tie-breaker.
- **The forest has competition.** Protect beat Deadline by RM0.80 (RM0.62 to RM0.97) and Most now by RM1.11 (RM0.96 to RM1.30). The estimate against Pace was −RM0.15 (−RM0.31 to RM0.02). A clear advantage over Pace is unsupported. On normal-traffic expiry prediction, Brier scores were 0.197 for Deadline, 0.140 for Pace and 0.160 for the forest. Lower is better.
- **History can mislead.** With reversal, Protect lost RM0.62 against Most now (−RM0.83 to −RM0.41). The app defaults to Most now. In a pilot, test against a locally estimated Pace model and fall back to an immediate objective when recent activity becomes unreliable.

The experiment holds other donors’ behavior fixed, omits crowd-out and assumes separate sponsor pools for the four bills. It cannot demonstrate willingness to donate, sponsor recruitment or causal fundraising lift. See [the pilot protocol](PILOT.md) for a proposed measurement strategy.

## Implementation checks

Run `node impact.test.cjs` to enumerate the four initial target ranges across 16 inclusion masks, 10 budgets and both policies. Each of 38,400 policy outcomes is reconciled against independently summed threshold payouts. The test also checks impossible inputs and reserve accounting. [Run the browser checks](https://territoriasmeha8-rgb.github.io/pawlift-ai-fur-good/checks.html) to exercise the actual local interface in both languages.

## Donor control and changes in later support

**What if today's gift changes the next donor's decision?** [Run the additional decision study](DecisionStudy.ipynb) or open [the RM5 limit](https://territoriasmeha8-rgb.github.io/pawlift-ai-fur-good/#limit). This third evaluation uses its own random seeds. All results are synthetic.

The donor can keep Most now or choose a constrained alternative. The latter considers only allocations that lose at most one RM5 unit of immediate sponsor funds relative to the maximum. It switches only if forecast incremental sponsorship by expiry rises by at least RM5. The donor sees the split before confirmation. Future losses can exceed RM5 because the cap covers immediate funds only.

The comparison uses the original forest and the same bill, target and capacity rules. Direct enumeration in Python checks the more efficient JavaScript implementation. An exploratory panel compared forecasts on 30,000 new original-process boards and 20,000 alternate-process boards. The 5,906-byte challenger improved expiry prediction slightly in ordinary conditions but did worse when activity reversed. We kept the forest and fixed the two RM5 thresholds before the next panel.

### Fresh panel · 30,000 four-case boards

With later offers held fixed, the constrained policy changed 539 decisions. Compared with Most now its sponsor payouts by expiry were higher on 192 boards, equal on 29,647 and lower on 161. It gave up RM0.09 immediately on average and never more than RM5. Unconstrained Protect gave up RM3.50 immediately on average and as much as RM130. The policies serve different donor preferences.

| Chance a supported case loses all later offers | RM5 limit vs Most now, RM | 95% interval | Protect vs Most now, RM |
|---|---:|---:|---:|
| 0% | +0.232 | +0.185 to +0.279 | +1.135 |
| 25% | +0.157 | +0.112 to +0.202 | +0.443 |
| 50% | +0.091 | +0.048 to +0.133 | −0.194 |
| 100% | −0.034 | −0.070 to +0.003 | −1.403 |

Values are average differences in sponsor money by expiry per simulated gift across every board. A common draw for each bill determines whether support for it deters all subsequent gifts. Unselected bills keep their later offers. Rows reuse the same boards. Pointwise intervals use paired board differences and 1.96 standard errors. They quantify Monte Carlo variation, conditional on assumptions. These rates are hypothetical and no real donor response was observed. Full displacement removes evidence of a gain. Most now stays the default.

### Reproduction

Run all cells of the decision study, then run `node verify.cjs` in its output folder. Compare the generated `guard.js`, `guard-forest.json` and `guard-engine.js` with the repository's `guard.js`, `model.json` and `engine.js`. Tests cover 2,000 new boards and additional disabled cases and capacity limits. The browser also recalculates the selected quote at confirmation. Simulation is not authorization for payment.
