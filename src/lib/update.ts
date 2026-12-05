/**
 * Hinweis auf eine neue Version: reine Logik ohne Oberfläche (auch in Node-Skripten nutzbar).
 * Die neueste Version liest die App beim Start aus GitHub (Releases, ohne Entwürfe und Vorabversionen).
 * Heruntergeladen wird nichts: Der Knopf im Hinweis öffnet nur die Release-Seite.
 */
export const REPO = 'paddycodespy/osvacneo-baukasten';
export const RELEASES_API = `https://api.github.com/repos/${REPO}/releases/latest`;
export const RELEASES_PAGE = `https://github.com/${REPO}/releases/latest`;

/** „v0.8.1“ oder „0.9.0-beta.1“ → Hauptteile und Zusatz; null bei unbekannter Schreibweise */
export function parseVersion(s: string): { nums: [number, number, number]; pre: string } | null {
  const m = /^v?(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?$/.exec(s.trim());
  return m ? { nums: [Number(m[1]), Number(m[2]), Number(m[3])], pre: m[4] ?? '' } : null;
}

/**
 * Ist `latest` neuer als `current`? Vergleicht Haupt-, Neben- und Fehlerversion; bei Gleichstand ist die
 * fertige Version neuer als eine Vorabversion (0.9.0 > 0.9.0-beta.1). Unlesbare Angaben gelten nie als neuer.
 */
export function isNewer(latest: string, current: string): boolean {
  const a = parseVersion(latest);
  const b = parseVersion(current);
  if (!a || !b) return false;
  for (let i = 0; i < 3; i++) if (a.nums[i] !== b.nums[i]) return a.nums[i] > b.nums[i];
  return !a.pre && !!b.pre;
}

/** Link zur Release-Seite: nur Adressen dieses Repositorys, sonst die allgemeine Seite der neuesten Version */
export function releaseLink(htmlUrl: unknown): string {
  return typeof htmlUrl === 'string' && htmlUrl.startsWith(`https://github.com/${REPO}/releases/`) ? htmlUrl : RELEASES_PAGE;
}
