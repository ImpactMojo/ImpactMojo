#!/usr/bin/env python3
"""Write the NEET explorer's inline data and check the tables agree.

    python3 scripts/build-neet-explorer-data.py                 # write neet.html's inline block
    python3 scripts/build-neet-explorer-data.py --check         # CI: fail if stale or inconsistent
    python3 scripts/build-neet-explorer-data.py --extract PDF   # re-read the report (needs pdftotext)

data/neet-india.json holds the figures on young people not in employment,
education or training (NEET) from the Annual Report, PLFS 2025 (January to
December 2025), National Statistics Office, MoSPI, published 29 May 2026
(the revised edition of the March 2026 report). neet.html carries the same
figures inline, so the two copies can drift; this script writes the page's
copy from the file and fails when they differ.

The figures are read from the report's PDF by --extract, which refuses to
write unless the PDF's SHA-256 is the one recorded below and every table
passes the checks. The ordinary run repeats the checks on the file, because a
misread digit renders as a confident chart:

  * the all-India row of Tables 57.1 and 57.2 equals Statements 30 and 30.1
    of the summary, cell by cell;
  * each person figure lies between the male and female figures beside it
    (a weighted average of the two), in every state table;
  * Table 58 (who is NEET: unemployed, out of the labour force, or in
    employment, education or training) adds to 100, and its two NEET columns
    add to the rate in Table 57 for the same place, sex, age group and status;
  * Table 59 (the highest level of education of NEET persons) adds to 100,
    and its secondary-and-above column equals the sum of its parts.

The report gives NEET by narrow age band (15-19, 20-24, 25-29) for all India
only. It gives no NEET rate by level of education: Table 59 is the
distribution of NEET persons by education, a different quantity. The page
says so.
"""
import hashlib
import json
import re
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / "data" / "neet-india.json"
PAGE = ROOT / "neet.html"
SLOT = re.compile(r'(<script id="neet-data" type="application/json">)(.*?)(</script>)', re.S)

PDF_SHA256 = "134bf2de5e4b1142d3bae4899c90ec5be3bf5ec03a2ff4b3f7b0bba34eee0da7"
PDF_URL = ("https://www.mospi.gov.in/uploads/publications_reports/"
           "publications_reports1780040415321_0624fb13-fb47-40bc-b470-7c7e9635c3ef_PLFS_2025_F_REV_29052026.pdf")

SECTORS = ("Rural", "Urban", "Rural+Urban")
SEXES = ("Male", "Female", "Person")
STATUSES = ("usual", "cws")
AGES4 = ("15-24", "15-29", "30-59", "15-59")
AGES3 = ("15-24", "15-29", "15-59")
NARROW = ("15-19", "20-24", "25-29")

STATES = [
    "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh", "Delhi", "Goa",
    "Gujarat", "Haryana", "Himachal Pradesh", "Jharkhand", "Karnataka", "Kerala",
    "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram", "Nagaland", "Odisha",
    "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura", "Uttarakhand",
    "Uttar Pradesh", "West Bengal", "Andaman & Nicobar Islands", "Chandigarh",
    "Dadra & Nagar Haveli & Daman & Diu", "Jammu & Kashmir", "Ladakh", "Lakshadweep",
    "Puducherry",
]
PRINTED = {"Andaman & N. Island": "Andaman & Nicobar Islands"}
ALL = "all India"


def fail(msg):
    sys.exit("FAIL: " + msg)


def close(a, b, tol):
    return abs(a - b) <= tol + 1e-9


# ---------------------------------------------------------------- extraction
NUM = re.compile(r"^-?\d+(\.\d+)?$")


def split_row(line):
    """Return (name, [numbers]) from a table line, or None when it is not a data row."""
    toks = line.split()
    nums = []
    while toks and (NUM.match(toks[-1]) or toks[-1] == "-"):
        t = toks.pop()
        nums.append(None if t == "-" else float(t))
    nums.reverse()
    name = " ".join(toks).strip()
    name = PRINTED.get(name, name)
    if name in STATES or name == ALL:
        return name, nums
    return None


def pdftext(pdf):
    out = subprocess.run(["pdftotext", "-layout", str(pdf), "-"], check=True,
                         capture_output=True, text=True).stdout
    return out.splitlines()


def sex_of(word):
    return {"male": "Male", "female": "Female", "persons": "Person", "person": "Person"}[word]


def sector_of(word):
    return {"rural": "Rural", "urban": "Urban", "rural+urban": "Rural+Urban"}[word]


def parse_summary(lines):
    """Statements 30 and 30.1: all-India NEET by sector, sex, age group, status."""
    def block(tag, ages):
        start = next(i for i, l in enumerate(lines) if re.match(r"^Statement %s: Percentage" % re.escape(tag), l))
        end = next(i for i in range(start, len(lines)) if lines[i].startswith("2025 refers"))
        out = {s: {} for s in STATUSES}
        status = None
        for l in lines[start:end]:
            if "usual status (ps+ss)" in l and not l.startswith("Statement"):
                status = "usual"
                continue
            if l.strip() == "current weekly status":
                status = "cws"
                continue
            m = re.match(r"^\s*(\d+)\s*-(\d+) years\s+(.*)$", l)
            if m and status:
                age = "%s-%s" % (m.group(1), m.group(2))
                v = [float(x) for x in m.group(3).split()]
                if age not in ages or len(v) != 9:
                    fail("Statement %s row %r" % (tag, l.strip()))
                d = {}
                for si, sec in enumerate(SECTORS):
                    d[sec] = {sx: v[si * 3 + xi] for xi, sx in enumerate(SEXES)}
                out[status][age] = d
        for st in STATUSES:
            if set(out[st]) != set(ages):
                fail("Statement %s missing ages for %s: %s" % (tag, st, sorted(out[st])))
        return out
    return block("30", AGES4), block("30.1", NARROW)


def sections(lines, first_re, stop_re):
    start = next(i for i, l in enumerate(lines) if re.match(first_re, l))
    stop = next(i for i in range(start + 1, len(lines)) if re.match(stop_re, lines[i]))
    return lines[start:stop]


def parse_rates(lines):
    """Tables 57.1 and 57.2: rates[status][sector][sex][state] = [15-24, 15-29, 30-59, 15-59]."""
    sec = sections(lines, r"^Table \(57\.1\):", r"^Table \(58\.1\):")
    out = {s: {a: {b: {} for b in SEXES} for a in SECTORS} for s in STATUSES}
    status = sector = sex = None
    for l in sec:
        m = re.match(r"^Table \(57\.(\d)\)", l)
        if m:
            status = "usual" if m.group(1) == "1" else "cws"
            continue
        m = re.match(r"^(rural\+urban|rural|urban)\s+(male|female|persons?)\s*$", l.strip())
        if m:
            sector, sex = sector_of(m.group(1)), sex_of(m.group(2))
            continue
        r = split_row(l)
        if r and status and sector:
            name, nums = r
            if len(nums) == 0:
                out[status][sector][sex][name] = None
            elif len(nums) == 4:
                out[status][sector][sex][name] = nums
            else:
                fail("57 row %r" % l.strip())
    return out


def parse_mix(lines):
    """Tables 58.1 and 58.2: mix[status][age][sector][state] = 12 numbers (male, female, person x
    unemployed, out of labour force, in employment/education/training, total)."""
    sec = sections(lines, r"^Table \(58\.1\):", r"^Table \(59\.1\):")
    out = {s: {a: {b: {} for b in SECTORS} for a in AGES4} for s in STATUSES}
    status = age = sector = None
    for l in sec:
        m = re.match(r"^Table \(58\.(\d)\)", l)
        if m:
            status = "usual" if m.group(1) == "1" else "cws"
            continue
        m = re.match(r"^age group:\s*(\d+)\s*-\s*(\d+) years", l)
        if m:
            age = "%s-%s" % (m.group(1), m.group(2))
            continue
        if l.strip() in ("rural", "urban", "rural+urban"):
            sector = sector_of(l.strip())
            continue
        r = split_row(l)
        if r and status and age and sector:
            name, nums = r
            if len(nums) == 0:
                out[status][age][sector][name] = None
            elif len(nums) == 12:
                out[status][age][sector][name] = nums
            else:
                fail("58 row %r" % l.strip())
    return out


def parse_edu(lines):
    """Tables 59.1 and 59.2: edu[status][age][sector][sex][state] = 10 numbers."""
    first = next(i for i, l in enumerate(lines) if re.match(r"^Table \(59\.1\):", l))
    stop = next(i for i in range(first + 1, len(lines)) if re.match(r"^Table \(60\)", lines[i]))
    out = {s: {a: {b: {c: {} for c in SEXES} for b in SECTORS} for a in AGES4} for s in STATUSES}
    status = age = sector = sex = None
    for l in lines[first:stop]:
        m = re.match(r"^Table \(59\.(\d)\)", l)
        if m:
            status = "usual" if m.group(1) == "1" else "cws"
            continue
        m = re.match(r"^(rural\+urban|rural|urban)\s+(male|female|persons?)\s*$", l.strip())
        if m:
            sector, sex = sector_of(m.group(1)), sex_of(m.group(2))
            continue
        m = re.match(r"^age group:\s*(\d+)\s*-\s*(\d+) years", l)
        if m:
            age = "%s-%s" % (m.group(1), m.group(2))
            continue
        r = split_row(l)
        if r and status and age and sector and sex:
            name, nums = r
            if len(nums) == 0:
                out[status][age][sector][sex][name] = None
            elif len(nums) == 10:
                # A row of zeros means the sample held no NEET person in that cell.
                out[status][age][sector][sex][name] = None if sum(nums) == 0 else nums
            else:
                fail("59 row %r" % l.strip())
    return out


def extract(pdf):
    pdf = Path(pdf)
    sha = hashlib.sha256(pdf.read_bytes()).hexdigest()
    if sha != PDF_SHA256:
        fail("the PDF's SHA-256 is %s, not the %s this script was written for" % (sha, PDF_SHA256))
    lines = pdftext(pdf)
    s30, s301 = parse_summary(lines)
    data = {
        "_source": {
            "title": "Annual Report, Periodic Labour Force Survey (PLFS), 2025 (January to December 2025)",
            "publisher": "National Statistics Office, Ministry of Statistics and Programme Implementation, Government of India",
            "released": "Report of March 2026; revised edition of 29 May 2026",
            "url": PDF_URL,
            "sha256": PDF_SHA256,
            "tables": "Statements 30 and 30.1; Appendix A Tables 57.1, 57.2, 58.1, 58.2, 59.1 and 59.2",
            "retrieved": "2026-12-21",
        },
        "states": STATES,
        "summary": {"broad": s30, "narrow": s301},
        "rates": parse_rates(lines),
        "mix": parse_mix(lines),
        "edu": parse_edu(lines),
    }
    check(data)
    # Table 59 for the states is kept for ages 15-29 only (the page's age group);
    # the all-India row is kept for every age group.
    for status in STATUSES:
        for age in AGES4:
            for sec in SECTORS:
                for sx in SEXES:
                    cell = data["edu"][status][age][sec][sx]
                    if age != "15-29":
                        data["edu"][status][age][sec][sx] = {ALL: cell[ALL]}
    RAW.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    print("wrote", RAW.relative_to(ROOT))


# -------------------------------------------------------------------- checks
def check(D):
    st = D["states"]
    if len(st) != 36 or len(set(st)) != 36:
        fail("the state list must hold 36 distinct names")

    # 1. all-India row of Table 57 equals the summary statements.
    for status in STATUSES:
        for sec in SECTORS:
            for sx in SEXES:
                row = D["rates"][status][sec][sx][ALL]
                for ai, age in enumerate(AGES4):
                    want = D["summary"]["broad"][status][age][sec][sx]
                    if not close(row[ai], want, 0.051):
                        fail("Table 57 all-India %s %s %s %s is %s, Statement 30 says %s"
                             % (status, sec, sx, age, row[ai], want))

    # 2. person lies between male and female, state by state.
    for status in STATUSES:
        for sec in SECTORS:
            for name in st + [ALL]:
                m = D["rates"][status][sec]["Male"].get(name)
                f = D["rates"][status][sec]["Female"].get(name)
                p = D["rates"][status][sec]["Person"].get(name)
                if m is None and f is None and p is None:
                    continue
                if None in (m, f, p):
                    fail("Table 57 %s %s %s has some but not all of male, female, person" % (status, sec, name))
                for i, age in enumerate(AGES4):
                    if not (min(m[i], f[i]) - 0.051 <= p[i] <= max(m[i], f[i]) + 0.051):
                        fail("Table 57 %s %s %s %s: person %s outside male %s, female %s"
                             % (status, sec, name, age, p[i], m[i], f[i]))

    # 3. Table 58 adds to 100 and its NEET columns equal Table 57.
    n58 = 0
    for status in STATUSES:
        for age in AGES4:
            for sec in SECTORS:
                for name in st + [ALL]:
                    row = D["mix"][status][age][sec].get(name)
                    if row is None:
                        continue
                    for xi, sx in enumerate(SEXES):
                        u, o, e, t = row[xi * 4: xi * 4 + 4]
                        if not close(u + o + e, 100.0, 0.25) or not close(t, 100.0, 0.051):
                            fail("Table 58 %s %s %s %s %s adds to %.2f" % (status, age, sec, name, sx, u + o + e))
                        r57 = D["rates"][status][sec][sx].get(name)
                        if r57 is None:
                            fail("Table 58 has %s %s %s but Table 57 has none" % (sec, name, sx))
                        want = r57[AGES4.index(age)]
                        if not close(u + o, want, 0.151):
                            fail("Table 58 NEET share %s %s %s %s %s is %.1f, Table 57 says %s"
                                 % (status, age, sec, name, sx, u + o, want))
                        n58 += 1

    # 4. Table 59 adds to 100 and secondary-and-above equals its parts.
    for status in STATUSES:
        for age in AGES4:
            for sec in SECTORS:
                for sx in SEXES:
                    for name in st + [ALL]:
                        row = D["edu"][status][age][sec][sx].get(name)
                        if row is None:
                            continue
                        parts, agg, tot = row[:8], row[8], row[9]
                        if not close(sum(parts), 100.0, 0.35) or not close(tot, 100.0, 0.051):
                            fail("Table 59 %s %s %s %s %s adds to %.2f" % (status, age, sec, sx, name, sum(parts)))
                        if not close(sum(row[3:8]), agg, 0.251):
                            fail("Table 59 %s %s %s %s %s: secondary and above %.1f, parts add to %.1f"
                                 % (status, age, sec, sx, name, agg, sum(row[3:8])))

    # 5. The headline numbers the page quotes.
    b = D["summary"]["broad"]["usual"]
    want = {("15-29", "Rural+Urban", "Male"): 8.0, ("15-29", "Rural+Urban", "Female"): 42.2,
            ("15-29", "Rural+Urban", "Person"): 25.0, ("15-24", "Rural+Urban", "Person"): 21.0,
            ("15-59", "Rural+Urban", "Person"): 24.9}
    for (age, sec, sx), v in want.items():
        if not close(b[age][sec][sx], v, 0.051):
            fail("headline %s %s %s is %s, expected %s" % (age, sec, sx, b[age][sec][sx], v))
    n = D["summary"]["narrow"]["usual"]
    for age, (m, f) in {"15-19": (6.8, 18.1), "20-24": (10.3, 50.1), "25-29": (7.0, 58.2)}.items():
        if not (close(n[age]["Rural+Urban"]["Male"], m, 0.051) and close(n[age]["Rural+Urban"]["Female"], f, 0.051)):
            fail("age band %s does not match the printed Statement 30.1" % age)
    return n58


def block(D):
    return json.dumps(D, ensure_ascii=False, separators=(",", ":"))


def main():
    args = sys.argv[1:]
    if args[:1] == ["--extract"]:
        if len(args) != 2:
            fail("usage: --extract PDF")
        extract(args[1])
        return
    D = json.loads(RAW.read_text(encoding="utf-8"))
    n = check(D)
    text = PAGE.read_text(encoding="utf-8")
    m = SLOT.search(text)
    if not m:
        fail("neet.html has no inline data block")
    new = SLOT.sub(lambda mm: mm.group(1) + block(D).replace("</", "<\\/") + mm.group(3), text, count=1)
    if "--check" in args:
        if new != text:
            fail("neet.html's inline data differs from data/neet-india.json: run scripts/build-neet-explorer-data.py")
        print("PASS - neet.html matches data/neet-india.json; %d Table 58 cells agree with Table 57" % n)
        return
    PAGE.write_text(new, encoding="utf-8")
    print("wrote the inline block of neet.html (%d Table 58 cells checked)" % n)


if __name__ == "__main__":
    main()
