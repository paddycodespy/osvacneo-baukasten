import { t } from './i18n';

/**
 * Fehler, die die Oberfläche zeigen darf. Alles andere (WebAssembly-Ausnahmen von OpenCascade, Programmfehler)
 * wird in der Konsole protokolliert und in der Oberfläche durch einen allgemeinen, verständlichen Satz ersetzt.
 */
export class UserError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'UserError';
  }
}

/**
 * Hinweise eines Körpers, der trotzdem gebaut wurde (z. B. weggelassene Klemmrippen). Der Worker leert die Liste vor
 * jedem Körper, liest sie danach aus und gibt sie mit dem Ergebnis (und im Browser-Speicher) weiter.
 */
export const partNotes: string[] = [];

export const genericError = () =>
  t(
    'Mit diesen Maßen lässt sich der Adapter nicht berechnen. Bitte einen Wert etwas ändern. Hilft das nicht, die Seite neu laden.',
    "The adapter can't be calculated with these dimensions. Please change a value slightly. If that doesn't help, reload the page.",
  );

/** Text für die Oberfläche: eigene Meldungen unverändert, technische Fehler als allgemeiner Hinweis. */
export function userMessage(e: unknown): string {
  if (e instanceof UserError) return e.message;
  console.error('[osVAC neo Baukasten]', e);
  return genericError();
}

/** Teilname für Meldungen: „Formstück 2 · Übergang“ heißt in der Oberfläche „Baustein 2 (Übergang)“. */
export function partLabel(name: string): string {
  const m = /^Formstück (\d+) · (.+)$/.exec(name);
  if (m) return t(`Baustein ${m[1]} (${m[2]})`, `Block ${m[1]} (${BLOCK_EN[m[2]] ?? m[2]})`);
  if (name.startsWith('Geräteanschluss C') || name === 'Übergang zum Gerät C' || name === 'Anschlagring C') return t('Der Geräteanschluss an Ende C', 'The device connection at end C');
  if (name.startsWith('Übergang zu Ende C')) return t('Der Übergang zu Ende C', 'The transition to end C');
  if (name.startsWith('Geräteanschluss') || name.startsWith('Übergang zum Gerät') || name === 'Anschlagring') return t('Der Geräteanschluss', 'The device connection');
  if (name.startsWith('Übergang zu Ende B')) return t('Der Übergang zu Ende B', 'The transition to end B');
  return t('Ein Teil des Adapters', 'A part of the adapter');
}

/** Namen der Bausteine in Körpernamen (intern deutsch) auf Englisch */
const BLOCK_EN: Record<string, string> = { Gerade: 'straight', Bogen: 'bend', Übergang: 'transition', Absatz: 'step', Abzweig: 'branch', Schieber: 'blast gate', 'Nebenluft-Regler': 'air bleed' };
