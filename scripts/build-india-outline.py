#!/usr/bin/env python3
"""Write js/india-outline.js, the outline data-forms.js draws plants on.

    python3 scripts/build-india-outline.py GEOJSON

GEOJSON is DataMeet's state boundaries (CC BY 4.0) as kept in Women on Record
(data/geo/india.json). They follow India's official external boundary, with
Gilgit-Baltistan and Aksai Chin inside Ladakh. Do not swap in Natural Earth or
another world map: those draw the line of control as the border.

Points are snapped to a grid shared by every state, so two neighbours keep the
same border after the file is made smaller.
"""
import json
import math
import sys
from pathlib import Path

W = 700
K = math.cos(math.radians(23))


def rings(g):
    for poly in g["coordinates"] if g["type"] == "MultiPolygon" else [g["coordinates"]]:
        yield from poly


def main():
    feats = json.load(open(sys.argv[1], encoding="utf-8"))["features"]
    pts = [p for f in feats for r in rings(f["geometry"]) for p in r]
    x0, x1 = min(p[0] for p in pts) * K, max(p[0] for p in pts) * K
    y0, y1 = min(p[1] for p in pts), max(p[1] for p in pts)
    s = W / (x1 - x0)
    out = []
    for f in feats:
        for r in rings(f["geometry"]):
            line = []
            for lon, lat in ((p[0], p[1]) for p in r):
                q = [round((lon * K - x0) * s), round((y1 - lat) * s)]
                if not line or q != line[-1]:
                    line.append(q)
            if len(line) >= 4:
                out.append([v for q in line for v in q])
    data = {"w": W, "h": round((y1 - y0) * s), "k": K, "x0": x0, "y1": y1, "s": s, "rings": out}
    dest = Path(__file__).resolve().parent.parent / "js/india-outline.js"
    dest.write_text("/* India's states, from DataMeet (CC BY 4.0). Written by scripts/build-india-outline.py. */\n"
                    "window.IM_INDIA=" + json.dumps(data, separators=(",", ":")) + ";\n", encoding="utf-8")
    print(f"{len(feats)} places, {len(out)} rings, {dest.stat().st_size // 1024} KB, {W}x{data['h']}")


if __name__ == "__main__":
    main()
