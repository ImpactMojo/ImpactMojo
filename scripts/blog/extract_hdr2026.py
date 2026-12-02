#!/usr/bin/env python3
"""Extract the South Asia rows of the 2026 Human Development Report's statistical tables.

Usage: python3 scripts/blog/extract_hdr2026.py <hdr26fullreporten.pdf text from pdftotext -layout> <overview text>

The two text files come from `pdftotext -layout` on the report's PDFs (full report:
https://hdr.undp.org/system/files/documents/global-report-document/hdr26fullreporten.pdf,
overview: https://hdr.undp.org/system/files/documents/national-report-document/hdr26standaloneoverviewen.pdf).
Writes data/blog/hdr-2026-south-asia.json. Each value is read from a table row by country
name inside that table's own line range, and the script stops if a row is missing or a count
of columns differs from what the table header lists, so a layout change cannot slip through.
"""
import json, re, sys

COUNTRIES = ["Afghanistan", "Bangladesh", "Bhutan", "India", "Maldives", "Nepal", "Pakistan", "Sri Lanka"]
NUM = re.compile(r"^[–-]?\d[\d,]*\.?\d*$")


def tokens(line, name):
    rest = line.split(name, 1)[1]
    out = []
    for t in rest.split():
        if t in ("..", "—"):
            out.append(None)
        elif NUM.match(t):
            out.append(float(t.replace(",", "").replace("–", "-")))
        # letter flags (c, d, e, g...) are footnote marks and are skipped
    return out


def rows(lines, start_marker, end_marker, ncols):
    """Find the table between the two markers and return {country: [values]}."""
    s = next(i for i, l in enumerate(lines) if start_marker in l.strip() and i > 12000)
    e = next((i for i, l in enumerate(lines) if i > s and end_marker and end_marker in l.strip()), len(lines))
    found = {}
    for l in lines[s:e]:
        for c in COUNTRIES:
            m = re.match(r"^\s*(\d{1,3})\s+" + re.escape(c) + r"\s", l)
            if m and c not in found:
                v = tokens(l, c)
                if len(v) != ncols:
                    sys.exit(f"{c}: expected {ncols} values in {start_marker}, got {len(v)}: {l.strip()}")
                found[c] = {"rank": int(m.group(1)), "v": v}
    missing = [c for c in COUNTRIES if c not in found]
    if missing:
        sys.exit(f"missing in {start_marker}: {missing}")
    return found


def main(full_path, over_path):
    lines = open(full_path, encoding="utf-8").read().split("\n")
    over = open(over_path, encoding="utf-8").read().split("\n")
    stripped = [l for l in lines]

    def marker_line(m):
        return next(i for i, l in enumerate(stripped) if l.strip() == m and i > 12000)

    t1 = rows(lines, "TA BL E 1", "TA BL E 2", 6 + 1)
    t2 = rows(lines, "TA BL E 2", "TA BL E 3", 8 + 1 + 4)
    t3 = rows(lines, "TA BL E 3", "TA BL E 4", 15)
    t4 = rows(lines, "TA BL E 4", "TA BL E 5", 12)
    t5 = rows(lines, "TA BL E 5", "TA BL E 6", 9)
    t7 = rows(lines, "TA BL E 7", None, 9)

    out = {
        "source": "UNDP (2026), Human Development Report 2026: Thriving Together, Statistical Annex",
        "retrieved": "2026-12-02",
        "urls": {
            "full_report": "https://hdr.undp.org/system/files/documents/global-report-document/hdr26fullreporten.pdf",
            "overview": "https://hdr.undp.org/system/files/documents/national-report-document/hdr26standaloneoverviewen.pdf",
        },
        "countries": {},
    }
    for c in COUNTRIES:
        a = t1[c]["v"]   # HDI, life exp, expected schooling, mean schooling, GNI pc, GNI rank minus HDI rank, HDI rank 2024
        b = t2[c]["v"]   # HDI 1990, 2000, 2010, 2020, 2022, 2023, 2024, 2025, rank change, growth x4
        d = t3[c]["v"]   # HDI, IHDI, loss, rank diff, coefficient, ...
        g = t4[c]["v"]   # GDI, group, HDI F, HDI M, LE F, LE M, EYS F, EYS M, MYS F, MYS M, GNI F, GNI M
        i5 = t5[c]["v"]  # GII, rank, MMR, ABR, seats, SecEd F, M, LFPR F, M
        out["countries"][c] = {
            "hdi_rank_2025": t1[c]["rank"],
            "hdi": {"1990": b[0], "2000": b[1], "2010": b[2], "2020": b[3], "2022": b[4], "2023": b[5], "2024": b[6], "2025": b[7]},
            "hdi_rank_change_2020_2025": b[8],
            "growth_pct": {"1990-2000": b[9], "2000-2010": b[10], "2010-2025": b[11], "1990-2025": b[12]},
            "life_expectancy": a[1], "expected_schooling": a[2], "mean_schooling": a[3], "gni_pc_2021ppp": a[4],
            "ihdi": d[1], "ihdi_loss_pct": d[2], "ihdi_rank_diff": d[3], "ineq_coefficient": d[4],
            "ineq_life_expectancy_pct": d[5], "ineq_education_pct": d[7], "ineq_income_pct": d[9],
            "gdi": g[0], "gdi_group": g[1], "hdi_female": g[2], "hdi_male": g[3],
            "life_exp_female": g[4], "life_exp_male": g[5],
            "expected_schooling_female": g[6], "expected_schooling_male": g[7],
            "mean_schooling_female": g[8], "mean_schooling_male": g[9],
            "gni_pc_female": g[10], "gni_pc_male": g[11],
            "phdi": t7[c]["v"][1], "phdi_diff_pct": t7[c]["v"][2], "phdi_rank_diff": t7[c]["v"][3],
            "co2_pc_tonnes_2024": t7[c]["v"][5], "material_footprint_pc_tonnes_2024": t7[c]["v"][7],
            "gii": i5[0], "gii_rank": int(i5[1]) if i5[1] is not None else None,
            "seats_women_pct": i5[4],
            "lfpr_female": i5[7], "lfpr_male": i5[8],
        }
        if abs(out["countries"][c]["hdi"]["2025"] - a[0]) > 1e-9:
            sys.exit(f"{c}: HDI 2025 differs between tables 1 and 2")
        if abs(d[0] - a[0]) > 1e-9:
            sys.exit(f"{c}: HDI differs between tables 1 and 3")

    # regional summary row from the overview's table of human development indices
    reg = {}
    for l in over:
        for name in ["South Asia", "World", "Sub-Saharan Africa", "East Asia and the Pacific", "Europe and Central Asia",
                     "Latin America and the Caribbean", "Arab States", "Least developed countries",
                     "Very high human development", "High human development", "Medium human development",
                     "Low human development"]:
            if re.match(r"^\s+" + re.escape(name) + r"\s+0\.\d{3}\s", l) and name not in reg:
                v = [None if x in ("..", "—") else float(x) for x in l.split(name, 1)[1].split()]
                if len(v) == 12:
                    reg[name] = {"hdi": v[0], "ihdi": v[1], "ihdi_loss_pct": v[2], "gdi": v[3], "gii": v[5],
                                 "mpi_value": v[7], "mpi_headcount_pct": v[8], "phdi": v[10], "phdi_diff_pct": v[11]}
    for need in ["South Asia", "World"]:
        if need not in reg:
            sys.exit("missing region row: " + need)
    out["regions"] = reg
    json.dump(out, open("data/blog/hdr-2026-south-asia.json", "w"), indent=1, ensure_ascii=False)
    print("wrote", len(out["countries"]), "countries and", len(reg), "regions")


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    main(sys.argv[1], sys.argv[2])
