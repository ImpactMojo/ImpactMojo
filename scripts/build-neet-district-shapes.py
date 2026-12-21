#!/usr/bin/env python3
"""District outlines for the map in neet.html.

    python3 scripts/build-neet-district-shapes.py --extract DIR   # DIR holds one <state>.geojson per state
    python3 scripts/build-neet-district-shapes.py --check         # CI: the shapes file agrees with the district data

DIR is a copy of the state files in github.com/udit-001/india-maps-data (geojson/states/, commit 2884453),
fetched from the jsDelivr CDN. The repository carries no licence file, so the outlines are
used only to draw this map and the source is credited on the page. Each outline is matched to a
district of data/neet-districts-india.json by state and spelling-insensitive name, with the renames
in ALIAS. A district that has no outline, and a stratum made of several districts, are drawn grey.
An outline is used for at most one district, and --check fails if the shapes file names a
district that is not in the data or whose name no longer matches.
"""
import glob
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data" / "neet-districts-india.json"
OUT = ROOT / "data" / "neet-district-shapes.json"
TOL = 0.012       # degrees, about 1.3 km
W = 1000.0

# survey name -> outline name, only where the district is the same one under another spelling
ALIAS = {
    "Andhra Pradesh": {"Y.S.R. (Cuddapah)": "YSR", "Tirupathi": "Tirupati", "Sri Satya Sai": "Sri Sathya Sai"},
    "Bihar": {"Pashchim Champaran": "West Champaran", "Purba Champaran": "East Champaran"},
    "Gujarat": {"Kachchh": "Kutch", "Mahesana": "Mehsana", "Panch Mahals": "Panchmahal"},
    "Haryana": {"Nuh (Mewat)": "Nuh"},
    "Jharkhand": {"Purbi Singhbhum": "East Singhbhum", "Pashchimi Singhbhum": "West Singhbhum"},
    "Karnataka": {"Bijapur": "Vijayapura"},
    "Madhya Pradesh": {"Narmadapuram": "Hoshangabad"},
    "Maharashtra": {"Chhatrapati Sambhajinagar": "Aurangabad", "Mumbai Suburban": "Mumbai"},
    "Odisha": {"Baleshwar": "Balasore", "Jagatsinghapur": "Jagatsinghpur", "Jajapur": "Jajpur", "Anugul": "Angul"},
    "Rajasthan": {"Sri Ganganagar": "Ganganagar"},
    "Tamil Nadu": {"The Nilgiris": "Nilgiris", "Thoothukudi": "Thoothukkudi", "Kanniyakumari": "Kanyakumari"},
    "Uttar Pradesh": {"Kheri": "Lakhimpur Kheri"},
    "West Bengal": {"North Twenty Four Parganas": "North 24 Parganas", "South Twenty Four Parganas": "South 24 Parganas"},
    "Jammu & Kashmir": {"Bandipore": "Bandipora", "Shopian": "Shopiyan", "Poonch": "Punch"},
}


def norm(s):
    return re.sub(r"[^a-z0-9]", "", s.lower().replace("&", "and"))


def ring(coords, lat0):
    # equirectangular, x east, y south, scaled so the whole country is W wide
    return [((x - 68.0) * W / 29.5, (37.5 - y) * W / 29.5) for x, y in coords]


def path_for(geom, simplify):
    from shapely.geometry import shape
    g = shape(geom).simplify(simplify, preserve_topology=True)
    polys = [g] if g.geom_type == "Polygon" else list(g.geoms)
    out = []
    for p in polys:
        if p.is_empty or p.area < 1e-4:
            continue
        for r in [p.exterior] + list(p.interiors):
            pts = ring(list(r.coords), 22)
            out.append("M" + "L".join("%.1f %.1f" % pt for pt in pts) + "Z")
    return "".join(out)


def match(d, geo):
    """Return {district index: outline name}; geo is {state norm: {name norm: name}}."""
    S = d["states"]; used = {}; m = {}
    for i, r in enumerate(d["districts"]):
        if r.get("m"):
            continue
        st = S[r["s"]]
        want = ALIAS.get(st, {}).get(r["n"], r["n"])
        have = geo.get(norm(st), {})
        if norm(want) in have:
            key = (norm(st), norm(want))
            if key in used:
                raise SystemExit("outline used twice: %s %s (%s and %s)" % (st, want, used[key], r["n"]))
            used[key] = r["n"]; m[i] = have[norm(want)]
    return m


def extract(folder):
    d = json.load(open(DATA)); geo = {}; feats = {}
    for f in sorted(glob.glob(str(Path(folder) / "*.geojson"))):
        for ft in json.load(open(f))["features"]:
            p = ft["properties"]; st = norm(p["st_nm"])
            geo.setdefault(st, {})[norm(p["district"])] = p["district"]
            feats[(st, p["district"])] = ft["geometry"]
    m = match(d, geo)
    S = d["states"]; shapes = []; bbox = {}
    for i, name in sorted(m.items()):
        st = S[d["districts"][i]["s"]]
        p = path_for(feats[(norm(st), name)], TOL)
        shapes.append({"i": i, "n": name, "p": p})
    n_ok = sum(1 for r in d["districts"] if not r.get("m"))
    out = {"_source": {"title": "India maps data, state files with district boundaries", "repository": "https://github.com/udit-001/india-maps-data",
                       "commit": "2884453", "note": "Outlines simplified to about 1.3 km. Matched to the survey districts by state and name."},
           "matched": len(shapes), "single_district_strata": n_ok, "shapes": shapes}
    OUT.write_text(json.dumps(out, separators=(",", ":"), ensure_ascii=False))
    print("wrote %s: %d outlines for %d single-district strata (%d bytes)" % (OUT.name, len(shapes), n_ok, OUT.stat().st_size))


def check():
    d = json.load(open(DATA)); o = json.load(open(OUT)); S = d["states"]; seen = set(); bad = []
    for s in o["shapes"]:
        i = s["i"]
        if i in seen:
            bad.append("index %d twice" % i)
        seen.add(i)
        if not (0 <= i < len(d["districts"])):
            bad.append("index %d out of range" % i); continue
        r = d["districts"][i]
        if r.get("m"):
            bad.append("%s is a merged stratum and has an outline" % r["n"])
        want = ALIAS.get(S[r["s"]], {}).get(r["n"], r["n"])
        if norm(want) != norm(s["n"]):
            bad.append("%s, %s: outline is named %s" % (S[r["s"]], r["n"], s["n"]))
        if not s["p"].startswith("M"):
            bad.append("%s: empty outline" % r["n"])
    n_ok = sum(1 for r in d["districts"] if not r.get("m"))
    if o["matched"] != len(o["shapes"]) or o["single_district_strata"] != n_ok:
        bad.append("counts: %d outlines recorded %d, %d strata recorded %d" % (len(o["shapes"]), o["matched"], n_ok, o["single_district_strata"]))
    if bad:
        print("FAIL"); [print("  " + b) for b in bad]; sys.exit(1)
    print("PASS - %d outlines, each a distinct single-district stratum of the district data (%d such strata)" % (len(o["shapes"]), n_ok))


if __name__ == "__main__":
    a = sys.argv[1:]
    if a[:1] == ["--extract"] and len(a) == 2:
        extract(a[1])
    elif a == ["--check"]:
        check()
    else:
        sys.exit(__doc__)
