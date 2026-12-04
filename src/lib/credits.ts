/**
 * Namensnennung und Lizenz an einer Stelle (App, 3MF, STL, STEP).
 * CC BY-NC-SA 4.0 verlangt Urheber, Lizenz und einen Hinweis, dass das Werk verändert wurde.
 * Texte in der gewählten Sprache (Deutsch: „osVAC neo Baukasten“, Englisch: „osVAC neo Kit“).
 */
import { t } from './i18n';

export const credit = () =>
  t('Basiert auf osVAC neo von Ludo Kerz, ursprünglich entstanden im Hobbyhimmel Stuttgart.', 'Based on osVAC neo by Ludo Kerz, originally created at Hobbyhimmel Stuttgart.');
export const changes = () =>
  t(
    'Für den Baukasten nachgebaut und verändert: Maße, Spaltmaße und Stutzen sind frei einstellbar, Freiform-Adapter aus eigenen Bausteinen zusammengesetzt.',
    'Rebuilt and modified for the kit: dimensions, clearances and ports are freely adjustable, freeform adapters are assembled from building blocks.',
  );
export const LICENSE_NAME = 'CC BY-NC-SA 4.0';
export const licenseUrl = () => t('https://creativecommons.org/licenses/by-nc-sa/4.0/deed.de', 'https://creativecommons.org/licenses/by-nc-sa/4.0/');
/** Name der App in der gewählten Sprache */
export const appName = () => t('osVAC neo Baukasten', 'osVAC neo Kit');
/** Kopf einer binären STL-Datei: höchstens 80 Zeichen ASCII, darf nicht mit „solid“ beginnen */
export const stlHeader = () => t('osVAC neo Baukasten, nach osVAC neo (Ludo Kerz) - CC BY-NC-SA 4.0', 'osVAC neo Kit, after osVAC neo (Ludo Kerz) - CC BY-NC-SA 4.0');
/** Ersteller in 3MF (Designer) und STEP (Autor); Ludo Kerz steht als Urheber der Vorlage in credit() */
export const creator = () => appName();
