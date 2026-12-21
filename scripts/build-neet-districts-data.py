#!/usr/bin/env python3
"""District NEET rates and labour market measures for neet.html, from the NSO's district snapshot.

    python3 scripts/build-neet-districts-data.py                       # write neet.html's district block
    python3 scripts/build-neet-districts-data.py --check               # CI: fail if stale or inconsistent
    python3 scripts/build-neet-districts-data.py --extract PDF XLSX    # rebuild data/neet-districts-india.json

data/neet-districts-india.json holds Appendix A of "Labour Market Snapshot of
Selected Districts" (PLFS 2025, National Statistics Office, September 2026): the
NEET rate for 15 to 59 and 15 to 29 year olds, and the labour force participation
rate, worker population ratio and unemployment rate (usual status, 15 and above),
by sector and sex, for every district or basic stratum, with the households and
persons surveyed. neet.html
carries the same figures inline, so the two copies must agree.

--extract refuses a PDF or workbook whose SHA-256 is not the one recorded below,
reads the snapshot's own state tables for the ten largest districts of each
state, and stops unless those figures equal the appendix and each state's total
equals the state table already in data/neet-india.json.
"""
import hashlib
import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / "data" / "neet-districts-india.json"
STATE_RAW = ROOT / "data" / "neet-india.json"
PAGE = ROOT / "neet.html"
SLOT = re.compile(r'(<script id="neet-district-data" type="application/json">)(.*?)(</script>)', re.S)

PDF_SHA256 = "2d7e0e303d7f25dfd69403ab364b92dfcc8f3d1b08618ce88caf0667971e4d5e"
XLSX_SHA256 = "2fd981c13f5bfaf9b08cdfbd9f61225b8149d25fdd78f94021bbb4ff54e650ab"
PDF_URL = ("https://www.mospi.gov.in/uploads/publications_reports/publications_reports1789723407069_"
           "3196eda8-6346-42ca-a271-bc24d443dcb6_Labour_Market_Snapshot_of_Selected_Districts-PLFS_2025.pdf")
XLSX_URL = "https://www.mospi.gov.in/uploads/documents/documents/1789722874113-All_Districts_Annexure.xlsx"

SECTORS = ("Rural", "Urban", "Rural+Urban")
SEXES = ("Male", "Female", "Person")
# The snapshot's spelling of a state, where it differs from the annual report's.
STATE_ALIAS = {"Keralam": "Kerala", "Jammu and Kashmir": "Jammu & Kashmir"}


def fail(msg):
    print("FAIL: " + msg)
    sys.exit(1)


def sha(path):
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()


def cell(v):
    """A number, a starred number as text ("12.5*"), or None for a dash."""
    if v is None or v == "-":
        return None
    if isinstance(v, str):
        t = v.strip()
        if t == "-":
            return None
        if t.endswith("*"):
            return t
        return float(t)
    return float(v) if not float(v).is_integer() else float(v)


def num(c):
    """The numeric value of a cell, or None."""
    if c is None:
        return None
    return float(c.rstrip("*")) if isinstance(c, str) else float(c)


def norm(name):
    """Spelling-insensitive key: the snapshot and the appendix differ in spaces and hyphens."""
    return re.sub(r"[^a-z0-9]", "", name.lower())


def parse_appendix(xlsx):
    import openpyxl
    ws = openpyxl.load_workbook(xlsx, data_only=True).active
    states, dist = [], {}
    for r in ws.iter_rows(min_row=5, values_only=True):
        if not r[2] or r[0] not in SECTORS or r[1] not in SEXES:
            continue
        state = STATE_ALIAS.get(r[2], r[2])
        if state not in states:
            states.append(state)
        raw = str(r[3]).strip()
        small = raw.endswith("#")
        name = raw.rstrip("#").strip()
        d = dist.setdefault((state, name), {"s": state, "n": name, "k": {}, "v": {}})
        k = d["k"].setdefault(r[0], [int(r[4]), int(r[5]), None, small])
        v = d["v"].setdefault(r[0], [None] * 15)
        i = SEXES.index(r[1])
        # Per sex: NEET 15-59, NEET 15-29, then usual-status LFPR, WPR and UR for 15 and above.
        v[5 * i:5 * i + 5] = [cell(r[13]), cell(r[14]), cell(r[7]), cell(r[9]), cell(r[11])]
        if r[1] == "Person":
            k[2] = int(r[6])
    out = []
    for d in dist.values():
        d["s"] = states.index(d["s"])
        d["m"] = 1 if "," in d["n"] or d["n"].startswith("All districts") else 0
        out.append(d)
    return states, out


NUMTOK = re.compile(r"^-?\d+(\.\d+)?\*?$")


def parse_snapshot(pdf):
    """The snapshot's state tables: {state: (state row, {district: row})}; a row is LFPR, WPR, UR, NEET."""
    text = subprocess.run(["pdftotext", "-layout", pdf, "-"], capture_output=True, text=True, check=True).stdout
    lines = text.splitlines()
    out, i = {}, 0
    while i < len(lines):
        if lines[i].strip().startswith("State/District"):
            j = i + 1
            while not lines[j].strip():
                j += 1
            parts = re.split(r"\s{2,}", lines[j].strip())
            name, vals = parts[0], parts[1:]
            if len(vals) == 4:
                state = STATE_ALIAS.get(name, name)
                rows = {}
                k = j + 1
                while k < len(lines) and not lines[k].strip().startswith("Highlights"):
                    m = re.match(r"^\s*\d+\.\s+(.+?)\s{2,}(.*)$", lines[k])
                    if m:
                        v = m.group(2).split()
                        if len(v) == 4 and all(NUMTOK.match(x) for x in v):
                            rows[m.group(1).strip().rstrip("#").strip()] = [float(x.rstrip("*")) for x in v]
                    k += 1
                out[state] = ([float(x.rstrip("*")) for x in vals], rows)
        i += 1
    return out


def extract(pdf, xlsx):
    if sha(pdf) != PDF_SHA256:
        fail("the PDF is not the snapshot of September 2026 this script was written against")
    if sha(xlsx) != XLSX_SHA256:
        fail("the workbook is not the All Districts Annexure this script was written against")
    states, districts = parse_appendix(xlsx)
    snap = parse_snapshot(pdf)
    chosen = {(s, norm(n)) for s, (_, rows) in snap.items() for n in rows}
    for d in districts:
        if (states[d["s"]], norm(d["n"])) in chosen:
            d["t"] = 1
    D = {
        "_source": {
            "title": "Labour Market Snapshot of Selected Districts, PLFS 2025 (Appendix A, all districts)",
            "publisher": "National Statistics Office, Ministry of Statistics and Programme Implementation, Government of India",
            "released": "September 2026",
            "url": PDF_URL, "annexure_url": XLSX_URL,
            "sha256": PDF_SHA256, "annexure_sha256": XLSX_SHA256,
            "retrieved": "2026-12-21",
        },
        "states": states,
        "districts": districts,
        "snapshot": {s: [v[0], v[1]] for s, v in snap.items()},
    }
    RAW.write_text(json.dumps(D, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print("wrote %s: %d districts in %d states" % (RAW.relative_to(ROOT), len(districts), len(states)))
    check(D)


def check(D):
    problems = []
    st = json.loads(STATE_RAW.read_text(encoding="utf-8"))
    names = D["states"]
    for i, d in enumerate(D["districts"]):
        label = "%s, %s" % (names[d["s"]], d["n"])
        for sec in SECTORS:
            if sec not in d["v"]:
                continue
            v = d["v"][sec]
            for a in range(5):  # NEET 15-59, NEET 15-29, LFPR, WPR, UR
                m, f, p = num(v[a]), num(v[5 + a]), num(v[10 + a])
                if None not in (m, f, p) and not (min(m, f) - 0.06 <= p <= max(m, f) + 0.06):
                    problems.append("%s %s measure %d: person %.1f outside men %.1f and women %.1f" % (label, sec, a, p, m, f))
            for sx in range(3):  # WPR cannot exceed LFPR, and UR is the gap between them over LFPR
                lf, wp, ur = num(v[5 * sx + 2]), num(v[5 * sx + 3]), num(v[5 * sx + 4])
                if None not in (lf, wp) and wp > lf + 0.06:
                    problems.append("%s %s: WPR %.1f above LFPR %.1f" % (label, sec, wp, lf))
                if None not in (lf, wp) and lf > 0.05:
                    # Each printed figure is rounded to one decimal, so the unemployment rate it
                    # implies is only known within these bounds.
                    lo = (lf - 0.05 - (wp + 0.05)) / (lf + 0.05) * 100
                    hi = (lf + 0.05 - (wp - 0.05)) / (lf - 0.05) * 100
                    got = 0.0 if ur is None else ur
                    if not (lo - 0.06 <= got <= hi + 0.06):
                        problems.append("%s %s: unemployment %.1f outside %.1f to %.1f implied by LFPR %.1f and WPR %.1f" % (label, sec, got, lo, hi, lf, wp))
        r, u, ru = d["v"].get("Rural"), d["v"].get("Urban"), d["v"].get("Rural+Urban")
        if r and u and ru:
            for c in range(15):
                a, b, t = num(r[c]), num(u[c]), num(ru[c])
                if None not in (a, b, t) and not (min(a, b) - 0.06 <= t <= max(a, b) + 0.06):
                    problems.append("%s: rural+urban %.1f outside rural %.1f and urban %.1f (cell %d)" % (label, t, a, b, c))
    # The snapshot's own tables: the ten largest districts per state, persons 15-29, usual status.
    matched = mismatched = 0
    by_name = {(names[d["s"]], norm(d["n"])): d for d in D["districts"]}
    unmatched = []
    for state, (sv, rows) in D["snapshot"].items():
        r57 = st["rates"]["usual"]["Rural+Urban"]["Person"].get(state)
        if r57 is None or abs(r57[1] - sv[3]) > 0.051:
            problems.append("snapshot %s total %.1f differs from the annual report's state rate %s" % (state, sv[3], r57))
        for dn, val in rows.items():
            d = by_name.get((state, norm(dn)))
            if d is None:
                unmatched.append("%s, %s" % (state, dn))
                continue
            if not d.get("t"):
                problems.append("%s, %s is in the snapshot's main tables but not marked" % (state, dn))
            ap = d["v"]["Rural+Urban"][10:15]  # persons: NEET 15-59, NEET 15-29, LFPR, WPR, UR
            got = [num(ap[2]), num(ap[3]), num(ap[4]), num(ap[1])]
            matched += 1
            if any(g is None or abs(g - x) > 0.051 for g, x in zip(got, val)):
                mismatched += 1
                problems.append("snapshot %s %s: %s, appendix %s" % (state, dn, val, got))
    if unmatched:
        problems.append("snapshot rows with no district in the appendix: " + "; ".join(unmatched))
    flagged = sum(1 for d in D["districts"] if d.get("t"))
    if flagged != matched:
        problems.append("%d districts are marked as in the snapshot's main tables but %d snapshot rows matched" % (flagged, matched))
    if matched < 150:
        problems.append("only %d snapshot district rows matched the appendix; the parser or the names have moved" % matched)
    if problems:
        fail("data/neet-districts-india.json is inconsistent:\n  " + "\n  ".join(problems[:25]))
    return matched


def block(D):
    d = {k: D[k] for k in ("_source", "states", "districts")}
    d["state_rows"] = {s: v[0][:3] for s, v in D["snapshot"].items()}
    return json.dumps(d, ensure_ascii=False, separators=(",", ":"))


def main():
    args = sys.argv[1:]
    if args[:1] == ["--extract"]:
        if len(args) != 3:
            fail("usage: --extract PDF XLSX")
        extract(args[1], args[2])
        return
    D = json.loads(RAW.read_text(encoding="utf-8"))
    n = check(D)
    text = PAGE.read_text(encoding="utf-8")
    if not SLOT.search(text):
        fail("neet.html has no neet-district-data slot")
    new = SLOT.sub(lambda m: m.group(1) + block(D).replace("</", "<\\/") + m.group(3), text, count=1)
    if "--check" in args:
        if new != text:
            fail("neet.html's district data differs from data/neet-districts-india.json: run scripts/build-neet-districts-data.py")
        print("PASS - neet.html matches data/neet-districts-india.json; %d snapshot rows equal the appendix" % n)
        return
    PAGE.write_text(new, encoding="utf-8")
    print("wrote the district block of neet.html (%d snapshot rows checked)" % n)


if __name__ == "__main__":
    main()
