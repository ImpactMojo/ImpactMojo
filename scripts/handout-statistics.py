#!/usr/bin/env python3
"""Print the statistics quoted in the data and case-study handouts.

The handouts work from three files in data/practice/ and from published papers.
Everything that is computed, and not copied from a paper, is computed here, so
a figure in a handout can be traced to a line of this output.

    pip install numpy pandas scipy statsmodels linearmodels rdrobust
    python3 scripts/handout-statistics.py            # everything
    python3 scripts/handout-statistics.py ols fe     # named parts

It is not run in CI, which installs none of these packages. Run it after a
change to a practice file and compare the output with the sheets.
"""
import sys
import warnings
from pathlib import Path

import numpy as np
import pandas as pd
import scipy.stats as st
import statsmodels.api as sm
import statsmodels.formula.api as smf
from statsmodels.stats.diagnostic import het_breuschpagan
from statsmodels.stats.multicomp import pairwise_tukeyhsd
from statsmodels.stats.outliers_influence import OLSInfluence, variance_inflation_factor

warnings.filterwarnings("ignore")
ROOT = Path(__file__).resolve().parent.parent / "data" / "practice"
D = pd.read_csv(ROOT / "nfhs6-districts.csv")
D["eag"] = D.state.isin(["Bihar", "Jharkhand", "Madhya Pradesh", "Chhattisgarh", "Odisha",
                         "Rajasthan", "Uttar Pradesh", "Uttarakhand"]).astype(int)
T = pd.read_csv(ROOT / "state-tap-water.csv")
L = pd.read_csv(ROOT / "lok-sabha-2019-2024.csv")


def show(title, res):
    print(f"\n-- {title}")
    ci = res.conf_int()
    for n in res.params.index:
        print(f"   {n:34s} b={res.params[n]:9.4f} se={res.bse[n]:8.4f} t={res.tvalues[n]:7.2f} "
              f"p={res.pvalues[n]:.4g} ci=({ci.loc[n].iloc[0]:.4f}, {ci.loc[n].iloc[1]:.4f})")
    print(f"   n={int(res.nobs)} R2={res.rsquared:.4f} adj={getattr(res, 'rsquared_adj', float('nan')):.4f} "
          f"F={np.squeeze(res.fvalue) if res.fvalue is not None else float('nan'):.2f} aic={res.aic:.1f}")


def anova(col, by, data):
    d = data[[col, by]].dropna()
    g = [x[col].values for _, x in d.groupby(by)]
    F, p = st.f_oneway(*g)
    grand = d[col].mean()
    ssb = sum(len(x) * (x.mean() - grand) ** 2 for x in g)
    ssw = sum(((x - x.mean()) ** 2).sum() for x in g)
    k, n = len(g), len(d)
    print(f"\n-- ANOVA {col} by {by}: F({k-1},{n-k})={F:.2f} p={p:.3g} SSB={ssb:.1f} SSW={ssw:.1f} "
          f"MSB={ssb/(k-1):.2f} MSW={ssw/(n-k):.2f} eta2={ssb/(ssb+ssw):.3f} grand={grand:.2f} "
          f"crit={st.f.ppf(.95, k-1, n-k):.2f}")
    print(d.groupby(by)[col].agg(["count", "mean", "median", "std", "min", "max"]).round(2).to_string())
    # Welch
    w = np.array([len(x) / x.var(ddof=1) for x in g]); m = np.array([x.mean() for x in g])
    mw = (w * m).sum() / w.sum(); ns = np.array([len(x) for x in g])
    lam = ((1 - w / w.sum()) ** 2 / (ns - 1)).sum()
    Fw = ((w * (m - mw) ** 2).sum() / (k - 1)) / (1 + 2 * (k - 2) / (k**2 - 1) * lam)
    df2 = (k**2 - 1) / (3 * lam)
    H, ph = st.kruskal(*g); W, pw = st.levene(*g)
    print(f"   Welch F({k-1},{df2:.1f})={Fw:.2f} p={st.f.sf(Fw, k-1, df2):.3g}; Kruskal-Wallis H={H:.2f} "
          f"p={ph:.3g} eps2={(H-k+1)/(n-k):.3f}; Levene W={W:.2f} p={pw:.3g}")
    print(pairwise_tukeyhsd(d[col], d[by]).summary().as_text())


def r(a, b, data=D):
    d = data[[a, b]].dropna()
    c, p = st.pearsonr(d[a], d[b]); s, _ = st.spearmanr(d[a], d[b]); n = len(d)
    z = np.arctanh(c); lo, hi = np.tanh([z - 1.96 / (n - 3) ** .5, z + 1.96 / (n - 3) ** .5])
    print(f"   r({a}, {b}) = {c:.3f} (95% CI {lo:.3f}, {hi:.3f}; p={p:.3g}; n={n}; r2={c*c:.3f}; "
          f"t={c*((n-2)/(1-c*c))**.5:.2f}) spearman={s:.3f}")


def three_states():
    d = D[D.state.isin(["Uttar Pradesh", "Bihar", "Rajasthan"])]
    v = ["stunted", "schooling10_women", "child_marriage", "anc4", "thin_women"]
    print(d[v].describe().round(2).to_string())
    for x in v[1:]:
        r("stunted", x, d)
    print("   critical r, n=146:", round(1.976 / (144 + 1.976**2) ** .5, 3))
    anova("stunted", "state", d)
    m = smf.ols("stunted ~ schooling10_women + anc4 + child_marriage + thin_women", d).fit()
    show("stunted, three states", m)
    x = dict(schooling10_women=50, anc4=60, child_marriage=15, thin_women=20)
    pr = m.get_prediction(pd.DataFrame([x])).summary_frame()
    print("   prediction", x, pr.round(2).to_dict("records"))
    z = (d[v] - d[v].mean()) / d[v].std()
    show("standardised", smf.ols("stunted ~ schooling10_women + anc4 + child_marriage + thin_women", z).fit())


def ols():
    d = D.dropna(subset=["child_marriage", "schooling10_women", "internet_women"])
    print(d[["child_marriage", "schooling10_women", "internet_women", "electricity"]].describe().round(2).to_string())
    f = "child_marriage ~ schooling10_women"
    show("simple", smf.ols(f, d).fit())
    m = smf.ols(f + " + internet_women + electricity", d).fit(); show("controls", m)
    print("   BP", [round(float(x), 4) for x in het_breuschpagan(m.resid, m.model.exog)[:2]])
    g = d.state.astype("category").cat.codes
    show("controls, HC1", smf.ols(f + " + internet_women + electricity", d).fit(cov_type="HC1"))
    show("controls, clustered by state", smf.ols(f + " + internet_women + electricity", d).fit(
        cov_type="cluster", cov_kwds={"groups": g}))
    s = smf.ols(f + " + internet_women + electricity + C(state)", d).fit(cov_type="cluster", cov_kwds={"groups": g})
    for n in ["schooling10_women", "internet_women", "electricity"]:
        print(f"   state FE, clustered: {n} b={s.params[n]:.4f} se={s.bse[n]:.4f} p={s.pvalues[n]:.3g}")
    print("   n", int(s.nobs), "states", d.state.nunique(), "R2", round(s.rsquared, 4))
    # omitted variable bias, exact
    a = smf.ols("child_marriage ~ schooling10_women", d).fit().params.iloc[1]
    b = smf.ols("child_marriage ~ schooling10_women + internet_women", d).fit().params
    c = smf.ols("internet_women ~ schooling10_women", d).fit().params.iloc[1]
    print(f"   OVB: short {a:.4f} = long {b['schooling10_women']:.4f} + {b['internet_women']:.4f} x {c:.4f}")


def rdd():
    d = L[L.margin_2019.abs() > 0]
    print("   rows", len(d), "seats", len(d) // 2)
    for h in [5, 10, 15, 20]:
        w = d[d.margin_2019.abs() <= h].copy(); w["win"] = (w.margin_2019 > 0).astype(int)
        cl = {"groups": (w.state + w.pc).astype("category").cat.codes}
        m = smf.ols("won_2024 ~ win * margin_2019", w).fit(cov_type="cluster", cov_kwds=cl)
        m2 = smf.ols("share_2024 ~ win * margin_2019", w).fit(cov_type="cluster", cov_kwds=cl)
        print(f"   h={h:2d} n={len(w)}: held seat {m.params['win']:.3f} (se {m.bse['win']:.3f}, p {m.pvalues['win']:.2f}); "
              f"share {m2.params['win']:.2f} (se {m2.bse['win']:.2f}, p {m2.pvalues['win']:.2f}); "
              f"means below/above {w[w.win==0].won_2024.mean():.3f}/{w[w.win==1].won_2024.mean():.3f}")
    try:
        from rdrobust import rdrobust
        for y in ["won_2024", "share_2024"]:
            q = rdrobust(d[y], d.margin_2019)
            print("  ", y, "coef", q.coef.round(3).values.ravel(), "robust ci", q.ci.round(3).values.tolist()[-1],
                  "p", q.pv.round(3).values.ravel(), "h", q.bws.round(2).values.tolist(), "Nh", q.N_h)
    except ImportError:
        print("   rdrobust not installed")


def fe():
    from linearmodels.panel import PanelOLS, PooledOLS, RandomEffects
    a = D.reset_index().rename(columns={"index": "id"})
    p = pd.concat([
        a[["id", "state"]].assign(year=y, cm=a["child_marriage" + s], sch=a["schooling10_women" + s],
                                  net=a["internet_women" + s])
        for y, s in ((2020, "_2019"), (2024, ""))]).dropna()
    p = p[p.groupby("id").id.transform("size") == 2]
    print("   districts", p.id.nunique(), p.groupby("year")[["cm", "sch", "net"]].mean().round(2).to_dict())
    p["st"] = p.state.astype("category").cat.codes
    q = p.set_index(["id", "year"]); X = sm.add_constant(q[["sch"]])
    cl = q[["st"]]
    for n, m in (("pooled", PooledOLS(q.cm, X)), ("district FE", PanelOLS(q.cm, X, entity_effects=True)),
                 ("two-way FE", PanelOLS(q.cm, X, entity_effects=True, time_effects=True)),
                 ("random effects", RandomEffects(q.cm, X))):
        f = m.fit(cov_type="clustered", clusters=cl); u = m.fit()
        print(f"   {n:15s} b={f.params['sch']:.4f} se(state)={f.std_errors['sch']:.4f} p={f.pvalues['sch']:.3g} "
              f"plain se={u.std_errors['sch']:.4f} n={f.nobs} within R2={f.rsquared_within:.3f}")
        if n == "district FE": b1, v1 = u.params["sch"], u.cov.loc["sch", "sch"]
        if n == "random effects": b0, v0 = u.params["sch"], u.cov.loc["sch", "sch"]
    H = (b1 - b0) ** 2 / (v1 - v0); print(f"   Hausman chi2(1)={H:.2f} p={st.chi2.sf(H, 1):.3g}")
    w = p.pivot(index="id", columns="year"); dy = w.cm[2024] - w.cm[2020]; dx = w.sch[2024] - w.sch[2020]
    # linearmodels counts one parameter per district in the two-way model although districts sit inside
    # states, which gives 0.055. The first difference is the same estimate and gives what R and Stata print.
    fd = sm.OLS(dy, sm.add_constant(dx)).fit(cov_type="cluster", cov_kwds={"groups": p.drop_duplicates("id").set_index("id").st.loc[dy.index]})
    print("   first difference", fd.params.round(4).tolist(), "se(state)", round(float(fd.bse.iloc[1]), 4), "<- the two-way standard error on the sheet")


def tap():
    t = T.rename(columns={"tap_connection_pct": "tap", "gsdp_per_head_rs": "gsdp", "power_hours_rural": "power"})
    t["gsdp_k"] = t.gsdp / 1000; t["lg"] = np.log(t.gsdp)
    print(t[["tap", "gsdp_k", "power"]].describe().round(2).to_string())
    r("tap", "gsdp_k", t); r("tap", "lg", t); r("tap", "power", t)
    x = t[~t.state.isin(["Kerala", "West Bengal", "Jharkhand", "Rajasthan"])]; r("tap", "lg", x)
    anova("tap", "region", t)
    show("tap on gsdp (Rs thousand)", smf.ols("tap ~ gsdp_k", t).fit())
    m = smf.ols("tap ~ gsdp_k", t.dropna(subset=["gsdp_k"])).fit(); i = OLSInfluence(m)
    o = t.dropna(subset=["gsdp_k"]).assign(fit=m.fittedvalues, res=m.resid, std=i.resid_studentized_internal,
                                           cook=i.cooks_distance[0])
    print(o.sort_values("cook", ascending=False).head(6)[["state", "tap", "gsdp_k", "fit", "res", "std", "cook"]].round(3).to_string())
    print("   predict 200:", round(m.params.iloc[0] + 200 * m.params.iloc[1], 1), "states at 100:", (t.tap == 100).sum())


def trials():
    import math
    a = {"control": (50, 860), "camp": (68, 379), "camp+lentils": (148, 382)}
    tab = np.array([[y, n - y] for y, n in a.values()])
    c, p, df, e = st.chi2_contingency(tab, correction=False)
    print("   Udaipur chi2", round(c, 2), "df", df, "p", p, "expected", e.round(1).tolist(), "V", round((c / tab.sum()) ** .5, 3))
    for x, y in (("camp", "control"), ("camp+lentils", "control"), ("camp+lentils", "camp")):
        (y1, n1), (y0, n0) = a[x], a[y]; p1, p0 = y1 / n1, y0 / n0
        se = math.sqrt(p1 * (1 - p1) / n1 + p0 * (1 - p0) / n0)
        t2 = np.array([[y1, n1 - y1], [y0, n0 - y0]]); cc = st.chi2_contingency(t2, correction=False)
        print(f"   {x} v {y}: {p1:.3f} {p0:.3f} rd={p1-p0:.3f} se={se:.4f} ci=({p1-p0-1.96*se:.3f}, {p1-p0+1.96*se:.3f}) "
              f"rr={p1/p0:.2f} or={(y1*(n0-y0))/(y0*(n1-y1)):.2f} nnt={1/(p1-p0):.1f} chi2={cc[0]:.1f} p={cc[1]:.2g} "
              f"h={2*math.asin(p1**.5)-2*math.asin(p0**.5):.2f}")
    for m, rho in ((12, .28), (12, .25), (30, .28)):
        print(f"   deff m={m} rho={rho}: {1+(m-1)*rho:.2f} root {(1+(m-1)*rho)**.5:.2f}")


def nfhs5():
    """NFHS-5 (2019-21) tabulations as served by the DHS Program API; the counts are weighted denominators,
    so the totals match the report (66.7% and 35.5%)."""
    from statsmodels.stats.proportion import proportion_effectsize as h
    for name, pc, n in (
        ("contraception by education", [70.1, 71.4, 65.4, 59.2], [142885, 72119, 239274, 67074]),
        ("stunting by mother's education", [46.3, 41.6, 33.3, 23.0], [42116, 24677, 102706, 31031]),
        ("stunting by wealth", [46.1, 39.7, 34.4, 28.1, 22.9], [49129, 44146, 39797, 37341, 30863]),
        ("no vaccination by wealth", [4.6, 3.9, 3.2, 2.8, 3.1], [10335, 9238, 8590, 8110, 6974])):
        y = [round(a * b / 100) for a, b in zip(pc, n)]
        tab = np.array([[i, j - i] for i, j in zip(y, n)]); c, p, df, e = st.chi2_contingency(tab, correction=False)
        ov = sum(y) / sum(n)
        print(f"   {name}: n={sum(n)} overall={100*ov:.1f}% chi2={c:.1f} df={df} p={p:.3g} V={(c/sum(n))**.5:.3f} "
              f"h(first,last)={h(pc[0]/100, pc[-1]/100):.2f} y={y} expected first={e[0].round(0)}")


def workshop():
    s = D[D.state == "Bihar"].copy()
    v = s[["district", "schooling10_women", "child_marriage", "teen_mother", "stunted", "full_vaccination"]].dropna()
    print(v.to_string(index=False)); r("schooling10_women", "child_marriage", v)
    show("Bihar", smf.ols("child_marriage ~ schooling10_women", v).fit())


def interactions():
    for y in ("child_marriage", "stunted"):
        show(y, smf.ols(f"{y} ~ schooling10_women * eag", D).fit())


def regional():
    for y in ("tobacco_women", "full_vaccination", "stunted", "child_marriage", "csection"):
        anova(y, "region", D)


def pairs():
    v = ["stunted", "schooling10_women", "schooling10_men", "internet_women", "child_marriage", "teen_mother",
         "anc4", "full_vaccination", "thin_women", "csection", "tobacco_women", "hygienic", "mobile_women"]
    print(D[v].describe().round(2).to_string()); print(D[v].corr().round(2).to_string())


def quarters():
    """Child marriage by quarter of districts ranked on schooling, and comparisons of two regions."""
    d = D.copy(); d["q"] = pd.qcut(d.schooling10_women, 4, labels=[1, 2, 3, 4])
    anova("child_marriage", "q", d)
    c = pd.crosstab(d.q, d.child_marriage >= 20); x = st.chi2_contingency(c)
    print(c.to_string(), f"chi2={x[0]:.2f} V={(x[0] / len(d)) ** .5:.3f}")
    b = D[D.state == "Bihar"].sort_values("district").sample(20, random_state=1).sort_values("district")
    r("schooling10_women", "child_marriage", b)
    for v, a, z in (("stunted", "Central", "South"), ("teen_mother", "East", "South"), ("stunted", "West", "North"),
                    ("tobacco_women", "Northeast", "North")):
        A, B = (D[D.region == g][v].dropna() for g in (a, z)); w = st.ttest_ind(A, B, equal_var=False)
        sp = (((len(A) - 1) * A.var() + (len(B) - 1) * B.var()) / (len(A) + len(B) - 2)) ** .5
        ci = w.confidence_interval()
        print(f"   {v}: {a} {A.mean():.2f} ({A.std():.2f}, {len(A)}) {z} {B.mean():.2f} ({B.std():.2f}, {len(B)}) "
              f"Welch t={w.statistic:.2f} df={w.df:.0f} p={w.pvalue:.3g} ci=({ci.low:.2f}, {ci.high:.2f}) d={(A.mean() - B.mean()) / sp:.2f}")


def multivariate():
    """The two multivariate workshop sheets, the notes template and the quick reference."""
    med = D.internet_women.median(); print("   median internet use", med, D.groupby(D.internet_women >= med).stunted.mean().round(2).to_dict())
    for f in ("stunted ~ internet_women", "stunted ~ internet_women + schooling10_women",
              "stunted ~ internet_women + schooling10_women + thin_women + hygienic", "stunted ~ schooling10_women",
              "child_marriage ~ C(region, Treatment('South'))", "child_marriage ~ C(region, Treatment('South')) + schooling10_women",
              "internet_women ~ schooling10_women", "internet_women ~ schooling10_women + mobile_women",
              "internet_women ~ schooling10_women + mobile_women + bank_women + electricity",
              "internet_women ~ schooling10_women + mobile_women + bank_women + electricity + hygienic",
              "stunted ~ schooling10_women + anc4 + thin_women + child_marriage + hygienic"):
        show(f, smf.ols(f, D).fit())
    m = smf.ols("csection ~ mobile_women + I(mobile_women ** 2)", D).fit(); show("quadratic", m)
    print(D.groupby(pd.cut(D.mobile_women, [0, 50, 60, 70, 80, 101])).csection.agg(["count", "mean"]).round(1).to_string())
    print(D[D.mobile_women > 80].region.value_counts().to_dict())
    m = smf.ols("tobacco_women ~ schooling10_women + ever_school_women + tobacco_men", D).fit(); show("tobacco", m)
    print("   Breusch-Pagan", [round(float(x), 4) for x in het_breuschpagan(m.resid, m.model.exog)[:2]])
    i = OLSInfluence(m); q = D[["state", "district", "tobacco_women"]].assign(
        resid=i.resid_studentized_internal, cook=i.cooks_distance[0], lev=i.hat_matrix_diag)
    print(q.sort_values("cook", ascending=False).head(8).round(4).to_string(index=False))
    print(q.sort_values("lev", ascending=False).head(6).round(4).to_string(index=False))
    c = ["schooling10_women", "schooling10_men", "mobile_women", "hygienic", "ever_school_women", "internet_women"]
    X = sm.add_constant(D[c]).values; print("   VIF", {k: round(variance_inflation_factor(X, n + 1), 2) for n, k in enumerate(c)})
    anova("stunted", "school_band",
          D.assign(school_band=pd.cut(D.schooling10_women, [0, 35, 50, 101], right=False).astype(str)))
    print(pairwise_tukeyhsd(D.stunted, D.region))


PARTS = {f.__name__: f for f in (pairs, three_states, ols, rdd, fe, tap, trials, nfhs5, workshop, interactions, regional, quarters, multivariate)}
if __name__ == "__main__":
    for n in sys.argv[1:] or PARTS:
        print(f"\n{'='*20} {n} {'='*20}")
        PARTS[n]()
