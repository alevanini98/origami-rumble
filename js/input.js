'use strict';
// Tastiera, mouse, gamepad e touch confluiscono qui. held = tasto premuto, tap = appena premuto.
const IN = {
  x: 0, z: 0, held: {}, tap: {}, keys: {}, joy: null, touch: matchMedia('(pointer: coarse)').matches, btn: {}, pad: {}, aim: null,
  MAP: { KeyJ: 'a', KeyZ: 'a', KeyK: 'b', KeyX: 'b', Space: 'd', ShiftLeft: 'd', ShiftRight: 'd', KeyL: 'd', KeyQ: 'prev', KeyE: 'next', Digit1: 's0', Digit2: 's1', Digit3: 's2', KeyR: 'r', KeyF: 'r', Escape: 'pause', KeyP: 'pause' },
  init() {
    addEventListener('keydown', e => { if (e.repeat) { if (UI.playing() && this.MAP[e.code]) e.preventDefault(); return; } this.keys[e.code] = 1; const m = this.MAP[e.code]; if (m) { this.tap[m] = 1; if (UI.playing()) e.preventDefault(); } if (UI.playing() && e.code.startsWith('Arrow')) e.preventDefault(); this.setTouch(false); });
    addEventListener('keyup', e => { this.keys[e.code] = 0; }); addEventListener('blur', () => this.reset());
    const cv = $('gl'), joy = $('joy'), nub = $('nub');
    cv.addEventListener('contextmenu', e => e.preventDefault());
    cv.addEventListener('pointerdown', e => {
      if (!UI.playing()) return; AU.start();
      if (e.pointerType === 'mouse') { this.setTouch(false); this.btn[e.button === 2 ? 'b' : 'a'] = 1; this.tap[e.button === 2 ? 'b' : 'a'] = 1; return; }
      this.setTouch(true); if (this.joy) return; try { cv.setPointerCapture(e.pointerId); } catch (_) { }
      this.joy = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 }; joy.style.transform = `translate(${e.clientX}px,${e.clientY}px)`; joy.classList.add('on'); nub.style.transform = '';
    });
    cv.addEventListener('pointermove', e => { const j = this.joy; if (!j || j.id !== e.pointerId) return; let dx = e.clientX - j.x, dy = e.clientY - j.y; const l = Math.hypot(dx, dy), R = 52; if (l > R) { j.x += dx - dx / l * R; j.y += dy - dy / l * R; dx *= R / l; dy *= R / l; joy.style.transform = `translate(${j.x}px,${j.y}px)`; } j.dx = dx / R; j.dy = dy / R; nub.style.transform = `translate(${dx}px,${dy}px)`; });
    const up = e => { if (e.pointerType === 'mouse') { this.btn.a = this.btn.b = 0; return; } if (this.joy && this.joy.id === e.pointerId) { this.joy = null; joy.classList.remove('on'); } }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); addEventListener('mouseup', () => { this.btn.a = this.btn.b = 0; });
    for (const [id, k] of [['bA', 'a'], ['bB', 'b'], ['bD', 'd'], ['bR', 'r']]) { const b = $(id); b.addEventListener('pointerdown', e => { e.preventDefault(); AU.start(); try { b.setPointerCapture(e.pointerId); } catch (_) { } if (e.pointerType !== 'mouse') this.setTouch(true); this.btn[k] = 1; this.tap[k] = 1; b.classList.add('dn'); }); const u = () => { this.btn[k] = 0; b.classList.remove('dn'); }; b.addEventListener('pointerup', u); b.addEventListener('pointercancel', u); b.addEventListener('lostpointercapture', u); b.addEventListener('contextmenu', e => e.preventDefault()); }
    this.setTouch(this.touch);
  },
  setTouch(v) { this.touch = v; document.body.classList.toggle('touch', v); },
  reset() { this.keys = {}; this.btn = {}; this.tap = {}; this.joy = null; $('joy').classList.remove('on'); },
  poll() {
    const K = this.keys; let x = (K.KeyD || K.ArrowRight ? 1 : 0) - (K.KeyA || K.ArrowLeft ? 1 : 0), z = (K.KeyS || K.ArrowDown ? 1 : 0) - (K.KeyW || K.ArrowUp ? 1 : 0);
    if (this.joy) { x = this.joy.dx; z = this.joy.dy; if (Math.hypot(x, z) < .16) x = z = 0; else { const l = Math.hypot(x, z), k = Math.min(1, l * 1.35) / l; x *= k; z *= k; } }
    let P = {}; try { const g = [...(navigator.getGamepads ? navigator.getGamepads() : [])].find(Boolean); if (g) { const b = i => g.buttons[i] && g.buttons[i].pressed; if (Math.hypot(g.axes[0], g.axes[1]) > .2) { x = g.axes[0]; z = g.axes[1]; } x += (b(15) ? 1 : 0) - (b(14) ? 1 : 0); z += (b(13) ? 1 : 0) - (b(12) ? 1 : 0); P = { a: b(2) || b(0), b: b(3), d: b(1) || b(7), prev: b(4), next: b(5), r: b(6), pause: b(9) }; for (const k in P) if (P[k] && !this.pad[k]) this.tap[k] = 1; } } catch (_) { }
    this.pad = P; const l = Math.hypot(x, z); if (l > 1) { x /= l; z /= l; } this.x = x; this.z = z;
    for (const k of ['a', 'b', 'd']) this.held[k] = this.btn[k] || P[k] || Object.keys(this.MAP).some(c => this.MAP[c] === k && K[c]);
  },
  took(k) { const v = this.tap[k]; this.tap[k] = 0; return v; },
};
