/**
 * Prüft die englische Oberfläche (npm run build && npm run test:sprache):
 *  - Browser auf Englisch: Oberfläche startet englisch, Titel „osVAC neo Kit“, Flagge zeigt die aktuelle Sprache,
 *    Umschalten auf Deutsch und zurück bleibt nach dem Neuladen gemerkt; Browser auf Deutsch: startet deutsch
 *  - englischer Dateiname beim Download
 *  - geht alle Adaptertypen und Schritte durch (Freiform: alle Vorlagen, alle Karten, alle Formen), klappt
 *    Erklärungen und Bereiche auf und meldet jeden Text, der noch deutsch aussieht, und Beschriftungen,
 *    die in den (englisch längeren) Skizzen anstoßen
 *
 * Chrome/Chromium/Edge wird gesucht (scripts/lib/preview.ts), sonst CHROME_PATH angeben. Andere Adresse statt eigenem Server: BASE_URL=http://localhost:5173/
 */
import type { Page } from 'playwright-core';
import { withPreview } from './lib/preview';
import { OVERLAP } from './lib/overlap';
import { setLang } from '../src/lib/i18n';
import { exportName } from '../src/lib/partnames';
import { deriveParams } from '../src/lib/osvac/params';
import { KINDS, PROBE_KIND } from '../src/lib/osvac/catalog';
import { partsFree } from '../src/lib/osvac/assemblies';
import { TEMPLATES } from '../src/lib/osvac/freeform';
import { DEFAULT_TRUNK, type TrunkEnd } from '../src/lib/osvac/trunk';
import { DEFAULT_HOLDER, type HolderType } from '../src/lib/osvac/holder';
import { DEFAULT_MAGNET } from '../src/lib/osvac/magnet';
import { DEFAULT_PIPE } from '../src/lib/osvac/machine';

const results: { name: string; ok: boolean; msg?: string }[] = [];
function expect(cond: unknown, msg: string) {
  if (!cond) throw new Error(msg);
}
async function test(name: string, run: () => Promise<void>) {
  try {
    await run();
    results.push({ name, ok: true });
  } catch (e) {
    results.push({ name, ok: false, msg: (e as Error).message });
  }
}
/** warten, bis die Berechnung steht (Statuszeile in beiden Sprachen) */
async function ready(pg: Page) {
  await pg.waitForTimeout(400);
  const status = pg.locator('.stage-foot .status');
  for (let i = 0; i < 600; i++) {
    const t = await status.innerText();
    if (/Bereit|nicht druckbar|Ready|Not printable|Kontur fehlt|Contour still/.test(t)) return;
    if (/Fehler|error/.test(t)) return;
    await pg.waitForTimeout(250);
  }
  throw new Error('Berechnung nicht fertig geworden');
}

/** Wörter und Zeichen, die es im Englischen nicht gibt */
const GERMAN = /[äöüÄÖÜß]|Kupplung|Stecker|Schlauch|Drehring|Ordner|Rohr|Platte|Spitze|Anschluss|Passung|Gerät|Schieber|Halter|Nebenluft|Freiform|Bogen|Absatz|Abzweig|Stutzen|Muffe|Zapfen|Vorlage|Baustein|\b(der|die|das|und|nicht|oder|ist|wird|mit|für|auf|zum|zur|beim|einen?|sind|bis|vom|im|Seite|Länge|Breite|Höhe|Tiefe|Spiel)\b/i;
/** Namen, die in beiden Sprachen gleich bleiben */
const KEEP = [/osVAC neo/g, /Ludo Kerz/g, /Hobbyhimmel Stuttgart/g, /Auf Deutsch umschalten/g, /Sprache: Deutsch/g, /paddycodespy/g];

/** Sichtbarer Text der Seite (ohne 3D-Ansicht) und Beschriftungen für Bildschirmleser und Tooltips */
const COLLECT = `(() => {
  const out = [];
  for (const sel of ['.topbar', '.stage-head', '.stage-tools', '.stage-foot', '.panel', '[role=dialog]']) {
    for (const el of document.querySelectorAll(sel)) out.push(...el.innerText.split('\\n'));
  }
  for (const el of document.querySelectorAll('[aria-label],[title]')) {
    if (el.closest('.viewport')) continue;
    for (const a of ['aria-label', 'title']) if (el.getAttribute(a)) out.push(el.getAttribute(a));
  }
  return out.map((s) => s.trim()).filter(Boolean);
})()`;

const found = new Map<string, string>();
let scans = 0;
const overlaps = new Map<string, string>();
async function scan(pg: Page, where: string) {
  scans++;
  await pg.waitForTimeout(150);
  // Bereiche aufklappen und Erklärungen öffnen, damit auch deren Texte geprüft werden
  await pg.evaluate(() => {
    for (const d of document.querySelectorAll('.panel details')) (d as HTMLDetailsElement).open = true;
    for (const b of document.querySelectorAll('.panel button.help-btn[aria-expanded="false"]')) (b as HTMLButtonElement).click();
  });
  await pg.waitForTimeout(150);
  for (let line of (await pg.evaluate(COLLECT)) as string[]) {
    for (const k of KEEP) line = line.replace(k, '');
    // auch HTML-Entitäten, die als Text erscheinen (&nbsp; in einem t('…') ist kein Leerzeichen)
    if ((GERMAN.test(line) || /&[a-z]+;/.test(line)) && !found.has(line)) found.set(line, where);
  }
  // Überschrift (Kurzname) ohne „osVAC neo“, wie auf Deutsch
  const code = (await pg.locator('h1.code').innerText().catch(() => '')).replace(/\s+/g, ' ');
  if (/osVAC/.test(code) && !found.has('Überschrift: ' + code)) found.set('Überschrift: ' + code, where);
  for (const r of (await pg.evaluate(OVERLAP)) as string[]) if (!overlaps.has(r)) overlaps.set(r, where);
}

/**
 * Jede Auswahl im Schritt (bzw. in der offenen Karte) einmal anklicken und prüfen, dann alle Kästchen an;
 * am Ende wieder die erste Auswahl, damit der nächste Durchgang ähnlich anfängt.
 */
async function exercise(pg: Page, root: string, where: string) {
  const groups = pg.locator(`${root} [role=radiogroup]:not([aria-label="Adapter type"]):not([aria-label="Template"])`);
  const ng = await groups.count();
  for (let g = 0; g < ng; g++) {
    const grp = groups.nth(g);
    if (!(await grp.isVisible().catch(() => false))) continue;
    const label = await grp.getAttribute('aria-label');
    const radios = grp.getByRole('radio');
    const n = await radios.count();
    for (let i = n - 1; i >= 0; i--) {
      const r = radios.nth(i);
      if (!(await r.isVisible().catch(() => false)) || (await r.isDisabled())) continue;
      await r.click();
      await scan(pg, `${where}, ${label} ${i + 1}`);
    }
  }
  const boxes = pg.locator(`${root} input[type=checkbox]:not(:checked):not(:disabled)`);
  const nb = await boxes.count();
  for (let i = 0; i < nb; i++) await boxes.nth(i).check({ force: true }).catch(() => {});
  if (nb) await scan(pg, `${where}, alle Extras`);
}

const tabs = (pg: Page) => pg.locator('.step-tab');
async function goStep(pg: Page, i: number) {
  const tab = tabs(pg).nth(i);
  if (await tab.isDisabled()) return false;
  await tab.click();
  return true;
}

/** alle Karten der Freiform nacheinander öffnen; Ende B auch in jeder Befestigungsart */
async function freeformCards(pg: Page, where: string) {
  const heads = pg.locator('.chain .card-head');
  const n = await heads.count();
  for (let i = 0; i < n; i++) {
    await heads.nth(i).click();
    await scan(pg, `${where}, Karte ${i + 1}`);
    await exercise(pg, '.chain .card.open', `${where}, Karte ${i + 1}`);
    // Formen des Querschnitts durchschalten (Knöpfe mit Symbol), zurück auf die erste
    const shapes = pg.locator('.chain .card.open .shapes .shape');
    const sn = await shapes.count();
    if (sn && i > 0 && i < n - 1) {
      const sel = await pg.locator('.chain .card.open .shapes .shape.sel').getAttribute('title');
      for (let k = 0; k < sn - 1; k++) {
        await shapes.nth(k).click();
        await scan(pg, `${where}, Karte ${i + 1}, Form ${k + 1}`);
      }
      if (sel) await pg.locator(`.chain .card.open .shapes .shape[title="${sel}"]`).click();
    }
    await heads.nth(i).click();
  }
}

/** Namen der Teile im 3MF auf Englisch: nur die Namensliste der Teile (ohne Geometrie), über alle Typen und Arten */
await test('Teilenamen im Export englisch', async () => {
  const p = deriveParams({});
  const names = new Set<string>();
  type Opts = Parameters<NonNullable<(typeof KINDS)[number]['parts']>>[1];
  const base: Opts[] = [{}, { supports: true }];
  for (const k of [...KINDS, PROBE_KIND]) {
    if (!k.parts) continue;
    const v: Opts[] = [...base];
    if (k.holder) for (const type of ['female', 'male', 'quiver', 'hook', 'clip'] as HolderType[]) v.push({ holder: { ...DEFAULT_HOLDER, type, count: 2 } });
    if (k.magnet)
      v.push(
        { magnet: { ...DEFAULT_MAGNET, hoseMode: 'small', hoses: [{ d: 32, hand: 'left' }, { d: 32, hand: 'right' }] } },
        { magnet: { ...DEFAULT_MAGNET, ports: [{ t: 'F', d: 32, cap: true }, { t: 'M', d: 32, cap: true }] } },
      );
    if (k.sweep) for (const grid of ['with', 'only'] as const) v.push({ sweep: { width: 236, grid, pipeGap: 0.4 } });
    if (k.trunk) for (const end of ['ring', 'crescent', 'funnel', 'flat'] as TrunkEnd[]) v.push({ trunk: { ...DEFAULT_TRUNK, column: 65, links: 2, end } });
    if (k === PROBE_KIND)
      v.push({ probe: { items: [{ t: 'F', d: 32 }, { t: 'M', d: 32 }, { t: 'S', d: 36 }, { t: 'S', d: 36, orig: true }, { t: 'P', pipe: { ...DEFAULT_PIPE, ribs: true } }, { t: 'R', d: 32, grip: 0.15 }] } } as Opts);
    for (const o of v) for (const q of k.parts(p, { text: true, knurl: true, ...o })) names.add(q.name);
  }
  for (const tp of TEMPLATES) for (const q of partsFree(p, { text: true, knurl: true, supports: true, free: tp.make() })) names.add(q.name);
  setLang('en');
  const bad = [...names].map((n) => [n, exportName(n)]).filter(([, e]) => GERMAN.test(e) || /\d,\d/.test(e));
  setLang('de');
  expect(names.size > 40, `nur ${names.size} Namen gefunden`);
  expect(!bad.length, bad.map(([n, e]) => `„${n}“ → „${e}“`).join(', '));
});

await withPreview(4181, async (url, browser) => {
  const errors: string[] = [];

  // Browser auf Deutsch: deutsch
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'de-DE' });
    const pg = await ctx.newPage();
    await pg.goto(url);
    await test('Browser deutsch: Oberfläche deutsch', async () => {
      expect((await pg.locator('html').getAttribute('lang')) === 'de', 'html lang ist nicht de');
      expect((await pg.title()).includes('osVAC neo Baukasten'), 'Titel: ' + (await pg.title()));
      expect((await tabs(pg).first().innerText()).includes('Verbindung'), 'erster Schritt nicht „Verbindung“');
      expect((await pg.getByTestId('lang-toggle').getAttribute('aria-label')) === 'Switch to English', 'Knopf zum Umschalten falsch beschriftet');
    });
    await ctx.close();
  }

  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: process.env.SPRACHE_GEGENPROBE ? 'de-DE' : 'en-US', acceptDownloads: true });
  const pg = await ctx.newPage();
  pg.on('pageerror', (e) => errors.push(String(e)));
  pg.setDefaultTimeout(20000);
  await pg.goto(url);
  await ready(pg);

  await test('Browser englisch: Oberfläche englisch, Name osVAC neo Kit', async () => {
    expect((await pg.locator('html').getAttribute('lang')) === 'en', 'html lang ist nicht en');
    expect((await pg.title()).includes('osVAC neo Kit'), 'Titel: ' + (await pg.title()));
    expect((await pg.locator('.topbar').innerText()).includes('KIT'), 'Wortmarke ohne „KIT“');
    expect((await tabs(pg).first().innerText()).includes('Connection'), 'erster Schritt nicht „Connection“');
    expect((await pg.getByTestId('lang-toggle').getAttribute('aria-label')) === 'Auf Deutsch umschalten', 'Knopf zum Umschalten falsch beschriftet');
    expect((await pg.locator('a', { hasText: 'Manual' }).getAttribute('href'))?.includes('manual.html'), 'Link zur englischen Anleitung fehlt');
  });

  await test('Umschalten auf Deutsch und zurück, bleibt gemerkt', async () => {
    const btn = pg.getByTestId('lang-toggle');
    await btn.click();
    expect((await tabs(pg).first().innerText()).includes('Verbindung'), 'nach dem Klick nicht deutsch');
    expect((await pg.locator('html').getAttribute('lang')) === 'de', 'html lang nach dem Klick nicht de');
    await pg.reload();
    await ready(pg);
    expect((await tabs(pg).first().innerText()).includes('Verbindung'), 'Deutsch nach dem Neuladen nicht gemerkt');
    await btn.click();
    expect((await tabs(pg).first().innerText()).includes('Connection'), 'zurück auf Englisch wirkt nicht');
    await pg.reload();
    await ready(pg);
    expect((await tabs(pg).first().innerText()).includes('Connection'), 'Englisch nach dem Neuladen nicht gemerkt');
  });

  await test('Download mit englischem Dateinamen', async () => {
    await goStep(pg, (await tabs(pg).count()) - 1);
    const [d] = await Promise.all([pg.waitForEvent('download', { timeout: 120000 }), pg.locator('.dl', { hasText: 'STL' }).click()]);
    const name = d.suggestedFilename();
    expect((await pg.locator('a.lic-link').getAttribute('href'))?.includes('licenses.html'), 'Link zur englischen Lizenzseite fehlt');
    expect(name.endsWith('.stl') && !GERMAN.test(name) && !/Kupplung|Stecker|Schlauch|Drehring|Rohr/.test(name), 'Dateiname: ' + name);
  });

  await test('Alle Texte englisch, keine Beschriftung stößt in den Skizzen an', async () => {
    await goStep(pg, 0);
    const kinds = pg.getByRole('radiogroup', { name: 'Adapter type' }).getByRole('radio');
    const nk = await kinds.count();
    expect(nk > 5, 'Adaptertypen nicht gefunden');
    for (let k = 0; k < nk; k++) {
      await goStep(pg, 0);
      const radio = kinds.nth(k);
      if (await radio.isDisabled()) continue;
      await radio.click();
      const kname = (await radio.innerText()).split('\n')[0];
      await ready(pg);
      const nt = await tabs(pg).count();
      for (let s = 0; s < nt; s++) {
        if (!(await goStep(pg, s))) continue;
        const where = `${kname}, Schritt ${s + 1}`;
        await scan(pg, where);
        // Freiform: alle Vorlagen und darin alle Karten
        const tpl = pg.getByRole('radiogroup', { name: 'Template' }).getByRole('radio');
        if (s === 1 && (await tpl.count())) {
          const n = await tpl.count();
          for (let i = 0; i < n; i++) {
            await tpl.nth(i).click();
            const load = pg.getByRole('button', { name: 'Load template' });
            if (await load.count()) await load.click();
            await pg.waitForTimeout(300);
            await freeformCards(pg, `${where}, Vorlage ${i + 1}`);
          }
        }
        // Saugrüssel: ohne Säule ist der Download gesperrt, für die Texte dort die Säule eintragen
        const col = pg.getByRole('textbox', { name: 'Ø of the column' });
        if (await col.count()) {
          await col.fill('65');
          await col.press('Enter');
        }
        await exercise(pg, '.step-body', where);
        // das Durchklicken schaltet die Schelle aus: wieder einschalten
        const clamp = pg.getByLabel('With clamp for a round column');
        if ((await clamp.count()) && !(await clamp.isChecked())) await clamp.check();
      }
    }
    console.log(`${scans} Zustände geprüft`);
    expect(!found.size, `${found.size} Texte noch deutsch:\n` + [...found].map(([t, w]) => `   „${t}“ (${w})`).join('\n'));
    expect(!overlaps.size, `${overlaps.size} Beschriftungen stoßen an:\n` + [...overlaps].map(([t, w]) => `   ${t} (${w})`).join('\n'));
  });

  if (errors.length) results.push({ name: 'keine Skriptfehler im Browser', ok: false, msg: errors.join(' | ') });
  await ctx.close();
});

for (const r of results) console.log(`${r.ok ? 'ok    ' : 'FEHLER'} ${r.name}${r.msg ? ': ' + r.msg : ''}`);
const bad = results.filter((r) => !r.ok).length;
console.log(bad ? `${bad} Prüfungen fehlerhaft` : 'Alle Prüfungen in Ordnung');
process.exit(bad ? 1 : 0);
