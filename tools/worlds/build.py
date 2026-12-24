#!/usr/bin/env python3
"""Paint every scene and write the textures the site loads.

    python3 tools/worlds/build.py            all scenes
    python3 tools/worlds/build.py jeddah     one scene

Each scene becomes:
    <id>.png        four 416 x 234 layers stacked: sky, clouds, land, near
    <id>-fx.png     same shape. r = water, g = flickering light, b = sway
    <id>-flat.png   everything merged, for browsers without WebGL
    <id>-thumb.png  crop for the place picker
Needs Pillow.
"""
import importlib
import multiprocessing
import pathlib
import sys

from PIL import Image

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parent.parent
OUT = ROOT / "site" / "worlds"
sys.path.insert(0, str(HERE))
from px import H, W, Layer  # noqa: E402

# id: thumb corner
SCENES = {
    "oasis": (262, 62),
    "makkah": (166, 34),
    "jeddah": (146, 74),
    "riyadh": (152, 26),
    "harbour": (272, 104),
    "gardens": (98, 98),
}
THUMB = (96, 60)


def polyline(points):
    def at(x):
        for (xa, ya), (xb, yb) in zip(points, points[1:]):
            if xa <= x <= xb:
                return ya + (yb - ya) * (x - xa) / max(1, xb - xa)
        return points[-1][1]
    return at


def native(name):
    """Recover the true pixels from the 1672 px originals."""
    im = Image.open(ROOT / "prototypes" / "two-homes" / name).convert("RGB")
    p, L = im.load(), Layer()
    sx, sy = im.width / W, im.height / H
    for j in range(H):
        for i in range(W):
            s = [p[min(im.width - 1, int(i * sx + dx)), min(im.height - 1, int(j * sy + dy))] for dy in (1.4, 2.4) for dx in (1.4, 2.4)]
            s.sort(key=sum)
            L.put(i, j, tuple((s[1][k] + s[2][k]) // 2 for k in range(3)))
    return L


def lights_and_stars(L, sky_end, y0):
    for y in range(H):
        for x in range(W):
            r, g, b = L.c[y][x]
            if y < sky_end:
                around = [sum(L.c[max(0, min(H - 1, y + d))][max(0, min(W - 1, x + e))]) for d, e in ((0, 2), (0, -2), (2, 0), (-2, 0))]
                if r + g + b > max(around) + 150:
                    L.f[y][x] = (0, 150, 0)
            elif y > y0 and r > 205 and g > 130 and b < 140 and r - b > 90:
                if (x * 7 + y * 13) % 5 < 2:
                    L.f[y][x] = (0, 60, 0)


def oasis():
    L, N = native("sa.png"), Layer()
    lights_and_stars(L, 34, 140)
    for y in range(162, 180):
        for x in range(158, 272):
            r, g, b = L.c[y][x]
            if r > 150 and b > 90 and g < 190:
                L.f[y][x] = (150, 0, 0)
    left = polyline([(0, 175), (40, 179), (58, 184), (68, 203), (100, 205), (118, 217), (160, 213), (205, 217), (232, 234), (290, 234), (300, 217), (335, 209), (345, 189), (380, 181), (416, 172)])
    for x in range(W):
        for y in range(int(left(x)), H):
            N.put(x, y, L.c[y][x])
    return L, Layer(), Layer(), N


def harbour():
    L, N = native("ca.png"), Layer()
    lights_and_stars(L, 110, 128)
    rocks = polyline([(0, 160), (55, 166), (60, 190), (70, 205), (100, 205), (106, 194), (122, 192), (140, 203), (146, 214), (180, 221), (205, 217), (225, 215), (245, 228), (262, 226), (285, 228), (300, 234), (416, 234)])
    for x in range(W):
        for y in range(H):
            r, g, b = L.c[y][x]
            if y >= 165 and y < rocks(x) and not (x > 371 and y < 173):
                if b >= 26 or r > 90:
                    L.f[y][x] = (185, 0, 0)
            if y >= rocks(x) or (x < 62 and y > 92 and (b < 32 or g >= b)):
                N.put(x, y, L.c[y][x])
    return L, Layer(), Layer(), N


def flatten(layers):
    im = Image.new("RGB", (W, H))
    p = im.load()
    for L in layers:
        for y in range(H):
            for x in range(W):
                if L.c[y][x]:
                    p[x, y] = L.c[y][x]
    return im


def build(name):
    layers = globals()[name]() if name in globals() else importlib.import_module(name).paint()
    art = Image.new("RGBA", (W, H * 4))
    fx = Image.new("RGB", (W, H * 4))
    a, f = art.load(), fx.load()
    for k, L in enumerate(layers):
        for y in range(H):
            for x in range(W):
                if L.c[y][x]:
                    a[x, y + k * H] = (*L.c[y][x], 255)
                    f[x, y + k * H] = L.f[y][x]
    art.save(OUT / f"{name}.png", optimize=True)
    fx.save(OUT / f"{name}-fx.png", optimize=True)
    if name == "makkah":
        importlib.import_module(name).hands(layers[2])
    flat = flatten(layers)
    flat.save(OUT / f"{name}-flat.png", optimize=True)
    tx, ty = SCENES[name]
    flat.crop((tx, ty, tx + THUMB[0], ty + THUMB[1])).save(OUT / f"{name}-thumb.png", optimize=True)
    return name


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    names = sys.argv[1:] or list(SCENES)
    with multiprocessing.Pool() as pool:
        for n in pool.imap_unordered(build, names):
            print("painted", n)
