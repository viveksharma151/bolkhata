const NUMBER_WORDS: Record<string, string> = {
  ek: '1',
  one: '1',
  a: '1',
  do: '2',
  two: '2',
  teen: '3',
  tin: '3',
  three: '3',
  char: '4',
  chaar: '4',
  four: '4',
  paanch: '5',
  panch: '5',
  five: '5',
  chhe: '6',
  che: '6',
  six: '6',
  saat: '7',
  seven: '7',
  aath: '8',
  eight: '8',
  nau: '9',
  nine: '9',
  das: '10',
  ten: '10',
  bees: '20',
  pachas: '50',
  sau: '100',
  aadha: '0.5',
  adha: '0.5',
  half: '0.5',
  dedh: '1.5',
  dhai: '2.5',
};

const UNIT_ALIASES: Record<string, string> = {
  kilo: 'kg',
  kilogram: 'kg',
  kgs: 'kg',
  gram: 'g',
  grams: 'g',
  gm: 'g',
  gms: 'g',
  liter: 'litre',
  liters: 'litre',
  litres: 'litre',
  ltr: 'litre',
  packet: 'packet',
  packets: 'packet',
  pkt: 'packet',
  pack: 'packet',
  packs: 'packet',
  thaili: 'packet',
  piece: 'piece',
  pieces: 'piece',
  pcs: 'piece',
  pc: 'piece',
  nag: 'piece',
  bottle: 'bottle',
  bottles: 'bottle',
  box: 'box',
  boxes: 'box',
  peti: 'box',
  crate: 'crate',
  crates: 'crate',
  cup: 'cup',
  cups: 'cup',
};

export function normalizeHinglish(raw: string): string {
  let text = raw
    .toLowerCase()
    .replace(/[₹]/g, ' rs ')
    .replace(/\b(rupees|rupaye|rupaiye|rs\.?)\b/g, ' rs ')
    .replace(/\s+/g, ' ')
    .trim();

  // Replace number words when standalone
  const tokens = text.split(' ').map((tok) => {
    const clean = tok.replace(/[.,!?]/g, '');
    if (NUMBER_WORDS[clean]) return NUMBER_WORDS[clean];
    if (UNIT_ALIASES[clean]) return UNIT_ALIASES[clean];
    return tok;
  });

  text = tokens.join(' ');
  // Normalize common ASR slips
  text = text
    .replace(/\bsharma g\b/g, 'sharma ji')
    .replace(/\bverma g\b/g, 'verma ji')
    .replace(/\bgupta g\b/g, 'gupta ji')
    .replace(/\bparle g\b/g, 'parle-g')
    .replace(/\bparle jee\b/g, 'parle-g')
    .replace(/\bmaggie\b/g, 'maggi')
    .replace(/\bcheeni\b/g, 'chini')
    .replace(/\bdudh\b/g, 'doodh')
    .replace(/\baata\b/g, 'atta')
    .replace(/\bdaal\b/g, 'dal')
    .replace(/\s+/g, ' ')
    .trim();

  return text;
}
