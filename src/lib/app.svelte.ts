/**
 * Zustand der Anwendung: Eingaben aller Schritte, daraus abgeleitete Werte, Export und Druckbett.
 * Die Schritt-Komponenten lesen und ändern diesen Zustand direkt; App.svelte kümmert sich um Vorschau und Berechnung.
 * Der Stand wird im Browser gespeichert und beim nächsten Start wiederhergestellt.
 */
import { PITCH_LIMITS, THREAD, withPitch } from './osvac/thread';
import { t, getLang } from './i18n';
import { exportFile, exportPlate, makeBuild, measureObjects, type PlateItem } from './cad';
import { saveTarget } from './save.svelte';
import { kindById, kindSelectable, SEAL_RING_KIND, PROBE_KIND, type DiameterKey } from './osvac/catalog';
import { probeKey, probeCode, type ProbeRef } from './osvac/probe';
import { DEFAULT_HOLDER, HOLDER_LABELS, HOLDER_LIMITS, holderName, hookLayout, quiverLayout, dockLayout, clipLayout, clipBed, clipCount, CLIP_BED, type HolderSpec, type HolderType } from './osvac/holder';
import { DEFAULT_INPUT, deriveParams, type OsvacInput } from './osvac/params';
import type { ExportFormat } from './worker/protocol';
import { SEAL_RING, type SealGroove } from './osvac/seal';
import { pipeWall, type PipeSpec } from './osvac/machine';
import type { Dimensions } from './viewer';
import { slipRingGapMax, SWIVEL_PRINT } from './osvac/hose';
import { estimateFilament } from './filament';
import { userMessage } from './errors';
import { TEMPLATES, planFree, freeSummary, withFreshIds, specKey, flangeExtent, BRIM_FROM, AUTO_HOLE_D, type FreeSpec } from './osvac/freeform';
import { clipperReady, clipperLoaded } from './osvac/contour';
import { freeMaleOnBed, magnetPlateInfo, DEFAULT_HELPER, type HelperSpec } from './osvac/assemblies';
import { BLEED } from './osvac/bleed';
import { DEFAULT_LINK, LINK_LIMITS, linkLayout, linkParamsB, type LinkSpec } from './osvac/link';
import { DEFAULT_NOZZLE, NOZZLE_KINDS, NOZZLE_LIMITS, nozzleIssues, nozzleLayout, nozzleToFree, type NozzleSpec } from './osvac/nozzle';
import { DEFAULT_MAGNET, MAGNET_LIMITS, MAGNET_SIZES, MAG, PORT_D, magnetLayout, magnetName, type MagnetSpec, type MagnetSize, type MagnetPort, type MagnetHose } from './osvac/magnet';
import { DEFAULT_GATE, GATE_GAP, snapPlateGap, MOUNT_LABELS, ORIENT_LABELS, FLAP_D_MIN, WALL_MORE, gateLayout, gateName, type GateSpec, type GateMount, type GateOrient } from './osvac/gate';
import { flapLayout, flapOpenRatio } from './osvac/flap';
import { DEFAULT_TRUNK, TRUNK_LIMITS, TRUNK_B_LABELS, TRUNK_A_LABELS, segLayout, clampGapMin, clampScrew, funnelLayout, hoodLayout, areaRatio, type TrunkSpec } from './osvac/trunk';
import { trunkNozzle } from './osvac/assemblies';
import { trunkName } from './osvac/catalog';

export const FORMATS: { id: ExportFormat; label: string; readonly hint: string }[] = [
  { id: '3mf', label: '3MF', get hint() { return t('Empfohlen für Bambu Studio, PrusaSlicer, Orca, Cura', 'Recommended for Bambu Studio, PrusaSlicer, Orca, Cura'); } },
  { id: 'stl', label: 'STL', get hint() { return t('Funktioniert mit jedem Slicer', 'Works with any slicer'); } },
  { id: 'step', label: 'STEP', get hint() { return t('Exaktes CAD-Modell zum Weiterkonstruieren', 'Exact CAD model for further design work'); } },
];

/** Startwerte (auf diese setzt „Zurücksetzen“ zurück) */
/**
 * Startwerte der App. Drehring am Schlauch 0,35 mm statt 0,3 mm wie im Original (DEFAULT_INPUT, bleibt für den Abgleich
 * mit Fusion). Testdrucke F32H36 mit PETG (Sunlu) und 0,2-mm-Schichten, 16./17.11.: bei 0,35 und bei 0,45 mm saß der
 * Ring fest, 0,45 mm zog dabei deutlich mehr Fäden. Ursache vermutlich nicht das Spiel, sondern die ersten Bahnen des
 * Außenrings, die frei 0,45–0,55 mm über dem Innenring gedruckt werden und durchhängen. Daher wieder 0,35 mm (wie das
 * Höchstmaß bei 9 mm Materialstärke an der Kupplung).
 * Seit es den druckoptimierten Drehring zur Wahl gibt, ist der Standard wieder 0,3 mm wie im Original (gilt für beide
 * Bauarten; beim druckoptimierten sind die Schrägen 0,15 mm weiter).
 */
export const START_INPUT: OsvacInput = { ...DEFAULT_INPUT, maleDiameterInner: 32, femaleDiameterInner: 32, hoseDiameterInner: 36, slipRingGapSize: 0.3 };

/** Bauart des Drehrings am Schlauch: wie im Original oder druckoptimiert */
export type SwivelStyle = 'original' | 'print';
/** Standard seit 0.6: druckoptimierter Drehring */
export const SWIVEL_DEFAULT: SwivelStyle = 'print';

/** Bereiche der Eingabefelder (beim Laden eines gespeicherten Stands) */
const INPUT_LIMITS: Record<keyof OsvacInput, [number, number]> = {
  maleDiameterInner: [15, 60],
  femaleDiameterInner: [15, 60],
  hoseDiameterInner: [15, 60],
  generalMaterialWidth: [7, 9],
  maleFemaleGapSize: [0.1, 0.5],
  slipRingGapSize: [0.2, 0.8],
  supportStructureGapSize: [0.1, 1],
};

export type MachineMode = 'over' | 'into';
export const MACHINE_DEFAULT = { mode: 'over' as MachineMode, dOpen: 32, dDepth: 33, length: 30, wall: 3, allowance: 0.2, holes: true, transition: 8, ribs: false, slots: false };
export type Machine = typeof MACHINE_DEFAULT;
const MACHINE_KEYS = ['dOpen', 'dDepth', 'length', 'wall', 'allowance', 'holes', 'transition', 'ribs', 'slots'] as const;
const MACHINE_FLAGS: readonly string[] = ['holes', 'ribs', 'slots'];

export const LABELS: Record<DiameterKey, { readonly name: string; readonly word: string; letter: 'F' | 'M' | 'H'; readonly hint: string; presets: number[] }> = {
  femaleDiameterInner: { get name() { return t('Kupplung (F)', 'Coupling (F)'); }, get word() { return t('Kupplung', 'Coupling'); }, letter: 'F', get hint() { return t('Innendurchmesser der Bajonett-Kupplung', 'Inner diameter of the bayonet coupling'); }, presets: [25, 32, 36, 40, 50] },
  maleDiameterInner: { get name() { return t('Stecker (M)', 'Plug (M)'); }, get word() { return t('Stecker', 'Plug'); }, letter: 'M', get hint() { return t('Innendurchmesser des Steckers', 'Inner diameter of the plug'); }, presets: [25, 32, 36, 40, 50] },
  hoseDiameterInner: { get name() { return t('Schlauch (H)', 'Hose (H)'); }, get word() { return t('Schlauch', 'Hose'); }, letter: 'H', get hint() { return t('Innendurchmesser des Schlauchs', 'Inner diameter of the hose'); }, presets: [27, 32, 36, 40, 50] },
};

/** Beschriftung der Zahlenfelder beim Stutzen (auch in Meldungen „… auf … setzen“, die das Feld markieren) */
export const MF = {
  depth: () => t('Tiefe (Steckweg)', 'Depth (insertion)'),
  wall: () => t('Wandstärke', 'Wall thickness'),
  transition: () => t('Übergangslänge', 'Transition length'),
};

/** todo: es fehlt noch eine Eingabe (z. B. Kontur), daher wird nicht gerechnet */
export type Status = 'start' | 'preview' | 'detail' | 'ready' | 'error' | 'todo';
/** where: wo die Datei liegt (voller Pfad im Programm, „Ordner/Name“ im Browser), '' = normaler Download */
export type FileEntry = { fileName: string; url: string; size: number; key: string; where: string };

/** Zahl für die Oberfläche: Komma (Deutsch) bzw. Punkt (Englisch) */
export const fmt = (v: number, d = 1) => v.toLocaleString(getLang() === 'en' ? 'en-GB' : 'de-DE', { maximumFractionDigits: d });
const round2 = (v: number) => Math.round(v * 100) / 100;

// alter Name bleibt, damit gespeicherte Stände nach Umbenennungen erhalten bleiben
const STORE_KEY = 'osvacneo-konfigurator:stand:v1';
/** Mehrfach-Druckbett getrennt gespeichert (gehört nicht zum Stand, „Neu anfangen“ lässt es stehen) */
const PLATE_KEY = 'osvacneo-baukasten:druckbett:v1';

class AppState {
  // ---------------------------------------------------------------- Eingaben
  step = $state(0);
  kindId = $state('MF');
  input = $state<OsvacInput>({ ...START_INPUT });
  /**
   * Druckhilfe je Verbindung (Anzeige und Export, berechnet wird sie immer). Gespeichert sind nur die
   * abgeschalteten Verbindungen, Standard ist überall an.
   */
  supportsOff = $state<Record<string, true>>({});
  get supports() {
    return !this.supportsOff[this.kindId];
  }
  set supports(on: boolean) {
    const { [this.kindId]: _, ...rest } = this.supportsOff;
    this.supportsOff = on ? rest : { ...rest, [this.kindId]: true };
  }
  machine = $state<Machine>({ ...MACHINE_DEFAULT });
  /** Freiform: Aufbau, zuletzt gewählte Vorlage, aufgeklappte Karte */
  freeState = $state<FreeSpec>(TEMPLATES[0].make());
  /** Saugdüse: Formular; gebaut wird der daraus erzeugte Freiform-Aufbau */
  nozzle = $state<NozzleSpec>(structuredClone(DEFAULT_NOZZLE));
  nozzleFree = $derived(nozzleToFree($state.snapshot(this.nozzle)));
  /** Aufbau, der gerade gilt: bei der Saugdüse der erzeugte (nur lesen), sonst der Freiform-Aufbau */
  /** Nebenluft-Regler: oben Kupplung oder Stecker, Spiel am Drehring (Größen in input: F/M oben, H unten) */
  bleed = $state<{ top: 'female' | 'male'; bleedGap: number }>({ top: 'female', bleedGap: BLEED.gap });
  /** Drehring am Schlauch (FxxHyy, MxxHyy, Nebenluft-Regler): Bauart */
  swivelStyle = $state<SwivelStyle>(SWIVEL_DEFAULT);
  /** Schlauchgewinde (FxxHyy, MxxHyy, Nebenluft-Regler): Standard links wie im Original */
  hoseHand = $state<'left' | 'right'>('left');
  /** Steigung des Schlauchgewindes (FxxHyy, MxxHyy, Nebenluft-Regler) in mm: Standard 5 wie im Original */
  hosePitch = $state(THREAD.pitch);
  /** Schlauchverbinder: oberer Schlauch und Kabelausgang (unterer Schlauch: input.hoseDiameterInner, hoseHand, hosePitch) */
  link = $state<LinkSpec>({ ...DEFAULT_LINK });
  linkSize = $derived.by(() => {
    const s = $state.snapshot(this.link);
    return linkLayout(withPitch(this.params, this.hosePitch), linkParamsB(this.params, s), s);
  });
  linkIsDefault = $derived(
    (Object.keys(DEFAULT_LINK) as (keyof LinkSpec)[]).every((k) => this.link[k] === DEFAULT_LINK[k]) &&
      this.input.hoseDiameterInner === START_INPUT.hoseDiameterInner && this.hoseHand === 'left' && this.hosePitch === THREAD.pitch,
  );
  resetLink() {
    this.link = { ...DEFAULT_LINK };
    this.input.hoseDiameterInner = START_INPUT.hoseDiameterInner;
    this.hoseHand = 'left';
    this.hosePitch = THREAD.pitch;
  }
  /** Aufbau, der gerade gilt: bei der Saugdüse der erzeugte (nur lesen), sonst der Freiform-Aufbau */
  get free(): FreeSpec {
    return this.kind.nozzle ? this.nozzleFree : this.freeState;
  }
  set free(v: FreeSpec) {
    if (!this.kind.nozzle) this.freeState = v;
  }
  /** Saugdüse in die Freiform übernehmen (als Bausteine weiterbearbeiten) */
  toFreeform() {
    this.freeState = withFreshIds(structuredClone($state.snapshot(this.nozzleFree)));
    this.freeTemplate = '';
    this.fromKind = 'NOZZLE';
    this.freeRef = specKey(this.freeState);
    this.freeOpen = 'B';
    this.kindId = 'FREE';
  }
  /** Freiform kommt aus Saugdüse oder Nebenluft-Regler: Link „Zurück zu …“, bis eine Vorlage geladen wird */
  fromKind = $state<'' | 'NOZZLE'>('');
  /** Stand der Freiform beim Übernehmen (für „geändert?“) */
  freeRef = $state('');
  /**
   * Wurde der Freiform-Aufbau gegenüber seiner Vorlage bzw. der übernommenen Düse verändert? Dann fragt
   * „In der Freiform weiterbauen“ nach, bevor es ihn ersetzt.
   */
  get freeModified(): boolean {
    const k = specKey($state.snapshot(this.freeState));
    const tpl = TEMPLATES.find((x) => x.id === this.freeTemplate);
    return tpl ? k !== specKey(tpl.make()) : k !== this.freeRef;
  }
  /** Düsenart wählen: setzt deren Maße (Anschluss, Wand und Extras bleiben) */
  setNozzleKind(id: NozzleSpec['kind']) {
    const k = NOZZLE_KINDS.find((x) => x.id === id)!;
    Object.assign(this.nozzle, k.values, { kind: id });
    // mit den gewählten Extras ist manche Düse länger nötig als der Standard der Düsenart
    this.nozzle.length = Math.max(this.nozzle.length, nozzleLayout($state.snapshot(this.nozzle)).minLength);
  }
  freeTemplate = $state(TEMPLATES[0].id);
  freeOpen = $state<number | 'A' | 'B' | 'C' | null>(null);
  /** Schieber einzeln */
  gate = $state<GateSpec>({ ...DEFAULT_GATE });
  /** Drehring-Lösehilfe: welche Halter */
  helper = $state<HelperSpec>({ ...DEFAULT_HELPER });
  /** Lösehilfe: Halter an- oder abwählen (einer bleibt immer) */
  toggleHelper(k: 'forF' | 'forM') {
    const o = k === 'forF' ? 'forM' : 'forF';
    if (this.helper[k] && !this.helper[o]) return;
    this.helper[k] = !this.helper[k];
  }
  /** Saugrüssel: Glieder, Anschluss A (Größe in input bzw. Rohrteil in machine), Endstück B */
  trunk = $state<TrunkSpec>({ ...DEFAULT_TRUNK });
  /** Saugrüssel mit Rohrteil am Stutzen: nutzt Formular und Prüfungen der Stutzen-Adapter */
  trunkPipe = $derived.by(() => !!this.kind.trunk && this.trunk.a === 'machine');
  /** Stutzen-Adapter oder Saugrüssel am Stutzen */
  machineLike = $derived.by(() => !!this.kind.machine || this.trunkPipe);
  trunkSeg = $derived(segLayout(this.trunk.d, this.trunk.fit));
  trunkClamp = $derived(this.trunk.clamp && this.trunk.a !== 'machine');
  /** Saugrüssel mit Teilen von osVAC neo (Spiel und Materialstärke zählen) */
  trunkOsvac = $derived.by(() => !!this.kind.trunk && (this.trunk.a !== 'machine' || this.trunk.b === 'male' || this.trunk.b === 'female'));
  /** Druck- und Montagehinweise zum Saugrüssel */
  trunkTips = $derived.by(() => {
    const s = this.trunk;
    const tips = [
      t('PETG nehmen, kein TPU (die Glieder würden durchhängen). 3 Wände, 15–20 % Füllung. Jedes Glied ist ein eigenes Objekt; passt nicht alles auf ein Druckbett, verteilt der Slicer die Teile auf mehrere Platten (z. B. „Anordnen“ in Bambu Studio oder Orca).', 'Use PETG, not TPU (the links would sag). 3 walls, 15–20 % infill. Each link is a separate object; if not everything fits on one bed, the slicer spreads the parts over several plates (e.g. "Arrange" in Bambu Studio or Orca).'),
      t('Zusammenbau: Die Kugel eines Glieds in den Napf des nächsten drücken, am besten mit dem Handballen auf einer festen Unterlage; es rastet hörbar ein. Erst die Glieder miteinander, dann den Anschluss auf die Kugel des ersten Glieds und zuletzt den Napf des letzten Glieds auf die Kugel des Endstücks.', 'Assembly: press the ball of one link into the socket of the next, ideally with the heel of your hand on a firm surface; it clicks in audibly. First the links together, then the connection onto the ball of the first link, and finally the socket of the last link onto the ball of the end piece.'),
      t(`Halten die Gelenke nicht fest genug, in „Passung“ die Klemmung erhöhen (jetzt ${fmt(s.fit, 2)} mm); gehen sie zu schwer zusammen, verringern. Am besten zuerst das Probestück drucken.`, `If the joints don't hold firmly enough, increase the grip in "Fit" (now ${fmt(s.fit, 2)} mm); if they are too hard to press together, reduce it. Best print the test piece first.`),
    ];
    if (this.trunkClamp)
      tips.push(
        t('Wichtig: Einen Gummistreifen in die Nut innen legen, z. B. ein Stück Fahrradschlauch. Ohne Gummi rutscht die Schelle auf der glatten Säule und der Rüssel dreht sie mit seinem Gewicht weg.', 'Important: put a rubber strip into the groove inside, e.g. a piece of bicycle inner tube. Without rubber the clamp slips on the smooth column and the arm turns it away with its weight.'),
      );
    if (this.trunkClamp)
      tips.push(
        t(`Schelle: eine Zylinderkopfschraube M5 × ${clampScrew()} mit Innensechskant (ISO 4762 bzw. DIN 912) und eine selbstsichernde Mutter M5 (DIN 985). Die Mutter von oben in den Schlitz der Lasche am Rohr legen, die Schraube von der anderen Seite durchstecken und mit einem Innensechskantschlüssel 4 mm festziehen${s.column >= 90 ? ' (der Kopf sitzt tief in der Lasche: den langen Schenkel des Schlüssels nehmen)' : ''}. Kopf und Schraubenende verschwinden in den Laschen. Die Säule genau messen: Die Schelle zieht sich nur etwa 1,3 mm im Durchmesser zusammen.`, `Clamp: one M5 × ${clampScrew()} socket head cap screw (ISO 4762 / DIN 912) and a self-locking M5 nut (DIN 985). Drop the nut into the slot of the ear next to the pipe from above, push the screw through from the other side and tighten it with a 4 mm hex key${s.column >= 90 ? ' (the head sits deep in the ear: use the long arm of the key)' : ''}. Head and screw end disappear inside the ears. Measure the column accurately: the clamp only closes by about 1.3 mm in diameter.`),
        t('Die Schelle steht beim Druck auf ihrem Fuß, das Säulenloch ist oben spitz (Tropfenform); so geht es ohne Stützen. Die Spitze liegt im Spalt und stört beim Klemmen nicht.', 'The clamp stands on its foot when printed; the column hole is pointed at the top (teardrop shape), so it prints without supports. The point lies in the gap and doesn\'t get in the way when clamping.'),
      );
    if (s.b === 'hood' || s.b === 'half')
      tips.push(t(`Bohrhaube: Das Loch (Ø${fmt(s.hole)}) muss mindestens 20 mm größer sein als der größte Bohrer und das Bohrfutter, sonst kann der drehende Bohrer die Haube am Rand erfassen. Die Haube vor dem Einschalten so einstellen, dass sie nirgends am Bohrer oder Futter anliegt.`, `Drill hood: the hole (Ø${fmt(s.hole)}) must be at least 20 mm larger than the largest drill bit and the chuck, otherwise the spinning bit can catch the hood at the edge. Before switching on, set the hood so that it doesn't touch the bit or chuck anywhere.`));
    if ((s.b === 'hood' || s.b === 'half' || s.b === 'funnel') && s.brush)
      tips.push(t('In die Nut im Rand passt eine Streifenbürste mit etwa 2 mm breitem Rücken (Meterware). Rund biegen, mit Sekunden- oder Montagekleber einkleben. Mit Bürste kann die Haube auf dem Werkstück aufliegen: Weggeschleuderte Späne bleiben in der Haube, die Luft strömt durch die Borsten dicht am Werkstück. Die Saugkraft selbst wird dadurch nicht größer.', 'A strip brush with a back about 2 mm wide (sold by the metre) fits into the groove in the rim. Bend it round and glue it in with superglue or construction adhesive. With a brush the hood can rest on the workpiece: thrown chips stay inside the hood and the air flows through the bristles close to the work. The suction itself doesn\'t increase.'));
    else if (s.b === 'hood' || s.b === 'half' || s.b === 'funnel')
      tips.push(t('Die Haube so dicht wie möglich über dem Werkstück einstellen: Schon 1–2 cm Abstand kosten viel Saugkraft. Mit der Bürstennut (Option) kann sie aufliegen.', 'Set the hood as close as possible above the workpiece: even 1–2 cm of distance costs a lot of suction. With the brush groove (option) it can rest on the work.'));
    if (s.b === 'nozzle' || s.b === 'female')
      tips.push(t('Das Endstück steht beim Druck auf der Oberseite seiner Kugel. Die Druckhilfe darum (flache Scheibe, mit dünnen Stegen angebunden) hält es aufrecht; nach dem Druck abbrechen.', 'The end piece stands on the top of its ball when printed. The print aid around it (a flat disc, attached by thin bridges) keeps it upright; break it off after printing.'));
    return tips;
  });
  trunkIsDefault = $derived((Object.keys(DEFAULT_TRUNK) as (keyof TrunkSpec)[]).every((k) => k === 'fit' || this.trunk[k] === DEFAULT_TRUNK[k]));
  resetTrunk() {
    this.trunk = { ...DEFAULT_TRUNK, fit: this.trunk.fit };
  }
  /** Saugrüssel: Fehler (Download gesperrt) und Hinweise, mit Vorschlag zum Beheben */
  trunkIssues = $derived.by(() => {
    const out: { level: 'error' | 'warn'; text: string; fix?: { label: string; set: () => void } }[] = [];
    if (!this.kind.trunk) return out;
    const s = this.trunk, L = TRUNK_LIMITS;
    const lim = (k: keyof typeof TRUNK_LIMITS, name: string, en: string) => {
      const [lo, hi] = L[k], v = s[k] as number;
      if (!(v >= lo && v <= hi)) out.push({ level: 'error', text: t(`${name}: erlaubt sind ${fmt(lo)} bis ${fmt(hi)}.`, `${en}: allowed are ${fmt(lo)} to ${fmt(hi)}.`), fix: { label: t(`Auf ${fmt(v < lo ? lo : hi)} setzen`, `Set to ${fmt(v < lo ? lo : hi)}`), set: () => void ((this.trunk[k] as number) = v < lo ? lo : hi) } });
    };
    lim('d', 'Durchgang', 'Bore');
    lim('count', 'Anzahl der Glieder', 'Number of links');
    if (this.trunkClamp) {
      if (!(s.column > 0)) out.push({ level: 'error', text: t('Schelle: Bitte den Durchmesser der Säule eintragen (mit dem Messschieber messen).', 'Clamp: please enter the diameter of the column (measure it with calipers).') });
      else {
        lim('column', 'Säule', 'Column');
        const mn = clampGapMin(s.column);
        if (s.clampGap < mn) out.push({ level: 'error', text: t(`Abstand zur Säule: mindestens ${fmt(mn)} mm, sonst stößt die Schelle an ${s.a === 'female' ? 'die Kupplung' : 'den Stecker'}.`, `Distance to the column: at least ${fmt(mn)} mm, otherwise the clamp touches the ${s.a === 'female' ? 'coupling' : 'plug'}.`), fix: { label: t(`Auf ${fmt(mn)} mm setzen`, `Set to ${fmt(mn)} mm`), set: () => void (this.trunk.clampGap = mn) } });
        else lim('clampGap', 'Abstand zur Säule', 'Distance to the column');
      }
    }
    if (s.b === 'funnel') lim('funnelD', 'Trichter', 'Funnel');
    if (s.b === 'hood') lim('hole', 'Loch der Bohrhaube', 'Hole of the drill hood');
    if (s.b === 'half') lim('hole', 'Abstand zum Bohrer', 'Distance to the drill bit');
    if (s.b === 'pipe') lim('pipeLen', 'Länge des Rohrs', 'Length of the pipe');
    if (s.b === 'male' || s.b === 'female') lim('bD', 'Endstück', 'End piece');
    if (s.b === 'nozzle') {
      const n = trunkNozzle($state.snapshot(this.trunk));
      const min = nozzleLayout(n).minLength;
      if (s.nozzleLength < min) out.push({ level: 'error', text: t(`Diese Düse muss mindestens ${fmt(min)} mm lang sein.`, `This nozzle must be at least ${fmt(min)} mm long.`), fix: { label: t(`Auf ${fmt(min)} mm setzen`, `Set to ${fmt(min)} mm`), set: () => void (this.trunk.nozzleLength = min) } });
      else lim('nozzleLength', 'Länge der Düse', 'Length of the nozzle');
    }
    if (out.some((x) => x.level === 'error')) return out;
    // Engstelle: Durchgang gegen Anschluss A und Endstück
    const ends: [string, string, number][] = [];
    if (s.a === 'female') ends.push(['der Kupplung', 'the coupling', this.input.femaleDiameterInner]);
    if (s.a === 'male') ends.push(['des Steckers', 'the plug', this.input.maleDiameterInner]);
    if (s.a === 'machine') ends.push(['des Rohrteils', 'the pipe section', Math.min(this.pipe.d1Inner, this.pipe.d2Inner)]);
    if (s.b === 'male' || s.b === 'female') ends.push([s.b === 'male' ? 'des Steckers vorne' : 'der Kupplung vorne', s.b === 'male' ? 'the plug at the front' : 'the coupling at the front', s.bD]);
    // nur die engste Stelle melden (ein Hinweis, ein Vorschlag)
    const worst = ends.sort((x, y) => areaRatio(s.d, x[2]) - areaRatio(s.d, y[2])).slice(0, 1);
    for (const [de, en, D] of worst) {
      const r = areaRatio(s.d, D);
      if (r < 0.75) {
        const dd = Math.min(TRUNK_LIMITS.d[1], Math.round(D * Math.sqrt(0.9)));
        out.push({
          level: 'warn',
          text: t(`Engstelle: Der Durchgang Ø${fmt(s.d)} hat nur ${fmt(r * 100, 0)} % des Querschnitts ${de} (Ø${fmt(D)}). Das bremst die Absaugung.`, `Bottleneck: the Ø${fmt(s.d)} bore has only ${fmt(r * 100, 0)} % of the cross-section of ${en} (Ø${fmt(D)}). That slows the extraction.`),
          fix: dd > s.d ? { label: t(`Durchgang auf ${dd} mm setzen`, `Set bore to ${dd} mm`), set: () => void (this.trunk.d = dd) } : undefined,
        });
      }
    }
    // Druckbett: Glieder in einem Raster auf einem 250 × 250 mm großen Bett, Anschluss und Endstück brauchen Platz dazu
    {
      const cell = 2 * this.trunkSeg.Rso + 6;
      const perBed = Math.floor(256 / cell) ** 2;
      const big = (s.b === 'hood' ? 2 * hoodLayout(this.trunkSeg, s.hole).radius : s.b === 'half' ? hoodLayout(this.trunkSeg, s.hole).radius + 20 : s.b === 'funnel' ? 2 * funnelLayout(this.trunkSeg, s.funnelD).radius : 60) + (this.trunkClamp && s.column > 0 ? s.column + 40 : 60);
      const extra = Math.ceil((big * 90) / (cell * cell));
      const beds = Math.ceil((s.count + extra) / perBed);
      if (beds > 1) out.push({ level: 'warn', text: t(`Das passt nicht auf ein Druckbett: Du brauchst etwa ${beds} Durchgänge (auf ein Bett mit 250 × 250 mm passen bis zu ${perBed} Glieder). Der Slicer verteilt die Teile (z. B. „Anordnen“ in Bambu Studio oder Orca).`, `This doesn't fit on one print bed: you need about ${beds} runs (up to ${perBed} links fit on a 250 × 250 mm bed). The slicer spreads the parts (e.g. "Arrange" in Bambu Studio or Orca).`) });
    }
    // schwer: viele Glieder oder großes Endstück ganz vorne
    const heavy = s.b === 'hood' ? hoodLayout(this.trunkSeg, s.hole).R > 70 : s.b === 'half' ? hoodLayout(this.trunkSeg, s.hole).R > 85 : s.b === 'funnel' ? s.funnelD > 110 : false;
    if (s.count > 15 || (heavy && s.count > 8))
      out.push({
        level: 'warn',
        text: t(`${s.count} Glieder${heavy ? ' mit großem Endstück' : ''}: Das unterste Gelenk muss viel halten, der Rüssel kann absacken. Weniger Glieder, ein kleineres Endstück oder in „Passung“ mehr Klemmung helfen.`, `${s.count} links${heavy ? ' with a large end piece' : ''}: the lowest joint has to hold a lot; the arm may sag. Fewer links, a smaller end piece or more grip in "Fit" help.`),
      });
    return out;
  });
  /** Saugrüssel: Kurzbeschreibung der Teile (Download, Hinweis unter dem Formular) */
  trunkSummary = $derived.by(() => {
    const s = this.trunk, g = this.trunkSeg;
    const len = Math.round((s.count * g.L) / 10) * 10;
    const a = s.a === 'female' ? `${TRUNK_A_LABELS.female} F${fmt(this.input.femaleDiameterInner)}` : s.a === 'male' ? `${TRUNK_A_LABELS.male} M${fmt(this.input.maleDiameterInner)}` : t(`Rohrteil für den Stutzen Ø${fmt(this.machine.dOpen)}`, `pipe section for the port Ø${fmt(this.machine.dOpen)}`);
    const b =
      s.b === 'funnel' ? t(`Trichter Ø${fmt(s.funnelD)}`, `funnel Ø${fmt(s.funnelD)}`)
      : s.b === 'half' ? t(`halbe Haube Ø${fmt(2 * hoodLayout(g, s.hole).R)}, Ausschnitt Ø${fmt(s.hole)}`, `half hood Ø${fmt(2 * hoodLayout(g, s.hole).R)}, cut-out Ø${fmt(s.hole)}`)
      : s.b === 'hood' ? t(`Bohrhaube Ø${fmt(2 * hoodLayout(g, s.hole).R)} mit Loch Ø${fmt(s.hole)}`, `drill hood Ø${fmt(2 * hoodLayout(g, s.hole).R)} with hole Ø${fmt(s.hole)}`)
      : s.b === 'nozzle' ? `${NOZZLE_KINDS.find((k) => k.id === s.nozzleKind)?.title ?? ''}`
      : s.b === 'pipe' ? t(`Rohr ${fmt(s.pipeLen)} mm`, `pipe ${fmt(s.pipeLen)} mm`)
      : `${TRUNK_B_LABELS[s.b]} ${s.b === 'male' ? 'M' : 'F'}${fmt(s.bD)}`;
    return {
      len,
      text: t(
        `${s.count} Glieder Ø${fmt(2 * g.Rso, 0)}, etwa ${fmt(len, 0)} mm lang. Hinten ${a}${this.trunkClamp && s.column > 0 ? t(` mit Schelle für Säule Ø${fmt(s.column)}`, '') : ''}, vorne ${b}`,
        `${s.count} links Ø${fmt(2 * g.Rso, 0)}, about ${fmt(len, 0)} mm long. At the back ${a}${this.trunkClamp && s.column > 0 ? ` with clamp for column Ø${fmt(s.column)}` : ''}, at the front ${b}`,
      ),
    };
  });
  /** Docks und Halter */
  holder = $state<HolderSpec>({ ...DEFAULT_HOLDER });
  /** Dock (Kupplung oder Stecker auf Wandplatte): Größe und Passung zählen */
  holderDock = $derived(this.holder.type === 'female' || this.holder.type === 'male');
  setHolderType(t: HolderType) {
    // Kabelclips braucht man meist mehrere (etwa einer alle 50 cm Schlauch): beim Wechsel zum Clip mit 4 anfangen
    if (t === 'clip' && this.holder.type !== 'clip') this.holder.count = 4;
    this.holder.type = t;
    const lim = HOLDER_LIMITS.count[t];
    if (lim) this.holder.count = Math.min(lim[1], Math.max(lim[0], this.holder.count));
  }
  holderIsDefault = $derived((Object.keys(DEFAULT_HOLDER) as (keyof HolderSpec)[]).every((k) => k === 'type' || k === 'count' || this.holder[k] === DEFAULT_HOLDER[k]));
  /** Maße zurücksetzen; Art und Anzahl bleiben */
  resetHolder() {
    this.holder = { ...DEFAULT_HOLDER, type: this.holder.type, count: this.holder.count };
  }
  /** Maße über alles (für die Oberfläche): Breite × Höhe bzw. Tiefe */
  holderSize = $derived.by(() => {
    const s = this.holder, W = this.input.generalMaterialWidth;
    if (s.type === 'quiver') {
      const q = quiverLayout(s);
      return t(`Wandplatte ${fmt(q.width, 0)} × ${fmt(q.H, 0)} mm, ${fmt(q.depth, 0)} mm tief`, `Wall plate ${fmt(q.width, 0)} × ${fmt(q.H, 0)} mm, ${fmt(q.depth, 0)} mm deep`);
    }
    if (s.type === 'hook') {
      const h = hookLayout(s);
      return t(
        `${fmt(h.depth, 0)} mm von der Wand, Ablage ${fmt(h.reach, 0)} mm lang, Arm ${fmt(h.A, 0)} mm stark, Platte ${fmt(h.plateH, 0)} mm hoch`,
        `${fmt(h.depth, 0)} mm from the wall, rest ${fmt(h.reach, 0)} mm long, arm ${fmt(h.A, 0)} mm thick, plate ${fmt(h.plateH, 0)} mm high`,
      );
    }
    if (s.type === 'clip') {
      const c = clipLayout(s), b = clipBed(s);
      const each = t(`Ein Clip ${fmt(c.width, 0)} × ${fmt(c.depth, 0)} mm, ${fmt(c.W, 0)} mm breit`, `One clip ${fmt(c.width, 0)} × ${fmt(c.depth, 0)} mm, ${fmt(c.W, 0)} mm wide`);
      const all = s.count > 1 ? `${each}${t(`, alle zusammen ${fmt(b.width, 0)} × ${fmt(b.depth, 0)} mm auf dem Druckbett`, `, all together ${fmt(b.width, 0)} × ${fmt(b.depth, 0)} mm on the print bed`)}` : each;
      return clipCount(s) > b.perBed ? `${all}. ${t(`Auf ein Bett von ${CLIP_BED} × ${CLIP_BED} mm passen ${b.perBed}.`, `A ${CLIP_BED} × ${CLIP_BED} mm bed holds ${b.perBed}.`)}` : all;
    }
    const d = s.type === 'female' ? this.input.femaleDiameterInner : this.input.maleDiameterInner;
    const L = dockLayout(s.count, d / 2 + W + 1.5, s.space);
    return t(`Wandplatte ${fmt(L.width, 0)} × ${fmt(L.height, 0)} mm, ${L.holes.length} Schrauben`, `Wall plate ${fmt(L.width, 0)} × ${fmt(L.height, 0)} mm, ${L.holes.length} screws`);
  });
  /** Magnet-Schnellkupplung Ø100 */
  magnet = $state<MagnetSpec>(freshMagnet());
  /** Magnetkupplung: Adapter oder Kupplung an- oder abwählen (eines bleibt immer) */
  toggleMagnetPart(k: 'adapter' | 'coupling') {
    const o = k === 'adapter' ? 'coupling' : 'adapter';
    if (this.magnet[k] && !this.magnet[o]) return;
    this.magnet[k] = !this.magnet[k];
  }
  magnetLay = $derived(magnetLayout($state.snapshot(this.magnet)));
  /** Magnetkupplung: Maße auf Standard (Teile, Passung bleiben) */
  magnetIsDefault = $derived(
    (['magnet', 'stutzen', 'depth', 'hose', 'pitch', 'hand', 'hoseMode'] as const).every((k) => this.magnet[k] === DEFAULT_MAGNET[k]) &&
      JSON.stringify(this.magnet.hoses) === JSON.stringify(DEFAULT_MAGNET.hoses) &&
      JSON.stringify(this.magnet.ports) === JSON.stringify(DEFAULT_MAGNET.ports),
  );
  resetMagnet() {
    for (const k of ['magnet', 'stutzen', 'depth', 'hose', 'pitch', 'hand', 'hoseMode'] as const) (this.magnet[k] as number | string) = DEFAULT_MAGNET[k];
    this.magnet.hoses = DEFAULT_MAGNET.hoses.map((h) => ({ ...h }));
    this.magnet.ports = DEFAULT_MAGNET.ports.map((q) => ({ ...q }));
  }
  /** Magnetplatte: zweiten Anschluss bzw. Schlauch an- oder abwählen (übernimmt Art und Größe des ersten) */
  setMagnetCount(n: 1 | 2) {
    const m = this.magnet;
    if (this.kind.magnetOsvac) m.ports = n === 1 ? [m.ports[0]] : [m.ports[0], m.ports[1] ?? { ...m.ports[0], cap: false }];
    else m.hoses = n === 1 ? [m.hoses[0]] : [m.hoses[0], m.hoses[1] ?? { ...m.hoses[0] }];
  }
  /** aufgeklappte Erklärungen (Passung, Download) */
  helpOpen = $state<Record<string, boolean>>({});

  // ---------------------------------------------------------------- Berechnung (setzt App.svelte)
  status = $state<Status>('start');
  errorMsg = $state('');
  measures = $state<{ volume: number; area: number; helperVolume: number; helperArea: number; printed?: number; printedHelper?: number } | null>(null);
  dims = $state<Dimensions | null>(null);
  /** Fortschritt der vollen Berechnung */
  progress = $state<{ done: number; total: number } | null>(null);
  /** Freiform: Fläche, die beim Druck frei nach unten hängt (mm², aus dem Vorschaunetz) */
  overhang = $state(0);
  /** Hinweise aus der vollen Berechnung (z. B. weggelassene Klemmrippen) */
  buildNotes = $state<string[]>([]);
  /** Dichtnuten der Kupplungen im aktuellen Adapter (Maße im Download-Schritt) */
  seals = $state<SealGroove[]>([]);
  /** Probestücke zu den Teilen des aktuellen Adapters (Kasten im Download-Schritt) */
  probes = $state<ProbeRef[]>([]);
  /** Freiform: Teil liegt tiefer als das Ende auf dem Druckbett (so nicht druckbar) */
  layoutBelow = $state<{ below: number; split: boolean } | null>(null);
  layoutError = $derived.by(() => {
    const L = this.layoutBelow;
    if (!L || L.below <= 0.3) return '';
    const mm = fmt(L.below, 0);
    if (L.split)
      return t(
        `Ein Teil des Adapters liegt ${mm} mm tiefer als das Ende, auf dem es steht (mit Schieber steht das Teil mit A auf Anschluss A, das Teil mit B auf Ende B). So lässt es sich nicht drucken. Bitte einen Bogen oder Abzweig in eine andere Richtung zeigen lassen.`,
        `Part of the adapter lies ${mm} mm lower than the end it stands on (with a blast gate, the part with A stands on connection A, the part with B on end B). It can't be printed like this. Please point a bend or branch in another direction.`,
      );
    const end = this.free.bed === 'B' ? t('Ende B', 'end B') : t('Anschluss A', 'connection A');
    return t(
      `Ein Teil des Adapters liegt ${mm} mm tiefer als ${end}. So liegt das Ende nicht auf dem Druckbett und der Adapter lässt sich nicht drucken. Bitte das andere Ende nach unten legen oder einen Bogen oder Abzweig in eine andere Richtung zeigen lassen.`,
      `Part of the adapter lies ${mm} mm lower than ${end}. The end then doesn't sit on the print bed and the adapter can't be printed. Please put the other end down or point a bend or branch in another direction.`,
    );
  });

  // ---------------------------------------------------------------- Export
  activeFormat = $state<ExportFormat>('3mf');
  exporting = $state<ExportFormat | null>(null);
  files = $state<FileEntry[]>([]);
  // $state.raw: die Einträge gehen per postMessage an die Worker, Proxys ließen sich nicht übertragen
  /** grams: Filament wie im Download (Spanne als [min, max]); kommt nach, wenn die Messung beim Hinzufügen noch lief */
  plate = $state.raw<(PlateItem & { key: string; grams?: [number, number] })[]>([]);
  plateBusy = $state<ExportFormat | null>(null);
  /** Lippendichtung aus TPU: Vorspannung der Lippe und Format, das gerade erzeugt wird */
  sealSqueeze = $state(SEAL_RING.squeeze);
  sealBusy = $state<ExportFormat | null>(null);
  /** Kasten „Dichtung in der Kupplung“ aufgeklappt (bleibt beim Wechsel der Schritte so) */
  sealOpen = $state(false);
  /** Probestücke: abgewählte (Schlüssel aus probeKey; neue Stücke sind gewählt), Format, das gerade erzeugt wird, Kasten offen */
  probeOff = $state<string[]>([]);
  probeBusy = $state<ExportFormat | null>(null);
  probeOpen = $state(false);
  /** Material je Probestück (Schlüssel probeKey): Gramm von–bis, sobald gemessen */
  probeGrams = $state<Record<string, [number, number]>>({});
  /** Probestücke messen (alle angebotenen auf einmal); verworfen, wenn eine neue Berechnung beginnt */
  async measureProbes() {
    const items = $state.snapshot(this.probes) as ProbeRef[];
    const missing = items.filter((r) => !this.probeGrams[probeKey(r)]);
    if (!missing.length) return;
    try {
      const m = await measureObjects(makeBuild(PROBE_KIND.id, $state.snapshot(this.input), { text: true, probe: { items: missing } }));
      const next = { ...this.probeGrams };
      for (const r of missing) {
        const v = m.get(`Probestück ${probeCode(r)}`);
        if (!v) continue;
        const f = estimateFilament(v.volume, v.area);
        next[probeKey(r)] = [f.gramsMin, f.gramsMax];
      }
      this.probeGrams = next;
    } catch {
      // überholt: neue Eingaben, die Werte kommen mit dem nächsten Aufruf
    }
  }
  probeSel = $derived(this.probes.filter((r) => !this.probeOff.includes(probeKey(r))));
  toggleProbe(r: ProbeRef) {
    const k = probeKey(r);
    this.probeOff = this.probeOff.includes(k) ? this.probeOff.filter((x) => x !== k) : [...this.probeOff, k];
  }

  // ---------------------------------------------------------------- abgeleitet
  kind = $derived(kindById(this.kindId));
  steps = $derived([
    t('Verbindung', 'Connection'),
    this.kind.magnet ? t('Teile', 'Parts') : this.kind.trunk ? t('Rüssel', 'Arm') : this.kind.nozzle ? t('Düse', 'Nozzle') : this.kind.freeform ? t('Aufbau', 'Layout') : this.kind.holder ? t('Halter', 'Holder') : t('Größen', 'Sizes'),
    t('Passung', 'Fit'),
    'Download',
  ]);
  lastStep = $derived(this.steps.length - 1);
  /** Prüfung des Freiform-Aufbaus (reine Rechnung, ohne CAD-Kern) */
  /** Clipper für eigene Konturen geladen (siehe contour.ts); bis dahin gilt die Planung nur vorläufig */
  clipperOk = $state(clipperLoaded());
  freePlan = $derived.by(() => {
    void this.clipperOk; // nach dem Laden von Clipper neu planen
    return this.kind.freeform ? planFree($state.snapshot(this.free)) : null;
  });
  freeIssues = $derived(this.freePlan?.issues ?? []);
  /** es fehlt nur noch eine Eingabe (z. B. Kontur), sonst kein Fehler */
  waiting = $derived(this.kind.freeform && this.freeIssues.some((x) => x.todo) && !this.freeIssues.some((x) => x.level === 'error' && !x.todo));
  nozzleIssues = $derived(this.kind.nozzle ? nozzleIssues(this.nozzle) : []);
  params = $derived(deriveParams(this.input));
  /** Magnetplatte mit kleineren Schläuchen („Gerät ↔ Schlauch“) oder osVAC-Anschlüssen („Gerät ↔ Kupplung/Stecker“) */
  magnetPlate = $derived(!!this.kind.magnetOsvac || (this.kind.magnet && this.magnet.hoseMode === 'small'));
  magnetPlateInfo = $derived(this.magnetPlate ? magnetPlateInfo(this.params, $state.snapshot(this.magnet), !!this.kind.magnetOsvac) : null);
  /** passen die Anschlüsse nicht mit genug Abstand auf die Platte: Fehler (Download gesperrt) */
  magnetIssue = $derived.by(() => {
    const L = this.magnetPlateInfo;
    if (!L || L.fits || !this.magnet.coupling) return '';
    const what = this.kind.magnetOsvac ? t('Anschlüsse', 'connections') : t('Schläuche', 'hoses');
    return L.list.length > 1
      ? t(
          `Die beiden ${what} passen nicht mit genug Abstand nebeneinander auf die Platte (${fmt(L.width, 0)} mm breit, höchstens ${2 * MAG.flangeR} mm). Bitte einen kleineren Durchmesser wählen.`,
          `The two ${what} don't fit side by side on the plate with enough spacing (${fmt(L.width, 0)} mm wide, at most ${2 * MAG.flangeR} mm). Please choose a smaller diameter.`,
        )
      : t('Der Anschluss ist zu groß für die Platte. Bitte einen kleineren Durchmesser wählen.', 'The connection is too large for the plate. Please choose a smaller diameter.');
  });
  /** Download gesperrt, solange der Adapter einen Fehler hat (Berechnung gescheitert oder Aufbau fehlerhaft) */
  blocked = $derived(this.status === 'error' || this.freeIssues.some((x) => x.level === 'error') || this.nozzleIssues.some((x) => x.level === 'error') || this.trunkIssues.some((x) => x.level === 'error') || !!this.layoutError || (this.kind.magnet && !!this.magnetIssue));
  /** Druckhilfe gibt es nur, wenn der Stecker mit der Spitze nach unten gedruckt wird */
  hasSupport = $derived(this.kind.id === 'M' || this.kind.id === 'MF' || (!!this.kind.freeform && freeMaleOnBed(this.free)) || (!!this.kind.trunk && ['male', 'female', 'nozzle'].includes(this.trunk.b)));
  /** Schlauchgewinde mit Links/Rechts und Steigung (Schlauchadapter, Nebenluft-Regler, Schlauchverbinder) */
  hasHoseThread = $derived(this.kind.id === 'FH' || this.kind.id === 'MH' || this.kind.id === 'BLEED' || !!this.kind.link);
  hasSwivel = $derived(this.kind.id === 'FH' || this.kind.id === 'MH' || this.kind.id === 'BLEED');
  /** Beim Drehring an der Kupplung (FxxHyy) begrenzt die Geometrie des Originals das Spaltmaß (7 mm: 0,5, 9 mm: 0,35) */
  /** druckoptimierter Drehring gewählt (und wählbar) */
  /** Schlauchgewinde mit eigener Steigung (nicht 5 mm wie im Original) */
  ownPitch = $derived(this.hasHoseThread && this.hosePitch !== THREAD.pitch);
  swivelPrint = $derived(this.hasSwivel && this.swivelStyle === 'print');
  swivelMax = $derived(this.swivelPrint ? SWIVEL_PRINT.gapMax : slipRingGapMax(this.input.generalMaterialWidth, this.kind.id === 'MH'));
  /** Standard am Drehring; bei 9 mm Materialstärke an der Kupplung höchstens das zulässige Maß (0,35) */
  swivelDefault = $derived(Math.min(START_INPUT.slipRingGapSize, this.swivelMax));

  pipe = $derived.by((): PipeSpec => {
    const m = this.machine;
    const w = Math.max(2, m.wall);
    const toInner = (d: number) => (m.mode === 'over' ? d + m.allowance : d - m.allowance - 2 * w);
    // D1 (am Übergang, tief im Adapter) ↔ Stutzen vorne; D2 (Öffnung des Adapters) ↔ Stutzen in der Tiefe
    return {
      d1Inner: round2(toInner(m.dOpen)),
      d2Inner: round2(toInner(m.dDepth)),
      length: m.length,
      wall: w,
      transition: Math.max(2, m.transition),
      screwHoles: m.holes,
      // Extras nur, wenn gewählt (sonst bleiben die Cache-Schlüssel wie bisher)
      ...(m.ribs || m.slots ? { mode: m.mode, allowance: m.allowance, ribs: m.ribs, slots: m.slots && m.mode === 'over' } : {}),
    };
  });
  pipeRows = $derived([
    { label: t('innen', 'inside'), a: this.pipe.d1Inner, b: this.pipe.d2Inner },
    { label: t('außen', 'outside'), a: this.pipe.d1Inner + 2 * this.pipe.wall, b: this.pipe.d2Inner + 2 * this.pipe.wall },
  ]);
  buildOpts = $derived({
    ...(this.kind.freeform ? { free: $state.snapshot(this.free) } : this.kind.machine ? { pipe: this.pipe } : this.kind.gate ? { gate: $state.snapshot(this.gate) } : this.kind.helper ? { helper: $state.snapshot(this.helper) } : this.kind.holder ? { holder: $state.snapshot(this.holder) } : this.kind.bleed ? { bleed: { top: this.bleed.top, gap: this.bleed.bleedGap } } : this.kind.magnet ? { magnet: $state.snapshot(this.magnet) } : this.kind.link ? { link: $state.snapshot(this.link) } : this.kind.trunk ? { trunk: $state.snapshot(this.trunk), ...(this.trunkPipe ? { pipe: this.pipe } : {}) } : {}),
    ...(this.swivelPrint ? { swivel: 'print' as const } : {}),
    ...(this.hasHoseThread && this.hoseHand === 'right' ? { hoseHand: 'right' as const } : {}),
    ...(this.ownPitch ? { hosePitch: this.hosePitch } : {}),
  });
  /** Schieber einzeln: abgeleitete Maße (kleinster Wandabstand, Lochabstand, …) */
  gateLay = $derived(gateLayout(this.gate));
  /** Bauart Klappe (flap.ts) statt Schieber */
  gateFlap = $derived(this.gate.style === 'flap');
  /** Wandmaße der gewählten Bauart (Abstand Wand bis Rohrmitte, Lochabstände) */
  gateWall = $derived(this.gate.style === 'flap' ? flapLayout(this.gate) : this.gateLay);

  /** Dateiname mit allen Abweichungen von den Standardeinstellungen, damit Testdrucke unterscheidbar bleiben */
  baseName = $derived(this.kind.fileName(this.params, this.buildOpts));
  fileName = $derived.by(() => {
    const i = this.input;
    const extra: string[] = [];
    if (this.kind.gate) {
      if (this.gate.pipeGap !== DEFAULT_GATE.pipeGap) extra.push(`${t('Spiel', 'Clearance')} ${fmt(this.gate.pipeGap, 2)}`);
      if (!this.gateFlap && this.gate.plateGap !== DEFAULT_GATE.plateGap) extra.push(`${t('Platte', 'Plate')} ${fmt(this.gate.plateGap, 2)}`);
      return [this.baseName, ...extra].join(' ');
    }
    if (this.kind.holder && !this.holderDock) return this.baseName;
    if (this.kind.magnet) {
      if (this.magnet.pipeGap !== DEFAULT_MAGNET.pipeGap && this.magnet.adapter) extra.push(`${t('Stutzen', 'Port')} ${fmt(this.magnet.pipeGap, 2)}`);
      if (this.magnet.fitGap !== DEFAULT_MAGNET.fitGap && this.magnet.coupling) extra.push(`${t('Bund', 'Collar')} ${fmt(this.magnet.fitGap, 2)}`);
      if (this.magnet.depth !== DEFAULT_MAGNET.depth && this.magnet.adapter) extra.push(`${t('Tiefe', 'Depth')} ${fmt(this.magnet.depth)}`);
      if (this.magnetPlate && this.magnet.coupling && this.kind.magnetOsvac && i.maleFemaleGapSize !== START_INPUT.maleFemaleGapSize) extra.push(`${t('Spiel', 'Clearance')} ${fmt(i.maleFemaleGapSize, 2)}`);
      if (this.magnetPlate && this.magnet.coupling && !this.kind.magnetOsvac && i.slipRingGapSize !== START_INPUT.slipRingGapSize) extra.push(`${t('Drehring', 'Swivel')} ${fmt(i.slipRingGapSize, 2)}`);
      return [this.baseName, ...extra].join(' ');
    }
    if (this.kind.link) {
      // zwei Gewinde: unten (A) und oben (B) getrennt nennen
      for (const [side, hd, p] of [['A', this.hoseHand, this.hosePitch], ['B', this.link.handB, this.link.pitchB]] as const) {
        const x = [hd === 'right' ? t('rechts', 'right-hand') : '', p !== THREAD.pitch ? `${t('Steigung', 'pitch')} ${fmt(p, 1)}` : ''].filter(Boolean);
        if (x.length) extra.push(`${side} ${x.join(' ')}`);
      }
      if (i.generalMaterialWidth !== START_INPUT.generalMaterialWidth) extra.push(`${t('Wand', 'Wall')} ${fmt(i.generalMaterialWidth)} mm`);
      return [this.baseName, ...extra].join(' ');
    }
    if (this.kind.trunk) {
      if (this.trunk.fit !== DEFAULT_TRUNK.fit) extra.push(`${t('Klemmung', 'Grip')} ${fmt(this.trunk.fit, 2)}`);
      if (this.trunkOsvac && i.maleFemaleGapSize !== START_INPUT.maleFemaleGapSize) extra.push(`${t('Spiel', 'Clearance')} ${fmt(i.maleFemaleGapSize, 2)}`);
      if (this.trunkOsvac && i.generalMaterialWidth !== START_INPUT.generalMaterialWidth) extra.push(`${t('Wand', 'Wall')} ${fmt(i.generalMaterialWidth)} mm`);
      if (this.trunkPipe && this.machine.ribs) extra.push(t('Rippen', 'Ribs'));
      if (this.trunkPipe && this.machine.slots && this.machine.mode === 'over') extra.push(t('Schlitze', 'Slots'));
      return [this.baseName, ...extra].join(' ');
    }
    if (i.maleFemaleGapSize !== START_INPUT.maleFemaleGapSize) extra.push(`${t('Spiel', 'Clearance')} ${fmt(i.maleFemaleGapSize, 2)}`);
    if (this.hasSwivel && this.hoseHand === 'right') extra.push(t('Rechtsgewinde', 'Right-hand thread'));
    if (this.ownPitch) extra.push(`${t('Steigung', 'Pitch')} ${fmt(this.hosePitch, 1)}`);
    if (this.hasSwivel && !this.swivelPrint) extra.push(t('Drehring wie Original', 'Swivel as original'));
    if (this.hasSwivel && i.slipRingGapSize !== this.swivelDefault) extra.push(`${t('Drehring', 'Swivel')} ${fmt(i.slipRingGapSize, 2)}`);
    if (i.generalMaterialWidth !== START_INPUT.generalMaterialWidth) extra.push(`${t('Wand', 'Wall')} ${fmt(i.generalMaterialWidth)} mm`);
    if (this.kind.machine && this.machine.ribs) extra.push(t('Rippen', 'Ribs'));
    if (this.kind.machine && this.machine.slots && this.machine.mode === 'over') extra.push(t('Schlitze', 'Slots'));
    // Freiform: Spiel der Schieberplatte und am Nebenluft-Ring, wenn nicht Standard
    if (this.freeHasGate && (this.free.gateGap ?? GATE_GAP) !== GATE_GAP) extra.push(`${t('Platte', 'Plate')} ${fmt(this.free.gateGap ?? GATE_GAP, 2)}`);
    if (this.hasBleed && this.bleedGap !== BLEED.gap) extra.push(`Ring ${fmt(this.bleedGap, 2)}`);
    return [this.baseName, ...extra].join(' ');
  });
  code = $derived.by(() => {
    const k = this.kind;
    if (k.freeform) return freeSummary(this.free).code;
    if (k.gate) return gateName(this.gate).code;
    if (k.magnet) return magnetName(this.magnet, !!k.magnetOsvac).code;
    // wie die Beschriftung: Halter für Kupplungen = Stecker (M), für Stecker = Kupplung (F)
    if (k.link) return `H${fmt(this.input.hoseDiameterInner)}H${fmt(this.link.hoseB)}`;
    if (k.trunk) return trunkName($state.snapshot(this.trunk), this.params, this.trunkPipe ? this.pipe : undefined).code;
    if (k.bleed) return this.baseName.replace(/^osVAC neo (Kit )?(Nebenluft|Air bleed) /, '');
    if (k.holder) return holderName(this.holder, this.holder.type === 'male' ? this.input.maleDiameterInner : this.input.femaleDiameterInner).code;
    if (k.helper) return [this.helper.forF ? `M${fmt(this.input.femaleDiameterInner)}` : '', this.helper.forM ? `F${fmt(this.input.maleDiameterInner)}` : ''].filter(Boolean).join(' · ');
    if (k.machine) return `${k.ends.top === 'female' ? 'F' : 'M'}${fmt(k.ends.top === 'female' ? this.input.femaleDiameterInner : this.input.maleDiameterInner)}/${fmt(this.machine.dOpen)}`;
    return this.baseName.replace(/^osVAC neo (Kit )?/, '');
  });

  /**
   * Stutzen: wie weit das schräge Stück zwischen Anschluss und Rohrteil oben breiter ist als unten (mm, außen bzw. innen).
   * Gedruckt wird mit dem Rohrteil unten; ist das Stück steiler als 45°, hängt es in der Luft. Liefert die nötige
   * Übergangslänge (ganze mm) oder 0, wenn es passt.
   */
  machineSteep = $derived.by(() => {
    if (!this.machineLike) return 0;
    const p = this.params, s = this.pipe;
    // Saugrüssel: oben sitzt der Napf (Durchgang innen, Napf außen)
    const rIn = this.trunkPipe ? this.trunk.d / 2 : this.kind.id === 'MACHINE_M' ? p.maleDiameterInner / 2 : p.femaleDiameterInner / 2;
    const rOut = this.trunkPipe ? this.trunkSeg.Rso : this.kind.id === 'MACHINE_M' ? p.maleDiameterOuter / 2 : rIn + p.generalMaterialWidth;
    const r1i = s.d1Inner / 2, r1o = r1i + pipeWall(s);
    const wider = Math.max(rOut - r1o, rIn - r1i);
    return wider > s.transition + 0.05 ? Math.ceil(wider - 1e-9) : 0;
  });

  /** Plausibilität der Stutzen-Maße (wird schon im Schritt Größen angezeigt) */
  /** Hinweise zum Stutzen, mit Vorschlag „… auf … setzen“ (fields: Beschriftung der Zahlenfelder, die markiert werden) */
  machineWarnings = $derived.by(() => {
    const w: { text: string; fixes?: { label: string; fields: string[]; set: () => void }[] }[] = [];
    if (!this.machineLike) return w;
    const m = this.machine, pipe = this.pipe;
    const f = (v: number) => fmt(v, 1);
    const depth = (v: number) => ({ label: t(`Tiefe auf ${v} mm setzen`, `Set depth to ${v} mm`), fields: [MF.depth()], set: () => void (this.machine.length = v) });
    if (m.mode === 'over' && m.dDepth < m.dOpen - 0.05)
      w.push({ text: t('Hinten ist der Stutzen dünner als vorne. Das ist ungewöhnlich, so ginge der Adapter nicht drauf. Bitte nachmessen.', 'The port is thinner at the back than at the front. That is unusual; the adapter would not go on like this. Please measure again.') });
    if (m.mode === 'into' && m.dDepth > m.dOpen + 0.05)
      w.push({ text: t('Innen ist die Öffnung weiter als vorne. Das ist ungewöhnlich, so ginge der Adapter nicht hinein. Bitte nachmessen.', 'The opening is wider inside than at the front. That is unusual; the adapter would not go in like this. Please measure again.') });
    if (Math.abs(m.dOpen - m.dDepth) > 8) w.push({ text: t('Vorne und in der Tiefe unterscheiden sich um mehr als 8 mm. Bitte nachmessen.', 'Front and depth differ by more than 8 mm. Please measure again.') });
    if (pipe.d1Inner < 8 || pipe.d2Inner < 8) {
      // eingesteckt: dünnere Wand lässt innen mehr Platz (Innen-Ø = Öffnung − Luft − 2 × Wand)
      const wMax = Math.floor(((Math.min(m.dOpen, m.dDepth) - m.allowance - 8) / 2) * 2) / 2;
      const fix = m.mode === 'into' && wMax >= 2 && wMax < m.wall ? [{ label: t(`Wandstärke auf ${f(wMax)} mm setzen`, `Set wall thickness to ${f(wMax)} mm`), fields: [MF.wall()], set: () => void (this.machine.wall = wMax) }] : undefined;
      w.push({ text: t('Innen bleiben weniger als 8 mm frei. Maße oder Wandstärke prüfen.', 'Less than 8 mm remains free inside. Check the dimensions or wall thickness.'), fixes: fix });
    } else if (Math.min(pipe.d1Inner, pipe.d2Inner) < 0.5 * (this.trunkPipe ? this.trunk.d : this.kind.ends.top === 'female' ? this.input.femaleDiameterInner : this.input.maleDiameterInner))
      w.push({ text: t('Das Rohrteil ist innen weniger als halb so weit wie der Anschluss. Das bremst die Absaugung stark.', 'The pipe section is less than half as wide inside as the connection. That restricts the suction a lot.') });
    if (this.machineSteep) {
      const L = this.machineSteep, part = this.trunkPipe ? t('Napf', 'Socket') : this.kind.id === 'MACHINE_M' ? t('Stecker', 'Plug') : t('Kupplung', 'Coupling');
      w.push({
        text: t(
          `${part} und Rohrteil sind sehr verschieden weit: Das schräge Stück dazwischen ist steiler als 45° und hängt beim Drucken in der Luft. ${L <= 40 ? `Mit ${L} mm Übergangslänge (Feineinstellungen) geht es ohne Stützen.` : 'Selbst mit 40 mm Übergangslänge bleibt es zu steil; dann im Slicer Stützen einschalten.'}`,
          `${part} and pipe section differ a lot in width: the sloped piece between them is steeper than 45° and overhangs when printing. ${L <= 40 ? `With a transition length of ${L} mm (fine settings) it prints without supports.` : 'Even with a 40 mm transition length it stays too steep; turn on supports in the slicer.'}`,
        ),
        fixes: L <= 40 ? [{ label: t(`Übergangslänge auf ${L} mm setzen`, `Set transition length to ${L} mm`), fields: [MF.transition()], set: () => void (this.machine.transition = L) }] : undefined,
      });
    }
    if (m.length < 10)
      w.push({
        text: t(`Unter 10 mm Tiefe hält der Adapter kaum ${m.mode === 'over' ? 'auf dem Stutzen' : 'in der Öffnung'}. Ab 10 mm hält er besser.`, `With less than 10 mm depth the adapter hardly holds ${m.mode === 'over' ? 'on the port' : 'in the opening'}. From 10 mm it holds better.`),
        fixes: [depth(10)],
      });
    if (m.holes && m.length < 12)
      w.push({
        text: t('Für die Schraubenlöcher braucht es mindestens 12 mm Tiefe. Tiefe erhöhen oder die Löcher in den Feineinstellungen abwählen.', 'The screw holes need at least 12 mm depth. Increase the depth or turn off the holes in the fine settings.'),
        fixes: [depth(12), { label: t('Schraubenlöcher abwählen', 'Turn off screw holes'), fields: [], set: () => void (this.machine.holes = false) }],
      });
    return w;
  });

  /** Größen, die gerade gelten (Nebenluft-Regler und Lösehilfe wählen sie selbst) */
  sizeKeys = $derived.by((): DiameterKey[] => {
    if (this.kind.bleed) return [this.bleed.top === 'female' ? 'femaleDiameterInner' : 'maleDiameterInner', 'hoseDiameterInner'];
    if (this.kind.helper) return [...(this.helper.forF ? (['femaleDiameterInner'] as const) : []), ...(this.helper.forM ? (['maleDiameterInner'] as const) : [])];
    if (this.kind.holder) return this.holder.type === 'female' ? ['femaleDiameterInner'] : this.holder.type === 'male' ? ['maleDiameterInner'] : [];
    if (this.kind.trunk) return this.trunk.a === 'female' ? ['femaleDiameterInner'] : this.trunk.a === 'male' ? ['maleDiameterInner'] : [];
    return this.kind.diameters;
  });
  /** Größen außerhalb des Bereichs oder ohne Standardmaß */
  sizeWarnings = $derived(
    this.sizeKeys.flatMap((k) => {
      // Schlauchverbinder: beide Enden sind Schläuche, Standardmaße von osVAC neo spielen keine Rolle
      if (this.kind.link) return [];
      const v = this.input[k];
      if (!(v >= 15 && v <= 60)) return [t(`${LABELS[k].name}: ${fmt(v)} mm liegt außerhalb von 15 bis 60 mm.`, `${LABELS[k].name}: ${fmt(v)} mm is outside 15 to 60 mm.`)];
      if (!LABELS[k].presets.includes(v)) return [t(`${LABELS[k].name}: ${fmt(v)} mm ist kein Standardmaß von osVAC neo. Passt nur zu Teilen derselben Größe.`, `${LABELS[k].name}: ${fmt(v)} mm is not a standard osVAC neo size. Only fits parts of the same size.`)];
      return [];
    }),
  );

  /** Hinweise im Download; step: in welchem Schritt man es ändert (Link „Zu …“) */
  warnings = $derived.by(() => {
    const w: { text: string; step?: number }[] = [];
    const sizes = (text: string) => w.push({ text, step: 1 });
    for (const x of this.sizeWarnings) sizes(x);
    for (const x of this.machineWarnings) sizes(x.text);
    if (this.kind.nozzle) for (const x of this.nozzleIssues) sizes(x.text);
    for (const x of this.trunkIssues) sizes(x.text);
    if (this.kind.freeform) {
      for (const x of this.freeIssues) if (!x.todo) sizes(x.text);
      for (const x of this.buildNotes) sizes(x);
    }
    // übliche Druckbetten: 220–256 mm Kantenlänge, Bauhöhe ab 250 mm
    const clips = this.kind.holder && this.holder.type === 'clip';
    if (clips) {
      const b = clipBed(this.holder), n = clipCount(this.holder);
      if (n > b.perBed)
        sizes(
          t(
            `Alle ${n} Clips zusammen brauchen ${fmt(b.width, 0)} × ${fmt(b.depth, 0)} mm. Auf ein Druckbett mit ${CLIP_BED} × ${CLIP_BED} mm passen ${b.perBed}. Ist dein Bett kleiner als ${fmt(b.depth, 0)} mm, stell die Anzahl auf ${b.perBed} und drucke die Datei mehrmals.`,
            `All ${n} clips together need ${fmt(b.width, 0)} × ${fmt(b.depth, 0)} mm. A ${CLIP_BED} × ${CLIP_BED} mm print bed holds ${b.perBed}. If your bed is smaller than ${fmt(b.depth, 0)} mm, set the quantity to ${b.perBed} and print the file several times.`,
          ),
        );
    }
    if (this.dims && !clips && (this.dims.width > 220 || this.dims.height > 250) && !(this.kind.magnet && this.magnet.adapter && this.magnet.coupling))
      sizes(
        t(
          `${this.kind.holder ? 'Das Teil' : 'Der Adapter'} ist ${fmt(this.dims.width, 0)} mm breit und ${fmt(this.dims.height, 0)} mm hoch. Das passt nicht auf jeden Drucker (viele haben 220 bis 256 mm). Bitte mit deinem Druckbett vergleichen.`,
          `${this.kind.holder ? 'The part' : 'The adapter'} is ${fmt(this.dims.width, 0)} mm wide and ${fmt(this.dims.height, 0)} mm high. That doesn't fit every printer (many have 220 to 256 mm). Please compare with your print bed.`,
        ),
      );
    if (this.kind.gate) {
      const lo = this.gateFlap ? FLAP_D_MIN : 15;
      if (!(this.gate.d >= lo && this.gate.d <= 60))
        sizes(
          this.gateFlap && this.gate.d < lo && this.gate.d >= 15
            ? t(`Die Klappe gibt es ab Rohr Ø${lo} mm. Für kleinere Rohre bitte die Bauart Schieber nehmen.`, `The flap is available from Ø${lo} mm pipe. For smaller pipes please use the slide gate type.`)
            : t(`Rohr: ${fmt(this.gate.d)} mm liegt außerhalb von ${lo} bis 60 mm.`, `Pipe: ${fmt(this.gate.d)} mm is outside ${lo} to 60 mm.`),
        );
      return w;
    }
    if (this.kind.holder && !this.holderDock) return w;
    if (this.kind.trunk && !this.trunkOsvac) return w;
    if (this.kind.magnet) {
      if (this.magnet.adapter && this.magnet.coupling && this.dims && this.dims.width > 220)
        sizes(t('Beide Teile zusammen brauchen ein großes Druckbett. Passt es nicht, in „Teile“ nur eines wählen und nacheinander drucken.', 'Both parts together need a large print bed. If it doesn\'t fit, choose only one in "Parts" and print them one after the other.'));
      return w;
    }
    if (this.input.maleFemaleGapSize < 0.1 || this.input.maleFemaleGapSize > 0.5) w.push({ text: t('Das Spiel liegt außerhalb von 0,1 bis 0,5 mm. Stecker und Kupplung passen dann kaum zusammen.', 'The clearance is outside 0.1 to 0.5 mm. Plug and coupling then hardly fit together.'), step: 2 });
    return w;
  });

  /** PETG-Bedarf; Druckhilfe zählt mit, wenn sie gedruckt wird */
  filament = $derived.by(() => {
    const m = this.measures;
    if (!m) return null;
    const withHelper = this.supports && this.hasSupport;
    const printed = m.printed === undefined ? undefined : m.printed + (withHelper ? (m.printedHelper ?? 0) : 0);
    return estimateFilament(m.volume + (withHelper ? m.helperVolume : 0), m.area + (withHelper ? m.helperArea : 0), printed);
  });
  gramsText = $derived.by(() => {
    const f = this.filament;
    if (!f) return '–';
    const a = Math.round(f.gramsMin), b = Math.round(f.gramsMax);
    return a === b ? `${a}` : `${a}–${b}`;
  });

  helpTexts: Record<string, string> = $derived({
    trunkFit: t('Hängt von Drucker und Filament ab. Am besten zuerst das Probestück aus zwei Gliedern drucken.', 'Depends on printer and filament. Best print the test piece of two links first.'),
    helperLabel: t(
      'Beschriftet wie im Original nach dem Teil selbst: Der Halter für Kupplungen ist ein Stecker und trägt „M“ (z. B. M32), der Halter für Stecker ist eine Kupplung und trägt „F“ (z. B. F32).',
      'Labelled like the original after the part itself: the holder for couplings is a plug and carries "M" (e.g. M32), the holder for plugs is a coupling and carries "F" (e.g. F32).',
    ),
    gap: t(
      'Der Wert gilt für Stecker und Kupplung zusammen. Steckt ein neues Teil in einem älteren mit 0,2 mm, wirkt nur die Hälfte: eingestellte 0,4 mm wirken dann wie 0,3 mm.',
      'The value applies to plug and coupling together. If a new part goes into an older one with 0.2 mm, only half takes effect: a setting of 0.4 mm then acts like 0.3 mm.',
    ),
    swivel: this.swivelPrint
      ? t(
          `Der Drehring wird gleich mitgedruckt. Das Spiel gilt für die beiden senkrechten Dichtflächen; an den Schrägen ist der Spalt 0,15 mm weiter (mindestens 0,45 mm). Ist das Spiel zu klein, klebt er fest; ist es groß, wackelt er und zieht etwas mehr Falschluft. Höchstens ${fmt(this.swivelMax, 2)} mm.`,
          `The swivel ring is printed in place. The clearance applies to the two vertical sealing faces; on the slopes the gap is 0.15 mm wider (at least 0.45 mm). If the clearance is too small, it sticks; if it is large, it wobbles and draws a little more leakage air. At most ${fmt(this.swivelMax, 2)} mm.`,
        )
      : t(
          `Der Drehring wird gleich mitgedruckt. Ist das Spiel zu klein, klebt er fest. Höchstens ${fmt(this.swivelMax, 2)} mm${this.kind.id !== 'MH' ? ` bei ${this.input.generalMaterialWidth} mm Materialstärke, sonst berührt der äußere Ring den Schlauchteil` : ''}.`,
          `The swivel ring is printed in place. If the clearance is too small, it sticks. At most ${fmt(this.swivelMax, 2)} mm${this.kind.id !== 'MH' ? ` with ${this.input.generalMaterialWidth} mm wall thickness, otherwise the outer ring touches the hose part` : ''}.`,
        ),
    swivelStyle: t(
      'Wie im Original: Form von osVAC neo, mit PETG sitzt der Ring nach dem Druck oft fest. Druckoptimiert: eigene Form, bei der nichts flach über einem Spalt hängt. Alle Flächen, die beim Druck nach unten zeigen, sind mindestens 45° steil; frei beginnt nur die schmale Spitze eines Rings, 0,65 mm über dem anderen. Der Ring dreht sich so direkt nach dem Druck, auch mit PETG. Passt nicht zu Ersatzteilen des Originals; der Schlauchadapter wird 0,5 mm länger.',
      'As original: the osVAC neo shape; with PETG the ring is often stuck after printing. Print-optimised: own shape where nothing hangs flat over a gap. All faces pointing down during printing are at least 45° steep; only the narrow tip of one ring starts in the air, 0.65 mm above the other. The ring then turns right after printing, even with PETG. Not compatible with spare parts of the original; the hose adapter becomes 0.5 mm longer.',
    ),
    refill: t(
      'Setzt Platte und Löcher wieder auf Werte, die zur Öffnung passen, so wie beim ersten Umschalten auf „Rechteckig“ oder „Rund“. Deine eigenen Eingaben in diesen Feldern werden dabei ersetzt. Solange du dort nichts selbst änderst, passt das Programm die Werte von allein an, wenn sich die Öffnung ändert.',
      'Resets plate and holes to values that suit the opening, as when first switching to "Rectangular" or "Round". Your own entries in these fields are replaced. As long as you don\'t change anything there yourself, the app adjusts the values automatically when the opening changes.',
    ),
    magnetGap: t(
      'Die Muffe ist um das Doppelte dieses Werts weiter als der Stutzen. Die Schraubklemme zieht sie zusammen, deshalb darf es etwas mehr Luft sein als bei einer Steckverbindung. Geht der Adapter schwer auf den Stutzen: größer.',
      'The sleeve is wider than the port by twice this value. The screw clamp pulls it together, so a little more play is fine than with a push fit. If the adapter is hard to push onto the port: larger.',
    ),
    magnetFit: t(
      'Luft zwischen dem Bund am Adapter und der Tasche in der Kupplung bzw. der Ringnut in der Platte, je Seite. Der Bund hält die Teile mittig; die Magnete ziehen sie zusammen. Geht das Gegenstück schwer auf: größer. Wackelt es seitlich: kleiner.',
      'Play between the collar on the adapter and the pocket in the coupling or the ring groove in the plate, per side. The collar keeps the parts centred; the magnets pull them together. If the counterpart is hard to put on: larger. If it wobbles sideways: smaller.',
    ),
    magnetSize: t(
      'Größere Magnete halten fester: 12 × 5 mm etwa doppelt so stark wie 10 × 3 mm, 15 × 3 mm liegt dazwischen. Adapter und Gegenstück (Kupplung oder Platte) brauchen dieselbe Magnetgröße, sonst stehen die Magnete nicht genau übereinander.',
      'Larger magnets hold more firmly: 12 × 5 mm about twice as strong as 10 × 3 mm, 15 × 3 mm in between. Adapter and counterpart (coupling or plate) need the same magnet size, otherwise the magnets don\'t line up exactly.',
    ),
    magnetPitch: t(
      'Abstand von einer Windung der Drahtspirale im Schlauch zur nächsten. Am besten über fünf Windungen messen und durch fünf teilen.',
      'Distance from one turn of the wire spiral in the hose to the next. Best measured over five turns and divided by five.',
    ),
    hosePitch: t(
      'Abstand von einer Windung der Spirale zur nächsten. Am besten über zehn Windungen messen und durch zehn teilen. Standard ist 5 mm wie im Original. Bei größerer Steigung wird die Gewinderippe breiter und das Schlauchteil länger, damit genug Windungen greifen.',
      'Distance from one turn of the spiral to the next. Best measured over ten turns and divided by ten. The default is 5 mm as in the original. With a larger pitch the thread rib gets wider and the hose part longer, so that enough turns engage.',
    ),
    pipeGap: t(
      'Die Muffe ist um das Doppelte dieses Werts weiter als das Rohr außen. Sitzt das Rohr zu stramm: größer. Rutscht es heraus: kleiner, oder das Rohr mit etwas Klebeband umwickeln.',
      'The sleeve is wider than the outside of the pipe by twice this value. If the pipe is too tight: larger. If it slips out: smaller, or wrap the pipe with a little tape.',
    ),
    plateGap:
      this.kind.gate || (!!this.kind.freeform && this.free.blocks.some((b) => b.type === 'gate'))
        ? t(
            'Luft über und unter der Platte im Kanal, in Schritten von 0,1 mm (passend zu 0,2 mm Schichthöhe). Um die Bohrung drücken zwei Dichtlippen (0,4 mm hoch) auf die Platte, beim Standardwert 0,3 mm je Seite 0,1 mm: das dichtet und hält die Platte durch Reibung. Ab 0,4 mm liegen die Lippen nur noch an. Das gilt für 0,2 mm Schichthöhe; bei anderen Schichthöhen rundet der Slicer. Geht die Platte zu schwer: größer. Zieht der Schieber Falschluft oder rutscht die Platte von allein: kleiner.',
            'Play above and below the plate in the channel, in steps of 0.1 mm (matching 0.2 mm layer height). Around the bore, two sealing lips (0.4 mm high) press on the plate, 0.1 mm per side at the default of 0.3 mm: this seals and holds the plate by friction. From 0.4 mm the lips only touch. This applies to 0.2 mm layer height; with other layer heights the slicer rounds. If the plate is too stiff: larger. If the gate draws leakage air or the plate slides by itself: smaller.',
          )
        : t(
            'Luft über und unter der Platte im Schlitz. Klemmt die Platte: größer. Klappert sie oder zieht viel Falschluft: kleiner. Die Noppen zum Einrasten passen sich an.',
            'Play above and below the plate in the slot. If the plate jams: larger. If it rattles or draws a lot of leakage air: smaller. The detent bumps adjust accordingly.',
          ),
    wallDist: t(
      `Gemessen von der Wand bis zur Mitte des Rohrs. ${fmt(this.gateWall.minA)} mm ist der kleinste Wert, dann sitzt ${this.gate.mount === 'clip' ? 'der Wandhalter' : this.gateFlap ? 'die Klappe' : 'der Schieber'} direkt an der Wand. Mehr Abstand hilft z. B. über Fußleisten oder Kabelkanäle hinweg, höchstens ${WALL_MORE} mm mehr (${fmt(this.gateWall.maxA)} mm), sonst wird die Halterung wacklig.`,
      `Measured from the wall to the centre of the pipe. ${fmt(this.gateWall.minA)} mm is the smallest value; ${this.gate.mount === 'clip' ? 'the wall clip' : this.gateFlap ? 'the flap' : 'the gate'} then sits right against the wall. More distance helps e.g. to clear skirting boards or cable ducts, at most ${WALL_MORE} mm more (${fmt(this.gateWall.maxA)} mm), otherwise the mount becomes wobbly.`,
    ),
    orient: t(
      'Wie das Rohr an der Wand entlangläuft. Der Schlitz der Schlüssellöcher muss nach oben zeigen: bei senkrechtem Rohr zum oberen Ende, bei waagerechtem zur Seite.',
      'How the pipe runs along the wall. The slot of the keyholes must point upwards: towards the top end for a vertical pipe, to the side for a horizontal one.',
    ),
    bleedGap: t(
      'Luft zwischen Nebenluft-Ring und Rohr an der Innenfläche. Sie bestimmt, wie fest der Ring sitzt: Mit weniger Spiel sitzt er satter und zieht weniger Nebenluft, wenn er zu ist; mit mehr dreht er leichter und wackelt etwas. An den schrägen Flanken oben und unten ist der Spalt 0,15 mm weiter, mindestens 0,45 mm, damit dort beim Druck nichts durchhängt und anklebt. Der Ring wird gleich mitgedruckt: Ist das Spiel zu klein, klebt er fest. Für PETG 0,35–0,4 mm.',
      'Play between the bleed ring and the body on the inner face. It determines how firmly the ring sits: with less clearance it sits tighter and lets less air in when closed; with more it turns more easily and wobbles a little. On the sloped flanks at top and bottom the gap is 0.15 mm wider, at least 0.45 mm, so nothing sags and sticks there during printing. The ring is printed in place: if the clearance is too small, it sticks. For PETG 0.35–0.4 mm.',
    ),
    filament:
      this.filament && Math.round(this.filament.gramsMin) === Math.round(this.filament.gramsMax)
        ? t(
            'Gerechnet wie im Slicer: 0,2 mm Schichthöhe, 3 Wände, 15 % Füllung (abgeglichen mit Bambu Studio, meist auf 1 bis 2 % genau). Mehr Wände oder mehr Füllung brauchen mehr Material.',
            'Calculated like the slicer: 0.2 mm layer height, 3 walls, 15 % infill (checked against Bambu Studio, usually accurate to 1 to 2 %). More walls or more infill need more material.',
          )
        : t(
            'Der kleinere Wert gilt für ein Teil mit 3 Wänden und 15 % Füllung, der größere für ein komplett gefülltes Teil. Die Füllung stellst du im Slicer ein.',
            'The smaller value applies to a part with 3 walls and 15 % infill, the larger one to a completely solid part. You set the infill in the slicer.',
          ),
  });

  /** Nebenluft-Regler (eigene Verbindung oder Baustein in der Freiform): Spiel am Drehring in Passung */
  hasBleed = $derived(!!this.kind.bleed || (!!this.kind.freeform && this.free.blocks.some((b) => b.type === 'bleed')));
  get bleedGap(): number {
    return (this.kind.bleed ? this.bleed.bleedGap : this.freeState.bleedGap) ?? BLEED.gap;
  }
  set bleedGap(v: number) {
    if (this.kind.bleed) this.bleed.bleedGap = v;
    else this.freeState.bleedGap = v;
  }
  /** Freiform mit Schieber: Spiel der Platte einstellbar (in Passung) */
  freeHasGate = $derived(!!this.kind.freeform && this.free.blocks.some((b) => b.type === 'gate'));
  /** Anteil der Bohrung, der bei offener Klappe frei bleibt */
  flapFree = $derived(this.gateFlap ? flapOpenRatio(this.gate) : 1);
  /** Druck- und Montagehinweise zur Klappe */
  flapTips = $derived.by(() => {
    const s = this.gate, L = flapLayout(s);
    const tips = [
      t(
        'Die Klappe besteht aus vier Teilen: Gehäuse, Klappe, Welle mit Hebel und Sicherungsclip. Das Gehäuse steht auf seiner Muffe, die anderen Teile liegen flach daneben (die Welle mit der flachen Seite nach unten). Alles ohne Stützen.',
        'The flap consists of four parts: housing, flap, shaft with lever and retaining clip. The housing stands on its sleeve, the other parts lie flat next to it (the shaft with its flat side down). Everything without supports.',
      ),
      t(
        'PETG ist zäher als PLA, gerade für Welle und Clip. 3 Wände, Füllung 20 %.',
        'PETG is tougher than PLA, especially for the shaft and clip. 3 walls, 20 % infill.',
      ),
      t(
        `Zusammenbau: die Klappe flach durch eine Muffe ins Gehäuse legen, Rippe nach oben, und so drehen, dass ihr Loch vor den Lagern liegt. Die Welle von rechts (von vorne gesehen) durch das Lager, die Klappe und das linke Lager schieben, bis der Hebel anliegt; die flache Seite der Welle zeigt dabei wie die Rippe der Klappe. Links den Sicherungsclip von unten in die Nut der Welle drücken, bis er einrastet.`,
        `Assembly: put the flap flat into the housing through one sleeve, rib facing up, and turn it so that its hole lines up with the bearings. Push the shaft from the right (seen from the front) through the bearing, the flap and the left bearing until the lever rests against the housing; the flat side of the shaft faces the same way as the flap's rib. On the left, press the retaining clip into the groove of the shaft from below until it snaps in.`,
      ),
      t(
        'Hebel nach vorne: zu. Hebel entlang des Rohrs: offen, wie beim Kugelhahn. Zwei eingravierte Schlösser neben dem Hebel zeigen die Stellungen (offenes Schloss oben, geschlossenes vorne). In beiden Stellungen schlägt der Hebel bzw. die Klappe an. Beim Drehen braucht die Klappe keinen Platz neben dem Gehäuse. Zu und offen rastet der Hebel hörbar ein: eine Federzunge im Hebel drückt einen kleinen Noppen in eine Mulde am Gehäuse.',
        'Lever pointing forward: closed. Lever along the pipe: open, like a ball valve. Two engraved padlocks next to the lever mark the positions (open padlock at the top, closed one at the front). In both positions the lever or the flap stops. When turning, the flap needs no space next to the housing. Closed and open, the lever clicks into place: a spring tongue in the lever presses a small bump into a dimple on the housing.',
      ),
      t(
        `Offen bleiben etwa ${fmt(this.flapFree * 100, 0)} % der Bohrung frei, weil Welle und Rippe quer im Rohr stehen. Geschlossen liegt die Klappe ringsum an zwei Anschlägen an; ganz so dicht wie die Platte des Schiebers mit ihren Dichtlippen ist sie nicht.`,
        `When open, about ${fmt(this.flapFree * 100, 0)} % of the bore stays free, because the shaft and rib sit across the pipe. When closed, the flap rests against two stops all round; it is not quite as tight as the slide gate's plate with its sealing lips.`,
      ),
      t(`Das Rohr (außen Ø${fmt(s.d)} mm) auf beiden Seiten bis zum Anschlag einstecken. Rohre mit bis zu etwa 3,8 mm Wand berührt die offene Klappe nicht.`, `Push the pipe (outside Ø${fmt(s.d)} mm) in on both sides up to the stop. The open flap does not touch pipes with walls up to about 3.8 mm.`),
    ];
    const at = t(`Die Rohrmitte liegt ${fmt(L.A)} mm vor der Wand.`, `The pipe centre is ${fmt(L.A)} mm in front of the wall.`);
    const reach = t('Die Schrauben sitzen weiter außen als Hebel und Clip, man kommt also auch mit angebauter Klappe von vorne dran.', 'The screws sit further out than the lever and clip, so you can reach them from the front even with the flap fitted.');
    if (s.mount === 'plate') tips.push(t(`Vier Senklöcher für Senkkopfschrauben Ø4 mm, ${this.gatePitch}. ${reach} ${at}`, `Four countersunk holes for Ø4 mm countersunk screws, ${this.gatePitch}. ${reach} ${at}`));
    if (s.mount === 'keyhole')
      tips.push(
        L.keyTurned
          ? t(
              `Zwei Schlüssellöcher, ${this.gatePitch}: zwei Schrauben (Ø4 mm, Kopf bis 8 mm) waagerecht nebeneinander in die Wand drehen und etwa 4 mm herausstehen lassen. Die Klappe mit der Seite der Schlüssellöcher nach oben einhängen; das Rohr läuft dann waagerecht, der Hebel sitzt unten. ${at}`,
              `Two keyholes, ${this.gatePitch}: drive two screws (Ø4 mm, head up to 8 mm) into the wall horizontally side by side and let them stick out about 4 mm. Hang the flap with the keyhole side facing up; the pipe then runs horizontally and the lever is at the bottom. ${at}`,
            )
          : t(
              `Zwei Schlüssellöcher, ${this.gatePitch}: zwei Schrauben (Ø4 mm, Kopf bis 8 mm) waagerecht nebeneinander in die Wand drehen und etwa 4 mm herausstehen lassen. Die Klappe mit dem oberen Ende (wie gedruckt) nach oben einhängen; das Rohr läuft dann senkrecht. ${at}`,
              `Two keyholes, ${this.gatePitch}: drive two screws (Ø4 mm, head up to 8 mm) into the wall horizontally side by side and let them stick out about 4 mm. Hang the flap with its top end (as printed) facing up; the pipe then runs vertically. ${at}`,
            ),
      );
    if (s.mount === 'clip')
      tips.push(
        t(
          `Der Wandhalter ist ein eigenes Teil für das Rohr neben der Klappe. Mit zwei Senkkopfschrauben Ø4 mm (${this.gatePitch}) an die Wand schrauben und das Rohr hineindrücken. ${at}`,
          `The wall clip is a separate part for the pipe next to the flap. Screw it to the wall with two Ø4 mm countersunk screws (${this.gatePitch}) and press the pipe in. ${at}`,
        ),
      );
    return tips;
  });
  /** Druckhinweise zum Schieber einzeln */
  gateTips = $derived.by(() => {
    if (this.gateFlap) return this.flapTips;
    const s = this.gate, L = this.gateLay;
    const two = L.screwN === 2;
    const tips = [
      t('Der Schieber besteht aus Unterteil, Oberteil und Platte. Beide Gehäuseteile stehen mit der Muffe auf dem Druckbett, ohne Stützen. Die Platte liegt flach daneben.', 'The blast gate consists of a lower part, an upper part and a plate. Both housing parts stand on the print bed with their sleeve, without supports. The plate lies flat next to them.'),
      t(
        `Zusammenbau: ${two ? 'zwei' : 'vier'} Muttern M3 von unten in die Sechskant-Taschen des Unterteils drücken. Die Platte mit den dicken Enden nach oben in den Kanal legen. Oberteil aufsetzen und mit ${two ? 'zwei' : 'vier'} Schrauben M3 × ${L.screwLen} (Zylinderkopf) gleichmäßig ${two ? 'abwechselnd' : 'über Kreuz'} anziehen, nur so fest, dass die Platte noch gleitet.`,
        `Assembly: press ${two ? 'two' : 'four'} M3 nuts into the hex pockets of the lower part from below. Put the plate into the channel with the thick ends facing up. Put on the upper part and tighten ${two ? 'two' : 'four'} M3 × ${L.screwLen} screws (socket head) evenly ${two ? 'in turn' : 'crosswise'}, only so tight that the plate still slides.`,
      ),
      t(
        'Herausziehen öffnet, hineinschieben schließt. Die dicken Enden schlagen bei „auf“ und „zu“ am Gehäuse an, so bleibt die Platte im Schieber. Die Dichtlippen um die Bohrung drücken leicht auf die Platte, dadurch zieht der Schieber kaum Falschluft und die Platte bleibt in jeder Stellung stehen. Zum Herausnehmen das Oberteil abschrauben.',
        'Pull out to open, push in to close. The thick ends stop against the housing at "open" and "closed", so the plate stays in the gate. The sealing lips around the bore press lightly on the plate, so the gate draws hardly any leakage air and the plate stays in any position. To take it out, unscrew the upper part.',
      ),
      t(
        'Mit 0,2 mm Schichthöhe drucken (auch die erste Schicht): Boden, Kanal und Dichtlippen sind genau auf dieses Raster ausgelegt. Bei anderen Schichthöhen rundet der Slicer, die Lippen drücken dann zu wenig oder zu stark.',
        'Print with 0.2 mm layer height (including the first layer): floor, channel and sealing lips are designed exactly for this grid. With other layer heights the slicer rounds, and the lips then press too little or too much.',
      ),
      t(`Das Rohr (außen Ø${fmt(s.d)} mm) auf beiden Seiten bis zum Anschlag einstecken.`, `Push the pipe (outside Ø${fmt(s.d)} mm) in on both sides up to the stop.`),
    ];
    const at = t(`Die Rohrmitte liegt ${fmt(L.A)} mm vor der Wand.`, `The pipe centre is ${fmt(L.A)} mm in front of the wall.`);
    if (s.mount === 'plate') tips.push(t(`Vier Senklöcher für Senkkopfschrauben Ø4 mm, ${this.gatePitch}. ${at}`, `Four countersunk holes for Ø4 mm countersunk screws, ${this.gatePitch}. ${at}`));
    if (s.mount === 'keyhole')
      tips.push(
        L.keyTurned
          ? t(
              `Zwei Schlüssellöcher, ${this.gatePitch}: zwei Schrauben (Ø4 mm, Kopf bis 8 mm) waagerecht nebeneinander in die Wand drehen und etwa 4 mm herausstehen lassen. Den Schieber mit der Seite der Schlüssellöcher nach oben einhängen; das Rohr läuft dann waagerecht, die Platte gleitet senkrecht. ${at}`,
              `Two keyholes, ${this.gatePitch}: drive two screws (Ø4 mm, head up to 8 mm) into the wall horizontally side by side and let them stick out about 4 mm. Hang the gate with the keyhole side facing up; the pipe then runs horizontally and the plate slides vertically. ${at}`,
            )
          : t(
              `Zwei Schlüssellöcher, ${this.gatePitch}: zwei Schrauben (Ø4 mm, Kopf bis 8 mm) waagerecht nebeneinander in die Wand drehen und etwa 4 mm herausstehen lassen. Den Schieber mit dem oberen Ende (wie gedruckt) nach oben einhängen; das Rohr läuft dann senkrecht. ${at}`,
              `Two keyholes, ${this.gatePitch}: drive two screws (Ø4 mm, head up to 8 mm) into the wall horizontally side by side and let them stick out about 4 mm. Hang the gate with its top end (as printed) facing up; the pipe then runs vertically. ${at}`,
            ),
      );
    if (s.mount === 'clip')
      tips.push(
        t(
          `Der Wandhalter ist ein eigenes Teil für das Rohr neben dem Schieber. Mit zwei Senkkopfschrauben Ø4 mm (${this.gatePitch}) an die Wand schrauben und das Rohr hineindrücken. ${at}`,
          `The wall clip is a separate part for the pipe next to the gate. Screw it to the wall with two Ø4 mm countersunk screws (${this.gatePitch}) and press the pipe in. ${at}`,
        ),
      );
    if (s.mount === 'keyhole' && s.orient === 'turned')
      tips.push(
        t(
          'Bei waagerechtem Rohr gleitet die Platte senkrecht. Die Dichtlippen halten sie durch Reibung, auch gegen ihr Gewicht; rutscht sie doch, in „Passung“ das Spiel der Platte verkleinern.',
          'With a horizontal pipe the plate slides vertically. The sealing lips hold it by friction, even against its weight; if it slips anyway, reduce the plate clearance in "Fit".',
        ),
      );
    return tips;
  });

  /** Druckhinweise zur Magnetkupplung (Druckpause, Polung, Klemme) */
  magnetTips = $derived.by(() => {
    const s = this.magnet, L = this.magnetLay, m = MAGNET_SIZES[s.magnet];
    const f = (v: number) => fmt(v, 1);
    const n = MAG.n * ((s.adapter ? 1 : 0) + (s.coupling ? 1 : 0));
    const tips = [
      t(
        `Du brauchst ${n} Neodym-Scheibenmagnete ${m.label} (N42 oder stärker, ${MAG.n} je Teil). Die Taschen sind ${fmt(L.pD, 1)} × ${fmt(L.pH, 1)} mm und ganz geschlossen: Der Drucker überdruckt die Magnete.`,
        `You need ${n} neodymium disc magnets ${m.label} (N42 or stronger, ${MAG.n} per part). The pockets are ${fmt(L.pD, 1)} × ${fmt(L.pH, 1)} mm and fully closed: the printer prints over the magnets.`,
      ),
    ];
    const lay = (z: number) => f(z + MAG.layer);
    const P = this.magnetPlateInfo;
    const plateWord = this.kind.magnetOsvac ? t('Anschlussplatte', 'connection plate') : t('Schlauchplatte', 'hose plate');
    const zC = P ? P.pause : L.pauseC;
    const pauses = [s.adapter ? t(`Adapter bei ${lay(L.pauseA)} mm`, `adapter at ${lay(L.pauseA)} mm`) : '', s.coupling ? t(`${P ? plateWord : 'Kupplung'} bei ${lay(zC)} mm`, `${P ? plateWord : 'coupling'} at ${lay(zC)} mm`) : ''].filter(Boolean);
    const tops = [s.adapter ? f(L.pauseA) : '', s.coupling ? f(zC) : ''].filter(Boolean).join(t(' bzw. ', ' and '));
    tips.push(
      t(
        `Druckpause: Im Slicer an der ersten Schicht über den Taschen ${pauses.length > 1 ? 'je eine Pause' : 'eine Pause'} einfügen: ${pauses.join(', ')} (Höhe der Schicht, wie die Schichtvorschau sie anzeigt; die Taschen enden bei ${tops} mm). In Bambu Studio den Schieber der Schichtvorschau auf diese Höhe stellen und mit Rechtsklick auf das Plus „Pause hinzufügen“ wählen. Der Drucker hält vor dieser Schicht an. Mit 0,2 mm Schichthöhe drucken (auch die erste Schicht), dann liegt die Pause genau auf einer Schichtgrenze.`,
        `Print pause: in the slicer, insert ${pauses.length > 1 ? 'a pause for each part' : 'a pause'} at the first layer above the pockets: ${pauses.join(', ')} (layer height as shown in the layer preview; the pockets end at ${tops} mm). In Bambu Studio, move the layer preview slider to this height, right-click the plus and choose "Add pause". The printer stops before this layer. Print with 0.2 mm layer height (including the first layer), then the pause lies exactly on a layer boundary.`,
      ),
      t(
        'In der Pause die Magnete in die Taschen drücken, bis sie unten aufliegen. Sie dürfen nicht über die Tasche hinausstehen, sonst streift die Düse. Weiterdrucken: Die drei Schichten darüber schließen die Taschen.',
        'During the pause, press the magnets into the pockets until they sit at the bottom. They must not stick out above the pocket, or the nozzle will scrape them. Resume printing: the three layers above close the pockets.',
      ),
      P
        ? t(
            `Polung: Alle Magnete eines Teils gleich herum einlegen. Am einfachsten einen Stapel Magnete nehmen und jeden Magneten mit der Oberseite des Stapels nach oben einlegen, beim Adapter genauso wie bei der ${plateWord}. Die ${plateWord} liegt beim Drucken mit der Kontaktfläche unten, deshalb ist das richtig herum: Sie passt dann an jeden Adapter, so wie die Kupplung Ø100. Vorher mit zwei Magneten prüfen und die Seite am Stapel markieren.`,
            `Polarity: insert all magnets of a part the same way round. The easiest way is to take a stack of magnets and insert each magnet with the top of the stack facing up, for the adapter as well as for the ${plateWord}. The ${plateWord} is printed with its contact face down, so this is the right way round: it then fits every adapter, just like the Ø100 coupling. Check with two magnets beforehand and mark the side on the stack.`,
          )
        : t(
            'Polung: Alle Magnete eines Teils gleich herum einlegen. Am einfachsten einen Stapel Magnete nehmen: Beim Adapter jeden Magneten mit der Oberseite des Stapels nach oben einlegen, bei der Kupplung umgedreht (Unterseite des Stapels nach oben). Dann ziehen sich alle Kupplungen und Adapter an, egal wie herum man sie ansetzt. Vorher mit zwei Magneten prüfen und die Seite am Stapel markieren.',
            'Polarity: insert all magnets of a part the same way round. The easiest way is to take a stack of magnets: for the adapter, insert each magnet with the top of the stack facing up; for the coupling, the other way round (bottom of the stack facing up). Then all couplings and adapters attract each other, whichever way round you put them together. Check with two magnets beforehand and mark the side on the stack.',
          ),
      t(
        'Die Magnete sind spröde und schnappen kräftig zusammen: einzeln vom Stapel schieben, nicht ziehen, und von der Düse fernhalten, solange der Druck pausiert.',
        'The magnets are brittle and snap together hard: slide them off the stack one at a time, don\'t pull, and keep them away from the nozzle while the print is paused.',
      ),
    );
    if (s.adapter)
      tips.push(
        t(
          `Klemme am Adapter: eine Zylinderschraube ${MAG.screw} (ISO 4762, Innensechskant) und eine selbstsichernde Mutter M5 (DIN 985, Schlüsselweite 8). Die Mutter in die Sechskant-Tasche am rechten Ohr drücken, die Schraube von links durchstecken und anziehen, bis der Adapter fest auf dem Stutzen sitzt. Der Stutzen steckt ${fmt(s.depth)} mm tief bis zum Anschlag.`,
          `Clamp on the adapter: one socket head screw ${MAG.screw} (ISO 4762, hex socket) and one M5 self-locking nut (DIN 985, 8 mm across flats). Press the nut into the hex pocket on the right ear, push the screw through from the left and tighten until the adapter sits firmly on the port. The port goes in ${fmt(s.depth)} mm up to the stop.`,
        ),
      );
    if (s.coupling && P && this.kind.magnetOsvac) {
      tips.push(
        t(
          'Die Anschlüsse sind fest mit der Platte verbunden; die Schläuche drehen sich in ihren eigenen Adaptern von osVAC neo (Kupplung ↔ Schlauch, Stecker ↔ Schlauch).',
          'The connections are fixed to the plate; the hoses turn in their own osVAC neo adapters (coupling ↔ hose, plug ↔ hose).',
        ),
      );
      if (s.ports.some((q) => q.cap))
        tips.push(
          t(
            'Die Verschlusskappe liegt als eigenes Teil daneben, mit dem Boden auf dem Druckbett. Sie verschließt einen Anschluss, an dem gerade kein Schlauch hängt, sonst zieht er Falschluft.',
            'The cap is a separate part next to it, with its bottom on the print bed. It closes a connection that has no hose attached, otherwise it draws leakage air.',
          ),
        );
    } else if (s.coupling && P)
      tips.push(
        t(
          'Drehring: Platte und Becher werden in einem Stück gedruckt, der Becher mit dem Gewinde dreht sich auf dem Drehring. Nach dem Druck den Becher festhalten und die Platte einmal kräftig dagegen drehen, bis er frei läuft.',
          'Swivel: plate and cup are printed in one piece; the threaded cup turns on the swivel ring. After printing, hold the cup and turn the plate firmly against it once until it runs freely.',
        ),
        ...s.hoses.map((h, i) => {
          const cw = h.hand === 'right';
          return t(
            `${s.hoses.length > 1 ? `Schlauch ${i + 1} (Ø${fmt(h.d)})` : 'Den Schlauch'} ${cw ? 'im Uhrzeigersinn' : 'gegen den Uhrzeigersinn'} in den Becher drehen (${cw ? 'Rechtsgewinde' : 'Linksgewinde'}, Gewinde wie bei den Schlauchadaptern von osVAC neo).`,
            `Screw ${s.hoses.length > 1 ? `hose ${i + 1} (Ø${fmt(h.d)})` : 'the hose'} into the cup ${cw ? 'clockwise' : 'anticlockwise'} (${cw ? 'right-hand thread' : 'left-hand thread'}, same thread as the osVAC neo hose adapters).`,
          );
        }),
      );
    else if (s.coupling) {
      const cw = s.hand === 'right';
      tips.push(
        t(
          `Den Schlauch ${cw ? 'im Uhrzeigersinn' : 'gegen den Uhrzeigersinn'} auf das Gewinde der Kupplung drehen (${cw ? 'Rechtsgewinde' : 'Linksgewinde'}, Steigung ${fmt(s.pitch)} mm). Dreht er schwer oder gar nicht, passt die Steigung oder die Drehrichtung nicht zum Schlauch.`,
          `Screw the hose onto the coupling's thread ${cw ? 'clockwise' : 'anticlockwise'} (${cw ? 'right-hand thread' : 'left-hand thread'}, pitch ${fmt(s.pitch)} mm). If it turns stiffly or not at all, the pitch or the direction doesn't match the hose.`,
        ),
      );
    }
    return tips;
  });

  /** Abstände der Schrauben in Worten (zum Anzeichnen an der Wand) */
  gatePitch = $derived.by(() => {
    const [q, l] = this.gateWall.pitch;
    if (q && l) return t(`Lochabstand ${fmt(q)} mm quer zum Rohr und ${fmt(l)} mm entlang dem Rohr`, `hole spacing ${fmt(q)} mm across the pipe and ${fmt(l)} mm along the pipe`);
    return t(`Lochabstand ${fmt(q || l)} mm${this.gate.mount === 'keyhole' ? ' waagerecht' : ''}`, `hole spacing ${fmt(q || l)} mm${this.gate.mount === 'keyhole' ? ' horizontally' : ''}`);
  });

  /** Stützen nötig? (nur nach fertiger Berechnung bekannt; die Teile von osVAC neo sind ohne Stützen druckbar) */
  needsSupportMaterial = $derived((!!this.kind.freeform || !!this.kind.machine || !!this.kind.gate || !!this.kind.trunk) && this.overhang > 40);
  /**
   * Freiform: Kupplung steht auf ihrer Öffnung (Ende auf dem Bett, mit Schieber beide Enden). Die Decke der Bajonett-Nut
   * hängt dann waagerecht in der Luft (etwa 2 mm breit); die Stützen-Prüfung zählt die Teile von osVAC neo nicht mit.
   */
  femaleOnBed = $derived.by((): string | null => {
    if (!this.kind.freeform) return null;
    const f = this.free;
    const ends = f.blocks.some((b) => b.type === 'gate') ? (['A', 'B'] as const) : [f.bed];
    const hit = ends.filter((e) => (e === 'A' ? f.a.type : f.b.type) === 'female');
    return hit.length ? hit.map((e) => (e === 'A' ? t('Anschluss A', 'connection A') : t('Ende B', 'end B'))).join(t(' und ', ' and ')) : null;
  });
  femaleOnBedText = $derived(
    this.femaleOnBed
      ? t(
          `Stützen nötig: Die Kupplung an ${this.femaleOnBed} steht beim Drucken auf ihrer Öffnung. Innen hängt dann die Decke der Bajonett-Nut (etwa 2 mm breit) waagerecht in der Luft und wird ohne Stützen unsauber; die Nasen des Steckers rasten dort ein. Im Slicer „Stützen nur auf dem Druckbett“ einschalten (die Stützen stehen in der Öffnung und lassen sich herausziehen) oder dort einen Stecker wählen.`,
          `Supports needed: the coupling at ${this.femaleOnBed} stands on its opening when printing. Inside, the roof of the bayonet groove (about 2 mm wide) then overhangs horizontally and comes out messy without supports; the plug's lugs lock in there. Turn on "supports on build plate only" in the slicer (the supports stand in the opening and can be pulled out) or choose a plug there.`,
        )
      : '',
  );

  /** Druckhinweise je Adaptertyp (die Dateien sind schon so ausgerichtet wie in der Vorschau) */
  /** Druckhinweise für Docks und Halter */
  holderTips = $derived.by(() => {
    const s = this.holder;
    if (s.type === 'quiver')
      return [
        t('Der Köcher steht auf dem Boden, die Wandplatte hinten senkrecht. Die Laschen haben je zwei Löcher für Senkkopfschrauben (Ø4 mm), die Senkung vorne.', 'The quiver stands on its bottom, with the wall plate upright at the back. Each tab has two holes for countersunk screws (Ø4 mm), countersunk at the front.'),
        t('Das Loch im Boden lässt Staub und Späne durchfallen. 2 Wände reichen, Füllung 15 %.', 'The hole in the bottom lets dust and chips fall through. 2 walls are enough, 15 % infill.'),
      ];
    if (s.type === 'hook')
      return [
        t('Der Haken liegt auf der Seite: So verlaufen die Schichten entlang des Arms, dann ist er an der Wand am stabilsten. Zwei Löcher für Senkkopfschrauben (Ø4 mm), die Senkung vorne.', 'The hook lies on its side: the layers then run along the arm, which makes it strongest at the wall. Two holes for countersunk screws (Ø4 mm), countersunk at the front.'),
        t('Für einen festen Haken mindestens 4 Wände und 30 % Füllung einstellen. Mit Dübeln in die Wand schrauben, die obere Schraube trägt das meiste.', 'For a sturdy hook, set at least 4 walls and 30 % infill. Screw it to the wall with wall plugs; the upper screw carries most of the load.'),
      ];
    if (s.type === 'clip')
      return [
        t('Die Clips liegen flach auf dem Druckbett, jeder ist ein eigenes Teil. So biegen sich die Ringe beim Aufschnappen entlang der Schichten und brechen nicht.', 'The clips lie flat on the print bed, each as a separate part. That way the rings bend along the layers when snapped on and don\'t break.'),
        t('PETG ist zäher als PLA und bricht beim Aufschnappen seltener. 3 Wände, Füllung egal. Erst einen Clip drucken und am Schlauch ausprobieren.', 'PETG is tougher than PLA and breaks less often when snapped on. 3 walls, infill doesn\'t matter. Print one clip first and try it on the hose.'),
        t('Den großen Ring über den Schlauch drücken, dann das Kabel von außen in den kleinen Ring. Sitzt der Clip zu locker, „Schlauch außen“ um 1 mm kleiner stellen; geht er schwer drauf, um 1 mm größer.', 'Press the large ring over the hose, then the cable into the small ring from the outside. If the clip is too loose, set "Hose outside" 1 mm smaller; if it is hard to put on, 1 mm larger.'),
      ];
    const fem = s.type === 'female';
    return [
      fem
        ? t('Die Kupplungen stehen auf der Wandplatte, die Platte liegt auf dem Druckbett. Löcher für Senkkopfschrauben (Ø4 mm), die Senkung auf der Seite der Anschlüsse.', 'The couplings stand on the wall plate; the plate lies on the print bed. Holes for countersunk screws (Ø4 mm), countersunk on the side of the connections.')
        : t('Die Stecker stehen mit der Spitze nach oben auf der Wandplatte, die Platte liegt auf dem Druckbett. Löcher für Senkkopfschrauben (Ø4 mm), die Senkung auf der Seite der Anschlüsse.', 'The plugs stand tip up on the wall plate; the plate lies on the print bed. Holes for countersunk screws (Ø4 mm), countersunk on the side of the connections.'),
      fem
        ? t('Schlauchenden und Düsen mit Stecker einstecken und drehen wie an einem Gerät, dann hängen sie fest. Das Dock ist hinten geschlossen.', 'Insert hose ends and nozzles with a plug and turn them as on a machine; they then hang securely. The dock is closed at the back.')
        : t('Teile mit Kupplung aufstecken und drehen, dann hängen sie fest. Der Stecker ist hinten geschlossen.', 'Push parts with a coupling on and turn them; they then hang securely. The plug is closed at the back.'),
    ];
  });
  /** Druck- und Montagehinweise zum Schlauchverbinder */
  linkTips = $derived.by(() => {
    const own = this.hosePitch !== THREAD.pitch || this.link.pitchB !== THREAD.pitch;
    const tips = [
      this.link.cable
        ? t('Aus TPU drucken (z. B. 95A): Der Kabelausgang muss nachgeben, damit die Schelle ihn ans Kabel drücken kann. Mindestens 4 Wände.', 'Print in TPU (e.g. 95A): the cable outlet has to give so the clamp can press it onto the cable. At least 4 walls.')
        : t('TPU (z. B. 95A) macht den Verbinder biegsam und unempfindlich gegen Stöße; PETG geht auch und ist steif. Mindestens 4 Wände.', 'TPU (e.g. 95A) makes the connector flexible and resistant to knocks; PETG works too and is stiff. At least 4 walls.'),
      t('Die Materialangabe oben ist für PETG gerechnet. TPU ist etwas leichter (rund 5 %), mehr Wände brauchen dafür mehr.', 'The material figure above is calculated for PETG. TPU is slightly lighter (about 5 %), but more walls need more.'),
    ];
    if (this.link.cable)
      tips.push(
        t('Zusammenbau: erst das Kabel ohne Stecker durch den langen Schlauch und den Ausgang ziehen, dann beide Schläuche eindrehen. Danach Schlauchschelle oder Kabelbinder in die Rille am Ausgang legen und festziehen, bis das Kabel nicht mehr rutscht, aber nicht gequetscht wird.', 'Assembly: first pull the cable without its plug through the long hose and the outlet, then screw in both hoses. After that, put a hose clamp or cable tie into the groove on the outlet and tighten it until the cable no longer slips, but is not crushed.'),
        t('Am Kabel liegt Netzspannung: Nur ein unbeschädigtes, biegsames Kabel verwenden und den Stecker von jemandem anschließen lassen, der sich damit auskennt.', 'The cable carries mains voltage: only use an undamaged, flexible cable and have the plug fitted by someone qualified to do so.'),
        t('Für ein ganzes Schlauchpaket braucht es zwei Stück: eins nahe an der Maschine, eins nahe am Sauger. Seite A (unten) gehört immer an den langen Schlauch mit dem Kabel. Sind die kurzen Schläuche verschieden dick, für jedes Ende eine eigene Datei herunterladen.', 'A complete hose set needs two of these: one near the tool, one near the vacuum. Side A (bottom) always goes on the long hose with the cable. If the short hoses differ in size, download a separate file for each end.'),
      );
    if (own)
      tips.push(t('Mindestens ein Schlauchgewinde hat eine eigene Steigung. Vor dem Benutzen prüfen, ob sich der Schlauch leicht eindrehen lässt und fest sitzt. Ist er zu locker, beim nächsten Mal den Durchmesser dieser Seite 1 mm kleiner einstellen, geht er zu schwer hinein, 1 mm größer.', 'At least one hose thread has its own pitch. Before use, check that the hose screws in easily and sits firmly. If it is too loose, set the diameter of that side 1 mm smaller next time; if it is too tight, 1 mm larger.'));
    return tips;
  });
  printTips = $derived.by(() => {
    const tips: string[] = [t('Die Dateien liegen schon richtig herum, genau wie in der Vorschau. Im Slicer nicht drehen.', 'The files are already oriented correctly, exactly as in the preview. Don\'t rotate them in the slicer.')];
    if (this.hasSupport)
      tips.push(t('Der Stecker steht mit der Spitze auf einer Druckhilfe (in der Vorschau weiß). Nach dem Druck die Druckhilfe mit einer Zange abbrechen.', 'The plug stands with its tip on a print aid (white in the preview). After printing, break the print aid off with pliers.'));
    if (this.machineSteep)
      tips.push(t('Stützen nötig: Das schräge Stück zwischen Anschluss und Rohrteil ist steiler als 45°. Im Slicer „Stützen nur auf dem Druckbett“ einschalten, oder in „Größen“ die Übergangslänge erhöhen.', 'Supports needed: the sloped piece between connection and pipe section is steeper than 45°. Turn on "supports on build plate only" in the slicer, or increase the transition length in "Sizes".'));
    else if (this.needsSupportMaterial)
      tips.push(t('Stützen nötig: Ein Teil des Adapters hängt schräg in der Luft, meist unter einem Bogen oder Übergang. Im Slicer „Stützen nur auf dem Druckbett“ einschalten. Ein längerer Übergang oder ein anderes Ende auf dem Druckbett kann das vermeiden.', 'Supports needed: part of the adapter overhangs at an angle, usually under a bend or transition. Turn on "supports on build plate only" in the slicer. A longer transition or another end on the print bed can avoid this.'));
    else if (!this.femaleOnBed) tips.push(t('Stützen werden nicht gebraucht, im Slicer ausschalten.', 'No supports needed; turn them off in the slicer.'));
    if (this.femaleOnBed) tips.push(this.femaleOnBedText);
    if (this.hasSwivel) {
      const against = this.kind.id === 'FH' ? t('die Kupplung', 'the coupling') : this.kind.id === 'BLEED' ? t('das Rohr des Reglers', 'the valve body') : t('das Gehäuse', 'the housing');
      tips.push(
        this.swivelPrint
          ? t(
              `Nach dem Druck den Schlauchteil einmal gegen ${against} drehen: Der Ring löst sich mit einem leichten Ruck und läuft dann frei. Geht er schwer, beim nächsten Mal in „Passung“ das Spiel am Drehring etwas erhöhen.`,
              `After printing, turn the hose part against ${against} once: the ring breaks free with a slight jolt and then runs freely. If it is stiff, increase the swivel clearance a little in "Fit" next time.`,
            )
          : t(
              `Nach dem Druck den Schlauchteil einmal kräftig gegen ${against} drehen, bis sich der Ring leicht bewegt. Sitzt er fest, hilft die Drehring-Lösehilfe.`,
              `After printing, turn the hose part firmly against ${against} once until the ring moves easily. If it is stuck, the swivel release tool helps.`,
            ),
      );
    }
    if (this.kind.link) tips.push(...this.linkTips);
    else if (this.ownPitch)
      tips.push(
        t(
          `Das Schlauchgewinde hat eine eigene Steigung von ${fmt(this.hosePitch, 1)} mm. Vor dem Benutzen prüfen, ob sich der Schlauch leicht eindrehen lässt und fest sitzt. Ist er zu locker, beim nächsten Mal „Schlauch (H)“ 1 mm kleiner einstellen, geht er zu schwer hinein, 1 mm größer.`,
          `The hose thread has its own pitch of ${fmt(this.hosePitch, 1)} mm. Before use, check that the hose screws in easily and sits firmly. If it is too loose, set "Hose (H)" 1 mm smaller next time; if it is too tight, 1 mm larger.`,
        ),
      );
    if (this.machineLike && this.machine.holes) tips.push(t('Die drei kleinen Löcher sind für Senkkopfschrauben (Ø4 mm), falls der Adapter zusätzlich halten soll.', 'The three small holes are for countersunk screws (Ø4 mm) in case the adapter needs to hold extra firmly.'));
    if (this.kind.gate) tips.push(...this.gateTips);
    if (this.kind.holder) tips.push(...this.holderTips);
    if (this.kind.trunk) tips.push(...this.trunkTips);
    if (this.kind.magnet) tips.push(...this.magnetTips);
    if (this.kind.helper)
      tips.push(
        t(
          'So wird ein festsitzender Drehring gelöst: Die Kupplung eines Schlauchadapters (FxxHyy) auf den Stutzen der Lösehilfe stecken, den Stecker eines Schlauchadapters (MxxHyy) in die Bohrung. Die Rippen bzw. Taschen halten ihn fest. Den Block festhalten (z. B. im Schraubstock) und den Schlauchteil kräftig drehen, bis der Ring frei läuft.',
          'How to free a stuck swivel: put the coupling of a hose adapter (FxxHyy) onto the spigot of the release tool, or the plug of a hose adapter (MxxHyy) into the bore. The ribs or pockets hold it. Hold the block (e.g. in a vice) and turn the hose part firmly until the ring runs freely.',
        ),
        t('Die Blöcke werden nur gehalten, nicht stark belastet: 15–20 % Füllung reicht und spart Material und Zeit.', 'The blocks are only held, not heavily loaded: 15–20 % infill is enough and saves material and time.'),
      );
    if (this.kind.freeform && this.free.blocks.some((x) => x.type === 'gate')) {
      const two = this.freePlan?.split?.screwN === 2;
      const len = this.freePlan?.split?.screw ?? 14;
      tips.push(
        t(
          `Mit Schieber wird der Adapter in zwei Teilen gedruckt: das Teil mit Anschluss A steht auf A, das Teil mit Ende B auf B, die Trennflächen oben. Die Schieberplatte liegt flach davor. Zusammenbau: ${two ? 'zwei' : 'vier'} Muttern M3 von unten in die Sechskant-Taschen am Gehäuse des A-Teils drücken, die Platte mit den dicken Enden nach oben in den Kanal legen, das B-Teil aufsetzen und mit ${two ? 'zwei' : 'vier'} Schrauben M3 × ${len} (Zylinderkopf) gleichmäßig anziehen, nur so fest, dass die Platte noch gleitet. Herausziehen öffnet, hineinschieben schließt; die dicken Enden schlagen an. Die Dichtlippen um die Bohrung halten die Platte durch Reibung und dichten gegen Falschluft. Dafür mit 0,2 mm Schichthöhe drucken (auch die erste Schicht): Boden und Trennfläche liegen genau im 0,2-mm-Raster.`,
          `With a blast gate the adapter is printed in two parts: the part with connection A stands on A, the part with end B on B, with the split faces on top. The gate plate lies flat in front. Assembly: press ${two ? 'two' : 'four'} M3 nuts into the hex pockets on the housing of the A part from below, put the plate into the channel with the thick ends facing up, put the B part on and tighten ${two ? 'two' : 'four'} M3 × ${len} screws (socket head) evenly, only so tight that the plate still slides. Pull out to open, push in to close; the thick ends stop against the housing. The sealing lips around the bore hold the plate by friction and seal against leakage air. For this, print with 0.2 mm layer height (including the first layer): floor and split face lie exactly on the 0.2 mm grid.`,
        ),
      );
    }
    if (this.kind.freeform && this.free.b.type === 'nozzle') {
      const tp = this.free.b.tip;
      tips.push(t('Die Düse steht mit dem Anschluss auf dem Druckbett, die Spitze zeigt nach oben. Für eine stabile Düse im Slicer mindestens 3 Wände einstellen; bei 2 mm Wand ist sie dann durchgehend massiv.', 'The nozzle stands on its connection on the print bed, with the tip pointing up. For a sturdy nozzle, set at least 3 walls in the slicer; with a 2 mm wall it is then solid throughout.'));
      if (tp?.brush) tips.push(t('In die Nut im Rand passt eine Streifenbürste mit etwa 2 mm breitem Rücken (Meterware, „Streifenbürste“ oder „Leistenbürste“). Mit Sekunden- oder Montagekleber einkleben, die Borsten etwa 5 mm über die Spitze stehen lassen.', 'A strip brush with a back about 2 mm wide fits into the groove in the rim (sold by the metre as "strip brush"). Glue it in with superglue or construction adhesive and let the bristles stick out about 5 mm beyond the tip.'));
      else if (tp?.ring) tips.push(t('Der Schutzring macht den Rand dicker und schont Möbel. Er ist 5 mm hoch voll dick und geht darunter mit einer glatten Schräge in die Wand über. An einer geraden Düse und nach einem Bogen bis etwa 30° braucht er so keine Stützen.', 'The protective rim makes the edge thicker and protects furniture. It is full thickness for 5 mm and below that blends into the wall with a smooth slope. On a straight nozzle and after a bend of up to about 30° it therefore needs no supports.'));
    }
    if (this.hasSwivel || this.hasBleed) {
      const two = this.hasSwivel && this.hasBleed;
      tips.push(
        t(
          `Slicer-Meldung: ${two ? 'Die beiden Ringe werden' : 'Der Ring wird'} gleich mitgedruckt und ${two ? 'liegen' : 'liegt'} mit dem eingestellten Spiel über dem Teil darunter; die unterste Schicht hängt kurz in der Luft. Bambu Studio meldet das je nach Version als „schwebende Bereiche“ oder „fliegender Träger“ (andere Slicer z. B. „floating regions“ oder „floating cantilever“). Das ist gewollt: Meldung wegklicken und keine Stützen einschalten, sonst ${two ? 'wachsen die Ringe' : 'wächst der Ring'} fest.`,
          `Slicer warning: ${two ? 'the two rings are' : 'the ring is'} printed in place and ${two ? 'lie' : 'lies'} above the part below with the set clearance; the lowest layer briefly hangs in the air. Depending on the version, Bambu Studio reports this as "floating regions" or "floating cantilever". That is intended: dismiss the warning and don't turn on supports, otherwise ${two ? 'the rings fuse' : 'the ring fuses'} solid.`,
        ),
      );
    }
    if (this.hasSwivel && !this.swivelPrint)
      tips.push(t('Drehring in der Form des Originals: Mit PETG sitzt er nach dem Druck oft fest, auch mit mehr Spiel. Dann mit der Drehring-Lösehilfe lösen, oder in „Passung“ den druckoptimierten Drehring wählen, der sich direkt nach dem Druck dreht.', 'Swivel in the original shape: with PETG it is often stuck after printing, even with more clearance. Free it with the swivel release tool, or choose the print-optimised swivel in "Fit", which turns right after printing.'));
    if (this.hasBleed)
      tips.push(
        t(
          `Der Nebenluft-Ring wird gleich mitgedruckt. Nach dem Druck den Ring ein paarmal kräftig hin und her drehen, bis er leicht läuft. Um 60° drehen: von ganz auf (Fenster übereinander) bis ganz zu. Dreht er zu schwer oder klebt fest: in „Passung“ mehr Spiel am Nebenluft-Ring einstellen (jetzt ${fmt(this.bleedGap, 2)} mm).`,
          `The bleed ring is printed in place. After printing, turn the ring firmly back and forth a few times until it runs easily. It turns 60°: from fully open (windows aligned) to fully closed. If it turns too stiffly or is stuck: set more clearance for the bleed ring in "Fit" (now ${fmt(this.bleedGap, 2)} mm).`,
        ),
      );
    const c = this.free.c;
    if (this.kind.freeform && c && c.type !== 'device' && this.free.blocks.some((x) => x.type === 'branch'))
      tips.push(t(`${c.type === 'female' ? 'Die Kupplung' : 'Der Stecker'} an Ende C (am Abzweig) steht schräg: im Slicer „Stützen nur auf dem Druckbett“ einschalten.`, `The ${c.type === 'female' ? 'coupling' : 'plug'} at end C (on the branch) is tilted: turn on "supports on build plate only" in the slicer.`));
    const dv = this.free.b.device;
    if (this.kind.freeform && this.free.b.type === 'device' && dv.mode === 'flange') {
      const d = fmt(dv.flangeLayout === 'auto' ? AUTO_HOLE_D : dv.holeD, 2);
      tips.push(t(`Der Flansch hat Löcher Ø${d} mm mit Senkung für Senkkopfschrauben. Die Senkung liegt oben, auf der Seite zum Adapter.`, `The flange has Ø${d} mm holes, countersunk for countersunk screws. The countersink is on top, on the adapter side.`));
      if (flangeExtent(dv, this.free.wall) >= BRIM_FROM)
        tips.push(t('Große Flanschplatte: Im Slicer einen Brim (Rand, etwa 5 mm) einschalten, damit sich die Ecken beim Drucken nicht vom Bett lösen.', 'Large flange plate: turn on a brim (about 5 mm) in the slicer so the corners don\'t lift off the bed while printing.'));
      if (dv.seal) tips.push(t(`Nach dem Druck selbstklebendes Moosgummi-Dichtband ${dv.sealW} mm breit in die Nut auf der Unterseite kleben.`, `After printing, stick self-adhesive foam sealing tape ${fmt(dv.sealW)} mm wide into the groove on the underside.`));
    }
    return tips;
  });

  // ---------------------------------------------------------------- Zurücksetzen
  /** Standardmaße je Befestigung: ein Stutzen wird zur Maschine hin dicker, eine Öffnung nach innen enger */
  machineDefault(key: keyof Machine, mode: MachineMode = this.machine.mode) {
    return mode === 'into' && (key === 'dOpen' || key === 'dDepth') ? (key === 'dOpen' ? 33 : 32) : MACHINE_DEFAULT[key];
  }
  setMode(mode: MachineMode) {
    const m = this.machine, old = m.mode;
    if (old === mode) return;
    // unveränderte Standardmaße mitwechseln
    if (m.dOpen === this.machineDefault('dOpen', old) && m.dDepth === this.machineDefault('dDepth', old)) {
      m.dOpen = this.machineDefault('dOpen', mode) as number;
      m.dDepth = this.machineDefault('dDepth', mode) as number;
    }
    m.mode = mode;
  }
  /** Stutzen-Maße inkl. Feineinstellungen; die Befestigungsart bleibt */
  machineIsDefault = $derived(MACHINE_KEYS.every((k) => this.machine[k] === this.machineDefault(k)));
  resetMachine() {
    for (const k of MACHINE_KEYS) (this.machine[k] as number | boolean) = this.machineDefault(k) as number | boolean;
  }
  /** Passung: Spaltmaße, Materialstärke, Beschriftung, Druckhilfe */
  fitDefault = $derived(
    this.kind.magnet
      ? this.magnet.pipeGap === DEFAULT_MAGNET.pipeGap && this.magnet.fitGap === DEFAULT_MAGNET.fitGap &&
        (!this.magnetPlate || !this.magnet.coupling || (this.kind.magnetOsvac ? this.input.maleFemaleGapSize === START_INPUT.maleFemaleGapSize : this.input.slipRingGapSize === START_INPUT.slipRingGapSize))
      : this.kind.gate
      ? this.gate.pipeGap === DEFAULT_GATE.pipeGap && (this.gateFlap || this.gate.plateGap === DEFAULT_GATE.plateGap)
      : this.kind.link
      ? this.input.generalMaterialWidth === START_INPUT.generalMaterialWidth
      : this.kind.trunk
      ? this.trunk.fit === DEFAULT_TRUNK.fit && (!this.trunkOsvac || (this.input.maleFemaleGapSize === START_INPUT.maleFemaleGapSize && this.input.generalMaterialWidth === START_INPUT.generalMaterialWidth)) && (!this.hasSupport || this.supports)
      : this.input.maleFemaleGapSize === START_INPUT.maleFemaleGapSize &&
      (!this.hasSwivel || (this.input.slipRingGapSize === this.swivelDefault && this.swivelStyle === SWIVEL_DEFAULT)) &&
      this.input.generalMaterialWidth === START_INPUT.generalMaterialWidth &&
      (!this.hasSupport || this.supports) &&
      (!this.freeHasGate || (this.free.gateGap ?? GATE_GAP) === GATE_GAP) &&
      (!this.hasBleed || this.bleedGap === BLEED.gap),
  );
  resetFit() {
    if (this.kind.magnet) {
      this.magnet.pipeGap = DEFAULT_MAGNET.pipeGap;
      this.magnet.fitGap = DEFAULT_MAGNET.fitGap;
      if (this.magnetPlate) {
        if (this.kind.magnetOsvac) this.input.maleFemaleGapSize = START_INPUT.maleFemaleGapSize;
        else this.input.slipRingGapSize = START_INPUT.slipRingGapSize;
      }
      return;
    }
    if (this.kind.gate) {
      this.gate.pipeGap = DEFAULT_GATE.pipeGap;
      this.gate.plateGap = DEFAULT_GATE.plateGap;
      return;
    }
    if (this.kind.link) {
      this.input.generalMaterialWidth = START_INPUT.generalMaterialWidth;
      return;
    }
    if (this.kind.trunk) {
      this.trunk.fit = DEFAULT_TRUNK.fit;
      this.input.maleFemaleGapSize = START_INPUT.maleFemaleGapSize;
      this.input.generalMaterialWidth = START_INPUT.generalMaterialWidth;
      if (this.hasSupport) this.supports = true;
      return;
    }
    this.input.maleFemaleGapSize = START_INPUT.maleFemaleGapSize;
    if (this.hasSwivel) {
      this.swivelStyle = SWIVEL_DEFAULT;
      this.input.slipRingGapSize = this.swivelDefault;
    }
    this.input.generalMaterialWidth = START_INPUT.generalMaterialWidth;
    if (this.hasSupport) this.supports = true;
    if (this.freeHasGate) delete this.free.gateGap;
    if (this.hasBleed) this.bleedGap = BLEED.gap;
  }
  setDia(k: DiameterKey, v: number) {
    this.input[k] = Math.round(v * 10) / 10;
  }
  /** Schieber einzeln: Maße und Befestigung auf Standard (Passung bleibt) */
  gateIsDefault = $derived((['d', 'depth', 'mount', 'orient', 'wallDist'] as const).every((k) => this.gate[k] === DEFAULT_GATE[k]));
  resetGate() {
    for (const k of ['d', 'depth', 'mount', 'orient', 'wallDist'] as const) (this.gate[k] as number | GateMount | GateOrient) = DEFAULT_GATE[k];
  }
  /** Wandabstand eingeben: bis zum kleinsten Wert heißt „direkt an der Wand“ (wächst dann mit dem Rohr mit) */
  setWallDist(v: number) {
    this.gate.wallDist = v <= this.gateWall.minA + 0.05 ? 0 : Math.round(Math.min(v, this.gateWall.maxA) * 10) / 10;
  }

  // ---------------------------------------------------------------- Bauaufträge
  /** volle Berechnung mit Rändelung und Beschriftung */
  spec() {
    return makeBuild(this.kindId, $state.snapshot(this.input), { text: true, knurl: true, supports: true, ...$state.snapshot(this.buildOpts) });
  }
  /** schnelle Vorschau ohne Rändelung und Schrift */
  quickSpec() {
    const opts = $state.snapshot(this.buildOpts) as { free?: FreeSpec };
    // Freiform: Extras am Gerät erst in der vollen Berechnung (jeder Schnitt kostet Zeit)
    if (opts.free) opts.free.b.device = { ...opts.free.b.device, ribs: false, slots: false, holes: false, notch: false, preview: true };
    return makeBuild(this.kindId, $state.snapshot(this.input), { text: false, knurl: false, supports: true, ...opts });
  }
  /** alles, was eine neue Berechnung auslöst */
  buildKey = $derived(
    JSON.stringify([this.kindId, this.input, true, this.machineLike ? this.pipe : null, this.kind.freeform ? this.free : null, this.kind.gate ? this.gate : null, this.kind.helper ? this.helper : null, this.kind.bleed ? this.bleed : null, this.kind.magnet ? this.magnet : null, this.swivelPrint, this.hasHoseThread ? [this.hoseHand, this.hosePitch] : null, this.kind.holder ? this.holder : null, this.kind.link ? this.link : null, this.kind.trunk ? this.trunk : null]),
  );

  // ---------------------------------------------------------------- Export und Druckbett
  async download(f: ExportFormat) {
    this.activeFormat = f;
    this.exporting = f;
    try {
      await saveTarget.prepare();
      const withHelpers = this.supports && this.hasSupport;
      const { blob, ...r } = await exportFile(this.spec(), f, this.fileName, withHelpers);
      const where = await saveTarget.save(blob, r.fileName, r.url);
      const key = JSON.stringify(this.spec().input) + f + withHelpers;
      for (const old of this.files.filter((x) => x.fileName === r.fileName)) URL.revokeObjectURL(old.url);
      this.files = [{ ...r, key, where }, ...this.files.filter((x) => x.fileName !== r.fileName)];
    } catch (e) {
      this.errorMsg = userMessage(e);
    } finally {
      this.exporting = null;
    }
  }
  /** Liste der erzeugten Dateien leeren und den Speicher der Dateien freigeben */
  clearFiles() {
    for (const f of this.files) URL.revokeObjectURL(f.url);
    this.files = [];
  }
  /** Erkennt, ob genau dieser Adapter schon auf dem Druckbett liegt. Gewinde nur, wenn es vom Standard abweicht (ältere Einträge behalten ihren Schlüssel). */
  plateKey() {
    return JSON.stringify([this.kindId, $state.snapshot(this.input), true, this.supports && this.hasSupport, this.machineLike ? $state.snapshot(this.machine) : null, this.kind.freeform ? $state.snapshot(this.free) : null, this.kind.gate ? $state.snapshot(this.gate) : null, this.kind.helper ? $state.snapshot(this.helper) : null, this.kind.bleed ? $state.snapshot(this.bleed) : null, this.kind.magnet ? $state.snapshot(this.magnet) : null, this.swivelPrint, this.kind.holder ? $state.snapshot(this.holder) : null, ...(this.kind.link ? [$state.snapshot(this.link)] : []), ...(this.kind.trunk ? [$state.snapshot(this.trunk)] : []), ...(this.hasHoseThread && (this.hoseHand !== 'left' || this.hosePitch !== THREAD.pitch) ? [this.hoseHand, this.hosePitch] : [])]);
  }
  onPlate = $derived(this.plate.some((p) => p.key === this.plateKey()));
  addToPlate() {
    if (this.onPlate) return;
    this.plate = [...this.plate, { req: this.spec(), includeHelpers: this.supports && this.hasSupport, label: this.fileName, key: this.plateKey(), grams: this.gramsNow() }];
  }
  private gramsNow(): [number, number] | undefined {
    const f = this.filament;
    return f && this.status === 'ready' ? [f.gramsMin, f.gramsMax] : undefined;
  }
  /** Messung fertig: Filament bei dem Druckbett-Eintrag nachtragen, der gerade angezeigt wird */
  fillPlateGrams() {
    const g = this.gramsNow();
    if (!g || !this.plate.some((p) => !p.grams)) return;
    const key = this.plateKey();
    this.plate = this.plate.map((p) => (p.key === key && !p.grams ? { ...p, grams: g } : p));
  }
  /** Summe fürs Druckbett, als Text („–“, solange ein Eintrag noch fehlt) */
  plateGrams = $derived.by(() => {
    if (!this.plate.length || this.plate.some((p) => !p.grams)) return '';
    // Summe der angezeigten (gerundeten) Werte, damit sie zur Liste passt
    const a = this.plate.reduce((s, p) => s + Math.round(p.grams![0]), 0);
    const b = this.plate.reduce((s, p) => s + Math.round(p.grams![1]), 0);
    return a === b ? `${a}` : `${a}–${b}`;
  });
  removeFromPlate(i: number) {
    this.plate = this.plate.filter((_, j) => j !== i);
  }
  /** Lippendichtungen aus TPU für alle Kupplungen des Adapters als eigene Datei (Schritt Download, Kasten Dichtung) */
  sealRingSpec() {
    return { squeeze: this.sealSqueeze, rings: this.seals.map((s) => ({ d: s.d, ...(s.cap ? { cap: true } : {}) })) };
  }
  async downloadSeal(f: ExportFormat) {
    if (!this.seals.length) return;
    this.sealBusy = f;
    try {
      await saveTarget.prepare();
      const input = $state.snapshot(this.input);
      const opts = { sealRing: this.sealRingSpec() };
      const name = SEAL_RING_KIND.fileName(deriveParams(input), opts);
      const { blob, ...r } = await exportFile(makeBuild(SEAL_RING_KIND.id, input, opts), f, name, false);
      const where = await saveTarget.save(blob, r.fileName, r.url);
      for (const old of this.files.filter((x) => x.fileName === r.fileName)) URL.revokeObjectURL(old.url);
      this.files = [{ ...r, key: 'seal' + f, where }, ...this.files.filter((x) => x.fileName !== r.fileName)];
    } catch (e) {
      this.errorMsg = userMessage(e);
    } finally {
      this.sealBusy = null;
    }
  }
  /** Probestücke zum Einstellen der Passung als eigene Datei (Schritt Download) */
  async downloadProbe(f: ExportFormat) {
    const items = $state.snapshot(this.probeSel) as ProbeRef[];
    if (!items.length) return;
    this.probeBusy = f;
    try {
      await saveTarget.prepare();
      const input = $state.snapshot(this.input);
      const opts = { text: true, probe: { items } };
      const name = PROBE_KIND.fileName(deriveParams(input), opts);
      const { blob, ...r } = await exportFile(makeBuild(PROBE_KIND.id, input, opts), f, name, false);
      const where = await saveTarget.save(blob, r.fileName, r.url);
      for (const old of this.files.filter((x) => x.fileName === r.fileName)) URL.revokeObjectURL(old.url);
      this.files = [{ ...r, key: 'probe' + f, where }, ...this.files.filter((x) => x.fileName !== r.fileName)];
    } catch (e) {
      this.errorMsg = userMessage(e);
    } finally {
      this.probeBusy = null;
    }
  }
  async downloadPlate(f: ExportFormat) {
    this.plateBusy = f;
    try {
      await saveTarget.prepare();
      const { blob, ...r } = await exportPlate(this.plate.map(({ req, includeHelpers, label }) => ({ req, includeHelpers, label })), f, `osVAC neo Druckbett ${this.plate.length} Adapter`);
      const where = await saveTarget.save(blob, r.fileName, r.url);
      for (const old of this.files.filter((x) => x.fileName === r.fileName)) URL.revokeObjectURL(old.url);
      this.files = [{ ...r, key: 'plate' + f, where }, ...this.files.filter((x) => x.fileName !== r.fileName)];
    } catch (e) {
      this.errorMsg = userMessage(e);
    } finally {
      this.plateBusy = null;
    }
  }

  // ---------------------------------------------------------------- Speichern im Browser
  /** zu speichernder Stand (ohne Berechnungsergebnisse und Dateien) */
  saved = $derived(
    JSON.stringify({
      step: this.step,
      kindId: this.kindId,
      input: this.input,
      supportsOff: this.supportsOff,
      machine: this.machine,
      free: this.freeState,
      freeTemplate: this.freeTemplate,
      fromKind: this.fromKind,
      nozzle: this.nozzle,
      bleed: this.bleed,
      swivelStyle: this.swivelStyle,
      hoseHand: this.hoseHand,
      hosePitch: this.hosePitch,
      // eigener Name: „sealSqueeze“ war die Pressung des verworfenen vollen Rings (Standard 0,3), nicht übernehmen
      sealLip: this.sealSqueeze,
      gate: this.gate,
      helper: this.helper,
      magnet: this.magnet,
      holder: this.holder,
      link: this.link,
      trunk: this.trunk,
    }),
  );
  /** Stand beim ersten Start (zum Vergleich für „Neu anfangen“; ohne Schritt, Freiform ohne IDs) */
  private static strip(j: string) {
    const o = JSON.parse(j);
    delete o.step;
    if (o.free) o.free = specKey(o.free);
    return JSON.stringify(o);
  }
  private readonly startKey = AppState.strip(this.saved);
  /** Ist etwas anders als beim ersten Start der App? */
  changed = $derived(AppState.strip(this.saved) !== this.startKey);
  /** Alle Eingaben auf den Anfang; Druckbett und fertige Dateien bleiben */
  resetAll() {
    this.kindId = 'MF';
    this.input = { ...START_INPUT };
    this.supportsOff = {};
    this.machine = { ...MACHINE_DEFAULT };
    this.freeState = TEMPLATES[0].make();
    this.freeTemplate = TEMPLATES[0].id;
    this.nozzle = structuredClone(DEFAULT_NOZZLE);
    this.bleed = { top: 'female', bleedGap: BLEED.gap };
    this.sealSqueeze = SEAL_RING.squeeze;
    this.swivelStyle = SWIVEL_DEFAULT;
    this.hoseHand = 'left';
    this.hosePitch = THREAD.pitch;
    this.fromKind = '';
    this.gate = { ...DEFAULT_GATE };
    this.helper = { ...DEFAULT_HELPER };
    this.holder = { ...DEFAULT_HOLDER };
    this.link = { ...DEFAULT_LINK };
    this.trunk = { ...DEFAULT_TRUNK };
    this.magnet = freshMagnet();
    this.freeOpen = null;
    this.helpOpen = {};
    this.errorMsg = '';
    this.step = 0;
  }
  save() {
    try {
      localStorage.setItem(STORE_KEY, this.saved);
      localStorage.setItem(PLATE_KEY, this.plateSaved);
    } catch {
      /* Speicher voll oder gesperrt: dann eben ohne */
    }
  }
  plateSaved = $derived(JSON.stringify(this.plate.map(({ req, includeHelpers, label, key }) => ({ kind: req.kind, input: req.input, options: req.options, includeHelpers, label, key }))));
  /** Druckbett vom letzten Mal; nur Einträge mit bekanntem Typ und vollständigen Angaben */
  private loadPlate() {
    try {
      const raw = localStorage.getItem(PLATE_KEY);
      if (!raw) return;
      const list = JSON.parse(raw);
      if (!Array.isArray(list)) return;
      this.plate = list
        .filter((x) => x && typeof x.kind === 'string' && kindSelectable(x.kind) && (x.kind !== 'BLEED' || (x.options && typeof x.options === 'object' && 'bleed' in x.options)) && (x.kind !== 'MAGNET' || (x.options && typeof x.options === 'object' && 'magnet' in x.options)) && x.input && typeof x.input === 'object' && x.options && typeof x.options === 'object' && typeof x.label === 'string' && typeof x.key === 'string')
        .map((x) => ({ req: makeBuild(x.kind, { ...START_INPUT, ...x.input }, x.options), includeHelpers: x.includeHelpers === true, label: x.label, key: x.key }));
    } catch {
      /* beschädigt: leeres Druckbett */
    }
  }
  /** Gespeicherten Stand übernehmen; unbekannte oder beschädigte Werte bleiben auf dem Standard. */
  load() {
    this.loadPlate();
    let raw: string | null = null;
    try {
      raw = localStorage.getItem(STORE_KEY);
    } catch {
      return;
    }
    if (!raw) return;
    try {
      const s = JSON.parse(raw);
      const num = (v: unknown) => typeof v === 'number' && Number.isFinite(v);
      if (typeof s.kindId === 'string' && kindSelectable(s.kindId)) this.kindId = s.kindId;
      if (s.input && typeof s.input === 'object')
        for (const k of Object.keys(START_INPUT) as (keyof OsvacInput)[]) if (num(s.input[k])) (this.input[k] as number) = Math.min(INPUT_LIMITS[k][1], Math.max(INPUT_LIMITS[k][0], s.input[k]));
      if (this.input.generalMaterialWidth !== 7 && this.input.generalMaterialWidth !== 9) this.input.generalMaterialWidth = START_INPUT.generalMaterialWidth;
      // Beschriftung ist nicht mehr abwählbar: ein gespeichertes „ohne Text“ wird nicht übernommen
      if (s.supportsOff && typeof s.supportsOff === 'object') {
        for (const [k, v] of Object.entries(s.supportsOff)) if (v === true && kindById(k)) this.supportsOff = { ...this.supportsOff, [k]: true };
      } else if (s.supports === false) this.supports = false; // älterer Stand: eine Einstellung für alle, gilt jetzt nur für die zuletzt offene Verbindung
      if (s.machine && typeof s.machine === 'object') {
        for (const k of MACHINE_KEYS) if (MACHINE_FLAGS.includes(k) ? typeof s.machine[k] === 'boolean' : num(s.machine[k])) (this.machine[k] as number | boolean) = s.machine[k];
        if (s.machine.mode === 'over' || s.machine.mode === 'into') this.machine.mode = s.machine.mode;
      }
      if (s.free && typeof s.free === 'object' && Array.isArray(s.free.blocks) && s.free.a && s.free.b?.device) {
        const fresh = TEMPLATES[0].make();
        this.freeState = withFreshIds({ ...fresh, ...s.free, a: { ...fresh.a, ...s.free.a }, b: { ...fresh.b, ...s.free.b, device: { ...fresh.b.device, ...s.free.b.device } } });
        const fs = this.freeState;
        // Flansch liegt immer mit Ende B auf dem Bett, die Düse mit Anschluss A
        if (fs.b.type === 'device' && fs.b.device.mode === 'flange') fs.bed = 'B';
        if (fs.b.type === 'nozzle') fs.bed = 'A';
        if (typeof fs.gateGap === 'number') fs.gateGap = snapPlateGap(fs.gateGap);
      }
      if (s.gate && typeof s.gate === 'object') {
        // Werte auf die Bereiche der Eingabefelder begrenzen; das Spiel der Platte auf das Raster des Schiebers (ältere
        // Stände hatten 0,25 oder 0,3 ohne Raster)
        const lim: Record<'d' | 'depth' | 'wallDist' | 'pipeGap', [number, number]> = { d: [15, 60], depth: [10, 50], wallDist: [0, 500], pipeGap: [0.1, 1] };
        for (const k of ['d', 'depth', 'wallDist', 'pipeGap'] as const) if (num(s.gate[k])) this.gate[k] = Math.min(lim[k][1], Math.max(lim[k][0], s.gate[k]));
        if (num(s.gate.plateGap)) this.gate.plateGap = snapPlateGap(s.gate.plateGap);
        if (typeof s.gate.mount === 'string' && s.gate.mount in MOUNT_LABELS) this.gate.mount = s.gate.mount;
        if (typeof s.gate.orient === 'string' && s.gate.orient in ORIENT_LABELS) this.gate.orient = s.gate.orient;
        this.gate.style = s.gate.style === 'flap' ? 'flap' : 'slide';
      }
      if (s.helper && typeof s.helper === 'object' && typeof s.helper.forF === 'boolean' && typeof s.helper.forM === 'boolean' && (s.helper.forF || s.helper.forM))
        this.helper = { forF: s.helper.forF, forM: s.helper.forM };
      if (s.holder && typeof s.holder === 'object') {
        const z = s.holder, h = this.holder;
        if (typeof z.type === 'string' && z.type in HOLDER_LABELS) h.type = z.type as HolderType;
        for (const k of ['space', 'quiverD', 'quiverH', 'hoseOD', 'coils', 'hookW', 'cableD'] as const) if (num(z[k])) h[k] = Math.min(HOLDER_LIMITS[k][1], Math.max(HOLDER_LIMITS[k][0], z[k]));
        if (num(z.count)) h.count = Math.round(z.count);
        this.setHolderType(h.type);
      }
      if (s.magnet && typeof s.magnet === 'object') {
        const z = s.magnet, mg = this.magnet;
        for (const k of ['adapter', 'coupling'] as const) if (typeof z[k] === 'boolean') mg[k] = z[k];
        if (!mg.adapter && !mg.coupling) mg.adapter = mg.coupling = true;
        if (typeof z.magnet === 'string' && z.magnet in MAGNET_SIZES) mg.magnet = z.magnet as MagnetSize;
        if (z.hand === 'left' || z.hand === 'right') mg.hand = z.hand;
        if (z.hoseMode === 'large' || z.hoseMode === 'small') mg.hoseMode = z.hoseMode;
        const dOk = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= PORT_D[0] && v <= PORT_D[1];
        // gespeichert als Zahlen (Stand 0014) oder als { d, hand }
        const hoseOf = (h: unknown) => (dOk(h) ? { d: h, hand: mg.hand } : h && typeof h === 'object' && dOk((h as MagnetHose).d) ? { d: (h as MagnetHose).d, hand: (h as MagnetHose).hand === 'right' ? ('right' as const) : ('left' as const) } : null);
        if (Array.isArray(z.hoses) && (z.hoses.length === 1 || z.hoses.length === 2) && z.hoses.every((h: unknown) => hoseOf(h))) mg.hoses = z.hoses.map((h: unknown) => hoseOf(h)!);
        if (Array.isArray(z.ports) && (z.ports.length === 1 || z.ports.length === 2) && z.ports.every((q: Partial<MagnetPort>) => q && (q.t === 'F' || q.t === 'M') && dOk(q.d)))
          mg.ports = z.ports.map((q: MagnetPort) => ({ t: q.t, d: q.d, cap: q.cap === true }));
        for (const k of Object.keys(MAGNET_LIMITS) as (keyof typeof MAGNET_LIMITS)[]) if (num(z[k])) mg[k] = Math.min(MAGNET_LIMITS[k][1], Math.max(MAGNET_LIMITS[k][0], z[k]));
      }
      if (s.fromKind === 'NOZZLE') this.fromKind = s.fromKind;
      else if (s.fromNozzle === true) this.fromKind = 'NOZZLE';
      if (s.bleed && typeof s.bleed === 'object') {
        const z = s.bleed;
        if (z.top === 'female' || z.top === 'male') this.bleed.top = z.top;
        if (num(z.bleedGap)) this.bleed.bleedGap = Math.min(BLEED.gapMax, Math.max(BLEED.gapMin, Math.round(z.bleedGap * 100) / 100));
      }
      if (s.swivelStyle === 'print' || s.swivelStyle === 'original') this.swivelStyle = s.swivelStyle;
      if (s.hoseHand === 'left' || s.hoseHand === 'right') this.hoseHand = s.hoseHand;
      if (num(s.hosePitch)) this.hosePitch = Math.min(PITCH_LIMITS[1], Math.max(PITCH_LIMITS[0], Math.round(s.hosePitch * 10) / 10));
      if (s.link && typeof s.link === 'object') {
        const z = s.link;
        for (const k of ['hoseB', 'cableD'] as const) if (num(z[k])) this.link[k] = Math.min(LINK_LIMITS[k][1], Math.max(LINK_LIMITS[k][0], z[k]));
        if (num(z.pitchB)) this.link.pitchB = Math.min(PITCH_LIMITS[1], Math.max(PITCH_LIMITS[0], Math.round(z.pitchB * 10) / 10));
        if (z.handB === 'left' || z.handB === 'right') this.link.handB = z.handB;
        if (typeof z.cable === 'boolean') this.link.cable = z.cable;
      }
      if (s.trunk && typeof s.trunk === 'object') {
        const z = s.trunk, tk = this.trunk;
        // Säule und Abstand nicht begrenzen: 0 heißt „noch nicht eingetragen“, zu klein zeigt das Formular als Fehler
        for (const k of ['d', 'count', 'fit', 'funnelD', 'hole', 'pipeLen', 'bD', 'nozzleLength'] as const) if (num(z[k])) tk[k] = Math.min(TRUNK_LIMITS[k][1], Math.max(TRUNK_LIMITS[k][0], z[k]));
        if (num(z.column) && (z.column === 0 || (z.column >= TRUNK_LIMITS.column[0] && z.column <= TRUNK_LIMITS.column[1]))) tk.column = z.column;
        if (num(z.clampGap)) tk.clampGap = Math.min(TRUNK_LIMITS.clampGap[1], Math.max(TRUNK_LIMITS.clampGap[0], z.clampGap));
        tk.count = Math.round(tk.count);
        if (['female', 'male', 'machine'].includes(z.a)) tk.a = z.a;
        if (['funnel', 'hood', 'half', 'nozzle', 'pipe', 'male', 'female'].includes(z.b)) tk.b = z.b;
        if (NOZZLE_KINDS.some((k) => k.id === z.nozzleKind)) tk.nozzleKind = z.nozzleKind;
        if (typeof z.clamp === 'boolean') tk.clamp = z.clamp;
        if (typeof z.brush === 'boolean') tk.brush = z.brush;
      }
      if (num(s.sealLip)) this.sealSqueeze = Math.min(SEAL_RING.max, Math.max(SEAL_RING.min, Math.round(s.sealLip * 100) / 100));
      if (s.nozzle && typeof s.nozzle === 'object') {
        const n = this.nozzle, z = s.nozzle;
        if (NOZZLE_KINDS.some((k) => k.id === z.kind)) n.kind = z.kind;
        for (const k of ['d', 'w', 'h', 'length', 'bend', 'tip', 'wall'] as const) if (num(z[k])) n[k] = Math.min(NOZZLE_LIMITS[k][1], Math.max(NOZZLE_LIMITS[k][0], z[k]));
        for (const k of ['ring', 'brush'] as const) if (typeof z[k] === 'boolean') n[k] = z[k];
        if (z.a && (z.a.type === 'male' || z.a.type === 'female')) n.a.type = z.a.type;
        if (z.a && num(z.a.d)) n.a.d = Math.min(60, Math.max(15, z.a.d));
      }
      if (typeof s.freeTemplate === 'string' && TEMPLATES.some((t) => t.id === s.freeTemplate)) this.freeTemplate = s.freeTemplate;
      if (num(s.step)) this.step = Math.max(0, Math.min(3, Math.round(s.step)));
    } catch {
      /* beschädigt: Standard behalten */
    }
  }
}

export const app = new AppState();
void clipperReady.then(() => (app.clipperOk = true));

/** frische Magnetkupplung (Listen kopiert, damit der Standard unverändert bleibt) */
function freshMagnet(): MagnetSpec {
  return { ...DEFAULT_MAGNET, hoses: DEFAULT_MAGNET.hoses.map((h) => ({ ...h })), ports: DEFAULT_MAGNET.ports.map((q) => ({ ...q })) };
}
