/**
 * Zweisprachigkeit (Deutsch/Englisch). Texte stehen als Paar direkt im Code: t('Verbindung', 'Connection').
 * Dieses Modul ist reines TypeScript (auch im Worker und in den Node-Skripten nutzbar). In der Oberfläche meldet der
 * Sprach-Store (lang.svelte.ts) einen „tracker“ an: t() liest dann den reaktiven Zustand mit, damit sich abgeleitete
 * Werte beim Umschalten neu berechnen.
 */
export type Lang = 'de' | 'en';

let current: Lang = 'de';
let track: (() => void) | null = null;

/** Text in der aktuellen Sprache */
export function t(de: string, en: string): string {
  track?.();
  return current === 'en' ? en : de;
}

export function getLang(): Lang {
  track?.();
  return current;
}

export function setLang(l: Lang) {
  current = l;
}

/** vom Sprach-Store: Lesen des reaktiven Zustands (macht t() in $derived und Vorlagen reaktiv) */
export function setTracker(fn: (() => void) | null) {
  track = fn;
}

/** Systemsprache: Deutsch, wenn die bevorzugte Sprache Deutsch ist, sonst immer Englisch */
export function systemLang(langs: readonly string[] | undefined): Lang {
  const first = (langs && langs[0]) || 'de';
  return /^de\b/i.test(first) ? 'de' : 'en';
}

/** Zahl mit Komma (de) bzw. Punkt (en) */
export function num(v: number, digits = 2): string {
  const r = Math.round(v * 10 ** digits) / 10 ** digits;
  return r.toLocaleString(getLang() === 'en' ? 'en-GB' : 'de-DE', { maximumFractionDigits: digits });
}
