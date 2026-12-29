'use strict';
// "Fold" costruisce solidi di carta: facce piatte, colori per faccia, pieghe chiare sugli spigoli.
const B = { root: 0, body: 1, head: 2, jaw: 3, earL: 4, earR: 5, tail: 6, tail2: 7, legFL: 8, legFR: 9, legBL: 10, legBR: 11, armL: 12, armR: 13, wingL: 14, wingR: 15 };
const BN = 16;
const PARENT = [-1, 0, 1, 2, 2, 2, 1, 6, 0, 0, 0, 0, 1, 1, 1, 1];
const SHARED = { uFocus: { value: new THREE.Vector3() }, uPop: { value: new THREE.Vector2(12, 18) }, uTime: { value: 0 } };
const _cc = new Map();
const col = h => { let c = _cc.get(h); if (!c) _cc.set(h, c = new THREE.Color(h)); return c; };

class Fold {
  constructor(seed = 7) { this.p = []; this.c = []; this.b = []; this.e = []; this.bone = 0; this.rnd = seeded(seed); this.m = new THREE.Matrix4(); this.v = new THREE.Vector3(); this.jit = .09; }
  on(b) { this.bone = b; return this; }
  at(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) {
    this.m.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(s, s, s)); return this;
  }
  // h0..h2 = 1 nasconde la piega opposta a quel vertice
  tri(a, b, c, color, h0 = 0, h1 = 0, h2 = 0) {
    const k = 1 - this.jit + this.rnd() * this.jit * 1.5, C = col(color);
    [a, b, c].forEach((q, i) => {
      this.v.set(q[0], q[1], q[2]).applyMatrix4(this.m); this.p.push(this.v.x, this.v.y, this.v.z);
      this.c.push(C.r * k, C.g * k, C.b * k); this.b.push(this.bone);
      this.e.push(h0 || i === 0 ? 1 : 0, h1 || i === 1 ? 1 : 0, h2 || i === 2 ? 1 : 0);
    });
    return this;
  }
  quad(a, b, c, d, color) { return this.tri(a, b, c, color, 0, 1, 0).tri(a, c, d, color, 0, 0, 1); }
  plate(pts, color, hide = 0) {
    for (let i = 1; i < pts.length - 1; i++) this.tri(pts[0], pts[i], pts[i + 1], color, hide, hide || i < pts.length - 2 ? 1 : 0, hide || i > 1 ? 1 : 0);
    return this;
  }
  // anelli lungo Y locale: [y, raggioX, raggioZ, spostX, spostZ]
  loft(n, rings, color, o = {}) {
    const ph = o.ph === undefined ? Math.PI / n : o.ph, k = 1 / Math.cos(Math.PI / n);
    const R = rings.map(([y, rx, rz = rx, ox = 0, oz = 0]) => Array.from({ length: n }, (_, i) => {
      const a = ph + i / n * TAU; return [ox + Math.sin(a) * rx * k, y, oz + Math.cos(a) * rz * k];
    }));
    const C = (s, i) => typeof color === 'function' ? color(s, i) : Array.isArray(color) ? color[Math.min(s, color.length - 1)] : color;
    for (let s = 0; s < R.length - 1; s++) for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, a = R[s][i], b = R[s][j], c = R[s + 1][j], d = R[s + 1][i], cc = C(s, i);
      if (rings[s][1] === 0) this.tri(a, c, d, cc); else if (rings[s + 1][1] === 0) this.tri(a, b, c, cc); else this.quad(a, b, c, d, cc);
    }
    const cap = (r, q, s) => { if (r[1] > 0) { const m = [r[3] || 0, r[0], r[4] || 0]; for (let i = 0; i < n; i++) this.tri(m, q[i], q[(i + 1) % n], C(s, 0), 0, 1, 1); } };
    cap(rings[0], R[0], 0); cap(rings[rings.length - 1], R[R.length - 1], R.length - 2);
    return this;
  }
  // corpo lungo Z: [z, mezza larghezza, mezza altezza, spostY]
  long(y, rings, color, n = 6, x = 0) {
    this.at(x, y, 0, Math.PI / 2);
    return this.loft(n, rings.map(([z, w, h, oy = 0]) => [z, w, h, 0, -oy]), color);
  }
  leg(b, x, z, h, r, c, foot) {
    this.on(b).at(x, 0, z).loft(4, [[h * .3, r * .85], [h, r * 1.1]], c);
    return this.loft(4, [[0, r * 1.1, r * 1.3, 0, r * .2], [h * .3, r * .85]], foot || c);
  }
  legs(x, zf, zb, h, r, c, foot) {
    return this.leg(B.legFL, x, zf, h, r, c, foot).leg(B.legFR, -x, zf, h, r, c, foot).leg(B.legBL, x, zb, h, r, c, foot).leg(B.legBR, -x, zb, h, r, c, foot);
  }
  eyes(x, y, z, r, yaw = .5, b = B.head, white = '#fffaf0', pitch = 0) {
    for (const s of [1, -1]) {
      this.on(b).at(s * x, y, z, pitch, s * yaw, 0);
      const hex = (q, zz, dx = 0, dy = 0, n = 6) => Array.from({ length: n }, (_, i) => [dx + Math.sin(i / n * TAU) * q, dy + Math.cos(i / n * TAU) * q * 1.2, zz]);
      if (white) this.plate(hex(r * 1.45, 0), white, 1);
      this.plate(hex(r, .012), '#1c1a28', 1); this.plate(hex(r * .38, .024, -r * .3 * s + r * .1, r * .45, 5), '#ffffff', 1);
    }
    return this;
  }
  both(f) { f(1, 'L'); f(-1, 'R'); return this; }
  build(skinned) {
    const g = new THREE.BufferGeometry(), A = (n, a, k) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k));
    A('position', this.p, 3); A('color', this.c, 3); A('bary', this.e, 3);
    if (skinned) {
      const n = this.b.length, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
      for (let i = 0; i < n; i++) { si[i * 4] = this.b[i]; sw[i * 4] = 1; }
      g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
    }
    g.computeVertexNormals(); return g;
  }
}

// ---- Materiali: Lambert con pieghe, grana, lampo di colpo, e comparsa "pop-up" per gli arredi.
const POP_GLSL = `
  vec3 io = instanceMatrix[3].xyz; float hs = fract(sin(dot(io.xz, vec2(12.98,78.2)))*43758.5);
  float pd = distance(io.xz, uFocus.xz) + hs*2.5; float pp = 1.0 - smoothstep(uPop.x, uPop.y, pd);
  float pq = pp + sin(pp*3.14159)*0.22*pp; float an = -(1.0-pq)*1.52;
  float ca = cos(an), sa = sin(an); transformed.yz = mat2(ca, sa, -sa, ca) * transformed.yz; transformed.y += 0.03*(1.0-pp);`;
const SWAY_GLSL = `
  vec3 gp = instanceMatrix[3].xyz; vec2 gd = gp.xz - uFocus.xz; float gl = length(gd);
  float push = (1.0 - smoothstep(0.4, 1.7, gl)) * transformed.y; vec3 gw = vec3(sin(uTime*1.7+gp.x*.6+gp.z*.4)*.13*transformed.y,0.,0.);
  gw.xz += gd/(gl+.01)*push*.9; gw.y -= push*.35; transformed += transpose(mat3(instanceMatrix))*gw;`;
function paperMat({ pop = 0, sway = 0, crease = .3, basic = 0 } = {}) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide });
  m.u = { uFlash: { value: 0 }, uFlashC: { value: new THREE.Color('#ffffff') }, uGold: { value: 0 }, uCrease: { value: crease } };
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, m.u, SHARED);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 bary; varying vec3 vBary; varying vec3 vPp; uniform vec3 uFocus; uniform vec2 uPop; uniform float uTime;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvBary=bary; vPp=position;' + (pop ? POP_GLSL : '') + (sway ? SWAY_GLSL : ''));
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vBary; varying vec3 vPp; uniform float uFlash,uGold,uCrease,uTime; uniform vec3 uFlashC;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        if(uGold>0.){ float lum=dot(diffuseColor.rgb,vec3(.3,.6,.1)); vec3 gg=mix(vec3(.55,.22,.02),vec3(1.,.82,.3),smoothstep(.0,.6,lum)); gg+=pow(max(0.,sin(vPp.x*3.+vPp.y*4.-uTime*3.)),12.)*.5; diffuseColor.rgb=mix(diffuseColor.rgb,gg,uGold); }
        vec3 bd=fwidth(vBary)+1e-5; vec3 ba=smoothstep(vec3(0.),bd*1.5,vBary); float be=min(min(ba.x,ba.y),ba.z);
        float gr=fract(sin(dot(floor(vPp.xy*46.)+floor(vPp.z*46.),vec2(12.9898,78.233)))*43758.5453);
        diffuseColor.rgb*=.965+.07*gr; diffuseColor.rgb=mix(mix(diffuseColor.rgb,vec3(1.),uCrease),diffuseColor.rgb,be);`)
      .replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.rgb=mix(gl_FragColor.rgb,uFlashC,uFlash);');
  };
  m.customProgramCacheKey = () => 'paper' + pop + sway;
  return m;
}
function popDepthMat() {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, SHARED); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 uFocus; uniform vec2 uPop;').replace('#include <begin_vertex>', '#include <begin_vertex>' + POP_GLSL); };
  m.customProgramCacheKey = () => 'popdepth'; return m;
}
