/**
 * Prüft alle Skizzen der Oberfläche: Beschriftungen dürfen keine Linien oder Flächen berühren,
 * sich nicht gegenseitig überdecken und nicht aus der Skizze ragen.
 *
 * Ablauf: baut nichts selbst, sondern startet `vite preview` auf dem fertigen Build (vorher `npm run build`),
 * klickt sich mit Chrome durch alle Stellen mit Skizzen und meldet jede Überschneidung.
 *
 *   npm run build && npm run test:sketches
 *
 * Chrome/Chromium/Edge wird gesucht (scripts/lib/preview.ts), sonst CHROME_PATH angeben. Andere Adresse statt eigenem Server: BASE_URL=http://localhost:5173/
 */
import type { Page } from 'playwright-core';
import { withPreview } from './lib/preview';

const SHAPES = ['Kreis', 'Ellipse', 'Langloch', 'Rechteck', 'D-Form', 'Trapez'];

import { OVERLAP } from './lib/overlap';

async function main() {
  const found = new Map<string, string>();
  await withPreview(4179, async (url, browser) => {
    const pg: Page = await browser.newPage({ viewport: { width: 1440, height: 900 }, locale: 'de-DE' });
    await pg.goto(url);
    const chk = async (state: string) => {
      await pg.waitForTimeout(150);
      for (const r of (await pg.evaluate(OVERLAP)) as string[]) if (!found.has(r)) found.set(r, state);
    };
    const step = (name: string) => pg.locator('.step-tab', { hasText: name }).click();

    // Stutzen
    await pg.getByRole('radio', { name: 'Kupplung → Stutzen' }).click();
    await step('Größen');
    await chk('Stutzen aufgesteckt');
    await pg.getByRole('radio', { name: 'Adapter kommt in die Öffnung' }).click();
    await chk('Stutzen eingesteckt');
    // Maße der Dichtnut im Download (Kasten aufklappen; erscheint, sobald die Teileliste steht)
    await step('Download');
    await pg.locator('details.seal summary').click();
    await chk('Dichtnut');

    // Schieber einzeln mit und ohne Befestigung
    await step('Verbindung');
    await pg.getByRole('radio', { name: /Schieber einzeln/ }).click();
    await step('Größen');
    await chk('Schieber einzeln');
    await pg.getByRole('radio', { name: 'Ohne' }).click();
    await chk('Schieber ohne Befestigung');

    // Freiform: alle Bausteine, alle Formen, Gerät in beiden Befestigungen
    await step('Verbindung');
    await pg.getByRole('radio', { name: 'Freiform' }).click();
    await step('Aufbau');
    await pg.locator('.card-head', { hasText: 'Bogen' }).first().click();
    await chk('Bogen');
    for (const t of ['Gerade', 'Übergang', 'Absatz']) {
      await pg.locator('.add-btn', { hasText: t }).click();
      await chk(t);
      if (t === 'Gerade') continue;
      for (const sh of SHAPES) {
        await pg.locator('.card.open .shape', { hasText: sh }).click();
        await chk(`${t} ${sh}`);
      }
    }
    // Abzweig mit Ende C
    await pg.locator('.add-btn', { hasText: 'Abzweig' }).click();
    await chk('Abzweig');
    await pg.locator('.add-btn', { hasText: 'Schieber' }).click();
    await chk('Schieber');
    await pg.locator('.card-head', { hasText: 'Ende C ·' }).click();
    await chk('Ende C');
    await pg.locator('.card-head', { hasText: 'Ende B' }).click();
    await pg.locator('.seg button', { hasText: 'Gerät' }).first().click();
    for (const mode of ['Über den Stutzen', 'In die Öffnung']) {
      await pg.getByRole('radio', { name: mode }).click();
      for (const sh of SHAPES) {
        await pg.locator('.card.open .shape', { hasText: sh }).click();
        await chk(`Gerät ${mode} ${sh}`);
      }
    }
    // Flansch mit Dichtband
    await pg.getByRole('radio', { name: 'Mit Flansch' }).click();
    await chk('Flansch');
    await pg.locator('.card.open summary', { hasText: 'Extras' }).click();
    await pg.getByLabel('Nut für ein Dichtband').check();
    await chk('Flansch mit Dichtung');
  });
  for (const [r, st] of found) console.log(`[${st}] ${r}`);
  console.log(found.size ? `${found.size} Überschneidungen` : 'Skizzen: keine Überschneidungen');
  process.exit(found.size ? 1 : 0);
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
