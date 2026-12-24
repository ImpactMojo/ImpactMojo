#!/usr/bin/env python3
"""Reference values for scripts/test-fieldwork-planner.mjs.

Works the same plans out a different way from the page: it walks the calendar one
real date at a time, books every person-day as it happens and adds the rupees up in
exact fractions. The page uses spans and products. Also holds the weekday the DoPT
order for 2027 prints beside each holiday, so a mistyped date fails.
"""
import json
from datetime import date, timedelta
from fractions import Fraction as F
from math import ceil

ONE = timedelta(days=1)
# From the "Day" column of DoPT's holidays for 2027, Annexures I and II.
WEEKDAYS = {
    "2027-01-14": "Thursday", "2027-01-15": "Friday", "2027-01-26": "Tuesday", "2027-02-11": "Thursday",
    "2027-03-06": "Saturday", "2027-03-10": "Wednesday", "2027-03-23": "Tuesday", "2027-03-26": "Friday",
    "2027-04-07": "Wednesday", "2027-04-14": "Wednesday", "2027-04-15": "Thursday", "2027-04-19": "Monday",
    "2027-05-17": "Monday", "2027-05-20": "Thursday", "2027-06-16": "Wednesday", "2027-07-05": "Monday",
    "2027-08-15": "Sunday", "2027-08-17": "Tuesday", "2027-08-25": "Wednesday", "2027-09-04": "Saturday",
    "2027-09-12": "Sunday", "2027-10-02": "Saturday", "2027-10-06": "Wednesday", "2027-10-07": "Thursday",
    "2027-10-08": "Friday", "2027-10-09": "Saturday", "2027-10-18": "Monday", "2027-10-28": "Thursday",
    "2027-10-29": "Friday", "2027-10-30": "Saturday", "2027-10-31": "Sunday", "2027-11-04": "Thursday",
    "2027-11-14": "Sunday", "2027-12-25": "Saturday",
}
BASE = dict(n=1200, sites=60, q="4", listDays="0.5", moveDays="0.5", teams=3, perTeam=4, buffer=10, spare=15,
            prepWeeks=8, trainDays=6, pilotDays=2, fixDays=5, cleanWeeks=4, week=6, start="2027-01-04", blocked=[],
            pay=21000, supPct=10, da=400, lodging=None, vehicle=None, venue=None, device=None, incentive=None,
            backPct=10, backCost=None, coord=None, lump=None, overhead=0, contingency=0, tax=0, wet=["06-16", "10-08"])
FULL = dict(lodging=350, vehicle=2600, venue=450, device=9000, incentive=50, backCost=90, coord=60000, lump=150000,
            overhead=8, contingency=5, tax=18)
CASES = {
    "defaults": {},
    "festivals": dict(blocked=["2027-03-09", "2027-03-10", "2027-03-11", "2027-03-23", "2027-04-15", "2027-05-17"]),
    "full budget": FULL,
    "five day week in the monsoon": dict(FULL, week=5, start="2027-05-03", teams=7, sites=65, n=1310, q="3.5", buffer=17),
    "every day, no pilot": dict(FULL, week=7, pilotDays=0, fixDays=0, start="2027-08-20", wet=["06-04", "12-31"]),
    "no training or preparation": dict(prepWeeks=0, trainDays=0, pilotDays=3, fixDays=2, start="2027-12-20", spare=0),
    "one team, one site each day": dict(teams=1, perTeam=1, sites=10, n=95, q="6", listDays="0", moveDays="0", buffer=0),
}


def run(c):
    q, listing, moving = F(c["q"]), F(c["listDays"]), F(c["moveDays"])
    # The slowest team: visit its sites one by one and add up half days.
    mine = [k for k in range(c["sites"]) if k % c["teams"] == 0]
    need, used = F(c["n"], c["sites"]), F(0)
    for _ in mine:
        done = F(0)
        while done < need:
            done += q * c["perTeam"] / 2
            used += F(1, 2)
        used += listing + moving
    base = ceil(used)
    field = ceil(F(base) * (100 + c["buffer"]) / 100)
    blocked = {date.fromisoformat(x) for x in c["blocked"]}

    def off(d):
        return d.weekday() == 6 if c["week"] == 6 else d.weekday() >= 5 if c["week"] == 5 else False

    d, phase = date.fromisoformat(c["start"]), {}
    begin = d
    for key, n, calendar in [("prep", c["prepWeeks"] * 7, True), ("train", c["trainDays"], False), ("pilot", c["pilotDays"], False),
                             ("fix", c["fixDays"], False), ("field", field, False), ("clean", c["cleanWeeks"] * 7, True)]:
        got = []
        while len(got) < n:
            if calendar or not (off(d) or d in blocked):
                got.append(d)
            d += ONE
        if got:
            phase[key] = got
    end = d - ONE
    f = phase["field"]
    interviewers, sups = c["teams"] * c["perTeam"], c["teams"]
    recruits = interviewers
    while recruits * 100 < interviewers * (100 + c["spare"]):
        recruits += 1
    month = F(365, 12)
    rate = {k: (None if c[k] is None else F(c[k])) for k in ("pay", "da", "lodging", "vehicle", "venue", "device", "incentive", "backCost", "coord", "lump")}
    out = dict.fromkeys(["pay", "sup", "da", "lodging", "vehicle", "venue", "device", "incentive", "back", "coord", "lump"], F(0))
    r = {k: (v or F(0)) for k, v in rate.items()}
    training = phase.get("train", [])
    pilot = phase.get("pilot", [])
    first = min(x[0] for k, x in phase.items() if k in ("train", "pilot", "fix", "field"))
    day = begin
    while day <= end:
        in_training = bool(training) and training[0] <= day <= training[-1]
        away = f[0] <= day <= f[-1] or (bool(pilot) and pilot[0] <= day <= pilot[-1])
        # Days between the pilot and fieldwork are at home only if there is a correction phase.
        if pilot and "fix" not in phase and pilot[0] <= day <= f[-1]:
            away = True
        if first <= day <= f[-1]:
            out["pay"] += interviewers * r["pay"] / month
            out["sup"] += sups * r["pay"] * (100 + c["supPct"]) / 100 / month
        if in_training:
            out["pay"] += (recruits - interviewers) * r["pay"] / month
            out["da"] += (recruits + sups) * r["da"]
        if in_training and day in training:
            out["venue"] += (recruits + sups) * r["venue"]
        if away:
            out["da"] += (interviewers + sups) * r["da"]
            out["lodging"] += (interviewers + sups) * r["lodging"]
        if day in pilot or day in f:
            out["vehicle"] += sups * r["vehicle"]
        out["coord"] += r["coord"] / month
        day += ONE
    out["device"] = (interviewers + sups) * r["device"]
    out["incentive"] = c["n"] * r["incentive"]
    out["back"] = ceil(F(c["n"] * c["backPct"], 100)) * r["backCost"]
    out["lump"] = r["lump"]
    total = sum(out.values())
    for pct in ("overhead", "contingency", "tax"):
        total += total * c[pct] / 100
    wet = sum(1 for x in f if c["wet"][0] <= x.isoformat()[5:] <= c["wet"][1])
    return dict(fieldDays=field, phases={k: [v[0].isoformat(), v[-1].isoformat()] for k, v in phase.items()}, wet=wet,
                lines={k: float(v) for k, v in out.items()}, total=float(total), per=float(total / c["n"]))


cases = []
for name, change in CASES.items():
    c = dict(BASE, **change)
    cases.append(dict(name=name, input=c, expected=run(c)))
print(json.dumps(dict(weekdays=WEEKDAYS, cases=cases)))
