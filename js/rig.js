'use strict';
// Marionetta: 16 ossa, pose calcolate a ogni fotogramma e ammorbidite, così ogni passaggio si fonde nel successivo.
class Rig {
  constructor(id, shiny) {
    const G = creatureGeo(id, shiny); this.id = id; this.plan = SPECIES[id].plan; this.h = G.h; this.sp = SPECIES[id];
    this.bones = G.piv.map(() => new THREE.Bone());
    G.piv.forEach((p, i) => { const q = PARENT[i] < 0 ? [0, 0, 0] : G.piv[PARENT[i]]; this.bones[i].position.set(p[0] - q[0], p[1] - q[1], p[2] - q[2]); if (i) this.bones[PARENT[i]].add(this.bones[i]); });
    this.bodyY = this.bones[1].position.y;
    this.mat = paperMat(); this.mat.u.uShine.value = shiny ? 1 : 0;
    this.mesh = new THREE.SkinnedMesh(G.g, this.mat); this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false;
    this.mesh.add(this.bones[0]); this.mesh.updateMatrixWorld(true); this.mesh.bind(new THREE.Skeleton(this.bones));
    this.obj = new THREE.Group(); this.obj.add(this.mesh);
    this.R = new Float32Array(48); this.T = new Float32Array(48);
    this.by = this.bz = this.yaw = 0; this.ph = rand(TAU); this.t = rand(9); this.m = 0;
    this.sq = 0; this.sqv = 0; this.flat = 0; this.flash = 0; this.act = null; this.lean = 0; this.tilt = 0; this.tiltv = 0;
  }
  squash(v) { this.sqv += v; }
  knock(v) { this.tiltv += v; }
  free() { this.obj.removeFromParent(); this.mesh.skeleton.dispose(); this.mat.dispose(); }
  // s: {speed 0..1, turn, air, stun}
  update(dt, s) {
    const T = this.T, R = this.R; T.fill(0); this.t += dt; const t = this.t;
    this.m = damp(this.m, s.speed || 0, 12, dt); const m = this.m, idle = 1 - m, plan = this.plan;
    this.ph += dt * (plan === 'hop' ? 9.5 : 13.5) * (.25 + .75 * m) * (s.rate || 1);
    const p = this.ph, sn = Math.sin(p), cs = Math.cos(p), X = (b, v) => T[b * 3] += v, Y = (b, v) => T[b * 3 + 1] += v, Z = (b, v) => T[b * 3 + 2] += v;
    let by = Math.sin(t * 2.4) * .014 * idle, bz = 0, yaw = 0, k = 18, rootX = 0;
    const br = Math.sin(t * 2.4);
    Y(B.head, Math.sin(t * .9) * .16 * idle); X(B.head, br * .03 * idle);
    const flap = Math.sin(p * 2 - .7);
    X(B.earL, flap * .22 * m + Math.max(0, Math.sin(t * 1.7) - .93) * 4); X(B.earR, flap * .22 * m + Math.max(0, Math.sin(t * 1.3 + 1) - .93) * 4);
    Y(B.tail, Math.sin(t * 3) * .22 * idle + Math.sin(p - .9) * .35 * m); Y(B.tail2, Math.sin(t * 3 - .9) * .28 * idle + Math.sin(p - 1.8) * .45 * m); X(B.tail, -.12 * m);
    if (plan === 'quad') {
      const A = .85 * m; X(B.legFL, sn * A); X(B.legBR, Math.sin(p - .5) * A); X(B.legFR, -sn * A); X(B.legBL, -Math.sin(p - .5) * A);
      by += Math.abs(cs) * .1 * m; X(B.body, Math.sin(p * 2) * .07 * m + .04 * m); Z(B.body, sn * .06 * m); X(B.head, -Math.sin(p * 2 - .5) * .1 * m); Z(B.head, -sn * .05 * m);
    } else if (plan === 'bip') {
      const A = .8 * m; X(B.legBL, sn * A); X(B.legBR, -sn * A); X(B.armL, -sn * A * .9 + br * .05); X(B.armR, sn * A * .9 - br * .05); Z(B.armL, .08 + br * .03); Z(B.armR, -.08 - br * .03);
      by += Math.abs(cs) * .1 * m; Z(B.body, sn * .11 * m); Y(B.body, -sn * .16 * m); X(B.body, .12 * m); Z(B.head, -sn * .09 * m); X(B.head, -.08 * m);
    } else if (plan === 'crab') {
      const A = .5 * m; Y(B.legFL, sn * A); Z(B.legFL, Math.max(0, cs) * .4 * m); Y(B.legBR, sn * A); Z(B.legBR, -Math.max(0, cs) * .4 * m);
      Y(B.legFR, -sn * A); Z(B.legFR, -Math.max(0, -cs) * .4 * m); Y(B.legBL, -sn * A); Z(B.legBL, Math.max(0, -cs) * .4 * m);
      by += Math.abs(sn) * .05 * m; Z(B.body, cs * .08 * m); Y(B.armL, br * .12 + sn * .15 * m); Y(B.armR, -br * .12 + sn * .15 * m); X(B.tail, br * .06); X(B.tail2, Math.sin(t * 2.4 - .7) * .1);
    } else if (plan === 'fly') {
      const f = Math.sin(t * (this.id === 'zanzarco' ? 62 : 13 + m * 5)), A = this.id === 'zanzarco' ? .7 : .75; k = 30;
      Z(B.wingL, f * A + .12); Z(B.wingR, -f * A - .12); by += .34 + Math.sin(t * 2.8) * .07 - f * .035; X(B.body, .3 * m); X(B.head, -.24 * m); X(B.legFL, .6 * m + .15); X(B.legFR, .6 * m + .15); X(B.tail, .1 - f * .06);
    } else if (plan === 'hop') {
      const h = Math.max(0, sn), up = cs > 0 ? 1 : -1; by += h * .42 * m; X(B.body, -up * h * .3 * m); X(B.legBL, h * 1.0 * m); X(B.legBR, h * 1.0 * m); X(B.legFL, -h * .9 * m); X(B.legFR, -h * .9 * m);
      if (m > .3 && sn < 0 && this.psn >= 0) this.sqv -= 2.6 * m; this.psn = sn; X(B.wingL, -h * .5 * m); Z(B.wingL, h * .8 * m); Z(B.wingR, -h * .8 * m); X(B.head, up * h * .15 * m);
    } else if (plan === 'glide') {
      by += Math.sin(t * 2.2) * .035; Z(B.body, Math.sin(t * 1.8) * .07 + sn * .1 * m); X(B.body, Math.sin(t * 2.2 + 1) * .04 - .08 * m); X(B.head, Math.sin(p * 1 - .4) * .13 * m + br * .04); Z(B.wingL, .1 + Math.max(0, sn) * .5 * m); Z(B.wingR, -.1 - Math.max(0, sn) * .5 * m);
    } else if (plan === 'octo') {
      by += .06 + Math.sin(p * .6) * .05; [B.legFL, B.armL, B.legBL, B.legBR, B.armR, B.legFR].forEach((b, i) => { const w = Math.sin(t * 2.2 + i * 1.05) * .14 + Math.sin(p + i * 1.05) * .25 * m, a = [.75, 1.57, 2.4, -2.4, -1.57, -.75][i]; X(b, -Math.cos(a) * w); Z(b, Math.sin(a) * w); Y(b, Math.cos(t * 2.2 + i) * .1); });
      Z(B.head, Math.sin(t * 1.8) * .05 + sn * .06 * m); X(B.head, .1 * m);
    }
    // --- azione in corso
    const a = this.act;
    if (a) {
      k = 26; const q = a.t, W = a.ph === 'w', A = a.ph === 'a', e = W ? outBack(q) : 1;
      const arms = (x, z = 0) => { X(B.armL, x); X(B.armR, x); Z(B.armL, z); Z(B.armR, -z); };
      if (a.an === 'bite') {
        const s1 = a.side ? 1 : -1;
        if (W) { X(B.body, -.3 * e); X(B.head, -.35 * e); Y(B.body, s1 * .55 * e); bz = -.12 * e; X(B[s1 > 0 ? 'armR' : 'armL'], -1.5 * e); X(B[s1 > 0 ? 'legFR' : 'legFL'], -.7 * e); }
        else if (A) { k = 45; X(B.body, .3); X(B.head, .3); Y(B.body, -s1 * .75); bz = .34; X(B[s1 > 0 ? 'armR' : 'armL'], -.9); Y(B[s1 > 0 ? 'armR' : 'armL'], -s1 * .9); X(B[s1 > 0 ? 'legFR' : 'legFL'], -1.2); }
        else { X(B.body, .12 * (1 - q)); Y(B.body, -s1 * .4 * (1 - q)); bz = .15 * (1 - q); }
      } else if (a.an === 'ram') {
        if (W) { X(B.body, .22 * e); X(B.head, .25 * e); bz = -.3 * e; by -= .08 * e; arms(.8 * e); }
        else if (A) { k = 40; X(B.body, .18); X(B.head, .12); bz = .2; const g = Math.sin(t * 45) * .9; X(B.legFL, g); X(B.legBR, g); X(B.legFR, -g); X(B.legBL, -g); arms(1.3); X(B.tail, -.3); }
      } else if (a.an === 'cast') {
        if (W) { X(B.head, -.5 * e); X(B.body, -.16 * e); bz = -.14 * e; arms(-1.4 * e, .3 * e); X(B.tail2, -.4 * e); X(B.tail, -.2 * e); }
        else if (A) { k = 45; X(B.head, .34); X(B.body, .12); bz = -.1; arms(-1.9, 0); X(B.tail, .4); X(B.tail2, .5); }
        else { X(B.head, .18 * (1 - q)); arms(-.9 * (1 - q)); }
      } else if (a.an === 'slam') {
        if (W) { rootX = -.42 * e; by += .16 * e; X(B.legFL, -1 * e); X(B.legFR, -1 * e); arms(-2.7 * e, .2); X(B.head, -.2 * e); Z(B.wingL, .8 * e); Z(B.wingR, -.8 * e); }
        else { k = 50; rootX = .1 * (1 - q); X(B.body, .16 * (1 - q)); by -= .06; arms(-.5 * (1 - q)); X(B.head, .25 * (1 - q)); }
      } else if (a.an === 'spin') {
        if (W) yaw = -.7 * e; else if (A) { yaw = -.7 + (TAU * 2 + .7) * q; arms(0, 1.4); Z(B.wingL, .4); Z(B.wingR, -.4); by += .06; } 
      } else if (a.an === 'jump') {
        if (W) { by -= .12 * e; X(B.body, .15 * e); arms(.6 * e); } else if (A) { const f = q < .55 ? 1 : 0; X(B.body, f ? -.3 : .35); X(B.legFL, f ? -.8 : .5); X(B.legFR, f ? -.8 : .5); X(B.legBL, f ? .9 : -.4); X(B.legBR, f ? .9 : -.4); arms(f ? -2.6 : -1.2, .4); }
      }
    }
    if (s.stun) { X(B.head, -.35); X(B.body, -.2); X(B.armL, -.8); X(B.armR, -.8); }
    if (s.cheer) { const j = Math.abs(Math.sin(t * 6)); by += j * .35; X(B.head, -.3 * j); X(B.armL, -2.4); X(B.armR, -2.4); X(B.legFL, -.5 * j); X(B.legFR, -.5 * j); }
    const f = 1 - Math.exp(-k * dt); for (let i = 0; i < 48; i++) R[i] += (T[i] - R[i]) * f;
    this.by += (by - this.by) * f; this.bz += (bz - this.bz) * f; 
    for (let i = 1; i < BN; i++) this.bones[i].rotation.set(R[i * 3], R[i * 3 + 1], R[i * 3 + 2]);
    // molle: schiacciamento e inclinazione
    this.sqv += (-this.sq * 260 - this.sqv * 15) * dt; this.sq = clamp(this.sq + this.sqv * dt, -.45, .45);
    this.tiltv += (-this.tilt * 190 - this.tiltv * 14) * dt; this.tilt = clamp(this.tilt + this.tiltv * dt, -.8, .8);
    this.lean = damp(this.lean, s.turn || 0, 9, dt); this.rx = damp(this.rx || 0, rootX, k, dt);
    const r = this.bones[0], fl = this.flat, sy = Math.max(.02, (1 + this.sq) * (1 - fl)), sx = (1 - this.sq * .5) * (1 + fl * .35);
    r.position.set(0, this.by * (1 - fl) + (s.air || 0), this.bz); r.rotation.set(this.rx + this.tilt, yaw + (s.spin || 0), this.lean); r.scale.set(sx, sy, sx);
    this.flash = Math.max(0, this.flash - dt * 7); this.mat.u.uFlash.value = Math.min(1, this.flash);
  }
}
