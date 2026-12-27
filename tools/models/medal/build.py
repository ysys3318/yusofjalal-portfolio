#!/usr/bin/env python3
"""Model the ATHKA 2024 medal from photos of the real one.

    python3 tools/models/medal/build.py            writes site/models/medal.glb
    python3 tools/models/medal/build.py --ribbon   also lifts the ribbon's print from the photo again

face.html   the face, traced over the photos. Saved from Chrome as face.png
relief.js   turns face.png into relief and polish
ribbon.png  the ribbon's print, straightened and cleaned from a photo in private/evidence/medal/

Everything is measured in the drawing's units: the rim is 560 from the middle, which stands for 35 mm.
The back is the same as the front. Needs Pillow and a Mac.
"""
import array
import io
import json
import math
import pathlib
import subprocess
import sys
import tempfile

from PIL import Image, ImageFilter

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parent.parent.parent
sys.path.insert(0, str(HERE.parent))
from build import Bag, Writer  # noqa: E402

JSC = "/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc"
PHOTO = ROOT / "private" / "evidence" / "medal" / "3.jpg"
MM = 35 / 560 / 1000
WIDE, SEAM, LONG = 626, 794, 5600  # the ribbon's width, where it's stitched, and how much of it there is above that
PX = 384 / WIDE


# ---------- The ribbon's print ----------
def along(points, y):
    for (a, p), (b, q) in zip(points, points[1:]):
        if y <= b or (b, q) == points[-1]:
            return p + (q - p) * (y - a) / (b - a)


FRONT = ([(240, 676), (560, 664), (880, 652), (1000, 643), (1300, 620), (1520, 598), (1640, 587)],
         [(240, 810), (560, 805), (880, 794), (1040, 787), (1200, 777), (1360, 765), (1520, 753), (1640, 746)])
LEFT = [(240, 505), (480, 511), (720, 523), (960, 539), (1120, 546), (1280, 557), (1440, 567), (1640, 577)]
BACK = (LEFT, [(y, x + 137 + (y - 240) * 0.0145) for y, x in LEFT])


def lift(photo, edges, under=None):
    """One strap, straightened. The bottom row is the stitching. Anything hidden under another strap is left white."""
    tall = round(LONG * PX)
    out, y, row = Image.new("RGB", (384, tall)), 1640.0, tall
    quads, hidden = [], []
    while row > 0 and y > 250:
        step = min(24, row)
        l, r = along(edges[0], y), along(edges[1], y)
        up = step / PX * (r - l) / WIDE
        l2, r2 = along(edges[0], y - up), along(edges[1], y - up)
        lean = (l2 - l + r2 - r) / 2 / up * (r - l) / 2  # rows run square to the strap, not to the photo
        quads.append(((0, row - step, 384, row), (l2, y - up - lean, l, y - lean, r, y + lean, r2, y - up + lean)))
        if under:
            hidden.append((round((along(under[0], y) - l) / (r - l) * 384) - 9, row - step, 384, row))
        row, y = row - step, y - up
    out = photo.transform((384, tall), Image.MESH, quads, Image.BICUBIC)
    if row > 0:
        out.paste("white", (0, 0, 384, row))
    for box in hidden + [(0, 0, 9, tall), (375, 0, 384, tall)]:
        out.paste((226, 226, 226), box)
    return out


def clean(im):
    """White cloth, crisp print: the photo's shading and weave go, the ink keeps its color."""
    small = im.resize((im.width // 4, im.height // 4), Image.BOX).filter(ImageFilter.MaxFilter(11)).filter(ImageFilter.GaussianBlur(7.5))
    light = small.resize(im.size, Image.BICUBIC).tobytes()
    soft = im.filter(ImageFilter.GaussianBlur(1.5))
    ink = im.filter(ImageFilter.GaussianBlur(1)).filter(ImageFilter.MedianFilter(5)).filter(ImageFilter.MinFilter(3)).tobytes()
    soft, out = soft.tobytes(), bytearray(len(light))
    for i in range(0, len(soft), 3):
        k = min(soft[i + c] / max(light[i + c], 1) for c in range(3))
        t = min(1, max(0, (0.75 - k) / 0.32))
        t = t * t * (3 - 2 * t)
        for c in range(3):
            out[i + c] = round(255 - t * (255 - min(255, ink[i + c] / max(light[i + c], 1) * 262)))
    return Image.frombytes("RGB", im.size, bytes(out))


def ribbon():
    photo = Image.open(PHOTO).convert("RGB")
    front, back = clean(lift(photo, FRONT)), clean(lift(photo, BACK, FRONT))
    tall, k = front.height, 384 / 152  # texture pixels per photo pixel, near the stitching
    # The front strap covers most of the back one's first logo. It's the same logo the other way up.
    top, bottom = tall - round(310 * k), tall - round(80 * k)
    logo = front.crop((0, top, 384, bottom)).rotate(180)
    back.paste("white", (0, top, 384, tall))
    back.paste(logo, (0, top + round(4 * k)))
    out = Image.new("RGB", (768, tall), "white")
    out.paste(front, (0, 0))
    out.paste(back, (384, 0))
    out.quantize(160, method=Image.Quantize.MAXCOVERAGE, dither=0).save(HERE / "ribbon.png", optimize=True)
    print("ribbon.png", out.size)


# ---------- Shapes ----------
class Part(Bag):
    def __init__(self, sets=()):
        super().__init__(list(sets))

    def point(self, p, n, *uv):
        d = math.sqrt(sum(c * c for c in n)) or 1
        self.p.extend(c * MM for c in p)
        self.n.extend(c / d for c in n)
        for out, t in zip(self.uv, uv):
            out.extend(t)
        return len(self.p) // 3 - 1

    def grid(self, rows, flip=False):
        for a, b in zip(rows, rows[1:]):
            for k in range(len(a) - 1):
                q = (a[k], b[k], b[k + 1], a[k], b[k + 1], a[k + 1])
                self.i.extend(q[::-1] if flip else q)


def turned(part, profile, uv=None, around=160):
    """Spin a profile of (radius, height) round the middle. Corners sharper than 35 degrees stay sharp."""
    ways = [(b[1] - a[1], -(b[0] - a[0])) for a, b in zip(profile, profile[1:])]
    ways = [(x / math.hypot(x, y), y / math.hypot(x, y)) for x, y in ways]
    last = None
    for k, (a, b) in enumerate(zip(profile, profile[1:])):
        soft = lambda j: 0 <= j < len(ways) and sum(p * q for p, q in zip(ways[j], ways[k])) > 0.82
        def lean(j):
            if soft(j):
                return ways[k][0] + ways[j][0], ways[k][1] + ways[j][1]
            return ways[k]
        shared = last is not None and soft(k - 1)
        rows = [last] if shared else []
        for (r, z), (nr, nz) in ((a, lean(k - 1)), (b, lean(k + 1)))[shared:]:
            row = []
            for s in range(around + 1):
                c, d = math.cos(2 * math.pi * s / around), math.sin(2 * math.pi * s / around)
                x, y = r * c, r * d
                row.append(part.point((x, y, z), (nr * c, nr * d, nz), *([((x + 580) / 1160, (580 - y) / 1160)] if uv else [])))
            rows.append(row)
        part.grid(rows, flip=True)
        last = rows[1]


def plate(part, outer, inner, z=24.2, soft=4):
    """Flat metal between two outlines that run side by side, with softened edges."""
    def normals(path, way):
        out = []
        for k in range(len(path)):
            a, b = path[max(0, k - 1)], path[min(len(path) - 1, k + 1)]
            d = math.dist(a, b)
            out.append((way * (b[1] - a[1]) / d, way * (a[0] - b[0]) / d))
        return out
    no, ni = normals(outer, 1), normals(inner, -1)
    rows = []
    for o, i, (ox, oy), (ix, iy) in zip(outer, inner, no, ni):
        ring = []
        def turn(p, nx, ny, angles):
            for a in angles:
                c, d = math.cos(math.radians(a)), math.sin(math.radians(a))
                q = (p[0] - nx * soft * (1 - c), p[1] - ny * soft * (1 - c), math.copysign(z - soft + soft * abs(d), d) if a else 0)
                ring.append(part.point(q, (nx * c, ny * c, d)))
        turn(o, ox, oy, (-90, -60, -30, -0.01, 0.01, 30, 60, 90))
        turn(i, ix, iy, (90, 60, 30, 0.01, -0.01, -30, -60, -90))
        ring.append(ring[0])
        rows.append(ring)
    part.grid(rows)


def bulge(part, by=0.075):
    """The flat middle leans outwards by a hair, so light rolls across it instead of switching on and off."""
    for k in range(0, len(part.p), 3):
        x, y = part.p[k] / MM, part.p[k + 1] / MM
        if math.hypot(x, y) < 457:
            n = (x / 456 * by, y / 456 * by, math.copysign(1, part.n[k + 2]))
            part.n[k:k + 3] = array.array(part.n.typecode, (c / math.hypot(*n) for c in n))


def both_sides(part):
    """The back carries the same face, turned half a turn so it reads the right way from behind."""
    count = len(part.p) // 3
    for k in range(count):
        (x, y, z), (nx, ny, nz) = part.p[k * 3:k * 3 + 3], part.n[k * 3:k * 3 + 3]
        part.p.extend((-x, y, -z))
        part.n.extend((-nx, ny, -nz))
        part.uv[0].extend(part.uv[0][k * 2:k * 2 + 2])
    part.i.extend([i + count for i in part.i])


def curve(a, b, c, n):
    return [tuple((1 - t) ** 2 * p + 2 * t * (1 - t) * q + t * t * r for p, q, r in zip(a, b, c)) for t in (k / n for k in range(n + 1))]


def loop():
    """The outside flares into the rim. The inside is the slot the ribbon goes through."""
    on = lambda a, r: (r * math.cos(math.radians(a)), r * math.sin(math.radians(a)))
    leaving = (27, 29.5, 32, 34.5, 36.5)
    outer = [on(a, r) for a, r in zip(leaving + (38.5, 40.9, 43.6), (559.5, 560.3, 561.5, 563.5, 566, 570, 578, 595))] + [(428, 426), (425, 446), (418, 484), (408, 526), (394, 578), (385, 616)] + curve((382, 628), (373, 662), (346, 663), 8)
    inner = [on(a, 488) for a in leaving] + [(362, 385)] + curve((350, 431), (377, 422), (374, 456), 5)[:5] + [(369, 484), (363, 520), (354, 574)] + curve((348, 609), (347, 621), (335, 621), 8)
    other = lambda path: [(-x, y) for x, y in reversed(path)]
    return outer + [(0, 665)] + other(outer), inner + [(0, 621)] + other(inner)


def strap(part, line, across, u0, blank, down=False):
    """A strip of cloth 6 thick. line holds (middle, across, facing, v) for each row; only the front carries the print."""
    front, back, sides = [], [], ([], [])
    for (c, a, n, v, s) in line:
        def at(t, h):
            return tuple(c[k] + a[k] * t * WIDE / 2 + n[k] * h for k in range(3))
        weave = lambda t: (t * 4, s / 12.6 / 8)
        front.append([part.point(at(t, 3), n, (u0 + (t + 1) / 2 * 0.497 + 0.0015, v), weave(t)) for t in across])
        back.append([part.point(at(t, -3), [-k for k in n], blank, weave(t)) for t in across])
        for side, t in zip(sides, (-1, 1)):
            side.append([part.point(at(t, h), [k * t for k in a], blank, weave(t)) for h in (3, -3)])
    part.grid(front, flip=not down)
    part.grid(back, flip=down)
    part.grid(sides[0], flip=down)
    part.grid(sides[1], flip=not down)


def cloth(part):
    total, across = LONG, [-1, -0.5, 0, 0.5, 1]
    blank = (0.25, 0.9995)
    # The stitched end: down the front, round the bar, up the back.
    sleeve, path = [], [(SEAM, 9), (762, 17), (715, 28), (668, 31)] + [(628 - 32 * math.sin(math.radians(a)), 1 + 30 * math.cos(math.radians(a))) for a in range(0, 181, 15)] + [(668, -29), (715, -24), (762, -8), (SEAM, 1)]
    run = 0
    for k, (y, z) in enumerate(path):
        a, b = path[max(0, k - 1)], path[min(len(path) - 1, k + 1)]
        ty, tz = b[0] - a[0], b[1] - a[1]
        run += math.dist(path[k - 1], path[k]) if k else 0
        sleeve.append(((0, y, z), (1, 0, 0), (0, tz / math.hypot(ty, tz), -ty / math.hypot(ty, tz)), blank[1], run))
    strap(part, sleeve, across, 0, blank, down=True)
    # Two straps, one lying over the other, that part as they rise.
    for side, u0, z0, out in ((1, 0, 9, 1), (-1, 0.5, 1, -1)):
        line, rows = [], 64
        for k in range(rows + 1):
            s = total * k / rows
            lean = math.radians(3.7) * side
            rise = min(1, s / 900)
            z = z0 + out * (20 * rise * rise * (3 - 2 * rise) + 10 * math.sin(s / 620 + side) * rise)
            slope = out * 10 * math.cos(s / 620 + side) / 620 * rise
            roll = 0.05 * math.sin(s / 800 + side * 1.3) * rise
            c = (math.sin(lean) * s, SEAM - 6 + math.cos(lean) * s, z)
            a = (math.cos(lean) * math.cos(roll), -math.sin(lean) * math.cos(roll), math.sin(roll))
            n = (-math.sin(roll) * math.cos(lean), -slope, math.cos(roll))
            line.append((c, a, n, 1 - s / total * 0.9995, s))
        strap(part, line, across, u0, blank)


# ---------- Out ----------
def picture(w, im, quality):
    """No quality means every pixel is kept: relief shows compression as specks."""
    f = io.BytesIO()
    im.save(f, "WEBP", quality=quality or 100, lossless=not quality, method=6)
    print(f"  picture {im.size}: {len(f.getvalue()) / 1024:.0f} KB")
    w.j["images"].append({"bufferView": w.view(f.getvalue()), "mimeType": "image/webp"})
    w.j["textures"].append({"sampler": 0, "extensions": {"EXT_texture_webp": {"source": len(w.j["images"]) - 1}}})
    return len(w.j["textures"]) - 1


def relief():
    with tempfile.TemporaryDirectory() as tmp:
        t = pathlib.Path(tmp)
        (t / "face.rgb").write_bytes(Image.open(HERE / "face.png").convert("RGB").tobytes())
        run = subprocess.run([JSC, str(HERE / "relief.js"), "--", str(t / "face.rgb"), tmp], capture_output=True, text=True)
        if run.returncode:
            raise SystemExit(run.stderr or run.stdout)
        return [Image.frombytes(m, (1024, 1024), (t / f).read_bytes()) for m, f in (("RGB", "normal.rgb"), ("L", "polish.l"), ("L", "warm.l"))]


def weave():
    """Eight ribs of grosgrain."""
    im, px = Image.new("RGB", (32, 64)), []
    for y in range(64):
        for x in range(32):
            a = 2 * math.pi * y / 8
            ny, nx = 0.52 * math.sin(a), 0.12 * math.sin(2 * math.pi * x / 4) * (0.5 + 0.5 * math.cos(a))
            d = math.sqrt(nx * nx + ny * ny + 1)
            px.append(tuple(round((v / d * 0.5 + 0.5) * 255) for v in (nx, ny, 1)))
    im.putdata(px)
    return im


def main():
    if "--ribbon" in sys.argv:
        ribbon()
    face, edge, fabric = Part([0]), Part(), Part([0, 1])
    turned(face, [(549, 24.8), (540, 26.6), (526, 28.4), (508, 29.2), (492, 28.4), (481, 26.6), (475, 24.4), (471.5, 22), (468.5, 18.4), (466, 18), (456, 18), (0.01, 18)], uv=True)
    turned(edge, [(549, -24.8), (555, -24.3), (558.4, -22.8), (560, -19.6), (560, 19.6), (558.4, 22.8), (555, 24.3), (549, 24.8)])
    bulge(face)
    both_sides(face)
    plate(edge, *loop())
    cloth(fabric)
    w = Writer({"title": "ATHKA 2024 bronze medal", "author": "Yusof Jalal's own medal, modeled for yusofjalal.com from his photos"})
    w.j["images"], w.j["textures"], w.j["samplers"] = [], [], [{"wrapS": 10497, "wrapT": 10497, "minFilter": 9987, "magFilter": 9729}]
    for k in ("extensionsUsed", "extensionsRequired"):
        w.j[k].append("EXT_texture_webp")
    normal, polish, warm = relief()
    lean, gloss = picture(w, normal, None), picture(w, Image.merge("RGB", (Image.new("L", polish.size), polish, Image.new("L", polish.size, 255))).resize((512, 512), Image.LANCZOS), 82)
    printed, ribs = picture(w, Image.open(HERE / "ribbon.png").convert("RGB"), 84), picture(w, weave(), 96)
    copper, glow = (0.93, 0.575, 0.435), (0.95, 0.36, 0.17)
    bent = lambda v: round(255 * (1.055 * v ** (1 / 2.4) - 0.055))
    tint = picture(w, Image.merge("RGB", [warm.point([bent(a + (b - a) * k / 255) for k in range(256)]) for a, b in zip(copper, glow)]), None)
    copper = [*copper, 1]
    w.j["materials"] = [
        {"name": "Face", "pbrMetallicRoughness": {"baseColorTexture": {"index": tint}, "metallicFactor": 1, "roughnessFactor": 1, "metallicRoughnessTexture": {"index": gloss}}, "normalTexture": {"index": lean}},
        {"name": "Edge", "pbrMetallicRoughness": {"baseColorFactor": copper, "metallicFactor": 1, "roughnessFactor": 0.17}},
        {"name": "Ribbon", "pbrMetallicRoughness": {"baseColorTexture": {"index": printed}, "metallicFactor": 0, "roughnessFactor": 0.88}, "normalTexture": {"index": ribs, "texCoord": 1, "scale": 0.7}},
    ]
    for k, (name, part) in enumerate((("Face", face), ("Edge", edge), ("Ribbon", fabric))):
        w.j["scenes"][0]["nodes"].append(w.mesh(name, part, k))
    w.save(ROOT / "site" / "models" / "medal.glb")


if __name__ == "__main__":
    main()
