'use strict';
// Grafica, scena dei menu e ciclo principale.
const GFX = {
  zoom: 1, mode: 'none', show: [], albumId: '',
  init() {
    const r = this.r = new THREE.WebGLRenderer({ canvas: $('gl'), antialias: true, powerPreference: 'high-performance' }); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; this.prs = [Math.min(devicePixelRatio, 2), 1.5, 1.25, 1, .8].filter((v, i, a) => i === 0 || v < a[0]); this.q = 0;
    this.cam = new THREE.PerspectiveCamera(36, 1, 1, 90); const mk = (ext, size) => { const s = new THREE.Scene(), h = new THREE.HemisphereLight('#fff', '#888', 1.5), d = new THREE.DirectionalLight('#fff', 2.05); d.castShadow = true; d.shadow.mapSize.set(size, size); const c = d.shadow.camera; c.left = c.bottom = -ext; c.right = c.top = ext; c.near = 1; c.far = 60; d.shadow.bias = -.0012; d.shadow.normalBias = .03; s.add(h, d, d.target); s.userData = { h, d }; return s; };
    this.play = mk(17, 1536); this.play.fog = new THREE.Fog('#fff', 24, 50); this.play.background = new THREE.Color('#fff'); FX.init(this.play);
    this.menu = mk(9, 1024); this.menu.background = new THREE.Color('#e8432e'); this.mcam = new THREE.PerspectiveCamera(30, 1, .5, 80); this.pin = paperMat(); 
    const F = new Fold(3); F.jit = .03; for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, b = (i + 1) / 24 * TAU; if (i % 2) F.at(0, 0, 0).tri([0, 0, 0], [Math.sin(a) * 40, Math.cos(a) * 40, 0], [Math.sin(b) * 40, Math.cos(b) * 40, 0], '#f2563c', 0, 1, 1); } this.rays = new THREE.Mesh(F.build(false), new THREE.MeshBasicMaterial({ color: '#f0593f', side: THREE.DoubleSide })); this.rays.position.set(0, 2, -14); this.menu.add(this.rays);
    const D = new Fold(5); D.jit = .03; D.at().loft(18, [[-.5, 3.7], [0, 4]], '#b8301f').loft(18, [[0, 4], [.001, .01]], '#fff0d2'); this.disc = new THREE.Mesh(D.build(false), paperMat({ crease: .12 })); this.disc.receiveShadow = true; this.menu.add(this.disc); const u = this.menu.userData; u.d.position.set(-5, 10, 8); u.h.color.set('#fff2e4'); u.h.groundColor.set('#c98a80');
    addEventListener('resize', () => this.size()); this.size();
  },
  size() { const w = innerWidth, h = innerHeight, a = w / h; this.r.setPixelRatio(this.prs[this.q]); this.r.setSize(w, h, false); this.cam.aspect = this.mcam.aspect = a; this.zoom = a >= 1.35 ? (h < 480 ? 1 : 1.1) : 1.1 + (1.35 - a) * .58; const f = this.play.fog; f.near = 22 * this.zoom; f.far = 44 * this.zoom; SHARED.uPop.value.set(a < 1 ? 9.5 : 12.5, a < 1 ? 14 : 18); this.cam.updateProjectionMatrix(); this.mcam.updateProjectionMatrix(); },
  theme(W) { const p = this.play; p.background.set(W.bg); p.fog.color.set(W.bg); p.userData.d.color.set(W.sun); p.userData.h.color.set(W.sky); p.userData.h.groundColor.set(W.low); },
  follow(x, z) { const s = 34 / 1536 * 8; x = Math.round(x / s) * s; z = Math.round(z / s) * s; const d = this.play.userData.d; d.position.set(x - 9, 20, z + 8); d.target.position.set(x, 0, z); },
  clearShow() { this.show.forEach(s => s.rig.free()); this.show = []; this.albumId = ''; },
  put(sp, x, z, f, s = 1, g = 0, o = {}) { const rig = new Rig(sp, g); rig.obj.position.set(x, 0, z); rig.obj.rotation.y = f; rig.obj.scale.setScalar(s); this.menu.add(rig.obj); const e = { rig, x, z, f, next: rand(1, 4), a: null, ...o }; this.show.push(e); return e; },
  hide() { this.clearShow(); this.mode = 'none'; },
  showTitle() { this.clearShow(); this.mode = 'title'; [['gorillavagna', -2.55, -1.5, .35, 1.15], ['giraffulmine', 2.35, -1.6, -.3, 1.15], ['cavolpe', -.95, 1.15, .2, 1.15], ['riccendino', .95, 1.3, -.2, 1.15], ['polpalazzo', 0, -1.7, 0, 1.2], ['axolotto', -2.6, 1.0, .5, 1.05], ['lampadillo', 2.6, .95, -.5, 1.05], ['lattugufo', -1.5, -.2, .2, .9], ['granchiostro', 0, 2.45, 0, .85]].forEach(a => this.put(...a)); },
  showAlbum(m) { this.clearShow(); this.mode = 'album'; const S = SPECIES[m.sp], h = creatureGeo(m.sp).h; this.put(m.sp, 0, 0, .35, S.boss ? 1.35 : Math.min(1.9, 2.3 / h), m.g).rig.squash(5); AU.play('fold'); },
  showResult(R) { this.clearShow(); this.mode = 'result'; teamMons().forEach((m, i) => this.put(m.sp, [0, -2, 2][i], [.6, -.4, -.4][i], [0, .3, -.3][i], 1.1, m.g, { cheer: R.won || R.rec, sad: !(R.won || R.rec) })); },
  cheer() { const e = this.show[0]; if (e) { e.cheerT = 1.2; e.rig.squash(5); } AU.play('sheet'); },
  // miniature delle creature, disegnate una sola volta
  shot(sp, g) {
    const N = SPECIES[sp].boss ? 384 : 192, r = this.r; if (!this.ts) { const s = this.ts = new THREE.Scene(); const h = new THREE.HemisphereLight('#fff', '#b0a0b0', 2.2), d = new THREE.DirectionalLight('#fff3dc', 2.6); d.position.set(-3, 5, 5); s.add(h, d); this.trs = {}; this.tc = new THREE.PerspectiveCamera(24, 1, .1, 50); }
    this.tr = this.trs[N] || (this.trs[N] = new THREE.WebGLRenderTarget(N, N, { samples: 4 })); const rig = new Rig(sp, g); rig.mat.u.uShine.value = 0; rig.t = 1; for (let i = 0; i < 20; i++) rig.update(.05, {}); rig.obj.rotation.y = .5; this.ts.add(rig.obj); const b = creatureGeo(sp).g.boundingBox, up = rig.plan === 'fly' ? .34 : 0, w = Math.max(b.max.y, (b.max.x - b.min.x) * .82, (b.max.z - b.min.z) * .72), cy = b.max.y / 2 + up * .9; this.tc.position.set(0, cy + w * .8, w * 3.05); this.tc.lookAt(0, cy, 0);
    const cc = r.getClearColor(new THREE.Color()), ca = r.getClearAlpha(); r.setRenderTarget(this.tr); r.setClearColor(0, 0); r.clear(); r.render(this.ts, this.tc); const px = new Uint8Array(N * N * 4); r.readRenderTargetPixels(this.tr, 0, 0, N, N, px); r.setRenderTarget(null); r.setClearColor(cc, ca); rig.free();
    const c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), I = x.createImageData(N, N); if (!this.lut) this.lut = Uint8Array.from({ length: 256 }, (_, i) => { const v = i / 255; return 255 * (v <= .0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - .055); });
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const s = ((N - 1 - j) * N + i) * 4, d = (j * N + i) * 4, a = px[s + 3]; for (let k = 0; k < 3; k++) I.data[d + k] = this.lut[a ? Math.min(255, px[s + k] * 255 / a) | 0 : 0]; I.data[d + 3] = a; } x.putImageData(I, 0, 0); return c.toDataURL();
  },
  menuFrame(dt, t) {
    const c = this.mcam, a = c.aspect, w = innerWidth, h = innerHeight; this.rays.rotation.z = t * .04; let d, y, ty; c.clearViewOffset();
    if (this.mode === 'title') { d = a > 1.2 ? 14.5 : 9 + 8.5 / Math.max(.45, a); y = 4.6; ty = a > 1.2 ? .55 : 1.0; if (h < 480 && a > 1) { d = 15; ty = 1.3; c.setViewOffset(w, h, -w * .235, 0, w, h); } this.disc.rotation.y = 0; } else if (this.mode === 'album') { d = 11.5; y = 3.6; ty = a > 1 ? .55 : .6; if (w > 760 || a > 1) c.setViewOffset(w, h, w * .27, h * (h < 480 ? .2 : .13), w, h); else c.setViewOffset(w, h, 0, h * .36, w, h); if (a < 1) d = 27; this.disc.rotation.y = t * .1; } else { d = a > 1.2 ? 11 : 15; y = 3; ty = 1.1; }
    c.position.set(Math.sin(t * .22) * .7, y, d); c.lookAt(0, ty, 0);
    for (const e of this.show) { e.next -= dt; if (e.a) { const A = e.a; A.t += dt / (A.ph === 'w' ? .3 : A.ph === 'a' ? .35 : .3); if (A.t >= 1) { A.t = 0; A.ph = A.ph === 'w' ? 'a' : A.ph === 'a' ? 'r' : ''; if (!A.ph) e.a = null; } } else if (e.next <= 0 && !e.sad) { e.next = rand(2.5, 7); e.a = { an: pick(['bite', 'slam', 'cast', 'spin', 'jump']), ph: 'w', t: 0, side: Math.random() < .5 }; } e.rig.act = e.a; if (e.cheerT > 0) e.cheerT -= dt; e.rig.update(dt, { cheer: e.cheer || e.cheerT > 0, air: e.a && e.a.an === 'jump' && e.a.ph === 'a' ? Math.sin(e.a.t * Math.PI) * .8 : 0 }); if (e.sad) e.rig.flat = damp(e.rig.flat, .55, 3, dt); if (this.mode === 'album') e.rig.obj.rotation.y = .35 + Math.sin(t * .6) * .5; }
    this.r.render(this.menu, c);
  },
  // se il telefono fatica, abbassa la risoluzione invece dei fotogrammi
  adapt(ms) { this.av = this.av === undefined ? 16 : lerp(this.av, Math.min(ms, 80), .03); this.hold = (this.hold || 0) + ms; if (this.hold > 2500 && this.av > 21 && !document.hidden) { this.hold = 0; if (this.q < this.prs.length - 1) { this.q++; this.size(); } else if (this.r.shadowMap.enabled && this.av > 28) { this.r.shadowMap.enabled = false; this.play.userData.d.castShadow = false; } this.av = 16; } },
};
(() => {
  try { GFX.init(); } catch (e) { $('loadt').textContent = 'Questo dispositivo non riesce ad aprire la grafica 3D (WebGL).'; throw e; }
  GFX.play.add(new THREE.Object3D()); G.init(); IN.init(); UI.init(); UI.title(); CLOUD.init(); PWA.init(); let last = performance.now(), t = 0;
  const frame = n => { requestAnimationFrame(frame); const ms = n - last; last = n; const dt = clamp(ms / 1000, 0, .034); t += dt; SHARED.uTime.value = t; IN.poll(); if (G.on) { if (!G.paused) G.update(dt); if (G.on) { FX.update(G.paused ? 0 : dt); GFX.r.render(GFX.play, GFX.cam); if (!G.paused) GFX.adapt(ms); } } else if (GFX.mode !== 'none') GFX.menuFrame(dt, t); if (!UI.playing() && !G.on) IN.tap = {}; };
  requestAnimationFrame(frame); document.addEventListener('visibilitychange', () => { if (document.hidden) { if (UI.playing()) UI.pause(); if (AU.ctx) AU.ctx.suspend(); persist(); if (CLOUD.meta.dirty) CLOUD.push(); } else { if (AU.ctx) AU.ctx.resume(); CLOUD.check(); } });
  setTimeout(() => $('load').classList.add('off'), 250);
})();
