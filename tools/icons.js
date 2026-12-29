// Ricrea le icone fotografando una creatura del gioco: npm run icons
import fs from 'node:fs';
import { chromium } from 'playwright-core';
import { serve } from './serve.js';

const s = await serve('.'), b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-swiftshader'] }), p = await b.newPage();
await p.goto(s.url); await p.waitForSelector('#sTitle');
const out = await p.evaluate(async () => {
  const f = eval('(function ' + GFX.shot.toString().replace(/const N = [^,]+,/, 'const N = 1024,') + ')'), im = new Image(); im.src = f.call(GFX, 'cavolpe', 0); await im.decode();
  const draw = (n, k, round) => {
    const c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), h = n / 2; g.imageSmoothingQuality = 'high';
    if (round) { g.beginPath(); g.roundRect(0, 0, n, n, n * .2); g.clip(); } g.fillStyle = '#e8432e'; g.fillRect(0, 0, n, n); g.fillStyle = '#f2624c';
    for (let i = 0; i < 24; i += 2) { const a = i / 24 * TAU, e = (i + 1) / 24 * TAU; g.beginPath(); g.moveTo(h, h); g.lineTo(h + Math.sin(a) * n, h + Math.cos(a) * n); g.lineTo(h + Math.sin(e) * n, h + Math.cos(e) * n); g.fill(); }
    g.fillStyle = '#b8301f'; g.beginPath(); g.ellipse(h, h + n * k * .36, n * k * .43, n * k * .13, 0, 0, TAU); g.fill(); g.fillStyle = '#fff0d2'; g.beginPath(); g.ellipse(h, h + n * k * .33, n * k * .43, n * k * .13, 0, 0, TAU); g.fill();
    const w = n * k; g.drawImage(im, h - w / 2, h - w * .53, w, w); return c.toDataURL('image/png').split(',')[1];
  };
  return { 'icon-192': draw(192, .96, 1), 'icon-512': draw(512, .96, 1), 'maskable-512': draw(512, .74), 'apple-touch-icon': draw(180, .9) };
});
fs.mkdirSync('icons', { recursive: true }); for (const k in out) fs.writeFileSync(`icons/${k}.png`, Buffer.from(out[k], 'base64'));
await b.close(); s.close(); console.log('icone create');
