'use strict';
// Elementi: ognuno batte il successivo nel cerchio.
const ELS = ['brace', 'linfa', 'selce', 'scintilla', 'marea'];
const EL = {
  brace: { n: 'Brace', c: '#f0522d', d: '#a32616', l: '#ffc05c' },
  linfa: { n: 'Linfa', c: '#3fa554', d: '#1f6440', l: '#c6e36b' },
  selce: { n: 'Selce', c: '#a08871', d: '#5f5049', l: '#e2cfae' },
  scintilla: { n: 'Scintilla', c: '#f5b81f', d: '#9c6410', l: '#fff08a' },
  marea: { n: 'Marea', c: '#2b86d9', d: '#174a94', l: '#8fe0f0' },
  carta: { n: 'Carta', c: '#d9cdb8', d: '#7d7264', l: '#ffffff' },
};
function elMult(a, d) {
  if (a === 'carta') return 1;
  const i = ELS.indexOf(a), j = ELS.indexOf(d);
  return (i + 1) % 5 === j ? 1.6 : (j + 1) % 5 === i ? 0.65 : 1;
}

// k = tipo di azione, s = ruolo mostrato nell'album. w/a/r = carica, colpo, recupero in secondi. cd = attesa aggiuntiva.
// Ogni mossa ha un ruolo: rapida o pesante, da vicino o da lontano, su uno o su molti. Si misurano con MOSSE=1 node test/misura.js
const MOVES = {
  ceffone:   { n: 'Ceffone di carta', el: 'carta', k: 'slash', s: 'rapida', pw: 8, w: .06, a: .08, r: .09, cd: 0, rng: 1.9, ang: 1.1, an: 'bite', kb: 3 },
  testata:   { n: 'Testata', el: 'carta', k: 'dash', s: 'breve, sempre pronta', pw: 15, w: .1, a: .2, r: .14, cd: .45, v: 17, rad: .45, an: 'ram', kb: 9 },
  nastro:    { n: 'Giravolta di nastro', el: 'carta', k: 'spin', s: 'attorno a te', pw: 7, w: .1, a: .55, r: .14, cd: 1.1, rad: 2.1, an: 'spin', kb: 3 },
  fiammifero:{ n: 'Fiammifero', el: 'brace', k: 'shot', s: 'equilibrato', pw: 10, w: .1, a: .06, r: .18, cd: 0, v: 18, rng: 11, an: 'cast', kb: 4 },
  ventaglio: { n: 'Ventaglio rovente', el: 'brace', k: 'shot', s: 'devastante da vicino', num: 5, arc: .8, pw: 11, w: .16, a: .08, r: .24, cd: 1.2, v: 15, rng: 5, an: 'cast', kb: 6 },
  colata:    { n: 'Colata', el: 'brace', k: 'quake', s: 'lenta e potentissima', pw: 46, w: .48, a: .12, r: .3, cd: 1.9, rad: 3.4, an: 'slam', kb: 12 },
  volata:    { n: 'Volata ardente', el: 'brace', k: 'dash', s: 'attraversa la stanza', pw: 22, w: .12, a: .4, r: .16, cd: 1.1, v: 19, rad: .65, an: 'ram', kb: 8 },
  falcetto:  { n: 'Falcetto verde', el: 'linfa', k: 'slash', s: 'ampia', pw: 11, w: .11, a: .1, r: .15, cd: 0, rng: 2.4, ang: 1.75, an: 'bite', kb: 5 },
  ghianda:   { n: 'Tiro di ghianda', el: 'linfa', k: 'shot', s: 'lento e pesante', pw: 19, w: .26, a: .06, r: .26, cd: 0, v: 14, rng: 11, an: 'cast', kb: 10 },
  sporata:   { n: 'Sporata', el: 'linfa', k: 'bomb', s: 'area larga', pw: 20, w: .18, a: .08, r: .22, cd: 1.1, rng: 7, rad: 3, an: 'cast', kb: 6 },
  sottobosco:{ n: 'Sottobosco', el: 'linfa', k: 'quake', s: 'enorme, allontana tutti', pw: 26, w: .32, a: .12, r: .26, cd: 1.6, rad: 4.4, an: 'slam', kb: 17 },
  ghiaiata:  { n: 'Ghiaiata', el: 'selce', k: 'shot', s: 'raffica fitta', num: 4, arc: .34, pw: 11, w: .16, a: .08, r: .22, cd: 1, v: 16, rng: 8, an: 'cast', kb: 5 },
  timbro:    { n: 'Gran timbro', el: 'selce', k: 'leap', s: 'potente, evita i colpi', pw: 36, w: .16, a: .44, r: .24, cd: 1.5, rng: 5.5, rad: 2.3, an: 'jump', kb: 10 },
  scalpello: { n: 'Scalpello', el: 'selce', k: 'slash', s: 'lenta e pesante', pw: 22, w: .2, a: .1, r: .24, cd: 0, rng: 2, ang: .85, an: 'bite', kb: 11 },
  smottata:  { n: 'Smottata', el: 'selce', k: 'dash', s: 'travolge tutto', pw: 31, w: .24, a: .32, r: .2, cd: 1.6, v: 16, rad: .95, an: 'ram', kb: 16 },
  puntina:   { n: 'Puntina', el: 'scintilla', k: 'shot', s: 'rapidissimo', pw: 6, w: .04, a: .04, r: .09, cd: 0, v: 24, rng: 11, an: 'cast', kb: 1.5 },
  filo:      { n: 'Filo scoperto', el: 'scintilla', k: 'beam', s: 'lungo e sottile', pw: 10, w: .22, a: .5, r: .2, cd: 1.5, rng: 10.5, rad: .4, an: 'cast', kb: 2 },
  corto:     { n: 'Corto circuito', el: 'scintilla', k: 'quake', s: 'scatta subito', pw: 21, w: .1, a: .1, r: .2, cd: 1.2, rad: 2.7, an: 'slam', kb: 7 },
  zigzag:    { n: 'Zig zag', el: 'scintilla', k: 'dash', s: 'fulminea', pw: 12, w: .05, a: .2, r: .08, cd: .25, v: 24, rad: .5, an: 'ram', kb: 4 },
  pennino:   { n: 'Pennino', el: 'marea', k: 'slash', s: 'lunga portata', pw: 11, w: .1, a: .1, r: .15, cd: 0, rng: 2.9, ang: .75, an: 'bite', kb: 5 },
  macchia:   { n: 'Macchia d\'inchiostro', el: 'marea', k: 'bomb', s: 'lontano e concentrato', pw: 30, w: .2, a: .08, r: .24, cd: 1.3, rng: 8.5, rad: 2, an: 'cast', kb: 8 },
  getto:     { n: 'Getto teso', el: 'marea', k: 'beam', s: 'largo, respinge', pw: 9, w: .2, a: .55, r: .2, cd: 1.4, rng: 7.5, rad: .95, an: 'cast', kb: 5 },
  risacca:   { n: 'Risacca', el: 'marea', k: 'spin', s: 'vortice largo', pw: 7, w: .14, a: .7, r: .16, cd: 1.4, rad: 2.8, an: 'spin', kb: 3 },
  gocciolone:{ n: 'Gocciolone', el: 'marea', k: 'shot', s: 'trapassa i nemici', pierce: 1, sz: 1.5, pw: 11, w: .15, a: .06, r: .24, cd: 0, v: 13, rng: 11, an: 'cast', kb: 4 },
};
const HITS = m => m.k === 'spin' || m.k === 'beam' ? Math.round(m.a / (m.k === 'spin' ? .12 : .1)) : m.num || 1;
// contro il giocatore conta un solo colpo per mossa: le mosse forti fanno più male, ma senza eccessi
const foePw = m => 6 + Math.min(46, m.pw * (m.num ? 2 : HITS(m))) * .27;
const KIND = { slash: 'Mischia', dash: 'Carica', spin: 'Rotante', shot: 'Tiro', bomb: 'Lancio', beam: 'Raggio', quake: 'Onda d\'urto', leap: 'Salto' };

const TRAITS = {
  liscia:     { n: 'Carta liscia', d: 'Nessun effetto particolare' },
  cartoncino: { n: 'Cartoncino', d: '+25% vita' },
  velina:     { n: 'Carta velina', d: '+15% velocità' },
  vetrata:    { n: 'Carta vetrata', d: '+18% danni' },
  filigrana:  { n: 'Filigrana', d: 'Colpi critici tre volte più frequenti' },
  riciclata:  { n: 'Riciclata', d: 'Recupera vita a ogni nemico spianato' },
  carbone:    { n: 'Carta carbone', d: 'Ricariche più brevi del 30%' },
};

// hp/atk/spd sono moltiplicatori attorno a 1. r = raggio. s = scala.
const SPECIES = {
  riccendino:   { n: 'Riccendino', el: 'brace', plan: 'quad', hp: .95, atk: 1, spd: 1.05, r: .5, mv: ['fiammifero', 'testata', 'volata', 'ventaglio'], d: 'Dorme in una scatola a cassetto. Se lo gratti sul lato ruvido, si offende e fa luce.' },
  scorbrace:    { n: 'Scorbrace', el: 'brace', plan: 'crab', hp: 1, atk: 1.1, spd: .92, r: .58, mv: ['ventaglio', 'ceffone', 'colata', 'fiammifero'], d: 'Tiene un tizzone in cima alla coda e lo usa per firmare i suoi agguati.' },
  tostoro:      { n: 'Tostoro', el: 'brace', plan: 'quad', hp: 1.25, atk: 1.1, spd: .88, r: .62, mv: ['volata', 'testata', 'colata'], d: 'Croccante fuori, testardo dentro. Carica soltanto dal lato imburrato.' },
  fornalce:     { n: 'Fornalce', el: 'brace', plan: 'quad', boss: 1, hp: 1.3, atk: 1.2, spd: .9, r: .7, mv: ['colata', 'volata', 'ventaglio', 'nastro'], d: 'Nel suo petto cuociono le montagne. Le corna fumano quando è di buon umore.' },
  cavolpe:      { n: 'Cavolpe', el: 'linfa', plan: 'quad', hp: 1, atk: 1, spd: 1.12, r: .5, mv: ['falcetto', 'sporata', 'testata', 'ghianda'], d: 'Si nasconde negli orti fingendosi ortaggio. Ci casca chiunque, tranne le lumache.' },
  lattugufo:    { n: 'Lattugufo', el: 'linfa', plan: 'fly', hp: .85, atk: 1.05, spd: 1.1, r: .5, mv: ['ghianda', 'sporata', 'falcetto'], d: 'Vola in silenzio e profuma d\'insalata. Di notte sfoglia sé stesso.' },
  ranocciola:   { n: 'Ranocciola', el: 'linfa', plan: 'hop', hp: 1.05, atk: 1, spd: 1, r: .5, mv: ['ghianda', 'timbro', 'sottobosco'], d: 'Vive dentro un guscio di nocciola e salta per vedere cosa c\'è fuori.' },
  rinocerro:    { n: 'Rinocerro', el: 'linfa', plan: 'quad', boss: 1, hp: 1.4, atk: 1.15, spd: .85, r: .75, mv: ['sottobosco', 'smottata', 'sporata', 'testata'], d: 'Porta un bosco sulla schiena. Quando corre, cambia la stagione.' },
  granitasso:   { n: 'Granitasso', el: 'selce', plan: 'quad', hp: 1.25, atk: 1, spd: .92, r: .55, mv: ['scalpello', 'smottata', 'ghiaiata'], d: 'Scava gallerie perfettamente dritte e poi ci si perde comunque.' },
  ghiaiandaia:  { n: 'Ghiaiandaia', el: 'selce', plan: 'fly', hp: .85, atk: 1.05, spd: 1.15, r: .48, mv: ['ghiaiata', 'scalpello', 'testata'], d: 'Colleziona sassolini lucidi e li restituisce ad alta velocità.' },
  marmotto:     { n: 'Marmotto', el: 'selce', plan: 'bip', hp: 1.2, atk: 1.05, spd: .95, r: .52, mv: ['timbro', 'scalpello', 'nastro'], d: 'Sta in piedi immobile per ore, convinto di essere una statua famosa.' },
  gorillavagna: { n: 'Gorillavagna', el: 'selce', plan: 'bip', boss: 1, hp: 1.35, atk: 1.25, spd: .88, r: .78, mv: ['timbro', 'ghiaiata', 'smottata', 'nastro'], d: 'Scrive sul petto il numero delle sue vittorie. Non sa contare oltre il sette.' },
  zanzarco:     { n: 'Zanzarco', el: 'scintilla', plan: 'fly', hp: .75, atk: 1.05, spd: 1.25, r: .42, mv: ['puntina', 'zigzag', 'filo'], d: 'Il suo ronzio è a cinquanta hertz esatti. Punge solo le prese libere.' },
  lampadillo:   { n: 'Lampadillo', el: 'scintilla', plan: 'quad', hp: 1.15, atk: .95, spd: .98, r: .55, mv: ['corto', 'puntina', 'testata'], d: 'Si appallottola quando ha paura e si accende quando ha un\'idea.' },
  cavalletrico: { n: 'Cavalletrico', el: 'scintilla', plan: 'hop', hp: .9, atk: 1.1, spd: 1.15, r: .5, mv: ['zigzag', 'puntina', 'corto', 'filo'], d: 'Ogni balzo scarica un piccolo fulmine. I prati lo ammirano, i trattori meno.' },
  giraffulmine: { n: 'Giraffulmine', el: 'scintilla', plan: 'quad', boss: 1, hp: 1.2, atk: 1.25, spd: 1, r: .7, mv: ['filo', 'corto', 'zigzag', 'puntina'], d: 'Il collo segue la strada più breve tra una nuvola e la terra.' },
  granchiostro: { n: 'Granchiostro', el: 'marea', plan: 'crab', hp: 1.15, atk: 1.05, spd: .95, r: .58, mv: ['pennino', 'macchia', 'risacca'], d: 'Scrive lettere bellissime. Peccato che poi ci cammini sopra di lato.' },
  barcigno:     { n: 'Barcigno', el: 'marea', plan: 'glide', hp: 1, atk: 1, spd: 1.08, r: .55, mv: ['gocciolone', 'risacca', 'getto'], d: 'Naviga sulle pozzanghere con la dignità di un transatlantico.' },
  axolotto:     { n: 'Axolotto', el: 'marea', plan: 'quad', hp: 1.05, atk: 1, spd: 1.05, r: .5, mv: ['gocciolone', 'pennino', 'getto', 'macchia'], d: 'Sorride sempre. Se si strappa un angolo, il giorno dopo è di nuovo intero.' },
  polpalazzo:   { n: 'Polpalazzo', el: 'marea', plan: 'octo', boss: 1, hp: 1.3, atk: 1.2, spd: .9, r: .78, mv: ['risacca', 'macchia', 'getto', 'gocciolone'], d: 'Otto piani, otto braccia, nessun ascensore. L\'affitto si paga in conchiglie.' },
};
// Shiny: rari, ogni specie ha il suo colore. n = nome della variante, c = colore normale → colore shiny
const SHINY_P = 1 / 250;
const SHINY = {
  riccendino: { n: 'Fiamma blu', c: { '#8d3b22': '#173a78', '#c5452b': '#1d58b0', '#d9532f': '#2f7ad6', '#e2683a': '#5aa5f0', '#ffe3b8': '#dff1ff', '#ffe9bf': '#eef6ff', '#e8331f': '#27d3f5' } },
  scorbrace: { n: 'Veleno', c: { '#7e2333': '#0f4a3c', '#a22f38': '#15705a', '#c63f35': '#1f9a74', '#e25736': '#3cc48e', '#5a1826': '#0a332b', '#ffb04a': '#c9f26a', '#ff8a2b': '#8fe03a', '#ffd44a': '#e6ff8a', '#ffd76b': '#f3ff9c' } },
  tostoro: { n: 'Pane al matcha', c: { '#a85a24': '#5f7d2c', '#5b2f16': '#374a1c', '#b8692b': '#6d8f33', '#c47a35': '#86a944', '#ffe6ae': '#e4efb4', '#c9762f': '#86a944', '#ffd3a0': '#f3f7d2', '#ffd84a': '#ff9fb5', '#f0522d': '#e2557d' } },
  fornalce: { n: 'Forno di ghiaccio', c: { '#4e2a30': '#3b5a7a', '#221a22': '#1f3145', '#6e2c34': '#a9cbe2', '#8a3438': '#cfe6f4', '#74303a': '#b7d6ea', '#2a1c22': '#16304a', '#ffb02e': '#35b6f2', '#fff0a0': '#d4fbff', '#ff8a2b': '#4cc4f5', '#a8423c': '#dceefa', '#e0a274': '#ffffff', '#ffd44a': '#a5efff', '#ffd76b': '#a5efff' } },
  cavolpe: { n: 'Cavolo rosso', c: { '#58b35a': '#7d2a6b', '#8fd069': '#a8458f', '#d6eda0': '#e7a8d2', '#e8f3c8': '#f6dcee', '#2d7a45': '#4d1846' } },
  lattugufo: { n: 'Radicchio', c: { '#3f9c52': '#8c1d33', '#7cc65a': '#bf3047', '#c9e88a': '#f3c3c4', '#f2a03d': '#f7e3c0' } },
  ranocciola: { n: 'Rana dorata', c: { '#a9683a': '#3a3442', '#8a4f2a': '#2b2633', '#6d3c1e': '#1c1822', '#6fbf4d': '#f08a1d', '#a8dc6e': '#ffb937', '#5a7d36': '#8a5a2a' } },
  rinocerro: { n: 'Ciliegio in fiore', c: { '#8b6a4a': '#6d5a62', '#6b4c34': '#4e3f48', '#9a7753': '#83707a', '#b8926a': '#a08d95', '#4b9c4c': '#e8739f', '#86c654': '#f79fbe', '#c3dd62': '#ffd0de', '#d9c79c': '#ead9dc', '#f3ddb0': '#fbeef0' } },
  granitasso: { n: 'Malachite', c: { '#7f7b80': '#12806f', '#a5a0a0': '#2fae95', '#5b565f': '#0b5449', '#e9dfcc': '#bfeedd', '#c5bfba': '#7fd6bf' } },
  ghiaiandaia: { n: 'Ametista', c: { '#c9976a': '#8a63d2', '#e3bb8d': '#c3a6f2', '#3f7fc4': '#ffb52e', '#7a5a48': '#5d3da6', '#5b4d50': '#43307a', '#4c4550': '#43307a', '#8f8a8c': '#e6d6ff' } },
  marmotto: { n: 'Statua di bronzo', c: { '#efeae2': '#b5793a', '#cfc8c4': '#8d5a2a', '#8d8794': '#3fa78e', '#d9a441': '#5fd0b2', '#fffdf6': '#f6e3bd' } },
  gorillavagna: { n: 'Lavagna bianca', c: { '#3c4a52': '#dfe5ea', '#56656c': '#f5f8fa', '#2a343c': '#b3bfc8', '#c98a4b': '#8b98a3', '#1f4a3d': '#ffffff', '#ffffff': '#1f62d8', '#9caab0': '#f2b8a8', '#ffe9a8': '#cfe8ff', '#e9e4d6': '#f2b8a8' } },
  zanzarco: { n: 'Verde al neon', c: { '#ffd22e': '#7cf02c', '#ffe574': '#c6ff7a', '#3b3148': '#17332b', '#d8fbff': '#ffd3e2', '#7ff0ff': '#ff4f9a', '#e6fbff': '#e3ffd6', '#b9ecfa': '#b8f5a0' } },
  lampadillo: { n: 'Camera oscura', c: { '#3d4155': '#1c1320', '#646a80': '#3a2233', '#8a8fa3': '#573247', '#b4b8c8': '#7d4a5e', '#d5d8e2': '#b0708a', '#ffcf3a': '#ff2f3d', '#ffe684': '#ff7a74', '#fffbe0': '#ffd9d2' } },
  cavalletrico: { n: 'Corrente azzurra', c: { '#d8cf2e': '#12a5c4', '#f3e95a': '#5cdcf0', '#6f7a1f': '#0d5670', '#5b4a9e': '#f2662b', '#fff7c4': '#d9fbff' } },
  giraffulmine: { n: 'Notte di tempesta', c: { '#ffc928': '#3a2f86', '#ffe372': '#6256bd', '#5a3f9e': '#ffd83d', '#37286b': '#191445', '#8ff2ff': '#fff27a' } },
  granchiostro: { n: 'Inchiostro rosso', c: { '#2a6fc9': '#c92238', '#5aa7ea': '#f0586a', '#1b2c5e': '#5e0f20', '#e9b44c': '#b9c4d0', '#f7d98a': '#e6edf4' } },
  barcigno: { n: 'Cigno nero', c: { '#ffffff': '#2c2a36', '#dcecf8': '#45414f', '#2f7fd6': '#c8213a', '#f0603c': '#e8283c', '#f2a03d': '#ff4d4d', '#a8703f': '#d9a441' } },
  axolotto: { n: 'Axolotl rosa', c: { '#4aa5e8': '#f7a8bd', '#8fd3f5': '#ffd9e0', '#ff7f9c': '#c42a6a', '#ffb3c0': '#e8609a' } },
  polpalazzo: { n: 'Palazzo al tramonto', c: { '#2d5fb8': '#c4552f', '#5b93e0': '#ef8a56', '#ff8f5e': '#2f9c93', '#1b2c5e': '#6b2418' } },
};
const SP_IDS = Object.keys(SPECIES);

const WORLDS = [
  { n: 'Prato a quadretti', el: 'linfa', boss: 'rinocerro', mobs: ['cavolpe', 'lattugufo', 'ranocciola'], extra: ['granitasso'],
    bg: '#8fd0c4', ground: '#f4efd8', line: '#a9cfc4', rim: '#ffffff', side: ['#3b9360', '#e9dfbd', '#2c7450'], sun: '#fff3d6', sky: '#dff6ff', low: '#7fae7a' },
  { n: 'Scogliera blu di Prussia', el: 'marea', boss: 'polpalazzo', mobs: ['granchiostro', 'barcigno', 'axolotto'], extra: ['zanzarco'],
    bg: '#1f62b5', ground: '#d8eef2', line: '#8dbfdc', rim: '#ffffff', side: ['#1d4f9b', '#f3e6c4', '#163a78'], sun: '#fff6e6', sky: '#d5ecff', low: '#5a86c4' },
  { n: 'Cava di cartone', el: 'selce', boss: 'gorillavagna', mobs: ['granitasso', 'ghiaiandaia', 'marmotto'], extra: ['tostoro'],
    bg: '#d98f57', ground: '#dcb583', line: '#c69a66', rim: '#f0d3a6', side: ['#a8703f', '#e8c695', '#8b5a31'], sun: '#ffe6bd', sky: '#fff0da', low: '#b98255' },
  { n: 'Officina dei lampi', el: 'scintilla', boss: 'giraffulmine', mobs: ['zanzarco', 'lampadillo', 'cavalletrico'], extra: ['ghiaiandaia'],
    bg: '#3a2f6e', ground: '#5d58a6', line: '#7d79c9', rim: '#ffd84f', side: ['#2b2459', '#6d67b8', '#211b47'], sun: '#ffe9b0', sky: '#c4bcff', low: '#5c4f9c' },
  { n: 'Fornace dei timbri', el: 'brace', boss: 'fornalce', mobs: ['riccendino', 'scorbrace', 'tostoro'], extra: ['cavalletrico', 'granchiostro'],
    bg: '#7d1f2b', ground: '#f3cfa8', line: '#e2a77d', rim: '#ffefd8', side: ['#a3272a', '#f6b45f', '#6b1722'], sun: '#ffd9ae', sky: '#ffe3cc', low: '#b0503c' },
];
const STAGES = WORLDS.length * 3;
const stagePower = s => Math.round(100 * Math.pow(1.17, s));

// Danno dei nemici al livello L (0-14): il primo mondo è tranquillo, poi sale. Con il touch sale meno, perché i comandi sono meno precisi.
const foeAtk = (L, touch) => .42 + L * .045 + (touch ? 0 : Math.max(0, L - 2) * .05);

// Tipi di nemico. hp e atk moltiplicano quelli della creatura, st = stelline, sh = probabilità del foglio, gl = della colla.
const ROLES = {
  base:     { sc: .92, hp: .27, atk: 1, spd: [.5, .62], st: 3, sh: .14, gl: .06 },
  piccolo:  { sc: .64, hp: .1, atk: .55, spd: [.74, .9], st: 1, sh: .05, gl: .025 },
  grosso:   { sc: 1.24, hp: .8, atk: 1.4, spd: [.38, .44], st: 7, sh: .26, gl: .16, kb: .35 },
  tiratore: { sc: .86, hp: .2, atk: .9, spd: [.46, .54], st: 3, sh: .12, gl: .06, far: 1 },
  elite:    { sc: 1.35, hp: 1.05, atk: 1.35, spd: [.55, .62], st: 11, sh: .4, gl: .4, kb: .5 },
};
// Ondate: da = primo livello in cui compaiono, q = quanti nemici per tipo al livello L (0-14).
const GROUPS = {
  misto:     { da: 0, q: L => ({ base: 3.4 + L * .2 }) },
  sciame:    { da: 0, q: L => ({ piccolo: 6 + L * .35 }) },
  tiratori:  { da: 1, q: L => ({ tiratore: 2 + L * .13, base: 2 }) },
  massicci:  { da: 2, q: L => ({ grosso: 1 + L * .13, piccolo: 3 }) },
  capitano:  { da: 4, q: L => ({ elite: 1, base: 2 + L * .1 }) },
};
