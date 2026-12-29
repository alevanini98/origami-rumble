// Genera molti livelli e controlla che ogni stanza sia raggiungibile a piedi, anche dalla creatura più grossa.
window.checkPaths = n => {
  const out = { livelli: 0, bloccati: [] }, R = Math.max(...SP_IDS.map(s => SPECIES[s].r)), q = .15;
  for (let k = 0; k < n; k++) for (let i = 0; i < 15; i++) {
    const L = new Level(i / 3 | 0, i % 3, false); out.livelli++;
    const ok = (x, z) => L.sdf(x, z, null) <= -R * .7 && L.cols.every(c => hyp(x - c.x, z - c.z) >= c.r + R * .8), key = (a, b) => a + ',' + b;
    const seen = new Set([key(0, 0)]), st = [[0, 0]]; while (st.length) { const [a, b] = st.pop(); for (const [c, d] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = a + c, z = b + d, s = key(x, z); if (!seen.has(s) && ok(x * q, z * q)) { seen.add(s); st.push([x, z]); } } }
    const pts = [...seen].map(s => s.split(',').map(v => v * q)); L.rooms.forEach((r, j) => { if (!pts.some(([x, z]) => sdBox(x, z, r) < -1.5)) out.bloccati.push([i, j]); }); L.free();
  }
  return out;
};
