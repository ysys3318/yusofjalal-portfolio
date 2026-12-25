// Everything you'd tune by eye: how each place lights the devices, and how each device sits in each spot.

/** Angles in degrees. az: 90 faces the visitor, -90 the horizon, 0 right, 180 left. el: height above the ground. */
export const LIGHT = {
  jeddah: {
    night: false, horizon: 204, sky: 1.5, calm: 0.72, ground: '#b9cbd0', air: 0.92, exposure: 1.0, screen: 0.98,
    key: '#fff4e0', power: 2.1, from: [0.42, 0.72, 0.5], lean: [-0.05, -0.012], shade: '#31586a',
    boxes: [
      { az: 40, el: 52, w: 46, h: 26, power: 3.2, color: '#fff6e8' }, { az: 172, el: 22, w: 22, h: 44, power: 2.2, color: '#e4f4ff' },
      { az: 95, el: 14, w: 60, h: 14, power: 0.9, color: '#ffffff' },
    ],
  },
  gardens: {
    night: false, horizon: 236, sky: 1.6, calm: 0.75, ground: '#aebf9a', air: 0.92, exposure: 1.0, screen: 0.98,
    key: '#fff3d2', power: 2.0, from: [0.46, 0.7, 0.5], lean: [-0.05, -0.012], shade: '#33553f',
    boxes: [
      { az: 40, el: 50, w: 46, h: 26, power: 3.0, color: '#fff3d6' }, { az: 172, el: 22, w: 22, h: 44, power: 2.0, color: '#eaf6ff' },
      { az: 95, el: 14, w: 60, h: 14, power: 0.8, color: '#ffffff' },
    ],
  },
  makkah: {
    // White from the Haram on the left, amber from the streets on the right, green from the clock above.
    night: true, horizon: 262, sky: 1.5, calm: 0.35, ground: '#10303c', air: 1.12, exposure: 1.08, screen: 0.95,
    key: '#ffe3bd', power: 1.35, from: [-0.42, 0.6, 0.6], lean: [0.04, -0.018], shade: '#010a12',
    boxes: [
      { az: 168, el: 14, w: 20, h: 26, power: 5.2, color: '#fff0d8' }, { az: 8, el: 20, w: 14, h: 34, power: 4.4, color: '#ffb066' },
      { az: -90, el: 22, w: 90, h: 14, power: 1.3, color: '#e6ece4' }, { az: 104, el: 60, w: 46, h: 16, power: 1.25, color: '#a9dfd0' },
    ],
  },
  harbour: {
    night: true, horizon: 214, sky: 3.4, calm: 0.5, ground: '#131f3c', air: 1.3, exposure: 1.05, screen: 0.95,
    key: '#cfe0ff', power: 1.7, from: [0.4, 0.75, 0.5], lean: [-0.045, -0.014], shade: '#01030a',
    boxes: [
      { az: 10, el: 30, w: 18, h: 42, power: 4.6, color: '#bcd4ff' }, { az: 170, el: 20, w: 16, h: 38, power: 3.0, color: '#ffbe78' },
      { az: -90, el: 24, w: 90, h: 16, power: 1.2, color: '#d3def2' }, { az: 95, el: 60, w: 50, h: 18, power: 1.6, color: '#dbe7ff' },
    ],
  },
};

/** Angles in radians. stand: 1 rests on the ground, 0 floats. warm: how close to the campfire. opens/shuts: the lid follows the scroll. */
export const POSES = {
  mac: {
    ledge: { rx: 0.15, ry: -0.3, lid: 1, stand: 1, shuts: true },
    ledgeSmall: { ry: -0.24 },
    story: { rx: 0.24, ry: 0.42, lid: 1, stand: 0, opens: true },
    storySmall: { ry: 0.3 },
    desk: { rx: 0.13, ry: 0.34, lid: 1, stand: 1 },
  },
  phone: {
    ledge: { rx: 0.06, ry: -0.2, stand: 1 },
    ledgeSmall: { ry: -0.12 },
    right: { rx: 0.05, ry: -0.42, rz: 0.03, stand: 0 },
    left: { rx: 0.05, ry: 0.42, rz: -0.03, stand: 0 },
    camp: { rx: 0.05, ry: -0.34, stand: 1, warm: 1 },
    campSmall: { ry: -0.2 },
    back: { rx: 0.08, ry: 2.68, rz: 0.05, stand: 0 },
  },
  medal: {
    hang: { rx: 0.02, ry: -0.24, stand: 0, hang: true },
  },
};
