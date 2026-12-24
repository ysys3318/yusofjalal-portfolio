// Two homes, six places. Art lives in /worlds and is painted by tools/worlds.
import { hex } from './math.js';

const raw = [
  {
    id: 'oasis', pan: 8, home: 'saudi', name: 'The oasis', when: 'Sunset', focus: 292, horizon: 124, ink: 'light',
    accent: '#ffb070', deep: '#1c0b22', veil: '#3b1038', stone: 1,
    title: ['#fff6e0', '#ffb56e', '#6a1c46'],
    ledge: ['#1d0a1e', '#3f152b', '#702736', '#a8453b', '#df714d', '#ffb57c'],
    sun: [0.56, 0.36, -0.74], sunCol: [2.6, 1.15, 0.5], fill: [1.5, 0.92, 1.0], ground: [0.30, 0.09, 0.07], gain: 1.5, size: 1, exposure: 0.92,
  },
  {
    id: 'makkah', pan: 2, home: 'saudi', name: 'Makkah', when: 'Before dawn', focus: 214, horizon: 146, ink: 'light',
    accent: '#ffd38a', deep: '#06182a', veil: '#0a2a42', stone: 2,
    title: ['#fffbe9', '#ffd38a', '#0f3f58'],
    ledge: ['#071c2c', '#10364a', '#225566', '#4a7f84', '#98af9c', '#f6e2ba'],
    sun: [0.5, 0.34, -0.8], sunCol: [1.75, 1.2, 0.68], fill: [0.85, 1.12, 1.2], ground: [0.05, 0.12, 0.14], gain: 1.5, size: 1, exposure: 1.0,
  },
  {
    id: 'jeddah', pan: -6, home: 'saudi', name: 'Jeddah', when: 'Afternoon', focus: 196, horizon: 132, ink: 'dark',
    accent: '#0b6f8f', deep: '#0b2f47', veil: '#cfeefa', stone: 1,
    title: ['#0f6f9a', '#07385a', '#f4fbff'],
    ledge: ['#56707e', '#868d8b', '#b3a58c', '#d3c19f', '#e8d7b5', '#f8edd6'],
    sun: [0.52, 0.74, -0.42], sunCol: [2.5, 2.3, 1.9], fill: [1.2, 1.35, 1.45], ground: [0.62, 0.55, 0.42], gain: 0.95, size: 1, exposure: 0.74,
  },
  {
    id: 'riyadh', pan: -13, home: 'saudi', name: 'Riyadh', when: 'Nightfall', focus: 200, horizon: 160, ink: 'light',
    accent: '#ffb48c', deep: '#150d30', veil: '#2a1a50', stone: 3,
    title: ['#fff3ec', '#ffa58f', '#43207a'],
    ledge: ['#120a2a', '#251544', '#46265f', '#794372', '#bb697c', '#ffb68f'],
    sun: [0.46, 0.33, -0.82], sunCol: [2.0, 1.02, 0.72], fill: [1.15, 0.9, 1.35], ground: [0.12, 0.06, 0.15], gain: 1.45, size: 1, exposure: 0.95,
  },
  {
    id: 'harbour', pan: 26, home: 'halifax', name: 'The harbour', when: 'Moonlight', focus: 308, horizon: 164, ink: 'light',
    accent: '#a9d6ff', deep: '#040b1c', veil: '#071736', stone: 0,
    title: ['#ffffff', '#a9d6ff', '#1c3a74'],
    ledge: ['#050a16', '#0b1429', '#152341', '#223357', '#374c76', '#6c86b2'],
    sun: [0.45, 0.62, -0.64], sunCol: [1.05, 1.25, 1.65], fill: [0.8, 1.0, 1.4], ground: [0.03, 0.05, 0.10], gain: 2.3, size: 1, exposure: 1.06,
  },
  {
    id: 'gardens', pan: -34, home: 'halifax', name: 'Public Gardens', when: 'June morning', focus: 150, horizon: 160, ink: 'dark',
    accent: '#a22c46', deep: '#17382f', veil: '#d9f1f7', stone: 3,
    title: ['#b23a57', '#6d1b38', '#fff0f0'],
    ledge: ['#3f534b', '#667567', '#919a82', '#b6b798', '#d5d0b0', '#f0ead0'],
    sun: [0.58, 0.68, -0.44], sunCol: [2.4, 2.2, 1.7], fill: [1.15, 1.35, 1.3], ground: [0.50, 0.50, 0.38], gain: 0.95, size: 1, exposure: 0.76,
  },
];

export const SCENES = raw.map((s, index) => ({ ...s, index, ramp: s.ledge.flatMap(hex), veilRGB: hex(s.veil), titleRGB: s.title.flatMap(hex) }));
export const HOMES = { saudi: 'Saudi Arabia', halifax: 'Halifax' };
export const byId = id => SCENES.find(s => s.id === id);
export const otherHome = home => (home === 'saudi' ? 'halifax' : 'saudi');

const KEY = 'two-homes';
const saved = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const store = patch => { try { localStorage.setItem(KEY, JSON.stringify({ ...saved(), ...patch })); } catch { /* private window */ } };

export const memory = {
  scene: () => byId(saved().scene) || byId('oasis'),
  // Each home remembers the last place you stood in it.
  last: home => byId(saved()[home]) || byId(home === 'saudi' ? 'oasis' : 'harbour'),
  visit: s => store({ scene: s.id, [s.home]: s.id }),
};
