#!/usr/bin/env python3
"""Draw every picture in the Visualization Cookbook by running its recipe.

    draw.py <folder holding output/*.csv from DevData Practice's generate.py>

Needs numpy, pandas, scipy, matplotlib, seaborn, pillow and fonttools with brotli,
at the versions DevData Practice pins, and that repository's default datasets
(python generate.py). Each recipe in data/viz-cookbook.json runs after the style in
style.txt, exactly as a reader copies it. Writes assets/images/cookbook/<id>.webp
and the size of each picture back into the data file. Run
scripts/build-viz-cookbook.py afterwards, and look at the pictures.
"""
import io
import json
import os
import pathlib
import sys
import warnings
from concurrent.futures import ProcessPoolExecutor

import matplotlib
matplotlib.use("Agg")
warnings.filterwarnings("ignore")

ROOT = pathlib.Path(__file__).resolve().parents[2]
DATA = ROOT / "data" / "viz-cookbook.json"
PICS = ROOT / "assets" / "images" / "cookbook"
STYLE = (pathlib.Path(__file__).parent / "style.txt").read_text(encoding="utf-8")
PRE = "import pandas as pd\nimport numpy as np\nimport seaborn as sns\nimport matplotlib.pyplot as plt\n\n"


def fonts():
    """Matplotlib cannot read the site's variable Inter, so cut the weights it needs
    into the working folder once."""
    from fontTools.ttLib import TTFont
    from fontTools.varLib.instancer import instantiateVariableFont
    from matplotlib import font_manager
    for w in (400, 600, 700):
        path = pathlib.Path(f"Inter-{w}.ttf")
        if not path.exists():
            f = TTFont(ROOT / "assets/fonts/inter-var.woff2")
            f.flavor = None
            f = instantiateVariableFont(f, {a.axisTag: w if a.axisTag == "wght" else a.defaultValue for a in f["fvar"].axes})
            for r in f["name"].names:
                if r.nameID in (1, 16):
                    r.string = "Inter"
            f["OS/2"].usWeightClass = w
            f.save(path)
        font_manager.fontManager.addfont(str(path))


def draw(r):
    import matplotlib.pyplot as plt
    from PIL import Image
    plt.close("all")
    plt.show = lambda *a, **k: None
    exec(PRE + STYLE + "\n" + r["code"], {})
    b = io.BytesIO()
    plt.gcf().savefig(b, dpi=170, bbox_inches="tight", pad_inches=.12, facecolor="white")
    im = Image.open(b).convert("RGB")
    im.save(PICS / (r["id"] + ".webp"), quality=84, method=6)
    return list(im.size)


def main():
    if len(sys.argv) != 2:
        raise SystemExit(__doc__)
    os.chdir(sys.argv[1])
    fonts()
    R = json.loads(DATA.read_text(encoding="utf-8"))
    with ProcessPoolExecutor() as pool:
        for r, size in zip(R, pool.map(draw, R)):
            r["size"] = size
    DATA.write_text(json.dumps(R, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"drew {len(R)} pictures")


if __name__ == "__main__":
    main()
