// The lettering on the keyboard, drawn once.
import { keyLayout, MAC } from './geometry.js';

export function drawKeys() {
  const c = document.createElement('canvas'), S = 74, { w, d, z } = MAC.keys;
  c.width = Math.round(w * S); c.height = Math.round(d * S);
  const g = c.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = '#fff'; g.textBaseline = 'middle';
  for (const k of keyLayout()) {
    const x = (k.x + w / 2) * S, y = (k.z - z + d / 2) * S, one = k.label.length === 1, fn = /^F\d+$/.test(k.label);
    g.font = `${one ? 400 : 500} ${one ? 44 : fn ? 21 : 23}px -apple-system, BlinkMacSystemFont, system-ui, sans-serif`;
    const edge = !one && !fn && k.w > 1.9, right = edge && k.x > 0;
    g.textAlign = edge ? (right ? 'right' : 'left') : 'center';
    g.fillText(k.label, edge ? x + (right ? 1 : -1) * (k.w / 2 - 0.22) * S : x, edge ? y + k.d * S * 0.24 : y);
  }
  return c;
}
