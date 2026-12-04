// Port of GlowRules.kt (hues and dotted digits).
export const HUES = {
  INDIGO: { top: '#171A3D', bottom: '#0B0C1D', glow: '#4B55D6', accent: '#9AA6FF' },
  ORANGE: { top: '#42170C', bottom: '#180A06', glow: '#E2611F', accent: '#FFA15C' },
  TEAL: { top: '#06312B', bottom: '#041512', glow: '#13A58A', accent: '#4EE6C4' },
  VIOLET: { top: '#27114A', bottom: '#100822', glow: '#8B46E0', accent: '#C79BFF' },
  BLUE: { top: '#082A4D', bottom: '#05121F', glow: '#1F7FD1', accent: '#7CC4FF' },
  AMBER: { top: '#3A2405', bottom: '#160E03', glow: '#C98412', accent: '#FFC454' },
  GREEN: { top: '#0C3216', bottom: '#05150A', glow: '#2B9C48', accent: '#74E58C' },
  RED: { top: '#420F14', bottom: '#190609', glow: '#D23A45', accent: '#FF8A8F' },
  MAGENTA: { top: '#3D0C2C', bottom: '#180512', glow: '#C0308C', accent: '#FF86CC' },
  OLIVE: { top: '#2B2C06', bottom: '#111203', glow: '#98960F', accent: '#E2DD55' },
};
export const DOT_GLYPHS = {
  '0': '01110 10001 10011 10101 11001 10001 01110'.split(' '),
  '1': '00100 01100 00100 00100 00100 00100 01110'.split(' '),
  '2': '01110 10001 00001 00010 00100 01000 11111'.split(' '),
  '3': '11110 00001 00001 01110 00001 00001 11110'.split(' '),
  '4': '00010 00110 01010 10010 11111 00010 00010'.split(' '),
  '5': '11111 10000 11110 00001 00001 10001 01110'.split(' '),
  '6': '00110 01000 10000 11110 10001 10001 01110'.split(' '),
  '7': '11111 00001 00010 00100 01000 01000 01000'.split(' '),
  '8': '01110 10001 10001 01110 10001 10001 01110'.split(' '),
  '9': '01110 10001 10001 01111 00001 00010 01100'.split(' '),
  ':': '0 0 1 0 1 0 0'.split(' '),
  '.': '0 0 0 0 0 0 1'.split(' '),
  ',': '00 00 00 00 00 01 10'.split(' '),
  '-': '000 000 000 111 000 000 000'.split(' '),
};
export const canDot = s => s.length > 0 && [...s].every(c => Object.hasOwn(DOT_GLYPHS, c));
export const dotColumns = s => s.length === 0 ? 0 : [...s].reduce((n, c) => n + (DOT_GLYPHS[c]?.[0].length ?? 0), 0) + [...s].length - 1;
export const dotPitch = (s, wanted, room) => { const n = dotColumns(s); return n === 0 ? wanted : Math.min(wanted, room / n); };
