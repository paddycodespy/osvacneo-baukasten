<script lang="ts">
  import { t } from '../../lib/i18n';
  /** Schritt 2 beim Nebenluft-Regler: unten Schlauch (H), oben Kupplung oder Stecker (Wahl, Standard Kupplung) */
  import { app, fmt, LABELS, START_INPUT } from '../../lib/app.svelte';
  import ThreadInfo from '../ThreadInfo.svelte';
  import NumberField from '../NumberField.svelte';
  import ResetLink from '../ResetLink.svelte';
  import { BLEED, bleedLayout } from '../../lib/osvac/bleed';
  import { deriveParams } from '../../lib/osvac/params';

  let { printNote = null }: { printNote?: { text: string; level: 'ok' | 'warn' | 'error' } | null } = $props();

  const b = $derived(app.bleed);
  const topKey = $derived(b.top === 'female' ? 'femaleDiameterInner' : 'maleDiameterInner');
  const lay = $derived(bleedLayout(deriveParams($state.snapshot(app.input)), b.top, b.bleedGap));
  /** Fläche der drei Fenster im Verhältnis zum Rohrquerschnitt */
  const ratio = $derived((BLEED.windows * (BLEED.winDeg / 360) * 2 * Math.PI * lay.rH * lay.D.hw) / (Math.PI * lay.rH ** 2));
  const isDefault = $derived(b.top === 'female' && app.input[topKey] === START_INPUT[topKey] && app.input.hoseDiameterInner === START_INPUT.hoseDiameterInner);
  function reset() {
    b.top = 'female';
    app.input.femaleDiameterInner = START_INPUT.femaleDiameterInner;
    app.input.maleDiameterInner = START_INPUT.maleDiameterInner;
    app.input.hoseDiameterInner = START_INPUT.hoseDiameterInner;
  }
</script>

<h2>{t('Größen', 'Sizes')}</h2>
<p class="lead">
  {t('Der Nebenluft-Regler kommt direkt auf den Schlauch, oben steckst du die Düse oder das Werkzeug an. Am oberen Drehring (Nebenluft-Ring) regelst du, wie viel Luft seitlich mit angesaugt wird: weniger Sog an der Düse, z. B. für Vorhänge, Polster oder lose Teile.', 'The air bleed valve goes straight onto the hose; you plug the nozzle or tool in at the top. The upper swivel ring (bleed ring) sets how much air is drawn in from the side: less suction at the nozzle, e.g. for curtains, upholstery or loose items.')}
</p>

<h3 class="sub">{t('Oben', 'Top')}</h3>
<div class="seg wide" role="radiogroup" aria-label={t('Anschluss oben', 'Top connection')}>
  <button type="button" role="radio" aria-checked={b.top === 'female'} class:sel={b.top === 'female'} onclick={() => (b.top = 'female')}>{t('Kupplung (F)', 'Coupling (F)')}</button>
  <button type="button" role="radio" aria-checked={b.top === 'male'} class:sel={b.top === 'male'} onclick={() => (b.top = 'male')}>{t('Stecker (M)', 'Plug (M)')}</button>
</div>
<div class="dia-row">
  <div class="chips">{#each LABELS[topKey].presets as v}<button type="button" class="chip" class:sel={app.input[topKey] === v} onclick={() => app.setDia(topKey, v)}>{v}</button>{/each}</div>
  <NumberField value={app.input[topKey]} min={15} max={60} step={0.1} label={LABELS[topKey].hint} oncommit={(v) => app.setDia(topKey, v)} />
</div>
<p class="hint">{b.top === 'female' ? t('Hier steckst du die Düse oder das Werkzeug mit Stecker ein.', 'Plug the nozzle or tool with a plug in here.') : t('Kommt in die Kupplung der Düse oder des Werkzeugs.', 'Goes into the coupling of the nozzle or tool.')}</p>

<h3 class="sub">{t('Unten: Schlauch (H)', 'Bottom: hose (H)')}</h3>
<div class="dia-row">
  <div class="chips">{#each LABELS.hoseDiameterInner.presets as v}<button type="button" class="chip" class:sel={app.input.hoseDiameterInner === v} onclick={() => app.setDia('hoseDiameterInner', v)}>{v}</button>{/each}</div>
  <NumberField value={app.input.hoseDiameterInner} min={15} max={60} step={0.1} label={LABELS.hoseDiameterInner.hint} oncommit={(v) => app.setDia('hoseDiameterInner', v)} />
</div>
<p class="hint">{t('Wie beim Schlauchadapter: Der Schlauch wird unten eingedreht und kann sich mit dem Drehring drehen.', 'As with the hose adapter: the hose is screwed in at the bottom and can turn with the swivel ring.')}</p>
<ThreadInfo hose={app.input.hoseDiameterInner} />

<p class="hint sum">
  {t(
    `Drei Fenster mit zusammen etwa ${Math.round(ratio * 100)} % des Schlauchquerschnitts. Nebenluft-Ring um 60° drehen: von ganz auf bis ganz zu, dazwischen stufenlos. Eine kleine Raste hält ihn bei „auf“ und „zu“; die Kerben am oberen Bund zeigen, wo die Fenster im Rohr sind. Ganz dicht ist er auch zu nicht, durch das Spiel am Nebenluft-Ring (${fmt(b.bleedGap, 2)} mm, in „Passung“) zieht immer etwas Luft.`,
    `Three windows with together about ${Math.round(ratio * 100)} % of the hose cross-section. Turn the bleed ring by 60°: from fully open to fully closed, stepless in between. A small detent holds it at "open" and "closed"; the notches on the top collar show where the windows in the tube are. Even closed it is not completely tight: some air always leaks through the clearance at the bleed ring (${fmt(b.bleedGap, 2)} mm, under "Fit").`,
  )}
</p>

{#if app.sizeWarnings.length || app.buildNotes.length}
  <ul class="issues">{#each [...app.sizeWarnings, ...app.buildNotes] as x}<li class="warn">{x}</li>{/each}</ul>
{/if}
{#if printNote}<p class="print-note {printNote.level}" role="status">{printNote.text}</p>{/if}

<ResetLink show={!isDefault} label={t('Größen auf Standard zurücksetzen', 'Reset sizes to default')} onclick={reset} />

<style>
  .dia-row { margin-top: 6px; }
  .sum { margin-top: 18px; }
  .issues { margin: 14px 0 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: 6px; font-size: 14px; }
  .issues li { padding: 8px 12px; border-radius: 4px; border-left: 4px solid var(--signal); background: var(--warn-bg); }
  .print-note { margin: 14px 0 0; padding: 8px 12px; border-radius: 4px; font-size: 14px; border-left: 4px solid var(--sky); background: var(--sky-l); }
  .print-note.warn { border-left-color: var(--signal); background: var(--warn-bg); }
  .link { align-self: flex-start; padding: 0; border: 0; background: none; color: var(--sky); font: inherit; font-weight: 600; cursor: pointer; }
  .link:hover { color: var(--red); }
  .print-note.error { border-left-color: var(--err); background: var(--err-bg); color: var(--err-fg); }
</style>
