<script lang="ts">
  /** Schritt 3: Passung (Spiel, Materialstärke, Extras) */
  import { app, fmt, START_INPUT } from '../../lib/app.svelte';
  import { BLEED } from '../../lib/osvac/bleed';
  import { swivelPrintFlankGap, SWIVEL_PRINT } from '../../lib/osvac/hose';
  import HelpToggle from '../HelpToggle.svelte';
  import HelpText from '../HelpText.svelte';
  import ResetLink from '../ResetLink.svelte';
</script>

<h2>Passung</h2>
<p class="lead">Die Standardwerte passen meistens. Ändern lohnt sich erst, wenn ein Testdruck nicht gut sitzt.</p>

{#if app.kind.holder && !app.holderDock}
<p class="hint">Beim {app.holder.type === 'quiver' ? 'Düsenköcher' : 'Schlauchhaken'} gibt es keine Passung einzustellen. Weiter zum Download.</p>
{:else if app.kind.magnet}
{#if app.magnet.adapter}
<fieldset class="opt">
  <legend class="field-label">Spiel am Stutzen <HelpToggle id="magnetGap" /></legend>
  <div class="slider">
    <input type="range" min="0.1" max="1" step="0.05" bind:value={app.magnet.pipeGap} aria-describedby="mpipe-hint" />
    <output>{fmt(app.magnet.pipeGap, 2)} mm</output>
  </div>
  <HelpText id="magnetGap" />
  <p class="hint" id="mpipe-hint">Je Seite. Geht der Adapter schwer auf den Stutzen: größer. Standard: 0,3 mm.</p>
</fieldset>
{/if}
{#if app.magnet.coupling}
<fieldset class="opt">
  <legend class="field-label">Spiel am Zentrierbund <HelpToggle id="magnetFit" /></legend>
  <div class="slider">
    <input type="range" min="0.2" max="0.6" step="0.05" bind:value={app.magnet.fitGap} aria-describedby="mfit-hint" />
    <output>{fmt(app.magnet.fitGap, 2)} mm</output>
  </div>
  <HelpText id="magnetFit" />
  <p class="hint" id="mfit-hint">Je Seite, wirkt an der Tasche der Kupplung. Geht die Kupplung schwer auf: größer. Wackelt sie: kleiner. Standard: 0,3 mm.</p>
</fieldset>
{/if}
{#if app.magnet.coupling && app.magnetPlate && app.kind.magnetOsvac}
<fieldset class="opt">
  <legend class="field-label">Spiel zwischen Stecker und Kupplung</legend>
  <div class="slider">
    <input type="range" min="0.1" max="0.5" step="0.05" bind:value={app.input.maleFemaleGapSize} aria-describedby="mgap-hint" />
    <output>{fmt(app.input.maleFemaleGapSize, 2)} mm</output>
  </div>
  <p class="hint" id="mgap-hint">Wie bei allen Teilen von osVAC neo; gilt für die Anschlüsse und die Verschlusskappen. Standard: {fmt(START_INPUT.maleFemaleGapSize, 2)} mm.</p>
</fieldset>
{:else if app.magnet.coupling && app.magnetPlate}
<fieldset class="opt">
  <legend class="field-label">Spiel am Drehring</legend>
  <div class="slider">
    <input type="range" min="0.2" max={SWIVEL_PRINT.gapMax} step="0.05" bind:value={app.input.slipRingGapSize} aria-describedby="mswivel-hint" />
    <output>{fmt(app.input.slipRingGapSize, 2)} mm</output>
  </div>
  <p class="hint" id="mswivel-hint">Druckoptimierter Drehring wie bei den Schlauchadaptern: an den Dichtflächen dieses Spiel, an den Schrägen {fmt(swivelPrintFlankGap(app.input.slipRingGapSize), 2)} mm. Dreht er schwer: größer. Wackelt er stark: kleiner. Standard: {fmt(START_INPUT.slipRingGapSize, 2)} mm.</p>
</fieldset>
{/if}
{:else if app.kind.gate}
<fieldset class="opt">
  <legend class="field-label">Spiel am Rohr <HelpToggle id="pipeGap" /></legend>
  <div class="slider">
    <input type="range" min="0.1" max="1" step="0.05" bind:value={app.gate.pipeGap} aria-describedby="pipe-hint" />
    <output>{fmt(app.gate.pipeGap, 2)} mm</output>
  </div>
  <HelpText id="pipeGap" />
  <p class="hint" id="pipe-hint">Geht das Rohr schwer hinein: größer. Sitzt es zu locker: kleiner. Standard: 0,4 mm.</p>
</fieldset>
<fieldset class="opt">
  <legend class="field-label">Spiel der Platte <HelpToggle id="plateGap" /></legend>
  <div class="slider">
    <input type="range" min="0.2" max="0.5" step="0.1" bind:value={app.gate.plateGap} aria-describedby="plate-hint" />
    <output>{fmt(app.gate.plateGap, 2)} mm</output>
  </div>
  <HelpText id="plateGap" />
  <p class="hint" id="plate-hint">Geht die Platte zu schwer: größer. Zieht der Schieber Falschluft: kleiner. Standard: 0,3 mm.</p>
</fieldset>
{:else}
<fieldset class="opt">
  <legend class="field-label">Spiel zwischen Stecker und Kupplung <HelpToggle id="gap" /></legend>
  <div class="slider">
    <input type="range" min="0.1" max="0.5" step="0.05" bind:value={app.input.maleFemaleGapSize} aria-describedby="gap-hint" />
    <output>{fmt(app.input.maleFemaleGapSize, 2)} mm</output>
  </div>
  <HelpText id="gap" />
  <p class="hint" id="gap-hint">Sitzt der Stecker zu stramm: größer. Wackelt er: kleiner. Standard: 0,2 mm.</p>
</fieldset>

{#if app.hasSwivel}
  <fieldset class="opt">
    <legend class="field-label">Drehring <HelpToggle id="swivelStyle" /></legend>
    <div class="seg" role="radiogroup" aria-label="Bauart des Drehrings">
      {#each [['original', 'Wie Original'], ['print', 'Druckoptimiert']] as const as [v, label]}
        <button role="radio" aria-checked={app.swivelStyle === v} class:sel={app.swivelStyle === v} onclick={() => (app.swivelStyle = v)}>{label}</button>
      {/each}
    </div>
    <HelpText id="swivelStyle" />
    <p class="hint">{app.swivelStyle === 'print' ? 'Eigene Form: dreht sich direkt nach dem Druck, auch mit PETG.' : 'Form wie bei osVAC neo. Mit PETG sitzt der Ring nach dem Druck oft fest; dann hilft die Drehring-Lösehilfe oder die druckoptimierte Form.'}</p>
  </fieldset>
{/if}

{#if app.hasSwivel}
  <fieldset class="opt">
    <legend class="field-label">Spiel am Drehring <HelpToggle id="swivel" /></legend>
    <div class="slider">
      <input type="range" min="0.2" max={app.swivelMax} step="0.05" bind:value={app.input.slipRingGapSize} aria-describedby="swivel-hint" />
      <output>{fmt(app.input.slipRingGapSize, 2)} mm</output>
    </div>
    <HelpText id="swivel" />
    <p class="hint" id="swivel-hint">{#if app.swivelPrint}Standard: {fmt(app.swivelDefault, 2)} mm an den Dichtflächen, an den Schrägen {fmt(swivelPrintFlankGap(app.input.slipRingGapSize), 2)} mm. Dreht er schwer: größer. Wackelt er stark: kleiner.{:else}Standard: {fmt(app.swivelDefault, 2)} mm{app.swivelDefault !== 0.3 ? ' (das Original nutzt 0,3 mm)' : ' wie im Original'}. Sitzt er nach dem Druck fest: mit der Drehring-Lösehilfe lösen. Wackelt er stark: kleiner.{/if}</p>
  </fieldset>
{/if}

<fieldset class="opt">
  <legend>Materialstärke</legend>
  <div class="seg" role="radiogroup">
    {#each [7, 9] as v}
      <button role="radio" aria-checked={app.input.generalMaterialWidth === v} class:sel={app.input.generalMaterialWidth === v} onclick={() => (app.input.generalMaterialWidth = v)}>{v} mm</button>
    {/each}
  </div>
  <p class="hint">{app.kind.helper ? 'Bei der Lösehilfe ändert das nur die Größe des Blocks (9 mm: 4 mm breiter, wie die Kupplung).' : '9 mm macht die Kupplung stabiler. Sie wird dann außen 4 mm dicker.'}</p>
</fieldset>

{#if app.hasBleed}
  <fieldset class="opt">
    <legend class="field-label">Spiel am Nebenluft-Ring <HelpToggle id="bleedGap" /></legend>
    <div class="slider">
      <input type="range" min={BLEED.gapMin} max={BLEED.gapMax} step="0.05" value={app.bleedGap} oninput={(e) => (app.bleedGap = Number(e.currentTarget.value))} aria-label="Spiel am Nebenluft-Ring" aria-describedby="bleed-hint" />
      <output>{fmt(app.bleedGap, 2)} mm</output>
    </div>
    <HelpText id="bleedGap" />
    <p class="hint" id="bleed-hint">Klebt der Ring fest oder dreht schwer: größer. Wackelt er oder zieht zu viel Luft: kleiner. Standard: {fmt(BLEED.gap, 2)} mm.</p>
  </fieldset>
{/if}

{#if app.freeHasGate}
  <fieldset class="opt">
    <legend class="field-label">Spiel der Schieberplatte <HelpToggle id="plateGap" /></legend>
    <div class="slider">
      <input type="range" min="0.2" max="0.5" step="0.1" value={app.free.gateGap ?? 0.3} oninput={(e) => (app.free.gateGap = Number(e.currentTarget.value))} aria-describedby="fplate-hint" />
      <output>{fmt(app.free.gateGap ?? 0.3, 2)} mm</output>
    </div>
    <HelpText id="plateGap" />
    <p class="hint" id="fplate-hint">Geht die Platte zu schwer: größer. Zieht der Schieber Falschluft: kleiner. Standard: 0,3 mm.</p>
  </fieldset>
{/if}

<!-- Beschriftung ist immer dabei; ohne Stecker gibt es hier nichts zu wählen, dann auch keine Überschrift -->
{#if app.hasSupport}
  <fieldset class="opt checks">
    <legend>Extras</legend>
    <label><input type="checkbox" bind:checked={app.supports} /> Druckhilfe unter dem Stecker (wird nach dem Druck abgebrochen)</label>
  </fieldset>
{/if}
{/if}
<ResetLink show={!app.fitDefault} label="Passung auf Standard zurücksetzen" onclick={() => app.resetFit()} />
