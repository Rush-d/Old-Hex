// The ink look: every solid thing in Knell shares this one material. Light falls in rough steps, half-shadow
// is hatched like an etching, and the shade goes to black. Up to four spell lights paint the stone.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
export { THREE, mergeGeometries };

export const U = { // shared by every material
  uTime: { value: 0 }, uBeat: { value: 0 }, uNoise: { value: null }, uNoiseS: { value: null }, uScroll: { value: 0 }, uKey: { value: new THREE.Vector3(0, .55, -1).normalize() }, uKeyC: { value: new THREE.Color(.5, .8, .9) }, uAmb: { value: new THREE.Color(.05, .07, .09) },
  uFogC: { value: new THREE.Color(.05, .12, .14) }, uFogD: { value: .022 }, uDark: { value: 0 },
  uLP: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, 0, 0, 1)) }, uLC: { value: [0, 1, 2, 3].map(() => new THREE.Vector3()) },
};
export const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
export const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, lerp = (a, b, t) => a + (b - a) * t;
export const ease = { out: t => 1 - (1 - clamp(t)) ** 3, out5: t => 1 - (1 - clamp(t)) ** 5, in: t => clamp(t) ** 3, io: t => { t = clamp(t); return t * t * (3 - 2 * t); }, back: t => { t = clamp(t) - 1; return 1 + 2.7 * t * t * t + 1.7 * t * t; } };

export function makeNoise() { // one tiling texture: soft cloud, fine grain, ridges, white noise
  const S = 256, d = new Uint8Array(S * S * 4); let seed = 91; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const lay = n => { const g = new Float32Array(n * n).map(R); return (x, y) => { const fx = x / S * n, fy = y / S * n, i = fx | 0, j = fy | 0; let u = fx - i, v = fy - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const a = (i + 1) % n, b = (j + 1) % n; return lerp(lerp(g[j * n + i], g[j * n + a], u), lerp(g[b * n + i], g[b * n + a], u), v); }; };
  const A = [8, 16, 32, 64, 128].map(lay), B = [32, 64, 128].map(lay), C = [8, 16, 32, 64].map(lay);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const k = (y * S + x) * 4; let a = 0, b = 0, c = 0, w = .5;
    for (const f of A) { a += f(x, y) * w; w *= .5; } w = .57; for (const f of B) { b += f(x, y) * w; w *= .5; } w = .53; for (const f of C) { c += (1 - Math.abs(f(x, y) * 2 - 1)) * w; w *= .5; }
    d[k] = clamp((a - .22) * 1.75) * 255; d[k + 1] = clamp((b - .2) * 1.65) * 255; d[k + 2] = clamp(c * 1.05) ** 2 * 255; d[k + 3] = R() * 255; }
  const t = new THREE.DataTexture(d, S, S); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; U.uNoise.value = t; return t;
}

export function makeSmooth() { // one tiling texture: soft cloud, fine grain, ridges, white noise
  const S = 256, d = new Uint8Array(S * S * 4); let seed = 91; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const lay = n => { const g = new Float32Array(n * n).map(R); return (x, y) => { const fx = x / S * n, fy = y / S * n, i = fx | 0, j = fy | 0; let u = fx - i, v = fy - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const a = (i + 1) % n, b = (j + 1) % n; return lerp(lerp(g[j * n + i], g[j * n + a], u), lerp(g[b * n + i], g[b * n + a], u), v); }; };
  const A = [4, 8, 16].map(lay), B = [8, 16].map(lay), C = [4, 8].map(lay); // broad, smooth shapes only
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const k = (y * S + x) * 4; let a = 0, b = 0, c = 0, w = .5;
    for (const f of A) { a += f(x, y) * w; w *= .5; } w = .57; for (const f of B) { b += f(x, y) * w; w *= .5; } w = .53; for (const f of C) { c += (1 - Math.abs(f(x, y) * 2 - 1)) * w; w *= .5; }
    d[k] = clamp((a - .18) * 1.95) * 255; d[k + 1] = clamp((b - .16) * 1.9) * 255; d[k + 2] = clamp(c * 1.05) ** 2 * 255; d[k + 3] = R() * 255; }
  const t = new THREE.DataTexture(d, S, S); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; U.uNoiseS.value = t; return t;
}


export const DIS = 'vec3 dis(vec3 x){ vec3 k = max(x, 0.) * 1.15; k = clamp((k * (2.51 * k + .03)) / (k * (2.43 * k + .59) + .14), 0., 1.); float l = dot(k, vec3(.3, .55, .15)); k = mix(vec3(l) * vec3(.93, 1., 1.03), k, .72 + .45 * smoothstep(.1, .6, l)); k = mix(k, k * k * (3. - 2. * k), .30); return pow(k, vec3(.47)) + max(x - 1.2, 0.) * .45; }\n';
const VS = `
attribute vec3 color; attribute float aW;
#ifdef USE_INSTANCING
attribute vec4 iA;
#endif
#ifdef REST
attribute vec3 aO;
#endif
uniform float uTime, uBeat, uSway; varying vec3 vW, vN, vC, vO; varying vec4 vI;
void main(){
  vec3 p = position; vC = color; vO = position; vI = vec4(0.);
  #ifdef REST
  vO = aO;
  #endif
  #ifdef USE_INSTANCING
  vI = iA;
  #endif
  float s = vI.x * 17.; // cloth: heavier swing towards the hem, a slow roll plus quick flutter
  p.x += (sin(uTime * 1.1 + p.y * .9 + s) * .6 + sin(uTime * 2.7 + p.y * 2.3 + p.z * 1.7 + s) * .22) * aW * uSway;
  p.z += (sin(uTime * .9 + p.y * .7 + s + 2.) * .5 + sin(uTime * 3.1 + p.x * 2.1 + s) * .2) * aW * uSway;
  vec4 w = vec4(p, 1.); vec3 n = normal;
  #ifdef USE_INSTANCING
  w = instanceMatrix * w; n = mat3(instanceMatrix) * n;
  #endif
  w = modelMatrix * w; vW = w.xyz; vN = normalize(mat3(modelMatrix) * n); gl_Position = projectionMatrix * viewMatrix * w; }`;
const FS = DIS + `
uniform float uTime, uBeat, uFogD, uDark, uRim, uGlow, uDis, uFill; uniform vec3 uKey, uKeyC, uAmb, uFogC, uCol, uEdge; uniform sampler2D uNoise; uniform vec4 uLP[4]; uniform vec3 uLC[4];
varying vec3 vW, vN, vC, vO; varying vec4 vI;
void main(){
  vec3 N = normalize(vN); if(!gl_FrontFacing) N = -N; vec3 V = cameraPosition - vW; float D = length(V); V /= D;
  vec3 an = abs(N); vec2 uv = an.y > .62 ? vW.xz : an.x > an.z ? vW.zy : vW.xy;
  #ifdef MOVES
  uv = an.y > .62 ? vO.xz : an.x > an.z ? vO.zy : vO.xy; uv += vI.x * 3.;
  #endif
  vec4 n1 = texture2D(uNoise, uv * .045), n2 = texture2D(uNoise, uv * .21);
  #ifdef CUT
  if(vI.w > .5){ float h = floor(vI.w * .1), a = vI.w - h * 10. - 5.; float cp = dot(vec2(vO.z, vO.y - 1.25), vec2(-sin(a), cos(a))); if(h < 1.5 ? cp < 0. : cp > 0.) discard; if(abs(cp) < .05) { gl_FragColor = vec4(uEdge * 1.6 + .5, 1.); return; } }
  #endif
  float dsv = max(uDis, vI.y); float cut = n2.r * .7 + n1.g * .3;
  if(dsv > 0. && cut < dsv * 1.15) discard;
  vec3 alb = uCol * vC * (.70 + .6 * n1.r) * (.86 + .28 * n2.g); vec3 em = vec3(0.); float gloss = 0.;
  #ifdef STONE
  { vec2 b = uv * vec2(.42, .8); float row = floor(b.y); b.x += .5 * mod(row, 2.); vec2 f = fract(b); vec2 id = vec2(floor(b.x), row); float h = fract(sin(dot(id, vec2(12.98, 78.2))) * 43758.5);
    float e = min(min(f.x, 1. - f.x) * 2.2, min(f.y, 1. - f.y)); float j = smoothstep(.02, .085 + n2.r * .05, e); alb *= (.72 + .5 * h) * mix(.22, 1., j); N = normalize(N + (vec3(h, n2.g, n2.b) - .5) * .5 * (1. - an));
    alb = mix(alb, alb * vec3(.5, .75, .5), smoothstep(.55, .8, n1.b) * .6); }
  #endif
  #ifdef FLOOR
  { vec2 b = vW.xz * vec2(.34, .30); b.x += .5 * mod(floor(b.y), 2.); vec2 f = fract(b), id = floor(b); float h = fract(sin(dot(id, vec2(12.98, 78.2))) * 43758.5);
    float e = min(min(f.x, 1. - f.x), min(f.y, 1. - f.y)); float j = smoothstep(.008, .03 + n2.r * .025, e); alb *= (.7 + .55 * h) * mix(.15, 1., j); float cr = smoothstep(.93, .99, n2.b) ; alb *= 1. - cr * .7;
    gloss = smoothstep(.38, .7, n1.r) * j; N = normalize(N + (vec3(n2.g, .5, n2.b) - .5) * vec3(.22, 0., .22) * (1. - gloss * .8)); }
  #endif
  #ifdef SOFT
  N = normalize(N + (vec3(n2.r, n2.g, n2.b) - .5) * SOFT);
  #endif
  // the window behind everything is the key light: it rims shapes and rakes the floor
  float k = max(dot(N, uKey), 0.); float ndv = max(dot(N, V), 0.); vec3 lit = uKeyC * k * .8 + uKeyC * uFill * max(dot(N, normalize(vec3(.35, .55, .75))), 0.);
  vec3 fresh = vec3(0.); vec3 sp = vec3(0.); vec3 Rv = reflect(-V, N);
  for(int i = 0; i < 4; i++){ vec3 L = uLP[i].xyz - vW; float d = length(L); L /= d + 1e-3; float a = 1. / (1. + pow(d / uLP[i].w, 2.) * 3.); a *= smoothstep(uLP[i].w * 4.5, 0., d); 
    #ifndef MOVES
    a *= mix(.62, .16, smoothstep(-2., -4.6, vW.z));
    #else
    a *= .24 + .5 * pow(1. - ndv, 2.);
    #endif
    fresh += uLC[i] * a * (max(dot(N, L), 0.) * .8 + .2);
    #ifdef FLOOR
    sp += uLC[i] * a * pow(max(dot(Rv, L), 0.), 14.) * gloss * 2.2;
    #endif
  }
  float l = dot(lit + uAmb + fresh, vec3(.35, .5, .15)); float st = floor(l * 3.6 + .5 + (n2.a - .5) * .22 + (n2.g - .5) * .38) / 3.6; float q = l > .001 ? mix(1., max(st, 0.) / l, .62) : 1.; q = clamp(q, .25, 2.);
  vec3 c = alb * (lit + uAmb + fresh) * q;
  // etching: crossed strokes in half shadow only
  float hs = smoothstep(.02, .10, l) * (1. - smoothstep(.22, .5, l)); vec2 h2 = gl_FragCoord.xy; float ha = step(.62, fract((h2.x + h2.y * .8 + n2.r * 14.) * .115)); float hb = step(.72, fract((h2.x - h2.y * .9 + n2.g * 14.) * .115)) * (1. - smoothstep(.08, .2, l)); 
  #ifdef MOVES
  c *= 1. - hs * max(ha, hb) * .12;
  float back = 0.;
  #else
  float back = smoothstep(-2.6, -4.6, vW.z); 
  #ifndef FLOOR
  c *= 1. - hs * max(ha * .42, hb * .5) * (1. - back);
  #endif

  #endif

  float r = pow(1. - ndv, 3.); c += uKeyC * r * smoothstep(-.35, .55, dot(N, uKey) + N.y * .3) * uRim * (.6 + .4 * n2.g); c += fresh * r * uRim * .5 * vC;
  #ifdef FLOOR
  c += uKeyC * pow(max(dot(normalize(Rv * vec3(1., 1., 1.) + vec3(0., 0., 0.)), normalize(vec3(uKey.x, .23, -1.))), 0.), 20.) * gloss * (.5 + uBeat * .15); c += sp;
  #endif
  c += uEdge * uGlow * alb * 6.;
  if(dsv > 0.){ float ed = smoothstep(dsv * 1.15 + .10, dsv * 1.15, cut); c = mix(c, uEdge * 5., ed); }
  c += uEdge * vI.z * (.35 + r * 2.);
  float f = 1. - exp(-pow(D * uFogD, 1.5)); f = clamp(f + (1. - smoothstep(-.2, 3.4, vW.y)) * (1. - exp(-D * uFogD * .55)) * .55 * (.55 + .8 * n1.r), 0., 1.);
  #ifdef NOFOG
  f = 0.;
  #endif
  c *= 1. - uDark * .82; c = mix(c, uFogC * (1. - uDark * .8) , f);
  #ifdef HITW
  c = mix(c, vec3(2.0, 1.85, 1.7) * (.25 + ndv), clamp(vI.z - 1., 0., 1.) * .8);
  #endif
  #ifdef MOVES
  if(vI.w < -.5) c += (vI.w < -1.5 ? vec3(1.5, .06, .05) : vec3(1.35, .85, .16)) * (smoothstep(.35, .85, 1. - ndv) * 1.1 + .10); // about to strike
  #endif
  { float g = dot(c, vec3(.3, .55, .15)); vec3 q = mix(vec3(g), c, .55); q = mix(q, uFogC * 1.1 + .006, .42) * .50; c = mix(c, q, back); } // the room steps back
  gl_FragColor = vec4(dis(c), 1.); }`;
export function ink(col, o = {}) {
  const defines = {}; for (const k of ['STONE', 'FLOOR', 'MOVES', 'NOFOG', 'CUT', 'REST', 'HITW']) if (o[k]) defines[k] = 1; if (o.SOFT) defines.SOFT = o.SOFT.toFixed(2);
  return new THREE.ShaderMaterial({ defines, vertexShader: VS, fragmentShader: FS, side: o.side ?? THREE.FrontSide,
    uniforms: { ...U, uCol: { value: new THREE.Color(...col) }, uRim: { value: o.rim ?? .7 }, uSway: { value: o.sway ?? 0 }, uGlow: { value: 0 }, uFill: { value: o.fill ?? 0 }, uDis: { value: 0 }, uEdge: { value: new THREE.Color(...(o.edge || [1, .3, .1])) }, ...(o.key ? { uKeyC: { value: new THREE.Color(...o.key) } } : {}) } });
}

// ---------- building shapes: a part = geometry + placement + tint + cloth weight ----------
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Eu = new THREE.Euler();
export const at = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
export function part(g, m, tint = 1, w = 0) {
  g = g.index ? g.toNonIndexed() : g.clone(); for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); if (m) g.applyMatrix4(m);
  const n = g.attributes.position.count, c = new Float32Array(n * 3), a = new Float32Array(n), P = g.attributes.position, t = Array.isArray(tint) ? tint : [tint, tint, tint];
  for (let i = 0; i < n; i++) { c.set(t, i * 3); a[i] = typeof w === 'function' ? w(P.getX(i), P.getY(i), P.getZ(i)) : w; }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('aW', new THREE.BufferAttribute(a, 1)); return g;
}
export const weld = a => mergeGeometries(a);
export function instanced(geo, mat, n) { const g = geo.clone(), a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); for (let i = 0; i < n; i++) a.setX(i, Math.random()); g.setAttribute('iA', a); const m = new THREE.InstancedMesh(g, mat, n); m.frustumCulled = false; m.iA = a; return m; }
export const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
export function limb(pts, r0, r1, seg = 10, rad = 6) { // tapering bone or branch along a curve
  const c = new THREE.CatmullRomCurve3(pts.map(p => V3(...p))), g = new THREE.TubeGeometry(c, seg, 1, rad, false), P = g.attributes.position, v = V3(0, 0, 0), o = V3(0, 0, 0);
  for (let i = 0; i <= seg; i++) { c.getPointAt(i / seg, o); const t = i / seg, r = lerp(r0, r1, t) * (1 + .18 * Math.sin(t * 19)); for (let j = 0; j <= rad; j++) { const k = i * (rad + 1) + j; v.fromBufferAttribute(P, k).sub(o).multiplyScalar(r).add(o); P.setXYZ(k, v.x, v.y, v.z); } }
  g.computeVertexNormals(); return g;
}
export function robe(H, r0, r1, folds = 9, seg = 40, tatter = .5, open = 0) { // hanging cloth with deep folds and a torn hem
  const rows = 14, g = new THREE.CylinderGeometry(1, 1, 1, seg, rows, true, open / 2, Math.PI * 2 - open), P = g.attributes.position;
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i) + .5, z = P.getZ(i), a = Math.atan2(x, z), d = 1 - y; const r = lerp(r0, r1, Math.pow(d, .8)) * (1 + Math.sin(a * folds + Math.sin(a * 3) * 1.3) * .13 * d + Math.sin(a * folds * 2.3 + 1) * .05 * d);
    const hem = d > .9 ? (Math.sin(a * folds * 1.7) * .5 + Math.sin(a * folds * 3.1 + 2) * .5) * tatter : 0; P.setXYZ(i, Math.sin(a) * r, y * H + hem, Math.cos(a) * r); }
  g.computeVertexNormals(); return g;
}
export function skull(s = 1, long = 0) { // bone face looking down +z; long > 0 stretches it into a beast's
  const a = [], cr = new THREE.SphereGeometry(1, 18, 14), P = cr.attributes.position;
  for (let i = 0; i < P.count; i++) { let x = P.getX(i), y = P.getY(i), z = P.getZ(i); if (z > 0) { x *= 1 - .22 * z * (y < .1 ? 1 : .4); if (y < -.1) z += long * -y * 1.2; } if (y < -.35) { y = -.35 + (y + .35) * .8; x *= .8; } if (y > -.05 && y < .3 && z > .5 && Math.abs(x) > .15) z += .09; P.setXYZ(i, x * .84, y * 1.02, z); }
  cr.computeVertexNormals(); a.push(part(cr, null, 1));
  a.push(part(new THREE.BoxGeometry(.8, .34, .72), at(0, -.92 - long * .15, .42 + long * .8, .15), .8));
  for (const q of [-1, 1]) { a.push(part(new THREE.SphereGeometry(.27, 10, 8), at(q * .34, .02, .8, 0, 0, q * .3, 1, 1.12, .55), .015)); a.push(part(new THREE.SphereGeometry(.3, 8, 6), at(q * .56, -.33, .55, 0, 0, 0, .8, .4, .9), .9)); }
  a.push(part(new THREE.ConeGeometry(.13, .3, 3), at(0, -.36, .93 + long * .35, .2, 0, 0), .015));
  for (let i = -3; i <= 3; i++) { a.push(part(new THREE.BoxGeometry(.085, .2, .06), at(i * .105, -.72 - long * .1, .82 + long * .95 - Math.abs(i) * .03), 1.15)); }
  const g = weld(a); g.scale(s, s, s); return g;
}
export function hand(s = 1, curl = .3, spread = 1) { // long bony hand, fingers along -y, palm to +z
  const a = [part(new THREE.SphereGeometry(.24, 9, 7), at(0, -.04, 0, 0, 0, 0, 1.1, .8, .8), .8), part(new THREE.SphereGeometry(.34, 9, 7), at(0, -.36, -.05, 0, 0, 0, 1, 1.05, .22), .16)]; // wrist, and the dark gap between bare bones
  for (let f = 0; f < 5; f++) { const th = f === 4, x = th ? .42 : (f - 1.5) * .24, L = th ? .8 : [1.25, 1.5, 1.42, 1.1][f], q = (th ? .75 : (f - 1.5) * .22) * spread, c = curl;
    const p = [[x, th ? -.25 : -.65, 0]]; a.push(part(limb([[x * .35, 0, 0], [x * .8, -.32, .05], [x, p[0][1], 0]], .085, .115, 7, 6), null, .9)); a.push(part(new THREE.SphereGeometry(.10, 7, 6), at(x, p[0][1], 0, 0, 0, 0, 1, .9, 1.1), 1)); let ang = 0, px = x, py = p[0][1], pz = 0; for (let k = 0; k < 3; k++) { ang += c * (.5 + k * .45); const l = L * [.42, .33, .29][k]; px += Math.sin(q) * l * Math.cos(ang); py -= Math.cos(q) * l * Math.cos(ang); pz += Math.sin(ang) * l; p.push([px, py, pz]); a.push(part(new THREE.SphereGeometry(.084 - k * .025, 7, 6), at(px, py, pz), 1)); }
    a.push(part(limb(p, .078, .016, 14, 6), null, 1)); }
  const g = weld(a); g.scale(s, s, s); return g;
}
export function antler(side, s = 1, rough = 0) { const a = [], j = n => rnd(-n, n) * rough;
  a.push(part(limb([[0, 0, 0], [side * .7, .8, -.2], [side * 1.5, 1.7, -.1], [side * 1.7, 2.9, .3], [side * 1.3, 3.9 + j(.4), .5]], .16, .03, 14, 6), null, 1));
  for (const [x, y, z, dx, dy, dz] of [[.6, .7, -.2, .3, .9, .8], [1.3, 1.45, -.1, 1.2, .5, .3], [1.6, 2.2, .1, 1.0, .9, .2], [1.68, 2.9, .3, -.5, 1.0, .5]]) a.push(part(limb([[side * x, y, z], [side * (x + dx * .5), y + dy * .35, z + dz * .5], [side * (x + dx), y + dy, z + dz]], .1, .015, 7, 5), null, 1));
  const g = weld(a); g.scale(s, s, s); return g; }
