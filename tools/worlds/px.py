"""A tiny pixel-painting kit. Everything is drawn one real pixel at a time at 416 x 234."""
import math
import random

W, H = 416, 234

BAYER = [
    [0, 32, 8, 40, 2, 34, 10, 42], [48, 16, 56, 24, 50, 18, 58, 26],
    [12, 44, 4, 36, 14, 46, 6, 38], [60, 28, 52, 20, 62, 30, 54, 22],
    [3, 35, 11, 43, 1, 33, 9, 41], [51, 19, 59, 27, 49, 17, 57, 25],
    [15, 47, 7, 39, 13, 45, 5, 37], [63, 31, 55, 23, 61, 29, 53, 21],
]


def dither(x, y):
    return (BAYER[y & 7][x & 7] + 0.5) / 64


def rgb(h):
    if not isinstance(h, str):
        return tuple(h)
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def mix(a, b, t):
    a, b = rgb(a), rgb(b)
    t = max(0.0, min(1.0, t))
    return tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))


def clamp(v, a=0.0, b=1.0):
    return a if v < a else b if v > b else v


def smooth(a, b, v):
    t = clamp((v - a) / (b - a))
    return t * t * (3 - 2 * t)


def hash2(x, y, s=0):
    n = (x * 374761393 + y * 668265263 + s * 1442695041) & 0xFFFFFFFF
    n = ((n ^ (n >> 13)) * 1274126177) & 0xFFFFFFFF
    return ((n ^ (n >> 16)) & 0xFFFFFF) / 0xFFFFFF


def noise(x, y, s=0):
    xi, yi = math.floor(x), math.floor(y)
    fx, fy = x - xi, y - yi
    fx, fy = fx * fx * (3 - 2 * fx), fy * fy * (3 - 2 * fy)
    a = hash2(xi, yi, s) + (hash2(xi + 1, yi, s) - hash2(xi, yi, s)) * fx
    b = hash2(xi, yi + 1, s) + (hash2(xi + 1, yi + 1, s) - hash2(xi, yi + 1, s)) * fx
    return a + (b - a) * fy


def fbm(x, y, s=0, o=4):
    v, a, t = 0.0, 0.5, 0.0
    for i in range(o):
        v += a * noise(x, y, s + i * 17)
        t += a
        a *= 0.5
        x, y = x * 2.03, y * 2.03
    return v / t


def ramp(colors, v, x, y, spread=1.0):
    """Pick from a palette, dithering between neighbours."""
    n = len(colors) - 1
    f = clamp(v) * n
    i = int(f)
    if i >= n:
        return rgb(colors[n])
    d = (f - i - 0.5) / max(spread, 1e-6) + 0.5
    return rgb(colors[i + 1] if d > dither(x, y) else colors[i])


class Layer:
    """RGBA pixels plus an effect map. Effects: r water, g light flicker, b sway."""

    def __init__(self):
        self.c = [[None] * W for _ in range(H)]
        self.f = [[(0, 0, 0)] * W for _ in range(H)]

    def put(self, x, y, c, fx=None):
        x, y = int(x), int(y)
        if 0 <= x < W and 0 <= y < H:
            self.c[y][x] = rgb(c)
            self.f[y][x] = fx or (0, 0, 0)

    def get(self, x, y):
        x, y = int(x), int(y)
        return self.c[y][x] if 0 <= x < W and 0 <= y < H else None

    def rect(self, x, y, w, h, c, fx=None):
        for j in range(int(y), int(y + h)):
            for i in range(int(x), int(x + w)):
                self.put(i, j, c, fx)

    def line(self, x0, y0, x1, y1, c, fx=None):
        n = int(max(abs(x1 - x0), abs(y1 - y0), 1))
        for i in range(n + 1):
            self.put(round(x0 + (x1 - x0) * i / n), round(y0 + (y1 - y0) * i / n), c, fx)

    def disc(self, cx, cy, r, c, fx=None):
        for j in range(int(cy - r - 1), int(cy + r + 2)):
            for i in range(int(cx - r - 1), int(cx + r + 2)):
                if (i - cx) ** 2 + (j - cy) ** 2 <= r * r + 0.3:
                    self.put(i, j, c, fx)

    def tint(self, x, y, c, a):
        p = self.get(x, y)
        if p:
            self.c[int(y)][int(x)] = mix(p, c, a)


def sky(L, stops, spread=0.9, steps=5):
    """Banded, dithered vertical gradient. stops: [(y, colour)]."""
    cols, ys = [], []
    for (ya, a), (yb, b) in zip(stops, stops[1:]):
        for i in range(steps):
            cols.append(mix(a, b, i / steps))
            ys.append(ya + (yb - ya) * i / steps)
    cols.append(rgb(stops[-1][1]))
    ys.append(stops[-1][0])
    for y in range(H):
        k = 0
        while k < len(ys) - 1 and ys[k + 1] <= y:
            k += 1
        for x in range(W):
            if k >= len(ys) - 1:
                L.put(x, y, cols[-1])
                continue
            t = (y - ys[k]) / max(1e-6, ys[k + 1] - ys[k])
            t = (t - 0.5) / spread + 0.5
            L.put(x, y, cols[k + 1] if t > dither(x, y) else cols[k])


def glow(L, cx, cy, r, c, amount, squash=1.0, steps=7):
    for y in range(H):
        for x in range(W):
            d = math.hypot(x - cx, (y - cy) * squash) / r
            if d < 1:
                v = (1 - d) ** 2 * steps
                v = int(v) + (1 if v - int(v) > dither(x, y) else 0)
                L.tint(x, y, c, amount * v / steps)


def stars(L, n, ymax, seed, cols=("#ffffff", "#c9d8ff", "#ffe9c9")):
    r = random.Random(seed)
    for _ in range(n):
        x, y = r.randrange(W), int(r.random() ** 1.5 * ymax)
        c = mix(L.get(x, y), r.choice(cols), r.choice((0.35, 0.6, 1)))
        L.put(x, y, c, (0, 150, 0))


def clouds(L, y0, y1, cols, seed, cover=0.5, sx=0.012, sy=0.075, lit="bottom", soft=0.14, wrap=True):
    """Long stepped streaks. cols go from shaded to lit."""
    def dens(x, y):
        def d(px):
            wx = fbm(px * 0.02, y * 0.05, seed + 5, 2) * 26
            return fbm((px + wx) * sx, y * sy, seed, 5)
        v = d(x)
        if wrap:
            e = smooth(W - 90, W, x)
            v = v * (1 - e) + d(x - W) * e
        env = smooth(y0, y0 + (y1 - y0) * 0.25, y) * (1 - smooth(y1 - (y1 - y0) * 0.25, y1, y))
        return v * (0.55 + 0.45 * env) - (1 - env) * 0.25
    g = [[dens(x // 2 * 2, y) for x in range(W)] for y in range(H)]
    th = 1 - cover
    for y in range(max(0, y0), min(H, y1)):
        for x in range(W):
            v = g[y][x] - th
            if v <= 0:
                continue
            if v < soft * 0.3 and dither(x, y) > v / (soft * 0.3):
                continue
            o = 3 if lit == "bottom" else -3
            edge = v - (g[min(H - 1, max(0, y + o))][x] - th)
            s = 0.42 + edge * 5.5 + (0.12 if v < soft * 0.6 else -0.05) + (hash2(x // 3, y, seed) - 0.5) * 0.12
            L.put(x, y, ramp(cols, s, x, y, 0.7))


def ridge(L, base, amp, freq, seed, cols, haze, light=1, bottom=H, hz=0.75, rough=1.0, shape=None):
    """A mountain layer with lit and shaded facets that sinks into haze."""
    hs = []
    for x in range(W):
        n = fbm(x * freq, 3.7, seed, 5)
        n = n * 0.7 + (1 - abs(2 * noise(x * freq * 2.2, 9.1, seed + 3) - 1)) * 0.3
        h = base - amp * (n - 0.35) * 1.6 - (shape(x) if shape else 0)
        hs.append(h)
    for x in range(W):
        top = round(hs[x])
        for y in range(max(0, top), bottom):
            d = y - top
            u = x + light * d * 0.75
            f = fbm(u * 0.09 * rough, y * 0.035 * rough, seed + 40, 3)
            sl = hs[min(W - 1, x + 2)] - hs[max(0, x - 2)]
            v = 0.42 + (f - 0.5) * 1.9 - light * sl * 0.09 + (0.22 if d < 2 else 0)
            c = ramp(cols, v, x, y, 0.6)
            t = clamp(d / max(1, bottom - top)) * hz
            q = round(t * 6 + dither(x, y) - 0.5) / 6
            L.put(x, y, mix(c, haze, q))
    return hs


def tower(L, x, y, w, h, face, side, win=None, lit=0.4, seed=0, sw=None, gx=2, gy=3, top=None, dark=None, margin=1):
    """A building with a lit face, a shaded side and a window grid."""
    sw = max(1, w // 4) if sw is None else sw
    L.rect(x, y, w - sw, h, face)
    L.rect(x + w - sw, y, sw, h, side)
    if top:
        L.rect(x, y, w, 1, top)
    if win:
        for j in range(int(y) + 2, int(y + h) - 1, gy):
            for i in range(int(x) + margin, int(x + w - sw) - margin + 1, gx):
                r = hash2(i, j, seed)
                if r < lit:
                    L.put(i, j, win if r < lit * 0.75 else mix(win, face, 0.45), (0, 70 if hash2(i, j, seed + 9) > 0.7 else 0, 0))
                elif dark:
                    L.put(i, j, dark)


def palm(L, x, y, h, cols, trunk, seed=0, size=13, lean=0, sway=90):
    """cols: dark to lit fronds. x, y is the foot of the trunk."""
    r = random.Random(seed)
    tx, ty = x + lean, y - h
    for i in range(int(h) + 1):
        t = i / h
        px = x + lean * t * t
        w = 2 if h > 18 else 1
        for k in range(w):
            c = trunk[0] if (k == 0) else trunk[1]
            if i % 3 == 0:
                c = mix(c, trunk[0], 0.5)
            L.put(round(px) + k, y - i, c, (0, 0, int(sway * 0.35 * t * t)))
    n = 13
    # Outer fronds first, then the ones that reach up and catch the light.
    order = sorted(range(n), key=lambda i: -abs(i - (n - 1) / 2))
    for k in order:
        a = math.pi * (-0.16 + 1.32 * k / (n - 1)) + r.uniform(-0.09, 0.09)
        up = max(0.0, math.sin(a))
        ln = size * r.uniform(0.86, 1.1) * (1 - 0.12 * up)
        steps = int(ln * 1.8)
        droop = ln * (0.34 + 0.34 * (1 - up)) * abs(math.cos(a)) + ln * 0.08
        for i in range(steps + 1):
            t = i / steps
            fx = tx + math.cos(a) * ln * (t - 0.1 * t * t)
            fy = ty - math.sin(a) * ln * 0.86 * t + droop * t * t
            leaf = math.sin(math.pi * min(1, 0.08 + t * 0.95)) * size * (0.30 - 0.12 * up)
            sx = 1 if math.cos(a) > 0 else -1
            for j in range(int(leaf) + 1):
                if j > 0 and (i + j) % 3 == 0 and hash2(i, j, seed) < 0.75:
                    continue
                v = 0.98 - j / max(1, leaf) * 0.62 - 0.3 * (1 - up) + (hash2(i, j, seed + 3) - 0.5) * 0.3
                q = ramp(cols, v, int(fx), int(fy) + j, 0.5)
                f = (0, 0, int(sway * (0.35 + 0.65 * t)))
                L.put(fx + sx * 0.45 * j, fy + j, q, f)
                if up > 0.55 and j:
                    L.put(fx + sx * 0.8 * j, fy + j * 0.35, q, f)


def foliage(L, cx, cy, rx, ry, cols, seed, n=60, br=(3, 7), light=(-0.55, -0.8), sway=60, noise_amt=0.35, flat=0.75):
    """A tree crown built from overlapping leaf clumps, back to front."""
    r = random.Random(seed)
    blobs = []
    for _ in range(n):
        a, d = r.random() * math.tau, math.sqrt(r.random())
        blobs.append((cx + math.cos(a) * d * rx, cy + math.sin(a) * d * ry, r.uniform(*br)))
    blobs.sort(key=lambda b: -(b[1]) + r.uniform(-ry, ry) * 0.35)
    for bx, by, b in blobs:
        glob = -((bx - cx) / rx * light[0] * -1 + (by - cy) / ry * light[1] * -1) * 0.28
        for j in range(int(by - b * flat - 1), int(by + b * flat + 2)):
            for i in range(int(bx - b - 1), int(bx + b + 2)):
                dx, dy = (i - bx) / b, (j - by) / (b * flat)
                d = dx * dx + dy * dy
                jag = hash2(i, j, seed) * 0.45
                if d > 1 - jag * 0.8:
                    continue
                v = 0.42 + glob + (dx * light[0] + dy * light[1]) * 0.42 + (hash2(i // 2, j, seed + 7) - 0.5) * noise_amt
                L.put(i, j, ramp(cols, v, i, j, 0.55), (0, 0, sway))


def water(L, y0, y1, cols, seed, source=None, mirror=0.55, squash=1.0, glints=None, fx=170, x0=0, x1=W, inside=None):
    """Rippled water that mirrors whatever is painted above its waterline."""
    for y in range(y0, y1):
        d = y - y0
        for x in range(x0, x1):
            if inside and not inside(x, y):
                continue
            t = d / max(1, y1 - y0)
            n = fbm(x * 0.035 / (0.4 + t), y * 0.55, seed, 3)
            c = ramp(cols, t * 0.75 + (n - 0.5) * 0.9 + 0.1, x, y, 0.7)
            if source:
                j = noise(x * 0.12, y * 0.9, seed + 2) - 0.5
                sx = min(W - 1, max(0, int(x + j * (2 + d * 0.25))))
                sy = int(y0 - 1 - d * squash)
                p = None
                for S in source:
                    if sy >= 0 and S.c[sy][sx]:
                        p = S.c[sy][sx]
                        break
                if p:
                    keep = mirror * (1 - t * 0.6)
                    if hash2(x // 4, y, seed + 6) < 0.78:
                        c = mix(c, p, keep)
            if glints and hash2(x // 3, y, seed + 11) < glints[1] * (0.35 + t):
                c = mix(c, glints[0], 0.55)
            L.put(x, y, c, (fx, 0, 0))
