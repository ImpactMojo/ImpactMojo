#!/usr/bin/env python3
"""By the numbers: one-figure cards computed from data the site already holds.

Each card is a function below that reads the site's own data files, computes
its figures, and returns what the card says, the table behind it, and its
sources. Nothing on a card is typed by hand, so a card cannot drift from the
page that shows its working.

    python3 scripts/by-the-numbers/build.py          # write the page and the manifest
    python3 scripts/by-the-numbers/build.py --check  # fail if either is stale
    node scripts/by-the-numbers/render.mjs           # draw the card images

The script writes by-the-numbers/index.html (the page, with every card's
working), data/by-the-numbers/cards.json (what render.mjs draws), the By the
numbers group on explorers.html, and one site-search row per card in
data/search-index.json, which build-catalog-extras.py then carries into the
catalogue. The number of cards must equal "by-the-numbers" in data/counts.json. Each
image is named by a hash of what it shows, so a changed figure gets a new
file and --check fails until it is drawn.

To add a card: write a function that returns a dict shaped like csr_need()'s,
add it to CARDS, run the build, then render.mjs.
"""
import csv
import datetime
import hashlib
import html
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "scripts" / "landing"))
from rooms import lib as rooms  # noqa: E402  the page shell the Data Room pages share

DATA = ROOT / "data" / "by-the-numbers"
PAGE = ROOT / "by-the-numbers" / "index.html"
MANIFEST = DATA / "cards.json"
EXPLORERS = ROOT / "explorers.html"
SEARCH = ROOT / "data" / "search-index.json"
COUNTS = ROOT / "data" / "counts.json"
EX_START, EX_END = "<!-- by-the-numbers:start -->", "<!-- by-the-numbers:end -->"
IMG_DIR = "assets/by-the-numbers"
SERIES = "By the numbers"
E = html.escape

# The 28 states. Union territories are left out of the state comparisons,
# because the CSR series and the poverty index do not cover the same set of them.
STATES = ["Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh", "Goa",
          "Gujarat", "Haryana", "Himachal Pradesh", "Jharkhand", "Karnataka", "Kerala",
          "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram", "Nagaland",
          "Odisha", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura",
          "Uttar Pradesh", "Uttarakhand", "West Bengal"]


def fail(msg):
    raise SystemExit("FAIL - " + msg)


def key(name):
    return re.sub(r"\s+", " ", name.lower().replace("&", "and")).strip()


def read_csv(path):
    with open(path, encoding="utf-8", newline="") as f:
        return list(csv.DictReader(f))


def rupees(x):
    return "₹" + format(round(x), ",")


def crore(x):
    return "₹" + format(round(x), ",") + " crore"


# ---------------------------------------------------------------- cards

def csr_need():
    year = "2022-23"
    col = "csr_expenditure_2022_23"
    rows = json.loads((ROOT / "data" / "csr-india.json").read_text(encoding="utf-8"))
    csr = {key(r["state_ut"].rstrip("*")): r for r in rows["series"]["ls_state"]["rows"]}
    mpi = {key(r["state"]): r for r in read_csv(DATA / "niti-mpi-2023.csv")}
    pop = {key(r["state"]): int(r["persons_1_oct_2022"]) for r in read_csv(DATA / "population-2022-10.csv")}

    total = csr["total"][col]
    unassigned_keys = ("pan india", "other centralized funds", "nec/not mentioned")
    unassigned = sum(csr[k][col] for k in unassigned_keys)
    parts = sum(r[col] for k, r in csr.items() if k != "total")
    if abs(parts - total) > 1:
        fail(f"CSR {year}: the rows add to {parts:.2f}, the Total row says {total:.2f}")

    table = []
    for s in STATES:
        k = key(s)
        for src, name in ((csr, "CSR series"), (mpi, "poverty index"), (pop, "population projection")):
            if k not in src:
                fail(f"{s} is missing from the {name}")
        spend = csr[k][col]
        table.append(dict(state=s, mpi=float(mpi[k]["mpi_2019_21"]),
                          headcount=float(mpi[k]["headcount_2019_21"]),
                          crore=spend, pop=pop[k], per_head=spend * 1e7 / pop[k]))
    table.sort(key=lambda r: (-r["mpi"], -r["headcount"]))

    def group(g):
        return sum(r["crore"] for r in g) * 1e7 / sum(r["pop"] for r in g)

    most, least = table[:5], table[-5:]
    # The five at each end must be clear of the sixth, or "the five" is a tie broken by list order.
    # NITI prints the MPI to three decimals, so ties happen; the headcount ratio breaks them.
    rank = [(r["mpi"], r["headcount"]) for r in table]
    if rank[4] == rank[5] or rank[-5] == rank[-6]:
        fail("CSR card: the five-state groups are not separated by MPI and headcount")
    ties = [f"{a['state']} and {b['state']}" for a, b in ((table[4], table[5]), (table[-6], table[-5]))
            if a["mpi"] == b["mpi"]]
    by = {r["state"]: r for r in table}
    top, low = by["Bihar"], by["Maharashtra"]
    ratio_mpi = top["mpi"] / low["mpi"]
    ratio_csr = low["per_head"] / top["per_head"]

    return dict(
        id="csr-need",
        kick="Money", big=rupees(top["per_head"]),
        say=(f"of company CSR money was spent per resident in Bihar in {year}. "
             f"In Maharashtra it was {rupees(low['per_head'])}."),
        hot="Bihar", caption=f"CSR spending per resident, {year}",
        title="CSR spending per resident against multidimensional poverty, by state",
        tags=["CSR", "corporate social responsibility", "multidimensional poverty", "MPI", "NITI Aayog", "state inequality"],
        topic=f"CSR, {year}",
        headline=(f"Bihar received {rupees(top['per_head'])} of company CSR spending per resident "
                  f"in {year}. Maharashtra received {rupees(low['per_head'])}."),
        sub=(f"Bihar's multidimensional poverty index is {ratio_mpi:.1f} times Maharashtra's. "
             f"Maharashtra's CSR per resident is {round(ratio_csr)} times Bihar's."),
        pair=[dict(label="Five states with the most multidimensional poverty",
                   value=rupees(group(most)), unit="CSR per resident",
                   names=[r["state"] for r in most]),
              dict(label="Five states with the least",
                   value=rupees(group(least)), unit="CSR per resident",
                   names=[r["state"] for r in least])],
        chart=dict(title="CSR per resident, states ordered from most to least multidimensional poverty",
                   bars=[[r["state"], round(r["per_head"], 1)] for r in table],
                   highlight=["Bihar", "Maharashtra"],
                   axis=["Most poverty", "Least poverty"], prefix="₹", suffix="", decimals=0),
        note=(f"{crore(unassigned)} ({100 * unassigned / total:.0f}% of the {crore(total)} total) was spent "
              f"\"PAN India\" or with no state named, and is outside every figure here. A project is "
              f"counted in the state the company reported for it."),
        sources=[
            dict(name="Ministry of Corporate Affairs, reply to Lok Sabha Unstarred Question 161, 20 July 2026",
                 detail="Annexure I, State/UT-wise CSR expenditure, 2022-23 column, data updated to 31 March 2026",
                 url="https://sansad.in/getFile/lsapps/loksabhaquestions/annex/188/AU161_1zCBRl.pdf?source=lsapps"),
            dict(name="NITI Aayog, National Multidimensional Poverty Index: A Progress Review 2023",
                 detail="Overview of States and UTs, p. 36; MPI from NFHS-5 (2019-21)",
                 url="https://www.niti.gov.in/sites/default/files/2023-08/India-National-Multidimentional-Poverty-Index-2023.pdf"),
            dict(name="Technical Group on Population Projections, Population Projections for India and States 2011-2036 (MoHFW, November 2019)",
                 detail="Table 14, projected population on 1 October 2022, pp. 121-136",
                 url="https://nhm.gov.in/New_Updates_2018/Report_Population_Projection_2019.pdf")],
        page="/csr.html",
        page_label="CSR Explorer",
        table_title="Every state",
        method=[
            "CSR per resident is a state's 2022-23 CSR spending divided by its projected population on 1 October 2022, the middle of the financial year.",
            "States are ranked by NITI Aayog's multidimensional poverty index (MPI) for 2019-21, and where two share an MPI at the three decimals NITI prints, by the share of people who are poor (the headcount ratio)."
            + (f" That decides {', '.join(ties)}." if ties else ""),
            "The five-state figures pool spending and population across the five, so a small state does not count as much as a large one.",
            f"The {crore(unassigned)} recorded as \"PAN India\", \"Other Centralized Funds\" or \"NEC/Not Mentioned\" is not assigned to any state and is left out. Spreading it by population would raise every state by the same amount per resident and change none of the ranks.",
            "The CSR Explorer divides by the 2011 census, the last count taken, so its per-resident figures run higher than these for fast-growing states.",
            "The ministry records the state the company reported for each project. A company headquartered in Mumbai can report national work as Maharashtra's, so part of the gap measures where companies are based."],
        columns=["State", "MPI 2019-21", "CSR 2022-23 (₹ crore)", "Population, 1 Oct 2022", "CSR per resident"],
        rows=[[r["state"], f"{r['mpi']:.3f}", f"{r['crore']:,.1f}", f"{r['pop']:,}", f"₹{r['per_head']:,.1f}"]
              for r in table],
    )


def pct(x, d=1):
    return f"{x:.{d}f}%"


def undertrials_caste():
    d = json.loads((ROOT / "data" / "justice-explorer.json").read_text(encoding="utf-8"))
    # A state is used only where the prison table records caste for its undertrials
    # and the census population shares passed the explorer's cross-check. Both
    # sides of the national figure are pooled over the same states.
    used, left = [], []
    for s in d["states"]:
        c = s["caste"]
        if not c or any(v is None for v in c.values()) or s["sc_pct"] is None or s["st_pct"] is None:
            left.append(s["name"])
            continue
        used.append(s)
    pop = sum(s["population_2011"] for s in used)
    ut = sum(sum(s["caste"].values()) for s in used)
    sc_u = 100 * sum(s["caste"]["sc"] for s in used) / ut
    st_u = 100 * sum(s["caste"]["st"] for s in used) / ut
    sc_p = sum(s["population_2011"] * s["sc_pct"] for s in used) / pop
    st_p = sum(s["population_2011"] * s["st_pct"] for s in used) / pop
    want = ["Andhra Pradesh", "Arunachal Pradesh", "Delhi", "Himachal Pradesh", "Karnataka",
            "Ladakh", "Maharashtra", "Telangana", "Uttarakhand"]
    if sorted(left) != sorted(want):
        fail(f"undertrials card: the states left out changed to {sorted(left)}; check why before publishing")

    MIN = 1000
    table = []
    for s in used:
        c = s["caste"]
        t = sum(c.values())
        u = 100 * (c["sc"] + c["st"]) / t
        p = s["sc_pct"] + s["st_pct"]
        table.append(dict(state=s["name"], ut=t, u=u, p=p, ratio=u / p))
    table.sort(key=lambda r: -r["ratio"])
    big = [r for r in table if r["ut"] >= MIN]
    hi, lo = big[0], big[-1]

    return dict(
        id="undertrials-caste",
        kick="Justice", big=pct(sc_u + st_u, 0),
        say=f"of undertrial prisoners are from Scheduled Castes and Tribes, who are {pct(sc_p + st_p, 0)} of the population.",
        title="Undertrial prisoners by caste, against the population",
        tags=["undertrial prisoners", "NCRB", "prison statistics", "Scheduled Castes", "Scheduled Tribes", "criminal justice"],
        topic="Undertrial prisoners, 31 December 2024",
        headline=(f"Scheduled Castes and Tribes are {pct(sc_p + st_p)} of the population "
                  f"and {pct(sc_u + st_u)} of undertrial prisoners."),
        sub=(f"Scheduled Castes are {pct(sc_p)} of the population and {pct(sc_u)} of undertrials. "
             f"Scheduled Tribes are {pct(st_p)} and {pct(st_u)}."),
        pair=[dict(label="Share of undertrial prisoners", value=pct(sc_u + st_u, 0),
                   unit="Scheduled Castes and Tribes"),
              dict(label="Share of the population", value=pct(sc_p + st_p, 0),
                   unit="Scheduled Castes and Tribes")],
        chart=dict(title=f"SC and ST share of undertrials over their share of the population, states with {MIN:,}+ undertrials (1 means in proportion)",
                   bars=[[r["state"], round(r["ratio"], 2)] for r in big],
                   highlight=[hi["state"], lo["state"]],
                   axis=["Most over-represented", "Least"], prefix="", suffix="×", decimals=1),
        note=(f"An undertrial has not been convicted of the offence they are held for. Prisoners are counted "
              f"on 31 December 2024 and people in the 2011 census. {', '.join(sorted(left)[:-1])} and {sorted(left)[-1]} are left out "
              f"(see the working)."),
        sources=[
            dict(name="National Crime Records Bureau, Prison Statistics India 2024",
                 detail="Table 2.11D, Caste of Undertrial Prisoners as on 31st December, 2024",
                 url="https://www.ncrb.gov.in/uploads/files/PSI-2024ason26022026.pdf"),
            dict(name="Census of India 2011, Scheduled Caste population by state",
                 detail="Open Government Data Platform resource c1c221ef-324a-4715-bc02-58172107c162",
                 url="https://www.data.gov.in/"),
            dict(name="Ministry of Tribal Affairs, State/UT-wise Scheduled Tribe population as per Census 2011",
                 detail="Open Government Data Platform resource a5cd7e55-2e13-4017-9f8c-410dad9cc518",
                 url="https://www.data.gov.in/")],
        page="/justice.html",
        page_label="Justice Explorer",
        table_title="Every state",
        method=[
            "A state's share is its Scheduled Caste and Scheduled Tribe undertrials divided by all its undertrials whose caste the prison recorded.",
            "The population share is the state's Scheduled Caste and Scheduled Tribe population in the 2011 census over its total population. The 2021 census was not held, so 2011 is the latest count.",
            "The national figures pool prisoners and people across the same states, so both sides cover the same places.",
            "Arunachal Pradesh, Delhi, Himachal Pradesh, Karnataka, Maharashtra and Uttarakhand reported no caste breakdown for their undertrials in 2024. West Bengal sent no 2024 data, so NCRB reprinted its 2023 figures, which are used here. Andhra Pradesh and Telangana are left out because the 2011 count covers the undivided state, and Ladakh because it was not a separate unit in 2011.",
            "Scheduled Tribe population is taken from the Ministry of Tribal Affairs table.",
            f"The chart leaves out states with fewer than {MIN:,} undertrials whose caste was recorded, where a few dozen people move the ratio a long way. The table shows every state.",
            "Over-representation among undertrials can come from arrest, from charge, or from who can raise bail. These figures do not say which."],
        columns=["State", "Undertrials, caste recorded", "SC and ST share of undertrials", "SC and ST share of population, 2011", "Ratio"],
        rows=[[r["state"], f"{r['ut']:,.0f}", pct(r["u"]), pct(r["p"]), f"{r['ratio']:.2f}"] for r in table],
    )


def travel_by_sex():
    d = json.loads((ROOT / "data" / "nhts-india.json").read_text(encoding="utf-8"))
    w = d["workers_travelling"]
    i = w["ages"].index("15+")
    get = lambda sector, sex: w["rows"][sector][sex][i]
    cost = d["monthly_cost"]["workers"]
    men, women = get("Rural+Urban", "Male"), get("Rural+Urban", "Female")
    groups = [("Rural men", "Rural", "Male"), ("Rural women", "Rural", "Female"),
              ("Urban men", "Urban", "Male"), ("Urban women", "Urban", "Female")]
    for sector in ("Rural", "Urban", "Rural+Urban"):
        lo, hi = sorted((get(sector, "Male"), get(sector, "Female")))
        if not lo <= get(sector, "Person") <= hi:
            fail(f"travel card: the {sector} person figure is not between the male and female figures")
    src = d["_source"]
    return dict(
        id="travel-by-sex",
        kick="Work", big=pct(women, 0),
        say=f"of working women made a trip of a kilometre or more to work. Among working men it was {pct(men, 0)}.",
        title="How men and women get to work, from the National Household Travel Survey",
        tags=["travel survey", "NHTS", "commuting", "women's work", "female labour force", "transport"],
        topic="Getting to work, 2025-26",
        headline=(f"{pct(men)} of working men made a trip of a kilometre or more to work on the survey's travel day. "
                  f"For working women it was {pct(women)}."),
        sub=(f"Among workers with a fixed workplace, women spend {rupees(cost['Rural+Urban']['Female'])} a month "
             f"on the trip there and back. Men spend {rupees(cost['Rural+Urban']['Male'])}."),
        pair=[dict(label="Working men who travel to work", value=pct(men, 0), unit="aged 15 and over"),
              dict(label="Working women who travel to work", value=pct(women, 0), unit="aged 15 and over")],
        chart=dict(title="Workers aged 15+ who travel 1 km or more to work, %",
                   bars=[[name, get(sec, sex)] for name, sec, sex in groups],
                   highlight=["Rural women", "Urban women"],
                   axis=None, prefix="", suffix="%", decimals=1),
        note=("A worker who works at home or within a kilometre of it makes no trip the survey counts, "
              "so part of the gap is where women's work is."),
        sources=[dict(name=f"{src['publisher']}, {src['title']}",
                      detail="Table 3 (workers who travel, by sector, sex and age) and Figure 5 (monthly cost), released 5 October 2026",
                      url=src["url"])],
        page="/nhts.html",
        page_label="Travel Survey Explorer",
        table_title="By sector and sex",
        method=[
            "Workers are people aged 15 and over working in the week before the survey (current weekly status).",
            "A worker travels if they make a trip of 1 km or more to a fixed or non-fixed workplace on the travel day. Shorter trips were not recorded.",
            "The monthly cost covers trips to and from a fixed workplace only, so it leaves out workers whose place of work changes.",
            "The figures are the survey's own estimates for persons, from the press note's tables. The survey publishes no breakdown by sex for each state."],
        columns=["Sector", "Men who travel to work", "Women who travel to work", "Men, monthly cost", "Women, monthly cost"],
        rows=[[sec, pct(get(sec, "Male")), pct(get(sec, "Female")),
               rupees(cost[sec]["Male"]), rupees(cost[sec]["Female"])] for sec in ("Rural", "Urban", "Rural+Urban")],
    )


def obc_dates():
    d = json.loads((ROOT / "data" / "castes-india.json").read_text(encoding="utf-8"))
    obc = [r for r in d["obc"] if r["status"] == "Active"]
    dated = [r for r in obc if r["dated_year"] and r["file_year"]]
    first = [r for r in dated if r["dated_year"] == 1993]
    later = [r for r in dated if r["dated_year"] > 1993]
    moved = [r for r in later if r["file_year"] != r["dated_year"]]
    if any(r["file_year"] != 1993 for r in first):
        fail("OBC card: some 1993 entries carry another file year; the card's first sentence no longer holds")
    if len(first) + len(later) != len(dated):
        fail("OBC card: an entry is dated before 1993")
    gaps = sorted({abs(r["file_year"] - r["dated_year"]) for r in moved})
    per = {}
    for r in later:
        n, m = per.get(r["state"], (0, 0))
        per[r["state"]] = (n + 1, m + (r["file_year"] != r["dated_year"]))
    table = sorted(([s, n, m, 100 * m / n] for s, (n, m) in per.items()), key=lambda r: (-r[3], -r[1], r[0]))
    MIN = 20
    chart = [r for r in table if r[1] >= MIN]
    full = sorted(r[0] for r in chart if r[3] == 100)
    year = lambda y, kind: sum(1 for r in later if r[kind] == y)
    f98, d98 = year(1998, "file_year"), year(1998, "dated_year")
    return dict(
        id="obc-dates",
        kick="Caste", big=str(len(moved)),
        say=f"of the {len(later):,} entries added to the Central OBC list after 1993 are filed under a different year from the date on their resolution.",
        title="Dates on the Central OBC list, file year against resolution date",
        tags=["OBC list", "Other Backward Classes", "NCBC", "caste", "gazette", "reservations"],
        topic="Central OBC list, 1993-2016",
        headline=(f"{len(moved)} of the {len(later):,} entries added to the Central OBC list after 1993 "
                  f"are filed under a different year from the date on their resolution."),
        sub=(f"The gazette file numbers put {f98} additions in 1998. "
             f"No entry's resolution is dated 1998."),
        pair=[dict(label="Added after 1993, with a printed date", value=f"{len(later):,}", unit="entries"),
              dict(label="Filed under another year", value=f"{len(moved)}", unit=f"{100 * len(moved) / len(later):.0f}% of them")],
        chart=dict(title=f"Share of post-1993 entries filed under another year, states with {MIN}+ such entries",
                   bars=[[r[0], round(r[3], 1)] for r in chart],
                   highlight=[chart[0][0], chart[-1][0]],
                   axis=["Most misdated", "Least"], prefix="", suffix="%", decimals=0),
        note=(f"The difference is {gaps[0]} to {gaps[-1]} years. All {len(first):,} entries in the first list "
              f"of 1993 carry 1993 in both places."),
        sources=[dict(name="Jolad, S. and Kalyani, G. (2026), Database of castes: SC, ST, OBC and 1931 Caste Census, Harvard Dataverse, V1.1",
                      short="Jolad and Kalyani, Database of castes (2026)",
                      detail="OBC list, with the gazette file number and the printed resolution date of every entry",
                      url=d["_source"]["doi"])],
        page="/castes.html",
        page_label="Caste Lists Explorer",
        table_title="Every state",
        method=[
            "The database records, for each entry, the year in its gazette file number (12011/14/2004-BCC is 2004) and the date printed on the resolution that added it.",
            f"An entry counts as filed under another year when the two years differ. {len([r for r in obc if not r['dated_year']])} active entries print no date and are left out.",
            "File 12011/14/2004-BCC, for example, carries a resolution dated 12 March 2007.",
            f"The chart leaves out states with fewer than {MIN} entries added after 1993. The table shows every state."
            + (f" Every later entry is filed under another year in {', '.join(full[:-1])} and {full[-1]}." if len(full) > 1 else ""),
            "A count of castes added each year is right only if it uses the resolution date. Analysis that reads the year off the file number moves the additions back by one to five years."],
        columns=["State", "Entries added after 1993", "Filed under another year", "Share"],
        rows=[[r[0], f"{r[1]:,}", f"{r[2]:,}", pct(r[3])] for r in table],
    )

def parliament_committees():
    rows = read_csv(ROOT / "data" / "by-the-numbers" / "prs-bills.csv")
    terms = [("15th", "2009 to 2014"), ("16th", "2014 to 2019"), ("17th", "2019 to 2024"), ("18th", "2024 to 2026")]
    out = []
    for lok, years in terms:
        r = [x for x in rows if x["lok_sabha"] == lok]
        sent = sum(1 for x in r if x["committee_date"])
        passed = [x for x in r if x["status"] == "Passed"]
        days = sorted((datetime.date.fromisoformat(x["final_passage_date"])
                       - datetime.date.fromisoformat(x["introduced"])).days
                      for x in passed if x["final_passage_date"])
        if not r or not days:
            fail(f"Parliament card: no bills or no dated passages for the {lok} Lok Sabha")
        med = days[len(days) // 2] if len(days) % 2 else (days[len(days) // 2 - 1] + days[len(days) // 2]) / 2
        fast = sum(1 for d in days if d <= 7)
        out.append(dict(lok=lok, years=years, n=len(r), sent=sent, share=100 * sent / len(r),
                        passed=len(passed), dated=len(days), median=med, fast=fast))
    a, b = out[0], out[2]
    if not (a["share"] > b["share"]):
        fail("Parliament card: the committee share no longer falls from the 15th to the 17th Lok Sabha")
    return dict(
        id="bills-committees",
        kick="Government", big=f"{b['share']:.0f}%",
        say=f"of government bills went to a committee in the 17th Lok Sabha. In the 15th it was {a['share']:.0f}%.",
        hot=f"{b['lok']} ({b['years']})",
        title="Government bills sent to a parliamentary committee, 15th to 18th Lok Sabha",
        tags=["Parliament", "Lok Sabha", "bills", "parliamentary committees", "legislation", "PRS"],
        topic="Parliamentary scrutiny of bills, 2009-2026",
        headline=(f"{a['share']:.0f}% of bills in the 15th Lok Sabha went to a committee. "
                  f"In the 17th, {b['share']:.0f}% did."),
        sub=(f"The typical bill that passed took {a['median']:.0f} days in the 15th and {b['median']:.0f} in the 17th."),
        pair=[dict(label=f"Sent to a committee, {a['lok']} Lok Sabha", value=f"{a['share']:.0f}%", unit=f"{a['sent']} of {a['n']} bills"),
              dict(label=f"Sent to a committee, {b['lok']} Lok Sabha", value=f"{b['share']:.0f}%", unit=f"{b['sent']} of {b['n']} bills")],
        chart=dict(title="Share of bills sent to a committee, by Lok Sabha",
                   bars=[[f"{o['lok']} ({o['years']})", round(o["share"], 1)] for o in out],
                   highlight=[f"{a['lok']} ({a['years']})", f"{b['lok']} ({b['years']})"],
                   axis=["Earlier Lok Sabha", "Later Lok Sabha"], prefix="", suffix="%", decimals=0),
        note=f"The 18th Lok Sabha is still sitting. Its median passage so far took {out[3]['median']:.0f} days.",
        sources=[dict(name="PRS Legislative Research, Bill Track (CC BY 4.0), read 15 December 2026",
                      short="PRS Legislative Research, Bill Track",
                      detail="Introduction, committee and passage dates of each bill",
                      url="https://prsindia.org/billtrack")],
        page="/dataverse.html#parliament-bills-database",
        page_label="Parliament Bills database, in the Dataverse",
        table_title="Every Lok Sabha",
        method=[
            "A bill is counted in the Lok Sabha during whose term it was introduced, in either House. Terms run from the day each Lok Sabha was constituted.",
            "A bill counts as sent to a committee when its PRS page shows an In Committee entry or a committee report. That covers standing, joint and select committees.",
            "A bill counts as passed when PRS records its status as Passed. Days to pass run from introduction to the later of the two Houses' passage dates, for the bills where PRS shows both dates.",
            "Appropriation bills are left out. PRS tracks government bills and does not track most private members' bills, so these figures say nothing about those.",
            "The 14th Lok Sabha (2004 to 2009) is left out. PRS Bill Track covers only part of the bills of 2004 to 2006, so a share computed from it would be biased.",
            "The 18th Lok Sabha is still sitting, so its figures will change."],
        columns=["Lok Sabha", "Years", "Bills tracked", "Sent to a committee", "Share", "Passed", "Median days to pass", "Passed within 7 days"],
        rows=[[o["lok"], o["years"], f"{o['n']:,}", f"{o['sent']:,}", pct(o["share"]), f"{o['passed']:,}",
               f"{o['median']:.0f}", f"{o['fast']} of {o['dated']}"] for o in out],
    )

def nature_index():
    rows = read_csv(ROOT / "data" / "by-the-numbers" / "nri-south-asia.csv")
    N = 152  # countries and territories scored in the inaugural index
    for r in rows:
        r["nri"], r["hdi"], r["rank"] = float(r["nri"]), float(r["hdi"]), int(r["rank_from_lowest_of_152"])
    rows.sort(key=lambda r: r["nri"])
    if [r["rank"] for r in rows] != sorted(r["rank"] for r in rows):
        fail("Nature index card: ranks do not rise with the scores")
    india = next(r for r in rows if r["country"] == "India")
    below = [r["country"] for r in rows if r["nri"] < india["nri"]]
    best = rows[-1]
    return dict(
        id="nature-relationship-index",
        kick="Climate", big=f"{india['nri']:.3f}",
        say=f"is India’s score on UNDP’s Nature Relationship Index, {india['rank']}th lowest of {N} countries.",
        hot="India",
        title="Nature Relationship Index scores for South Asia, 2026",
        tags=["Nature Relationship Index", "UNDP", "Human Development Report", "biodiversity", "climate", "South Asia", "India"],
        topic="Nature Relationship Index, 2026",
        headline=f"India scores {india['nri']:.3f} on UNDP's Nature Relationship Index, {india['rank']}th lowest of {N} countries.",
        sub=f"In South Asia only {below[0]} scores lower. {best['country']}, with a low HDI, scores highest at {best['nri']:.3f}.",
        pair=[dict(label="India, Nature Relationship Index", value=f"{india['nri']:.3f}", unit=f"{india['rank']}th lowest of {N}"),
              dict(label="India, Human Development Index", value=f"{india['hdi']:.3f}", unit="on the same 0 to 1 scale")],
        chart=dict(title="Nature Relationship Index score, South Asia",
                   bars=[[r["country"], r["nri"]] for r in rows],
                   highlight=["India"], axis=["Lower score", "Higher score"], prefix="", suffix="", decimals=3),
        note="Across all 152 countries the index and the HDI are almost uncorrelated (+0.091, as UNDP reports).",
        sources=[dict(name="UNDP Human Development Report Office (2026), Nature Relationship Index: inaugural version",
                      short="UNDP, Nature Relationship Index (2026)",
                      detail="Country scores for the index and the HDI, from the index's own page",
                      url="https://hdr.undp.org/nature-relationship-index")],
        page="/dataverse.html#nature-relationship-index",
        page_label="Nature Relationship Index, in the Dataverse",
        table_title="South Asia",
        method=[
            "The index scores 152 countries and territories from 0 to 1 on six indicators in three dimensions: nature is accessible, respected and safeguarded. Each indicator carries one sixth of the score.",
            "A higher score is a better outcome on those indicators. A score is not the share of a country that is sustainable, and small differences should not be over-read.",
            "Natural conditions differ. Dryland and forest-rich countries, and large and small ones, face different constraints, so differences between scores do not reflect policy alone.",
            "Habitat conserved measures protected-area coverage, not how well the areas are protected. UNDP notes that missing protected-area data for India were estimated from OpenStreetMap outlines.",
            "The table lists the seven South Asian countries in the index's own regional field. Maldives is not among the 152 scored. The rank counts from the lowest score."],
        columns=["Country", "Index score", "HDI", f"Rank from lowest (of {N})"],
        rows=[[r["country"], f"{r['nri']:.3f}", f"{r['hdi']:.3f}", str(r["rank"])] for r in rows],
    )


def reserves_1991():
    rows = read_csv(ROOT / "data" / "by-the-numbers" / "india-reserves-1989-1993.csv")
    res = {r["month"]: float(r["reserves_excl_gold_usd_million"]) for r in rows}
    fx = {r["month"]: float(r["rupees_per_usd_monthly_average"]) for r in rows}
    months = sorted(res)
    trough = min(months, key=res.get)
    # The comparison is the low against the same month a year before. Any "highest month before the
    # low" would depend on where this file's window starts, so none is used.
    peak = f"{int(trough[:4]) - 1}{trough[4:]}"
    if peak not in res:
        fail("1991 card: the data file has no month a year before the low")
    drop = res[trough] / res[peak] - 1
    regained = next(m for m in months if m > trough and res[m] >= res[peak])
    # The month in which the rupee lost most against the dollar, 1990 to 1993.
    jumps = {m: fx[m] / fx[p] - 1 for p, m in zip(months, months[1:]) if "1990-01" <= m <= "1993-12"}
    devalue = max(jumps, key=jumps.get)
    prev = months[months.index(devalue) - 1]
    if (trough, devalue) != ("1991-06", "1991-07"):
        fail(f"1991 card: trough {trough} and rupee fall {devalue} are not June and July 1991; check the series before the text is reused")
    lost = 1 - fx[prev] / fx[devalue]

    def mon(m):
        d = datetime.date(int(m[:4]), int(m[5:]), 1)
        return d.strftime("%B %Y")

    def short(m):
        return datetime.date(int(m[:4]), int(m[5:]), 1).strftime("%b %Y")

    picks = [m for m in months if m[5:] == trough[5:]]
    return dict(
        id="reserves-1991",
        kick="Money", big=f"${res[trough] / 1000:.2f} bn",
        say=f"was all India had in foreign exchange reserves, gold apart, in {mon(trough)}.",
        hot=short(trough),
        title="India's foreign exchange reserves around the 1991 crisis",
        tags=["foreign exchange reserves", "1991 crisis", "balance of payments", "rupee", "economic reforms", "IMF", "India"],
        topic="India's reserves and the rupee, 1989 to 1993",
        headline=f"India's reserves excluding gold were ${res[trough] / 1000:.2f} billion in {mon(trough)}, {abs(drop) * 100:.0f}% below a year before.",
        sub=f"Back above the {short(peak)} level by {short(regained)}. In {mon(devalue)} the rupee lost {lost * 100:.0f}% of its dollar value.",
        pair=[dict(label=f"Reserves excl. gold, {short(trough)}", value=f"${res[trough] / 1000:.2f} bn", unit=f"from ${res[peak] / 1000:.2f} bn in {short(peak)}"),
              dict(label=f"Rupees per US dollar, {short(devalue)}", value=f"{fx[devalue]:.2f}", unit=f"from {fx[prev]:.2f} in {short(prev)}, monthly averages")],
        chart=dict(title="Reserves excluding gold, US$ billion",
                   bars=[[short(m), round(res[m] / 1000, 2)] for m in picks],
                   highlight=[short(peak), short(trough)], axis=["Earlier", "Later"], prefix="$", suffix="", decimals=2),
        note="Gold is not in this series, so the Reserve Bank's own totals were higher. The card gives no cause.",
        sources=[dict(name="International Monetary Fund, International Financial Statistics, series Reserves Excluding Gold for India, via FRED (TRESEGINM052N)",
                      short="IMF via FRED",
                      detail="Monthly total reserves excluding gold, millions of US dollars. IMF copyright, citation required",
                      url="https://fred.stlouisfed.org/series/TRESEGINM052N"),
                 dict(name="Board of Governors of the Federal Reserve System, G.5 Foreign Exchange Rates, series EXINUS, via FRED",
                      short="Federal Reserve via FRED",
                      detail="Monthly average of daily noon buying rates, Indian rupees per US dollar",
                      url="https://fred.stlouisfed.org/series/EXINUS")],
        page="/dataverse.html#fred-data",
        page_label="FRED section of the Dataverse",
        table_title="Reserves and the rupee",
        method=[
            "Reserves are the IMF's monthly figure for total reserves excluding gold, in millions of US dollars, as FRED carries it. The data were retrieved on 17 December 2026. The series does not say whether each month is a month-end or an average, so the card compares months with each other and does not read a single month as a day.",
            f"The low is the lowest month in 1989 to 1993 ({short(trough)}). It is compared with the same month a year earlier ({short(peak)}), so the comparison does not depend on where the file starts.",
            "The exchange rate is the Federal Reserve's monthly average of daily noon buying rates in New York. A monthly average blends the days before and after a change, so the move recorded for July 1991 is smaller than the move the rupee made on the days it was devalued.",
            "Gold is outside the reserves series, so the Reserve Bank's total reserves, which include gold, were higher than the series on the card. The card gives no cause for any movement.",
            f"The chart shows the same calendar month ({mon(trough).split()[0]}) in each year from 1989 to 1993. The table gives every month from January 1989 to December 1993.",
            "The two series are published by different bodies and are not adjusted to each other."],
        columns=["Month", "Reserves excluding gold, US$ million", "Rupees per US dollar"],
        rows=[[mon(m), format(round(res[m]), ","), f"{fx[m]:.2f}"] for m in months],
    )


def femicide_regions():
    rows = read_csv(ROOT / "data" / "by-the-numbers" / "femicide-2025-regions.csv")
    for r in rows:
        r["n"], r["rate"] = int(r["victims_partner_or_family_2025"]), float(r["rate_per_100000_women_and_girls"])
    total = sum(r["n"] for r in rows)
    if total != 47000:
        fail(f"Femicide card: regional victims add to {total:,}, the brief's total is 47,000")
    rows.sort(key=lambda r: -r["rate"])
    asia = next(r for r in rows if r["region"] == "Asia")
    return dict(
        id="femicide-regions",
        kick="Justice", big=f"{total:,}",
        say="women and girls were killed by a partner or relative in 2025. That is about five every hour.",
        title="Women and girls killed by partners or relatives, by region, 2025",
        tags=["femicide", "violence against women", "UNODC", "UN Women", "intimate partner violence", "homicide", "Asia"],
        topic="Femicide estimates, 2025",
        headline="About 47,000 women and girls were killed by a partner or relative in 2025, five every hour.",
        sub=f"Africa's rate was {rows[0]['rate']:.1f} per 100,000 women and girls. Asia's was {asia['rate']:.1f}.",
        pair=[dict(label="Killed by a partner or relative, 2025", value="47,000", unit="estimate, worldwide"),
              dict(label="Intentionally killed, 2025", value="78,000", unit="about 60% by a partner or relative")],
        chart=dict(title="Partner and family femicide per 100,000 women and girls, 2025",
                   bars=[[r["region"], r["rate"]] for r in rows],
                   highlight=[rows[0]["region"], "Asia"], axis=["Highest rate", "Lowest rate"], prefix="", suffix="", decimals=1),
        note=f"Asia had {asia['n']:,} of the 47,000 victims, {100 * asia['n'] / total:.0f}% of them, at the second lowest rate.",
        sources=[dict(name="UNODC and UN Women (2026), Femicides in 2025: Global Estimates of Intimate Partner/Family Member Femicides",
                      short="UNODC and UN Women, Femicides in 2025",
                      detail="Regional estimates of victims and rates, and the worldwide totals",
                      url="https://www.unodc.org/documents/data-and-analysis/briefs/Femicide_Brief_2026.pdf")],
        page="/crime.html",
        page_label="Crime Explorer",
        table_title="Every region",
        method=[
            "Femicide here means intentional killings of women and girls by an intimate partner or another family member. The brief also defines other gender-related killings, but data on them are too limited to estimate.",
            "Where a country reports no data, the estimate is imputed, so the regional figures are indicative of scale and not precise. UNODC says the fall from 50,000 in 2024 should not be read as a decline, because it mostly reflects better data.",
            "The estimates come mainly from national reports to the UN Survey of Crime Trends. Africa's figures should be read with caution, because data are missing in some countries there.",
            "The brief's regional rates are per 100,000 female population. Population comes from the UN World Population Prospects 2024.",
            "The brief's worldwide figure for all intentional killings of women and girls is about 78,000, of which roughly 60% were by a partner or relative."],
        columns=["Region", "Victims, 2025", "Rate per 100,000 women and girls"],
        rows=[[r["region"], f"{r['n']:,}", f"{r['rate']:.1f}"] for r in rows],
    )


def load(name):
    return json.loads((ROOT / "data" / name).read_text(encoding="utf-8"))


def neet_women():
    d = load("neet-india.json")
    s = d["summary"]["broad"]["usual"]["15-29"]
    women, men = s["Rural+Urban"]["Female"], s["Rural+Urban"]["Male"]
    rate = d["rates"]["usual"]["Rural+Urban"]
    table = sorted(([st, rate["Female"][st][1], rate["Male"][st][1]] for st in d["states"]
                    if rate["Female"].get(st) and rate["Female"][st][1] is not None and rate["Male"][st][1] is not None),
                   key=lambda r: (-r[1], r[0]))
    src = d["_source"]
    return dict(
        id="neet-women", kick="Work", big=f"{women:.0f}%",
        say=f"of women aged 15 to 29 were not working, studying or training in 2025. Among men it was {men:.0f}%.",
        title="Young women and men outside work, education and training",
        tags=["NEET", "youth", "women's work", "PLFS", "unemployment", "education"],
        topic="Young people, 2025",
        headline=f"{pct(women)} of women aged 15 to 29 were not in employment, education or training in 2025. Among men it was {pct(men)}.",
        sub=f"The figure for women is {pct(s['Rural']['Female'])} in villages and {pct(s['Urban']['Female'])} in towns.",
        pair=[dict(label="Women aged 15 to 29", value=pct(women, 0), unit="not in work, education or training"),
              dict(label="Men aged 15 to 29", value=pct(men, 0), unit="not in work, education or training")],
        chart=dict(title="Not in employment, education or training, ages 15 to 29, %",
                   bars=[["Women", women], ["Men", men]], highlight=["Women"], axis=None, prefix="", suffix="%", decimals=1),
        hot="Women",
        note="The survey counts what a person usually did over the year before the interview.",
        sources=[dict(name=f"National Statistics Office, {src['title']}", short="National Statistics Office, PLFS 2025",
                      detail=f"Statements 30 and 30.1 and Table 57. {src['released']}", url=src["url"])],
        page="/neet.html", page_label="NEET Explorer", table_title="Every state and union territory",
        method=["A person is counted if, by usual status over the year, they were not employed and were not in education or training.",
                "The national figures and the state rates are the report's own, for villages and towns together.",
                "A rate for a small state or union territory rests on few households, so small differences between them should not be over-read."],
        columns=["State or union territory", "Women", "Men"],
        rows=[[r[0], pct(r[1]), pct(r[2])] for r in table])


def days_of_work():
    d = load("mgnrega-explorer.json")
    years = d["complete_years"]
    n = d["national"]
    short = lambda y: y[:5] + y[-2:]
    last = n[years[-1]]
    days = last["days_per_household"]
    if abs(days - last["persondays"] / last["households"]) > 1e-6:
        fail("days-of-work card: days per household is not persondays over households")
    full = lambda y: 100 * n[y]["hh_100_days"] / n[y]["households"]
    return dict(
        id="days-of-work", kick="Work", big=f"{days:.1f}",
        say=f"days of work reached the average household that got any under MGNREGA in {short(years[-1])}. The Act promised 100.",
        title="Days of work each household received under MGNREGA",
        tags=["MGNREGA", "employment guarantee", "rural work", "wages", "social protection"],
        topic=f"MGNREGA, {short(years[0])} to {short(years[-1])}",
        headline=f"Households that worked under MGNREGA got {days:.1f} days on average in {short(years[-1])}. The Act promised 100.",
        sub=f"{pct(full(years[-1]))} of those households reached the full hundred days.",
        pair=[dict(label=f"Average days worked, {short(years[-1])}", value=f"{days:.1f}", unit="per household that worked"),
              dict(label="Days the Act promised", value="100", unit="per rural household, on demand")],
        chart=dict(title="Average days of work per household that worked",
                   bars=[[short(y), round(n[y]["days_per_household"], 1)] for y in years],
                   highlight=[short(years[-1])], axis=None, prefix="", suffix="", decimals=1),
        pic="columns",
        note=f"Every household counted here got some work. The Act was repealed on 1 July 2026, so {short(years[-1])} is its last full year.",
        sources=[dict(name="Ministry of Rural Development, MGNREGA district reports, via data.gov.in", short="Ministry of Rural Development",
                      detail=f"Persondays and households that worked, {last['districts']} districts, read {d['_fetched']}",
                      url="https://www.data.gov.in/")],
        page="/mgnrega.html", page_label="MGNREGA Explorer", table_title="Every year",
        method=["Days per household are all the days worked in the year divided by the households that worked, with every district added up.",
                "Households that asked for work and got none are outside this average.",
                "The figures are cumulative within a financial year, so each year's value is its last reported month."],
        columns=["Year", "Households that worked", "Days per household", "Reached 100 days"],
        rows=[[short(y), f"{n[y]['households']:,.0f}", f"{n[y]['days_per_household']:.1f}", pct(full(y))] for y in years])


def districts_count():
    d = load("districts-india.json")
    count = [[str(y), len(u)] for y, u in zip(d["years"], d["units"])]
    y0, first = count[0]
    y1, now = count[-1]
    as_of = datetime.date.fromisoformat(d["directory"]["as_of"])
    when = f"{as_of.day} {as_of.strftime('%B %Y')}"
    at = dict((k, v) for k, v in count)
    return dict(
        id="districts", kick="Government", big=str(now),
        say=f"districts are in the government directory today. The {y0} Census had {first}.",
        title="How many districts India has, 1951 to 2026",
        tags=["districts", "administrative boundaries", "Census", "Local Government Directory"],
        topic=f"Districts, {y0} to {y1}",
        headline=f"India had {first} districts in {y0} and has {now} in the government's directory now.",
        sub=f"The 2011 Census counted {at['2011']}. {now - at['2011']} more are listed today.",
        pair=[dict(label=f"Districts, {y0} Census", value=str(first), unit="districts"),
              dict(label="Districts today", value=str(now), unit=f"listed on {when}")],
        chart=dict(title="Districts at each census, in 2024 and in 2026", bars=count, highlight=[y0, y1], axis=[y0, y1],
                   prefix="", suffix="", decimals=0),
        pic="columns",
        note="A district name in 2011 and the same name now may describe two different places.",
        sources=[dict(name=d["source"]["name"], short="India State Stories", detail=f"District lists, {y0} to 2024", url=d["source"]["url"]),
                 dict(name=d["directory"]["name"], short="Local Government Directory", detail=f"District list of {when}", url=d["directory"]["url"])],
        page="/districts.html", page_label="District Lineage Explorer", table_title="Every year held",
        method=["Each figure is the number of districts on that year's list. The lists to 2024 come from India State Stories and the 2026 list from the Local Government Directory.",
                "The explorer shows what each district was cut from, and which districts to add together before comparing two years."],
        columns=["Year", "Districts"], rows=[[y, str(n)] for y, n in count])


def nfhs(start):
    """India's row for one NFHS indicator: rural, urban, total for each of the three rounds."""
    d = load("nfhs-state.json")
    i = next((i for i, x in enumerate(d["I"]) if x[0].startswith(start)), None)
    if i is None or d["S"][0][0] != "All India":
        fail(f"NFHS cards: no all-India figures for an indicator that starts {start!r}")
    return d["V"][i][0]


NFHS_SOURCES = [
    dict(name="National Family Health Survey, rounds 4 and 5, Ministry of Statistics, eSankhyiki data service", short="NFHS-4 and NFHS-5",
         detail="India figures for 2015-16 and 2019-21", url="https://esankhyiki.mospi.gov.in/"),
    dict(name="International Institute for Population Sciences, NFHS-6 (2023-24) India fact sheet, May 2026", short="NFHS-6, IIPS",
         detail="India figures for 2023-24", url="https://rchiips.org/nfhs/")]
ROUNDS = ["2015-16", "2019-21", "2023-24"]


def private_caesareans():
    pr = nfhs("Births in a private health facility that were delivered by caesarean")
    pu = nfhs("Births in a public health facility that were delivered by caesarean")
    a, b = pr[8], pu[8]
    return dict(
        id="private-caesareans", kick="Health", big=f"{a:.0f}%",
        say=f"of births in private hospitals were by caesarean section in 2023-24. In public hospitals it was {b:.0f}%.",
        title="Births by caesarean section, private and public hospitals",
        tags=["caesarean", "childbirth", "maternal health", "NFHS-6", "private hospitals"],
        topic="Childbirth, 2015-16 to 2023-24",
        headline=f"{pct(a)} of births in private health facilities were by caesarean section. In public ones it was {pct(b)}.",
        sub=f"In 2015-16 the private figure was {pct(pr[2])} and the public figure {pct(pu[2])}.",
        pair=[dict(label="Private facilities, 2023-24", value=pct(a, 0), unit="of births by caesarean section"),
              dict(label="Public facilities, 2023-24", value=pct(b, 0), unit="of births by caesarean section")],
        chart=dict(title="Births by caesarean section, %",
                   bars=[[f"Private, {r}", round(pr[3 * i + 2], 1)] for i, r in enumerate(ROUNDS)] + [["Public, 2023-24", round(b, 1)]],
                   highlight=["Private, 2023-24"], axis=None, prefix="", suffix="%", decimals=1),
        hot="Private, 2023-24",
        note="These are births in the five years before each survey. The survey does not say how many of the operations were needed.",
        sources=NFHS_SOURCES, page="/nfhs-state.html", page_label="NFHS State Explorer", table_title="Villages and towns, by round",
        method=["Each figure is the share of births in that kind of facility, in the five years before the survey, that were by caesarean section.",
                "A private facility that takes more complicated births would show a higher share for that reason alone, and the survey does not adjust for it."],
        columns=["Facility and place"] + ROUNDS,
        rows=[[f"{name}, {place}"] + [pct(v[3 * i + j]) for i in range(3)]
              for name, v in (("Private", pr), ("Public", pu)) for j, place in enumerate(("villages", "towns", "all"))])


def women_online():
    v = nfhs("Women (age 15-49) who have ever used the internet")
    was, now, village, town = v[5], v[8], v[6], v[7]
    if not 32 < was < 35:
        fail(f"women-online card: {was}% in 2019-21 is not 'a third'")
    return dict(
        id="women-online", kick="Technology", big=f"{now:.0f}%",
        say="of women aged 15 to 49 have used the internet. In 2019-21 it was a third.",
        title="Women who have ever used the internet",
        tags=["internet", "digital divide", "women", "NFHS-6", "technology"],
        topic="Women and the internet, 2023-24",
        headline=f"{pct(now)} of women aged 15 to 49 have ever used the internet. In 2019-21 it was {pct(was)}.",
        sub=f"In villages it is {pct(village)} and in towns {pct(town)}.",
        pair=[dict(label="Women who have used the internet", value=pct(now, 0), unit="2023-24"),
              dict(label="The round before", value=pct(was, 0), unit="2019-21")],
        chart=dict(title="Women aged 15 to 49 who have ever used the internet, %",
                   bars=[["2019-21", round(was, 1)], ["2023-24", now], ["Villages, 2023-24", village], ["Towns, 2023-24", town]],
                   highlight=["2023-24"], axis=None, prefix="", suffix="%", decimals=1),
        hot="2023-24",
        note="Having ever used the internet includes a woman who has used it once.",
        sources=NFHS_SOURCES, page="/nfhs-state.html", page_label="NFHS State Explorer", table_title="Villages and towns",
        method=["The survey asks women aged 15 to 49 whether they have ever used the internet. It says nothing here about how often, or on whose phone.",
                "The question was first reported in 2019-21, so there is no figure for 2015-16."],
        columns=["Place", "2019-21", "2023-24"],
        rows=[[p, pct(v[3 + j]), pct(v[6 + j])] for j, p in enumerate(("Villages", "Towns", "All India"))])


def renewables_built():
    d = load("energy-india.json")
    a, was = d["all_india"], d["previous_edition"]
    built, could = a["re_installed_mw"], a["re_potential_mw"]
    share = 100 * built / could
    old = 100 * a["re_installed_mw_2024"] / was["re_potential_mw"]
    top = sorted((s for s in d["states"] if s["re_potential_mw"]), key=lambda s: -s["re_installed_mw"])[:10]
    return dict(
        id="renewables-built", kick="Climate", big=pct(share),
        say="of the renewable power India could generate had been built by March 2025.",
        title="Renewable power built, against what India could generate",
        tags=["renewable energy", "solar", "wind", "energy transition", "climate"],
        topic="Renewable power, 31 March 2025",
        headline=f"India had built {pct(share)} of the renewable power it is estimated to be able to generate by March 2025.",
        sub=f"That is {built:,} MW installed, against a potential of {could:,} MW.",
        pair=[dict(label="Installed, March 2025", value=f"{built / 1000:,.0f} GW", unit=f"{a['re_installed_mw_2024'] / 1000:,.0f} GW a year before"),
              dict(label="Estimated potential", value=f"{could / 1000:,.0f} GW", unit="Energy Statistics India 2026")],
        chart=dict(title="Renewable capacity installed, ten largest states, GW",
                   bars=[[s["name"], round(s["re_installed_mw"] / 1000, 1)] for s in top],
                   highlight=[top[0]["name"], top[-1]["name"]], axis=["Most built", "Tenth"], prefix="", suffix=" GW", decimals=1),
        pic=dict(squares=share),
        note=(f"The estimate of potential rose from {was['re_potential_mw']:,} MW in the 2025 edition, mostly for solar, "
              f"so the share fell from {pct(old)} while more was built."),
        sources=[dict(name="National Statistics Office, Energy Statistics India 2026", detail="Renewable potential and installed capacity by state, 31 March 2025",
                      url=d["source"]["url"])],
        page="/energy.html", page_label="Energy Explorer", table_title="Ten states with the most built",
        method=["The share is installed renewable capacity divided by the estimated potential, both as on 31 March 2025.",
                "Potential is an official estimate of what sites could support. It is not a target.",
                "The 2025 and 2026 editions estimate potential differently, so their shares should not be read as a trend.",
                "The 2024-25 figures are marked provisional in the source."],
        columns=["State", "Installed (MW)", "Potential (MW)", "Share built"],
        rows=[[s["name"], f"{s['re_installed_mw']:,}", f"{s['re_potential_mw']:,}", pct(100 * s["re_installed_mw"] / s["re_potential_mw"])] for s in top])


def csr_growth():
    s = load("csr-india.json")["series"]["ls_state"]
    total = next(r for r in s["rows"] if r["state_ut"] == "Total")
    years = [(f"{k[16:20]}-{k[21:]}", v) for k, v in total.items() if k.startswith("csr_expenditure_")]
    (y0, a), (y1, b) = years[0], years[-1]
    return dict(
        id="csr-growth", kick="Money", big=f"₹{b:,.0f} cr",
        say=f"was spent by companies on CSR in {y1}, up from {crore(a)} in {y0}.",
        title=f"What companies spent on CSR, {y0} to {y1}",
        tags=["CSR", "corporate social responsibility", "Companies Act", "development finance"],
        topic=f"CSR, {y0} to {y1}",
        headline=f"Companies spent {crore(b)} on CSR in {y1}. In {y0} they spent {crore(a)}.",
        sub=f"That is a rise of {100 * (b / a - 1):.0f}% in the rupees of each year.",
        pair=[dict(label=f"CSR spending, {y0}", value=rupees(a), unit="crore"),
              dict(label=f"CSR spending, {y1}", value=rupees(b), unit="crore")],
        chart=dict(title="CSR spending, ₹ thousand crore", bars=[[y, round(v / 1000, 1)] for y, v in years],
                   highlight=[y1], axis=None, prefix="₹", suffix="k", decimals=1),
        pic="columns",
        note="Prices rose over these years and the figures are not adjusted for that, so spending rose by less than this in real terms.",
        sources=[dict(name="Ministry of Corporate Affairs, reply to Lok Sabha Unstarred Question 161, 20 July 2026", short="Ministry of Corporate Affairs",
                      detail="Annexure I, Total row, data updated to 31 March 2026", url=s["url"])],
        page="/csr.html", page_label="CSR Explorer", table_title="Every year",
        method=["The figures are the Total row of the ministry's state table for each financial year.",
                "Section 135 of the Companies Act asks larger companies to spend 2% of their average net profit of the three years before, so the total moves with profits."],
        columns=["Year", "CSR spending"], rows=[[y, crore(v)] for y, v in years])


def exterior_1931():
    d = load("castes-india.json")
    rows = d["exterior_1931"]
    a = rows[0]
    share = 100 * a["exterior"] / a["hindu"]
    if a["name"] != "INDIA" or round(share) != a["printed_pct_hindu"]:
        fail("1931 card: the India row does not give the share the census printed")
    units = sorted((r for r in rows if r["kind"] == "unit" and r["exterior"]), key=lambda r: -r["exterior"])
    top = units[:4]
    return dict(
        id="exterior-1931", kick="Caste", big=f"{a['exterior'] / 1e6:.1f} million",
        say=f"people were counted as “exterior castes” in the Census of 1931. That was {share:.0f}% of all Hindus.",
        title="People counted as exterior castes in the Census of 1931",
        tags=["caste census", "1931 Census", "Scheduled Castes", "untouchability", "caste"],
        topic="Census of India, 1931",
        headline=f"The Census of 1931 counted {a['exterior'] / 1e6:.1f} million people as exterior castes, {share:.0f}% of all Hindus.",
        sub=f"It recorded {pct(a['pct_literate'])} of them as literate.",
        pair=[dict(label="Counted as exterior castes", value=f"{a['exterior'] / 1e6:.1f}m", unit=f"of {a['population'] / 1e6:.1f} million people"),
              dict(label="Share of all Hindus", value=f"{share:.0f}%", unit="as the census printed it")],
        chart=dict(title="Exterior castes, the four largest provinces, million",
                   bars=[[r["name"].split(" of ")[0], round(r["exterior"] / 1e6, 1)] for r in top], highlight=[top[0]["name"].split(" of ")[0]], axis=None,
                   prefix="", suffix="", decimals=1),
        pic=dict(squares=share),
        note="“Exterior castes” was the census's own term for castes treated as untouchable. The count covers British provinces and princely states.",
        sources=[dict(name="Jolad, S. and Kalyani, G. (2026), Database of castes: SC, ST, OBC and 1931 Caste Census, Harvard Dataverse, V1.1",
                      short="Jolad and Kalyani, Database of castes (2026)", detail="Exterior castes by province and state, from the 1931 Census", url=d["_source"]["doi"])],
        page="/castes.html", page_label="Caste Lists Explorer", table_title="Every province and state",
        method=["The count and the total of Hindus are the census's own figures for India as it was in 1931.",
                "The share is a share of Hindus because the census worked it out that way."],
        columns=["Province or state", "Exterior castes", "Share of Hindus"],
        rows=[[r["name"], f"{r['exterior']:,}", f"{r['printed_pct_hindu']}%" if r["printed_pct_hindu"] is not None else ""] for r in units])


CARDS = [private_caesareans, undertrials_caste, csr_need, neet_women, exterior_1931, days_of_work, parliament_committees, women_online,
         districts_count, femicide_regions, renewables_built, travel_by_sex, reserves_1991, csr_growth, obc_dates, nature_index]


# ---------------------------------------------------------------- output

def card_hash(c):
    shown = {k: c[k] for k in ("topic", "headline", "sub", "pair", "chart", "note", "sources")}
    shown["layout"] = 2  # bump when render.mjs changes how a card is drawn
    return hashlib.sha256(json.dumps(shown, sort_keys=True, ensure_ascii=False).encode()).hexdigest()[:8]


def keep(s):
    """Escape, and keep a year range such as 2022-23 on one line."""
    return re.sub(r"(\d{4}-\d{2})", r'<span style="white-space:nowrap">\1</span>', E(s))


def shown(v, chart):
    return f"{chart['prefix']}{v:,.{chart['decimals']}f}{chart['suffix']}"


def picture(c):
    """The small chart under a figure: columns over time, a hundred squares, or bars."""
    ch, pic = c["chart"], c.get("pic")
    if pic == "columns":
        n, top = len(ch["bars"]), max(v for _, v in ch["bars"])
        w = 300 / n
        cols = "".join(f'<rect{" class=" + chr(34) + "on" + chr(34) if i == n - 1 else ""} x="{i * w + 2:.1f}" y="{110 - 96 * v / top:.1f}" width="{w - 4:.1f}" height="{96 * v / top:.1f}"/>'
                       for i, (_, v) in enumerate(ch["bars"]))
        told = ", ".join(f"{k}: {shown(v, ch)}" for k, v in ch["bars"])
        return (f'<svg viewBox="0 0 300 130" role="img" aria-label="{E(ch["title"])}. {E(told)}">{cols}'
                f'<text x="2" y="126">{E(ch["bars"][0][0])}</text><text x="298" y="126" text-anchor="end">{E(ch["bars"][-1][0])}</text></svg>')
    if pic:
        n = round(pic["squares"])
        return (f'<svg viewBox="0 20 300 80" role="img" aria-label="{n} of 100 squares filled">' + "".join(
            f'<rect{" class=" + chr(34) + "on" + chr(34) if i < n else ""} x="{(i // 5) * 15 + 1}" y="{(i % 5) * 15 + 24}" width="13" height="13"/>' for i in range(100)) + "</svg>")
    bars = ch["bars"] if len(ch["bars"]) <= 8 else [b for b in ch["bars"] if b[0] in ch["highlight"]]
    top = max(v for _, v in bars)
    return f'<p class="ccap">{E(c.get("caption") or ch["title"])}</p><div class="bars">' + "".join(
        f'<p{" class=" + chr(34) + "hot" + chr(34) if k == c.get("hot") else ""}><span>{E(k)}</span><i><b style="width:{100 * v / top:.1f}%"></b></i><em>{E(shown(v, ch))}</em></p>'
        for k, v in bars) + "</div>"


def article(c):
    num = ' class="n"'
    head = "".join(f"<th{num if i else ''} scope=\"col\">{E(h)}</th>" for i, h in enumerate(c["columns"]))
    body = "".join(f"<tr{' class=' + chr(34) + 'hi' + chr(34) if r[0] in c['chart']['highlight'] else ''}>" + "".join(
        f"<td{num if i else ''}>{E(v)}</td>" for i, v in enumerate(r)) + "</tr>" for r in c["rows"])
    srcs = "".join(f'<li><a href="{E(s["url"])}" rel="noopener">{E(s["name"])}</a>, {E(s["detail"])}.</li>' for s in c["sources"])
    meth = "".join(f"<li>{E(m)}</li>" for m in c["method"])
    long = " lg" if len(c["big"]) > 6 else ""
    return f"""<article class="num" id="{c['id']}" data-k="{c['kick']}">
<p class="kick">{c['kick']}</p><h2 class="bignum"><span class="huge{long}">{E(c['big'])}</span> <span class="say2">{keep(c['say'])}</span></h2>
{picture(c)}
<details><summary>Where it comes from</summary>
<p>{keep(c['headline'])} {keep(c['sub'])}</p><p>{E(c['note'])}</p>
<h3>How it is worked out</h3><ul>{meth}</ul>
<h3>{E(c['table_title'])}</h3>
<div class="scroll" tabindex="0" role="region" aria-label="{E(c['topic'])}, {E(c['table_title'].lower())}"><table><thead><tr>{head}</tr></thead><tbody>{body}</tbody></table></div>
<h3>Sources</h3><ul>{srcs}</ul>
<p class="go"><a class="btn" href="/{IMG_DIR}/{c['id']}-{c['hash']}.png" download>Download the card</a><a href="{E(c['page'])}">{E(c['page_label'])}</a></p>
</details></article>"""


SCRIPT = """<script>
(function () {
  var chips = [].slice.call(document.querySelectorAll('[data-nk]')), cards = [].slice.call(document.querySelectorAll('.num'));
  function choose(k) {
    chips.forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.nk === k); });
    cards.forEach(function (n) { n.hidden = !!k && n.dataset.k !== k; });
  }
  chips.forEach(function (b) { b.onclick = function () { choose(b.dataset.nk); }; });
  // An address that names a card opens its working.
  function fromHash() {
    var n = location.hash && document.getElementById(location.hash.slice(1));
    if (!n || !n.classList.contains('num')) return;
    choose(''); n.querySelector('details').open = true; n.scrollIntoView();
  }
  addEventListener('hashchange', fromHash); fromHash();
})();
</script>"""


def page(cards):
    chips = "".join(f'<button type="button" data-nk="{k}" aria-pressed="false">{k}</button>' for k in sorted({c["kick"] for c in cards}))
    main = f"""<div class="hero slim"><h1>{SERIES}</h1>
<p class="lede">One figure at a time, with a picture of what it means and the source to quote. Take one into a talk, a proposal or a classroom.</p>
<div class="chips" role="group" aria-label="Choose a subject"><button type="button" data-nk="" aria-pressed="true">All</button>{chips}</div></div>
<div class="wall">
{chr(10).join(article(c) for c in cards)}
</div>"""
    path = "by-the-numbers/index.html"
    return rooms.page(path, main, SCRIPT + "\n" + rooms.scripts(path, ["/js/translate-sarvam.js defer", "/js/site-chrome.js defer"]))


def data_room(cards, text):
    """The By the numbers list on the Data Room page, one line per figure."""
    if EX_START not in text or EX_END not in text:
        fail("explorers.html has no by-the-numbers markers")
    items = "\n".join(f'<li><a href="/by-the-numbers/#{c["id"]}"><b>{E(c["big"])}</b><span>{keep(c["say"])}</span>'
                      f'<small>{E("; ".join(s.get("short") or s["name"].split(",")[0] for s in c["sources"]))}</small></a></li>' for c in cards)
    block = f"""{EX_START}
<section id="by-the-numbers"><h2><a href="/by-the-numbers/">{SERIES}</a></h2>
<ul class="lines">
{items}
</ul></section>
{EX_END}"""
    head, rest = text.split(EX_START, 1)
    return head + block + rest.split(EX_END, 1)[1]


def search_rows(cards, raw):
    """One site-search row per card, after the page's own row. Rows are rewritten each build."""
    rows = json.loads(raw)
    rows = [r for r in rows if not str(r.get("id", "")).startswith("by-the-numbers-")]
    at = next((i for i, r in enumerate(rows) if r.get("id") == "by-the-numbers"), None)
    if at is None:
        fail("data/search-index.json has no by-the-numbers row")
    new = [dict(id=f"by-the-numbers-{c['id']}", title=f"{c['title']} (By the numbers)",
                description=f"{c['headline']} {c['sub']}", type="explorer", category="Data Room",
                url=f"/by-the-numbers/#{c['id']}", tags=c["tags"] + ["by the numbers", "data cards", "India"])
           for c in cards]
    rows[at + 1:at + 1] = new
    return json.dumps(rows, indent=2, ensure_ascii=False) + ("\n" if raw.endswith("\n") else "")


def build():
    cards = []
    for fn in CARDS:
        c = fn()
        c["hash"] = card_hash(c)
        c["image"] = f"{IMG_DIR}/{c['id']}-{c['hash']}.png"
        c["series"] = SERIES
        cards.append(c)
    want = json.loads(COUNTS.read_text(encoding="utf-8")).get("by-the-numbers")
    if want != len(cards):
        fail(f"data/counts.json says {want} By the numbers cards and there are {len(cards)}; "
             "change the count there, then run python3 scripts/check-counts.py")
    manifest = json.dumps(cards, indent=1, ensure_ascii=False) + "\n"
    out = page(cards)
    ex = data_room(cards, EXPLORERS.read_text(encoding="utf-8"))
    search = search_rows(cards, SEARCH.read_text(encoding="utf-8"))
    return cards, manifest, out, ex, search


def main():
    cards, manifest, out, ex, search = build()
    if "--check" in sys.argv:
        stale = [p for p, new in ((MANIFEST, manifest), (PAGE, out), (EXPLORERS, ex), (SEARCH, search))
                 if not p.exists() or p.read_text(encoding="utf-8") != new]
        if stale:
            fail("stale: " + ", ".join(str(p.relative_to(ROOT)) for p in stale)
                 + ". Run python3 scripts/by-the-numbers/build.py")
        missing = [c["image"] for c in cards if not (ROOT / c["image"]).exists()]
        if missing:
            fail("card images not drawn: " + ", ".join(missing) + ". Run node scripts/by-the-numbers/render.mjs")
        print(f"PASS - {len(cards)} card(s), page and images current")
        return
    DATA.mkdir(parents=True, exist_ok=True)
    PAGE.parent.mkdir(parents=True, exist_ok=True)
    MANIFEST.write_text(manifest, encoding="utf-8")
    PAGE.write_text(out, encoding="utf-8")
    EXPLORERS.write_text(ex, encoding="utf-8")
    SEARCH.write_text(search, encoding="utf-8")
    for c in cards:
        print(f"{c['id']}: {c['headline']}")
    print(f"wrote {PAGE.relative_to(ROOT)} and {MANIFEST.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
