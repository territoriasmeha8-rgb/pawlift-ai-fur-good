# How often does a campaign go quiet?

[Try the four groups](https://territoriasmeha8-rgb.github.io/pawlift-ai-fur-good/#external) · [Run the notebook](FieldCheck.ipynb) · [Rebuild from the source](fieldcheck.py)

The donor planner asks whether other gifts will carry a case across a sponsor threshold. The simplest version is a threshold of one gift. We checked that part of the forecast against an independent historical record of civic crowdfunding.

**Key finding.** In the 146 later campaigns, a day with no gifts was followed by another quiet day 109 times out of 209. After three or more gifts the corresponding count was 26 of 175. The unchanged model predicted 55.0% and 12.2% for those groups. The observed rates were 52.2% and 14.9%.

## How the comparisons worked

The outcome is one when the next 24 hours contain zero qualifying gifts. Brier score is the mean squared difference between predicted probability and this outcome. Lower is better. AUROC measures how often a quiet day outranks an active day, with half credit for ties.

| Method | Brier | AUROC | Predicted quiet days |
| --- | ---: | ---: | ---: |
| Earlier quiet-day rate | 0.23426 | 0.50000 | 41.5% |
| Earlier rates in four gift count groups | 0.21477 | 0.68226 | 40.1% |
| PawLift, unchanged | **0.20682** | 0.69709 | 35.6% |
| PawLift recalibrated on earlier campaigns | 0.21256 | 0.69709 | 39.8% |
| Logistic regression on two recent counts, exploratory | 0.21241 | 0.69786 | 39.6% |
| Observed | | | 36.5% |

The forest trained entirely in the original simulation. The other methods use only the 310 earlier campaigns to estimate their parameters. The count rule uses 0, 1, 2 and 3+ previous gifts with one pseudo-observation of each outcome per group. Recalibration fits an intercept and slope to the log odds. The logistic comparator uses the logarithm of one plus each count. Both fits use a unit L2 penalty on slopes only.

**Uncertainty.** In 10,000 paired resamples of whole test campaigns, the forest reduced Brier error by 0.02744 versus the constant (95% percentile interval 0.01515 to 0.03979), and 0.00795 versus the count rule (0.00190 to 0.01385). The comparison with logistic regression was added after inspecting the first results. The difference of 0.00559 (−0.00017 to 0.01124) leaves a tie plausible. Recalibration increased error by 0.00574 (0.00049 to 0.01096). We kept the original forecast. Intervals condition on the fitted models, omit common calendar shocks and make no adjustment for multiple comparisons.

## Rebuild the 1,824 observations

1. Use the 487 projects in the coded campaign file. Restrict the event log to positive gifts with D_MATCHES and D_MATCHER both equal to NO. This drops matching payments and entries tagged with a matcher. Keep ordinary gifts that triggered matches. Include offers later returned to avoid conditioning on future success. Only timestamps, counts, matching indicators and positivity enter the event calculation.
2. Remove four campaigns without linked events, five with events preceding the recorded launch and four with under 25 days of coverage. Requiring future coverage and linked activity limits applicability to shorter, missing and never-funded campaigns. The event file also contains projects outside the coded cohort.
3. Assign by launch. Use 310 projects through May 2018 for comparisons and calibration, omit 18 launches in June so no training outcome crosses into testing, and evaluate 146 projects launched from July 2018 onward. Each project has equal weight.
4. At midnight 3, 10, 17 and 24 calendar days after the published date, count offers in the prior 24 hours and in the last six. Use timestamps as recorded. Include the start of each interval and exclude its end. Cap counts at 60 to respect the planner's range. Four windows across both cohorts needed capping. Score the following 24 hours. No campaign outcome or future count is a predictor.
5. With 24 hours left, the deployed model's first positive threshold returns the probability that total future gift units are below one. Each simulated gift is at least one unit, so the equivalent event is **zero arrivals**. No currency exchange or assumptions about real gift amounts are needed.

The 159 rows of [field.json](field.json) contain cohort (0 earlier or 1 later), previous 24-hour count, previous six-hour count, forest numerator out of 160,000, number of windows and number of quiet outcomes. The interface calculates the predictions afresh. Tests check every numerator against the JavaScript model. The public table omits individual times, identifiers, donor messages, project details and money amounts.

### Run from the repository root

The notebook includes the aggregate table and can recompute all point estimates offline with NumPy and Matplotlib. To rebuild the aggregates and campaign intervals, use the original CSV files outside the repository. Python checks the archive's published file checksums and verifies the aggregate table.

```sh
mkdir -p ../goteo-v3
curl -fsSL 'https://dataverse.harvard.edu/api/access/datafile/3677118?format=original' -o ../goteo-v3/campaigns.csv
curl -fsSL 'https://dataverse.harvard.edu/api/access/datafile/3767078?format=original' -o ../goteo-v3/gifts.csv
python fieldcheck.py ../goteo-v3
python build.py
node interface.test.cjs
```

## Where the evidence stops

A historical campaign record can check a prediction about timing. It cannot establish whether routing changes donor behavior, whether sponsor offers would be honored, or how much money reaches a clinic. These campaigns cover different causes and years. Sponsor markets, fundraising rules and audiences may differ substantially. Before using a forecast with actual donations, [run a local shadow study and a controlled pilot](PILOT.md). Immediate sponsorship remains the default in this demo.

## Credits

Enric Senabre Hidalgo and Enrique Rodríguez, [Goteo.org crowdfunding and match-funding campaigns in connection to Sustainable Development Goals](https://doi.org/10.7910/DVN/KTIX3D), Harvard Dataverse, version 3.0, CC0 1.0. We used the original donations detail v3 and coded campaign v2 files. Source platform [Goteo](https://www.goteo.org/). Variable definitions and collection context appear in M. Fuster Morell, E. Senabre Hidalgo and E. Rodríguez, [Scientific Data 7, 132 (2020)](https://doi.org/10.1038/s41597-020-0472-0). No endorsement or partnership is implied.
