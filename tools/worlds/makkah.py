"""Makkah before dawn. The Clock Tower over layered mountains, lights still on."""
from px import *


def paint():
    S, C, M, N = Layer(), Layer(), Layer(), Layer()
    sky(S, [(0, "#071a33"), (40, "#0c3150"), (82, "#17596e"), (112, "#4c8d86"), (130, "#c9b98c"), (146, "#ffc98b"), (160, "#ffdba6")])
    glow(S, 318, 138, 120, "#ffcf8f", 0.55, 1.5)
    stars(S, 70, 78, 5)
    clouds(C, 8, 84, ["#0f3a56", "#1b5268", "#3f7d80", "#97a78a", "#f2bd8c"], 21, cover=0.45, sx=0.010, sy=0.07)
    clouds(C, 88, 132, ["#3b7a7d", "#86a08a", "#e6b688", "#ffdca4"], 63, cover=0.5, sx=0.014, sy=0.12)

    ridge(M, 140, 20, 0.011, 4, ["#2f6f78", "#3f8083", "#66988b"], "#e9c496", light=-1, bottom=172, hz=0.75)
    ridge(M, 147, 30, 0.013, 11, ["#164a5c", "#205b69", "#397475", "#6f9384"], "#6d9c90", light=-1, bottom=184, hz=0.65,
          shape=lambda x: 16 * smooth(250, 400, x) + 9 * smooth(120, 0, x))

    # The hills carry whole neighbourhoods.
    hs = ridge(M, 160, 24, 0.016, 23, ["#0c2e42", "#123c4e", "#1c4d5a", "#33656a"], "#1d5560", light=-1, bottom=206, hz=0.5,
               shape=lambda x: 20 * smooth(286, 410, x) + 15 * smooth(96, 0, x))
    homes = random.Random(19)
    for row in range(13):
        x = homes.randint(-4, 0)
        while x < W:
            w = homes.randint(4, 8)
            side = max(smooth(128, 44, x), smooth(276, 336, x))
            y = int(hs[min(W - 1, max(0, x))] + 9 + row * 4 + homes.randint(-1, 1))
            if homes.random() < side * (0.35 + row * 0.055) and y < 196:
                h = homes.randint(5, 8)
                f = mix(mix("#2c6269", "#6f9a8c", homes.random()), "#153d4d", row * 0.045)
                tower(M, x, y - h + 4, w, h, f, mix(f, "#0a2436", 0.5), "#ffd58a", 0.3, x + row * 31, sw=2, gx=2, gy=3, top=mix(f, "#d8d0a4", 0.45))
            x += w - 1

    clock_tower(M, 214, 178)

    # The Haram's minarets and lit arcades sit low, in front of the towers.
    for y in range(166, 184):
        for x in range(96, 322):
            if y == 166 and (x // 4) % 2:
                continue
            v = 0.8 - (y - 166) / 24
            M.put(x, y, ramp(["#3a5a5c", "#a08c66", "#e8c587", "#fff0c4"], v, x, y))
    for x in range(98, 320, 5):
        M.rect(x, 172, 3, 9, "#6c5a45")
        M.put(x + 1, 171, "#6c5a45")
        M.put(x + 1, 175, "#ffdf95", (0, 40, 0))
        M.put(x + 1, 176, "#ffe9b4")
    for x in (104, 118, 146, 284, 306, 318):
        minaret(M, x, 168, 38 if x in (118, 306) else 32)

    # Near rooftops
    r = random.Random(8)
    x = 0
    while x < W:
        w = r.randint(9, 22)
        h = r.randint(8, 20) + int(10 * smooth(120, 0, x) + 12 * smooth(300, W, x))
        f = mix("#0d2a3b", "#1d4552", r.random())
        tower(N, x, 200 - h, w, 60, f, mix(f, "#04121f", 0.45), "#ffc873", 0.2, x, gx=3, gy=4, top=mix(f, "#7fa893", 0.4))
        k = r.random()
        if k < 0.3:
            N.rect(x + 2, 200 - h - 3, 4, 3, mix(f, "#7fa893", 0.25))
            N.rect(x + 5, 200 - h - 3, 1, 3, mix(f, "#04121f", 0.4))
        elif k < 0.5:
            for i, j in ((0, 2), (1, 1), (1, 0), (2, 0), (3, -1)):
                N.put(x + 4 + i, 200 - h - 3 + j, "#8fb3a2")
        elif k < 0.62:
            N.rect(x + 3, 200 - h - 7, 1, 7, mix(f, "#04121f", 0.2))
        x += w
    return S, C, M, N


def minaret(L, x, y, h):
    lit, mid, sh = "#fff3d2", "#e3cfa0", "#8f8a72"
    for i in range(h):
        w = 3 if i < h * 0.55 else 1
        for k in range(-(w // 2), w // 2 + 1):
            L.put(x + k, y - i, lit if k < 0 else (mid if k == 0 else sh))
    for b in (int(h * 0.32), int(h * 0.55), int(h * 0.78)):
        w = 2 if b < h * 0.6 else 1
        L.rect(x - w, y - b, w * 2 + 1, 1, "#ffffff")
        L.rect(x - w, y - b + 1, w * 2 + 1, 1, "#a8956c")
        L.put(x, y - b - 1, "#ffdf95", (0, 60, 0))
    L.put(x, y - h, "#ffdf95")
    L.put(x, y - h - 1, "#ffdf95")


def spike(L, cx, top, y, w, cols):
    """Pointed roof."""
    for j in range(top, y):
        t = (j - top) / max(1, y - top)
        k = int(w / 2 * t ** 1.4 + 0.5)
        for i in range(-k, k + 1):
            L.put(cx + i, j, cols[0] if i < 0 else cols[1])


def clock_tower(L, cx, base):
    warm, face, face2, side, rib = "#ffdf9a", "#c9a877", "#a88a63", "#4f5c58", "#7f7355"

    def block(x, y, w, h, bright):
        for j in range(h):
            for i in range(w):
                u = i / max(1, w - 1)
                v = 0.72 - u * 0.5 + bright * (j / h) * 0.45
                c = ramp([side, "#776c55", face2, face, warm], v, x + i, y + j, 0.6)
                if i % 3 == 1:
                    c = mix(c, "#2b3f45", 0.45)
                    if hash2(x + i, y + j, 31) < 0.22:
                        c = rgb("#ffe7a8")
                L.put(x + i, y + j, c, (0, 40, 0) if i % 3 == 1 else None)

    # Three pairs of flanking towers step down from the middle.
    for off, w, top in ((66, 16, 124), (47, 17, 113), (27, 18, 101)):
        for s in (-1, 1):
            x = cx + s * off - w // 2
            block(x, top, w, base - top, 0.6)
            L.rect(x - 1, top, w + 2, 2, "#e9cf97")
            L.rect(x + 2, top - 4, w - 4, 4, face2)
            spike(L, x + w // 2, top - 15, top - 4, w - 5, ("#d9bd86", "#6f6a58"))
            L.put(x + w // 2, top - 16, warm)
    # Podium
    block(cx - 76, 150, 153, base - 150, 0.9)
    L.rect(cx - 76, 149, 153, 1, "#f1d9a0")
    # Shaft
    w = 28
    block(cx - w // 2, 74, w, base - 74, 0.5)
    for j in range(78, base, 14):
        L.rect(cx - w // 2, j, w, 1, "#e4c78f")
    # Clock housing
    hw, ht, hb = 36, 38, 75
    for j in range(ht, hb):
        for i in range(-hw // 2, hw // 2 + 1):
            u = (i + hw / 2) / hw
            L.put(cx + i, j, ramp(["#5a5c4e", "#9a8157", "#d3ae70", "#ffe2a0"], 0.85 - u * 0.55, cx + i, j, 0.5))
    L.rect(cx - 20, ht - 1, 41, 2, "#ffe9b5")
    L.rect(cx - 20, hb - 1, 41, 2, "#ffe9b5")
    L.rect(cx - 20, hb + 1, 41, 1, "#6b6047")
    cy = 57
    L.disc(cx, cy, 15, "#fff0bb")
    L.disc(cx, cy, 14, "#0f8a66")
    L.disc(cx, cy, 12, "#e9fff0", (0, 25, 0))
    for k in range(12):
        a = k * math.pi / 6
        L.put(round(cx + math.cos(a) * 10), round(cy + math.sin(a) * 10), "#0b7a5a")
    # Corner turrets, spire, crescent
    for s in (-1, 1):
        spike(L, cx + s * 17, 28, 37, 5, ("#ffe2a0", "#a88a63"))
        L.put(cx + s * 17, 27, warm)
    for j in range(10, 37):
        t = (j - 10) / 27
        k = int(1.2 + 10 * t ** 1.8)
        for i in range(-k, k + 1):
            L.put(cx + i, j, ramp(["#7a6a49", "#c29a5c", "#f3cd83", "#fff0bd"], 0.75 - (i + k) / (2 * k + 1) * 0.6 + (0.25 if j % 5 == 0 else 0), cx + i, j, 0.5))
    for i, j in ((-2, 5), (-2, 6), (-1, 7), (0, 8), (1, 7), (2, 6), (2, 5), (0, 9)):
        L.put(cx + i, j, "#fff3c8")
    # Air glow around the clock
    for y in range(34, 84):
        for x in range(cx - 34, cx + 35):
            d = math.hypot(x - cx, y - cy)
            if 15 < d < 32 and (1 - (d - 15) / 17) * 0.4 > dither(x, y):
                L.tint(x, y, "#b9ffd9", 0.16)


def hands(L, cx=214, cy=57):
    """Only for still images. On the site the clock shows the real time in Makkah."""
    L.line(cx, cy, cx - 5, cy + 4, "#0a5f48")
    L.line(cx, cy, cx + 1, cy - 8, "#0a5f48")
    L.disc(cx, cy, 1, "#0a5f48")
