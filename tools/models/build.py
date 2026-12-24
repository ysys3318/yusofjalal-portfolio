#!/usr/bin/env python3
"""Turn the downloaded device models into the two small files the site loads.

    python3 tools/models/build.py path/to/originals
    PORTFOLIO_MODELS=path/to/originals python3 tools/models/build.py

The folder needs both files named in ORIGINALS. site/models/LICENSE.txt says where they come from.

What changes, for the credits page:
  MacBook  parts merged by material, numbers packed smaller. Shape untouched. LidRoot still turns the lid.
  iPhone   the same, plus: logo and a duplicate glass layer removed, sample wallpaper removed,
           textures shrunk, real size, centred.
Plain Python. Needs Pillow for the textures.
"""
import array
import io
import json
import math
import os
import pathlib
import struct
import sys

from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent.parent
ORIGINALS = MACBOOK, IPHONE = "macbook-pro-14-space-black.glb", "iphone_16_pro_natural_titanium.glb"
OUT = ROOT / "site" / "models"
KINDS = {5120: "b", 5121: "B", 5122: "h", 5123: "H", 5125: "I", 5126: "f"}
WIDTH = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4}


def load(path):
    b = path.read_bytes()
    n = struct.unpack("<I", b[12:16])[0]
    return json.loads(b[20:20 + n]), b[28 + n:]


def read(j, blob, i):
    a = j["accessors"][i]
    v, k, w = j["bufferViews"][a["bufferView"]], KINDS[a["componentType"]], WIDTH[a["type"]]
    size = struct.calcsize(k)
    at, step = v.get("byteOffset", 0) + a.get("byteOffset", 0), v.get("byteStride") or size * w
    if step == size * w:
        out = array.array(k)
        out.frombytes(blob[at:at + step * a["count"]])
        return out
    out = array.array(k)
    for r in range(a["count"]):
        out.frombytes(blob[at + r * step:at + r * step + size * w])
    return out


def times(a, b):
    return [sum(a[k * 4 + r] * b[c * 4 + k] for k in range(4)) for c in range(4) for r in range(4)]


def local(n):
    if "matrix" in n:
        return n["matrix"]
    x, y, z, w = n.get("rotation", (0, 0, 0, 1))
    sx, sy, sz = n.get("scale", (1, 1, 1))
    tx, ty, tz = n.get("translation", (0, 0, 0))
    return [(1 - 2 * (y * y + z * z)) * sx, 2 * (x * y + z * w) * sx, 2 * (x * z - y * w) * sx, 0,
            2 * (x * y - z * w) * sy, (1 - 2 * (x * x + z * z)) * sy, 2 * (y * z + x * w) * sy, 0,
            2 * (x * z + y * w) * sz, 2 * (y * z - x * w) * sz, (1 - 2 * (x * x + y * y)) * sz, 0,
            tx, ty, tz, 1]


ONE = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]


class Bag:
    """Every triangle that shares a part and a material."""

    def __init__(self, sets):
        self.sets, self.p, self.n, self.uv, self.i = sets, array.array("f"), array.array("f"), [array.array("f") for _ in sets], array.array("I")

    def add(self, j, blob, prim, m):
        at = prim["attributes"]
        p, n = read(j, blob, at["POSITION"]), read(j, blob, at["NORMAL"])
        base = len(self.p) // 3
        flip = (m[0] * (m[5] * m[10] - m[6] * m[9]) - m[4] * (m[1] * m[10] - m[2] * m[9]) + m[8] * (m[1] * m[6] - m[2] * m[5])) < 0
        for k in range(0, len(p), 3):
            x, y, z = p[k:k + 3]
            self.p.extend(m[r] * x + m[4 + r] * y + m[8 + r] * z + m[12 + r] for r in range(3))
            x, y, z = n[k:k + 3]
            v = [m[r] * x + m[4 + r] * y + m[8 + r] * z for r in range(3)]
            d = math.sqrt(sum(c * c for c in v)) or 1
            self.n.extend(c / d for c in v)
        for out, s in zip(self.uv, self.sets):
            out.extend(read(j, blob, at[f"TEXCOORD_{s}"]) if f"TEXCOORD_{s}" in at else [0.0] * (len(p) // 3 * 2))
        ids = read(j, blob, prim["indices"])
        for k in range(0, len(ids), 3):
            a, b, c = ids[k:k + 3]
            self.i.extend((base + a, base + c, base + b) if flip else (base + a, base + b, base + c))


class Writer:
    def __init__(self, about):
        self.bin = bytearray()
        self.j = {"asset": {"version": "2.0", "generator": "yusofjalal.com tools/models/build.py", "extras": about},
                  "extensionsUsed": ["KHR_mesh_quantization"], "extensionsRequired": ["KHR_mesh_quantization"],
                  "scene": 0, "scenes": [{"nodes": []}], "nodes": [], "meshes": [], "materials": [], "accessors": [], "bufferViews": []}

    def view(self, data, target=None, stride=None):
        while len(self.bin) % 4:
            self.bin.append(0)
        v = {"buffer": 0, "byteOffset": len(self.bin), "byteLength": len(data)}
        if target:
            v["target"] = target
        if stride:
            v["byteStride"] = stride
        self.bin += data
        self.j["bufferViews"].append(v)
        return len(self.j["bufferViews"]) - 1

    def accessor(self, **a):
        self.j["accessors"].append(a)
        return len(self.j["accessors"]) - 1

    def mesh(self, name, bag, material):
        """Positions become 16-bit steps inside the part's own box, normals 8-bit."""
        p = bag.p
        lo, hi = [min(p[k::3]) for k in range(3)], [max(p[k::3]) for k in range(3)]
        mid, half = [(a + b) / 2 for a, b in zip(lo, hi)], max((b - a) / 2 for a, b in zip(lo, hi)) or 1
        count = len(p) // 3
        q = array.array("h", bytes(count * 8))
        for k in range(3):
            q[k::4] = array.array("h", (round((v - mid[k]) / half * 32767) for v in p[k::3]))
        nn = array.array("b", bytes(count * 4))
        for k in range(3):
            nn[k::4] = array.array("b", (round(v * 127) for v in bag.n[k::3]))
        at = {"POSITION": self.accessor(bufferView=self.view(q.tobytes(), 34962, 8), componentType=5122, normalized=True, count=count, type="VEC3",
                                        min=[min(q[k::4]) for k in range(3)], max=[max(q[k::4]) for k in range(3)]),
              "NORMAL": self.accessor(bufferView=self.view(nn.tobytes(), 34962, 4), componentType=5120, normalized=True, count=count, type="VEC3")}
        for s, uv in enumerate(bag.uv):
            at[f"TEXCOORD_{s}"] = self.accessor(bufferView=self.view(uv.tobytes(), 34962), componentType=5126, count=count, type="VEC2")
        ids = bag.i if count > 65535 else array.array("H", bag.i)
        index = self.accessor(bufferView=self.view(ids.tobytes(), 34963), componentType=5125 if count > 65535 else 5123, count=len(ids), type="SCALAR")
        self.j["meshes"].append({"name": name, "primitives": [{"attributes": at, "indices": index, "material": material}]})
        self.j["nodes"].append({"name": name, "mesh": len(self.j["meshes"]) - 1, "translation": mid, "scale": [half] * 3})
        return len(self.j["nodes"]) - 1

    def save(self, path):
        while len(self.bin) % 4:
            self.bin.append(0)
        self.j["buffers"] = [{"byteLength": len(self.bin)}]
        text = json.dumps(self.j, separators=(",", ":")).encode()
        text += b" " * (-len(text) % 4)
        path.write_bytes(struct.pack("<4sII", b"glTF", 2, 28 + len(text) + len(self.bin)) + struct.pack("<I4s", len(text), b"JSON") + text
                         + struct.pack("<I4s", len(self.bin), b"BIN\0") + self.bin)
        print(f"{path.name}: {path.stat().st_size / 1024:.0f} KB, {len(self.j['meshes'])} draws, {sum(self.j['accessors'][m['primitives'][0]['indices']]['count'] for m in self.j['meshes']) // 3} triangles")


def slots(mat):
    """Every texture reference in a material, as (holder, key)."""
    pbr = mat.get("pbrMetallicRoughness", {})
    return [(h, k) for h, k in ((pbr, "baseColorTexture"), (pbr, "metallicRoughnessTexture"), (mat, "normalTexture"), (mat, "emissiveTexture"), (mat, "occlusionTexture")) if k in h]


def macbook(source):
    j, blob = load(source / MACBOOK)
    w, bags = Writer({"title": "MacBook Pro 14\"", "author": "Jonas Silva (voxvox)", "license": "CC BY 4.0", "source": "https://sketchfab.com/3d-models/9570218619514f0988a0d25a16137939", "changes": "Merged by material and quantized"}), {}

    def walk(i, m, part):
        n = j["nodes"][i]
        if n["name"] == "LidRoot":
            m, part = ONE, "Lid"
        else:
            m = times(m, local(n))
        for prim in j["meshes"][n["mesh"]]["primitives"] if "mesh" in n else ():
            name = j["materials"][prim["material"]]["name"]
            bags.setdefault((part, prim["material"]), Bag([0] if name in ("Grille", "ScreenMat") else [])).add(j, blob, prim, m)
        for c in n.get("children", ()):
            walk(c, m, part)
    for r in j["scenes"][0]["nodes"]:
        walk(r, ONE, "Base")

    hinge = next(n for n in j["nodes"] if n["name"] == "LidRoot")
    png = j["bufferViews"][j["images"][0]["bufferView"]]
    w.j["images"] = [{"bufferView": w.view(blob[png.get("byteOffset", 0):png.get("byteOffset", 0) + png["byteLength"]]), "mimeType": "image/png"}]
    w.j["textures"], w.j["samplers"] = j["textures"], j.get("samplers", [{}])
    w.j["materials"] = j["materials"]
    w.j["extensionsUsed"].append("KHR_materials_specular")
    made = {"Base": [], "Lid": []}
    for (part, mat), bag in bags.items():
        made[part].append(w.mesh(f"{part}.{j['materials'][mat]['name']}", bag, mat))
    w.j["nodes"].append({"name": "LidRoot", "translation": hinge["translation"], "rotation": hinge["rotation"], "children": made["Lid"]})
    w.j["scenes"][0]["nodes"] = made["Base"] + [len(w.j["nodes"]) - 1]
    w.save(OUT / "macbook.glb")


# Sketchfab scrambled the part names, so these are picked by material and position.
LOGO, SCREEN = ("aIraWRvoLfMGMQL", "mqZbBiqIFgvFSvh_001"), "MwbtGbXGMBuGLFc"  # the logo, and the panel it was cut from
BACK = "ZFJPPVcOWudEpeQ"


def iphone(source):
    j, blob = load(source / IPHONE)
    w = Writer({"title": "iPhone 16 Pro Natural Titanium", "author": "EV_car2013", "license": "CC BY 4.0", "source": "https://sketchfab.com/3d-models/c1935d4bfc234e099594f8d9eee48f58", "changes": "Merged by material, quantized, resized, logo and sample wallpaper removed"})
    mats, parts, seen = j["materials"], [], set()

    def walk(i, m):
        n = j["nodes"][i]
        m = times(m, local(n))
        for prim in j["meshes"][n["mesh"]]["primitives"] if "mesh" in n else ():
            a = j["accessors"][prim["attributes"]["POSITION"]]
            key = (prim["material"], a["count"], *(round(v, 3) for v in a["min"] + a["max"]))
            if mats[prim["material"]]["name"] in LOGO or key in seen:
                print("  left out", mats[prim["material"]]["name"], a["count"], "points")
                continue
            seen.add(key)
            parts.append((prim, m))
        for c in n.get("children", ()):
            walk(c, m)
    for r in j["scenes"][0]["nodes"]:
        walk(r, ONE)

    # Real size in metres, standing up, centred, screen towards +z.
    def box(chosen):
        lo, hi = [9e9] * 3, [-9e9] * 3
        for prim, m in chosen:
            a = j["accessors"][prim["attributes"]["POSITION"]]
            for x in (a["min"][0], a["max"][0]):
                for y in (a["min"][1], a["max"][1]):
                    for z in (a["min"][2], a["max"][2]):
                        for r in range(3):
                            v = m[r] * x + m[4 + r] * y + m[8 + r] * z + m[12 + r]
                            lo[r], hi[r] = min(lo[r], v), max(hi[r], v)
        return lo, hi
    lo, hi = box(parts)
    slo, shi = box([p for p in parts if mats[p[0]["material"]]["name"] == SCREEN])
    print("  size", [round(b - a, 3) for a, b in zip(lo, hi)], "screen z", round(slo[2], 3), round(shi[2], 3), "body z", round(lo[2], 3), round(hi[2], 3))
    k = 0.1496 / (hi[1] - lo[1])
    c = [(a + b) / 2 for a, b in zip(lo, hi)]
    turn = 1 if slo[2] > c[2] else -1
    place = [k * turn, 0, 0, 0, 0, k, 0, 0, 0, 0, k * turn, 0, -c[0] * k * turn, -c[1] * k, -c[2] * k * turn, 1]

    bags, sets = {}, {}
    for prim, m in parts:
        mat = prim["material"]
        if mat not in sets:
            sets[mat] = [0] if mats[mat]["name"] == SCREEN else sorted({h[key].get("texCoord", 0) for h, key in slots(mats[mat])})
        bags.setdefault(mat, Bag(sets[mat])).add(j, blob, prim, times(place, m))

    # The screen arrives without usable texture coordinates. Lay the picture flat across it, top row first.
    bag = bags[next(i for i in bags if mats[i]["name"] == SCREEN)]
    xs, ys = bag.p[0::3], bag.p[1::3]
    x0, x1, y0, y1 = min(xs), max(xs), min(ys), max(ys)
    bag.uv[0] = array.array("f", (v for x, y in zip(xs, ys) for v in ((x - x0) / (x1 - x0), (y1 - y) / (y1 - y0))))

    # The logo is also a hole in the back glass. Cover it with a flat piece of the same glass, a hair above it.
    glass = bags[next(i for i in bags if mats[i]["name"] == BACK)]
    near = [glass.p[n + 2] for n in range(0, len(glass.p), 3) if abs(glass.p[n]) < 0.012 and -0.012 < glass.p[n + 1] < 0.016]
    z = min(near) - 0.00002
    at = len(glass.p) // 3
    glass.p.extend(v for x, y in ((-0.012, -0.012), (0.012, -0.012), (0.012, 0.016), (-0.012, 0.016)) for v in (x, y, z))
    glass.n.extend((0, 0, -1) * 4)
    for uv in glass.uv:
        uv.extend((0, 0) * 4)
    glass.i.extend((at, at + 2, at + 1, at, at + 3, at + 2))
    print("  covered the logo at", round(z * 1000, 2), "mm")

    # Textures: only the ones still in use, as WebP.
    w.j["images"], w.j["textures"], w.j["samplers"], done = [], [], [{"wrapS": 10497, "wrapT": 10497, "minFilter": 9987, "magFilter": 9729}], {}
    w.j["extensionsUsed"].append("EXT_texture_webp")
    w.j["extensionsRequired"].append("EXT_texture_webp")
    for mat, bag in bags.items():
        m = json.loads(json.dumps(mats[mat]))
        if m["name"] == SCREEN:
            m.pop("emissiveTexture"), m.pop("emissiveFactor")
            m["name"] = "ScreenMat"
        if m["name"] == BACK:  # was see-through where the logo sat
            m["alphaMode"] = "OPAQUE"
            m["pbrMetallicRoughness"].pop("baseColorTexture"), m.pop("normalTexture")
        for h, key in slots(m):
            old = h[key]["index"]
            if old not in done:
                v = j["bufferViews"][j["images"][j["textures"][old]["source"]]["bufferView"]]
                im = Image.open(io.BytesIO(blob[v.get("byteOffset", 0):v.get("byteOffset", 0) + v["byteLength"]]))
                im = im.convert("RGBA" if "A" in im.getbands() else "RGB")
                im.thumbnail((512, 512))
                f = io.BytesIO()
                im.save(f, "WEBP", quality=86, method=6)
                w.j["images"].append({"bufferView": w.view(f.getvalue()), "mimeType": "image/webp"})
                w.j["textures"].append({"sampler": 0, "extensions": {"EXT_texture_webp": {"source": len(w.j["images"]) - 1}}})
                done[old] = len(w.j["textures"]) - 1
            h[key] = {**h[key], "index": done[old], "texCoord": bag.sets.index(h[key].get("texCoord", 0))}
        w.j["materials"].append(m)
        w.j["scenes"][0]["nodes"].append(w.mesh(m["name"], bag, len(w.j["materials"]) - 1))
    w.save(OUT / "iphone.glb")


def source_folder():
    given = sys.argv[1] if len(sys.argv) > 1 else os.environ.get("PORTFOLIO_MODELS")
    if not given:
        sys.exit("Say where the original models are: python3 tools/models/build.py path/to/originals (or set PORTFOLIO_MODELS)")
    folder = pathlib.Path(given).expanduser()
    missing = [n for n in ORIGINALS if not (folder / n).is_file()]
    if missing:
        sys.exit(f"Not found in {folder}: {', '.join(missing)}")
    return folder


if __name__ == "__main__":
    source = source_folder()
    OUT.mkdir(parents=True, exist_ok=True)
    macbook(source)
    iphone(source)
