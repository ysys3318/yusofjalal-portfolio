// Where everything rests. Angles in degrees, lengths in centimetres.
// f: camera focus. h, w: how much of the world must fit. a: where the focus sits on wide screens (-1..1), t: on tall ones.
const base = {
  fx: 0, fy: 8, fz: 0, h: 45, w: 37, pitch: 10, yaw: 0,
  ax: 0, ay: -0.30, tx: 0, ty: -0.34, artY: 10, artX: 0,
  mx: 0, mz: 0, myaw: -9, lid: 108,
  px: 21.5, py: 0.42, pz: 2.5, prx: 0, pry: -24, prz: 0,
  depth: 0,              // trips through the Mac's glass
  title: 0,              // the name in the sky
  brand: 0, split: 0,    // Talatna's icon: how much of the page it fills, how far it has opened
  app: 0,                // which of the app's screens
  macOn: 1, phoneOn: 1, fan: 0, veil: 0, veilTop: 0.45,
};
// tpitch is the camera tilt on tall screens, where far things must stay below the words.
const pose = o => { const p = { ...base, ...o }; return { ...p, tpitch: o.tpitch ?? p.pitch }; };

// Talatna's stage floats high above the ledge, so the way there is up.
const UP = 78;
const stage = { fx: 0, fy: UP, fz: 24, h: 17.6, w: 12.6, pitch: 0, tpitch: 0, ay: 0, ty: -0.27, artY: 0, px: 0, py: UP - 24, pz: 24, prx: 90, pry: 0, brand: 1, veilTop: 0 };

export const POSES = {
  hero: pose({ title: 1, veilTop: 0 }),
  there: pose({ depth: 1, ay: -0.38, h: 47 }),
  end: pose({ depth: 1, title: 1, veilTop: 0 }),
  desk: pose({ myaw: -20, ax: 0.42, ay: -0.24, h: 43, veil: 0.35, veilTop: 0.5 }),
  index: pose({ myaw: -20, ax: 0.42, ay: -0.24, ty: -0.66, h: 43, veil: 0.5, veilTop: 0.7 }),
  desk1: pose({ depth: 1, myaw: 16, ax: 0.42, ay: -0.24, h: 43, px: -21, pz: 9, pry: 22, veil: 0.35, veilTop: 0.5 }),
  close: pose({ depth: 1, fy: 7, fz: 2, h: 36, w: 33, pitch: 21, myaw: 25, ax: 0.52, ay: -0.16, px: -20, pz: 10, pry: 24, veil: 0.5, veilTop: 0.5 }),
  phone: pose({ depth: 1, fx: -14, fy: 2, fz: 8, h: 31, w: 26, pitch: 34, myaw: 22, ax: 0.40, ay: -0.24, ty: -0.56, artY: 26, px: -18, pz: 10, pry: 26, veil: 0.5, veilTop: 0.55 }),

  logo: pose({ ...stage, depth: 1 }),
  app0: pose({ ...stage, depth: 1, py: UP, split: 1, app: 0 }),
  app1: pose({ ...stage, depth: 1, py: UP, split: 1, app: 1, pry: -3 }),
  app2: pose({ ...stage, depth: 1, py: UP, split: 1, app: 2, pry: 3 }),
  fan: pose({ ...stage, depth: 1, py: UP, split: 1, app: 2, fan: 1, h: 26, w: 23, ay: 0.24, ty: -0.42 }),
};

// Parts of a move that start late or finish early, so weight reads: lift, then travel, then settle.
export const WINDOW = {
  there: { depth: [0.02, 0.84], title: [0.82, 0.95] },
  end: { brand: [0.1, 0.7], fy: [0.1, 0.95], split: [0, 0.4], py: [0, 0.5], title: [0.7, 1] },
  desk1: { depth: [0.02, 0.8], myaw: [0.8, 1], px: [0.8, 1], pry: [0.8, 1] },
  logo: { brand: [0.12, 0.74], fy: [0, 0.8], title: [0, 0.3], veilTop: [0, 0.2] },
  app0: { split: [0.05, 0.75], py: [0.12, 0.95] },
};
