#!/usr/bin/env python3
"""Draws the site's own typeface and writes it as a TrueType font and as blocks for the 3D name.

    python3 tools/type/build.py
"""
import json
import pathlib
import struct

SITE = pathlib.Path(__file__).resolve().parents[2] / "site"
NAME = "Two Homes"
PX, TOP, DROP = 100, 9, 2  # font units per pixel, cap height, descender

GLYPHS = """
A .#####. ##...## ##...## ##...## ####### ##...## ##...## ##...## ##...##
B ######. ##...## ##...## ##...## ######. ##...## ##...## ##...## ######.
C .#####. ##...## ##..... ##..... ##..... ##..... ##..... ##...## .#####.
D ######. ##...## ##...## ##...## ##...## ##...## ##...## ##...## ######.
E ###### ##.... ##.... ##.... #####. ##.... ##.... ##.... ######
F ###### ##.... ##.... ##.... #####. ##.... ##.... ##.... ##....
G .#####. ##...## ##..... ##..... ##.#### ##...## ##...## ##...## .#####.
H ##...## ##...## ##...## ##...## ####### ##...## ##...## ##...## ##...##
I ## ## ## ## ## ## ## ## ##
J ....## ....## ....## ....## ....## ....## ##..## ##..## .####.
K ##...## ##..### ##.###. #####.. ####... #####.. ##.###. ##..### ##...##
L ##.... ##.... ##.... ##.... ##.... ##.... ##.... ##.... ######
M ##.....## ###...### ####.#### ######### ##.###.## ##..#..## ##.....## ##.....## ##.....##
N ##...## ###..## ####.## ####### ##.#### ##..### ##...## ##...## ##...##
O .#####. ##...## ##...## ##...## ##...## ##...## ##...## ##...## .#####.
P ######. ##...## ##...## ##...## ######. ##..... ##..... ##..... ##.....
Q .#####. ##...## ##...## ##...## ##...## ##...## ##.#.## ##..##. .###.##
R ######. ##...## ##...## ##...## ######. ##.##.. ##..##. ##...## ##...##
S .#####. ##...## ##..... ##..... .#####. .....## .....## ##...## .#####.
T ######## ...##... ...##... ...##... ...##... ...##... ...##... ...##... ...##...
U ##...## ##...## ##...## ##...## ##...## ##...## ##...## ##...## .#####.
V ##...## ##...## ##...## ##...## ##...## ##...## .##.##. ..###.. ...#...
W ##.....## ##.....## ##.....## ##..#..## ##.###.## ######### ####.#### ###...### ##.....##
X ##...## ##...## .##.##. ..###.. ...#... ..###.. .##.##. ##...## ##...##
Y ##....## ##....## .##..##. .##..##. ..####.. ...##... ...##... ...##... ...##...
Z ####### .....## ....##. ....##. ...##.. ..##... .##.... ##..... #######
0 .#####. ##...## ##..### ##.#### ####### ####.## ###..## ##...## .#####.
1 ..## .### #### ..## ..## ..## ..## ..## ..##
2 .#####. ##...## .....## .....## ....##. ..###.. .##.... ##..... #######
3 .#####. ##...## .....## .....## ..####. .....## .....## ##...## .#####.
4 ....### ...#### ..##.## .##..## ##...## ####### .....## .....## .....##
5 ####### ##..... ##..... ######. .....## .....## .....## ##...## .#####.
6 .#####. ##...## ##..... ##..... ######. ##...## ##...## ##...## .#####.
7 ####### .....## .....## ....##. ....##. ...##.. ...##.. ..##... ..##...
8 .#####. ##...## ##...## ##...## .#####. ##...## ##...## ##...## .#####.
9 .#####. ##...## ##...## ##...## .###### .....## .....## ##...## .#####.
. .. .. .. .. .. .. .. ## ##
, .. .. .. .. .. .. .. ## ## .# #.
! ## ## ## ## ## ## .. ## ##
? .#####. ##...## .....## ....##. ...##.. ...##.. ....... ...##.. ...##..
: .. .. ## ## .. .. ## ## ..
- ..... ..... ..... ..... ##### ..... ..... ..... .....
+ ...... ...... ..##.. ..##.. ###### ..##.. ..##.. ...... ......
/ ....## ....## ...##. ...##. ..##.. .##... .##... ##.... ##....
& .####... ##..##.. ##..##.. .####... .####.## ##..###. ##...##. ##..###. .####.##
""".strip()

glyphs = {}
for line in GLYPHS.splitlines():
    ch, *rows = line.split(" ")
    assert len({len(r) for r in rows}) == 1, ch
    glyphs[ch] = rows
glyphs["’"] = ["##", "##", ".#", "#."] + [".."] * 5
glyphs["'"] = glyphs["’"]
glyphs[" "] = ["...."] * TOP
glyphs["–"] = glyphs["-"]


def outline(rows):
    """Trace the edge of the filled pixels, clockwise, holes the other way round."""
    on = lambda x, y: 0 <= y < len(rows) and 0 <= x < len(rows[y]) and rows[y][x] == "#"
    edges = {}
    for y, row in enumerate(rows):
        for x, c in enumerate(row):
            if c != "#":
                continue
            for there, a, b in (((x, y - 1), (x, y), (x + 1, y)), ((x + 1, y), (x + 1, y), (x + 1, y + 1)),
                                ((x, y + 1), (x + 1, y + 1), (x, y + 1)), ((x - 1, y), (x, y + 1), (x, y))):
                if not on(*there):
                    edges.setdefault(a, []).append(b)
    loops = []
    while edges:
        start = at = next(iter(edges))
        way, loop = None, []
        while True:
            outs = edges[at]
            if way and len(outs) > 1:  # corners that touch: keep turning right
                right = (-way[1], way[0])
                outs.sort(key=lambda b: (b[0] - at[0], b[1] - at[1]) != right)
            to = outs.pop(0)
            if not outs:
                del edges[at]
            step = (to[0] - at[0], to[1] - at[1])
            if step != way:
                loop.append(at)
            way, at = step, to
            if at == start:
                break
        if len(loop) > 1 and (loop[0][0] - loop[-1][0]) * (loop[1][1] - loop[0][1]) == (loop[0][1] - loop[-1][1]) * (loop[1][0] - loop[0][0]):
            loop.pop(0)
        loops.append([(x * PX, (TOP - y) * PX) for x, y in loop])
    return loops


def glyf(loops):
    if not loops:
        return b""
    pts = [p for l in loops for p in l]
    xs, ys = [p[0] for p in pts], [p[1] for p in pts]
    out = struct.pack(">hhhhh", len(loops), min(xs), min(ys), max(xs), max(ys))
    end = -1
    for l in loops:
        end += len(l)
        out += struct.pack(">H", end)
    out += struct.pack(">H", 0) + b"\x01" * len(pts)
    for axis in (0, 1):
        last = 0
        for p in pts:
            out += struct.pack(">h", p[axis] - last)
            last = p[axis]
    return out + b"\0" * (-len(out) % 4)


order = [None] + sorted(glyphs)
shapes = [glyf(outline(["#####"] + ["#...#"] * 7 + ["#####"]))] + [glyf(outline(glyphs[c])) for c in order[1:]]
wide = [6 * PX] + [(len(glyphs[c][0]) + (0 if c == " " else 1)) * PX for c in order[1:]]

loca, at = [0], 0
for s in shapes:
    at += len(s)
    loca.append(at)

codes = {ord(c): i for i, c in enumerate(order) if c}
codes.update({ord(c.lower()): i for i, c in enumerate(order) if c and c.isalpha()})
runs = [[c, c, codes[c] - c] for c in sorted(codes)] + [[0xFFFF, 0xFFFF, 1]]
n, log = len(runs), max(i for i in range(12) if 2 ** i <= len(runs))
sub = struct.pack(">HHHHHHH", 4, 16 + 8 * n, 0, n * 2, 2 ** log * 2, log, n * 2 - 2 ** log * 2)
sub += b"".join(struct.pack(">H", r[1]) for r in runs) + b"\0\0" + b"".join(struct.pack(">H", r[0]) for r in runs)
sub += b"".join(struct.pack(">H", r[2] & 0xFFFF) for r in runs) + b"\0\0" * n

EM, UP, DOWN = 1200, 1000, 200
strings = {1: NAME, 2: "Regular", 3: "Two Homes 1.0", 4: NAME, 5: "Version 1.0", 6: "TwoHomes-Regular"}
text, recs = b"", b""
for i, s in strings.items():
    s = s.encode("utf-16-be")
    recs += struct.pack(">HHHHHH", 3, 1, 0x409, i, len(s), len(text))
    text += s
tables = {
    b"OS/2": struct.pack(">HhHHHhhhhhhhhhhh10sIIII4sHHHhhhHHIIhhHHH", 4, sum(wide) // len(wide), 700, 5, 0, 700, 700, 0, 100, 700, 700, 0, 400, 100, 400, 0,
                         bytes(10), 1, 0, 0, 0, b"YJ  ", 0x20, min(codes), 0x2019, UP, -DOWN, 0, UP, DOWN, 1, 0, 7 * PX, TOP * PX, 0, 32, 1),
    b"cmap": struct.pack(">HHHHI", 0, 1, 3, 1, 12) + sub,
    b"glyf": b"".join(shapes),
    b"head": struct.pack(">IIIIHHQQhhhhHHhhh", 0x10000, 0x10000, 0, 0x5F0F3CF5, 0, EM, 0, 0, 0, -DROP * PX, 9 * PX, TOP * PX, 0, 8, 2, 1, 0),
    b"hhea": struct.pack(">IhhhHhhhhhhhhhhhH", 0x10000, UP, -DOWN, 0, max(wide), 0, 0, 9 * PX, 1, 0, 0, 0, 0, 0, 0, 0, len(wide)),
    b"hmtx": b"".join(struct.pack(">Hh", w, 0) for w in wide),
    b"loca": b"".join(struct.pack(">I", v) for v in loca),
    b"maxp": struct.pack(">IHHHHHHHHHHHHHH", 0x10000, len(shapes), 128, 12, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0),
    b"name": struct.pack(">HHH", 0, len(strings), 6 + 12 * len(strings)) + recs + text,
    b"post": struct.pack(">IIhhIIIII", 0x30000, 0, -100, 100, 0, 0, 0, 0, 0),
}


def checksum(b):
    b += b"\0" * (-len(b) % 4)
    return sum(struct.unpack(f">{len(b) // 4}I", b)) & 0xFFFFFFFF


k = len(tables)
e = max(i for i in range(8) if 2 ** i <= k)
head = struct.pack(">IHHHH", 0x10000, k, 2 ** e * 16, e, k * 16 - 2 ** e * 16)
offset, directory, body = 12 + 16 * k, b"", b""
for tag, data in sorted(tables.items()):
    directory += tag + struct.pack(">III", checksum(data), offset + len(body), len(data))
    body += data + b"\0" * (-len(data) % 4)
font = bytearray(head + directory + body)
spot = font.index(struct.pack(">I", 0x5F0F3CF5)) - 4
font[spot:spot + 4] = struct.pack(">I", (0xB1B0AFBA - checksum(bytes(font))) & 0xFFFFFFFF)
(SITE / "type").mkdir(exist_ok=True)
(SITE / "type/two-homes.ttf").write_bytes(font)

letters = {c: glyphs[c] for c in "YUSOFJAL"}
(SITE / "js/letters.js").write_text("// Written by tools/type/build.py. The name, one block per pixel.\nexport const LETTERS = " + json.dumps(letters) + ";\n")
print(len(font), "bytes,", len(shapes), "glyphs")
