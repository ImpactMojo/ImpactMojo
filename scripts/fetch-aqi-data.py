#!/usr/bin/env python3
"""Snapshot the CPCB station feed into data/aqi-india.json.

    python3 scripts/fetch-aqi-data.py               # fetch CPCB's feed directly
    python3 scripts/fetch-aqi-data.py --feed FILE   # read a saved copy of the feed

The Central Pollution Control Board publishes one XML file holding every
station, rewritten each hour: https://airquality.cpcb.gov.in/caaqms/rss_feed
The page ships a snapshot rather than calling it in the browser, because a
visitor cannot act on a failed fetch. The page states the reading time.

CPCB resets connections from outside India. Save the feed through an address
in India and pass it with --feed; that is how the 24 December 2026 copy was
made (Firecrawl, rawHtml, location IN).

What the numbers are. Min, Max and Avg are AQI SUB-INDICES, scores from 0 to
500, and they cover the previous 24 hours (8 for CO and ozone). They are not
concentrations. main() proves it on every run: a station's published Air
Quality Index must equal its highest Avg, which is CPCB's own definition of the
index. Until 24 December 2026 the page labelled them as micrograms (#1465).

Until that date this read data.gov.in's hourly copy of the same feed. Its
shared demo key returns ten rows a request, so 3,900 rows took longer than the
hour the readings last, and it refused most requests.
"""
import json
import subprocess
import sys
import time
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "data" / "aqi-india.json"
FEED = "https://airquality.cpcb.gov.in/caaqms/rss_feed"


def read_feed(args):
    if args[:1] == ["--feed"]:
        return Path(args[1]).read_bytes()
    return subprocess.run(["curl", "-sSf", "--max-time", "90", FEED],
                          capture_output=True, check=True).stdout


def main():
    root = ET.fromstring(read_feed(sys.argv[1:]))
    rows, checked = [], 0
    for state in root.iter("State"):
        for city in state.iter("City"):
            for st in city.iter("Station"):
                base = {"state": state.get("id"), "city": city.get("id"), "station": st.get("id"),
                        "last_update": st.get("lastupdate"),
                        "latitude": st.get("latitude"), "longitude": st.get("longitude")}
                avgs = []
                for p in st.iter("Pollutant_Index"):
                    rows.append(dict(base, pollutant_id=p.get("id"), min_value=p.get("Min"),
                                     max_value=p.get("Max"), avg_value=p.get("Avg")))
                    if (p.get("Avg") or "").isdigit():
                        avgs.append(int(p.get("Avg")))
                a = st.find("Air_Quality_Index")
                value = (a.get("Value") or "NA") if a is not None else "NA"
                rows.append(dict(base, pollutant_id="AQI", min_value="NA", max_value="NA", avg_value=value))
                if value.isdigit():
                    if int(value) != max(avgs, default=None):
                        raise SystemExit("FAIL - %s: index %s is not its highest sub-index %s. The feed may have "
                                         "changed what it reports; do not publish." % (st.get("id"), value, avgs))
                    checked += 1
    stations = {r["station"] for r in rows}
    if len(stations) < 400 or checked < 300:
        raise SystemExit("FAIL - only %d stations, %d with an index; the feed looks truncated" % (len(stations), checked))

    # Census 2011 population does not change, so it is carried over.
    population = json.loads(OUT.read_text(encoding="utf-8"))["series"]["population"]
    out = {
        "_source": ("Central Pollution Control Board station feed (airquality.cpcb.gov.in); population from the "
                    "Office of the Registrar General of India, Census 2011, via data.gov.in"),
        "_licence": ("Government Open Data Licence - India for the population table and for the copy of the station "
                     "feed on data.gov.in"),
        "_note": ("AQI sub-indices (0 to 500), not concentrations. One hourly issue of the feed. "
                  "Refresh with scripts/fetch-aqi-data.py."),
        "_fetched": time.strftime("%Y-%m-%d"),
        "series": {"readings": {"resource_id": FEED, "title": "CPCB continuous monitoring stations, hourly feed",
                                "rows": rows},
                   "population": population},
    }
    OUT.write_text(json.dumps(out, ensure_ascii=False), encoding="utf-8")
    print("wrote %s: %d stations, index equals the highest sub-index at all %d stations that have one"
          % (OUT.relative_to(ROOT), len(stations), checked))
    return 0


if __name__ == "__main__":
    sys.exit(main())
