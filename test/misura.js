// Misura difficoltà e ritmo con partite automatiche: node test/misura.js [cartella del gioco] [partite per caso]
// Forza = potenza della squadra rispetto al livello (1 = pari). Con MOSSE=1 misura invece il danno di ogni mossa.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { serve } from '../tools/serve.js';

const HERE = path.dirname(fileURLToPath(import.meta.url)), s = await serve(process.argv[2] || path.join(HERE, '..')), N = +process.argv[3] || 5, b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-swiftshader', '--mute-audio'] });
const page = async () => { const p = await b.newPage(); await p.route('**/js/config.js', r => r.fulfill({ contentType: 'text/javascript', body: 'const FIREBASE = null;' })); await p.goto(s.url, { timeout: 90000 }); await p.waitForSelector('#sTitle'); await p.addScriptTag({ path: path.join(HERE, 'sim.js') }); await p.evaluate(t => { GFX.hide(); IN.touch = t; }, !!process.env.TOUCH); return p; };

if (process.env.MOSSE) {
  const p = await page(), R = await p.evaluate(() => {
    const out = [], real = G.hit; for (const id of Object.keys(MOVES)) {
      const m = MOVES[id], row = { mossa: m.n, tipo: m.k, danno: m.pw, attesa: m.cd }; for (const [name, spots] of [['uno', [[0, 1.9]]], ['gruppo', [[0, 1.9], [-1.3, 2.1], [1.3, 2.1], [-.7, 3.2], [.7, 3.2]]], ['lontano', [[0, 6]]]]) {
        loadSave(null); SAVE.team = [addMon(genMon('axolotto', 100, { exact: 1, m: [id, id], t: 'liscia', g: 0 })).id]; G.begin(0, 0); const P = G.player, r = G.room = G.level.rooms[1]; G.queue = []; G.waves = 9; G.level.cols = []; for (let i = 0; i < 40; i++) { G.idle = 0; G.queue = [{ t: 9e9 }]; G.update(1 / 60); }
        const E = spots.map(() => { const e = G.spawnFoe('cavolpe'); e.spawn = 0; e.hp = e.maxHp = 1e9; e.stun = 1e9; return e; }); let sum = 0; G.hit = (e, o, q) => { if (e.isP && o.team === 1) sum += q.pw; }; const T = 24; for (let t = 0; t < T; t += 1 / 60) { G.idle = 0; if (!P.act) { P.x = r.x; P.z = r.z; P.f = 0; P.vx = P.vz = P.kx = P.kz = 0; } E.forEach((e, i) => { e.x = r.x + spots[i][0]; e.z = r.z + spots[i][1]; e.stun = 9; e.spawn = 0; }); P.stun = 0; IN.x = IN.z = 0; IN.held = { a: 1 }; G.update(1 / 60); FX.update(1 / 60); } G.hit = real; row[name] = +(sum / T).toFixed(1); G.end();
      } out.push(row);
    } return out;
  }); console.table(R);
} else {
  const jobs = []; for (const forza of [.8, 1, 1.25]) for (let i = 0; i < 15; i++) for (let k = 0; k < N; k++) jobs.push([i, forza]); jobs.reverse(); const forze = process.env.FORZA ? [+process.env.FORZA] : null; if (forze) for (let i = jobs.length; i--;) if (jobs[i][1] !== forze[0]) jobs.splice(i, 1); const res = [], t0 = Date.now();
  await Promise.all(Array.from({ length: +process.env.PAGINE || 10 }, async () => {
    const p = await page(); for (let j; (j = jobs.shift());) res.push({ i: j[0], f: j[1], ...await p.evaluate(([i, f]) => {
      loadSave(null); SAVE.hint = 1; for (let k = 0; k < 3; k++) SAVE.team.push(addMon(genMon(pick(SP_IDS), stagePower(i) * f, { exact: 1 })).id); const max = teamMons().reduce((a, m) => a + monHp(m), 0), S = { scontri: 0, capo: 0, giro: 0, preso: 0, colpi: 0, max }; const up = G.update, hit = G.hit;
      G.update = function (dt) { const t = this.time; up.call(this, dt); const d = this.time - t; if (d > 0) S[this.room ? this.room.type === 'boss' ? 'capo' : 'scontri' : 'giro'] += d; }; G.hit = function (e, o, m, x, z) { const h = o.hp; hit.call(this, e, o, m, x, z); if (o.isP && o.hp < h) { S.preso += h - Math.max(0, o.hp); S.colpi++; } };
      try { return { ...simStage(i / 3 | 0, i % 3, false, 500), ...S }; } finally { G.update = up; G.hit = hit; }
    }, j) });
  }));
  const av = (l, f) => l.length ? l.reduce((a, q) => a + f(q), 0) / l.length : 0, row = l => ({ partite: l.length, 'vinte %': Math.round(100 * av(l, q => q.won ? 1 : 0)), 'senza perdite %': Math.round(100 * av(l, q => q.won && !q.ko ? 1 : 0)), 'creature perse': +av(l, q => q.ko || 0).toFixed(2), 'vita persa %': Math.round(100 * av(l, q => q.preso / q.max)), 'per colpo %': +(300 * av(l, q => q.colpi ? q.preso / q.colpi / q.max : 0)).toFixed(1), 'durata s': Math.round(av(l, q => q.t || 0)), nemici: Math.round(av(l, q => q.kos)), 'scontri s': Math.round(av(l, q => q.scontri)), 'cammino s': Math.round(av(l, q => q.giro)), 'capo s': Math.round(av(l.filter(q => q.i % 3 === 2), q => q.capo)), stelline: Math.round(av(l, q => q.coins || 0)), fogli: +av(l, q => q.got || 0).toFixed(1), bloccate: l.filter(q => q.timeout).length });
  for (const f of forze || [.8, 1, 1.25]) { console.log(`\nForza ${f}`); console.table(Object.fromEntries([0, 1, 2, 3, 4].map(w => [`mondo ${w + 1}`, row(res.filter(q => q.f === f && (q.i / 3 | 0) === w))]))); }
  console.log(`${res.length} partite in ${(Date.now() - t0) / 1000 | 0} s`);
}
await b.close(); s.close();
