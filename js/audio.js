'use strict';
// Audio interamente sintetizzato: effetti e musiche generate da motivi originali.
const AU = {
  ctx: null, last: {}, step: 0, next: 0, song: null,
  start() {
    if (this.ctx) { this.ctx.resume(); return; }
    try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    const c = this.ctx; this.out = c.createDynamicsCompressor(); this.out.threshold.value = -16; this.out.connect(c.destination);
    this.mus = c.createGain(); this.fx = c.createGain(); this.mus.connect(this.out); this.fx.connect(this.out);
    const n = c.createBuffer(1, c.sampleRate, c.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; this.nb = n;
    this.volumes(); setInterval(() => this.tick(), 30);
  },
  volumes() { if (!this.ctx) return; this.mus.gain.value = SAVE.opt.mus * .34; this.fx.gain.value = SAVE.opt.sfx * .7; },
  tone(f, t, d, v, type = 'triangle', f2, bus) { const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .004); g.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(g).connect(bus || this.fx); o.start(t); o.stop(t + d + .02); },
  noise(t, d, v, f, q = 1, type = 'bandpass', f2, bus) { const c = this.ctx, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.nb; b.type = type; b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + d); b.Q.value = q; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + d); s.connect(b).connect(g).connect(bus || this.fx); s.start(t, rand(.5)); s.stop(t + d); },
  play(n, x = 1) {
    if (!this.ctx || this.ctx.state !== 'running') return; const t = this.ctx.currentTime; if (t - (this.last[n] || 0) < .035) return; this.last[n] = t; const p = rand(.92, 1.08) * x;
    const T = (...a) => this.tone(...a), N = (...a) => this.noise(...a);
    ({
      swing: () => N(t, .13, .35, 900 * p, .8, 'bandpass', 3400), dash: () => N(t, .26, .4, 500 * p, .7, 'bandpass', 2600), shot: () => { T(880 * p, t, .1, .16, 'square', 320); N(t, .06, .2, 3000); }, bomb: () => T(260 * p, t, .22, .25, 'triangle', 620),
      hit: () => { N(t, .09, .7, 1500 * p, .6); T(210 * p, t, .1, .4, 'triangle', 90); }, big: () => { N(t, .2, .9, 700 * p, .5); T(150 * p, t, .24, .7, 'triangle', 42); }, quake: () => { T(110, t, .45, .8, 'sine', 32); N(t, .4, .6, 320, .5, 'lowpass'); },
      hurt: () => { T(330 * p, t, .16, .3, 'sawtooth', 120); N(t, .12, .5, 800); }, ko: () => { N(t, .24, .5, 2600 * p, .8, 'bandpass', 500); T(520 * p, t, .2, .22, 'triangle', 130); }, spark: () => { T(1700 * p, t, .07, .12, 'square', 500); N(t, .07, .25, 5200, 2); },
      star: () => { T(1320 * p, t, .09, .16, 'triangle'); T(1980 * p, t + .05, .14, .14, 'triangle'); }, heal: () => [523, 659, 784].forEach((f, i) => T(f, t + i * .06, .2, .2)), sheet: () => [659, 831, 988, 1319].forEach((f, i) => { T(f, t + i * .08, .35, .24); T(f * 2, t + i * .08, .2, .08); }),
      swap: () => { N(t, .2, .35, 700, .8, 'bandpass', 3000); T(440, t + .05, .12, .2, 'triangle', 880); }, gate: () => { for (let i = 0; i < 5; i++) N(t + i * .035, .05, .4, 900 + i * 300, 2); }, clear: () => [523, 659, 784, 1047].forEach((f, i) => T(f, t + i * .09, .3, .24, 'triangle')),
      ui: () => { N(t, .05, .3, 2400, 1.5); T(700 * p, t, .06, .12); }, back: () => N(t, .07, .3, 1400, 1.5, 'bandpass', 600), warn: () => { for (let i = 0; i < 3; i++) T(196, t + i * .3, .24, .34, 'sawtooth', 185); }, charge: () => T(300 * p, t, .3, .1, 'sine', 700),
      shiny: () => [1319, 1661, 1976, 2637, 3322].forEach((f, i) => { T(f, t + i * .07, .5, .15, 'triangle'); T(f * 1.5, t + i * .07 + .03, .3, .05); }),
      win: () => [523, 523, 659, 784, 659, 784, 1047].forEach((f, i) => { const q = t + [0, .12, .24, .36, .54, .66, .8][i]; T(f, q, .4, .24); T(f / 2, q, .4, .2); }), lose: () => [392, 370, 330, 262].forEach((f, i) => T(f, t + i * .2, .4, .26, 'triangle')), rally: () => { [392, 523, 659, 784, 1047].forEach((f, i) => T(f, t + i * .05, .4, .22, 'sawtooth')); N(t, .5, .5, 400, .6, 'bandpass', 4000); },
      fold: () => { for (let i = 0; i < 3; i++) N(t + i * .09, .08, .35, 1800 + i * 700, 1.2, 'bandpass', 900); },
    }[n] || (() => { }))();
  },
  // musica: scala, giro di accordi, motivo ripetuto AABA
  setSong(id, hot) {
    const k = id + (hot ? '!' : ''); if (this.song && this.song.k === k) return;
    const R = seeded({ menu: 5, w0: 21, w1: 48, w2: 91, w3: 133, w4: 172 }[id] || 9), modes = { menu: [0, 2, 4, 7, 9], w0: [0, 2, 4, 7, 9], w1: [0, 2, 3, 7, 9], w2: [0, 2, 5, 7, 10], w3: [0, 3, 5, 6, 10], w4: [0, 1, 5, 7, 8] };
    const roots = { menu: [0, 5, -3, -5], w0: [0, -3, 5, -5], w1: [0, -2, 3, -4], w2: [0, 0, -2, 3], w3: [0, 3, -2, 1], w4: [0, 1, 0, -2] }[id], scale = modes[id];
    const phr = () => { let n = 5 + (R() * 3 | 0); return Array.from({ length: 16 }, (_, i) => { if (R() > (i % 4 === 0 ? .85 : i % 2 === 0 ? .6 : .22)) return null; n = clamp(n + (R() * 5 | 0) - 2, 1, 12); return n; }); }; const a = phr(), b = phr(), c = phr();
    this.song = { k, hot, scale, roots, mel: [a, b, a, c], base: { menu: 50, w0: 52, w1: 49, w2: 47, w3: 48, w4: 45 }[id], bpm: ({ menu: 104, w0: 126, w1: 122, w2: 118, w3: 132, w4: 138 }[id]) + (hot ? 16 : 0), id }; this.step = 0;
  },
  tick() {
    const c = this.ctx, s = this.song; if (!c || !s || c.state !== 'running' || !SAVE.opt.mus) return; if (this.next < c.currentTime) this.next = c.currentTime + .05;
    const hz = n => 440 * Math.pow(2, (n - 69) / 12), d = 60 / s.bpm / 4;
    while (this.next < c.currentTime + .14) {
      const i = this.step % 16, bar = (this.step / 16 | 0) % 4, sec = (this.step / 64 | 0) % 4, t = this.next + (i % 2 ? d * .14 : 0), r = s.base + s.roots[bar], m = this.mus, menu = s.id === 'menu', n = s.mel[bar][i];
      if (n !== null && !(sec === 2 && i % 4 === 2)) { const f = hz(s.base + 12 + s.scale[n % 5] + 12 * (n / 5 | 0)); this.tone(f, t, .32, .3, 'triangle', 0, m); this.tone(f * 2.001, t, .12, .1, 'sine', 0, m); if (sec === 3) this.tone(f * 1.5, t, .2, .1, 'triangle', 0, m); }
      const B = s.hot ? [0, 2, 3, 6, 8, 10, 11, 14] : [0, 3, 6, 8, 11, 14]; if (B.includes(i)) this.tone(hz(r - 12 + (i === 14 ? 7 : i === 6 ? 12 : 0)), t, .2, .5, s.hot ? 'sawtooth' : 'triangle', 0, m);
      if (i % 8 === 4 || (sec % 2 && i % 4 === 2)) [0, 7, 12 + (s.scale[1] > 1 ? 4 : 3)].forEach(q => this.tone(hz(r + 12 + q), t, .16, .08, 'square', 0, m));
      if (i % (menu ? 8 : 4) === 0) this.tone(130, t, .13, .75, 'sine', 42, m); if (i % 8 === 4) this.noise(t, .12, .32, 1900, .7, 'bandpass', 0, m); if (!menu || i % 4 === 2) this.noise(t, .035, i % 4 === 2 ? .2 : .1, 8000, 1, 'highpass', 0, m); if (i === 7 || i === 13) this.tone(i === 7 ? 820 : 640, t, .05, .16, 'sine', 0, m);
      this.step++; this.next += d;
    }
  },
};
