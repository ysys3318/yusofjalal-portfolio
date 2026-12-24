#!/usr/bin/env python3
"""Paint what the devices stand on, and the dithered edge the page uses.

    python3 tools/worlds/ledge.py

<id>-ledge.png  416 x 72. A surface seen from a little above, its lip, then a front that dissolves into the page.
dither.png      8 x 32 alpha ramp. CSS uses it as a mask wherever two colours meet.
"""
import math
import pathlib

from PIL import Image

from px import BAYER, dither, fbm, hash2, mix, ramp, rgb

OUT = pathlib.Path(__file__).resolve().parent.parent.parent / "site" / "worlds"
W, TOP, LIP, H = 416, 42, 45, 72
CX = W / 2

# ramp: shaded to lit. page: must match --page in site.css
LEDGES = {
    "jeddah": dict(kind="paving", ramp=["#7fa0ab", "#a9c3ca", "#cbdde0", "#e2edee", "#f7fbfa"], joint="#8fb0b9", lip="#ffffff", face=["#a7c3cb", "#c9dde1"], page="#e8f1f2"),
    "gardens": dict(kind="flags", ramp=["#7f957a", "#a9b996", "#cbd5b6", "#e2e8d0", "#f6f8ea"], joint="#7d9272", lip="#fffff4", face=["#a6b893", "#cbd6b9"], page="#eef3e6"),
    "makkah": dict(kind="marble", ramp=["#04131e", "#0a2432", "#133646", "#1f4d59", "#3f7175"], joint="#c79f5c", lip="#f0cf8d", face=["#0d2c3b", "#0a2433"], page="#071b28"),
    "harbour": dict(kind="boards", ramp=["#060c1a", "#0d172d", "#182745", "#27395e", "#3f5682"], joint="#030711", lip="#8ea6d0", face=["#111d36", "#0c162a"], page="#080f20"),
}


def depth(y):
    """Distance from the front edge, 0 at the lip, growing towards the back like a real surface would."""
    v = (TOP - y) / TOP
    return v / (1.28 - v)


def surface(s, x, y):
    d = depth(y)
    scale = 1 / (1 + d * 0.42)
    wx = (x - CX) / scale
    v = 0.66 - d * 0.10 + (fbm(wx * 0.05, d * 9, 3, 3) - 0.5) * 0.45
    kind, joint = s["kind"], False
    if kind == "boards":
        n = math.floor(wx / 23)
        joint = abs(wx / 23 - round(wx / 23)) * 23 * scale < 0.75
        v += (hash2(n, 4, 1) - 0.5) * 0.34 + (fbm(wx * 0.5, d * 1.4, 8, 2) - 0.5) * 0.35
        if not joint and abs((wx / 23) % 1 - 0.22) * 23 < 1.1 and y in (TOP - 4, TOP - 30):
            return rgb(s["ramp"][0])
    elif kind == "marble":
        cell, row = wx / 58, d / 0.62
        joint = abs(cell - round(cell)) * 58 * scale < 0.62 or abs(row - round(row)) * 0.62 * TOP * 0.55 < 0.5
        vein = abs(fbm(wx * 0.022, d * 1.5, 5, 4) - 0.5)
        v = 0.42 - d * 0.05 + (0.34 if vein < 0.012 else 0) + (hash2(math.floor(cell), math.floor(row), 6) - 0.5) * 0.12
        # A small eight-pointed star where four slabs meet.
        a, b = (cell - round(cell)) * 58, (row - round(row)) * 36
        if abs(a) + abs(b) < 7.5 or (abs(a) < 5.4 and abs(b) < 5.4):
            return rgb(mix(s["joint"], s["ramp"][2], 0.15 if abs(a) + abs(b) > 3 else 0.75))
    else:
        row = d / (0.7 if kind == "paving" else 0.52)
        shift = 0.5 if math.floor(row) % 2 else 0
        size = 74 if kind == "paving" else 47 + 16 * hash2(math.floor(row), 2, 3)
        cell = wx / size + shift + (0 if kind == "paving" else 0.12 * (noise1(row) - 0.5))
        joint = abs(cell - round(cell)) * size * scale < 0.62 or abs(row - round(row)) * 15 < 0.5
        v += (hash2(math.floor(cell), math.floor(row), 7) - 0.5) * (0.16 if kind == "paving" else 0.42)
        if kind == "flags" and joint and hash2(x // 2, y, 12) < 0.3:
            return rgb("#6d9a58")
    if joint:
        return rgb(mix(s["joint"], s["ramp"][2], min(0.7, d * 0.35)))
    return ramp(s["ramp"], v, x, y, 0.8)


def noise1(v):
    return hash2(math.floor(v * 3), 9, 4)


def paint(name, s):
    im = Image.new("RGBA", (W, H))
    p = im.load()
    for y in range(H):
        for x in range(W):
            if y < TOP:
                c = surface(s, x, y)
                if y == 0:
                    c = mix(c, s["ramp"][-1], 0.35)
            elif y < LIP:
                c = mix(s["lip"], s["ramp"][3], 0.0 if y == TOP else 0.45 if y == TOP + 1 else 0.8)
            else:
                t = (y - LIP) / (H - LIP)
                a = s["face"][0] if t < 0.1 + dither(x, y) * 0.25 else s["face"][1]
                if y > 53 and (y - 53) / (H - 53) * 1.1 > dither(x, y):
                    continue
                c = rgb(a)
            p[x, y] = (*c, 255)
    im.save(OUT / f"{name}-ledge.png", optimize=True)
    print("painted", name, "ledge")


if __name__ == "__main__":
    for name, s in LEDGES.items():
        paint(name, s)
    m = Image.new("LA", (8, 32))
    for y in range(32):
        for x in range(8):
            m.putpixel((x, y), (0, 255 if (y + 0.5) / 32 > (BAYER[y & 7][x & 7] + 0.5) / 64 else 0))
    m.save(OUT / "dither.png", optimize=True)
