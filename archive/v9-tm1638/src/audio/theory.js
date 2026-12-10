// Teoria embutida pra ninguém precisar saber teoria: grau da escala + humor → acorde com nome.
export const NOTE = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const SCALE = { major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10] };

// joystick MOOD em 9 zonas: centro + 8 direções (pra cima = longe de quem toca)
//   cima 7ª · cima-dir 9ª · dir sus4 · baixo-dir sus2 · baixo oitava aberta
//   baixo-esq oitava + troca · esq troca maior↔menor · cima-esq 6ª
export const MOODS = {
  center: { label: 'TRIADE', short: '' }, n: { label: 'SETIMA', short: '7' }, ne: { label: 'NONA', short: '9' },
  e: { label: 'SUS4', short: 'sus4' }, se: { label: 'SUS2', short: 'sus2' }, s: { label: 'OITAVA', short: '8va' },
  sw: { label: 'ABERTO', short: '8va ±' }, w: { label: 'MAIOR/MENOR', short: 'M/m' }, nw: { label: 'SEXTA', short: '6' },
};
export const MOOD_DIRS = ['n', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw'];
export function moodZone(x, y) {
  if (Math.hypot(x, y) < 0.38) return 'center';
  const a = Math.atan2(y, x);
  const z = ['e', 'ne', 'n', 'nw', 'w', 'sw', 's', 'se'];
  return z[((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8];
}

// notas MIDI + nome do acorde
export function buildChord(degree, keyRoot, mode, zone) {
  const sc = SCALE[mode];
  const deg = (i) => sc[(degree + i) % 7] + 12 * Math.floor((degree + i) / 7);
  let root = deg(0), third = deg(2), fifth = deg(4);
  let extra = [];
  let suffix = '';
  const isMinor = third - root === 3;
  const isDim = isMinor && fifth - root === 6;
  const isAug = !isMinor && fifth - root === 8;
  let quality = isDim ? 'dim' : isAug ? 'aug' : isMinor ? 'min' : 'maj';

  if (zone === 'w' || zone === 'sw') {            // troca maior ↔ menor (empresta do paralelo)
    if (quality === 'maj') { third -= 1; quality = 'min'; } else if (quality === 'min') { third += 1; quality = 'maj'; } else if (quality === 'dim') { fifth += 1; quality = 'min'; }
  }
  const base = quality === 'min' ? 'm' : quality === 'dim' ? 'dim' : quality === 'aug' ? '+' : '';
  if (zone === 'n' || zone === 'ne') {
    const seventh = deg(6);
    const iv = seventh - root;
    extra.push(seventh);
    if (quality === 'maj') suffix = iv === 11 ? 'maj7' : '7';
    else if (quality === 'min') suffix = iv === 10 ? 'm7' : 'm(maj7)';
    else if (quality === 'dim') suffix = iv === 10 ? 'm7b5' : 'dim7';
    else suffix = '+7';
    if (zone === 'ne') { extra.push(root + 14); suffix = suffix.replace('7', '9'); }
  } else if (zone === 'e') { third = root + 5; fifth = root + 7; suffix = 'sus4'; }       // sus sempre com 4ª e 5ª justas: soa bem em qualquer grau
  else if (zone === 'se') { third = root + 2; fifth = root + 7; suffix = 'sus2'; }
  else if (zone === 'nw') { extra.push(root + 9); suffix = base === 'dim' ? 'dim7' : base + '6'; }
  if (!suffix) suffix = base;
  if (zone === 's' || zone === 'sw') suffix = (suffix + ' 8va').trim();

  // voicing: raiz por volta de E3–D#4, terça subindo uma oitava no "aberto"
  const keyBase = 48 + keyRoot;
  let notes = [root, third, fifth, ...extra].map((n) => n + keyBase);
  while (notes[0] > 61) notes = notes.map((n) => n - 12);
  while (notes[0] < 50) notes = notes.map((n) => n + 12);
  if (zone === 's' || zone === 'sw') notes = [notes[0], notes[2], notes[1] + 12, notes[0] + 12, ...notes.slice(3).map((n) => n + 12)];
  const rootName = NOTE[(keyRoot + root) % 12];
  return { notes, bass: notes[0] - 12, name: rootName + (suffix.startsWith('8va') ? ' ' : '') + suffix, root: rootName, quality };
}

export const keyName = (root, mode) => `${NOTE[root]} ${mode === 'major' ? 'MAJOR' : 'MINOR'}`;
