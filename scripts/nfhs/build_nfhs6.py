#!/usr/bin/env python3
"""NFHS-6 district data for nfhs.html: data/nfhs/nfhs6-districts.json.

IIPS published the NFHS-6 district fact sheets as PDFs behind a form that asks
for a name and phone number. Two people read those sheets into tables and put
the tables online, and this file is built from both:

  - Saket Choudhary, saket-choudhary.me/nfhs6 (713 districts, 33 states and UTs)
  - N. K. Patra, github.com/nabinpatra007/nfhs6-district-data-india, commit
    048fbf28 (which also has Chandigarh and Lakshadweep)

  python3 scripts/nfhs/build_nfhs6.py --extract PATRA.csv SAKET_INDEX.json SAKET_DIR
  python3 scripts/nfhs/build_nfhs6.py            # --check: what CI runs

Extraction stops if the two tables differ in any figure they both hold. That
would not catch a mistake they share, so --check also holds the result to two
sources neither of them made: the official NFHS-6 state figures in
data/nfhs-state.json, and the NFHS-5 district figures in nfhs-districts.json.

Each record is {s, d, m, v:[[NFHS-6, NFHS-5], ...], f:[...]}. The later round is
first, as in nfhs-districts.json. The NFHS-5 figure is the one printed beside
NFHS-6 in the same sheet, so that a change compares two numbers IIPS set side by
side. `f` lists the indicators where the sheet puts either figure in brackets
(25 to 49 cases, unweighted) or withholds one (fewer than 25). A withheld figure
is null and is never filled in.
"""
import csv
import json
import re
import statistics
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from names import nrm, nstate, ALIAS, ALIAS6, DIR5, UNIT5, NAME5, DROP5  # noqa: E402

DATA = Path(__file__).resolve().parents[2] / "data"
OUT = DATA / "nfhs" / "nfhs6-districts.json"

STATE = {"A & N Islands": "Andaman & Nicobar Islands", "Delhi": "NCT of Delhi",
         "DNHDD": "Dadra & Nagar Haveli and Daman & Diu"}
PATRA_STATE = {"A & N Islands": "Andaman And Nicobar Islands", "Delhi": "Nct Of Delhi",
               "DNHDD": "Dadra & Nagar Haveli And Daman & Diu", "Jammu & Kashmir": "Jammu And Kashmir"}

# Official totals: rounds sit nine to a cell, urban, rural, total for each round.
N6_TOTAL = 8
STATE_FILE = {"Andaman & Nicobar Islands": "Andaman & N. Islands"}

# Direction, by sheet number, where it is not "higher is better".
LOWER = {16, 17, 19, 25, 26, 27, 57, 58, *range(68, 87), *range(90, 94)}
NEITHER = {1, 2, 3, 18, 20, 21, 22, 23, 24, 36, 38, 39, 40, 55, 56}

HERO = [68, 69, 71, 73, 35, 44, 12, 16, 7, 14, 89, 90]

# Same measure, same wording: sheet number -> id in nfhs-districts.json.
SAME5 = {2: 1, 4: 6, 5: 7, 6: 10, 7: 11, 9: 0, 12: 14, 16: 15, 19: 17, 20: 19, 21: 20, 23: 21, 24: 22, 25: 27,
         26: 28, 28: 31, 30: 32, 31: 33, 32: 34, 33: 35, 34: 36, 35: 41, 36: 42, 37: 44, 38: 45, 39: 46, 40: 47,
         41: 37, 42: 39, 43: 40, 44: 48, 45: 49, 47: 50, 48: 51, 50: 53, 51: 54, 53: 55, 54: 57, 55: 58, 56: 59,
         57: 60, 58: 64, 59: 65, 60: 66, 61: 67, 64: 68, 65: 69, 66: 70, 67: 71, 68: 72, 69: 73, 70: 74, 71: 75,
         72: 76, 73: 77, 74: 78, 75: 85, 76: 86, 77: 87, 78: 88, 79: 89, 80: 90, 89: 18, 90: 100, 91: 101,
         92: 102, 93: 103}


# IIPS printed a different NFHS-5 figure for these in the NFHS-6 sheets of many
# districts: second measles dose (all), health insurance (half), unmet need for
# spacing (a quarter), menstrual protection (one in seven).
RECUT = {51, 7, 26, 89}


def key(s):
    return re.sub(r"[^a-z0-9]", "", s.lower().replace("&", "and"))


def label(s):
    for a, b in ((">=", "at least "), ("Current use of family planning methods - any ", "Current use of family planning: any "),
                 ("Current use of family planning methods - ", "Current use of family planning: "),
                 ("height-for-age", "height for age"), ("weight-for-height", "weight for height"),
                 ("weight-for-age", "weight for age"), ("blood sugar level - ", "blood sugar level "),
                 ("Child Vaccination & Vit A", "Child Vaccination & Vitamin A")):
        s = s.replace(a, b)
    return s


def polygon(state, district, outlines):
    st, dn = nstate(state), nrm(district)
    if state.startswith("Dadra"):
        st = "dadraandnagarhavelianddamananddiu"
    for name in (ALIAS6.get(st, {}).get(dn), dn, nrm(ALIAS.get(st, {}).get(dn, ""))):
        if name and "%s|%s" % (st, name) in outlines:
            return "%s|%s" % (st, name)
    return None


def extract(patra, index, folder):
    num = lambda x: None if x in ("", "*", "NA") else float(x)
    idx = json.loads(Path(index).read_text())
    rows = {}
    with open(patra, encoding="utf-8") as fh:
        for r in csv.DictReader(fh):
            rows.setdefault((r["state"], key(r["district"])), {}).setdefault(int(r["indicator_no"]), []).append(
                (num(r["nfhs6_value"]), num(r["nfhs5_value"]), r["small_sample_flag"] == "True"))
    outlines = json.loads((DATA / "nfhs" / "india-districts-geo.json").read_text())["d"]

    catalog = []
    for i in idx["indicators"]:
        no = i["no"]
        catalog.append({"id": no - 1, "name": label(i["label"]), "cat": label(i["section"]),
                        "dir": -1 if no in LOWER else 0 if no in NEITHER else 1, "unit": "%", "n4": 1,
                        **({"hero": 1} if no in HERO else {})})

    data, compared, alone = {}, 0, []
    def add(state, district, vals, flags):
        data["%s||%s" % (state, district)] = {
            "s": state, "d": district, "m": polygon(state, district, outlines), "v": vals, "f": sorted(flags)}

    for s in idx["states"]:
        ps = {d: q for (st, d), q in rows.items() if st == PATRA_STATE.get(s["name"], s["name"])}
        sheets = json.loads((Path(folder) / (s["slug"] + ".json")).read_text())["rows"]
        for d in s["districts"]:
            sheet = {r[0]: r for r in sheets[d["slug"]]}
            if sorted(sheet) != list(range(1, 94)):
                raise SystemExit("FAIL - %s / %s does not have 93 rows" % (s["name"], d["name"]))
            # The other table spells some names its own way, so the match is by the figures.
            want = [(sheet[n][2], sheet[n][1]) for n in range(1, 94)]
            best, hits = None, 0
            for q in ps.values():
                n = sum(any(c[:2] == want[i - 1] for c in q.get(i, [])) for i in range(1, 94))
                if n > hits:
                    best, hits = q, n
            vals, flags = [], set()
            for n in range(1, 94):
                _, n5, n6, _, _, small = sheet[n]
                vals.append([n6, n5])
                if small or n6 is None or n5 is None and d["has_nfhs5"]:
                    flags.add(n - 1)
            if hits > 60:
                for n in range(1, 94):
                    cells = best.get(n, [])
                    hit = [c for c in cells if c[:2] == want[n - 1]]
                    if not hit:
                        raise SystemExit("FAIL - %s / %s, row %d: %s in one table, %s in the other"
                                         % (s["name"], d["name"], n, want[n - 1], cells))
                    if len(cells) == 1 and hit[0][2]:
                        flags.add(n - 1)
                compared += 1
            else:
                alone.append(d["name"])
            add(STATE.get(s["name"], s["name"]), d["name"], vals, flags)

    # Two territories only the second table has. Each is one district, so its
    # sheet uses the state numbering (101 rows).
    for ut in ("Chandigarh", "Lakshadweep"):
        q = rows[(ut, key(ut))]
        vals, flags = [], set()
        for i in idx["indicators"]:
            n = i["state_no"]
            n6, n5, small = q[n][0] if n else (None, None, False)
            vals.append([n6, n5])
            if n and (small or n6 is None or n5 is None):
                flags.add(i["no"] - 1)
        add(ut, ut, vals, flags)

    data = dict(sorted(data.items()))
    out = {"meta": {"source": "IIPS and Ministry of Health and Family Welfare, NFHS-6 (2023-24) district fact sheets, "
                              "August 2026, from the tables compiled by Saket Choudhary and N. K. Patra",
                    "geometry": "2011 Census district boundaries (udit-001/india-maps-data, CC-BY)",
                    "retrieved": "2026-12-24", "districts": len(data),
                    "mapped": sum(1 for r in data.values() if r["m"]), "indicators": len(catalog)},
           "catalog": catalog, "hero": [n - 1 for n in HERO], "data": data}
    OUT.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print("wrote %s: %d districts; both tables agree on every figure in %d; %d are in the first table only: %s"
          % (OUT.name, len(data), compared, len(alone), ", ".join(alone)))


def check():
    bad = []
    D = json.loads(OUT.read_text(encoding="utf-8"))
    cat, data = D["catalog"], D["data"]
    old = json.loads((DATA / "nfhs" / "nfhs-districts.json").read_text(encoding="utf-8"))
    outlines = json.loads((DATA / "nfhs" / "india-districts-geo.json").read_text())["d"]

    # shape
    if [c["id"] for c in cat] != list(range(93)) or len(data) != 715:
        bad.append("expected 93 indicators and 715 districts, found %d and %d" % (len(cat), len(data)))
    maps = [r["m"] for r in data.values() if r["m"]]
    if len(maps) != len(set(maps)):
        bad.append("two districts share one outline: %s" % sorted({m for m in maps if maps.count(m) > 1}))
    bad += ["%s points at an outline that does not exist" % k for k, r in data.items() if r["m"] and r["m"] not in outlines]
    if D["meta"]["districts"] != len(data) or D["meta"]["mapped"] != len(maps):
        bad.append("meta counts do not match the data")
    for k, r in data.items():
        if len(r["v"]) != 93:
            bad.append("%s has %d values" % (k, len(r["v"])))
        for i, pair in enumerate(r["v"]):
            if any(x is not None and not 0 <= x <= 100 for x in pair):
                bad.append("%s, %s: %s is not a percentage" % (k, cat[i]["name"], pair))

    # 1. the official NFHS-6 state totals
    S = json.loads((DATA / "nfhs-state.json").read_text(encoding="utf-8"))
    si = {a[0]: i for i, a in enumerate(S["S"])}
    strip = lambda s: key(re.sub(r"\s*\((for last birth|in the 5 years before|children under age 5|age 15-49)[^()]*\)", "", s.lower())
                          .replace("height-for-age", "height for age").replace("weight-for-", "weight for "))
    ii = {}
    for i, a in enumerate(S["I"]):
        ii.setdefault(strip(a[0]), i)
    pairs = [(c["id"], ii[strip(c["name"])]) for c in cat if strip(c["name"]) in ii]
    exact = ranged = 0
    for st in sorted({r["s"] for r in data.values()}):
        rs = [r for r in data.values() if r["s"] == st]
        row = si.get(STATE_FILE.get(st, st))
        if row is None:
            continue
        for c, i in pairs:
            cell = S["V"][i][row] if S["V"][i] else None
            total = cell[N6_TOTAL] if cell else None
            vals = [r["v"][c][0] for r in rs]
            if total is None or None in vals:
                continue          # a withheld district can carry the state past the rest
            if len(rs) == 1:
                exact += 1
                if abs(total - vals[0]) > 0.051:
                    bad.append("%s, %s: district %s, official total %s" % (st, cat[c]["name"], vals[0], total))
            else:
                ranged += 1
                if not min(vals) - 0.051 <= total <= max(vals) + 0.051:
                    bad.append("%s, %s: official total %s is outside its districts, %s to %s"
                               % (st, cat[c]["name"], total, min(vals), max(vals)))
    if exact < 60 or ranged < 1000:
        bad.append("only %d exact and %d range comparisons with the state file; the labels no longer match" % (exact, ranged))

    # 2. the NFHS-5 district sheets as IIPS first published them
    o = {(nstate(r["s"]), nrm(r["d"])): r for r in old["data"].values()}
    omap = {r["m"]: r for r in old["data"].values() if r["m"]}
    diff, n, worst = [], 0, {}
    for k, r in data.items():
        p = omap.get(r["m"]) if r["m"] else o.get((nstate(r["s"]), nrm(r["d"])))
        if not p:
            continue
        mine = []
        for a, b in SAME5.items():
            x, y = r["v"][a - 1][1], p["v"][b][0]
            if x is None or y is None:
                continue
            n += 1
            diff.append(abs(x - y))
            worst.setdefault(a, []).append(abs(x - y) > 0.051)
            if a not in RECUT:
                mine.append(abs(x - y) <= 0.051)
        # Two districts under each other's names pass every other test here.
        if mine and sum(mine) < 0.85 * len(mine):
            bad.append("%s: only %d of %d NFHS-5 figures match the NFHS-5 sheet filed under that name; "
                       "one of the two files has the wrong district" % (k, sum(mine), len(mine)))
    share = sum(d <= 0.051 for d in diff) / max(1, len(diff))

    # 3. the corrected NFHS-5 catalogue
    for c in old["catalog"]:
        i = c["id"]
        if i in DROP5 or c["dir"] != DIR5.get(i, c["dir"]) or c["unit"] != UNIT5.get(i, c["unit"]) or c["name"] != NAME5.get(i, c["name"]):
            bad.append("nfhs-districts.json, indicator %d is without its correction in names.py" % i)

    if "-v" in sys.argv:
        print("state pairs", len(pairs))
        for a, w in sorted(worst.items(), key=lambda t: -sum(t[1]) / len(t[1])):
            print("  %5.1f%% of %d reprinted differently  %s" % (100 * sum(w) / len(w), len(w), cat[a - 1]["name"][:90]))
        print("  median gap where different: %.1f" % statistics.median([d for d in diff if d > 0.051]))
    if share < 0.5:
        bad.append("only %.0f%% of the NFHS-5 figures match the NFHS-5 sheets; a column may have moved" % (100 * share))
    if bad:
        print("FAIL")
        print("\n".join("  " + b for b in bad[:40]))
        return 1
    print("PASS - NFHS-6: %d districts, %d on the map, 93 indicators" % (len(data), len(maps)))
    print("  %d single-district figures equal the official total; %d state totals lie within their districts" % (exact, ranged))
    print("  %.1f%% of %s reprinted NFHS-5 figures equal the NFHS-5 sheets" % (100 * share, format(n, ",")))
    return 0


if __name__ == "__main__":
    if sys.argv[1:2] == ["--extract"]:
        extract(*sys.argv[2:5])
    sys.exit(check())
