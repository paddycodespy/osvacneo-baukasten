<script lang="ts">
  import { t } from '../../lib/i18n';
  /** Schritt 2 bei der Magnet-Schnellkupplung Ø100: welche Teile, Magnetgröße, Stutzen am Gerät, Schlauchgewinde */
  import { app, fmt } from '../../lib/app.svelte';
  import NumberField from '../NumberField.svelte';
  import Field from '../Field.svelte';
  import ResetLink from '../ResetLink.svelte';
  import { MAGNET_SIZES, MAGNET_LIMITS, MAG, PORT_D, PLATE, type MagnetSize } from '../../lib/osvac/magnet';
  import ThreadInfo from '../ThreadInfo.svelte';

  let { printNote = null }: { printNote?: { text: string; level: 'ok' | 'warn' | 'error' } | null } = $props();

  const g = $derived(app.magnet);
  const lim = MAGNET_LIMITS;
  const osvac = $derived(!!app.kind.magnetOsvac);
  const P = $derived(app.magnetPlateInfo);
  /** Schnellauswahl wie in „Größen“ */
  const PORT_PRESETS = [25, 32, 36, 40, 50];
  const HOSE_PRESETS = [27, 32, 36, 40, 50];
  const clampD = (v: number) => Math.min(PORT_D[1], Math.max(PORT_D[0], Math.round(v * 10) / 10));
</script>

<h2>{t('Teile', 'Parts')}</h2>
<p class="lead">
  {#if osvac}
    {t(`Am Gerät sitzt der Adapter, darauf eine Platte mit einem oder zwei Anschlüssen (Kupplung oder Stecker). Beide halten über je ${MAG.n} Neodym-Magnete zusammen, die beim Drucken eingelegt und überdruckt werden. Ein Bund in der Mitte zentriert die Teile.`, `The adapter sits on the device, and on it a plate with one or two connections (coupling or plug). Both are held together by ${MAG.n} neodymium magnets each, which are inserted during printing and printed over. A collar in the middle centres the parts.`)}
  {:else}
    {t(`Am Gerät sitzt der Adapter, am Schlauch die Kupplung. Beide halten über je ${MAG.n} Neodym-Magnete zusammen, die beim Drucken eingelegt und überdruckt werden. Ein Bund in der Mitte zentriert die Teile. Zum Umstecken die Kupplung einfach abziehen und am nächsten Gerät ansetzen.`, `The adapter sits on the device, the coupling on the hose. Both are held together by ${MAG.n} neodymium magnets each, which are inserted during printing and printed over. A collar in the middle centres the parts. To switch, simply pull off the coupling and put it on the next device.`)}
  {/if}
</p>

<div class="checks helper-parts">
  <label><input type="checkbox" checked={g.adapter} disabled={g.adapter && !g.coupling} onchange={() => app.toggleMagnetPart('adapter')} /> {t('Maschinenadapter: kommt auf den Stutzen am Gerät, mit Schraubklemme', 'Machine adapter: goes onto the port on the device, with screw clamp')}</label>
  <label><input type="checkbox" checked={g.coupling} disabled={g.coupling && !g.adapter} onchange={() => app.toggleMagnetPart('coupling')} />
    {#if osvac}{t('Anschlussplatte: mit Kupplung oder Stecker', 'Port plate: with coupling or plug')}{:else if g.hoseMode === 'small'}{t('Schlauchplatte: ein oder zwei Schläuche mit Drehring', 'Hose plate: one or two hoses with swivel ring')}{:else}{t('Schlauchkupplung: wird auf den Schlauch gedreht', 'Hose coupling: screwed onto the hose')}{/if}</label>
</div>
<p class="hint">{t(`${osvac ? 'Für jedes Gerät einen Adapter; die Anschlussplatte passt auf jeden Adapter mit derselben Magnetgröße.' : g.hoseMode === 'small' ? 'Für jedes Gerät einen Adapter; die Schlauchplatte passt auf jeden Adapter mit derselben Magnetgröße.' : 'Für jedes Gerät einen Adapter, für jeden Schlauch eine Kupplung.'}`, `${osvac ? 'One adapter per device; the port plate fits every adapter with the same magnet size.' : g.hoseMode === 'small' ? 'One adapter per device; the hose plate fits every adapter with the same magnet size.' : 'One adapter per device, one coupling per hose.'}`)}</p>

<div class="mag-size">
<Field label={t('Magnete', 'Magnets')} help={app.helpTexts.magnetSize}>
  <div class="seg wide" role="radiogroup" aria-label={t('Magnetgröße', 'Magnet size')}>
    {#each Object.entries(MAGNET_SIZES) as [id, m]}
      <button type="button" role="radio" aria-checked={g.magnet === id} class:sel={g.magnet === id} onclick={() => (app.magnet.magnet = id as MagnetSize)}>{m.label}</button>
    {/each}
  </div>
</Field>
</div>
<p class="hint">{t(`Scheibenmagnete Ø × Höhe, ${MAG.n} je Teil. Adapter und ${osvac ? 'Anschlussplatte' : g.hoseMode === 'small' ? 'Schlauchplatte' : 'Kupplung'} immer mit derselben Größe drucken.`, `Disc magnets Ø × height, ${MAG.n} per part. Always print the adapter and ${osvac ? 'port plate' : g.hoseMode === 'small' ? 'hose plate' : 'coupling'} with the same size.`)}</p>

{#if g.adapter}
  <h3 class="sub">{t('Stutzen am Gerät', 'Port on the device')}</h3>
  <div class="grid2">
    <Field label={t('Stutzen außen Ø', 'Port outer Ø')} help={t('Mit dem Messschieber außen am Stutzen messen. Die Muffe des Adapters wird etwas weiter (Spiel in „Passung“), die Schraubklemme zieht sie fest.', 'Measure the outside of the port with calipers. The adapter\'s sleeve is made slightly wider (clearance under "Fit"); the screw clamp tightens it.')}>
      <NumberField bind:value={app.magnet.stutzen} min={lim.stutzen[0]} max={lim.stutzen[1]} step={0.1} label={t('Außendurchmesser des Stutzens', 'Outer diameter of the port')} />
    </Field>
    <Field label={t('Tiefe', 'Depth')} help={t('So weit steckt der Stutzen im Adapter, bis zum Anschlag innen. 30 bis 40 mm halten gut.', 'How far the port goes into the adapter, up to the inner stop. 30 to 40 mm hold well.')}>
      <NumberField bind:value={app.magnet.depth} min={lim.depth[0]} max={lim.depth[1]} step={1} label={t('Tiefe der Muffe', 'Sleeve depth')} />
    </Field>
  </div>
{/if}

{#if g.coupling && osvac}
  <h3 class="sub">{t('Anschlüsse', 'Connections')}</h3>
  <div class="seg wide" role="radiogroup" aria-label={t('Zahl der Anschlüsse', 'Number of connections')}>
    <button type="button" role="radio" aria-checked={g.ports.length === 1} class:sel={g.ports.length === 1} onclick={() => app.setMagnetCount(1)}>{t('Ein Anschluss', 'One connection')}</button>
    <button type="button" role="radio" aria-checked={g.ports.length === 2} class:sel={g.ports.length === 2} onclick={() => app.setMagnetCount(2)}>{t('Zwei Anschlüsse', 'Two connections')}</button>
  </div>
  {#each g.ports as q, i}
    <fieldset class="dia port">
      <legend>{t(`${g.ports.length > 1 ? `Anschluss ${i + 1}` : 'Anschluss'}`, `${g.ports.length > 1 ? `Connection ${i + 1}` : 'Connection'}`)}</legend>
      <div class="seg wide" role="radiogroup" aria-label={t(`Art von Anschluss ${i + 1}`, `Type of connection ${i + 1}`)}>
        <button type="button" role="radio" aria-checked={q.t === 'F'} class:sel={q.t === 'F'} onclick={() => (q.t = 'F')}>{t('Kupplung (F)', 'Coupling (F)')}</button>
        <button type="button" role="radio" aria-checked={q.t === 'M'} class:sel={q.t === 'M'} onclick={() => (q.t = 'M')}>{t('Stecker (M)', 'Plug (M)')}</button>
      </div>
      <div class="dia-row">
        <div class="chips">
          {#each PORT_PRESETS as v}
            <button class="chip" class:sel={q.d === v} onclick={() => (q.d = v)}>{v}</button>
          {/each}
        </div>
        <NumberField value={q.d} min={PORT_D[0]} max={PORT_D[1]} step={0.1} label={t(`Innendurchmesser von Anschluss ${i + 1}`, `Inner diameter of connection ${i + 1}`)} oncommit={(v) => (q.d = clampD(v))} />
      </div>
      <label class="inline-check cap"><input type="checkbox" bind:checked={q.cap} /> {t(`Verschlusskappe dazu (${q.t === 'F' ? `Stopfen für die Kupplung F${fmt(q.d)}` : `Kappe für den Stecker M${fmt(q.d)}`})`, `Add a cap (${q.t === 'F' ? `stopper for the coupling F${fmt(q.d)}` : `cap for the plug M${fmt(q.d)}`})`)}</label>
      {#if q.cap}
        <label class="inline-check eye"><input type="checkbox" bind:checked={q.eye} /> {t('Öse für ein Band an der Kappe', 'Eye for a cord on the cap')}</label>
      {/if}
    </fieldset>
  {/each}
  <p class="hint">{t(`Fest auf der Platte, ohne Drehring: Die Schläuche drehen sich in ihren eigenen Schlauchadaptern von osVAC neo. Zwei Anschlüsse brauchen Luft zwischen den aufgesteckten Teilen, damit man sie greifen und drehen kann: ${PLATE.gapBayonet} mm, bei zwei Steckern ${PLATE.gapMale} mm zwischen den aufgesteckten Kupplungen. Zu große Kombinationen gehen nicht.`, `Fixed on the plate, without swivel ring: the hoses turn in their own osVAC neo hose adapters. Two connections need room between the attached parts so you can grip and turn them: ${PLATE.gapBayonet} mm, with two plugs ${PLATE.gapMale} mm between the attached couplings. Combinations that are too large don't work.`)}</p>
{:else if g.coupling}
  <h3 class="sub">{t('Schlauch', 'Hose')}</h3>
  <div class="seg wide" role="radiogroup" aria-label={t('Art der Schlauchkupplung', 'Type of hose coupling')}>
    <button type="button" role="radio" aria-checked={g.hoseMode === 'large'} class:sel={g.hoseMode === 'large'} onclick={() => (app.magnet.hoseMode = 'large')}>{t('Ø100, Gewinde außen', 'Ø100, external thread')}</button>
    <button type="button" role="radio" aria-checked={g.hoseMode === 'small'} class:sel={g.hoseMode === 'small'} onclick={() => (app.magnet.hoseMode = 'small')}>{t('Kleiner, mit Drehring', 'Smaller, with swivel ring')}</button>
  </div>
  {#if g.hoseMode === 'small'}
    <p class="hint">{t('Der Schlauch wird in einen Becher mit dem Gewinde von osVAC neo gedreht. Der Becher dreht sich auf einem Drehring, so verdreht sich der Schlauch nicht.', 'The hose is screwed into a cup with the osVAC neo thread. The cup turns on a swivel ring, so the hose doesn\'t twist.')}</p>
    <div class="seg wide" role="radiogroup" aria-label={t('Zahl der Schläuche', 'Number of hoses')}>
      <button type="button" role="radio" aria-checked={g.hoses.length === 1} class:sel={g.hoses.length === 1} onclick={() => app.setMagnetCount(1)}>{t('Ein Schlauch', 'One hose')}</button>
      <button type="button" role="radio" aria-checked={g.hoses.length === 2} class:sel={g.hoses.length === 2} onclick={() => app.setMagnetCount(2)}>{t('Zwei Schläuche', 'Two hoses')}</button>
    </div>
    {#each g.hoses as h, i}
      <fieldset class="dia port">
        <legend>{t(`${g.hoses.length > 1 ? `Schlauch ${i + 1} (H)` : 'Schlauch (H)'}`, `${g.hoses.length > 1 ? `Hose ${i + 1} (H)` : 'Hose (H)'}`)}</legend>
        <div class="dia-row">
          <div class="chips">
            {#each HOSE_PRESETS as v}
              <button class="chip" class:sel={h.d === v} onclick={() => (h.d = v)}>{v}</button>
            {/each}
          </div>
          <NumberField value={h.d} min={PORT_D[0]} max={PORT_D[1]} step={0.1} label={t(`Innendurchmesser von Schlauch ${i + 1}`, `Inner diameter of hose ${i + 1}`)} oncommit={(v) => (h.d = clampD(v))} />
        </div>
        <div class="seg wide hand" role="radiogroup" aria-label={t(`Drehrichtung von Schlauch ${i + 1}`, `Thread hand of hose ${i + 1}`)}>
          <button type="button" role="radio" aria-checked={h.hand === 'left'} class:sel={h.hand === 'left'} onclick={() => (h.hand = 'left')}>{t('Linksgewinde', 'Left-hand thread')}</button>
          <button type="button" role="radio" aria-checked={h.hand === 'right'} class:sel={h.hand === 'right'} onclick={() => (h.hand = 'right')}>{t('Rechtsgewinde', 'Right-hand thread')}</button>
        </div>
        <ThreadInfo hose={h.d} hand={false} />
      </fieldset>
    {/each}
    <p class="hint">{t('Je nach Hersteller ist die Drahtspirale im Schlauch links- oder rechtsherum gewickelt. Den Schlauch senkrecht halten und von außen auf die Spirale schauen: Steigt sie nach links an, ist es ein Linksgewinde, nach rechts ein Rechtsgewinde.', 'Depending on the manufacturer, the wire spiral in the hose is wound left or right. Hold the hose upright and look at the spiral from outside: if it rises to the left, it is a left-hand thread; to the right, a right-hand thread.')}</p>
  {:else}
    <div class="grid2">
      <Field label={t('Schlauch innen Ø', 'Hose inner Ø')} help={t('Innendurchmesser des Schlauchs. Das Gewinde der Kupplung hat unten genau diesen Durchmesser, die Rippen greifen zwischen die Drahtspirale.', 'Inner diameter of the hose. The coupling\'s thread has exactly this diameter at the bottom; the ribs grip between the wire spiral.')}>
        <NumberField bind:value={app.magnet.hose} min={lim.hose[0]} max={lim.hose[1]} step={0.5} label={t('Innendurchmesser des Schlauchs', 'Inner diameter of the hose')} />
      </Field>
      <Field label={t('Steigung', 'Pitch')} help={app.helpTexts.magnetPitch}>
        <NumberField bind:value={app.magnet.pitch} min={lim.pitch[0]} max={lim.pitch[1]} step={0.5} label={t('Steigung des Schlauchgewindes', 'Pitch of the hose thread')} />
      </Field>
    </div>
    <div class="seg wide" role="radiogroup" aria-label={t('Drehrichtung des Gewindes', 'Thread hand')}>
      <button type="button" role="radio" aria-checked={g.hand === 'left'} class:sel={g.hand === 'left'} onclick={() => (app.magnet.hand = 'left')}>{t('Linksgewinde', 'Left-hand thread')}</button>
      <button type="button" role="radio" aria-checked={g.hand === 'right'} class:sel={g.hand === 'right'} onclick={() => (app.magnet.hand = 'right')}>{t('Rechtsgewinde', 'Right-hand thread')}</button>
    </div>
    <p class="hint">{t('Je nach Hersteller ist die Drahtspirale im Schlauch links- oder rechtsherum gewickelt. Den Schlauch senkrecht halten und von außen auf die Spirale schauen: Steigt sie nach links an, ist es ein Linksgewinde, nach rechts ein Rechtsgewinde.', 'Depending on the manufacturer, the wire spiral in the hose is wound left or right. Hold the hose upright and look at the spiral from outside: if it rises to the left, it is a left-hand thread; to the right, a right-hand thread.')}</p>
  {/if}
{/if}

{#if g.coupling && app.magnetIssue}<p class="print-note error" role="alert">{app.magnetIssue}</p>{/if}

<p class="hint sum">
  {g.adapter ? t(`Adapter ${fmt(app.magnetLay.heightA)} mm hoch`, `Adapter ${fmt(app.magnetLay.heightA)} mm high`) : ''}{g.adapter && g.coupling ? ', ' : ''}{g.coupling ? (P ? t(`${osvac ? 'Anschlussplatte' : 'Schlauchplatte'} ${fmt(P.height, 0)} mm hoch`, `${osvac ? 'port plate' : 'hose plate'} ${fmt(P.height, 0)} mm high`) : t(`Kupplung ${fmt(app.magnetLay.zC)} mm hoch`, `coupling ${fmt(app.magnetLay.zC)} mm high`)) : ''}{t(`, Flansch Ø${fmt(2 * app.magnetLay.lugOut, 0)} mm über die Nasen. Druckpause zum Einlegen der Magnete, Höhen im Download.`, `, flange Ø${fmt(2 * app.magnetLay.lugOut, 0)} mm across the lugs. Print pause to insert the magnets, heights in the download.`)}
</p>

{#if printNote}<p class="print-note {printNote.level}" role="status">{printNote.text}</p>{/if}

<ResetLink show={!app.magnetIsDefault} label={t('Teile auf Standard zurücksetzen', 'Reset parts to default')} onclick={() => app.resetMagnet()} />

<style>
  .mag-size { margin-top: 18px; }
  .seg { margin-top: 8px; }
  .sum { margin-top: 18px; }
  .port { margin-top: 14px; }
  .port .seg { margin-top: 4px; }
  .cap { margin-top: 10px; }
  .eye { margin-top: 6px; margin-left: 26px; }
  .hand { margin-top: 10px; }
  .print-note { margin: 14px 0 0; padding: 8px 12px; border-radius: 4px; font-size: 14px; border-left: 4px solid var(--sky); background: var(--sky-l); }
  .print-note.warn { border-left-color: var(--signal); background: var(--warn-bg); }
  .print-note.error { border-left-color: var(--err); background: var(--err-bg); color: var(--err-fg); }
</style>
