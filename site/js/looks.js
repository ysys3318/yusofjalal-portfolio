// Everything you'd tune by eye: how each place lights the devices, and how each device sits in each spot.

/** Angles in degrees. az: 90 faces the visitor, -90 the horizon, 0 right, 180 left. el: height above the ground. */
const LIGHT = {
  'jeddah-day': {
    night: false, horizon: 204, sky: 1.5, calm: 0.72, ground: '#b9cbd0', air: 0.92, exposure: 1.0, screen: 0.98,
    key: '#fff4e0', power: 2.1, from: [0.42, 0.72, 0.5], lean: [-0.05, -0.012], shade: '#31586a',
    boxes: [
      { az: 40, el: 52, w: 46, h: 26, power: 3.2, color: '#fff6e8' }, { az: 172, el: 22, w: 22, h: 44, power: 2.2, color: '#e4f4ff' },
      { az: 95, el: 14, w: 60, h: 14, power: 0.9, color: '#ffffff' },
    ],
  },
  'gardens-day': {
    night: false, horizon: 236, sky: 1.6, calm: 0.75, ground: '#aebf9a', air: 0.92, exposure: 1.0, screen: 0.98,
    key: '#fff3d2', power: 2.0, from: [0.46, 0.7, 0.5], lean: [-0.05, -0.012], shade: '#33553f',
    boxes: [
      { az: 40, el: 50, w: 46, h: 26, power: 3.0, color: '#fff3d6' }, { az: 172, el: 22, w: 22, h: 44, power: 2.0, color: '#eaf6ff' },
      { az: 95, el: 14, w: 60, h: 14, power: 0.8, color: '#ffffff' },
    ],
  },
  'makkah-night': {
    // White from the Haram on the left, amber from the streets on the right, green from the clock above.
    night: true, horizon: 262, sky: 1.5, calm: 0.35, ground: '#10303c', air: 1.12, exposure: 1.08, screen: 0.95,
    key: '#ffe3bd', power: 1.35, from: [-0.42, 0.6, 0.6], lean: [0.04, -0.018], shade: '#010a12',
    boxes: [
      { az: 168, el: 14, w: 20, h: 26, power: 5.2, color: '#fff0d8' }, { az: 8, el: 20, w: 14, h: 34, power: 4.4, color: '#ffb066' },
      { az: -90, el: 22, w: 90, h: 14, power: 1.3, color: '#e6ece4' }, { az: 104, el: 60, w: 46, h: 16, power: 1.25, color: '#a9dfd0' },
    ],
  },
  'harbour-night': {
    night: true, horizon: 214, sky: 3.4, calm: 0.5, ground: '#131f3c', air: 1.3, exposure: 1.05, screen: 0.95,
    key: '#cfe0ff', power: 1.7, from: [0.4, 0.75, 0.5], lean: [-0.045, -0.014], shade: '#01030a',
    boxes: [
      { az: 10, el: 30, w: 18, h: 42, power: 4.6, color: '#bcd4ff' }, { az: 170, el: 20, w: 16, h: 38, power: 3.0, color: '#ffbe78' },
      { az: -90, el: 24, w: 90, h: 16, power: 1.2, color: '#d3def2' }, { az: 95, el: 60, w: 50, h: 18, power: 1.6, color: '#dbe7ff' },
    ],
  },
  'harbour-day': {
    night: false, horizon: 214, sky: 1.5, calm: 0.72, ground: '#c6cebf', air: 0.94, exposure: 1, screen: 0.98,
    key: '#fff6e6', power: 2.1, from: [-0.44, 0.72, 0.5], lean: [0.05, -0.012], shade: '#3a5662',
    boxes: [
      { az: 140, el: 52, w: 46, h: 26, power: 3.2, color: '#fff7ea' }, { az: 8, el: 22, w: 22, h: 44, power: 2, color: '#dcefff' },
      { az: 95, el: 14, w: 60, h: 14, power: 0.9, color: '#ffffff' },
    ],
  },
  'gardens-night': {
    night: true, horizon: 236, sky: 2.6, calm: 0.42, ground: '#26363c', air: 1.18, exposure: 1.06, screen: 0.95,
    key: '#ffd9a6', power: 1.35, from: [-0.44, 0.58, 0.56], lean: [0.042, -0.018], shade: '#02060f',
    boxes: [
      { az: 170, el: 16, w: 20, h: 30, power: 4.8, color: '#ffc27a' }, { az: 12, el: 34, w: 16, h: 40, power: 3.4, color: '#bcd0ff' },
      { az: -90, el: 22, w: 90, h: 14, power: 1.1, color: '#a9c4b4' }, { az: 98, el: 60, w: 48, h: 18, power: 1.4, color: '#cbd8ff' },
    ],
  },
  'makkah-day': {
    night: false, horizon: 262, sky: 1.5, calm: 0.74, ground: '#d9ddd8', air: 0.94, exposure: 1, screen: 0.98,
    key: '#fff0d4', power: 2.1, from: [-0.42, 0.72, 0.5], lean: [0.05, -0.012], shade: '#4d5a6c',
    boxes: [
      { az: 140, el: 52, w: 46, h: 26, power: 3.2, color: '#fff2d8' }, { az: 8, el: 22, w: 22, h: 44, power: 2, color: '#dcebf8' },
      { az: 95, el: 14, w: 60, h: 14, power: 0.9, color: '#ffffff' },
    ],
  },
  'jeddah-night': {
    night: true, horizon: 204, sky: 2.4, calm: 0.45, ground: '#38403e', air: 1.2, exposure: 1.06, screen: 0.95,
    key: '#ffd7a0', power: 1.5, from: [0.42, 0.66, 0.55], lean: [-0.045, -0.016], shade: '#01070c',
    boxes: [
      { az: 16, el: 34, w: 20, h: 38, power: 4.6, color: '#ffc988' }, { az: 172, el: 22, w: 14, h: 46, power: 3.6, color: '#d6ecf4' },
      { az: -96, el: 26, w: 70, h: 18, power: 1.4, color: '#cfe6ea' }, { az: 96, el: 60, w: 48, h: 16, power: 1.3, color: '#ffe6c4' },
    ],
  },
  'riyadh-day': {
    night: false, horizon: 226, sky: 1.5, calm: 0.74, ground: '#d6c6a4', air: 0.92, exposure: 1, screen: 0.98,
    key: '#fff1d6', power: 2.2, from: [-0.42, 0.72, 0.5], lean: [0.05, -0.012], shade: '#6a5544',
    boxes: [
      { az: 140, el: 52, w: 46, h: 26, power: 3.2, color: '#fff3da' }, { az: 8, el: 22, w: 22, h: 44, power: 2, color: '#dcebf6' },
      { az: 95, el: 14, w: 60, h: 14, power: 0.9, color: '#fff6e4' },
    ],
  },
  'riyadh-night': {
    night: true, horizon: 226, sky: 1.8, calm: 0.4, ground: '#2b3640', air: 1.15, exposure: 1.08, screen: 0.95,
    key: '#ffd7a0', power: 1.35, from: [-0.42, 0.6, 0.6], lean: [0.04, -0.018], shade: '#030a12',
    boxes: [
      { az: 168, el: 14, w: 20, h: 28, power: 4.8, color: '#ffc27a' }, { az: 8, el: 20, w: 14, h: 34, power: 3.6, color: '#ffd08a' },
      { az: -90, el: 24, w: 90, h: 14, power: 1.4, color: '#93a9ff' }, { az: 100, el: 60, w: 46, h: 16, power: 1.2, color: '#a9a4d8' },
    ],
  },
  'cove-day': {
    night: false, horizon: 200, sky: 1.55, calm: 0.72, ground: '#cdbfae', air: 0.92, exposure: 1, screen: 0.98,
    key: '#fff3dc', power: 2.15, from: [-0.56, 0.62, 0.5], lean: [0.05, -0.012], shade: '#464a60',
    boxes: [
      { az: 140, el: 48, w: 46, h: 26, power: 3.2, color: '#fff4e0' }, { az: 8, el: 22, w: 22, h: 44, power: 2, color: '#dcecfb' },
      { az: 95, el: 14, w: 60, h: 14, power: 0.9, color: '#ffffff' },
    ],
  },
  'cove-night': {
    night: true, horizon: 200, sky: 3.2, calm: 0.5, ground: '#151e30', air: 1.25, exposure: 1.05, screen: 0.95,
    key: '#d3def0', power: 1.55, from: [0.56, 0.5, 0.6], lean: [-0.05, -0.016], shade: '#02050c',
    boxes: [
      { az: 28, el: 30, w: 18, h: 40, power: 4.4, color: '#c8d8f0' }, { az: -24, el: 10, w: 26, h: 10, power: 2.4, color: '#ffb866' },
      { az: -112, el: 26, w: 10, h: 12, power: 2.2, color: '#ff6a5c' }, { az: -90, el: 18, w: 90, h: 14, power: 1, color: '#5f9db0' },
      { az: 95, el: 60, w: 50, h: 18, power: 1.3, color: '#c4d4ec' },
    ],
  },
};

/** A place that hasn't been tuned yet borrows the light of one that has. */
export const lightOf = id => LIGHT[id] || LIGHT[id.endsWith('night') ? 'harbour-night' : 'jeddah-day'];

/** Angles in radians. stand: 1 rests on the ground, 0 floats. warm: how close to the campfire. opens/shuts: the lid follows the scroll. rises: it lies flat, turned by lying, and stands up as you reach it. by: where the heading is when it's up, in windows from the top. over: how much scrolling that takes. */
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
    camp: { rx: 0.05, ry: -0.34, stand: 1, warm: 1, rises: true, lying: 0.24, by: 0.25, over: 0.32, reveal: 0.8 },
    campSmall: { ry: -0.2, lying: 0.2, reveal: 0.35 },
    back: { rx: 0.08, ry: 2.68, rz: 0.05, stand: 0 },
  },
  medal: {
    hang: { rx: 0.02, ry: -0.24, stand: 0, hang: true },
  },
};
