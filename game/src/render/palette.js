// One palette and one pair of typefaces for the whole game, so every screen reads as the same
// illustrated world: ink outlines, warm sunset sky, brass and teal trims, and the stress ramp
// green, yellow, orange, red that the HUD legend repeats.

export const INK = '#1d1724';
export const PAPER = '#fbf3e4';
export const BRASS = '#e3b04b';
export const TEAL = '#2f8f8a';
export const SKY_TOP = '#2f5f97';
export const SKY_MID = '#86bde0';
export const SKY_LOW = '#f7d9a8';
export const PANEL = 'rgba(29, 23, 36, 0.86)';
export const PANEL_LIGHT = 'rgba(251, 243, 228, 0.95)';
export const BLUEPRINT = '#1f4f7a';

export const STRESS_STOPS = [
  [0.0, [62, 196, 109]],
  [0.5, [244, 208, 63]],
  [0.78, [243, 140, 18]],
  [1.0, [231, 60, 60]],
];

export const CONDITION_COLORS = {
  intact: '#3ec46d',
  strained: '#f4d03f',
  cracked: '#f3861c',
  snapped: '#e73c3c',
};

export const HEAD_FONT = '"Inter Display", "Arial Black", "Segoe UI Black", Impact, sans-serif';
export const BODY_FONT = '"Inter", "Segoe UI", "Trebuchet MS", "DejaVu Sans", sans-serif';

export function headFont(px, weight = 900) {
  return `${weight} ${px}px ${HEAD_FONT}`;
}

export function bodyFont(px, weight = 600) {
  return `${weight} ${px}px ${BODY_FONT}`;
}

/** RGB triple of the stress ramp at ratio s (0 calm, 1 at the limit). */
export function stressRGB(s) {
  const v = Math.max(0, Math.min(1, s));
  for (let i = 1; i < STRESS_STOPS.length; i++) {
    const [b, cb] = STRESS_STOPS[i];
    const [a, ca] = STRESS_STOPS[i - 1];
    if (v <= b) {
      const t = (v - a) / (b - a);
      return [0, 1, 2].map((k) => Math.round(ca[k] + (cb[k] - ca[k]) * t));
    }
  }
  return STRESS_STOPS.at(-1)[1];
}

export function stressColor(s, alpha = 1) {
  const [r, g, b] = stressRGB(s);
  return alpha >= 1 ? `rgb(${r},${g},${b})` : `rgba(${r},${g},${b},${alpha})`;
}

/** Blend two #rrggbb colours. */
export function mix(hexA, hexB, t) {
  const pa = parseInt(hexA.slice(1), 16);
  const pb = parseInt(hexB.slice(1), 16);
  const r = Math.round(((pa >> 16) & 255) * (1 - t) + ((pb >> 16) & 255) * t);
  const g = Math.round(((pa >> 8) & 255) * (1 - t) + ((pb >> 8) & 255) * t);
  const b = Math.round((pa & 255) * (1 - t) + (pb & 255) * t);
  return `rgb(${r},${g},${b})`;
}

export function mixRGB(hex, rgb, t) {
  const p = parseInt(hex.slice(1), 16);
  const r = Math.round(((p >> 16) & 255) * (1 - t) + rgb[0] * t);
  const g = Math.round(((p >> 8) & 255) * (1 - t) + rgb[1] * t);
  const b = Math.round((p & 255) * (1 - t) + rgb[2] * t);
  return `rgb(${r},${g},${b})`;
}
