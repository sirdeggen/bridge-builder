// The ink and paper of the print (docs/DESIGN.md 6.1). No pure white, no pure black anywhere.
export const PAL = {
  paper: '#F4EEDC', paperShade: '#E8DDBF', prus: '#0F3A5F', deep: '#0A2742', indigo: '#1D2B63', key: '#0B1430',
  blue: '#2D6A9F', pale: '#8DB5D1', cel: '#BFD8CA', celMid: '#8DB7A3', pine: '#2F5E55', ver: '#D9432A', verDeep: '#A82E1E',
  pink: '#F2B8A6', pinkDeep: '#E58B7E', cedar: '#DDB77B', cedarShade: '#B58A4E', cedarLight: '#F0D7A6', lantern: '#F2C25B',
  skin: '#F2D0B1', straw: '#D9C48F', stone: '#8F8F95', rock: '#6E8BA3', bamboo: '#9DBE7A',
};

/** A small seeded random generator (the same print every time). */
export function rng(seed = 1) {
  let s = (seed >>> 0) || 1;
  return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
}
export const hashStr = (str) => { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
export const r1 = (n) => Math.round(n * 10) / 10;
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
