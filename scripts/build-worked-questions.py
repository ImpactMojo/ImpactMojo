#!/usr/bin/env python3
"""Worked questions on ten flagship courses, written between markers after the assessment.

Every figure in an answer is calculated here from data/practice/, so an answer cannot
drift from the file it names. The one exception is the coding exercise in the language
models course, whose counts are dummy and say so. --check fails if a page is stale.
"""
import csv, math, re, statistics as st, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
A, B = "<!-- worked-questions:start -->", "<!-- worked-questions:end -->"


def load(name):
    rows = []
    for r in csv.DictReader(open(ROOT / "data/practice" / name, encoding="utf-8")):
        out = {}
        for k, v in r.items():
            try: out[k] = float(v)
            except ValueError: out[k] = v or None
        rows.append(out)
    return rows


D, T, H, L, G = (load(f) for f in ("nfhs6-districts.csv", "state-tap-water.csv",
                                  "hdi-south-asia-2025.csv", "lok-sabha-2019-2024.csv", "gdp-growth-south-asia.csv"))
mean = st.mean
have = lambda *k: [d for d in D if all(d[x] is not None for x in k)]
f1 = lambda v: f"{v:.1f}".replace("-0.0", "0.0")
NFHS = 'district fact sheets of NFHS-6 (2023-24) and, for the earlier round, NFHS-5 (2019-21)'
FILE = lambda f: f'<a href="/data/practice/{f}">{f}</a>'
SRC_D = f'Figures: {NFHS}, in {FILE("nfhs6-districts.csv")}. Averages count each district once.'
SRC_L = f'Figures: Election Commission of India results, 2019 and 2024, in {FILE("lok-sabha-2019-2024.csv")}.'
SRC_H = f'Figures: UNDP, Human Development Report 2026, in {FILE("hdi-south-asia-2025.csv")}.'

# ---- causal
P = have("child_marriage", "child_marriage_2019")
P.sort(key=lambda d: -d["child_marriage_2019"])
n10 = len(P) // 10
top, low = P[:n10], P[-n10:]
cm19, cm23 = (lambda g: mean(d["child_marriage_2019"] for d in g)), (lambda g: mean(d["child_marriage"] for d in g))
won = lambda lo, hi: [x["won_2024"] for x in L if lo < x["margin_2019"] <= hi]
lost = lambda lo, hi: [x["won_2024"] for x in L if -hi <= x["margin_2019"] < -lo]
pc = lambda v: f"{100 * mean(v):.0f}%"
C = have("child_marriage", "child_marriage_2019", "schooling10_women", "schooling10_women_2019", "internet_women", "internet_women_2019")
dx = [d["schooling10_women"] - d["schooling10_women_2019"] for d in C]
dy = [d["child_marriage"] - d["child_marriage_2019"] for d in C]
slope = sum((x - mean(dx)) * (y - mean(dy)) for x, y in zip(dx, dy)) / sum((x - mean(dx)) ** 2 for x in dx)
cut = mean(dy) - slope * mean(dx)

causal = [
 ("The worst districts improved the most", "Regression to the mean",
  f"Take the {n10} districts where child marriage was highest in 2019-21. Their average fell from {f1(cm19(top))}% to {f1(cm23(top))}% by 2023-24. A programme had worked in many of them and claims the fall. What else would produce it, and what would you check first?",
  [f"The districts were picked because their 2019-21 figure was high. A district lands in that group partly because it is high and partly because its sample happened to come out high that year. The second part does not repeat, so the group's average falls at the next round with no programme at all.",
   f"The other end of the list shows it. The {n10} districts with the lowest figures went from {f1(cm19(low))}% up to {f1(cm23(low))}%. The average over all {len(P)} districts fell by {f1(cm19(P) - cm23(P))} points.",
   f"Compare the programme districts with districts that had equally high figures in 2019-21 and no programme. Both groups carry the same regression to the mean, so it cancels in the comparison."], SRC_D),
 ("Does winning a seat help you win it again?", "Regression discontinuity",
  f"Take the two leading parties of 2019 in each of {len(won(0, 100))} Lok Sabha seats. The winner took the seat again in 2024 in {pc(won(0, 100))} of cases. The runner-up took it in {pc(lost(0, 100))}. Is the gap the effect of holding the seat?",
  [f"No. Winners in 2019 were stronger in those seats before they won, and they were still stronger in 2024. The gap mixes that strength with any effect of holding the seat.",
   f"Look at close contests. Among seats decided by 5 points or less, the narrow winners won again in {pc(won(0, 5))} of cases and the narrow losers won in {pc(lost(0, 5))} ({len(won(0, 5))} seats). Parties on the two sides of such a result are about equally strong, so what is left is the effect of holding the seat, and it is close to nothing here.",
   f"With {len(won(0, 5))} seats the estimate is imprecise. Say that no advantage was found, and give the interval beside it."], SRC_L),
 ("What the change between two rounds can tell you", "First differences",
  f"Between the two survey rounds, the share of women with ten or more years of schooling rose by {f1(mean(dx))} points on average and child marriage fell by {f1(-mean(dy))} points. A colleague divides one by the other and says each point of schooling cuts child marriage by {-mean(dy) / mean(dx):.2f} points. What is wrong?",
  [f"The division gives schooling the credit for everything that changed between the rounds. Regress the change in child marriage on the change in schooling across the {len(C)} districts. The slope is −{-slope:.2f} and the constant is −{-cut:.2f}.",
   f"The constant is the fall expected in a district where schooling did not change: {-cut:.2f} points. The slope says that where schooling rose by one point more than elsewhere, child marriage fell by {-slope:.2f} points more.",
   "The slope is still an association. A district that opened a college may also have grown richer in the same years. Marriage also ends schooling, so the arrow can run the other way."], SRC_D),
]

# ---- mel
base = mean(d["stunted"] for d in have("stunted")) / 100
goal = base - .05
n0 = (1.959964 + .841621) ** 2 * (base * (1 - base) + goal * (1 - goal)) / .05 ** 2
V = have("full_vaccination", "full_vaccination_2019")
ch = lambda g: mean(d["full_vaccination"] - d["full_vaccination_2019"] for d in g)
bi, ot = [d for d in V if d["state"] == "Bihar"], [d for d in V if d["state"] != "Bihar"]
i19, i23 = mean(d["internet_women_2019"] for d in C), mean(d["internet_women"] for d in C)
mel = [
 ("How many children must you measure?", "Sample size",
  f"Stunting averages {100 * base:.0f}% across districts. Your nutrition programme hopes to bring it down by 5 percentage points. You will measure one group of children with the programme and one without. How many children do you need in each group for 80% power at the 5% level?",
  [f"For two proportions, n = (1.96 + 0.84)² × [p₁(1 − p₁) + p₂(1 − p₂)] ÷ (p₁ − p₂)². With p₁ = {base:.3f} and p₂ = {goal:.3f} this gives {math.ceil(n0):,} children in each group.",
   f"Children in the same village resemble each other, so a sample drawn by village carries less information. With a design effect of 1.5, an assumption you should replace with one from an earlier survey, the need is {math.ceil(n0 * 1.5):,} in each group.",
   f"If the budget covers 400 in each group, say before the baseline that a 5 point fall will probably be missed. Finding nothing would then say little about the programme."], SRC_D),
 ("Points and per cent", "Reporting change",
  f"The share of women who have used the internet rose from {f1(i19)}% to {f1(i23)}% between the rounds. One draft report says it rose by {i23 - i19:.0f}%. Another says {100 * (i23 / i19 - 1):.0f}%. Which is right?",
  [f"The rise is {f1(i23 - i19)} percentage points. Relative to where it began, it is a rise of {100 * (i23 / i19 - 1):.0f} per cent. The first draft used the right number with the wrong unit, and the second is correct.",
   f"Write both the start and the end figures. A reader can then work out either measure. A small base makes the relative figure look dramatic: a rise from 2% to 4% is also a rise of 100 per cent."], SRC_D),
 ("Did the drive raise vaccination?", "Contribution and comparison",
  f"Suppose a vaccination drive ran across Bihar between the two rounds. Full vaccination there rose by {ch(bi):.2f} points on average over {len(bi)} districts. In the {len(ot)} districts outside Bihar with both figures it rose by {ch(ot):.2f} points. What can the final report claim?",
  [f"The rise of {ch(bi):.2f} points is what happened. Taking away the rise elsewhere leaves {ch(bi) - ch(ot):.2f} points. That is the difference-in-differences estimate, and it assumes that Bihar would otherwise have moved as other districts did.",
   "Test that assumption with earlier rounds if you can. Bihar began from a lower level, and places that begin low often rise faster without help.",
   "The report can say that vaccination rose more in Bihar than elsewhere. To say that the drive caused it, add evidence on the steps between: sessions held, doses delivered and which children were reached."], SRC_D),
]

# ---- gender
def sm(state, k): return mean(d[k] for d in D if d["state"] == state and d[k] is not None)
def rng(state, k):
    g = sorted((d[k], d["district"]) for d in D if d["state"] == state and d[k] is not None)
    return g[0], g[-1], len(g)
bw, bm, tw, tm = sm("Bihar", "schooling10_women"), sm("Bihar", "schooling10_men"), sm("Tamil Nadu", "schooling10_women"), sm("Tamil Nadu", "schooling10_men")
mlo, mhi, mn = rng("Maharashtra", "child_marriage")
gender = [
 ("Is the gap a difference or a ratio?", "Measuring a gap",
  f"In Bihar {f1(bw)}% of women and {f1(bm)}% of men have ten or more years of schooling. In Tamil Nadu the figures are {f1(tw)}% and {f1(tm)}%. How much wider is the gap in Bihar?",
  [f"As a difference, the gap is {f1(bm - bw)} points in Bihar and {f1(tm - tw)} in Tamil Nadu. As a ratio, there are {100 * bw / bm:.0f} women for every 100 men at that level in Bihar and {100 * tw / tm:.0f} in Tamil Nadu, taking the two groups as equal in size.",
   "Both measures say that the gap is wider in Bihar. They can disagree over time. When the figures for women and men both rise, the ratio can improve while the difference grows.",
   "Choose one before you see the endline, write down why, and report the level for women beside it. A gap can also close because men's figures fall."], SRC_D),
 ("Two indicators that cannot be subtracted", "Denominators",
  "The same fact sheet reports women who married before 18 and teenage women who are already mothers or pregnant. A draft subtracts the second from the first to get girls who married early and have no child. Why is that wrong?",
  ["The denominators differ. Early marriage is asked of women aged 20 to 24, who can look back on the whole period before 18. Teenage motherhood is asked of women aged 15 to 19, many of whom are not yet 18.",
   "The two groups were also born in different years, so the first describes marriages from several years ago and the second describes the present.",
   "To get the figure the draft wants, use the unit-level file and ask both questions of the same women."],
  'Definitions: NFHS-6 district fact sheets, indicators on marriage and on women aged 15 to 19.'),
 ("What a state average hides", "Disaggregation",
  f"Maharashtra's districts average {f1(sm('Maharashtra', 'child_marriage'))}% for women who married before 18. A plan sets one target for the whole state. What does the district table show?",
  [f"The {mn} districts run from {f1(mlo[0])}% in {mlo[1]} to {f1(mhi[0])}% in {mhi[1]}. A single target asks nothing of the first and may be out of reach for the second.",
   "Set the target by district, and then ask who is behind the figure inside each district. The fact sheet does not split it by caste, wealth or disability. The unit-level data can, but the sample in one district is usually too small, so pool districts or rounds.",
   "Each district figure comes from a sample. Give its interval, and do not rank districts that are a few points apart."], SRC_D),
]

# ---- devecon
hd = {h["country"]: h for h in H}
def parts(c):
    h = hd[c]
    return ((h["life_expectancy"] - 20) / 65, (min(h["expected_schooling"] / 18, 1) + h["mean_schooling"] / 15) / 2,
            math.log(h["gni_per_capita_2021ppp"] / 100) / math.log(750))
hdi = lambda c: math.prod(parts(c)) ** (1 / 3)
for c in hd: assert abs(hdi(c) - hd[c]["published_hdi"]) < .0011, c
bl, be, by = parts("Bangladesh")
gr = lambda c, a, b: math.prod(1 + r[c] / 100 for r in G if a <= r["year"] <= b)
yrs = 10
gi, gp = gr("India", 2016, 2025), gr("Pakistan", 2016, 2025)
ai, ap = gi ** (1 / yrs) - 1, gp ** (1 / yrs) - 1
pl, pe, py = parts("Pakistan"); nl, ne, ny = parts("Nepal")
devecon = [
 ("Work out the Human Development Index", "Composite measures",
  f"In Bangladesh life expectancy is {f1(hd['Bangladesh']['life_expectancy'])} years, expected schooling {f1(hd['Bangladesh']['expected_schooling'])} years, mean schooling {f1(hd['Bangladesh']['mean_schooling'])} years and national income per head ${hd['Bangladesh']['gni_per_capita_2021ppp']:,.0f} in 2021 PPP dollars. Calculate the index.",
  [f"Health: (75.2 − 20) ÷ (85 − 20) = {bl:.3f}. Education: the average of 11.1 ÷ 18 and 7.1 ÷ 15 = {be:.3f}. Income: ln(9,071 ÷ 100) ÷ ln(75,000 ÷ 100) = {by:.3f}.",
   f"The index is the cube root of the three multiplied together: {hdi('Bangladesh'):.3f}. The published figure is {hd['Bangladesh']['published_hdi']:.3f}.",
   "The logarithm means that an extra $1,000 counts for more in a poor country than in a rich one. The cube root means that a high score on one part does not fully make up for a low score on another."], SRC_H),
 ("What small differences in growth add up to", "Compound growth",
  f"From 2016 to 2025 real GDP grew by {100 * ai:.1f}% a year on average in India and {100 * ap:.1f}% in Pakistan. How much larger was each economy at the end, and how long does each take to double at that rate?",
  [f"Multiply the ten yearly factors. India's output was {gi:.2f} times its 2015 level and Pakistan's was {gp:.2f} times.",
   f"Doubling time is ln 2 ÷ ln(1 + g): {math.log(2) / math.log(1 + ai):.0f} years at India's rate and {math.log(2) / math.log(1 + ap):.0f} at Pakistan's.",
   "These are growth rates of total output. Population also grew in both countries, so income per person rose by less. Use GDP per head before you say anything about living standards."],
  f'Figures: World Bank, World Development Indicators, annual GDP growth, in {FILE("gdp-growth-south-asia.csv")}.'),
 ("Richer, and lower on the index", "Income and human development",
  f"Pakistan's income per head (${hd['Pakistan']['gni_per_capita_2021ppp']:,.0f}) is a little above Nepal's (${hd['Nepal']['gni_per_capita_2021ppp']:,.0f}). Its Human Development Index is {hd['Pakistan']['published_hdi']:.2f} against {hd['Nepal']['published_hdi']:.2f}. Which part accounts for the gap?",
  [f"The income parts are almost the same: {py:.3f} for Pakistan and {ny:.3f} for Nepal. Health gives {pl:.3f} and {nl:.3f}. Education gives {pe:.3f} and {ne:.3f}, which is the widest gap.",
   f"Within education, mean schooling is alike ({f1(hd['Pakistan']['mean_schooling'])} and {f1(hd['Nepal']['mean_schooling'])} years). Expected schooling, which describes children now of school age, is {f1(hd['Pakistan']['expected_schooling'])} years against {f1(hd['Nepal']['expected_schooling'])}.",
   f"Give Pakistan Nepal's education score and its index becomes {(pl * ne * py) ** (1 / 3):.3f}. This is arithmetic on an index. It locates the gap and does not explain it."], SRC_H),
]

# ---- social protection
Q = have("stunted", "schooling10_women"); q = len(Q) // 4
need = {id(d) for d in sorted(Q, key=lambda d: -d["stunted"])[:q]}
by_s = sorted(Q, key=lambda d: d["schooling10_women"])
hit = len({id(d) for d in by_s[:q]} & need); half = len(Q) // 2; hit2 = len({id(d) for d in by_s[:half]} & need)
real, keep = 6000 / 1.05 ** 6, 6000 * 1.05 ** 6
socprot = [
 ("How many of the right districts does the rule reach?", "Targeting errors",
  f"A nutrition grant should reach the quarter of districts with the most stunting ({q} of {len(Q)}). Suppose the ministry has no recent stunting figures to hand, so it picks the {q} districts with the least schooling among women. How well does the rule do?",
  [f"{hit} of the {q} chosen districts belong to the worst quarter for stunting. The other {q - hit} high-stunting districts are missed, an exclusion error of {100 * (q - hit) / q:.0f}%. As many chosen districts do not belong, so the inclusion error is also {100 * (q - hit) / q:.0f}%.",
   f"The two errors are equal because the rule picks as many districts as there are in need. Choosing at random would find about {q * q / len(Q):.0f}.",
   "Most stunted children in a chosen district still need a second rule to find them, and that rule makes errors of its own."], SRC_D),
 ("Widen the net", "Coverage against cost",
  f"The grant is widened to the {half} districts with the least schooling among women. Which error falls, which rises, and is the change worth it?",
  [f"The rule now finds {hit2} of the {q} high-stunting districts, so the exclusion error falls from {100 * (q - hit) / q:.0f}% to {100 * (q - hit2) / q:.0f}%. But {half - hit2} of the {half} chosen districts are outside the worst quarter, so the inclusion error rises to {100 * (half - hit2) / half:.0f}%.",
   f"The number of districts covered doubles. On a fixed budget each district gets half as much. On a fixed grant the cost doubles, and each extra high-stunting district reached costs {(half - q) / (hit2 - hit):.1f} district grants.",
   "Which error matters more is a judgement about who bears it. A missed district loses the grant, while an extra district costs the treasury. Say which you chose and why."], SRC_D),
 ("A fixed transfer and rising prices", "Real value",
  "PM-KISAN began by paying a farming family ₹6,000 a year. Suppose prices rise by 5% a year. What is ₹6,000 worth after six years, and what payment would keep its value?",
  [f"Divide by 1.05 six times: ₹6,000 then buys what ₹{real:,.0f} bought at the start, a loss of {100 * (1 - real / 6000):.0f}%. To keep its value the payment would have to be ₹{keep:,.0f}.",
   "The 5% is an assumption for this exercise. For a real assessment use the Consumer Price Index for rural areas or for agricultural labourers, because the price of food weighs more in a poor household's budget.",
   "A transfer that is not indexed is cut a little every year without any decision being announced."],
  'The opening rate of ₹6,000 a year is from the PM-KISAN operational guidelines. The rate of price rise is assumed.'),
]

# ---- dataviz
tap = {t["state"]: t["tap_connection_pct"] for t in T}
x1, x2 = tap["Uttar Pradesh"], tap["Chhattisgarh"]
cm = [d["child_marriage"] for d in have("child_marriage")]
w = (max(cm) - min(cm)) / 5
bins = [0] * 5
for v in cm: bins[min(4, int((v - min(cm)) / w))] += 1
qs = st.quantiles(cm, n=5)
r1 = (x1 - 80) / (x2 - 80)
dataviz = [
 ("The axis that starts at 80", "Honest scales",
  f"A bar chart compares rural homes with a tap connection in Uttar Pradesh ({f1(x1)}%) and Chhattisgarh ({f1(x2)}%). Its axis starts at 80. How much does it exaggerate?",
  [f"The first bar is drawn {f1(x1 - 80)} units tall and the second {f1(x2 - 80)}, so it looks {r1:.1f} times as tall. The first figure is {x1 / x2:.2f} times the second.",
   f"Tufte's lie factor compares the size of an effect as drawn with its size in the data: {100 * (r1 - 1):.0f}% ÷ {100 * (x1 / x2 - 1):.1f}% = {(r1 - 1) / (x1 / x2 - 1):.0f}. An honest chart scores 1.",
   "Start a bar chart at zero, because the reader compares lengths. If the small difference is the point, use dots on a scale, where position carries the value and the axis need not begin at zero."],
  f'Figures: Jal Jeevan Mission, in the reply to a Lok Sabha question, in {FILE("state-tap-water.csv")}.'),
 ("Five colours for a map", "Class breaks",
  f"You are mapping child marriage across {len(cm)} districts in five shades. Child marriage runs from {f1(min(cm))}% to {f1(max(cm))}%. Compare five equal steps with five groups of equal size.",
  [f"Equal steps are {f1(w)} points wide and hold {', '.join(map(str, bins[:4]))} and {bins[4]} districts. Most of the map takes the two palest shades, and the {bins[4]} worst districts stand out.",
   f"Groups of equal size break at {', '.join(f1(v) for v in qs[:3])} and {f1(qs[3])}. Every shade is used equally, but the darkest one now covers everything from {f1(qs[3])}% to {f1(max(cm))}%, so a serious case and an extreme one look the same.",
   "Print the breaks in the legend whichever you use. For a map that asks where to act, breaks at round numbers that policy already uses are easier to defend than either."], SRC_D),
 ("One number for a lopsided spread", "Showing a distribution",
  f"The average district has a child marriage rate of {f1(mean(cm))}%, and the median is {f1(st.median(cm))}%. Why do they differ, and what should the chart show?",
  [f"A few districts with very high rates pull the average up. {sum(v < mean(cm) for v in cm)} of the {len(cm)} districts are below the average, so calling it typical would mislead.",
   "Draw a dot for every district along one line, or a histogram, and mark the median on it. A reader then sees the long tail, which is where the policy question lies.",
   "A bar showing the average alone would hide the spread and the districts that need attention."], SRC_D),
]

# ---- AI for impact
W = have("thin_women", "stunted")
true = [d["stunted"] >= 40 for d in W]
def rule(t, reg=None):
    z = [(d["thin_women"] >= t, y) for d, y in zip(W, true) if reg in (None, d["region"])]
    tp = sum(a and b for a, b in z)
    return tp, sum(a for a, _ in z), sum(b for _, b in z), len(z)
tp, fl, ps, nn = rule(22); acc = (tp + (nn - ps - (fl - tp))) / nn
tp2, fl2, _, _ = rule(26)
sf, nf = rule(22, "South"), rule(22, "Central")
fp = lambda r: (r[1] - r[0]) / (r[3] - r[2])
i30 = sum(d["internet_women_2019"] is not None and d["internet_women_2019"] < 30 for d in D)
i30n = sum(d["internet_women"] is not None and d["internet_women"] < 30 for d in D)
n19 = sum(d["internet_women_2019"] is not None for d in D)
devai = [
 ("High accuracy and no use", "Rare outcomes",
  f"In {ps} of {nn} districts at least 40% of young children are stunted. A simple model flags every district where 22% or more of women are thin. It finds {tp} of the {ps}. A rival model that flags nobody is {100 * (nn - ps) / nn:.0f}% accurate. Which is better?",
  [f"The model flags {fl} districts. Its recall is {tp} ÷ {ps} = {100 * tp / ps:.0f}% and its precision is {tp} ÷ {fl} = {100 * tp / fl:.0f}%. Counting right answers of both kinds, its accuracy is {100 * acc:.0f}%.",
   "The rival scores higher on accuracy because the outcome is rare, and it finds no district at all. Accuracy is the wrong measure here.",
   f"Ask a vendor for recall and precision at the rate found in your own area. A precision of {100 * tp / fl:.0f}% means that about {round(fl / tp)} districts must be visited to find one that qualifies."], SRC_D),
 ("Move the threshold", "Precision and recall",
  f"The team raises the cut-off to 26% to save on visits. The model now flags {fl2} districts and finds {tp2} of the {ps}. What was gained and what was lost?",
  [f"Precision goes from {100 * tp / fl:.0f}% to {100 * tp2 / fl2:.0f}% and recall from {100 * tp / ps:.0f}% to {100 * tp2 / ps:.0f}%. The change saves {fl - fl2} visits and misses {tp - tp2} more districts in need.",
   f"That is {(fl - fl2) / (tp - tp2):.0f} visits saved for each district missed. Whether it is a good trade depends on what a visit costs and what a missed district loses. The programme has to decide that, and the model cannot.",
   "Fix the cut-off on one set of districts and report its performance on another. A cut-off chosen on the same data looks better than it is."], SRC_D),
 ("One rule, different mistakes", "Checking errors by group",
  f"With the cut-off at 22%, what share of the districts below the 40% stunting line are flagged by mistake in the South and in the Central region?",
  [f"In the South {sf[1] - sf[0]} of {sf[3] - sf[2]} such districts are flagged, which is {100 * fp(sf):.0f}%. In the Central region it is {nf[1] - nf[0]} of {nf[3] - nf[2]}, or {100 * fp(nf):.0f}%.",
   "The same rule makes far more false alarms where thinness among women is common. Everyone was treated alike, and the mistakes still fall mostly on one region.",
   f"Drift adds to this. A rule fixed in 2019-21 to find districts where under 30% of women had used the internet picked out {i30} of {n19}. By 2023-24 it would find {i30n}. Check a model's errors by group, and check them again each year."], SRC_D),
]

# ---- language models
a_, b_, c_, d_ = 30, 20, 10, 140  # dummy counts, labelled in the question
N = a_ + b_ + c_ + d_
po = (a_ + d_) / N; pe_ = ((a_ + b_) * (a_ + c_) + (c_ + d_) * (b_ + d_)) / N ** 2
kap = (po - pe_) / (1 - pe_)
llms = [
 ("The model agrees with you 85% of the time", "Agreement beyond chance",
  f"You coded {N} open-ended survey answers for whether they mention distance to a clinic, and a language model coded the same answers. Dummy counts: both said yes {a_} times, only the model {b_}, only you {c_}, and both said no {d_} times. Is the model good enough?",
  [f"Raw agreement is ({a_} + {d_}) ÷ {N} = {100 * po:.0f}%. Most answers do not mention distance, so two coders who guessed at these rates would agree {100 * pe_:.0f}% of the time. Cohen's kappa is ({po:.2f} − {pe_:.2f}) ÷ (1 − {pe_:.2f}) = {kap:.2f}.",
   f"Take your codes as the standard. The model finds {a_} of your {a_ + c_} mentions, a recall of {100 * a_ / (a_ + c_):.0f}%. Of its {a_ + b_} yes codes, {a_} are right, a precision of {100 * a_ / (a_ + b_):.0f}%.",
   f"The model would report {100 * (a_ + b_) / N:.0f}% of answers mentioning distance where you found {100 * (a_ + c_) / N:.0f}%. Read the {b_ + c_} disagreements before you change the prompt. Some may show that your own rule was unclear."],
  'The counts are dummy, made for this exercise.'),
 ("98% right on every field", "Errors that build up",
  "A model reads 500 project reports and fills in 40 fields from each. Suppose that it gets each field right 98% of the time and that its errors are independent. How many reports come out with no error?",
  [f"The chance that all 40 are right is 0.98⁴⁰ = {.98 ** 40:.3f}, so about {500 * .98 ** 40:.0f} of the 500 reports are clean. The table holds 20,000 fields, and about {int(20000 * .02)} are wrong.",
   "Real errors are seldom independent. They gather in scanned pages, in tables and in one language, which leaves more reports clean and makes the bad ones worse.",
   "Decide which fields the findings rest on and check all of those by hand. For the rest, ask the model to quote the sentence it used, so that a person can check it quickly."],
  'The 98% and the independence of errors are assumptions made for this exercise.'),
 ("You checked 50 and found no mistakes", "How much to check",
  "You check 50 of the model's answers, drawn at random, and all are right. Can you write that it makes no errors? How many would you check to estimate an error rate of about 10% to within 3 points?",
  [f"No. If the true error rate were {100 * (1 - .05 ** (1 / 50)):.1f}%, a clean sample of 50 would still turn up one time in twenty. So the most you can say at 95% confidence is that the error rate is below about {100 * (1 - .05 ** (1 / 50)):.0f}%. Dividing 3 by the number checked gives nearly the same answer.",
   f"For the second part, n = 1.96² × 0.10 × 0.90 ÷ 0.03² = {math.ceil(1.96 ** 2 * .09 / .0009)}.",
   "Draw the sample separately in each language and type of document. An overall error rate can hide a poor one in the smallest group."],
  'These are standard results for a proportion. No data are used.'),
]

# ---- public policy
full = [t for t in T if t["tap_connection_pct"] == 100]
pw = [t for t in full if t["power_hours_rural"] is not None]
short = sorted((t["power_hours_rural"], t["state"]) for t in pw if t["power_hours_rural"] < 20)
tt = {t["state"]: t for t in T}
close = len(won(0, 5)); seats = len(won(0, 100))
rich = tt["Kerala"]; poor = tt["Bihar"]
pubpol = [
 ("Every home has a tap", "Outputs and outcomes",
  f"{len(full)} states and union territories report that every rural home has a tap connection. A minister wants to announce that the water problem is solved there. What would you ask first?",
  [f"A connection is an output. The outcome is water that comes every day, in enough quantity and safe to drink. Ask for figures on hours of supply, quantity and quality tests.",
   f"Supply also needs electricity for the pumps. Of the {len(pw)} of these places with a figure for rural power, {len(short)} report fewer than 20 hours a day: {' and '.join(f'{s} ({f1(h)})' for h, s in short)}.",
   "The figure is reported by the states. Compare it with a household survey that asks families where they fetched water yesterday."],
  f'Figures: Jal Jeevan Mission and Ministry of Power, in replies to Parliament, in {FILE("state-tap-water.csv")}.'),
 ("Is it only a matter of money?", "Capacity and resources",
  f"Kerala's output per person is ₹{rich['gsdp_per_head_rs']:,.0f} a year and Bihar's is ₹{poor['gsdp_per_head_rs']:,.0f}. Rural tap connections stand at {f1(rich['tap_connection_pct'])}% and {f1(poor['tap_connection_pct'])}%. Does this show that Bihar governs better?",
  [f"It shows that income does not settle the matter. Kerala is {rich['gsdp_per_head_rs'] / poor['gsdp_per_head_rs']:.1f} times as rich per person and has far fewer connections.",
   "Start with need. Many homes in Kerala have a well in the yard, so a pipe adds less there. Terrain, how close homes stand, and the year each state began its own scheme also differ.",
   "Two states cannot separate these causes. Use the comparison to raise the question, then follow the policy in each state: who decided, who paid and who maintains the pipes."],
  f'Figures: Jal Jeevan Mission, and MoSPI for state output per person, in {FILE("state-tap-water.csv")}.'),
 ("Where would a small swing matter?", "Political incentives",
  f"Among the {seats} Lok Sabha seats in the file, {close} were won in 2019 by 5 points or less. A policy brief says that governments send projects to close seats. What would you need to test it?",
  [f"Close seats are {100 * close / seats:.0f}% of the file. If projects were spread evenly over seats, about that share would go to them. Compare the share they got with this figure.",
   "Then rule out other reasons. Close seats may be poorer, larger or in states the ruling party holds. Compare close seats with safe seats in the same state and of similar need.",
   "Look at timing as well. If projects are sent to win votes, the difference should grow as an election comes near. If it is steady, the story is probably another one."], SRC_L),
]

# ---- Power BI
bys = {}
for d in have("child_marriage"): bys.setdefault(d["state"], []).append(d["child_marriage"])
ms = mean(mean(v) for v in bys.values())
hi = [d for d in have("child_marriage") if d["child_marriage"] >= 40]; hib = sum(d["state"] == "Bihar" for d in hi)
bih = len(bys["Bihar"]); blank = sum(d["child_marriage_2019"] is None for d in D)
wrong = mean(d["child_marriage"] - (d["child_marriage_2019"] or 0) for d in D); right = cm23(P) - cm19(P)
powerbi = [
 ("Two cards that should agree", "Averages of averages",
  f"One card shows AVERAGE of child marriage over the district table: {f1(mean(cm))}%. Another averages a table of state averages and shows {f1(ms)}%. Which is wrong?",
  [f"Neither sum is wrong. The first gives every one of the {len(cm)} districts the same weight. The second gives every one of the {len(bys)} states and union territories the same weight, so Lakshadweep, with one district, counts as much as Bihar, with {bih}.",
   "Neither is the rate for India. That needs the number of women aged 20 to 24 in each district as a weight: DIVIDE( SUMX( Districts, Districts[rate] * Districts[women] ), SUM( Districts[women] ) ). The fact sheets do not give that number, so take it from another source or label the card as a district average.",
   "Write the weight into the title of the card. Most arguments over two dashboards come down to it."], SRC_D),
 ("What share are in Bihar?", "Filter context",
  f"In {len(hi)} districts child marriage is 40% or more. With a slicer set to Bihar, a card for the state's share of those districts reads 100%. It should read {100 * hib / len(hi):.0f}%. What went wrong?",
  [f"The slicer filters both halves of the division. The top counts Bihar's {hib} districts and the bottom counts the same {hib}, so the answer is always 100%.",
   "Remove the state filter from the bottom half: DIVIDE( [High districts], CALCULATE( [High districts], ALL( Districts[state] ) ) ). ALL ignores the slicer and gives the total over the whole table.",
   f"If the report also has a slicer for region, use ALLSELECTED in its place when the reader should see a share of what is selected. Test the card with a figure you have worked out by hand, here {hib} ÷ {len(hi)}."], SRC_D),
 ("The change that came out as a rise", "Blanks and zeros",
  f"A measure subtracts the 2019-21 figure from the 2023-24 one and averages the result. It says that child marriage changed by −{-wrong:.1f} points. The right answer is −{-right:.1f}. The earlier round has no figure for {blank} districts. What happened?",
  [f"DAX treats a blank as zero in a subtraction. For the {blank} districts with no earlier figure, the whole of the 2023-24 rate was counted as a rise.",
   f"Keep only the rows with both figures: AVERAGEX( FILTER( Districts, NOT ISBLANK( Districts[rate_2019] ) ), Districts[rate] - Districts[rate_2019] ). That leaves {len(P)} districts.",
   "Put the number of districts used in the subtitle. Many of the missing districts were created after the earlier survey, so they are not missing at random."], SRC_D),
]

PAGES = {"courses/causal/index.html": causal, "courses/mel/index.html": mel, "courses/gender-mel/index.html": gender,
         "courses/devecon/index.html": devecon, "courses/social-protection/index.html": socprot, "courses/dataviz/index.html": dataviz,
         "courses/devai/index.html": devai, "courses/llms/index.html": llms, "courses/pubpol/index.html": pubpol,
         "courses/powerBI/powerbi.html": powerbi}


def block(qs):
    amp = lambda t: re.sub(r"&(?!\w+;|#)", "&amp;", t)
    out = [A, '<section class="wq" id="worked-questions" aria-labelledby="wq-h">',
           '<h2 id="wq-h">Worked questions</h2>',
           '<p class="wq-lead">Try each on paper first. The answers show the working.</p>']
    for t, k, q_, ans, src in qs:
        out += ['<details class="cl-fold">', f'<summary><h3>{amp(t)}</h3><span class="cl-n">{k}</span></summary>',
                f'<div><p>{amp(q_)}</p>', '<details class="wq-ans"><summary>Show the answer</summary>',
                *(f'<p>{amp(p)}</p>' for p in ans), f'<p class="wq-src">{src}</p>', '</details></div>', '</details>']
    return "\n".join(out + ["</section>", B])


def main():
    stale = []
    for path, qs in PAGES.items():
        f = ROOT / path; s = f.read_text(encoding="utf-8"); b = block(qs)
        if A in s:
            new = s[:s.index(A)] + b + s[s.index(B) + len(B):]
        else:
            i = s.index("</section>", s.index('id="course-assessment"', s.index("<main"))) + len("</section>")
            new = s[:i] + "\n" + b + s[i:]
        if new != s:
            stale.append(path)
            if "--check" not in sys.argv: f.write_text(new, encoding="utf-8")
    if "--check" in sys.argv and stale:
        sys.exit("FAIL - run python3 scripts/build-worked-questions.py: " + ", ".join(stale))
    print(f"PASS - {sum(map(len, PAGES.values()))} worked questions on {len(PAGES)} courses" + ("" if "--check" in sys.argv else f", {len(stale)} pages written"))


if __name__ == "__main__":
    main()
