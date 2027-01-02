/**
 * Prüft die wichtigsten Bedienabläufe im Browser (npm run build && npm run test:ui):
 * „Neu anfangen“, Rückfrage vor dem Laden einer Vorlage, Bereich „Versetzen, knicken, drehen“ bleibt offen,
 * Download gesperrt bei Fehlern, gespeicherter Stand nach dem Neuladen, Extras im Namen auf dem Druckbett.
 *
 * Chrome/Chromium/Edge wird gesucht (scripts/lib/preview.ts), sonst CHROME_PATH angeben. Andere Adresse statt eigenem Server: BASE_URL=http://localhost:5173/
 */
import type { Page } from 'playwright-core';
import { mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

const fixture = (n: string) => path.join(import.meta.dirname, 'fixtures', n);
import { withPreview } from './lib/preview';

mkdirSync('out', { recursive: true });

const results: { name: string; ok: boolean; msg?: string }[] = [];
function expect(cond: unknown, msg: string) {
  if (!cond) throw new Error(msg);
}

async function ready(pg: Page) {
  // erst warten, bis eine Berechnung begonnen hat, dann bis sie fertig ist
  await pg.waitForTimeout(400);
  const status = pg.locator('.stage-foot .status');
  for (let i = 0; i < 600; i++) {
    const t = await status.innerText();
    if (t.includes('Bereit') || t.includes('nicht druckbar')) return;
    if (t.includes('Fehler')) throw new Error('Berechnung fehlgeschlagen: ' + (await pg.locator('.error').allInnerTexts()).join(' '));
    await pg.waitForTimeout(250);
  }
  throw new Error('Berechnung nicht fertig geworden');
}
/** Warten, bis die Bedingung gilt (höchstens 15 s): z. B. bis nach einer Korrektur neu gerechnet ist */
async function until(pg: Page, cond: () => Promise<boolean>, msg: string) {
  for (let i = 0; i < 150; i++) {
    if (await cond()) return;
    await pg.waitForTimeout(100);
  }
  throw new Error(msg);
}
const downloadOpen = (pg: Page) => async () => !(await pg.locator('.step-tab', { hasText: 'Download' }).isDisabled());
async function fill(pg: Page, label: string, value: string) {
  const el = pg.getByLabel(label, { exact: true }).first();
  await el.fill(value);
  await el.press('Tab');
  await pg.waitForTimeout(150);
}
const step = (pg: Page, name: string) => pg.locator('.step-tab', { hasText: name }).click();
/**
 * Vorlage wählen und laden, auch wenn vorher die Rückfrage kommt. Wartet, bis die Vorlage wirklich aktiv ist
 * (die Rückfrage erscheint nicht sofort; ohne Warten blieb auf langsamen Rechnern der alte Aufbau stehen).
 */
async function pickTemplate(pg: Page, name: string) {
  const radio = pg.getByRole('radio', { name });
  await radio.click();
  const load = pg.getByRole('button', { name: 'Vorlage laden' });
  for (let i = 0; i < 100; i++) {
    if (await load.count()) await load.click();
    else if ((await radio.getAttribute('aria-checked')) === 'true' && !(await pg.locator('.confirm').count())) return;
    await pg.waitForTimeout(100);
  }
  throw new Error(`Vorlage „${name}“ nicht geladen`);
}

async function test(name: string, pg: Page, run: () => Promise<void>) {
  try {
    await run();
    results.push({ name, ok: true });
  } catch (e) {
    results.push({ name, ok: false, msg: (e as Error).message.split('\n')[0] });
    await pg.screenshot({ path: `out/ui-${name.replace(/\W+/g, '-')}.png` }).catch(() => {});
  }
}

await withPreview(4180, async (url, browser) => {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'de-DE' });
  const pg = await ctx.newPage();
  // THROTTLE=4: Rechner künstlich langsamer machen (Fehler, die nur auf GitHub auftreten, nachstellen)
  if (process.env.THROTTLE) await (await ctx.newCDPSession(pg)).send('Emulation.setCPUThrottlingRate', { rate: Number(process.env.THROTTLE) });
  const errors: string[] = [];
  pg.on('pageerror', (e) => errors.push(String(e)));
  pg.setDefaultTimeout(20000);
  await pg.goto(url);
  await ready(pg);

  await test('Neu anfangen erst nach einer Änderung', pg, async () => {
    expect((await pg.locator('.reset-all').count()) === 0, 'Link ist schon beim ersten Öffnen da');
    await pg.getByRole('radio', { name: 'Freiform' }).click();
    expect((await pg.locator('.reset-all').count()) === 1, 'Link fehlt nach Wahl von Freiform');
  });

  await test('Rückfrage vor dem Laden einer Vorlage', pg, async () => {
    await step(pg, 'Aufbau');
    await pg.locator('.card-head', { hasText: 'Bogen' }).first().click();
    await fill(pg, 'Radius des Bogens', '45');
    await pg.getByRole('radio', { name: 'Gerade auf Stutzen' }).click();
    expect(await pg.locator('.confirm').isVisible(), 'keine Rückfrage trotz geändertem Aufbau');
    await pg.getByRole('button', { name: 'Behalten' }).click();
    expect((await pg.locator('.card-title small').nth(1).innerText()).includes('45'), 'Änderung nach „Behalten“ verloren');
    await pg.getByRole('radio', { name: 'Gerade auf Stutzen' }).click();
    await pg.getByRole('button', { name: 'Vorlage laden' }).click();
    expect(await pg.getByRole('radio', { name: 'Gerade auf Stutzen' }).getAttribute('aria-checked') === 'true', 'Vorlage nicht geladen');
    expect((await pg.locator('.confirm').count()) === 0, 'Rückfrage bleibt stehen');
  });

  await test('Versetzen, knicken, drehen bleibt offen', pg, async () => {
    await pickTemplate(pg, 'Versatz mit Knick');
    await pg.locator('.card-head', { hasText: 'Übergang' }).first().click();
    const d = pg.locator('.card.open details.more', { hasText: 'Versetzen' });
    expect(await d.evaluate((e) => (e as HTMLDetailsElement).open), 'anfangs zu, obwohl Werte gesetzt');
    for (const l of ['Versatz des Endes', 'Knick des Endes', 'Verdrehung des Querschnitts']) await fill(pg, l, '0');
    expect(await d.evaluate((e) => (e as HTMLDetailsElement).open), 'zugeklappt, nachdem alle Werte 0 sind');
  });

  await test('Download gesperrt bei Fehler', pg, async () => {
    // Aussparung breiter als der halbe Umfang: Fehler am Ende B
    await pickTemplate(pg, 'Gerade auf Stutzen');
    await pg.locator('.card-head', { hasText: 'Ende B' }).click();
    await pg.locator('.card.open summary', { hasText: 'Extras' }).click();
    await pg.getByLabel('Aussparung am Rand').check();
    await fill(pg, 'Breite der Aussparung', '150');
    expect(await pg.locator('.step-tab', { hasText: 'Download' }).isDisabled(), 'Download trotz Fehler wählbar');
    // Meldung nennt Feld und Wert, das Feld ist markiert, der Knopf übernimmt den Wert
    expect((await pg.locator('.num-in.flag-error input[aria-label="Breite der Aussparung"]').count()) === 1, 'Feld nicht markiert');
    try {
      await pg.locator('.fix', { hasText: 'Breite der Aussparung auf' }).click();
      // Meldung und Markierung verschwinden sofort; freigegeben ist der Download erst, wenn die fehlgeschlagene
      // Berechnung mit der zu breiten Aussparung durch eine neue ersetzt ist (auf langsamen Rechnern dauert das)
      expect((await pg.locator('.num-in.flag-error').count()) === 0, 'Markierung bleibt nach dem Beheben');
      await until(pg, downloadOpen(pg), 'Vorschlag behebt den Fehler nicht');
      await fill(pg, 'Breite der Aussparung', '20');
      await until(pg, downloadOpen(pg), 'Download nach Korrektur weiter gesperrt');
    } finally {
      // Aussparung wieder aus, auch wenn etwas schiefging (sonst scheitern die folgenden Abläufe mit)
      await pg.getByLabel('Aussparung am Rand').uncheck();
    }
  });

  await test('Teil unter dem Druckbett sperrt den Download', pg, async () => {
    // U-Bogen: Anschluss A ragt tiefer als Ende B auf dem Bett
    await pg.locator('.card-head', { hasText: 'Gerade' }).first().click();
    await fill(pg, 'Länge der Geraden', '5');
    await pg.locator('.add-btn', { hasText: 'Bogen' }).click();
    await fill(pg, 'Winkel des Bogens', '180');
    await fill(pg, 'Radius des Bogens', '40');
    await pg.locator('.card-head', { hasText: 'Ende B' }).click();
    await fill(pg, 'Steckweg', '10');
    await ready(pg);
    expect((await pg.locator('.print-note.error').innerText()).includes('tiefer als Ende B'), 'kein Hinweis auf das Teil unter dem Bett');
    expect(await pg.locator('.step-tab', { hasText: 'Download' }).isDisabled(), 'Download trotz nicht druckbarem Adapter wählbar');
    // Rückweg: Bogen entfernen, dann wieder frei
    await pg.getByRole('button', { name: /^Bogen entfernen/ }).first().click();
    await fill(pg, 'Steckweg', '25');
    await ready(pg);
    expect(!(await pg.locator('.step-tab', { hasText: 'Download' }).isDisabled()), 'Download nach Korrektur weiter gesperrt');
  });

  await test('Stand nach dem Neuladen', pg, async () => {
    await pg.waitForTimeout(800); // Speichern ist leicht verzögert
    await pg.reload();
    await ready(pg);
    expect((await pg.locator('.step-tab.current').innerText()).includes('Aufbau'), 'Schritt nicht wiederhergestellt');
    expect((await pg.locator('.stage-head .code').innerText()).includes('Ø32'), 'Freiform-Aufbau nicht wiederhergestellt');
  });

  await test('Extras im Namen auf dem Druckbett', pg, async () => {
    // Aufbau „Gerade auf Stutzen“ aus dem vorigen Ablauf, Ende B ist noch offen
    if (!(await pg.getByLabel('Löcher für Schrauben').isVisible())) {
      await pg.locator('.card-head', { hasText: 'Ende B' }).click();
      await pg.locator('.card.open summary', { hasText: 'Extras' }).click();
    }
    await pg.getByLabel('Löcher für Schrauben').check();
    await ready(pg);
    await step(pg, 'Download');
    await pg.locator('summary', { hasText: 'Mehrere Adapter' }).click();
    await pg.getByRole('button', { name: 'Aktuellen Adapter hinzufügen' }).click();
    const label = (await pg.locator('.plate li').first().innerText()).trim();
    expect(label.includes('Schrauben'), `Name ohne Extras: ${label}`);
    // Filament je Eintrag und zusammen (kommt nach, falls die Messung noch lief)
    await until(pg, async () => (await pg.locator('.plate-sum').count()) > 0, 'Summe Filament fürs Druckbett fehlt');
    expect(/\d+\s*g/.test(await pg.locator('.plate li .g').first().innerText()), 'Filament beim Druckbett-Eintrag fehlt');
  });

  await test('Flansch an Ende B', pg, async () => {
    await step(pg, 'Aufbau');
    if (!(await pg.getByRole('radio', { name: 'Mit Flansch' }).isVisible())) await pg.locator('.card-head', { hasText: 'Ende B' }).click();
    await pg.getByRole('radio', { name: 'Mit Flansch' }).click();
    await ready(pg);
    expect((await pg.locator('.fi-opt').innerText()).includes('Der Flansch (Ende B) liegt flach'), 'Druckbett-Wahl nicht durch Hinweis ersetzt');
    expect((await pg.locator('.card.open').innerText()).includes('Löcher Ø4,5 mm'), 'Hinweis zu den Löchern fehlt');
    expect(!(await pg.locator('.step-tab', { hasText: 'Download' }).isDisabled()), 'Download mit Flansch gesperrt');
    if (!(await pg.getByLabel('Nut für ein Dichtband').isVisible())) await pg.locator('.card.open summary', { hasText: 'Extras' }).click();
    await pg.getByLabel('Nut für ein Dichtband').check();
    expect((await pg.getByLabel('Rand des Flanschs', { exact: true }).inputValue()) === '18', 'Rand für die Dichtung nicht vergrößert');
    await fill(pg, 'Rand des Flanschs', '10');
    expect(await pg.locator('.step-tab', { hasText: 'Download' }).isDisabled(), 'zu schmaler Rand nicht gesperrt');
    expect((await pg.locator('.card.open').innerText()).includes('mindestens 18 mm'), 'keine verständliche Meldung zum Rand');
    await pg.locator('.fix', { hasText: 'Rand auf 18 mm setzen' }).click();
    expect((await pg.getByLabel('Rand des Flanschs', { exact: true }).inputValue()) === '18', 'Knopf setzt den Rand nicht');
    await pg.locator('.card.open summary', { hasText: 'Feineinstellungen' }).click();
    await pg.getByRole('radio', { name: 'Rund', exact: true }).click();
    expect(await pg.getByLabel('Lochkreis-Durchmesser', { exact: true }).first().isVisible(), 'Felder für den Lochkreis fehlen');
    await ready(pg);
    expect(!(await pg.locator('.step-tab', { hasText: 'Download' }).isDisabled()), 'Lochkreis aus der Vorbelegung passt nicht');
    expect((await pg.locator('.stage-head').innerText()).includes('Flansch'), 'Untertitel ohne Flansch');
    // breiteres Dichtband: Rand wächst mit (im automatischen Lochbild)
    await pg.getByRole('radio', { name: 'Automatisch' }).click();
    await pg.getByRole('radio', { name: '10 mm' }).click();
    expect((await pg.getByLabel('Rand des Flanschs', { exact: true }).inputValue()) === '22', 'Rand wächst nicht mit dem Dichtband');
    // Lochbild nach Maß läuft mit der Öffnung mit, bis es von Hand geändert wird
    await pg.getByRole('radio', { name: 'Rund', exact: true }).click();
    const plateD = () => pg.getByLabel('Durchmesser der Platte', { exact: true }).inputValue();
    const d0 = await plateD();
    await fill(pg, 'Form der Öffnung: Durchmesser', '50');
    const d1 = await plateD();
    expect(d1 !== d0, 'Platten-Ø läuft nicht mit der Öffnung mit');
    await fill(pg, 'Durchmesser der Platte', '140');
    await fill(pg, 'Form der Öffnung: Durchmesser', '40');
    expect((await plateD()) === '140', 'von Hand geänderter Wert wurde überschrieben');
    await pg.locator('.refill-row .help-btn').click();
    expect((await pg.locator('.card.open .help-text').innerText()).includes('Deine eigenen Eingaben'), 'Hilfetext zum Neu-Vorschlagen fehlt');
    await pg.getByRole('button', { name: 'Platte und Löcher neu vorschlagen' }).click();
    expect((await plateD()) !== '140', 'Link stellt die Werte nicht neu ein');
    await ready(pg);
    expect(!(await pg.locator('.step-tab', { hasText: 'Download' }).isDisabled()), 'neu vorbelegter Flansch passt nicht');
    // dreieckige Platte: vorbelegter Lochkreis passt
    await pg.getByRole('radio', { name: 'Dreieck', exact: true }).click();
    await ready(pg);
    expect(!(await pg.locator('.step-tab', { hasText: 'Download' }).isDisabled()), 'dreieckiger Flansch aus der Vorbelegung passt nicht');
    await step(pg, 'Download');
    expect((await pg.locator('.tips').innerText()).includes('Dichtband 10 mm'), 'Druckhinweis zur Dichtung fehlt');
    await step(pg, 'Aufbau');
    await pg.getByRole('radio', { name: 'Über den Stutzen' }).click();
    await ready(pg);
  });

  await test('Y-Abzweig mit Ende C', pg, async () => {
    await step(pg, 'Aufbau');
    await pickTemplate(pg, 'Y-Abzweig 45°');
    await ready(pg);
    expect((await pg.locator('.stage-head .code').innerText()).includes('+'), 'Kopfzeile ohne Ende C');
    expect((await pg.locator('.print-note').innerText()).includes('Ende C'), 'Druckhinweis zur Kupplung am Abzweig fehlt');
    // keine Plaketten mehr in der Vorschau
    expect((await pg.locator('.end-marker').count()) === 0, 'Plaketten A, B, C noch da');
    await pg.locator('.card-head', { hasText: 'Ende C ·' }).click();
    await pg.waitForTimeout(200);
    await pg.locator('.card.open .seg button', { hasText: 'Gerät' }).first().click();
    await fill(pg, 'Steckweg', '7');
    expect((await pg.locator('.card.open').innerText()).includes('Unter 10 mm Tiefe'), 'Meldung von Ende C nicht in der Karte C');
    expect((await pg.locator('.num-in.flag-warn input[aria-label="Steckweg"]').count()) === 1, 'Feld an Ende C nicht markiert');
    await pg.locator('.card.open .fix', { hasText: 'Tiefe auf 10 mm setzen' }).click();
    expect((await pg.getByLabel('Steckweg', { exact: true }).inputValue()) === '10', 'Vorschlag setzt den Wert an Ende C nicht');
    await ready(pg);
    expect(!(await pg.locator('.step-tab', { hasText: 'Download' }).isDisabled()), 'Y-Abzweig mit Gerät an C nicht druckbar');
    // Abzweig entfernen: Karte C verschwindet, nur ein Abzweig je Adapter
    await pg.locator('.add-btn', { hasText: 'Abzweig' }).isDisabled().then((d) => expect(d, 'zweiter Abzweig möglich'));
    await pg.getByRole('button', { name: 'Abzweig entfernen' }).click();
    expect((await pg.locator('.card-head', { hasText: 'Ende C ·' }).count()) === 0, 'Karte C bleibt nach dem Entfernen');
    await ready(pg);
  });

  await test('Neu anfangen setzt alles zurück, Druckbett bleibt', pg, async () => {
    await step(pg, 'Verbindung');
    await pg.locator('.reset-all').click();
    await pg.getByRole('button', { name: 'Behalten' }).click();
    expect((await pg.locator('.kind.sel strong').innerText()).includes('Freiform'), '„Behalten“ hat trotzdem zurückgesetzt');
    await pg.locator('.reset-all').click();
    await pg.getByRole('button', { name: 'Neu anfangen', exact: true }).click();
    expect(!(await pg.locator('.kind.sel strong').innerText()).includes('Freiform'), 'Typ nicht zurückgesetzt');
    expect((await pg.locator('.reset-all').count()) === 0, 'Link nach dem Zurücksetzen noch da');
    await step(pg, 'Download');
    expect((await pg.locator('.plate li').count()) === 1, 'Druckbett wurde geleert');
    await pg.waitForTimeout(800);
    await pg.reload();
    await ready(pg);
    expect((await pg.locator('.reset-all').count()) === 0, 'nach dem Neuladen wieder der alte Stand');
    await step(pg, 'Download');
    expect((await pg.locator('.plate li').count()) === 1, 'Druckbett nach dem Neuladen leer');
  });

  await test('Download-Hinweis führt zum passenden Schritt', pg, async () => {
    await step(pg, 'Größen');
    await fill(pg, 'Innendurchmesser der Bajonett-Kupplung', '33');
    await step(pg, 'Download');
    expect((await pg.locator('ul.warn').innerText()).includes('kein Standardmaß'), 'Hinweis zum Maß fehlt');
    await pg.locator('ul.warn .fix', { hasText: 'Zu den Größen' }).click();
    expect((await pg.locator('.step-tab.current').innerText()).includes('Größen'), 'Link führt nicht zu den Größen');
    await fill(pg, 'Innendurchmesser der Bajonett-Kupplung', '32');
    await ready(pg);
  });

  await test('Schieber einzeln und in der Freiform', pg, async () => {
    await step(pg, 'Verbindung');
    await pg.getByRole('radio', { name: /Schieber einzeln/ }).click();
    await step(pg, 'Größen');
    await fill(pg, 'Außendurchmesser des Rohrs', '40');
    await pg.getByRole('radio', { name: 'Schlüssellöcher' }).click();
    const wall = async () => Number((await pg.getByLabel('Abstand Wand bis Rohrmitte', { exact: true }).inputValue()).replace(',', '.'));
    const minA = await wall();
    expect(minA > 20 && minA < 35, `kleinster Wandabstand unplausibel: ${minA}`);
    expect((await pg.locator('.step-body').innerText()).includes('direkt an der Wand'), 'Hinweis „direkt an der Wand“ fehlt');
    await fill(pg, 'Abstand Wand bis Rohrmitte', '60');
    expect((await pg.locator('.step-body').innerText()).includes('60 mm vor der Wand'), 'Wandabstand nicht übernommen');
    await fill(pg, 'Abstand Wand bis Rohrmitte', '200');
    expect(Math.abs((await wall()) - (minA + 50)) < 0.11, `Wandabstand nicht auf den Höchstwert begrenzt: ${await wall()}`);
    await pg.getByRole('radio', { name: 'Rohr waagerecht' }).click();
    await fill(pg, 'Abstand Wand bis Rohrmitte', '60');
    // kleiner als möglich: springt auf den kleinsten Wert
    await fill(pg, 'Abstand Wand bis Rohrmitte', '5');
    expect((await wall()) === minA, 'Wandabstand unter dem kleinsten Wert');
    await ready(pg);
    expect((await pg.locator('.stage-head .code').innerText()).includes('Schieber Ø40'), 'Kopfzeile ohne Schieber');
    await step(pg, 'Passung');
    expect(await pg.getByText('Spiel der Platte').isVisible(), 'Spiel der Platte fehlt in der Passung');
    await step(pg, 'Download');
    expect((await pg.locator('.tips').innerText()).includes('Schlüssellöcher'), 'Druckhinweis zu den Schlüssellöchern fehlt');
    expect((await pg.locator('.tips').innerText()).includes('Schrauben M3'), 'Druckhinweis zu den Schrauben fehlt');
    expect((await pg.locator('.tips').innerText()).includes('Stützen werden nicht gebraucht'), 'Schieber einzeln braucht Stützen');
    expect(!(await pg.locator('.step-tab', { hasText: 'Download' }).isDisabled()), 'Download gesperrt');
    // Bauart Klappe: eigene Teile, Hinweise, Dateiname; keine Platte in der Passung; unter Ø25 nicht möglich
    await step(pg, 'Größen');
    await pg.getByRole('radio', { name: 'Klappe' }).click();
    await pg.getByRole('radio', { name: 'Wandplatte' }).click();
    await ready(pg);
    expect((await pg.locator('.stage-head .code').innerText()).includes('Klappe Ø40'), 'Kopfzeile ohne Klappe');
    expect((await pg.locator('.step-body').innerText()).includes('der Bohrung frei'), 'Hinweis zum freien Querschnitt fehlt');
    await step(pg, 'Passung');
    expect(!(await pg.getByText('Spiel der Platte').count()), 'Spiel der Platte bei der Klappe');
    await step(pg, 'Download');
    const ftips = await pg.locator('.tips').innerText();
    expect(ftips.includes('Sicherungsclip') && ftips.includes('Hebel nach vorne') && ftips.includes('von vorne dran'), 'Druckhinweise zur Klappe fehlen');
    expect(ftips.includes('Stützen werden nicht gebraucht'), 'Klappe braucht Stützen');
    expect(!ftips.includes('Schrauben M3'), 'Schrauben M3 bei der Klappe');
    const [fdl] = await Promise.all([pg.waitForEvent('download', { timeout: 120000 }), pg.locator('.dl', { hasText: '3MF' }).click()]);
    expect(fdl.suggestedFilename() === 'osVAC neo Klappe Rohr40 Wandplatte.3mf', 'Dateiname Klappe: ' + fdl.suggestedFilename());
    // kleines Rohr beim Schieber eingestellt, dann zur Klappe: Hinweis (das Feld selbst lässt bei der Klappe nur ab 25 zu)
    await step(pg, 'Größen');
    await pg.getByRole('radio', { name: 'Schieber', exact: true }).click();
    await fill(pg, 'Außendurchmesser des Rohrs', '20');
    await pg.getByRole('radio', { name: 'Klappe' }).click();
    await step(pg, 'Download');
    expect((await pg.locator('ul.warn').innerText()).includes('ab Rohr Ø25'), 'Hinweis Klappe ab Ø25 fehlt');
    await step(pg, 'Größen');
    await pg.getByRole('radio', { name: 'Schieber', exact: true }).click();
    await fill(pg, 'Außendurchmesser des Rohrs', '40');
    await ready(pg);
    expect((await pg.locator('.stage-head .code').innerText()).includes('Schieber Ø40'), 'zurück zum Schieber klappt nicht');
    await step(pg, 'Verbindung');
    await pg.getByRole('radio', { name: 'Freiform' }).click();
    await step(pg, 'Aufbau');
    await pickTemplate(pg, 'Absperrschieber');
    await ready(pg);
    expect((await pg.locator('.print-note').innerText()).includes('ohne Stützen'), 'Schieber in der Freiform braucht Stützen');
    // nur ein Schieber je Adapter; „Düse“ an Ende B gibt es nur aus der Saugdüse
    expect(await pg.locator('.add-btn', { hasText: 'Schieber' }).isDisabled(), 'zweiter Schieber möglich');
    await pg.locator('.card-head', { hasText: 'Ende B' }).click();
    await pg.waitForTimeout(200);
    expect(!(await pg.locator('.card.open .seg button', { hasText: 'Düse' }).count()), 'Düse an Ende B wählbar');
    await pg.locator('.card-head', { hasText: 'Schieber' }).first().click();
    await fill(pg, 'Länge des Schiebers', '15');
    expect(await pg.locator('.step-tab', { hasText: 'Download' }).isDisabled(), 'zu kurzer Schieber nicht gesperrt');
    await pg.locator('.card.open .fix', { hasText: 'Länge auf' }).click();
    await ready(pg);
    expect(!(await pg.locator('.step-tab', { hasText: 'Download' }).isDisabled()), 'Vorschlag behebt die Länge nicht');
    await step(pg, 'Download');
    expect((await pg.locator('.tips').innerText()).includes('Schieberplatte'), 'Druckhinweis zur Schieberplatte fehlt');
  });

  await test('Speicherort und Download', pg, async () => {
    await step(pg, 'Download');
    const t = await pg.locator('.target').innerText();
    expect(t.includes('Speichern in') && t.includes('(Standard)'), 'Speicherort fehlt: ' + t);
    expect((await pg.getByRole('button', { name: 'Ordner wählen\u00a0…' }).count()) === 1, 'Knopf „Ordner wählen …“ fehlt (Chrome kann Ordner wählen)');
    // ohne gewählten Ordner: normaler Download des Browsers
    const [d] = await Promise.all([pg.waitForEvent('download', { timeout: 120000 }), pg.locator('.dl', { hasText: 'STL' }).click()]);
    expect(d.suggestedFilename().endsWith('.stl'), 'Dateiname ' + d.suggestedFilename());
    await pg.locator('.files li').first().waitFor();
    expect((await pg.locator('.files').innerText()).includes(d.suggestedFilename()), 'Datei nicht in der Liste');
  });

  await test('Kupplung auf dem Bett braucht Stützen', pg, async () => {
    await step(pg, 'Verbindung');
    await pg.getByRole('radio', { name: 'Freiform' }).click();
    await step(pg, 'Aufbau');
    await pickTemplate(pg, 'Gerade auf Stutzen');
    await pg.getByRole('radio', { name: /Anschluss A \(Kupplung\)/ }).click();
    await ready(pg);
    expect((await pg.locator('.print-note').innerText()).includes('Stützen nötig'), 'Kupplung auf der Öffnung ohne Hinweis „Stützen nötig“');
    await pg.getByRole('radio', { name: /Ende B/ }).click();
    await ready(pg);
  });

  await test('Übergangslänge nur mit Übergang', pg, async () => {
    await step(pg, 'Verbindung');
    await pg.getByRole('radio', { name: 'Freiform' }).click();
    await step(pg, 'Aufbau');
    await pickTemplate(pg, 'Absperrschieber');
    await pg.locator('.card-head', { hasText: 'Ende B ·' }).click();
    await pg.waitForTimeout(200);
    const field = pg.locator('input[aria-label="Übergangslänge zu Ende B"]');
    expect((await field.count()) === 0, 'Übergangslänge angezeigt, obwohl es keinen Übergang gibt');
    await pg.locator('.card.open .chip', { hasText: /^40$/ }).click();
    await until(pg, async () => (await field.count()) === 1, 'Übergangslänge fehlt bei anderem Durchmesser');
    await pg.locator('.card.open .chip', { hasText: /^32$/ }).click();
    await ready(pg);
  });

  await test('Stutzen: steiler Übergang mit Vorschlag', pg, async () => {
    await step(pg, 'Verbindung');
    await pg.getByRole('radio', { name: /Kupplung → Stutzen/ }).click();
    await step(pg, 'Größen');
    await fill(pg, 'Innendurchmesser der Bajonett-Kupplung', '50');
    expect((await pg.locator('.step-body').innerText()).includes('steiler als 45°'), 'kein Hinweis auf den steilen Übergang');
    await pg.locator('.fix', { hasText: 'Übergangslänge auf' }).click();
    expect(!(await pg.locator('.step-body').innerText()).includes('steiler als 45°'), 'Vorschlag behebt den steilen Übergang nicht');
    await fill(pg, 'Innendurchmesser der Bajonett-Kupplung', '32');
    await pg.locator('details.more summary', { hasText: 'Feineinstellungen' }).click();
    await fill(pg, 'Übergangslänge', '8');
    await ready(pg);
  });

  await test('Saugdüse mit Extras, Vorschlag und Freiform', pg, async () => {
    await step(pg, 'Verbindung');
    await pg.getByRole('radio', { name: /Saugdüse/ }).click();
    await step(pg, 'Düse');
    await pg.getByRole('radio', { name: /Breitdüse/ }).click();
    await ready(pg);
    expect((await pg.locator('.code').innerText()).includes('90 × 8'), 'Kopfzeile zeigt nicht die Öffnung der Breitdüse');
    await pg.getByLabel('Nut für eine Bürstenleiste').check();
    expect(await pg.getByLabel('Schutzring an der Spitze').isChecked(), 'Bürstennut hakt den Schutzring nicht mit an');
    await fill(pg, 'Länge der Düse', '40');
    await until(pg, async () => (await pg.locator('.fix', { hasText: 'Länge auf' }).count()) > 0, 'kein Vorschlag für die Länge');
    expect(!(await downloadOpen(pg)()), 'Download trotz zu kurzer Düse offen');
    await pg.locator('.fix', { hasText: 'Länge auf' }).click();
    await ready(pg);
    await until(pg, downloadOpen(pg), 'Download nach dem Vorschlag gesperrt');
    expect((await pg.locator('.dims').innerText()).match(/\d/), 'keine Maße');
    await pg.getByRole('button', { name: /In der Freiform weiterbauen/ }).click();
    await until(pg, async () => (await pg.locator('.step-tab', { hasText: 'Aufbau' }).count()) > 0, 'nicht in der Freiform gelandet');
    expect((await pg.locator('.step-body').innerText()).includes('Ende B · Düse'), 'Ende B ist keine Düse');
    await ready(pg);
    expect((await pg.locator('.code').innerText()).includes('90 × 8'), 'Freiform hat eine andere Düse');
    await pg.locator('details.more summary', { hasText: 'Wandstärke' }).click();
    await fill(pg, 'Wandstärke der Bausteine', '2.5');
    await pg.getByRole('button', { name: 'Zurück zur Düse' }).click();
    await until(pg, async () => (await pg.locator('.step-tab', { hasText: 'Düse' }).count()) > 0, 'nicht zurück bei der Düse');
    expect(await pg.getByRole('radio', { name: /Breitdüse/ }).getAttribute('aria-checked') === 'true', 'Formular der Düse hat sich verändert');
    await pg.getByRole('button', { name: /In der Freiform weiterbauen/ }).click();
    await until(pg, async () => (await pg.locator('.confirm', { hasText: 'wird durch die Düse ersetzt' }).count()) > 0, 'keine Rückfrage vor dem Ersetzen der Freiform');
    await pg.getByRole('button', { name: 'Abbrechen' }).click();
    expect((await pg.locator('.step-tab', { hasText: 'Düse' }).count()) > 0, 'Abbrechen hat trotzdem gewechselt');
    // auch „Eigene Form“ oben fragt nach, und zwar direkt unter den Düsenarten (nicht unten außer Sicht)
    await pg.getByRole('button', { name: /Eigene Form/ }).click();
    await until(pg, async () => (await pg.locator('.tpl + .confirm').count()) > 0, 'Rückfrage bei „Eigene Form“ nicht unter den Düsenarten');
    await pg.getByRole('button', { name: 'Abbrechen' }).click();
    await ready(pg);
  });

  await test('Nebenluft-Regler mit Spiel am Drehring', pg, async () => {
    await step(pg, 'Verbindung');
    await pg.getByRole('radio', { name: /Nebenluft-Regler/ }).click();
    await step(pg, 'Größen');
    await ready(pg);
    expect((await pg.locator('.code').innerText()).includes('F32H36'), 'Kopfzeile: ' + (await pg.locator('.code').innerText()));
    expect((await pg.getByRole('button', { name: /In der Freiform weiterbauen/ }).count()) === 0, 'Weg in die Freiform noch da');
    // oben Stecker 40, unten Schlauch 32
    await pg.getByRole('radio', { name: 'Stecker (M)' }).click();
    await pg.locator('.dia-row').first().locator('.chip', { hasText: '40' }).click();
    await pg.locator('.dia-row').nth(1).locator('.chip', { hasText: '32' }).click();
    await ready(pg);
    expect((await pg.locator('.code').innerText()).includes('M40H32'), 'Stecker/Schlauch nicht übernommen: ' + (await pg.locator('.code').innerText()));
    await step(pg, 'Passung');
    await pg.getByLabel('Spiel am Nebenluft-Ring').fill('0.45');
    expect((await pg.locator('.step-body').innerText()).includes('Spiel am Drehring'), 'Spiel am Drehring für den Schlauch fehlt');
    await ready(pg);
    await until(pg, downloadOpen(pg), 'Download gesperrt');
    await step(pg, 'Download');
    expect((await pg.locator('.step-body').innerText()).includes('das Rohr des Reglers'), 'kein Druckhinweis zum Drehring am Schlauch');
    expect((await pg.locator('.tips').innerText()).includes('„fliegender Träger“'), 'Hinweis zur Slicer-Meldung fehlt');
    expect((await pg.locator('.lead').first().innerText()).includes('oben Stecker M40, unten Schlauch H32'), 'Download-Text: ' + (await pg.locator('.lead').first().innerText()));
    await step(pg, 'Passung');
    await pg.getByRole('button', { name: /Passung auf Standard/ }).click();
    await step(pg, 'Größen');
    // Schlauch 33 ist kein Standardmaß: Hinweis im Schritt
    await fill(pg, 'Innendurchmesser des Schlauchs', '33');
    expect((await pg.locator('.issues').innerText()).includes('kein Standardmaß'), 'Hinweis zum Maß fehlt');
    await pg.getByRole('button', { name: /Größen auf Standard/ }).click();
    await ready(pg);
    expect((await pg.locator('.code').innerText()).includes('F32H36'), 'Standard nicht wiederhergestellt');
    // Freiform hat keinen Baustein „Nebenluft“ mehr
    await step(pg, 'Verbindung');
    await pg.getByRole('radio', { name: 'Freiform' }).click();
    await step(pg, 'Aufbau');
    expect((await pg.locator('.add-btn', { hasText: 'Nebenluft' }).count()) === 0, 'Baustein Nebenluft noch wählbar');
  });

  await test('Eigene Kontur: Datei, Foto, Zeichnen', pg, async () => {
    await step(pg, 'Verbindung');
    await pg.getByRole('radio', { name: 'Freiform' }).click();
    await step(pg, 'Aufbau');
    await pickTemplate(pg, 'Rechteckige Haube');
    await pg.locator('.card-head', { hasText: 'Ende B' }).click();
    await pg.locator('.card.open .shape', { hasText: 'Eigene' }).click();
    expect((await pg.locator('.card.open').innerText()).includes('Noch keine Kontur'), 'Hinweis ohne Kontur fehlt');
    // fehlende Kontur ist kein Fehler: nicht rot, Hinweis „Kontur fehlt noch“, Download gesperrt
    await until(pg, async () => (await pg.locator('.stage-foot .status').innerText()).includes('Kontur fehlt noch'), 'Status ohne Kontur nicht „Kontur fehlt noch“');
    expect(!(await pg.locator('.card.open.has-error').count()), 'Karte ohne Kontur rot markiert');
    expect(await pg.locator('.card.open .fi-issues li.todo').count(), 'Hinweis ohne Kontur nicht blau');
    expect(await pg.locator('.step-tab', { hasText: 'Download' }).isDisabled(), 'Download ohne Kontur offen');
    // SVG mit Stutzen, Loch und offener Linie: Auswahl, Hinweis zur offenen Linie
    await pg.getByLabel('Form des Stutzens: Kontur-Datei').setInputFiles(fixture('kontur-stutzen.svg'));
    await pg.locator('.card.open .th').first().waitFor();
    expect((await pg.locator('.card.open .th').count()) === 2, 'zwei Umrisse erwartet');
    expect((await pg.locator('.card.open .notes').innerText()).includes('offene Linie'), 'Hinweis zur offenen Linie fehlt');
    await pg.locator('.card.open .th').first().click();
    expect((await pg.locator('.card.open .card-head').innerText()).includes('Kontur 56,5 × 33,6'), 'Maße der Kontur: ' + (await pg.locator('.card.open .card-head').innerText()));
    await ready(pg);
    expect((await pg.locator('.stage-head .code').innerText()).includes('56,5 × 33,6'), 'Kopfzeile ohne Kontur');
    expect(!(await pg.locator('.step-tab', { hasText: 'Download' }).isDisabled()), 'Kontur nicht druckbar');
    // Breite auf gemessenes Maß
    await fill(pg, 'Form des Stutzens: Breite', '60');
    expect((await pg.locator('.card.open .card-head').innerText()).includes('Kontur 60 ×'), 'Breite nicht übernommen');
    // SVG mit <use> (Vorlage in defs, gedreht): genau ein Umriss, 30 × 44
    await pg.getByLabel('Form des Stutzens: Kontur-Datei').setInputFiles(fixture('kontur-use.svg'));
    await pg.waitForTimeout(500);
    expect((await pg.locator('.card.open .card-head').innerText()).includes('Kontur 30 × 44'), 'SVG mit use: ' + (await pg.locator('.card.open .card-head').innerText()));
    // DXF in mm mit drei Umrissen
    await pg.getByLabel('Form des Stutzens: Kontur-Datei').setInputFiles(fixture('kontur-haube.dxf'));
    await pg.locator('.card.open .th').first().waitFor();
    await pg.locator('.card.open .th').first().click();
    expect((await pg.locator('.card.open .card-head').innerText()).includes('Kontur 50 × 40'), 'DXF: ' + (await pg.locator('.card.open .card-head').innerText()));
    // Foto nachzeichnen: Maßstab 50 mm (6 Pixel je mm), acht Ecken
    const [fc] = await Promise.all([pg.waitForEvent('filechooser'), pg.getByRole('button', { name: 'Nachzeichnen\u00a0…' }).click()]);
    await fc.setFiles(fixture('kontur-foto.png'));
    await pg.getByRole('button', { name: /Weiter: Umriss/ }).waitFor();
    await pg.waitForTimeout(300);
    const at = async (x: number, y: number) => {
      const q = await pg.evaluate(([x, y]) => new DOMPoint(x, y).matrixTransform((document.querySelector('.canvas') as SVGSVGElement).getScreenCTM()!), [x, y]);
      await pg.mouse.click(q.x, q.y);
      await pg.waitForTimeout(40);
    };
    await at(120, 505);
    await at(420, 505);
    await pg.getByRole('button', { name: /Weiter: Umriss/ }).click();
    await pg.waitForTimeout(200);
    for (const [x, y] of [[262, 362], [598, 362], [598, 296], [613, 290], [613, 254], [598, 248], [598, 158], [262, 158]]) await at(x / 6, y / 6);
    await pg.getByRole('button', { name: /Weiter: Prüfen/ }).click();
    expect((await pg.locator('.dlg').innerText()).includes('58,5 × 34 mm'), 'Foto: Maße falsch');
    await pg.getByRole('button', { name: 'Übernehmen' }).click();
    expect((await pg.locator('.card.open .card-head').innerText()).includes('Kontur 58,5 × 34'), 'Foto-Kontur nicht übernommen');
    // gezeichnet: bearbeiten, einen Punkt löschen
    await pg.getByRole('button', { name: 'Bearbeiten' }).click();
    await pg.locator('.dlg .pt').first().waitFor(); // Zeichenfenster wird nachgeladen
    // Rückgängig nach dem Löschen, Rückfrage vor dem Schließen
    const n0 = await pg.locator('.dlg .pt').count();
    await pg.locator('.dlg .pt').nth(3).dispatchEvent('pointerdown');
    await pg.getByRole('button', { name: 'Punkt löschen' }).click();
    expect((await pg.locator('.dlg .pt').count()) === n0 - 1, 'Punkt nicht gelöscht');
    await pg.getByRole('button', { name: 'Rückgängig' }).click();
    expect((await pg.locator('.dlg .pt').count()) === n0, 'Rückgängig stellt den Punkt nicht wieder her');
    await pg.locator('.dlg .pt').nth(3).dispatchEvent('pointerdown');
    await pg.getByRole('button', { name: 'Punkt löschen' }).click();
    await pg.keyboard.press('Escape');
    expect(await pg.locator('.dlg .ask').isVisible(), 'keine Rückfrage vor dem Schließen');
    await pg.getByRole('button', { name: 'Weiter zeichnen' }).click();
    await pg.getByRole('button', { name: /Weiter: Prüfen/ }).click();
    await pg.getByRole('button', { name: 'Übernehmen' }).click();
    await ready(pg);
    expect(!(await pg.locator('.step-tab', { hasText: 'Download' }).isDisabled()), 'gezeichnete Kontur nicht druckbar');
  });

  await test('Drehring-Lösehilfe: Halter wählen', pg, async () => {
    await step(pg, 'Verbindung');
    await pg.getByRole('radio', { name: /Drehring-Lösehilfe/ }).click();
    await step(pg, 'Größen');
    expect((await pg.locator('fieldset.dia').count()) === 2, 'Kupplung und Stecker sollten abgefragt werden');
    await pg.locator('.lead .help-btn').click();
    expect((await pg.locator('.help-text').innerText()).includes('trägt „M“'), 'Erklärung zur Beschriftung fehlt');
    await pg.getByLabel(/Für Stecker/).uncheck();
    expect((await pg.locator('fieldset.dia').count()) === 1, 'Stecker-Größe bleibt sichtbar');
    expect(await pg.getByLabel(/Für Kupplungen/).isDisabled(), 'letzter Halter abwählbar');
    await ready(pg);
    expect((await pg.locator('.stage-head .code').innerText()).trim() === 'M32', 'Kopfzeile: ' + (await pg.locator('.stage-head .code').innerText()));
    await step(pg, 'Download');
    expect((await pg.locator('.tips').innerText()).includes('Drehring gelöst'), 'Druckhinweis zur Lösehilfe fehlt');
    expect((await pg.locator('.tips').innerText()).includes('Stützen werden nicht gebraucht'), 'Lösehilfe braucht Stützen?');
    expect((await pg.locator('.tips').innerText()).includes('Füllung reicht'), 'Hinweis zur Füllung fehlt');
    await step(pg, 'Größen');
    await pg.getByLabel(/Für Stecker/).check();
    await ready(pg);
    expect((await pg.locator('.stage-head .code').innerText()).includes('F32'), 'Stecker-Halter fehlt in der Kopfzeile');
  });

  await test('Verschlusskappe: Stopfen, Kappe, Öse', pg, async () => {
    await step(pg, 'Verbindung');
    await pg.getByRole('radio', { name: /^Verschlusskappe/ }).click();
    await step(pg, 'Größen');
    expect((await pg.locator('fieldset.dia').count()) === 2, 'Kupplung und Stecker sollten abgefragt werden');
    await ready(pg);
    expect((await pg.locator('.stage-head .code').innerText()).trim() === 'F32 · M32', 'Kopfzeile: ' + (await pg.locator('.stage-head .code').innerText()));
    await pg.getByLabel(/Kappe für einen Stecker/).uncheck();
    expect((await pg.locator('fieldset.dia').count()) === 1, 'Stecker-Größe bleibt sichtbar');
    expect(await pg.getByLabel(/Stopfen für eine Kupplung/).isDisabled(), 'letztes Teil abwählbar');
    await pg.getByLabel('Öse für ein Band').uncheck();
    await ready(pg);
    expect((await pg.locator('.stage-head .code').innerText()).trim() === 'F32', 'Kopfzeile: ' + (await pg.locator('.stage-head .code').innerText()));
    await step(pg, 'Download');
    expect((await pg.locator('.lead').first().innerText()).includes('Stopfen für die Kupplung F32'), 'Download-Text');
    const [dl] = await Promise.all([pg.waitForEvent('download', { timeout: 120000 }), pg.getByRole('button', { name: /3MF herunterladen/ }).click()]);
    expect(dl.suggestedFilename() === 'osVAC neo Verschlusskappe Stopfen F32 ohne Oese.3mf', 'Dateiname: ' + dl.suggestedFilename());
    await step(pg, 'Größen');
    await pg.getByLabel(/Kappe für einen Stecker/).check();
    await pg.getByLabel('Öse für ein Band').check();
    await ready(pg);
  });

  await test('Bohrstaubfänger: Anschluss, Loch, Dateiname', pg, async () => {
    await step(pg, 'Verbindung');
    await pg.getByRole('radio', { name: /^Bohrstaubfänger/ }).click();
    await step(pg, 'Größen');
    expect((await pg.locator('fieldset.dia').count()) === 1, 'eine Größe (Kupplung) erwartet');
    await ready(pg);
    expect((await pg.locator('.stage-head .code').innerText()).trim() === 'F32 · Loch 16', 'Kopfzeile: ' + (await pg.locator('.stage-head .code').innerText()));
    await pg.getByRole('radio', { name: 'Stecker (M)' }).click();
    await fill(pg, 'Ø des Lochs', '12');
    await ready(pg);
    expect((await pg.locator('.stage-head .code').innerText()).trim() === 'M32 · Loch 12', 'Kopfzeile: ' + (await pg.locator('.stage-head .code').innerText()));
    expect(!(await pg.locator('.status').innerText()).includes('nicht'), 'Status: ' + (await pg.locator('.status').innerText()));
    await step(pg, 'Download');
    expect((await pg.locator('.lead').first().innerText()).includes('Bohrstaubfänger mit Stecker M32, Loch Ø12 mm'), 'Download-Text: ' + (await pg.locator('.lead').first().innerText()));
    const [dl] = await Promise.all([pg.waitForEvent('download', { timeout: 120000 }), pg.getByRole('button', { name: /3MF herunterladen/ }).click()]);
    expect(dl.suggestedFilename() === 'osVAC neo Bohrstaubfaenger M32 Loch 12.3mf', 'Dateiname: ' + dl.suggestedFilename());
    await step(pg, 'Größen');
    await pg.getByRole('radio', { name: 'Kupplung (F)' }).click();
    await fill(pg, 'Ø des Lochs', '16');
    await ready(pg);
  });

  await test('Saugrüssel: Säule Pflicht, Endstücke, Klemmung, Dateiname, Probestück', pg, async () => {
    const code = async () => (await pg.locator('.stage-head .code').innerText()).trim();
    await step(pg, 'Verbindung');
    await pg.getByRole('radio', { name: /^Saugrüssel/ }).click();
    await step(pg, 'Größen');
    await ready(pg);
    expect((await code()) === 'F32 · Loch 60', 'Kopfzeile: ' + (await code()));
    expect((await pg.locator('.trunk-issues .error').innerText()).includes('Durchmesser der Säule'), 'Fehler für fehlende Säule erwartet');
    await step(pg, 'Passung');
    expect(await pg.locator('.step-nav .next').isDisabled(), 'Download muss ohne Säule gesperrt sein');
    await step(pg, 'Größen');
    await fill(pg, 'Ø der Säule', '65');
    await fill(pg, 'Anzahl der Glieder', '3');
    await ready(pg);
    expect(!(await pg.locator('.trunk-issues').count()), 'keine Meldung mehr erwartet');
    expect(!(await pg.locator('.status').innerText()).includes('nicht'), 'Status: ' + (await pg.locator('.status').innerText()));
    for (const [name, c] of [['Sichelhaube', 'Loch 60'], ['Trichter', 'Ø100'], ['Flachdüse', '80 mm']]) {
      await pg.getByRole('radio', { name, exact: true }).click();
      await ready(pg);
      expect((await code()) === 'F32 · ' + c, 'Kopfzeile: ' + (await code()));
    }
    await pg.getByRole('radio', { name: 'Stecker (M)' }).click();
    await pg.getByRole('radio', { name: 'Ringhaube', exact: true }).click();
    await ready(pg);
    await step(pg, 'Passung');
    expect((await pg.locator('.panel, main').last().innerText()).includes('Klemmung der Kugelgelenke'), 'Klemmung fehlt in Passung');
    await step(pg, 'Download');
    expect((await pg.locator('.lead').first().innerText()).includes('Saugrüssel mit Stecker M32, 3 Gliedern und Endstück Ringhaube 60, Schelle für Säule Ø65 mm'), 'Download-Text: ' + (await pg.locator('.lead').first().innerText()));
    const [dl] = await Promise.all([pg.waitForEvent('download', { timeout: 120000 }), pg.getByRole('button', { name: /3MF herunterladen/ }).click()]);
    expect(dl.suggestedFilename() === 'osVAC neo Saugruessel M32 3x Ringhaube 60 Saeule 65.3mf', 'Dateiname: ' + dl.suggestedFilename());
    await pg.locator('details.probe summary').click();
    expect((await pg.locator('details.probe').innerText()).includes('Kugelgelenk Ø32: zwei Glieder mit 0,05'), 'Probestück Kugelgelenk fehlt');
    await pg.locator('details.probe summary').click();
    // Klemmung: im Dateinamen und mit „zurücksetzen“
    await step(pg, 'Passung');
    await pg.locator('input[aria-describedby=grip-hint]').fill('-0.05');
    await ready(pg);
    await step(pg, 'Download');
    const [dg] = await Promise.all([pg.waitForEvent('download', { timeout: 120000 }), pg.getByRole('button', { name: /3MF herunterladen/ }).click()]);
    expect(dg.suggestedFilename().includes('Klemmung -0,05'), 'Dateiname ohne Klemmung: ' + dg.suggestedFilename());
    await step(pg, 'Passung');
    await pg.getByText('Passung auf Standard zurücksetzen').click();
    expect((await pg.locator('input[aria-describedby=grip-hint]').inputValue()) === '0.05', 'Klemmung nicht zurückgesetzt');
    // ohne Schelle: keine Säule nötig
    await step(pg, 'Größen');
    await pg.getByRole('radio', { name: 'Kupplung (F)' }).click();
    await pg.getByLabel('Mit Schelle für eine runde Säule').uncheck();
    await ready(pg);
    expect(!(await pg.locator('.trunk-issues').count()), 'ohne Schelle keine Meldung erwartet');
    await pg.getByLabel('Mit Schelle für eine runde Säule').check();
  });

  await test('Kehrdüse: Breite, Gitter, Spiel, Dateiname', pg, async () => {
    const code = async () => (await pg.locator('.stage-head .code').innerText()).trim();
    const fileName = async () => {
      const [dl] = await Promise.all([pg.waitForEvent('download', { timeout: 120000 }), pg.getByRole('button', { name: /3MF herunterladen/ }).click()]);
      return dl.suggestedFilename();
    };
    await step(pg, 'Verbindung');
    await pg.getByRole('radio', { name: /^Kehrdüse/ }).click();
    await step(pg, 'Größen');
    await ready(pg);
    expect((await pg.locator('fieldset.dia').count()) === 0, 'keine osVAC-Größe erwartet');
    expect((await code()) === 'HT50 · 236 mm', 'Kopfzeile: ' + (await code()));
    expect((await pg.getByRole('radio', { name: 'Ohne Gitter' }).getAttribute('aria-checked')) === 'true', 'Standard ist nicht „Ohne Gitter“');
    await step(pg, 'Download');
    expect((await fileName()) === 'osVAC neo Kehrduese HT50 236.3mf', 'Dateiname ohne Gitter');
    await step(pg, 'Größen');
    await pg.getByRole('radio', { name: 'Mit Gitter' }).click();
    await fill(pg, 'Breite der Öffnung', '200');
    await ready(pg);
    expect((await code()) === 'HT50 · 200 mm', 'Kopfzeile: ' + (await code()));
    expect(!(await pg.locator('.status').innerText()).includes('nicht'), 'Status: ' + (await pg.locator('.status').innerText()));
    await step(pg, 'Passung');
    await pg.locator('input[aria-describedby=sweep-hint]').fill('0.3');
    await ready(pg);
    await step(pg, 'Download');
    expect((await pg.locator('.lead').first().innerText()).includes('Öffnung 200 × 25 mm, mit Gitter'), 'Download-Text: ' + (await pg.locator('.lead').first().innerText()));
    expect((await pg.locator('.tips').innerText()).includes('Stützen werden nicht gebraucht'), 'Hinweis „ohne Stützen“ fehlt');
    const f1 = await fileName();
    expect(f1 === 'osVAC neo Kehrduese HT50 200 mit Gitter Spiel 0,3.3mf', 'Dateiname: ' + f1);
    await step(pg, 'Passung');
    await pg.getByText('Passung auf Standard zurücksetzen').click();
    expect((await pg.locator('input[aria-describedby=sweep-hint]').inputValue()) === '0.4', 'Spiel nicht zurückgesetzt');
    await step(pg, 'Größen');
    await pg.getByRole('radio', { name: 'Nur Gitter' }).click();
    await ready(pg);
    expect((await code()) === 'Gitter · 200 mm', 'Kopfzeile: ' + (await code()));
    await step(pg, 'Download');
    const f2 = await fileName();
    expect(f2 === 'osVAC neo Kehrduese Gitter 200.3mf', 'Dateiname: ' + f2);
    await step(pg, 'Größen');
    await pg.getByText('Kehrdüse auf Standard zurücksetzen').click();
    await ready(pg);
    expect((await code()) === 'HT50 · 236 mm', 'nicht zurückgesetzt: ' + (await code()));
  });

  await test('Magnetkupplung: Öse an der Verschlusskappe', pg, async () => {
    await step(pg, 'Verbindung');
    await pg.getByRole('radio', { name: /^Gerät ↔ Kupplung/ }).click();
    await ready(pg);
    await step(pg, 'Teile');
    expect((await pg.locator('label.eye').count()) === 0, 'Öse ohne Verschlusskappe angeboten');
    await pg.locator('label.cap input').first().check();
    await pg.locator('label.eye input').first().check();
    await ready(pg);
    await step(pg, 'Download');
    expect((await pg.locator('.lead').first().innerText()).includes('Stopfen für F32 mit Öse'), 'Download-Text: ' + (await pg.locator('.lead').first().innerText()));
    await step(pg, 'Teile');
    await pg.locator('label.cap input').first().uncheck();
    await ready(pg);
  });

  await test('Docks und Halter: Arten, Anzahl, Kopfzeile, Hinweise', pg, async () => {
    await step(pg, 'Verbindung');
    await pg.getByRole('radio', { name: /Docks und Halter/ }).click();
    await step(pg, 'Halter');
    expect((await pg.locator('fieldset.dia').count()) === 1, 'Größe der Kupplung fehlt');
    await pg.getByRole('radio', { name: '3', exact: true }).click();
    await ready(pg);
    expect(await pg.locator('input[aria-label="Platz zwischen den Docks"]').isVisible(), 'Platz zwischen den Docks fehlt');
    expect((await pg.locator('.stage-head .code').innerText()).trim() === 'Dock F32 x3', 'Kopfzeile: ' + (await pg.locator('.stage-head .code').innerText()));
    await pg.getByRole('radio', { name: 'Dock für Kupplungen' }).click();
    await ready(pg);
    expect((await pg.locator('fieldset.dia').innerText()).includes('Stecker'), 'Größe des Steckers fehlt');
    await pg.getByRole('radio', { name: 'Düsenköcher' }).click();
    expect((await pg.locator('fieldset.dia').count()) === 0, 'Köcher fragt eine Größe ab');
    await ready(pg);
    expect((await pg.locator('.stage-head .code').innerText()).includes('Köcher 50 x3'), 'Kopfzeile Köcher: ' + (await pg.locator('.stage-head .code').innerText()));
    await step(pg, 'Passung');
    expect((await pg.locator('.step-body').innerText()).includes('keine Passung'), 'Köcher zeigt Passung');
    await step(pg, 'Halter');
    await pg.getByRole('radio', { name: 'Schlauchhaken' }).click();
    await ready(pg);
    expect(!(await pg.locator('.step-tab', { hasText: 'Download' }).isDisabled()), 'Haken nicht druckbar');
    await step(pg, 'Download');
    expect((await pg.locator('.tips').innerText()).includes('liegt auf der Seite'), 'Druckhinweis zum Haken fehlt');
    expect(!(await pg.locator('details.probe').count()), 'Probestück beim Haken angeboten');
    await step(pg, 'Halter');
    await pg.getByRole('radio', { name: 'Kabelclip' }).click();
    expect((await pg.locator('fieldset.dia').count()) === 0, 'Kabelclip fragt eine Größe ab');
    expect((await pg.locator('input[aria-label="Anzahl der Clips"]').inputValue()) === '4', 'Kabelclip beginnt nicht mit 4 Stück');
    await pg.locator('input[aria-label="Durchmesser des Kabels"]').fill('7');
    await pg.locator('input[aria-label="Durchmesser des Kabels"]').press('Enter');
    await ready(pg);
    expect((await pg.locator('.stage-head .code').innerText()).trim() === 'Kabelclip 42', 'Kopfzeile Kabelclip: ' + (await pg.locator('.stage-head .code').innerText()));
    expect((await pg.locator('.step-body').innerText()).includes('alle zusammen'), 'Maße aller Clips fehlen');
    await step(pg, 'Passung');
    expect((await pg.locator('.step-body').innerText()).includes('Kabelclip gibt es keine Passung'), 'Kabelclip zeigt Passung');
    await step(pg, 'Download');
    expect((await pg.locator('.tips').innerText()).includes('liegen flach'), 'Druckhinweis zum Kabelclip fehlt');
    const [dl] = await Promise.all([pg.waitForEvent('download', { timeout: 120000 }), pg.locator('.dl', { hasText: '3MF' }).click()]);
    expect(dl.suggestedFilename() === 'osVAC neo Kabelclip 42-7 x4.3mf', 'Dateiname Kabelclip: ' + dl.suggestedFilename());
    // viele große Clips: Hinweis, wie viele auf ein Bett passen, statt der allgemeinen Größenwarnung
    await step(pg, 'Halter');
    await pg.locator('input[aria-label="Außendurchmesser des Schlauchs"]').fill('80');
    await pg.locator('input[aria-label="Außendurchmesser des Schlauchs"]').press('Enter');
    await pg.locator('input[aria-label="Anzahl der Clips"]').fill('10');
    await pg.locator('input[aria-label="Anzahl der Clips"]').press('Enter');
    await ready(pg);
    expect((await pg.locator('.step-body').innerText()).includes('passen 4.'), 'Maßzeile sagt nicht, wie viele Clips auf ein Bett passen');
    await step(pg, 'Download');
    const warn = await pg.locator('ul.warn').innerText();
    expect(warn.includes('passen 4') && !warn.includes('nicht auf jeden Drucker'), 'Hinweis zu vielen Clips: ' + warn);
    await step(pg, 'Halter');
    await pg.locator('input[aria-label="Außendurchmesser des Schlauchs"]').fill('42');
    await pg.locator('input[aria-label="Außendurchmesser des Schlauchs"]').press('Enter');
    await pg.getByRole('radio', { name: 'Dock für Stecker' }).click();
    await pg.getByRole('radio', { name: '1', exact: true }).click();
    await ready(pg);
  });

  await test('Probestück: Auswahl und Datei', pg, async () => {
    await step(pg, 'Verbindung');
    await pg.getByRole('radio', { name: /Kupplung ↔ Schlauch/ }).click();
    await ready(pg);
    await step(pg, 'Download');
    const box = pg.locator('details.probe');
    if ((await box.getAttribute('open')) === null) await box.locator('summary').click();
    const t = await box.innerText();
    for (const x of ['Kupplung F32', 'Stecker M32', 'Drehring druckoptimiert für Schlauch H36']) expect(t.includes(x), `Probestück „${x}“ fehlt`);
    // Drehring abwählen: Datei nur mit den Bajonett-Ringen
    await box.getByLabel(/Drehring druckoptimiert für Schlauch/).uncheck();
    const [d] = await Promise.all([pg.waitForEvent('download', { timeout: 120000 }), box.locator('.plate-dl button', { hasText: 'STL' }).click()]);
    expect(d.suggestedFilename() === 'osVAC neo Probestueck F32 M32 Spiel 0,2.stl', 'Dateiname Probestück: ' + d.suggestedFilename());
    await box.getByLabel(/Drehring druckoptimiert für Schlauch/).check();
    // Drehring wie im Original: eigenes Probestück
    await step(pg, 'Passung');
    await pg.getByRole('radio', { name: 'Wie Original' }).click();
    await ready(pg);
    await step(pg, 'Download');
    if ((await box.getAttribute('open')) === null) await box.locator('summary').click();
    expect((await box.innerText()).includes('Drehring wie im Original für Schlauch H36'), 'Probestück Drehring wie im Original fehlt');
    // Material je Stück erscheint, sobald gemessen
    for (let i = 0; i < 600 && !(await box.innerText()).includes('\u00a0g'); i++) await pg.waitForTimeout(100);
    expect(/Kupplung F32[^\n]*ca\. \d+(–\d+)?\u00a0g/.test(await box.innerText()), 'Gramm beim Probestück fehlen: ' + (await box.innerText()));
    await step(pg, 'Passung');
    await pg.getByRole('radio', { name: 'Druckoptimiert' }).click();
    await ready(pg);
    // Freiform: Geräteanschluss als Probestück
    await step(pg, 'Verbindung');
    await pg.getByRole('radio', { name: /Freiform/ }).click();
    await step(pg, 'Aufbau');
    await pickTemplate(pg, 'Gerade auf Stutzen');
    await ready(pg);
    await step(pg, 'Download');
    if ((await box.getAttribute('open')) === null) await box.locator('summary').click();
    expect((await box.innerText()).includes('Geräteanschluss: Muffe (über den Stutzen)'), 'Probestück Geräteanschluss fehlt: ' + (await box.innerText()));
  });

  await test('Magnet-Schnellkupplung: Teile, Magnete, Druckpause', pg, async () => {
    await step(pg, 'Verbindung');
    await pg.getByRole('radio', { name: /Gerät ↔ Schlauch/ }).click();
    await step(pg, 'Teile');
    await ready(pg);
    expect((await pg.locator('.stage-head .code').innerText()).includes('10 × 3'), 'Kopfzeile: ' + (await pg.locator('.stage-head .code').innerText()));
    await pg.getByRole('radio', { name: '12 × 5 mm' }).click();
    await ready(pg);
    expect((await pg.locator('.stage-head .code').innerText()).includes('12 × 5'), 'Magnetgröße nicht übernommen');
    await pg.getByLabel(/Schlauchkupplung: wird/).uncheck();
    expect(await pg.getByLabel(/Maschinenadapter: kommt/).isDisabled(), 'letztes Teil abwählbar');
    expect((await pg.getByText('Steigung', { exact: true }).count()) === 0, 'Gewinde-Felder ohne Kupplung sichtbar');
    await ready(pg);
    await step(pg, 'Download');
    const tips = await pg.locator('.tips').innerText();
    expect(tips.includes('8 Neodym-Scheibenmagnete 12 × 5 mm'), 'Zahl/Größe der Magnete fehlt');
    expect(/Adapter bei [\d,]+ mm/.test(tips) && !tips.includes('Kupplung bei'), 'Druckpause nur für den Adapter erwartet');
    expect(tips.includes('M5 × 25') && tips.includes('DIN 985'), 'Schraube/Mutter fehlt');
    expect(tips.includes('Stützen werden nicht gebraucht'), 'Magnetkupplung braucht Stützen?');
    expect((await pg.locator('.lead').first().innerText()).includes('Magnete 12 × 5 mm'), 'Download-Text ohne Magnetgröße');
    await step(pg, 'Teile');
    await pg.getByLabel(/Schlauchkupplung: wird/).check();
    await pg.getByRole('radio', { name: 'Rechtsgewinde' }).click();
    await step(pg, 'Passung');
    expect((await pg.getByText('Spiel am Zentrierbund').count()) === 1, 'Spiel am Bund fehlt');
    await ready(pg);
    await step(pg, 'Download');
    expect((await pg.locator('.tips').innerText()).includes('Kupplung bei'), 'Druckpause der Kupplung fehlt');
    expect((await pg.locator('.tips').innerText()).includes('im Uhrzeigersinn'), 'Drehrichtung Rechtsgewinde fehlt');
    await step(pg, 'Teile');
    await pg.getByRole('radio', { name: '10 × 3 mm' }).click();
    await pg.getByRole('radio', { name: 'Linksgewinde' }).click();
  });
  await test('Magnet-Schnellkupplung: kleinere Schläuche mit Drehring', pg, async () => {
    await step(pg, 'Verbindung');
    await pg.getByRole('radio', { name: /Gerät ↔ Schlauch/ }).click();
    await step(pg, 'Teile');
    await pg.getByRole('radio', { name: 'Kleiner, mit Drehring' }).click();
    await pg.getByRole('radio', { name: 'Zwei Schläuche' }).click();
    await ready(pg);
    expect((await pg.locator('.stage-head .code').innerText()).includes('H32+H32'), 'Kopfzeile: ' + (await pg.locator('.stage-head .code').innerText()));
    expect((await pg.locator('.thread-info').count()) === 2, 'nicht jeder Schlauch hat eine Gewindetabelle');
    await pg.getByRole('radiogroup', { name: 'Drehrichtung von Schlauch 2' }).getByRole('radio', { name: 'Rechtsgewinde' }).click();
    await ready(pg);
    expect((await pg.locator('.stage-head .code').innerText()).includes('H32+H32R'), 'Rechtsgewinde für Schlauch 2 fehlt: ' + (await pg.locator('.stage-head .code').innerText()));
    const f2 = pg.getByRole('textbox', { name: 'Innendurchmesser von Schlauch 2' });
    await f2.fill('50');
    await f2.press('Enter');
    expect((await pg.locator('.print-note.error').innerText()).includes('passen nicht'), 'zu große Schläuche nicht gesperrt');
    await f2.fill('36');
    await f2.press('Enter');
    await ready(pg);
    expect((await pg.locator('.print-note.error').count()) === 0, 'Sperre bleibt nach dem Verkleinern');
    await step(pg, 'Passung');
    expect((await pg.getByText('Spiel am Drehring').count()) === 1, 'Spiel am Drehring fehlt');
    await step(pg, 'Download');
    expect((await pg.locator('.lead').first().innerText()).includes('zwei Schläuche mit Drehring: Ø32 mm Linksgewinde und Ø36 mm Rechtsgewinde'), 'Download-Text: ' + (await pg.locator('.lead').first().innerText()));
    const tips = await pg.locator('.tips').innerText();
    expect(tips.includes('Schlauchplatte bei 4 mm'), 'Druckpause der Platte fehlt');
    expect(tips.includes('genauso wie bei der Schlauchplatte'), 'Polung der Platte fehlt');
    await step(pg, 'Teile');
    await pg.getByRole('radio', { name: 'Ein Schlauch' }).click();
    await pg.getByRole('radio', { name: 'Ø100, Gewinde außen' }).click();
    await ready(pg);
  });
  await test('Magnet-Schnellkupplung: Anschlüsse von osVAC neo', pg, async () => {
    await step(pg, 'Verbindung');
    await pg.getByRole('radio', { name: /Gerät ↔ Kupplung\/Stecker/ }).click();
    await step(pg, 'Teile');
    await ready(pg);
    expect((await pg.locator('.stage-head .code').innerText()).includes('F32'), 'Kopfzeile: ' + (await pg.locator('.stage-head .code').innerText()));
    await pg.getByRole('radio', { name: 'Zwei Anschlüsse' }).click();
    await pg.getByRole('radio', { name: 'Stecker (M)' }).nth(1).click();
    const f2 = pg.getByRole('textbox', { name: 'Innendurchmesser von Anschluss 2' });
    await f2.fill('25');
    await f2.press('Enter');
    await pg.locator('label.cap input').first().check();
    await ready(pg);
    expect((await pg.locator('.stage-head .code').innerText()).includes('F32+M25'), 'Kopfzeile gemischt: ' + (await pg.locator('.stage-head .code').innerText()));
    await step(pg, 'Passung');
    expect((await pg.getByText('Spiel zwischen Stecker und Kupplung').count()) === 1, 'Spiel Stecker/Kupplung fehlt');
    await step(pg, 'Download');
    expect((await pg.locator('.lead').first().innerText()).includes('Stopfen für F32'), 'Download-Text ohne Verschlusskappe: ' + (await pg.locator('.lead').first().innerText()));
    expect((await pg.locator('.tips').innerText()).includes('Verschlusskappe liegt als eigenes Teil'), 'Hinweis zur Kappe fehlt');
    // Maße der Dichtnut: nur die Kupplung F32 an der Platte (der Stopfen ist ein Stecker)
    await pg.locator('details.seal summary').click();
    const seal = await pg.locator('details.seal').innerText();
    for (const t of ['Kupplung F32', 'Ø38,2 mm', 'Ø40,2 mm', 'R1,95 mm', '3,65 mm', '3,3–3,7 mm', 'O-Ring 33 × 3,5 oder 34 × 3,5', '3,5 mm Schnur']) expect(seal.includes(t), `Dichtnut: „${t}“ fehlt`);
    expect(!seal.includes('F25'), 'Dichtnut für den Stecker M25 angezeigt');
    // Kappe für den Stecker M25: darin steckt eine Kupplung F25, eigene Tabelle mit Hinweis
    await step(pg, 'Teile');
    await pg.locator('label.cap input').nth(1).check();
    await ready(pg);
    await step(pg, 'Download');
    if ((await pg.locator('details.seal').getAttribute('open')) === null) await pg.locator('details.seal summary').click();
    const seal2 = await pg.locator('details.seal').innerText();
    for (const t of ['Kupplung F32', 'Kupplung F25 (in der Kappe)', 'Ø33,2 mm']) expect(seal2.includes(t), `Dichtnut mit Kappe: „${t}“ fehlt: ${seal2.slice(0, 120)}`);
    // Lippendichtungen aus TPU für beide Kupplungen als eigene Datei
    for (const t of ['Lippendichtung aus TPU', 'Für F32:', 'Für F25 (in der Kappe):', 'Vorspannung der Lippe']) expect(seal2.includes(t), `Lippendichtung: „${t}“ fehlt`);
    const [dr] = await Promise.all([pg.waitForEvent('download', { timeout: 120000 }), pg.locator('details.seal .plate-dl button', { hasText: 'STL' }).click()]);
    expect(dr.suggestedFilename() === 'osVAC neo Lippendichtung F32 F25 Vorspannung 0,5.stl', 'Dateiname Lippendichtung: ' + dr.suggestedFilename());
    await step(pg, 'Teile');
    await pg.locator('label.cap input').nth(1).uncheck();
    await ready(pg);
    await step(pg, 'Teile');
    await f2.fill('50');
    await f2.press('Enter');
    const f1 = pg.getByRole('textbox', { name: 'Innendurchmesser von Anschluss 1' });
    await f1.fill('50');
    await f1.press('Enter');
    expect((await pg.locator('.print-note.error').innerText()).includes('passen nicht'), '2 × 50 nicht gesperrt');
    await pg.waitForTimeout(700);
    expect(await pg.locator('.step-tab', { hasText: 'Download' }).isDisabled(), 'Download trotz Sperre möglich');
    await pg.getByRole('button', { name: /Teile auf Standard zurücksetzen/ }).click();
    await ready(pg);
  });
  await test('Drehring: druckoptimiert ist Standard, wie Original wählbar', pg, async () => {
    await step(pg, 'Verbindung');
    await pg.getByRole('radio', { name: /Kupplung ↔ Schlauch/ }).click();
    await step(pg, 'Passung');
    expect((await pg.getByRole('radio', { name: 'Druckoptimiert' }).getAttribute('aria-checked')) === 'true', 'Druckoptimiert ist nicht Standard');
    expect((await pg.locator('#swivel-hint').innerText()).includes('an den Schrägen 0,45 mm'), 'Spiel an den Schrägen fehlt');
    await pg.getByRole('radio', { name: 'Wie Original' }).click();
    expect((await pg.locator('#swivel-hint').innerText()).includes('0,3 mm wie im Original'), 'Standard 0,3 fehlt: ' + (await pg.locator('#swivel-hint').innerText()));
    await pg.getByRole('radio', { name: 'Druckoptimiert' }).click();
    await ready(pg);
    await step(pg, 'Download');
    expect(!(await pg.locator('.tips').innerText()).includes('wie im Original'), 'PETG-Hinweis zum Original beim druckoptimierten Drehring');
    await step(pg, 'Passung');
    await pg.getByRole('radio', { name: 'Wie Original' }).click();
    await pg.getByRole('button', { name: /Passung auf Standard/ }).click();
    expect((await pg.getByRole('radio', { name: 'Druckoptimiert' }).getAttribute('aria-checked')) === 'true', 'Zurücksetzen stellt nicht druckoptimiert ein');
    await ready(pg);
  });

  await test('Schlauchgewinde: links Standard, rechts wählbar', pg, async () => {
    await step(pg, 'Verbindung');
    await pg.getByRole('radio', { name: /Kupplung ↔ Schlauch/ }).click();
    await step(pg, 'Größen');
    expect((await pg.getByRole('radio', { name: 'Linksgewinde' }).getAttribute('aria-checked')) === 'true', 'Linksgewinde ist nicht Standard');
    await ready(pg);
    const status = pg.locator('.stage-foot .status');
    await pg.getByRole('radio', { name: 'Rechtsgewinde' }).click();
    // die Berechnung startet nach 250 ms; das Rechtsgewinde ist noch nicht im Cache und braucht Sekunden
    let started = false;
    for (let i = 0; i < 30 && !started; i++) {
      await pg.waitForTimeout(50);
      started = !(await status.innerText()).includes('Bereit');
    }
    expect(started, 'Rechtsgewinde: Vorschau wird nicht neu berechnet');
    await ready(pg);
    await step(pg, 'Download');
    expect((await pg.locator('.lead').first().innerText()).includes('Rechtsgewinde'), 'Download-Text ohne Rechtsgewinde: ' + (await pg.locator('.lead').first().innerText()));
    await step(pg, 'Verbindung');
    await pg.getByRole('radio', { name: /Nebenluft-Regler/ }).click();
    await step(pg, 'Größen');
    expect((await pg.getByRole('radio', { name: 'Rechtsgewinde' }).getAttribute('aria-checked')) === 'true', 'Rechtsgewinde gilt nicht auch beim Nebenluft-Regler');
    await ready(pg);
    await pg.getByRole('radio', { name: 'Linksgewinde' }).click();
    await ready(pg);
  });

  await test('Knickschutz je Adapter abschaltbar (Kupplung ↔ Schlauch, Nebenluft-Regler), nicht beim Stecker', pg, async () => {
    await step(pg, 'Verbindung');
    await pg.getByRole('radio', { name: /Kupplung ↔ Schlauch/ }).click();
    await step(pg, 'Größen');
    const box = pg.getByLabel('Knickschutz am Schlauchende');
    expect(await box.isChecked(), 'Knickschutz ist nicht Standard');
    await ready(pg);
    const h0 = await pg.locator('.dims dd').first().innerText();
    await box.uncheck();
    await pg.waitForTimeout(400);
    await ready(pg);
    const h1 = await pg.locator('.dims dd').first().innerText();
    expect(h1 !== h0, `Höhe ohne Knickschutz unverändert (${h0})`);
    await step(pg, 'Download');
    expect((await pg.locator('.lead').first().innerText()).includes('ohne Knickschutz'), 'Download-Text ohne Hinweis auf Knickschutz');
    const [dl] = await Promise.all([pg.waitForEvent('download', { timeout: 120000 }), pg.getByRole('button', { name: /3MF herunterladen/ }).click()]);
    expect(dl.suggestedFilename().includes('ohne Knickschutz'), 'Dateiname: ' + dl.suggestedFilename());
    // gilt je Adapter: beim Nebenluft-Regler weiter an, zurück bei Kupplung ↔ Schlauch weiter aus
    await step(pg, 'Verbindung');
    await pg.getByRole('radio', { name: /Nebenluft-Regler/ }).click();
    await step(pg, 'Größen');
    expect(await pg.getByLabel('Knickschutz am Schlauchende').isChecked(), 'Knickschutz beim Nebenluft-Regler mit abgeschaltet');
    await step(pg, 'Verbindung');
    await pg.getByRole('radio', { name: /Kupplung ↔ Schlauch/ }).click();
    await step(pg, 'Größen');
    expect(!(await pg.getByLabel('Knickschutz am Schlauchende').isChecked()), 'Knickschutz bei Kupplung ↔ Schlauch wieder an');
    await step(pg, 'Verbindung');
    await pg.getByRole('radio', { name: /Stecker ↔ Schlauch/ }).click();
    await step(pg, 'Größen');
    expect((await pg.getByLabel('Knickschutz am Schlauchende').count()) === 0, 'Knickschutz-Schalter beim Stecker ↔ Schlauch');
    await step(pg, 'Verbindung');
    await pg.getByRole('radio', { name: /Kupplung ↔ Schlauch/ }).click();
    await step(pg, 'Größen');
    await pg.getByLabel('Knickschutz am Schlauchende').check();
    await ready(pg);
  });

  await test('Drehring je Adapter fest einstellbar', pg, async () => {
    const box = pg.getByLabel('Schlauch drehbar (Drehring)');
    for (const [name, other] of [[/Stecker ↔ Schlauch/, /Nebenluft-Regler/], [/Kupplung ↔ Schlauch/, /Stecker ↔ Schlauch/]]) {
      await step(pg, 'Verbindung');
      await pg.getByRole('radio', { name }).click();
      await step(pg, 'Größen');
      expect(await box.isChecked(), 'Drehring ist nicht Standard');
      await box.uncheck();
      await ready(pg);
      await step(pg, 'Passung');
      expect((await pg.getByRole('radiogroup', { name: 'Bauart des Drehrings' }).count()) === 0, 'Bauart trotz festem Schlauchteil');
      await step(pg, 'Download');
      expect((await pg.locator('.lead').first().innerText()).includes('ohne Drehring'), 'Download-Text ohne Hinweis');
      const [dl] = await Promise.all([pg.waitForEvent('download', { timeout: 120000 }), pg.getByRole('button', { name: /3MF herunterladen/ }).click()]);
      expect(dl.suggestedFilename().includes('ohne Drehring'), 'Dateiname: ' + dl.suggestedFilename());
      await step(pg, 'Größen');
      await box.check();
      await box.uncheck();
      await step(pg, 'Verbindung');
      await pg.getByRole('radio', { name: other }).click();
      await step(pg, 'Größen');
      expect(await box.isChecked(), 'anderer Adapter mit umgeschaltet');
      await step(pg, 'Verbindung');
      await pg.getByRole('radio', { name }).click();
      await step(pg, 'Größen');
      await box.check();
      await ready(pg);
    }
  });

  await test('Schlauch ↔ Schlauch: zwei Gewinde, Kabelausgang abschaltbar', pg, async () => {
    await step(pg, 'Verbindung');
    await pg.getByRole('radio', { name: /Schlauch ↔ Schlauch/ }).click();
    await step(pg, 'Größen');
    const code = () => pg.locator('.stage-head .code').innerText();
    expect((await code()).trim() === 'H36H27', 'Kopfzeile: ' + (await code()));
    expect(await pg.getByLabel('Mit Ausgang für ein Netzkabel').isChecked(), 'Kabelausgang ist nicht Standard');
    await ready(pg);
    // nur das obere Gewinde ändern, das untere bleibt links mit 5 mm
    const upper = pg.getByRole('radiogroup', { name: 'Drehrichtung des Schlauchgewindes (oben)' });
    const lower = pg.getByRole('radiogroup', { name: 'Drehrichtung des Schlauchgewindes (unten)' });
    await upper.getByRole('radio', { name: 'Rechtsgewinde' }).click();
    expect((await lower.getByRole('radio', { name: 'Linksgewinde' }).getAttribute('aria-checked')) === 'true', 'unteres Gewinde hat sich mitgeändert');
    await fill(pg, 'Innendurchmesser des oberen Schlauchs', '32');
    await fill(pg, 'Steigung des Schlauchgewindes (oben)', '8');
    expect((await pg.getByLabel('Steigung des Schlauchgewindes (unten)', { exact: true }).inputValue()) === '5', 'untere Steigung hat sich mitgeändert');
    await fill(pg, 'Durchmesser des Kabels', '12');
    expect((await pg.getByLabel('Durchmesser des Kabels', { exact: true }).inputValue()) === '10', 'Kabel nicht auf 10 mm begrenzt');
    await ready(pg);
    await step(pg, 'Passung');
    const fit = await pg.locator('.step-body').innerText();
    expect(!fit.includes('Spiel') && fit.includes('Materialstärke'), 'Passung zeigt Regler ohne Wirkung');
    await step(pg, 'Download');
    const lead = await pg.locator('.lead').first().innerText();
    expect(lead.includes('unten (A) H36; oben (B) H32, Rechtsgewinde, Steigung 8 mm; mit Ausgang für ein Kabel Ø10 mm'), 'Download-Text: ' + lead);
    expect((await pg.locator('.tips').innerText()).includes('TPU'), 'Hinweis zu TPU fehlt');
    const [dl] = await Promise.all([pg.waitForEvent('download', { timeout: 120000 }), pg.getByRole('button', { name: /3MF herunterladen/ }).click()]);
    expect(dl.suggestedFilename() === 'osVAC neo H36H32 Kabel 10 B rechts Steigung 8.3mf', 'Dateiname: ' + dl.suggestedFilename());
    await step(pg, 'Größen');
    await pg.getByLabel('Mit Ausgang für ein Netzkabel').uncheck();
    expect((await pg.getByLabel('Durchmesser des Kabels', { exact: true }).count()) === 0, 'Kabel-Ø ohne Kabelausgang sichtbar');
    await pg.waitForTimeout(600);
    await ready(pg);
    await step(pg, 'Download');
    expect((await pg.locator('.lead').first().innerText()).includes('ohne Kabelausgang'), 'Download-Text ohne Kabelausgang');
    expect(!(await pg.locator('.tips').innerText()).includes('Netzspannung'), 'Kabelhinweise ohne Kabelausgang');
    await step(pg, 'Größen');
    await pg.getByRole('button', { name: /Größen auf Standard/ }).click();
    expect((await code()).trim() === 'H36H27', 'Standard nicht wiederhergestellt: ' + (await code()));
    await ready(pg);
  });

  await test('Schlauchgewinde: eigene Steigung', pg, async () => {
    await step(pg, 'Verbindung');
    await pg.getByRole('radio', { name: /Kupplung ↔ Schlauch/ }).click();
    await step(pg, 'Größen');
    const field = pg.getByRole('textbox', { name: 'Steigung des Schlauchgewindes' });
    expect((await field.inputValue()) === '5', 'Steigung ist nicht 5 mm');
    await ready(pg);
    const height = async () => Number((await pg.locator('.dims dd').first().innerText()).replace('mm', '').trim().replace(',', '.'));
    const h0 = await height();
    await field.fill('12,8');
    await field.press('Tab');
    expect((await pg.getByText('Schlauchteil 16,5 mm länger').count()) === 1, 'Hinweis zur Verlängerung fehlt');
    await pg.waitForTimeout(600);
    await ready(pg);
    expect(Math.abs((await height()) - h0 - 16.5) < 1.1, `Höhe ${h0} → ${await height()}`);
    await step(pg, 'Download');
    expect((await pg.locator('.lead').first().innerText()).includes('Steigung 12,8 mm'), 'Download-Text ohne Steigung');
    // gleicher Adapter mit anderer Steigung oder Drehrichtung ist auf dem Druckbett ein eigener Eintrag
    const bed = pg.locator('details', { hasText: 'Mehrere Adapter auf ein Druckbett' });
    if ((await bed.getAttribute('open')) === null) await bed.locator('summary').click();
    const add = bed.getByRole('button', { name: 'Aktuellen Adapter hinzufügen' });
    await add.click();
    expect((await add.count()) === 0, 'Adapter nach dem Hinzufügen nicht als vorhanden erkannt');
    await step(pg, 'Größen');
    await pg.getByRole('radio', { name: 'Rechtsgewinde' }).click();
    await ready(pg);
    await step(pg, 'Download');
    expect((await add.count()) === 1, 'anderes Gewinde gilt fälschlich als schon auf dem Druckbett');
    await bed.locator('.plate button').last().click();
    await step(pg, 'Größen');
    await pg.getByRole('radio', { name: 'Linksgewinde' }).click();
    await ready(pg);
    await step(pg, 'Download');
    expect((await pg.locator('.tips').innerText()).includes('eigene Steigung von 12,8 mm'), 'Hinweis zur Steigung fehlt');
    await step(pg, 'Größen');
    await field.fill('3');
    await field.press('Tab');
    expect((await field.inputValue()) === '5', 'Steigung nicht auf 5 mm begrenzt');
    await pg.waitForTimeout(600);
    await ready(pg);
    expect((await height()) === h0, 'Höhe nach dem Zurückstellen anders');
  });

  await test('Version in der Kopfzeile, Schnitt ohne Hinweis', pg, async () => {
    expect(/^v\d+\.\d+\.\d+/.test(await pg.locator('.app-version').innerText()), 'Version fehlt in der Kopfzeile');
    const tool = pg.locator('button.tool', { hasText: 'Schnitt' });
    await tool.click();
    expect((await tool.getAttribute('aria-pressed')) === 'true', 'Schnitt lässt sich nicht einschalten');
    expect((await pg.getByText('Schnittansicht').count()) === 0, 'Hinweis zum Schnitt wieder da');
    await tool.click();
    expect((await tool.getAttribute('aria-pressed')) === 'false', 'Schnitt lässt sich nicht ausschalten');
  });

  await test('Stutzen in die Öffnung: Rand außen als Anschlag', pg, async () => {
    await step(pg, 'Verbindung');
    await pg.getByRole('radio', { name: /Stecker → Stutzen/ }).click();
    await step(pg, 'Größen');
    const rim = pg.getByLabel('Rand außen, damit der Adapter nicht zu tief rutscht');
    expect((await rim.count()) === 0, 'Rand außen auch bei „über den Stutzen“');
    await pg.getByRole('radio', { name: 'Adapter kommt in die Öffnung' }).click();
    await ready(pg);
    await rim.check();
    await ready(pg);
    await step(pg, 'Download');
    const [dl] = await Promise.all([pg.waitForEvent('download', { timeout: 120000 }), pg.getByRole('button', { name: /3MF herunterladen/ }).click()]);
    expect((await pg.locator('.lead').first().innerText()).includes('mit Anschlag'), 'Download-Text ohne Anschlag');
    expect(dl.suggestedFilename().endsWith(' Anschlag.3mf'), 'Dateiname: ' + dl.suggestedFilename());
    await step(pg, 'Größen');
    await rim.uncheck();
    await pg.getByRole('radio', { name: 'Adapter kommt über den Stutzen' }).click();
    await ready(pg);
  });

  await test('Druckhilfe gilt je Verbindung', pg, async () => {
    const tool = pg.locator('button.tool', { hasText: 'Druckhilfe' });
    const on = async () => (await tool.getAttribute('aria-pressed')) === 'true';
    const kind = async (re: RegExp) => {
      await step(pg, 'Verbindung');
      await pg.getByRole('radio', { name: re }).click();
      await ready(pg);
    };
    await kind(/Stecker einzeln/);
    expect(await on(), 'Druckhilfe beim Stecker nicht an');
    await tool.click();
    expect(!(await on()), 'Druckhilfe lässt sich nicht abschalten');
    await kind(/Stecker ↔ Kupplung/);
    expect(await on(), 'Abschalten beim Stecker wirkt auch auf Stecker ↔ Kupplung');
    await pg.waitForTimeout(800);
    await pg.reload();
    await ready(pg);
    expect(await on(), 'nach dem Neuladen bei Stecker ↔ Kupplung aus');
    await kind(/Stecker einzeln/);
    expect(!(await on()), 'nach dem Neuladen beim Stecker wieder an');
    await tool.click();
    await kind(/Freiform/);
  });

  await test('hell/dunkel: Standard hell, Umschalter wirkt und bleibt gemerkt', pg, async () => {
    const mode = () => pg.evaluate(() => document.documentElement.dataset.theme ?? 'light');
    const btn = pg.getByTestId('theme-toggle');
    await pg.evaluate(() => localStorage.removeItem('osvacneo-theme'));
    await pg.reload();
    await ready(pg);
    expect((await mode()) === 'light', 'Start nicht hell');
    expect((await btn.getAttribute('title')) === 'Dunkle Ansicht', 'Titel im hellen Schema falsch');
    await btn.click();
    expect((await mode()) === 'dark', 'Umschalten auf dunkel wirkt nicht');
    const bar = await pg.locator('.topbar').evaluate((e) => getComputedStyle(e).backgroundColor);
    expect(bar === 'rgb(12, 15, 17)', 'Kopfzeile im dunklen Schema: ' + bar);
    await pg.reload();
    await ready(pg);
    expect((await mode()) === 'dark', 'dunkel nach dem Neuladen nicht gemerkt');
    await btn.click();
    expect((await mode()) === 'light', 'zurück auf hell wirkt nicht');
    await pg.reload();
    await ready(pg);
    expect((await mode()) === 'light', 'hell nach dem Neuladen nicht gemerkt');
  });

  // Hinweis auf neue Version: eigener Browser-Kontext, Antwort von GitHub kommt von hier (latest = undefined: keine Verbindung)
  {
    const uctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'de-DE' });
    await uctx.addInitScript(() => ((window as { __OSVAC_UPDATE_TEST__?: boolean }).__OSVAC_UPDATE_TEST__ = true));
    let latest: string | undefined = 'v99.0.0';
    await uctx.route('https://api.github.com/**', (r) =>
      latest === undefined
        ? r.abort('internetdisconnected')
        : r.fulfill({ json: { tag_name: latest, html_url: `https://github.com/paddycodespy/osvacneo-baukasten/releases/tag/${latest}`, draft: false, prerelease: false } }),
    );
    const up = await uctx.newPage();
    up.on('pageerror', (e) => errors.push(String(e)));
    up.setDefaultTimeout(20000);
    const bar = up.getByTestId('update-bar');
    const shows = async () => {
      await until(up, async () => (await bar.count()) > 0, 'Hinweis auf neue Version erscheint nicht');
    };
    const absent = async (msg: string) => {
      await up.waitForTimeout(4500); // Abfrage startet 3 s nach dem Öffnen
      expect((await bar.count()) === 0, msg);
    };
    const own = JSON.parse(readFileSync('package.json', 'utf8')).version as string;

    await test('neue Version: Hinweis mit Link, Später, Überspringen', up, async () => {
      await up.goto(url);
      await shows();
      const text = await bar.innerText();
      expect(text.includes('Neue Version 99.0.0 verfügbar') && text.includes(`Du hast ${own}`), 'Text des Hinweises: ' + text);
      const link = bar.getByRole('link', { name: 'Update herunterladen' });
      expect((await link.getAttribute('href')) === 'https://github.com/paddycodespy/osvacneo-baukasten/releases/tag/v99.0.0', 'Link zur Release-Seite falsch');
      expect((await link.getAttribute('target')) === '_blank', 'Link öffnet nicht in neuem Fenster');
      await bar.getByRole('button', { name: 'Später' }).click();
      expect((await bar.count()) === 0, '„Später“ blendet nicht aus');
      await up.reload();
      await shows();
      await bar.getByRole('button', { name: 'Diese Version überspringen' }).click();
      expect((await bar.count()) === 0, '„Überspringen“ blendet nicht aus');
      await up.reload();
      await absent('übersprungene Version wird wieder gemeldet');
      latest = 'v99.1.0';
      await up.reload();
      await shows();
      expect((await bar.innerText()).includes('99.1.0'), 'noch neuere Version nach dem Überspringen nicht gemeldet');
    });

    await test('neue Version: kein Hinweis bei gleicher oder älterer Version und ohne Verbindung', up, async () => {
      latest = 'v' + own;
      await up.reload();
      await absent('Hinweis bei gleicher Version');
      latest = 'v0.0.1';
      await up.reload();
      await absent('Hinweis bei älterer Version');
      latest = undefined;
      await up.reload();
      await absent('Hinweis ohne Verbindung');
    });

    await test('neue Version: Hinweis auf Englisch', up, async () => {
      latest = 'v99.2.0';
      await up.evaluate(() => localStorage.setItem('osvacneo-lang', 'en'));
      await up.reload();
      await shows();
      const text = await bar.innerText();
      expect(text.includes('New version 99.2.0 available') && text.includes('Download update') && text.includes('Skip this version'), 'englischer Text: ' + text);
    });
    await uctx.close();
  }

  if (errors.length) results.push({ name: 'keine Skriptfehler im Browser', ok: false, msg: errors.join(' | ') });
  await ctx.close();
});

for (const r of results) console.log(`${r.ok ? 'ok    ' : 'FEHLER'} ${r.name}${r.msg ? ': ' + r.msg : ''}`);
const bad = results.filter((r) => !r.ok).length;
console.log(bad ? `${bad} Abläufe fehlerhaft` : 'Alle Abläufe in Ordnung');
process.exit(bad ? 1 : 0);
