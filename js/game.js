'use strict';
// Partita: entità, colpi, IA, stanze.
const RANGE = { slash: 1.5, dash: 4.6, spin: 1.5, shot: 6.5, bomb: 5.5, beam: 6, quake: 2, leap: 4.6 };
class Ent {
  constructor(mon, team, o = {}) {
    this.mon = mon; this.sp = SPECIES[mon.sp]; this.team = team; this.el = this.sp.el; this.sc = o.sc || 1; this.r = this.sp.r * this.sc; this.rig = new Rig(mon.sp, mon.g); this.rig.obj.scale.setScalar(this.sc);
    this.atk = monAtk(mon) * (o.atk || 1); this.maxHp = this.hp = Math.max(1, Math.round(monHp(mon) * (o.hp || 1))); this.spd = 5.6 * this.sp.spd * (mon.t === 'velina' ? 1.15 : 1) * (o.spd || 1);
    this.x = this.z = this.y = this.vx = this.vz = this.kx = this.kz = 0; this.f = 0; this.act = null; this.cds = [0, 0, 0, 0]; this.moves = o.moves || mon.m; this.inv = 0; this.stun = 0; this.spawn = o.spawn || 0; this.spawn0 = this.spawn || 1; this.dead = 0; this.turn = 0;
    this.boss = o.boss; this.elite = o.elite; this.ally = o.ally; this.life = o.life || 0; this.think = rand(.3, 1); this.nx = 0; this.cd = rand(.5, 1.6); this.side = pick([-1, 1]); this.showHp = 0; this.phase = 0; this.hitShake = 0; this.jx = this.jz = 1e9; this.jam = this.ghost = 0;
  }
}
const isFar = q => ['shot', 'bomb', 'beam'].includes(MOVES[q].k);
const G = {
  on: false, paused: false, ents: [], t: 0,
  begin(world, stage, endless) {
    this.end(); this.world = world; this.stage = stage; this.endless = endless; this.idx = world * 3 + stage; this.pow = endless ? Math.max(100, teamPower() * .85) : stagePower(this.idx);
    this.level = new Level(world, stage, endless); GFX.play.add(this.level.obj); GFX.theme(this.level.W);
    this.ents = []; this.sheets = []; this.loot = []; this.coins = 0; this.kos = 0; this.teamKo = 0; this.hits = 0; this.combo = 0; this.comboT = 0; this.maxCombo = 0; this.time = 0; this.wave = 0; this.gauge = 0; this.stop = 0; this.slow = 0; this.shake = 0; this.cut = 0; this.over = 0; this.room = null; this.queue = []; this.drops = 0; this.pend = 0; this.swapCd = 0; this.dodge = 0; this.dodgeCd = 0; this.bossE = null; this.lastRoom = 0; this.lastG = ''; this.lv = endless ? 0 : this.idx;
    this.team = teamMons().map(m => ({ mon: m, hp: monHp(m), max: monHp(m), cds: [0, 0] })); this.ti = 0; this.level.rooms[0].done = !endless;
    this.player = null; this.enter(0, 0, 0); this.player.spawn = .5; this.player.spawn0 = .5; this.player.f = Math.PI;
    this.cam = { x: 0, z: 0, k: 1.25 }; SHARED.uFocus.value.set(0, 0, 40); this.on = true; this.paused = false; IN.reset();
    AU.setSong('w' + world); UI.hudInit(); UI.banner(endless ? 'Tempesta di carta' : this.level.W.n, endless ? 'Resisti più ondate che puoi' : stage === 2 ? 'Pagina 3: il guardiano' : `Pagina ${stage + 1}`);
    if (!SAVE.hint && !endless) UI.hint(IN.touch ? 'Trascina il dito a sinistra per muoverti, usa i pulsanti a destra per colpire' : 'WASD per muoverti, J e K per colpire, Spazio per schivare'); this.arrow.visible = false;
  },
  end() { this.on = false; this.ents.forEach(e => e.rig.free()); this.ents = []; (this.sheets || []).forEach(s => s.o.removeFromParent()); this.sheets = []; if (this.level) { this.level.free(); this.level = null; } this.lock = null; if (this.ring) this.ring.visible = false; FX.clear(); },
  init() {
    const A = new Fold(9); A.at().plate([[0, .06, .6], [.42, 0, .05], [.17, .03, .05], [.17, .03, -.5], [-.17, .03, -.5], [-.17, .03, .05], [-.42, 0, .05]], '#e8432e'); this.arrow = new THREE.Mesh(A.build(false), paperMat()); this.arrow.scale.setScalar(1.3); this.arrow.visible = false; GFX.play.add(this.arrow);
    this.sheetG = {}; for (const e of ELS) { const F = new Fold(4), c = EL[e]; F.jit = .06; const q = [[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5]]; q.forEach((p, i) => { const n = q[(i + 1) % 4]; F.at().tri([0, 0, .06], [p[0], p[1], 0], [n[0], n[1], 0], i % 2 ? c.c : c.l); }); this.sheetG[e] = F.build(false); } this.sheetM = paperMat({ crease: .6 });
    const D = FX.decals[0].o; this.ring = new THREE.Mesh(D.geometry, D.material.clone()); this.ring.renderOrder = 3; this.ring.visible = false; const U = this.ring.material.uniforms; U.k.value = 5; U.c.value.set('#e6178f'); U.a.value = 1; FX.obj.add(this.ring);
  },
  enter(x, z, f) {
    const T = this.team[this.ti], e = new Ent(T.mon, 0); e.x = x; e.z = z; e.f = f; e.hp = T.hp; e.maxHp = T.max; e.isP = true; e.cds = T.cds; e.T = T; GFX.play.add(e.rig.obj);
    if (this.player) { this.player.rig.free(); this.ents.splice(this.ents.indexOf(this.player), 1); } this.player = e; this.ents.push(e); return e;
  },
  swap(i) {
    const P = this.player; if (i === this.ti || !this.team[i] || this.team[i].hp <= 0 || this.swapCd > 0 || this.over) return; const { x, z, f } = P; this.ti = i; const e = this.enter(x, z, f); e.inv = .7; e.rig.flat = 1; e.spawn = e.spawn0 = .16; this.swapCd = .8; AU.play('swap'); FX.confetti(x, .6, z, [EL[e.el].c, EL[e.el].l, '#fff'], 18, 6); FX.decal(1, x, z, 2, 2, EL[e.el].l, .4); UI.team();
  },
  // --- colpi
  foes(e) { return this.ents.filter(o => o.team !== e.team && !o.dead && o.spawn <= 0); },
  nearest(e, max = 99, dirBias = 0) { let b = null, bd = 1e9; for (const o of this.ents) { if (o.team === e.team || o.dead || o.spawn > 0) continue; const dx = o.x - e.x, dz = o.z - e.z, d = hyp(dx, dz) - o.r; if (d > max) continue; const s = d + dirBias * Math.abs(angDiff(e.f, Math.atan2(dx, dz))); if (s < bd) { bd = s; b = o; } } return b; },
  // mira assistita: solo chi sta nella direzione scelta. Alle spalle non si aggancia nessuno, di proposito
  aim(e, m) {
    if (!SAVE.opt.auto) return null; const f = IN.x || IN.z ? Math.atan2(IN.x, IN.z) : e.f, k = m.k, reach = { slash: 3.4, spin: 3, quake: 3.4, dash: 8, leap: m.rng + 1, bomb: m.rng + 1.5, shot: m.rng, beam: m.rng }[k];
    let A = null, as = 1e9; for (const o of this.ents) { if (o.team === e.team || o.dead || o.spawn > 0) continue; const dx = o.x - e.x, dz = o.z - e.z, d = hyp(dx, dz) - o.r; if (d > reach) continue; const g = Math.abs(angDiff(f, Math.atan2(dx, dz))), st = o === this.lock ? 1 : 0; if (g < 1.05 && d + g * 3 - st < as) { as = d + g * 3 - st; A = o; } }
    return A;
  },
  // tiene il colpo sul bersaglio durante la carica e anticipa il suo movimento
  track(e, a) {
    const o = a.tg, m = a.m; if (!o || o.dead || !this.ents.includes(o)) return; const d0 = hyp(o.x - e.x, o.z - e.z), t = m.k === 'shot' ? Math.min(.6, d0 / a.v) : m.k === 'bomb' ? .5 : m.k === 'leap' ? m.a : m.k === 'dash' ? Math.min(m.a, d0 / a.v) : 0;
    const x = o.x + o.vx * t, z = o.z + o.vz * t, L = Math.min(hyp(x - e.x, z - e.z), m.rng || 4); e.f = a.f = Math.atan2(x - e.x, z - e.z); a.tx = e.x + Math.sin(e.f) * L; a.tz = e.z + Math.cos(e.f) * L;
  },
  showLock() {
    const p = this.player, R = this.ring; let o = null; if (p && !p.dead && !this.over && this.cut <= 0) { o = p.act && p.act.tg && !p.act.tg.dead ? p.act.tg : null; for (let i = 0; i < 2 && !o; i++) { const m = MOVES[p.moves[i]]; if (m) o = this.aim(p, m); } } this.lock = o; R.visible = !!o; if (o) { const s = o.r * 1.45 + .25 + Math.sin(this.t * 8) * .04; R.position.set(o.x, .07, o.z); R.scale.set(s, 1, s); R.material.uniforms.p.value = this.t * 2.5; }
  },
  startAct(e, i) {
    const id = e.moves[i], m = MOVES[id]; if (!m || e.act || e.cds[i] > 0 || e.stun > 0 || e.spawn > 0) return false;
    const foe = e.team === 1, tg = e.isP ? this.aim(e, m) : e.tg; if (e.isP && (IN.x || IN.z) && !tg) e.f = Math.atan2(IN.x, IN.z);
    if (tg) e.f = Math.atan2(tg.x - e.x, tg.z - e.z);
    const S = foe ? (e.boss ? 1.55 : 1) : 1, size = .55 + .45 * e.sc, w = foe ? Math.max(e.boss ? .62 : .5, m.w * 2.3) * (e.phase > 1 ? .8 : 1) : m.w;
    const D = tg ? hyp(tg.x - e.x, tg.z - e.z) : 4, a = { m, i, ph: 'w', t: 0, w, a: m.a, r: foe ? m.r * 1.8 + .15 : m.r, f: e.f, hit: new Set(), tick: 0, size, side: e.swing = !e.swing, an: m.an, tg: e.isP ? tg : null };
    a.rng = (m.rng || 0) * (m.k === 'slash' ? size : 1) + (m.k === 'slash' ? e.r * .5 : 0); a.rad = (m.rad || 0) * (m.k === 'dash' || m.k === 'beam' ? size : S * (.7 + .3 * e.sc)) + (m.k === 'dash' ? e.r : 0); a.v = (m.v || 0) * (foe ? (m.k === 'shot' ? .52 : .72) : 1); if (foe && m.k === 'dash') a.a = m.a * 1.5;
    const L = Math.min(D, m.rng || 4); a.tx = e.x + Math.sin(e.f) * L; a.tz = e.z + Math.cos(e.f) * L; a.c = EL[m.el]; e.act = a; e.rig.act = { an: m.an, ph: 'w', t: 0, side: a.side };
    if (foe) {
      const c = '#ff3b2f', s = Math.sin(e.f), q = Math.cos(e.f), rect = (len, hw) => FX.decal(3, e.x + s * len / 2, e.z + q * len / 2, hw, len / 2, c, w, { ry: e.f });
      a.tel = m.k === 'slash' ? FX.decal(4, e.x, e.z, a.rng, a.rng, c, w, { ry: e.f, ang: m.ang }) : m.k === 'dash' ? rect(a.v * a.a + e.r, a.rad) : m.k === 'beam' ? rect(m.rng, a.rad) : m.k === 'quake' || m.k === 'spin' ? FX.decal(0, e.x, e.z, a.rad, a.rad, c, w) : m.k === 'leap' ? FX.decal(0, a.tx, a.tz, a.rad, a.rad, c, w + m.a) : null; if (m.k === 'shot' || m.k === 'bomb') e.rig.flash = .7; if (e.boss) AU.play('charge');
    }
    return true;
  },
  fire(e) {
    const a = e.act, m = a.m, s = Math.sin(e.f), c = Math.cos(e.f), foe = e.team === 1;
    if (m.k === 'slash') { FX.decal(2, e.x + s * .2, e.z + c * .2, a.rng * 1.12, a.rng * 1.12, a.c.c, .22, { ry: e.f, ang: m.ang * 1.15, y: .55 * e.sc, tilt: a.side ? .12 : -.12 }); this.push(e, s * 5.5, c * 5.5); this.area(e, e.x, e.z, a.rng, m, a, e.f, m.ang); AU.play('swing'); }
    else if (m.k === 'dash') { AU.play('dash'); e.inv = Math.max(e.inv, foe ? 0 : a.a * .7); }
    else if (m.k === 'shot') { const n = m.num || 1; for (let i = 0; i < n; i++) { const f = e.f + (n > 1 ? (i / (n - 1) - .5) * m.arc : 0) + rand(-.02, .02); this.shoot(e, m, Math.sin(f) * a.v, Math.cos(f) * a.v, m.rng / m.v * (foe ? 1.9 : 1)); } if (e.boss && e.phase) for (let i = 0; i < 8; i++) { const f = e.f + i * TAU / 8 + .4; this.shoot(e, m, Math.sin(f) * a.v * .8, Math.cos(f) * a.v * .8, 1.6); } this.push(e, -s * 2, -c * 2); AU.play('shot'); }
    else if (m.k === 'bomb') { const n = e.boss ? 3 + e.phase : 1; for (let i = 0; i < n; i++) { const ox = i ? rand(-3.5, 3.5) : 0, oz = i ? rand(-3.5, 3.5) : 0, T = foe ? .95 : .5, tx = a.tx + ox, tz = a.tz + oz; FX.shots.push({ e, m, x: e.x, y: .8 * e.sc, z: e.z, x0: e.x, z0: e.z, tx, tz, T, t: 0, bomb: 1, ball: 1, sz: 1 * a.size, c: col(a.c.c), rad: a.rad, vx: tx - e.x, vz: tz - e.z }); FX.decal(0, tx, tz, a.rad, a.rad, foe ? '#ff3b2f' : a.c.l, T, { a: foe ? 1 : .55 }); } AU.play('bomb'); }
    else if (m.k === 'beam') { a.beam = FX.decal(6, e.x, e.z, a.rad * 1.5, m.rng / 2, a.c.c, a.a, { ry: e.f, y: .6 * e.sc }); AU.play('spark'); }
    else if (m.k === 'quake') { this.boom(e, e.x, e.z, a.rad, m, a); }
    else if (m.k === 'leap') { a.sx = e.x; a.sz = e.z; e.inv = Math.max(e.inv, foe ? 0 : a.a * .85); AU.play('dash'); }
    else if (m.k === 'spin') { AU.play('dash'); }
  },
  boom(e, x, z, rad, m, a) { const c = EL[m.el]; FX.decal(1, x, z, rad * 1.1, rad * 1.1, c.c, .42); FX.decal(1, x, z, rad * .75, rad * .75, c.l, .5); FX.confetti(x, .3, z, [c.c, c.l, c.d, '#fff'], 22, 7, .2); this.area(e, x, z, rad, m, a); this.addShake(e.boss ? .5 : .22); AU.play('quake'); },
  shoot(e, m, vx, vz, life) { const c = EL[m.el]; FX.shots.push({ e, m, x: e.x + vx * .03, y: .55 * e.sc, z: e.z + vz * .03, vx, vz, t: 0, T: life, c: col(c.c), sz: (e.boss ? 1.5 : 1) * (m.sz || 1), hit: new Set(), ball: m.el === 'selce' || m.el === 'linfa' || m.el === 'marea' }); },
  area(e, x, z, rad, m, a, f, ang) { for (const o of this.foes(e)) { const dx = o.x - x, dz = o.z - z, d = hyp(dx, dz); if (d - o.r > rad || a.hit.has(o)) continue; if (ang && d > o.r + .4 && Math.abs(angDiff(f, Math.atan2(dx, dz))) > ang + .2) continue; a.hit.add(o); this.hit(e, o, m, dx / (d || 1), dz / (d || 1)); } },
  push(e, x, z) { e.kx += x; e.kz += z; },
  addShake(v) { if (SAVE.opt.shake) this.shake = Math.min(.8, this.shake + v); },
  hit(e, o, m, dx, dz) {
    if (o.inv > 0 || o.dead || this.over) { return; }
    const el = elMult(m.el, o.el), crit = Math.random() < (e.mon.t === 'filigrana' ? .24 : .08), base = (e.team === 1 ? foePw(m) : m.pw) * e.atk * el * (m.el === e.el ? 1.15 : 1) * rand(.92, 1.08) * (crit ? 1.7 : 1); const v = Math.max(1, Math.round(base)); o.hp -= v; o.showHp = 3; o.rig.flash = 1; o.rig.squash(-3.4); const c = EL[m.el];
    const front = Math.cos(angDiff(o.f, Math.atan2(dx, dz))); o.rig.knock((o.boss ? .8 : 3) * front); const kb = m.kb * (o.boss ? .08 : o.role ? o.role.kb || 1 : 1) * (o.isP ? .7 : 1); this.push(o, dx * kb, dz * kb);
    FX.num(o.x, o.rig.h * o.sc + .3, o.z, v, o.isP ? 'hurt' : crit ? 'crit' : el > 1 ? 'sup' : el < 1 ? 'low' : ''); FX.confetti(o.x - dx * o.r * .5, .6 * o.sc, o.z - dz * o.r * .5, [c.c, c.l, '#fff'], crit || el > 1 ? 12 : 6, 5); FX.decal(1, o.x, o.z, .9 * o.sc, .9 * o.sc, el > 1 ? c.l : '#ffffff', .2, { y: .6 });
    if (o.isP) { o.inv = .55; o.T.hp = Math.max(0, o.hp); o.stun = .12; if (o.act && o.act.ph === 'w') this.stopAct(o); this.combo = 0; this.addShake(.28); this.stop = Math.max(this.stop, .05); AU.play('hurt'); UI.hurt(); UI.team(); if (o.hp <= 0) this.fall(o); return; }
    if (e.team === 0) { this.idle = 0; this.combo++; this.comboT = 2.4; this.maxCombo = Math.max(this.maxCombo, this.combo); this.gauge = Math.min(100, this.gauge + (e.ally ? .2 : Math.min(5, m.pw * .17))); if (e.isP) { this.stop = Math.max(this.stop, m.pw >= 14 || crit ? .06 : .028); this.addShake(m.pw >= 14 || crit ? .14 : .05); } }
    if (!o.boss && !(o.elite && Math.random() < .6)) { o.stun = Math.max(o.stun, .24); if (o.act && o.act.ph === 'w') this.stopAct(o); }
    AU.play(crit || m.pw >= 16 ? 'big' : 'hit'); if (o.hp <= 0) this.fall(o, e, dx, dz);
    else if (o.boss) { const ph = o.hp < o.maxHp * .33 ? 2 : o.hp < o.maxHp * .66 ? 1 : 0; if (ph > o.phase) { o.phase = ph; this.stopAct(o); o.inv = 1; o.cd = 1.4; o.rig.squash(6); this.addShake(.6); AU.play('warn'); FX.decal(1, o.x, o.z, 6, 6, EL[o.el].l, .6); this.spawnWave({ piccolo: 3 + ph }, .2); const P = this.player, d = hyp(P.x - o.x, P.z - o.z) || 1; if (d < 6) this.push(P, (P.x - o.x) / d * 14, (P.z - o.z) / d * 14); } }
  },
  stopAct(e) { const a = e.act; if (!a) return; if (a.tel) a.tel.live = Math.min(a.tel.live, .01); if (a.beam) a.beam.live = .01; e.cds[a.i] = a.m.cd * .5; e.act = null; e.rig.act = null; e.y = 0; },
  fall(o, e, dx = 0, dz = 0) {
    this.stopAct(o); o.dead = .001; o.hp = 0; const c = EL[o.el]; FX.confetti(o.x, .6 * o.sc, o.z, [c.c, c.l, c.d, '#fff'], o.boss ? 90 : 14, o.boss ? 11 : 6, .22); AU.play(o.boss ? 'big' : 'ko');
    if (o.isP) { this.teamKo++; this.slow = .5; this.addShake(.4); this.pend = .9; return; } if (o.ally) return;
    this.kos++; this.push(o, dx * 5, dz * 5); this.gauge = Math.min(100, this.gauge + (o.role ? 1 + o.role.st * .7 : 3)); if (e && e.mon.t === 'riciclata' && e.isP) this.heal(.03);
    const n = o.boss ? 30 : Math.max(1, Math.round(o.role.st * rand(.7, 1.3))); for (let i = 0; i < n; i++) this.drop(FX.stars, o); if (!o.boss && Math.random() < o.role.gl) this.drop(FX.glues, o);
    const need = !this.endless && this.idx === 0 ? 2 : 1, last = this.lastRoom && !this.queue.length && this.foes(this.player).length === 0; let sheet = o.boss ? (!SAVE.seen[o.mon.sp] || Math.random() < .35) : Math.random() < o.role.sh; if (!o.boss && last && this.drops < need) sheet = true; if (this.idx === 0 && this.kos === 6 && !this.drops && !this.endless) sheet = true; if (this.drops >= 8) sheet = false; if (o.mon.g) sheet = true; if (sheet) this.dropSheet(o);
    if (o.boss) { this.bossE = null; this.slow = 1; this.stop = .12; this.addShake(.8); this.queue = []; for (const q of this.foes(this.player)) if (q !== o) { q.hp = 0; this.fall(q); } UI.boss(null); }
  },
  drop(list, o) { const a = rand(TAU), v = rand(1.5, 5); list.push({ x: o.x, y: .5, z: o.z, vx: Math.sin(a) * v, vz: Math.cos(a) * v, vy: rand(3, 6), t: rand(3), age: 0 }); },
  dropSheet(o) { this.drops++; const m = new THREE.Mesh(this.sheetG[o.el], this.sheetM); m.castShadow = true; GFX.play.add(m); const mon = genMon(o.mon.sp, this.pow * (o.boss ? 1.12 : 1), { g: o.mon.g }); this.sheets.push({ o: m, mon, x: o.x, z: o.z, y: 1, vy: 6, t: 0 }); const d = FX.decal(5, o.x, o.z, 1, 1, EL[o.el].l, 60, { spin: 1.5 }); if (d) d.tagS = this.sheets[this.sheets.length - 1]; },
  heal(f) { const T = this.team[this.ti], v = Math.round(T.max * f); if (T.hp <= 0) return; T.hp = this.player.hp = Math.min(T.max, T.hp + v); FX.num(this.player.x, 1.7, this.player.z, '+' + v, 'heal'); UI.team(); },
  rally() {
    if (this.gauge < 100 || this.over || this.player.dead) return; this.gauge = 0; const P = this.player; AU.play('rally'); this.slow = .35; this.addShake(.4); FX.decal(1, P.x, P.z, 7, 7, '#ffe27a', .6); FX.confetti(P.x, 1, P.z, ELS.map(e => EL[e].c), 60, 10, .22); this.heal(.2);
    this.area(P, P.x, P.z, 5.5, { pw: 22, el: 'carta', kb: 14 }, { hit: new Set() }); this.team.forEach((T, i) => { if (i === this.ti) return; const e = new Ent(T.mon, 0, { ally: 1, life: 11, atk: .7, spawn: .35 }); e.x = P.x + (i % 2 ? 1.6 : -1.6); e.z = P.z + .6; e.inv = 99; e.rig.flat = 1; GFX.play.add(e.rig.obj); this.ents.push(e); });
  },
  // --- ondate
  spawnFoe(sp, o = {}) {
    const shiny = o.g !== undefined ? o.g : Math.random() < SHINY_P ? 1 : 0; if (shiny) AU.play('shiny');
    const r = this.room, P = this.player; let x, z, k = 0; do { x = r.x + rand(-.85, .85) * r.w; z = r.z + rand(-.85, .85) * r.h; k++; } while (k < 40 && (sdBox(x, z, r) > -1.2 || hyp(x - P.x, z - P.z) < 3.6 || this.level.cols.some(c => hyp(c.x - x, c.z - z) < c.r + .7)));
    if (o.boss) { x = r.x; z = r.z - r.h * .3; } const Q = o.boss ? null : ROLES[o.role || 'base'], el = o.role === 'elite', mon = genMon(sp, this.pow, { exact: 1, t: 'liscia', g: shiny, m: o.boss ? SPECIES[sp].mv : Q.far ? SPECIES[sp].mv.filter(isFar).slice(0, 2) : undefined });
    const e = new Ent(mon, 1, o.boss ? { boss: 1, sc: 1.75, hp: this.endless ? 6.5 : 8 + this.world * .7, atk: .45 + foeAtk(this.lv, IN.touch), spd: .5, spawn: 1.1, moves: SPECIES[sp].mv } : { elite: el, sc: Q.sc, hp: Q.hp, atk: Q.atk * foeAtk(this.lv, IN.touch), spd: rand(...Q.spd), spawn: rand(.35, .5) }); e.role = Q; e.x = x; e.z = z; e.f = Math.atan2(P.x - x, P.z - z); e.rig.flat = 1; e.room = r; GFX.play.add(e.rig.obj); this.ents.push(e); FX.decal(1, x, z, 1.4 * e.sc, 1.4 * e.sc, EL[e.el].l, .5); return e;
  },
  // q = quanti nemici per tipo; i tiratori sono scelti tra le specie che hanno una mossa da lontano
  spawnWave(q, d = .1) { const W = this.level.W; let i = 0; for (const role in q) for (let n = Math.floor(q[role] + Math.random()); n > 0; n--) { const far = ROLES[role].far, ok = l => far ? l.filter(s => SPECIES[s].mv.some(isFar)) : l, ex = ok(W.extra); this.queue.push({ t: i++ * d + rand(.05), sp: ex.length && Math.random() < .16 ? pick(ex) : pick(ok(W.mobs)), role }); } },
  // un tipo di ondata diverso dal precedente, tra quelli già incontrabili a questo livello
  nextGroup() { const k = pick(Object.keys(GROUPS).filter(g => GROUPS[g].da <= this.lv && g !== this.lastG)); this.lastG = k; this.spawnWave(GROUPS[k].q(this.lv)); },
  startRoom(r) {
    this.room = r; this.idle = 0; this.level.lock = r; AU.play('gate'); this.arrow.visible = false; this.lastRoom = r.i === this.level.rooms.length - 1; this.waves = r.type === 'fight' ? 2 + (this.idx > 7 && Math.random() < .5 ? 1 : 0) : 0;
    if (r.type === 'boss') this.bossIn(this.level.W.boss); else if (r.type === 'fight') { this.waves--; this.nextGroup(); } if (!SAVE.hint && r.i === 1) UI.hint(IN.touch ? 'Quando compare il rosso a terra, schiva con il pulsante a freccia' : 'Quando compare il rosso a terra, schiva con Spazio');
  },
  bossIn(sp) { const b = this.spawnFoe(sp, { boss: 1 }); b.cd = 1.2; this.bossE = b; this.cut = 2.1; AU.play('warn'); AU.setSong('w' + this.world, true); UI.banner(b.sp.n, 'Guardiano della pagina', 2); UI.boss(b); },
  nextEndless() { this.wave++; this.lv = Math.min(14, this.wave * .7); this.pow *= 1.055; UI.banner('Ondata ' + this.wave, this.wave % 5 === 0 ? 'Arriva un guardiano' : '', 1); if (this.wave > 1) this.heal(.12); if (this.wave % 5 === 0) this.bossIn(pick(WORLDS).boss); else { AU.setSong('w' + this.world); const keep = this.level.W; this.level.W = { ...keep, mobs: pick(WORLDS).mobs, extra: pick(WORLDS).mobs }; this.nextGroup(); if (this.wave > 3) this.nextGroup(); if (this.wave > 12) this.nextGroup(); this.level.W = keep; } },
  clearRoom() {
    const r = this.room; r.done = true; this.room = null; this.level.lock = null; AU.play('clear'); AU.play('gate'); FX.confetti(this.player.x, 1.5, this.player.z, ELS.map(e => EL[e].l), 30, 7); for (const l of [FX.stars, FX.glues]) l.forEach(s => s.pull = 1); this.sheets.forEach(s => s.pull = 1);
    if (r.i === this.level.rooms.length - 1) { this.over = .001; this.won = true; AU.play('win'); UI.banner('Pagina completata', '', 2.4); if (!SAVE.hint) { SAVE.hint = 1; persist(); } } else UI.banner('Via libera', '', .8);
  },
  lose() { this.over = .001; this.won = false; AU.play('lose'); UI.banner(this.endless ? 'Fine della tempesta' : 'Squadra spianata', '', 2); },
  finish() {
    for (const s of this.sheets) if (s.mon.g) this.loot.push(s.mon); // uno shiny battuto non si perde mai, nemmeno se il foglio è rimasto a terra
    const med = this.won ? 1 + (this.teamKo === 0 ? 1 : 0) + (this.time < 60 + 32 * this.level.rooms.length ? 1 : 0) : 0, got = this.loot.map(addMon), coins = Math.round(this.coins * (1 + (this.won ? .5 : 0))); SAVE.coins += coins;
    let first = false; if (this.won && !this.endless) { first = !SAVE.med[this.idx]; SAVE.med[this.idx] = Math.max(SAVE.med[this.idx] || 0, med); SAVE.open = Math.max(SAVE.open, this.idx + 1); } const rec = this.endless && this.wave - 1 > SAVE.best; if (rec) SAVE.best = this.wave - 1; for (const m of got) if (SAVE.team.length < 3) SAVE.team.push(m.id); persist();
    const R = { won: this.won, endless: this.endless, wave: this.wave - 1, rec, med, got, coins, kos: this.kos, combo: this.maxCombo, time: this.time, world: this.world, stage: this.stage, first }; this.end(); UI.result(R);
  },
  // ============ ciclo
  update(raw) {
    if (!this.on || this.paused) return; let dt = raw; this.t += raw; if (this.stop > 0) { this.stop -= raw; dt = raw * .06; } if (this.slow > 0) { this.slow -= raw; dt *= .35; } const P = this.player, L = this.level; this.time += this.over ? 0 : dt;
    for (const k of ['swapCd', 'dodgeCd', 'dodge']) this[k] = Math.max(0, this[k] - dt); if (this.cut > 0) this.cut -= raw; if ((this.comboT -= dt) <= 0) this.combo = 0; this.team.forEach(T => { T.cds[0] = Math.max(0, T.cds[0] - dt); T.cds[1] = Math.max(0, T.cds[1] - dt); });
    // comandi
    if (!P.dead && !this.over && this.cut <= 0 && P.spawn <= 0) {
      for (let i = 0; i < 3; i++) if (IN.took('s' + i)) this.swap(i); for (const [k, d] of [['next', 1], ['prev', 2]]) if (IN.took(k)) { for (let j = 1; j < 3; j++) { const q = (this.ti + d * j) % 3; if (this.team[q] && this.team[q].hp > 0) { this.swap(q); break; } } } if (IN.took('r')) this.rally(); const p = this.player;
      if (IN.took('d') && this.dodgeCd <= 0 && p.stun <= 0 && !(p.act && p.act.ph === 'a' && p.act.m.k === 'leap')) { this.stopAct(p); const f = IN.x || IN.z ? Math.atan2(IN.x, IN.z) : p.f; p.f = f; this.dodge = .24; this.dodgeCd = .5; p.inv = Math.max(p.inv, .3); p.dx = Math.sin(f); p.dz = Math.cos(f); p.rig.squash(4); AU.play('dash'); FX.confetti(p.x, .2, p.z, ['#fff', L.W.rim], 7, 3); }
      const A = IN.held.a || IN.tap.a, Bb = IN.held.b || IN.tap.b; if (!p.act && this.dodge <= 0 && p.stun <= 0) { if (Bb && this.startAct(p, 1)) IN.tap.b = 0; else if (A && this.startAct(p, 0)) IN.tap.a = 0; }
    }
    if (!IN.held.a) IN.tap.a = 0; if (!IN.held.b) IN.tap.b = 0;
    // stanze
    if (!this.over && !this.player.dead) {
      if (!this.room) { for (const r of L.rooms) if (!r.done && sdBox(this.player.x, this.player.z, r) < -1.5) { this.startRoom(r); break; } }
      else if (!this.queue.length && this.cut <= 0 && this.waves < 1 && !this.ents.some(e => e.team === 1 && !e.dead)) { if (this.endless) { if ((this.gapT = (this.gapT || 0) + dt) > (this.wave ? 1.1 : .6)) { this.gapT = 0; this.nextEndless(); } } else this.clearRoom(); }
      // la seconda ondata arriva quando ne resta uno solo, senza tempi morti
      if (this.room && this.waves > 0 && !this.queue.length && this.ents.filter(e => e.team === 1 && !e.dead).length < 2) { this.waves--; this.nextGroup(); }
    }
    for (let i = this.queue.length - 1; i >= 0; i--) { const q = this.queue[i]; if ((q.t -= dt) <= 0 && this.ents.length < 26) { this.queue.splice(i, 1); this.spawnFoe(q.sp, { role: q.role }); } }
    if (this.pend > 0 && (this.pend -= dt) <= 0) { const n = this.team.findIndex(T => T.hp > 0); if (n < 0) this.lose(); else { this.player.dead = 0; this.swapCd = 0; const i = n; this.ti = -1; this.swap(i); this.player.inv = 1.6; } }
    if (this.over) { this.over += raw; if (this.over > 2.9) { this.finish(); return; } }
    // nessun colpo a segno da un po': i nemici rimasti si ripiegano accanto al giocatore
    if (this.room && !this.over && !this.player.dead && this.cut <= 0 && (this.idle += dt) > 12) { this.idle = 0; const p = this.player; for (const e of this.foes(p)) if (!e.boss) { const a = rand(TAU); this.stopAct(e); e.x = lerp(p.x, this.room.x, .3) + Math.sin(a) * 2.6; e.z = lerp(p.z, this.room.z, .3) + Math.cos(a) * 2.6; L.constrain(e, e.r, e.room); e.spawn = e.spawn0 = .5; e.rig.flat = 1; FX.decal(1, e.x, e.z, 1.4, 1.4, EL[e.el].l, .5); } }
    this.attackers = 0; for (const e of this.ents) if (e.team === 1 && e.act && !e.dead && e.act.ph !== 'r') this.attackers++;
    for (let i = this.ents.length - 1; i >= 0; i--) this.step(this.ents[i], dt, i); for (const e of this.ents) if (e.mon.g && e.team === 1 && !e.dead) FX.sparkle(e.x, e.y, e.z, e.r * 1.5, e.rig.h * e.sc, this.t); for (const s of this.sheets) if (s.mon.g) FX.sparkle(s.x, s.y - .5, s.z, .7, 1.1, this.t); this.separate(); this.shots(dt); this.pickups(dt); L.update(dt); this.showLock(); this.camera(raw);
    // freccia verso la prossima stanza
    const nx = !this.room && !this.over && L.rooms.find(r => !r.done); this.arrow.visible = !!nx; if (nx) { const p = this.player, h = L.halls[nx.i - 1], g = L.rooms[nx.i - 1].gates.slice(-1)[0], t = sdBox(p.x, p.z, h) < 0 || !g ? nx : hyp(g.x - p.x, g.z - p.z) < 1.5 ? nx : g, f = Math.atan2(t.x - p.x, t.z - p.z), k = 1.7 + Math.sin(this.t * 7) * .15; this.arrow.position.set(p.x + Math.sin(f) * k, .12, p.z + Math.cos(f) * k); this.arrow.rotation.y = f; }
    UI.hud();
  },
  step(e, dt, idx) {
    const L = this.level; e.showHp -= dt; e.inv = Math.max(0, e.inv - dt); e.stun = Math.max(0, e.stun - dt); if (!e.isP) for (let i = 0; i < 4; i++) e.cds[i] = Math.max(0, (e.cds[i] || 0) - dt);
    if (e.dead) {
      e.dead += dt; e.rig.act = null; e.rig.flat = smooth(e.dead / .2) * .97; e.rig.update(dt, { spin: e.dead * 5 * (1 - e.rig.flat) }); const k = Math.exp(-5 * dt); e.kx *= k; e.kz *= k; e.x += e.kx * dt; e.z += e.kz * dt; L.constrain(e, e.r, e.room); e.rig.obj.position.set(e.x, .03 + Math.max(0, e.dead - .5) * 1.5, e.z); if (e.dead > .5) e.rig.obj.scale.setScalar(e.sc * Math.max(.01, 1 - (e.dead - .5) * 3.4)); if (e.dead > .78 && !e.isP) { e.rig.free(); this.ents.splice(idx, 1); } return;
    }
    if (e.spawn > 0) { e.spawn -= dt; const q = clamp(1 - e.spawn / e.spawn0, 0, 1); e.rig.flat = q >= 1 ? 0 : 1 - outBack(q); e.rig.update(dt, { spin: (1 - q) * 5 }); e.rig.obj.position.set(e.x, .02, e.z); e.rig.obj.rotation.y = e.f; if (e.spawn <= 0) { e.rig.flat = 0; e.rig.squash(3); FX.confetti(e.x, .3, e.z, [EL[e.el].l, '#fff'], 5, 3); } return; }
    let mx = 0, mz = 0, sp = e.spd, tf = null; const a = e.act, frozen = this.cut > 0 || (this.over && !e.isP);
    if (e.life) { e.life -= dt; if (e.life <= 0) { FX.confetti(e.x, .6, e.z, [EL[e.el].c, '#fff'], 14, 5); e.rig.free(); this.ents.splice(idx, 1); return; } }
    if (e.isP) { if (!this.over && this.cut <= 0) { mx = IN.x; mz = IN.z; } if (a) { const s = a.ph === 'r' ? .55 : .3; mx *= s; mz *= s; } else if (mx || mz) tf = Math.atan2(mx, mz); } else if (!frozen && e.stun <= 0) [mx, mz, tf] = this.ai(e, dt); 
    if (e.stun > 0) { mx = mz = 0; }
    if (e.isP && this.dodge > 0) { e.vx = e.dx * 15; e.vz = e.dz * 15; } else { const k = 1 - Math.exp(-(e.isP ? 16 : 9) * dt); e.vx += (mx * sp - e.vx) * k; e.vz += (mz * sp - e.vz) * k; }
    if (a) this.runAct(e, a, dt); const kd = Math.exp(-7 * dt); e.kx *= kd; e.kz *= kd; e.x += (e.vx + e.kx) * dt; e.z += (e.vz + e.kz) * dt; if (!e.act || e.act.m.k !== 'leap' || e.act.ph !== 'a') L.constrain(e, e.r, e.team === 1 ? e.room : this.room); if (e.isP) this.unjam(e, mx || mz, dt);
    const f0 = e.f; if (tf !== null && !e.act) e.f = dampAng(e.f, tf, e.isP ? 20 : 8, dt); const v = hyp(e.vx, e.vz), tr = clamp(-angDiff(f0, e.f) / Math.max(dt, .001) * .025, -.3, .3); e.turn = tr;
    e.rig.update(dt, { speed: Math.min(1, v / (e.isP ? sp : sp * .9)), rate: e.boss ? .62 : e.isP ? 1.12 : .9, turn: tr, air: e.y / e.sc, stun: e.stun > 0, cheer: this.over > .6 && this.won && e.team === 0, spin: e.isP && this.dodge > 0 ? (1 - this.dodge / .24) * TAU : 0 });
    const o = e.rig.obj; o.position.set(e.x + (e.stun > 0 ? Math.sin(this.t * 90) * .04 : 0), 0, e.z); o.rotation.y = e.f; e.rig.mesh.visible = !(e.isP && e.inv > 0 && this.dodge <= 0 && !e.act && Math.sin(this.t * 50) > .3);
    if (e.team === 1 && !e.boss && (e.showHp > 0 || e.elite) && e.hp < e.maxHp) FX.bar(e.x, e.rig.h * e.sc + .32 + e.y, e.z, e.hp / e.maxHp, e.elite ? 1.3 : .95, _hpc.e); if (e.isP) FX.bar(e.x, e.rig.h + .42 + e.y + e.rig.by, e.z, e.hp / e.maxHp, 1.15, _hpc.p);
  },
  // incastrato tra due ostacoli: se spinge e non si muove, per un attimo gli arredi non lo fermano
  unjam(e, push, dt) {
    if (e.ghost > 0) { e.ghost -= dt; return; } if (!push || this.dodge > 0 || hyp(e.x - e.jx, e.z - e.jz) > .25) { e.jx = e.x; e.jz = e.z; e.jam = 0; return; } if ((e.jam += dt) < .5) return; e.jam = 0;
    const L = this.level, n = L.cols.filter(c => hyp(e.x - c.x, e.z - c.z) < c.r + e.r * .8 + .1).length + (L.sdf(e.x, e.z, this.room) > -e.r * .7 - .1 ? 1 : 0); if (n > 1) e.ghost = .4;
  },
  runAct(e, a, dt) {
    const m = a.m, dur = a.ph === 'w' ? a.w : a.ph === 'a' ? a.a : a.r; if (a.tg && a.ph === 'w') this.track(e, a); a.t += dt; const q = Math.min(1, a.t / dur), s = Math.sin(e.f), c = Math.cos(e.f);
    if (a.ph === 'a') {
      if (m.k === 'dash') { e.vx = s * a.v; e.vz = c * a.v; this.area(e, e.x, e.z, a.rad, m, a); if ((a.tick -= dt) <= 0) { a.tick = .035; FX.confetti(e.x - s * .4, .4 * e.sc, e.z - c * .4, [a.c.c, a.c.l], 2, 2); } }
      else if (m.k === 'leap') { const k = smooth(q); e.x = lerp(a.sx, a.tx, k); e.z = lerp(a.sz, a.tz, k); e.y = Math.sin(q * Math.PI) * 2.6; e.vx = e.vz = 0; }
      else if (m.k === 'spin') { if ((a.tick -= dt) <= 0) { a.tick = .12; a.hit.clear(); this.area(e, e.x, e.z, a.rad, m, a); FX.decal(2, e.x, e.z, a.rad * 1.05, a.rad * 1.05, a.c.c, .24, { ry: rand(TAU), ang: 2.4, y: rand(.3, .8) * e.sc, follow: e }); if (e.team === 0) AU.play('swing'); } if (e.team === 1) { e.vx = s * 3; e.vz = c * 3; } }
      else if (m.k === 'beam') { if (a.tg && !a.tg.dead) e.f = dampAng(e.f, Math.atan2(a.tg.x - e.x, a.tg.z - e.z), 7, dt); if (a.beam) a.beam.o.rotation.y = e.f; if (a.beam) a.beam.o.position.set(e.x + s * (m.rng / 2 + e.r * .6), .6 * e.sc, e.z + c * (m.rng / 2 + e.r * .6)); if ((a.tick -= dt) <= 0) { a.tick = .1; for (const o of this.foes(e)) { const dx = o.x - e.x, dz = o.z - e.z, al = dx * s + dz * c, ac = Math.abs(dx * c - dz * s); if (al > 0 && al < m.rng + o.r && ac < a.rad + o.r * .8) this.hit(e, o, m, s, c); } const d = rand(1, m.rng); FX.confetti(e.x + s * d, .6, e.z + c * d, [a.c.c, a.c.l], 2, 3); if (e.team === 0) AU.play('spark'); } e.vx = e.vz = 0; }
    } else if (e.team === 1 && a.ph === 'w') { e.vx *= .8; e.vz *= .8; }
    e.rig.act.ph = a.ph; e.rig.act.t = q;
    if (q >= 1) { a.t = 0; if (a.ph === 'w') { a.ph = 'a'; this.fire(e); } else if (a.ph === 'a') { if (m.k === 'leap') { e.y = 0; e.x = a.tx; e.z = a.tz; this.level.constrain(e, e.r, e.room || this.room); e.rig.squash(-6); this.boom(e, e.x, e.z, a.rad, m, a); } if (m.k === 'dash') { e.vx *= .3; e.vz *= .3; } a.ph = 'r'; } else { e.act = null; e.rig.act = null; e.cds[a.i] = m.cd * (e.mon.t === 'carbone' ? .7 : 1); if (!e.isP) { e.cd = e.ally ? rand(.05, .3) : e.boss ? rand(.45, 1) * (1 - e.phase * .2) : rand(1, 2.3) * (1 - this.lv * .028); e.nx = Math.random() * e.moves.length | 0; } } }
  },
  ai(e, dt) {
    if (e.act) return [0, 0, null]; if (!e.tg || e.tg.dead || !this.ents.includes(e.tg) || (e.think -= dt) <= 0) { e.tg = this.nearest(e) || null; e.think = rand(.5, 1.1); if (Math.random() < .3) e.side *= -1; }
    const t = e.tg; if (!t) { if (e.ally) { const P = this.player, dx = P.x - e.x, dz = P.z - e.z, d = hyp(dx, dz); return d > 2.2 ? [dx / d, dz / d, Math.atan2(dx, dz)] : [0, 0, null]; } return [0, 0, null]; }
    const dx = t.x - e.x, dz = t.z - e.z, d = hyp(dx, dz) || 1, f = Math.atan2(dx, dz), m = MOVES[e.moves[e.nx]] || MOVES[e.moves[e.nx = 0]], want = RANGE[m.k] * (.6 + .4 * e.sc) + t.r + e.r * .6; e.cd -= dt;
    if (d < want && e.cd <= 0 && (e.ally || e.boss || this.attackers < 2 + (this.idx > 4 ? 1 : 0) + (this.idx > 10 ? 1 : 0))) { e.f = f; if (this.startAct(e, e.nx)) { this.attackers++; return [0, 0, null]; } e.nx = (e.nx + 1) % e.moves.length; }
    const X = dx / d, Z = dz / d, ready = e.cd <= .3 || e.ally || e.boss, keep = ready ? want * .8 : Math.max(want, 3.1), go = clamp((d - keep) * 1.2, -.7, 1), st = ready ? .15 : .5; return [X * go - Z * e.side * st, Z * go + X * e.side * st, f];
  },
  separate() { const E = this.ents; for (let i = 0; i < E.length; i++) { const a = E[i]; if (a.dead || a.spawn > 0 || a.y > .5) continue; for (let j = i + 1; j < E.length; j++) { const b = E[j]; if (b.dead || b.spawn > 0 || b.y > .5) continue; const dx = b.x - a.x, dz = b.z - a.z, m = (a.r + b.r) * .86, d2 = dx * dx + dz * dz; if (d2 >= m * m) continue; if ((a.isP && this.dodge > 0) || (b.isP && this.dodge > 0) || (a.team !== b.team && ((a.act && a.act.m.k === 'dash') || (b.act && b.act.m.k === 'dash')))) continue; const d = Math.sqrt(d2) || .01, p = (m - d) * .5, wa = a.boss ? .05 : a.isP ? .35 : 1, wb = b.boss ? .05 : b.isP ? .35 : 1, s = 2 / (wa + wb); a.x -= dx / d * p * wa * s; a.z -= dz / d * p * wa * s; b.x += dx / d * p * wb * s; b.z += dz / d * p * wb * s; } } },
  shots(dt) {
    const S = FX.shots; for (let i = S.length - 1; i >= 0; i--) {
      const s = S[i]; s.t += dt; if (s.bomb) { const q = s.t / s.T; s.x = lerp(s.x0, s.tx, q); s.z = lerp(s.z0, s.tz, q); s.y = .6 + Math.sin(q * Math.PI) * 3; if (q >= 1) { S.splice(i, 1); this.boom(s.e, s.tx, s.tz, s.rad, s.m, { hit: new Set() }); } continue; }
      s.x += s.vx * dt; s.z += s.vz * dt; let gone = s.t > s.T || this.level.sdf(s.x, s.z, this.room) > .6 || this.level.cols.some(c => hyp(c.x - s.x, c.z - s.z) < c.r * .8); if (Math.random() < dt * 22) FX.confetti(s.x, s.y, s.z, [EL[s.m.el].l], 1, 1, .1);
      if (!gone) for (const o of this.foes(s.e)) { if (s.hit.has(o) || o.y > 1.2) continue; const dx = o.x - s.x, dz = o.z - s.z; if (hyp(dx, dz) < o.r + .28 * s.sz) { const v = hyp(s.vx, s.vz); if (o.inv > 0) continue; this.hit(s.e, o, s.m, s.vx / v, s.vz / v); if (s.m.pierce) { s.hit.add(o); continue; } gone = true; break; } }
      if (gone) { FX.confetti(s.x, s.y, s.z, [EL[s.m.el].c, EL[s.m.el].l], 4, 3, .12); S.splice(i, 1); }
    }
  },
  pickups(dt) {
    const P = this.player; if (P.dead) return; const mv = (l, f) => { for (let i = l.length - 1; i >= 0; i--) { const s = l[i]; s.t += dt; s.age += dt; const dx = P.x - s.x, dz = P.z - s.z, d = hyp(dx, dz); if (s.age > .45 && (d < 2.6 || s.pull)) { const v = 9 + s.age * 5; s.x += dx / (d || 1) * Math.min(d, v * dt); s.z += dz / (d || 1) * Math.min(d, v * dt); s.y = damp(s.y, .3, 8, dt); if (d < .6) { l.splice(i, 1); f(); } } else { s.vy -= 20 * dt; s.y += s.vy * dt; if (s.y < 0) { s.y = 0; s.vy *= -.45; s.vx *= .6; s.vz *= .6; } s.x += s.vx * dt; s.z += s.vz * dt; const kk = Math.exp(-2 * dt); s.vx *= kk; s.vz *= kk; this.level.constrain(s, .3, null); } } };
    mv(FX.stars, () => { this.coins += 1 + (this.idx / 4 | 0); AU.play('star'); }); mv(FX.glues, () => { this.heal(.22); AU.play('heal'); });
    for (let i = this.sheets.length - 1; i >= 0; i--) { const s = this.sheets[i]; s.t += dt; s.vy -= 14 * dt; s.y = Math.max(.75, s.y + s.vy * dt); const dx = P.x - s.x, dz = P.z - s.z, d = hyp(dx, dz); if (s.t > .8 && (d < 2.4 || s.pull)) { s.x += dx / (d || 1) * Math.min(d, 10 * dt); s.z += dz / (d || 1) * Math.min(d, 10 * dt); } s.o.position.set(s.x, s.y + Math.sin(s.t * 3) * .1, s.z); s.o.rotation.set(-.5, Math.sin(s.t * 2) * .7, .3 + Math.sin(s.t * 1.4) * .2); if (s.t > .7 && d < 1) { s.o.removeFromParent(); this.sheets.splice(i, 1); this.loot.push(s.mon); AU.play('sheet'); FX.confetti(s.x, 1, s.z, [EL[SPECIES[s.mon.sp].el].c, '#fff', '#ffe27a'], 24, 6); UI.toast(s.mon); } }
    for (const d of FX.decals) if (d.tagS) { if (!this.sheets.includes(d.tagS)) { d.tagS = null; d.live = .01; } else d.o.position.set(d.tagS.x, .05, d.tagS.z); }
  },
  camera(dt) {
    const P = this.player, C = this.cam; let tx = P.x + P.vx * .16, tz = P.z + P.vz * .12, k = 1; if (this.room) { tx = lerp(tx, this.room.x, .22); tz = lerp(tz, this.room.z, .2); } if (this.bossE) { k = 1.28; if (this.cut > .35) { tx = this.bossE.x; tz = this.bossE.z; k = .74; } else { tx = lerp(tx, this.bossE.x, .35); tz = lerp(tz, this.bossE.z, .5) - 1.6; } } if (this.over && this.won) { k = .72; tx = P.x; tz = P.z; }
    C.x = damp(C.x, tx, this.cut > 0 ? 4 : 6.5, dt); C.z = damp(C.z, tz, this.cut > 0 ? 4 : 6.5, dt); C.k = damp(C.k, k, 3.2, dt); this.shake = Math.max(0, this.shake - dt * 1.9); const s = this.shake * this.shake * 1.3, t = this.t, z = C.k * GFX.zoom; GFX.cam.position.set(C.x + Math.sin(t * 71) * s, 13.2 * z + Math.sin(t * 83) * s, C.z + 10.6 * z); GFX.cam.lookAt(C.x + Math.sin(t * 71) * s * .6, .3, C.z - .5); SHARED.uFocus.value.set(damp(SHARED.uFocus.value.x, P.x, 9, dt), 0, damp(SHARED.uFocus.value.z, P.z, 9, dt)); GFX.follow(C.x, C.z);
  },
};
