<script lang="ts">
  import { t } from '../../lib/i18n';
  /** Schritt 3: Passung (Spiel, Materialstärke, Extras) */
  import { app, fmt, START_INPUT } from '../../lib/app.svelte';
  import { BLEED } from '../../lib/osvac/bleed';
  import { swivelPrintFlankGap, SWIVEL_PRINT } from '../../lib/osvac/hose';
  import { SWEEP_LIMITS } from '../../lib/osvac/sweep';
  import { TRUNK_LIMITS } from '../../lib/osvac/trunk';
  import HelpToggle from '../HelpToggle.svelte';
  import HelpText from '../HelpText.svelte';
  import ResetLink from '../ResetLink.svelte';
</script>

<h2>{t('Passung', 'Fit')}</h2>
<p class="lead">{t('Die Standardwerte passen meistens. Ändern lohnt sich erst, wenn ein Testdruck nicht gut sitzt.', 'The defaults usually fit. Only change them if a test print doesn\'t sit well.')}</p>

{#if app.kind.holder && !app.holderDock}
<p class="hint">{t(`Beim ${app.holder.type === 'quiver' ? 'Düsenköcher' : app.holder.type === 'clip' ? 'Kabelclip' : 'Schlauchhaken'} gibt es keine Passung einzustellen. Weiter zum Download.`, `The ${app.holder.type === 'quiver' ? 'nozzle quiver' : app.holder.type === 'clip' ? 'cable clip' : 'hose hook'} has no fit to set. Continue to the download.`)}</p>
{:else if app.kind.magnet}
{#if app.magnet.adapter}
<fieldset class="opt">
  <legend class="field-label"><HelpToggle id="magnetGap" text={t('Spiel am Stutzen', 'Clearance at the port')} /></legend>
  <div class="slider">
    <input type="range" min="0.1" max="1" step="0.05" bind:value={app.magnet.pipeGap} aria-describedby="mpipe-hint" />
    <output>{fmt(app.magnet.pipeGap, 2)} mm</output>
  </div>
  <HelpText id="magnetGap" />
  <p class="hint" id="mpipe-hint">{t('Je Seite. Geht der Adapter schwer auf den Stutzen: größer. Standard: 0,3 mm.', 'Per side. If the adapter is hard to push onto the port: larger. Default: 0.3 mm.')}</p>
</fieldset>
{/if}
{#if app.magnet.coupling}
<fieldset class="opt">
  <legend class="field-label"><HelpToggle id="magnetFit" text={t('Spiel am Zentrierbund', 'Clearance at the centring collar')} /></legend>
  <div class="slider">
    <input type="range" min="0.2" max="0.6" step="0.05" bind:value={app.magnet.fitGap} aria-describedby="mfit-hint" />
    <output>{fmt(app.magnet.fitGap, 2)} mm</output>
  </div>
  <HelpText id="magnetFit" />
  <p class="hint" id="mfit-hint">{t('Je Seite, wirkt an der Tasche der Kupplung. Geht die Kupplung schwer auf: größer. Wackelt sie: kleiner. Standard: 0,3 mm.', 'Per side, applies to the pocket of the coupling. If the coupling is hard to fit: larger. If it wobbles: smaller. Default: 0.3 mm.')}</p>
</fieldset>
{/if}
{#if app.magnet.coupling && app.magnetPlate && app.kind.magnetOsvac}
<fieldset class="opt">
  <legend class="field-label">{t('Spiel zwischen Stecker und Kupplung', 'Clearance between plug and coupling')}</legend>
  <div class="slider">
    <input type="range" min="0.1" max="0.5" step="0.05" bind:value={app.input.maleFemaleGapSize} aria-describedby="mgap-hint" />
    <output>{fmt(app.input.maleFemaleGapSize, 2)} mm</output>
  </div>
  <p class="hint" id="mgap-hint">{t(`Wie bei allen Teilen von osVAC neo; gilt für die Anschlüsse und die Verschlusskappen. Standard: ${fmt(START_INPUT.maleFemaleGapSize, 2)} mm.`, `As with all osVAC neo parts; applies to the connections and the caps. Default: ${fmt(START_INPUT.maleFemaleGapSize, 2)} mm.`)}</p>
</fieldset>
{:else if app.magnet.coupling && app.magnetPlate}
<fieldset class="opt">
  <legend class="field-label">{t('Spiel am Drehring', 'Clearance at the swivel ring')}</legend>
  <div class="slider">
    <input type="range" min="0.2" max={SWIVEL_PRINT.gapMax} step="0.05" bind:value={app.input.slipRingGapSize} aria-describedby="mswivel-hint" />
    <output>{fmt(app.input.slipRingGapSize, 2)} mm</output>
  </div>
  <p class="hint" id="mswivel-hint">{t(`Druckoptimierter Drehring wie bei den Schlauchadaptern: an den Dichtflächen dieses Spiel, an den Schrägen ${fmt(swivelPrintFlankGap(app.input.slipRingGapSize), 2)} mm. Dreht er schwer: größer. Wackelt er stark: kleiner. Standard: ${fmt(START_INPUT.slipRingGapSize, 2)} mm.`, `Print-optimised swivel ring as on the hose adapters: this clearance at the sealing faces, ${fmt(swivelPrintFlankGap(app.input.slipRingGapSize), 2)} mm at the slopes. If it turns stiffly: larger. If it wobbles a lot: smaller. Default: ${fmt(START_INPUT.slipRingGapSize, 2)} mm.`)}</p>
</fieldset>
{/if}
{:else if app.kind.sweep}
{#if app.sweep.grid === 'only'}
<p class="hint">{t('Beim Gitter gibt es keine Passung einzustellen. Weiter zum Download.', 'The grille has no fit to set. Continue to the download.')}</p>
{:else}
<fieldset class="opt">
  <legend class="field-label"><HelpToggle id="pipeGap" text={t('Spiel am Rohr', 'Clearance at the pipe')} /></legend>
  <div class="slider">
    <input type="range" min={SWEEP_LIMITS.pipeGap[0]} max={SWEEP_LIMITS.pipeGap[1]} step="0.05" bind:value={app.sweep.pipeGap} aria-describedby="sweep-hint" />
    <output>{fmt(app.sweep.pipeGap, 2)} mm</output>
  </div>
  <HelpText id="pipeGap" />
  <p class="hint" id="sweep-hint">{t('Geht das Rohr auch ohne Dichtschnur schwer hinein: größer. Dicht wird die Muffe durch die Moosgummi-Rundschnur Ø4 mm in der Nut, nicht durch ein enges Spiel. Standard: 0,4 mm.', 'If the pipe is hard to push in even without the sealing cord: larger. The socket is sealed by the Ø4 mm foam rubber cord in the groove, not by a tight clearance. Default: 0.4 mm.')}</p>
</fieldset>
{/if}
{:else if app.kind.gate}
<fieldset class="opt">
  <legend class="field-label"><HelpToggle id="pipeGap" text={t('Spiel am Rohr', 'Clearance at the pipe')} /></legend>
  <div class="slider">
    <input type="range" min="0.1" max="1" step="0.05" bind:value={app.gate.pipeGap} aria-describedby="pipe-hint" />
    <output>{fmt(app.gate.pipeGap, 2)} mm</output>
  </div>
  <HelpText id="pipeGap" />
  <p class="hint" id="pipe-hint">{t('Geht das Rohr schwer hinein: größer. Sitzt es zu locker: kleiner. Standard: 0,4 mm.', 'If the pipe is hard to push in: larger. If it is too loose: smaller. Default: 0.4 mm.')}</p>
</fieldset>
{#if app.gateFlap}
<p class="hint">{t('Bei der Klappe sind Lager, Welle und Klappe auf die üblichen Toleranzen ausgelegt; hier gibt es nur das Spiel am Rohr.', 'For the flap, the bearings, shaft and flap are designed for the usual tolerances; there is only the clearance at the pipe here.')}</p>
{:else}
<fieldset class="opt">
  <legend class="field-label"><HelpToggle id="plateGap" text={t('Spiel der Platte', 'Clearance of the plate')} /></legend>
  <div class="slider">
    <input type="range" min="0.2" max="0.5" step="0.1" bind:value={app.gate.plateGap} aria-describedby="plate-hint" />
    <output>{fmt(app.gate.plateGap, 2)} mm</output>
  </div>
  <HelpText id="plateGap" />
  <p class="hint" id="plate-hint">{t('Geht die Platte zu schwer: größer. Zieht der Schieber Falschluft: kleiner. Standard: 0,3 mm.', 'If the plate moves too stiffly: larger. If the gate leaks air: smaller. Default: 0.3 mm.')}</p>
</fieldset>
{/if}
{:else}
{#if app.kind.trunk}
<fieldset class="opt">
  <legend class="field-label">{t('Klemmung der Kugelgelenke', 'Grip of the ball joints')}</legend>
  <div class="slider">
    <input type="range" min={TRUNK_LIMITS.grip[0]} max={TRUNK_LIMITS.grip[1]} step="0.05" bind:value={app.trunk.grip} aria-describedby="grip-hint" />
    <output>{fmt(app.trunk.grip, 2)} mm</output>
  </div>
  <p class="hint" id="grip-hint">{t('Hält der Rüssel seine Stellung nicht: größer. Lassen sich die Glieder kaum zusammendrücken oder nur schwer bewegen: kleiner, auch unter 0 (dann mit Luft). Standard: 0,05 mm, im Testdruck eher stramm. Am besten zuerst das Probestück mit zwei Gliedern drucken (im Download).', 'If the arm doesn\'t hold its position: larger. If the links can hardly be pushed together or are hard to move: smaller, even below 0 (then with play). Default: 0.05 mm, rather tight in the test print. Best to print the test piece with two links first (in the download step).')}</p>
</fieldset>
{/if}
{#if !app.kind.link}
<fieldset class="opt">
  <legend class="field-label"><HelpToggle id="gap" text={t('Spiel zwischen Stecker und Kupplung', 'Clearance between plug and coupling')} /></legend>
  <div class="slider">
    <input type="range" min="0.1" max="0.5" step="0.05" bind:value={app.input.maleFemaleGapSize} aria-describedby="gap-hint" />
    <output>{fmt(app.input.maleFemaleGapSize, 2)} mm</output>
  </div>
  <HelpText id="gap" />
  <p class="hint" id="gap-hint">{t('Sitzt der Stecker zu stramm: größer. Wackelt er: kleiner. Standard: 0,2 mm.', 'If the plug is too tight: larger. If it wobbles: smaller. Default: 0.2 mm.')}</p>
</fieldset>
{/if}

{#if app.turns}
  <fieldset class="opt">
    <legend class="field-label"><HelpToggle id="swivelStyle" text={t('Drehring', 'Swivel ring')} /></legend>
    <div class="seg wide tight" role="radiogroup" aria-label={t('Bauart des Drehrings', 'Swivel ring design')}>
      {#each [['original', t('Wie Original', 'As original')], ['print', t('Druckoptimiert', 'Print-optimised')]] as const as [v, label]}
        <button role="radio" aria-checked={app.swivelStyle === v} class:sel={app.swivelStyle === v} onclick={() => (app.swivelStyle = v)}>{label}</button>
      {/each}
    </div>
    <HelpText id="swivelStyle" />
    <p class="hint">{t(`${app.swivelStyle === 'print' ? 'Eigene Form: dreht sich direkt nach dem Druck, auch mit PETG.' : 'Form wie bei osVAC neo. Mit PETG sitzt der Ring nach dem Druck oft fest; dann hilft die Drehring-Lösehilfe oder die druckoptimierte Form.'}`, `${app.swivelStyle === 'print' ? 'Own shape: turns right after printing, even with PETG.' : 'Shape as in osVAC neo. With PETG the ring often sticks after printing; then the swivel release tool or the print-optimised shape helps.'}`)}</p>
  </fieldset>
{/if}

{#if app.turns}
  <fieldset class="opt">
    <legend class="field-label"><HelpToggle id="swivel" text={t('Spiel am Drehring', 'Clearance at the swivel ring')} /></legend>
    <div class="slider">
      <input type="range" min="0.2" max={app.swivelMax} step="0.05" bind:value={app.input.slipRingGapSize} aria-describedby="swivel-hint" />
      <output>{fmt(app.input.slipRingGapSize, 2)} mm</output>
    </div>
    <HelpText id="swivel" />
    <p class="hint" id="swivel-hint">{#if app.swivelPrint}{t(`Standard: ${fmt(app.swivelDefault, 2)} mm an den Dichtflächen, an den Schrägen ${fmt(swivelPrintFlankGap(app.input.slipRingGapSize), 2)} mm. Dreht er schwer: größer. Wackelt er stark: kleiner.`, `Default: ${fmt(app.swivelDefault, 2)} mm at the sealing faces, ${fmt(swivelPrintFlankGap(app.input.slipRingGapSize), 2)} mm at the slopes. If it turns stiffly: larger. If it wobbles a lot: smaller.`)}{:else}{t(`Standard: ${fmt(app.swivelDefault, 2)} mm${app.swivelDefault !== 0.3 ? ' (das Original nutzt 0,3 mm)' : ' wie im Original'}. Sitzt er nach dem Druck fest: mit der Drehring-Lösehilfe lösen. Wackelt er stark: kleiner.`, `Default: ${fmt(app.swivelDefault, 2)} mm${app.swivelDefault !== 0.3 ? ' (the original uses 0.3 mm)' : ' as in the original'}. If it sticks after printing: free it with the swivel release tool. If it wobbles a lot: smaller.`)}{/if}</p>
  </fieldset>
{/if}

<fieldset class="opt">
  <legend>{t('Materialstärke', 'Wall thickness')}</legend>
  <div class="seg wide tight" role="radiogroup">
    {#each [7, 9] as v}
      <button role="radio" aria-checked={app.input.generalMaterialWidth === v} class:sel={app.input.generalMaterialWidth === v} onclick={() => (app.input.generalMaterialWidth = v)}>{v} mm</button>
    {/each}
  </div>
  <p class="hint">{app.kind.link ? t('9 mm macht die Wand am Gewinde dicker und den Verbinder steifer. Außen wird er 4 mm dicker.', '9 mm makes the wall at the thread thicker and the connector stiffer. It becomes 4 mm thicker outside.') : t(`${app.kind.helper ? 'Bei der Lösehilfe ändert das nur die Größe des Blocks (9 mm: 4 mm breiter, wie die Kupplung).' : '9 mm macht die Kupplung stabiler. Sie wird dann außen 4 mm dicker.'}`, `${app.kind.helper ? 'For the release tool this only changes the size of the block (9 mm: 4 mm wider, like the coupling).' : '9 mm makes the coupling sturdier. It then becomes 4 mm thicker outside.'}`)}</p>
</fieldset>

{#if app.hasBleed}
  <fieldset class="opt">
    <legend class="field-label"><HelpToggle id="bleedGap" text={t('Spiel am Nebenluft-Ring', 'Clearance at the bleed ring')} /></legend>
    <div class="slider">
      <input type="range" min={BLEED.gapMin} max={BLEED.gapMax} step="0.05" value={app.bleedGap} oninput={(e) => (app.bleedGap = Number(e.currentTarget.value))} aria-label={t('Spiel am Nebenluft-Ring', 'Clearance at the bleed ring')} aria-describedby="bleed-hint" />
      <output>{fmt(app.bleedGap, 2)} mm</output>
    </div>
    <HelpText id="bleedGap" />
    <p class="hint" id="bleed-hint">{t(`Klebt der Ring fest oder dreht schwer: größer. Wackelt er oder zieht zu viel Luft: kleiner. Standard: ${fmt(BLEED.gap, 2)} mm.`, `If the ring sticks or turns stiffly: larger. If it wobbles or draws too much air: smaller. Default: ${fmt(BLEED.gap, 2)} mm.`)}</p>
  </fieldset>
{/if}

{#if app.freeHasGate}
  <fieldset class="opt">
    <legend class="field-label"><HelpToggle id="plateGap" text={t('Spiel der Schieberplatte', 'Clearance of the gate plate')} /></legend>
    <div class="slider">
      <input type="range" min="0.2" max="0.5" step="0.1" value={app.free.gateGap ?? 0.3} oninput={(e) => (app.free.gateGap = Number(e.currentTarget.value))} aria-describedby="fplate-hint" />
      <output>{fmt(app.free.gateGap ?? 0.3, 2)} mm</output>
    </div>
    <HelpText id="plateGap" />
    <p class="hint" id="fplate-hint">{t('Geht die Platte zu schwer: größer. Zieht der Schieber Falschluft: kleiner. Standard: 0,3 mm.', 'If the plate moves too stiffly: larger. If the gate leaks air: smaller. Default: 0.3 mm.')}</p>
  </fieldset>
{/if}

<!-- Beschriftung ist immer dabei; ohne Stecker gibt es hier nichts zu wählen, dann auch keine Überschrift -->
{#if app.hasSupport}
  <fieldset class="opt checks">
    <legend>{t('Extras', 'Extras')}</legend>
    <label><input type="checkbox" bind:checked={app.supports} /> {t('Druckhilfe unter dem Stecker (wird nach dem Druck abgebrochen)', 'Print aid under the plug (broken off after printing)')}</label>
  </fieldset>
{/if}
{/if}
<ResetLink show={!app.fitDefault} label={t('Passung auf Standard zurücksetzen', 'Reset fit to default')} onclick={() => app.resetFit()} />
