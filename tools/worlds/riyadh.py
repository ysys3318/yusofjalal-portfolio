"""Riyadh, twenty minutes after sunset. Kingdom Centre and traffic on King Fahd Road."""
from px import *

KX = 200


def paint():
    S, C, M, N = Layer(), Layer(), Layer(), Layer()
    sky(S, [(0, "#1a1440"), (36, "#33215f"), (74, "#653079"), (106, "#a8487f"), (130, "#ea7a70"), (150, "#ffb36b"), (166, "#ffd58c")])
    glow(S, 270, 160, 170, "#ffbd74", 0.5, 1.5)
    stars(S, 46, 62, 12)
    clouds(C, 14, 78, ["#3a2466", "#5b2f78", "#99467f", "#ec7d78"], 33, cover=0.42, sx=0.010, sy=0.08)
    clouds(C, 84, 138, ["#8c3f7c", "#c95d79", "#f68e70", "#ffc884"], 77, cover=0.46, sx=0.012, sy=0.13)

    r = random.Random(11)
    # Three depths of city, each hazier than the last
    for depth, (base, lo, hi, f0, f1, win, lit) in enumerate((
        (164, 3, 15, "#b75b7b", "#d8766f", "#ffd79a", 0.10),
        (172, 6, 24, "#7a3f78", "#96507b", "#ffd08a", 0.18),
        (182, 8, 24, "#4a2b66", "#5e3570", "#ffcd7d", 0.26),
    )):
        x = -3
        while x < W:
            w = r.randint(6, 14)
            h = r.randint(lo, hi) + int(8 * math.exp(-((x - KX - 90) / 60) ** 2) * depth)
            f = mix(f0, f1, r.random())
            tower(M, x, base - h, w, h + 24, f, mix(f, "#241645", 0.4), win, lit, x + depth * 99, gx=2, gy=3, top=mix(f, "#ffb98a", 0.45))
            if r.random() < 0.2:
                M.rect(x + w // 2, base - h - 4, 1, 4, mix(f, "#241645", 0.3))
                M.put(x + w // 2, base - h - 5, "#ff6a5e", (0, 160, 0))
            x += w + r.choice((-1, 0, 0, 1))
        if depth == 0:
            financial_district(M)
        if depth == 1:
            faisaliah(M, 96, 178)
            kingdom(M, KX, 184)

    # Low blocks, street trees and the road
    x = -2
    while x < W:
        w, h = r.randint(10, 22), r.randint(5, 13)
        f = mix("#33204f", "#432a5e", r.random())
        tower(M, x, 192 - h, w, h + 6, f, mix(f, "#150d2e", 0.45), "#ffd590", 0.34, x + 7, gx=3, gy=3, top="#7a4a78")
        x += w
    for x in range(W):
        for y in range(196, H):
            t = (y - 196) / 38
            c = ramp(["#1a1136", "#241742", "#2f1e4d"], 0.8 - t + (hash2(x // 3, y, 3) - 0.5) * 0.3, x, y)
            M.put(x, y, c)
        M.put(x, 196, "#6d4672")
        M.put(x, 197, "#472c58")
        if x % 26 == 4:
            for y in range(186, 197):
                M.put(x, y, "#8a5f86")
            M.put(x + 1, 186, "#ffe7b0", (0, 50, 0))
            M.put(x - 1, 186, "#ffe7b0", (0, 50, 0))
            for y in range(187, 195):
                for i in range(-3, 4):
                    if abs(i) < (y - 185) * 0.45 and dither(x + i, y) < 0.3:
                        M.tint(x + i, y, "#ffcf8c", 0.35)
    # Blue channel at full tells the shader to run headlights here.
    for x in range(W):
        for y in (199, 200, 201):
            M.put(x, y, "#211540", (0, 0, 255))
        for y in (204, 205, 206):
            M.put(x, y, "#1b1138", (0, 0, 254))
        if x % 8 < 4:
            M.put(x, 202, "#6c5078")
    for i, x in enumerate((14, 52, 78, 122, 152, 246, 281, 330, 366, 402)):
        palm(N, x, 212 + (i % 3) * 3, 20 + (i * 7) % 9, ["#120b2b", "#231643", "#40265c", "#8a4a6f"], ("#160d2f", "#4a2c57"), 60 + i, 11, (i % 3 - 1) * 2)
    for x in range(W):
        h = 14 + fbm(x * 0.07, 5, 90, 3) * 14
        for y in range(int(H - h), H):
            v = 0.8 - (y - H + h) / 12 + (hash2(x, y, 4) - 0.5) * 0.6
            N.put(x, y, ramp(["#0f0926", "#1c1138", "#38214f"], v, x, y))
    return S, C, M, N


def kingdom(L, cx, base):
    """Kingdom Centre: a tapering ellipse with an inverted arch and a skybridge."""
    top = 34
    H0 = base - top
    glass = ["#241a4f", "#3c2b72", "#6a458c", "#b8688d", "#ffb487"]
    arch = 46
    for y in range(top, base):
        t = (base - y) / H0
        half = 19.5 - 3.6 * t ** 2.2 + (1.5 if t < 0.12 else 0)
        k = (y - top) / arch
        hole = 13.2 * max(0.0, 1 - k) ** 0.52 if k < 1 else 0
        for i in range(-int(half), int(half) + 1):
            if abs(i) < hole and y > top + 5:
                continue
            u = (i + half) / (2 * half)
            v = 0.32 + 0.6 * u ** 2.4 + 0.18 * (1 - u) ** 5 + (0.12 * (1 - t))
            c = ramp(glass, v, cx + i, y, 0.7)
            fx = None
            if y % 4 == 0:
                c = mix(c, "#1b1442", 0.35)
            elif t < 0.68 and hash2(cx + i, y // 2, 5) < 0.16 and i % 2 == 0:
                c, fx = mix("#ffe3a6", c, 0.15), (0, 40, 0)
            edge = k < 1.03 and abs(abs(i) - hole) < 1.3 and y > top + 5
            if edge:
                c, fx = rgb("#d7b3ff"), (0, 20, 0)
            L.put(cx + i, y, c, fx)
    # Skybridge
    for i in range(-16, 17):
        L.put(cx + i, top, "#ffd8b0")
        for y in range(top + 1, top + 5):
            L.put(cx + i, y, "#fff0cc" if y == top + 3 and i % 2 else "#7c5a9c", (0, 30, 0) if y == top + 3 else None)
        L.put(cx + i, top + 5, "#c79bf0")
    L.put(cx - 15, top - 2, "#ff6a5e", (0, 160, 0))
    L.put(cx + 15, top - 2, "#ff6a5e", (0, 160, 0))
    # Podium
    for y in range(base - 10, base):
        for i in range(-34, 35):
            if abs(i) < 34 - max(0, (base - 6 - y)) * 1.5:
                v = 0.4 + (i + 34) / 68 * 0.5
                c = ramp(["#33225f", "#5d3a7c", "#a75f86"], v, cx + i, y)
                if (y - base) % 3 == 0 and i % 2:
                    c = rgb("#ffd996")
                L.put(cx + i, y, c)


def faisaliah(L, cx, base):
    """Al Faisaliah: four beams meeting above a golden sphere."""
    top = 72
    for y in range(top, base):
        t = (y - top) / (base - top)
        k = 0.4 + 14.5 * t ** 0.92
        for i in range(-int(k), int(k) + 1):
            u = (i + k) / (2 * k + 0.01)
            if y < top + 34:
                inside = abs(i) < k - 1.2
                if inside:
                    continue
            c = ramp(["#33235f", "#5e3a7e", "#a35783", "#ee9a80"], 0.2 + 0.75 * u, cx + i, y, 0.6)
            if abs(abs(i) - k) < 1.3:
                c = rgb("#ffcf9b") if i > 0 else rgb("#a7689a")
            elif (y - top) % 5 == 0:
                c = mix(c, "#22174a", 0.5)
            elif hash2(cx + i, y, 8) < 0.2:
                c = rgb("#ffd893")
            L.put(cx + i, y, c)
    cy = top + 27
    for j in range(-5, 6):
        for i in range(-5, 6):
            if i * i + j * j <= 27:
                v = 0.55 + (i * 0.5 - j * 0.6) / 8 + (0.1 if (i + j) % 3 == 0 else 0)
                L.put(cx + i, cy + j, ramp(["#a04f55", "#ef9a4d", "#ffd37a", "#fff6cf"], v, cx + i, cy + j, 0.5), (0, 20, 0))
    L.rect(cx, top - 7, 1, 8, "#ffcf9b")
    L.put(cx, top - 8, "#ff6a5e", (0, 160, 0))


def financial_district(L):
    """KAFD's faceted towers on the right."""
    for x, w, h, cut, s in ((296, 13, 62, 10, 1), (310, 17, 92, 18, -1), (328, 12, 54, 8, 1), (341, 15, 70, 12, 1), (280, 12, 44, 7, -1), (357, 11, 46, 7, -1), (369, 14, 34, 6, 1)):
        for i in range(w):
            u = i / (w - 1)
            top = 172 - h + int(cut * (u if s > 0 else 1 - u))
            fold = 0.42 + 0.16 * math.sin(i * 0.4)
            for y in range(top, 178):
                lean = u + (y - top) / h * 0.28 * s
                v = 0.2 if lean < fold else 0.72
                c = ramp(["#5a3377", "#8f4a80", "#cf6b7c", "#ff9f7c"], v + (0.14 if y == top else 0), x + i, y, 0.6)
                if (y - top) % 4 == 2:
                    c = mix(c, "#3d2563", 0.35)
                if hash2(x + i, y, 14) < 0.09:
                    c = rgb("#ffdf9f")
                L.put(x + i, y, c)
