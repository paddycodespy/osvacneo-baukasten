<script lang="ts">
  import { t, getLang } from '../lib/i18n';
  import { setContext } from 'svelte';
  /**
   * Schritt „Aufbau“ des Freiform-Adapters: Vorlage, Anschluss A, Bausteine (in der Reihenfolge von A nach B), Ende B, Druckbett.
   * Immer nur ein Baustein ist aufgeklappt; zugeklappt zeigt jeder Baustein eine Kurzfassung seiner Maße.
   * Erklärungen stehen hinter dem „?“ am Feld, selten gebrauchte Werte in den Feineinstellungen.
   */
  import NumberField from './NumberField.svelte';
  import Field from './Field.svelte';
  import SectionEditor from './SectionEditor.svelte';
  import BlockFigure from './BlockFigure.svelte';
  import ResetLink from './ResetLink.svelte';
  import EndEditor from './EndEditor.svelte';
  import IssueList from './IssueList.svelte';
  import { reveal } from '../lib/reveal';
  import { app } from '../lib/app.svelte';
  import { tubeGateDims, GATE_GAP } from '../lib/osvac/gate';
  import { TEMPLATES, planFree, grow, blockLabel, newBlock, sec, sectionText, lastSection, extrasLong, specKey, branchGeom, bleedMinLen, bleedGapOf, defaultC, SWEEP_FROM, SWEEP_ENTRY, type FreeSpec, type EndSpec, type Block, type BlockType, type Issue, type Section, type Fix } from '../lib/osvac/freeform';

  type Open = number | 'A' | 'B' | 'C' | null;
  let {
    spec = $bindable(),
    issues = [],
    open = $bindable(null),
    template = $bindable('elbow'),
    printNote = null,
  }: { spec: FreeSpec; issues?: Issue[]; open?: Open; template?: string; printNote?: { text: string; level: 'ok' | 'warn' | 'error' } | null } = $props();

  const SIZES = [25, 32, 36, 40, 50];
  const fmt = (v: number, d = 1) => v.toLocaleString(getLang() === 'en' ? 'en-GB' : 'de-DE', { maximumFractionDigits: d });

  /** „Versetzen, knicken, drehen“: anfangs offen, wenn Werte gesetzt sind; danach so, wie der Nutzer es aufklappt (nicht zuklappen, nur weil alles 0 ist) */
  const openMore = new Map<number, boolean>();
  function moreOpen(b: Block) {
    if (!openMore.has(b.id)) openMore.set(b.id, !!(b.type === 'transition' && (b.offset || b.tilt || b.twist)));
    return openMore.get(b.id)!;
  }
  /** Vorlage, die nach Rückfrage geladen werden soll (der eigene Aufbau ginge sonst verloren) */
  let pending = $state<string | null>(null);
  /** Rückfrage oben bei den Vorlagen oder unten beim Zurücksetzen anzeigen (dort, wo geklickt wurde) */
  let pendingAt = $state<'top' | 'bottom'>('top');
  /** Aufbau gegenüber der gewählten Vorlage verändert? */
  const modified = $derived.by(() => {
    const t = TEMPLATES.find((x) => x.id === template);
    return !t || specKey(spec) !== specKey(t.make());
  });
  function pickTemplate(id: string) {
    if (id === template && !modified) return;
    if (modified) {
      pending = id;
      pendingAt = 'top';
    }
    else loadTemplate(id);
  }
  function loadTemplate(id: string) {
    const t = TEMPLATES.find((x) => x.id === id)!;
    spec = t.make();
    template = id;
    open = null;
    pending = null;
  }

  /** Querschnitt vor Baustein i (für neue Bausteine und Kurztexte) */
  function sectionBefore(i: number): Section {
    let s: Section = sec('circle', { d: spec.a.d });
    for (let k = 0; k < i; k++) if (spec.blocks[k].type === 'transition' || spec.blocks[k].type === 'step') s = spec.blocks[k].section;
    return s;
  }

  const ADD: { type: BlockType; readonly title: string }[] = [
    { type: 'straight', get title() { return t('Gerades Stück: macht den Adapter länger', 'Straight section: makes the adapter longer'); } },
    { type: 'bend', get title() { return t('Bogen: lenkt um, z. B. um 90°', 'Bend: changes direction, e.g. by 90°'); } },
    { type: 'transition', get title() { return t('Übergang: ändert die Form fließend, auch versetzt oder geknickt', 'Transition: changes the shape smoothly, also offset or kinked'); } },
    { type: 'step', get title() { return t('Absatz: wechselt die Form auf kurzem Weg', 'Step: changes the shape over a short distance'); } },
    { type: 'branch', get title() { return t('Abzweig: zweiter Abgang (Y oder T) mit eigenem Ende C', 'Branch: second outlet (Y or T) with its own end C'); } },
    { type: 'gate', get title() { return t('Schieber: Platte zum Auf- und Zumachen (Absperrschieber)', 'Blast gate: plate for opening and closing'); } },
  ];
  const hasBranch = $derived(spec.blocks.some((b) => b.type === 'branch'));
  const hasGate = $derived(spec.blocks.some((b) => b.type === 'gate'));
  /** Warum ein Baustein gerade nicht geht (Knopf ausgegraut, Grund im Tooltip); '' = geht */
  function blocked(ty: BlockType): string {
    const noz = spec.b.type === 'nozzle';
    if (ty === 'branch' && hasBranch) return t('Es geht nur ein Abzweig je Adapter', 'Only one branch per adapter is possible');
    if (ty === 'gate' && hasGate) return t('Es geht nur ein Schieber je Adapter', 'Only one blast gate per adapter is possible');
    if ((ty === 'branch' || ty === 'gate') && noz) return t(`Mit Düse an Ende B geht kein ${ty === 'gate' ? 'Schieber' : 'Abzweig'}`, `No ${ty === 'gate' ? 'blast gate' : 'branch'} is possible with a nozzle at end B`);
    return '';
  }
  /**
   * Gibt es an Ende B bzw. C einen Übergang? (Nur wenn der Baustein davor eine andere Form hat als das Ende; sonst
   * ändert die Übergangslänge nichts und das Feld bleibt weg.) Bei Fehlern im Plan lieber anzeigen.
   */
  const plan = $derived(planFree($state.snapshot(spec)));
  const hasTransition = (tag: 'B' | 'C') => {
    if (plan.issues.some((x) => x.level === 'error')) return true;
    const names = tag === 'B' ? ['Übergang zu Ende B', 'Übergang zum Gerät'] : ['Übergang zu Ende C', 'Übergang zum Gerät C'];
    return plan.bodies.some((b) => names.includes(b.name));
  };
  /** Schieber: Adapter wird in zwei Teilen gedruckt, jedes steht auf seinem Ende */
  function add(type: BlockType) {
    const cur = sectionBefore(spec.blocks.length);
    let v: Partial<Block> = {};
    if (type === 'step') v = { section: cur.shape === 'contour' ? grow(cur, 3) : { ...cur, d: cur.d + 6, w: cur.w + 6, h: cur.h + 6 } };
    if (type === 'branch') {
      // Rohr gerade so lang, dass der Abzweig darauf passt; Ende C anlegen, falls noch keins da ist
      const d = cur.shape === 'circle' ? cur.d : 32;
      v = { length: Math.ceil(branchGeom(d, d, spec.wall, 45).minLen), branchD: d };
      if (!spec.c) spec.c = defaultC(d);
    }
    // Schieber: lang genug für das Gehäuse mit seinen Schrägen
    if (type === 'gate' && cur.shape === 'circle') v = { length: Math.max(40, Math.ceil(tubeGateDims(cur.d / 2, cur.d / 2 + spec.wall, spec.gateGap ?? GATE_GAP).minLen)) };
    // Nebenluft: so kurz wie möglich
    if (type === 'bleed' && cur.shape === 'circle') v = { length: bleedMinLen(cur.d, spec.wall, bleedGapOf(spec)) };
    const b = newBlock(type, v, cur);
    spec.blocks = [...spec.blocks, b];
    open = b.id;
  }
  function move(i: number, d: number) {
    const a = [...spec.blocks];
    [a[i], a[i + d]] = [a[i + d], a[i]];
    spec.blocks = a;
  }
  function remove(i: number) {
    spec.blocks = spec.blocks.filter((_, k) => k !== i);
  }
  const toggle = (k: number | 'A' | 'B' | 'C') => (open = open === k ? null : k);
  const applyFix = (fx: Fix) => fx.set(spec);

  function summary(b: Block, i: number): string {
    const parts: string[] = [];
    const long = (v: number) => t(`${fmt(v)} mm lang`, `${fmt(v)} mm long`);
    const dir = (v: number) => t(`Richtung ${fmt(v)}°`, `direction ${fmt(v)}°`);
    if (b.type === 'straight') parts.push(long(b.length));
    if (b.type === 'bend') {
      parts.push(`${fmt(b.angle)}°`, `Radius ${fmt(b.radius)}`);
      if (b.dir) parts.push(dir(b.dir));
    }
    if (b.type === 'branch') {
      parts.push(`${fmt(b.angle)}°${b.sweep && b.angle >= SWEEP_FROM ? t(' gebogen', ' curved') : ''}`, `Ø${fmt(b.branchD)}`, t('zu Ende C', 'to end C'));
      if (b.dir) parts.push(dir(b.dir));
    }
    if (b.type === 'bleed') parts.push(long(b.length), t('Drehring', 'swivel ring'));
    if (b.type === 'gate') {
      parts.push(long(b.length));
      if (b.dir) parts.push(dir(b.dir));
    }
    if (b.type === 'transition' || b.type === 'step') parts.push(`${sectionText(sectionBefore(i))} → ${sectionText(b.section)}`);
    if (b.type === 'transition') {
      parts.push(`${fmt(b.length)} mm`);
      if (b.offset) parts.push(t(`versetzt ${fmt(b.offset)}`, `offset ${fmt(b.offset)}`));
      if (b.tilt) parts.push(t(`geknickt ${fmt(b.tilt)}°`, `kinked ${fmt(b.tilt)}°`));
      if (b.twist) parts.push(t(`verdreht ${fmt(b.twist)}°`, `twisted ${fmt(b.twist)}°`));
    }
    return parts.join(' · ');
  }

  // Zuordnung über den Anfang der Meldung, deutsch und englisch (freeform: „(Baustein n)“, „Gerät:“, „Ende B:“)
  const blockIssues = (i: number) => issues.filter((x) => x.text.includes(`(Baustein ${i + 1})`) || x.text.includes(`(block ${i + 1})`));
  const bIssues = $derived(issues.filter((x) => /^(Gerät|Ende B|Device|End B)/.test(x.text)));
  const cIssues = $derived(issues.filter((x) => /^(Ende C|End C)/.test(x.text)));
  const otherIssues = $derived(issues.filter((x) => !/\((Baustein|block) \d+\)/.test(x.text) && !/^(Gerät|Ende B|Ende C|Device|End B|End C)/.test(x.text)));
  /** Felder markieren, die eine Meldung der aufgeklappten Karte (oder des ganzen Aufbaus) betrifft */
  const flagged = $derived.by(() => {
    const idx = typeof open === 'number' ? spec.blocks.findIndex((b) => b.id === open) : -1;
    const list = [...otherIssues, ...(open === 'B' ? bIssues : open === 'C' ? cIssues : idx >= 0 ? blockIssues(idx) : [])];
    const m = new Map<string, 'error' | 'warn'>();
    for (const x of list) for (const fx of x.fixes ?? []) for (const f of fx.fields) if (m.get(f) !== 'error') m.set(f, x.level);
    return m;
  });
  setContext('fieldFlag', (label: string) => flagged.get(label) ?? null);

  const endName = (ty: FreeSpec['b']['type']) => (ty === 'device' ? t('Gerät', 'Device') : ty === 'female' ? t('Kupplung', 'Coupling') : ty === 'nozzle' ? t('Düse', 'Nozzle') : t('Stecker', 'Plug'));
  const aText = $derived(`${spec.a.type === 'female' ? t('Kupplung F', 'Coupling F') : t('Stecker M', 'Plug M')}${fmt(spec.a.d)}`);
  const endText = (E: EndSpec) =>
    E.type === 'nozzle'
      ? [`${sectionText(lastSection(spec))}`, E.tip && E.tip.angle > 0 ? t(`schräg ${fmt(E.tip.angle)}°`, `slanted ${fmt(E.tip.angle)}°`) : t('gerade', 'straight'), ...extrasLong(spec)].join(', ')
      : E.type === 'device' && E.device.mode === 'flange'
      ? t(`Öffnung ${sectionText(E.device.section)}, mit Flansch${E.device.seal ? ' und Dichtung' : ''}`, `opening ${sectionText(E.device.section)}, with flange${E.device.seal ? ' and seal' : ''}`)
      : E.type === 'device'
      ? `${sectionText(E.device.section)}${E.device.section.shape === 'circle' && E.device.dDepth !== E.device.section.d ? `/${fmt(E.device.dDepth)}` : ''}, ${E.device.mode === 'over' ? t('über den Stutzen', 'over the port') : t('in die Öffnung', 'into the opening')}, ${t(`${fmt(E.device.length)} mm tief`, `${fmt(E.device.length)} mm deep`)}`
      : `${E.type === 'female' ? t('Kupplung F', 'Coupling F') : t('Stecker M', 'Plug M')}${fmt(E.d)}`;
  const bText = $derived(endText(spec.b));
  /** Flansch: Ende B liegt immer unten (flache Platte auf dem Bett) */
  const isFlange = $derived(spec.b.type === 'device' && spec.b.device.mode === 'flange');
  $effect(() => {
    if (isFlange && spec.bed !== 'B') spec.bed = 'B';
  });
  /** Düse: Anschluss A steht auf dem Bett, die Spitze zeigt nach oben */
  const isNozzle = $derived(spec.b.type === 'nozzle');
  $effect(() => {
    if (isNozzle && spec.bed !== 'A') spec.bed = 'A';
  });
</script>

{#snippet confirmBox()}
  {@const tp = TEMPLATES.find((x) => x.id === pending)}
  <div class="confirm" class:bottom={pendingAt === 'bottom'} role="alertdialog" aria-label={t('Vorlage laden', 'Load template')} use:reveal>
    <p>{pending === template ? t(`Deine Änderungen am Aufbau gehen verloren, wenn du auf „${tp?.title}“ zurücksetzt.`, `Your changes to the layout will be lost if you reset to "${tp?.title}".`) : t(`Deine Änderungen am Aufbau gehen verloren, wenn du „${tp?.title}“ lädst.`, `Your changes to the layout will be lost if you load "${tp?.title}".`)}</p>
    <div class="confirm-btns">
      <button type="button" class="ghost sm" onclick={() => (pending = null)}>{t('Behalten', 'Keep')}</button>
      <button type="button" class="next sm" onclick={() => loadTemplate(pending!)}>{pending === template ? t('Zurücksetzen', 'Reset') : t('Vorlage laden', 'Load template')}</button>
    </div>
  </div>
{/snippet}

{#snippet chipsWithField(values: number[], get: () => number, set: (v: number) => void)}
  <div class="chips">
    {#each values as v}<button type="button" class="chip" class:sel={get() === v} onclick={() => set(v)}>{v}°</button>{/each}
  </div>
{/snippet}

{#snippet sizeChips(get: () => number, set: (v: number) => void)}
  <div class="chips">{#each SIZES as v}<button type="button" class="chip" class:sel={get() === v} onclick={() => set(v)}>{v}</button>{/each}</div>
{/snippet}

<p class="lead">{t(`Setze deinen Adapter aus Bausteinen zusammen, vom Anschluss A bis zum Ende B${hasBranch ? ', mit dem Abzweig zu Ende C' : ''}.`, `Build your adapter from blocks, from connection A to end B${hasBranch ? ', with the branch to end C' : ''}.`)} {hasGate ? t('Mit Schieber wird er in zwei Teilen gedruckt, in der Vorschau stehen sie nebeneinander.', 'With a blast gate it is printed in two parts; in the preview they stand side by side.') : t(`In der Vorschau liegt ${spec.bed === 'A' ? 'A' : 'B'} unten auf dem Druckbett.`, `In the preview, ${spec.bed === 'A' ? 'A' : 'B'} lies on the print bed.`)} {t('Jede Änderung ist sofort zu sehen.', 'Every change is visible immediately.')}</p>
{#if app.fromKind === 'NOZZLE' && !app.freeTemplate}
  <p class="from-nozzle">{t('Aus der Saugdüse übernommen', 'Taken over from the nozzle')} · <button type="button" class="back-link" onclick={() => (app.kindId = 'NOZZLE')}>{t('Zurück zur Düse', 'Back to the nozzle')}</button></p>
{/if}

<div class="tpl-label">{t('Vorlage als Startpunkt', 'Template as a starting point')}</div>
<div class="tpl" role="radiogroup" aria-label={t('Vorlage', 'Template')}>
  {#each TEMPLATES as tp}
    <button type="button" class="tpl-btn" class:sel={template === tp.id} role="radio" aria-checked={template === tp.id} onclick={() => pickTemplate(tp.id)}>
      <strong>{tp.title}</strong><small>{tp.hint}</small>
    </button>
  {/each}
</div>
{#if pending && pendingAt === 'top'}{@render confirmBox()}{/if}

<ol class="chain">
  <!-- Anschluss A -->
  <li class="card end" class:open={open === 'A'}>
    <button type="button" class="card-head" aria-expanded={open === 'A'} onclick={() => toggle('A')}>
      <span class="badge a">A</span>
      <span class="card-title"><strong>{t('Anschluss A', 'Connection A')}</strong><small>{aText}</small></span>
      <span class="chev" aria-hidden="true"></span>
    </button>
    {#if open === 'A'}
      <div class="card-body">
        <div class="seg wide" role="radiogroup" aria-label={t('Anschluss A', 'Connection A')}>
          <button type="button" role="radio" aria-checked={spec.a.type === 'female'} class:sel={spec.a.type === 'female'} onclick={() => (spec.a.type = 'female')}>{t('Kupplung (F)', 'Coupling (F)')}</button>
          <button type="button" role="radio" aria-checked={spec.a.type === 'male'} class:sel={spec.a.type === 'male'} onclick={() => (spec.a.type = 'male')}>{t('Stecker (M)', 'Plug (M)')}</button>
        </div>
        <div class="dia dia-{spec.a.type === 'female' ? 'F' : 'M'}">
          <div class="dia-row">
            {@render sizeChips(() => spec.a.d, (v) => (spec.a.d = v))}
            <NumberField bind:value={spec.a.d} min={15} max={60} step={0.1} label={t('Innendurchmesser Anschluss A', 'Inner diameter connection A')} />
          </div>
        </div>
        <p class="hint">{t('Innendurchmesser in mm. Die Bausteine darunter sind innen genauso weit.', 'Inner diameter in mm. The blocks below are just as wide inside.')}</p>
      </div>
    {/if}
  </li>

  <!-- Bausteine -->
  {#each spec.blocks as b, i (b.id)}
    {@const bi = blockIssues(i)}
    <li class="card" class:open={open === b.id} class:has-error={bi.some((x) => x.level === 'error' && !x.todo)}>
      <div class="card-head-row">
        <button type="button" class="card-head" aria-expanded={open === b.id} onclick={() => toggle(b.id)}>
          <span class="badge">{i + 1}</span>
          <span class="card-title"><strong>{blockLabel(b.type)}</strong><small>{summary(b, i)}</small></span>
          {#if bi.length}<span class="flag" class:err={bi.some((x) => x.level === 'error' && !x.todo)} class:todo={bi.every((x) => x.todo)} aria-label={t('Hinweis', 'Note')}>!</span>{/if}
          <span class="chev" aria-hidden="true"></span>
        </button>
        <span class="card-tools">
          <button type="button" class="icon" disabled={i === 0} title={t('Näher zu A', 'Closer to A')} aria-label={t(`${blockLabel(b.type)} näher zu Anschluss A`, `${blockLabel(b.type)} closer to connection A`)} onclick={() => move(i, -1)}><svg viewBox="0 0 16 16"><path d="M3.5 10 8 5.5 12.5 10" /></svg></button>
          <button type="button" class="icon" disabled={i === spec.blocks.length - 1} title={t('Näher zu B', 'Closer to B')} aria-label={t(`${blockLabel(b.type)} näher zu Ende B`, `${blockLabel(b.type)} closer to end B`)} onclick={() => move(i, 1)}><svg viewBox="0 0 16 16"><path d="M3.5 6 8 10.5 12.5 6" /></svg></button>
          <button type="button" class="icon x" title={t('Entfernen', 'Remove')} aria-label={t(`${blockLabel(b.type)} entfernen`, `Remove ${blockLabel(b.type)}`)} onclick={() => remove(i)}>×</button>
        </span>
      </div>
      {#if open === b.id}
        <div class="card-body">
          <BlockFigure type={b.type} />
          {#if b.type === 'straight'}
            <div class="grid2">
              <Field label={t('L · Länge', 'L · Length')}><NumberField bind:value={b.length} min={1} max={300} step={1} label={t('Länge der Geraden', 'Length of the straight')} /></Field>
            </div>
          {:else if b.type === 'bend'}
            <Field label={t('W · Winkel', 'A · Angle')}>
              <div class="row">
                {@render chipsWithField([30, 45, 60, 90], () => b.angle, (v) => (b.angle = v))}
                <span class="num-sm"><NumberField bind:value={b.angle} min={1} max={180} step={5} unit="°" label={t('Winkel des Bogens', 'Angle of the bend')} /></span>
              </div>
            </Field>
            <div class="grid2">
              <Field label={t('R · Radius', 'R · Radius')} help={t('Abstand vom Drehpunkt bis zur Mitte des Rohrs. Größer ergibt einen sanfteren Bogen: besser für den Luftstrom und leichter zu drucken.', 'Distance from the pivot to the pipe centreline. Larger gives a gentler bend: better for the airflow and easier to print.')}>
                <NumberField bind:value={b.radius} min={5} max={500} step={1} label={t('Radius des Bogens', 'Radius of the bend')} />
              </Field>
            </div>
            <Field label={t('Richtung', 'Direction')} help={t('In welche Richtung der Bogen abbiegt. Einfach ausprobieren und in der Vorschau ansehen.', 'Which way the bend turns. Just try it out and look at the preview.')}>
              <div class="row">
                {@render chipsWithField([0, 90, 180, 270], () => b.dir, (v) => (b.dir = v))}
                <span class="num-sm"><NumberField bind:value={b.dir} min={0} max={359} step={5} unit="°" label={t('Richtung des Bogens', 'Direction of the bend')} /></span>
              </div>
            </Field>
          {:else if b.type === 'transition'}
            <p class="hint">{t(`Geht fließend von ${sectionText(sectionBefore(i))} in eine neue Form über.`, `Changes smoothly from ${sectionText(sectionBefore(i))} into a new shape.`)}</p>
            <SectionEditor bind:section={b.section} label={t('Form am Ende', 'Shape at the end')} />
            <div class="grid2">
              <Field label={t('L · Länge', 'L · Length')} help={t('Länger ergibt eine flachere Schräge. Die lässt sich ohne Stützen drucken und bremst die Luft weniger.', 'Longer gives a flatter slope. It prints without supports and slows the air down less.')}>
                <NumberField bind:value={b.length} min={2} max={300} step={1} label={t('Länge des Übergangs', 'Length of the transition')} />
              </Field>
            </div>
            <details class="more" open={moreOpen(b)} ontoggle={(e) => openMore.set(b.id, e.currentTarget.open)}>
              <summary>{t('Versetzen, knicken, drehen', 'Offset, kink, rotate')} <small>{t('für geschwungene Formen', 'for curved shapes')}</small></summary>
              <div class="more-body">
                <div class="grid2">
                  <Field label={t('V · Versatz', 'O · Offset')} help={t('Schiebt das Ende zur Seite, zum Beispiel um an einem Hindernis vorbeizukommen.', 'Moves the end sideways, for example to get past an obstacle.')}>
                    <NumberField bind:value={b.offset} min={-200} max={200} step={1} label={t('Versatz des Endes', 'Offset of the end')} />
                  </Field>
                  <Field label={t('K · Knick', 'K · Kink')} help={t('Neigt das Ende. Zusammen mit dem Versatz ergibt das eine geschwungene Form.', 'Tilts the end. Together with the offset this gives a curved shape.')}>
                    <NumberField bind:value={b.tilt} min={-90} max={90} step={5} unit="°" label={t('Knick des Endes', 'Kink of the end')} />
                  </Field>
                  <Field label={t('Verdrehung', 'Twist')} help={t('Dreht die Form um die Mitte, zum Beispiel damit eine eckige Haube gerade zum Gerät steht.', 'Rotates the shape around the centre, for example so that an angular hood lines up with the device.')}>
                    <NumberField bind:value={b.twist} min={-180} max={180} step={5} unit="°" label={t('Verdrehung des Querschnitts', 'Twist of the cross-section')} />
                  </Field>
                </div>
                {#if b.offset || b.tilt}
                  <Field label={t('Richtung', 'Direction')} help={t('In welche Richtung Versatz und Knick zeigen. Einfach ausprobieren und in der Vorschau ansehen.', 'Which way the offset and kink point. Just try it out and look at the preview.')}>
                    <div class="row">
                      {@render chipsWithField([0, 90, 180, 270], () => b.dir, (v) => (b.dir = v))}
                      <span class="num-sm"><NumberField bind:value={b.dir} min={0} max={359} step={5} unit="°" label={t('Richtung von Versatz und Knick', 'Direction of offset and kink')} /></span>
                    </div>
                  </Field>
                {/if}
              </div>
            </details>
          {:else if b.type === 'branch'}
            <Field label={t('W · Winkel', 'A · Angle')} help={t('Winkel zwischen Rohr und Abzweig. 45° ergibt ein Y-Stück, 90° ein T-Stück. Ein kleinerer Winkel bremst die Luft weniger und druckt sich leichter.', 'Angle between pipe and branch. 45° gives a Y piece, 90° a T piece. A smaller angle slows the air down less and prints more easily.')}>
              <div class="row">
                {@render chipsWithField([30, 45, 60, 90], () => b.angle, (v) => (b.angle = v))}
                <span class="num-sm"><NumberField bind:value={b.angle} min={30} max={90} step={5} unit="°" label={t('Winkel des Abzweigs', 'Angle of the branch')} /></span>
              </div>
            </Field>
            {#if b.angle >= SWEEP_FROM}
              <label class="inline-check"><input type="checkbox" bind:checked={b.sweep} /> {t(`Gebogen: erst unter ${SWEEP_ENTRY}° aus dem Rohr, dann im Bogen auf ${fmt(b.angle)}°. Die Luft wird weniger gebremst.`, `Curved: leaves the pipe at ${SWEEP_ENTRY}° first, then bends to ${fmt(b.angle)}°. The air is slowed down less.`)}</label>
            {/if}
            <div class="grid2">
              <Field label={t('Ø · Abzweig', 'Ø · Branch')} help={t('Innendurchmesser des Abzweigs, höchstens so weit wie das Rohr.', 'Inner diameter of the branch, at most as wide as the pipe.')}>
                <NumberField bind:value={b.branchD} min={10} max={60} step={0.1} label={t('Innendurchmesser des Abzweigs', 'Inner diameter of the branch')} />
              </Field>
              <Field label={t('L · Länge', 'L · Length')} help={t('Länge des Rohrs, auf dem der Abzweig sitzt. Der Abzweig sitzt immer in der Mitte.', 'Length of the pipe the branch sits on. The branch always sits in the middle.')}>
                <NumberField bind:value={b.length} min={10} max={300} step={1} label={t('Länge am Abzweig', 'Length at the branch')} />
              </Field>
              <Field label={t('Länge des Abzweigs', 'Length of the branch')} help={t('Wie weit der Abzweig über das Rohr hinausragt, bevor Ende C beginnt. Beim gebogenen Abzweig: das gerade Stück nach dem Bogen.', 'How far the branch projects beyond the pipe before end C begins. For a curved branch: the straight piece after the bend.')}>
                <NumberField bind:value={b.branchLen} min={3} max={200} step={1} label={t('Länge des Abzweigs', 'Length of the branch')} />
              </Field>
            </div>
            <Field label={t('Richtung', 'Direction')} help={t('In welche Richtung der Abzweig zeigt. Einfach ausprobieren und in der Vorschau ansehen.', 'Which way the branch points. Just try it out and look at the preview.')}>
              <div class="row">
                {@render chipsWithField([0, 90, 180, 270], () => b.dir, (v) => (b.dir = v))}
                <span class="num-sm"><NumberField bind:value={b.dir} min={0} max={359} step={5} unit="°" label={t('Richtung des Abzweigs', 'Direction of the branch')} /></span>
              </div>
            </Field>
            <p class="hint">{t(`Der Sauger gehört an Anschluss A. Nur dann biegt die Luft aus Ende C ${b.sweep && b.angle >= SWEEP_FROM ? 'sanft im Bogen' : `um ${fmt(b.angle)}°`} in den Hauptstrom ein; hängt er an B, müsste sie fast umkehren. Die Kante an der Einmündung wird innen ausgerundet.`, `The vacuum belongs on connection A. Only then does the air from end C turn into the main flow ${b.sweep && b.angle >= SWEEP_FROM ? 'in a gentle curve' : `by ${fmt(b.angle)}°`}; connected at B, it would almost have to reverse. The edge at the junction is rounded on the inside.`)}</p>
            <p class="hint">{t('Rohr und Abzweig sind rund. Den Anschluss am Abzweig stellst du unten bei „Ende C“ ein. Am besten druckt sich der Abzweig, wenn er beim Drucken nach oben zeigt.', 'Pipe and branch are round. You set the connection at the branch below under "End C". The branch prints best when it points upwards during printing.')}</p>
          {:else if b.type === 'bleed'}
            <div class="grid2">
              <Field label={t('L · Länge', 'L · Length')} help={t('Länge des Rohrstücks mit Drehring und den beiden Bunden. Kürzer als die Mindestlänge geht nicht, länger macht nur das Rohr länger.', 'Length of the pipe section with the swivel ring and the two collars. It can\'t be shorter than the minimum length; longer just makes the pipe longer.')}>
                <NumberField bind:value={b.length} min={10} max={300} step={0.5} label={t('Länge des Nebenluft-Reglers', 'Length of the air bleed valve')} />
              </Field>
            </div>
            <p class="hint">{t('Drei Fenster im Rohr, darüber ein Drehring mit drei gleichen Fenstern: um 60° drehen = von ganz auf bis ganz zu. Der Ring wird gleich mitgedruckt; das Spiel stellst du in „Passung“ ein. Vor dem Nebenluft-Regler muss das Rohr rund sein, am besten druckt er sich mit senkrechtem Rohr.', 'Three windows in the pipe, with a swivel ring over them that has three identical windows: turning it by 60° goes from fully open to fully closed. The ring is printed in place; you set the clearance under "Fit". The pipe must be round before the air bleed valve; it prints best with the pipe vertical.')}</p>
          {:else if b.type === 'gate'}
            <div class="grid2">
              <Field label={t('L · Länge', 'L · Length')} help={t('Länge des Rohrs mit dem Rahmen in der Mitte. Der Rahmen braucht je nach Ø eine Mindestlänge.', 'Length of the pipe with the frame in the middle. Depending on the Ø, the frame needs a minimum length.')}>
                <NumberField bind:value={b.length} min={10} max={300} step={1} label={t('Länge des Schiebers', 'Length of the blast gate')} />
              </Field>
            </div>
            <Field label={t('Richtung', 'Direction')} help={t('In welche Richtung die Platte herausgezogen wird. Die Platte passt von beiden Seiten, 0° und 180° sind also gleich.', 'Which way the plate is pulled out. The plate fits from both sides, so 0° and 180° are the same.')}>
              <div class="row">
                {@render chipsWithField([0, 45, 90, 135], () => b.dir, (v) => (b.dir = v))}
                <span class="num-sm"><NumberField bind:value={b.dir} min={0} max={359} step={5} unit="°" label={t('Richtung der Schieberplatte', 'Direction of the gate plate')} /></span>
              </div>
            </Field>
            <p class="hint">{t('Die Platte wird flach neben dem Adapter gedruckt und danach in den Schlitz geschoben. Sie rastet bei „auf“ und „zu“ ein; der dicke Griff und eine federnde Nase verhindern, dass sie herausrutscht. Am besten druckt sich der Schieber, wenn das Rohr senkrecht steht. Vor dem Schieber muss das Rohr rund sein.', 'The plate is printed flat next to the adapter and then pushed into the slot. It clicks in at "open" and "closed"; the thick handle and a springy lug stop it from slipping out. The blast gate prints best with the pipe vertical. The pipe must be round before the blast gate.')}</p>
          {:else}
            <p class="hint">{t(`Wechselt von ${sectionText(sectionBefore(i))} auf kürzestem Weg in eine neue Form.`, `Changes from ${sectionText(sectionBefore(i))} into a new shape over the shortest distance.`)}</p>
            <SectionEditor bind:section={b.section} label={t('Form nach dem Absatz', 'Shape after the step')} />
          {/if}
          <IssueList list={bi} apply={applyFix} />
        </div>
      {/if}
    </li>
  {/each}

  <li class="add">
    <span class="add-label">{t('Baustein hinzufügen', 'Add block')}</span>
    <div class="add-btns">
      {#each ADD as a}
        <button type="button" class="add-btn" title={blocked(a.type) || a.title} disabled={!!blocked(a.type)} onclick={() => add(a.type)}>
          <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3v10M3 8h10" /></svg>{blockLabel(a.type)}
        </button>
      {/each}
    </div>
  </li>

  <!-- Ende B -->
  <li class="card end" class:open={open === 'B'} class:has-error={bIssues.some((x) => x.level === 'error' && !x.todo)}>
    <button type="button" class="card-head" aria-expanded={open === 'B'} onclick={() => toggle('B')}>
      <span class="badge b">B</span>
      <span class="card-title"><strong>{t('Ende B', 'End B')} · {endName(spec.b.type)}</strong><small>{bText}</small></span>
      {#if bIssues.length}<span class="flag" class:err={bIssues.some((x) => x.level === 'error' && !x.todo)} class:todo={bIssues.every((x) => x.todo)} aria-label={t('Hinweis', 'Note')}>!</span>{/if}
      <span class="chev" aria-hidden="true"></span>
    </button>
    {#if open === 'B'}
      <div class="card-body">
        <EndEditor bind:end={spec.b} wall={spec.wall} tag="B" issues={bIssues} apply={applyFix} onflange={() => (spec.bed = 'B')} transition={hasTransition('B')} />
      </div>
    {/if}
  </li>

  <!-- Ende C am Abzweig -->
  {#if hasBranch && spec.c}
    <li class="card end" class:open={open === 'C'} class:has-error={cIssues.some((x) => x.level === 'error' && !x.todo)}>
      <button type="button" class="card-head" aria-expanded={open === 'C'} onclick={() => toggle('C')}>
        <span class="badge b">C</span>
        <span class="card-title"><strong>{t('Ende C', 'End C')} · {endName(spec.c.type)}</strong><small>{t('am Abzweig', 'at the branch')} · {endText(spec.c)}</small></span>
        {#if cIssues.length}<span class="flag" class:err={cIssues.some((x) => x.level === 'error' && !x.todo)} class:todo={cIssues.every((x) => x.todo)} aria-label={t('Hinweis', 'Note')}>!</span>{/if}
        <span class="chev" aria-hidden="true"></span>
      </button>
      {#if open === 'C'}
        <div class="card-body">
          <EndEditor bind:end={spec.c} wall={spec.wall} tag="C" issues={cIssues} apply={applyFix} transition={hasTransition('C')} />
        </div>
      {/if}
    </li>
  {/if}
</ol>

<fieldset class="opt fi-opt">
  <legend>{t('Was liegt beim Drucken unten?', 'What lies at the bottom when printing?')}</legend>
  {#if hasGate}
  <p class="hint">{t('Mit Schieber wird der Adapter am Schieber geteilt und in zwei Teilen gedruckt: das Teil mit Anschluss A steht auf A, das Teil mit Ende B auf B. Die Trennflächen zeigen nach oben.', 'With a blast gate, the adapter is split at the gate and printed in two parts: the part with connection A stands on A, the part with end B on B. The split faces point up.')}</p>
  {:else if isFlange}
  <p class="hint">{t('Der Flansch (Ende B) liegt flach auf dem Druckbett.', 'The flange (end B) lies flat on the print bed.')}</p>
  {:else if isNozzle}
  <p class="hint">{t(`Anschluss A (${spec.a.type === 'female' ? 'Kupplung' : 'Stecker'}) steht auf dem Druckbett, die Düsenspitze zeigt nach oben.`, `Connection A (${spec.a.type === 'female' ? 'coupling' : 'plug'}) stands on the print bed; the nozzle tip points up.`)}</p>
  {:else}
  <div class="seg wide" role="radiogroup" aria-label={t('Was liegt beim Drucken unten', 'What lies at the bottom when printing')}>
    <button type="button" role="radio" aria-checked={spec.bed === 'B'} class:sel={spec.bed === 'B'} onclick={() => (spec.bed = 'B')}>{t('Ende B', 'End B')} ({endName(spec.b.type)})</button>
    <button type="button" role="radio" aria-checked={spec.bed === 'A'} class:sel={spec.bed === 'A'} onclick={() => (spec.bed = 'A')}>{t('Anschluss A', 'Connection A')} ({spec.a.type === 'female' ? t('Kupplung', 'coupling') : t('Stecker', 'plug')})</button>
  </div>
  <p class="hint">{t('Dieses Ende liegt flach auf dem Druckbett.', 'This end lies flat on the print bed.')}</p>
  {/if}
  {#if printNote}<p class="print-note {printNote.level}" role="status">{printNote.text}</p>{/if}
</fieldset>

<IssueList list={otherIssues} apply={applyFix} />

<details class="more">
  <summary>{t('Wandstärke', 'Wall thickness')} <small>{t(`${fmt(spec.wall)} mm, meist passend`, `${fmt(spec.wall)} mm, usually fine`)}</small></summary>
  <div class="more-body">
    <div class="grid2">
      <Field label={t('Wandstärke', 'Wall thickness')} help={t('Dicke der Wand aller Bausteine. 2,5 bis 3 mm sind stabil. Dünner spart Material, dicker macht den Adapter schwerer.', 'Wall thickness of all blocks. 2.5 to 3 mm is sturdy. Thinner saves material; thicker makes the adapter heavier.')}>
        <NumberField bind:value={spec.wall} min={1.6} max={8} step={0.1} label={t('Wandstärke der Bausteine', 'Wall thickness of the blocks')} />
      </Field>
    </div>
  </div>
</details>

{#if pending && pendingAt === 'bottom'}
  {@render confirmBox()}
{:else}
  <ResetLink
    show={modified}
    label={t(`Aufbau auf Vorlage „${TEMPLATES.find((x) => x.id === template)?.title ?? TEMPLATES[0].title}“ zurücksetzen`, `Reset layout to template "${TEMPLATES.find((x) => x.id === template)?.title ?? TEMPLATES[0].title}"`)}
    onclick={() => {
      pending = TEMPLATES.some((x) => x.id === template) ? template : TEMPLATES[0].id;
      pendingAt = 'bottom';
    }}
  />
{/if}

<style>
  .tpl-label { font-weight: 600; font-size: 14px; margin: 0 0 8px; }
  .tpl { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; margin: 0 0 22px; }
  .tpl-btn { display: flex; flex-direction: column; align-items: flex-start; gap: 1px; text-align: left; padding: 8px 12px; border: 1px solid var(--line); border-radius: 10px; background: var(--card); cursor: pointer; }
  .tpl-btn strong { font-weight: 600; font-size: 14px; }
  .tpl-btn small { font-size: 12.5px; color: var(--slate-2); }
  .tpl-btn.sel { border-color: var(--sky); background: var(--sky-l); }
  .tpl-btn:not(.sel):hover { border-color: var(--sky); }
  .confirm.bottom { margin: 18px 0 4px; }
  .confirm { margin: -12px 0 22px; padding: 10px 12px; border-radius: 8px; border-left: 4px solid var(--signal); background: var(--warn-bg); font-size: 14px; }
  .confirm p { margin: 0 0 8px; }
  .confirm-btns { display: flex; gap: 8px; justify-content: flex-end; }
  .print-note { margin: 10px 0 0; padding: 8px 12px; border-radius: 4px; font-size: 14px; border-left: 4px solid var(--sky); background: var(--sky-l); }
  .print-note.warn { border-left-color: var(--signal); background: var(--warn-bg); }
  .print-note.error { border-left-color: var(--err); background: var(--err-bg); color: var(--err-fg); }

  .chain { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; position: relative; }
  /* Verbindungslinie zwischen den Karten: zeigt die Reihenfolge von A nach B */
  .chain::before { content: ''; position: absolute; left: 25px; top: 20px; bottom: 20px; width: 2px; background: var(--line); }
  .card { position: relative; border: 1px solid var(--line); border-radius: 10px; background: var(--card); margin: 0 0 8px; }
  .card.open { border-color: var(--sky); }
  .card.has-error { border-color: var(--err); }
  .card-head-row { display: flex; align-items: stretch; }
  .card-head { flex: 1; width: 100%; min-width: 0; display: flex; align-items: center; gap: 10px; padding: 9px 12px; border: 0; background: none; text-align: left; cursor: pointer; font: inherit; color: inherit; }
  .card-title { display: flex; flex-direction: column; min-width: 0; flex: 1; }
  .card-title strong { font-weight: 600; font-size: 14.5px; }
  .card-title small { font-size: 12.5px; color: var(--slate-2); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .badge { flex: none; display: grid; place-items: center; width: 28px; height: 28px; border-radius: 50%; background: var(--mist); border: 1px solid var(--line); font-weight: 600; font-size: 13px; color: var(--slate); }
  .badge.a, .badge.b { background: var(--graphite); border-color: var(--graphite); color: var(--paper); }
  .chev { flex: none; width: 7px; height: 7px; border-right: 1.8px solid var(--grey); border-bottom: 1.8px solid var(--grey); transform: rotate(45deg); margin: 0 4px 3px; transition: transform 0.15s; }
  .open > .card-head .chev, .open .card-head-row .chev { transform: rotate(-135deg); margin-bottom: -3px; }
  .flag { flex: none; display: grid; place-items: center; width: 18px; height: 18px; border-radius: 50%; background: var(--signal); color: #fff; font-weight: 700; font-size: 12px; }
  .flag.err { background: var(--err); }
  .flag.todo { background: var(--sky); color: var(--on-sky); }
  .card-tools { display: flex; align-items: center; gap: 2px; padding-right: 6px; }
  .icon { display: grid; place-items: center; width: 28px; height: 28px; border: 0; border-radius: 6px; background: none; color: var(--grey); cursor: pointer; font-size: 18px; line-height: 1; padding: 0; }
  .icon svg { width: 14px; height: 14px; fill: none; stroke: currentColor; stroke-width: 1.9; stroke-linecap: round; stroke-linejoin: round; }
  .icon:hover:not(:disabled) { background: var(--sky-l); color: var(--sky-d); }
  .icon.x:hover { background: var(--err-bg); color: var(--red); }
  .icon:disabled { opacity: 0.3; cursor: default; }
  .card-body { padding: 4px 16px 16px; border-top: 1px solid var(--line); }
  .card-body :global(.seg.wide) { margin-top: 12px; }
  /* Auswahl als Feld neben einem Zahlenfeld: gleiche Höhe und Oberkante */
  .card-body :global(.grid2 > .field > .seg.wide) { margin: 0; min-height: 42px; }
  .card-body > :global(.field), .card-body :global(.more-body > .field) { margin-top: 14px; }
  .card-body :global(.grid2) { margin-top: 14px; }
  .row { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; }
  .num-sm { width: 130px; }
  .num-sm :global(.num-in) { width: 100%; }

  .add { position: relative; margin: 2px 0 10px; padding: 10px 12px; border: 1px dashed var(--disabled); border-radius: 10px; background: var(--mist); }
  .add-label { display: block; font-size: 13px; font-weight: 600; color: var(--slate-2); margin-bottom: 6px; }
  .add-btns { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; }
  .add-btn { display: flex; align-items: center; justify-content: center; gap: 6px; padding: 7px 6px; border: 1px solid var(--line); border-radius: 8px; background: var(--card); cursor: pointer; font: inherit; font-size: 13.5px; font-weight: 600; }
  .add-btn svg { flex: none; width: 13px; height: 13px; stroke: var(--sky-d); stroke-width: 2; stroke-linecap: round; }
  .add-btn:hover:not(:disabled) { border-color: var(--sky); }
  .add-btn:disabled { opacity: 0.45; cursor: default; }

  .fi-opt { margin-top: 22px; }
  @media (max-width: 560px) {
    .add-btns { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  }
  .from-nozzle { margin: -4px 0 16px; padding: 8px 12px; border-radius: 8px; background: var(--sky-l); font-size: 14px; }
  .back-link { padding: 0; border: 0; background: none; color: var(--sky); font: inherit; font-weight: 600; cursor: pointer; }
  .back-link:hover { color: var(--red); }
</style>
