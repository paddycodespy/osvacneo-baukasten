/**
 * Neue Version verfügbar? Einmal pro Start, kurz nach dem Öffnen, fragt die App bei GitHub nach dem neuesten Release.
 * Ist es neuer als die eigene Version, zeigt die Kopfzeile einen Hinweis mit Link zur Release-Seite.
 * „Später“ blendet ihn bis zum nächsten Start aus, „Diese Version überspringen“ merkt sich die Version
 * (bei einer noch neueren erscheint der Hinweis wieder). Ohne Internet oder bei Fehlern passiert nichts.
 *
 * Nicht gefragt wird mit `npm run dev` und in automatisierten Browsern (navigator.webdriver: Prüfungen, Aufnahme der
 * Anleitungsbilder), damit dort kein Hinweis je nach Stand auf GitHub auftaucht. Die Prüfung test:ui schaltet ihn mit
 * `window.__OSVAC_UPDATE_TEST__ = true` wieder ein und liefert die Antwort von GitHub selbst.
 */
import { RELEASES_API, isNewer, parseVersion, releaseLink } from './update';

const SKIP_KEY = 'osvacneo-update-skip';
/** Wartezeit nach dem Start: erst lädt der CAD-Kern */
const DELAY_MS = 3000;
const TIMEOUT_MS = 10000;

function skipped(): string {
  try {
    return localStorage.getItem(SKIP_KEY) ?? '';
  } catch {
    return '';
  }
}

class UpdateState {
  /** neuere Version und Link zur Release-Seite, sonst null */
  available = $state<{ version: string; url: string } | null>(null);

  init() {
    const test = typeof window !== 'undefined' && (window as { __OSVAC_UPDATE_TEST__?: boolean }).__OSVAC_UPDATE_TEST__ === true;
    if (!test && (import.meta.env.DEV || navigator.webdriver)) return;
    setTimeout(() => void this.check(), DELAY_MS);
  }

  async check() {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), TIMEOUT_MS);
    try {
      const res = await fetch(RELEASES_API, { headers: { Accept: 'application/vnd.github+json' }, signal: ctl.signal, cache: 'no-store' });
      if (!res.ok) return;
      const rel = (await res.json()) as { tag_name?: unknown; html_url?: unknown; draft?: unknown; prerelease?: unknown };
      if (typeof rel.tag_name !== 'string' || rel.draft || rel.prerelease) return;
      const v = parseVersion(rel.tag_name);
      if (!v) return;
      const version = v.nums.join('.') + (v.pre ? '-' + v.pre : '');
      if (!isNewer(version, __APP_VERSION__) || skipped() === version) return;
      this.available = { version, url: releaseLink(rel.html_url) };
    } catch {
      /* offline, GitHub nicht erreichbar oder Grenze für Abfragen erreicht: kein Hinweis */
    } finally {
      clearTimeout(timer);
    }
  }

  /** bis zum nächsten Start ausblenden */
  later() {
    this.available = null;
  }

  /** diese Version nicht mehr melden */
  skip() {
    if (!this.available) return;
    try {
      localStorage.setItem(SKIP_KEY, this.available.version);
    } catch {
      /* ohne Speicher gilt es nur bis zum nächsten Start */
    }
    this.available = null;
  }
}

export const update = new UpdateState();
