// Every object is lofted from rounded rectangles. Units are centimetres.
const C = 8; // segments per corner

const outline = ({ w, d, r = 0.01, x = 0, z = 0 }, seg) => {
  const pts = [];
  r = Math.max(0.004, Math.min(r, w / 2, d / 2));
  for (let q = 0; q < 4; q++) {
    const sx = q === 0 || q === 3 ? 1 : -1, sz = q < 2 ? 1 : -1;
    for (let k = 0; k <= seg; k++) {
      const a = (q + k / seg) * Math.PI / 2, c = Math.cos(a), s = Math.sin(a);
      pts.push([x + sx * (w / 2 - r) + r * c, z + sz * (d / 2 - r) + r * s, c, s]);
    }
  }
  return pts;
};
const inset = (s, i) => ({ ...s, w: s.w - i * 2, d: s.d - i * 2, r: Math.max(0.004, (s.r ?? 0) - i) });

export class Mesh {
  constructor() { this.v = []; this.i = []; }
  get count() { return this.v.length / 6; }
  vert(p, n) { this.v.push(...p, ...n); return this.count - 1; }

  // rings: [shape, y, [outward, up]?]. Rings in one call share smooth normals.
  skin(rings, seg = C) {
    const lines = rings.map(([s, y, n], k) => {
      const pts = outline(s, seg);
      if (!n) {
        let o = 0, u = 0;
        for (const j of [k - 1, k]) {
          if (j < 0 || j >= rings.length - 1) continue;
          const [a, ya] = rings[j], [b, yb] = rings[j + 1];
          const di = (a.w - b.w) / 2, dy = yb - ya, l = Math.hypot(di, dy) || 1;
          o += dy / l; u += di / l;
        }
        const l = Math.hypot(o, u) || 1;
        n = [o / l, u / l];
      }
      return pts.map(([x, z, nx, nz]) => this.vert([x, y, z], [nx * n[0], n[1], nz * n[0]]));
    });
    for (let k = 0; k < lines.length - 1; k++) {
      const a = lines[k], b = lines[k + 1];
      for (let j = 0; j < a.length; j++) {
        const q = (j + 1) % a.length;
        this.i.push(a[j], b[j], a[q], a[q], b[j], b[q]);
      }
    }
    return this;
  }

  cap(shape, y, up = 1, seg = C) {
    const pts = outline(shape, seg), n = [0, up, 0];
    const m = this.vert([shape.x ?? 0, y, shape.z ?? 0], n);
    const ids = pts.map(([x, z]) => this.vert([x, y, z], n));
    ids.forEach((a, j) => this.i.push(m, a, ids[(j + 1) % ids.length]));
    return this;
  }

  // A closed slab with softened edges.
  slab(shape, y0, y1, e = 0.04, seg = C) {
    return this
      .cap(inset(shape, e), y0, -1, seg)
      .skin([[inset(shape, e), y0], [inset(shape, e * 0.3), y0 + e * 0.3], [shape, y0 + e], [shape, y1 - e], [inset(shape, e * 0.3), y1 - e * 0.3], [inset(shape, e), y1]], seg)
      .cap(inset(shape, e), y1, 1, seg);
  }

  quad(a, b, c, d, n) {
    const i = this.count;
    [a, b, c, d].forEach(p => this.vert(p, n));
    this.i.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }

  move(dx, dy, dz, from = 0) {
    for (let k = from * 6; k < this.v.length; k += 6) { this.v[k] += dx; this.v[k + 1] += dy; this.v[k + 2] += dz; }
    return this;
  }
}

/* ---------- MacBook ---------- */
export const MAC = {
  w: 30.4, d: 21.5, r: 1.2, deck: 0.86, lid: 0.42, hingeZ: -10.3, hingeY: 0.9,
  keys: { w: 27.5, d: 10.5, r: 0.42, z: -3.75 },
  // Display rectangle in lid space: x is centred, z runs up from the hinge.
  screen: { w: 29.0, z0: 1.28, z1: 20.46 },
};

const ROWS = [
  [1.55, ...Array(12).fill(1), 1],
  [...Array(13).fill(1), 1.55],
  [1.55, ...Array(13).fill(1)],
  [1.86, ...Array(11).fill(1), 1.86],
  [2.42, ...Array(10).fill(1), 2.42],
  [1, 1, 1, 1.25, 5.35, 1.25, 1, 1, 1, 1],
];
export const LEGENDS = [
  ['esc', 'F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7', 'F8', 'F9', 'F10', 'F11', 'F12', ''],
  ['`', ...'1234567890-=', 'delete'],
  ['tab', ...'QWERTYUIOP[]\\'],
  ['caps', ...'ASDFGHJKL;\'', 'return'],
  ['shift', ...'ZXCVBNM,./', 'shift'],
  ['fn', 'ctrl', 'opt', 'cmd', '', 'cmd', 'opt', '‹', '', '›'],
];

export function keyLayout() {
  const { w, d, z } = MAC.keys, gap = 0.27, pad = 0.2, out = [];
  const rowD = (d - pad * 2 - gap * 5) / 6;
  ROWS.forEach((row, j) => {
    const units = row.reduce((a, b) => a + b, 0), u = (w - pad * 2 - gap * (row.length - 1)) / units;
    let x = -w / 2 + pad;
    row.forEach((n, i) => {
      out.push({ x: x + n * u / 2, z: z - d / 2 + pad + rowD / 2 + j * (rowD + gap), w: n * u, d: rowD, label: LEGENDS[j][i] });
      x += n * u + gap;
    });
  });
  return out;
}

export function macBase() {
  const s = { w: MAC.w, d: MAC.d, r: MAC.r }, k = { w: MAC.keys.w, d: MAC.keys.d, r: MAC.keys.r, z: MAC.keys.z }, y = MAC.deck;
  const body = new Mesh()
    .cap(inset(s, 1.1), 0.1, -1)
    .skin([[inset(s, 1.1), 0.1], [inset(s, 0.5), 0.14], [inset(s, 0.16), 0.26], [inset(s, 0.02), 0.44], [s, 0.58], [s, y - 0.12], [inset(s, 0.03), y - 0.045], [inset(s, 0.09), y - 0.008], [inset(s, 0.13), y]])
    .skin([[inset(s, 0.13), y, [0, 1]], [k, y, [0, 1]]]);
  const well = new Mesh().skin([[k, y, [-1, 0.15]], [k, y - 0.13, [-1, 0.15]]]).cap(k, y - 0.13);
  for (const [x, z] of [[-13, -9], [13, -9], [-13, 9], [13, 9]]) well.slab({ w: 1.5, d: 1.5, r: 0.75, x, z }, 0, 0.13, 0.03, 5);
  // The barrel the lid turns on
  well.slab({ w: 24.6, d: 0.62, r: 0.2, z: MAC.hingeZ }, y - 0.3, y + 0.2, 0.16, 4);
  const keys = new Mesh();
  for (const q of keyLayout()) {
    const a = { w: q.w, d: q.d, r: 0.18, x: q.x, z: q.z };
    keys.skin([[a, y - 0.12], [a, y - 0.05], [inset(a, 0.02), y - 0.02], [inset(a, 0.06), y - 0.01]], 3).cap(inset(a, 0.06), y - 0.01, 1, 3);
  }
  return { body, well, keys };
}

export function macLid() {
  const zc = MAC.d / 2 + (-MAC.d / 2 - MAC.hingeZ);
  const s = { w: MAC.w, d: MAC.d, r: MAC.r, z: zc }, t = MAC.lid;
  const glass = { w: MAC.w - 0.36, d: MAC.d - 0.36, r: MAC.r - 0.18, z: zc };
  const shell = new Mesh()
    .skin([[glass, 0, [0, -1]], [inset(s, 0.06), 0, [0, -1]]])
    .skin([[inset(s, 0.06), 0], [inset(s, 0.015), 0.03], [s, 0.08], [s, t - 0.17], [inset(s, 0.05), t - 0.07], [inset(s, 0.16), t - 0.015], [inset(s, 0.3), t]]);
  const back = new Mesh().cap(inset(s, 0.3), t);
  const front = new Mesh().cap(glass, -0.012, -1);
  return { shell, back, front };
}

/* ---------- Phone. Lies face up: x right, z toward its bottom edge. ---------- */
export const PHONE = { w: 7.15, h: 14.96, t: 0.82, r: 1.3, m: 0.3 };
export function phone() {
  const s = { w: PHONE.w, d: PHONE.h, r: PHONE.r }, t = PHONE.t / 2;
  const frame = new Mesh()
    .cap(inset(s, 0.13), -t, -1)
    .skin([[inset(s, 0.13), -t], [inset(s, 0.045), -t + 0.03], [inset(s, 0.008), -t + 0.09], [s, -t + 0.15], [s, t - 0.15], [inset(s, 0.008), t - 0.09], [inset(s, 0.045), t - 0.03], [inset(s, 0.13), t]]);
  const button = (x, z, l) => {
    const n = frame.count;
    frame.slab({ w: 0.12, d: l, r: 0.05 }, -0.13, 0.13, 0.03, 3);
    frame.move(x, 0, z, n);
  };
  button(PHONE.w / 2 + 0.01, -3.1, 1.9);
  button(-PHONE.w / 2 - 0.01, -4.6, 0.6);
  button(-PHONE.w / 2 - 0.01, -3.1, 1.1);
  button(-PHONE.w / 2 - 0.01, -1.6, 1.1);
  const glass = new Mesh().cap(inset(s, 0.13), t + 0.004);
  return { frame, glass };
}

/* ---------- The name, one letter at a time. A block per pixel, nine tall. ---------- */
export function letter(rows, deep = 3) {
  const m = new Mesh(), W = rows[0].length, on = (i, j) => j >= 0 && j < 9 && rows[j][i] === '#';
  for (let j = 0; j < 9; j++) for (let i = 0; i < W; i++) {
    if (!on(i, j)) continue;
    const a = i, b = i + 1, t = 9 - j, u = t - 1;
    m.quad([a, u, 0], [b, u, 0], [b, t, 0], [a, t, 0], [0, 0, 1]);
    if (!on(i, j - 1)) m.quad([a, t, 0], [b, t, 0], [b, t, -deep], [a, t, -deep], [0, 1, 0]);
    if (!on(i, j + 1)) m.quad([a, u, -deep], [b, u, -deep], [b, u, 0], [a, u, 0], [0, -1, 0]);
    if (!on(i - 1, j)) m.quad([a, u, -deep], [a, u, 0], [a, t, 0], [a, t, -deep], [-1, 0, 0]);
    if (!on(i + 1, j)) m.quad([b, u, 0], [b, u, -deep], [b, t, -deep], [b, t, 0], [1, 0, 0]);
  }
  return m;
}
