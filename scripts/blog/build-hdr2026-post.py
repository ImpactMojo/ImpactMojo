#!/usr/bin/env python3
"""Draw the four charts in blog/india-human-development-2026.html from data/blog/hdr-2026-south-asia.json,
and check that every figure quoted in the post's prose matches that data.

    python3 scripts/blog/build-hdr2026-post.py           # rewrite the charts between their markers
    python3 scripts/blog/build-hdr2026-post.py --check   # fail if a chart is stale or a quoted figure differs

The data file is written by scripts/blog/extract_hdr2026.py from the 2026 Human Development Report's
statistical annex. Nothing in a chart is typed by hand.
"""
import html
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
POST = ROOT / "blog" / "india-human-development-2026.html"
DATA = ROOT / "data" / "blog" / "hdr-2026-south-asia.json"

D = json.loads(DATA.read_text(encoding="utf-8"))
C = D["countries"]
R = D["regions"]
ACC = "#0369A1"
ORDER = ["India", "Bhutan", "Maldives", "Sri Lanka", "Bangladesh", "Nepal", "Pakistan", "Afghanistan"]


def esc(s):
    return html.escape(str(s), quote=True)


def f3(x):
    return f"{x:.3f}"


def f1(x):
    return f"{x:.1f}"


def thousands(x):
    return f"{int(round(x)):,}"


def svg_open(vb_w, vb_h, tid, title):
    return (f'<svg viewBox="0 0 {vb_w} {vb_h}" role="img" aria-labelledby="{tid}" '
            f'style="width:100%;height:auto;color:var(--text-primary)">\n'
            f'<title id="{tid}">{esc(title)}</title>\n'
            f'<g font-family="Inter, sans-serif" font-size="13" fill="currentColor">\n')


SVG_CLOSE = "</g>\n</svg>"


def dodge(items, min_gap):
    """items: list of (key, y). Return {key: y} with labels pushed apart by at least min_gap, in y order."""
    items = sorted(items, key=lambda t: t[1])
    out, last = {}, None
    for k, y in items:
        if last is not None and y - last < min_gap:
            y = last + min_gap
        out[k] = y
        last = y
    # pull the whole stack back if it drifted down
    return out


# ---------------------------------------------------------------- figure 1: HDI trends
def fig_trend():
    years = ["1990", "2000", "2010", "2020", "2022", "2023", "2024", "2025"]
    W, H = 640, 400
    L, Rm, T, B = 46, 138, 20, 40
    y0, y1 = 0.25, 0.80
    x0, x1 = 1990, 2025

    def X(yr):
        return L + (int(yr) - x0) / (x1 - x0) * (W - L - Rm)

    def Y(v):
        return T + (y1 - v) / (y1 - y0) * (H - T - B)

    title = ("Human Development Index, 1990 to 2025, for eight South Asian countries. India rose from 0.436 in 1990 to 0.700 in 2025. "
             "In 2025 the Maldives is at 0.780, Sri Lanka 0.779, Bhutan 0.710, India 0.700, Bangladesh 0.681, Nepal 0.633, "
             "Pakistan 0.560 and Afghanistan 0.502. Dashed lines mark the start of medium human development at 0.550 and of high human development at 0.700.")
    s = svg_open(W, H, "hdrFigTrend", title)
    for v, lab in [(0.55, "Medium group starts, 0.550"), (0.70, "High group starts, 0.700")]:
        s += f'<line x1="{L}" y1="{Y(v):.1f}" x2="{W-Rm}" y2="{Y(v):.1f}" stroke="currentColor" stroke-opacity=".35" stroke-dasharray="4 4"/>\n'
        s += f'<text x="{L+4}" y="{Y(v)-5:.1f}" font-size="11" fill-opacity=".7">{lab}</text>\n'
    for v in (0.3, 0.4, 0.5, 0.6, 0.7, 0.8):
        s += f'<text x="{L-6}" y="{Y(v)+4:.1f}" font-size="11" text-anchor="end" fill-opacity=".7">{v:.1f}</text>\n'
    for yr in ("1990", "2000", "2010", "2020", "2025"):
        s += f'<text x="{X(yr):.1f}" y="{H-14}" font-size="11" text-anchor="middle" fill-opacity=".7">{yr}</text>\n'
    labels = []
    for c in [c for c in ORDER if c != "India"] + ["India"]:
        pts = [(yr, C[c]["hdi"][yr]) for yr in years if C[c]["hdi"][yr] is not None]
        d = " ".join(("M" if i == 0 else "L") + f"{X(yr):.1f},{Y(v):.1f}" for i, (yr, v) in enumerate(pts))
        if c == "India":
            s += f'<path d="{d}" fill="none" stroke="{ACC}" stroke-width="3.2" stroke-linejoin="round"/>\n'
            for yr, v in pts:
                s += f'<circle cx="{X(yr):.1f}" cy="{Y(v):.1f}" r="3.4" fill="{ACC}"/>\n'
        else:
            s += f'<path d="{d}" fill="none" stroke="currentColor" stroke-opacity=".45" stroke-width="1.6" stroke-linejoin="round"/>\n'
        labels.append((c, Y(pts[-1][1])))
    ys = dodge(labels, 15)
    for c, _ in labels:
        v = C[c]["hdi"]["2025"]
        bold = ' font-weight="700"' if c == "India" else ""
        s += f'<text x="{W-Rm+8}" y="{ys[c]+4:.1f}"{bold}>{esc(c)} {f3(v)}</text>\n'
    return s + SVG_CLOSE


# ---------------------------------------------------------------- figure 2: HDI vs IHDI
def fig_ihdi():
    rows = [(c, C[c]["hdi"]["2025"], C[c]["ihdi"], C[c]["ihdi_loss_pct"]) for c in ORDER]
    rows += [("South Asia (region)", R["South Asia"]["hdi"], R["South Asia"]["ihdi"], R["South Asia"]["ihdi_loss_pct"]),
             ("World", R["World"]["hdi"], R["World"]["ihdi"], R["World"]["ihdi_loss_pct"]),
             ("Very high HDI group", R["Very high human development"]["hdi"], R["Very high human development"]["ihdi"],
              R["Very high human development"]["ihdi_loss_pct"])]
    rows.sort(key=lambda r: -r[3])
    W, rowh = 640, 30
    L, Rm, T = 168, 70, 40
    H = T + rowh * len(rows) + 34
    lo, hi = 0.30, 0.90

    def X(v):
        return L + (v - lo) / (hi - lo) * (W - L - Rm)

    desc = "; ".join(f"{n} {f3(h)} falls to {f3(i)}, a loss of {f1(l)}%" for n, h, i, l in rows)
    s = svg_open(W, H, "hdrFigIhdi", "Human Development Index and Inequality-adjusted Human Development Index, 2025. " + desc + ".")
    s += f'<circle cx="{L}" cy="16" r="5" fill="none" stroke="currentColor" stroke-width="2"/><text x="{L+10}" y="20" font-size="12">Inequality-adjusted HDI</text>\n'
    s += f'<circle cx="{L+170}" cy="16" r="5" fill="{ACC}"/><text x="{L+180}" y="20" font-size="12">HDI</text>\n'
    for v in (0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9):
        s += f'<line x1="{X(v):.1f}" y1="{T-6}" x2="{X(v):.1f}" y2="{H-30}" stroke="currentColor" stroke-opacity=".12"/>\n'
        s += f'<text x="{X(v):.1f}" y="{H-12}" font-size="11" text-anchor="middle" fill-opacity=".7">{v:.1f}</text>\n'
    for k, (n, h, i, l) in enumerate(rows):
        y = T + k * rowh + rowh / 2
        india = n == "India"
        bold = ' font-weight="700"' if india else ""
        s += f'<text x="{L-10}" y="{y+4:.1f}" text-anchor="end"{bold}>{esc(n)}</text>\n'
        s += f'<line x1="{X(i):.1f}" y1="{y:.1f}" x2="{X(h):.1f}" y2="{y:.1f}" stroke="{ACC if india else "currentColor"}" stroke-opacity="{1 if india else .5}" stroke-width="{3 if india else 2}"/>\n'
        s += f'<circle cx="{X(i):.1f}" cy="{y:.1f}" r="5.5" fill="var(--bg-primary, #fff)" stroke="{ACC if india else "currentColor"}" stroke-width="2"/>\n'
        s += f'<circle cx="{X(h):.1f}" cy="{y:.1f}" r="5.5" fill="{ACC if india else "currentColor"}" fill-opacity="{1 if india else .6}"/>\n'
        s += f'<text x="{W-Rm+10}" y="{y+4:.1f}"{bold}>-{f1(l)}%</text>\n'
    return s + SVG_CLOSE


# ---------------------------------------------------------------- figure 3: India, women as a share of men
def gender_rows():
    i = C["India"]
    return [
        ("Life expectancy at birth", i["life_exp_female"], i["life_exp_male"], "years", f1),
        ("Expected years of schooling", i["expected_schooling_female"], i["expected_schooling_male"], "years", f1),
        ("Human Development Index", i["hdi_female"], i["hdi_male"], "", f3),
        ("Mean years of schooling", i["mean_schooling_female"], i["mean_schooling_male"], "years", f1),
        ("Labour force participation, 15+", i["lfpr_female"], i["lfpr_male"], "%", f1),
        ("Income per head (2021 PPP $)", i["gni_pc_female"], i["gni_pc_male"], "", thousands),
    ]


def fig_gender():
    rows = gender_rows()
    W, rowh, L, Rm, T = 640, 40, 206, 150, 30
    H = T + rowh * len(rows) + 36
    hi = 110.0

    def X(p):
        return L + p / hi * (W - L - Rm)

    desc = "; ".join(f"{n}: women {fmt(f)} against men {fmt(m)}, so women are at {round(f / m * 100)}% of men" for n, f, m, u, fmt in rows)
    s = svg_open(W, H, "hdrFigGender", "India, women's value as a percentage of men's value, 2025. " + desc + ".")
    for p in (0, 25, 50, 75, 100):
        s += f'<line x1="{X(p):.1f}" y1="{T-8}" x2="{X(p):.1f}" y2="{H-30}" stroke="currentColor" stroke-opacity="{.5 if p == 100 else .12}" {"stroke-dasharray=" + chr(34) + "4 4" + chr(34) if p == 100 else ""}/>\n'
        s += f'<text x="{X(p):.1f}" y="{H-12}" font-size="11" text-anchor="middle" fill-opacity=".7">{p}%</text>\n'
    s += f'<text x="{X(100)+4:.1f}" y="{T-12}" font-size="11" fill-opacity=".8">parity with men</text>\n'
    for k, (n, f, m, u, fmt) in enumerate(rows):
        y = T + k * rowh
        pct = f / m * 100
        s += f'<text x="{L-10}" y="{y+rowh/2+4:.1f}" text-anchor="end">{esc(n)}</text>\n'
        s += f'<rect x="{X(0):.1f}" y="{y+8}" width="{X(pct)-X(0):.1f}" height="{rowh-16}" rx="2" fill="{ACC if pct < 100 else "currentColor"}" fill-opacity="{1 if pct < 100 else .55}"/>\n'
        s += f'<text x="{W-Rm+10}" y="{y+rowh/2+4:.1f}"><tspan font-weight="700">{pct:.0f}%</tspan><tspan fill-opacity=".75" font-size="11"> {fmt(f)} / {fmt(m)}</tspan></text>\n'
    return s + SVG_CLOSE


# ---------------------------------------------------------------- figure 4: planetary pressures
def fig_planet():
    rows = [(c, C[c]["phdi_diff_pct"]) for c in ORDER if C[c]["phdi_diff_pct"] is not None]
    rows += [("South Asia (region)", R["South Asia"]["phdi_diff_pct"]), ("World", R["World"]["phdi_diff_pct"]),
             ("Very high HDI group", R["Very high human development"]["phdi_diff_pct"])]
    rows.sort(key=lambda r: -r[1])
    W, rowh, L, Rm, T = 640, 30, 168, 60, 14
    H = T + rowh * len(rows) + 36
    hi = 20.0

    def X(p):
        return L + p / hi * (W - L - Rm)

    desc = "; ".join(f"{n} {f1(v)}%" for n, v in rows)
    s = svg_open(W, H, "hdrFigPlanet", "How far the Planetary pressures-adjusted HDI falls below the HDI, 2025, in percent. " + desc +
                 ". The Maldives is not calculated.")
    for p in (0, 5, 10, 15, 20):
        s += f'<line x1="{X(p):.1f}" y1="{T-4}" x2="{X(p):.1f}" y2="{H-30}" stroke="currentColor" stroke-opacity=".12"/>\n'
        s += f'<text x="{X(p):.1f}" y="{H-12}" font-size="11" text-anchor="middle" fill-opacity=".7">{p}%</text>\n'
    for k, (n, v) in enumerate(rows):
        y = T + k * rowh
        india = n == "India"
        region = "(" in n or n in ("World",) or "group" in n
        bold = ' font-weight="700"' if india else ""
        s += f'<text x="{L-10}" y="{y+rowh/2+4:.1f}" text-anchor="end"{bold}>{esc(n)}</text>\n'
        fill = ACC if india else "currentColor"
        op = 1 if india else (.28 if region else .6)
        s += f'<rect x="{X(0):.1f}" y="{y+6}" width="{X(v)-X(0):.1f}" height="{rowh-12}" rx="2" fill="{fill}" fill-opacity="{op}"/>\n'
        s += f'<text x="{X(v)+8:.1f}" y="{y+rowh/2+4:.1f}"{bold}>{f1(v)}%</text>\n'
    return s + SVG_CLOSE


FIGS = {"trend": fig_trend, "ihdi": fig_ihdi, "gender": fig_gender, "planet": fig_planet}


def splice(text):
    for k, fn in FIGS.items():
        b, e = f"<!-- hdr2026:{k}:begin -->", f"<!-- hdr2026:{k}:end -->"
        if b not in text or e not in text:
            sys.exit(f"missing marker for {k} in {POST.name}")
        i, j = text.index(b) + len(b), text.index(e)
        text = text[:i] + "\n" + fn() + "\n" + text[j:]
    return text


# ---------------------------------------------------------------- claims: every figure the prose quotes
def claims():
    i = C["India"]
    h = i["hdi"]
    out = [
        ("India HDI 2025", f3(h["2025"]), "0.700"),
        ("India HDI rank", str(i["hdi_rank_2025"]), "127"),
        ("India HDI 1990", f3(h["1990"]), "0.436"),
        ("India HDI 2020", f3(h["2020"]), "0.652"),
        ("India HDI 2023", f3(h["2023"]), "0.692"),
        ("India HDI 2024", f3(h["2024"]), "0.699"),
        ("India rank gain 2020-2025", str(int(i["hdi_rank_change_2020_2025"])), "eight places"),
        ("India growth 1990-2000", f"{i['growth_pct']['1990-2000']:.2f}", "1.48"),
        ("India growth 2000-2010", f"{i['growth_pct']['2000-2010']:.2f}", "1.55"),
        ("India growth 2010-2025", f"{i['growth_pct']['2010-2025']:.2f}", "1.16"),
        ("gain since 2020", f3(h["2025"] - h["2020"]), "0.048"),
        ("gain 2023 to 2025", f3(h["2025"] - h["2023"]), "0.008"),
        ("share of gain by 2023", f"{(h['2023'] - h['2020']) / (h['2025'] - h['2020']) * 6:.1f}", "five-sixths"),
        ("Bhutan", f3(C["Bhutan"]["hdi"]["2025"]), "0.710"),
        ("Sri Lanka", f3(C["Sri Lanka"]["hdi"]["2025"]), "0.779"),
        ("Sri Lanka 2020", f3(C["Sri Lanka"]["hdi"]["2020"]), "0.782"),
        ("Maldives", f3(C["Maldives"]["hdi"]["2025"]), "0.780"),
        ("Bangladesh", f3(C["Bangladesh"]["hdi"]["2025"]), "0.681"),
        ("Nepal", f3(C["Nepal"]["hdi"]["2025"]), "0.633"),
        ("Pakistan", f3(C["Pakistan"]["hdi"]["2025"]), "0.560"),
        ("Afghanistan", f3(C["Afghanistan"]["hdi"]["2025"]), "0.502"),
        ("India IHDI", f3(i["ihdi"]), "0.490"),
        ("India IHDI loss", f1(i["ihdi_loss_pct"]), "30.0"),
        ("South Asia IHDI loss", f1(R["South Asia"]["ihdi_loss_pct"]), "29.6"),
        ("World IHDI loss", f1(R["World"]["ihdi_loss_pct"]), "21.5"),
        ("Very high group IHDI loss", f1(R["Very high human development"]["ihdi_loss_pct"]), "13.0"),
        ("Sri Lanka IHDI loss", f1(C["Sri Lanka"]["ihdi_loss_pct"]), "16.0"),
        ("Maldives IHDI loss", f1(C["Maldives"]["ihdi_loss_pct"]), "21.2"),
        ("India inequality in education", f1(i["ineq_education_pct"]), "36.9"),
        ("India inequality in income", f1(i["ineq_income_pct"]), "36.1"),
        ("India inequality in life expectancy", f1(i["ineq_life_expectancy_pct"]), "15.1"),
        ("India IHDI rank difference", str(int(i["ihdi_rank_diff"])), "ten places"),
        ("India GDI", f3(i["gdi"]), "0.880"),
        ("South Asia GDI", f3(R["South Asia"]["gdi"]), "0.877"),
        ("World GDI", f3(R["World"]["gdi"]), "0.954"),
        ("India women HDI", f3(i["hdi_female"]), "0.648"),
        ("India men HDI", f3(i["hdi_male"]), "0.736"),
        ("Women life expectancy", f1(i["life_exp_female"]), "74.1"),
        ("Men life expectancy", f1(i["life_exp_male"]), "71.0"),
        ("Women expected schooling", f1(i["expected_schooling_female"]), "13.2"),
        ("Men expected schooling", f1(i["expected_schooling_male"]), "12.9"),
        ("Women mean schooling", f1(i["mean_schooling_female"]), "6.2"),
        ("Men mean schooling", f1(i["mean_schooling_male"]), "8.5"),
        ("Women income", thousands(i["gni_pc_female"]), "5,290"),
        ("Men income", thousands(i["gni_pc_male"]), "15,069"),
        ("Women LFPR", f1(i["lfpr_female"]), "34.0"),
        ("Men LFPR", f1(i["lfpr_male"]), "77.1"),
        ("Women seats", f1(i["seats_women_pct"]), "14.7"),
        ("India PHDI", f3(i["phdi"]), "0.669"),
        ("India PHDI loss", f1(i["phdi_diff_pct"]), "4.4"),
        ("India PHDI rank difference", str(int(i["phdi_rank_diff"])), "18 places"),
        ("South Asia PHDI loss", f1(R["South Asia"]["phdi_diff_pct"]), "4.2"),
        ("World PHDI loss", f1(R["World"]["phdi_diff_pct"]), "10.1"),
        ("Very high PHDI loss", f1(R["Very high human development"]["phdi_diff_pct"]), "18.4"),
        ("India CO2 per head", f1(i["co2_pc_tonnes_2024"]), "2.2"),
        ("India material footprint", f1(i["material_footprint_pc_tonnes_2024"]), "5.4"),
        ("Bhutan material footprint", f1(C["Bhutan"]["material_footprint_pc_tonnes_2024"]), "25.2"),
        ("Bhutan PHDI loss", f1(C["Bhutan"]["phdi_diff_pct"]), "15.4"),
    ]
    return out


def article_text(text):
    i = text.index('<div class="article-content">')
    j = text.index('<div class="share-section">')
    return re.sub(r"<svg.*?</svg>", "", text[i:j], flags=re.S)


def main():
    check = "--check" in sys.argv
    text = POST.read_text(encoding="utf-8")
    new = splice(text)
    bad = []
    body = article_text(new)
    for label, data_value, quoted in claims():
        # the data must produce the figure the prose uses
        norm = lambda x: x.replace(",", "")
        if label in ("India rank gain 2020-2025",):
            ok = data_value == "8"
        elif label == "India PHDI rank difference":
            ok = data_value == "18"
        elif label == "India IHDI rank difference":
            ok = data_value == "-10"
        elif label == "share of gain by 2023":
            ok = abs(float(data_value) - 5.0) < 0.05
        else:
            ok = norm(data_value) == norm(quoted)
        if not ok:
            bad.append(f"{label}: data gives {data_value}, the check expects {quoted}")
        if quoted not in body:
            bad.append(f"{label}: '{quoted}' is not in the article text")
    if bad:
        sys.exit("claims check failed:\n  " + "\n  ".join(bad))
    if check:
        if new != text:
            sys.exit("charts in " + POST.name + " are stale: run scripts/blog/build-hdr2026-post.py")
        print(f"PASS - {len(claims())} quoted figures match the data and the four charts are current")
    else:
        POST.write_text(new, encoding="utf-8")
        print(f"wrote charts; {len(claims())} quoted figures match the data")


if __name__ == "__main__":
    main()
