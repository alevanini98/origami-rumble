// Firebase in miniatura per le prove: stessi nomi usati dal gioco, dati tenuti qui e condivisi tra più pagine.
export const CONFIG = "'use strict';\nconst FIREBASE = { apiKey: 'prova', authDomain: 'prova.firebaseapp.com', projectId: 'prova', appId: '1:1:web:1' };\n";
const CLIENT = `(() => {
  const subs = []; let user = null, cbs = []; const K = 'finto-utente';
  const snap = d => ({ exists: !!d, data: () => d, metadata: { fromCache: false, hasPendingWrites: false } });
  const call = async (...a) => { const r = await window.__fb(...a); if (r.err) throw { code: r.err }; return r.v; };
  window.__fbPush = (p, d) => subs.filter(s => s.p === p).forEach(s => s.f(snap(d)));
  const ref = p => ({ get: async () => snap(await call('get', p)), set: d => call('set', p, d), onSnapshot(o, f, no) { const s = { p, f }; subs.push(s); call('get', p).then(d => subs.includes(s) && f(snap(d))).catch(() => { }); return () => subs.splice(subs.indexOf(s), 1); } });
  const tell = () => cbs.forEach(f => f(user)), auth = () => A, A = { onAuthStateChanged(f) { cbs.push(f); const u = localStorage.getItem(K); user = u ? { uid: u, email: u + '@example.com' } : null; setTimeout(() => f(user), 20); }, async signInWithPopup() { const w = await call('who'); if (!w) throw { code: 'auth/popup-closed-by-user' }; localStorage.setItem(K, w); user = { uid: w, email: w + '@example.com' }; tell(); }, async signOut() { localStorage.removeItem(K); user = null; tell(); } };
  auth.GoogleAuthProvider = class { setCustomParameters() { } }; window.firebase = { initializeApp() { }, auth, firestore: () => ({ doc: ref }) };
})();`;
export function fakeFirebase() {
  const F = { docs: {}, who: null, offline: false, pages: new Set() };
  F.push = p => Promise.all([...F.pages].map(g => g.evaluate(([p, d]) => window.__fbPush && window.__fbPush(p, d), [p, F.docs[p] || null]).catch(() => { })));
  F.route = async ctx => {
    ctx.on('page', p => F.pages.add(p));
    await ctx.exposeFunction('__fb', async (op, p, d) => { if (op === 'who') return { v: F.who }; if (F.offline) return { err: 'unavailable' }; if (op === 'get') return { v: F.docs[p] || null }; F.docs[p] = d; F.push(p); return { v: null }; });
    await ctx.route('**/js/config.js', r => r.fulfill({ contentType: 'text/javascript', body: CONFIG }));
    await ctx.route('**/lib/firebase/*.js', r => r.fulfill({ contentType: 'text/javascript', body: r.request().url().includes('-app-') ? CLIENT : '' }));
  };
  return F;
}
