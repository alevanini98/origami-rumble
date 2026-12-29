'use strict';
// Effetti: coriandoli, stelline, proiettili, anelli, archi, numeri. Tutto a istanze, per restare leggero sui telefoni.
const FX = {
  init(scene) {
    this.scene = scene; this.obj = new THREE.Group(); scene.add(this.obj); this.M = new THREE.Matrix4(); this.Q = new THREE.Quaternion(); this.E = new THREE.Euler(); this.V = new THREE.Vector3(); this.S = new THREE.Vector3(); this.C = new THREE.Color();
    const inst = (g, n, m) => { const I = new THREE.InstancedMesh(g, m, n); I.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3); I.count = 0; I.frustumCulled = false; this.obj.add(I); return I; };
    const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.Float32BufferAttribute([-.5, 0, -.4, .5, 0, -.4, 0, .18, .6], 3)); cg.computeVertexNormals();
    this.conf = []; this.confI = inst(cg, 420, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
    const star = new Fold(2); star.jit = .02; for (let i = 0; i < 5; i++) { const a = i * TAU / 5, b = a + TAU / 10, c = a - TAU / 10, p = (q, r) => [Math.sin(q) * r, Math.cos(q) * r, 0]; for (const s of [1, -1]) star.at().tri([0, 0, .16 * s], p(a, .4), p(b, .19), '#ffd23f').tri([0, 0, .16 * s], p(c, .19), p(a, .4), '#ffe98a'); }
    this.starI = inst(star.build(false), 90, paperMat({ crease: .2 })); this.stars = [];
    const glue = new Fold(3); glue.at().loft(7, [[0, .2], [.36, .2]], '#ffffff').loft(7, [[.1, .205], [.26, .205]], '#36b7a5').loft(7, [[.36, .12], [.44, .1]], '#e8432e').loft(7, [[.44, .07], [.62, .02]], '#ffd23f'); this.glueI = inst(glue.build(false), 14, paperMat()); this.glues = [];
    const dart = new Fold(5); dart.jit = .12; dart.at().tri([0, 0, .55], [.3, .1, -.35], [0, .1, -.25], '#ffffff').tri([0, 0, .55], [-.3, .1, -.35], [0, .1, -.25], '#eeeeee').tri([0, 0, .55], [0, .1, -.25], [0, -.18, -.35], '#cccccc'); this.dartI = inst(dart.build(false), 90, paperMat());
    const ball = new Fold(6); ball.at().loft(6, [[-.34, 0], [-.12, .3], [.12, .3], [.34, 0]], ['#e4e4e4', '#ffffff', '#f4f4f4']); this.ballI = inst(ball.build(false), 40, paperMat()); this.shots = [];
    // segni a terra
    const pg = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2); this.decals = [];
    for (let i = 0; i < 44; i++) {
      const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { k: { value: 0 }, p: { value: 0 }, c: { value: new THREE.Color() }, a: { value: 1 }, ang: { value: 1 } },
        vertexShader: 'varying vec2 u; void main(){ u=position.xz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
        fragmentShader: `varying vec2 u; uniform float k,p,a,ang; uniform vec3 c;
          void main(){ float r=length(u), f=0.; vec3 q=c; float an=abs(atan(u.x,u.y));
          if(k<.5){ if(r>1.) discard; f=.2+step(r,p)*.24+smoothstep(.93,.95,r)*.6; }
          else if(k<1.5){ float w=.26*(1.-p)+.02; float e=mix(.25,.98,p); f=smoothstep(e-w,e,r)*(1.-smoothstep(e,e+.02,r)); f*=(1.-p*p)*1.1; q=mix(vec3(1.),c,smoothstep(.0,.6,p)); }
          else if(k<2.5){ float sw=(atan(u.x,u.y)+ang)/(2.*ang); if(sw<0.||sw>1.) discard; float hd=p*1.5; float tr=smoothstep(hd-.75,hd,sw)*step(sw,hd); float cw=sin(sw*3.1416); f=tr*smoothstep(1.-.55*cw-.06,1.-.5*cw,r)*(1.-smoothstep(.96,1.,r)); f*=1.-smoothstep(.65,1.,p); q=mix(c,vec3(1.),smoothstep(.72,.95,r)); }
          else if(k<3.5){ float b=max(smoothstep(.86,.9,abs(u.x)),smoothstep(.97,.98,abs(u.y))); f=.18+step((u.y+1.)*.5,p)*.24+b*.5; }
          else if(k<4.5){ if(r>1.||an>ang) discard; f=.2+step(r,p)*.24+max(smoothstep(.93,.95,r),smoothstep(ang-.06,ang-.03,an))*.6; }
          else if(k<5.5){ f=smoothstep(.82,.86,r)*(1.-smoothstep(.94,.98,r)); float g=fract((atan(u.x,u.y)+p)/6.2832*8.); f*=.55+.45*step(g,.6); }
          else { float x=abs(u.x); float z=.5+.22*sin(u.y*16.-p*60.); f=smoothstep(1.,.75,x/ max(z,.01)*.62)*smoothstep(1.,.94,u.y); q=mix(vec3(1.),c,smoothstep(.1,.5,x)); }
          gl_FragColor=vec4(q,clamp(f*a,0.,1.));
          #include <colorspace_fragment>
          }` });
      const o = new THREE.Mesh(pg, m); o.visible = false; o.renderOrder = 3; this.obj.add(o); this.decals.push({ o, u: m.uniforms, live: 0 });
    }
    this.initText();
  },
  // --- numeri e barre vita: quadratini rivolti alla camera
  initText() {
    const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); this.atlas = c; const N = 700; this.cap = N;
    const draw = () => { g.clearRect(0, 0, 512, 512); g.font = '100px "Dela Gothic One", "Arial Black", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; '0123456789!+KO★'.split('').forEach((ch, i) => { const x = (i % 4) * 128 + 64, y = (i / 4 | 0) * 128 + 66; g.lineWidth = 22; g.strokeStyle = '#000'; g.strokeText(ch, x, y); g.fillStyle = '#fff'; g.fillText(ch, x, y); }); this.tex.needsUpdate = true; };
    this.tex = new THREE.CanvasTexture(c); draw(); if (document.fonts) document.fonts.load('100px "Dela Gothic One"').then(draw).catch(() => { });
    const G = new THREE.InstancedBufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute([-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0], 3)); G.setIndex([0, 1, 2, 0, 2, 3]);
    const A = (n, k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(N * k), k); a.setUsage(THREE.DynamicDrawUsage); G.setAttribute(n, a); return a; }; this.tp = A('ip', 3); this.to = A('io', 4); this.tc = A('ic', 4); this.tg = A('ig', 1);
    this.textM = new THREE.Mesh(G, new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { t: { value: this.tex } },
      vertexShader: 'attribute vec3 ip; attribute vec4 io,ic; attribute float ig; varying vec2 v; varying vec4 c; varying float g; void main(){ v=position.xy+.5; c=ic; g=ig; vec4 m=modelViewMatrix*vec4(ip,1.); m.xy+=io.xy+position.xy*io.zw; gl_Position=projectionMatrix*m; }',
      fragmentShader: 'uniform sampler2D t; varying vec2 v; varying vec4 c; varying float g; void main(){ if(g<-.5){ gl_FragColor=c; } else { vec2 q=(vec2(mod(g,4.),3.-floor(g/4.))+v)/4.; vec4 s=texture2D(t,q); if(s.a<.05) discard; gl_FragColor=vec4(mix(vec3(.13,.1,.2),c.rgb,s.r),s.a*c.a); } }' }));
    this.textM.frustumCulled = false; this.textM.renderOrder = 10; this.obj.add(this.textM); this.G = G; this.nums = []; this.tn = 0;
  },
  quad(x, y, z, ox, oy, w, h, c, a, g) { const i = this.tn; if (i >= this.cap) return; this.tn++; this.tp.setXYZ(i, x, y, z); this.to.setXYZW(i, ox, oy, w, h); this.tc.setXYZW(i, c.r, c.g, c.b, a); this.tg.setX(i, g); },
  bar(x, y, z, f, w, c) { this.quad(x, y, z, 0, 0, w + .1, .2, _ink, .85, -1); this.quad(x, y, z, -w * (1 - f) / 2, 0, w * f, .11, c, 1, -1); },
  num(x, y, z, v, kind = '') { if (this.nums.length > 60) this.nums.shift(); this.nums.push({ x: x + rand(-.25, .25), y, z, s: String(v) + (kind === 'crit' ? '!' : ''), t: 0, k: kind, vx: rand(-.7, .7) }); },
  // stelline che si accendono e si spengono attorno a uno shiny
  sparkle(x, y, z, r, h, t) { for (let i = 0; i < 5; i++) { const q = t * .8 + i * .2, k = Math.floor(q), f = q - k, a = i * 2.4 + k * 1.9, s = Math.sin(f * Math.PI) * .46; this.quad(x + Math.sin(a) * r, y + h * (.15 + ((i * .37 + k * .61) % 1) * .95), z + Math.cos(a) * r, 0, 0, s, s, i % 2 ? _spk[0] : _spk[1], 1, 14); } },
  confetti(x, y, z, colors, n = 10, sp = 5, size = .16) {
    for (let i = 0; i < n; i++) { if (this.conf.length >= 420) this.conf.shift(); const a = rand(TAU), v = rand(.3, 1) * sp; this.conf.push({ x, y, z, vx: Math.sin(a) * v, vy: rand(.3, 1) * sp * .9, vz: Math.cos(a) * v, r: rand(TAU), rv: rand(-14, 14), q: rand(TAU), s: size * rand(.6, 1.3), l: rand(.5, 1.1), c: col(pick(colors)) }); }
  },
  decal(k, x, z, sx, sz, color, dur, o = {}) {
    let d = this.decals.find(q => q.live <= 0); if (!d) return null; d.live = d.dur = dur; d.follow = o.follow; d.hold = o.hold; d.o.visible = true; d.o.position.set(x, o.y || .05, z); d.o.scale.set(sx, 1, sz); d.o.rotation.set(o.tilt || 0, o.ry || 0, 0); d.u.k.value = k; d.u.p.value = 0; d.u.c.value.set(color); d.u.a.value = o.a || 1; d.u.ang.value = o.ang || 1; d.spin = o.spin; return d;
  },
  update(dt, cam) {
    const { M, Q, E, V, S } = this; let n = 0;
    for (let i = this.conf.length - 1; i >= 0; i--) { const p = this.conf[i]; p.l -= dt; if (p.l <= 0) { this.conf.splice(i, 1); continue; } const d = Math.exp(-2.6 * dt); p.vx *= d; p.vz *= d; p.vy = p.vy * d - 9 * dt; if (p.vy < -1.6) p.vy = -1.6; p.q += p.rv * .5 * dt; p.r += p.rv * dt; p.x += (p.vx + Math.sin(p.q) * .8) * dt; p.z += p.vz * dt; p.y = Math.max(.04, p.y + p.vy * dt); const s = p.s * Math.min(1, p.l * 4); if (p.y <= .05) p.rv *= .8; M.compose(V.set(p.x, p.y, p.z), Q.setFromEuler(E.set(p.y > .06 ? p.r : 0, p.q, p.y > .06 ? p.r * .7 : 0)), S.set(s, s, s)); this.confI.setMatrixAt(n, M); this.confI.setColorAt(n++, p.c); }
    this.flushI(this.confI, n);
    for (const d of this.decals) if (d.live > 0) { d.live -= dt; if (d.live <= 0) { d.o.visible = false; continue; } d.u.p.value = d.spin ? d.u.p.value + dt * d.spin : 1 - d.live / d.dur; if (d.follow) d.o.position.set(d.follow.x, d.o.position.y, d.follow.z); }
    let a = 0, b = 0; for (const s of this.shots) { const I = s.ball ? this.ballI : this.dartI, i = s.ball ? b++ : a++; if (i >= I.instanceMatrix.count) continue; const k = s.sz || 1; M.compose(V.set(s.x, s.y, s.z), Q.setFromEuler(E.set(s.ball ? s.t * 9 : 0, Math.atan2(s.vx, s.vz), s.ball ? 0 : Math.sin(s.t * 20) * .5, 'YXZ')), S.set(k, k, k)); I.setMatrixAt(i, M); I.setColorAt(i, s.c); }
    this.flushI(this.dartI, Math.min(a, 90)); this.flushI(this.ballI, Math.min(b, 40));
    n = 0; for (const s of this.stars) { if (n >= 90) break; M.compose(V.set(s.x, s.y + .35, s.z), Q.setFromEuler(E.set(0, s.t * 4, 0)), S.set(.8, .8, .8)); this.starI.setMatrixAt(n++, M); } this.flushI(this.starI, n);
    n = 0; for (const s of this.glues) { if (n >= 14) break; M.compose(V.set(s.x, s.y + .15 + Math.sin(s.t * 4) * .06, s.z), Q.setFromEuler(E.set(.2, s.t * 2, 0)), S.set(1, 1, 1)); this.glueI.setMatrixAt(n++, M); } this.flushI(this.glueI, n);
    for (let i = this.nums.length - 1; i >= 0; i--) { const p = this.nums[i]; p.t += dt; const L = p.k === 'crit' || p.k === 'sup' ? .95 : .7; if (p.t > L) { this.nums.splice(i, 1); continue; } const big = { crit: .95, sup: .8, hurt: .72, heal: .66, low: .42 }[p.k] || .58, s = big * outBack(p.t * 7), al = clamp((L - p.t) * 5, 0, 1), y = p.t * 2.6 - p.t * p.t * 2.1, c = _nc[p.k] || _nc['']; for (let j = 0; j < p.s.length; j++) { const g = '0123456789!+KO★'.indexOf(p.s[j]); this.quad(p.x, p.y, p.z, p.vx * p.t + (j - (p.s.length - 1) / 2) * s * .62, y, s, s, c, al, g); } }
    this.G.instanceCount = this.tn; for (const q of [this.tp, this.to, this.tc, this.tg]) q.needsUpdate = true; this.tn = 0;
  },
  flushI(I, n) { I.count = n; I.visible = n > 0; if (n) { I.instanceMatrix.needsUpdate = true; I.instanceColor.needsUpdate = true; } },
  clear() { this.conf.length = this.stars.length = this.glues.length = this.shots.length = this.nums.length = 0; this.decals.forEach(d => { d.live = 0; d.o.visible = false; }); },
};
const _ink = new THREE.Color(.1, .08, .16), _raw = (r, g, b) => new THREE.Color(r, g, b), _spk = [_raw(1, .9, .35), _raw(1, 1, 1)], _nc = { '': _raw(1, 1, 1), crit: _raw(1, .85, .2), sup: _raw(1, .6, .25), low: _raw(.75, .78, .85), hurt: _raw(1, .35, .35), heal: _raw(.5, 1, .6) };
const _hpc = { e: _raw(1, .42, .3), p: _raw(.35, .9, .55), b: _raw(1, .8, .25) };
