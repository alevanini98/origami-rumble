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

// k = tipo di azione. w/a/r = carica, colpo, recupero in secondi. cd = attesa aggiuntiva.
const MOVES = {
  ceffone:   { n: 'Ceffone di carta', el: 'carta', k: 'slash', pw: 10, w: .09, a: .1, r: .13, cd: 0, rng: 1.9, ang: 1.1, an: 'bite', kb: 5 },
  testata:   { n: 'Testata', el: 'carta', k: 'dash', pw: 14, w: .12, a: .22, r: .14, cd: .5, v: 17, rad: .45, an: 'ram', kb: 9 },
  nastro:    { n: 'Giravolta di nastro', el: 'carta', k: 'spin', pw: 5, w: .1, a: .5, r: .14, cd: .9, rad: 2, an: 'spin', kb: 4 },
  fiammifero:{ n: 'Fiammifero', el: 'brace', k: 'shot', pw: 10, w: .1, a: .06, r: .18, cd: 0, v: 17, rng: 11, an: 'cast', kb: 4 },
  ventaglio: { n: 'Ventaglio rovente', el: 'brace', k: 'shot', num: 5, arc: .9, pw: 7, w: .16, a: .08, r: .22, cd: .9, v: 14, rng: 6.5, an: 'cast', kb: 5 },
  colata:    { n: 'Colata', el: 'brace', k: 'quake', pw: 18, w: .3, a: .12, r: .26, cd: 1.7, rad: 3.4, an: 'slam', kb: 10 },
  volata:    { n: 'Volata ardente', el: 'brace', k: 'dash', pw: 16, w: .12, a: .3, r: .14, cd: .9, v: 18, rad: .6, an: 'ram', kb: 9 },
  falcetto:  { n: 'Falcetto verde', el: 'linfa', k: 'slash', pw: 11, w: .1, a: .1, r: .14, cd: 0, rng: 2.2, ang: 1.2, an: 'bite', kb: 5 },
  ghianda:   { n: 'Tiro di ghianda', el: 'linfa', k: 'shot', pw: 11, w: .12, a: .06, r: .2, cd: 0, v: 16, rng: 11, an: 'cast', kb: 5 },
  sporata:   { n: 'Sporata', el: 'linfa', k: 'bomb', pw: 17, w: .18, a: .08, r: .24, cd: 1.1, rng: 7, rad: 2.3, an: 'cast', kb: 7 },
  sottobosco:{ n: 'Sottobosco', el: 'linfa', k: 'quake', pw: 18, w: .3, a: .12, r: .26, cd: 1.7, rad: 3.5, an: 'slam', kb: 9 },
  ghiaiata:  { n: 'Ghiaiata', el: 'selce', k: 'shot', num: 4, arc: .7, pw: 8, w: .16, a: .08, r: .22, cd: .8, v: 14, rng: 7, an: 'cast', kb: 6 },
  timbro:    { n: 'Gran timbro', el: 'selce', k: 'leap', pw: 20, w: .16, a: .42, r: .2, cd: 1.3, rng: 5.5, rad: 2.5, an: 'jump', kb: 10 },
  scalpello: { n: 'Scalpello', el: 'selce', k: 'slash', pw: 12, w: .11, a: .1, r: .16, cd: 0, rng: 1.95, ang: 1, an: 'bite', kb: 7 },
  smottata:  { n: 'Smottata', el: 'selce', k: 'dash', pw: 17, w: .16, a: .3, r: .16, cd: 1, v: 17, rad: .7, an: 'ram', kb: 12 },
  puntina:   { n: 'Puntina', el: 'scintilla', k: 'shot', pw: 8, w: .06, a: .05, r: .13, cd: 0, v: 22, rng: 11, an: 'cast', kb: 3 },
  filo:      { n: 'Filo scoperto', el: 'scintilla', k: 'beam', pw: 5, w: .2, a: .5, r: .2, cd: 1.3, rng: 9, rad: .6, an: 'cast', kb: 3 },
  corto:     { n: 'Corto circuito', el: 'scintilla', k: 'quake', pw: 17, w: .24, a: .12, r: .24, cd: 1.5, rad: 3.3, an: 'slam', kb: 8 },
  zigzag:    { n: 'Zig zag', el: 'scintilla', k: 'dash', pw: 14, w: .08, a: .24, r: .1, cd: .6, v: 23, rad: .5, an: 'ram', kb: 7 },
  pennino:   { n: 'Pennino', el: 'marea', k: 'slash', pw: 11, w: .09, a: .1, r: .14, cd: 0, rng: 2.1, ang: 1.05, an: 'bite', kb: 5 },
  macchia:   { n: 'Macchia d\'inchiostro', el: 'marea', k: 'bomb', pw: 17, w: .18, a: .08, r: .24, cd: 1.1, rng: 7, rad: 2.3, an: 'cast', kb: 7 },
  getto:     { n: 'Getto teso', el: 'marea', k: 'beam', pw: 5, w: .2, a: .5, r: .2, cd: 1.3, rng: 8.5, rad: .7, an: 'cast', kb: 4 },
  risacca:   { n: 'Risacca', el: 'marea', k: 'spin', pw: 6, w: .12, a: .55, r: .16, cd: 1.1, rad: 2.4, an: 'spin', kb: 5 },
  gocciolone:{ n: 'Gocciolone', el: 'marea', k: 'shot', pw: 11, w: .12, a: .06, r: .2, cd: 0, v: 15, rng: 11, an: 'cast', kb: 5 },
};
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
