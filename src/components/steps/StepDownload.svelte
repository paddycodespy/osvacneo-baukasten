<script lang="ts">
  import { sweepName } from '../../lib/osvac/sweep';
  import { THREAD } from '../../lib/osvac/thread';
  import { t } from '../../lib/i18n';
  import { isDesktop } from '../../lib/desktop';
  import { saveTarget, canPickWeb } from '../../lib/save.svelte';
  /** Schritt 4: Material, Download, Druckhinweise, mehrere Adapter auf ein Druckbett, Lizenz */
  import { app, FORMATS, LABELS, fmt, type FileEntry } from '../../lib/app.svelte';
  import { freeSummary } from '../../lib/osvac/freeform';
  import { gateName } from '../../lib/osvac/gate';
  import { magnetName } from '../../lib/osvac/magnet';
  import { changes, licenseUrl } from '../../lib/credits';
  import { exportName } from '../../lib/partnames';
  import { trunkEndName } from '../../lib/osvac/catalog';
  import HelpToggle from '../HelpToggle.svelte';
  import HelpText from '../HelpText.svelte';
  import SealFigure from '../SealFigure.svelte';
  import { SEAL_RING, sealRing, type SealGroove } from '../../lib/osvac/seal';
  import { PROBE, probeKey, probeSwivelGap, type ProbeRef } from '../../lib/osvac/probe';
  import { HOLDER_LABELS, holderName } from '../../lib/osvac/holder';

  const canPick = isDesktop || canPickWeb;
  /** Datei noch einmal speichern (in den jetzt gewählten Ordner; im Browser ohne Ordner: normaler Download) */
  async function resave(f: FileEntry) {
    try {
      await saveTarget.prepare();
      const where = await saveTarget.save(await (await fetch(f.url)).blob(), f.fileName, f.url);
      app.files = app.files.map((x) => (x === f ? { ...x, where } : x));
    } catch (e) {
      app.errorMsg = e instanceof Error ? e.message : String(e);
    }
  }
  /** Ordner, in dem die Dateien liegen (alle im selben Ordner: Name, sonst leer) */
  const savedIn = $derived.by(() => {
    const dirs = new Set(app.files.map((f) => f.where.replace(/[\\/][^\\/]*$/, '')));
    if (dirs.size !== 1) return '';
    const d = [...dirs][0];
    return d.split(/[\\/]/).pop() || d;
  });

  /** Maße der Dichtnut: mm mit Komma, Bereiche mit Halbgeviertstrich */
  const mm = (v: number, d = 2) => fmt(v, d);
  /** Größe der Kupplung, bei der Magnet-Platte mit Hinweis, wenn sie in der Kappe für einen Stecker steckt */
  const sealName = (s: SealGroove) => `F${fmt(s.d)}${s.cap ? t(' (in der Kappe)', ' (in the cap)') : ''}`;
  /** Kraft, mit der der Sog den Stecker hineinzieht (35 kPa auf die Fläche innerhalb der Dichtung) */
  const sogN = (s: SealGroove) => 0.035 * Math.PI * (s.centerD / 2) ** 2;
  /** O-Ring zum Kaufen: nach dem Außen-Ø (= B oder etwas mehr), Schnur 3,5 mm; Vorschläge mit ganzen Millimetern innen */
  const ORING_CORD = 3.5;
  const oring = (s: SealGroove) => {
    // Schnur 3,5 mm, außen B − 0,5 … B + 1 (Rückmeldung aus dem Forum: außen knapp unter B hält gerade noch,
    // so groß wie B oder etwas mehr sitzt perfekt; kleiner liegt hinten nicht an). Ganze Millimeter innen.
    const ids: number[] = [];
    for (let n = Math.ceil(s.outer - 0.5 - 2 * ORING_CORD); n + 2 * ORING_CORD <= s.outer + 1 + 1e-9; n++) ids.push(n);
    return ids.map((n) => `${n} × ${fmt(ORING_CORD, 1)}`).join(t(' oder ', ' or '));
  };
  /** Probestück in der Liste: was es ist und wie hoch */
  const probeText = (r: ProbeRef) => {
    if (r.t === 'F') return t(`Kupplung F${fmt(r.d)}: unterer Teil mit Bajonett und Dichtnut, ${PROBE.femaleH}\u00a0mm hoch`, `Coupling F${fmt(r.d)}: lower part with bayonet and seal groove, ${PROBE.femaleH}\u00a0mm high`);
    if (r.t === 'R') return t(`Kugelgelenk Ø${fmt(r.d)}: zwei Glieder mit ${fmt(r.grip, 2)}\u00a0mm Klemmung`, `Ball joint Ø${fmt(r.d)}: two links with ${fmt(r.grip, 2)}\u00a0mm grip`);
    if (r.t === 'M') return t(`Stecker M${fmt(r.d)}: vorderer Teil mit den Nasen, ${PROBE.maleH}\u00a0mm hoch, Spitze oben`, `Plug M${fmt(r.d)}: front part with the lugs, ${PROBE.maleH}\u00a0mm high, tip up`);
    if (r.t === 'S')
      return t(
        `Drehring ${r.orig ? 'wie im Original' : 'druckoptimiert'} für Schlauch H${fmt(r.d)}${r.housed ? ' (im Gehäuse des Steckers)' : ''}: beide Ringe, unten Sockel, oben Bund zum Anfassen`,
        `Swivel ring ${r.orig ? 'as in the original' : 'print-optimised'} for hose H${fmt(r.d)}${r.housed ? ' (in the plug housing)' : ''}: both rings, base at the bottom, collar to grip at the top`,
      );
    if (r.t === 'D') {
      const dv = (r.end === 'C' ? r.free.c : r.free.b)?.device;
      const what = dv?.mode === 'into' ? t('Zapfen (in die Öffnung)', 'Spigot (into the opening)') : t('Muffe (über den Stutzen)', 'Sleeve (over the port)');
      const both = r.free.c?.type === 'device' && r.free.b.type === 'device';
      return t(
        `Geräteanschluss${both ? ` an Ende ${r.end}` : ''}: ${what}${dv ? `, ${fmt(dv.length)}\u00a0mm tief` : ''}, ohne Formstücke`,
        `Device connection${both ? ` at end ${r.end}` : ''}: ${what}${dv ? `, ${fmt(dv.length)}\u00a0mm deep` : ''}, without fittings`,
      );
    }
    return t(
      `Rohrteil am Stutzen: innen Ø${fmt(r.pipe.d1Inner, 2)}–${fmt(r.pipe.d2Inner, 2)} mm, ${fmt(r.pipe.length)} mm tief, ohne Anschluss`,
      `Pipe section at the port: inside Ø${fmt(r.pipe.d1Inner, 2)}–${fmt(r.pipe.d2Inner, 2)} mm, ${fmt(r.pipe.length)} mm deep, without connection`,
    );
  };
  // Material der Probestücke messen, sobald der Kasten offen ist und das Modell steht
  $effect(() => {
    if (app.probeOpen && app.status === 'ready' && app.probes.length) void app.measureProbes();
  });
  const gramsOf = (r: ProbeRef) => {
    const g = app.probeGrams[probeKey(r)];
    if (!g) return '';
    const a = Math.round(g[0]), b = Math.round(g[1]);
    return `${t('ca.', 'approx.')} ${a === b ? a : `${a}–${b}`}\u00a0g`;
  };
  const probeBay = $derived(app.probes.some((r) => r.t === 'F' || r.t === 'M'));
  const probeSwivel = $derived(app.probes.find((r) => r.t === 'S'));
  const probePipe = $derived(app.probes.some((r) => r.t === 'P' || r.t === 'D'));
  const range = (a: number, b: number) => (Math.abs(a - b) < 0.05 ? mm(a, 1) : `${mm(a, 1)}–${mm(b, 1)}`);

  const pitchText = $derived(app.ownPitch ? t(`, Steigung ${fmt(app.hosePitch, 1)} mm`, `, pitch ${fmt(app.hosePitch, 1)} mm`) : '');
  const lead = $derived.by(() => {
    const k = app.kind;
    if (k.freeform) {
      const s = freeSummary(app.free);
      return t(`Freiform: ${s.long}${app.free.blocks.length ? `, dazwischen ${s.blocks}` : ''}.`, `Freeform: ${s.long}${app.free.blocks.length ? `, in between ${s.blocks}` : ''}.`);
    }
    if (k.gate) return t(`Schieber einzeln: ${gateName(app.gate).long}.`, `Blast gate on its own: ${gateName(app.gate).long}.`);
    if (k.magnet) return t(`Magnet-Schnellkupplung Ø100: ${magnetName(app.magnet, !!k.magnetOsvac).long}.`, `Magnetic quick coupling Ø100: ${magnetName(app.magnet, !!k.magnetOsvac).long}.`);
    if (k.holder) return `${HOLDER_LABELS[app.holder.type]}: ${holderName(app.holder, app.holder.type === 'male' ? app.input.maleDiameterInner : app.input.femaleDiameterInner).long}.`;
    if (k.drill)
      return t(
        `Bohrstaubfänger mit ${app.drill.port === 'female' ? `Kupplung F${fmt(app.input.femaleDiameterInner)}` : `Stecker M${fmt(app.input.maleDiameterInner)}`}, Loch Ø${fmt(app.drill.hole)} mm.`,
        `Drill dust catcher with ${app.drill.port === 'female' ? `coupling F${fmt(app.input.femaleDiameterInner)}` : `plug M${fmt(app.input.maleDiameterInner)}`}, hole Ø${fmt(app.drill.hole)} mm.`,
      );
    if (k.trunk) {
      const s = app.trunk, e = trunkEndName(s);
      return t(
        `Saugrüssel mit ${s.port === 'female' ? 'Kupplung F' : 'Stecker M'}${fmt(app.trunkD)}, ${s.links} Gliedern und Endstück ${e}${s.clamp ? `, Schelle für Säule Ø${fmt(s.column)} mm` : ', ohne Schelle'}.`,
        `Suction arm with ${s.port === 'female' ? 'coupling F' : 'plug M'}${fmt(app.trunkD)}, ${s.links} links and front end ${e}${s.clamp ? `, clamp for column Ø${fmt(s.column)} mm` : ', without clamp'}.`,
      );
    }
    if (k.sweep) return `${sweepName(app.sweep).long}.`;
    if (k.cap)
      return t(
        `Verschlusskappe: ${[app.cap.forF ? `Stopfen für die Kupplung F${fmt(app.input.femaleDiameterInner)}` : '', app.cap.forM ? `Kappe für den Stecker M${fmt(app.input.maleDiameterInner)}` : ''].filter(Boolean).join(' und ')}${app.cap.eye ? ', mit Öse' : ''}.`,
        `Closing cap: ${[app.cap.forF ? `stopper for the coupling F${fmt(app.input.femaleDiameterInner)}` : '', app.cap.forM ? `cap for the plug M${fmt(app.input.maleDiameterInner)}` : ''].filter(Boolean).join(' and ')}${app.cap.eye ? ', with eye' : ''}.`,
      );
    if (k.helper)
      return t(
        `Drehring-Lösehilfe ${[app.helper.forF ? `für Kupplungen F${fmt(app.input.femaleDiameterInner)}` : '', app.helper.forM ? `für Stecker M${fmt(app.input.maleDiameterInner)}` : ''].filter(Boolean).join(' und ')}.`,
        `Swivel release tool ${[app.helper.forF ? `for couplings F${fmt(app.input.femaleDiameterInner)}` : '', app.helper.forM ? `for plugs M${fmt(app.input.maleDiameterInner)}` : ''].filter(Boolean).join(' and ')}.`,
      );
    if (k.bleed) {
      const top = fmt(app.input[app.bleed.top === 'female' ? 'femaleDiameterInner' : 'maleDiameterInner']);
      return t(
        `Nebenluft-Regler: oben ${app.bleed.top === 'female' ? 'Kupplung F' : 'Stecker M'}${top}, unten Schlauch H${fmt(app.input.hoseDiameterInner)}${app.hoseHand === 'right' ? ' mit Rechtsgewinde' : ''}${pitchText}, ${app.swivelFixed ? 'ohne' : 'mit'} Drehring für den Schlauch${app.noSkirt ? ', ohne Knickschutz' : ''}.`,
        `Air bleed valve: top ${app.bleed.top === 'female' ? 'coupling F' : 'plug M'}${top}, bottom hose H${fmt(app.input.hoseDiameterInner)}${app.hoseHand === 'right' ? ' with right-hand thread' : ''}${pitchText}, ${app.swivelFixed ? 'without' : 'with'} swivel ring for the hose${app.noSkirt ? ', without kink guard' : ''}.`,
      );
    }
    if (k.link) {
      const side = (d: number, hd: string, p: number) => `H${fmt(d)}${hd === 'right' ? t(', Rechtsgewinde', ', right-hand thread') : ''}${p !== THREAD.pitch ? t(`, Steigung ${fmt(p, 1)} mm`, `, pitch ${fmt(p, 1)} mm`) : ''}`;
      const a = side(app.input.hoseDiameterInner, app.hoseHand, app.hosePitch), b = side(app.link.hoseB, app.link.handB, app.link.pitchB);
      const c = app.link.cable ? t(`mit Ausgang für ein Kabel Ø${fmt(app.link.cableD)} mm`, `with outlet for a cable Ø${fmt(app.link.cableD)} mm`) : t('ohne Kabelausgang', 'without cable outlet');
      return t(`Schlauchverbinder: unten (A) ${a}; oben (B) ${b}; ${c}.`, `Hose connector: bottom (A) ${a}; top (B) ${b}; ${c}.`);
    }
    const sizes = k.diameters.map((d) => `${LABELS[d].name} ${fmt(app.input[d])} mm`).join(', ');
    const stop = app.machine.stop && app.machine.mode === 'into';
    const stutzen = k.machine ? t(`, Stutzen Ø${fmt(app.machine.dOpen)} / ${fmt(app.machine.dDepth)} mm, ${app.machine.length} mm tief${stop ? ', mit Anschlag' : ''}`, `, port Ø${fmt(app.machine.dOpen)} / ${fmt(app.machine.dDepth)} mm, ${app.machine.length} mm deep${stop ? ', with stop' : ''}`) : '';
    return `${k.title}, ${sizes}${stutzen}${app.hasSwivel && app.hoseHand === 'right' ? t(', Rechtsgewinde', ', right-hand thread') : ''}${pitchText}${app.swivelFixed ? t(', ohne Drehring', ', without swivel ring') : ''}${app.noSkirt ? t(', ohne Knickschutz', ', without kink guard') : ''}.`;
  });
</script>

<h2>Download</h2>
<p class="lead">{lead}</p>

{#if app.filament}
  <div class="filament">
    <p>
      {t('Material: ca.', 'Material: approx.')} <strong>{app.gramsText} g PETG</strong>, {t('rund', 'about')} {fmt(app.filament.metersMin)}{Math.round(app.filament.metersMin) !== Math.round(app.filament.metersMax) ? `–${fmt(app.filament.metersMax)}` : ''} m {t('Filament', 'filament')}
      <!-- letztes Wort und „?“ zusammenhalten, sonst steht das „?“ allein in der nächsten Zeile -->
      {#if app.supports && app.hasSupport}({fmt(1.75, 2)} mm), {t('mit', 'with')} <span class="nw">{t('Druckhilfe.', 'print aid.')} <HelpToggle id="filament" /></span>{:else}<span class="nw">({fmt(1.75, 2)} mm). <HelpToggle id="filament" /></span>{/if}
    </p>
    <HelpText id="filament" />
  </div>
{/if}

{#if app.warnings.length}
  <ul class="warn">
    {#each app.warnings as w}
      <li>
        {w.text}
        {#if w.step !== undefined}
          <span class="fixes"><button type="button" class="fix" onclick={() => (app.step = w.step!)}>{w.step === 2 ? t('Zur Passung', 'To fit') : app.kind.freeform ? t('Zum Aufbau', 'To layout') : app.kind.magnet ? t('Zu den Teilen', 'To parts') : app.kind.holder ? t('Zum Halter', 'To holder') : t('Zu den Größen', 'To sizes')}</button></span>
        {/if}
      </li>
    {/each}
  </ul>
{/if}

<div class="target">
  <span class="t-label">{t('Speichern in', 'Save to')}</span>
  <span class="t-dir" title={saveTarget.path || undefined}>
    <svg viewBox="0 0 20 16" aria-hidden="true"><path d="M1.5 3.5a1.5 1.5 0 0 1 1.5-1.5h4l2 2h8a1.5 1.5 0 0 1 1.5 1.5v7.5a1.5 1.5 0 0 1-1.5 1.5H3a1.5 1.5 0 0 1-1.5-1.5Z" /></svg>
    <strong>{saveTarget.name}</strong>{#if canPick && !saveTarget.custom}<span class="t-std">{t('(Standard)', '(default)')}</span>{/if}
  </span>
  {#if canPick}
    <button type="button" class="ghost sm" onclick={() => saveTarget.pick()}>{t('Ordner wählen\u00a0…', 'Choose folder\u00a0…')}</button>
    {#if saveTarget.custom}<button type="button" class="t-reset" onclick={() => saveTarget.reset()}>{t('Standard', 'Default')}</button>{/if}
  {/if}
  {#if isDesktop && saveTarget.path}<span class="t-path">{saveTarget.path}</span>{/if}
  {#if !canPick}<span class="t-path">{t('Den Ordner legt der Browser fest. In seinen Einstellungen lässt sich einschalten, dass er jedes Mal fragt, wo gespeichert werden soll.', 'The browser decides the folder. In its settings you can turn on that it asks every time where to save.')}</span>{/if}
  {#if !isDesktop && saveTarget.custom && saveTarget.denied}<span class="t-path">{t('Kein Zugriff auf den Ordner erlaubt, deshalb normaler Download. Beim nächsten Download fragt der Browser wieder.', 'No access to the folder allowed, so a normal download is used. The browser will ask again on the next download.')}</span>{/if}
</div>

<div class="downloads">
  {#each FORMATS as f (f.id)}
    <button class="dl" class:active={app.activeFormat === f.id} disabled={app.status !== 'ready' || !!app.exporting} onclick={() => app.download(f.id)}>
      <strong>{t(`${f.label} herunterladen`, `Download ${f.label}`)}</strong><small>{f.hint}</small>
    </button>
  {/each}
</div>

<details class="box" open>
  <summary>{t('Druckhinweise', 'Printing notes')}</summary>
  <ul class="tips">
    {#each app.printTips as tip}<li>{tip}</li>{/each}
  </ul>
</details>

{#if app.probes.length && app.status !== 'error'}
  <details class="box probe" bind:open={app.probeOpen}>
    <summary>{t('Probestück zum Testen der Passung', 'Test piece for checking the fit')}</summary>
    <p class="hint">
      {t('Bevor der ganze Adapter gedruckt wird: nur die Stellen, auf die es bei der Passung ankommt, mit wenig Material. Passt etwas nicht, in „Passung“ das Spiel ändern', 'Before printing the whole adapter: only the areas that matter for the fit, with little material. If something doesn\'t fit, change the clearance under "Fit"')}
      {t('und noch einmal probieren. Auf Kupplung, Stecker und Drehring steht das Spiel, auf dem Rohrteil die Maße; so lassen sich mehrere Versuche auseinanderhalten.', 'and try again. The clearance is written on the coupling, plug and swivel ring, the sizes on the pipe section; that way several attempts can be told apart.')}
    </p>
    <div class="checks probe-list">
      {#each app.probes as r (probeKey(r))}
        <label><input type="checkbox" checked={!app.probeOff.includes(probeKey(r))} onchange={() => app.toggleProbe(r)} /> <span>{probeText(r)}{#if gramsOf(r)}, {gramsOf(r)}{/if}</span></label>
      {/each}
    </div>
    <div class="plate-dl">
      <span>{t('Probestück herunterladen:', 'Download test piece:')}</span>
      {#each FORMATS as f (f.id)}
        <button class="ghost sm" disabled={!app.probeSel.length || !!app.probeBusy || !!app.exporting} onclick={() => app.downloadProbe(f.id)}>{app.probeBusy === f.id ? t('Wird erzeugt\u00a0…', 'Generating\u00a0…') : f.label}</button>
      {/each}
    </div>
    {#if app.kind.trunk}
      <p class="hint">{t('Kugelgelenk: ein Glied mit der Kugel in den Napf des anderen drücken. Es muss von Hand gehen und danach die Stellung halten. Sonst die Klemmung in „Passung“ ändern. Außen stehen Durchgang und Klemmung in mm.', 'Ball joint: push the ball of one link into the socket of the other. It must go in by hand and then hold its position. Otherwise change the grip in "Fit". The outside shows the bore and the grip in mm.')}</p>
    {/if}
    {#if probeBay}
      <p class="hint">
        {t(`Bajonett: Kupplung und Stecker mit ${fmt(app.input.maleFemaleGapSize, 2)} mm Spiel ineinanderdrehen. Sie sollen ohne Gewalt bis zum Anschlag gehen und dort einrasten.`, `Bayonet: twist the coupling and plug with ${fmt(app.input.maleFemaleGapSize, 2)} mm clearance together. They should go to the stop without force and lock there.`)}
        {t('Klemmt es: Spiel größer. Wackelt es deutlich: kleiner. Du kannst die Stücke auch an fertigen Teilen von osVAC neo derselben Größe probieren. Der Stecker steht hier mit der', 'If it jams: larger clearance. If it clearly wobbles: smaller. You can also try the pieces on finished osVAC neo parts of the same size. The plug stands here with the')}
        {t('Spitze oben; bei „Stecker einzeln“ und „Stecker ↔ Kupplung“ wird er mit der Spitze nach unten auf einer Druckhilfe gedruckt, dort kann die Passung leicht anders ausfallen.', 'tip up; for "Plug only" and "Plug ↔ coupling" it is printed tip down on a print aid, where the fit can turn out slightly different.')}
      </p>
    {/if}
    {#if probeSwivel}
      <p class="hint">
        {t(`Drehring: gedruckt wie im Adapter, mit ${fmt(probeSwivelGap(app.params, probeSwivel.housed, !!probeSwivel.orig), 2)} mm Spiel. Nach dem Druck Sockel festhalten und den Bund drehen:`, `Swivel ring: printed as in the adapter, with ${fmt(probeSwivelGap(app.params, probeSwivel.housed, !!probeSwivel.orig), 2)} mm clearance. After printing, hold the base and turn the collar:`)}
        {#if probeSwivel.orig}{t('In der Form des Originals sitzt er mit PETG oft fest und braucht Kraft; läuft er danach frei, passt das Spiel. Lässt er sich gar nicht lösen: Spiel größer oder die druckoptimierte Form wählen.', "In the original shape it often sticks with PETG and needs force; if it then runs freely, the clearance is right. If it won't come loose at all: increase the clearance or choose the print-optimised shape.")}{:else}{t('Löst er sich mit einem leichten Ruck und läuft dann frei, passt das Spiel. Klebt er fest: Spiel größer.', 'If it comes loose with a slight jerk and then runs freely, the clearance is right. If it sticks: increase the clearance.')}{/if}
        {t('Auch hier meldet der Slicer schwebende Bereiche; das ist gewollt.', 'The slicer reports floating regions here too; that is intended.')}
      </p>
    {/if}
    {#if probePipe}
      <p class="hint">
        {t(`Rohrteil bzw. Geräteanschluss: auf den Stutzen stecken bzw. in die Öffnung. Sitzt es zu stramm oder zu locker, die Luft (Zugabe) ändern${app.kind.freeform ? ' (Ende B bzw. C, Feineinstellungen)' : ' (in „Größen“ unter „Feineinstellungen“)'}.`, `Pipe section or device connection: push it onto the port or into the opening. If it is too tight or too loose, change the play (allowance)${app.kind.freeform ? ' (end B or C, fine settings)' : ' (under "Sizes", "Fine settings")'}.`)}
      </p>
    {/if}
  </details>
{/if}

{#if app.seals.length && app.status !== 'error' && !app.kind.holder}
  <details class="box seal" bind:open={app.sealOpen}>
    <summary>{t('Dichtung in der Kupplung', 'Seal in the coupling')}{app.seals.length === 1 ? ` ${sealName(app.seals[0])}` : ''}: {t('Maße der Nut', 'groove sizes')}</summary>
    <p class="hint">
      {t(`Unten in der Kupplung läuft rundum eine Nut für eine Dichtung: Rundschnur, O-Ring oder die Lippendichtung aus TPU (siehe unten). Sie reicht unten ${mm((app.seals[0].outer - app.seals[0].bore) / 2, 1)} mm weiter nach außen als die Bohrung darüber, so bleibt die Dichtung von selbst liegen.`, `At the bottom of the coupling a groove runs all round for a seal: cord, O-ring or the TPU lip seal (see below). At the bottom it reaches ${mm((app.seals[0].outer - app.seals[0].bore) / 2, 1)} mm further out than the bore above it, so the seal stays in place by itself.`)}
    </p>
    <SealFigure s={app.seals[0]} ring={sealRing(app.seals[0], app.sealSqueeze)} />
    {#each app.seals as s (s.d + '/' + s.gap + '/' + !!s.cap)}
      {#if app.seals.length > 1}<p class="seal-h">{t('Kupplung', 'Coupling')} {sealName(s)}</p>{/if}
      <table class="seal-t">
        <tbody>
          <tr><th>A</th><td>{t('Bohrung über der Nut', 'Bore above the groove')}</td><td>Ø{mm(s.bore)} mm</td></tr>
          <tr><th>B</th><td>{t(`Größter Ø der Nut, ${mm(s.outerZ)} mm über dem Boden`, `Largest Ø of the groove, ${mm(s.outerZ)} mm above the bottom`)}</td><td>Ø{mm(s.outer)} mm</td></tr>
          <tr><th>C</th><td>{t(`Rundung außen, Mittelpunkt auf Ø${mm(s.centerD)} mm`, `Outer rounding, centre on Ø${mm(s.centerD)} mm`)}</td><td>R{mm(s.radius)} mm</td></tr>
          <tr><th>D</th><td>{t('Höhe der Nut an der Bohrung', 'Groove height at the bore')}</td><td>{mm(s.heightAtBore)} mm</td></tr>
          <tr><th>E</th><td>{t('Steckerspitze über dem Boden (Spielraum der Nasen in der Nut)', 'Plug tip above the bottom (play of the lugs in the groove)')}</td><td>{range(s.tipMin, s.tipMax)} mm</td></tr>
          <tr><th></th><td>{t('Durchgang (Innen-Ø der Kupplung)', 'Passage (inner Ø of the coupling)')}</td><td>Ø{mm(s.inner)} mm</td></tr>
          <tr><th></th><td>{t('Ebene Fläche der Steckerspitze', 'Flat face of the plug tip')}</td><td>Ø{mm(s.tipInner)}–{mm(s.tipOuter)} mm</td></tr>
        </tbody>
      </table>
      <p class="hint">
        {t(`Passt: ein O-Ring mit ${fmt(3.5, 1)} mm Schnur, der außen so groß ist wie B (Ø${mm(s.outer)} mm) oder etwas größer, z. B.`, `Fits: an O-ring with ${fmt(3.5, 1)} mm cord whose outside is as large as B (Ø${mm(s.outer)} mm) or slightly larger, e.g.`)} <span class="nw">{t('O-Ring', 'O-ring')} {oring(s)}</span>
        {t('(innen × Schnur). Dann greift er in die Hinterschneidung und hält von selbst. Händler geben mal den Innen-, mal den Außen-Ø an: am besten mit dem Messschieber außen nachmessen. Ohne Dichtung hat die Verbindung etwas Spiel, mit Dichtung sitzt sie fest; eine dickere Schnur (4 mm) macht das Eindrehen deutlich schwerer. Der Sog zieht den Stecker kaum tiefer:', "(inside × cord). It then grips the undercut and holds by itself. Sellers give sometimes the inner, sometimes the outer Ø: best measure the outside with calipers. Without a seal the connection has some play; with a seal it sits firmly. A thicker cord (4 mm) makes turning it in much harder. The suction hardly pulls the plug deeper:")}
        {t(`Bei 35 kPa zieht er mit nur etwa ${fmt(sogN(s), 0)} N.`, `at 35 kPa it pulls with only about ${fmt(sogN(s), 0)} N.`)}
      </p>
    {/each}
    <p class="hint">
      {t(`Die Maße gelten${app.seals.every((s) => s.gap === app.seals[0].gap) ? ` bei ${fmt(app.seals[0].gap, 2)} mm Spiel zwischen Stecker und Kupplung` : ''} für einen Stecker mit demselben Spiel. Die Nut selbst ändert sich mit dem Spiel nicht, nur Bohrung und Stecker.`, `The sizes apply${app.seals.every((s) => s.gap === app.seals[0].gap) ? ` at ${fmt(app.seals[0].gap, 2)} mm clearance between plug and coupling` : ''} for a plug with the same clearance. The groove itself doesn't change with the clearance, only the bore and the plug.`)}
    </p>
    <p class="hint">
      {t('Gedruckt weicht die Nut je nach Drucker um etwa 0,1–0,2 mm ab, weil der obere Rand der Rundung beim Druck überhängt. Bei einer selbst konstruierten Dichtung deshalb erst eine zur Probe drucken.', 'Printed, the groove deviates by about 0.1–0.2 mm depending on the printer, because the upper edge of the rounding overhangs during printing. So for a seal you designed yourself, print a test one first.')}
      {t('Genau nachmessen und als Vorlage nehmen lässt sich die Nut im STEP-Modell.', 'The groove can be measured exactly and used as a template in the STEP model.')}
    </p>
    <p class="seal-h">{t('Lippendichtung aus TPU', 'TPU lip seal')}</p>
    <p class="hint">
      {t('Sie passt genau in die Nut (in der Skizze blau): Der Fuß hält in der Hinterschneidung, die dünne Lippe steht schräg nach oben. Der Stecker biegt sie beim', 'It fits exactly into the groove (blue in the sketch): the foot holds in the undercut, the thin lip points upwards at an angle. When the plug is turned in, it bends the lip')}
      {t('Eindrehen um die Vorspannung nach unten, so liegt sie rundum an der Steckerspitze an und dichtet. Neues TPU ist leicht klebrig: Die ersten Male geht die', 'down by the preload, so it rests against the plug tip all round and seals. New TPU is slightly sticky: the first few times the')}
      {t('Verriegelung schwerer, das gibt sich bald. Die Lippendichtung liegt beim Drucken flach und braucht keine Stützen.', 'locking is stiffer; that soon wears off. The lip seal lies flat when printing and needs no supports.')}
    </p>
    <fieldset class="field seal-sq">
      <legend class="field-label">{t('Vorspannung der Lippe', 'Lip preload')}</legend>
      <div class="slider">
        <input type="range" min={SEAL_RING.min} max={SEAL_RING.max} step={SEAL_RING.step} bind:value={app.sealSqueeze} aria-label={t('Vorspannung der Lippe', 'Lip preload')} />
        <output>{fmt(app.sealSqueeze, 2)} mm</output>
      </div>
      <p class="hint">{t(`So weit biegt der Stecker die Lippe nach unten, wenn er eingedreht ist. Zieht es noch Falschluft: größer. Geht der Stecker schwer: kleiner. Standard: ${fmt(SEAL_RING.squeeze, 2)} mm.`, `How far the plug bends the lip down when it is turned in. If air still leaks: larger. If the plug is stiff: smaller. Default: ${fmt(SEAL_RING.squeeze, 2)} mm.`)}</p>
    </fieldset>
    <table class="seal-t">
      <tbody>
        {#each app.seals as s (s.d + '/' + s.gap + '/' + !!s.cap)}
          {@const r = sealRing(s, app.sealSqueeze)}
          <tr><td>{t(`Für ${sealName(s)}: Ø${mm(2 * r.ri)}–${mm(r.outer)} mm, ${mm(r.h)} mm hoch, Lippe ${fmt(r.angle, 1)}° steil`, `For ${sealName(s)}: Ø${mm(2 * r.ri)}–${mm(r.outer)} mm, ${mm(r.h)} mm high, lip ${fmt(r.angle, 1)}° steep`)}</td><td>{t('ca.', 'approx.')} {mm(r.grams, 1)} g</td></tr>
        {/each}
      </tbody>
    </table>
    <div class="plate-dl">
      <span>{t('Lippendichtung herunterladen:', 'Download lip seal:')}</span>
      {#each FORMATS as f (f.id)}
        <button class="ghost sm" disabled={!!app.sealBusy || !!app.exporting} onclick={() => app.downloadSeal(f.id)}>{app.sealBusy === f.id ? t('Wird erzeugt\u00a0…', 'Generating\u00a0…') : f.label}</button>
      {/each}
    </div>
    <p class="hint">
      {t('Drucken: TPU, am besten 85A–95A (erprobt mit 95A), Schichthöhe 0,16 mm, 0,4-mm-Düse (die Lippe ist zwei Bahnen breit), Füllung 100 %, damit keine Hohlräume bleiben,', 'Printing: TPU, ideally 85A–95A (tested with 95A), layer height 0.16 mm, 0.4 mm nozzle (the lip is two lines wide), infill 100 % so no voids remain,')}
      {t('und Nahtposition „Zufällig“ (bei „Ausgerichtet“ gab es Fehlstellen). TPU druckt oft etwas dicker, deshalb hat der Fuß oben an der Rundung 0,1 mm Luft.', 'and seam position "Random" ("Aligned" caused flaws). TPU often prints slightly thicker, so the foot has 0.1 mm play at the top of the rounding.')}
      {t('Einsetzen: Lippendichtung etwas oval drücken, schräg durch die Bohrung schieben und rundum in die Nut drücken, bis der Fuß flach auf dem Boden liegt, Lippe nach oben. Erst', 'Fitting: squeeze the lip seal slightly oval, push it through the bore at an angle and press it into the groove all round until the foot lies flat on the bottom, lip up. Print')}
      {t('eine drucken und probieren, dann die Vorspannung anpassen.', 'one first and try it, then adjust the preload.')}
    </p>
  </details>
{/if}

<details class="box" open={app.plate.length > 0}>
  <summary>{t('Mehrere Adapter auf ein Druckbett', 'Several adapters on one print bed')}{app.plate.length ? ` (${app.plate.length})` : ''}</summary>
  <p class="hint">{t('Praktisch zum Testen: Adapter hinzufügen, dann etwas ändern (z. B. das Spiel) und wieder hinzufügen. Alle kommen nebeneinander in eine Datei.', 'Handy for testing: add the adapter, then change something (e.g. the clearance) and add it again. All go side by side into one file.')}</p>
  <button class="ghost sm" disabled={app.onPlate || app.status !== 'ready'} onclick={() => app.addToPlate()}>{app.onPlate ? t('Adapter bereits auf Druckbett vorhanden', 'Adapter already on the print bed') : t('Aktuellen Adapter hinzufügen', 'Add current adapter')}</button>
  {#if app.plate.length}
    <ul class="plate">
      {#each app.plate as p, i (p.key)}
        <li><span>{exportName(p.label)}{p.includeHelpers ? t(' mit Druckhilfe', ' with print aid') : ''}</span>{#if p.grams}<span class="g">{Math.round(p.grams[0]) === Math.round(p.grams[1]) ? Math.round(p.grams[0]) : `${Math.round(p.grams[0])}–${Math.round(p.grams[1])}`}&nbsp;g</span>{/if}<button class="x" aria-label={t(`${p.label} entfernen`, `Remove ${exportName(p.label)}`)} onclick={() => app.removeFromPlate(i)}>×</button></li>
      {/each}
    </ul>
    {#if app.plateGrams}<p class="plate-sum">{t('Zusammen ca.', 'Total approx.')} <strong>{app.plateGrams} g PETG</strong>.</p>{/if}
    <div class="plate-dl">
      <span>{t('Druckbett herunterladen:', 'Download print bed:')}</span>
      {#each FORMATS as f (f.id)}
        <button class="ghost sm" disabled={!!app.plateBusy || !!app.exporting} onclick={() => app.downloadPlate(f.id)}>{app.plateBusy === f.id ? t('Wird erzeugt\u00a0…', 'Generating\u00a0…') : f.label}</button>
      {/each}
    </div>
  {/if}
</details>
<p class="status-line" role="status">
  {#if app.exporting}{t(`${app.exporting.toUpperCase()} wird erzeugt\u00a0…`, `Generating ${app.exporting.toUpperCase()}\u00a0…`)}{:else if app.status !== 'ready'}{t('Die Downloads sind verfügbar, sobald die Berechnung fertig ist.', 'The downloads are available as soon as the calculation is finished.')}{/if}
</p>
{#if app.files.length}
  <div class="files">
    {#if isDesktop}
      <p>{savedIn ? t(`Gespeichert im Ordner „${savedIn}“.`, `Saved in the folder "${savedIn}".`) : t('Gespeichert.', 'Saved.')} {t('Mit „Speichern“ noch einmal in den gewählten Ordner:', 'Use "Save" to save again to the chosen folder:')}</p>
      <ul>
        {#each app.files as f (f.fileName)}
          <li>
            <span class="f-name" title={f.where}>{f.fileName}</span> <span>{fmt(f.size / 1024 / 1024, 1)} MB</span>
            {#if f.where}<button type="button" class="f-act" onclick={() => saveTarget.reveal(f.where)}>{t('Im Ordner zeigen', 'Show in folder')}</button>{/if}
            <button type="button" class="f-act" onclick={() => resave(f)}>{t('Speichern', 'Save')}</button>
          </li>
        {/each}
      </ul>
    {:else if saveTarget.custom}
      <!-- Browser mit gewähltem Ordner: noch einmal dorthin speichern statt in den Download-Ordner des Browsers -->
      <p>{app.files.every((f) => f.where) && savedIn ? t(`Gespeichert im Ordner „${savedIn}“.`, `Saved in the folder "${savedIn}".`) : t('Fertige Dateien.', 'Finished files.')} {t('Mit „Speichern“ noch einmal in den gewählten Ordner:', 'Use "Save" to save again to the chosen folder:')}</p>
      <ul>
        {#each app.files as f (f.fileName)}
          <li>
            <span class="f-name">{f.fileName}</span> <span>{fmt(f.size / 1024 / 1024, 1)} MB</span>
            <button type="button" class="f-act" onclick={() => resave(f)}>{t('Speichern', 'Save')}</button>
          </li>
        {/each}
      </ul>
    {:else}
      <p>{t('Fertige Dateien. Falls der Download nicht von selbst startet, hier klicken:', 'Finished files. If the download doesn\'t start by itself, click here:')}</p>
      <ul>
        {#each app.files as f (f.fileName)}
          <li><a href={f.url} download={f.fileName}>{f.fileName}</a> <span>{fmt(f.size / 1024 / 1024, 1)} MB</span></li>
        {/each}
      </ul>
    {/if}
    <button type="button" class="ghost sm" onclick={() => app.clearFiles()}>{t('Liste leeren', 'Clear list')}</button>
  </div>
{/if}
<div class="license">
  <p class="credit">{t('Basiert auf', 'Based on')} <a href="https://osvacneo.de" target="_blank" rel="noopener noreferrer" title={t('osvacneo.de öffnen', 'Open osvacneo.de')}>osVAC neo</a> {t('von', 'by')} Ludo Kerz,<br />{t('ursprünglich entstanden im Hobbyhimmel Stuttgart.', 'originally created at Hobbyhimmel Stuttgart.')}</p>
  <p>{changes()}</p>
  <p>
    {t('Lizenz:', 'Licence:')} <a href={licenseUrl()} target="_blank" rel="noopener noreferrer">CC BY-NC-SA 4.0</a><br />
    {t('Weitergabe mit Namensnennung, nicht kommerziell, unter gleichen Bedingungen. Das gilt auch für die erzeugten Dateien.', 'Share with attribution, non-commercially, under the same terms. This also applies to the generated files.')}
  </p>
  <p class="author">
    {t('osVAC neo Baukasten von', 'osVAC neo Kit by')}
    <a class="gh" href="https://github.com/paddycodespy" target="_blank" rel="noopener noreferrer"
      >paddycodespy<svg viewBox="0 0 16 16" aria-label={t('auf GitHub', 'on GitHub')}><path d="M8 0a8 8 0 0 0-2.5 15.6c.4 0 .5-.2.5-.4v-1.5c-2.2.5-2.7-1-2.7-1-.4-.9-.9-1.2-.9-1.2-.7-.5.1-.5.1-.5.8.1 1.2.8 1.2.8.7 1.3 1.9.9 2.4.7 0-.5.3-.9.5-1.1-1.8-.2-3.6-.9-3.6-4 0-.9.3-1.6.8-2.1-.1-.2-.4-1 .1-2.1 0 0 .7-.2 2.2.8a7.5 7.5 0 0 1 4 0c1.5-1 2.2-.8 2.2-.8.4 1.1.2 1.9.1 2.1.5.6.8 1.3.8 2.1 0 3.1-1.9 3.7-3.6 3.9.3.3.5.8.5 1.5v2.2c0 .2.1.5.6.4A8 8 0 0 0 8 0Z" /></svg></a
    >
  </p>
  <p class="version">{t('Baukasten-Version', 'Kit version')} {__APP_VERSION__}</p>
  <p class="lic"><a class="lic-link" href={t('./lizenzen.html', './licenses.html')} target="_blank" rel="noopener">{t('Verwendete Bausteine und ihre Lizenzen', 'Components used and their licences')}<svg class="arr" viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3.5 10.5 8 6 12.5" /></svg></a></p>
</div>

<style>
  .seal-h { margin: 10px 0 2px; font-weight: 600; font-size: 14px; }
  .seal-t { border-collapse: collapse; font-size: 14px; color: var(--slate-2); width: 100%; }
  .seal-t th { width: 1.4em; text-align: left; color: var(--sky-d); font-weight: 700; vertical-align: top; padding: 2px 0; }
  .seal-t td { padding: 2px 6px 2px 0; vertical-align: top; }
  .seal-t td:last-child { text-align: right; white-space: nowrap; color: var(--graphite); font-weight: 600; }
  .seal-t tr + tr { border-top: 1px solid var(--line); }
  .seal-sq { margin: 8px 0 4px; border: 0; padding: 0; }
  .seal-sq .hint { font-weight: 400; }
</style>
