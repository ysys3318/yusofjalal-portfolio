// Two homes, each a whole lit world. Whichever one you're in, the Mac's screen shows the other. No libraries.
import { add, apply, chain, clamp, invert, lerp, linear, lookAt, mix3, mul, norm, ortho, perspective, rad, rotX, rotY, rotZ, scale, smooth, sub, translate } from './math.js';
import { letter, MAC, macBase, macLid, phone, PHONE } from './geometry.js';
import { LETTERS } from './letters.js';
import * as SH from './shaders.js';
import { calm, cold } from './prefs.js';
import { memory, otherHome } from './scenes.js';
import { drawKeys } from './screens.js';
import { POSES, WINDOW } from './poses.js';

const ART_W = 416, FOV = rad(26), TAN = Math.tan(FOV / 2);
const NUMERIC = Object.keys(POSES.hero).filter(k => typeof POSES.hero[k] === 'number');
const SPRING = { depth: 9.5, title: 7, phoneOn: 14, macOn: 12, veil: 8, veilTop: 8, brand: 11, split: 9, app: 12, fan: 7 };
const HX = MAC.screen.w / 2, HY = (MAC.screen.z1 - MAC.screen.z0) / 2, SCREEN = HX / HY;
const P_HX = PHONE.w / 2 - PHONE.m, P_HZ = PHONE.h / 2 - PHONE.m;
const APP = ['home', 'purchases', 'fair-share'];

export function createStage(canvas, hooks) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
  if (!gl) return null;
  const hdr = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float');
  const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
  const coarse = matchMedia('(pointer: coarse)').matches;

  /* ---------- GL helpers ---------- */
  const program = (vs, fs) => {
    // ?cold defeats the driver's shader cache, to time a first visit.
    if (cold) fs = fs.replace('void main() {', `void main() { if (gl_FragCoord.x < -${(1 + Math.random() * 1e4).toFixed(4)}) discard;`);
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name.replace(/\[0\]$/, '')] = gl.getUniformLocation(p, a.name); }
    return { p, u };
  };
  const texture = (o = {}) => {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, o.min ?? gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, o.mag ?? gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, o.wrap ?? gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  };
  const upload = (t, src, mips) => {
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, src);
    if (mips) { gl.generateMipmap(gl.TEXTURE_2D); if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8); }
  };
  const blank = (t, w, h) => { gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); };
  const target = t => {
    const f = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    if (t) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    return f;
  };
  const bind = (unit, t) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); };
  const solid = m => {
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(m.v), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(m.i), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
    gl.bindVertexArray(null);
    return { vao, n: m.i.length };
  };
  const show = g => { gl.bindVertexArray(g.vao); gl.drawElements(gl.TRIANGLES, g.n, gl.UNSIGNED_INT, 0); };

  const P = {
    world: program(SH.FULL_VS, SH.WORLD_FS), blit: program(SH.FULL_VS, SH.BLIT_FS), brand: program(SH.FULL_VS, SH.BRAND_FS),
    env: program(SH.FULL_VS, SH.ENV_FS), pre: program(SH.FULL_VS, SH.PREFILTER_FS),
    depth: program(SH.DEPTH_VS, SH.DEPTH_FS), obj: program(SH.OBJ_VS, SH.OBJ_FS), letter: program(SH.LETTER_VS, SH.LETTER_FS),
    glow: program(SH.FULL_VS, SH.GLOW_FS), post: program(SH.FULL_VS, SH.POST_FS),
  };
  const empty = gl.createVertexArray();
  const full = () => { gl.bindVertexArray(empty); gl.drawArrays(gl.TRIANGLES, 0, 3); };

  /* ---------- Things ---------- */
  const base = macBase(), lidMesh = macLid(), ph = phone();
  const G = {
    body: solid(base.body), well: solid(base.well), keys: solid(base.keys),
    shell: solid(lidMesh.shell), back: solid(lidMesh.back), front: solid(lidMesh.front),
    frame: solid(ph.frame), glass: solid(ph.glass),
  };
  const glyph = Object.fromEntries(Object.entries(LETTERS).map(([c, rows]) => [c, { ...solid(letter(rows)), w: rows[0].length }]));
  const T = { keys: texture({ min: gl.LINEAR_MIPMAP_LINEAR }), app: APP.map(() => texture({ min: gl.LINEAR_MIPMAP_LINEAR })) };
  upload(T.keys, drawKeys(), true);

  /* ---------- A home: its light, its shadows and its picture ---------- */
  const EW = 256, EH = 128, LEVELS = 6, SM = coarse ? 1024 : 2048;
  const envFmt = hdr ? [gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT] : [gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE];
  const envTex = (w, h, min) => { const t = texture({ min, wrap: gl.REPEAT }); gl.texImage2D(gl.TEXTURE_2D, 0, envFmt[0], w, h, 0, envFmt[1], envFmt[2], null); return t; };
  const envSrc = envTex(EW, EH, gl.LINEAR_MIPMAP_LINEAR), envSrcFB = target(envSrc), envFB = target(null);
  const rig = () => {
    const pre = envTex(EW, EH, gl.LINEAR_MIPMAP_LINEAR);
    for (let l = 1; l < LEVELS; l++) gl.texImage2D(gl.TEXTURE_2D, l, envFmt[0], EW >> l, EH >> l, 0, envFmt[1], envFmt[2], null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LEVEL, LEVELS - 1);
    const irr = envTex(32, 16, gl.LINEAR), irrFB = target(irr);
    const shadow = texture();
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, SM, SM, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
    const shadowFB = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, shadowFB);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shadow, 0);
    gl.drawBuffers([gl.NONE]);
    const pic = texture({ min: gl.LINEAR_MIPMAP_LINEAR });
    blank(pic, 2, 2);
    if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    return { A: null, B: null, wave: { on: false, t: 0, x: 0, y: 0, mix: 0 }, pre, irr, irrFB, shadow, shadowFB, pic, picFB: target(pic), pw: 2, ph: 2, dirty: true };
  };
  const homes = { saudi: rig(), halifax: rig() };

  /* ---------- Canvases behind the canvas ---------- */
  // Pixel art goes to a small picture, one fragment per art pixel. Then everything meets in a smoothed one.
  const small = () => { const t = texture({ min: gl.NEAREST, mag: gl.NEAREST }), f = target(t), d = gl.createRenderbuffer(); return { t, f, d, w: 0, h: 0 }; };
  const pixels = [small(), small()];
  const fit = (s, w, h) => {
    if (s.w === w && s.h === h) return;
    s.w = w; s.h = h; blank(s.t, w, h);
    gl.bindRenderbuffer(gl.RENDERBUFFER, s.d); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
    gl.bindFramebuffer(gl.FRAMEBUFFER, s.f); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, s.d);
  };
  const msFB = gl.createFramebuffer(), msC = gl.createRenderbuffer(), msD = gl.createRenderbuffer(), ms = { w: 0, h: 0 };
  const samples = Math.min(4, gl.getParameter(gl.MAX_SAMPLES));
  const room = (w, h) => {
    if (ms.w >= w && ms.h >= h) return;
    ms.w = Math.max(w, ms.w); ms.h = Math.max(h, ms.h);
    gl.bindFramebuffer(gl.FRAMEBUFFER, msFB);
    for (const [r, f, a] of [[msC, gl.RGBA8, gl.COLOR_ATTACHMENT0], [msD, gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT]]) {
      gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, f, ms.w, ms.h);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, a, gl.RENDERBUFFER, r);
    }
  };
  const flatT = texture({ min: gl.LINEAR }), flatFB = target(flatT);
  const glow = [0, 1, 2, 3].map(() => { const t = texture(); return { t, f: target(t), w: 0, h: 0 }; });

  /* ---------- Scenery ---------- */
  const art = new Map();
  const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  const ready = s => {
    if (!art.has(s.id)) {
      art.set(s.id, Promise.all([load(`/worlds/${s.id}.png`), load(`/worlds/${s.id}-fx.png`), load(`/worlds/${s.id}-flat.png`)]).then(([a, f, whole]) => {
        const o = { min: gl.NEAREST, mag: gl.NEAREST }, r = { art: texture(o), fx: texture(o) };
        gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
        upload(r.art, a); upload(r.fx, f);
        // The colour this place throws on the keys when it is on the screen.
        const c = document.createElement('canvas'); c.width = 8; c.height = 5;
        const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(whole, 0, 0, 8, 5);
        const d = g.getImageData(0, 0, 8, 5).data, m = [0, 0, 0];
        for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) m[k] += (d[i + k] / 255) ** 2.2 / 40;
        r.throws = m;
        return r;
      }));
      art.get(s.id).catch(() => art.delete(s.id));
    }
    return art.get(s.id);
  };
  Promise.all(APP.map((n, i) => load(`/talatna/${n}.webp`).then(im => upload(T.app[i], im, true)))).then(() => wake()).catch(() => {});

  /* ---------- State ---------- */
  const now = {}, vel = {}, goal = {};
  NUMERIC.forEach(k => { now[k] = goal[k] = POSES.hero[k]; vel[k] = 0; });
  let first = 'saudi', started = false, alive = false;   // the home you're in after an even number of trips
  const trip = { on: false, t: 0 };                      // a trip somebody asked for, on top of the scroll
  const lid = { a: 0, v: 0, grab: null };
  const pointer = { x: 0, y: 0, sx: 0, sy: 0 }, poke = { x: 0, y: 0, vx: 0, vy: 0 };
  let vw = 0, vh = 0, W = 0, H = 0, cell = 4, quality = 1, slow = 0, awake = 30, last = 0, clock = 0, tick = -1, born = 0, turn = 0;
  let cam, eyeNow, macM, lidM, phoneM, seen = '', studio = 0;
  const debug = { speed: 1, now, goal, lid, trip, homes, frames: 0 };
  const wake = (n = 3) => { awake = Math.max(awake, n); };

  const depth = () => {
    const e = now.depth + trip.t, n = Math.floor(e + 0.0005);
    return { n, f: clamp(e - n, 0, 1) };
  };
  const here = () => (depth().n % 2 ? otherHome(first) : first);

  const resize = () => {
    vw = innerWidth; vh = innerHeight;
    let dpr = Math.min(devicePixelRatio || 1, 2);
    const most = (coarse ? 2.6e6 : 5.4e6) * quality * quality;
    if (quality < 1 || vw * vh * dpr * dpr > most) dpr = Math.min(dpr * quality, Math.sqrt(most / (vw * vh)));
    W = canvas.width = Math.round(vw * dpr); H = canvas.height = Math.round(vh * dpr);
    cell = Math.max(2, Math.ceil(Math.max(W / 392, H / 231)));
    blank(flatT, W, H); ms.w = ms.h = 0;
    glow.forEach((g, i) => { g.w = Math.max(1, W >> (i < 2 ? 2 : 4)); g.h = Math.max(1, H >> (i < 2 ? 2 : 4)); blank(g.t, g.w, g.h); });
    document.documentElement.style.setProperty('--cell', `${cell / dpr}px`);
    Object.values(homes).forEach(r => { r.dirty = true; });
    wake(12);
  };

  /* ---------- Light, blended while a home changes its view ---------- */
  const light = r => {
    const a = r.A.scene, b = (r.B || r.A).scene, t = r.wave.mix;
    const v = k => mix3(a[k], b[k], t), n = k => lerp(a[k], b[k], t);
    return { sun: norm(v('sun')), sunCol: mix3(v('sunCol'), [0.5, 0.5, 0.47], studio), fill: v('fill'), ground: v('ground'), gain: n('gain'), size: n('size'), horizon: n('horizon'), exposure: lerp(n('exposure'), 1, studio), throws: mix3(r.A.tex.throws, (r.B || r.A).tex.throws, t) };
  };
  const relight = (r, L) => {
    gl.disable(gl.DEPTH_TEST);
    gl.useProgram(P.env.p);
    const u = P.env.u;
    bind(0, r.A.tex.art); bind(1, (r.B || r.A).tex.art);
    gl.uniform1i(u.uArtA, 0); gl.uniform1i(u.uArtB, 1); gl.uniform1f(u.uMix, r.wave.mix);
    gl.uniform3fv(u.uSun, L.sun); gl.uniform3fv(u.uSunCol, L.sunCol); gl.uniform3fv(u.uFill, L.fill); gl.uniform3fv(u.uGround, L.ground);
    gl.uniform3f(u.uTune, L.horizon, L.gain, L.size); gl.uniform1f(u.uPlain, studio); gl.uniform2f(u.uSize, EW, EH);
    gl.bindFramebuffer(gl.FRAMEBUFFER, envSrcFB); gl.viewport(0, 0, EW, EH); full();
    bind(0, envSrc); gl.generateMipmap(gl.TEXTURE_2D);
    gl.useProgram(P.pre.p);
    const q = P.pre.u;
    gl.uniform1i(q.uTex, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, envFB);
    for (let l = 0; l < LEVELS; l++) {
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, r.pre, l);
      const w = EW >> l, h = EH >> l;
      gl.viewport(0, 0, w, h); gl.uniform2f(q.uSize, w, h);
      gl.uniform1f(q.uRough, Math.max(0.03, l / 5)); gl.uniform1f(q.uLod, l === 0 ? 0 : Math.min(4, 0.6 + l * 0.7)); full();
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, r.irrFB);
    gl.viewport(0, 0, 32, 16); gl.uniform2f(q.uSize, 32, 16); gl.uniform1f(q.uRough, 2); gl.uniform1f(q.uLod, 3); full();
    r.dirty = false;
  };

  /* ---------- Movement ---------- */
  const spring = (k, dt) => {
    const w = SPRING[k] || 8.5, a = w * w * (goal[k] - now[k]) - 2 * w * vel[k];
    vel[k] += a * dt; now[k] += vel[k] * dt;
    return Math.abs(vel[k]) + Math.abs(goal[k] - now[k]) * 4;
  };
  const moveLid = dt => {
    const w = lid.grab?.moved ? 24 : 6.4, to = lid.grab?.moved ? lid.grab.goal : started && born > 0.25 ? goal.lid : 0;
    lid.v += (w * w * (to - lid.a) - 2 * 0.86 * w * lid.v) * dt;
    lid.a += lid.v * dt;
    if (lid.a > 126) { lid.a = 126; lid.v *= -0.2; }
    if (lid.a < 0) { lid.a = 0; lid.v *= -0.15; }
    return Math.abs(lid.v) + Math.abs(to - lid.a);
  };

  /* ---------- Where you stand ---------- */
  const place = () => {
    const S = now, asp = vw / vh, wide = smooth(0.8, 1.35, asp);
    const ax = lerp(S.tx, S.ax, wide), ay = lerp(S.ty, S.ay, wide);
    // On tall screens the words take the top third, so things must fit in what's left.
    const see = Math.max(S.h * lerp(lerp(1.45, 1.55, S.brand), 1, wide), S.w / asp), d = see / (2 * TAN);
    const sway = 1 - S.brand * 0.6;
    const yaw = rad(S.yaw + pointer.sx * 4.2 * sway), tilt = lerp(S.tpitch, S.pitch, wide);
    const pitch = rad(clamp(tilt - pointer.sy * 2.2 * sway, S.brand > 0.5 ? -8 : 1, 70));
    const f = [S.fx, S.fy, S.fz];
    const eye = add(f, scale([Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)], d));
    const lens = (dd, x, y) => perspective(FOV, asp, Math.max(0.6, Math.min(dd * 0.2, dd - 70)), dd + 150, x, y);
    const VP = mul(lens(d, ax, ay), lookAt(eye, f));
    macM = chain(translate(S.mx, 0, S.mz), rotY(rad(S.myaw)));
    lidM = chain(macM, translate(0, MAC.hingeY, MAC.hingeZ), rotX(-rad(lid.a)));
    phoneM = chain(translate(S.px, S.py, S.pz), rotY(rad(S.pry + poke.y + pointer.sx * 7 * S.brand)), rotX(rad(S.prx + poke.x + pointer.sy * 5 * S.brand)), rotZ(rad(S.prz)));
    cam = { VP, eye, inv: invert(VP), see, d, wide, yaw: rad(S.yaw), pitch: rad(tilt), f, ax, ay, asp };

    // On the way in, the camera swings square to the glass and closes at an even pace.
    const t = depth().f;
    if (t < 0.0005) { eyeNow = cam; return; }
    const at = (m, p, w = 1) => apply(m, p, w).slice(0, 3);
    const c = at(lidM, [0, 0, MAC.screen.z0 + HY]), n = norm(at(lidM, [0, -1, 0], 0)), up = norm(at(lidM, [0, 0, 1], 0));
    const g = smooth(0, 1, t), h = smooth(0, 0.82, t), d1 = (asp > SCREEN ? HX / asp : HY) / TAN;
    const off = sub(eye, c), d0 = Math.hypot(...off), dist = d0 * (d1 / d0) ** g;
    const dir = norm(mix3(scale(off, 1 / d0), n, h)), e = add(c, scale(dir, dist));
    const look = mix3(f, c, smooth(0, 0.6, t)), k = 1 - smooth(0, 0.75, t);
    const V = mul(lens(dist, ax * k, ay * k), lookAt(e, look, norm(mix3([0, 1, 0], up, h))));
    eyeNow = { ...cam, VP: V, eye: e, inv: invert(V), pitch: rad(lerp(tilt, Math.asin(clamp(n[1], -1, 1)) * 180 / Math.PI, h)) };
  };
  const toScreen = p => { const c = apply(eyeNow.VP, p); return [(c[0] / c[3] * 0.5 + 0.5) * vw, (0.5 - c[1] / c[3] * 0.5) * vh, c[3]]; };
  const inside = (pts, x, y) => {
    let hit = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [xi, yi] = pts[i], [xj, yj] = pts[j];
      if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) hit = !hit;
    }
    return hit;
  };
  const corners = (m, w, z0, z1, y) => [[-w, z0], [w, z0], [w, z1], [-w, z1]].map(([x, z]) => toScreen(apply(m, [x, y, z]).slice(0, 3)));
  const macShown = () => now.brand < 0.98;
  const overLid = (x, y) => cam && macShown() && inside(corners(lidM, MAC.w / 2, 0.5, 21, lid.a < 6 ? MAC.lid : 0), x, y);

  /* ---------- Changing places ---------- */
  const arrive = () => {
    // Once the glass fills the view you are as good as there, so the label and the ink change with it.
    const { n, f } = depth(), h = (n + (f > 0.9)) % 2 ? otherHome(first) : first, r = homes[h];
    if (!r.A) return;
    const s = (r.B || r.A).scene;
    if (s.id !== seen) { seen = s.id; memory.visit(s); hooks.scene?.(s); }
  };
  const sweep = async (r, s, from) => {
    const tex = await ready(s);
    if (r.B) r.A = r.B;
    if (r.A?.scene.id === s.id) { r.B = null; Object.assign(r.wave, { on: false, mix: 0 }); r.dirty = true; return; }
    r.B = { scene: s, tex };
    const c = cell * vw / W;
    Object.assign(r.wave, { on: true, t: 0, mix: 0, x: from[0] / c, y: from[1] / c });
    r.dirty = true; arrive(); wake();
  };
  const moveWave = (r, dt) => {
    const w = r.wave;
    if (!w.on) return;
    w.t += dt / (calm.matches ? 0.25 : 1.25);
    w.mix = smooth(0.02, 0.42, w.t);
    r.dirty = true;
    if (w.t >= 1) { r.A = r.B; r.B = null; w.on = false; w.mix = 0; }
  };
  const flip = () => { first = otherHome(first); trip.on = false; trip.t = 0; arrive(); wake(12); };
  const travel = () => {
    if (trip.on || !homes[otherHome(here())].A) return;
    if (calm.matches || !macShown() || depth().f > 0.02) flip(); else { trip.on = true; trip.t = 0; trip.from = clock; wake(); }
  };
  const goTo = async s => {
    if (s.home === here()) { if (seen !== s.id) sweep(homes[s.home], s, [60, vh - 40]); return; }
    const r = homes[s.home], tex = await ready(s);
    r.A = { scene: s, tex }; r.B = null; Object.assign(r.wave, { on: false, mix: 0 }); r.dirty = true;
    wake(12); travel();
  };

  /* ---------- Poses ---------- */
  const settle = () => { NUMERIC.forEach(k => { now[k] = goal[k]; vel[k] = 0; }); };
  // Blend two named poses. t runs 0..1 between them.
  const aim = (a, b, t) => {
    const p = POSES[a], q = POSES[b], win = WINDOW[b] || {};
    for (const k of NUMERIC) { const [x, y] = win[k] || [0.04, 0.96]; goal[k] = lerp(p[k], q[k], k === 'depth' ? clamp((t - x) / (y - x)) : smooth(x, y, t)); }
    if (!started) settle();
    wake();
  };
  // A new page starts counting its trips from wherever you are.
  const rebase = () => { first = here(); now.depth = goal.depth = 0; vel.depth = 0; trip.on = false; trip.t = 0; };

  /* ---------- Hands ---------- */
  const busy = e => e.target.closest?.('a,button,input,dialog,label');
  addEventListener('pointerdown', e => {
    if (e.button || busy(e) || e.pointerType === 'touch' || !overLid(e.clientX, e.clientY) || depth().f > 0.02) return;
    lid.grab = { y: e.clientY, a: lid.a, goal: lid.a, moved: false };
    e.preventDefault();
  });
  addEventListener('pointermove', e => {
    if (e.pointerType !== 'touch') { pointer.x = e.clientX / vw * 2 - 1; pointer.y = e.clientY / vh * 2 - 1; }
    if (lid.grab) {
      const dy = e.clientY - lid.grab.y;
      if (Math.abs(dy) > 5) lid.grab.moved = true;
      lid.grab.goal = clamp(lid.grab.a - dy * 120 / (vh * 0.42), 0, 124);
    } else if (e.pointerType === 'mouse') document.documentElement.classList.toggle('can-enter', !busy(e) && depth().f < 0.02 && !!overLid(e.clientX, e.clientY));
    wake();
  }, { passive: true });
  const letGo = () => { lid.grab = null; wake(); };
  addEventListener('pointerup', letGo); addEventListener('pointercancel', letGo);
  document.addEventListener('pointerleave', () => { pointer.x = pointer.y = 0; wake(); });
  // A click or tap on the glass takes you through it.
  let pulled = false;
  addEventListener('pointerdown', () => { pulled = false; }, true);
  addEventListener('pointermove', () => { if (lid.grab?.moved) pulled = true; }, { passive: true });
  addEventListener('click', e => { if (!busy(e) && !pulled && lid.a > 60 && overLid(e.clientX, e.clientY)) travel(); });

  /* ---------- Drawing one home into one picture ---------- */
  const things = () => {
    const alu = [0.80, 0.81, 0.83], list = [];
    if (now.brand < 0.995) list.push([G.body, macM, 2, alu], [G.well, macM, 4, [0, 0, 0]], [G.keys, macM, 3, [0, 0, 0]], [G.shell, lidM, 1, alu], [G.back, lidM, 1, alu], [G.front, lidM, 5, [0, 0, 0]]);
    const slate = [0.50, 0.49, 0.48], one = (m, app) => list.push([G.frame, m, 7, slate, app], [G.glass, m, 8, [0, 0, 0], app]);
    if (now.fan > 0.002) {
      const e = now.fan;
      one(mul(phoneM, chain(translate(-8.6 * e, -1.6 * e, 0.9 * e), rotY(rad(11 * e)), rotZ(rad(-13 * e)))), 0);
      one(mul(phoneM, chain(translate(8.6 * e, -1.6 * e, 0.9 * e), rotY(rad(-11 * e)), rotZ(rad(13 * e)))), 2);
      one(phoneM, lerp(now.app, 1, e));
    } else one(phoneM, now.app);
    return list;
  };

  const panels = (u, L, other) => {
    const dir = (m, v) => apply(m, v, 0).slice(0, 3), at = (m, v) => apply(m, v).slice(0, 3);
    const on = now.macOn * smooth(4, 34, lid.a), th = other.A ? light(other).throws : [0, 0, 0];
    [[at(lidM, [0, 0, MAC.screen.z0 + HY]), dir(lidM, [HX, 0, 0]), dir(lidM, [0, 0, HY]), dir(lidM, [0, -1, 0]), scale(th, on * 3.4)],
      [at(phoneM, [0, PHONE.t / 2, 0]), dir(phoneM, [P_HX, 0, 0]), dir(phoneM, [0, 0, -P_HZ]), dir(phoneM, [0, 1, 0]), scale([0.62, 0.70, 0.62], now.phoneOn * 0.7)],
    ].forEach((v, i) => ['c', 'x', 'y', 'n', 'col'].forEach((k, j) => gl.uniform3fv(u[`uPanel[${i}].${k}`], v[j])));
  };

  const NAME = ['YUSOF', 'JALAL'];
  const drawName = (r, VP, grid) => {
    if (now.title < 0.004) return;
    const s = r.B && r.wave.mix > 0.5 ? r.B.scene : r.A.scene, one = cam.asp > 1;
    const rows = one ? [NAME.join(' ')] : NAME, len = w => [...w].reduce((n, c) => n + (c === ' ' ? 6 : glyph[c].w + 1), -1);
    const L = cam.d + 46, hy = L * TAN, hx = hy * cam.asp, wide = Math.max(...rows.map(len));
    const u = one ? Math.min(0.80 * 2 * hx / wide, (vh < 520 ? 0.16 : 0.20) * 2 * hy / 9) : Math.min(0.86 * 2 * hx / wide, 0.54 * hy / 20.5);
    const back = [Math.sin(cam.yaw) * Math.cos(cam.pitch), Math.sin(cam.pitch), Math.cos(cam.yaw) * Math.cos(cam.pitch)];
    const right = [Math.cos(cam.yaw), 0, -Math.sin(cam.yaw)], up = [-Math.sin(cam.yaw) * Math.sin(cam.pitch), Math.cos(cam.pitch), -Math.cos(cam.yaw) * Math.sin(cam.pitch)];
    const eye = add(cam.f, scale(back, cam.d));
    gl.useProgram(P.letter.p);
    const q = P.letter.u;
    gl.uniformMatrix4fv(q.uVP, false, VP); gl.uniform3fv(q.uTone, s.titleRGB); gl.uniform2fv(q.uGrid, grid);
    let k = 0;
    rows.forEach((w, j) => {
      let x = -len(w) / 2;
      for (const c of w) {
        if (c === ' ') { x += 6; continue; }
        // Each letter drops in, then rides the air a little.
        const born_ = calm.matches ? 9 : born - 0.35 - k * 0.07, fall = Math.max(0, 1 - born_ / 0.62), bounce = born_ > 0.62 ? Math.exp(-(born_ - 0.62) * 6) * Math.sin((born_ - 0.62) * 17) * 0.9 : 0;
        const float_ = calm.matches ? 0 : Math.sin(clock * 1.1 + k * 0.55) * 0.22;
        const top = one ? (vh < 520 ? 0.56 : 0.62) : 0.60 - j * 9 * 1.28 * u / hy;
        const lift = fall * fall * 34 + (1 - smooth(0, 1, now.title)) * (22 + k * 1.6);
        const pos = add(add(eye, scale(back, -L)), add(scale(right, x * u - cam.ax * hx), scale(up, (top - cam.ay) * hy + (lift + bounce + float_ - 4.5) * u)));
        gl.uniformMatrix4fv(q.uM, false, chain(translate(...pos), rotY(cam.yaw), rotX(-cam.pitch * 0.55), new Float32Array([u, 0, 0, 0, 0, u, 0, 0, 0, 0, u, 0, 0, 0, 0, 1])));
        show(glyph[c]);
        x += glyph[c].w + 1; k++;
      }
    });
  };

  // out: null for the page itself, or a home whose picture the other Mac will show.
  const draw = (home, view, out, q) => {
    const r = homes[home], other = homes[otherHome(home)], L = light(r), S = now, t = calm.matches ? 0 : tick / 10;
    if (r.dirty) relight(r, L);
    const list = things(), mid = [S.fx * 0.75, S.brand > 0.5 ? S.fy : 4, S.brand > 0.5 ? S.fz : 3];
    const sunMat = mul(ortho(-37, 37, -37, 37, 10, 190), lookAt(add(mid, scale(L.sun, 90)), mid));

    // Shadows are only redrawn when something, or the sun, has moved.
    const cast = [sunMat, macM, lidM, phoneM].map(m => m.reduce((n, v, i) => n + v * (i + 1.37) * 7.1, 0).toFixed(3)).join() + now.fan.toFixed(3) + (now.brand < 0.995);
    if (r.cast !== cast) {
      r.cast = cast;
      gl.bindFramebuffer(gl.FRAMEBUFFER, r.shadowFB);
      gl.viewport(0, 0, SM, SM); gl.enable(gl.DEPTH_TEST); gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(2, 4);
      gl.useProgram(P.depth.p); gl.uniformMatrix4fv(P.depth.u.uSunMat, false, sunMat);
      for (const [g, m] of list) { gl.uniformMatrix4fv(P.depth.u.uM, false, m); show(g); }
      gl.disable(gl.POLYGON_OFFSET_FILL);
    }
    const lights = u => {
      gl.uniform3fv(u.uSun, L.sun); gl.uniform3fv(u.uSunCol, L.sunCol); gl.uniformMatrix4fv(u.uSunMat, false, sunMat);
      bind(7, r.shadow); gl.uniform1i(u.uShadow, 7); panels(u, L, other);
    };

    // The page is a window cut from the middle of the Mac's wider picture, so arriving changes nothing.
    const sx = out ? Math.min(1, cam.asp / SCREEN) : 1, sy = out ? Math.min(1, SCREEN / cam.asp) : 1;
    const ox = (W / sx - W) / 2, oy = (H / sy - H) / 2, lead = [Math.ceil(ox / cell), Math.ceil(oy / cell)];
    const grid = [lead[0] + Math.ceil((W + ox) / cell), lead[1] + Math.ceil((H + oy) / cell)];
    const pw = Math.round(W / sx * q), ph_ = Math.round(H / sy * q), px = pixels[out ? 1 : 0];
    fit(px, ...grid);

    /* The pixel world, one fragment per art pixel */
    const A = r.A, B = r.B || r.A, u = P.world.u, w = r.wave;
    gl.disable(gl.DEPTH_TEST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, px.f); gl.viewport(0, 0, ...grid); gl.clear(gl.DEPTH_BUFFER_BIT);
    if (S.brand < 0.999) {
      gl.useProgram(P.world.p); lights(u);
      [[A.tex.art, 'uArtA'], [A.tex.fx, 'uFxA'], [B.tex.art, 'uArtB'], [B.tex.fx, 'uFxB']].forEach(([x, n], i) => { bind(i, x); gl.uniform1i(u[n], i); });
      const cols = Math.ceil(W / cell), focus = lerp(lerp(A.scene.focus, B.scene.focus, w.mix), ART_W / 2, cam.wide);
      const pan = lerp(A.scene.pan, B.scene.pan, w.mix) * cam.wide;
      const drift = pan + S.artX + (S.yaw + pointer.sx * 4.2) * -0.55 + S.fx * 0.22;
      const offX = clamp(focus - cols / 2 + drift, 0, Math.max(0, ART_W - cols));
      const tip = (view.pitch - cam.pitch) * 180 / Math.PI;
      const offY = clamp(S.artY - pointer.sy * 1.2 + tip * 2.2 - (S.fy - 8) * 0.5, -40, 80);
      gl.uniform2i(u.uId, A.scene.index, B.scene.index);
      gl.uniform2fv(u.uGrid, grid); gl.uniform2fv(u.uLead, lead); gl.uniform2f(u.uStep, cell / W, cell / H);
      gl.uniform2f(u.uOff, Math.round(offX), Math.round(offY));
      gl.uniform3f(u.uShift, Math.round((pan - drift) * 0.35), 0, Math.round(clamp((drift - pan) * 0.35, -4, 4)));
      gl.uniform1f(u.uTick, t);
      gl.uniform4f(u.uWave, w.x, w.y, w.on ? w.t ** 1.35 * Math.hypot(...grid) * 1.35 : 0, w.on ? 1 : 0);
      gl.uniform3fv(u.uRampA, A.scene.ramp); gl.uniform3fv(u.uRampB, B.scene.ramp);
      gl.uniform2i(u.uStone, A.scene.stone, B.scene.stone);
      gl.uniform3fv(u.uVeilA, A.scene.veilRGB); gl.uniform3fv(u.uVeilB, B.scene.veilRGB);
      gl.uniform4f(u.uVeil, S.veil * cam.wide * 1.35, 0.62, S.veilTop * (1.5 - clamp(S.veil * 3, 0, 1) * cam.wide * 1.15), 0.62);
      const d = new Date(), mk = (d.getUTCHours() + 3) * 60 + d.getUTCMinutes();
      gl.uniform2f(u.uClock, (mk % 720) / 720 * 2 * Math.PI, (mk % 60) / 60 * 2 * Math.PI);
      gl.uniformMatrix4fv(u.uInv, false, view.inv); gl.uniform3fv(u.uEye, view.eye); gl.uniform1f(u.uLedge, 1);
      const yawOf = a => [Math.cos(rad(a)), Math.sin(rad(a))], tilt = Math.sin(rad(S.prx));
      const low = Math.max(0, S.py - Math.abs(tilt) * PHONE.h / 2 - Math.abs(Math.cos(rad(S.prx))) * PHONE.t / 2);
      gl.uniform4fv(u.uFoot, [S.mx, S.mz, ...yawOf(S.myaw), S.px, S.pz, ...yawOf(S.pry)]);
      gl.uniform4fv(u.uSize, [15.2, 10.75, 0, 1, PHONE.w / 2, lerp(PHONE.h / 2, PHONE.t / 2, Math.abs(tilt)), low, 1]);
      full();
      gl.enable(gl.DEPTH_TEST); 
      // From the page's own frame to the wider sheet of cells it sits in.
      const cw = W / cell / grid[0], ch = H / cell / grid[1];
      const sheet = new Float32Array([cw, 0, 0, 0, 0, ch, 0, 0, 0, 0, 1, 0, 2 * lead[0] / grid[0] + cw - 1, 1 - 2 * lead[1] / grid[1] - ch, 0, 1]);
      drawName(r, mul(sheet, view.VP), grid);
      gl.disable(gl.DEPTH_TEST);
    }
    if (S.brand > 0.001) {
      const n = P.brand.u, see = cam.see, big = Math.min(0.355, 0.43 * cam.asp), R = big * lerp(0.74, 1, S.split), half = PHONE.w / 2 / see;
      const p = apply(phoneM, [0, 0, 0]), c = apply(view.VP, p.slice(0, 3)), cy = 0.5 - cam.ay / 2 - lerp(0.09 * cam.wide, 0, S.split);
      gl.useProgram(P.brand.p);
      gl.uniform2fv(n.uGrid, grid); gl.uniform2fv(n.uLead, lead); gl.uniform2f(n.uStep, cell / W, cell / H); gl.uniform1f(n.uAspect, cam.asp);
      gl.uniform2f(n.uAt, 0.5, cy);
      gl.uniform4f(n.uBrand, S.brand, lerp(25 / 326 * R, half + 0.022, S.split), R, smooth(0.2, 0.9, S.split) * (1 - S.fan * 0.6));
      gl.uniform4f(n.uCast, (c[0] / c[3] * 0.5) * cam.asp, 0.5 - c[1] / c[3] * 0.5 - cy, half, PHONE.h / 2 / see);
      full();
    }

    /* Everything together, smoothed */
    room(pw, ph_);
    gl.bindFramebuffer(gl.FRAMEBUFFER, msFB); gl.viewport(0, 0, pw, ph_);
    gl.useProgram(P.blit.p); bind(0, px.t);
    gl.uniform1i(P.blit.u.uTex, 0); gl.uniform2f(P.blit.u.uCell, cell * q, cell * q); gl.uniform2f(P.blit.u.uFrom, ox / cell - lead[0], oy / cell - lead[1]);
    gl.uniform2fv(P.blit.u.uGrid, grid); gl.uniform1f(P.blit.u.uTop, ph_);
    full();
    gl.enable(gl.DEPTH_TEST); gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.useProgram(P.obj.p);
    const o = P.obj.u; lights(o);
    bind(0, r.pre); bind(1, r.irr); bind(2, other.pic); bind(4, T.keys);
    gl.uniform1i(o.uEnv, 0); gl.uniform1i(o.uIrr, 1); gl.uniform1i(o.uTexMac, 2); gl.uniform1i(o.uTexPhone, 3); gl.uniform1i(o.uTexAux, 4); gl.uniform1i(o.uTexNext, 5);
    const VP = out ? mul(new Float32Array([sx, 0, 0, 0, 0, sy, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]), view.VP) : view.VP;
    gl.uniformMatrix4fv(o.uVP, false, VP); gl.uniform3fv(o.uEye, view.eye); gl.uniform1f(o.uExposure, L.exposure);
    gl.uniformMatrix4fv(o.uMacInv, false, invert(macM)); gl.uniform1f(o.uDive, out ? 0 : smooth(0.45, 0.93, depth().f));
    bind(3, T.app[Math.round(clamp(S.app, 0, 2))]); bind(5, T.app[2]);
    for (const [g, m, k, c, app] of list) {
      gl.uniformMatrix4fv(o.uM, false, m); gl.uniform1i(o.uMat, k); gl.uniform3fv(o.uTint, c);
      if (k === 5) gl.uniform4f(o.uScreen, HX, MAC.screen.z0, MAC.screen.z1, S.macOn * smooth(3, 26, lid.a));
      if (k === 8) {
        const i = Math.min(1, Math.floor(clamp(app, 0, 2)));
        bind(3, T.app[i]); bind(5, T.app[i + 1]);
        gl.uniform4f(o.uScreen, P_HX, -P_HZ, P_HZ, S.phoneOn); gl.uniform2f(o.uTurn, smooth(0.02, 0.98, clamp(app, 0, 2) - i), i);
      }
      show(g);
    }
    gl.bindVertexArray(null);

    // Resolve
    if (out && (r.pw !== pw || r.ph !== ph_)) { r.pw = pw; r.ph = ph_; blank(r.pic, pw, ph_); }
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, msFB); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, out ? r.picFB : flatFB);
    gl.blitFramebuffer(0, 0, pw, ph_, 0, 0, pw, ph_, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    if (out) { bind(0, r.pic); gl.generateMipmap(gl.TEXTURE_2D); }
  };

  const finish = () => {
    gl.disable(gl.DEPTH_TEST);
    const pass = (from, to, dx, dy, pick) => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, to.f); gl.viewport(0, 0, to.w, to.h); bind(0, from);
      gl.uniform1i(P.glow.u.uTex, 0); gl.uniform2f(P.glow.u.uPx, 1 / to.w, 1 / to.h); gl.uniform2f(P.glow.u.uDir, dx, dy); gl.uniform1f(P.glow.u.uPick, pick); full();
    };
    gl.useProgram(P.glow.p);
    const [a, b, c, d] = glow;
    pass(flatT, a, 1.4 / a.w, 0, 1); pass(a.t, b, 0, 1.4 / b.h, 0); pass(b.t, c, 1.5 / c.w, 0, 0); pass(c.t, d, 0, 1.5 / d.h, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H);
    gl.useProgram(P.post.p); bind(0, flatT); bind(1, d.t);
    gl.uniform1i(P.post.u.uTex, 0); gl.uniform1i(P.post.u.uGlow, 1); gl.uniform2f(P.post.u.uPx, 1 / W, 1 / H); // Night glows. Daylight stays crisp.
    const halo = k => ((homes[k].B || homes[k].A)?.scene.ink === 'dark' ? 0.1 : 0.42), h = here();
    gl.uniform1f(P.post.u.uBloom, lerp(halo(h), halo(otherHome(h)), smooth(0.4, 0.95, depth().f)) * (1 - now.brand));
    full();
  };

  const render = () => {
    place();
    const st = Math.round(smooth(0.3, 0.9, now.brand) * 8) / 8;
    if (st !== studio) { studio = st; Object.values(homes).forEach(r => { r.dirty = true; }); }
    const h = here(), o = otherHome(h), { f } = depth();
    if (homes[o].A && macShown() && lid.a > 2) {
      // Close to the glass the far home is drawn in full. From across the room, a smaller picture ten times a second will do.
      const near = f > 0.12, whole = Math.min(1, Math.sqrt((coarse ? 2.4e6 : 5.8e6) / (W * H / Math.min(cam.asp / SCREEN, SCREEN / cam.asp))));
      if (near && (f > 0.85 || debug.frames % 2) || turn !== tick || awake > 8) {
        if (turn !== tick && tick % 5 === 0 || homes[h].pw < 4) draw(h, cam, true, whole * 0.3);
        draw(o, cam, true, whole * (f > 0.85 ? 0.86 : f > 0.6 ? 0.7 : 0.55));
        turn = tick;
      }
    }
    draw(h, eyeNow, null, 1);
    finish();
  };

  /* ---------- One frame ---------- */
  const frame = ms_ => {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (ms_ - last) / 1000 || 0.016) * debug.speed; last = ms_;
    if (!alive || document.hidden) return;
    clock += dt; born += dt;
    // If a busy stretch can't keep up, trade resolution for smoothness.
    if (awake > 1 && document.hasFocus() && quality > 0.5 && born > 3) {
      slow = clamp(slow + (dt > 0.024 ? 1 : -2), 0, 60);
      if (slow === 60) { slow = 0; quality *= 0.8; resize(); }
    }
    let energy = 0;
    for (let i = 0; i < 2; i++) {
      for (const k of NUMERIC) if (k !== 'lid') {
        if (calm.matches) { now[k] = goal[k]; vel[k] = 0; } else energy = Math.max(energy, spring(k, dt / 2));
      }
      if (calm.matches && !lid.grab) { lid.a = goal.lid; lid.v = 0; } else energy = Math.max(energy, moveLid(dt / 2) * 0.2);
      poke.vx += (-190 * poke.x - 15 * poke.vx) * dt / 2; poke.vy += (-190 * poke.y - 15 * poke.vy) * dt / 2;
      poke.x += poke.vx * dt / 2; poke.y += poke.vy * dt / 2;
    }
    const ease = 1 - Math.exp(-dt * 5), gx = calm.matches ? 0 : pointer.x, gy = calm.matches ? 0 : pointer.y;
    pointer.sx += (gx - pointer.sx) * ease; pointer.sy += (gy - pointer.sy) * ease;
    if (trip.on) { trip.t = Math.min(1, trip.t + dt / 2.1); if (trip.t >= 1) flip(); wake(); }
    const waving = Object.values(homes).some(r => r.wave.on);
    if (energy > 0.02 || Math.abs(gx - pointer.sx) + Math.abs(gy - pointer.sy) > 0.002 || Math.abs(poke.vx) + Math.abs(poke.vy) > 0.05 || waving || lid.grab || born < 2.4) wake();
    Object.values(homes).forEach(r => moveWave(r, dt));
    arrive();
    const step = calm.matches ? 0 : Math.floor(clock * 10);
    if (step !== tick) { tick = step; wake(1); }
    if (awake-- <= 0) { awake = 0; return; }
    render();
    debug.frames++;
    hooks.frame?.();
  };

  // Average cost of a full frame in milliseconds, GPU included.
  debug.bench = (n = 30) => {
    const px = new Uint8Array(4), sync = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    render(); sync();
    const t = performance.now();
    for (let i = 0; i < n; i++) { turn = -2; render(); sync(); }
    return +((performance.now() - t) / n).toFixed(2);
  };

  /* ---------- What the page can ask for ---------- */
  addEventListener('resize', resize);
  document.addEventListener('visibilitychange', () => { last = performance.now(); wake(); });
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); hooks.lost?.(); });

  return {
    async start(s) {
      resize();
      const o = memory.last(otherHome(s.home)), [a, b] = await Promise.all([ready(s), ready(o)]);
      homes[s.home].A = { scene: s, tex: a }; homes[o.home].A = { scene: o, tex: b };
      // Coming back mid-page, you should still be in the home you left.
      first = Math.round(goal.depth) % 2 ? otherHome(s.home) : s.home;
      seen = s.id; memory.visit(s); settle();
      started = alive = true;
      requestAnimationFrame(frame);
    },
    aim, settle, rebase, travel, goTo,
    home: here,
    // Some stories have to start in a particular home.
    from(home) { if (alive && here() !== home) travel(); else if (!alive) first = home; },
    preload: s => ready(s).catch(() => {}),
    // A tap pushes the phone back on the side it was touched.
    nudge(x, y) { if (!calm.matches) { poke.vx -= y * 34; poke.vy += x * 46; wake(); } },
    // Lays a 440 x 956 sheet, the phone's own points, over its screen.
    phoneMatrix() {
      const K = new Float32Array([2 * P_HX / 440, 0, 0, 0, 0, 0, 2 * P_HZ / 956, 0, 0, 1, 0, 0, -P_HX, PHONE.t / 2, -P_HZ, 1]);
      const m = mul(new Float32Array([vw / 2, 0, 0, 0, 0, -vh / 2, 0, 0, 0, 0, 0, 0, vw / 2, vh / 2, 0, 1]), chain(eyeNow.VP, phoneM, K));
      m[10] = 1; // keep it invertible, or the browser can't hit-test the buttons
      return { m, usable: now.brand > 0.95 && now.split > 0.92 && now.fan < 0.05 };
    },
    debug,
  };
}
