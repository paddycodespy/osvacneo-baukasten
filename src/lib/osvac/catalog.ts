/**
 * Katalog der konfigurierbaren Adapter von osVAC neo.
 * Jeder Eintrag beschreibt, welche Durchmesser abgefragt werden und wie gebaut wird.
 */
import type { OsvacParams } from './params';
import { t, getLang } from '../i18n';
import { exportName } from '../partnames';
import * as asm from './assemblies';
import { DEFAULT_FREE, freeSummary } from './freeform';
import { DEFAULT_GATE, gateName } from './gate';
import { DEFAULT_MAGNET, magnetName } from './magnet';
import { probeCode, probeSwivelGap } from './probe';
import { DEFAULT_HOLDER, holderName } from './holder';
import { DEFAULT_LINK } from './link';
import { DEFAULT_DRILL } from './drill';
import { DEFAULT_SWEEP, sweepName } from './sweep';
import { DEFAULT_TRUNK, type TrunkSpec } from './trunk';

export type DiameterKey = 'maleDiameterInner' | 'femaleDiameterInner' | 'hoseDiameterInner';

export interface AdapterKind {
  id: string;
  /** Name nach dem Schema von osVAC neo, z. B. "MxxFyy" */
  code: string;
  title: string;
  description: string;
  /** Gruppe in Schritt 1 (Überschrift über den Karten) */
  group: KindGroup;
  /** Oben → unten, wie gedruckt */
  ends: { top: EndType; bottom: EndType | null };
  diameters: DiameterKey[];
  available: boolean;
  build?: (p: OsvacParams, o: asm.BuildOptions) => asm.Body[];
  /** Körper einzeln (für parallele Berechnung) */
  parts?: (p: OsvacParams, o: asm.BuildOptions) => asm.Part[];
  /** Maschinenadapter: fragt Stutzenmaße ab */
  machine?: boolean;
  /** Freiform: Aufbau aus Bausteinen statt fester Größen */
  freeform?: boolean;
  /** Schieber einzeln: eigene Maße (Rohr, Muffen, Befestigung) */
  gate?: boolean;
  /** Saugdüse: kurzes Formular, gebaut als Freiform (freeform ist dann auch gesetzt) */
  nozzle?: boolean;
  /** Nebenluft-Regler: unten Schlauch, oben Kupplung oder Stecker (eigenes Formular) */
  bleed?: boolean;
  /** Drehring-Lösehilfe: Halter für Kupplung und/oder Stecker */
  helper?: boolean;
  /** Verschlusskappe: Stopfen für Kupplungen und/oder Kappe für Stecker */
  cap?: boolean;
  /** Bohrstaubfänger */
  drill?: boolean;
  /** Saugrüssel aus Kugelgliedern mit Schelle für eine Säule */
  trunk?: boolean;
  /** Boden-Kehrdüse für HT50 mit Fußschieber */
  sweep?: boolean;
  /** Magnet-Schnellkupplung Ø100: eigenes System mit eingedruckten Neodym-Magneten */
  magnet?: boolean;
  /** Magnet-Schnellkupplung mit Anschlüssen von osVAC neo („Gerät ↔ Kupplung/Stecker“) */
  magnetOsvac?: boolean;
  /** Docks und Halter für die Wand (eigenes Formular in „Halter“) */
  holder?: boolean;
  /** Schlauch ↔ Schlauch: zwei Schlauchseiten, wahlweise Kabelausgang (eigenes Formular) */
  link?: boolean;
  fileName: (p: OsvacParams, o?: asm.BuildOptions) => string;
}

export type KindGroup = 'osvac' | 'hose' | 'machine' | 'magnet' | 'accessory' | 'custom';
/** Überschriften der Gruppen in Schritt 1, in dieser Reihenfolge */
export const KIND_GROUPS: { id: KindGroup; readonly title: string }[] = [
  { id: 'osvac', get title() { return t('osVAC neo untereinander', 'osVAC neo to osVAC neo'); } },
  { id: 'hose', get title() { return t('An den Schlauch', 'To the hose'); } },
  { id: 'machine', get title() { return t('An ein Gerät', 'To a machine'); } },
  { id: 'custom', get title() { return t('Eigener Aufbau', 'Custom layout'); } },
  { id: 'accessory', get title() { return t('Zubehör', 'Accessories'); } },
  { id: 'magnet', get title() { return t('Magnet-Schnellkupplung Ø100', 'Magnetic quick coupling Ø100'); } },
];

export type EndType = 'female' | 'male' | 'hose' | 'hose-up' | 'machine' | 'free' | 'gate' | 'nozzle' | 'bleed' | 'helper' | 'cap' | 'drill' | 'trunk' | 'sweep' | 'magnet' | 'magnet-plate' | 'holder';

/** Endstück des Saugrüssels mit Maß, z. B. „Ringhaube 60“ */
export function trunkEndName(s: TrunkSpec): string {
  if (s.end === 'funnel') return `${t('Trichter', 'Funnel')} ${n(s.funnelD)}`;
  if (s.end === 'flat') return `${t('Flachdüse', 'Flat nozzle')} ${n(s.flatW)}`;
  return `${s.end === 'ring' ? t('Ringhaube', 'Ring hood') : t('Sichelhaube', 'Crescent hood')} ${n(s.hole)}`;
}

function pipeName(o?: asm.BuildOptions): string {
  const s = o?.pipe;
  if (!s) return '';
  const r = (v: number) => n(Math.round(v * 10) / 10);
  return `${r(s.d2Inner)}-${r(s.d1Inner)}x${r(s.length)}`;
}

/** Zahl im Dateinamen: Komma (Deutsch) bzw. Punkt (Englisch) */
const n = (v: number) => (Number.isInteger(v) ? String(v) : getLang() === 'en' ? String(v) : String(v).replace('.', ','));

export const KINDS: AdapterKind[] = [
  {
    id: 'MF',
    group: 'osvac',
    code: 'MxxFyy',
    get title() { return t('Stecker ↔ Kupplung', 'Plug ↔ coupling'); },
    get description() { return t('Verbindet zwei Größen von osVAC neo, z. B. M25 auf F32.', 'Connects two osVAC neo sizes, e.g. M25 to F32.'); },
    ends: { top: 'female', bottom: 'male' },
    diameters: ['femaleDiameterInner', 'maleDiameterInner'],
    available: true,
    build: asm.buildMxxFyy,
    parts: asm.partsMxxFyy,
    fileName: (p) => `osVAC neo M${n(p.maleDiameterInner)}F${n(p.femaleDiameterInner)}`,
  },
  {
    id: 'F',
    group: 'osvac',
    code: 'Fxx',
    get title() { return t('Kupplung einzeln', 'Coupling only'); },
    get description() { return t('Nur der Bajonett-Ring, zum Einbau in eigene Konstruktionen.', 'Just the bayonet ring, for building into your own designs.'); },
    ends: { top: 'female', bottom: null },
    diameters: ['femaleDiameterInner'],
    available: true,
    build: asm.buildFemale,
    parts: asm.partsFemale,
    fileName: (p) => `osVAC neo F${n(p.femaleDiameterInner)}`,
  },
  {
    id: 'M',
    group: 'osvac',
    code: 'Mxx',
    get title() { return t('Stecker einzeln', 'Plug only'); },
    get description() { return t('Nur der Stecker mit Bajonettnasen und Druckhilfe.', 'Just the plug with bayonet lugs and print aid.'); },
    ends: { top: 'male', bottom: null },
    diameters: ['maleDiameterInner'],
    available: true,
    build: asm.buildMale,
    parts: asm.partsMale,
    fileName: (p) => `osVAC neo M${n(p.maleDiameterInner)}`,
  },
  {
    id: 'FH',
    group: 'hose',
    code: 'FxxHyy',
    get title() { return t('Kupplung ↔ Schlauch', 'Coupling ↔ hose'); },
    get description() { return t('Kupplung mit Drehring und Schlauchgewinde, z. B. für den Saugschlauch.', 'Coupling with swivel ring and hose thread, e.g. for the suction hose.'); },
    ends: { top: 'female', bottom: 'hose' },
    diameters: ['femaleDiameterInner', 'hoseDiameterInner'],
    available: true,
    build: asm.buildFxxHyy,
    parts: asm.partsFxxHyy,
    fileName: (p) => `osVAC neo F${n(p.femaleDiameterInner)}H${n(p.hoseDiameterInner)}`,
  },
  {
    id: 'MH',
    group: 'hose',
    code: 'MxxHyy',
    get title() { return t('Stecker ↔ Schlauch', 'Plug ↔ hose'); },
    get description() { return t('Stecker mit Drehring und Schlauchgewinde.', 'Plug with swivel ring and hose thread.'); },
    ends: { top: 'male', bottom: 'hose' },
    diameters: ['maleDiameterInner', 'hoseDiameterInner'],
    available: true,
    build: asm.buildMxxHyy,
    parts: asm.partsMxxHyy,
    fileName: (p) => `osVAC neo M${n(p.maleDiameterInner)}H${n(p.hoseDiameterInner)}`,
  },
  {
    id: 'HH',
    group: 'hose',
    code: 'HxxHyy',
    get title() { return t('Schlauch ↔ Schlauch', 'Hose ↔ hose'); },
    get description() { return t('Verbindet zwei Schläuche, auch verschieden dicke. Auf Wunsch mit Ausgang für ein Netzkabel, das innen im Schlauch läuft.', 'Connects two hoses, also of different sizes. Optionally with an outlet for a power cable that runs inside the hose.'); },
    ends: { top: 'hose-up', bottom: 'hose' },
    diameters: ['hoseDiameterInner'],
    link: true,
    available: true,
    build: asm.buildLink,
    parts: asm.partsLink,
    fileName: (p, o) => {
      const s = { ...DEFAULT_LINK, ...o?.link };
      return `osVAC neo H${n(p.hoseDiameterInner)}H${n(s.hoseB)}${s.cable ? ` ${t('Kabel', 'Cable')} ${n(s.cableD)}` : ''}`;
    },
  },
  {
    id: 'MACHINE_F',
    group: 'machine',
    get code() { return t('Fxx-Rohr', 'Fxx-Pipe'); },
    get title() { return t('Kupplung → Stutzen', 'Coupling → port'); },
    get description() { return t('Kupplung auf einen gemessenen Stutzen, gerade oder konisch.', 'Coupling onto a measured port, straight or tapered.'); },
    ends: { top: 'female', bottom: 'machine' },
    diameters: ['femaleDiameterInner'],
    machine: true,
    available: true,
    build: asm.buildMachineF,
    parts: asm.partsMachineF,
    fileName: (p, o) => `osVAC neo F${n(p.femaleDiameterInner)}-${t('Rohr', 'Pipe')}${pipeName(o)}`,
  },
  {
    id: 'MACHINE_M',
    group: 'machine',
    get code() { return t('Mxx-Rohr', 'Mxx-Pipe'); },
    get title() { return t('Stecker → Stutzen', 'Plug → port'); },
    get description() { return t('Stecker auf einen gemessenen Stutzen, gerade oder konisch.', 'Plug onto a measured port, straight or tapered.'); },
    ends: { top: 'male', bottom: 'machine' },
    diameters: ['maleDiameterInner'],
    machine: true,
    available: true,
    build: asm.buildMachineM,
    parts: asm.partsMachineM,
    fileName: (p, o) => `osVAC neo M${n(p.maleDiameterInner)}-${t('Rohr', 'Pipe')}${pipeName(o)}`,
  },
  {
    id: 'MAGNET',
    group: 'magnet',
    code: 'Magnet',
    get title() { return t('Gerät ↔ Schlauch', 'Machine ↔ hose'); },
    get description() { return t('Adapter am Gerät und Kupplung für den Schlauch: Ø100 oder ein bis zwei kleinere Schläuche mit Drehring, gehalten von eingedruckten Neodym-Magneten. Umstecken in Sekunden.', 'Adapter on the machine and coupling for the hose: Ø100 or one or two smaller hoses with swivel, held by neodymium magnets printed in. Swap in seconds.'); },
    ends: { top: 'magnet', bottom: null },
    diameters: [],
    magnet: true,
    available: true,
    build: asm.buildMagnet,
    parts: asm.partsMagnet,
    fileName: (_p, o) => `${magnetName({ ...DEFAULT_MAGNET, ...o?.magnet }).file}`,
  },
  {
    id: 'MAGNET_OSVAC',
    group: 'magnet',
    code: 'Magnet',
    get title() { return t('Gerät ↔ Kupplung/Stecker', 'Machine ↔ coupling/plug'); },
    get description() { return t('Adapter am Gerät und eine Platte mit ein oder zwei Anschlüssen (Kupplung oder Stecker), wahlweise mit Verschlusskappe.', 'Adapter on the machine and a plate with one or two connections (coupling or plug), optionally with a cap.'); },
    ends: { top: 'magnet-plate', bottom: null },
    diameters: [],
    magnet: true,
    magnetOsvac: true,
    available: true,
    build: (p, o) => asm.buildMagnet(p, { ...o, magnetOsvac: true }),
    parts: (p, o) => asm.partsMagnet(p, { ...o, magnetOsvac: true }),
    fileName: (_p, o) => `${magnetName({ ...DEFAULT_MAGNET, ...o?.magnet }, true).file}`,
  },
  {
    id: 'NOZZLE',
    group: 'accessory',
    get code() { return t('Düse', 'Nozzle'); },
    get title() { return t('Saugdüse', 'Nozzle'); },
    get description() { return t('Eigene Düse zum Aufstecken: Fugen-, Breit- oder Polsterdüse, gerade oder gebogen, mit schräger Spitze.', 'Your own push-on nozzle: crevice, wide or upholstery nozzle, straight or bent, with an angled tip.'); },
    ends: { top: 'nozzle', bottom: 'male' },
    diameters: [],
    freeform: true,
    nozzle: true,
    available: true,
    build: asm.buildFree,
    parts: asm.partsFree,
    fileName: (_p, o) => `osVAC neo ${freeSummary(o?.free ?? DEFAULT_FREE).file.replace(/ (Freiform|Freeform)/, '').replace(' Duese ', ' Saugduese ')}`,
  },
  {
    id: 'BLEED',
    group: 'accessory',
    get code() { return t('NL', 'AB'); },
    get title() { return t('Nebenluft-Regler', 'Air bleed valve'); },
    get description() { return t('Kommt direkt auf den Schlauch: unten Schlauchgewinde, oben Kupplung oder Stecker. Am Drehring Nebenluft stufenlos auf und zu.', 'Goes straight onto the hose: hose thread below, coupling or plug on top. Turn the ring to open and close the bleed air steplessly.'); },
    ends: { top: 'bleed', bottom: 'hose' },
    diameters: [],
    bleed: true,
    available: true,
    build: asm.buildBleed,
    parts: asm.partsBleed,
    fileName: (p, o) => {
      const s = { ...asm.DEFAULT_BLEED, ...o?.bleed };
      return `osVAC neo ${t('Nebenluft', 'Air bleed')} ${s.top === 'female' ? `F${n(p.femaleDiameterInner)}` : `M${n(p.maleDiameterInner)}`}H${n(p.hoseDiameterInner)}`;
    },
  },
  {
    id: 'GATE',
    group: 'accessory',
    get code() { return t('Schieber', 'Gate'); },
    get title() { return t('Schieber einzeln', 'Blast gate'); },
    get description() { return t('Absperrschieber für Rohre, zwei Teile zum Verschrauben: das Rohr wird beidseitig eingesteckt. Mit Wandbefestigung.', 'Blast gate for pipes, two parts screwed together: the pipe is pushed in on both sides. With wall mounting.'); },
    ends: { top: 'gate', bottom: null },
    diameters: [],
    gate: true,
    available: true,
    build: asm.buildGate,
    parts: asm.partsGate,
    fileName: (_p, o) => `osVAC neo ${gateName({ ...DEFAULT_GATE, ...o?.gate }).file}`,
  },
  {
    id: 'HELPER',
    group: 'accessory',
    get code() { return t('Lösehilfe', 'Release'); },
    get title() { return t('Drehring-Lösehilfe', 'Swivel release tool'); },
    get description() { return t('Hält Kupplung oder Stecker fest, damit sich ein festsitzender Drehring am Schlauchadapter lösen lässt.', 'Holds a coupling or plug so a stuck swivel ring on a hose adapter can be freed.'); },
    ends: { top: 'helper', bottom: null },
    diameters: ['femaleDiameterInner', 'maleDiameterInner'],
    helper: true,
    available: true,
    build: asm.buildHelper,
    parts: asm.partsHelper,
    fileName: (p, o) => {
      const s = { ...asm.DEFAULT_HELPER, ...o?.helper };
      const both = s.forF === s.forM;
      // wie die Beschriftung: Halter für Kupplungen = Stecker (M), für Stecker = Kupplung (F)
      return `osVAC neo ${t('Loesehilfe', 'Release tool')}${both || s.forF ? ` M${n(p.femaleDiameterInner)}` : ''}${both || s.forM ? ` F${n(p.maleDiameterInner)}` : ''}`;
    },
  },
  {
    id: 'CAP',
    group: 'accessory',
    get code() { return t('Kappe', 'Cap'); },
    get title() { return t('Verschlusskappe', 'Closing cap'); },
    get description() { return t('Verschließt eine freie Kupplung oder einen freien Stecker, z. B. am Abzweig oder beim Transport.', 'Closes an unused coupling or plug, e.g. on a branch or for transport.'); },
    ends: { top: 'cap', bottom: null },
    diameters: ['femaleDiameterInner', 'maleDiameterInner'],
    cap: true,
    available: true,
    build: asm.buildCap,
    parts: asm.partsCap,
    fileName: (p, o) => {
      const s = { ...asm.DEFAULT_CAP, ...o?.cap };
      const both = s.forF === s.forM;
      return `osVAC neo ${t('Verschlusskappe', 'Closing cap')}${both || s.forF ? ` ${t('Stopfen', 'stopper')} F${n(p.femaleDiameterInner)}` : ''}${both || s.forM ? ` ${t('Kappe', 'cap')} M${n(p.maleDiameterInner)}` : ''}${s.eye ? '' : t(' ohne Oese', ' without eye')}`;
    },
  },
  {
    id: 'DRILL',
    group: 'accessory',
    get code() { return t('Bohren', 'Drill'); },
    get title() { return t('Bohrstaubfänger', 'Drill dust catcher'); },
    get description() { return t('Liegt beim Bohren an der Wand: der Sauger hält ihn fest und saugt den Bohrstaub direkt am Bohrloch ab. Anschluss Kupplung oder Stecker.', 'Sits against the wall while drilling: the vacuum holds it in place and draws the dust away right at the hole. Connection coupling or plug.'); },
    ends: { top: 'drill', bottom: null },
    diameters: [],
    drill: true,
    available: true,
    build: asm.buildDrill,
    parts: asm.partsDrill,
    fileName: (p, o) => {
      const s = { ...DEFAULT_DRILL, ...o?.drill };
      return `osVAC neo ${t('Bohrstaubfaenger', 'Drill dust catcher')} ${s.port === 'female' ? `F${n(p.femaleDiameterInner)}` : `M${n(p.maleDiameterInner)}`} ${t('Loch', 'hole')} ${n(s.hole)}`;
    },
  },
  {
    id: 'TRUNK',
    group: 'accessory',
    get code() { return t('Rüssel', 'Arm'); },
    get title() { return t('Saugrüssel', 'Suction arm'); },
    get description() { return t('Beweglicher Rüssel aus Kugelgliedern, z. B. für die Säulenbohrmaschine. Mit Schelle für die Säule, Kupplung oder Stecker und flacher Haube, Trichter oder Düse.', 'Flexible arm made of ball joints, e.g. for the pillar drill. With a clamp for the column, coupling or plug, and a low hood, funnel or nozzle.'); },
    ends: { top: 'trunk', bottom: null },
    diameters: [],
    trunk: true,
    available: true,
    build: asm.buildTrunk,
    parts: asm.partsTrunk,
    fileName: (p, o) => {
      const s = { ...DEFAULT_TRUNK, ...o?.trunk };
      return `osVAC neo ${t('Saugruessel', 'Suction arm')} ${s.port === 'female' ? `F${n(p.femaleDiameterInner)}` : `M${n(p.maleDiameterInner)}`} ${s.links}x ${exportName(trunkEndName(s))}${s.clamp && s.column > 0 ? ` ${t('Saeule', 'column')} ${n(s.column)}` : ''}`;
    },
  },
  {
    id: 'SWEEP',
    group: 'accessory',
    get code() { return t('Kehren', 'Sweep'); },
    get title() { return t('Kehrdüse', 'Floor sweep'); },
    get description() { return t('Steht an der Wand auf dem Boden: Späne davorkehren, mit dem Fuß öffnen, absaugen. Für ein senkrechtes HT50-Rohr, wahlweise mit Gitter.', 'Stands on the floor against the wall: sweep chips in front of it, open it with your foot, and they are drawn off. For a vertical HT50 pipe, optionally with a grille.'); },
    ends: { top: 'sweep', bottom: null },
    diameters: [],
    sweep: true,
    available: true,
    build: asm.buildSweep,
    parts: asm.partsSweep,
    fileName: (_p, o) => `osVAC neo ${sweepName({ ...DEFAULT_SWEEP, ...o?.sweep }).file}`,
  },
  {
    id: 'HOLDER',
    group: 'accessory',
    get code() { return t('Halter', 'Holder'); },
    get title() { return t('Docks und Halter', 'Docks and holders'); },
    get description() { return t('Für die Wand: Docks für Schlauchenden und Düsen (Kupplung oder Stecker auf einer Platte), Düsenköcher und Schlauchhaken.', 'For the wall: docks for hose ends and nozzles (coupling or plug on a plate), nozzle quiver and hose hook.'); },
    ends: { top: 'holder', bottom: null },
    diameters: [],
    holder: true,
    available: true,
    build: asm.buildHolder,
    parts: asm.partsHolder,
    fileName: (p, o) => {
      const s = { ...DEFAULT_HOLDER, ...o?.holder };
      return `osVAC neo ${holderName(s, s.type === 'male' ? p.maleDiameterInner : p.femaleDiameterInner).file}`;
    },
  },
  {
    id: 'FREE',
    group: 'custom',
    get code() { return t('Freiform', 'Freeform'); },
    get title() { return t('Freiform', 'Freeform'); },
    get description() { return t('Eigener Adapter aus Bausteinen: Bogen, Übergang, eckige Haube, Versatz. Für Geräte ohne runden Stutzen.', 'Your own adapter from building blocks: bend, transition, rectangular hood, offset. For machines without a round port.'); },
    ends: { top: 'female', bottom: 'free' },
    diameters: [],
    freeform: true,
    available: true,
    build: asm.buildFree,
    parts: asm.partsFree,
    fileName: (_p, o) => `osVAC neo ${freeSummary(o?.free ?? DEFAULT_FREE).file}`,
  },
];

/**
 * Nicht in Schritt 1: Lippendichtungen aus TPU für die Kupplungen des gewählten Adapters, als eigener Download im Schritt
 * Download (gleicher Weg über Worker und Export wie ein Adapter).
 */
export const SEAL_RING_KIND: AdapterKind = {
  id: 'SEAL',
  group: 'accessory',
  get code() { return t('Lippendichtung', 'Lip seal'); },
  get title() { return t('Lippendichtung', 'Lip seal'); },
  get description() { return t('Lippendichtung aus TPU für die Dichtnut der Kupplung.', 'TPU lip seal for the seal groove of the coupling.'); },
  ends: { top: 'female', bottom: null },
  diameters: ['femaleDiameterInner'],
  available: true,
  parts: asm.partsSealRing,
  fileName: (p, o) => `osVAC neo ${t('Lippendichtung', 'Lip seal')} ${(o?.sealRing?.rings ?? [{ d: p.femaleDiameterInner }]).map((q) => `F${n(q.d)}`).join(' ')} ${t('Vorspannung', 'Preload')} ${n(o?.sealRing?.squeeze ?? 0.5)}`,
};

/**
 * Nicht in Schritt 1: Probestücke zum Einstellen der Passung für die Teile des gewählten Adapters (Bajonett-Ringe,
 * Drehring, Muffe am Stutzen), als eigener Download im Schritt Download.
 */
export const PROBE_KIND: AdapterKind = {
  id: 'PROBE',
  group: 'accessory',
  get code() { return t('Probestück', 'Test piece'); },
  get title() { return t('Probestück', 'Test piece'); },
  get description() { return t('Probestücke zum Einstellen der Passung.', 'Test pieces for adjusting the fit.'); },
  ends: { top: 'female', bottom: null },
  diameters: [],
  available: true,
  parts: asm.partsProbe,
  fileName: (p, o) => {
    const items = o?.probe?.items ?? [];
    const bay = items.some((q) => q.t === 'F' || q.t === 'M');
    const sw = items.find((q) => q.t === 'S');
    return [
      `osVAC neo ${t('Probestueck', 'Test piece')}`,
      ...items.map((q) => exportName(probeCode(q))),
      ...(bay ? [`${t('Spiel', 'Clearance')} ${n(p.maleFemaleGapSize)}`] : []),
      ...(sw ? [`${t('Drehring', 'Swivel')} ${n(probeSwivelGap(p, sw.housed, !!sw.orig))}`] : []),
    ].join(' ');
  },
};

const SPECIAL = [SEAL_RING_KIND, PROBE_KIND];
export const kindById = (id: string) => SPECIAL.find((k) => k.id === id) ?? KINDS.find((k) => k.id === id)!;

/** Verbindungen, die die Oberfläche anbietet */
/** Karten in Schritt 1: nach der Reihenfolge der Gruppen (KIND_GROUPS), innerhalb einer Gruppe wie in KINDS */
export const VISIBLE_KINDS = KIND_GROUPS.flatMap((g) => KINDS.filter((k) => k.group === g.id));
/** Verbindung wählbar (bekannt und verfügbar) */
export const kindSelectable = (id: string) => VISIBLE_KINDS.some((k) => k.id === id && k.available);
