'use strict';
// Livelli: stanze di carta collegate da passerelle, con arredi che si alzano come in un libro pop-up.
const sdBox = (px, pz, r) => { const x = Math.abs(px - r.x) - r.w + r.rad, z = Math.abs(pz - r.z) - r.h + r.rad; return hyp(Math.max(x, 0), Math.max(z, 0)) + Math.min(Math.max(x, z), 0) - r.rad; };

function genLayout(world, stage, endless) {
  const rooms = [], halls = [];
  if (endless) { rooms.push({ x: 0, z: 0, w: 11, h: 10, rad: 5, type: 'endless', i: 0, gates: [] }); return { rooms, halls }; }
  const n = 3 + stage + (world > 2 ? 1 : 0), boss = stage === 2;
  let cur = { x: 0, z: 0, w: 4.6, h: 4.2, rad: 3, type: 'start' }, last = 'up'; rooms.push(cur);
  for (let i = 0; i < n + (boss ? 1 : 0); i++) {
    const isB = boss && i === n, w = isB ? 10.5 : rand(6.8, 9), h = isB ? 9.5 : rand(6, 7.6);
    let dir = i === 0 || isB ? 'up' : pick(last === 'up' ? ['up', 'left', 'right', 'right'] : ['up', 'up', last]);
    const gap = 5.5, nx = cur.x + (dir === 'right' ? cur.w + w + gap : dir === 'left' ? -(cur.w + w + gap) : 0), nz = cur.z - (dir === 'up' ? cur.h + h + gap : 0);
    const r = { x: nx, z: nz, w, h, rad: rand(2.5, 4), type: isB ? 'boss' : 'fight' };
    const v = dir === 'up', hall = v ? { x: nx, z: (cur.z - cur.h + nz + h) / 2, w: 2.1, h: gap / 2 + 1.6, rad: .3, v } : { x: dir === 'right' ? (cur.x + cur.w + nx - w) / 2 : (cur.x - cur.w + nx + w) / 2, z: cur.z, w: gap / 2 + 1.6, h: 2.1, rad: .3, v };
    halls.push(hall); rooms.push(r); cur = r; last = dir;
  }
  rooms.forEach((r, i) => { r.i = i; r.gates = halls.filter((_, k) => k === i - 1 || k === i).map(h => { const s = h.v ? { x: h.x, z: r.z + Math.sign(h.z - r.z) * (r.h - .15), ry: 0 } : { x: r.x + Math.sign(h.x - r.x) * (r.w - .15), z: h.z, ry: Math.PI / 2 }; return s; }); });
  return { rooms, halls };
}

function groundTexture(W, id) {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), R = seeded(id * 77 + 3);
  g.fillStyle = W.ground; g.fillRect(0, 0, 512, 512); g.strokeStyle = W.line; g.lineWidth = 3;
  if (id === 0) { for (let i = 0; i < 8; i++) { g.globalAlpha = i % 4 ? .55 : 1; g.strokeRect(i * 64, -9, 1, 530); g.strokeRect(-9, i * 64, 530, 1); } }
  else if (id === 1) { for (let y = 0; y < 8; y++) for (let x = -1; x < 9; x++) { const X = x * 64 + (y % 2) * 32, Y = y * 64; for (let k = 1; k < 4; k++) { g.globalAlpha = .3 + k * .15; g.beginPath(); g.arc(X, Y + 64, k * 10.5, Math.PI, TAU); g.stroke(); } } }
  else if (id === 2) { g.globalAlpha = .5; g.lineWidth = 5; for (let i = 0; i < 32; i++) { g.globalAlpha = i % 2 ? .5 : .2; g.strokeRect(i * 16, -9, 1, 530); } g.globalAlpha = .9; g.fillStyle = W.rim; g.fillRect(0, 250, 512, 14); }
  else if (id === 3) { g.lineWidth = 4; for (let i = 0; i < 16; i++) { let x = (R() * 16 | 0) * 32, y = (R() * 16 | 0) * 32; g.globalAlpha = .65; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 3; k++) { if (R() > .5) x += R() > .5 ? 64 : -64; else y += R() > .5 ? 64 : -64; g.lineTo(x, y); } g.stroke(); g.fillStyle = W.rim; g.beginPath(); g.arc(x, y, 7, 0, TAU); g.fill(); } }
  else { for (let i = 0; i < 9; i++) { const x = (i % 3) * 170 + 85, y = (i / 3 | 0) * 170 + 85; g.globalAlpha = .55; g.lineWidth = 5; g.beginPath(); g.arc(x, y, 52, 0, TAU); g.stroke(); for (let k = 0; k < 4; k++) { const q = k * Math.PI / 2 + (i % 2) * Math.PI / 4, px = x + Math.sin(q) * 22, py = y + Math.cos(q) * 22; g.strokeRect(px - 9, py - 9, 18, 18); } g.beginPath(); g.arc(x, y, 5, 0, TAU); g.stroke(); } }
  g.globalAlpha = 1; for (let i = 0; i < 1600; i++) { g.fillStyle = R() > .5 ? 'rgba(255,255,255,.12)' : 'rgba(60,40,30,.06)'; g.fillRect(R() * 512, R() * 512, 1 + R() * 9, 1.5); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

function outline(r, seed) {
  const pts = [], R = seeded(seed), n = 9;
  [[1, 1], [1, -1], [-1, -1], [-1, 1]].forEach(([sx, sz], q) => {
    for (let i = 0; i <= n; i++) { const a = (q + i / n) * Math.PI / 2, k = r.rad + .55 + (R() - .5) * .22; pts.push([r.x + sx * (r.w - r.rad) + Math.sin(a) * k, r.z + sz * (r.h - r.rad) + Math.cos(a) * k]); }
  });
  return pts;
}

const PROPS = {
  0: { // prato
    tall: F => { F.at(0, 0, 0).loft(5, [[0, .16], [.7, .11]], '#9a6b43'); F.loft(6, [[.6, .3], [1.0, .85], [1.7, .7], [2.4, 0]], ['#3c9a58', '#4bae5c', '#7bc95f']); },
    mid: F => { [[0, 0, .5], [.42, .1, .34], [-.38, .14, .38]].forEach(([x, z, s], i) => F.at(x, 0, z, 0, i).loft(6, [[0, s * .8], [s * .7, s], [s * 1.35, 0]], ['#58b35a', '#93d16c'])); },
    small: F => { F.at(0, 0, 0).loft(4, [[0, .03], [.5, .025]], '#3c9a58'); for (let i = 0; i < 6; i++) { F.at(0, .5, 0, 0, i * TAU / 6, 0).tri([0, 0, 0], [.1, .1, .22], [-.1, .1, .22], i % 2 ? '#ff7a59' : '#ff9c6b'); } F.at(0, .54, 0).loft(5, [[0, .07], [.06, 0]], '#ffe27a'); },
    grass: ['#6cbf5c', '#a5d86f'] },
  1: { // scogliera
    tall: F => { F.at(0, 0, 0).loft(6, [[0, .5], [.5, .42]], '#efe3cc').loft(6, [[.5, .38], [1.1, .34]], '#ffffff').loft(6, [[1.1, .34], [1.6, .3]], '#e8503c').loft(6, [[1.6, .27], [2.0, .27]], '#ffe27a').loft(6, [[2.0, .4], [2.5, 0]], '#e8503c'); },
    mid: F => { F.at(0, 0, 0, .1).loft(5, [[0, .6], [.6, .48], [1.0, .2]], ['#5b7fb8', '#7da2d2']); F.at(.5, 0, .25, 0, 1).loft(5, [[0, .34], [.42, .2]], '#93b6de'); },
    small: F => { for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; F.at(Math.sin(a) * .08, 0, Math.cos(a) * .08, .35, a, 0); F.quad([-.05, 0, 0], [.05, 0, 0], [.08, .35, 0], [-.08, .35, 0], '#ff7d6b').tri([-.08, .35, 0], [.08, .35, 0], [0, .62, .08], '#ffb09c'); } },
    grass: ['#3f9fb8', '#8ad6d6'] },
  2: { // cava
    tall: F => { F.at(0, 0, 0, 0, .3).loft(4, [[0, .5], [.9, .5]], '#b98146'); F.at(.06, .9, -.03, 0, .62).loft(4, [[0, .4], [.72, .4]], '#cf9759'); F.at(0, 1.62, 0, 0, .1).loft(4, [[0, .3], [.5, .3]], '#e0ae72'); F.at(0, .3, .5, 0, .3).plate([[-.6, .08, .02], [.4, .08, .02], [.4, .2, .02], [-.6, .2, .02]], '#f3e3c4', 1); },
    mid: F => { F.at(0, 0, 0, 0, .5).loft(4, [[0, .46], [.62, .46]], '#cf9759'); F.both(s => F.at(s * .3, .62, 0, 0, .5, 0).quad([0, 0, -.44], [0, 0, .44], [s * .26, .26, .44], [s * .26, .26, -.44], '#e6bb82')); },
    small: F => { F.at(0, 0, 0).loft(9, [[0, .26], [.3, .26]], '#f3e3c4').loft(9, [[.305, .12], [.3, .05]], '#8b5a31'); },
    grass: ['#b9783e', '#e8c088'] },
  3: { // officina
    tall: F => { F.at(0, 0, 0).loft(5, [[0, .26], [.14, .2]], '#2b2459').loft(4, [[.14, .06], [2.0, .05]], '#8d87d6'); F.at(0, 2.0, .2, .5).loft(6, [[-.1, .34], [.22, .16], [.32, .06]], '#ff7a59'); F.at(0, 1.92, .26, .5).loft(6, [[-.16, .1], [0, .2], [.06, .2]], '#fff2a0'); },
    mid: F => { F.at(0, 0, 0).loft(8, [[0, .5], [.12, .5]], '#f5b81f').loft(8, [[.12, .24], [.62, .24]], '#8d87d6').loft(8, [[.62, .5], [.74, .5]], '#f5b81f').loft(8, [[.18, .34], [.56, .34]], '#e0633f'); },
    small: F => { for (let i = 0; i < 8; i++) F.at(0, .3, 0, 0, 0, i * TAU / 8).quad([-.05, .2, .05], [.05, .2, .05], [.04, .33, .04], [-.04, .33, .04], '#c9c4f5'); F.at(0, .3, -.03, Math.PI / 2).loft(8, [[0, .24], [.09, .24]], '#8d87d6'); },
    grass: ['#8d87d6', '#ffd84f'] },
  4: { // fornace
    tall: F => { F.at(0, 0, 0).loft(4, [[0, .6], [.5, .56], [1.7, .34]], ['#a83c35', '#c24a3c']).loft(4, [[1.7, .42], [1.86, .42]], '#ffe3c0'); F.at(0, 1.86, 0).loft(5, [[0, .22], [.25, .3], [.75, 0]], ['#ff8a2b', '#ffd44a']); F.at(0, .1, .585, -.05).plate([[-.2, 0, .02], [.2, 0, .02], [.2, .3, .02], [0, .45, .02], [-.2, .3, .02]], '#ffb02e'); },
    mid: F => { F.at(0, 0, 0).loft(8, [[0, .46], [.24, .46]], '#7d1f2b').loft(8, [[.24, .4], [.4, .16], [.72, .14], [.9, .26], [1.06, .2]], ['#d98f57', '#e6a86e', '#d98f57', '#e6a86e']); },
    small: F => { F.at(0, 0, 0, 0, .4).loft(5, [[0, .22], [.2, .26], [.34, .12]], ['#5b2430', '#ff8a2b']); },
    grass: ['#c24a3c', '#ff9d4a'] },
};
function propGeo(w, k) { const F = new Fold(w * 9 + k.length); PROPS[w][k](F); return F.build(false); }
function grassGeo(w) { const F = new Fold(4), [a, b] = PROPS[w].grass; for (let i = 0; i < 5; i++) { const q = i / 5 * TAU; F.at(Math.sin(q) * .1, 0, Math.cos(q) * .1, .3, q).tri([-.05, 0, 0], [.05, 0, 0], [0, rand(.28, .46), 0], i % 2 ? a : b); } return F.build(false); }

class Level {
  constructor(world, stage, endless) {
    this.W = WORLDS[world]; this.world = world; this.obj = new THREE.Group(); this.trash = [];
    const L = genLayout(world, stage, endless); this.rooms = L.rooms; this.halls = L.halls; this.cols = [];
    this.lock = null; this.gates = [];
    const tex = groundTexture(this.W, world); this.trash.push(tex);
    const top = new THREE.MeshLambertMaterial({ map: tex }), side = paperMat({ crease: .12 }); this.trash.push(top, side);
    const S = new Fold(3); S.jit = .05; const pos = [], uv = [], nor = [];
    const slab = (r, y, seed) => {
      const o = outline(r, seed), inn = o.map(([x, z]) => { const dx = x - r.x, dz = z - r.z, l = hyp(dx, dz); return [x - dx / l * .3, z - dz / l * .3]; });
      for (let i = 0; i < o.length; i++) {
        const j = (i + 1) % o.length, a = o[i], b = o[j], c = inn[i], d = inn[j];
        for (const [x, z] of [[r.x, r.z], c, d]) { pos.push(x, y, z); uv.push(x / 8, -z / 8); nor.push(0, 1, 0); }
        S.at(); S.quad([c[0], y + .001, c[1]], [a[0], y, a[1]], [b[0], y, b[1]], [d[0], y + .001, d[1]], this.W.rim);
        [[0, .35], [.35, .6], [.6, 1.5]].forEach(([u, v], k) => { const f = 1 - k * .012; S.quad([a[0] * 1, y - u, a[1]], [b[0], y - u, b[1]], [b[0], y - v, b[1]], [a[0], y - v, a[1]], this.W.side[k]); });
      }
    };
    this.rooms.forEach((r, i) => slab(r, 0, i + 1)); this.halls.forEach((h, i) => slab(h, -.035, 50 + i));
    // isolotti decorativi attorno al percorso
    const isl = []; const all = [...this.rooms, ...this.halls];
    const bb = this.rooms.reduce((b, r) => [Math.min(b[0], r.x - r.w), Math.max(b[1], r.x + r.w), Math.min(b[2], r.z - r.h), Math.max(b[3], r.z + r.h)], [1e9, -1e9, 1e9, -1e9]);
    for (let i = 0, t = 0; i < 26 && t < 400; t++) {
      const rr = rand(1.4, 2.8), q = { x: rand(bb[0] - 13, bb[1] + 13), z: rand(bb[2] - 12, bb[3] + 7), w: rr, h: rr * rand(.8, 1.1), rad: rr * .75 };
      if (all.some(r => sdBox(q.x, q.z, r) < rr + 1.6) || isl.some(k => hyp(k.x - q.x, k.z - q.z) < k.w + rr + 1)) continue;
      q.y = rand(-2.2, -.7); isl.push(q); slab(q, q.y, 90 + i); i++;
    }
    const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); tg.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); tg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    const tm = new THREE.Mesh(tg, top); tm.receiveShadow = true; const sg = S.build(false), sm = new THREE.Mesh(sg, side); sm.receiveShadow = true; this.obj.add(tm, sm); this.trash.push(tg, sg);
    // arredi
    const P = { tall: [], mid: [], small: [], grass: [] };
    const put = (k, x, y, z, s, ry = rand(-.5, .5)) => P[k].push([x, y, z, s, ry]);
    const clear = (x, z, r, g) => r.gates.every(q => hyp(q.x - x, q.z - z) > g);
    this.rooms.forEach(r => {
      const N = r.type === 'start' ? 5 : 13;
      for (let i = 0, t = 0; i < N && t < 200; t++) {
        const a = rand(TAU), x = r.x + Math.sin(a) * r.w, z = r.z + Math.cos(a) * r.h; let px = x, pz = z; for (let k = 0; k < 9 && sdBox(px, pz, r) > -.55; k++) { px = lerp(px, r.x, .06); pz = lerp(pz, r.z, .06); }
        // gli arredi alti restano sul fondo, per non coprire l'azione
        const back = pz < r.z - r.h * .35, k = back ? pick(['tall', 'mid', 'tall']) : pick(['small', 'mid', 'small']); if (!clear(px, pz, r, 3.3)) continue; const s = k === 'mid' && !back ? .7 : rand(.85, 1.15);
        const rad = { tall: .55, mid: .62, small: .25 }[k] * s; if (this.cols.some(c => hyp(c.x - px, c.z - pz) < c.r + rad + .35)) continue; put(k, px, 0, pz, s); if (k !== 'small') this.cols.push({ x: px, z: pz, r: rad }); i++;
      }
      if (r.w > 7.8 && r.type === 'fight') { const m = 1 + (Math.random() * 2 | 0); for (let i = 0; i < m; i++) { const x = r.x + rand(-.5, .5) * r.w, z = r.z + rand(-.45, .45) * r.h; if (this.cols.some(c => hyp(c.x - x, c.z - z) < 2.4) || !clear(x, z, r, 4)) continue; put('mid', x, 0, z, .95); this.cols.push({ x, z, r: .6 }); } }
      const G = r.w * r.h * .5 | 0; for (let i = 0; i < G; i++) { const x = r.x + rand(-1, 1) * r.w, z = r.z + rand(-1, 1) * r.h; if (sdBox(x, z, r) < -.35) put('grass', x, 0, z, rand(.7, 1.3), rand(TAU)); }
    });
    isl.forEach(q => { put(pick(['tall', 'tall', 'mid']), q.x, q.y, q.z, rand(.9, 1.3)); put('small', q.x + rand(-1, 1), q.y, q.z + .8, 1); for (let i = 0; i < 4; i++) put('grass', q.x + rand(-1, 1) * q.w * .6, q.y, q.z + rand(-1, 1) * q.h * .6, 1, rand(TAU)); });
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
    for (const k in P) if (P[k].length) {
      const g = k === 'grass' ? grassGeo(world) : propGeo(world, k), m = paperMat(k === 'grass' ? { sway: 1, crease: .1 } : { pop: 1 }), I = new THREE.InstancedMesh(g, m, P[k].length);
      P[k].forEach(([x, y, z, s, ry], i) => I.setMatrixAt(i, M.compose(new THREE.Vector3(x, y, z), Q.setFromAxisAngle(up, ry), new THREE.Vector3(s, s, s))));
      I.frustumCulled = false; I.receiveShadow = true; if (k !== 'grass') { I.castShadow = true; I.customDepthMaterial = popDepthMat(); this.trash.push(I.customDepthMaterial); } this.obj.add(I); this.trash.push(g, m, I);
    }
    // cancelli a fisarmonica
    const gF = new Fold(8); const n = 10, hw = 2.7; for (let i = 0; i < n; i++) { const x0 = -hw + i * 2 * hw / n, x1 = x0 + 2 * hw / n, z0 = i % 2 ? .16 : -.16; gF.at().quad([x0, 0, z0], [x1, 0, -z0], [x1, 1.15, -z0], [x0, 1.15, z0], i % 2 ? '#e8432e' : '#ff6b4a').quad([x0, .45, z0 + .012], [x1, .45, -z0 + .012], [x1, .72, -z0 + .012], [x0, .72, z0 + .012], '#fff5e0'); }
    const gg = gF.build(false), gm = paperMat(); this.trash.push(gg, gm);
    this.rooms.forEach(r => r.gates.forEach(q => { const m = new THREE.Mesh(gg, gm); m.position.set(q.x, 0, q.z); m.rotation.y = q.ry; m.scale.y = .001; m.visible = false; m.castShadow = true; m.userData = { r, v: 0, s: 0 }; this.obj.add(m); this.gates.push(m); }));
  }
  update(dt) {
    for (const g of this.gates) { const on = this.lock === g.userData.r ? 1 : 0, u = g.userData; u.v += ((on - u.s) * 190 - u.v * 15) * dt; u.s += u.v * dt; g.visible = u.s > .02; g.scale.y = Math.max(.001, u.s); }
  }
  sdf(x, z, room) { if (room) return sdBox(x, z, room); let d = 1e9; for (const r of this.rooms) d = Math.min(d, sdBox(x, z, r)); for (const h of this.halls) d = Math.min(d, sdBox(x, z, h)); return d; }
  // tiene un cerchio dentro l'area calpestabile e fuori dagli ostacoli
  constrain(e, r, room) {
    let hit = false;
    if (!(e.ghost > 0)) for (const c of this.cols) { const dx = e.x - c.x, dz = e.z - c.z, m = c.r + r * .8, d2 = dx * dx + dz * dz; if (d2 < m * m) { const d = Math.sqrt(d2) || .01; e.x = c.x + dx / d * m; e.z = c.z + dz / d * m; hit = true;
      // scivola di lato invece di fermarsi contro l'ostacolo
      const v = e.vx || e.vz ? hyp(e.vx, e.vz) : 0; if (v > .8 && (e.vx * dx + e.vz * dz) / (d * v) < -.5) { const s = Math.abs(e.vx * dz - e.vz * dx) > .02 * d * v ? Math.sign(e.vx * dz - e.vz * dx) : 1, k = Math.min(.06, v * .012); e.x += dz / d * k * s; e.z -= dx / d * k * s; } } }
    const m = -r * .7; for (let i = 0; i < 2; i++) { const d = this.sdf(e.x, e.z, room); if (d <= m) break; const h = .05, gx = this.sdf(e.x + h, e.z, room) - this.sdf(e.x - h, e.z, room), gz = this.sdf(e.x, e.z + h, room) - this.sdf(e.x, e.z - h, room), l = hyp(gx, gz) || 1; e.x -= gx / l * (d - m); e.z -= gz / l * (d - m); hit = true; }
    return hit;
  }
  free() { this.obj.removeFromParent(); this.trash.forEach(t => t.dispose()); }
}
