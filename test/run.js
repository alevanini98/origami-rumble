// Prove automatiche: npm test. Usa Chrome installato, prova la versione da pubblicare (_site) e blocca ogni indirizzo esterno.
// Le parti sono indipendenti e girano insieme. Una sola: node test/run.js salvataggio
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { serve } from '../tools/serve.js';
import { fakeFirebase, CONFIG } from './firebase-finto.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), SHOTS = path.join(ROOT, 'test', 'schermate'); fs.mkdirSync(SHOTS, { recursive: true });
const site = await serve(path.join(ROOT, '_site')), browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-swiftshader', '--mute-audio'] });
const wait = ms => new Promise(r => setTimeout(r, ms)), KEY = 'origamischia-v1', shot = (p, n) => p.screenshot({ path: path.join(SHOTS, n + '.png') });
let bad = 0;

async function open(opts = {}, { save, route, sw = 'block', url = site.url } = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, serviceWorkers: sw, ...opts }), out = [], errors = [];
  if (sw === 'block') await ctx.route('**/*', r => { const u = r.request().url(); if (u.startsWith(url) || /^(data|blob):/.test(u)) return r.continue(); out.push(u); return r.abort(); });
  if (route) await route(ctx); if (save) await ctx.addInitScript(([k, s]) => { if (!localStorage.getItem(k)) localStorage.setItem(k, s); }, [KEY, save]);
  const page = await ctx.newPage(); page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(url); await page.waitForSelector('#sTitle [data-a=play]:not([disabled])', { timeout: 20000 }); await wait(500); return { ctx, page, out, errors };
}
const click = async (page, sel) => { await page.locator(sel).first().click(); await wait(700); };
const until = (page, f, arg) => page.waitForFunction(f, arg, { timeout: 15000 }).then(() => true, () => false);
const backup = () => { const d = path.join(ROOT, 'backup'), f = fs.existsSync(d) ? fs.readdirSync(d).filter(x => /^partita-.*\.json$/.test(x)).sort().pop() : null; return f && path.join(d, f); };
const team = (n, pow) => ({ v: 1, coins: 500, box: Array.from({ length: n }, (_, i) => ({ id: i + 1, sp: ['cavolpe', 'axolotto', 'riccendino', 'marmotto'][i % 4], p: pow + i, m: [], t: 'liscia', g: 0, l: 0 })), team: [1, 2, 3].slice(0, n), med: { 0: 3 }, open: 3, seen: { cavolpe: 1 }, best: 0, nid: n + 1, hint: 1 });

const PARTI = {
  async computer(check) {
    const { ctx, page, out, errors } = await open(); await shot(page, '1-titolo');
    check('nome e caratteri locali', await page.evaluate(async () => { await document.fonts.ready; return document.title === 'Origami Rumble' && document.querySelector('h1').textContent === 'OrigamiRumble' && ['Dela Gothic One', 'M PLUS Rounded 1c'].every(f => [...document.fonts].some(x => x.family.includes(f) && x.status === 'loaded')); }));
    await click(page, '[data-a=play]'); check('tre creature iniziali', await page.locator('[data-a=start]').count() === 3); await click(page, '[data-a=start]'); await wait(1500); check('la partita parte', await page.evaluate(() => G.on && !!G.player));
    const z0 = await page.evaluate(() => G.player.z); await page.keyboard.down('w'); await wait(900); await page.keyboard.up('w'); check('tastiera', await page.evaluate(z => G.player.z < z - .5, z0));
    await page.keyboard.press('Escape'); await wait(300); check('pausa', await page.evaluate(() => G.paused)); await click(page, '[data-a=opts]'); await click(page, '[data-a=closeo]'); await click(page, '[data-a=resume]'); check('opzioni e ripresa', await page.evaluate(() => G.on && !G.paused));
    await page.evaluate(() => AU.start()); await wait(300); check('audio avviato', await page.evaluate(() => AU.ctx && AU.ctx.state === 'running')); check('nessuna richiesta esterna', !out.length, out); check('nessun errore', !errors.length, errors); await ctx.close();
  },
  async telefono(check) {
    const { ctx, page, errors } = await open({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }); await shot(page, '2-telefono-titolo');
    check('titolo dentro lo schermo', await page.evaluate(() => [...document.querySelectorAll('h1 span')].every(s => { const r = s.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth; })));
    await page.locator('[data-a=opts]').first().tap(); await wait(400); await shot(page, '3-telefono-opzioni'); await page.locator('[data-a=closeo]').tap(); await wait(400);
    await page.locator('[data-a=play]').tap(); await wait(600); await page.locator('[data-a=start]').first().tap(); await wait(500); check('in verticale consiglia di girare il telefono', await page.locator('[data-a=ruota]').count() === 1); await page.locator('[data-a=ruota]').tap(); await wait(2200); check('il consiglio appare una volta sola', await page.evaluate(() => !UI.once('ruota')) && await page.evaluate(() => G.on));
    const cdp = await ctx.newCDPSession(page), T = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
    const z0 = await page.evaluate(() => G.player.z); await T('touchStart', 100, 600); await T('touchMove', 100, 540); await wait(900); const z1 = await page.evaluate(() => G.player.z); await T('touchEnd'); check('levetta', z1 < z0 - .5);
    await page.evaluate(() => { G.dodgeCd = 0; }); await page.locator('#bD').dispatchEvent('pointerdown', { pointerId: 5, pointerType: 'touch' }); check('pulsante schivata', await until(page, () => G.dodgeCd > 0)); check('nessun errore', !errors.length, errors); await ctx.close();
  },
  async album(check) {
    const file = backup(), raw = file ? fs.readFileSync(file, 'utf8') : JSON.stringify(team(12, 100)), S = JSON.parse(raw), { ctx, page, errors } = await open({}, { save: raw });
    check('partita caricata identica', await page.evaluate(s => CLOUD.equal(CLOUD.pack(), s), raw), `${S.box.length} creature, ${S.open} livelli, ${S.coins} stelline${file ? ' (partita vera)' : ''}`);
    await click(page, '[data-a=play]'); check('mappa', await page.locator('.pg').count() === 6); await shot(page, '4-mappa'); await click(page, '[data-a=album]'); check('tutte le creature', await page.locator('.grid .cd').count() === S.box.length); await wait(600); await shot(page, '5-album');
    const st = () => page.evaluate(() => ({ c: SAVE.coins, n: SAVE.box.length, p: UI.cur1().p, m: UI.cur1().m.join(), t: SAVE.team.join() })); let a = await st(); await click(page, '[data-a=lucida]'); let b = await st(); check('lucida', b.p > a.p && b.c < a.c);
    a = b; await click(page, '[data-a=nuova]'); b = await st(); check('nuova mossa', b.m !== a.m); await page.locator('.grid .cd:not(:has(.in3))').last().click(); await wait(300); a = await st(); await click(page, '[data-a=ricicla]'); check('ricicla chiede conferma', (await st()).n === a.n); await click(page, '[data-a=ricicla]'); check('ricicla', (await st()).n === a.n - 1);
    await page.locator('.grid .cd:not(:has(.in3))').first().click(); await wait(300); a = await st(); await click(page, '[data-a=team]'); b = await st(); check('cambio squadra', b.t !== a.t); await page.reload(); await page.waitForSelector('#sTitle'); check('salvataggio dopo la ricarica', await page.evaluate(q => SAVE.coins === q.c && SAVE.box.length === q.n && SAVE.team.join() === q.t, b));
    // esporta e importa
    await click(page, '[data-a=opts]'); const [d] = await Promise.all([page.waitForEvent('download'), page.locator('[data-a=export]').click()]), tmp = await d.path(); const { ctx: c2, page: p2, errors: e2 } = await open(); const load = async (p, f) => { const [fc] = await Promise.all([p.waitForEvent('filechooser'), p.locator('[data-a=import]').click()]); await fc.setFiles(f); await wait(700); };
    await click(p2, '[data-a=opts]'); await load(p2, { name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"v":1}') }); check('importa: rifiuta un file sbagliato', await p2.evaluate(() => UI.cur === 'import' && !SAVE.box.length)); await click(p2, '[data-a=opts]'); await load(p2, { name: 'p.json', mimeType: 'application/json', buffer: fs.readFileSync(tmp) });
    check('esporta e importa su un altro dispositivo', await p2.evaluate(s => CLOUD.equal(CLOUD.pack(), s), await page.evaluate(() => CLOUD.pack()))); await click(p2, '[data-a=opts]'); await load(p2, { name: 'p.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(team(2, 50))) }); check('importa: chiede prima di sostituire', await p2.evaluate(() => UI.cur === 'import' && SAVE.box.length > 2)); await shot(p2, '6-importa'); await click(p2, '[data-a=doimport]'); check('importa: sostituisce', await p2.evaluate(() => SAVE.box.length === 2));
    check('nessun errore', !errors.length && !e2.length, [...errors, ...e2]); await ctx.close(); await c2.close();
  },
  // installazione e uso senza rete, poi arrivo di una versione nuova
  async installabile(check) {
    const dir = fs.mkdtempSync(path.join(SHOTS, 'sito-')); fs.cpSync(path.join(ROOT, '_site'), dir, { recursive: true }); let s = await serve(dir); const port = +new URL(s.url).port, { ctx, page, errors } = await open({}, { sw: 'allow', url: s.url });
    const M = await page.evaluate(async () => { const u = document.querySelector('link[rel=manifest]').href, m = await (await fetch(u)).json(), z = await Promise.all(m.icons.map(async i => { const b = await createImageBitmap(await (await fetch(new URL(i.src, u))).blob()); return `${b.width}x${b.height}` === i.sizes; })); return { ok: z.every(Boolean), name: m.name }; }); check('manifesto e icone', M.ok && M.name === 'Origami Rumble');
    const cdp = await ctx.newCDPSession(page); check('copia locale attiva', await until(page, () => !!navigator.serviceWorker.controller)); const ie = await cdp.send('Page.getInstallabilityErrors'); const real = ie.installabilityErrors.filter(e => e.errorId !== 'in-incognito'); check('Chrome lo considera installabile', !real.length, real);
    await page.evaluate(() => { const e = new Event('beforeinstallprompt', { cancelable: true }); e.prompt = () => { window.asked = 1; }; e.userChoice = Promise.resolve({ outcome: 'accepted' }); dispatchEvent(e); }); await wait(300); await shot(page, '7-installa'); await click(page, '[data-a=install]'); check('pulsante Installa', await page.evaluate(() => window.asked === 1 && !document.querySelector('[data-a=install]')));
    s.close(); await wait(200); await page.goto(s.url); await page.waitForSelector('#sTitle [data-a=play]'); await click(page, '[data-a=play]'); await click(page, '[data-a=start]'); await wait(1500); check('si gioca senza rete', await page.evaluate(() => G.on && !!G.player && document.fonts.size > 0));
    fs.appendFileSync(path.join(dir, 'js/util.js'), '\nwindow.NUOVA = 1;\n'); const sw = path.join(dir, 'sw.js'); fs.writeFileSync(sw, fs.readFileSync(sw, 'utf8').replace(/VERSION = '\w+'/, "VERSION = 'nuova'")); s = await serve(dir, port); const upd = () => page.evaluate(async () => { (await navigator.serviceWorker.getRegistration()).update(); });
    await upd(); await wait(2500); check('un aggiornamento non interrompe la partita', await page.evaluate(() => G.on && !window.NUOVA)); await page.reload(); check('aggiornamento ricevuto', await until(page, () => window.NUOVA === 1)); check('una sola copia conservata', await page.evaluate(async () => (await caches.keys()).join() === 'origami-rumble-nuova'));
    check('nessun errore', !errors.length, errors); await ctx.close(); s.close(); fs.rmSync(dir, { recursive: true, force: true });
  },
  // la vera libreria Firebase si carica, senza rete, con un collegamento di prova
  async libreria(check) {
    const { ctx, page, errors } = await open({}, { route: c => c.route('**/js/config.js', r => r.fulfill({ contentType: 'text/javascript', body: CONFIG })) }); check('libreria Firebase caricata', await until(page, () => PROVIDER.auth && PROVIDER.db && CLOUD.state === 'fuori'), await page.evaluate(() => window.firebase && firebase.SDK_VERSION)); check('pulsante di accesso', await page.locator('#sTitle [data-a=login]').count() === 1); await shot(page, '8-accesso'); check('si gioca senza accesso', await page.locator('[data-a=play]:not([disabled])').count() === 1); check('nessun errore', !errors.length, errors); await ctx.close();
  },
  // due dispositivi con un Firebase finto: logica del salvataggio, non le regole del server
  async salvataggio(check) {
    const F = fakeFirebase(), dev = (save) => open({}, { save, route: F.route }), st = p => p.evaluate(() => ({ s: CLOUD.state, d: CLOUD.meta.dirty, n: SAVE.box.length, c: SAVE.coins, u: CLOUD.user, ui: UI.cur })), S1 = JSON.stringify(team(5, 100)), S2 = JSON.stringify(team(3, 200)), synced = p => until(p, () => CLOUD.state === 'ok' && !CLOUD.meta.dirty && !CLOUD.busy), online = () => JSON.parse(F.docs['partite/anna'].data);
    const A = await dev(S1), a = A.page; check('prima dell\'accesso nulla va online', (await st(a)).s === 'fuori' && !Object.keys(F.docs).length); F.who = null; await click(a, '[data-a=login]'); check('accesso annullato: si resta fuori', (await st(a)).s === 'fuori');
    F.who = 'anna'; await click(a, '[data-a=login]'); check('accesso: la partita va online', await synced(a) && online().box.length === 5);
    const Bd = await dev(), b = Bd.page; await click(b, '[data-a=login]'); check('dispositivo vuoto: riceve la partita', await until(b, () => SAVE.box.length === 5) && await synced(b));
    await a.evaluate(() => { SAVE.coins = 777; persist(); }); check('modifica ricevuta dall\'altro', await until(b, () => SAVE.coins === 777));
    await b.evaluate(() => { SAVE.opt.mus = 0; SAVE.coins = 800; persist(); }); check('opzioni separate per dispositivo', await until(a, () => SAVE.coins === 800) && await a.evaluate(() => SAVE.opt.mus === 1));
    await b.evaluate(() => { UI.show(''); G.begin(0, 0); }); await a.evaluate(() => { SAVE.coins = 900; persist(); }); await synced(a); await wait(600); check('niente cambia durante una partita', (await st(b)).c === 800); await b.evaluate(() => { G.end(); UI.map(); }); check('si allinea a fine partita', await until(b, () => SAVE.coins === 900));
    F.offline = true; await a.evaluate(() => { SAVE.coins = 950; persist(); }); await until(a, () => CLOUD.state === 'locale'); check('senza rete resta sul dispositivo', (await st(a)).d === 1 && online().coins === 900); F.offline = false; F.docs['partite/anna'] = { v: 1, stamp: 'altro', data: JSON.stringify({ ...online(), coins: 5 }) }; F.push('partite/anna'); check('due partite diverse: si chiede', await until(a, () => UI.cur === 'sync')); await shot(a, '9-scelta'); await click(a, '[data-a=mine]'); check('scelta "questo dispositivo"', await until(a, () => !CLOUD.meta.dirty && !CLOUD.busy) && online().coins === 950); check('l\'altro riceve la scelta', await until(b, () => SAVE.coins === 950));
    const C = await dev(S2), c = C.page; await click(c, '[data-a=login]'); check('dispositivo con un\'altra partita: si chiede', await until(c, () => UI.cur === 'sync')); await click(c, '[data-a=theirs]'); check('scelta "online"', await until(c, () => SAVE.box.length === 5) && online().coins === 950); check('copia di sicurezza della partita scartata', await c.evaluate(k => JSON.parse(localStorage.getItem(k + '-copia')).box.length === 3, KEY));
    await c.reload(); check('accesso ricordato dopo la ricarica', await until(c, () => CLOUD.user && CLOUD.state === 'ok')); await click(c, '[data-a=opts]'); await click(c, '[data-a=logout]'); await until(c, () => CLOUD.state === 'fuori'); check('uscita: la partita resta', (await st(c)).n === 5 && !(await st(c)).u); await click(c, '[data-a=login]'); check('nuovo accesso, stessa partita: nessuna domanda', await synced(c) && (await st(c)).ui !== 'sync');
    if (await c.evaluate(() => UI.cur !== 'opts')) await click(c, '[data-a=opts]'); await click(c, '[data-a=reset]'); await click(c, '[data-a=reset]'); check('cancella i progressi, anche online', await until(c, () => !SAVE.box.length) && F.docs['partite/anna'].data === null); check('e sugli altri dispositivi', await until(a, () => !SAVE.box.length)); const e = [...A.errors, ...Bd.errors, ...C.errors]; check('nessun errore', !e.length, e); for (const x of [A, Bd, C]) await x.ctx.close();
  },
  async incastro(check) {
    const { ctx, page } = await open(), run = fix => page.evaluate(fix => {
      GFX.hide(); loadSave(null); SAVE.team = [addMon(genMon('fornalce', 300, { exact: 1 })).id]; const old = G.unjam; if (!fix) G.unjam = () => { }; let best = 1e9;
      // creatura spinta tra due arredi e il bordo della stanza, in ogni direzione
      for (let a = 0; a < 16; a++) { G.begin(0, 0); const P = G.player, L = G.level, r = L.rooms[0]; for (let i = 0; i < 40; i++) G.update(1 / 60); const x = P.x = r.x, z = P.z = r.z - r.h + P.r * .7; L.cols = [{ x: x - .85, z: z + .5, r: .5 }, { x: x + .85, z: z + .5, r: .5 }]; let m = 0; for (let i = 0; i < 120; i++) { IN.x = Math.sin(a / 16 * TAU); IN.z = Math.cos(a / 16 * TAU); G.update(1 / 60); m = Math.max(m, hyp(P.x - x, P.z - z)); } if (Math.cos(a / 16 * TAU) > .7) best = Math.min(best, m); } G.unjam = old; G.end(); return +best.toFixed(2);
    }, fix); const a = await run(false), b = await run(true); check('incastro tra arredi: ora si libera', a < .5 && b > 1.5, `spostamento prima ${a}, dopo ${b}`); await ctx.close();
  },
};
// menu e messaggi di gioco su schermi diversi: tutto visibile, niente sopra pulsanti o centro
for (const [n, width, height, touch] of [['verticale', 390, 844, true], ['orizzontale', 844, 390, true], ['piccolo', 667, 330, true], ['grande', 1280, 720, false]]) PARTI['schermo-' + n] = async check => {
  const { ctx, page, errors } = await open({ viewport: { width, height }, hasTouch: touch, isMobile: touch }, { save: JSON.stringify(team(4, 200)), route: c => c.route('**/js/config.js', r => r.fulfill({ contentType: 'text/javascript', body: CONFIG })) }); await until(page, () => document.querySelector('[data-a=login]')); await page.evaluate(() => { PWA.ev = {}; UI.title(); }); await wait(900);
  check(`menu intero con l'avviso`, await page.evaluate(() => { const R = [...document.querySelectorAll('#sTitle .row button, #sTitle .foot2 > *, #sTitle .dev, #sTitle h1')].map(e => e.getBoundingClientRect()); return !!document.querySelector('#sTitle .dev') && R.every(r => r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight) && R.every((a, i) => R.every((b, j) => j <= i || a.right <= b.left + 1 || b.right <= a.left + 1 || a.bottom <= b.top + 1 || b.bottom <= a.top + 1)); }));
  await page.evaluate(() => { PWA.ev = null; UI.show(''); G.begin(0, 1); $('hud').hidden = false; for (let i = 0; i < 8; i++) UI.toast(genMon(SP_IDS[i], 100)); G.gauge = 100; G.combo = 12; G.comboT = 99; }); await wait(900);
  check(`messaggi fuori dall'azione`, await page.evaluate(() => { const b = s => document.querySelector(s).getBoundingClientRect(), g = b('#got'), l = b('#rl'), c = b('#combo'), over = (p, q) => p.left < q.right - 1 && q.left < p.right - 1 && p.top < q.bottom - 1 && q.top < p.bottom - 1, mid = { left: innerWidth * .35, right: innerWidth * .6, top: innerHeight * .3, bottom: innerHeight * .7 }, P = [...document.querySelectorAll('#pad .pb, #pz, .tm')].map(e => e.getBoundingClientRect()); return $('rl').classList.contains('on') && $('got').children.length === 8 && [g, l, c].every(r => !over(r, mid) && P.every(q => !over(r, q)) && r.left >= 0 && r.right <= innerWidth) && !over(g, c); }));
  await shot(page, 'schermo-' + n); await wait(2000); check(`"Raduno!" sparisce da solo`, await page.evaluate(() => !$('rl').classList.contains('on') && $('bR').classList.contains('full'))); check(`nessun errore`, !errors.length, errors); await ctx.close();
};
PARTI.bilanciamento = async check => {
  const { ctx, page, errors } = await open(), R = await page.evaluate(() => {
    GFX.hide(); loadSave(null); for (const s of ['cavolpe', 'axolotto', 'marmotto']) SAVE.team.push(addMon(genMon(s, 900, { exact: 1 })).id); const M = Object.values(MOVES), o = { ruoli: M.every(m => m.s) && new Set(M.map(m => m.s)).size === M.length, ripetute: 0, presto: 0, vuote: 0, lontano: 0, tipi: new Set() };
    for (let i = 0; i < 15; i++) { G.begin(i / 3 | 0, i % 3); G.room = G.level.rooms[1]; let last = ''; for (let k = 0; k < 40; k++) { G.queue = []; G.nextGroup(); const g = G.lastG; o.tipi.add(g); if (g === last) o.ripetute++; if (GROUPS[g].da > i) o.presto++; if (!G.queue.length || G.queue.some(q => !SPECIES[q.sp])) o.vuote++; last = g; for (const q of G.queue) if (q.role === 'tiratore' && k < 6) { const e = G.spawnFoe(q.sp, { role: q.role }); if (!e.moves.length || !e.moves.every(isFar)) o.lontano++; } } G.end(); }
    o.tipi = o.tipi.size; o.pc = [0, 2, 14].map(L => +foeAtk(L, false).toFixed(2)); o.tel = [0, 2, 14].map(L => +foeAtk(L, true).toFixed(2)); return o;
  });
  check('ogni mossa ha un ruolo diverso', R.ruoli); check('mai due ondate uguali di fila', !R.ripetute && R.tipi === 5, `${R.tipi} tipi`); check('tipi difficili solo più avanti', !R.presto); check('ondate mai vuote', !R.vuote); check('i tiratori colpiscono da lontano', !R.lontano); check('pericolo: inizio uguale, poi più dolce sul telefono', R.pc[0] === R.tel[0] && R.pc[1] === R.tel[1] && R.pc[2] > R.tel[2], `PC ${R.pc}, telefono ${R.tel}`); check('nessun errore', !errors.length, errors); await ctx.close();
};
const N = +process.env.GIRI || 4, sim = (k, f) => async check => { const { ctx, page, errors } = await open(); await page.evaluate(() => GFX.hide()); for (const s of ['sim', 'passaggi']) await page.addScriptTag({ path: path.join(ROOT, 'test', s + '.js') }); await f(page, check, k); check('nessun errore', !errors.length, errors); await ctx.close(); };
const play = (page, w, s, e, pow) => page.evaluate(([w, s, e, pow]) => { loadSave(null); for (let i = 0; i < 3; i++) SAVE.team.push(addMon(genMon(pick(SP_IDS), pow * 1.25, { exact: 1 })).id); try { return simStage(w, s, e, e ? 1200 : 400); } catch (x) { return { err: x.message }; } }, [w, s, e, pow]);
for (let k = 1; k <= N; k++) PARTI['partite' + k] = sim(k, async (page, check) => { let won = 0, lost = 0; const odd = []; for (let i = 0; i < 15; i++) { const r = await play(page, i / 3 | 0, i % 3, false, 100 * 1.17 ** i); if (r.err || r.timeout) odd.push({ livello: i + 1, ...r }); else r.won ? won++ : lost++; } check('15 livelli senza blocchi', !odd.length, `vinti ${won}, persi ${lost}${odd.length ? ' ' + JSON.stringify(odd) : ''}`); });
PARTI.tempesta = sim(0, async (page, check) => { for (let k = 0; k < 3; k++) { const r = await play(page, k, 0, true, 200); check('tempesta ' + (k + 1), !r.err && !r.timeout, r.err || `ondata ${r.wave}, ${r.kos} spianati`); } });
PARTI.percorsi = sim(0, async (page, check) => { const P = await page.evaluate(() => checkPaths(8)); check('tutte le stanze raggiungibili', !P.bloccati.length, `${P.livelli} livelli generati`); });

const want = process.argv.slice(2), names = Object.keys(PARTI).filter(n => !want.length || want.some(w => n.startsWith(w))), t0 = Date.now();
const work = async () => { for (let n; (n = names.shift());) { const log = [], check = (t, ok, i = '') => { if (!ok) bad++; log.push(`  ${ok ? 'OK    ' : 'ERRORE'} ${t}${i !== '' && !(Array.isArray(i) && !i.length) ? '  ' + (typeof i === 'string' ? i : JSON.stringify(i)) : ''}`); }; try { await PARTI[n](check); } catch (e) { check('interrotta', false, e.message.split('\n').slice(0, 4).join(' ')); } console.log(`${n}\n${log.join('\n')}`); } };
await Promise.all(Array.from({ length: 5 }, work)); await browser.close(); site.close();
console.log(`\n${bad ? bad + ' controlli non superati' : 'Tutti i controlli superati'} in ${(Date.now() - t0) / 1000 | 0} s`); process.exit(bad ? 1 : 0);
