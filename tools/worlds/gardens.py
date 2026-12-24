"""Halifax Public Gardens on a June morning. Bandstand, pond, too many flowers."""
from px import *

BX, BY = 146, 178
FAR = ["#4f8f86", "#69a78e", "#8dc09a", "#b9d9ab"]
MID = ["#1f5a45", "#2f7a4c", "#56a050", "#93c65a", "#d3e480"]
DARK = ["#143f38", "#1e5a41", "#36803f", "#68a845", "#aed35c"]
BEECH = ["#4a2338", "#6f3145", "#9c4a4c", "#cb7a58"]
WILLOW = ["#3b7a45", "#68a24a", "#a3c95a", "#e0ea8f"]


def paint():
    S, C, M, N = Layer(), Layer(), Layer(), Layer()
    sky(S, [(0, "#4fa5e0"), (40, "#7cc1ea"), (80, "#b0def0"), (112, "#e0f1e6"), (134, "#fff3d0")])
    glow(S, 356, 62, 130, "#fff6cc", 0.7)
    from jeddah import cumulus
    cumulus(C, 84, 92, 54, 24, 21)
    cumulus(C, 246, 50, 46, 19, 25)
    cumulus(C, 388, 92, 50, 22, 28)
    clouds(C, 6, 40, ["#a9d8f0", "#d9eff6", "#ffffff"], 51, cover=0.36, sx=0.011, sy=0.1, lit="top")

    hotel(M)
    r = random.Random(3)
    # Shade under the trees, so the park closes behind the lawn
    for x in range(W):
        for y in range(int(141 + 5 * fbm(x * 0.09, 4, 61, 3)), 170):
            v = 0.9 - (y - 141) / 26 + (fbm(x * 0.14, y * 0.2, 62, 3) - 0.5) * 1.2
            M.put(x, y, ramp(["#1b4a40", "#2a6549", "#438a58", "#6fae70"], v, x, y))
    for x in range(-10, W + 20, 17):
        h = 22 + 14 * fbm(x * 0.02, 1, 4, 3) * 2
        if 250 < x < 302:
            h *= 0.55
        foliage(M, x, 142 - h * 0.35, 17, h * 0.62, FAR, x + 500, 34, (3, 6), sway=0)
    for x, y, rx, ry, p in ((8, 134, 36, 28, DARK), (70, 136, 26, 22, MID), (112, 126, 24, 27, MID), (196, 128, 28, 28, MID), (234, 112, 30, 40, DARK), (278, 130, 26, 24, MID), (322, 122, 27, 32, BEECH), (366, 112, 34, 42, MID), (408, 124, 26, 38, DARK)):
        for i in range(-2, 3):
            for y0 in range(int(y + ry * 0.4), 166):
                M.put(x + i, y0, "#4d3a33" if i < 1 else "#2f2a2b")
        foliage(M, x, y, rx, ry, p, x + 7, 90, (4, 8), sway=40)

    lawn(M)
    pond(M)
    bridge(M, 306, 172)
    willow(M, 384, 118, 44)
    bed(M, 60, 184, 46, 8, ["#ff5d73", "#ff8fa3", "#ffd1d8"], 1)
    bed(M, 236, 180, 24, 5, ["#ffb52e", "#ffd75e", "#fff2a8"], 2)
    bandstand(M, BX, BY)
    bed(M, 146, 193, 60, 9, ["#d93a56", "#ff6f7d", "#ffd35a"], 3)
    bed(M, 18, 201, 44, 9, ["#7b56c9", "#a783ea", "#ddc7ff"], 4)
    lamp(M, 214, 190)
    lamp(M, 84, 194)
    for x, y, f in ((292, 194, 1), (304, 197, 1), (346, 190, -1)):
        duck(M, x, y, f)

    # Close to the viewer: a hedge of flowers
    for x in range(W):
        h = 13 + fbm(x * 0.06, 3, 14, 3) * 16
        for y in range(int(H - h), H):
            v = 0.85 - (y - H + h) / 18 + (hash2(x // 2, y // 2, 3) - 0.5) * 0.8
            N.put(x, y, ramp(DARK, v, x, y), (0, 0, 50))
    for _ in range(330):
        x = r.randrange(W)
        y = int(H - 5 - r.random() * (8 + fbm(x * 0.06, 3, 14, 3) * 15))
        c = r.choice(["#ff6f8d", "#ffffff", "#ffd75e", "#ff9d5c", "#c79bff", "#ff4f6d"])
        N.put(x, y, c, (0, 0, 60))
        N.put(x + 1, y, c, (0, 0, 60))
        N.put(x, y - 1, mix(c, "#ffffff", 0.5), (0, 0, 60))
        N.put(x + 1, y + 1, mix(c, "#5a1f45", 0.4), (0, 0, 60))
    return S, C, M, N


def hotel(L):
    """Brick hotel across the street, half hidden by trees."""
    x, y, w = 250, 66, 52
    for j in range(y, 150):
        for i in range(x, x + w):
            u = (i - x) / w
            v = 0.72 if u < 0.72 else 0.2
            c = ramp(["#8f6a72", "#b08078", "#cf9d86", "#e6bf9e"], v + (0.25 if (j - y) % 26 < 2 else 0), i, j, 0.4)
            if (j - y) % 6 in (3, 4, 5) and (i - x) % 5 in (1, 2) and j > y + 4:
                c = rgb("#6d93a8") if u < 0.72 else rgb("#53748c")
                if (j - y) % 6 == 3:
                    c = mix(c, "#ffffff", 0.35)
            L.put(i, j, c)
    L.rect(x - 1, y - 1, w + 2, 2, "#f3e0c4")
    L.rect(x + 14, y - 7, 18, 6, "#d8b098")
    L.rect(x + 13, y - 8, 20, 1, "#f3e0c4")


def lawn(L):
    for y in range(160, H):
        for x in range(W):
            if y < 160 + 3 * fbm(x * 0.05, 2, 8, 2):
                continue
            t = (y - 160) / 60
            v = 0.78 - t * 0.28 + (fbm(x * 0.03, y * 0.16, 9, 3) - 0.5) * 1.1
            L.put(x, y, ramp(["#2c7a42", "#4c9c47", "#7dbd50", "#b7d968"], v, x, y, 0.7))
    # Gravel path curls past the bandstand toward the pond
    for y in range(166, H):
        t = (y - 166) / 68
        mid = 206 + 30 * math.sin(t * 3.1 - 0.4) - 70 * t * t
        half = 5 + 30 * t
        for x in range(int(mid - half), int(mid + half) + 1):
            e = abs(x - mid) / half
            v = 0.8 - e * 0.25 + (hash2(x, y, 6) - 0.5) * 0.5
            L.put(x, y, ramp(["#b79b78", "#d9c198", "#f1dfb7", "#fff3d6"], v, x, y))
            if e > 0.93:
                L.put(x, y, "#4c9c47" if hash2(x, y, 2) < 0.6 else "#b79b78")
    # Path ring around the bandstand
    for y in range(170, 192):
        for x in range(BX - 60, BX + 61):
            d = math.hypot((x - BX) / 54, (y - BY - 1) / 9.5)
            if 0.72 < d < 1.0:
                L.put(x, y, ramp(["#c9ae86", "#ead6ab", "#fff0cf"], 0.7 + (hash2(x, y, 7) - 0.5) * 0.6, x, y))


def in_pond(x, y):
    dx, dy = (x - 324) / 82, (y - 190) / 17
    return dx * dx + dy * dy + 0.1 * math.sin(x * 0.11) + 0.07 * math.sin(x * 0.23 + 2) < 1


def pond(L):
    src = Layer()
    src.c = [row[:] for row in L.c]
    for y in range(170, 210):
        for x in range(236, 414):
            if in_pond(x, y) and not in_pond(x, y - 1):
                L.put(x, y - 1, "#d9cfae")
                L.put(x, y - 2, "#a99f86" if hash2(x // 3, 1, 1) < 0.7 else "#e8e0c4")
            if in_pond(x, y) and not in_pond(x, y + 1):
                for k, c in enumerate(("#cfc7a8", "#8d8a72")):
                    L.put(x, y + 1 + k, c)
    water(L, 172, 210, ["#2f8f8d", "#4fb0a2", "#86cdb6", "#c9ecd0"], 31, [src], 0.6, 1.5, ("#ffffff", 0.07), 150, 236, 414, in_pond)
    r = random.Random(5)
    for _ in range(26):
        x, y = r.randint(262, 398), r.randint(180, 204)
        if in_pond(x - 4, y) and in_pond(x + 4, y + 1):
            L.rect(x - 2, y, 5, 1, "#4fa657")
            L.rect(x - 1, y + 1, 4, 1, "#2d7d4b")
            if r.random() < 0.4:
                L.put(x, y - 1, "#ffd3e2")
                L.put(x + 1, y - 1, "#ff9dbd")


def bridge(L, cx, y):
    """Small arched footbridge at the back of the pond."""
    for i in range(-24, 25):
        a = int(8 * (1 - (i / 24) ** 2))
        top = y - a
        for j in range(top, top + 4):
            L.put(cx + i, j, ramp(["#8c8177", "#beb19c", "#e6dabd"], 0.9 - (j - top) / 4 + (hash2(i // 3, j, 1) - 0.5) * 0.4, cx + i, j))
        if abs(i) > 13:
            for j in range(top + 4, y + 5):
                L.put(cx + i, j, ramp(["#7d746d", "#aa9f8e", "#d0c4a9"], 0.5 + (hash2(i // 3, j // 2, 4) - 0.5) * 0.8, cx + i, j))
        L.put(cx + i, top - 5, "#2c5b52")
        if i % 4 == 0:
            L.rect(cx + i, top - 5, 1, 5, "#2c5b52")


def willow(L, cx, top, w):
    for y in range(top + 14, 178):
        for i in range(-2, 3):
            L.put(cx + i + int(3 * math.sin(y * 0.05)), y, "#5b4637" if i < 1 else "#3a302e")
    foliage(L, cx, top + 6, w * 0.8, 17, WILLOW, 91, 70, (4, 8), sway=50)
    r = random.Random(17)
    for k in range(120):
        x = cx + r.uniform(-1, 1) * w
        y0 = top + 4 + abs(x - cx) / w * 14 + r.uniform(-4, 8)
        ln = r.uniform(24, 50) * (1 - 0.2 * abs(x - cx) / w)
        s = r.random()
        for j in range(int(ln)):
            if hash2(int(x), j, k) < 0.18:
                continue
            v = 0.72 - j / ln * 0.55 - (x - cx) / w * 0.18 + (s - 0.5) * 0.4
            L.put(x + math.sin(j * 0.09 + k) * 0.8, y0 + j, ramp(WILLOW, v, int(x), j), (0, 0, int(40 + 150 * j / ln)))


def bandstand(L, cx, base):
    """The 1887 bandstand, simplified: octagon, scalloped trim, cupola."""
    cream, shade, red, green = "#fff4dc", "#d6c3a3", "#c8473f", "#2f7f63"
    floor, eave = base - 12, base - 47
    # Base with lattice
    for y in range(floor, base + 1):
        k = 33 - (0 if y < base - 1 else -1)
        for i in range(-k, k + 1):
            v = 0.85 if i < 10 else 0.4
            c = ramp(["#a88f78", "#dcc7a5", "#fff4dc"], v, cx + i, y, 0.5)
            if y > floor + 2 and (i + y) % 4 == 0 or y > floor + 2 and (i - y) % 4 == 0:
                c = mix("#4e7a63", c, 0.25)
            L.put(cx + i, y, c)
    L.rect(cx - 35, floor, 71, 2, cream)
    L.rect(cx - 35, floor + 2, 71, 1, red)
    # Steps
    for k in range(5):
        L.rect(cx - 7 - k, floor + 3 + k * 2, 15 + k * 2, 1, "#ffffff")
        L.rect(cx - 7 - k, floor + 4 + k * 2, 15 + k * 2, 1, "#c3b090")
    # See-through interior shade
    for y in range(eave, floor):
        for i in range(-30, 31):
            if y < eave + 9 and abs(i) < 30:
                L.tint(cx + i, y, "#23413f", 0.55)
            else:
                L.tint(cx + i, y, "#2d5a4b", 0.28)
    # Railing
    for i in range(-32, 33):
        L.put(cx + i, floor - 8, cream)
        L.put(cx + i, floor - 1, cream)
        if i % 2 == 0 and abs(i) > 6:
            L.rect(cx + i, floor - 7, 1, 6, shade)
    L.rect(cx - 6, floor - 8, 13, 8, "#5f8a6a")
    # Posts and scallops
    for i, w in ((-32, 2), (-20, 2), (-8, 2), (7, 2), (19, 2), (31, 2)):
        L.rect(cx + i, eave, 1, floor - eave, cream)
        L.rect(cx + i + 1, eave, w - 1, floor - eave, shade)
        L.rect(cx + i, floor - 11, 2, 1, red)
        L.rect(cx + i, eave + 10, 2, 1, red)
    for i in range(-32, 33):
        d = min(abs(i - p) for p in (-32, -20, -8, 7, 19, 31))
        drop = 7 - int(math.sqrt(max(0, 36 - (6 - d) ** 2))) if d < 6 else 1
        for j in range(max(1, drop)):
            L.put(cx + i, eave + 1 + j, cream if j < drop - 1 else red)
    # Roof, eave to cupola
    apex = eave - 22
    for y in range(apex, eave + 1):
        t = (y - apex) / (eave - apex)
        k = 7 + 31 * t ** 1.25
        for i in range(-int(k), int(k) + 1):
            u = (i + k) / (2 * k)
            facet = (0.95, 0.72, 0.5, 0.26)[min(3, int(u * 4))]
            v = facet + (0.1 if y % 3 == 0 else -0.04)
            L.put(cx + i, y, ramp(["#4a3a4a", "#76505a", "#a56a63", "#d59a7c"], v, cx + i, y, 0.4))
        if y == eave:
            L.rect(cx - 38, y, 77, 2, cream)
            L.rect(cx - 38, y + 2, 77, 1, green)
    for i in range(-38, 39, 3):
        L.put(cx + i, eave + 3, cream)
    # Cupola
    L.rect(cx - 6, apex - 7, 13, 8, cream)
    for i in (-5, -2, 1, 4):
        L.rect(cx + i, apex - 6, 2, 6, green)
    for j in range(8):
        k = 1 + int(8 * (j / 7) ** 1.3)
        for i in range(-k, k + 1):
            L.put(cx + i, apex - 15 + j, ramp(["#5a4250", "#a56a63", "#e2a884"], 0.8 - (i + k) / (2 * k) * 0.7, cx + i, j))
    L.rect(cx, apex - 21, 1, 6, cream)
    L.put(cx, apex - 22, "#ffd35a")


def bed(L, cx, cy, rx, ry, cols, seed):
    """Victorian carpet bed: leafy rim, rows of blooms."""
    for y in range(cy - ry - 2, cy + ry + 2):
        for x in range(cx - rx, cx + rx + 1):
            d = math.hypot((x - cx) / rx, (y - cy) / ry)
            if d > 1:
                continue
            if d > 0.86:
                c = ramp(DARK, 0.65 + (hash2(x, y, seed) - 0.5) * 0.7, x, y)
            elif 0.42 < d < 0.54:
                c = ramp(["#d8e6c0", "#ffffff"], hash2(x, y, seed + 3), x, y)
            else:
                h = hash2(x, y, seed + 5)
                c = rgb(cols[int(h * 2.99)]) if h > 0.16 else rgb("#2f7a4c")
                if hash2(x, y, seed + 8) < 0.16:
                    c = mix(c, "#1e5a41", 0.6)
            L.put(x, y, c, (0, 0, 20))


def lamp(L, x, y):
    L.rect(x, y - 24, 1, 24, "#1f3d3a")
    L.rect(x - 1, y - 1, 3, 1, "#1f3d3a")
    L.rect(x - 1, y - 28, 3, 4, "#fff6d8")
    L.rect(x - 2, y - 29, 5, 1, "#1f3d3a")
    L.put(x, y - 30, "#1f3d3a")


def duck(L, x, y, f):
    fx = (60, 0, 0)
    L.rect(x - 3, y, 7, 2, "#8b6b55", fx)
    L.rect(x - 2, y + 1, 5, 1, "#5f4a44", fx)
    L.rect(x + 3 * f, y - 2, 2, 2, "#1f7a5a", fx)
    L.put(x + 5 * f + (0 if f > 0 else 1), y - 1, "#ffb52e", fx)
    L.rect(x - 5, y + 2, 11, 1, "#c9ecd0", fx)
