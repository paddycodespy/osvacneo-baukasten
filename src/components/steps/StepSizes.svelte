<script lang="ts">
  /** Schritt 2: Durchmesser, bei den Stutzen-Adaptern zusätzlich die Maße am Gerät */
  import { app, LABELS, fmt } from '../../lib/app.svelte';
  import NumberField from '../NumberField.svelte';
  import Field from '../Field.svelte';
  import MeasureFigure from '../MeasureFigure.svelte';
  import GateFigure from '../GateFigure.svelte';
  import ResetLink from '../ResetLink.svelte';
  import HelpToggle from '../HelpToggle.svelte';
  import HelpText from '../HelpText.svelte';
  import { setContext } from 'svelte';
  import ThreadInfo from '../ThreadInfo.svelte';
  import { MOUNT_LABELS, ORIENT_LABELS, type GateMount, type GateOrient } from '../../lib/osvac/gate';
  import { HOLDER_LABELS, HOLDER_LIMITS, type HolderType } from '../../lib/osvac/holder';

  /** Erklärung je Halter */
  const HOLDER_HINTS: Record<HolderType, string> = {
    female: 'Kupplungen auf einer Wandplatte, hinten geschlossen. Ein Schlauchende oder eine Düse mit Stecker wird eingesteckt und verriegelt wie an einem Gerät.',
    male: 'Stecker auf einer Wandplatte, Spitze vorne, hinten geschlossen. Für Schlauchenden und Teile mit Kupplung.',
    quiver: 'Oben offene Röhren für Düsen und Rohre, hinten eine Wandplatte. Im Boden ein Loch, damit Staub durchfällt.',
    hook: 'Haken für den aufgerollten Schlauch. Die Ablage ist so lang wie die gewählte Zahl Windungen, vorne hält ein Rand den Schlauch.',
  };

  // Felder markieren, die ein Hinweis zum Stutzen betrifft
  setContext('fieldFlag', (label: string) => (app.machineWarnings.some((w) => w.fixes?.some((fx) => fx.fields.includes(label))) ? 'warn' : null));
</script>

<h2>{app.kind.holder ? 'Halter' : 'Größen'}</h2>
{#if app.kind.gate}
  {@const g = app.gate}
  <p class="lead">Das Rohr wird auf beiden Seiten in eine Muffe gesteckt. Die Zahl ist der Außendurchmesser des Rohrs in Millimetern.</p>
  <GateFigure mount={g.mount !== 'none'} />
  <fieldset class="dia">
    <legend>Rohr (außen)</legend>
    <div class="dia-row">
      <div class="chips">
        {#each [32, 40, 50] as v}
          <button class="chip" class:sel={g.d === v} onclick={() => (app.gate.d = v)}>{v}</button>
        {/each}
      </div>
      <NumberField bind:value={app.gate.d} min={15} max={60} step={0.1} label="Außendurchmesser des Rohrs" />
    </div>
  </fieldset>
  <div class="grid2">
    <Field label="Tiefe der Muffen" help="So weit steckt das Rohr auf jeder Seite im Schieber. 20 mm halten gut, kürzer spart Material.">
      <NumberField bind:value={app.gate.depth} min={10} max={50} step={1} label="Tiefe der Muffen" />
    </Field>
  </div>
  <h3 class="sub">Befestigung</h3>
  <div class="seg wide" role="radiogroup" aria-label="Befestigung">
    {#each Object.entries(MOUNT_LABELS) as [m, label]}
      <button role="radio" aria-checked={g.mount === m} class:sel={g.mount === m} onclick={() => (app.gate.mount = m as GateMount)}>{label}</button>
    {/each}
  </div>
  <p class="hint">
    {g.mount === 'none'
      ? 'Der Schieber hängt nur am Rohr.'
      : g.mount === 'plate'
      ? 'Platte hinten am Schieber mit vier Löchern für Senkkopfschrauben (Ø4 mm), je Seite unten und oben. Hält am festesten.'
      : g.mount === 'keyhole'
      ? 'Zwei Schlüssellöcher: Schrauben in die Wand drehen, Schieber einhängen. Schnell wieder abzunehmen.'
      : 'Eigenes kleines Teil, das an die Wand geschraubt wird. Das Rohr neben dem Schieber wird hineingedrückt.'}
  </p>
  {#if g.mount === 'keyhole'}
    <Field label="Lage an der Wand" help={app.helpTexts.orient}>
      <div class="seg wide" role="radiogroup" aria-label="Lage an der Wand">
        {#each Object.entries(ORIENT_LABELS) as [o, label]}
          <button role="radio" aria-checked={g.orient === o} class:sel={g.orient === o} onclick={() => (app.gate.orient = o as GateOrient)}>{label}</button>
        {/each}
      </div>
    </Field>
  {/if}
  {#if g.mount === 'plate' || g.mount === 'clip'}
    <p class="hint">Passt für senkrechtes und waagerechtes Rohr: einfach entsprechend gedreht anschrauben.</p>
  {/if}
  {#if g.mount !== 'none'}
    <div class="grid2">
      <Field label="Wand bis Rohrmitte" help={app.helpTexts.wallDist}>
        <NumberField value={app.gateLay.A} min={Math.ceil(app.gateLay.minA * 10) / 10} max={Math.floor(app.gateLay.maxA * 10) / 10} step={0.5} label="Abstand Wand bis Rohrmitte" oncommit={(v) => app.setWallDist(v)} />
      </Field>
    </div>
    <p class="hint">Die Rohrmitte liegt {fmt(app.gateLay.A)} mm vor der Wand{g.wallDist ? '' : `, ${g.mount === 'clip' ? 'der Wandhalter sitzt' : 'der Schieber sitzt'} direkt an der Wand`}. {app.gatePitch}.</p>
  {/if}
  <ResetLink show={!app.gateIsDefault} label="Schieber auf Standard zurücksetzen" onclick={() => app.resetGate()} />
{:else if app.kind.holder}
  {@const h = app.holder}
  <p class="lead">Halter für die Wand, zum Anschrauben mit Senkkopfschrauben (Ø4 mm).</p>
  <div class="seg wide holder-type" role="radiogroup" aria-label="Art des Halters">
    {#each Object.entries(HOLDER_LABELS) as [t, label]}
      <button role="radio" aria-checked={h.type === t} class:sel={h.type === t} onclick={() => app.setHolderType(t as HolderType)}>{label}</button>
    {/each}
  </div>
  <p class="hint">{HOLDER_HINTS[h.type]}</p>
  {#if h.type === 'quiver'}
    <div class="grid2">
      <Field label="Innen-Ø" help="Weite einer Röhre. So weit wie das breiteste Teil, das hinein soll, plus ein paar Millimeter.">
        <NumberField bind:value={app.holder.quiverD} min={HOLDER_LIMITS.quiverD[0]} max={HOLDER_LIMITS.quiverD[1]} step={1} label="Innen-Ø der Röhre" />
      </Field>
      <Field label="Höhe" help="Etwa halb so hoch wie die längste Düse, dann kippt sie nicht heraus.">
        <NumberField bind:value={app.holder.quiverH} min={HOLDER_LIMITS.quiverH[0]} max={HOLDER_LIMITS.quiverH[1]} step={5} label="Höhe der Röhre" />
      </Field>
    </div>
  {:else if h.type === 'hook'}
    <div class="grid2">
      <Field label="Schlauch außen" help="Außendurchmesser des Saugschlauchs, mit dem Messschieber an der dicksten Stelle gemessen.">
        <NumberField bind:value={app.holder.hoseOD} min={HOLDER_LIMITS.hoseOD[0]} max={HOLDER_LIMITS.hoseOD[1]} step={1} label="Außendurchmesser des Schlauchs" />
      </Field>
      <Field label="Windungen" help="So viele Lagen Schlauch passen nebeneinander auf die Ablage.">
        <NumberField bind:value={app.holder.coils} min={HOLDER_LIMITS.coils[0]} max={HOLDER_LIMITS.coils[1]} step={1} unit="" label="Windungen" />
      </Field>
      <Field label="Breite" help="Breiter verteilt das Gewicht und knickt den Schlauch weniger. 30 mm reichen für die meisten Schläuche.">
        <NumberField bind:value={app.holder.hookW} min={HOLDER_LIMITS.hookW[0]} max={HOLDER_LIMITS.hookW[1]} step={1} label="Breite des Hakens" />
      </Field>
    </div>
  {/if}
  {#if h.type !== 'hook'}
    {@const lim = HOLDER_LIMITS.count[h.type]}
    <Field label={h.type === 'quiver' ? 'Röhren nebeneinander' : 'Docks nebeneinander'}>
      <div class="seg" role="radiogroup" aria-label="Anzahl">
        {#each Array.from({ length: lim[1] - lim[0] + 1 }, (_, i) => lim[0] + i) as c}
          <button role="radio" aria-checked={h.count === c} class:sel={h.count === c} onclick={() => (app.holder.count = c)}>{c}</button>
        {/each}
      </div>
    </Field>
  {/if}
  {#if app.holderDock && h.count > 1}
    <div class="grid2">
      <Field label="Platz zwischen den Docks" help="Abstand von Anschluss zu Anschluss. Für dicke Schlauchenden (mit Drehring) oder breite Düsen größer stellen, damit sie nebeneinander Platz haben.">
        <NumberField bind:value={app.holder.space} min={HOLDER_LIMITS.space[0]} max={HOLDER_LIMITS.space[1]} step={1} label="Platz zwischen den Docks" />
      </Field>
    </div>
  {/if}
  <p class="hint">{app.holderSize}.</p>
  <ResetLink show={!app.holderIsDefault} label="Maße auf Standard zurücksetzen" onclick={() => app.resetHolder()} />
{:else if app.kind.helper}
  <p class="lead">Die Lösehilfe hält die Kupplung oder den Stecker eines Schlauchadapters fest, damit man den Schlauchteil kräftig drehen kann. Die Zahl ist der Innendurchmesser in Millimetern. <HelpToggle id="helperLabel" /></p>
  <HelpText id="helperLabel" />
  <div class="checks helper-parts">
    <label><input type="checkbox" checked={app.helper.forF} disabled={app.helper.forF && !app.helper.forM} onchange={() => app.toggleHelper('forF')} /> Für Kupplungen (FxxHyy): Block mit Stutzen</label>
    <label><input type="checkbox" checked={app.helper.forM} disabled={app.helper.forM && !app.helper.forF} onchange={() => app.toggleHelper('forM')} /> Für Stecker (MxxHyy): Block mit Bohrung</label>
  </div>
{:else}
<p class="lead">Die Zahl ist der Innendurchmesser in Millimetern. Die meisten Geräte und Schläuche nutzen 32.</p>
{/if}
{#each app.sizeKeys as k}
  <fieldset class="dia">
    <legend>{LABELS[k].word} ({LABELS[k].letter})</legend>
    <div class="dia-row">
      <div class="chips">
        {#each LABELS[k].presets as v}
          <button class="chip" class:sel={app.input[k] === v} onclick={() => app.setDia(k, v)}>{v}</button>
        {/each}
      </div>
      <NumberField value={app.input[k]} min={15} max={60} step={0.1} label={LABELS[k].hint} oncommit={(v) => app.setDia(k, v)} />
    </div>
    {#if k === 'hoseDiameterInner'}
      <ThreadInfo hose={app.input[k]} />
    {/if}
  </fieldset>
{/each}

{#if app.kind.machine}
  {@const m = app.machine}
  <h3 class="sub">Stutzen am Gerät</h3>
  <div class="seg wide" role="radiogroup" aria-label="Befestigung">
    <button role="radio" aria-checked={m.mode === 'over'} class:sel={m.mode === 'over'} onclick={() => app.setMode('over')}>Adapter kommt über den Stutzen</button>
    <button role="radio" aria-checked={m.mode === 'into'} class:sel={m.mode === 'into'} onclick={() => app.setMode('into')}>Adapter kommt in die Öffnung</button>
  </div>
  <MeasureFigure mode={m.mode} />
  <p class="hint">
    {m.mode === 'over'
      ? 'Mit dem Messschieber außen messen: einmal vorne und einmal dort, wo der Adapter enden soll.'
      : 'Mit dem Messschieber innen messen: einmal vorne an der Kante und einmal dort, wo der Adapter enden soll.'}
  </p>
  <div class="grid2">
    <Field label="Ø vorne"><NumberField bind:value={app.machine.dOpen} step={0.1} min={8} max={120} label="Ø vorne" /></Field>
    <Field label="Ø in der Tiefe" help="Stutzen und Öffnungen sind oft leicht konisch. Sind beide Maße gleich, einfach denselben Wert eintragen.">
      <NumberField bind:value={app.machine.dDepth} step={0.1} min={8} max={120} label="Ø in der Tiefe" />
    </Field>
    <Field label="Tiefe" help={`Wie weit der Adapter ${m.mode === 'over' ? 'über den Stutzen geht' : 'in die Öffnung reicht'}. 20 bis 30 mm halten gut.`}>
      <NumberField bind:value={app.machine.length} step={1} min={5} max={100} label="Tiefe (Steckweg)" />
    </Field>
  </div>
  {#if app.machineWarnings.length}
    <ul class="warn">
      {#each app.machineWarnings as w}
        <li>
          {w.text}
          {#if w.fixes?.length}
            <span class="fixes">{#each w.fixes as fx}<button type="button" class="fix" onclick={fx.set}>{fx.label}</button>{/each}</span>
          {/if}
        </li>
      {/each}
    </ul>
  {/if}
  <details class="more">
    <summary>Feineinstellungen <small>meist nicht nötig</small></summary>
    <div class="more-body">
      <div class="grid2">
        <Field label="Luft (Zugabe)" help={`Etwas Spiel, damit der Adapter passt. Geht er nicht ${m.mode === 'over' ? 'drauf' : 'hinein'}: Wert erhöhen. Sitzt er zu locker: verringern, bis 0.`}>
          <NumberField bind:value={app.machine.allowance} step={0.05} min={0} max={2} label="Zugabe für den Sitz" />
        </Field>
        <Field label="Wandstärke" help="Dicke der Wand am Rohrteil. 3 mm sind stabil.">
          <NumberField bind:value={app.machine.wall} step={0.5} min={2} max={8} label="Wandstärke" />
        </Field>
        <Field label="Übergangslänge" help={`Länge des schrägen Stücks zwischen ${app.kind.id === 'MACHINE_M' ? 'Stecker' : 'Kupplung'} und Rohrteil. Länger ist flacher und lässt sich besser drucken, der Adapter wird dafür länger. Standard: 8 mm.`}>
          <NumberField bind:value={app.machine.transition} step={1} min={2} max={40} label="Übergangslänge" />
        </Field>
      </div>
      <div class="x-list">
        <div class="x-item">
          <label class="inline-check"><input type="checkbox" bind:checked={app.machine.holes} /> 3 Löcher für Schrauben (Ø4 mm)</label>
          <p class="hint">Mit kleinen Senkkopfschrauben hält der Adapter zusätzlich am Stutzen.</p>
        </div>
        <div class="x-item">
          <label class="inline-check"><input type="checkbox" bind:checked={app.machine.ribs} /> Klemmrippen für festen Sitz</label>
          <p class="hint">Schmale Rippen {m.mode === 'over' ? 'innen' : 'außen'}, die sich beim {m.mode === 'over' ? 'Aufstecken' : 'Einstecken'} etwas zusammendrücken. Hilft, wenn der {m.mode === 'over' ? 'Stutzen' : 'Rand der Öffnung'} nicht genau rund ist oder der Adapter sonst wackelt.</p>
        </div>
        {#if m.mode === 'over'}
          <div class="x-item">
            <label class="inline-check"><input type="checkbox" bind:checked={app.machine.slots} /> Schlitze für eine Schlauchschelle</label>
            <p class="hint">Zwei Schlitze vom offenen Rand her, Größe passend zum Adapter. Eine Schelle außen drückt den Adapter dann fest auf den Stutzen.</p>
          </div>
        {/if}
      </div>
      <div class="pipe-sum">
        <table>
          <caption>So wird das Rohrteil des Adapters</caption>
          <thead><tr><th></th><th>vorne</th><th>in der Tiefe</th></tr></thead>
          <tbody>
            <!-- das Maß, auf das es ankommt, zuerst: aufgesteckt innen, eingesteckt außen -->
            {#each m.mode === 'over' ? app.pipeRows : [...app.pipeRows].reverse() as r}
              <tr><th>{r.label}</th><td>Ø{fmt(r.a, 2)} mm</td><td>Ø{fmt(r.b, 2)} mm</td></tr>
            {/each}
          </tbody>
        </table>
      </div>
    </div>
  </details>
  <ResetLink show={!app.machineIsDefault} label="Stutzen-Maße auf Standard zurücksetzen" onclick={() => app.resetMachine()} />
{/if}

<style>
  /* vier Arten in zwei Reihen, sonst passt „Schlauchhaken“ nicht */
  .holder-type { flex-wrap: wrap; }
  .holder-type button { flex: 1 1 50%; }
  .holder-type button:nth-child(3) { border-left: 0; }
  .holder-type button:nth-child(n + 3) { border-top: 1px solid var(--line); }
</style>
