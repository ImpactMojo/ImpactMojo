"""The state sheet at the top of the Data Room, and the figures its lines quote.

Every value is read from the data file of the explorer it links to."""
import csv
import datetime
import json
import re

from .lib import ROOT, fail, load

# NITI Aayog, National Multidimensional Poverty Index: A Progress Review 2023,
# national headcount ratio for 2019-21. The state file holds states only.
MPI_INDIA = 14.96
# Small territories where a rooftop programme alone passes the estimate of potential.
NO_POTENTIAL = {"Chandigarh", "Delhi", "Lakshadweep", "Puducherry", "Dadra & Nagar Haveli & Daman & Diu"}


def key(n):
    k = re.sub(r"[^a-z]", "", n.lower().replace("&", "and").replace("nct of", "").replace("(ut)", ""))
    k = k.replace("puduchery", "puducherry").replace("keralam", "kerala")
    k = k.replace("andamanandnislands", "andamanandnicobarislands").replace("nicobarislandsislands", "nicobarislands")
    k = k.replace("dadraandnagarhavelianddamananddiu", "dnhdd").replace("dnhanddd", "dnhdd")
    return {"jandk": "jammuandkashmir", "tamilnad": "tamilnadu", "orissa": "odisha",
            "andamannicobar": "andamanandnicobarislands"}.get(k, k)


NAMES = load("data/neet-india.json")["states"]
KEYS = {key(s): s for s in NAMES}


def by_state(d):
    out = {}
    for k, v in d.items():
        name = KEYS.get(key(k))
        if name and v is not None:
            out[name] = v
    return out


def day(iso):
    d = datetime.date.fromisoformat(iso)
    return f"{d.day} {d.strftime('%b %Y')}"


def sheet():
    """One row per measure: id, label, unit, {state: value}, India, source, date, link, decimals."""
    rows = []

    def add(label, unit, vals, india, src, as_of, href, dec=1):
        if len(vals) < 25:
            fail(f"Data Room: only {len(vals)} states have a value for {label!r}")
        rows.append([label, unit, {k: round(v, dec + 1) for k, v in sorted(vals.items())}, india, src, as_of, href, dec])

    n = load("data/nfhs-state.json")
    places = [s[0] for s in n["S"]]
    names = [i[0] for i in n["I"]]

    def nfhs(start):
        i = next((i for i, x in enumerate(names) if x.startswith(start)), None)
        if i is None:
            fail(f"Data Room: NFHS no longer has an indicator that starts {start!r}")
        vals = {places[p]: n["V"][i][p][8] for p in range(1, len(places)) if n["V"][i][p][8] is not None}
        return by_state(vals), n["V"][i][0][8]

    for start, label in (
            ("Children under 5 years who are stunted", "Children under five too short for their age"),
            ("Women (age 15-49) with 10 or more years of schooling", "Women with ten or more years of schooling"),
            ("Women (age 15-49) who have ever used the internet", "Women who have ever used the internet"),
            ("Women (age 15-49 years) who worked in the last 12 months", "Women who worked in the last year and were paid in cash"),
            ("Ever-married women age 18-49 years who have ever", "Married women who have faced violence from a husband"),
            ("Births delivered by caesarean", "Births by caesarean section")):
        vals, india = nfhs(start)
        add(label, "%", vals, india, "National Family Health Survey 6", "2023-24", "/nfhs-state.html")

    neet = load("data/neet-india.json")
    add("Women aged 15 to 29 not in work, education or training", "%",
        by_state({k: v[1] for k, v in neet["rates"]["usual"]["Rural+Urban"]["Female"].items()}),
        neet["summary"]["broad"]["usual"]["15-29"]["Rural+Urban"]["Female"],
        "Periodic Labour Force Survey", "2025", "/neet.html")

    prisons = load("data/justice-india.json")
    held = day(f"{prisons['_year']}-12-31")
    types = prisons["series"]["types"]["rows"]
    name = lambda r: r["state_ut__col_2_"]
    total = "total__col_6_10__14_18___col_19_"
    share = lambda r: 100 * r["undertrials___total__col_10_"] / r[total]
    add("Prisoners still waiting for a verdict", "%",
        by_state({name(r): share(r) for r in types if r[total] and not name(r).startswith("Total")}),
        round(share(next(r for r in types if "All India" in name(r))), 1), "Prison Statistics India", held, "/justice.html")
    occ = prisons["series"]["occupancy"]["rows"]
    rate = "occupancy_rate_in_percentage____total"
    add("People held for every 100 prison places", "",
        by_state({r["state_ut"]: r[rate] for r in occ if not r["state_ut"].startswith("Total")}),
        next(r for r in occ if "All India" in r["state_ut"])[rate], "Prison Statistics India", held, "/justice.html", 0)

    with open(ROOT / "data/by-the-numbers/population-2022-10.csv", encoding="utf-8") as f:
        people = by_state({r["state"]: int(r["persons_1_oct_2022"]) for r in csv.DictReader(f)})
    csr = by_state({r["state_ut"].rstrip("*"): r["csr_expenditure_2022_23"]
                    for r in load("data/csr-india.json")["series"]["ls_state"]["rows"]})
    add("Company CSR money spent per resident", "₹", {k: v * 1e7 / people[k] for k, v in csr.items() if k in people},
        None, "Ministry of Corporate Affairs; official population projection", "2022-23", "/csr.html", 0)

    with open(ROOT / "data/by-the-numbers/niti-mpi-2023.csv", encoding="utf-8") as f:
        mpi = {r["state"]: float(r["headcount_2019_21"]) for r in csv.DictReader(f)}
    add("People in multidimensional poverty", "%", by_state(mpi), MPI_INDIA, "NITI Aayog, from NFHS-5", "2019-21", "/nfhs-state.html")

    air = load("data/aqi-india.json")
    stations = by_state({k: len(v) for k, v in air_stations(air).items()})
    add("Official air monitoring stations", "", {s: stations.get(s, 0) for s in NAMES}, None,
        "Central Pollution Control Board", day(air["_fetched"]), "/aqi.html", 0)

    en = load("data/energy-india.json")
    add("Renewable power built, as a share of what the state could generate", "%",
        by_state({r["name"]: 100 * r["re_installed_mw"] / r["re_potential_mw"] for r in en["states"]
                  if r["re_potential_mw"] and r["name"] not in NO_POTENTIAL}),
        round(100 * en["all_india"]["re_installed_mw"] / en["all_india"]["re_potential_mw"], 1),
        "Energy Statistics India", "31 Mar 2025", "/energy.html")
    return rows


def air_stations(air):
    out = {}
    for r in air["series"]["readings"]["rows"]:
        out.setdefault(r["state"].replace("_", " "), set()).add(r["station"])
    return out


WORDS = "no one two three four five six seven eight nine ten".split()


def figures():
    """The figures quoted in data/explorers.json, by the name used there."""
    neet = load("data/neet-india.json")["summary"]["broad"]["usual"]["15-29"]["Rural+Urban"]
    district = load("data/nfhs/nfhs6-districts.json")
    air = air_stations(load("data/aqi-india.json"))
    none = len(NAMES) - len(by_state(air))
    total = next(r for r in load("data/csr-india.json")["series"]["ls_state"]["rows"] if r["state_ut"] == "Total")
    last = max(k for k in total if k.startswith("csr_expenditure_"))
    lineage = load("data/districts-india.json")
    m = re.search(r"window\.LEAP_DATA=(\{.*?\});?\s*(?:</script>|\n)", (ROOT / "cities.html").read_text(encoding="utf-8"), re.S)
    if not m:
        fail("Data Room: cities.html no longer holds LEAP_DATA")
    prisons = load("data/justice-india.json")["series"]["types"]["rows"]
    row = next(r for r in prisons if "All India" in r["state_ut__col_2_"])
    waiting = row["undertrials___total__col_10_"] / row["total__col_6_10__14_18___col_19_"]
    if not .72 < waiting < .75:
        fail(f"Data Room: {waiting:.1%} of prisoners are undertrials, so 'nearly three in four' no longer holds")
    return {
        "neet_women": f"{neet['Female']:.1f}%", "neet_men": f"{neet['Male']:.1f}%",
        "nfhs_measures": len(district["catalog"]), "nfhs_districts": len(district["data"]),
        "nfhs_state_measures": len(load("data/nfhs-state.json")["I"]),
        "udise_districts": len(load("data/udise-base.json")["districts"]),
        "csr_total": f"{total[last]:,.0f}", "csr_year": f"{last[16:20]}-{last[21:]}",
        "districts_first": len(lineage["units"][0]), "districts_now": len(lineage["units"][-1]),
        "aqi_stations": sum(len(v) for v in air.values()), "aqi_none": WORDS[none] if none <= 10 else none,
        "cities": len(json.loads(m.group(1))["cities"]),
        "ipt_records": f"{len(load('data/ipt-india.json')['records']):,}",
        "datacentres": len(load("data/datacentres-india.json")["facilities"]),
    }
