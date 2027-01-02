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
  import { DRILL } from '../../lib/osvac/drill';
  import { SWEEP, SWEEP_LIMITS, type SweepGrid } from '../../lib/osvac/sweep';
  import SweepFigure from '../SweepFigure.svelte';
  import { TRUNK_LIMITS, type TrunkEnd } from '../../lib/osvac/trunk';

  const TRUNK_ENDS = $derived<[TrunkEnd, string][]>([['ring', t('Ringhaube', 'Ring hood')], ['crescent', t('Sichelhaube', 'Crescent hood')], ['funnel', t('Trichter', 'Funnel')], ['flat', t('Flachdüse', 'Flat nozzle')]]);
  const TRUNK_HINTS: Record<TrunkEnd, () => string> = {
    ring: () => t('Liegt flach auf dem Werkstück, der Bohrer geht durch das Loch.', 'Lies flat on the workpiece; the bit goes through the hole.'),
    crescent: () => t('Wie die Ringhaube, aber vorne offen: Bohrer und Bohrstelle bleiben gut sichtbar.', 'Like the ring hood but open at the front: bit and drilling spot stay visible.'),
    funnel: () => t('Für alles, was von oben oder von der Seite abgesaugt wird.', 'For anything drawn off from above or from the side.'),
    flat: () => t('Breit und flach, für Ecken und zum Aufsaugen auf dem Tisch.', 'Wide and flat, for corners and for cleaning the table.'),
  };

  const SWEEP_GRIDS = $derived<[SweepGrid, string][]>([['off', t('Ohne Gitter', 'No grille')], ['with', t('Mit Gitter', 'With grille')], ['only', t('Nur Gitter', 'Grille only')]]);
  const SWEEP_HINTS: Record<SweepGrid, () => string> = {
    off: () => t('Späne und kleine Abschnitte gehen direkt durch. Ein Gitter kannst du später nachrüsten, die Führungen dafür sind immer dabei.', 'Chips and small offcuts go straight through. You can add a grille later; the guides for it are always included.'),
    with: () => t(`Loser Kamm vor der Öffnung, ${fmt(app.sweepLay.gridGap, 0)} mm zwischen den Zinken. Hält Holzstücke zurück, die das Rohr verstopfen könnten. Zum Reinigen nach oben herausziehen.`, `Loose comb in front of the opening, ${fmt(app.sweepLay.gridGap, 0)} mm between the teeth. Holds back pieces of wood that could clog the pipe. Pull it up to clean.`),
    only: () => t('Nur das Gitter zum Nachrüsten oder als Ersatz. Die Breite muss zu deiner Kehrdüse passen.', 'Only the grille, to add later or as a spare. The width must match your floor sweep.'),
  };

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
</script>

<h2>{app.kind.holder ? t('Halter', 'Holder') : t('Größen', 'Sizes')}</h2>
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
{:else if app.kind.helper}
  <p class="lead"><HelpToggle id="helperLabel" text={t('Die Lösehilfe hält die Kupplung oder den Stecker eines Schlauchadapters fest, damit man den Schlauchteil kräftig drehen kann. Die Zahl ist der Innendurchmesser in Millimetern.', 'The release tool holds the coupling or plug of a hose adapter so you can turn the hose part firmly. The number is the inner diameter in millimetres.')} /></p>
  <HelpText id="helperLabel" />
  <div class="checks helper-parts">
    <label><input type="checkbox" checked={app.helper.forF} disabled={app.helper.forF && !app.helper.forM} onchange={() => app.toggleHelper('forF')} /> {t('Für Kupplungen (FxxHyy): Block mit Stutzen', 'For couplings (FxxHyy): block with spigot')}</label>
    <label><input type="checkbox" checked={app.helper.forM} disabled={app.helper.forM && !app.helper.forF} onchange={() => app.toggleHelper('forM')} /> {t('Für Stecker (MxxHyy): Block mit Bohrung', 'For plugs (MxxHyy): block with bore')}</label>
  </div>
{:else if app.kind.drill}
  {@const g = app.drillDims}
  <p class="lead">{t('Der Bohrstaubfänger liegt beim Bohren flach an der Wand, der Bohrer geht durch das Loch. Der Sauger hält ihn fest und saugt den Staub direkt am Bohrloch ab. Die Zahl ist der Innendurchmesser des Anschlusses in Millimetern.', 'The drill dust catcher lies flat against the wall while drilling, and the bit goes through the hole. The vacuum holds it in place and draws the dust away right at the hole. The number is the inner diameter of the connection in millimetres.')}</p>
  <Field label={t('Anschluss', 'Connection')} help={t('Kupplung (F): der Schlauch kommt mit seinem Stecker hinein. Stecker (M): kommt in die Kupplung am Schlauch.', 'Coupling (F): the hose goes in with its plug. Plug (M): goes into the coupling on the hose.')}>
    <div class="seg wide" role="radiogroup" aria-label={t('Anschluss', 'Connection')}>
      <button type="button" role="radio" aria-checked={app.drill.port === 'female'} class:sel={app.drill.port === 'female'} onclick={() => (app.drill.port = 'female')}>{t('Kupplung (F)', 'Coupling (F)')}</button>
      <button type="button" role="radio" aria-checked={app.drill.port === 'male'} class:sel={app.drill.port === 'male'} onclick={() => (app.drill.port = 'male')}>{t('Stecker (M)', 'Plug (M)')}</button>
    </div>
  </Field>
  <Field label={t('Loch für den Bohrer (Ø mm)', 'Hole for the drill bit (Ø mm)')} help={t('Etwa 4–6 mm größer als der dickste Bohrer, den du nutzt. Durch den Spalt um den Bohrer strömt die Luft hinein und nimmt den Staub mit; ist er viel größer, saugt der Fänger schwächer.', 'About 4–6 mm larger than the thickest bit you use. Air flows in through the gap around the bit and carries the dust away; if it is much larger, the catcher draws less.')}>
    <NumberField bind:value={app.drill.hole} min={DRILL.holeMin} max={DRILL.holeMax} step={0.5} label={t('Ø des Lochs', 'Hole Ø')} />
  </Field>
  <p class="hint drill-sum">{t(`Der Schlauch geht unter ${90 - g.lay.beta}° zur Wand vom Bohrloch weg, so bleibt das Bohrfutter frei. Der Rand hat eine Nut, in die du bei Bedarf eine Dichtung einlegen kannst, z. B. eine Moosgummi-Rundschnur Ø4 mm. Fuß ${fmt(2 * g.lay.Rf, 0)} × ${fmt(g.lay.Xe + 2 * g.lay.Rf, 0)} mm.`, `The hose leaves at ${90 - g.lay.beta}° to the wall, away from the drill hole, so the chuck stays clear. The rim has a groove where you can add a seal if needed, e.g. a Ø4 mm foam rubber cord. Foot ${fmt(2 * g.lay.Rf, 0)} × ${fmt(g.lay.Xe + 2 * g.lay.Rf, 0)} mm.`)}</p>
{:else if app.kind.trunk}
  {@const g = app.trunkDims}
  {@const s = app.trunk}
  <p class="lead">{t('Der Saugrüssel besteht aus Kugelgliedern und bleibt stehen, wie du ihn biegst. Hinten kommt der Schlauch an, vorne sitzt eine Haube oder Düse.', 'The suction arm is made of ball joints and stays the way you bend it. The hose connects at the back; a hood or nozzle sits at the front.')}</p>
  <div class="checks helper-parts"><label><input type="checkbox" bind:checked={app.trunk.clamp} /> {t('Mit Schelle für eine runde Säule', 'With clamp for a round column')}</label></div>
  {#if s.clamp}
    <div class="grid2">
      <Field label={t('Ø der Säule', 'Ø of the column')} help={t('Außen an der Säule messen. Die Schelle ist für einen 1 mm dicken Gummistreifen innen gerechnet, trotzdem hier das Maß der Säule ohne Gummi eintragen.', 'Measure the outside of the column. The clamp allows for a 1 mm rubber strip inside, but enter the size of the column without rubber here.')}>
        <NumberField value={s.column || NaN} min={TRUNK_LIMITS.column[0]} max={TRUNK_LIMITS.column[1]} step={0.1} label={t('Ø der Säule', 'Ø of the column')} oncommit={(v) => (app.trunk.column = v)} />
      </Field>
      <Field label={t('Mehr Abstand', 'More distance')} help={t('Rückt den Rüssel weiter von der Säule weg, zum Beispiel wenn eine Zahnstange oder der Tisch im Weg ist. 0 ist am stabilsten.', 'Moves the arm further away from the column, for example if a rack or the table is in the way. 0 is the sturdiest.')}>
        <NumberField bind:value={app.trunk.dist} min={TRUNK_LIMITS.dist[0]} max={TRUNK_LIMITS.dist[1]} step={1} label={t('Mehr Abstand zur Säule', 'More distance to the column')} />
      </Field>
    </div>
  {/if}
  <div class="trunk-gap"><Field label={t('Endstück vorne', 'Front end')}>
    <div class="seg wide trunk-end" role="radiogroup" aria-label={t('Endstück vorne', 'Front end')}>
      {#each TRUNK_ENDS as [v, label]}
        <button type="button" role="radio" aria-checked={s.end === v} class:sel={s.end === v} onclick={() => (app.trunk.end = v)}>{label}</button>
      {/each}
    </div>
  </Field></div>
  <p class="hint">{TRUNK_HINTS[s.end]()}</p>
  <div class="grid2">
    {#if s.end === 'funnel'}
      <Field label={t('Ø vorne', 'Ø at front')}><NumberField bind:value={app.trunk.funnelD} min={TRUNK_LIMITS.funnelD[0]} max={TRUNK_LIMITS.funnelD[1]} step={1} label={t('Ø des Trichters', 'Ø of the funnel')} /></Field>
    {:else if s.end === 'flat'}
      <Field label={t('Breite', 'Width')}><NumberField bind:value={app.trunk.flatW} min={TRUNK_LIMITS.flatW[0]} max={TRUNK_LIMITS.flatW[1]} step={1} label={t('Breite der Flachdüse', 'Width of the flat nozzle')} /></Field>
    {:else}
      <Field label={t('Loch für den Bohrer', 'Hole for the bit')} help={t('Mindestens 20 mm größer als Bohrer und Bohrfutter. Passt das Futter durch das Loch, geht praktisch keine Bohrtiefe verloren.', 'At least 20 mm larger than the bit and the chuck. If the chuck fits through the hole, practically no drilling depth is lost.')}><NumberField bind:value={app.trunk.hole} min={TRUNK_LIMITS.hole[0]} max={TRUNK_LIMITS.hole[1]} step={1} label={t('Ø des Lochs', 'Hole Ø')} /></Field>
    {/if}
    <Field label={t('Anzahl der Glieder', 'Number of links')} help={t('Jedes Gelenk schwenkt bis 20°. Für einen engen Bogen braucht es mehr Glieder, dafür wird der Rüssel schwerer.', 'Each joint swivels up to 20°. A tight curve needs more links, but the arm gets heavier.')}><NumberField bind:value={app.trunk.links} min={TRUNK_LIMITS.links[0]} max={TRUNK_LIMITS.links[1]} step={1} unit={t('Stück', 'pcs')} label={t('Anzahl der Glieder', 'Number of links')} /></Field>
  </div>
  {#if app.trunkIssues.length}
    <ul class="trunk-issues">{#each app.trunkIssues as x}<li class={x.level}>{x.text}</li>{/each}</ul>
  {/if}
  <p class="hint">{t(`Glieder Ø${fmt(2 * g.j.ro, 0)} mm, Rüssel ohne Anschluss etwa ${fmt(g.length, 0)} mm lang.`, `Links Ø${fmt(2 * g.j.ro, 0)} mm, arm about ${fmt(g.length, 0)} mm long without the connection.`)}{#if g.hood}{' '}{t(`Die Haube ist am Bohrer ${fmt(g.hood.h, 0)} mm hoch und ${fmt(g.hood.width, 0)} mm breit.`, `The hood is ${fmt(g.hood.h, 0)} mm high at the bit and ${fmt(g.hood.width, 0)} mm wide.`)}{/if}</p>
  <div class="trunk-gap"><Field label={t('Anschluss', 'Connection')} help={t('Kupplung (F): der Schlauch kommt mit seinem Stecker hinein. Stecker (M): kommt in die Kupplung am Schlauch. Der Durchgang des Rüssels richtet sich nach dieser Größe.', 'Coupling (F): the hose goes in with its plug. Plug (M): goes into the coupling on the hose. The bore of the arm follows this size.')}>
    <div class="seg wide" role="radiogroup" aria-label={t('Anschluss', 'Connection')}>
      <button type="button" role="radio" aria-checked={s.port === 'female'} class:sel={s.port === 'female'} onclick={() => (app.trunk.port = 'female')}>{t('Kupplung (F)', 'Coupling (F)')}</button>
      <button type="button" role="radio" aria-checked={s.port === 'male'} class:sel={s.port === 'male'} onclick={() => (app.trunk.port = 'male')}>{t('Stecker (M)', 'Plug (M)')}</button>
    </div>
  </Field></div>
  <p class="hint drill-sum">{t('Die Größe unten ist der Innendurchmesser und zugleich der Durchgang im ganzen Rüssel.', 'The size below is the inner diameter and also the bore of the whole arm.')}</p>
{:else if app.kind.sweep}
  <p class="lead">{t('Die Kehrdüse steht an der Wand auf dem Boden. Du kehrst die Späne davor, öffnest den Schieber mit dem Fuß, und der Sauger holt sie weg. Oben kommt ein senkrechtes HT50-Rohr hinein (außen Ø50 mm).', 'The floor sweep stands on the floor against the wall. You sweep the chips in front of it, open the gate with your foot, and the vacuum takes them away. A vertical HT50 pipe (outside Ø50 mm) goes in at the top.')}</p>
  <SweepFigure grid={app.sweep.grid !== 'off'} />
  <div class="grid2">
    <Field label={t('Breite der Öffnung', 'Opening width')} help={t(`Die Öffnung ist ${SWEEP.mouth} mm hoch. Schmaler saugt kräftiger und passt auf kleinere Druckbetten, breiter kehrt sich bequemer. Außen ist die Düse 8 mm breiter: 236 mm passen auf ein Druckbett mit 256 mm, 200 mm auf eines mit 220 mm.`, `The opening is ${SWEEP.mouth} mm high. Narrower draws more strongly and fits smaller print beds; wider is easier to sweep into. Outside, the nozzle is 8 mm wider: 236 mm fits a 256 mm print bed, 200 mm one with 220 mm.`)}>
      <NumberField bind:value={app.sweep.width} min={SWEEP_LIMITS.width[0]} max={SWEEP_LIMITS.width[1]} step={1} label={t('Breite der Öffnung', 'Opening width')} />
    </Field>
  </div>
  <Field label={t('Gitter', 'Grille')}>
    <div class="seg wide" role="radiogroup" aria-label={t('Gitter', 'Grille')}>
      {#each SWEEP_GRIDS as [v, label]}
        <button type="button" role="radio" aria-checked={app.sweep.grid === v} class:sel={app.sweep.grid === v} onclick={() => (app.sweep.grid = v)}>{label}</button>
      {/each}
    </div>
  </Field>
  <p class="hint">{SWEEP_HINTS[app.sweep.grid]()}</p>
  {#if app.sweep.grid !== 'only'}
    <p class="hint">{t(`Die Düse ist ${fmt(app.sweepLay.outer, 0)} mm breit, die Trittflächen reichen bis ${fmt(app.sweepLay.treadTop, 0)} mm über den Boden. Gedacht für einen Werkstattsauger. In der Vorschau steht die Düse kopfüber, so wird sie gedruckt.`, `The nozzle is ${fmt(app.sweepLay.outer, 0)} mm wide; the treads reach ${fmt(app.sweepLay.treadTop, 0)} mm above the floor. Intended for a workshop vacuum. In the preview the nozzle stands upside down, as it is printed.`)}</p>
  {/if}
  <ResetLink show={!app.sweepIsDefault} label={t('Kehrdüse auf Standard zurücksetzen', 'Reset floor sweep to default')} onclick={() => app.resetSweep()} />
{:else if app.kind.cap}
  <p class="lead">{t('Der Stopfen verschließt eine Kupplung, die Kappe einen Stecker. Die Zahl ist der Innendurchmesser in Millimetern.', 'The stopper closes a coupling, the cap closes a plug. The number is the inner diameter in millimetres.')}</p>
  <div class="checks helper-parts">
    <label><input type="checkbox" checked={app.cap.forF} disabled={app.cap.forF && !app.cap.forM} onchange={() => app.toggleCap('forF')} /> {t('Stopfen für eine Kupplung (F)', 'Stopper for a coupling (F)')}</label>
    <label><input type="checkbox" checked={app.cap.forM} disabled={app.cap.forM && !app.cap.forF} onchange={() => app.toggleCap('forM')} /> {t('Kappe für einen Stecker (M)', 'Cap for a plug (M)')}</label>
    <label><input type="checkbox" bind:checked={app.cap.eye} /> {t('Öse für ein Band', 'Eye for a cord')}</label>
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

{#if app.kind.machine}
  {@const m = app.machine}
  <h3 class="sub">{t('Stutzen am Gerät', 'Port on the device')}</h3>
  <div class="seg wide" role="radiogroup" aria-label={t('Befestigung', 'Mounting')}>
    <button role="radio" aria-checked={m.mode === 'over'} class:sel={m.mode === 'over'} onclick={() => app.setMode('over')}>{t('Adapter kommt über den Stutzen', 'Adapter goes over the port')}</button>
    <button role="radio" aria-checked={m.mode === 'into'} class:sel={m.mode === 'into'} onclick={() => app.setMode('into')}>{t('Adapter kommt in die Öffnung', 'Adapter goes into the opening')}</button>
  </div>
  <MeasureFigure mode={m.mode} stop={m.stop} />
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
  {#if m.mode === 'into'}
    <label class="inline-check"><input type="checkbox" bind:checked={app.machine.stop} /> {t('Rand außen, damit der Adapter nicht zu tief rutscht', 'Outer rim so the adapter doesn\'t slip in too far')}</label>
    {#if m.stop}<p class="hint">{t('Der Rand steht rundum 3 mm über und ist unten schräg, damit er ohne Stützen druckt. Der Adapter wird 5 mm länger, die Stecktiefe bleibt gleich.', 'The rim sticks out 3 mm all round and is sloped underneath so it prints without supports. The adapter gets 5 mm longer, the insertion depth stays the same.')}</p>{/if}
  {/if}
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

<style>
  /* wie .lead vor den Größen: Abstand zur Überschrift darunter */
  .drill-sum { margin-bottom: 22px; }
  .trunk-gap { margin-top: 18px; }
  .trunk-end { flex-wrap: wrap; }
  .trunk-end button { flex: 1 1 50%; }
  .trunk-issues { margin: 14px 0 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: 6px; font-size: 14px; }
  .trunk-issues li { padding: 8px 12px; border-radius: 4px; border-left: 4px solid var(--signal); background: var(--warn-bg); }
  .trunk-issues li.error { border-left-color: var(--err); background: var(--err-bg); color: var(--err-fg); }
  /* fünf Arten in zwei Reihen (2 + 3), sonst passt „Schlauchhaken“ nicht */
  .holder-type { flex-wrap: wrap; }
  .holder-type button { flex: 1 1 50%; }
  .holder-type button:nth-child(n + 3) { flex-basis: 33.3%; }
  .holder-type button:nth-child(3) { border-left: 0; }
  .holder-type button:nth-child(n + 3) { border-top: 1px solid var(--line); }
</style>
