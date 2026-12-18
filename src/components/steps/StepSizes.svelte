<script lang="ts">
  import { t } from '../../lib/i18n';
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
  import { MOUNT_LABELS, ORIENT_LABELS, STYLE_LABELS, FLAP_D_MIN, type GateMount, type GateOrient, type GateStyle } from '../../lib/osvac/gate';
  import { HOLDER_LABELS, HOLDER_LIMITS, type HolderType } from '../../lib/osvac/holder';
  import { TRUNK_A_LABELS, TRUNK_B_LABELS, TRUNK_LIMITS, clampGapMin, clampWall, clampScrew, type TrunkA, type TrunkB, type TrunkNozzle } from '../../lib/osvac/trunk';
  import { NOZZLE_KINDS } from '../../lib/osvac/nozzle';

  /** Erklärung je Halter */
  const HOLDER_HINTS: Record<HolderType, () => string> = {
    female: () => t('Kupplungen auf einer Wandplatte, hinten geschlossen. Ein Schlauchende oder eine Düse mit Stecker wird eingesteckt und verriegelt wie an einem Gerät.', 'Couplings on a wall plate, closed at the back. A hose end or a nozzle with a plug is plugged in and locked as on a device.'),
    male: () => t('Stecker auf einer Wandplatte, Spitze vorne, hinten geschlossen. Für Schlauchenden und Teile mit Kupplung.', 'Plugs on a wall plate, tip at the front, closed at the back. For hose ends and parts with a coupling.'),
    quiver: () => t('Oben offene Röhren für Düsen und Rohre, hinten eine Wandplatte. Im Boden ein Loch, damit Staub durchfällt.', 'Tubes open at the top for nozzles and pipes, with a wall plate at the back. A hole in the bottom lets dust fall through.'),
    hook: () => t('Haken für den aufgerollten Schlauch. Die Ablage ist so lang wie die gewählte Zahl Windungen, vorne hält ein Rand den Schlauch.', 'Hook for the coiled hose. The rest is as long as the chosen number of coils; a rim at the front holds the hose.'),
    clip: () => t('Clip zum Aufschnappen auf den Saugschlauch, daneben ein kleiner Ring für das Netzkabel des Werkzeugs. So hängt das Kabel nicht lose herum. Nicht zum Anschrauben.', 'Clip that snaps onto the suction hose, with a small ring beside it for the power cable of the tool. That way the cable doesn\'t dangle. Not screwed to the wall.'),
  };

  // Felder markieren, die ein Hinweis zum Stutzen betrifft
  setContext('fieldFlag', (label: string) => (app.machineWarnings.some((w) => w.fixes?.some((fx) => fx.fields.includes(label))) ? 'warn' : null));
  /** Saugrüssel: Erklärung je Endstück */
  const TRUNK_B_HINTS: Record<TrunkB, () => string> = {
    funnel: () => t('Runder Trichter mit Kugel in der Mitte. Für Bandschleifer, Werkbank, Ständerbohrmaschine ohne Bohrhaube.', 'Round funnel with the ball in the middle. For belt sanders, the workbench, a drill press without a drill hood.'),
    hood: () => t('Haube mit Loch in der Mitte, durch das der Bohrer geht; der Rüssel kommt von der Seite. Die Haube wird so groß wie nötig (etwa Loch + 70 mm).', 'Hood with a hole in the middle that the drill bit goes through; the arm comes from the side. The hood is made as large as needed (about hole + 70 mm).'),
    nozzle: () => t('Düse wie bei der Saugdüse, statt des Steckers mit der Kugel. Für eigene Maße die Saugdüse bauen und als Endstück Kupplung wählen.', 'Nozzle as with the suction nozzle, with the ball instead of the plug. For your own sizes, build the suction nozzle and choose coupling as the end piece.'),
    pipe: () => t('Einfaches Rohrstück mit dem Durchgang des Rüssels.', 'Simple piece of pipe with the bore of the arm.'),
    male: () => t('Stecker von osVAC neo: Vorne lässt sich alles mit Kupplung anstecken, z. B. eine Saugdüse.', 'osVAC neo plug: anything with a coupling plugs on at the front, e.g. a suction nozzle.'),
    female: () => t('Kupplung von osVAC neo: Vorne lässt sich alles mit Stecker anstecken, z. B. eine Saugdüse.', 'osVAC neo coupling: anything with a plug plugs on at the front, e.g. a suction nozzle.'),
  };
</script>

<h2>{app.kind.holder ? t('Halter', 'Holder') : app.kind.trunk ? t('Saugrüssel', 'Suction arm') : t('Größen', 'Sizes')}</h2>
{#if app.kind.gate}
  {@const g = app.gate}
  {@const flap = g.style === 'flap'}
  <p class="lead">{t('Das Rohr wird auf beiden Seiten in eine Muffe gesteckt. Die Zahl ist der Außendurchmesser des Rohrs in Millimetern.', 'The pipe is pushed into a sleeve on both sides. The number is the outer diameter of the pipe in millimetres.')}</p>
  <Field label={t('Bauart', 'Type')} help={t('Schieber: eine Platte gleitet seitlich heraus. Dichtet sehr gut und lässt offen das ganze Rohr frei, braucht beim Öffnen aber Platz neben dem Gehäuse (bei Ø50 rund 200 mm). Klappe: eine runde Klappe dreht sich mit einem Hebel um 90° im Rohr. Braucht beim Bedienen keinen Platz daneben, nur etwa ein Drittel des Filaments und keine Schrauben im Gehäuse; offen stehen Welle und Klappe quer im Rohr, und ganz so dicht wie der Schieber ist sie nicht.', 'Slide gate: a plate slides out sideways. Seals very well and leaves the whole pipe free when open, but needs space next to the housing when opening (about 200 mm at Ø50). Flap: a round flap turns 90° in the pipe with a lever. Needs no space beside it when operated, only about a third of the filament and no screws in the housing; when open, the shaft and flap sit across the pipe, and it is not quite as tight as the slide gate.')}>
    <div class="seg wide" role="radiogroup" aria-label={t('Bauart', 'Type')}>
      {#each Object.entries(STYLE_LABELS) as [st, label]}
        <button role="radio" aria-checked={(g.style ?? 'slide') === st} class:sel={(g.style ?? 'slide') === st} onclick={() => (app.gate.style = st as GateStyle)}>{label}</button>
      {/each}
    </div>
  </Field>
  {#if flap}
    <p class="hint">
      {t(`Offen bleiben etwa ${fmt(app.flapFree * 100, 0)} % der Bohrung frei.`, `About ${fmt(app.flapFree * 100, 0)} % of the bore stays free when open.`)}
      {#if g.d < 40}{t(' Bei kleinen Rohren verengt die Welle das Rohr stark; dort ist der Schieber besser.', ' With small pipes the shaft narrows the pipe a lot; the slide gate is better there.')}{/if}
    </p>
  {/if}
  <GateFigure mount={g.mount !== 'none'} {flap} />
  <fieldset class="dia">
    <legend>{t('Rohr (außen)', 'Pipe (outside)')}</legend>
    <div class="dia-row">
      <div class="chips">
        {#each [32, 40, 50] as v}
          <button class="chip" class:sel={g.d === v} onclick={() => (app.gate.d = v)}>{v}</button>
        {/each}
      </div>
      <NumberField bind:value={app.gate.d} min={flap ? FLAP_D_MIN : 15} max={60} step={0.1} label={t('Außendurchmesser des Rohrs', 'Outer diameter of the pipe')} />
    </div>
  </fieldset>
  <div class="grid2">
    <Field label={t('Tiefe der Muffen', 'Sleeve depth')} help={t(`So weit steckt das Rohr auf jeder Seite ${flap ? 'in der Klappe' : 'im Schieber'}. 20 mm halten gut, kürzer spart Material.`, `How far the pipe goes into the ${flap ? 'flap' : 'gate'} on each side. 20 mm hold well; shorter saves material.`)}>
      <NumberField bind:value={app.gate.depth} min={10} max={50} step={1} label={t('Tiefe der Muffen', 'Sleeve depth')} />
    </Field>
  </div>
  <h3 class="sub">{t('Befestigung', 'Mounting')}</h3>
  <div class="seg wide" role="radiogroup" aria-label={t('Befestigung', 'Mounting')}>
    {#each Object.entries(MOUNT_LABELS) as [m, label]}
      <button role="radio" aria-checked={g.mount === m} class:sel={g.mount === m} onclick={() => (app.gate.mount = m as GateMount)}>{label}</button>
    {/each}
  </div>
  <p class="hint">
    {g.mount === 'none'
      ? (flap ? t('Die Klappe hängt nur am Rohr.', 'The flap hangs on the pipe only.') : t('Der Schieber hängt nur am Rohr.', 'The gate hangs on the pipe only.'))
      : g.mount === 'plate'
      ? (flap
          ? t('Platte hinten an der Klappe mit vier Löchern für Senkkopfschrauben (Ø4 mm), je Seite unten und oben. Die Löcher liegen weiter außen als Hebel und Clip, man kommt von vorne dran.', 'Plate at the back of the flap with four holes for countersunk screws (Ø4 mm), top and bottom on each side. The holes lie further out than the lever and clip, so they can be reached from the front.')
          : t('Platte hinten am Schieber mit vier Löchern für Senkkopfschrauben (Ø4 mm), je Seite unten und oben. Hält am festesten.', 'Plate at the back of the gate with four holes for countersunk screws (Ø4 mm), top and bottom on each side. Holds most firmly.'))
      : g.mount === 'keyhole'
      ? (flap ? t('Zwei Schlüssellöcher: Schrauben in die Wand drehen, Klappe einhängen. Schnell wieder abzunehmen.', 'Two keyholes: drive screws into the wall, hang the flap on them. Quick to take off again.') : t('Zwei Schlüssellöcher: Schrauben in die Wand drehen, Schieber einhängen. Schnell wieder abzunehmen.', 'Two keyholes: drive screws into the wall, hang the gate on them. Quick to take off again.'))
      : (flap ? t('Eigenes kleines Teil, das an die Wand geschraubt wird. Das Rohr neben der Klappe wird hineingedrückt.', 'A separate small part screwed to the wall. The pipe next to the flap is pressed into it.') : t('Eigenes kleines Teil, das an die Wand geschraubt wird. Das Rohr neben dem Schieber wird hineingedrückt.', 'A separate small part screwed to the wall. The pipe next to the gate is pressed into it.'))}
  </p>
  {#if g.mount === 'keyhole'}
    <Field label={t('Lage an der Wand', 'Position on the wall')} help={app.helpTexts.orient}>
      <div class="seg wide" role="radiogroup" aria-label={t('Lage an der Wand', 'Position on the wall')}>
        {#each Object.entries(ORIENT_LABELS) as [o, label]}
          <button role="radio" aria-checked={g.orient === o} class:sel={g.orient === o} onclick={() => (app.gate.orient = o as GateOrient)}>{label}</button>
        {/each}
      </div>
    </Field>
  {/if}
  {#if g.mount === 'plate' || g.mount === 'clip'}
    <p class="hint">{t('Passt für senkrechtes und waagerechtes Rohr: einfach entsprechend gedreht anschrauben.', 'Works for vertical and horizontal pipes: just screw it on rotated accordingly.')}</p>
  {/if}
  {#if g.mount !== 'none'}
    <div class="grid2">
      <Field label={t('Wand bis Rohrmitte', 'Wall to pipe axis')} help={app.helpTexts.wallDist}>
        <NumberField value={app.gateWall.A} min={Math.ceil(app.gateWall.minA * 10) / 10} max={Math.floor(app.gateWall.maxA * 10) / 10} step={0.5} label={t('Abstand Wand bis Rohrmitte', 'Distance from wall to pipe axis')} oncommit={(v) => app.setWallDist(v)} />
      </Field>
    </div>
    <p class="hint">{t(`Die Rohrmitte liegt ${fmt(app.gateWall.A)} mm vor der Wand${g.wallDist ? '' : `, ${g.mount === 'clip' ? 'der Wandhalter sitzt' : flap ? 'die Klappe sitzt' : 'der Schieber sitzt'} direkt an der Wand`}.`, `The pipe axis is ${fmt(app.gateWall.A)} mm from the wall${g.wallDist ? '' : `; the ${g.mount === 'clip' ? 'wall bracket' : flap ? 'flap' : 'gate'} sits directly on the wall`}.`)} {app.gatePitch}.</p>
  {/if}
  <ResetLink show={!app.gateIsDefault} label={t('Schieber auf Standard zurücksetzen', 'Reset gate to default')} onclick={() => app.resetGate()} />
{:else if app.kind.holder}
  {@const h = app.holder}
  <p class="lead">{t('Halter für die Wand, zum Anschrauben mit Senkkopfschrauben (Ø4 mm), und Clips für das Kabel am Schlauch.', 'Holders for the wall, to be screwed on with countersunk screws (Ø4 mm), and clips for the cable on the hose.')}</p>
  <div class="seg wide holder-type" role="radiogroup" aria-label={t('Art des Halters', 'Type of holder')}>
    {#each Object.entries(HOLDER_LABELS) as [ty, label]}
      <button role="radio" aria-checked={h.type === ty} class:sel={h.type === ty} onclick={() => app.setHolderType(ty as HolderType)}>{label}</button>
    {/each}
  </div>
  <p class="hint">{HOLDER_HINTS[h.type]()}</p>
  {#if h.type === 'quiver'}
    <div class="grid2">
      <Field label={t('Innen-Ø', 'Inner Ø')} help={t('Weite einer Röhre. So weit wie das breiteste Teil, das hinein soll, plus ein paar Millimeter.', 'Width of a tube. As wide as the widest part that should go in, plus a few millimetres.')}>
        <NumberField bind:value={app.holder.quiverD} min={HOLDER_LIMITS.quiverD[0]} max={HOLDER_LIMITS.quiverD[1]} step={1} label={t('Innen-Ø der Röhre', 'Inner Ø of the tube')} />
      </Field>
      <Field label={t('Höhe', 'Height')} help={t('Etwa halb so hoch wie die längste Düse, dann kippt sie nicht heraus.', 'About half as high as the longest nozzle, so it doesn\'t tip out.')}>
        <NumberField bind:value={app.holder.quiverH} min={HOLDER_LIMITS.quiverH[0]} max={HOLDER_LIMITS.quiverH[1]} step={5} label={t('Höhe der Röhre', 'Height of the tube')} />
      </Field>
    </div>
  {:else if h.type === 'hook'}
    <div class="grid2">
      <Field label={t('Schlauch außen', 'Hose outside')} help={t('Außendurchmesser des Saugschlauchs, mit dem Messschieber an der dicksten Stelle gemessen.', 'Outer diameter of the suction hose, measured with calipers at the thickest point.')}>
        <NumberField bind:value={app.holder.hoseOD} min={HOLDER_LIMITS.hoseOD[0]} max={HOLDER_LIMITS.hoseOD[1]} step={1} label={t('Außendurchmesser des Schlauchs', 'Outer diameter of the hose')} />
      </Field>
      <Field label={t('Windungen', 'Coils')} help={t('So viele Lagen Schlauch passen nebeneinander auf die Ablage.', 'This many turns of hose fit side by side on the rest.')}>
        <NumberField bind:value={app.holder.coils} min={HOLDER_LIMITS.coils[0]} max={HOLDER_LIMITS.coils[1]} step={1} unit="" label={t('Windungen', 'Coils')} />
      </Field>
      <Field label={t('Breite', 'Width')} help={t('Breiter verteilt das Gewicht und knickt den Schlauch weniger. 30 mm reichen für die meisten Schläuche.', 'Wider spreads the weight and kinks the hose less. 30 mm is enough for most hoses.')}>
        <NumberField bind:value={app.holder.hookW} min={HOLDER_LIMITS.hookW[0]} max={HOLDER_LIMITS.hookW[1]} step={1} label={t('Breite des Hakens', 'Width of the hook')} />
      </Field>
    </div>
  {:else if h.type === 'clip'}
    <div class="grid2">
      <Field label={t('Schlauch außen', 'Hose outside')} help={t('Außendurchmesser des Saugschlauchs, mit dem Messschieber an der dicksten Stelle gemessen. Der Clip ist innen genau so weit und schnappt über den Schlauch.', 'Outer diameter of the suction hose, measured with calipers at the thickest point. The clip is exactly this wide inside and snaps over the hose.')}>
        <NumberField bind:value={app.holder.hoseOD} min={HOLDER_LIMITS.hoseOD[0]} max={HOLDER_LIMITS.hoseOD[1]} step={1} label={t('Außendurchmesser des Schlauchs', 'Outer diameter of the hose')} />
      </Field>
      <Field label={t('Kabel-Ø', 'Cable Ø')} help={t('Dicke des Netzkabels, mit dem Messschieber gemessen. Typische runde Kabel haben 6 bis 9 mm.', 'Thickness of the power cable, measured with calipers. Typical round cables are 6 to 9 mm.')}>
        <NumberField bind:value={app.holder.cableD} min={HOLDER_LIMITS.cableD[0]} max={HOLDER_LIMITS.cableD[1]} step={0.5} label={t('Durchmesser des Kabels', 'Diameter of the cable')} />
      </Field>
      <Field label={t('Anzahl', 'Quantity')} help={t('Etwa ein Clip alle 50 cm Schlauch. Alle liegen zusammen auf einem Druckbett, jeder als eigenes Teil. Passen nicht alle auf ein Bett, steht unten, wie viele passen.', 'About one clip every 50 cm of hose. They all go on one print bed, each as a separate part. If they don\'t all fit on one bed, a note below says how many fit.')}>
        <NumberField bind:value={app.holder.count} min={HOLDER_LIMITS.count.clip[0]} max={HOLDER_LIMITS.count.clip[1]} step={1} unit="" label={t('Anzahl der Clips', 'Number of clips')} />
      </Field>
    </div>
  {/if}
  {#if h.type !== 'hook' && h.type !== 'clip'}
    {@const lim = HOLDER_LIMITS.count[h.type]}
    <Field label={h.type === 'quiver' ? t('Röhren nebeneinander', 'Tubes side by side') : t('Docks nebeneinander', 'Docks side by side')}>
      <div class="seg" role="radiogroup" aria-label={t('Anzahl', 'Count')}>
        {#each Array.from({ length: lim[1] - lim[0] + 1 }, (_, i) => lim[0] + i) as c}
          <button role="radio" aria-checked={h.count === c} class:sel={h.count === c} onclick={() => (app.holder.count = c)}>{c}</button>
        {/each}
      </div>
    </Field>
  {/if}
  {#if app.holderDock && h.count > 1}
    <div class="grid2">
      <Field label={t('Platz zwischen den Docks', 'Space between the docks')} help={t('Abstand von Anschluss zu Anschluss. Für dicke Schlauchenden (mit Drehring) oder breite Düsen größer stellen, damit sie nebeneinander Platz haben.', 'Distance from connection to connection. Set it larger for thick hose ends (with swivel ring) or wide nozzles so they fit side by side.')}>
        <NumberField bind:value={app.holder.space} min={HOLDER_LIMITS.space[0]} max={HOLDER_LIMITS.space[1]} step={1} label={t('Platz zwischen den Docks', 'Space between the docks')} />
      </Field>
    </div>
  {/if}
  <p class="hint">{app.holderSize}.</p>
  <ResetLink show={!app.holderIsDefault} label={t('Maße auf Standard zurücksetzen', 'Reset sizes to default')} onclick={() => app.resetHolder()} />
{:else if app.kind.trunk}
  <p class="lead">{t('Der Rüssel besteht aus Gliedern mit Kugelgelenken. Hinten sitzt der Anschluss (A) für Schlauch oder Gerät, vorne das Endstück (B).', 'The arm is made of links with ball joints. The connection (A) for the hose or device sits at the back, the end piece (B) at the front.')}</p>
  <h3 class="sub">{t('Anschluss hinten (A)', 'Connection at the back (A)')}</h3>
  <div class="seg wide" role="radiogroup" aria-label={t('Anschluss hinten', 'Connection at the back')}>
    {#each Object.entries(TRUNK_A_LABELS) as [v, label]}
      <button role="radio" aria-checked={app.trunk.a === v} class:sel={app.trunk.a === v} onclick={() => (app.trunk.a = v as TrunkA)}>{label}</button>
    {/each}
  </div>
  <p class="hint tight">{app.trunk.a === 'machine' ? t('Rohrteil für einen Stutzen am Gerät, gemessen wie bei „Stecker → Stutzen“.', 'Pipe section for a port on the device, measured as for "Plug → port".') : t(`${app.trunk.a === 'female' ? 'Kupplung' : 'Stecker'} von osVAC neo für den Schlauch. Die Zahl ist der Innendurchmesser.`, `osVAC neo ${app.trunk.a === 'female' ? 'coupling' : 'plug'} for the hose. The number is the inner diameter.`)}</p>
{:else if app.kind.helper}
  <p class="lead"><HelpToggle id="helperLabel" text={t('Die Lösehilfe hält die Kupplung oder den Stecker eines Schlauchadapters fest, damit man den Schlauchteil kräftig drehen kann. Die Zahl ist der Innendurchmesser in Millimetern.', 'The release tool holds the coupling or plug of a hose adapter so you can turn the hose part firmly. The number is the inner diameter in millimetres.')} /></p>
  <HelpText id="helperLabel" />
  <div class="checks helper-parts">
    <label><input type="checkbox" checked={app.helper.forF} disabled={app.helper.forF && !app.helper.forM} onchange={() => app.toggleHelper('forF')} /> {t('Für Kupplungen (FxxHyy): Block mit Stutzen', 'For couplings (FxxHyy): block with spigot')}</label>
    <label><input type="checkbox" checked={app.helper.forM} disabled={app.helper.forM && !app.helper.forF} onchange={() => app.toggleHelper('forM')} /> {t('Für Stecker (MxxHyy): Block mit Bohrung', 'For plugs (MxxHyy): block with bore')}</label>
  </div>
{:else}
<p class="lead">{t('Die Zahl ist der Innendurchmesser in Millimetern. Die meisten Geräte und Schläuche nutzen 32.', 'The number is the inner diameter in millimetres. Most devices and hoses use 32.')}</p>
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

{#if app.kind.trunk && app.trunk.a !== 'machine'}
  {@const tk = app.trunk}
  <div class="x-list">
    <div class="x-item">
      <label class="inline-check"><input type="checkbox" bind:checked={app.trunk.clamp} /> {t('Mit Schelle für eine runde Säule', 'With clamp for a round column')}</label>
      <p class="hint">{t(`Zum Beispiel an der Säule einer Ständerbohrmaschine. Das Rohr liegt quer neben der Säule, der Rüssel geht zur Seite. Gespannt mit einer Zylinderkopfschraube M5 und einer selbstsichernden Mutter, beide versenkt.`, `For example on the column of a drill press. The pipe lies across next to the column, the arm goes off to the side. Tightened with an M5 socket head cap screw and a self-locking nut, both recessed.`)}</p>
    </div>
  </div>
  {#if tk.clamp}
    <div class="grid2">
      <Field label={t('Säule Ø', 'Column Ø')} help={t('Mit dem Messschieber an der Stelle messen, wo die Schelle sitzen soll. Die Schelle zieht sich nur etwa 1,3 mm zusammen, das Maß muss also stimmen.', 'Measure with calipers where the clamp will sit. The clamp only closes by about 1.3 mm, so the measurement must be right.')}>
        <NumberField value={tk.column || NaN} min={TRUNK_LIMITS.column[0]} max={TRUNK_LIMITS.column[1]} step={0.1} label={t('Durchmesser der Säule', 'Diameter of the column')} oncommit={(v) => (app.trunk.column = v > 0 ? Math.round(v * 10) / 10 : 0)} />
      </Field>
      <Field label={t('Abstand zur Säule', 'Distance to the column')} help={t(`Freie Luft zwischen Säule und ${tk.a === 'female' ? 'Kupplung' : 'Stecker'} bzw. Rohr, an der engsten Stelle. Mehr Abstand hilft, wenn der Kopf der Maschine oder ein Hebel im Weg ist; der Steg wird dann länger.`, `Free space between the column and the ${tk.a === 'female' ? 'coupling' : 'plug'} or pipe, at the narrowest point. More distance helps if the machine head or a lever is in the way; the web then becomes longer.`)}>
        <NumberField bind:value={app.trunk.clampGap} min={clampGapMin(tk.column)} max={TRUNK_LIMITS.clampGap[1]} step={1} label={t('Abstand zwischen Säule und Rohr', 'Distance between column and pipe')} />
      </Field>
    </div>
    {#if tk.column > 0}<p class="hint">{t(`Ring ${fmt(clampWall(tk.column))} mm Wand, 30 mm breit. Dazu eine Zylinderkopfschraube M5 × ${clampScrew()} und eine Mutter M5 nach DIN 985; beide verschwinden in den Laschen.`, `Ring with ${fmt(clampWall(tk.column))} mm wall, 30 mm wide. Plus an M5 × ${clampScrew()} socket head cap screw and an M5 nut to DIN 985; both disappear inside the ears.`)}</p>{/if}
  {/if}
{/if}

{#if app.machineLike}
  {@const m = app.machine}
  <h3 class="sub">{t('Stutzen am Gerät', 'Port on the device')}</h3>
  <div class="seg wide" role="radiogroup" aria-label={t('Befestigung', 'Mounting')}>
    <button role="radio" aria-checked={m.mode === 'over'} class:sel={m.mode === 'over'} onclick={() => app.setMode('over')}>{t('Adapter kommt über den Stutzen', 'Adapter goes over the port')}</button>
    <button role="radio" aria-checked={m.mode === 'into'} class:sel={m.mode === 'into'} onclick={() => app.setMode('into')}>{t('Adapter kommt in die Öffnung', 'Adapter goes into the opening')}</button>
  </div>
  <MeasureFigure mode={m.mode} />
  <p class="hint">
    {m.mode === 'over'
      ? t('Mit dem Messschieber außen messen: einmal vorne und einmal dort, wo der Adapter enden soll.', 'Measure the outside with calipers: once at the front and once where the adapter should end.')
      : t('Mit dem Messschieber innen messen: einmal vorne an der Kante und einmal dort, wo der Adapter enden soll.', 'Measure the inside with calipers: once at the front edge and once where the adapter should end.')}
  </p>
  <div class="grid2">
    <Field label={t('Ø vorne', 'Ø at front')}><NumberField bind:value={app.machine.dOpen} step={0.1} min={8} max={120} label={t('Ø vorne', 'Ø at front')} /></Field>
    <Field label={t('Ø in der Tiefe', 'Ø at depth')} help={t('Stutzen und Öffnungen sind oft leicht konisch. Sind beide Maße gleich, einfach denselben Wert eintragen.', 'Ports and openings are often slightly conical. If both sizes are the same, simply enter the same value.')}>
      <NumberField bind:value={app.machine.dDepth} step={0.1} min={8} max={120} label={t('Ø in der Tiefe', 'Ø at depth')} />
    </Field>
    <Field label={t('Tiefe', 'Depth')} help={t(`Wie weit der Adapter ${m.mode === 'over' ? 'über den Stutzen geht' : 'in die Öffnung reicht'}. 20 bis 30 mm halten gut.`, `How far the adapter ${m.mode === 'over' ? 'goes over the port' : 'reaches into the opening'}. 20 to 30 mm hold well.`)}>
      <NumberField bind:value={app.machine.length} step={1} min={5} max={100} label={t('Tiefe (Steckweg)', 'Depth (insertion)')} />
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
    <summary>{t('Feineinstellungen', 'Fine settings')} <small>{t('meist nicht nötig', 'rarely needed')}</small></summary>
    <div class="more-body">
      <div class="grid2">
        <Field label={t('Luft (Zugabe)', 'Play (allowance)')} help={t(`Etwas Spiel, damit der Adapter passt. Geht er nicht ${m.mode === 'over' ? 'drauf' : 'hinein'}: Wert erhöhen. Sitzt er zu locker: verringern, bis 0.`, `A little clearance so the adapter fits. If it won't go ${m.mode === 'over' ? 'on' : 'in'}: increase the value. If it is too loose: decrease it, down to 0.`)}>
          <NumberField bind:value={app.machine.allowance} step={0.05} min={0} max={2} label={t('Zugabe für den Sitz', 'Allowance for the fit')} />
        </Field>
        <Field label={t('Wandstärke', 'Wall thickness')} help={t('Dicke der Wand am Rohrteil. 3 mm sind stabil.', 'Thickness of the wall on the pipe section. 3 mm is sturdy.')}>
          <NumberField bind:value={app.machine.wall} step={0.5} min={2} max={8} label={t('Wandstärke', 'Wall thickness')} />
        </Field>
        <Field label={t('Übergangslänge', 'Transition length')} help={t(`Länge des schrägen Stücks zwischen ${app.kind.id === 'MACHINE_M' ? 'Stecker' : 'Kupplung'} und Rohrteil. Länger ist flacher und lässt sich besser drucken, der Adapter wird dafür länger. Standard: 8 mm.`, `Length of the sloped section between ${app.kind.id === 'MACHINE_M' ? 'plug' : 'coupling'} and pipe section. Longer is flatter and prints better, but makes the adapter longer. Default: 8 mm.`)}>
          <NumberField bind:value={app.machine.transition} step={1} min={2} max={40} label={t('Übergangslänge', 'Transition length')} />
        </Field>
      </div>
      <div class="x-list">
        <div class="x-item">
          <label class="inline-check"><input type="checkbox" bind:checked={app.machine.holes} /> {t('3 Löcher für Schrauben (Ø4 mm)', '3 holes for screws (Ø4 mm)')}</label>
          <p class="hint">{t('Mit kleinen Senkkopfschrauben hält der Adapter zusätzlich am Stutzen.', 'With small countersunk screws, the adapter is additionally held on the port.')}</p>
        </div>
        <div class="x-item">
          <label class="inline-check"><input type="checkbox" bind:checked={app.machine.ribs} /> {t('Klemmrippen für festen Sitz', 'Crush ribs for a tight fit')}</label>
          <p class="hint">{t(`Schmale Rippen ${m.mode === 'over' ? 'innen' : 'außen'}, die sich beim ${m.mode === 'over' ? 'Aufstecken' : 'Einstecken'} etwas zusammendrücken. Hilft, wenn der ${m.mode === 'over' ? 'Stutzen' : 'Rand der Öffnung'} nicht genau rund ist oder der Adapter sonst wackelt.`, `Narrow ribs on the ${m.mode === 'over' ? 'inside' : 'outside'} that compress slightly when ${m.mode === 'over' ? 'pushed on' : 'pushed in'}. Helps if the ${m.mode === 'over' ? 'port' : 'edge of the opening'} isn't perfectly round or the adapter would otherwise wobble.`)}</p>
        </div>
        {#if m.mode === 'over'}
          <div class="x-item">
            <label class="inline-check"><input type="checkbox" bind:checked={app.machine.slots} /> {t('Schlitze für eine Schlauchschelle', 'Slots for a hose clamp')}</label>
            <p class="hint">{t('Zwei Schlitze vom offenen Rand her, Größe passend zum Adapter. Eine Schelle außen drückt den Adapter dann fest auf den Stutzen.', 'Two slots from the open edge, sized to suit the adapter. A clamp on the outside then presses the adapter firmly onto the port.')}</p>
          </div>
        {/if}
      </div>
      <div class="pipe-sum">
        <table>
          <caption>{t('So wird das Rohrteil des Adapters', 'This is how the adapter\'s pipe section turns out')}</caption>
          <thead><tr><th></th><th>{t('vorne', 'front')}</th><th>{t('in der Tiefe', 'at depth')}</th></tr></thead>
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
  <ResetLink show={!app.machineIsDefault} label={t('Stutzen-Maße auf Standard zurücksetzen', 'Reset port sizes to default')} onclick={() => app.resetMachine()} />
{/if}

{#if app.kind.trunk}
  {@const tk = app.trunk}
  <h3 class="sub">{t('Glieder', 'Links')}</h3>
  <div class="grid2">
    <Field label={t('Anzahl', 'Number')} help={t('Jedes Glied ist etwa 2 bis 3 cm lang und knickt um bis zu 20°. Mehr Glieder machen den Rüssel länger, aber auch schwerer zu halten.', 'Each link is about 2 to 3 cm long and bends by up to 20°. More links make the arm longer but also harder to hold.')}>
      <NumberField bind:value={app.trunk.count} min={TRUNK_LIMITS.count[0]} max={TRUNK_LIMITS.count[1]} step={1} unit="" label={t('Anzahl der Glieder', 'Number of links')} />
    </Field>
    <Field label={t('Durchgang', 'Bore')} help={t('Innendurchmesser, durch den die Luft strömt. Größer saugt besser, macht die Glieder aber dicker und schwerer.', 'Inner diameter the air flows through. Larger extracts better, but makes the links thicker and heavier.')}>
      <NumberField bind:value={app.trunk.d} min={TRUNK_LIMITS.d[0]} max={TRUNK_LIMITS.d[1]} step={1} label={t('Durchgang innen', 'Inner bore')} />
    </Field>
  </div>
  <p class="hint">{app.trunkSummary.text}.</p>

  <h3 class="sub">{t('Endstück vorne (B)', 'End piece at the front (B)')}</h3>
  <div class="seg wide trunk-b" role="radiogroup" aria-label={t('Endstück vorne', 'End piece at the front')}>
    {#each Object.entries(TRUNK_B_LABELS) as [v, label]}
      <button role="radio" aria-checked={tk.b === v} class:sel={tk.b === v} onclick={() => (app.trunk.b = v as TrunkB)}>{label}</button>
    {/each}
  </div>
  <p class="hint tight">{TRUNK_B_HINTS[tk.b]()}</p>
  {#if tk.b === 'funnel'}
    <div class="grid2"><Field label={t('Ø der Öffnung', 'Opening Ø')}><NumberField bind:value={app.trunk.funnelD} min={TRUNK_LIMITS.funnelD[0]} max={TRUNK_LIMITS.funnelD[1]} step={5} label={t('Durchmesser des Trichters', 'Diameter of the funnel')} /></Field></div>
  {:else if tk.b === 'hood'}
    <div class="grid2"><Field label={t('Loch für den Bohrer', 'Hole for the drill bit')} help={t('Mindestens 20 mm größer als der größte Bohrer und das Bohrfutter, damit der drehende Bohrer die Haube nicht erfasst.', 'At least 20 mm larger than the largest drill bit and the chuck, so that the spinning bit can\'t catch the hood.')}><NumberField bind:value={app.trunk.hole} min={TRUNK_LIMITS.hole[0]} max={TRUNK_LIMITS.hole[1]} step={5} label={t('Durchmesser des Lochs', 'Diameter of the hole')} /></Field></div>
  {:else if tk.b === 'nozzle'}
    <div class="seg wide trunk-noz" role="radiogroup" aria-label={t('Art der Düse', 'Type of nozzle')}>
      {#each NOZZLE_KINDS as k}
        <button role="radio" aria-checked={tk.nozzleKind === k.id} class:sel={tk.nozzleKind === k.id} onclick={() => (app.trunk.nozzleKind = k.id as TrunkNozzle)}>{k.title}</button>
      {/each}
    </div>
    <div class="grid2"><Field label={t('Länge', 'Length')}><NumberField bind:value={app.trunk.nozzleLength} min={TRUNK_LIMITS.nozzleLength[0]} max={TRUNK_LIMITS.nozzleLength[1]} step={5} label={t('Länge der Düse', 'Length of the nozzle')} /></Field></div>
  {:else if tk.b === 'pipe'}
    <div class="grid2"><Field label={t('Länge', 'Length')}><NumberField bind:value={app.trunk.pipeLen} min={TRUNK_LIMITS.pipeLen[0]} max={TRUNK_LIMITS.pipeLen[1]} step={5} label={t('Länge des Rohrs', 'Length of the pipe')} /></Field></div>
  {:else}
    <fieldset class="dia">
      <legend>{tk.b === 'male' ? t('Stecker (M)', 'Plug (M)') : t('Kupplung (F)', 'Coupling (F)')}</legend>
      <div class="dia-row">
        <div class="chips">{#each LABELS[tk.b === 'male' ? 'maleDiameterInner' : 'femaleDiameterInner'].presets as v}<button class="chip" class:sel={tk.bD === v} onclick={() => (app.trunk.bD = v)}>{v}</button>{/each}</div>
        <NumberField bind:value={app.trunk.bD} min={TRUNK_LIMITS.bD[0]} max={TRUNK_LIMITS.bD[1]} step={0.1} label={t('Innendurchmesser des Endstücks', 'Inner diameter of the end piece')} />
      </div>
    </fieldset>
  {/if}
  {#if tk.b === 'funnel' || tk.b === 'hood'}
    <div class="x-list">
      <div class="x-item">
        <label class="inline-check"><input type="checkbox" bind:checked={app.trunk.brush} /> {t('Nut für eine Bürstenleiste am Rand', 'Groove for a strip brush on the rim')}</label>
        <p class="hint">{t('Mit Bürste kann die Haube aufliegen und saugt viel besser. Streifenbürste mit etwa 2 mm Rücken.', 'With a brush the hood can rest on the work and extracts much better. Strip brush with a back of about 2 mm.')}</p>
      </div>
    </div>
  {/if}
  {#if app.trunkIssues.length}
    <ul class="tk-issues">
      {#each app.trunkIssues as w}
        <li class={w.level}>
          {w.text}
          {#if w.fix}<span class="fixes"><button type="button" class="fix" onclick={w.fix.set}>{w.fix.label}</button></span>{/if}
        </li>
      {/each}
    </ul>
  {/if}
  <ResetLink show={!app.trunkIsDefault} label={t('Saugrüssel auf Standard zurücksetzen', 'Reset suction arm to default')} onclick={() => app.resetTrunk()} />
{/if}

<style>
  /* fünf Arten in zwei Reihen (2 + 3), sonst passt „Schlauchhaken“ nicht */
  .holder-type { flex-wrap: wrap; }
  .holder-type button { flex: 1 1 50%; }
  .holder-type button:nth-child(n + 3) { flex-basis: 33.3%; }
  .holder-type button:nth-child(3) { border-left: 0; }
  .holder-type button:nth-child(n + 3) { border-top: 1px solid var(--line); }
  /* sechs Endstücke in zwei Reihen, fünf Düsen in zwei Reihen */
  .trunk-b, .trunk-noz { flex-wrap: wrap; }
  .trunk-b button { flex: 1 1 33.3%; }
  .trunk-b button:nth-child(4) { border-left: 0; }
  .trunk-b button:nth-child(n + 4) { border-top: 1px solid var(--line); }
  .trunk-noz button { flex: 1 1 33.3%; }
  .trunk-noz button:nth-child(4) { border-left: 0; }
  .trunk-noz button:nth-child(n + 4) { border-top: 1px solid var(--line); flex-basis: 50%; }
  .tk-issues { margin: 12px 0 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: 6px; font-size: 14px; }
  .tk-issues li { padding: 8px 12px; border-radius: 4px; border-left: 4px solid var(--signal); background: var(--warn-bg); }
  .tk-issues li.error { border-left-color: var(--err); background: var(--err-bg); color: var(--err-fg); }
</style>
