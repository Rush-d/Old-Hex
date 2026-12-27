// Spells. Everything here is triggered by a tap and has to read in the first frame: bright core first, ink second, smoke last.
import { THREE, U, ink, part, weld, at, instanced, limb, skull, hand, V3, rnd, clamp, lerp, ease } from './ink.js';
const UX = { ...U, uNoise: U.uNoiseS };
import { pal, HD, SIGIL, runeAtlas } from './magic.js';
export const BL = { transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
export const COL = { blood: [[1.7, .12, .24], [.62, .01, .14]], pyre: [[1.8, .74, .10], [1.0, .16, .05]], storm: [[.50, .62, 1.9], [.26, .12, .95]], void: [[1.05, .42, 1.9], [.30, .04, .62]], pale: [[.60, 1.5, 1.15], [.05, .48, .46]] };
export const LANE = ['blood', 'pyre', 'storm', 'void'];

// ---------- particles: one draw, a ring buffer, all motion in the vertex shader ----------
export class Particles {
  constructor(scene, n) {
    this.n = n; this.i = 0; this.lo = n; this.hi = 0; const g = this.g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    this.A = ['aP', 'aV', 'aC', 'aS'].map(k => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4).fill(k === 'aP' ? -99 : 0), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); return a; }); g.instanceCount = n;
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...BL, uniforms: UX, vertexShader: `
      attribute vec4 aP, aV, aC, aS; uniform float uTime, uScroll; varying vec2 vQ; varying vec4 vC; varying float vT, vS;
      void main(){ float age = uTime - aP.w, L = aV.w; float t = age / max(L, .001); vQ = position.xy; vC = aC; vT = t; vS = fract(aP.x * 7.3 + fract(aP.z) * 3.1 + fract(aP.w) * 9.7);
        if(t < 0. || t >= 1.){ gl_Position = vec4(0., 0., 9., 1.); return; }
        float k = aS.w; vec3 v0 = aV.xyz; float e = k > .01 ? (1. - exp(-k * age)) / k : age; vec3 p = aP.xyz + vec3(0., 0., uScroll) + v0 * e + vec3(0., -.5 * aS.z * age * age, 0.); vec3 v = v0 * exp(-k * age) + vec3(0., -aS.z * age, 0.);
        float ty = aC.w; if(ty > 6.5) p += vec3(sin(uTime * 1.3 + vS * 40.), 0., cos(uTime * 1.1 + vS * 30.)) * .4 * t; if(ty > 3.5 && ty < 4.5 || ty > 2.5 && ty < 3.5) p.y = max(p.y, .05);
        float s = mix(aS.x, aS.y, ty > 1.5 && ty < 2.5 ? sqrt(t) : t); vec4 m = viewMatrix * vec4(p, 1.); if(ty > 1.5 && ty < 2.5) s *= smoothstep(4., 11., -m.z); vec3 vv = mat3(viewMatrix) * v; vec2 q = position.xy;
        if(ty > .5 && ty < 1.5 || ty > 3.5 && ty < 4.5){ vec2 d = vv.xy; float l = length(d); d = l > .01 ? d / l : vec2(0., 1.); float st = ty < 2. ? 1. + min(l * .30, 14.) : 1. + min(l * .16, 5.); m.xy += (d * q.y * st + vec2(d.y, -d.x) * q.x) * s; }
        else { float a = vS * 6.28 + (ty > 2.5 && ty < 3.5 ? age * (vS - .5) * 24. : age * (vS - .5) * 1.6); if(ty > 5.5 && ty < 6.5) a = (vS - .5) * .7; m.xy += mat2(cos(a), sin(a), -sin(a), cos(a)) * q * s; }
        gl_Position = projectionMatrix * m; }`, fragmentShader: HD + `
      uniform sampler2D uNoise; varying vec2 vQ; varying vec4 vC; varying float vT, vS;
      void main(){ float r = length(vQ), ty = vC.w; vec3 c = vC.rgb; float a = 0., o = 0.;
        if(ty < .5){ a = smoothstep(1., 0., r); a *= a; a = a * .8 + smoothstep(.35, .15, r) * 1.5; a *= (1. - vT) * (.7 + .3 * sin(vT * 40. + vS * 30.)); }
        else if(ty < 1.5){ float w = 1. - abs(vQ.x); a = smoothstep(0., 1., w) * smoothstep(1., .2, abs(vQ.y)) * (1. - vT * vT) * 1.6; c = mix(c, vec3(2.), smoothstep(.6, 1., w) * .6); }
        else if(ty < 2.5){ vec4 n = texture2D(uNoise, vQ * .22 + vS + vT * .06); float d = 1. - r + (n.r - .5) * .7 - vT * vT * 1.05; a = smoothstep(.0, .03, d); float lt = smoothstep(.75, .0, d) * .8 + n.g * .3; c = mix(vC.rgb * .75, vC.rgb * 1.7, smoothstep(.60, .63, lt + vQ.y * .3)); a *= smoothstep(1., .92, vT); o = 1.; }
        else if(ty < 3.5){ float d = max(abs(vQ.x) * 1.2 + vQ.y * .5, -vQ.y * .9 + abs(vQ.x) * .3); a = step(d, .62); c = mix(vec3(.01), vC.rgb, step(d, .45) * step(.05, vQ.x + vQ.y * .4 + .2)) * smoothstep(1., .85, vT); o = 1.; a *= step(vT, .97); }
        else if(ty < 4.5){ a = step(length(vQ * vec2(1.25, 1.)), .75 - vQ.y * .2); c = mix(vC.rgb * .22, vC.rgb, step(.12, vQ.x + .2 - r * .3)); o = 1.; }
        else if(ty < 5.5){ float n = texture2D(uNoise, vec2(vQ.x * .2 + vS, vQ.y * .15 - vT * .5 + vS)).r; float b = (1. - r) * smoothstep(-1., .4, -vQ.y + .6); a = smoothstep(.25, .8, b + n * .5 - .15) * (1. - vT); }
        else if(ty < 6.5){ float y = vQ.y * .5 + .5; float n = texture2D(uNoise, vec2(vQ.x * .25 + vS, y * .3 - vT * .55 + vS * 3.)).r; float w = sqrt(max(y, 0.)) * (1. - y) * 2.; float d = w - abs(vQ.x + (n - .5) * .7 * y) - vT * .5 * n; a = smoothstep(0., .07, d); vec3 h = mix(vC.rgb * .4, vC.rgb, smoothstep(.03, .2, d)); c = mix(h, vec3(2., 1.7, 1.2), smoothstep(.25, .55, d)); o = .75; }
        else { a = smoothstep(1., .5, r) * .8 * min(1., vT * 6.) * (1. - vT); o = 1.; }
        gl_FragColor = vec4(c * a, a * o); gl_FragColor.rgb = hd(gl_FragColor.rgb); }` })); this.m.frustumCulled = false; this.m.renderOrder = 6; scene.add(this.m);
  }
  add(x, y, z, vx, vy, vz, life, c, type, s0, s1, grav = 0, drag = 0, delay = 0) { const i = this.i, j = i * 4, A = this.A; A[0].array.set([x, y, z - U.uScroll.value, U.uTime.value + delay], j); A[1].array.set([vx, vy, vz, life], j); A[2].array.set([c[0], c[1], c[2], type], j); A[3].array.set([s0, s1, grav, drag], j); this.lo = Math.min(this.lo, i); this.hi = Math.max(this.hi, i + 1); this.i = (i + 1) % this.n; }
  flush() { if (this.hi <= this.lo) return; for (const a of this.A) { a.clearUpdateRanges(); a.addUpdateRange(this.lo * 4, (this.hi - this.lo) * 4); a.needsUpdate = true; } this.lo = this.n; this.hi = 0; }
}

// ---------- painted cards: one shader per kind, pooled ----------
export const HEAD = HD + 'uniform sampler2D uNoise; uniform float uTime, uT, uS, uQ; uniform vec3 uA, uB; varying vec2 vQ; varying vec3 vW;\nvec4 N(vec2 p){ return texture2D(uNoise, p); }\nfloat hs(float n){ return fract(sin(n * 91.7) * 4375.5); }\n';
const RAMP = 'vec4 ramp(float d, float heat){ vec3 c = mix(uB * .10, uB * 1.25, smoothstep(.040, .055, d)); c = mix(c, uA * 1.05, smoothstep(.15, .165, d) * step(.18, heat)); c = mix(c, uA * 1.6 + .35, smoothstep(.27, .285, d) * step(.42, heat)); c = mix(c, vec3(2.4, 2.2, 1.9), smoothstep(.40, .415, d) * step(.62, heat)); return vec4(c, smoothstep(0., .012, d)); }\n';
export const KIND = {
  cut: 'void main(){ float w = 1. - vQ.x * vQ.x; float g = smoothstep(0., .22, uT); w *= smoothstep(-1.02, -.9, vQ.x) * step(vQ.x, -1. + 2.2 * g) * (1. - smoothstep(.35, 1., uT)); float y = abs(vQ.y) / max(w, .001); if(y > 1.) discard; vec3 c = mix(vec3(2.8, 2.6, 2.4), uA * 1.5, smoothstep(.40, .46, y)); c = mix(c, uB * .12, smoothstep(.76, .82, y)); gl_FragColor = vec4(hd(c * 1.5), 1.); }',
  slash: 'void main(){ float a = atan(vQ.y, vQ.x) / uQ, r = length(vQ); float w = .40 * (1. - a * a); if(abs(a) > 1. || w <= 0.) discard; float x = (.94 - r) / w; float h = mix(-1.25, 1.35, 1. - pow(1. - min(uT * 3.6, 1.), 3.)), tl = mix(-1.9, 1.25, pow(uT, .7)); float n = N(vec2(a * .22 + uS, r * .9)).b, n2 = N(vec2(a * .7 + uS, r * 2.5)).r; float al = smoothstep(h, h - .06, a) * smoothstep(tl, tl + .7, a + n2 * .5 - .25); al *= smoothstep(0., .03, x) * smoothstep(1., .94, x + (n - .5) * .30); float rim = smoothstep(.34, .04, x); vec3 c = mix(uB * 1.1, uA, smoothstep(.62, .58, x + (n - .5) * .25)); c = mix(c, vec3(2.8, 2.5, 2.4), smoothstep(.27, .24, x) * (1. - uT * .7)); gl_FragColor = vec4(c * al, al * .95); gl_FragColor.rgb = hd(gl_FragColor.rgb); }',
  ring: 'void main(){ float r = length(vQ), a = atan(vQ.y, vQ.x); float R = 1. - pow(1. - uT, 3.); float n = N(vec2(a * .955 + uS, r * .4 - uT * .3)).r; float d = R * .93 - r; float al = smoothstep(0., .02, d) * smoothstep(.34 * (1. - uT) + .05, 0., d + (n - .5) * .16); al *= smoothstep(1., .5, uT); vec3 c = mix(uA * .8, uA * .8 + .7, smoothstep(.035, .0, d)); c = mix(c, uB * .3, smoothstep(.08, .22, d)); gl_FragColor = vec4(c * al, al * .5); gl_FragColor.rgb = hd(gl_FragColor.rgb); }',
  disc: 'void main(){ float r = length(vQ), a = atan(vQ.y, vQ.x) / 6.28318; float op = 1. - pow(1. - min(uT * 6., 1.), 3.), cl = 1. - smoothstep(.72, 1., uT); float R0 = .30, x = (r - R0) / (1. - R0) / max(op * cl, .01); if(x < 0. || x > 1.) discard; float sp = a + .42 / (r + .15) - uTime * 1.3 + uS; float s1 = N(vec2(sp, r * .9)).r, s2 = N(vec2(sp * 3., r * 3.2 + uS)).g; float st = s1 * .6 + s2 * .55 - x * .75; vec3 c = mix(uB * 1.1, uA * 1.4, smoothstep(.22, .25, st)); c = mix(c, vec3(2.6, 1.5, 1.2), smoothstep(.45, .48, st)); c = mix(c, vec3(3.6, 3.3, 3.2), smoothstep(.12, .02, x) + smoothstep(.68, .72, st)); float al = smoothstep(.02, .05, st + .12) * cl; gl_FragColor = vec4(hd(c) * al, al * .9); }',
  sigil: SIGIL + 'void main(){ float I = sigil(vQ, abs(uQ), uTime * sign(uQ) * .6, min(1., uT * 3.2), length(fwidth(vQ))); float r = length(vQ), al = 1. - smoothstep(.82, 1., uT); vec3 c = uA * 1.7 * min(I, 1.6) + vec3(1.5, 1.3, 1.1) * max(I - .7, 0.) * 1.6; c += uA * (.16 * exp(-pow(r - .93, 2.) * 300.) + .05 * (1. - r)) * step(r, 1.); gl_FragColor = vec4(hd(c) * al, min(I, 1.) * .5 * al); }',
  glow: 'void main(){ float r = length(vQ), k = (1. - uT); gl_FragColor = vec4(uA * pow(max(1. - r, 0.), 2.2) * k * k * uQ, 0.); }',
  scorch: 'void main(){ float r = length(vQ), a = atan(vQ.y, vQ.x) / 6.28318; float k = floor(a * 11. + uS), f = abs(fract(a * 11. + uS) - .5) * 2.; float len = mix(.45, 1., hs(k + floor(uS * 7.))); float d = max(.34 - r, (1. - f) * .16 * smoothstep(len, 0., r) - .03) ; float al = smoothstep(0., .012, d) * smoothstep(1., .7, uT); vec3 c = mix(uB * .12, uA * 1.3, smoothstep(.045, .06, d) * step(uT, .45)); gl_FragColor = vec4(c * al, al * .85); gl_FragColor.rgb = hd(gl_FragColor.rgb); }',
  star: 'void main(){ vec2 p = abs(vQ); float r = length(vQ); float k = 1. - uT; k *= k; float f = exp(-p.y * 26. / (k + .05)) * exp(-p.x * 3.2) + exp(-p.x * 26. / (k + .05)) * exp(-p.y * 3.2) + exp(-r * 7.) * 1.3; gl_FragColor = vec4((uA + .35) * f * k * 1.9 * smoothstep(1., .6, r), 0.); gl_FragColor.rgb = hd(gl_FragColor.rgb); }',
  curtain: 'void main(){ float y = vQ.y * .5 + .5; vec4 n = N(vec2(vQ.x * .5 + uS, y * .18 - uTime * .35)); float a = pow(n.b, 1.4) * smoothstep(0., .1, y) * pow(1. - y, 1.3) * smoothstep(1., .55, abs(vQ.x)) * sin(min(uT * 1.1, 1.) * 3.1416); gl_FragColor = vec4(uA * a * 1.5, a * .1); gl_FragColor.rgb = hd(gl_FragColor.rgb); }',
};
export const QUAD = new THREE.PlaneGeometry(2, 2), COMMON = 'varying vec2 vQ; varying vec3 vW; void main(){ vQ = uv * 2. - 1.; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }';

// ---------- lightning: jagged ribbons that are redrawn many times a second ----------
export const PAL = Object.fromEntries(Object.entries(COL).map(([k, c]) => [k, pal(c)])); PAL.blood.hot = [3.4, 1.7, 1.5]; PAL.pyre.hot = [3.4, 2.9, 1.8]; PAL.pyre.mid = [1.6, .60, .03]; PAL.pyre.low = [.95, .22, .02];

