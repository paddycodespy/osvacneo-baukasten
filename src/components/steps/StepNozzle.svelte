<script lang="ts">
  import { t } from '../../lib/i18n';
  /** Schritt 2 bei der Saugdüse: Düsenart, Anschluss, Maße, Spitze und Extras. Gebaut wird daraus eine Freiform-Kette. */
  import { setContext } from 'svelte';
  import { app, fmt } from '../../lib/app.svelte';
  import NumberField from '../NumberField.svelte';
  import Field from '../Field.svelte';
  import ResetLink from '../ResetLink.svelte';
  import { reveal } from '../../lib/reveal';
  import { DEFAULT_NOZZLE, NOZZLE_KINDS, nozzleLayout, nozzleFields, type NozzleIssue } from '../../lib/osvac/nozzle';
  import { NOZZLE } from '../../lib/osvac/freeform';

  let { printNote = null }: { printNote?: { text: string; level: 'ok' | 'warn' | 'error' } | null } = $props();

  const n = $derived(app.nozzle);
  const SIZES = [25, 32, 36, 40, 50];
  /** Umriss je Düsenart (Seitenansicht, Anschluss unten) */
  const ICONS: Record<string, string> = {
    round: 'M17 31 L17 24 L19 20 L19 4 L21 4 L21 20 L23 24 L23 31 Z',
    crevice: 'M15 31 L15 22 L17 16 L17 9 L23 3 L23 16 L25 22 L25 31 Z',
    bent: 'M15 31 L15 22 L17 16 L17 12 Q17 7 22 4 L26 2 L27 5 L23 8 Q22 9 22 12 L23 16 L25 22 L25 31 Z',
    wide: 'M15 31 L15 24 L4 8 L36 8 L25 24 L25 31 Z',
    upholstery: 'M15 31 L15 20 L6 14 L6 9 L34 9 L34 14 L25 20 L25 31 Z',
    free: 'M15 31 V20 Q15 12 23 10 L33 8 V14 L25 16 Q22 17 22 21 L25 25 V31 Z',
  };

  const issues = $derived(app.nozzleIssues);
  /** Meldungen aus der Prüfung des erzeugten Aufbaus (sollten nicht vorkommen) und aus der Berechnung */
  const more = $derived([...app.freeIssues.map((x) => ({ level: x.level, text: x.text })), ...app.buildNotes.map((text) => ({ level: 'warn' as const, text }))]);
  const flagged = $derived.by(() => {
    const m = new Map<string, 'error' | 'warn'>();
    for (const x of issues) for (const fx of x.fixes ?? []) for (const f of fx.fields) if (m.get(f) !== 'error') m.set(f, x.level);
    return m;
  });
  setContext('fieldFlag', (label: string) => flagged.get(label) ?? null);
  const apply = (fx: NonNullable<NozzleIssue['fixes']>[number]) => fx.set(app.nozzle);

  const lay = $derived(nozzleLayout(n));
  /** Beschriftung der Zahlenfelder, gleich wie in den Meldungen (Markierung) */
  const NF = $derived(nozzleFields());
  const isDefault = $derived(JSON.stringify(n) === JSON.stringify(DEFAULT_NOZZLE));
  function reset() {
    Object.assign(app.nozzle, structuredClone(DEFAULT_NOZZLE));
  }
  /** Vorhandenen eigenen Freiform-Aufbau nicht stillschweigend ersetzen */
  /** Rückfrage direkt beim geklickten Knopf zeigen (oben „Eigene Form“, unten der Link), sonst sieht man sie nicht */
  let confirmFree = $state<'' | 'top' | 'bottom'>('');
  function toFree(at: 'top' | 'bottom') {
    if (app.freeModified) confirmFree = at;
    else app.toFreeform();
  }
  /** Bürstennut braucht den dicken Rand: Schutzring mit anhaken */
  function setBrush(on: boolean) {
    n.brush = on;
    if (on) n.ring = true;
  }
</script>

<h2>{t('Düse', 'Nozzle')}</h2>
<p class="lead">{t('Wähle eine Düsenart und passe die Maße an. Gedruckt wird die Düse stehend, mit dem Anschluss unten.', 'Choose a nozzle type and adjust the sizes. The nozzle is printed standing, with the connection at the bottom.')}</p>

<div class="tpl-label">{t('Düsenart', 'Nozzle type')}</div>
<div class="tpl">
  <!-- Radiogruppe nur mit den Düsenarten; „Eigene Form“ ist ein Knopf (wechselt in die Freiform) -->
  <div class="tpl-group" role="radiogroup" aria-label={t('Düsenart', 'Nozzle type')}>
  {#each NOZZLE_KINDS as k}
    <button type="button" role="radio" class="tpl-btn" class:sel={n.kind === k.id} aria-checked={n.kind === k.id} onclick={() => app.setNozzleKind(k.id)}>
      <svg viewBox="0 0 40 40" aria-hidden="true"><path d={ICONS[k.id]} class="ic" /><rect x="13" y="31" width="14" height="6" rx="1.5" class="ic-m" /></svg>
      <span><strong>{k.title}</strong><small>{k.hint}</small></span>
    </button>
  {/each}
  </div>
  <button type="button" class="tpl-btn" onclick={() => toFree('top')} title={t('Übernimmt die Düse als Bausteine in die Freiform', 'Takes the nozzle into the freeform as blocks')}>
    <svg viewBox="0 0 40 40" aria-hidden="true"><path d={ICONS.free} class="ic" /><rect x="13" y="31" width="14" height="6" rx="1.5" class="ic-m" /></svg>
    <span><strong>{t('Eigene Form', 'Own shape')}</strong><small>{t('Weiter in der Freiform', 'Continue in freeform')}</small></span>
  </button>
</div>
{#if confirmFree === 'top'}{@render confirm()}{/if}

<h3 class="sub">{t('Anschluss', 'Connection')}</h3>
<div class="seg wide" role="radiogroup" aria-label={t('Anschluss der Düse', 'Nozzle connection')}>
  <button type="button" role="radio" aria-checked={n.a.type === 'male'} class:sel={n.a.type === 'male'} onclick={() => (n.a.type = 'male')}>{t('Stecker (M)', 'Plug (M)')}</button>
  <button type="button" role="radio" aria-checked={n.a.type === 'female'} class:sel={n.a.type === 'female'} onclick={() => (n.a.type = 'female')}>{t('Kupplung (F)', 'Coupling (F)')}</button>
</div>
<div class="dia-row">
  <div class="chips">{#each SIZES as v}<button type="button" class="chip" class:sel={n.a.d === v} onclick={() => (n.a.d = v)}>{v}</button>{/each}</div>
  <NumberField bind:value={n.a.d} min={15} max={60} step={0.1} label={t('Innendurchmesser des Anschlusses', 'Inner diameter of the connection')} />
</div>
<p class="hint">
  {n.a.type === 'male'
    ? t('Die Düse wird mit dem Stecker in den Saugschlauch oder ein Rohr mit Kupplung gesteckt.', 'The nozzle is plugged into the suction hose or a pipe with a coupling.')
    : t('Mit Kupplung steckt die Düse auf einem Stecker. Beim Drucken steht sie dann auf der Öffnung der Kupplung und braucht dort Stützen.', 'With a coupling, the nozzle goes onto a plug. When printing, it then stands on the coupling opening and needs supports there.')}
</p>

<h3 class="sub">{t('Maße', 'Sizes')}</h3>
<div class="grid2">
  <Field label={t('Länge', 'Length')} help={t('Vom Anschluss bis zur Spitze (an der längsten Stelle), ohne Stecker bzw. Kupplung.', 'From the connection to the tip (at the longest point), without plug or coupling.')}>
    <NumberField bind:value={n.length} min={20} max={300} step={5} label={NF.length} />
  </Field>
  <Field label={t('Biegung', 'Bend')} help={t('Knick kurz vor der Spitze, für Ecken und schwer erreichbare Stellen. 0° ist gerade. Bis 45° druckt die Düse ohne Stützen. Flache Düsen biegen sich über die schmale Seite.', 'Kink just before the tip, for corners and hard-to-reach spots. 0° is straight. Up to 45° the nozzle prints without supports. Flat nozzles bend over the narrow side.')}>
    <NumberField bind:value={n.bend} min={0} max={45} step={5} unit="°" label={NF.bend} />
  </Field>
  {#if n.kind === 'round'}
    <Field label={t('Ø Öffnung', 'Opening Ø')} help={t('Innendurchmesser an der Spitze.', 'Inner diameter at the tip.')}>
      <NumberField bind:value={n.d} min={6} max={60} step={1} label={NF.d} />
    </Field>
  {:else}
    <Field label={t('Öffnung breit', 'Opening width')} help={t('Lichte Weite an der Spitze, die lange Seite.', 'Clear width at the tip, the long side.')}>
      <NumberField bind:value={n.w} min={6} max={150} step={1} label={NF.w} />
    </Field>
    <Field label={t('Öffnung hoch', 'Opening height')} help={t('Lichte Weite an der Spitze, die kurze Seite.', 'Clear width at the tip, the short side.')}>
      <NumberField bind:value={n.h} min={4} max={60} step={0.5} label={NF.h} />
    </Field>
  {/if}
</div>

<h3 class="sub">{t('Spitze', 'Tip')}</h3>
<div class="grid2">
  <Field label={t('Schräge', 'Slope')} help={t(`Wie schräg die Spitze abgeschnitten ist. 0° ist gerade, 30 bis 45° sind üblich für Fugendüsen. Höchstens ${NOZZLE.maxAngle}°.`, `How steeply the tip is cut. 0° is straight; 30 to 45° is usual for crevice nozzles. At most ${NOZZLE.maxAngle}°.`)}>
    <NumberField bind:value={n.tip} min={0} max={NOZZLE.maxAngle} step={5} unit="°" label={NF.tip} />
  </Field>
  <Field label={t('Wandstärke', 'Wall thickness')} help={t('2 mm sind stabil genug. Mit 3 Wänden im Slicer ist die Wand dann durchgehend massiv.', '2 mm is sturdy enough. With 3 walls in the slicer the wall is then solid throughout.')}>
    <NumberField bind:value={n.wall} min={1.6} max={4} step={0.1} label={NF.wall} />
  </Field>
</div>

<div class="extras">
  <div class="x-item">
    <label class="inline-check"><input type="checkbox" checked={n.ring} disabled={n.brush} onchange={(e) => (n.ring = e.currentTarget.checked)} /> {t('Schutzring an der Spitze', 'Protective rim at the tip')}</label>
    <p class="hint">{t(`Dickerer Rand (${fmt(NOZZLE.ringE)} mm mehr) an der Spitze. Schont Möbel und bricht nicht so leicht ab.`, `Thicker rim (${fmt(NOZZLE.ringE)} mm more) at the tip. Protects furniture and doesn't break off as easily.`)}</p>
  </div>
  <div class="x-item">
    <label class="inline-check"><input type="checkbox" checked={n.brush} onchange={(e) => setBrush(e.currentTarget.checked)} /> {t('Nut für eine Bürstenleiste', 'Groove for a brush strip')}</label>
    <p class="hint">{t(`Rille rundum im Rand der Spitze (${fmt(NOZZLE.brushW)} mm breit, ${fmt(NOZZLE.brushDepth)} mm tief) zum Einkleben einer Streifenbürste. Der Rand wird dafür dicker.`, `Groove all round the rim of the tip (${fmt(NOZZLE.brushW)} mm wide, ${fmt(NOZZLE.brushDepth)} mm deep) for gluing in a strip brush. The rim becomes thicker for this.`)}</p>
  </div>
</div>

{#if issues.length || more.length}
  <ul class="issues">
    {#each issues as x}
      <li class={x.level}>
        {x.text}
        {#if x.fixes?.length}<span class="fixes">{#each x.fixes as fx}<button type="button" class="fix" onclick={() => apply(fx)}>{fx.label}</button>{/each}</span>{/if}
      </li>
    {/each}
    {#each more as x}<li class={x.level}>{x.text}</li>{/each}
  </ul>
{/if}

<p class="hint sum">
  {lay.trans ? t(`Übergang ${fmt(lay.trans)} mm, `, `Transition ${fmt(lay.trans)} mm, `) : ''}{n.bend > 0 ? t(`Bogen ${fmt(n.bend)}° mit Radius ${fmt(lay.radius)} mm, `, `bend ${fmt(n.bend)}° with radius ${fmt(lay.radius)} mm, `) : ''}{t(`gerades Stück bis zur Spitze ${fmt(lay.s2)} mm.`, `straight section to the tip ${fmt(lay.s2)} mm.`)}
</p>
{#if printNote}<p class="print-note {printNote.level}" role="status">{printNote.text}</p>{/if}

<p class="to-free">
  <button type="button" class="link" onclick={() => toFree('bottom')}>{t('In der Freiform weiterbauen ›', 'Continue building in freeform ›')}</button>
  <span class="hint">{t('Übernimmt die Düse als Bausteine (Übergang, Gerade, Bogen, Spitze), z. B. für einen Versatz oder eine eigene Form. Das Formular hier bleibt, wie es ist.', 'Takes the nozzle over as blocks (transition, straight, bend, tip), e.g. for an offset or your own shape. The form here stays as it is.')}</span>
</p>
{#if confirmFree === 'bottom'}{@render confirm()}{/if}

{#snippet confirm()}
  <div class="confirm" role="alertdialog" aria-label={t('Freiform ersetzen?', 'Replace freeform?')} use:reveal>
    <p>{t('In der Freiform liegt schon ein eigener Aufbau. Er wird durch die Düse ersetzt.', 'There is already a custom layout in the freeform. It will be replaced by the nozzle.')}</p>
    <div class="confirm-btns">
      <button type="button" class="ghost sm" onclick={() => (confirmFree = '')}>{t('Abbrechen', 'Cancel')}</button>
      <button type="button" class="next sm" onclick={() => ((confirmFree = ''), app.toFreeform())}>{t('Ersetzen und weiterbauen', 'Replace and continue')}</button>
    </div>
  </div>
{/snippet}

<ResetLink show={!isDefault} label={t('Düse auf Standard zurücksetzen', 'Reset nozzle to default')} onclick={reset} />

<style>
  .tpl-group { display: contents; }
  .tpl-label { font-weight: 600; font-size: 14px; margin: 0 0 8px; }
  .tpl { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; margin: 0 0 8px; }
  .tpl-btn { display: flex; align-items: center; gap: 10px; text-align: left; padding: 8px 12px; border: 1px solid var(--line); border-radius: 10px; background: var(--card); cursor: pointer; font: inherit; color: inherit; }
  .tpl-btn svg { width: 34px; height: 34px; flex: none; }
  .tpl-btn span { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
  .tpl-btn strong { font-weight: 600; font-size: 14px; }
  .tpl-btn small { font-size: 12.5px; color: var(--slate-2); }
  .tpl-btn.sel { border-color: var(--sky); background: var(--sky-l); }
  .tpl-btn:not(.sel):hover { border-color: var(--sky); }
  .ic { fill: var(--red-l); stroke: var(--red); stroke-width: 1.6; stroke-linejoin: round; }
  .ic-m { fill: var(--soft); stroke: var(--grey); stroke-width: 1.2; }
  .dia-row { margin-top: 10px; }
  .extras { display: flex; flex-direction: column; gap: 12px; margin: 16px 0 0; }
  .x-item :global(.inline-check) { margin: 0; }
  .x-item :global(.inline-check input) { margin: 0; flex: none; }
  .x-item > .hint { margin: 2px 0 0 28px; }
  .issues { margin: 14px 0 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: 6px; font-size: 14px; }
  .issues li { padding: 8px 12px; border-radius: 4px; border-left: 4px solid var(--signal); background: var(--warn-bg); }
  .issues li.error { border-left-color: var(--err); background: var(--err-bg); color: var(--err-fg); }
  .sum { margin-top: 16px; }
  .print-note { margin: 10px 0 0; padding: 8px 12px; border-radius: 4px; font-size: 14px; border-left: 4px solid var(--sky); background: var(--sky-l); }
  .print-note.warn { border-left-color: var(--signal); background: var(--warn-bg); }
  .print-note.error { border-left-color: var(--err); background: var(--err-bg); color: var(--err-fg); }
  .to-free { margin: 20px 0 8px; display: flex; flex-direction: column; gap: 2px; }
  .to-free .hint { margin: 0; }
  .link { align-self: flex-start; padding: 0; border: 0; background: none; color: var(--sky); font: inherit; font-weight: 600; cursor: pointer; }
  .link:hover { color: var(--red); }
  .confirm { margin: 10px 0 0; }
</style>
