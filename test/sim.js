// Prova automatica: gioca le stanze a velocità accelerata, senza disegnare.
// Se resta fermo contro un arredo si scansa in una direzione a caso, come farebbe una persona.
window.simStage = (w, s, endless, maxT = 400) => {
  const show = UI.result; let res = null; UI.result = r => { res = r; };
  G.begin(w, s, endless); const seen = {}; let t = 0, next = 0, stuck = 0, lx = 0, lz = 0, detT = 0, detA = 0;
  while (!res && t < maxT) {
    t += 1 / 60; const p = G.player; next -= 1 / 60;
    if (next <= 0 && p) { next = .1; detT -= .1; IN.x = IN.z = 0; IN.held = {}; const e = G.nearest(p); let tx, tz;
      if (e) { tx = e.x; tz = e.z; } else { tx = p.x + Math.sin(G.arrow.rotation.y); tz = p.z + Math.cos(G.arrow.rotation.y); }
      const dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz) || 1; if (!e || d > 2) { if (!e && stuck > 8 && detT <= 0) { detT = .8; detA = Math.random() * Math.PI * 2; stuck = 0; } const a = detT > 0 ? detA : Math.atan2(dx, dz); IN.x = Math.sin(a); IN.z = Math.cos(a); }
      if (Math.hypot(p.x - lx, p.z - lz) < .05 && !e) stuck++; else stuck = Math.max(0, stuck - .5); lx = p.x; lz = p.z;
      if (e && d < 5) { IN.held.a = 1; if (Math.random() < .4) IN.held.b = 1; } if (G.gauge >= 100) IN.tap.r = 1;
      const th = G.ents.find(o => o.team === 1 && o.act && o.act.ph === 'w' && Math.hypot(o.x - p.x, o.z - p.z) < 4.5); if (th && Math.random() < .22) { IN.x = -dz / d; IN.z = dx / d; IN.tap.d = 1; } }
    G.update(1 / 60); if (G.on) { FX.update(1 / 60); G.ents.forEach(e => { if (!isFinite(e.x + e.z + e.hp)) throw new Error('NaN ' + e.mon.sp); }); }
  }
  UI.result = show; if (!res) { const o = { timeout: 1, room: G.room && G.room.i, kos: G.kos, ents: G.ents.length, q: G.queue.length, over: G.over, x: G.player.x, z: G.player.z }; G.end(); return o; }
  return { won: res.won, t: Math.round(res.time), kos: res.kos, ko: G.teamKo, got: res.got.length, coins: res.coins, wave: res.wave, pw: teamPower() };
};
