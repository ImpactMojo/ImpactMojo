#!/usr/bin/env python3
"""Independent reference for the Noncompliance and LATE Studio.

    python3 scripts/late-lab-reference.py          # prints scenarios and exact expected values as JSON

The Studio's calculation core (Labs/noncompliance-late-lab.html, between the
LATE-CORE markers) is written in closed form. This script computes the same
quantities a different way: it lists every (arm, response type) cell of the
population with its weight and adds them up, in exact fractions with no
rounding. scripts/test-late-lab.mjs runs this script and compares the page's
code against it, so a formula typed wrongly in one place fails.

Setup. Each person is one of four types by what they do without and with the
offer: always-taker (takes it either way), complier (takes it only if
offered), never-taker (takes it neither way), defier (takes it only if not
offered). Z is the offer, D is take-up, Y is the outcome.
"""
import json
from fractions import Fraction as F

TAKES = {"at": lambda z: 1, "co": lambda z: z, "nt": lambda z: 0, "de": lambda z: 1 - z}
KEYS = ["at", "co", "nt", "de"]


def population(S, m0, tau, p, gamma=F(0), delta=F(0)):
    """Outcome = m0[type] + tau[type] * D + (gamma + delta) * Z, averaged over arms and types."""
    rows = []
    for z in (0, 1):
        wz = p if z == 1 else 1 - p
        for k in KEYS:
            d = TAKES[k](z)
            rows.append((wz * S[k], z, d, m0[k] + tau[k] * d + (gamma + delta) * z))

    def mean(pred, f):
        den = sum(w for w, z, d, y in rows if pred(z, d))
        return sum(w * f(d, y) for w, z, d, y in rows if pred(z, d)) / den

    fs = mean(lambda z, d: z == 1, lambda d, y: d) - mean(lambda z, d: z == 0, lambda d, y: d)
    itt = mean(lambda z, d: z == 1, lambda d, y: y) - mean(lambda z, d: z == 0, lambda d, y: y)
    as_treated = mean(lambda z, d: d == 1, lambda d, y: y) - mean(lambda z, d: d == 0, lambda d, y: y)
    per_protocol = (mean(lambda z, d: z == 1 and d == 1, lambda d, y: y)
                    - mean(lambda z, d: z == 0 and d == 0, lambda d, y: y))
    return {
        "firstStage": fs, "itt": itt, "wald": itt / fs, "late": tau["co"],
        "ate": sum(S[k] * tau[k] for k in KEYS), "asTreated": as_treated, "perProtocol": per_protocol,
        "biasDefiers": S["de"] * (tau["co"] - tau["de"]) / fs,
        "biasIndependence": gamma / fs, "biasExclusion": delta / fs,
    }


def cells(S, q0, q1):
    """P(Y=y, D=d | Z=z) for a binary outcome; q0[k], q1[k] = P(Y=1) untreated, treated."""
    out = {}
    for z in (0, 1):
        for d in (0, 1):
            for y in (0, 1):
                s = F(0)
                for k in KEYS:
                    if TAKES[k](z) == d:
                        q = q1[k] if d == 1 else q0[k]
                        s += S[k] * (q if y == 1 else 1 - q)
                out[(y, d, z)] = s
    return out


def world(S, q0, q1):
    c = cells(S, q0, q1)
    d1 = c[(0, 1, 1)] + c[(1, 1, 1)]
    d0 = c[(0, 1, 0)] + c[(1, 1, 0)]
    y1 = c[(1, 0, 1)] + c[(1, 1, 1)]
    y0 = c[(1, 0, 0)] + c[(1, 1, 0)]
    return {
        "cells": {"z%dd%dy%d" % (z, d, y): c[(y, d, z)] for z in (0, 1) for d in (0, 1) for y in (0, 1)},
        "firstStage": d1 - d0, "itt": y1 - y0, "wald": (y1 - y0) / (d1 - d0),
        "late": q1["co"] - q0["co"],
        "ineq": [c[(1, 1, 1)] - c[(1, 1, 0)], c[(0, 1, 1)] - c[(0, 1, 0)],
                 c[(1, 0, 0)] - c[(1, 0, 1)], c[(0, 0, 0)] - c[(0, 0, 1)]],
    }


def sh(at, co, nt, de):
    return {"at": F(at, 100), "co": F(co, 100), "nt": F(nt, 100), "de": F(de, 100)}


def vals(at, co, nt, de):
    return {"at": F(at), "co": F(co), "nt": F(nt), "de": F(de)}


# The Studio's default population: a hypothetical remedial-learning lottery, outcome a 0 to 100 score.
M0 = vals(55, 45, 35, 45)
TAU = vals(4, 12, 2, 6)
POPS = [
    ("S1 monotone, all assumptions hold", sh(20, 40, 40, 0), M0, TAU, F(1, 2), F(0), F(0)),
    ("S2 defiers", sh(15, 40, 35, 10), M0, TAU, F(1, 2), F(0), F(0)),
    ("S3 baseline gap and direct effect", sh(20, 40, 40, 0), M0, TAU, F(1, 2), F(3), F(2)),
    ("S4 one-sided noncompliance", sh(0, 50, 50, 0), M0, TAU, F(3, 10), F(0), F(0)),
    ("S5 defiers, gap and direct effect", sh(15, 40, 35, 10), M0, TAU, F(2, 5), F(3), F(2)),
]
# Binary outcome worlds. A and B produce identical data; C breaks an inequality.
WORLDS = [
    ("A assumptions hold", sh(25, 35, 40, 0), {"at": F(50, 100), "co": F(30, 100), "nt": F(20, 100), "de": F(0)},
     {"at": F(70, 100), "co": F(60, 100), "nt": F(20, 100), "de": F(0)}),
    ("B same data, defiers", sh(10, 50, 25, 15), {"at": F(50, 100), "co": F(27, 100), "nt": F(20, 100), "de": F(20, 100)},
     {"at": F(40, 100), "co": F(69, 100), "nt": F(20, 100), "de": F(90, 100)}),
    ("C inequality fails", sh(30, 30, 25, 15), {"at": F(50, 100), "co": F(15, 100), "nt": F(20, 100), "de": F(20, 100)},
     {"at": F(60, 100), "co": F(20, 100), "nt": F(20, 100), "de": F(80, 100)}),
]


def fl(x):
    if isinstance(x, dict):
        return {k: fl(v) for k, v in x.items()}
    if isinstance(x, (list, tuple)):
        return [fl(v) for v in x]
    return float(x)


def main():
    out = {"populations": [], "worlds": []}
    for name, S, m0, tau, p, g, d in POPS:
        out["populations"].append({
            "name": name, "S": fl(S), "m0": fl(m0), "tau": fl(tau), "p": float(p),
            "gamma": float(g), "delta": float(d), "expected": fl(population(S, m0, tau, p, g, d)),
        })
    for name, S, q0, q1 in WORLDS:
        out["worlds"].append({"name": name, "S": fl(S), "q0": fl(q0), "q1": fl(q1), "expected": fl(world(S, q0, q1))})
    print(json.dumps(out, indent=1))


if __name__ == "__main__":
    main()
