/**
 * Font Configuration — MindHolt PDF
 * Zero external Google Fonts network fetch at build or runtime.
 * Uses MindHolt Swiss system font stack with full CJK, Latin, Hebrew, and Arabic fallbacks.
 */

const SANS_STACK =
  '-apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC", "Helvetica Neue", "Noto Sans SC", "Segoe UI", system-ui, sans-serif';

const MONO_STACK =
  'ui-monospace, "SF Mono", Menlo, Monaco, Consolas, "Fira Code", monospace';

const ARABIC_STACK =
  '"Noto Naskh Arabic", "Geeza Pro", "Al Nile", "Damascus", "Segoe UI", "Arial Unicode MS", sans-serif';

export const inter = {
  className: 'font-sans',
  variable: 'font-sans',
  style: { fontFamily: SANS_STACK },
};

export const jetbrainsMono = {
  className: 'font-mono',
  variable: 'font-mono',
  style: { fontFamily: MONO_STACK },
};

export const notoSansArabic = {
  className: '',
  variable: '',
  style: { fontFamily: ARABIC_STACK },
};

export const fontVariables = '';

export function fontVariablesFor(_direction: 'ltr' | 'rtl'): string {
  return '';
}

export const fontClassNames = {
  sans: inter.className,
  mono: jetbrainsMono.className,
};

export const fontCssVariables = {
  '--font-sans': SANS_STACK,
  '--font-mono': MONO_STACK,
} as const;
