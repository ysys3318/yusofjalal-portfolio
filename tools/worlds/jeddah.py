"""Jeddah, mid-afternoon. King Fahd's Fountain over a bright Red Sea."""
from px import *

HORIZON = 132
FX, FY = 192, 146  # foot of the fountain


def paint():
    S, C, M, N = Layer(), Layer(), Layer(), Layer()
    sky(S, [(0, "#1f86d6"), (34, "#3aa3e4"), (72, "#74c6ee"), (104, "#b3e2f0"), (126, "#e6f1e4"), (136, "#fff1cf")])
    glow(S, 330, 26, 110, "#fff6cf", 0.85, 1.0)
    S.disc(330, 26, 12, "#fff3bf")
    S.disc(330, 26, 10, "#fffdf0")
    cumulus(C, 66, 104, 62, 30, 3)
    cumulus(C, 372, 112, 58, 24, 9)
    cumulus(C, 262, 88, 34, 13, 14)
    clouds(C, 6, 58, ["#a9d8f0", "#d2ecf6", "#f4fbfb", "#ffffff"], 47, cover=0.40, sx=0.011, sy=0.09, lit="top")

    # Far shore
    for x in range(W):
        h = 2 + int(fbm(x * 0.05, 1, 5, 3) * 5)
        for y in range(HORIZON - h, HORIZON):
            M.put(x, y, mix("#8fc0cf", "#cfe0d6", (y - HORIZON + h) / h))
    r = random.Random(4)
    for x in range(228, W, 5):
        w, h = r.randint(3, 6), r.randint(4, 20) if x > 300 else r.randint(3, 10)
        tower(M, x, HORIZON - h, w, h, "#c4dbe0", "#93bccb", "#e9f5f3", 0.35, x, top="#e8f3ef")
    # Corniche skyline
    x = -2
    while x < 150:
        k = smooth(150, 20, x)
        w, h = r.randint(8, 15), int(r.randint(10, 22) + 34 * k * r.random())
        f = r.choice(["#fbf0dc", "#f4dfc2", "#ffffff", "#f3e6d4", "#e9d3b8"])
        f = mix(f, "#bfe0e6", 0.18)
        tower(M, x, HORIZON + 4 - h, w, h, f, mix(f, "#4f86a4", 0.42), "#5f9dba", 0.62, x, gx=2, gy=3, top="#ffffff")
        if r.random() < 0.35:
            M.rect(x + 2, HORIZON + 1 - h, w // 2, 3, mix(f, "#4f86a4", 0.25))
        x += w + r.choice((0, 0, 1))
    mosque(M, 128, HORIZON + 6)

    sea(M, S, C)
    # Promenade wall in front of the skyline
    for x in range(0, 172):
        top = HORIZON + 4 + int(smooth(172, 60, x) * 6)
        if x > 150 and x % 2:
            top += 1
        for y in range(top, top + 6 + int(smooth(160, 0, x) * 4)):
            v = 0.95 if y == top else 0.6 if y < top + 3 else 0.25
            M.put(x, y, ramp(["#9a8f86", "#d7c6ab", "#f6ead0", "#ffffff"], v - (0.2 if x % 7 == 0 and y > top else 0), x, y, 0.4))
    for i, x in enumerate((10, 27, 46, 63, 84, 101)):
        palm(M, x, HORIZON + 11 - i // 2, 17 - i, ["#17604f", "#2f8a5a", "#69b765", "#b9dd7a"], ("#7a5a3d", "#b58c5e"), 30 + i, 9 - i * 0.4)
    fountain_base(M)
    jet(M)
    boat(M, 268, 143, 12)
    boat(M, 306, 138, 7)
    boat(M, 242, 137, 5)

    # Near edge: coral rock and palms framing the right side
    for x in range(W):
        h = 10 + fbm(x * 0.05, 2, 71, 4) * 22 + 18 * smooth(320, 416, x) + 8 * smooth(80, 0, x)
        top = int(H - h)
        for y in range(top, H):
            f = fbm(x * 0.12, y * 0.2, 73, 3)
            v = 0.75 - (y - top) / 34 + (f - 0.5) * 1.5 + (0.25 if y - top < 2 else 0)
            N.put(x, y, ramp(["#6f6660", "#a7937d", "#d9c39d", "#f5e8c8"], v, x, y))
    palm(N, 396, 214, 92, ["#0f5146", "#1f7a50", "#4da35a", "#a5d46d"], ("#6e5038", "#a87f55"), 5, 34, -10, 160)
    palm(N, 366, 218, 58, ["#0f5146", "#1f7a50", "#4da35a", "#a5d46d"], ("#6e5038", "#a87f55"), 6, 25, 8, 160)
    return S, C, M, N


def cumulus(L, cx, base, rx, ry, seed):
    r = random.Random(seed)
    cols = ["#9fcbe4", "#c5e2ef", "#e7f4f7", "#ffffff"]
    blobs = [(cx + r.uniform(-1, 1) * rx, r.uniform(0, 1), r.uniform(0.3, 0.62) * ry) for _ in range(26)]
    blobs = [(x, base - b * 0.55 - t * ry * (1 - ((x - cx) / rx) ** 2), b) for x, t, b in blobs]
    blobs.sort(key=lambda b: b[1])
    for bx, by, b in blobs:
        for j in range(int(by - b - 1), min(base, int(by + b + 2))):
            for i in range(int(bx - b * 1.25 - 1), int(bx + b * 1.25 + 2)):
                dx, dy = (i - bx) / (b * 1.25), (j - by) / b
                if dx * dx + dy * dy > 1 - hash2(i // 2, j, seed) * 0.16:
                    continue
                v = 0.62 + (dx * 0.5 - dy * 0.75) * 0.5 + ((base - j) / ry - 0.6) * 0.3
                L.put(i, j, ramp(cols, v, i, j, 0.5))


def mosque(L, x, y):
    w, sh, tq = "#ffffff", "#b7d3da", "#3fc0c0"
    L.rect(x - 13, y - 12, 26, 12, w)
    L.rect(x + 7, y - 12, 6, 12, sh)
    for i in range(-11, 12, 4):
        L.rect(x + i, y - 8, 2, 6, "#6fb2c4")
    for j in range(8):
        k = int(math.sqrt(max(0, 64 - (7 - j) ** 2)) * 0.95)
        for i in range(-k, k + 1):
            L.put(x + i, y - 20 + j, tq if i < k * 0.3 else "#2590a0")
    L.line(x - 5, y - 17, x - 3, y - 19, "#b6f1ea")
    L.rect(x, y - 23, 1, 3, "#f3d27a")
    for j in range(34):
        L.put(x + 17, y - j, w)
        L.put(x + 18, y - j, sh)
        if j < 20:
            L.put(x + 16, y - j, w)
    L.rect(x + 15, y - 21, 5, 1, sh)
    L.rect(x + 16, y - 29, 4, 1, sh)
    L.put(x + 17, y - 35, "#f3d27a")
    L.put(x + 17, y - 36, "#f3d27a")
    for i in range(-15, 21, 3):
        L.rect(x + i, y, 1, 4, "#8fb3bb")
    L.rect(x - 15, y, 36, 1, "#eaf4f2")


def sea(M, S, C):
    cols = ["#0f86ad", "#169cb9", "#2bb6c4", "#5fd0cf", "#a4e8da"]
    for y in range(HORIZON, H):
        t = (y - HORIZON) / (H - HORIZON)
        for x in range(W):
            n = fbm(x * 0.03 / (0.35 + t), y * 0.6, 12, 3)
            band = fbm(x * 0.008, y * 0.05, 19, 2)
            v = 0.12 + t * 0.55 + (n - 0.5) * 0.8 + (band - 0.5) * 0.5
            c = ramp(cols, v, x, y, 0.7)
            if y == HORIZON:
                c = rgb("#c9ecea")
            k = abs(x - 318) / (22 + t * 90)
            if k < 1 and hash2(x // 3, y, 8) < (1 - k) * 0.45:
                c = mix(c, "#fffbe0", 0.85)
            elif hash2(x // 4, y, 9) < 0.035 * (0.4 + t):
                c = mix(c, "#ffffff", 0.7)
            M.put(x, y, c, (190, 0, 0))
    # Mirror the skyline
    for y in range(HORIZON + 8, HORIZON + 40):
        d = y - HORIZON - 8
        for x in range(0, 176):
            p = M.get(x + round((noise(x * 0.2, y, 3) - 0.5) * 4), HORIZON + 3 - d)
            if p and hash2(x // 4, y, 5) < 0.6 - d * 0.012:
                M.tint(x, y, p, 0.42)


def fountain_base(L):
    x, y = FX, FY
    L.rect(x - 11, y + 1, 23, 2, "#ffffff")
    L.rect(x - 13, y + 3, 27, 3, "#d8cbb2")
    L.rect(x + 5, y + 3, 9, 3, "#a89a88")
    # The pedestal echoes a mabkhara, the Hejazi incense burner.
    for j, k in enumerate((7, 6, 4, 3, 3, 4, 6)):
        for i in range(-k, k + 1):
            L.put(x + i, y - 6 + j, "#f7edd6" if i < k * 0.3 else "#bda98a")
    for i in range(-14, 15):
        if hash2(i, 1, 2) < 0.7:
            L.put(x + i, y + 6 + (i % 2), "#eafcf8", (190, 0, 0))


def jet(L):
    """Still frame of the plume. The site animates spray over it."""
    top, foot = 24, FY - 6
    for y in range(top - 6, foot):
        t = (foot - y) / (foot - top)
        core = 0.7 + 2.6 * smooth(0.35, 0.95, t)
        crown = 9 * smooth(0.72, 0.97, t) * (1 - smooth(0.98, 1.05, t))
        for x in range(FX - 22, FX + 70):
            d = x - FX
            g = noise(x * 0.3, y * 0.14, 6)
            v = 0.0
            if abs(d - 0.5) <= core and t < 1.0:
                v = 1.05 - abs(d - 0.5) / (core + 1) * 0.35
            if abs(d - 1) < crown + core:
                v = max(v, (1 - abs(d - 1) / (crown + core)) * 0.95 * (0.5 + 0.7 * g))
            if d > 0 and t < 1.02:
                # Mist falls away downwind and thins as it drops.
                far = 6 + 46 * max(0.0, 1 - t) ** 0.6 * smooth(0.0, 0.12, t)
                q = d / far
                if q < 1:
                    v = max(v, (1 - q) ** 1.2 * 0.62 * (0.35 + 0.85 * g) * smooth(-0.05, 0.3, t))
            if v > dither(x, y) * 0.95 + 0.05:
                p = L.get(x, y)
                a = clamp(0.5 + v * 0.55)
                # 253 in blue marks spray, which the shader keeps moving.
                L.put(x, y, mix(p, "#ffffff", a) if p else mix("#cdebf6", "#ffffff", v * 1.2), (0, 0, 253))


def boat(L, x, y, s):
    for j in range(s):
        k = int(j * 0.62)
        for i in range(k + 1):
            L.put(x + 1 + i, y - s + j, "#ffffff" if i < k * 0.6 + 1 else "#cfe4e6")
        for i in range(int(j * 0.4) + 1):
            L.put(x - 1 - i, y - s + j, "#ffe3bd")
    L.rect(x - int(s * 0.5), y, int(s * 1.2) + 1, 1, "#f9fbf7")
    L.rect(x - int(s * 0.35), y + 1, int(s * 0.95) + 1, 1, "#c25b45")
