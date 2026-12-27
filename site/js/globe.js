// The Earth between two homes, worked out pixel by pixel. The coastlines, the sunlight and the flight are all real:
// the lit half is where the sun is up right now, and the plane follows the shortest way across.
const D = Math.PI / 180, SIZE = 280, R = 130, MID = SIZE / 2;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => t * t * (3 - 2 * t);
const HOME = { halifax: [44.65, -63.57], saudi: [21.4, 39.8] };

// Coastlines as longitude, latitude. Drawn by hand, true to about a degree.
const LAND = [
  '-168,66 -162,70 -156,71 -141,70 -128,70 -115,68 -95,68 -94,72 -90,69 -82,69 -82,67 -87,64 -93,61 -94,59 -92,57 -88,56 -82,55 -82,53 -80,51 -79,54 -76,56 -78,59 -77,62 -72,62 -69,59 -65,60 -62,57 -60,55 -56,52 -58,51 -62,50 -66,50 -69,48 -66,49 -64,48.8 -65.5,47.6 -64.8,46.6 -63.8,45.9 -61.5,45.7 -60.4,47 -59.8,46 -61.2,45.2 -63.5,44.5 -65.6,43.5 -66.2,44.3 -64.5,45.3 -67,44.7 -69,44 -70.6,43 -70,41.7 -72,41.2 -74,40.5 -74.5,39.2 -76,37 -75.6,35.3 -78,34 -81,32 -81,30 -80,27 -80.4,25.2 -81.8,26 -82.8,28 -84,30 -89.5,30.2 -90,29 -94,29.6 -97.2,27.6 -97.7,24 -97.5,21.5 -96,19 -94,18.2 -91.5,18.6 -90.4,21 -87,21.5 -87.7,18.5 -88.7,15.8 -84,15.8 -83.4,12 -83,10 -81,8.8 -79.5,9.5 -77.4,8.5 -78.2,7.5 -80.3,7.5 -83,8.3 -85.7,10 -87.6,13 -92,14.5 -95,16 -99.8,16.7 -105.5,20 -105.5,22.5 -109,25.7 -112.5,30 -114.7,31.7 -112,27.5 -109.5,23 -112,25.5 -115,29 -117,32.5 -120.6,34.6 -122.5,37.5 -124.3,40.4 -124,46 -124.7,48.4 -122.8,49 -127,51 -130,54.5 -133.5,58 -139,59.7 -146,60.8 -151.5,59.2 -163,54.8 -158,58.5 -162,59 -165,61 -166,64 -161,64.5',
  '-61.5,66.8 -67,69.5 -79,73.5 -88,73 -85,70 -78,70 -73,68.3 -73,65 -78,64.4 -72,62.5 -65,62 -64.5,64 -68,66', '-117,70 -105,69 -101,70 -106,73 -118,72.5', '-125,72 -120,71.5 -118,73.5 -124,74.3', '-90,76.5 -78,76.5 -62,82.5 -72,83 -90,81.5', '-92,75 -80,74.7 -80,75.7 -92,76.5',
  '-59.3,47.7 -55.8,46.8 -53,46.7 -53,48.5 -55.5,50 -55.5,51.5 -57,51 -58.3,49', '-85,22 -82,23 -79.5,22.8 -74.3,20.2 -77.5,19.9 -78,21.5', '-74.4,18.4 -73,19.9 -68.4,18.6 -71.5,17.7',
  '-73,78.2 -60,76 -54,72 -51,69.5 -53.5,67 -52,64 -48.5,61 -43.5,60 -40,65 -32,68 -22,70.5 -19,75 -18,80 -32,83.5 -55,82 -66,80.5',
  '-77.4,8.5 -75.5,10.7 -71.7,12.3 -71.5,10.8 -68,11.5 -62,10.6 -57,6 -51.5,4.2 -50,0 -44,-2.6 -38.5,-3.8 -35,-6 -35,-9 -39,-13.5 -39.5,-18.5 -41.5,-22.5 -48.5,-26 -50,-29.5 -53.5,-34 -58,-34.5 -57,-37.5 -62,-39 -65,-41 -63.7,-42.7 -67.5,-46 -65.8,-48 -69,-51 -68.3,-53 -65.5,-55 -71,-54 -74.5,-50.5 -75.5,-46.5 -73.7,-41 -73,-37 -71.5,-30 -70.3,-18.5 -76.3,-14 -79.8,-7.5 -81.3,-4.5 -80,-2.5 -80.5,-.5 -79,1.7 -77.3,4 -77.8,7',
  '-5.9,35.8 -2,35.1 3,36.9 10,37.3 11,34.5 10.2,33.9 15.3,32.3 19.5,30.5 20.5,32.7 23.5,32.3 29,31 32.5,31.2 32.5,29.9 34,27 35.6,24 37.3,20.8 37.5,18.7 39.5,15.6 43.2,12.3 43.3,11.5 51.2,11.8 48,4.5 42,-1.3 39,-5.5 40.6,-11 40.6,-15 35,-20 35.5,-24 32.8,-26.5 32.5,-28.5 28,-33 22,-34.3 18.4,-34.2 18,-32 15,-26.5 14.3,-22 11.8,-17.5 13.7,-11 12.3,-6 9,-1 9.7,3.5 8.5,4.5 6,4.3 4,6.3 -2,4.8 -7.7,4.4 -12.5,7.5 -15,11 -17.4,14.7 -16.2,19 -17,21.5 -14.5,26 -11.5,28.4 -9.8,30 -9.5,32 -6.8,34',
  '49.3,-12 50.3,-15.7 47,-25 44,-25 44.2,-20 44.5,-16.2',
  '-9.2,38.7 -8.9,37 -5.6,36.1 -2,36.8 0,39 3.2,42 4,43.5 8,44 10.3,43.5 12.3,41.7 15.6,40 16.2,38 17,39.5 18.4,40.2 16,41.7 13.6,43.5 12.4,45.3 13.7,45.5 15.5,43.7 19.4,41.5 21,38.5 22.5,36.5 24,37.7 23,40.3 26,40.8 26.3,39.3 27.5,36.8 30.6,36.7 33,36 36,36.7 35.8,34.5 34.3,31.3 32.5,31.2 32.7,29.8 34.2,27.8 34.9,29.5 35.2,28 37.2,25 39,21.7 41,19 42.7,16.5 43.5,12.7 48,14 52.2,15.7 55.3,17.4 57.8,18.9 59.8,22.5 58.6,23.7 56.4,26.2 56,24.2 54,24.2 51.5,24.4 51.2,26 50.2,26.5 48.6,28.3 48,30 50.5,30 52.5,27.5 56.5,27 58,25.6 61.6,25.1 66.7,25 68.3,23.5 70.3,20.8 72.7,21 73,17 76.3,10 77.5,8.1 80,10.5 80.2,15.5 86.7,20.3 90,22 92.3,21 94.3,16 97,16.7 98.6,10 100.3,6.3 103.5,1.4 103.3,5 100,9.3 100.3,13.4 102.5,12 105,8.7 109.3,12 106,18 108,21.5 113.5,22.2 119.5,25.5 121.8,29 121,32 119.3,35 122.5,37 118,39 121.5,40.8 125,39.7 126.5,34.5 129.3,35.5 127.5,39.7 130.6,42.3 135.2,43.5 140.3,48.5 141,53 135.5,54.7 143,59.3 155,59.3 156,51 162,56 163.5,60 170.3,60 179.5,62.5 179.9,69 170,70 160,69.7 150,71.5 140,72.7 130,71 113,73.7 104,77.6 90,75.5 80,73 73,71.5 68,68.5 60,69 54,68.5 44,68 44,66.2 40,64.6 34,66.8 41,67 33,69.4 26,71 15,68.5 12,65 5,62 5.5,59 8,58 10.6,59.3 12.8,55.5 16,56.5 18.7,60 17.3,61.5 22,65.7 25.3,65 21.3,61 23,59.9 30,60 23.5,59.2 24.3,57.3 21,57 21,55 14,54 10.7,54.2 10.6,57.6 8.2,57 8.7,54 4.5,52.5 1.6,50.8 -1.5,49.5 -4.7,48.5 -1.2,46 -1.7,43.4 -9.2,43.2',
  '-5.5,50.2 1.3,51.2 1.7,52.7 0,53.5 -2,55.8 -2,57.6 -4,57.7 -3.2,58.6 -5,58.5 -6,56.5 -4.9,54.8 -3,54 -4.5,53.2 -5,51.8 -3,51.3', '-10,52 -6.3,52.2 -6,54 -7,55.3 -10,54.2', '-24,65.5 -22,64 -18.5,63.4 -13.7,65 -16,66.4 -20.5,65.8 -22.5,66.4', '12.5,38 15.6,38.2 15,36.7', '8.3,41 9.7,41 9.5,39.2 8.5,39', '11,79 21,76.7 26,80', '52,71 57,70.7 68,76.7 60,76', '32.4,35 34.3,35.6 33.8,34.8', '23.6,35.4 26.2,35.2 24.8,34.9',
  '95.3,5.6 104,-2 105.8,-5.8 101,-2.5', '109,1.5 117,7 117.8,1 116,-4 110.3,-3', '105.3,-6.8 114.5,-7.8 114.3,-8.7 106.5,-7.4', '131,-1 141,-2.7 150.7,-10.5 143.5,-9 138,-8 133,-4', '120.3,16 122,18.5 124,13 126.5,7 122,7', '130,31.5 135.5,33.6 140.8,35.7 141.9,39.5 140,41 137,37 131,34.5', '140,42 145.3,43.3 141.8,45.4', '80,9.5 81.8,7.5 80.5,6',
  '114,-22 122,-18 129.5,-15 136.5,-12 136,-15 140.5,-17.5 142.5,-10.8 146,-19 153,-25.5 153,-31 150,-37.5 146.3,-39 140.5,-38 137.5,-33 131,-31.5 123.5,-34 115,-34.3 113.5,-26', '144.7,-41 148.3,-41 147,-43.5', '173,-34.5 178,-38 175,-41.5 173.5,-39', '172.7,-40.7 174,-42 169,-46.7 166.5,-46',
  '-180,-78 -150,-77 -100,-73 -65,-66 -60,-75 -20,-73 10,-70 60,-67 110,-66 150,-68.5 170,-72 180,-78 180,-90 -180,-90',
];
const WATER = ['28,43 30.5,46.5 35,45.2 39,47 38.5,44.5 41.5,42 37,41 31.5,41.3 29,41.2', '47,43 50,46.8 53,46.5 51,44.5 53.5,41 53.8,37.2 50,37.4 49.3,40.5', '-92,46.8 -88,48.7 -84.6,46.6 -88,46.9', '-87.8,42 -86.3,42 -85,45.7 -87.5,45', '-83.5,45.5 -81.5,45.5 -82,43.2 -83.5,44', '-83,41.6 -79,42.7 -79,43', '32,.5 34,0 33,-2.5 31.8,-2'];
// A few big cities, so the dark side isn't empty. Latitude, longitude.
const CITY = [40.7, -74, 42.4, -71, 45.5, -73.6, 43.7, -79.4, 41.9, -87.6, 38.9, -77, 33.7, -84.4, 29.8, -95.4, 25.8, -80.2, 34, -118.2, 37.8, -122.4, 47.6, -122.3, 19.4, -99.1, 23.1, -82.4, 10.5, -66.9, 4.7, -74.1, -12, -77, -23.5, -46.6, -22.9, -43.2, -34.6, -58.4, 51.5, -.1, 53.5, -2.2, 53.3, -6.3, 48.9, 2.4, 40.4, -3.7, 38.7, -9.1, 41.4, 2.2, 52.5, 13.4, 50.1, 8.7, 45.5, 9.2, 41.9, 12.5, 52.2, 21, 48.2, 16.4, 59.3, 18, 55.8, 37.6, 59.9, 30.3, 41, 29, 38, 23.7, 30, 31.2, 33.6, -7.6, 36.8, 3.1, 6.5, 3.4, 5.6, -.2, 9, 38.7, -1.3, 36.8, -26.2, 28, -33.9, 18.4, 24.7, 46.7, 26.4, 50.1, 25.2, 55.3, 25.3, 51.5, 29.4, 48, 33.3, 44.4, 35.7, 51.4, 24.9, 67, 31.5, 74.3, 28.6, 77.2, 19, 72.9, 13, 77.6, 22.6, 88.4, 13.8, 100.5, 1.3, 103.8, -6.2, 106.8, 22.3, 114.2, 31.2, 121.5, 39.9, 116.4, 37.6, 127, 35.7, 139.7, -33.9, 151.2, -37.8, 145];

const MW = 720, MH = 360;
let land = null;
const chart = () => {
  if (land) return land;
  const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true });
  c.width = MW; c.height = MH;
  for (const [set, on] of [[LAND, '#fff'], [WATER, '#000']]) for (const line of set) {
    g.fillStyle = on; g.beginPath();
    for (const pair of line.split(' ')) { const [x, y] = pair.split(','); g.lineTo((+x + 180) * MW / 360, (90 - y) * MH / 180); }
    g.fill();
  }
  const d = g.getImageData(0, 0, MW, MH).data;
  land = new Uint8Array(MW * MH);
  for (let i = 0; i < land.length; i++) land[i] = d[i * 4] > 127 ? 1 : 0;
  return land;
};
const vec = (lat, lon) => [Math.cos(lat * D) * Math.cos(lon * D), Math.cos(lat * D) * Math.sin(lon * D), Math.sin(lat * D)];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const A = vec(...HOME.halifax), B = vec(...HOME.saudi), APART = Math.acos(dot(A, B));
/** A point on the shortest way over, 0 at Halifax and 1 in Saudi Arabia. */
const way = t => { const a = Math.sin((1 - t) * APART) / Math.sin(APART), b = Math.sin(t * APART) / Math.sin(APART); return A.map((v, i) => v * a + B[i] * b); };
/** Where the sun is straight overhead. */
const sun = (now = Date.now()) => {
  const n = now / 864e5 - 10957.5, g = (357.53 + 0.98560028 * n) * D, l = (280.46 + 0.9856474 * n) * D + (1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * D, tilt = 23.44 * D;
  const dec = Math.asin(Math.sin(tilt) * Math.sin(l)), ra = Math.atan2(Math.cos(tilt) * Math.sin(l), Math.cos(l));
  return vec(dec / D, ra / D - ((18.697375 + 24.06570983 * n) % 24) * 15);
};

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16);
const ink = h => { const n = parseInt(h.slice(1), 16); return (255 << 24 | (n & 255) << 16 | (n >> 8 & 255) << 8 | n >> 16) >>> 0; };
const tones = s => Uint32Array.from(s.split(' '), ink);
// Night to noon, for sea, green land, desert and ice.
const SEA = tones('#0c1d3f #11284f #143d70 #1a62a0 #2f8fcb #58b6e2'), GREEN = tones('#17363a #1d4640 #25613e #3a8445 #67ad4e #9ccf62'), SAND = tones('#3a3743 #4d4549 #83613d #bd8c4c #e2b76c #f6d894'), ICE = tones('#36507c #48669a #7898c2 #a9c4e0 #dcebf7 #ffffff');
const LAMP = ink('#ffd98a'), LAMP2 = ink('#c98a3c'), AIR = tones('#7cc8f4 #3f7fc0 #27457c'), WHITE = ink('#ffffff'), EDGE = ink('#04101f');

export const createGlobe = (box, { calm }) => {
  const canvas = box.querySelector('canvas'), g = canvas.getContext('2d'), image = g.createImageData(SIZE, SIZE), px = new Uint32Array(image.data.buffer);
  canvas.width = canvas.height = SIZE;
  const map = chart(), tags = Object.fromEntries([...box.querySelectorAll('[data-pin]')].map(e => [e.dataset.pin, e]));
  // The part of the sphere under each pixel never changes. Only the turn does.
  const spots = [], air = [];
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) { const u = (x + 0.5 - MID) / R, v = (MID - y - 0.5) / R, q = u * u + v * v; if (q < 1) spots.push([y * SIZE + x, u, v, Math.sqrt(1 - q)]); else if (q < 1.055) air.push([y * SIZE + x, u, v, (Math.sqrt(q) - 1) / 0.027]); }
  const at = { lat: 33, lon: -10 }, push = { lon: 0, v: 0, lat: 0 }, want = { fly: 0 };
  let fly = 0, chosen = null, held = null, last = 0, running = false, seen = false, drawn = '';
  const turn = () => {
    const la = clamp(at.lat + push.lat, -70, 70) * D, lo = (at.lon + push.lon) * D, sl = Math.sin(la), cl = Math.cos(la), so = Math.sin(lo), co = Math.cos(lo);
    // Right, up and towards you, as directions on the Earth.
    return { r: [-so, co, 0], u: [-sl * co, -sl * so, cl], f: [cl * co, cl * so, sl] };
  };
  const paint = now => {
    const { r, u, f } = turn(), s = sun(), sr = dot(s, r), su = dot(s, u), sf = dot(s, f);
    px.fill(0);
    for (const [o, a, b, c] of spots) {
      const X = a * r[0] + b * u[0] + c * f[0], Y = a * r[1] + b * u[1] + c * f[1], Z = b * u[2] + c * f[2];
      const lat = Math.asin(Z) / D, lon = Math.atan2(Y, X) / D, k = Math.min(MH - 1, (90 - lat) * 2 | 0) * MW + Math.min(MW - 1, (lon + 180) * 2 | 0);
      const x = o % SIZE, y = o / SIZE | 0, day = a * sr + b * su + c * sf, grain = BAYER[(y & 3) << 2 | x & 3];
      const dry = lat < 34 && lat > 13 && lon > -18 && lon < 75 || lat < 32 && lat > 22 && lon < -100 && lon > -116 || lat < -19 && lat > -31 && lon > 114 && lon < 145 || lat > 36 && lat < 46 && lon > 60 && lon < 110;
      const cold = lat > 71 || lat < -63 || lat > 60 && lon > -58 && lon < -18 || lat > 66 && lon < -60 && lon > -130;
      const T = !map[k] ? SEA : cold ? ICE : dry ? SAND : GREEN;
      // Twilight takes a wide band, and the edge of the world falls off a little.
      const light = clamp((day + 0.12) / 0.62) * 4.1 + (day > -0.12 ? 0.9 : 0) - (1 - c) * 0.9 + (c - 0.5) * 0.3;
      px[o] = T[clamp(Math.floor(light + grain), 0, 5) | 0];
      if (T === SEA && day > 0.55 && c > 0.3) { const glint = 2 * day * c - sf; if (glint > 0.985 - grain * 0.03) px[o] = SEA[5]; }
    }
    // Thin air round the edge, blue where the sun reaches it.
    for (const [o, a, b, k] of air) { const day = a * sr + b * su, grain = BAYER[((o / SIZE | 0) & 3) << 2 | o % SIZE & 3]; if (k + grain * 0.7 < 1) px[o] = day > 0.1 ? AIR[0] : day > -0.2 ? AIR[1] : AIR[2]; }
    const put = (x, y, c) => { if (x >= 0 && y >= 0 && x < SIZE && y < SIZE) px[y * SIZE + x] = c; };
    const see = (p, lift = 1) => ({ x: Math.round(MID + dot(p, r) * R * lift - 0.5), y: Math.round(MID - dot(p, u) * R * lift - 0.5), z: dot(p, f) });
    for (let i = 0; i < CITY.length; i += 2) {
      const p = vec(CITY[i], CITY[i + 1]), day = dot(p, s), q = see(p);
      if (q.z > 0.12 && day < -0.02) { put(q.x, q.y, LAMP); if (i % 6 === 0) put(q.x + 1, q.y, LAMP2); if (i % 10 === 0) put(q.x, q.y + 1, LAMP2); }
    }
    // The way over: dots, brighter where the plane has been.
    const path = t => see(way(t), 1 + 0.16 * Math.sin(Math.PI * t));
    const hides = q => q.z < 0 && Math.hypot(q.x - MID, q.y - MID) < R;
    for (let k = 0; k <= 72; k++) { const t = k / 72, q = path(t); if (k % 2 || hides(q)) continue; const done = t <= fly; put(q.x, q.y, done ? WHITE : LAMP); if (done) put(q.x + 1, q.y, WHITE); }
    for (const [id, p] of [['halifax', A], ['saudi', B]]) {
      const q = see(p), beat = calm.matches ? 1 : Math.floor(now / 260 + (id === 'saudi' ? 2 : 0)) % 6;
      if (q.z > 0.05) for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) { const d = Math.abs(i) + Math.abs(j); if (d <= 1) put(q.x + i, q.y + j, WHITE); else if (d === 2) put(q.x + i, q.y + j, EDGE); else if (d === beat + 2 && beat < 3 && (i + j) % 2 === 0) put(q.x + i, q.y + j, LAMP); }
      const tag = tags[id];
      if (tag) { const show = q.z > 0.16; tag.style.translate = `clamp(0px, calc(${(q.x + 0.5) / SIZE * 100}cqw - ${tag.offsetWidth / 2}px), calc(100cqw - ${tag.offsetWidth}px)) calc(${(q.y + 0.5) / SIZE * 100}cqw ${id === 'halifax' ? '- 100% - 14px' : '+ 14px'})`; if (tag.hidden === show) tag.hidden = !show; }
    }
    if (fly > 0.004 && fly < 0.996 || calm.matches) {
      const t = clamp(fly, 0.02, 0.98), q = path(t), n = path(Math.min(1, t + 0.02)), b = path(Math.max(0, t - 0.02));
      if (!hides(q)) {
        const dx = n.x - b.x, dy = n.y - b.y, l = Math.hypot(dx, dy) || 1, ax = dx / l * (heading < 0 ? -1 : 1), ay = dy / l * (heading < 0 ? -1 : 1), body = [];
        for (let k = -6; k <= 6; k += 0.5) body.push([ax * k, ay * k]);
        for (let k = 0.5; k <= 5.5; k += 0.5) for (const m of [-1, 1]) body.push([-ax * k * 0.55 - ay * k * m + ax, -ay * k * 0.55 + ax * k * m + ay], [-ax * k * 0.55 - ay * k * m + ax * 2, -ay * k * 0.55 + ax * k * m + ay * 2]);
        for (let k = 0.5; k <= 2.5; k += 0.5) for (const m of [-1, 1]) body.push([-ax * 5 - ax * k * 0.4 - ay * k * m, -ay * 5 - ay * k * 0.4 + ax * k * m]);
        const cells = new Set(body.map(([x, y]) => Math.round(q.x + x) + ',' + Math.round(q.y + y)));
        for (const c of cells) { const [x, y] = c.split(',').map(Number); for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!cells.has(`${x + i},${y + j}`)) put(x + i, y + j, EDGE); }
        for (const c of cells) put(...c.split(',').map(Number), WHITE);
      }
    }
    g.putImageData(image, 0, 0);
  };
  let heading = 1;
  const goal = () => {
    if (chosen) return chosen === 'saudi' ? 1 : 0;
    const b = box.getBoundingClientRect(), k = clamp((innerHeight * 0.86 - (b.top + b.height / 2)) / (innerHeight * 0.72)), from = window.where?.home === 'halifax' ? 0 : 1;
    // Starts at the home you're in and lands in the other one as you scroll past.
    return from ? 1 - k : k;
  };
  const step = now => {
    if (!seen || document.hidden || !box.isConnected) { running = false; return; }
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    want.fly = goal();
    const was = fly;
    fly = calm.matches ? want.fly : lerp(fly, want.fly, 1 - Math.exp(-dt * (chosen ? 2.6 : 7)));
    if (Math.abs(want.fly - fly) < 0.0005) fly = want.fly;
    if (Math.abs(fly - was) > 0.0004) heading = Math.sign(fly - was);
    at.lon = lerp(-46, 26, smooth(fly)); at.lat = lerp(38, 27, smooth(fly));
    if (!held) {
      push.lon += push.v * dt; push.v *= Math.exp(-dt * 2.2);
      if (Math.abs(push.v) < 14) { push.lon = lerp(push.lon, Math.round(push.lon / 360) * 360, 1 - Math.exp(-dt * 1.1)); push.lat = lerp(push.lat, 0, 1 - Math.exp(-dt * 1.1)); }
    }
    // Twenty pictures a second is plenty for pixels this size.
    const key = `${fly.toFixed(3)} ${push.lon.toFixed(1)} ${push.lat.toFixed(1)} ${calm.matches ? 0 : Math.floor(now / 260)}`;
    if (key !== drawn && now - (step.at || 0) > 45) { drawn = key; step.at = now; paint(now); }
    requestAnimationFrame(step);
  };
  const wake = () => { if (!running && seen) { running = true; last = performance.now(); requestAnimationFrame(step); } };
  const watch = new IntersectionObserver(([e]) => { seen = e.isIntersecting; wake(); }, { rootMargin: '60px' });
  watch.observe(box);
  const revive = () => wake();
  document.addEventListener('visibilitychange', revive);
  canvas.addEventListener('pointerdown', e => { if (e.button) return; held = { id: e.pointerId, x: e.clientX, y: e.clientY, at: e.timeStamp, mouse: e.pointerType === 'mouse' }; push.v = 0; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => {
    if (held?.id !== e.pointerId) return;
    const k = 180 / Math.PI / (canvas.clientWidth * R / SIZE), dx = -(e.clientX - held.x) * k, dt = Math.max(0.008, (e.timeStamp - held.at) / 1000);
    push.lon += dx; push.v = lerp(push.v, clamp(dx / dt, -420, 420), 0.5);
    if (held.mouse) push.lat = clamp(push.lat + (e.clientY - held.y) * k, -60, 60);
    Object.assign(held, { x: e.clientX, y: e.clientY, at: e.timeStamp });
  });
  const drop = e => { if (held?.id === e.pointerId) { if (e.timeStamp - held.at > 90) push.v = 0; held = null; } };
  canvas.addEventListener('pointerup', drop); canvas.addEventListener('pointercancel', drop);
  fly = goal();
  return {
    /** Fly to one home and stay there. */
    look(id) { chosen = id; push.v = 0; push.lon -= Math.round(push.lon / 360) * 360; wake(); },
    close() { watch.disconnect(); document.removeEventListener('visibilitychange', revive); seen = false; },
    get state() { return { fly, lon: at.lon + push.lon, lat: at.lat + push.lat, running }; },
  };
};
