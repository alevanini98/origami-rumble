'use strict';
// Installazione sul dispositivo e aggiornamenti.
const PWA = {
  ev: null, ios: /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1),
  on: () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches,
  can() { return !!this.ev; },
  init() {
    addEventListener('beforeinstallprompt', e => { e.preventDefault(); this.ev = e; CLOUD.refresh(); });
    addEventListener('appinstalled', () => { this.ev = null; CLOUD.refresh(); });
    const S = navigator.serviceWorker; if (!S || !isSecureContext) return; let had = !!S.controller;
    // versione nuova pronta: si ricarica solo dalla schermata iniziale, mai durante una partita
    S.addEventListener('controllerchange', () => { if (had && !G.on && UI.cur === 'title') location.reload(); had = true; });
    S.register('sw.js').then(r => document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update().catch(() => { }); })).catch(() => { });
  },
  async install() { const e = this.ev; if (!e) return; this.ev = null; e.prompt(); await e.userChoice.catch(() => { }); CLOUD.refresh(); },
};
