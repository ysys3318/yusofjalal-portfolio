#!/usr/bin/env python3
"""Paint the scenery and write the pictures the site loads.

    python3 tools/worlds/build.py                 everything
    python3 tools/worlds/build.py makkah ledges   some of it
    python3 tools/worlds/build.py --look DIR ...  also drop 2x previews in DIR

Each place in scenes/ becomes:
    <id>.png        four 640 x 360 layers stacked: sky, clouds, land, near
    <id>-fx.png     same shape. r = water, g = flickering light, b = sway
    <id>-flat.png   everything merged. Shown first, and lights the 3D devices
Other files in scenes/ write <name>.png as painted. The street and the desk have a second layer below
the first, for the parts that move, and the street a list of its windows (x, y, width, height). Needs Pillow and a Mac (the painter runs in Safari's engine, jsc).
"""
import concurrent.futures
import json
import pathlib
import subprocess
import sys
import tempfile

from PIL import Image

HERE = pathlib.Path(__file__).resolve().parent
OUT = HERE.parent.parent / "site" / "worlds"
JSC = "/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc"


def slim(im):
    """Few colours, so store it with an index when they fit."""
    kinds = im.getcolors(256)
    if not kinds:
        return im
    if im.mode == "RGB":
        return im.quantize(len(kinds), dither=0)
    palette, index = [], {}
    for _, c in sorted(kinds, key=lambda k: k[1][3]):
        index[c] = len(palette)
        palette.append(c)
    out = Image.new("P", im.size)
    raw = im.tobytes()
    out.putdata([index[tuple(raw[i:i + 4])] for i in range(0, len(raw), 4)])
    out.putpalette([v for c in palette for v in c[:3]])
    out.info["transparency"] = bytes(c[3] for c in palette)
    return out


def write(im, path):
    small = slim(im)
    small.save(path, optimize=True, **({"transparency": small.info["transparency"]} if "transparency" in small.info else {}))


def paint(name, look=None):
    with tempfile.TemporaryDirectory() as tmp:
        run = subprocess.run([JSC, "--useConcurrentJIT=true", str(HERE / "kit.js"), str(HERE / "scenes" / f"{name}.js"), "--", tmp], capture_output=True, text=True)
        if run.returncode:
            raise SystemExit(f"{name}: {run.stderr or run.stdout}")
        notes, sizes = [], {}
        for line in run.stdout.splitlines():
            if line.startswith("{"):
                info = json.loads(line)
                if "file" in info:
                    (OUT / info["file"]).write_text(json.dumps(info["data"], separators=(",", ":")))
                else:
                    sizes[info["name"]] = info
            else:
                notes.append(line)
        for art in sorted(pathlib.Path(tmp).glob("*.art")):
            info = sizes[art.stem]
            w, h, n = info["w"], info["h"], info["layers"]
            im = Image.frombytes("RGBA", (w, h * n), art.read_bytes())
            flat = Image.new("RGBA", (w, h))
            for k in range(n):
                flat.alpha_composite(im.crop((0, k * h, w, (k + 1) * h)))
            write(im, OUT / f"{art.stem}.png")
            if n == 4:
                write(Image.frombytes("RGB", (w, h * n), art.with_suffix(".fx").read_bytes()), OUT / f"{art.stem}-fx.png")
                write(flat.convert("RGB"), OUT / f"{art.stem}-flat.png")
            if look:
                flat.resize((w * 2, h * 2), 0).save(pathlib.Path(look) / f"{art.stem}.png")
        return f"painted {name} {' '.join(notes)}"


def dither():
    """dither.png, an 8 x 32 fade. CSS uses it as a mask wherever two colours meet."""
    order = [0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22, 3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21]
    im = Image.new("LA", (8, 32))
    im.putdata([(0, 255 if (y + 0.5) / 32 > (order[(y & 7) << 3 | x] + 0.5) / 64 else 0) for y in range(32) for x in range(8)])
    im.save(OUT / "dither.png", optimize=True)


# The top left corner of each postcard in the atlas. The order is the same as SHEET in site/js/atlas.js.
CARDS = {"makkah": (263, 26), "jeddah": (232, 40), "riyadh": (322, 62), "harbour": (420, 128), "gardens": (136, 128), "cove": (240, 46)}


def cards():
    """cards.png, a 132 x 84 piece of every place, day above night. Cut from the paintings pixel for pixel."""
    sheet = Image.new("RGB", (132 * len(CARDS), 168), "#808080")
    for k, (place, (x, y)) in enumerate(CARDS.items()):
        for row, light in enumerate(("day", "night")):
            flat = OUT / f"{place}-{light}-flat.png"
            if flat.exists():
                sheet.paste(Image.open(flat).convert("RGB").crop((x, y, x + 132, y + 84)), (132 * k, 84 * row))
    sheet.quantize(256, dither=0).save(OUT / "cards.png", optimize=True)


if __name__ == "__main__":
    args = sys.argv[1:]
    look = args.pop(args.index("--look") + 1) if "--look" in args else None
    names = [a for a in args if a != "--look"] or sorted(p.stem for p in (HERE / "scenes").glob("*.js"))
    dither()
    with concurrent.futures.ThreadPoolExecutor(4) as pool:
        for line in pool.map(lambda n: paint(n, look), names):
            print(line)
    cards()
