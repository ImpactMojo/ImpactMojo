"""The figures of By the numbers.

Each function reads the site's own data files, computes a figure, and returns
what the page says, the drawing, the table behind it and its sources. No figure
is typed here: a number in a sentence comes from data/, so the sentence cannot
drift from the source. A sentence whose meaning depends on the numbers (the
largest, the only one, one in six) is guarded by fail().

Fields every card returns:
    id, title       the address of the page and its heading
    group           the question it sits under (GROUPS in build.py)
    places          the countries it is filed under, separated by |
    kick            its subject, used by the filter
    pal, art        the ground colour and the drawing (pictures.py)
    big, say        the figure and the sentence that finishes it
    headline, sub, note, pair, chart, topic, tags
    method, columns, rows, table_title, sources, page, page_label
"""
import csv
import datetime
import json
import re
from pathlib import Path

import pictures as P

ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT / "data" / "by-the-numbers"

# The 28 states. Union territories are left out of the state comparisons,
# because the CSR series and the poverty index do not cover the same set of them.
STATES = ["Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh", "Goa",
          "Gujarat", "Haryana", "Himachal Pradesh", "Jharkhand", "Karnataka", "Kerala",
          "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram", "Nagaland",
          "Odisha", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura",
          "Uttar Pradesh", "Uttarakhand", "West Bengal"]


DOCS = json.loads((DATA / "documents.json").read_text(encoding="utf-8"))
WB = json.loads((DATA / "south-asia.json").read_text(encoding="utf-8"))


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
    year = "2024-25"
    col = "csr_expenditure_2024_25"
    rows = json.loads((ROOT / "data" / "csr-india.json").read_text(encoding="utf-8"))
    csr = {key(r["state_ut"].rstrip("*")): r for r in rows["series"]["ls_state"]["rows"]}
    mpi = {key(r["state"]): r for r in read_csv(DATA / "niti-mpi-2023.csv")}
    pop = {key(r["state"]): int(r["persons_1_oct_2024"]) for r in read_csv(DATA / "population-2024-10.csv")}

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
        id="csr-need", group="money", places="India", pal="amber",
        art=P.stacks([("Bihar", top["per_head"]), ("Maharashtra", low["per_head"])], 20),
        kick="Money", big=rupees(top["per_head"]),
        say=(f"of company CSR money was spent per resident in Bihar in {year}. "
             f"In Maharashtra it was {rupees(low['per_head'])}."),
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
                 detail="Annexure I, State/UT-wise CSR expenditure, 2024-25 column, data updated to 31 March 2026",
                 url="https://sansad.in/getFile/lsapps/loksabhaquestions/annex/188/AU161_1zCBRl.pdf?source=lsapps"),
            dict(name="NITI Aayog, National Multidimensional Poverty Index: A Progress Review 2023",
                 detail="Overview of States and UTs, p. 36; MPI from NFHS-5 (2019-21)",
                 url="https://www.niti.gov.in/sites/default/files/2023-08/India-National-Multidimentional-Poverty-Index-2023.pdf"),
            dict(name="Technical Group on Population Projections, Population Projections for India and States 2011-2036 (MoHFW, November 2019)",
                 detail="Table 14, projected population on 1 October 2024, pp. 121-136",
                 url="https://nhm.gov.in/New_Updates_2018/Report_Population_Projection_2019.pdf")],
        page="/csr.html",
        page_label="CSR Explorer",
        table_title="Every state",
        method=[
            "CSR per resident is a state's 2024-25 CSR spending divided by its projected population on 1 October 2024, the middle of the financial year.",
            "States are ranked by NITI Aayog's multidimensional poverty index (MPI) for 2019-21, and where two share an MPI at the three decimals NITI prints, by the share of people who are poor (the headcount ratio)."
            + (f" That decides {', '.join(ties)}." if ties else ""),
            "The five-state figures pool spending and population across the five, so a small state does not count as much as a large one.",
            f"The {crore(unassigned)} recorded as \"PAN India\", \"Other Centralized Funds\" or \"NEC/Not Mentioned\" is not assigned to any state and is left out. Spreading it by population would raise every state by the same amount per resident and change none of the ranks.",
            "The CSR Explorer divides by the 2011 census, the last count taken, so its per-resident figures run higher than these for fast-growing states.",
            "The ministry records the state the company reported for each project. A company headquartered in Mumbai can report national work as Maharashtra's, so part of the gap measures where companies are based."],
        columns=["State", "MPI 2019-21", "CSR 2024-25 (₹ crore)", "Population, 1 Oct 2024", "CSR per resident"],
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
        id="undertrials-caste", group="law", places="India", pal="navy",
        art=P.cells(sc_u + st_u, sc_p + st_p),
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
        id="travel-by-sex", group="work", places="India", pal="sand",
        art=P.roads(men, women),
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
        id="obc-dates", group="decide", places="India", pal="lilac",
        art=P.tabs(len(later), len(moved)),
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
        id="bills-committees", group="decide", places="India", pal="sky",
        art=P.papers(a["share"], b["share"], f"{a['lok']} Lok Sabha", f"{b['lok']} Lok Sabha"),
        kick="Government", big=f"{b['share']:.0f}%",
        say=f"of government bills went to a committee in the 17th Lok Sabha. In the 15th it was {a['share']:.0f}%.",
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
        id="nature-relationship-index", group="climate", places="India|Bangladesh|Nepal|Pakistan|Sri Lanka|Bhutan|Afghanistan", pal="green",
        art=P.leaf(india["nri"]),
        kick="Climate", big=f"{india['nri']:.3f}",
        say=f"is India’s score on UNDP’s Nature Relationship Index, {india['rank']}th lowest of {N} countries.",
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
        id="reserves-1991", group="money", places="India", pal="violet",
        art=P.reservoir([res[m] for m in months], months.index(trough), (short(months[0]), short(trough), short(months[-1]))),
        kick="Money", big=f"${res[trough] / 1000:.2f} bn",
        say=f"was all India had in foreign exchange reserves, gold apart, in {mon(trough)}.",
        title="India's foreign exchange reserves around the 1991 crisis",
        tags=["foreign exchange reserves", "1991 crisis", "balance of payments", "rupee", "economic reforms", "IMF", "India"],
        topic="India's reserves and the rupee, 1989 to 1993",
        headline=f"India's reserves excluding gold were ${res[trough] / 1000:.2f} billion in {mon(trough)}, {abs(drop) * 100:.0f}% below a year before.",
        sub=f"They were back above the {mon(peak)} level by {mon(regained)}. In {mon(devalue)} the rupee lost {lost * 100:.0f}% of its dollar value.",
        pair=[dict(label=f"Reserves excl. gold, {short(trough)}", value=f"${res[trough] / 1000:.2f} bn", unit=f"from ${res[peak] / 1000:.2f} bn in {short(peak)}"),
              dict(label=f"Rupees per US dollar, {short(devalue)}", value=f"{fx[devalue]:.2f}", unit=f"from {fx[prev]:.2f} in {short(prev)}, monthly averages")],
        chart=dict(title="Reserves excluding gold, US$ billion",
                   bars=[[short(m), round(res[m] / 1000, 2)] for m in picks],
                   highlight=[short(peak), short(trough)], axis=["Earlier", "Later"], prefix="$", suffix="", decimals=2),
        note="Gold is not in this series, so the Reserve Bank's own totals were higher. The figures give no cause.",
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
            "Reserves are the IMF's monthly figure for total reserves excluding gold, in millions of US dollars, as FRED carries it. The data were retrieved on 17 December 2026. The series does not say whether each month is a month-end or an average, so months are compared only with other months.",
            f"The low is the lowest month in 1989 to 1993 ({short(trough)}). It is compared with the same month a year earlier ({short(peak)}), so the comparison does not depend on where the file starts.",
            "The exchange rate is the Federal Reserve's monthly average of daily noon buying rates in New York. A monthly average blends the days before and after a change, so the move recorded for July 1991 is smaller than the move the rupee made on the days it was devalued.",
            "Gold is outside the reserves series, so the Reserve Bank's total reserves, which include gold, were higher than this series. The figures give no cause for any movement.",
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
        id="femicide-regions", group="law", places="Worldwide", pal="violet",
        art=P.lamps(round(total / 365)),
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
        id="neet-women", group="work", places="India", pal="violet",
        art=P.two_blocks(women, men, "Women", "Men", 2), kick="Work", big=f"{women:.0f}%",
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
        id="days-of-work", group="work", places="India", pal="amber",
        art=P.tallies(days, 100), kick="Work", big=f"{days:.1f}",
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
        id="districts", group="decide", places="India", pal="mint",
        art=P.cut_up(first, now, y0, when.split(" ", 1)[1]), kick="Government", big=str(now),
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
        id="private-caesareans", group="health", places="India", pal="sky",
        art=P.hospitals(a, b), kick="Health", big=f"{a:.0f}%",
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
        id="women-online", group="learn", places="India", pal="lilac",
        art=P.phone(now, was), kick="Technology", big=f"{now:.0f}%",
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
        note="Having ever used the internet includes a woman who has used it once.",
        sources=NFHS_SOURCES, page="/nfhs-state.html", page_label="NFHS State Explorer", table_title="Villages and towns",
        method=["The survey asks women aged 15 to 49 whether they have ever used the internet. It says nothing here about how often, or on whose phone.",
                "The question was first reported in 2019-21, so there is no figure for 2015-16."],
        columns=["Place", "2019-21", "2023-24"],
        rows=[[p, pct(v[3 + j]), pct(v[6 + j])] for j, p in enumerate(("Villages", "Towns", "All India"))])


def renewables_built():
    d = load("energy-india.json")
    now = DOCS["india_renewables_monthly"]
    built, could = now["capacity_mw"], d["all_india"]["re_potential_mw"]
    share = 100 * built / could
    a_year = now["previous"]["January 2026"]
    pot = {key(s["name"]): s["re_potential_mw"] for s in d["states"]}
    cap = {key(k): (k, v) for k, v in now["states"].items()}
    jk = "jammu and kashmir"
    pot[jk] = pot.pop("jammu and kashmir (incl. ladakh)")
    cap[jk] = ("Jammu and Kashmir and Ladakh", cap[jk][1] + cap.pop("ladakh")[1])
    top = sorted(((name, v, pot[k]) for k, (name, v) in cap.items() if pot.get(k)), key=lambda r: -r[1])[:10]
    return dict(
        id="renewables-built", group="climate", places="India", pal="navy", art=P.panels(share),
        kick="Climate", big=pct(share),
        say=f"of the renewable power India is estimated to be able to build was in place by {now['month']}.",
        title="Renewable power built in India, against what could be built",
        tags=["renewable energy", "solar", "wind", "hydropower", "energy transition", "climate"],
        topic=f"Renewable power, {now['month']}",
        headline=f"India had {built / 1000:,.0f} GW of renewable power in {now['month']}, {pct(share)} of its estimated potential.",
        sub=f"In January 2026 it had {a_year / 1000:,.0f} GW. The estimate of what could be built is {could / 1000:,.0f} GW.",
        pair=[dict(label=f"Installed, {now['month']}", value=f"{built / 1000:,.0f} GW", unit="large hydro included"),
              dict(label="Estimated potential", value=f"{could / 1000:,.0f} GW", unit="Energy Statistics India 2026")],
        chart=dict(title=f"Renewable capacity installed, ten largest states, GW, {now['month']}",
                   bars=[[n, round(v / 1000, 1)] for n, v, _ in top],
                   highlight=[top[0][0]], axis=["Most built", "Tenth"], prefix="", suffix=" GW", decimals=1),
        note="Potential is an official estimate of what sites could support. It is not a target, and the 2025 edition put it at less than half this figure.",
        sources=[dict(name=now["name"], short=now["short"], detail=now["place"], url=now["url"]),
                 dict(name="National Statistics Office, Energy Statistics India 2026", short="Energy Statistics India 2026",
                      detail="Table 1.5, estimated potential of renewable power by state on 31 March 2025, large hydro included", url=d["source"]["url"])],
        page="/energy.html", page_label="Energy Explorer", table_title="Ten states with the most built",
        method=["The share is installed capacity divided by estimated potential. Both sides include solar, wind, small and large hydro, biomass and waste to energy.",
                "The potential is as on 31 March 2025, the latest published. The capacity is the ministry's figure for the month named.",
                f"The 2025 edition put the potential at {d['previous_edition']['re_potential_mw']:,} MW. The 2026 edition raised it to {could:,} MW, mostly for solar, so shares worked out from the two editions should not be read as a trend.",
                "Jammu and Kashmir and Ladakh are added together, because the potential is given for the two as one."],
        columns=["State", "Installed (MW)", "Potential (MW)", "Share built"],
        rows=[[n, f"{v:,.0f}", f"{p:,}", pct(100 * v / p)] for n, v, p in top])


def csr_growth():
    s = load("csr-india.json")["series"]["ls_state"]
    total = next(r for r in s["rows"] if r["state_ut"] == "Total")
    years = [(f"{k[16:20]}-{k[21:]}", v) for k, v in total.items() if k.startswith("csr_expenditure_")]
    (y0, a), (y1, b) = years[0], years[-1]
    return dict(
        id="csr-growth", group="money", places="India", pal="sky",
        art=P.notes_up(years), kick="Money", big=f"₹{b:,.0f} cr",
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
        id="exterior-1931", group="decide", places="India", pal="sand",
        art=P.ledger(share), kick="Caste", big=f"{a['exterior'] / 1e6:.1f} million",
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
        note="“Exterior castes” was the census's own term for castes treated as untouchable. The count covers British provinces and princely states.",
        sources=[dict(name="Jolad, S. and Kalyani, G. (2026), Database of castes: SC, ST, OBC and 1931 Caste Census, Harvard Dataverse, V1.1",
                      short="Jolad and Kalyani, Database of castes (2026)", detail="Exterior castes by province and state, from the 1931 Census", url=d["_source"]["doi"])],
        page="/castes.html", page_label="Caste Lists Explorer", table_title="Every province and state",
        method=["The count and the total of Hindus are the census's own figures for India as it was in 1931.",
                "The share is a share of Hindus because the census worked it out that way."],
        columns=["Province or state", "Exterior castes", "Share of Hindus"],
        rows=[[r["name"], f"{r['exterior']:,}", f"{r['printed_pct_hindu']}%" if r["printed_pct_hindu"] is not None else ""] for r in units])


# ---------------------------------------------------------------- the other countries of South Asia

NAMES = {"AFG": "Afghanistan", "BGD": "Bangladesh", "BTN": "Bhutan", "IND": "India", "MDV": "Maldives",
         "NPL": "Nepal", "PAK": "Pakistan", "LKA": "Sri Lanka"}
EIGHT = "|".join(["India", "Bangladesh", "Nepal", "Pakistan", "Sri Lanka", "Bhutan", "Maldives", "Afghanistan"])


def wb(code, iso):
    """One country's values for a World Bank indicator, by year."""
    v = WB["indicators"][code]["values"].get(iso)
    if not v:
        fail(f"south-asia.json has no {code} for {iso}")
    return v


def last(v):
    y = max(v)
    return y, v[y]


def wb_source(code, detail=""):
    d = WB["indicators"][code]
    return dict(name=f"World Bank, World Development Indicators, {d['name']}", short=f"World Bank ({ORIGIN[code]})",
                detail=f"Series {code}, from {ORIGIN[code]}, updated {DAY(d['last_updated'])}{detail}",
                url=f"https://data.worldbank.org/indicator/{code}")


def DAY(iso):
    d = datetime.date.fromisoformat(iso)
    return f"{d.day} {d.strftime('%B %Y')}"


ORIGIN = {"BX.TRF.PWKR.DT.GD.ZS": "IMF and World Bank", "SL.TLF.CACT.FE.ZS": "International Labour Organization",
          "SL.TLF.CACT.MA.ZS": "International Labour Organization", "SH.MMR.RISK": "WHO, UNICEF, UNFPA and World Bank",
          "SH.STA.MMRT": "WHO", "FP.CPI.TOTL.ZG": "IMF", "GC.XPN.INTP.RV.ZS": "IMF", "AG.LND.FRST.ZS": "FAO",
          "SP.DYN.LE00.IN": "UN World Population Prospects", "ER.H2O.INTR.PC": "FAO AQUASTAT",
          "SE.LPV.PRIM": "World Bank and UNESCO", "SH.XPD.OOPC.CH.ZS": "WHO", "FX.OWN.TOTL.FE.ZS": "Global Findex",
          "FX.OWN.TOTL.MA.ZS": "Global Findex", "EN.ATM.PM25.MC.M3": "Global Burden of Disease Study",
          "SE.ENR.TERT.FM.ZS": "UNESCO", "SI.RMT.COST.IB.ZS": "Remittance Prices Worldwide", "DT.DOD.DECT.GN.ZS": "World Bank",
          "SH.H2O.SMDW.ZS": "WHO and UNICEF"}


def doc_source(k):
    d = DOCS[k]
    return dict(name=d["name"], short=d["short"], detail=d["place"], url=d["url"])


def compare(code):
    """The latest value for every country that has one, as table rows and bars."""
    rows = sorted(((NAMES[c], *last(v)) for c, v in WB["indicators"][code]["values"].items() if c in NAMES), key=lambda r: -r[2])
    return rows


def picks(v, years):
    """Years to chart: those asked for that the series holds, and the last."""
    out = [y for y in years if y in v]
    y = max(v)
    return out + ([y] if y not in out else [])


def afghan_girls():
    d = DOCS["afghan_girls"]
    n = d["value"] / 1e6
    return dict(
        id="afghanistan-girls-school", group="learn", places="Afghanistan", pal="navy",
        art=P.shut_steps(d["last_grade"], d["grades"]), kick="Education", big=f"{n:.1f} million",
        say=f"girls or more have been denied a secondary education in Afghanistan since {d['since']}.",
        title="Afghan girls kept out of secondary school since 2021",
        tags=["girls' education", "Afghanistan", "secondary school", "UNICEF", "right to education"],
        topic="Afghanistan, 2021 to 2026",
        headline=f"More than {n:.1f} million girls in Afghanistan have been denied a secondary education since {d['since']}.",
        sub=f"Girls may not study beyond grade {d['last_grade']}. Women have been kept out of universities since December 2022.",
        pair=[dict(label="Grades open to girls", value=f"1 to {d['last_grade']}", unit="primary school"),
              dict(label="Grades closed to girls", value=f"{d['last_grade'] + 1} to {d['grades']}", unit="secondary school")],
        chart=None,
        note=f"Girls may still attend primary school, to grade {d['last_grade']}. Boys are not covered by this count.",
        sources=[doc_source("afghan_girls")],
        page="/101-courses/gender-dev.html", page_label="Gender & Development 101", table_title="What is open and what is closed",
        method=["UNICEF published the count on 14 August 2026, five years after the change of government.",
                "UNICEF dates the ban on formal schooling beyond grade six from September 2021 and the ban on women at university from December 2022.",
                "The drawing shows the twelve grades of school. The size of a step means nothing."],
        columns=["Level", "Grades", "For girls"],
        rows=[["Primary school", "1 to 6", "Open"], ["Secondary school", "7 to 12", "Closed since September 2021"], ["University", "", "Closed since December 2022"]])


def pakistan_out_of_school():
    r = [x for x in read_csv(DATA / "out-of-school.csv") if x["country"] == "PAK"]
    val = {(x["indicator"], x["year"]): float(x["value"]) for x in r}
    years = sorted({y for _, y in val})
    y = years[-1]
    n, g, rate = (val[(k, y)] for k in ("OFST.1T3.CP", "OFST.1T3.F.CP", "ROFST.1T3.CP"))
    return dict(
        id="pakistan-out-of-school", group="learn", places="Pakistan", pal="mint",
        art=P.desks(rate, 10), kick="Education", big=f"{n / 1e6:.1f} million",
        say=f"children and adolescents of school age in Pakistan were out of school in {y}. That is {rate:.0f} in every 100.",
        title="Children out of school in Pakistan",
        tags=["out of school", "Pakistan", "education", "enrolment", "UNESCO"],
        topic=f"Pakistan, {years[0]} to {y}",
        headline=f"{n / 1e6:.1f} million children and adolescents in Pakistan were out of school in {y}, {pct(rate)} of that age.",
        sub=f"{g / 1e6:.1f} million of them were girls. In {years[0]} the share was {pct(val[('ROFST.1T3.CP', years[0])])}.",
        pair=[dict(label=f"Out of school, {y}", value=f"{n / 1e6:.1f}m", unit="primary to upper secondary age"),
              dict(label="Girls among them", value=f"{g / 1e6:.1f}m", unit=f"{100 * g / n:.0f}% of the total")],
        chart=dict(title="Children and adolescents out of school in Pakistan, %", bars=[[k, round(val[("ROFST.1T3.CP", k)], 1)] for k in years],
                   highlight=[y], axis=None, prefix="", suffix="%", decimals=1),
        note="The figures come from school records set against estimates of the population, so an error in either one moves them.",
        sources=[dict(name="UNESCO Institute for Statistics, out-of-school children, adolescents and youth of primary and secondary school age",
                      short="UNESCO Institute for Statistics", detail="Series OFST.1T3.CP, OFST.1T3.F.CP and ROFST.1T3.CP, read 25 December 2026",
                      url="https://databrowser.uis.unesco.org/")],
        page="/101-courses/education-policy.html", page_label="Education Policy 101", table_title="Every year held",
        method=["The count covers the ages of primary, lower secondary and upper secondary school in Pakistan's own system.",
                "A child counts as out of school if no school has them on its rolls. A child who is enrolled and rarely attends is not counted.",
                "The rate is the count divided by all children of those ages."],
        columns=["Year", "Out of school", "Girls", "Rate"],
        rows=[[k, f"{val[('OFST.1T3.CP', k)]:,.0f}", f"{val[('OFST.1T3.F.CP', k)]:,.0f}", pct(val[("ROFST.1T3.CP", k)])] for k in years if ("OFST.1T3.F.CP", k) in val])


def bangladesh_learning():
    code = "SE.LPV.PRIM"
    y, v = last(wb(code, "BGD"))
    rows = compare(code)
    sl = last(wb(code, "LKA"))
    return dict(
        id="bangladesh-reading", group="learn", places="Bangladesh", pal="amber",
        art=P.half_books(v), kick="Education", big=pct(v, 0),
        say=f"of children in Bangladesh could not read and understand a simple text at the end of primary age in {y}.",
        title="Children in Bangladesh who cannot read a simple text",
        tags=["learning poverty", "reading", "Bangladesh", "primary school", "foundational learning"],
        topic=f"Learning poverty, {y}",
        headline=f"{pct(v)} of children in Bangladesh could not read a simple text at the end of primary age in {y}.",
        sub=f"In Sri Lanka the figure was {pct(sl[1])} in {sl[0]}. Children who are out of school are counted as unable to read.",
        pair=[dict(label=f"Bangladesh, {y}", value=pct(v, 0), unit="cannot read a simple text"),
              dict(label=f"Sri Lanka, {sl[0]}", value=pct(sl[1], 0), unit="cannot read a simple text")],
        chart=dict(title="Children who cannot read a simple text at the end of primary age, %, latest year",
                   bars=[[f"{n}, {yr}", round(x, 1)] for n, yr, x in rows], highlight=[f"Bangladesh, {y}"], axis=None, prefix="", suffix="%", decimals=1),
        note="Each country's figure comes from its own test and year, so treat a small gap between two countries with care.",
        sources=[wb_source(code)], page="/101-courses/fln.html", page_label="Foundational Literacy & Numeracy 101", table_title="Countries with a figure",
        method=["The World Bank calls this learning poverty. It joins two groups: children in school who read below the minimum level, and children out of school.",
                "The years differ from country to country because each held its test in a different year. Bhutan, the Maldives and Nepal have no figure in the series."],
        columns=["Country", "Year", "Cannot read a simple text"], rows=[[n, yr, pct(x)] for n, yr, x in rows])


def lanka_university():
    code = "SE.ENR.TERT.FM.ZS"
    s = wb(code, "LKA")
    y, v = last(s)
    if round(v * 5) != 7:
        fail("Sri Lanka university card: the ratio no longer rounds to 7 to 5")
    rows = compare(code)
    f = lambda x: f"{x:.2f}"
    return dict(
        id="sri-lanka-university", group="learn", places="Sri Lanka", pal="violet",
        art=P.caps(7, 5), kick="Education", big=f"{v:.1f} times",
        say=f"the rate of men is the rate at which women in Sri Lanka enrolled in higher education in {y}.",
        title="Women and men in higher education in Sri Lanka",
        tags=["higher education", "gender parity", "Sri Lanka", "women", "university"],
        topic=f"Higher education, {y}",
        headline=f"In Sri Lanka women's enrolment rate in higher education was {v:.1f} times men's in {y}.",
        sub=f"In Afghanistan it was {f(last(wb(code, 'AFG'))[1])} times men's in {last(wb(code, 'AFG'))[0]}, before women were kept out of universities.",
        pair=[dict(label=f"Sri Lanka, {y}", value=f(v), unit="women's rate over men's"),
              dict(label=f"India, {last(wb(code, 'IND'))[0]}", value=f(last(wb(code, "IND"))[1]), unit="women's rate over men's")],
        chart=dict(title="Women's enrolment rate in higher education over men's (1 means equal), latest year",
                   bars=[[f"{n}, {yr}", round(x, 2)] for n, yr, x in rows], highlight=[f"Sri Lanka, {y}"], axis=None, prefix="", suffix="", decimals=2),
        note="The ratio compares enrolment. It does not say who graduates, or who finds work afterwards.",
        sources=[wb_source(code)], page="/courses/gender/", page_label="Course on gender studies", table_title="Eight countries",
        method=["The gross enrolment rate is the number of students of any age divided by the population of the usual age for higher education. The ratio is the women's rate over the men's.",
                "The caps are drawn seven to five, which is the ratio of 1.4."],
        columns=["Country", "Year", "Women's rate over men's"], rows=[[n, yr, f(x)] for n, yr, x in rows])


def afghan_mothers():
    code = "SH.MMR.RISK"
    s = wb(code, "AFG")
    y, v = last(s)
    rows = sorted(compare(code), key=lambda r: r[2])
    sl = last(wb(code, "LKA"))[1]
    first = min(s)
    return dict(
        id="afghanistan-maternal-risk", group="health", places="Afghanistan|Sri Lanka", pal="violet",
        art=P.crowd(round(v), 1, 10, 1.55, key=f"One woman in {v:.0f} is coloured.", alt=f"{v:.0f} women. One of them is coloured."),
        kick="Health", big=f"1 in {v:.0f}",
        say=f"is a 15-year-old girl's risk of dying from a cause linked to pregnancy in Afghanistan. In Sri Lanka it is 1 in {sl:,.0f}.",
        title="The lifetime risk of dying in pregnancy or childbirth, Afghanistan and Sri Lanka",
        tags=["maternal mortality", "Afghanistan", "Sri Lanka", "childbirth", "maternal health"],
        topic=f"Maternal deaths, {y}",
        headline=f"A girl of 15 in Afghanistan faces a 1 in {v:.0f} lifetime risk of dying from a cause linked to pregnancy.",
        sub=f"In Sri Lanka the risk is 1 in {sl:,.0f}. In Afghanistan in {first} it was 1 in {s[first]:.0f}.",
        pair=[dict(label=f"Afghanistan, {y}", value=f"1 in {v:.0f}", unit="lifetime risk"),
              dict(label=f"Sri Lanka, {y}", value=f"1 in {sl:,.0f}", unit="lifetime risk")],
        chart=dict(title="Maternal deaths per 100,000 live births, 2023", bars=[[n, x] for n, yr, x in compare("SH.STA.MMRT")],
                   highlight=["Afghanistan", "Sri Lanka"], axis=None, prefix="", suffix="", decimals=0),
        note="These are modelled estimates, because few births and deaths in Afghanistan are registered.",
        sources=[wb_source(code), wb_source("SH.STA.MMRT")], page="/101-courses/maternal-health.html", page_label="Maternal Health 101",
        table_title="Eight countries",
        method=["The lifetime risk is the chance that a girl who is 15 now will die from a cause linked to pregnancy or childbirth, if the rates of the year hold through her life.",
                "It depends on how dangerous each pregnancy is and on how many pregnancies women have, so it falls when either one falls."],
        columns=["Country", "Year", "Lifetime risk"], rows=[[n, yr, f"1 in {x:,.0f}"] for n, yr, x in rows])


def afghan_health_costs():
    code = "SH.XPD.OOPC.CH.ZS"
    y, v = last(wb(code, "AFG"))
    rows = compare(code)
    b = last(wb(code, "BGD"))[1]
    return dict(
        id="afghanistan-health-costs", group="health", places="Afghanistan|Bangladesh", pal="green",
        art=P.blister(v), kick="Health", big=pct(v, 0),
        say=f"of all spending on health in Afghanistan was paid by patients out of their own pockets in {y}.",
        title="Who pays for health care in Afghanistan",
        tags=["out-of-pocket spending", "health financing", "Afghanistan", "Bangladesh", "medicines"],
        topic=f"Paying for health care, {y}",
        headline=f"Patients in Afghanistan paid {pct(v)} of all health spending out of pocket in {y}.",
        sub=f"In Bangladesh they paid {pct(b)}, and in Bhutan {pct(last(wb(code, 'BTN'))[1])}.",
        pair=[dict(label="Afghanistan", value=pct(v, 0), unit="paid by patients"),
              dict(label="Bhutan", value=pct(last(wb(code, "BTN"))[1], 0), unit="paid by patients")],
        chart=dict(title=f"Share of health spending that patients paid themselves, %, {y}", bars=[[n, round(x, 1)] for n, _, x in rows],
                   highlight=["Afghanistan"], axis=None, prefix="", suffix="%", decimals=1),
        note="A high share can mean that the state spends little, that patients are charged a great deal, or both.",
        sources=[wb_source(code)], page="/101-courses/pub-health-basics.html", page_label="Public Health 101", table_title="Eight countries",
        method=["Out-of-pocket spending is what households pay at the time they use a service or buy a medicine. Insurance premiums are left out.",
                "It is divided by all current spending on health in the country, from government, households, employers and donors."],
        columns=["Country", "Year", "Paid by patients"], rows=[[n, yr, pct(x)] for n, yr, x in rows])


def dhs(ind, country):
    r = [(x["survey"], float(x["value"])) for x in read_csv(DATA / "dhs-south-asia.csv")
         if x["indicator"] == ind and x["country"] == country and x["category"] == "Total"]
    return sorted(set(r))


def dhs_source(country, first, latest, code):
    return dict(name=f"The DHS Program, Demographic and Health Surveys, {country}, {first} to {latest}", short="DHS Program",
                detail=f"Indicator {code}, from the program's data service, read 25 December 2026", url="https://www.statcompiler.com/")


def nepal_stunting():
    s = dhs("CN_NUTS_C_HA2", "Nepal")
    (y0, a), (y1, b) = max(s, key=lambda r: r[1]), s[-1]
    latest = [(c, *dhs("CN_NUTS_C_HA2", c)[-1]) for c in ("Nepal", "Bangladesh", "India", "Pakistan", "Maldives")]
    return dict(
        id="nepal-stunting", group="health", places="Nepal", pal="amber",
        art=P.heights(a, b, 5, y0, y1), kick="Health", big=pct(b, 0),
        say=f"of children under five in Nepal were too short for their age in {y1}. In {y0} it was {pct(a, 0)}.",
        title="Children in Nepal who are too short for their age",
        tags=["stunting", "child nutrition", "Nepal", "DHS", "malnutrition"],
        topic=f"Child nutrition, {y0} to {y1}",
        headline=f"{pct(b)} of children under five in Nepal were stunted in {y1}. In {y0} it was {pct(a)}.",
        sub="A stunted child is much shorter than a healthy child of the same age, usually because of poor food and repeated illness.",
        pair=[dict(label=f"Nepal, {y0}", value=pct(a, 0), unit="of children under five"),
              dict(label=f"Nepal, {y1}", value=pct(b, 0), unit="of children under five")],
        chart=dict(title="Children under five who are stunted, Nepal, %", bars=[[y, v] for y, v in s], highlight=[y1], axis=None, prefix="", suffix="%", decimals=1),
        note="The fall says that more children are growing as they should. The survey does not say which programme or change brought it about.",
        sources=[dhs_source("Nepal and four other countries", s[0][0], y1, "CN_NUTS_C_HA2")], page="/101-courses/nutrition.html",
        page_label="Nutrition 101", table_title="The latest survey in five countries",
        method=["A child counts as stunted if their height for age is more than two standard deviations below the middle of the World Health Organization's growth standard.",
                "Each survey measures a sample of children, so a change of a point or two between surveys may be chance."],
        columns=["Country", "Survey", "Stunted"], rows=[[c, y, pct(v)] for c, y, v in latest])


def bangladesh_marriage():
    s = dhs("MA_MBAY_W_B18", "Bangladesh")
    (y0, a), (y1, b) = s[0], s[-1]
    latest = sorted(((c, *dhs("MA_MBAY_W_B18", c)[-1]) for c in ("Bangladesh", "Nepal", "Afghanistan", "India", "Pakistan", "Maldives")), key=lambda r: -r[2])
    return dict(
        id="bangladesh-child-marriage", group="law", places="Bangladesh", pal="amber",
        art=P.bangles(a, b, y0, y1), kick="Justice", big=pct(b, 0),
        say=f"of women aged 20 to 24 in Bangladesh were married before they turned 18, by the survey of {y1}. In {y0} it was {pct(a, 0)}.",
        title="Child marriage in Bangladesh",
        tags=["child marriage", "Bangladesh", "early marriage", "girls", "DHS"],
        topic=f"Child marriage, {y0} to {y1}",
        headline=f"{pct(b)} of women aged 20 to 24 in Bangladesh were married before 18, by the {y1} survey.",
        sub=f"In {y0} it was {pct(a)}. In the {s[-3][0]} survey it was {pct(s[-3][1])}, and in {s[-2][0]} {pct(s[-2][1])}.",
        pair=[dict(label=f"Married before 18, {y0}", value=pct(a, 0), unit="of women aged 20 to 24"),
              dict(label=f"Married before 18, {y1}", value=pct(b, 0), unit="of women aged 20 to 24")],
        chart=dict(title="Women aged 20 to 24 married before 18, Bangladesh, %", bars=[[y, v] for y, v in s], highlight=[y1], axis=None, prefix="", suffix="%", decimals=1),
        note="The question is put to women aged 20 to 24, so the figure describes marriages that took place some years before the survey.",
        sources=[dhs_source("Bangladesh and five other countries", y0, y1, "MA_MBAY_W_B18")], page="/101-courses/child-rights.html", page_label="Child Rights 101",
        table_title="The latest survey in six countries",
        method=["The figure is the share of all women aged 20 to 24 who were first married or in union before their 18th birthday.",
                "Women under 20 are left out, because some of them may yet marry before 18."],
        columns=["Country", "Survey", "Married before 18"], rows=[[c, y, pct(v)] for c, y, v in latest])


def maldives_life():
    code = "SP.DYN.LE00.IN"
    s = wb(code, "MDV")
    y0, (y1, b) = min(s), last(s)
    a = s[y0]
    rows = compare(code)
    if rows[0][0] != "Maldives":
        fail("Maldives card: another country now has the higher life expectancy")
    show = picks(s, ["1960", "1970", "1980", "1990", "2000", "2010", "2020"])
    return dict(
        id="maldives-life-expectancy", group="health", places="Maldives", pal="mint",
        art=P.palms(a, b, y0, y1), kick="Health", big=f"{b:.0f} years",
        say=f"is how long a baby born in the Maldives in {y1} could expect to live. In {y0} it was {a:.0f}.",
        title="Life expectancy in the Maldives",
        tags=["life expectancy", "Maldives", "health", "mortality"],
        topic=f"Life expectancy, {y0} to {y1}",
        headline=f"A baby born in the Maldives in {y1} could expect to live {b:.1f} years. In {y0} it was {a:.1f}.",
        sub=f"No other country in South Asia has a higher figure. Afghanistan's is {last(wb(code, 'AFG'))[1]:.1f}.",
        pair=[dict(label=f"Born in {y0}", value=f"{a:.0f}", unit="years"), dict(label=f"Born in {y1}", value=f"{b:.0f}", unit="years")],
        chart=dict(title="Life expectancy at birth, Maldives, years", bars=[[y, round(s[y], 1)] for y in show], highlight=[y1], axis=None, prefix="", suffix="", decimals=1),
        note="A low figure in 1960 mostly reflects how many children died young. It does not mean that few adults grew old.",
        sources=[wb_source(code)], page="/101-courses/social-determinants-health.html", page_label="Social Determinants of Health 101", table_title="Eight countries",
        method=["Life expectancy at birth is the number of years a newborn would live if the death rates of that year held through their life."],
        columns=["Country", "Year", "Years"], rows=[[n, yr, f"{x:.1f}"] for n, yr, x in rows])


def womens_work():
    f, m = "SL.TLF.CACT.FE.ZS", "SL.TLF.CACT.MA.ZS"
    rows = compare(f)
    men = {n: x for n, _, x in compare(m)}
    y = rows[0][1]
    lo, hi = rows[-1], rows[0]
    return dict(
        id="womens-work-south-asia", group="work", places=EIGHT, pal="navy",
        art=P.threads([(n, x) for n, _, x in rows]), kick="Work", big=f"{lo[2]:.0f}% to {hi[2]:.0f}%",
        say=f"is the range across South Asia in the share of women who work or look for work, from {lo[0]} to {hi[0]}, in {y}.",
        title="Women in the labour force in eight countries",
        tags=["women's work", "labour force participation", "South Asia", "gender", "ILO"],
        topic=f"Women's work, {y}",
        headline=f"{pct(hi[2], 0)} of women in {hi[0]} work or look for work. In {lo[0]} it is {pct(lo[2], 0)}.",
        sub=f"Among men the share runs from {pct(min(men.values()), 0)} in {min(men, key=men.get)} to {pct(max(men.values()), 0)} in {max(men, key=men.get)}.",
        pair=[dict(label=hi[0], value=pct(hi[2], 0), unit="of women aged 15 and over"),
              dict(label=lo[0], value=pct(lo[2], 0), unit="of women aged 15 and over")],
        chart=dict(title=f"Women aged 15 and over who work or look for work, %, {y}", bars=[[n, round(x, 1)] for n, _, x in rows],
                   highlight=[hi[0], lo[0]], axis=None, prefix="", suffix="%", decimals=1),
        note="These are modelled estimates. Unpaid work at home, and work on a family farm for the family's own use, are largely outside them.",
        sources=[wb_source(f), wb_source(m)], page="/101-courses/wee-studies.html", page_label="Women's Economic Empowerment 101", table_title="Women and men",
        method=["The rate is the share of people aged 15 and over who are employed or looking for a job.",
                "The International Labour Organization adjusts each country's survey to one definition and fills the years without a survey, so a national survey can print a different figure."],
        columns=["Country", "Women", "Men"], rows=[[n, pct(x), pct(men[n])] for n, _, x in rows])


def bangladesh_care():
    d = DOCS["bangladesh_time_use"]
    w, m = d["women"], d["men"]
    if abs(w["domestic"] + w["care"] - w["both"]) > .15 or abs(m["domestic"] + m["care"] - m["both"]) > .15:
        fail("care card: the parts do not add to the total")
    return dict(
        id="bangladesh-care-hours", group="work", places="Bangladesh", pal="green",
        art=P.clocks(w["both"], m["both"], "Women", "Men"), kick="Work", big=f"{w['both']:.1f} hours",
        say=f"a day is what women in Bangladesh spend on unpaid housework and care. Men spend {m['both']:.1f}.",
        title="Unpaid housework and care in Bangladesh",
        tags=["unpaid care work", "time use", "Bangladesh", "women's work", "housework"],
        topic="Time use, 2021",
        headline=f"Women in Bangladesh spend {w['both']:.1f} hours a day on unpaid housework and care. Men spend {m['both']:.1f}.",
        sub=f"That is {pct(w['share'])} of a woman's day and {pct(m['share'])} of a man's.",
        pair=[dict(label="Women aged 15 and over", value=f"{w['both']:.1f} h", unit="unpaid, each day"),
              dict(label="Men aged 15 and over", value=f"{m['both']:.1f} h", unit="unpaid, each day")],
        chart=dict(title="Hours a day of unpaid work", bars=[["Women, housework", w["domestic"]], ["Women, care", w["care"]], ["Men, housework", m["domestic"]], ["Men, care", m["care"]]],
                   highlight=["Women, housework", "Women, care"], axis=None, prefix="", suffix=" h", decimals=1),
        note="The hours are averages over everyone aged 15 and over, including people who did none on the day they were asked about.",
        sources=[doc_source("bangladesh_time_use")], page="/101-courses/care-economy-101.html", page_label="Care Economy 101", table_title="Hours a day",
        method=["The survey asked people to account for the 24 hours of the day before.",
                "Housework covers cooking, cleaning, washing and shopping for the home. Care covers looking after children and adults in the family.",
                "The figures are as the report prints them. Each is rounded, so housework and care for women add to a tenth of an hour less than the total."],
        columns=["Work", "Women", "Men"],
        rows=[["Unpaid housework", f"{w['domestic']}", f"{m['domestic']}"], ["Unpaid care", f"{w['care']}", f"{m['care']}"], ["Both", f"{w['both']}", f"{m['both']}"]])


def lanka_interest():
    code = "GC.XPN.INTP.RV.ZS"
    s = wb(code, "LKA")
    y, v = last(s)
    show = [k for k in sorted(s) if int(k) >= int(y) - 9]
    rows = compare(code)
    return dict(
        id="sri-lanka-interest", group="money", places="Sri Lanka", pal="navy",
        art=P.coin_slice(v, "Rs"), kick="Money", big=f"Rs {v:.0f}",
        say=f"of every Rs 100 that Sri Lanka's government collected in {y} went on interest on its debts.",
        title="Interest payments and government revenue in Sri Lanka",
        tags=["public debt", "Sri Lanka", "interest payments", "government revenue", "debt crisis"],
        topic=f"Public debt, {show[0]} to {y}",
        headline=f"Sri Lanka's government spent {pct(v)} of its revenue on interest in {y}. In {show[0]} it was {pct(s[show[0]])}.",
        sub=f"The share jumped from {pct(s['2019'])} in 2019 to {pct(s['2020'])} in 2020.",
        pair=[dict(label=f"Interest, {show[0]}", value=pct(s[show[0]], 0), unit="of revenue"), dict(label=f"Interest, {y}", value=pct(v, 0), unit="of revenue")],
        chart=dict(title="Interest payments as a share of government revenue, Sri Lanka, %", bars=[[k, round(s[k], 1)] for k in show],
                   highlight=[y], axis=None, prefix="", suffix="%", decimals=1),
        note="Only interest is counted here. Repaying the loans themselves comes on top of it.",
        sources=[wb_source(code)], page="/101-courses/public-finance-budgeting.html", page_label="Public Finance & Budgeting 101", table_title="The latest year for each country",
        method=["Interest covers what the government pays on loans from inside and outside the country. Revenue covers taxes and other receipts.",
                "The latest year differs by country. The series has no figure for Pakistan."],
        columns=["Country", "Year", "Interest, share of revenue"], rows=[[n, yr, pct(x)] for n, yr, x in rows])


def lanka_prices():
    code = "FP.CPI.TOTL.ZG"
    s = wb(code, "LKA")
    y = max(s, key=s.get) if max(s, key=s.get) >= "2015" else "2022"
    v = s[y]
    left = 100 / (1 + v / 100)
    show = [k for k in sorted(s) if k >= "2016"]
    return dict(
        id="sri-lanka-prices", group="money", places="Sri Lanka", pal="sand",
        art=P.loaf(left / 100, "Rs 100, the year before", f"Rs 100, {y}"), kick="Money", big=f"{v:.0f}%",
        say=f"is how much prices rose in Sri Lanka in {y}. What Rs 100 had bought a year before now cost Rs {100 + v:.0f}.",
        title="The rise in prices in Sri Lanka in 2022",
        tags=["inflation", "Sri Lanka", "prices", "cost of living", "economic crisis"],
        topic=f"Prices, {show[0]} to {show[-1]}",
        headline=f"Prices in Sri Lanka rose {pct(v)} in {y}, so Rs 100 bought what Rs {left:.0f} had bought the year before.",
        sub=f"In {int(y) + 1} they rose another {pct(s[str(int(y) + 1)])}. In {show[-1]} they {'fell' if s[show[-1]] < 0 else 'rose'} {pct(abs(s[show[-1]]))}.",
        pair=[dict(label=f"Rise in prices, {int(y) - 1}", value=pct(s[str(int(y) - 1)], 0), unit="over the year"), dict(label=f"Rise in prices, {y}", value=pct(v, 0), unit="over the year")],
        chart=dict(title="Change in consumer prices over the year, Sri Lanka, %", bars=[[k, round(s[k], 1)] for k in show], highlight=[y], axis=None, prefix="", suffix="%", decimals=1),
        note="When the figure falls, prices are rising more slowly. They go down only when it is below zero, as in 2024 and 2025.",
        sources=[wb_source(code)], page="/101-courses/dev-economics.html", page_label="Development Economics 101", table_title="Every year since 2016",
        method=["The figure is the change in the average of consumer prices over the year, set against the average of the year before.",
                "The loaf is an illustration of what a fixed sum of money buys. The price of bread itself moved by a different amount."],
        columns=["Year", "Change in prices"], rows=[[k, pct(s[k])] for k in show])


def bhutan_debt():
    code = "DT.DOD.DECT.GN.ZS"
    s = wb(code, "BTN")
    y, v = last(s)
    peak = max(s, key=s.get)
    show = picks(s, ["2000", "2005", "2010", "2015", "2020"])
    rows = compare(code)
    return dict(
        id="bhutan-debt", group="money", places="Bhutan", pal="mint",
        art=P.scales(v, 100, "Debt", "Income"), kick="Money", big=pct(v, 0),
        say=f"of a year's national income is what Bhutan owed to lenders abroad in {y}.",
        title="Bhutan's debt to other countries and its income",
        tags=["external debt", "Bhutan", "hydropower", "national income"],
        topic=f"Debt owed abroad, {show[0]} to {y}",
        headline=f"Bhutan's external debt was {pct(v)} of its national income in {y}, close to a full year's earnings.",
        sub=f"It reached {pct(s[peak], 0)} in {peak}. In {show[0]} it was {pct(s[show[0]], 0)}.",
        pair=[dict(label=f"External debt, {peak}", value=pct(s[peak], 0), unit="of national income"), dict(label=f"External debt, {y}", value=pct(v, 0), unit="of national income")],
        chart=dict(title="External debt as a share of national income, Bhutan, %", bars=[[k, round(s[k], 1)] for k in show], highlight=[y], axis=None, prefix="", suffix="%", decimals=0),
        note="The figure does not say what the money was borrowed for or how soon it must be repaid, and both matter as much as its size.",
        sources=[wb_source(code)], page="/101-courses/development-finance.html", page_label="Development Finance 101", table_title="Eight countries",
        method=["External debt is everything owed to lenders outside the country, by the government and by private borrowers, short and long term.",
                "National income is gross national income, what the country's residents earn in a year at home and abroad."],
        columns=["Country", "Year", "External debt, share of national income"], rows=[[n, yr, pct(x)] for n, yr, x in rows])


def pakistan_accounts():
    f, m = "FX.OWN.TOTL.FE.ZS", "FX.OWN.TOTL.MA.ZS"
    y, w = last(wb(f, "PAK"))
    _, h = last(wb(m, "PAK"))
    men = {n: x for n, _, x in compare(m)}
    rows = compare(f)
    return dict(
        id="pakistan-womens-accounts", group="money", places="Pakistan", pal="green",
        art=P.cards_held(w, h, "Women", "Men", 2), kick="Money", big=pct(w, 0),
        say=f"of women in Pakistan had a bank or mobile money account of their own in {y}. Among men it was {pct(h, 0)}.",
        title="Bank and mobile money accounts in Pakistan, women and men",
        tags=["financial inclusion", "Pakistan", "women", "bank accounts", "mobile money", "Global Findex"],
        topic=f"Bank accounts, {y}",
        headline=f"{pct(w)} of women in Pakistan had a bank or mobile money account in {y}, and {pct(h)} of men.",
        sub=f"In India {pct(last(wb(f, 'IND'))[1], 0)} of women had one, and in Bangladesh {pct(last(wb(f, 'BGD'))[1], 0)}.",
        pair=[dict(label="Women in Pakistan", value=pct(w, 0), unit="have an account"), dict(label="Men in Pakistan", value=pct(h, 0), unit="have an account")],
        chart=dict(title="Women aged 15 and over with an account, %, latest year", bars=[[f"{n}, {yr}", round(x, 1)] for n, yr, x in rows],
                   highlight=[f"Pakistan, {y}"], axis=None, prefix="", suffix="%", decimals=1),
        note="Having an account does not show that a woman uses it or controls the money in it.",
        sources=[wb_source(f), wb_source(m)], page="/101-courses/wee-studies.html", page_label="Women's Economic Empowerment 101", table_title="Women and men, latest year",
        method=["The survey asks adults aged 15 and over whether they have an account, alone or with someone else, at a bank or a mobile money service.",
                "The survey was last held in Bhutan in 2014 and in Afghanistan and the Maldives in 2017, so those figures are old."],
        columns=["Country", "Year", "Women", "Men"], rows=[[n, yr, pct(x), pct(men[n])] for n, yr, x in rows])


def pakistan_floods():
    d = DOCS["pakistan_floods"]
    if d["one_in"] != 7:
        fail("floods card: the words say one in seven")
    return dict(
        id="pakistan-floods-2022", group="climate", places="Pakistan", pal="sky",
        art=P.flood(d["one_in"]), kick="Climate", big=f"1 in {d['one_in']}",
        say=f"people in Pakistan were affected by the floods of 2022, about {d['affected'] / 1e6:.0f} million in all.",
        title="The floods of 2022 in Pakistan",
        tags=["floods", "Pakistan", "climate change", "disaster", "housing", "loss and damage"],
        topic="Floods, 2022",
        headline=f"The floods of 2022 affected around {d['affected'] / 1e6:.0f} million people in Pakistan, about one in seven.",
        sub=f"Nearly {d['displaced'] / 1e6:.0f} million were displaced. Around {d['houses_destroyed']:,} houses were destroyed.",
        pair=[dict(label="People affected", value=f"{d['affected'] / 1e6:.0f}m", unit="around one in seven"), dict(label="Houses destroyed", value=f"{d['houses_destroyed'] / 1e3:.0f},000", unit=f"and {d['houses_damaged'] / 1e6:.2f} million damaged")],
        chart=None,
        note=f"The assessment put the damage to buildings, crops and roads at US${d['damage_usd_bn']} billion.",
        sources=[doc_source("pakistan_floods")], page="/101-courses/disaster-heat.html", page_label="Disaster Risk and Heat Resilience 101", table_title="What the assessment counted",
        method=["The figures are those of the needs assessment the Government of Pakistan made with international agencies in October 2022.",
                "The count of people affected comes from the National Disaster Management Authority."],
        columns=["What was counted", "Figure"],
        rows=[["People affected", f"around {d['affected']:,}"], ["People displaced", f"nearly {d['displaced']:,}"], ["Houses destroyed", f"around {d['houses_destroyed']:,}"],
              ["Houses partly damaged", f"more than {d['houses_damaged']:,}"], ["Damage", f"US${d['damage_usd_bn']} billion"]])


def bangladesh_heat():
    r = read_csv(DATA / "heat-days.csv")
    by = {}
    for x in r:
        by.setdefault(x["country"], {})[int(x["year"])] = float(x["days_heat_index_above_35c"])
    mean = lambda c, a, b: sum(by[c][y] for y in range(a, b + 1)) / (b - a + 1)
    y1 = max(by["BGD"])
    was, now = mean("BGD", 1951, 1980), mean("BGD", y1 - 9, y1)
    decades = [(f"{a} to {a + 9}", mean("BGD", a, a + 9)) for a in range(1955, y1, 10) if a + 9 <= y1]
    rows = sorted(((NAMES[c], mean(c, 1951, 1980), mean(c, y1 - 9, y1), by[c][y1]) for c in by if c in NAMES), key=lambda x: -x[2])
    return dict(
        id="bangladesh-heat-days", group="climate", places="Bangladesh", pal="amber",
        art=P.hot_year(now, was), kick="Climate", big=f"{now:.0f} days",
        say=f"a year now feel hotter than 35°C in Bangladesh, on average. From 1951 to 1980 it was {was:.0f}.",
        title="Days that feel hotter than 35°C in Bangladesh",
        tags=["heat", "Bangladesh", "heat index", "climate change", "humidity"],
        topic=f"Heat, 1951 to {y1}",
        headline=f"Bangladesh had {now:.0f} days a year with a heat index above 35°C in {y1 - 9} to {y1}. In 1951 to 1980 it had {was:.0f}.",
        sub=f"In {y1} alone there were {by['BGD'][y1]:.0f}.",
        pair=[dict(label="1951 to 1980", value=f"{was:.0f}", unit="days a year"), dict(label=f"{y1 - 9} to {y1}", value=f"{now:.0f}", unit="days a year")],
        chart=dict(title="Days a year with a heat index above 35°C, Bangladesh, ten-year averages", bars=[[k, round(v)] for k, v in decades],
                   highlight=[decades[-1][0]], axis=None, prefix="", suffix="", decimals=0),
        note="The heat index joins temperature and humidity, because sweat cools the body less when the air is damp.",
        sources=[dict(name="World Bank Climate Change Knowledge Portal, days with heat index above 35°C, ERA5 reanalysis, 1950 to 2024",
                      short="World Bank Climate Change Knowledge Portal", detail="Variable hi35, annual, national average, ERA5 at 0.25 degrees, read 25 December 2026",
                      url="https://climateknowledgeportal.worldbank.org/country/bangladesh")],
        page="/101-courses/disaster-heat.html", page_label="Disaster Risk and Heat Resilience 101", table_title="Eight countries, days a year",
        method=["ERA5 is a reconstruction of past weather from station, ship and satellite records. The figure is the average of every grid cell in the country.",
                "Ten-year averages are used because a single year moves a great deal.",
                "A country with mountains or deserts has a lower or a very uneven average, so the national figure can hide a hot district."],
        columns=["Country", "1951 to 1980", f"{y1 - 9} to {y1}", str(y1)], rows=[[n, f"{a:.0f}", f"{b:.0f}", f"{c:.0f}"] for n, a, b, c in rows])


def bangladesh_air():
    code = "EN.ATM.PM25.MC.M3"
    y, v = last(wb(code, "BGD"))
    g = DOCS["who_air"]["pm25_annual"]
    rows = compare(code)
    if min(x for _, _, x in rows) <= g:
        fail("air card: a country is now within the guideline")
    return dict(
        id="bangladesh-air", group="climate", places="Bangladesh", pal="violet",
        art=P.jars(v, g, "Bangladesh", "WHO guideline"), kick="Climate", big=f"{v / g:.0f} times",
        say=f"the level the World Health Organization recommends is what people in Bangladesh breathed in fine dust in {y}.",
        title="Fine dust in the air in Bangladesh",
        tags=["air pollution", "PM2.5", "Bangladesh", "WHO", "health"],
        topic=f"Air pollution, {y}",
        headline=f"The average person in Bangladesh breathed air with {v:.0f} micrograms of fine dust per cubic metre in {y}.",
        sub=f"The World Health Organization's guideline for a year is {g}.",
        pair=[dict(label=f"Bangladesh, {y}", value=f"{v:.0f}", unit="micrograms per cubic metre"), dict(label="WHO guideline", value=f"{g}", unit="micrograms per cubic metre")],
        chart=dict(title=f"Average fine dust (PM2.5) people breathed, micrograms per cubic metre, {y}", bars=[[n, round(x, 1)] for n, _, x in rows],
                   highlight=["Bangladesh"], axis=None, prefix="", suffix="", decimals=0),
        note="Every country in South Asia is above the guideline, the Maldives included.",
        sources=[wb_source(code), doc_source("who_air")], page="/aqi.html", page_label="Air Quality Explorer", table_title="Eight countries",
        method=["The figure is the average level of PM2.5, dust fine enough to enter the lungs, weighted by where people live.",
                "It is a modelled estimate from the Global Burden of Disease Study, and a monitor in one town can read well above or below it."],
        columns=["Country", "Year", "PM2.5"], rows=[[n, yr, f"{x:.1f}"] for n, yr, x in rows])


def nepal_water():
    code = "SH.H2O.SMDW.ZS"
    y, v = last(wb(code, "NPL"))
    rows = compare(code)
    if round(100 / v) != 6:
        fail("Nepal water card: the share is no longer one in six")
    return dict(
        id="nepal-safe-water", group="climate", places="Nepal", pal="mint",
        art=P.glasses(6), kick="Climate", big="1 in 6",
        say=f"people in Nepal had drinking water that is safe, at home and there when needed in {y}.",
        title="Safe drinking water at home in Nepal",
        tags=["drinking water", "Nepal", "sanitation", "water quality", "SDG 6"],
        topic=f"Drinking water, {y}",
        headline=f"{pct(v)} of people in Nepal had safely managed drinking water in {y}, about one in six.",
        sub=f"In India it was {pct(last(wb(code, 'IND'))[1], 0)} and in Pakistan {pct(last(wb(code, 'PAK'))[1], 0)}.",
        pair=[dict(label=f"Nepal, {y}", value=pct(v, 0), unit="of people"), dict(label=f"Bhutan, {last(wb(code, 'BTN'))[0]}", value=pct(last(wb(code, "BTN"))[1], 0), unit="of people")],
        chart=dict(title=f"People with safely managed drinking water, %, {y}", bars=[[n, round(x, 1)] for n, _, x in rows], highlight=["Nepal"], axis=None, prefix="", suffix="%", decimals=0),
        note="The test is strict. A household with a tap fails it if the water is contaminated or does not flow when it is needed.",
        sources=[wb_source(code)], page="/101-courses/wash.html", page_label="Water, Sanitation and Hygiene 101", table_title="Countries with a figure",
        method=["Water counts as safely managed when it comes from a protected source, is on the premises, is available when needed and is free of contamination.",
                "The Maldives has no figure in the series."],
        columns=["Country", "Year", "Safely managed water"], rows=[[n, yr, pct(x)] for n, yr, x in rows])


def pakistan_water():
    code = "ER.H2O.INTR.PC"
    s = wb(code, "PAK")
    y0, (y1, b) = min(s), last(s)
    a = s[y0]
    show = picks(s, [y0, "1981", "2001"])
    rows = compare(code)
    return dict(
        id="pakistan-water-per-person", group="climate", places="Pakistan", pal="sand",
        art=P.pots([(y, s[y]) for y in show]), kick="Climate", big=f"{b:,.0f} m³",
        say=f"is each person's share of the fresh water that rain and snow give Pakistan in a year. In {y0} it was {a:,.0f}.",
        title="Fresh water for each person in Pakistan",
        tags=["water scarcity", "Pakistan", "fresh water", "population", "rivers"],
        topic=f"Fresh water, {y0} to {y1}",
        headline=f"Pakistan had {b:,.0f} cubic metres of its own fresh water for each person in {y1}. In {y0} it had {a:,.0f}.",
        sub="The water is about the same as it was. The number of people who share it has grown.",
        pair=[dict(label=f"Per person, {y0}", value=f"{a:,.0f}", unit="cubic metres"), dict(label=f"Per person, {y1}", value=f"{b:,.0f}", unit="cubic metres")],
        chart=dict(title="Renewable internal fresh water per person, Pakistan, cubic metres", bars=[[y, round(s[y])] for y in picks(s, [y0, "1971", "1981", "1991", "2001", "2011"])],
                   highlight=[y1], axis=None, prefix="", suffix="", decimals=0),
        note="Rivers that flow in from other countries, the Indus among them, are left out, so people have more water to use than this.",
        sources=[wb_source(code)], page="/101-courses/wash.html", page_label="Water, Sanitation and Hygiene 101", table_title="Eight countries",
        method=["Renewable internal fresh water is the flow of rivers and groundwater that comes from rain and snow within the country in an average year.",
                "It is divided by the population of each year. The flow is an average over many years, so a dry or a wet year does not show."],
        columns=["Country", "Year", "Cubic metres per person"], rows=[[n, yr, f"{x:,.0f}"] for n, yr, x in rows])


def bhutan_forest():
    code = "AG.LND.FRST.ZS"
    s = wb(code, "BTN")
    y, v = last(s)
    rows = compare(code)
    if rows[0][0] != "Bhutan":
        fail("Bhutan card: another country now has more forest")
    return dict(
        id="bhutan-forest", group="climate", places="Bhutan", pal="green",
        art=P.forest(v), kick="Climate", big=pct(v, 0),
        say=f"of Bhutan's land was under forest in {y}. In India it was {pct(last(wb(code, 'IND'))[1], 0)}.",
        title="Forest cover in Bhutan",
        tags=["forest cover", "Bhutan", "biodiversity", "land use", "climate"],
        topic=f"Forests, {y}",
        headline=f"Forest covered {pct(v)} of Bhutan's land in {y}, the largest share in South Asia.",
        sub=f"Nepal's share was {pct(last(wb(code, 'NPL'))[1], 0)}, and Pakistan's was {pct(last(wb(code, 'PAK'))[1], 0)}.",
        pair=[dict(label="Bhutan", value=pct(v, 0), unit="of land under forest"), dict(label="India", value=pct(last(wb(code, "IND"))[1], 0), unit="of land under forest")],
        chart=dict(title=f"Land under forest, %, {y}", bars=[[n, round(x, 1)] for n, _, x in rows], highlight=["Bhutan"], axis=None, prefix="", suffix="%", decimals=0),
        note="Forest here includes plantations and leaves out orchards and city parks. The figure says nothing about how healthy the forest is.",
        sources=[wb_source(code)], page="/101-courses/climate-essentials.html", page_label="Climate Essentials 101", table_title="Eight countries",
        method=["Land counts as forest if trees of at least five metres stand on it, or could grow there, and cover a tenth of the ground.",
                "The figures come from each country's report to the Food and Agriculture Organization. Bhutan's series jumps in some years when the survey method changed, so it is not shown here as a trend."],
        columns=["Country", "Year", "Forest, share of land"], rows=[[n, yr, pct(x)] for n, yr, x in rows])


def nepal_remittances():
    code = "BX.TRF.PWKR.DT.GD.ZS"
    s = wb(code, "NPL")
    y0, (y1, b) = min(s), last(s)
    rows = compare(code)
    show = picks(s, [y0, "2000", "2005", "2010", "2015", "2020"])
    return dict(
        id="nepal-remittances", group="move", places="Nepal", pal="navy",
        art=P.banknote(b, f"Nepal's economy, {y1}"), kick="Migration", big=pct(b, 0),
        say=f"is how large the money Nepalis abroad sent home was in {y1}, set against everything Nepal produced. In {y0} it was {pct(s[y0], 0) if s[y0] >= 2 else pct(s[y0])}.",
        title="Money sent home to Nepal, against the size of its economy",
        tags=["remittances", "Nepal", "migration", "labour migration", "GDP"],
        topic=f"Remittances, {y0} to {y1}",
        headline=f"Money sent home by workers abroad was equal to {pct(b)} of Nepal's economy in {y1}. In {y0} it was {pct(s[y0])}.",
        sub=f"In {int(y1) - 1} it was {pct(s[str(int(y1) - 1)])}.",
        pair=[dict(label=f"Remittances, {y0}", value=pct(s[y0]), unit="of the economy"), dict(label=f"Remittances, {y1}", value=pct(b), unit="of the economy")],
        chart=dict(title="Remittances received as a share of the economy, Nepal, %", bars=[[y, round(s[y], 1)] for y in show], highlight=[y1], axis=None, prefix="", suffix="%", decimals=1),
        note="Money carried by hand or sent through informal dealers is hard to count, so a change in how people send money can move this figure.",
        sources=[wb_source(code)], page="/101-courses/work-labour-livelihoods.html", page_label="Work, Labour & Livelihoods 101", table_title="Eight countries",
        method=["Remittances are transfers from people abroad and the pay of people who cross a border for short jobs. They are divided by gross domestic product.",
                "Remittances are not a part of domestic product, so the share is a comparison of size."],
        columns=["Country", "Year", "Remittances, share of the economy"], rows=[[n, yr, pct(x)] for n, yr, x in rows])


def nepal_permits():
    d = DOCS["nepal_permits"]
    rows = read_csv(DATA / "nepal-permits-2025-26.csv")
    t = rows[-1]
    if int(t["total"]) != d["total"] or sum(int(r["total"]) for r in rows[:-1]) != d["total"] or d["men"] + d["women"] != d["total"]:
        fail("Nepal permits card: the countries do not add to the total")
    day = d["total"] / d["days"]
    top = rows[0]
    return dict(
        id="nepal-labour-permits", group="move", places="Nepal", pal="sand",
        art=P.queue(round(day / 50), 50), kick="Migration", big=f"{round(day, -1):,.0f} a day",
        say=f"is the average number of permits to work abroad that Nepal gave its people in the year to {d['end']}.",
        title="Permits to work abroad given in Nepal",
        tags=["labour migration", "Nepal", "foreign employment", "Gulf", "Malaysia", "permits"],
        topic="Labour permits, 2025-26",
        headline=f"Nepal gave {d['total']:,} permits to work abroad in the year to {d['end']}, about {round(day, -1):,.0f} a day.",
        sub=f"{100 * d['women'] / d['total']:.0f}% went to women. The {top['country']} was the most common destination, with {int(top['total']):,}.",
        pair=[dict(label="Permits to men", value=f"{d['men']:,}", unit="in the year"), dict(label="Permits to women", value=f"{d['women']:,}", unit="in the year")],
        chart=dict(title="Permits by destination, thousand", bars=[[r["country"], round(int(r["total"]) / 1000, 1)] for r in rows[:8]], highlight=[top["country"]], axis=None, prefix="", suffix="", decimals=0),
        note=f"The total counts {d['re_entry']:,} permits renewed by people returning to a job abroad. India does not appear in the list.",
        sources=[doc_source("nepal_permits")], page="/101-courses/work-labour-livelihoods.html", page_label="Work, Labour & Livelihoods 101", table_title="Destinations",
        method=[f"The figures are approvals from {d['start']} to {d['end']}, which is the Nepali year 2082/83. The daily average divides the total by 365.",
                "The department counts permits through agencies, permits people arrange themselves, permits under agreements between governments, renewals and approvals for people already abroad.",
                "A person who was approved twice in the year is counted twice."],
        columns=["Country", "Men", "Women", "Total"], rows=[[r["country"], f"{int(r['men']):,}", f"{int(r['women']):,}", f"{int(r['total']):,}"] for r in rows])


def rohingya():
    rows = [(r["year"], int(r["refugees_from_myanmar_in_bangladesh"])) for r in read_csv(DATA / "rohingya.csv")]
    y, n = rows[-1]
    at = dict(rows)
    return dict(
        id="bangladesh-rohingya", group="move", places="Bangladesh", pal="violet",
        art=P.tents(round(n / 20000), 20000), kick="Migration", big=f"{n / 1e6:.1f} million",
        say=f"refugees from Myanmar were living in Bangladesh in {y}. In 2016 there were {at['2016']:,}.",
        title="Refugees from Myanmar in Bangladesh",
        tags=["Rohingya", "refugees", "Bangladesh", "Myanmar", "UNHCR", "Cox's Bazar"],
        topic=f"Refugees, 2010 to {y}",
        headline=f"{n:,} refugees from Myanmar were registered in Bangladesh in {y}. In 2016 there were {at['2016']:,}.",
        sub=f"The count rose to {at['2017']:,} in 2017. It has gone up by {n - at['2024']:,} since 2024.",
        pair=[dict(label="Refugees, 2016", value=f"{at['2016'] / 1e6:.2f}m", unit="from Myanmar"), dict(label=f"Refugees, {y}", value=f"{n / 1e6:.2f}m", unit="from Myanmar")],
        chart=dict(title="Refugees from Myanmar in Bangladesh, thousand", bars=[[k, round(v / 1000)] for k, v in rows if int(k) >= 2015], highlight=[y], axis=None, prefix="", suffix="", decimals=0),
        note="Most of them are Rohingya. The count does not say when each person arrived.",
        sources=[dict(name="UNHCR, Refugee Population Statistics Database", short="UNHCR", detail="Refugees from Myanmar in Bangladesh, 2010 to 2026, read 25 December 2026",
                      url="https://www.unhcr.org/refugee-statistics/")],
        page="/101-courses/human-rights.html", page_label="Human Rights 101", table_title="Every year held",
        method=["The figures are UNHCR's count of refugees and people in a refugee-like situation. Years to 2025 are at the end of the year, and the latest is the count the database held when it was read.",
                "The number of tents in the drawing is the count divided by 20,000."],
        columns=["Year", "Refugees from Myanmar"], rows=[[k, f"{v:,}"] for k, v in rows])


def cost_of_sending():
    code = "SI.RMT.COST.IB.ZS"
    rows = compare(code)
    y = rows[0][1]
    if any(r[1] != y for r in rows):
        fail("sending card: the countries' latest years differ")
    hi, lo = rows[0], rows[-1]
    if [n for n, _, x in rows if x < 3] != [lo[0]]:
        fail("sending card: more or fewer countries are under 3%")
    return dict(
        id="cost-of-sending-money", group="move", places="Afghanistan|Bangladesh|India|Sri Lanka|Nepal|Pakistan", pal="green",
        art=P.snipped([(n, x) for n, _, x in rows], 200), kick="Migration", big=f"${2 * hi[2]:.0f}",
        say=f"is what it costs on average to send $200 home to {hi[0]}. To {lo[0]} it costs ${2 * lo[2]:.0f}.",
        title="What it costs to send $200 home",
        tags=["remittances", "money transfer", "fees", "migration", "South Asia"],
        topic=f"Sending money home, {y}",
        headline=f"Sending $200 home to {hi[0]} cost {pct(hi[2])} of it in {y}. To {lo[0]} it cost {pct(lo[2])}.",
        sub=f"The Sustainable Development Goals ask for less than 3%. Of these countries only {lo[0]} is there.",
        pair=[dict(label=f"To {hi[0]}", value=f"${2 * hi[2]:.2f}", unit="to send $200"), dict(label=f"To {lo[0]}", value=f"${2 * lo[2]:.2f}", unit="to send $200")],
        chart=dict(title=f"Cost of sending money, % of the amount sent, {y}", bars=[[n, round(x, 1)] for n, _, x in rows], highlight=[hi[0], lo[0]], axis=None, prefix="", suffix="%", decimals=1),
        note="The average covers banks, transfer companies and mobile services alike. A sender who compares them can usually pay less.",
        sources=[wb_source(code), dict(name="United Nations, Sustainable Development Goal 10, target 10.c", short="United Nations", detail="Less than 3 per cent by 2030", url="https://sdgs.un.org/goals/goal10")],
        page="/101-courses/development-finance.html", page_label="Development Finance 101", table_title="Countries with a figure",
        method=["The cost joins the fee and the loss on the exchange rate, for sending the equivalent of $200. It is the average over the services and sending countries the World Bank surveys.",
                "The dollar figures apply the percentage to $200. Bhutan and the Maldives have no figure in the series."],
        columns=["Country", "Cost, % of the amount", "Cost on $200"], rows=[[n, pct(x), f"${2 * x:.2f}"] for n, _, x in rows])


def maldives_tourists():
    t, c = DOCS["maldives_tourists"], DOCS["maldives_census"]
    y = str(t["year"])
    n, r = t["arrivals"][y], c["residents"]
    if c["maldivians"] + c["foreigners"] != r:
        fail("Maldives tourists card: the census parts do not add to the total")
    return dict(
        id="maldives-tourists", group="move", places="Maldives", pal="amber",
        art=P.suitcases(n / r), kick="Migration", big=f"{n / r:.1f} visitors",
        say=f"came to the Maldives in {y} for every person who lives there.",
        title="Tourists and residents in the Maldives",
        tags=["tourism", "Maldives", "population", "small islands"],
        topic=f"Tourism, {y}",
        headline=f"{n:,} tourists visited the Maldives in {y}. The census of {c['year']} counted {r:,} residents.",
        sub=f"In 2021 there were {t['arrivals']['2021']:,} tourists. {c['foreigners']:,} of the residents are foreigners.",
        pair=[dict(label=f"Tourists, {y}", value=f"{n / 1e6:.2f}m", unit="arrivals"), dict(label=f"Residents, {c['year']}", value=f"{r / 1e6:.2f}m", unit="census count")],
        chart=dict(title="Tourist arrivals in the Maldives, thousand", bars=[[k, round(v / 1000)] for k, v in t["arrivals"].items()], highlight=[y], axis=None, prefix="", suffix="", decimals=0),
        note="A tourist stays for some days and a resident for the year, so far fewer than four tourists for each resident are on the islands on a given day.",
        sources=[doc_source("maldives_tourists"), doc_source("maldives_census")], page="/101-courses/dev-economics.html", page_label="Development Economics 101", table_title="Arrivals by year",
        method=[f"The arrivals of {y} are divided by the residents counted in the census of {c['year']}, the last one held.",
                "A person who visits twice is counted twice."],
        columns=["Year", "Tourist arrivals"], rows=[[k, f"{v:,}"] for k, v in t["arrivals"].items()])


def maldives_seats():
    rows = read_csv(DATA / "maldives-seats.csv")
    r = rows[-1]
    w, n = int(r["women"]), int(r["members"])
    code = "SG.GEN.PARL.ZS"
    ORIGIN[code] = "Inter-Parliamentary Union"
    comp = compare(code)
    y = r["from"][:4]
    return dict(
        id="maldives-women-parliament", group="decide", places="Maldives", pal="navy",
        art=P.chamber(n, w), kick="Government", big=f"{w} of {n}",
        say=f"members elected to the parliament of the Maldives in {y} are women.",
        title="Women in the parliament of the Maldives",
        tags=["women in parliament", "Maldives", "elections", "political representation"],
        topic=f"Parliament, {y}",
        headline=f"{w} of the {n} members elected to the Maldives' parliament in {y} are women, {pct(100 * w / n)}.",
        sub=f"In Nepal women held {pct(last(wb(code, 'NPL'))[1], 0)} of seats in {last(wb(code, 'NPL'))[0]}, and in India {pct(last(wb(code, 'IND'))[1], 0)} in {last(wb(code, 'IND'))[0]}.",
        pair=[dict(label="Women", value=str(w), unit="members"), dict(label="Men", value=str(n - w), unit="members")],
        chart=dict(title="Seats held by women in the lower or only house, %, latest year", bars=[[f"{c}, {yr}", round(x, 1)] for c, yr, x in comp],
                   highlight=[f"Maldives, {[q[1] for q in comp if q[0] == 'Maldives'][0]}"], axis=None, prefix="", suffix="%", decimals=1),
        note=f"In the parliament elected in {rows[-2]['from'][:4]}, {rows[-2]['women']} of {rows[-2]['members']} members were women.",
        sources=[dict(name="Inter-Parliamentary Union, Parline database, People's Majlis of the Maldives", short="Inter-Parliamentary Union", detail="Women and members at the start of the term, read 25 December 2026",
                      url="https://data.ipu.org/parliament/MV/MV-LC01/"), wb_source(code)],
        page="/101-courses/governance-accountability.html", page_label="Governance & Accountability 101", table_title="Eight countries",
        method=["The count is of members at the start of the term. Deaths, resignations and by-elections since then are not included.",
                "The figures for other countries are for the lower house, or the only house where there is one. Afghanistan's last figure is from before its parliament was dissolved in 2021."],
        columns=["Country", "Year", "Seats held by women"], rows=[[c, yr, pct(x)] for c, yr, x in comp])


CARDS = [
    bangladesh_care, renewables_built, nepal_remittances, private_caesareans, afghan_girls, pakistan_floods, lanka_interest, undertrials_caste,
    maldives_seats, bangladesh_heat, women_online, cost_of_sending, neet_women, nepal_stunting, csr_need, afghan_mothers, womens_work,
    pakistan_out_of_school, bhutan_forest, parliament_committees, lanka_prices, rohingya, days_of_work, bangladesh_air, exterior_1931,
    maldives_life, pakistan_accounts, bangladesh_learning, travel_by_sex, reserves_1991, nepal_permits, femicide_regions, pakistan_water,
    districts_count, lanka_university, bhutan_debt, afghan_health_costs, maldives_tourists, nature_index, nepal_water, csr_growth,
    bangladesh_marriage, obc_dates]
