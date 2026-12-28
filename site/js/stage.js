// The MacBook, the iPhone and the medal. One canvas rides along with the page, and empty "slots" in the layout say where each
// device belongs. The page scrolls by itself; this file only reads where it is.
import {
  CanvasTexture, Color, DataTexture, DirectionalLight, EquirectangularReflectionMapping, FloatType, GLTFLoader, Group, LinearFilter,
  LinearMipmapLinearFilter, Mesh, MeshPhysicalMaterial, NeutralToneMapping, PerspectiveCamera, PlaneGeometry, PMREMGenerator, RGBAFormat,
  Scene, ShaderMaterial, SRGBColorSpace, TextureLoader, Vector2, Vector3, WebGLRenderer, PCFShadowMap,
} from '/vendor/three.js';
import { load, W, H } from './scene.js';
import { lightOf, POSES } from './looks.js';
import { calm } from './prefs.js';

const EYE = 2500, MAC_W = 0.3126, PHONE_H = 0.1496, MEDAL_W = 0.0705, OPEN = 112 * Math.PI / 180;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
const linear = c => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const ease = t => 1 - (1 - t) ** 3;

export async function createStage({ canvas, clip, screens, firstScreen, refreshScreen, macPicture, onlabel, cue }) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.toneMapping = NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.setClearColor(0, 0);
  const world = new Scene(), camera = new PerspectiveCamera(24, 1, 800, 4600), pmrem = new PMREMGenerator(renderer);
  const key = new DirectionalLight(0xffffff, 2);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -520, right: 520, top: 520, bottom: -520, near: 10, far: 3000 });
  key.shadow.radius = 5; key.shadow.normalBias = 1.6; key.shadow.bias = -0.0006;
  // The campfire, for the phone that lands beside it.
  const ember = new DirectionalLight('#ff8a3a', 0);
  world.add(key, key.target, ember, ember.target);
  // The medal has its own light, like a display case. Metal needs dark things to reflect as much as bright ones.
  const shelf = new Scene(), spot = new DirectionalLight(0xffffff, 1);
  shelf.add(spot, spot.target);
  renderer.autoClear = false; renderer.info.autoReset = false;

  /* ---------- Load ---------- */
  const gltf = new GLTFLoader(), pictures = new TextureLoader();
  const picture = async src => { const t = await pictures.loadAsync(src); t.colorSpace = SRGBColorSpace; t.flipY = false; t.anisotropy = 8; return t; };
  const packed = JSON.parse(document.getElementById('models')?.dataset.files || '{}');
  async function modelFile(name) {
    if (packed[name] && 'DecompressionStream' in window) {
      try {
        const response = await fetch(packed[name]);
        if (!response.ok) throw new Error(response.statusText);
        const bytes = response.body.pipeThrough(new DecompressionStream('gzip'));
        return await gltf.parseAsync(await new Response(bytes).arrayBuffer(), '/models/');
      } catch (e) { console.warn('Trying original model', name, e); }
    }
    return gltf.loadAsync('/models/' + name + '.glb');
  }
  const shots = [];

  const things = {};
  const thing = (name, model, unit, middle, foot) => {
    const spin = new Group(), root = new Group();
    spin.add(model); root.add(spin); root.visible = false; world.add(root);
    model.traverse(m => { if (m.isMesh) { m.castShadow = !m.material.transparent; m.receiveShadow = true; } });
    things[name] = { name, model, spin, root, unit, middle, foot, slots: [], now: null, turn: 0, turnV: 0, rest: 0, look: new Vector2(), lift: 0, from: null, hop: 0 };
    return things[name];
  };
  const mac = thing('mac', new Group(), MAC_W, new Vector3(0, 0.088, -0.045), new Vector3(0, 0, 0));
  const phone = thing('phone', new Group(), PHONE_H, new Vector3(0, 0, 0), new Vector3(0, -PHONE_H / 2, 0));
  const medal = Object.assign(thing('medal', new Group(), MEDAL_W, new Vector3(), new Vector3()), { swing: 0, swingV: 0, tilt: 0, ready: false });
  shelf.add(medal.root);

  /* ---------- MacBook ---------- */
  // Both notebooks use the same animated slot and canvas. Keep their hinged
  // geometry separate, so the visitor never sees the Pro wearing the Air's screen.
  const notebooks = new Map();
  let parts = {};
  let lid, hinge;
  const macScreen = new CanvasTexture(macPicture);
  Object.assign(macScreen, { colorSpace: SRGBColorSpace, flipY: false, anisotropy: 8, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter });
  const glass = map => new MeshPhysicalMaterial({ color: 0, roughness: 0.07, metalness: 0, emissive: 0xffffff, emissiveMap: map, envMapIntensity: 0.55 });
  const macGlass = glass(macScreen);
  const finish = black => {
    if (mac.asset === 'air11') return; // The 2011 finish stays silver after dark.
    const metal = black ? new Color(0.082, 0.083, 0.09) : new Color(0.80, 0.802, 0.81);
    for (const n of ['Aluminium', 'TrackpadGlass']) Object.assign(parts[n], { metalness: black ? 0.75 : 1, roughness: black ? 0.42 : n === 'Aluminium' ? 0.36 : 0.42 }).color.copy(metal);
    parts.KeyCap.color.setScalar(black ? 0.012 : 0.014);
  };
  const setLid = v => {
    const shut = 1 - v;
    const vintage = mac.asset === 'air11';
    lid.rotation.x = Math.PI - OPEN * v + (vintage ? .035 * shut : 0);
    // The pivot sits inside the base, so the last part of closing lifts the lid clear of the keys.
    lid.position.set(0, hinge.y + (vintage ? .0033 : .0073) * smooth(0.55, 1, shut), hinge.z + 0.0063 * smooth(0.55, 1, shut));
    macGlass.emissiveIntensity = smooth(0.08, 0.5, v) * lamp.screen;
  };

  /* ---------- iPhone ---------- */
  const slide = { value: 0 }, next = { value: null }, back = { value: 0 };
  const phoneGlass = glass(null);
  phoneGlass.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uSlide: slide, uNext: next, uBack: back });
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uSlide, uBack; uniform sampler2D uNext;')
      .replace('#include <emissivemap_fragment>', `
        vec2 at = vEmissiveMapUv; float s = uSlide;
        vec3 shown;
        if (uBack < .5) shown = at.x > 1. - s ? texture2D(uNext, vec2(at.x - 1. + s, at.y)).rgb : texture2D(emissiveMap, vec2(at.x + s * .3, at.y)).rgb * (1. - s * .25);
        else shown = at.x < s ? texture2D(uNext, vec2(at.x + .3 * (1. - s), at.y)).rgb * (.75 + s * .25) : texture2D(emissiveMap, vec2(at.x - s, at.y)).rgb;
        totalEmissiveRadiance *= shown;`);
  };
  // Only load devices with slots on this page. A slow phone never holds up the lid.
  function loadDevice(t) {
    if (!t.slots.length) return;
    const laptop = t === mac;
    const asset = laptop ? (document.documentElement.dataset.page === 'about' ? 'air11' : 'macbook') : 'iphone';
    if (t.asset === asset && (t.pending || t.ready)) return;
    if (laptop) {
      mac.model.clear();
      macSeen = mac.ready = mac.root.visible = false;
      mac.unit = asset === 'air11' ? .300 : MAC_W;
      mac.middle.y = asset === 'air11' ? .079 : .088;
      mac.shadow.material.uniforms.uHalf.value.set(mac.unit/2, asset === 'air11' ? .096 : .11);
    }
    t.asset = asset;
    const device = notebooks.get(asset) || modelFile(asset);
    if (laptop) notebooks.set(asset, device);
    const request = t.pending = Promise.all([device,
      ...(laptop ? [firstScreen] : screens.map(picture))]).then(([file, ...textures]) => {
      if (request !== t.pending) return;
      if (laptop) parts = {};
      file.scene.traverse(m => {
        if (!m.isMesh) return;
        if (m.material === macGlass) return;
        m.receiveShadow = true;
        m.castShadow = !m.material.transparent;
        if (laptop) parts[m.material.name] = m.material;
        if (m.material.name === 'ScreenMat') {
          // The quantized Mac panel sits within 4 microns of the glass.
          // Lift it 0.05 mm along the lid normal, keeping the bezel and notch intact.
          if (laptop) m.position.y += 0.00005;
          m.material = laptop ? macGlass : phoneGlass;
          m.castShadow = false;
        }
      });
      if (laptop) {
        lid = file.scene.getObjectByName('LidRoot');
        hinge = lid.position.clone();
        finish(lamp.night);
        macScreen.needsUpdate = true;
        if (!calm.matches && lidGoal === 1 && !lidWait) lidHold = 0;
      } else {
        shots.push(...textures);
        phoneGlass.emissiveMap = next.value = shots[0];
      }
      t.model.add(file.scene);
      document.documentElement.classList.remove(t.name + '-failed');
      t.ready = true;
      performance.mark(t.name + '-ready');
      dirty = true; wake();
    }).catch(e => {
      if (notebooks.get(asset) === device) notebooks.delete(asset);
      if (request !== t.pending) return;
      t.pending = null;
      document.documentElement.classList.add(t.name + '-failed');
      console.warn('Device unavailable:', t.name, e);
    });
  }
  let shown = 0, sliding = null;
  const showScreen = (i, { cut = false } = {}) => {
    if (i === shown) return;
    if (sliding) phoneGlass.emissiveMap = next.value;
    next.value = shots[i]; back.value = i < shown ? 1 : 0; shown = i; slide.value = 0;
    if (cut || calm.matches) { phoneGlass.emissiveMap = shots[i]; sliding = null; } else sliding = performance.now();
  };

  /* ---------- Shadows, drawn in the painting's own pixels ---------- */
  const cell = { value: 8 }, origin = { value: new Vector2() };
  const BAYER = 'float bayer(vec2 a) { a = floor(a); return fract(a.x / 2. + a.y * a.y * .75); }';
  const shadowOf = (t, half, round, blur) => {
    const m = new Mesh(new PlaneGeometry(half.x * 8, half.y * 8), new ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { uHalf: { value: half }, uRound: { value: round }, uBlur: { value: blur }, uCell: cell, uOrigin: origin, uInk: { value: new Color() }, uAmount: { value: 0 }, uLean: { value: new Vector2() } },
      vertexShader: 'varying vec2 g; void main() { g = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `
        varying vec2 g; uniform vec2 uHalf, uOrigin, uLean; uniform float uRound, uBlur, uCell, uAmount; uniform vec3 uInk;
        float box(vec2 p) { vec2 q = abs(p) - uHalf + uRound; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - uRound; }
        ${BAYER}
        void main() {
          vec2 id = floor((gl_FragCoord.xy - uOrigin) / uCell), off = (id + .5) * uCell + uOrigin - gl_FragCoord.xy;
          vec2 p = g + dFdx(g) * off.x + dFdy(g) * off.y;
          float touch = 1. - smoothstep(-uBlur * .25, uBlur * .32, box(p)), thrown = 0.;
          for (int i = 1; i <= 4; i++) thrown = max(thrown, (1. - smoothstep(-uBlur, uBlur * (.4 + float(i) * .3), box(p - uLean * float(i) / 4.))) * (1. - float(i) * .15));
          float d = max(touch, thrown * .82) * uAmount;
          float grain = bayer(id * .25) * .0625 + bayer(id * .5) * .25 + bayer(id);
          if (d < grain * .92 + .04) discard;
          gl_FragColor = vec4(uInk, .5);
          #include <colorspace_fragment>
        }`,
    }));
    m.rotation.x = -Math.PI / 2; m.renderOrder = -1;
    t.spin.add(m); t.shadow = m;
  };
  shadowOf(mac, new Vector2(0.156, 0.11), 0.012, 0.03);
  shadowOf(phone, new Vector2(0.036, 0.0045), 0.004, 0.014);
  phone.shadow.rotation.x += 0.16; // the phone leans back a little, the ledge doesn't

  /* ---------- The medal ---------- */
  // It hangs. Turning it winds the ribbon, and the ribbon unwinds it. The top of the ribbon dissolves into the same pixels.
  const wind = { value: 0 }, span = { value: 0.2 }, edge = { value: new Vector2(1e6, 1) }, width = { value: 1 };
  const SEAM = 0.0495;
  const dissolve = `
    vec2 cellId = floor((gl_FragCoord.xy - uOrigin) / uCell);
    float there = (uEdge.x - (cellId.y + .5) * uCell - uOrigin.y) / uEdge.y;
    if (there < bayer(cellId * .25) * .0625 + bayer(cellId * .5) * .25 + bayer(cellId) + .02) discard;`;
  const dissolves = m => {
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, { uCell: cell, uOrigin: origin, uEdge: edge });
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform float uCell; uniform vec2 uOrigin, uEdge; ${BAYER}`)
        .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>${dissolve}`);
      if (m.name !== 'Ribbon') return;
      const { x, y, z } = m.userData.at, { size } = m.userData;
      Object.assign(s.uniforms, { uWind: wind, uSpan: span });
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
        uniform float uWind, uSpan;
        const vec3 AT = vec3(${[x, y, z].map(n => n.toFixed(6)).join()}); const float SIZE = ${size.toFixed(6)};
        mat2 wound(float y) { float a = uWind * (1. - smoothstep(${SEAM}, uSpan, y)); return mat2(cos(a), -sin(a), sin(a), cos(a)); }`)
        .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nmat2 turned = wound(position.y * SIZE + AT.y); objectNormal.xz = turned * objectNormal.xz;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.xz = (turned * (transformed.xz * SIZE + AT.xz) - AT.xz) / SIZE;');
    };
  };
  const metal = new Group();
  let fetching = null;
  /** The medal is further down the page, so it loads after everything else is up. */
  const loadMedal = () => fetching ||= modelFile('medal').then(async file => {
    for (const m of [...file.scene.children]) {
      const ribbon = m.material.name === 'Ribbon';
      if (ribbon) m.material.userData = { at: m.position, size: m.scale.x };
      for (const t of [m.material.map, m.material.normalMap]) if (t) t.anisotropy = 8;
      dissolves(m.material);
      m.frustumCulled = false;
      (ribbon ? medal.model : metal).add(m);
    }
    medal.model.add(metal);
    await renderer.compileAsync(medal.root, camera, shelf);
    medal.ready = true; dirty = true; wake();
  }).catch(e => { fetching = null; console.warn('The medal did not load.', e); });
  {
    const shade = new Mesh(new PlaneGeometry(0.2, 0.5).translate(0, 0.18, 0), new ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { uCell: cell, uOrigin: origin, uEdge: edge, uWidth: width, uLean: { value: new Vector2() }, uInk: { value: new Color() } },
      // The wall is always behind the medal, however far it swings.
      vertexShader: 'varying vec2 g; void main() { g = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_Position.z = gl_Position.w * .9999; }',
      fragmentShader: `
        varying vec2 g; uniform vec2 uOrigin, uEdge, uLean; uniform float uCell, uWidth; uniform vec3 uInk;
        ${BAYER}
        void main() {
          ${dissolve}
          vec2 off = (cellId + .5) * uCell + uOrigin - gl_FragCoord.xy, p = g + dFdx(g) * off.x + dFdy(g) * off.y - uLean;
          float up = max(0., p.y - ${SEAM}), disc = length(vec2(p.x / uWidth, p.y)) - .035;
          float loop = max(abs(p.x) / uWidth - .025, max(p.y - .042, -p.y));
          float strap = max(abs(p.x) / mix(uWidth, 1., smoothstep(${SEAM}, .12, p.y)) - .0196 - up * .064, .037 - p.y);
          float d = 1. - smoothstep(-.005, .0055, min(min(disc, loop), strap));
          if (d * .8 < bayer(cellId * .25) * .0625 + bayer(cellId * .5) * .25 + bayer(cellId) + .02) discard;
          gl_FragColor = vec4(uInk, .34);
          #include <colorspace_fragment>
        }`,
    }));
    shade.renderOrder = -1; shade.position.z = -0.012; medal.spin.add(shade); medal.shadow = shade;
  }
  const hang = (t, p, goal, y, now, dt) => {
    const free = calm.matches ? 0 : 1, scale = p.size / MEDAL_W, reach = p.tall / scale, time = now / 1000;
    const top = p.y - p.tall - y + over - ch / 2;
    t.root.visible = t.ready && top < ch / 2 && top + p.tall > -ch / 2;
    if (!t.root.visible) return false;
    // A pendulum, pushed by your hand and by the page moving under it.
    t.swingV += (-t.swing * 15 - t.swingV * 1.5) * dt; t.swing += t.swingV * dt * free;
    t.tilt = lerp(t.tilt, clamp(speed * 0.5, -0.3, 0.3) * free, 1 - Math.exp(-dt * 5));
    const drop = reach - MEDAL_W * 0.52; // from where the ribbon starts to the middle of the metal
    t.root.scale.setScalar(scale);
    t.root.position.set(p.x, -top, 0);
    t.spin.rotation.set(p.rx + t.tilt, 0, p.rz + t.swing + Math.sin(time * 0.9) * 0.012 * free);
    t.model.position.y = -drop;
    const a = p.ry + t.turn + t.look.x * 0.3 + Math.sin(time * 0.6) * 0.09 * free;
    metal.rotation.y = a; wind.value = a; span.value = drop;
    width.value = Math.max(0.09, Math.abs(Math.cos(a)));
    t.shadow.position.y = -drop;
    t.shadow.material.uniforms.uLean.value.set(-Math.sign(lamp.from[0]) * 0.0065, -0.0085);
    const slotTop = goal ? goal.y - goal.tall - y : p.y - p.tall - y;
    edge.value.set((ch - (slotTop + over)) * dpr, cell.value * 14);
    return true;
  };

  /* ---------- Light taken from the painting ---------- */
  let lamp = lightOf('jeddah-day');
  /** Soft boxes, placed by angle: az 90 is towards the visitor, -90 is the horizon, 0 is right. */
  const lit = (boxes, az, el, r, g, b) => {
    for (const s of boxes) {
      let da = Math.abs(az * 57.2958 - s.az); da = Math.min(da, 360 - da);
      const v = (1 - smooth(s.w * 0.55, s.w, da)) * (1 - smooth(s.h * 0.55, s.h, Math.abs(el * 57.2958 - s.el))) * s.power;
      r += s.c.r * v; g += s.c.g * v; b += s.c.b * v;
    }
    return [r, g, b, 1];
  };
  const mirror = (data, w, h) => {
    const t = new DataTexture(data, w, h, RGBAFormat, FloatType);
    Object.assign(t, { mapping: EquirectangularReflectionMapping, minFilter: LinearFilter, magFilter: LinearFilter, needsUpdate: true });
    const made = pmrem.fromEquirectangular(t);
    t.dispose();
    return made;
  };
  /** The last few places keep their light. The rest give their memory back. */
  const recall = (kept, id) => { const m = kept.get(id); if (m) { kept.delete(id); kept.set(id, m); } return m?.texture; };
  const store = (kept, id, made) => { kept.set(id, made); while (kept.size > 4) { const [old, m] = kept.entries().next().value; kept.delete(old); m.dispose(); } return made.texture; };
  const airs = new Map();
  const air = async id => {
    if (airs.has(id)) return recall(airs, id);
    const w = await load(id), L = lightOf(id), EW = 256, EH = 128, data = new Float32Array(EW * EH * 4), ground = new Color(L.ground);
    const boxes = L.boxes.map(b => ({ ...b, c: new Color(b.color) }));
    for (let j = 0; j < EH; j++) {
      const el = ((j + 0.5) / EH - 0.5) * Math.PI;
      for (let i = 0; i < EW; i++) {
        const az = ((i + 0.5) / EW - 0.5) * 2 * Math.PI, o = (j * EW + i) * 4;
        let r, g, b;
        if (el > 0) {
          const y = Math.round(L.horizon * (1 - clamp(el / 1.15))), u = Math.abs(az / Math.PI), x = Math.min(W - 1, Math.round(u * (W - 1))), k = Math.min(H - 1, y) * W + x;
          const p = w.near[k] || w.land[k] || w.cloud[k] || w.sky[k];
          [r, g, b] = [p & 255, p >> 8 & 255, p >> 16 & 255].map(v => linear(v / 255) * L.sky);
          // Metal would turn blue under a painted sky. Keep a hint of the color, not all of it.
          const grey = r * 0.25 + g * 0.6 + b * 0.15;
          r = lerp(r, grey, L.calm); g = lerp(g, grey, L.calm); b = lerp(b, grey, L.calm);
        } else {
          const f = 0.35 + 0.65 * (1 + el / 1.57);
          [r, g, b] = [ground.r * f, ground.g * f, ground.b * f];
        }
        data.set(lit(boxes, az, el, r, g, b), o);
      }
    }
    return recall(airs, id) || store(airs, id, mirror(data, EW, EH));
  };
  /** A dark room around the medal, with this place's own lamps in it. */
  const cases = new Map();
  const display = id => {
    if (cases.has(id)) return recall(cases, id);
    const L = lightOf(id), EW = 256, EH = 128, data = new Float32Array(EW * EH * 4), ground = new Color(L.ground), side = Math.sign(L.from[0]), near = L.night ? 1 : 1.12;
    const boxes = [
      { az: 90 - 62 * side, el: 48, w: 44, h: 34, power: 4 * near, color: L.key }, { az: 90 + 74 * side, el: 12, w: 13, h: 62, power: 3.2, color: L.boxes[1].color },
      { az: 90 - 12 * side, el: 26, w: 80, h: 34, power: 1.5 * near, color: '#fff6ee' }, { az: 90 - 40 * side, el: -44, w: 34, h: 12, power: 0.7, color: L.boxes[0].color },
    ].map(b => ({ ...b, c: new Color(b.color) }));
    for (let j = 0; j < EH; j++) for (let i = 0; i < EW; i++) {
      const el = ((j + 0.5) / EH - 0.5) * Math.PI, az = ((i + 0.5) / EW - 0.5) * 2 * Math.PI, up = smooth(-0.5, 0.9, el);
      data.set(lit(boxes, az, el, 0.10 + 0.2 * up + ground.r * 0.06, 0.095 + 0.2 * up + ground.g * 0.06, 0.09 + 0.2 * up + ground.b * 0.06), (j * EW + i) * 4);
    }
    return store(cases, id, mirror(data, EW, EH));
  };
  let dirty = true;
  const dress = async id => {
    const map = await air(id);
    lamp = lightOf(id);
    world.environment = map;
    world.environmentIntensity = lamp.air;
    key.color.set(lamp.key); key.intensity = lamp.power;
    shelf.environment = display(id);
    spot.color.set(lamp.key); spot.intensity = lamp.night ? 0.9 : 1.15; spot.position.set(lamp.from[0] * 0.9, 0.7, 0.9);
    renderer.toneMappingExposure = lamp.exposure;
    phoneGlass.emissiveIntensity = lamp.screen;
    if (mac.ready) finish(lamp.night);
    for (const t of [mac, phone, medal]) t.shadow.material.uniforms.uInk.value.set(lamp.shade);
    dirty = true;
  };

  /* ---------- Where things belong ---------- */
  let vw = 0, vh = 0, over = 0, ch = 0, dpr = 1, quality = 1;
  const measure = () => {
    const w = document.documentElement.clientWidth, h = innerHeight;
    // A phone's address bar changes the height all the time. Ignore small changes.
    if (w !== vw || Math.abs(h - vh) > 120 || !vh) {
      vw = w; vh = h; over = Math.round(vh * 0.14); ch = vh + 2 * over;
      dpr = Math.min(devicePixelRatio, 2) * quality;
      renderer.setPixelRatio(dpr);
      renderer.setSize(vw, ch, false);
      Object.assign(canvas.style, { width: `${vw}px`, height: `${ch}px` });
      camera.aspect = vw / ch; camera.fov = 2 * Math.atan(ch / 2 / EYE) * 180 / Math.PI;
      camera.position.set(0, 0, EYE); camera.updateProjectionMatrix();
    }
    // checkVisibility: a folded entry still has a place in the layout, but nothing should hang there.
    for (const t of Object.values(things)) {
      t.slots = [...document.querySelectorAll(`main [data-object=${t.name}]`)].filter(e => e.offsetParent && (e.checkVisibility?.() ?? true)).map(e => {
        const r = e.getBoundingClientRect(), pose = { ...POSES[t.name][e.dataset.pose], ...(vw <= 760 ? POSES[t.name][`${e.dataset.pose}Small`] : null) };
        const y = pose.stand || pose.hang ? r.bottom + scrollY : (r.top + r.bottom) / 2 + scrollY;
        return { e, pose, x: r.left + r.width / 2 - vw / 2, y, mid: (r.top + r.bottom) / 2 + scrollY, top: r.top + scrollY, low: r.bottom + scrollY, size: t.name === 'phone' ? r.height : r.width, tall: r.height, reads: scrollY + (e.closest('.step')?.querySelector('h2') || e).getBoundingClientRect().top, travel: e.hasAttribute('data-travel'), turns: +(e.dataset.turns || 0), screen: +(e.dataset.screen || 0) };
      }).sort((a, b) => a.mid - b.mid);
    }
    const top = document.querySelector('.ledge');
    cell.value = top ? top.offsetHeight / 112 * dpr : 6;
    dirty = true;
  };

  const still = { x: 0, y: 0, size: 100, rx: 0, ry: 0, rz: 0, lid: 1, stand: 0, warm: 0, lie: 0, glow: 1 };
  /** Pure function of scroll: which slot, or how far between two. */
  const aim = t => {
    const s = t.slots, ref = scrollY + vh * 0.5;
    if (!s.length) return null;
    let i = 0;
    while (i < s.length - 1 && ref > s[i + 1].mid) i++;
    const a = s[i], b = s[i + 1];
    let k = b && ref > a.mid ? (ref - a.mid) / (b.mid - a.mid) : 0;
    // Without data-travel it doesn't fly over. It's gone from one spot before it's found at the next.
    k = b?.travel && !calm.matches ? smooth(0.16, 0.84, k) : b && (a.low < scrollY || (k > 0.5 && b.top < scrollY + vh)) ? 1 : 0;
    const p = { ...still }, c = b || a, narrow = b?.travel && vw <= 760 && !calm.matches;
    // On a phone there's no room to cross the page beside the words, so it turns away here and back there.
    let away = 0;
    if (narrow) { const at = clamp((ref - a.mid) / (b.mid - a.mid)); away = at < 0.5 ? smooth(0.26, 0.48, at) : -1 + smooth(0.52, 0.74, at); k = at < 0.5 ? 0 : 1; }
    for (const n of ['x', 'y', 'size', 'tall']) p[n] = lerp(a[n], c[n], k);
    for (const n of ['rx', 'ry', 'rz', 'lid', 'stand', 'warm']) p[n] = lerp(a.pose[n] ?? still[n], c.pose[n] ?? still[n], k);
    if (narrow) { p.ry += away * 1.5; p.size *= Math.max(0.001, 1 - Math.abs(away)); } else if (b?.travel && !calm.matches) {
      p.ry += b.turns * 2 * Math.PI * k;
      p.size *= 1 - Math.sin(k * Math.PI) * 0.06;
    }
    // Some lids open as the slot rises into view.
    const near = k < 0.5 ? a : c;
    if (near.pose.opens && !calm.matches) p.lid = lerp(0.02, near.pose.lid, smooth(0.98, 0.5, (near.mid - scrollY) / vh));
    if (near.pose.shuts && !calm.matches) p.lid = lerp(near.pose.lid, 0.62, smooth(0.62, 0.1, (near.mid - scrollY) / vh));
    p.screen = near.screen;
    // The phone lies on the rug until you get there. Then it's picked up, wakes, and shows who owes whom.
    if (near.pose.rises && !calm.matches) {
      // The words set the time, not the phone's feet. Those are most of a window lower, so waiting for them is always late.
      // Below stacked text, start sooner so the screen appears while the heading is still in view.
      const foot = (near.y - scrollY) / vh, done = Math.min(near.pose.by + (near.y - near.reads) / vh, 1 + near.tall / vh * (1 - near.pose.reveal));
      const up = smooth(done + near.pose.over, done, foot), on = smooth(0.3, 0.8, up), off = smooth(0.4, 0.02, foot);
      p.lie = 1 - up; p.glow = lerp(0.1, 1, on);
      p.ry = lerp(near.pose.lying, p.ry, up) + off * 0.42; p.rz += Math.sin(up * Math.PI) * 0.05;
      p.y -= Math.sin(up * Math.PI) * p.size * 0.035;
      if (up < 0.93) p.screen = 1;
    }
    p.slot = near; p.moving = k > 0.06 && k < 0.94;
    return p;
  };

  /* ---------- Pointer, dragging ---------- */
  const mouse = new Vector2();
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { mouse.set(e.clientX / vw * 2 - 1, e.clientY / vh * 2 - 1); wake(); } }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { mouse.set(0, 0); wake(); });
  let drag = null;
  const TURN = 2 * Math.PI;
  /** Pick where a turning device comes to rest, once, so a hard throw can't feed itself. */
  const release = t => {
    if (calm.matches) t.turn = t.turnV = 0;
    t.rest = t === medal ? 0 : Math.round((t.turn + t.turnV * 0.3) / TURN) * TURN;
  };
  document.addEventListener('pointerdown', e => {
    const slot = e.target.closest?.('[data-object]');
    if (!slot || e.button || !e.isPrimary || drag) return;
    delete slot.dataset.dragged;
    drag = { t: things[slot.dataset.object], x: e.clientX, at: e.timeStamp, id: e.pointerId, far: 0, slot };
    drag.t.turnV = 0;
    slot.setPointerCapture?.(e.pointerId);
  });
  document.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x;
    const gone = Math.max((e.timeStamp - drag.at) / 1000, 0.008);
    drag.x = e.clientX; drag.at = e.timeStamp; drag.far += Math.abs(dx);
    if (drag.t === medal) medal.swingV += dx * 0.006;
    drag.t.turn += dx * 0.0085; drag.t.turnV = lerp(drag.t.turnV, clamp(dx * 0.0085 / gone, -13, 13), 0.6);
    wake();
  });
  const drop = e => {
    if (!drag || e.pointerId !== drag.id) return;
    if (drag.far > 6 && e.type === 'pointerup') drag.slot.dataset.dragged = '1';
    if (e.timeStamp - drag.at > 90) drag.t.turnV = 0;
    if (drag.t === medal && drag.far > 6 && e.type === 'pointerup') cue('medal');
    release(drag.t); drag = null; wake();
  };
  document.addEventListener('pointerup', drop); document.addEventListener('pointercancel', drop);

  /* ---------- Frame ---------- */
  let last = 0, lastScroll = -1, speed = 0, lidHold = 1, lidGoal = 1, lidWait = null, running = false, slow = 0, macSeen = false;
  const v = new Vector3();
  const wake = () => { if (!running && !document.hidden) { running = true; last = performance.now(); requestAnimationFrame(frame); } };
  const frame = now => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const y = scrollY, moved = y !== lastScroll;
    speed = lerp(speed, moved && lastScroll >= 0 ? clamp((y - lastScroll) / Math.max(dt, 0.008) / 2600, -1, 1) : 0, 1 - Math.exp(-dt * 7));
    lastScroll = y;
    let busy = dirty || moved || Math.abs(speed) > 0.002 || !!drag, seen = false;
    dirty = false;

    if (lidHold !== lidGoal) {
      lidHold = lidGoal > lidHold ? Math.min(lidGoal, lidHold + dt * 1.25) : Math.max(lidGoal, lidHold - dt * 3.1);
      busy = true;
      if (lidHold === lidGoal && lidWait) { lidWait(); lidWait = null; }
    }
    if (sliding) {
      const k = clamp((now - sliding) / 420);
      slide.value = ease(k); busy = true;
      if (k === 1) { phoneGlass.emissiveMap = next.value; slide.value = 0; sliding = null; }
    }

    for (const t of Object.values(things)) {
      if (t !== medal && !t.ready) continue;
      const goal = aim(t);
      // It drops in from above, on its ribbon, once it has loaded and there's somewhere to hang.
      if (t === medal && goal && t.ready && !t.now && !t.from && !calm.matches) { t.from = { ...goal, y: goal.y - goal.tall, scroll: y, at: now, ry: -1.6 }; t.swingV = 0.9; }
      if (t === medal && !t.ready) { if (goal && Math.abs(goal.y - y - vh / 2) < vh * 1.6) loadMedal(); continue; }
      // No place for it on this page: it slides off to the side.
      if (!goal && t.now) t.from = { ...t.now, leave: true, at: now };
      if (!goal) t.now = null;
      let p = goal;
      if (t.from) {
        const k = clamp((now - t.from.at) / (t.from.leave ? 460 : 900)), e = ease(k), f = t.from;
        busy = true;
        if (f.leave && !goal) p = t === medal ? { ...f, y: f.y - f.scroll + y - k * k * vh } : { ...f, x: f.x + k * k * vw * 0.95, y: f.y - f.scroll + y, stand: f.stand * (1 - k) };
        else if (goal) {
          p = { ...goal };
          for (const n of ['x', 'size', 'rx', 'ry', 'rz', 'stand', 'lid', 'lie', 'glow']) p[n] = lerp(f[n], goal[n], e);
          p.y = lerp(f.y - f.scroll + y, goal.y, e);
        }
        if (k === 1) t.from = null;
      }
      if (!p) { t.root.visible = false; if (t === mac) macSeen = false; continue; }

      // Springs: a throw keeps turning, then settles facing the visitor again.
      if (drag?.t !== t && (t.turn || t.turnV)) {
        const [pull, rub] = t === medal ? [11, 1.9] : [26, 7.5];
        t.turnV += ((t.rest - t.turn) * pull - t.turnV * rub) * dt; t.turn += t.turnV * dt; busy = true;
        if (Math.abs(t.rest - t.turn) < 0.0008 && Math.abs(t.turnV) < 0.004) t.turn = t.turnV = t.rest = 0;
      }
      const reach = calm.matches ? 0 : 1, soft = 1 - Math.exp(-dt * 6);
      const lx = mouse.x * reach, ly = mouse.y * reach;
      if (Math.abs(lx - t.look.x) + Math.abs(ly - t.look.y) > 0.001) busy = true;
      t.look.x = lerp(t.look.x, lx, soft); t.look.y = lerp(t.look.y, ly, soft);

      if (t === medal) {
        const shows = hang(t, p, goal, y, now, dt);
        seen ||= shows; busy ||= shows && !calm.matches;
        if (goal) t.now = { ...p, scroll: y };
        continue;
      }
      const top = p.y - y + over - ch / 2, half = p.size * (t === mac ? 0.75 : 0.65);
      const visible = top > -ch / 2 - half - (p.stand ? 0 : half) && top < ch / 2 + half * 1.6;
      t.root.visible = visible;
      if (t === mac) {
        if (visible && !macSeen) { refreshScreen(); macScreen.needsUpdate = true; busy = true; }
        macSeen = visible;
      }
      if (!visible) { t.now = goal && { ...p, scroll: y }; continue; }
      seen = true;
      const float = (1 - p.stand) * (calm.matches ? 0 : 1), time = now / 1000 + (t === mac ? 2 : 0);
      if (float > 0.02) busy = true;
      const nearer = t === phone ? 260 : 0, k = (EYE - nearer) / EYE, scale = p.size / t.unit * k;
      t.root.scale.setScalar(scale);
      t.root.position.set((p.x + Math.sin(time * 0.5) * 3 * float) * k, (-top + Math.sin(time * 0.9) * 6 * float) * k, nearer);
      t.spin.rotation.set(
        p.rx + t.look.y * 0.05 * (0.35 + float) + Math.sin(time * 0.7) * 0.018 * float - speed * 0.22 * float,
        p.ry + t.turn + t.look.x * (0.1 + 0.12 * float) + Math.sin(time * 0.55) * 0.045 * float,
        p.rz + Math.sin(time * 0.6 + 1) * 0.012 * float, 'XYZ');
      if (p.stand > 0.5) t.spin.rotation.order = 'XYZ';
      v.copy(t.middle).lerp(t.foot, p.stand);
      t.shadow.position.set(0, (t === phone ? -PHONE_H / 2 : 0) - v.y + 0.0002, -v.z);
      const su = t.shadow.material.uniforms;
      if (t === phone) {
        // Lying back turns it around its lower edge, and its shadow stretches out behind it.
        const back = Math.sin(p.lie * Math.PI / 2) * PHONE_H / 2, tip = t.shadow.rotation.x;
        t.model.rotation.x = -1.37 * p.lie; v.applyEuler(t.model.rotation);
        su.uHalf.value.y = 0.0045 + back * 0.96;
        t.shadow.position.y += Math.cos(tip) * back; t.shadow.position.z += Math.sin(tip) * back;
        phoneGlass.emissiveIntensity = lamp.screen * p.glow;
      }
      t.model.position.copy(v).negate();
      su.uAmount.value = smooth(0.75, 1, p.stand); t.shadow.visible = su.uAmount.value > 0.01;
      // Keep the light's direction fixed while the device turns.
      const a = -(p.ry + t.turn), c = Math.cos(a), s = Math.sin(a), [lxx, lzz] = lamp.lean, tall = t === phone ? 0.5 : 0.62;
      su.uLean.value.set((lxx * c + lzz * s) * tall, -(-lxx * s + lzz * c) * tall);
      if (t === phone) {
        const flicker = calm.matches ? 1 : 0.9 + 0.1 * Math.sin(now / 90) * Math.sin(now / 137 + 1);
        ember.intensity = lamp.night ? (p.warm || 0) ** 2 * 5.5 * flicker : 0;
        if (ember.intensity > 0.01) { busy = true; ember.target.position.copy(t.root.position); ember.position.set(t.root.position.x - p.size * 1.5, t.root.position.y + p.size * 0.1, nearer + p.size * 0.6); }
      }
      if (t === mac) setLid(Math.min(p.lid, lidHold));
      if (t === phone && goal && !t.from) showScreen(t.picked && t.picked.slot === goal.slot ? t.picked.screen : goal.screen, { cut: goal.moving });
      if (t.picked && t.picked.slot !== goal?.slot) t.picked = null;
      if (goal) t.now = { ...p, scroll: y };
      if (key.target.position.distanceToSquared(t.root.position) > 1 && (t === mac || !mac.root.visible)) {
        key.target.position.copy(t.root.position);
        key.position.copy(t.root.position).add(v.fromArray(lamp.from).multiplyScalar(1400));
      }
    }
    if (busy || seen !== frame.seen) {
      canvas.style.transform = `translate3d(0,${y - over}px,0)`;
      // Line the shadow's pixels up with the ones they fall on.
      const under = document.querySelector((phone.now?.warm || 0) > 0.5 ? '.outing' : '.ledge');
      if (under) origin.value.set(vw / 2 * dpr, (ch - (under.getBoundingClientRect().bottom + over)) * dpr);
      const began = performance.now();
      renderer.info.reset(); renderer.clear();
      renderer.render(world, camera);
      if (medal.root.visible) renderer.render(shelf, camera);
      frame.cost = lerp(frame.cost || 4, performance.now() - began, 0.05);
      frame.count = (frame.count || 0) + 1;
    }
    frame.seen = seen;
    if (named) place();
    // If this machine can't keep up, draw a little smaller.
    slow = busy && seen && dt > 0.026 ? slow + 1 : Math.max(0, slow - 2);
    if (slow > 45 && quality > 0.6) { quality *= 0.8; slow = 0; vh = 0; measure(); }
    if (busy || seen) requestAnimationFrame(frame); else running = false;
  };
  /* A label belongs to the device itself, not to the empty box behind it, so it's placed from what was just drawn. */
  let named = null;
  let box = null; // three's own box, borrowed from a mesh
  const place = () => {
    const t = named;
    if (!t.root.visible) return onlabel?.(null);
    if (!box) { t.shadow.geometry.computeBoundingBox(); box = t.shadow.geometry.boundingBox.clone(); }
    box.setFromObject(t === medal ? metal : t.model);
    const at = (n, z) => n * EYE / (EYE - z), y = scrollY - over + ch / 2;
    onlabel?.({ left: vw / 2 + at(box.min.x, box.max.z), right: vw / 2 + at(box.max.x, box.max.z), top: y - at(box.max.y, box.max.z), bottom: y - at(box.min.y, box.max.z) });
  };
  addEventListener('scroll', wake, { passive: true });
  addEventListener('resize', () => { measure(); wake(); });
  document.addEventListener('visibilitychange', () => { last = performance.now(); wake(); });
  // Fonts, images and folding text move the slots.
  const watch = new ResizeObserver(() => { measure(); wake(); });

  clip.append(canvas);
  return {
    dress, wake, preload: air,
    /** Keep telling onlabel where this device is, or stop (null). */
    label(name) { named = name ? things[name] : null; if (named) place(); else onlabel?.(null); wake(); },
    get macSeen() { return macSeen; },
    picture() { if (macSeen) { macScreen.needsUpdate = true; dirty = true; wake(); } },
    /** Opens (1) or shuts (0) the Mac. Resolves when it gets there. */
    lid(to) { lidWait?.(); lidGoal = to; if (calm.matches) lidHold = to; wake(); return lidHold === to ? Promise.resolve() : new Promise(r => { lidWait = r; }); },
    /** The page's content changed. Devices glide from where they are to where the new page wants them. */
    settle({ first = false } = {}) {
      measure();
      loadDevice(mac); loadDevice(phone);
      const now = performance.now();
      for (const t of Object.values(things)) {
        t.picked = null;
        if (first || calm.matches || t === medal) { t.from = null; if (t === medal) t.now = null; continue; }
        const goal = aim(t);
        if (goal && t.now) t.from = { ...t.now, at: now };
        else if (goal) t.from = { ...goal, y: goal.y + vh, scroll: scrollY, ry: goal.ry - 1.4, at: now };
      }
      watch.disconnect(); watch.observe(document.querySelector('main'));
      if (document.querySelector('main [data-object=medal]')) setTimeout(loadMedal, first ? 1800 : 500);
      wake();
    },
    tap() {
      if (!phone.ready) return;
      const goal = aim(phone);
      if (!goal) return;
      phone.picked = { slot: goal.slot, screen: (shown + 1) % shots.length };
      showScreen(phone.picked.screen);
      if (!calm.matches) phone.turnV += 1.5;
      wake();
      return phone.picked.screen;
    },
    /** A push. The ribbon winds up, then brings it back. */
    turn() { if (calm.matches) return; medal.turnV += 13; medal.swingV += 0.5; wake(); },
    /** One full turn. */
    spin(name) { if (!calm.matches) things[name].rest += TURN; if (things[name].rest) things[name].turnV += 0.01; wake(); },
    stats: () => ({ airs: airs.size, textures: renderer.info.memory.textures, cost: frame.cost, frames: frame.count, calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, quality, dpr, running }),
    debug: { things, renderer, world, key, parts, camera, get lamp() { return lamp; } },
  };
}
