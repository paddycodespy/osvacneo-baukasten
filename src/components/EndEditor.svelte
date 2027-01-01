<script lang="ts">
  import { t, getLang } from '../lib/i18n';
  /**
   * Ende B bzw. Ende C des Freiform-Adapters: Gerät (Stutzen, Öffnung, Flansch) oder Anschluss von osVAC neo.
   * Gleiche Oberfläche für beide Enden; tag bestimmt Beschriftungen und Texte.
   */
  import NumberField from './NumberField.svelte';
  import Field from './Field.svelte';
  import SectionEditor from './SectionEditor.svelte';
  import MeasureFigure from './MeasureFigure.svelte';
  import FlangeFigure from './FlangeFigure.svelte';
  import HelpToggle from './HelpToggle.svelte';
  import HelpText from './HelpText.svelte';
  import ResetLink from './ResetLink.svelte';
  import NotchFigure from './NotchFigure.svelte';
  import IssueList from './IssueList.svelte';
  import { NOZZLE, SLOT_SHAPES, SEAL, AUTO_HOLE_D, flangeGeom, flangeDefaults, flangeMinRim, flangeExtent, BRIM_FROM, type EndSpec, type Fix, type Issue, type FlangeLayout, type DeviceEnd } from '../lib/osvac/freeform';

  let {
    end = $bindable(),
    wall,
    tag,
    issues = [],
    apply,
    onflange,
    transition = true,
  }: { end: EndSpec; wall: number; tag: 'B' | 'C'; issues?: Issue[]; apply: (fx: Fix) => void; onflange?: () => void; transition?: boolean } = $props();

  const SIZES = [25, 32, 36, 40, 50];
  const fmt = (v: number, d = 1) => v.toLocaleString(getLang() === 'en' ? 'en-GB' : 'de-DE', { maximumFractionDigits: d });

  /** Extras am Gerät: anfangs offen, wenn schon welche gewählt sind; danach so, wie der Nutzer es aufklappt */
  const anyExtra = (d: DeviceEnd) => (d.mode === 'flange' ? d.seal : d.ribs || d.holes || (d.mode === 'over' && ((d.slots && SLOT_SHAPES.has(d.section.shape)) || d.notch)));
  let extrasOpen = $state(anyExtra(end.device));

  const isFlange = $derived(end.type === 'device' && end.device.mode === 'flange');
  function setDeviceMode(m: DeviceEnd['mode']) {
    end.device.mode = m;
    if (m === 'flange') onflange?.();
  }
  /** Werte des Lochbilds nach Maß (für den Vergleich mit der Vorbelegung) */
  const CUSTOM = ['plateW', 'plateH', 'holeX', 'holeY', 'holeNX', 'holeNY', 'plateD', 'holeCircle', 'holeN', 'triCircle', 'holeD'] as const;
  const customKey = (o: Partial<DeviceEnd>) => JSON.stringify(CUSTOM.map((k) => o[k]));
  /** zuletzt vorbelegte Werte: solange nichts von Hand geändert wurde, laufen sie mit der Öffnung mit */
  let prefilled: string | null = null;
  const freshDefaults = $derived(isFlange && end.device.flangeLayout !== 'auto' ? flangeDefaults(end.device, wall) : null);
  function refill() {
    if (!freshDefaults) return;
    Object.assign(end.device, freshDefaults);
    prefilled = customKey(freshDefaults);
  }
  $effect(() => {
    const d = freshDefaults;
    if (!d || prefilled === null) return;
    const cur = customKey(end.device);
    if (cur === prefilled && customKey(d) !== cur) refill();
  });
  /** Lochbild nach Maß passt nicht mehr zur Öffnung (von Hand geändert): Link zum neu Vorschlagen */
  const stale = $derived(!!freshDefaults && customKey(end.device) !== customKey(freshDefaults));
  /** Lochbild wechseln: Werte nach Maß aus dem automatischen Flansch vorbelegen */
  function setLayout(l: FlangeLayout) {
    const dv = end.device;
    if (l !== 'auto' && dv.flangeLayout === 'auto') {
      const d = flangeDefaults(dv, wall);
      Object.assign(dv, d);
      prefilled = customKey(d);
    }
    dv.flangeLayout = l;
  }
  /** Dichtung braucht etwas mehr Rand: beim Anhaken bzw. breiteren Band passend vergrößern */
  function setSeal(on: boolean, w = end.device.sealW) {
    const dv = end.device;
    dv.seal = on;
    dv.sealW = w;
    if (on && dv.flangeLayout === 'auto') dv.flangeRim = Math.max(dv.flangeRim, flangeMinRim(wall, true, w));
  }
  const flange = $derived(isFlange ? flangeGeom(end.device, wall, false) : null);
  /** Kreis am Gerät: „Ø in der Tiefe“ läuft mit „Ø vorne“ mit, solange beide gleich waren (neu ansetzen, wenn ein anderer Aufbau geladen wird) */
  let seenDev: DeviceEnd | null = null;
  let lastFront = 0;
  let lastShape = '';
  $effect(() => {
    const dv = end.device;
    const d = dv.section.d, shape = dv.section.shape;
    if (dv !== seenDev) {
      seenDev = dv;
      lastFront = d;
      lastShape = shape;
      return;
    }
    if (Math.abs(dv.dDepth - lastFront) < 1e-9) dv.dDepth = d;
    lastFront = d;
    /** Zugabe am Gerät: rund 0,2 mm, eckig 0,4 mm (eckige Formen schrumpfen in den Ecken stärker). Nur, solange der Standard drinsteht. */
    if (shape !== lastShape) {
      const want = (s: string) => (s === 'circle' ? 0.2 : 0.4);
      if (Math.abs(dv.allowance - want(lastShape)) < 1e-9) dv.allowance = want(shape);
      lastShape = shape;
    }
  });
</script>

{#snippet chipsWithField(values: number[], get: () => number, set: (v: number) => void)}
  <div class="chips">
    {#each values as v}<button type="button" class="chip" class:sel={get() === v} onclick={() => set(v)}>{v}°</button>{/each}
  </div>
{/snippet}

{#snippet sizeChips(get: () => number, set: (v: number) => void)}
  <div class="chips">{#each SIZES as v}<button type="button" class="chip" class:sel={get() === v} onclick={() => set(v)}>{v}</button>{/each}</div>
{/snippet}

<div class="seg wide" role="radiogroup" aria-label={t(`Ende ${tag}`, `End ${tag}`)}>
  <button type="button" role="radio" aria-checked={end.type === 'device'} class:sel={end.type === 'device'} onclick={() => (end.type = 'device')}>{t('Gerät', 'Device')}</button>
  <button type="button" role="radio" aria-checked={end.type === 'female'} class:sel={end.type === 'female'} onclick={() => (end.type = 'female')}>{t('Kupplung (F)', 'Coupling (F)')}</button>
  <button type="button" role="radio" aria-checked={end.type === 'male'} class:sel={end.type === 'male'} onclick={() => (end.type = 'male')}>{t('Stecker (M)', 'Plug (M)')}</button>
  <!-- „Düse“ nur, wenn die Kette aus der Saugdüse übernommen wurde: von Hand lässt sich eine Düse hier nicht sinnvoll formen -->
  {#if tag === 'B' && end.type === 'nozzle'}
    <button type="button" role="radio" aria-checked="true" class="sel">{t('Düse', 'Nozzle')}</button>
  {/if}
</div>
{#if end.type === 'nozzle' && end.tip}
  {@const tp = end.tip}
  <div class="seg wide" role="radiogroup" aria-label={t('Spitze', 'Tip')}>
    <button type="button" role="radio" aria-checked={tp.angle === 0} class:sel={tp.angle === 0} onclick={() => (tp.angle = 0)}>{t('Gerade', 'Straight')}</button>
    <button type="button" role="radio" aria-checked={tp.angle > 0} class:sel={tp.angle > 0} onclick={() => (tp.angle = tp.angle > 0 ? tp.angle : 45)}>{t('Schräg', 'Slanted')}</button>
  </div>
  <p class="hint">{t('Offenes Ende als Düsenspitze. Beim Drucken steht Anschluss A auf dem Bett, die Spitze zeigt nach oben.', 'Open end as a nozzle tip. When printing, connection A stands on the bed and the tip points up.')}</p>
  {#if tp.angle > 0}
    <div class="grid2 top">
      <Field label={t('Schräge', 'Slope')} help={t(`Winkel der schrägen Spitze gegen einen geraden Schnitt, höchstens ${NOZZLE.maxAngle}°.`, `Angle of the slanted tip relative to a straight cut, at most ${NOZZLE.maxAngle}°.`)}>
        <NumberField bind:value={tp.angle} min={0} max={NOZZLE.maxAngle} step={5} unit="°" label={t('Schräge der Spitze', 'Slope of the tip')} />
      </Field>
      <Field label={t('Schräge über', 'Slope across')} help={t('Über die breite Seite wird die Spitze lang und flach (Fugendüse), über die schmale Seite kurz (Breit- oder Bodendüse). Nach einem Bogen zeigt „andersherum“ die lange Seite nach innen statt nach außen.', 'Across the wide side the tip becomes long and flat (crevice nozzle), across the narrow side short (wide or floor nozzle). After a bend, "reversed" makes the long side point inwards instead of outwards.')}>
        <div class="seg wide" role="radiogroup" aria-label={t('Schräge über', 'Slope across')}>
          <button type="button" role="radio" aria-checked={tp.dir % 180 === 0} class:sel={tp.dir % 180 === 0} onclick={() => (tp.dir = tp.dir >= 180 ? 180 : 0)}>{t('breite Seite', 'wide side')}</button>
          <button type="button" role="radio" aria-checked={tp.dir % 180 !== 0} class:sel={tp.dir % 180 !== 0} onclick={() => (tp.dir = tp.dir >= 180 ? 270 : 90)}>{t('schmale Seite', 'narrow side')}</button>
        </div>
      </Field>
    </div>
    <label class="inline-check"><input type="checkbox" checked={tp.dir >= 180} onchange={(e) => (tp.dir = (tp.dir % 180) + (e.currentTarget.checked ? 180 : 0))} /> {t('andersherum', 'reversed')}</label>
  {/if}
  <IssueList list={issues} {apply} />
  <div class="extras nz">
    <div class="x-item">
      <label class="inline-check"><input type="checkbox" checked={tp.ring} disabled={tp.brush} onchange={(e) => (tp.ring = e.currentTarget.checked)} /> {t('Schutzring an der Spitze', 'Protective rim at the tip')}</label>
      <p class="hint">{t('Dickerer Rand an der Spitze, schont Möbel und bricht nicht so leicht ab.', 'Thicker rim at the tip, protects furniture and doesn\'t break off as easily.')}</p>
    </div>
    <div class="x-item">
      <label class="inline-check"><input type="checkbox" checked={tp.brush} onchange={(e) => { tp.brush = e.currentTarget.checked; if (tp.brush) tp.ring = true; }} /> {t('Nut für eine Bürstenleiste', 'Groove for a brush strip')}</label>
      <p class="hint">{t('Rille rundum im Rand zum Einkleben einer Streifenbürste. Der Rand wird dafür dicker.', 'Groove all round the rim for gluing in a strip brush. The rim becomes thicker for this.')}</p>
    </div>
  </div>
{/if}
{#if end.type === 'device'}
  <div class="seg wide" role="radiogroup" aria-label={t('Befestigung am Gerät', 'Mounting on the device')}>
    <button type="button" role="radio" aria-checked={end.device.mode === 'over'} class:sel={end.device.mode === 'over'} onclick={() => setDeviceMode('over')}>{t('Über den Stutzen', 'Over the port')}</button>
    <button type="button" role="radio" aria-checked={end.device.mode === 'into'} class:sel={end.device.mode === 'into'} onclick={() => setDeviceMode('into')}>{t('In die Öffnung', 'Into the opening')}</button>
    <button type="button" role="radio" aria-checked={end.device.mode === 'flange'} class:sel={end.device.mode === 'flange'} onclick={() => setDeviceMode('flange')}>{t('Mit Flansch', 'With flange')}</button>
  </div>
  {#if end.device.mode === 'flange'}
  {@const dv = end.device}
  <FlangeFigure seal={dv.seal} />
  <SectionEditor bind:section={dv.section} label={t('Form der Öffnung', 'Shape of the opening')} measure="into" />
  <div class="grid2">
    {#if dv.flangeLayout === 'auto'}
      <Field label={t('Rand', 'Rim')} help={t('So breit steht die Platte rund um die Öffnung über. Darin sitzen die Schraubenlöcher.', 'How far the plate projects around the opening. The screw holes sit in it.')}>
        <NumberField bind:value={dv.flangeRim} min={10} max={80} step={1} label={t('Rand des Flanschs', 'Flange rim')} />
      </Field>
    {/if}
    <Field label={t('Dicke', 'Thickness')} help={t('Dicke der Platte. 5 mm sind stabil, bei großen Platten eher 6 bis 8 mm.', 'Thickness of the plate. 5 mm is sturdy; for large plates rather 6 to 8 mm.')}>
      <NumberField bind:value={dv.flangeT} min={3} max={15} step={0.5} label={t('Dicke des Flanschs', 'Flange thickness')} />
    </Field>
  </div>
  <p class="hint">
    {t(
      `${flange?.holes.length ? `${flange.holes.length} Löcher` : 'Löcher'} Ø${fmt(dv.flangeLayout === 'auto' ? AUTO_HOLE_D : dv.holeD)} mm mit Senkung für Senkkopfschrauben${dv.flangeLayout === 'auto' ? ' M4, automatisch verteilt' : ''}.`,
      `${flange?.holes.length ? `${flange.holes.length} holes` : 'Holes'} Ø${fmt(dv.flangeLayout === 'auto' ? AUTO_HOLE_D : dv.holeD)} mm with countersink for countersunk screws${dv.flangeLayout === 'auto' ? ' M4, spread automatically' : ''}.`,
    )}
    {tag === 'B' ? t('Der Flansch liegt beim Drucken unten auf dem Bett, so geht es ohne Stützen.', 'The flange lies on the bed when printing, so no supports are needed.') : t('Der Flansch steht beim Drucken schräg in der Luft und braucht Stützen. Besser wäre er an Ende B.', 'The flange sticks out at an angle when printing and needs supports. It would be better at end B.')}{#if flange && !flange.errors.length && flangeExtent(dv, wall) >= BRIM_FROM} {t('Bei dieser Plattengröße im Slicer einen Brim einschalten, damit die Ecken flach bleiben.', 'With a plate this size, turn on a brim in the slicer so the corners stay flat.')}{/if}
  </p>
  <IssueList list={issues} {apply} />
  <details class="more" bind:open={extrasOpen}>
    <summary>Extras <small>{t('Dichtung', 'Seal')}</small></summary>
    <div class="more-body extras">
      <div class="x-item">
        <label class="inline-check"><input type="checkbox" checked={dv.seal} onchange={(e) => setSeal(e.currentTarget.checked)} /> {t('Nut für ein Dichtband', 'Groove for sealing tape')}</label>
        <p class="hint">{t(`Eine flache Nut rund um die Öffnung auf der Seite zum Gerät, ${fmt(SEAL.depth)} mm tief, für selbstklebendes Moosgummi-Dichtband (etwa 3 mm dick). So zieht der Flansch keine Nebenluft.`, `A shallow groove around the opening on the device side, ${fmt(SEAL.depth)} mm deep, for self-adhesive foam rubber sealing tape (about 3 mm thick). That way the flange doesn't draw in leakage air.`)}</p>
        {#if dv.seal}
          <Field label={t('Breite des Dichtbands', 'Width of the sealing tape')}>
            <div class="seg wide" role="radiogroup" aria-label={t('Breite des Dichtbands', 'Width of the sealing tape')}>
              {#each SEAL.widths as w}
                <button type="button" role="radio" aria-checked={dv.sealW === w} class:sel={dv.sealW === w} onclick={() => setSeal(true, w)}>{fmt(w)} mm</button>
              {/each}
            </div>
          </Field>
        {/if}
      </div>
    </div>
  </details>
  <details class="more">
    <summary>{t('Feineinstellungen', 'Fine settings')} <small>{t('Lochbild nach Maß, Übergang', 'custom hole pattern, transition')}</small></summary>
    <div class="more-body">
      <Field label={t('Lochbild', 'Hole pattern')} help={t('Automatisch: die Platte folgt der Öffnung, die Löcher setzt das Programm. Nach Maß: wenn am Gerät schon Gewindelöcher sind, Platte und Lochabstand selbst angeben.', 'Automatic: the plate follows the opening and the program places the holes. Custom: if the device already has threaded holes, enter the plate and hole spacing yourself.')}>
        <div class="seg wide" role="radiogroup" aria-label={t('Lochbild', 'Hole pattern')}>
          <button type="button" role="radio" aria-checked={dv.flangeLayout === 'auto'} class:sel={dv.flangeLayout === 'auto'} onclick={() => setLayout('auto')}>{t('Automatisch', 'Automatic')}</button>
          <button type="button" role="radio" aria-checked={dv.flangeLayout === 'rect'} class:sel={dv.flangeLayout === 'rect'} onclick={() => setLayout('rect')}>{t('Rechteckig', 'Rectangular')}</button>
          <button type="button" role="radio" aria-checked={dv.flangeLayout === 'round'} class:sel={dv.flangeLayout === 'round'} onclick={() => setLayout('round')}>{t('Rund', 'Round')}</button>
          <button type="button" role="radio" aria-checked={dv.flangeLayout === 'tri'} class:sel={dv.flangeLayout === 'tri'} onclick={() => setLayout('tri')}>{t('Dreieck', 'Triangle')}</button>
        </div>
      </Field>
      {#if dv.flangeLayout === 'rect'}
        <div class="grid2">
          <Field label={t('Breite der Platte', 'Plate width')}><NumberField bind:value={dv.plateW} min={20} max={300} step={1} label={t('Breite der Platte', 'Plate width')} /></Field>
          <Field label={t('Höhe der Platte', 'Plate height')}><NumberField bind:value={dv.plateH} min={20} max={300} step={1} label={t('Höhe der Platte', 'Plate height')} /></Field>
          <Field label={t('Lochabstand waagerecht', 'Hole spacing horizontal')} help={t('Abstand der Lochmitten, an der Breite gemessen.', 'Distance between hole centres, measured along the width.')}><NumberField bind:value={dv.holeX} min={0} max={290} step={0.5} label={t('Lochabstand waagerecht', 'Hole spacing horizontal')} /></Field>
          <Field label={t('Lochabstand senkrecht', 'Hole spacing vertical')} help={t('Abstand der Lochmitten, an der Höhe gemessen.', 'Distance between hole centres, measured along the height.')}><NumberField bind:value={dv.holeY} min={0} max={290} step={0.5} label={t('Lochabstand senkrecht', 'Hole spacing vertical')} /></Field>
          <Field label={t('Löcher waagerecht', 'Holes horizontal')} help={t('Wie viele Löcher entlang der Breite sitzen, die Ecken mitgezählt.', 'How many holes sit along the width, counting the corners.')}><NumberField bind:value={dv.holeNX} min={2} max={6} step={1} unit="" label={t('Löcher waagerecht', 'Holes horizontal')} /></Field>
          <Field label={t('Löcher senkrecht', 'Holes vertical')} help={t('Wie viele Löcher entlang der Höhe sitzen, die Ecken mitgezählt.', 'How many holes sit along the height, counting the corners.')}><NumberField bind:value={dv.holeNY} min={2} max={6} step={1} unit="" label={t('Löcher senkrecht', 'Holes vertical')} /></Field>
          <Field label={t('Loch-Ø', 'Hole Ø')} help={t('4,5 mm für M4, 5,5 mm für M5, 3,4 mm für M3. Die Senkung passt sich an.', '4.5 mm for M4, 5.5 mm for M5, 3.4 mm for M3. The countersink adapts.')}><NumberField bind:value={dv.holeD} min={2} max={10} step={0.1} label={t('Loch-Durchmesser', 'Hole diameter')} /></Field>
        </div>
        <p class="hint">{t(`${flange?.holes.length ?? 4} Löcher, gleichmäßig auf dem Rand des Lochbilds verteilt.`, `${flange?.holes.length ?? 4} holes, spread evenly along the edge of the hole pattern.`)}</p>
      {:else if dv.flangeLayout === 'round'}
        <div class="grid2">
          <Field label={t('Platten-Ø', 'Plate Ø')}><NumberField bind:value={dv.plateD} min={20} max={300} step={1} label={t('Durchmesser der Platte', 'Plate diameter')} /></Field>
          <Field label={t('Lochkreis-Ø', 'Bolt circle Ø')} help={t('Durchmesser des Kreises durch die Lochmitten.', 'Diameter of the circle through the hole centres.')}><NumberField bind:value={dv.holeCircle} min={5} max={290} step={0.5} label={t('Lochkreis-Durchmesser', 'Bolt circle diameter')} /></Field>
          <Field label={t('Anzahl Löcher', 'Number of holes')}><NumberField bind:value={dv.holeN} min={2} max={16} step={1} unit="" label={t('Anzahl der Löcher', 'Number of holes')} /></Field>
          <Field label={t('Loch-Ø', 'Hole Ø')} help={t('4,5 mm für M4, 5,5 mm für M5, 3,4 mm für M3. Die Senkung passt sich an.', '4.5 mm for M4, 5.5 mm for M5, 3.4 mm for M3. The countersink adapts.')}><NumberField bind:value={dv.holeD} min={2} max={10} step={0.1} label={t('Loch-Durchmesser', 'Hole diameter')} /></Field>
        </div>
      {:else if dv.flangeLayout === 'tri'}
        <div class="grid2">
          <Field label={t('Lochkreis-Ø', 'Bolt circle Ø')} help={t('Durchmesser des Kreises durch die drei Lochmitten. Die Platte wächst mit: um jedes Loch bleibt ein runder Rand.', 'Diameter of the circle through the three hole centres. The plate grows with it: a round rim remains around each hole.')}><NumberField bind:value={dv.triCircle} min={5} max={290} step={0.5} label={t('Lochkreis-Durchmesser', 'Bolt circle diameter')} /></Field>
          <Field label={t('Loch-Ø', 'Hole Ø')} help={t('4,5 mm für M4, 5,5 mm für M5, 3,4 mm für M3. Die Senkung passt sich an.', '4.5 mm for M4, 5.5 mm for M5, 3.4 mm for M3. The countersink adapts.')}><NumberField bind:value={dv.holeD} min={2} max={10} step={0.1} label={t('Loch-Durchmesser', 'Hole diameter')} /></Field>
        </div>
        <p class="hint">{t('Abgerundetes Dreieck mit einem Loch in jeder Ecke. Mit „Drehung“ zeigen die Ecken in die passende Richtung.', 'Rounded triangle with a hole in each corner. Use "Rotation" to point the corners in the right direction.')}</p>
      {/if}
      {#if dv.flangeLayout !== 'auto' && stale}
        <div class="refill-row">
          <ResetLink show label={t('Platte und Löcher neu vorschlagen', 'Suggest plate and holes again')} onclick={refill} />
          <HelpToggle id="refill" />
        </div>
        <HelpText id="refill" />
      {/if}
      <div class="grid2">
        {#if transition}
          <Field label={t('Übergangslänge', 'Transition length')} help={t('Strecke, auf der die Form der Bausteine in die Form der Öffnung übergeht. Länger ist flacher und lässt sich besser drucken.', 'Distance over which the shape of the blocks changes into the shape of the opening. Longer is flatter and prints better.')}>
            <NumberField bind:value={end.transition} min={2} max={150} step={1} label={t('Übergangslänge zum Flansch', 'Transition length to the flange')} />
          </Field>
        {/if}
        {#if dv.section.shape !== 'circle' || dv.flangeLayout === 'rect' || dv.flangeLayout === 'tri'}
          <Field label={t('Drehung', 'Rotation')} help={t('Dreht Öffnung und Platte um die Mitte, falls sie schräg zum Rest des Adapters stehen.', 'Rotates the opening and plate around the centre in case they are at an angle to the rest of the adapter.')}>
            <NumberField bind:value={dv.rot} min={-180} max={180} step={5} unit="°" label={t('Drehung des Flanschs', 'Flange rotation')} />
          </Field>
        {/if}
      </div>
    </div>
  </details>
  {:else}
  <MeasureFigure mode={end.device.mode} round={end.device.section.shape === 'circle'} stop={end.device.collar} />
  <SectionEditor
    bind:section={end.device.section}
    bind:depth={end.device.dDepth}
    label={end.device.mode === 'over' ? t('Form des Stutzens', 'Shape of the port') : t('Form der Öffnung', 'Shape of the opening')}
    measure={end.device.mode}
  />
  <div class="grid2">
    <Field label={t('Tiefe', 'Depth')} help={t(`Wie weit der Adapter ${end.device.mode === 'over' ? 'über den Stutzen geht' : 'in die Öffnung reicht'}. 20 bis 30 mm halten gut.`, `How far the adapter ${end.device.mode === 'over' ? 'goes over the port' : 'reaches into the opening'}. 20 to 30 mm hold well.`)}>
      <NumberField bind:value={end.device.length} min={5} max={150} step={1} label={t('Steckweg', 'Insertion depth')} />
    </Field>
  </div>
  {#if end.device.mode === 'into'}
    <label class="inline-check"><input type="checkbox" bind:checked={end.device.collar} /> {t('Rand außen, damit der Adapter nicht zu tief rutscht', 'Outer rim so the adapter doesn\'t slip in too far')}</label>
  {/if}
  <IssueList list={issues} {apply} />
  {@const dv = end.device}
  {@const over = dv.mode === 'over'}
  <details class="more" bind:open={extrasOpen}>
    <summary>Extras <small>{over ? (SLOT_SHAPES.has(dv.section.shape) ? t('Rippen, Schlitze, Schrauben, Aussparung', 'ribs, slots, screws, notch') : t('Rippen, Schrauben, Aussparung', 'ribs, screws, notch')) : t('Rippen, Schrauben', 'ribs, screws')}</small></summary>
    <div class="more-body extras">
      <div class="x-item">
        <label class="inline-check"><input type="checkbox" bind:checked={dv.ribs} /> {t('Klemmrippen für festen Sitz', 'Crush ribs for a tight fit')}</label>
        <p class="hint">{t(`Schmale Rippen ${over ? 'innen' : 'außen'}, die sich beim ${over ? 'Aufstecken' : 'Einstecken'} etwas zusammendrücken. Hilft, wenn der ${over ? 'Stutzen' : 'Rand der Öffnung'} nicht genau rund ist oder der Adapter sonst wackelt.`, `Narrow ribs on the ${over ? 'inside' : 'outside'} that compress slightly when ${over ? 'pushed on' : 'pushed in'}. Helps if the ${over ? 'port' : 'edge of the opening'} isn't perfectly round or the adapter would otherwise wobble.`)}</p>
      </div>
      {#if over && SLOT_SHAPES.has(dv.section.shape)}
        <div class="x-item">
          <label class="inline-check"><input type="checkbox" bind:checked={dv.slots} /> {t('Schlitze für eine Schlauchschelle', 'Slots for a hose clamp')}</label>
          <p class="hint">{t('Schlitze vom offenen Rand her, Anzahl und Größe passend zum Adapter. Eine Schelle außen drückt den Adapter dann fest auf den Stutzen.', 'Slots from the open edge, number and size to suit the adapter. A clamp on the outside then presses the adapter firmly onto the port.')}</p>
        </div>
      {/if}
      <div class="x-item">
        <label class="inline-check"><input type="checkbox" bind:checked={dv.holes} /> {t('Löcher für Schrauben', 'Holes for screws')}</label>
        <p class="hint">{over ? t('Ø4 mm mit Senkung, für kleine Senkkopfschrauben in den Stutzen.', 'Ø4 mm with countersink, for small countersunk screws into the port.') : t('Ø3,2 mm zum Vorbohren: Schrauben von außen durch das Gerät in den Adapter drehen.', 'Ø3.2 mm for pre-drilling: drive screws from outside through the device into the adapter.')} {dv.section.shape === 'circle' || dv.section.shape === 'ellipse' ? t('3 Löcher, gleichmäßig verteilt.', '3 holes, spread evenly.') : t('Je ein Loch mittig auf den geraden Seiten.', 'One hole in the middle of each straight side.')}</p>
      </div>
      {#if over}
        <div class="x-item">
          <label class="inline-check"><input type="checkbox" bind:checked={dv.notch} /> {t('Aussparung am Rand', 'Notch at the rim')}</label>
          <p class="hint">{t('Ein Ausschnitt am offenen Rand, zum Beispiel für einen Schalter oder eine Lasche am Gerät. Liegt dieses Ende beim Drucken unten, überbrückt der Drucker die Aussparung, bis etwa 25 mm Breite geht das ohne Stützen.', 'A cut-out at the open edge, for example for a switch or a tab on the device. If this end is at the bottom when printing, the printer bridges the notch; up to about 25 mm wide this works without supports.')}</p>
          {#if dv.notch}
            <div class="grid2">
              <Field label={t('Breite', 'Width')}><NumberField bind:value={dv.notchW} min={3} max={150} step={1} label={t('Breite der Aussparung', 'Notch width')} /></Field>
              <Field label={t('Tiefe', 'Depth')} help={t('Wie weit die Aussparung vom Rand in den Adapter reicht.', 'How far the notch reaches from the edge into the adapter.')}><NumberField bind:value={dv.notchH} min={2} max={150} step={1} label={t('Tiefe der Aussparung', 'Notch depth')} /></Field>
            </div>
            <Field label={t('Lage', 'Position')} help={t('Auf welcher Seite die Aussparung sitzt. Die Skizze zeigt die Öffnung des Adapters von außen, so wie du sie auf den Stutzen setzt. Rot ist die Aussparung. Auf die Skizze tippen oder einen Winkel wählen.', 'Which side the notch is on. The sketch shows the adapter opening from outside, as you put it onto the port. The notch is red. Tap the sketch or choose an angle.')}>
              <NotchFigure section={dv.section} dir={dv.notchDir} width={dv.notchW} onpick={(v) => (dv.notchDir = v)} />
              <div class="row">
                {@render chipsWithField([0, 90, 180, 270], () => dv.notchDir, (v) => (dv.notchDir = v))}
                <span class="num-sm"><NumberField bind:value={dv.notchDir} min={0} max={359} step={5} unit="°" label={t('Lage der Aussparung', 'Notch position')} /></span>
              </div>
            </Field>
          {/if}
        </div>
      {/if}
    </div>
  </details>
  <details class="more">
    <summary>{t('Feineinstellungen', 'Fine settings')} <small>{t('meist nicht nötig', 'rarely needed')}</small></summary>
    <div class="more-body">
      <div class="grid2">
        <Field label={t('Luft (Zugabe)', 'Play (allowance)')} help={t(`Etwas Spiel, damit der Adapter passt. Geht er nicht ${end.device.mode === 'over' ? 'drauf' : 'hinein'}: erhöhen. Sitzt er zu locker: verringern, bis 0. Bei eckigen Formen eher 0,3 bis 0,5 mm.`, `A little clearance so the adapter fits. If it won't go ${end.device.mode === 'over' ? 'on' : 'in'}: increase. If it is too loose: decrease, down to 0. For angular shapes rather 0.3 to 0.5 mm.`)}>
          <NumberField bind:value={end.device.allowance} min={0} max={3} step={0.05} label={t('Zugabe für den Sitz', 'Allowance for the fit')} />
        </Field>
        {#if transition}
          <Field label={t('Übergangslänge', 'Transition length')} help={t('Strecke, auf der die Form der Bausteine in die Form am Gerät übergeht. Länger ist flacher und lässt sich besser drucken.', 'Distance over which the shape of the blocks changes into the shape at the device. Longer is flatter and prints better.')}>
            <NumberField bind:value={end.transition} min={2} max={150} step={1} label={t('Übergangslänge zum Geräteanschluss', 'Transition length to the device connection')} />
          </Field>
        {/if}
        {#if end.device.section.shape !== 'circle'}
          <Field label={t('Drehung', 'Rotation')} help={t('Dreht die Form um die Mitte, falls sie schräg zum Rest des Adapters steht.', 'Rotates the shape around the centre in case it is at an angle to the rest of the adapter.')}>
            <NumberField bind:value={end.device.rot} min={-180} max={180} step={5} unit="°" label={t('Drehung des Geräteanschlusses', 'Device connection rotation')} />
          </Field>
        {/if}
      </div>
      <label class="inline-check"><input type="checkbox" bind:checked={end.device.chamfer} /> {t(`Schräge Kante am Rand, erleichtert das ${end.device.mode === 'over' ? 'Aufstecken' : 'Einstecken'}`, `Chamfered edge at the rim, makes it easier to ${end.device.mode === 'over' ? 'push on' : 'push in'}`)}</label>
    </div>
  </details>
  {/if}
{:else if end.type !== 'nozzle'}
  <div class="dia dia-{end.type === 'female' ? 'F' : 'M'}">
    <div class="dia-row">
      {@render sizeChips(() => end.d, (v) => (end.d = v))}
      <NumberField bind:value={end.d} min={15} max={60} step={0.1} label={t(`Innendurchmesser Ende ${tag}`, `Inner diameter end ${tag}`)} />
    </div>
  </div>
  <p class="hint">{t('Innendurchmesser in mm.', 'Inner diameter in mm.')}</p>
  <IssueList list={issues} {apply} />
  <!-- nur, wenn es einen Übergang gibt (Baustein davor nicht rund oder anders weit): sonst ändert der Wert nichts -->
  {#if transition}
    <details class="more">
      <summary>{t('Feineinstellungen', 'Fine settings')} <small>{t('meist nicht nötig', 'rarely needed')}</small></summary>
      <div class="more-body">
        <div class="grid2">
          <Field label={t('Übergangslänge', 'Transition length')} help={t('Der Baustein davor ist nicht rund oder anders weit. Auf dieser Strecke geht er in den Anschluss über.', 'The block before it isn\'t round or has a different width. Over this distance it changes into the connection.')}>
            <NumberField bind:value={end.transition} min={2} max={150} step={1} label={t(`Übergangslänge zu Ende ${tag}`, `Transition length to end ${tag}`)} />
          </Field>
        </div>
      </div>
    </details>
  {/if}
{/if}

<style>
  .row { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; }
  .num-sm { width: 130px; }
  .num-sm :global(.num-in) { width: 100%; }
  .extras { display: flex; flex-direction: column; gap: 12px; }
  .extras.nz { margin: 14px 0 0; }
  .grid2.top { align-items: start; }
  .grid2.top + .inline-check { margin-top: 16px; }
  /* Beschreibung und Felder beginnen dort, wo der Text neben dem Kästchen beginnt (18 px Kästchen + 10 px Abstand) */
  .x-item { --x-indent: 28px; }
  .x-item :global(.inline-check) { margin: 0; }
  .x-item :global(.inline-check input) { margin: 0; flex: none; }
  .x-item > .hint { margin: 2px 0 0 var(--x-indent); }
  .x-item > :global(.grid2), .x-item > :global(.field) { margin-left: var(--x-indent); }
</style>
