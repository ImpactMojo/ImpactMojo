#!/usr/bin/env python3
"""Fetch the public series behind the South Asia figures in By the numbers.

    python3 scripts/by-the-numbers/fetch.py     # needs a network; CI never runs it

Writes, in data/by-the-numbers/:
    south-asia.json        World Bank indicators for the eight countries, every year published
    heat-days.csv          days a year with a heat index above 35 C, ERA5, 1950 to 2024
    rohingya.csv           refugees from Myanmar in Bangladesh, UNHCR
    out-of-school.csv      children and rates out of school, UNESCO Institute for Statistics
    dhs-south-asia.csv     stunting and child marriage, DHS Program
    maldives-seats.csv     women and seats in the People's Majlis, Inter-Parliamentary Union

Figures read from a document (a page or a table that no service returns) are in
documents.json, which is edited by hand and quotes the words each one came from.
build.py reads only these files, so a card never depends on a service being up.
After running this, run build.py and render.mjs and read what changed.
"""
import csv
import datetime
import json
import sys
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

OUT = Path(__file__).resolve().parents[2] / "data" / "by-the-numbers"
COUNTRIES = "AFG;BGD;BTN;IND;MDV;NPL;PAK;LKA"
WB = """BX.TRF.PWKR.DT.GD.ZS BX.TRF.PWKR.CD.DT SL.TLF.CACT.FE.ZS SL.TLF.CACT.MA.ZS SH.MMR.RISK SH.STA.MMRT
FP.CPI.TOTL.ZG GC.XPN.INTP.RV.ZS AG.LND.FRST.ZS SP.DYN.LE00.IN ER.H2O.INTR.PC SE.LPV.PRIM SH.XPD.OOPC.CH.ZS
FX.OWN.TOTL.FE.ZS FX.OWN.TOTL.MA.ZS EN.ATM.PM25.MC.M3 SE.ENR.TERT.FM.ZS SI.RMT.COST.IB.ZS SP.POP.TOTL
DT.DOD.DECT.GN.ZS SH.H2O.SMDW.ZS SG.GEN.PARL.ZS""".split()
TODAY = datetime.date.today().isoformat()


def get(url):
    last = None
    for _ in range(3):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "curl/8.5.0"}), timeout=60) as r:
                return json.load(r)
        except Exception as e:  # a service that drops one request usually answers the next
            last = e
    raise SystemExit(f"FAIL - {url}: {last}")


def write_csv(name, head, rows):
    with open(OUT / name, "w", encoding="utf-8", newline="") as f:
        w = csv.writer(f, lineterminator="\n")
        w.writerow(head)
        w.writerows(rows)
    print(name, len(rows))


def world_bank():
    def one(code):
        meta, rows = get(f"https://api.worldbank.org/v2/country/{COUNTRIES}/indicator/{code}?format=json&per_page=2000")
        about = get(f"https://api.worldbank.org/v2/indicator/{code}?format=json")[1][0]
        if meta["pages"] != 1:
            raise SystemExit(f"FAIL - {code} came back in {meta['pages']} pages")
        values = {}
        for r in rows:
            if r["value"] is not None:
                values.setdefault(r["countryiso3code"], {})[r["date"]] = round(r["value"], 4)
        return code, dict(name=rows[0]["indicator"]["value"], source=about["sourceOrganization"].split(", uri:")[0],
                          last_updated=meta["lastupdated"], values={k: dict(sorted(v.items())) for k, v in sorted(values.items())})
    with ThreadPoolExecutor(6) as p:
        data = dict(p.map(one, WB))
    (OUT / "south-asia.json").write_text(json.dumps(
        dict(source="World Bank, World Development Indicators, api.worldbank.org/v2", retrieved=TODAY, indicators=data),
        ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    print("south-asia.json", len(data))


def heat():
    iso = COUNTRIES.replace(";", ",")
    d = get("https://cckpapi.worldbank.org/api/v1/era5-x0.25_timeseries_hi35_timeseries_annual_1950-2024_mean_"
            f"historical_era5_x0.25_mean/{iso}?_format=json")["data"]
    d = d.get("hi35", d)
    write_csv("heat-days.csv", ["country", "year", "days_heat_index_above_35c"],
              [[c, y[:4], v] for c in sorted(d) for y, v in sorted(d[c].items())])


def rohingya():
    items = get("https://api.unhcr.org/population/v1/population/?limit=500&yearFrom=2010&yearTo=2026&coo=MYA&coa=BGD")["items"]
    write_csv("rohingya.csv", ["year", "refugees_from_myanmar_in_bangladesh"], [[r["year"], int(r["refugees"])] for r in items])


def out_of_school():
    q = "&".join(["indicator=OFST.1T3.CP", "indicator=OFST.1T3.F.CP", "indicator=ROFST.1T3.CP"]
                 + [f"geoUnit={c}" for c in COUNTRIES.split(";")] + ["start=2017"])
    rec = get("https://api.uis.unesco.org/api/public/data/indicators?" + q)["records"]
    write_csv("out-of-school.csv", ["country", "year", "indicator", "value"],
              sorted([r["geoUnit"], r["year"], r["indicatorId"], round(r["value"], 2)] for r in rec))


def dhs():
    rows = []
    for ind, extra in (("CN_NUTS_C_HA2", ""), ("MA_MBAY_W_B18", ""), ("MA_MBAY_W_B18", "&breakdown=background")):
        d = get(f"https://api.dhsprogram.com/rest/dhs/data?indicatorIds={ind}&countryIds=BD,NP,PK,IA,AF,MV&f=json&perpage=2000{extra}")["Data"]
        for r in d:
            cat = r["CharacteristicCategory"]
            if r["SurveyType"] == "DHS" and cat in ("Total", "Education", "Residence", "Wealth quintile"):
                rows.append([r["CountryName"], r["SurveyYearLabel"], ind, cat, r["CharacteristicLabel"], r["Value"]])
    rows = sorted({tuple(map(str, r)) for r in rows})
    write_csv("dhs-south-asia.csv", ["country", "survey", "indicator", "category", "group", "value"], rows)


def majlis():
    d = get("https://api.data.ipu.org/v1/chambers/MV-LC01")
    found = {}

    def walk(o):
        if isinstance(o, dict):
            for k, v in o.items():
                if k in ("current_women_number", "current_members_number") and k not in found:
                    found[k] = v
                walk(v)
        elif isinstance(o, list):
            for v in o:
                walk(v)
    walk(d)
    rows = {}
    for k, col in (("current_women_number", 0), ("current_members_number", 1)):
        for r in found[k]:
            if r["value"] and r["date_from"]:
                rows.setdefault(r["date_from"], [None, None])[col] = int(r["value"])
    write_csv("maldives-seats.csv", ["from", "women", "members"], [[k, *v] for k, v in sorted(rows.items()) if None not in v])


if __name__ == "__main__":
    steps = dict(world_bank=world_bank, heat=heat, rohingya=rohingya, out_of_school=out_of_school, dhs=dhs, majlis=majlis)
    for name in sys.argv[1:] or steps:  # name one or more to fetch only those
        steps[name]()
