const HEAD = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2DShadow;
`;

const COMMON = `
const float PI = 3.14159265;
float bayer(ivec2 p) {
  int v = 0;
  for (int i = 0; i < 3; i++) {
    int x = (p.x >> i) & 1, y = (p.y >> i) & 1;
    v |= ((x ^ y) << (5 - 2 * i)) | (y << (4 - 2 * i));
  }
  return (float(v) + .5) / 64.;
}
float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * .1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
`;

// Lights shared by the pixel ledge and the smooth objects.
const LIGHTS = `
uniform vec3 uSun, uSunCol;
uniform mat4 uSunMat;
uniform sampler2DShadow uShadow;
struct Panel { vec3 c, x, y, n; vec3 col; };  // a lit screen: centre, half axes, facing, average colour
uniform Panel uPanel[2];

float panelGlow(vec3 P, vec3 N, Panel r) {
  vec3 L = r.c - P;
  float d2 = dot(L, L);
  vec3 l = L / sqrt(d2);
  float area = 4. * length(r.x) * length(r.y);
  float facing = max(dot(N, l) * .75 + .25, 0.) * max(dot(-l, r.n) * .85 + .15, 0.);
  float ahead = smoothstep(-1.5, 2.5, dot(P - r.c, r.n));
  return facing * ahead * area / (d2 + area * .5);
}
float shadowAt(vec3 P, vec3 N, float radius, float turn) {
  vec4 s = uSunMat * vec4(P + N * .12, 1.);
  vec3 q = s.xyz * .5 + .5;
  if (q.x < 0. || q.x > 1. || q.y < 0. || q.y > 1. || q.z > 1.) return 1.;
  float sum = 0.;
  for (int i = 0; i < 16; i++) {
    float a = float(i) * 2.39996 + turn, r = sqrt((float(i) + .5) / 16.);
    sum += texture(uShadow, vec3(q.xy + vec2(cos(a), sin(a)) * r * radius, q.z - .0012));
  }
  return sum / 16.;
}
`;

export const FULL_VS = `${HEAD}
void main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1., 0., 1.); }`;

/* The landscape and the ledge, painted at true pixel-art resolution. */
export const WORLD_FS = `${HEAD}${COMMON}${LIGHTS}
uniform sampler2D uArtA, uFxA, uArtB, uFxB;
uniform ivec2 uId;        // scene numbers, A and B
uniform vec2 uGrid;       // cells drawn
uniform vec2 uLead;       // cells drawn before the page's top-left corner, when seen on the Mac
uniform vec2 uStep;       // one cell as a fraction of the page
uniform vec2 uOff;        // art pixel at the top-left cell
uniform vec3 uShift;      // sideways parallax for clouds, land, near
uniform float uTick;      // seconds, stepped like sprite animation
uniform vec4 uWave;       // origin in cells, radius, strength
uniform vec3 uRampA[6], uRampB[6];
uniform ivec2 uStone;     // ledge pattern, A and B
uniform vec3 uVeilA, uVeilB;
uniform vec4 uVeil;       // left strength, left reach, top strength, top reach
uniform vec2 uClock;
uniform mat4 uInv;
uniform vec3 uEye;
uniform vec4 uFoot[2];    // x, z, cos, sin
uniform vec4 uSize[2];    // half width, half depth, height above ledge, strength
uniform float uLedge;
out vec4 o;

const ivec2 ART = ivec2(416, 234);

vec4 texel(sampler2D t, int k, ivec2 p) {
  if (p.x < 0) p.x = -1 - p.x; else if (p.x >= ART.x) p.x = 2 * ART.x - 1 - p.x;   // past the edge, the view mirrors
  p = clamp(p, ivec2(0), ART - 1);
  return texelFetch(t, ivec2(p.x, p.y + k * ART.y), 0);
}

float segment(vec2 p, vec2 a) {
  float h = clamp(dot(p, a) / dot(a, a), 0., 1.);
  return length(p - a * h);
}

vec4 layer(sampler2D art, sampler2D fxt, int k, ivec2 p, int id) {
  vec4 c = texel(art, k, p);
  if (c.a < .5) return vec4(0);
  vec3 f = texel(fxt, k, p).rgb;
  int code = int(f.b * 255. + .5);
  vec2 q = vec2(p);
  if (f.r > 0.) {
    // Raster-line ripple. Only borrow from pixels that are water too.
    float s = sin(uTick * 1.9 + q.y * 1.7 + 2. * sin(q.y * .61 + uTick * .7));
    ivec2 n = p + ivec2(int(round(s * f.r * 2.4)), 0);
    if (texel(fxt, k, n).r > 0.) c.rgb = texel(art, k, n).rgb;
    float g = hash(vec2(floor(q.x / 3.), q.y) + floor(uTick * 2.5 + hash(q.yy) * 9.) * 3.7);
    if (g > .982) c.rgb = mix(c.rgb, vec3(1), .45);
  }
  if (f.g > 0.) {
    float t = hash(floor(q / 2.) + floor(uTick * 1.6 + hash(q) * 40.) * 1.3);
    c.rgb *= 1. - f.g * step(.8, t) * 1.3;
  }
  if (code == 253) {
    float n = vnoise(vec2(q.x * .32 - uTick * 1.6, q.y * .12 - uTick * 2.2));
    if (n < .34 && hash(q + floor(uTick * 8.)) < .55) return vec4(0);
    c.rgb = mix(c.rgb, vec3(1), step(.72, n) * .7);
  } else if (code >= 254) {
    float dir = code == 255 ? 1. : -1., row = float(code) * 7.;
    float lane = q.x - dir * uTick * (code == 255 ? 17. : 23.);
    float cell = floor(lane / 13.), at = lane - cell * 13. - floor(hash(vec2(cell, row)) * 8.);
    bool there = hash(vec2(cell * 3.1, row + 4.)) < .62;
    int line = p.y - (code == 255 ? 199 : 204);
    vec3 lamp = code == 255 ? vec3(1., .93, .74) : vec3(1., .26, .3);
    if (there && line == 1 && at >= 0. && at < 3.) c.rgb = vec3(.09, .06, .17);
    if (there && line == 1 && at == (dir > 0. ? 3. : 0.)) c.rgb = lamp;
    if (there && line == 2 && at >= 1. && at < 6.) c.rgb = mix(c.rgb, lamp, .3);
  } else if (f.b > 0.) {
    float s = sin(uTick * 1.3 + q.x * .09 + q.y * .05) + .5 * sin(uTick * 2.7 + q.x * .2);
    vec4 n = texel(art, k, p + ivec2(int(round(s * f.b * 2.2)), 0));
    if (n.a > .5) c.rgb = n.rgb; else if (f.b > .4) return vec4(0);
  }
  if (id == 1 && k == 2) {
    vec2 d = q - vec2(214., 57.);
    if (dot(d, d) < 120. && min(segment(d, vec2(sin(uClock.x), -cos(uClock.x)) * 6.), segment(d, vec2(sin(uClock.y), -cos(uClock.y)) * 9.5)) < .62) c.rgb = vec3(.03, .33, .25);
  }
  return c;
}

vec3 scene(sampler2D art, sampler2D fxt, vec2 cell, int id) {
  vec2 p = cell + uOff;
  vec3 c = vec3(0);
  for (int k = 0; k < 4; k++) {
    vec2 q = p;
    if (k == 1) q.x = mod(p.x + uShift.x - floor(uTick * .8), 416.);
    if (k == 2) q.x += uShift.y;
    if (k == 3) q.x += uShift.z;
    vec4 l = layer(art, fxt, k, ivec2(q), id);
    c = mix(c, l.rgb, l.a);
  }
  return c;
}

float box(vec2 p, vec2 b, float r) {
  vec2 d = abs(p) - b + r;
  return length(max(d, 0.)) + min(max(d.x, d.y), 0.) - r;
}

// Stone or timber, returned as a brightness.
float surface(vec2 p, int kind, float foot) {
  float v;
  if (kind == 0) {            // dock boards, 14 cm wide, running out to the water
    float col = floor(p.x / 14.), x = p.x - col * 14., off = hash(vec2(col, 3.)) * 170.;
    float along = mod(p.y + off, 190.), far = clamp(foot * 1.4, 0., 1.);
    v = .60 + (hash(vec2(col, floor((p.y + off) / 190.))) - .5) * .34;
    v += (vnoise(vec2(x * .9 + col * 7., p.y * .045)) - .5) * .34 * (1. - far * .6);
    v += (vnoise(vec2(x * 2.6 + col * 5., p.y * .11)) - .5) * .16 * (1. - far);
    if (x < .55 + foot * .5) v -= .62; else if (x < 1.3 + foot * .5) v += .14;
    if (along < 1. + foot) v -= .5;
    if (abs(along - 5.) < .55 && abs(abs(x - 7.2) - 4.) < .55) v -= .42;
  } else {                    // slabs
    vec2 s = kind == 1 ? vec2(62., 30.) : kind == 2 ? vec2(48., 48.) : vec2(78., 32.);
    float row = floor(p.y / s.y);
    vec2 q = vec2(p.x + (kind == 2 ? 0. : row * s.x * .43), p.y);
    vec2 id = floor(q / s), f = q - id * s;
    v = .6 + (hash(id + 7.) - .5) * (kind == 2 ? .1 : .2);
    v += (vnoise(p * .16) - .5) * (kind == 2 ? .10 : .26) + (vnoise(p * .7) - .5) * (kind == 2 ? .08 : .20) * (1. - clamp(foot, 0., 1.) * .7);
    float seam = min(min(f.x, s.x - f.x), min(f.y, s.y - f.y));
    if (seam < .3 + foot * .4) v -= .34; else if (min(f.x, f.y) < 1.1 + foot * .4) v += .1;
    if (kind != 2 && hash(floor(p * .8)) > .975) v -= .16;
  }
  return v;
}

vec3 pick(vec3 r[6], float v, float d) {
  float f = clamp(v, 0., .9999) * 5.;
  int i = int(f);
  return fract(f) > d ? r[min(i + 1, 5)] : r[i];
}

void main() {
  vec2 cell = vec2(floor(gl_FragCoord.x), uGrid.y - 1. - floor(gl_FragCoord.y)) - uLead, uv = (cell + .5) * uStep;
  ivec2 ic = ivec2(cell);
  float bay = bayer(ic);

  vec2 from = cell - uWave.xy;
  float dist = length(from * vec2(1., 1.25));
  float front = uWave.z + (bay - .5) * 9. + (hash(floor(cell / 3.)) - .5) * 7.;
  bool b = dist < front && uWave.w > 0.;
  float crest = uWave.w > 0. ? smoothstep(16., 0., abs(dist - uWave.z)) : 0.;
  vec2 at = cell;
  if (crest > bay) at -= round(normalize(from + .001) * 3. * crest);

  vec3 c = b ? scene(uArtB, uFxB, at, uId.y) : scene(uArtA, uFxA, at, uId.x);

  bool ledge = false;
  // The ledge is a real plane under the objects, sampled once per pixel cell.
  vec2 ndc = uv * vec2(2., -2.) + vec2(-1., 1.);
  vec4 far = uInv * vec4(ndc, 1., 1.);
  vec3 ray = normalize(far.xyz / far.w - uEye);
  if (ray.y < 0. && uLedge > 0.) {
    vec3 P = uEye - ray * (uEye.y / ray.y);
    int kind = b ? uStone.y : uStone.x;
    float foot = length(P - uEye) * uStep.y * .46;   // how much ledge one pixel covers
    float lip = -17.5 + (kind == 0 ? floor(hash(vec2(floor(P.x / 14.), 2.)) * 3.) * .35 : (vnoise(vec2(P.x * .5, 1.)) - .5) * 1.1);
    if (P.z > lip) {
      ledge = true;
      vec3 N = vec3(0, 1, 0);
      float v = surface(P.xz, kind, foot);
      if (P.z < lip + .7) v += .28;
      float occ = 1.;
      for (int i = 0; i < 2; i++) {
        vec2 d = P.xz - uFoot[i].xy;
        d = vec2(d.x * uFoot[i].z - d.y * uFoot[i].w, d.x * uFoot[i].w + d.y * uFoot[i].z);
        float s = box(d, uSize[i].xy, .8), h = uSize[i].z;
        float a = .9 / (1. + h * .55);
        occ *= 1. - uSize[i].w * a * (s < 0. ? 1. : exp(-s / (1.1 + h * .9)));
      }
      float lit = shadowAt(P, N, .006, bay * 6.28) * clamp(uSun.y * 1.6, 0., 1.);
      float sun = dot(uSunCol, vec3(.33));
      v = v * (.34 + .46 * occ) * (.62 + .1 * occ) + v * lit * min(sun, 1.3) * .62;
      v *= .35 + .65 * occ;
      vec3 g = uPanel[0].col * panelGlow(P, N, uPanel[0]) + uPanel[1].col * panelGlow(P, N, uPanel[1]);
      float glow = dot(g, vec3(.34));
      vec3 s = b ? pick(uRampB, v + glow * .5, bay) : pick(uRampA, v + glow * .5, bay);
      float gq = floor(min(glow, 1.) * 5. + bay) / 5.;
      c = mix(s, s * .55 + normalize(g + 1e-4) * .62, gq * .62);
      if (crest > bay * 1.2) c = mix(c, vec3(1), .25);
    }
  }
  // A dithered haze keeps words readable without a box behind them.
  float side = uVeil.x * (1. - smoothstep(uVeil.y * .4, uVeil.y, uv.x)) * smoothstep(1.02, .78, uv.y);
  float up = uVeil.z * (1. - smoothstep(uVeil.w * .5, uVeil.w, uv.y));
  float veil = max(side, up) * (ledge ? .8 : 1.) * 9.;
  c = mix(c, b ? uVeilB : uVeilA, (floor(veil) + step(bay, fract(veil))) / 9.);

  if (crest > .72 + bay * .3) c = mix(c, vec3(1), .35);
  o = vec4(c, 1.);
}`;

export const BLIT_FS = `${HEAD}
uniform sampler2D uTex; uniform vec2 uCell, uFrom, uGrid; uniform float uTop;
out vec4 o;
void main() {
  vec2 c = floor(vec2(gl_FragCoord.x, uTop - gl_FragCoord.y) / uCell - uFrom);
  o = vec4(texelFetch(uTex, clamp(ivec2(c.x, uGrid.y - 1. - c.y), ivec2(0), ivec2(uGrid) - 1), 0).rgb, 1.);
}`;

/* The name, built from blocks and drawn at pixel-art resolution like the sky behind it. */
export const LETTER_VS = `${HEAD}
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN;
uniform mat4 uM, uVP; out vec3 vO, vN;
void main() { vO = aP; vN = aN; gl_Position = uVP * uM * vec4(aP, 1.); }`;
export const LETTER_FS = `${HEAD}${COMMON}
in vec3 vO, vN; uniform vec3 uTone[3]; uniform vec2 uGrid; out vec4 o;
void main() {
  float d = bayer(ivec2(int(gl_FragCoord.x), int(uGrid.y - gl_FragCoord.y)));
  vec3 c;
  if (vN.z > .5) c = mix(uTone[0], uTone[1], step(d, smoothstep(.62, .12, vO.y / 9.)));
  else if (vN.y > .5) c = uTone[0];
  else c = mix(uTone[2], uTone[1], step(d, vN.x < -.5 ? .1 : vN.y < -.5 ? 0. : .3));
  o = vec4(c, 1.);
}`;

/* Talatna's stage: its own icon, a circle cut in two, opening to let the phone through. */
export const BRAND_FS = `${HEAD}${COMMON}
uniform vec2 uGrid, uLead, uStep; uniform vec4 uBrand; uniform vec2 uAt; uniform vec4 uCast; uniform float uAspect;
out vec4 o;
void main() {
  vec2 cell = vec2(floor(gl_FragCoord.x), uGrid.y - 1. - floor(gl_FragCoord.y)) - uLead;
  float d = bayer(ivec2(cell));
  vec2 p = ((cell + .5) * uStep - uAt) * vec2(uAspect, 1.);      // in page heights
  vec2 far = max(uAt, 1. - uAt) * vec2(uAspect, 1.);
  float reach = uBrand.x * (length(far) + .22) - .11;
  float edge = length(p) - reach + (d - .5) * .16;
  if (edge > 0.) discard;
  float u = uBrand.z / 326.;                                      // the icon's own units
  float g = uBrand.y;
  float deep = smoothstep(.45, 1.15, length(p * vec2(.8, 1.)));
  vec3 green = mix(vec3(.016, .333, .239), vec3(.010, .284, .204), (floor(deep * 3.) + step(d, fract(deep * 3.))) / 3.);
  vec3 cream = vec3(.976, .941, .863);
  bool l = p.x < -g && length(p - vec2(-g + 3.5 * u, 0.)) < uBrand.z;
  bool r = p.x > g && length(p - vec2(g - 76. * u, 0.)) < uBrand.z;
  vec3 c = l || r ? cream : green;
  // The phone's shadow falls to the lower right, in dithered steps.
  vec2 q = abs(p - uCast.xy - vec2(.022, .035)) - uCast.zw + .05;
  float s = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - .05;
  float dark = uBrand.w * smoothstep(.075, -.03, s) * .8;
  if (dark > d) c = l || r ? mix(c, vec3(.74, .75, .64), .7) : c * .74;
  o = vec4(c, 1.);
}`;

/* Bright things bleed a little, in the pixel world and on the glass alike. */
export const GLOW_FS = `${HEAD}
uniform sampler2D uTex; uniform vec2 uPx, uDir; uniform float uPick; out vec4 o;
void main() {
  vec2 uv = gl_FragCoord.xy * uPx; vec3 c = vec3(0); float w = 0.;
  for (int i = -4; i <= 4; i++) {
    float k = exp(-float(i * i) * .13);
    vec3 s = texture(uTex, uv + uDir * float(i)).rgb;
    if (uPick > 0.) s *= smoothstep(.62, 1.05, dot(s, vec3(.35, .45, .2)) + .15 * max(s.r, max(s.g, s.b)));
    c += s * k; w += k;
  }
  o = vec4(c / w, 1.);
}`;
export const POST_FS = `${HEAD}${COMMON}
uniform sampler2D uTex, uGlow; uniform vec2 uPx; uniform float uBloom; out vec4 o;
void main() {
  vec2 uv = gl_FragCoord.xy * uPx;
  vec3 c = texelFetch(uTex, ivec2(gl_FragCoord.xy), 0).rgb, g = texture(uGlow, uv).rgb;
  c = 1. - (1. - c) * (1. - g * uBloom);
  o = vec4(c + (hash(gl_FragCoord.xy) - .5) / 255., 1.);
}`;

/* Wrap the scene into a sphere of light. The objects see what you see. */
export const ENV_FS = `${HEAD}${COMMON}
uniform sampler2D uArtA, uArtB;
uniform float uMix;
uniform vec3 uSun, uSunCol, uFill, uGround;
uniform vec3 uTune; // horizon row, gain, sun size
uniform float uPlain;     // 1 on Talatna's stage, where the light is a neutral studio
uniform vec2 uSize;
out vec4 o;
vec3 tap(sampler2D t, vec2 p) {
  vec3 c = vec3(0);
  for (int k = 0; k < 3; k++) {
    vec4 s = texelFetch(t, ivec2(clamp(int(p.x), 0, 415), clamp(int(p.y), 0, 233) + k * 234), 0);
    c = mix(c, s.rgb, s.a);
  }
  float l = max(c.r, max(c.g, c.b));
  return pow(c, vec3(2.2)) * (1. + 3.5 * smoothstep(.72, 1., l));
}
vec3 sky(sampler2D t, float az, float el) {
  vec3 c = vec3(0);
  float u = (.5 + asin(sin(az * .92)) / PI) * 415.;
  for (int i = 0; i < 9; i++) {
    vec2 j = vec2(i % 3 - 1, i / 3 - 1) * vec2(3., 2.4);
    c += tap(t, vec2(u + j.x, uTune.x - sin(el) * uTune.x + j.y));
  }
  return c / 9.;
}
void main() {
  vec2 uv = gl_FragCoord.xy / uSize;
  float az = (uv.x - .5) * 2. * PI, el = (uv.y - .5) * PI;
  vec3 d = vec3(sin(az) * cos(el), sin(el), -cos(az) * cos(el));
  float e = max(el, .01);
  vec3 c = mix(sky(uArtA, az, e), sky(uArtB, az, e), uMix) * uTune.y;
  c = mix(uGround, c, smoothstep(-.12, .06, el));
  float s = max(dot(d, uSun), 0.);
  c += uSunCol * (pow(s, 260.) * 14. + pow(s, 26.) * .9) * uTune.z;
  // A soft window of light over the viewer's shoulder, tinted by the sky.
  vec3 k = normalize(vec3(-.55, .62, .56));
  c += uFill * smoothstep(.80, .97, dot(d, k));
  c += uFill * .35 * smoothstep(.86, .98, dot(d, normalize(vec3(.85, .28, .45))));
  // Keep some neutral light so aluminium still reads as aluminium.
  c = mix(vec3(dot(c, vec3(.3, .5, .2))), c, .66 * (1. - uPlain));
  if (uPlain > 0.) {
    vec3 room = mix(vec3(.010, .10, .07), vec3(.10, .34, .25), smoothstep(-.6, .9, d.y));
    float strip = smoothstep(.10, .05, abs(d.x - .72)) * smoothstep(-.75, -.2, d.y) + .7 * smoothstep(.07, .03, abs(d.x + .80)) * smoothstep(-.8, -.3, d.y);
    room += vec3(1., .97, .90) * (strip * 5. + 3.2 * smoothstep(.86, .97, d.y));
    c = mix(c, room, uPlain);
  }
  o = vec4(min(c, vec3(40.)), 1.);
}`;

export const PREFILTER_FS = `${HEAD}${COMMON}
uniform sampler2D uTex; uniform vec2 uSize; uniform float uRough; uniform float uLod;
out vec4 o;
vec2 ll(vec3 d) { return vec2(atan(d.x, -d.z) / (2. * PI) + .5, asin(clamp(d.y, -1., 1.)) / PI + .5); }
void main() {
  vec2 uv = gl_FragCoord.xy / uSize;
  float az = (uv.x - .5) * 2. * PI, el = (uv.y - .5) * PI;
  vec3 N = vec3(sin(az) * cos(el), sin(el), -cos(az) * cos(el));
  vec3 T = normalize(cross(abs(N.y) < .99 ? vec3(0, 1, 0) : vec3(1, 0, 0), N)), B = cross(N, T);
  vec3 sum = vec3(0); float w = 0.;
  const int M = 72;
  for (int i = 0; i < M; i++) {
    float a = float(i) * 2.39996, r = (float(i) + .5) / float(M);
    vec3 L; float k;
    if (uRough > 1.) {
      float ct = sqrt(1. - r), st = sqrt(r);
      L = T * cos(a) * st + B * sin(a) * st + N * ct; k = 1.;
    } else {
      float a2 = pow(uRough, 4.);
      float ct = sqrt((1. - r) / (1. + (a2 - 1.) * r)), st = sqrt(1. - ct * ct);
      vec3 H = T * cos(a) * st + B * sin(a) * st + N * ct;
      L = reflect(-N, H); k = max(dot(N, L), 0.);
    }
    sum += min(textureLod(uTex, ll(L), uLod).rgb, vec3(16.)) * k; w += k;
  }
  o = vec4(sum / max(w, .001), 1.);
}`;

export const DEPTH_VS = `${HEAD}
layout(location=0) in vec3 aP; uniform mat4 uM, uSunMat;
void main() { gl_Position = uSunMat * uM * vec4(aP, 1.); }`;
export const DEPTH_FS = `${HEAD}
void main() {}`;

export const OBJ_VS = `${HEAD}
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN;
uniform mat4 uM, uVP; out vec3 vP, vN, vO, vON;
void main() {
  vO = aP; vON = aN;
  vec4 w = uM * vec4(aP, 1.); vP = w.xyz; vN = mat3(uM) * aN; gl_Position = uVP * w;
}`;

export const OBJ_FS = `${HEAD}${COMMON}${LIGHTS}
in vec3 vP, vN, vO, vON;
uniform int uMat;
uniform vec3 uEye;
uniform sampler2D uEnv, uIrr, uTexMac, uTexPhone, uTexAux; // aux: key legends or stickers
uniform mat4 uMacInv;
uniform vec4 uScreen;     // display rectangle in object space: x half, z0, z1, brightness
uniform float uDive;      // how far through the Mac's glass you are
uniform sampler2D uTexNext; uniform vec2 uTurn; // the app's next screen, how far it has slid in, and how
uniform vec3 uTint;
uniform float uExposure;
out vec4 o;

vec2 ll(vec3 d) { return vec2(atan(d.x, -d.z) / (2. * PI) + .5, asin(clamp(d.y, -1., 1.)) / PI + .5); }
vec3 env(vec3 d, float rough) { return textureLod(uEnv, ll(d), rough * 5.).rgb; }
vec3 irr(vec3 n) { return textureLod(uIrr, ll(n), 0.).rgb; }
vec3 brdfEnv(vec3 F0, float r, float nv) {
  vec4 q = r * vec4(-1., -.0275, -.572, .022) + vec4(1., .0425, 1.04, -.04);
  float a = min(q.x * q.x, exp2(-9.28 * nv)) * q.x + q.y;
  vec2 ab = vec2(-1.04, 1.04) * a + q.zw;
  return F0 * ab.x + ab.y;
}
float rbox(vec2 p, vec2 b, float r) {
  vec2 d = abs(p) - b + r;
  return length(max(d, 0.)) + min(max(d.x, d.y), 0.) - r;
}
vec3 panelSpec(vec3 P, vec3 R, float rough, Panel r, sampler2D t, out float cover) {
  cover = 0.;
  float dn = dot(R, r.n);
  if (dn > -.01 || dot(P - r.c, r.n) < .02) return vec3(0);
  float k = dot(r.c - P, r.n) / dn;
  vec3 h = P + R * k - r.c;
  float hx = length(r.x), hy = length(r.y);
  vec2 q = vec2(dot(h, r.x) / (hx * hx), dot(h, r.y) / (hy * hy));
  float soft = .02 + rough * k / hy * .9;
  vec2 e = smoothstep(vec2(1. + soft), vec2(1. - soft), abs(q));
  cover = e.x * e.y;
  float lod = clamp(log2(1. + rough * k * 46.), 0., 8.);
  vec3 c = textureLod(t, vec2(q.x, -q.y) * .5 + .5, lod).rgb;
  return pow(c, vec3(2.2)) * cover;
}
vec3 tone(vec3 x) {
  x *= uExposure;
  return pow(clamp(x * (2.51 * x + .03) / (x * (2.43 * x + .59) + .14), 0., 1.), vec3(1. / 2.2));
}

// Talatna's own screens. Pushing slides the page; switching tabs slides only what sits under the tabs.
vec3 app(vec2 uv) {
  vec3 a = texture(uTexPhone, uv).rgb;
  if (uTurn.x <= 0.) return a;
  float x = 1. - uTurn.x;
  if (uv.y < .064) return mix(a, texture(uTexNext, uv).rgb, smoothstep(.35, .65, uTurn.x));   // the status bar stays put
  if (uTurn.y < .5) {
    if (uv.x >= x) return texture(uTexNext, vec2(uv.x - x, uv.y)).rgb;
    return texture(uTexPhone, vec2(uv.x + uTurn.x * .3, uv.y)).rgb * (1. - .12 * uTurn.x) * (1. - .22 * smoothstep(.09, 0., x - uv.x) * x);
  }
  vec3 b = texture(uTexNext, uv).rgb;
  if (uv.y < .414 || uv.y > .885) return mix(a, b, uTurn.x);
  return uv.x < x ? texture(uTexPhone, vec2(uv.x + uTurn.x, uv.y)).rgb : texture(uTexNext, vec2(uv.x - x, uv.y)).rgb;
}

void main() {
  vec3 N = normalize(vN), V = normalize(uEye - vP), P = vP;
  vec3 base = uTint; float metal = 0., rough = .5, ao = 1., specAO = 1.;
  vec3 ui = vec3(0); float glass = 0.;

  if (uMat == 1 || uMat == 2 || uMat == 7) {
    metal = 1.;
    float g = hash(floor(vO.xz * 70.) + floor(vO.y * 70.) * 3.1);
    rough = (uMat == 7 ? .3 : .37) + (g - .5) * .035;
  }
  if (uMat == 2) {
    // Trackpad seam, thumb notch and ports live in the shader.
    float w = fwidth(vO.x) + fwidth(vO.z);
    if (vON.y > .9) {
      float t = rbox(vO.xz - vec2(0., 6.25), vec2(6.4, 3.95), .55);
      float line = 1. - smoothstep(.035, .035 + w, abs(t));
      base *= 1. - line * .8; specAO *= 1. - line * .75;
      if (t < 0.) rough -= .05;
      float n = rbox(vO.xz - vec2(0., 10.75), vec2(2.7, .42), .3);
      base *= mix(.42, 1., smoothstep(-.25, .06, n)); specAO *= mix(.5, 1., smoothstep(-.25, .06, n));
      float k = rbox(vO.xz - vec2(0., -3.75), vec2(13.75, 5.25), .42);
      ao *= mix(.55, 1., smoothstep(0., .5, k));
      // Speaker grilles either side of the keys: fine holes up close, a grey band from afar.
      vec2 g = vec2(abs(vO.x) - 14.28, vO.z + 3.75);
      float zone = 1. - smoothstep(0., .05, rbox(g, vec2(.30, 5.1), .1));
      vec2 h = g / .125; h.x += .5 * step(1., mod(floor(h.y), 2.));
      float hole = 1. - smoothstep(.26, .36, length(fract(h) - .5)), near = clamp(1.6 - w * 14., 0., 1.);
      float cut = zone * mix(.30, hole, near);
      base *= 1. - cut * .9; specAO *= 1. - cut * .9;
    }
    if (abs(vON.x) > .9) {
      float s = 9.;
      if (vON.x < 0.) s = min(rbox(vO.zy - vec2(-8.4, .5), vec2(.95, .13), .13), min(rbox(vO.zy - vec2(-5.9, .5), vec2(.46, .14), .14), rbox(vO.zy - vec2(-4.2, .5), vec2(.46, .14), .14)));
      else s = length(vO.zy - vec2(-8.4, .5)) - .18;
      float in_ = 1. - smoothstep(0., w + .01, s);
      base = mix(base, vec3(.012), in_); metal = mix(metal, 0., in_); specAO *= 1. - .7 * in_;
    }
  }
  if (uMat == 3) {                     // keys
    base = vec3(.010); rough = .58; specAO = .36;
    vec2 uv = (vO.xz - vec2(0., -3.75)) / vec2(27.5, 10.5) + .5;
    if (vON.y > .9) base += texture(uTexAux, uv).r * .62;
    ao = smoothstep(.66, .84, vO.y);
  }
  if (uMat == 4) { base = vec3(.02); rough = .6; ao = .5; }
  if (uMat == 5 || uMat == 8) {        // screens under glass
    base = vec3(.004); rough = .045; glass = 1.;
    vec2 q = vec2(vO.x / uScreen.x, uMat == 5 ? (uScreen.z - vO.z) / (uScreen.z - uScreen.y) : (vO.z - uScreen.y) / (uScreen.z - uScreen.y));
    vec2 uv = vec2(q.x * .5 + .5, q.y);
    float edge = uMat == 5
      ? rbox(vec2(vO.x, vO.z - (uScreen.y + uScreen.z) * .5), vec2(uScreen.x, (uScreen.z - uScreen.y) * .5), .42)
      : rbox(vO.xz, vec2(uScreen.x, uScreen.z), 1.05);
    float in_ = 1. - smoothstep(-.01, .02, edge);
    if (uMat == 5) {
      // The other home, through the glass. The notch retreats as you go in.
      float notch = rbox(vO.xz - vec2(0., uScreen.z), vec2(1.72, .70 * (1. - uDive)), .16);
      ui = texture(uTexMac, vec2(uv.x, 1. - uv.y)).rgb * smoothstep(-.01, .02, notch + uDive * .4);
    } else {
      ui = app(uv);
      ui *= smoothstep(-.004, .004, rbox((uv - vec2(.5, .0345)) * vec2(1., 2.173), vec2(.143, .042), .042));
    }
    ui *= in_ * uScreen.w;
  }
  if (dot(N, V) < 0.) N = -N;

  float nv = clamp(dot(N, V), .001, 1.);
  vec3 F0 = mix(vec3(glass > 0. ? .014 : .04), base, metal), R = reflect(-V, N), alb = base * (1. - metal);
  if (uMat == 5 && uDive > .995) { o = vec4(ui, 1.); return; }
  float turn = hash(gl_FragCoord.xy) * 6.28;
  float sh = glass > 0. ? .6 : shadowAt(P, normalize(vN), .0032, turn);

  vec3 spec = env(R, rough);
  // Rays that go down meet the ledge or, from the display, the keyboard deck.
  if (uMat == 5 && R.y < 0.) {
    vec3 a = (uMacInv * vec4(P, 1.)).xyz, d = mat3(uMacInv) * R;
    float k = (.86 - a.y) / min(d.y, -.001);
    vec2 h = (a + d * k).xz;
    float in_ = 1. - smoothstep(-.1, .1, rbox(h, vec2(15.2, 10.75), 1.2));
    float keys = 1. - smoothstep(-.1, .1, rbox(h - vec2(0., -3.75), vec2(13.75, 5.25), .4));
    spec = mix(spec, mix(irr(vec3(0, 1, 0)) * .5, vec3(.015), keys), in_);
  }
  float c0, c1;
  vec3 s0 = panelSpec(P, R, rough, uPanel[0], uTexMac, c0);
  vec3 s1 = panelSpec(P, R, rough, uPanel[1], uTexPhone, c1);
  float on0 = max(uPanel[0].col.r, max(uPanel[0].col.g, uPanel[0].col.b)), on1 = max(uPanel[1].col.r, max(uPanel[1].col.g, uPanel[1].col.b));
  if (uMat == 5) { c0 = 0.; s0 *= 0.; }
  if (uMat == 7 || uMat == 8) { c1 = 0.; s1 *= 0.; }
  spec = mix(spec, vec3(.006), c0 * .92) + s0 * min(on0 * 3., 1.4);
  spec = mix(spec, vec3(.006), c1 * .92) + s1 * min(on1 * 1.4, 1.);

  vec3 lit = irr(N) * alb * ao + spec * brdfEnv(F0, rough, nv) * specAO * mix(1., ao, .6);
  lit += alb * ao * (uPanel[0].col * panelGlow(P, N, uPanel[0]) * (uMat == 5 ? 0. : 1.) + uPanel[1].col * panelGlow(P, N, uPanel[1]) * (uMat == 8 ? 0. : 1.));

  vec3 H = normalize(V + uSun);
  float nl = max(dot(N, uSun), 0.), nh = max(dot(N, H), 0.), a2 = pow(max(rough, .12), 4.);
  float D = a2 / (PI * pow(nh * nh * (a2 - 1.) + 1., 2.));
  float vis = .25 / mix(nl * nv + .02, 1., .35 + rough * .3);
  vec3 F = F0 + (1. - F0) * pow(1. - max(dot(H, V), 0.), 5.);
  lit += uSunCol * 2.6 * nl * sh * (alb / PI + F * min(D * vis, 12.)) * mix(1., ao, .4);

  vec3 c = tone(lit);
  if (glass > 0.) c = 1. - (1. - ui) * (1. - c * .36 * (uMat == 5 ? 1. - uDive : 1.));
  o = vec4(c, 1.);
}`;
