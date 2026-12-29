'use strict';
const SKEY = 'origamischia-v1';
const SAVE = { v: 1, coins: 0, box: [], team: [], med: {}, open: 0, seen: {}, best: 0, nid: 1, hint: 0, opt: { mus: 1, sfx: 1, shake: 1, auto: 1 } };
// riempie SAVE con dati letti da fuori (browser o salvataggio online), scartando ciò che non torna; null = partita nuova
function loadSave(s) {
  const n = (v, d = 0) => Number.isFinite(+v) ? +v : d, o = SAVE.opt; s = s && typeof s === 'object' ? s : {}; const nums = q => Object.fromEntries(Object.entries(q || {}).map(([k, v]) => [k, n(v)]));
  const box = (Array.isArray(s.box) ? s.box : []).filter(m => m && SPECIES[m.sp]).map(m => { const mv = (Array.isArray(m.m) ? m.m : []).filter(q => MOVES[q]).slice(0, 2); return { ...m, id: n(m.id), p: Math.max(1, n(m.p, 10)), l: n(m.l), g: m.g ? 1 : 0, t: TRAITS[m.t] ? m.t : 'liscia', m: mv.length ? mv : SPECIES[m.sp].mv.slice(0, 2) }; });
  Object.assign(SAVE, s, { v: 1, coins: n(s.coins), box, team: (Array.isArray(s.team) ? s.team : []).filter(i => box.some(m => m.id === i)).slice(0, 3), med: nums(s.med), open: n(s.open), seen: nums(s.seen), best: n(s.best), nid: Math.max(n(s.nid, 1), 1 + box.reduce((a, m) => Math.max(a, m.id), 0)), hint: n(s.hint), opt: s.opt ? { ...o, ...s.opt } : o });
  if (box.length && !SAVE.team.length) SAVE.team = [box[0].id];
}
try { const s = JSON.parse(localStorage.getItem(SKEY)); if (s && s.v === 1) loadSave(s); } catch (e) { }
const persist = () => { try { localStorage.setItem(SKEY, JSON.stringify(SAVE)); } catch (e) { } CLOUD.touch(); };
function genMon(sp, pow, o = {}) {
  const S = SPECIES[sp], mv = [...S.mv].sort(() => Math.random() - .5).slice(0, 2); const tr = Object.keys(TRAITS), quick = q => MOVES[q].cd < .5; if (!mv.some(quick)) { const f = S.mv.filter(quick); if (f.length) mv[1] = pick(f); } // sempre una mossa pronta, se la specie ne ha
 
  return { id: 0, sp, p: Math.max(10, Math.round(pow * (o.exact ? 1 : rand(.88, 1.16)))), m: o.m || mv, t: o.t || (Math.random() < .5 ? 'liscia' : pick(tr)), g: o.g !== undefined ? o.g : Math.random() < .025 ? 1 : 0 };
}
const addMon = m => { m.id = SAVE.nid++; SAVE.box.push(m); SAVE.seen[m.sp] = (SAVE.seen[m.sp] || 0) + 1; return m; };
const monHp = m => Math.round(SPECIES[m.sp].hp * m.p * (m.t === 'cartoncino' ? 1.25 : 1) * (m.g ? 1.1 : 1));
const monAtk = m => SPECIES[m.sp].atk * m.p / 100 * (m.t === 'vetrata' ? 1.18 : 1) * (m.g ? 1.1 : 1);
const teamMons = () => SAVE.team.map(i => SAVE.box.find(m => m.id === i)).filter(Boolean);
const teamPower = () => { const t = teamMons(); return t.length ? Math.round(t.reduce((s, m) => s + m.p, 0) / t.length) : 0; };
