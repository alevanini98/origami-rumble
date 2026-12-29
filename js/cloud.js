'use strict';
// Salvataggio online. CLOUD decide cosa salvare e quando; PROVIDER sa solo dove (oggi Firebase).
// Per cambiare servizio basta un altro PROVIDER con le stesse funzioni: load, open, login, logout, read, write.
const PROVIDER = {
  ready: !!(FIREBASE && FIREBASE.apiKey), ref: null, uid: '',
  // la libreria pesa: si carica dopo l'avvio e solo se il collegamento è configurato
  load() {
    return this.loading || (this.loading = (async () => {
      for (const f of ['app', 'auth', 'firestore']) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = `lib/firebase/firebase-${f}-compat.js`; s.onload = ok; s.onerror = () => no({ code: 'unavailable' }); document.head.append(s); });
      firebase.initializeApp(FIREBASE); this.auth = firebase.auth(); this.auth.languageCode = 'it'; this.db = firebase.firestore();
    })().catch(e => { this.loading = null; throw e; }));
  },
  // onUser(utente o null) a ogni accesso o uscita; onData(partita o null) con lo stato confermato dal server
  async open(onUser, onData, onFail) {
    await this.load(); this.auth.onAuthStateChanged(u => {
      if (this.off) { this.off(); this.off = null; } if (!u) { this.ref = null; this.uid = ''; onUser(null); return; }
      this.uid = u.uid; this.ref = this.db.doc('partite/' + u.uid); onUser(u);
      this.off = this.ref.onSnapshot({ includeMetadataChanges: true }, s => { if (!s.metadata.fromCache && !s.metadata.hasPendingWrites) onData(s.exists ? s.data() : null); }, onFail);
    });
  },
  async login() { await this.load(); const g = new firebase.auth.GoogleAuthProvider(); g.setCustomParameters({ prompt: 'select_account' }); await this.auth.signInWithPopup(g); },
  logout() { return this.auth.signOut(); },
  async read() { const s = await this.ref.get(); if (s.metadata.fromCache) throw { code: 'unavailable' }; return s.exists ? s.data() : null; },
  write(doc) { return this.ref.set(doc); },
};
const CLOUD = {
  KEY: 'origamischia-sync', state: 'locale', user: null, note: '', remote: undefined, meta: { base: null, dirty: 0, uid: '' }, busy: 0, wait: 0, last: '',
  init() {
    try { this.meta = { ...this.meta, ...JSON.parse(localStorage.getItem(this.KEY)) }; } catch (e) { }
    this.last = this.pack(); if (!PROVIDER.ready) return;
    // chi non ha mai fatto l'accesso gioca subito, senza aspettare la rete
    if (this.meta.uid) this.look(); else this.set('fuori');
    const fail = () => { clearTimeout(this.slow); this.set('locale'); };
    PROVIDER.open(u => {
      this.remote = undefined; this.user = u ? u.email || u.displayName || 'account' : null; clearTimeout(this.slow);
      if (!u) { this.meta = { base: null, dirty: SAVE.box.length ? 1 : 0, uid: '' }; this.keep(); this.set('fuori'); this.refresh(); return; }
      this.note = ''; if (this.meta.uid !== u.uid) { this.meta = { base: null, dirty: SAVE.box.length ? 1 : 0, uid: u.uid }; this.keep(); } this.look(); this.refresh();
    }, d => { clearTimeout(this.slow); this.remote = d; this.set('ok'); this.check(); }, fail).catch(() => { if (this.meta.uid) fail(); });
  },
  look() { clearTimeout(this.slow); this.set('cerca'); this.slow = setTimeout(() => { if (this.state === 'cerca') this.set('locale'); }, 8000); },
  // ridisegna le schermate che mostrano lo stato dell'account
  refresh() { if (UI.cur === 'title') UI.title(); else if (UI.cur === 'opts') UI.opts(); },
  async login() {
    try { this.note = ''; await PROVIDER.login(); } catch (e) {
      const c = String(e && e.code); if (/popup-closed|cancelled-popup/.test(c)) return;
      this.note = /popup-blocked/.test(c) ? 'Il browser ha bloccato la finestra di accesso: consentila e riprova' : /unauthorized-domain/.test(c) ? 'Questo indirizzo non è autorizzato in Firebase' : 'Accesso non riuscito: controlla la rete e riprova'; this.refresh();
    }
  },
  async logout() { if (this.meta.dirty) await this.push(); try { await PROVIDER.logout(); } catch (e) { } },
  // le opzioni (audio, mira) restano di ogni dispositivo
  pack() { const { opt, ...d } = SAVE; return JSON.stringify(d); },
  keep() { try { localStorage.setItem(this.KEY, JSON.stringify(this.meta)); } catch (e) { } },
  set(s) { if (this.state === s) return; const was = this.state; this.state = s; const e = document.querySelector('.sync'); if (e) e.textContent = this.label(); if ((was === 'cerca' || s === 'fuori') && UI.cur === 'title') UI.title(); },
  label() { return this.note || { cerca: 'Cerco i tuoi progressi…', ok: 'Progressi salvati online', fuori: 'Accedi per ritrovare la partita su ogni dispositivo', invio: 'Salvo online…', locale: 'Progressi salvati solo su questo dispositivo', pieno: 'Album troppo grande per il salvataggio online' }[this.state]; },
  stamp: d => d ? d.stamp : null,
  // stesso contenuto, anche se scritto in un altro ordine
  equal(a, b) { const f = v => Array.isArray(v) ? v.map(f) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map(k => [k, f(v[k])])) : v; try { return JSON.stringify(f(JSON.parse(a))) === JSON.stringify(f(JSON.parse(b))); } catch (e) { return false; } },
  // qualcosa è cambiato qui
  touch() { const p = this.pack(); if (p === this.last) return; this.last = p; this.meta.dirty = 1; this.keep(); this.later(1200); },
  later(ms) { clearTimeout(this.wait); this.wait = setTimeout(() => this.push(), ms); },
  // qualcosa è cambiato altrove: mai durante una partita
  check() {
    if (this.remote === undefined || G.on || this.busy) return; const same = this.stamp(this.remote) === this.meta.base;
    if (same) { if (this.meta.dirty) this.later(300); return; }
    if (!this.remote) { this.meta.base = null; if (SAVE.box.length) { this.meta.dirty = 1; this.later(300); } this.keep(); return; }
    if (this.equal(this.remote.data, this.pack())) { this.meta.base = this.stamp(this.remote); this.meta.dirty = 0; this.keep(); return; }
    if (!this.meta.dirty || !SAVE.box.length) this.adopt(this.remote); else if (UI.cur !== 'sync') UI.sync(this.remote);
  },
  adopt(doc) {
    let d = null; if (doc.data) { try { d = JSON.parse(doc.data); } catch (e) { return; } if (!d || d.v !== 1) { this.set('locale'); return; } }
    loadSave(d); try { localStorage.setItem(SKEY, JSON.stringify(SAVE)); } catch (e) { } this.last = this.pack(); this.meta.base = doc.stamp; this.meta.dirty = 0; this.keep(); if (UI.cur) UI.title();
  },
  mine() { try { localStorage.setItem(SKEY + '-copia', this.remote.data || ''); } catch (e) { } this.meta.base = this.stamp(this.remote); this.meta.dirty = 1; this.keep(); this.push(); },
  theirs() { try { localStorage.setItem(SKEY + '-copia', this.pack()); } catch (e) { } this.adopt(this.remote); },
  async push(blank) {
    if (this.remote === undefined || !PROVIDER.ref || (!this.meta.dirty && !blank)) return false; if (this.busy) { this.later(800); return false; } const data = blank ? null : this.pack(); if (data && data.length > 230000) { this.set('pieno'); return false; }
    this.busy = 1; this.set('invio'); let ok = false; const doc = { v: 1, stamp: Date.now() + '-' + Math.random().toString(36).slice(2, 8), data };
    try { const now = await PROVIDER.read(); if (!blank && this.stamp(now) !== this.meta.base) { this.remote = now; this.busy = 0; this.set('ok'); this.check(); return false; }
      await PROVIDER.write(doc); ok = true; this.tries = 0; this.remote = doc; this.meta.base = doc.stamp; this.meta.dirty = !blank && this.pack() !== data ? 1 : 0; this.keep(); this.set('ok'); if (this.meta.dirty) this.later(1200);
    } catch (e) { this.set('locale'); const c = String(e && e.code).replace(/-/g, '_'); this.tries = (this.tries || 0) + 1; if (this.tries < 6 && (c === 'unavailable' || c === 'resource_exhausted')) this.later(4000 * this.tries + Math.random() * 2000); }
    this.busy = 0; return ok;
  },
};
