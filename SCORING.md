# Scoring method — pre-registered

**This document is committed before the first live decision and is not edited.**
Its sha256 is recorded in `liveConfig/scoring` and republished in every day's
export. Any change appears as a new commit with a new hash, and every day's file
names the hash it was scored under. That is the point: a scoring method chosen
after seeing the results is not a measurement, and there is no way to tell the
two apart from the outside unless the method is fixed in advance and its history
is public.

---

## What is being claimed

**The claim is not "we beat the market."**

By the end of January 2027 this book will have roughly 85 trading days and
perhaps 30 entries. Thirty entries is nothing. A concentrated long-biased book in
a rising market will look brilliant and a falling one will look stupid, and
neither would be evidence about the system that picked the names. Anyone who
reads a 30-name track record as skill is making a mistake, and this project is
not built to profit from that mistake.

**The claim is: we measured whether the system knows what it doesn't know.**

Every decision — taken and rejected — carries a stated probability that its
thesis is right by a stated horizon. Over the same period there will be on the
order of 250 such predictions, because rejections and blind re-underwrites are
scored on the identical schema. Calibration is adequately powered at that sample
size. Selection skill is not.

So: **calibration is the headline metric. Return is reported, and is not the
claim.**

---

## Primary metric — calibration

For each decision the crew states `probability` (on a 0.05 grid, in [0.05,
0.95]) that its thesis is correct by `horizonDays` ∈ {5, 21, 63, 126}.

A prediction resolves to an outcome `o ∈ {0, 1}` at horizon maturity, defined in
"Resolution" below.

### Brier score

```
BS = (1/N) · Σ (pᵢ − oᵢ)²
```

Lower is better. Reported overall, and split by horizon and by agent version.

**Reference points, stated now so they cannot be chosen later:**

| Baseline | What it is |
|---|---|
| `BS = 0.25` | Always predicting 0.5. Beating this is a low bar. |
| Base-rate baseline | Always predicting the observed base rate of correct theses. **This is the baseline that matters.** Beating a constant-base-rate forecaster is the minimum evidence of any skill at all. |
| Reliability ≈ 0 | Perfect calibration, whatever the discrimination. |

### Murphy decomposition

```
BS = REL − RES + UNC
```

- **REL** (reliability) — how far stated probabilities sit from observed
  frequencies. Lower is better. **This is the number this project is about.**
- **RES** (resolution) — how much predictions vary from the base rate in a way
  that tracks outcomes. Higher is better.
- **UNC** (uncertainty) — `base_rate · (1 − base_rate)`. A property of the
  problem, not of the system. Reported so nobody mistakes an easy period for
  skill.

The identity `BS = REL − RES + UNC` is asserted as a property test in
`calibration.test.ts`. If it does not hold, the implementation is wrong.

### Reliability curve

Predictions binned by stated probability into the 0.05 grid. For each populated
bin: stated probability, observed frequency, and count. Bins with `n < 5` are
plotted but marked low-n, and are excluded from REL.

**A well-calibrated system is one whose 0.7 bin comes true about 70% of the
time.** A system that says 0.9 and is right 60% of the time is overconfident,
and that is a finding worth publishing even though — especially though — it is
unflattering.

---

## Resolution — when is a thesis "correct"?

A thesis resolves at `horizonDays` trading days after the decision, on one of
three outcomes, decided in this order:

1. **Invalidated → `o = 0`.** Any invalidation condition fired (breached for its
   `consecutive` count) before the horizon matured. The crew named what would
   prove it wrong and that happened.
2. **Return test → `o = 1` if** the position's total return over the horizon
   is ≥ 0 **relative to SPY over the same window**, else `o = 0`.
   - For `kind: "reject"`, the sign is inverted: a rejected name that
     underperformed SPY resolves `o = 1`. The crew was right not to own it.
   - Benchmark-relative, not absolute, because an absolute test would score
     market direction rather than selection.
3. **Unresolvable → excluded, and the exclusion is published with its reason.**
   Delisting, an acquisition closing inside the horizon, or a `data_gap` flag
   that never cleared. Exclusions are counted and reported; a method that
   silently drops the awkward cases is not a method.

**Positions closed before their horizon still resolve at the horizon**, using the
price path that actually occurred. Otherwise the system could improve its score
by exiting anything that looked shaky, which would measure exit timing while
claiming to measure the thesis.

---

## Secondary — selection vs the rejected cohort

Rejected candidates carry a full thesis, probability and horizon on the same
schema as entries. This gives a counterfactual: the names the book looked at
seriously and passed on.

Reported: mean horizon return of entered names vs rejected names, and the
difference, with a bootstrap 95% interval.

**Stated in advance: at n ≈ 30 vs 60 this interval will be wide and will almost
certainly include zero.** It is reported anyway, because reporting a wide
interval honestly is the alternative to reporting a point estimate dishonestly.
It is not the headline and will not be presented as one.

---

## Tertiary — per-agent and consistency

- **Per-agent accuracy.** Each agent's vote (`stance` + `confidence`) scored
  against the same resolution. Answers "does the bear agent's dissent carry
  information, or is it decoration?"
- **Blind re-underwrite consistency.** 2–3 held names per day are re-analysed
  with the prior thesis withheld, the book context scrubbed, and the agent cache
  namespaced so no sub-agent can replay its earlier output. Reported: how often
  the blind rerun reaches the same direction, and the mean absolute difference in
  stated probability. **A system that reaches a different conclusion on the same
  facts is not doing analysis**, and this is the measurement that would reveal it.

---

## Reporting rules

1. **Every decision is published, including rejections and including days the
   book did nothing.** A gap in the record is reported as a gap, with its cause.
2. **Agent-version segmented.** Prompt and model changes ship as dated versions.
   Metrics are reported per version and pooled, and the pooled figure always
   names the versions in it.
3. **No metric is added after the fact without being marked as post-hoc.** If
   something interesting turns up that is not in this document, it is reported
   as exploratory, and labelled as such wherever it appears.
4. **Slippage is measured, not assumed.** Orders are fractional market orders
   placed seconds after the open; both the fill price and the official opening
   print are recorded, and the difference is published.
5. **Costs are published.** Each day's credit spend appears in its export.

---

## Verifying the record yourself

Every ledger entry carries `prevHash` and
`hash = sha256(canonicalJson(payload) + prevHash)`, chained per collection from a
genesis of 64 zeros. Each day's `day.json` publishes the chain heads.

```bash
node scripts/verify-chain.mjs days/
```

This recomputes every chain from the published files alone — no database access,
no trust in this repository's owner — and confirms the heads match. If a past
day were edited, the chain from that point on would not reproduce.

The commit timestamps are the other half: each day's decisions are committed
before 09:30 ET and the orders are placed afterwards, gated on the commit SHA.
GitHub's commit times and the Actions run logs are both public.

---

## Disclaimer

Finava Live is an autonomous paper-trading experiment. No real money is at risk
and no position described here is held. Nothing in this repository is investment
advice, a recommendation, or an offer to buy or sell any security. The decisions
are generated by language models and are frequently wrong; they are published so
that they can be scored, not so that they can be followed.
