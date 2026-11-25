import type { CSSProperties } from 'react';

/**
 * Bộ màu của một Không gian (plan/12 8.7). Tính một lần ở gốc khung bên trong rồi các phần dùng biến CSS:
 * --space-color (màu gốc), --space-accent (màu nhấn đọc được trên nền), --space-accent-soft / -strong (nền nhạt).
 * Màu nhấn được pha dần về đen (nền sáng) hoặc trắng (nền tối) cho tới khi đủ tương phản.
 */
export const DEFAULT_SPACE_COLOR = '#6366f1';
export const SPACE_PRESET_ICONS = ['📁', '📚', '💼', '🎯', '🚀', '🏠', '🎓', '💡', '📝', '🔬', '🎨', '🌿', '⚡', '🏗️', '🎮', '🔧'];
export const SPACE_PRESET_COLORS = [
  '#1a73e8', '#6366f1', '#8b5cf6', '#ec4899', '#ef4444',
  '#f59e0b', '#10b981', '#06b6d4', '#3b82f6', '#64748b',
  '#a855f7', '#f97316',
];
/** Khớp --surface ở app/globals.css */
const SURFACE = { light: '#ffffff', dark: '#202124' } as const;

type RGB = [number, number, number];
export type ThemeMode = 'light' | 'dark';

export function parseHex(color: string | null | undefined): RGB | null {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec((color ?? '').trim());
  if (!m) return null;
  const h = m[1].length === 3 ? m[1].split('').map((c) => c + c).join('') : m[1];
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as RGB;
}

const toHex = (c: RGB) => `#${c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
const channel = (v: number) => {
  const s = v / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
};
export const luminance = ([r, g, b]: RGB) => 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);

/** Độ tương phản WCAG giữa hai màu (1 → 21). */
export function contrast(a: RGB, b: RGB): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const mix = (a: RGB, b: RGB, t: number): RGB => [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * t) as RGB;

/** Màu nhấn đọc được trên nền của giao diện đang dùng (tương phản ≥ min). */
export function readableAccent(color: string | null | undefined, mode: ThemeMode, min = 5): string {
  const base = parseHex(color) ?? (parseHex(DEFAULT_SPACE_COLOR) as RGB);
  const bg = parseHex(SURFACE[mode]) as RGB;
  const target: RGB = mode === 'light' ? [0, 0, 0] : [255, 255, 255];
  let c = base;
  for (let step = 1; contrast(c, bg) < min && step <= 20; step += 1) c = mix(base, target, step / 20);
  return toHex(c);
}

/** Biến CSS màu Không gian, gắn ở gốc khung bên trong. */
export function spaceThemeVars(color: string | null | undefined, mode: ThemeMode): CSSProperties {
  const accent = readableAccent(color, mode);
  const soft = mode === 'light' ? 12 : 22;
  const strong = mode === 'light' ? 20 : 32;
  return {
    '--space-color': toHex(parseHex(color) ?? (parseHex(DEFAULT_SPACE_COLOR) as RGB)),
    '--space-accent': accent,
    '--space-accent-soft': `color-mix(in srgb, ${accent} ${soft}%, transparent)`,
    '--space-accent-strong': `color-mix(in srgb, ${accent} ${strong}%, transparent)`,
  } as CSSProperties;
}
