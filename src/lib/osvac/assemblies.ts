/**
 * Zusammengesetzte Adapter von osVAC neo. Jedes Ergebnis ist eine Liste benannter Körper
 * (wie in Fusion: Körper überlappen/berühren sich und werden vom Slicer verschmolzen).
 * Globales System: Achse Z, Oberkante des Adapters bei z = 0.
 */
import { t as tr, getLang } from '../i18n';
import type { Shape3D } from 'replicad';
import type { OsvacParams } from './params';
import { femaleRing, femaleFields, femaleFieldsOverlap, femaleKnurl, femaleKnurlOverlap } from './female';
import { maleTube, maleSupport, flippedMale } from './male';
import { sealGroove, sealRing, SEAL_RING, type SealGroove } from './seal';
import { sealRingSolid } from './sealring';
import { revolveProfile, L, L as L_ } from './geom';
import { withPitch, threadNetVolumeFactor } from './thread';
import { DEFAULT_LINK, linkBody, linkLayout, linkParamsB, type LinkSpec } from './link';
import { hoseBody, hoseFields, hoseFieldsOverlap, hoseKnurl, hoseKnurlOverlap, hoseCupGrip, housingKnurl, housingKnurlOverlap, hoseThreadBody, hoseSkirt, swivelOuter, swivelInner, swivelPrintTop, swivelPrintBottom, swivelPrintProfile, swivelFixed, SWIVEL_PRINT, maleHousing, housingFields, housingFieldsOverlap, transitionConeFH } from './hose';
import { pipeCone, pipeTransition, pipeRibs, pipeStop, pipeStopHeight, DEFAULT_PIPE, type PipeSpec } from './machine';
import { deriveParams, type OsvacInput } from './params';
import { planFree, partPlacements, inPart2, hasSplit, placeShape, isIdentity, placementKey, localPlacement, loosePlacements, DEFAULT_FREE, OSVAC_TRANSITION, type FreeSpec, type Placement, type V3 } from './freeform';
import { DEFAULT_GATE, gateLayout, gateLower, gateUpper, gateSlider, gateClip, gateBed, upperOnBed, type GateSpec } from './gate';
import { flapLayout, flapHousing, flapDisc, flapShaft, flapClip, flapBed } from './flap';
import type { SectionCut } from '../worker/protocol';
import { helperForFemale, helperForMale, helperSide } from './helper';
import { BLEED, bleedLayout, bleedBody, bleedRing } from './bleed';
import { cylZ } from './gate';
import { DEFAULT_DRILL, DRILL, drillFoot, drillLayout, type DrillSpec } from './drill';
import { sweepBed, sweepBody, sweepGrid, sweepLayout, sweepPlate, sweepSocket, type SweepSpec } from './sweep';
import { DEFAULT_TRUNK, TRUNK_D, TRUNK_LIMITS, jointDims, socketDims, trunkBed, trunkClamp, trunkFlat, trunkFunnel, trunkHood, trunkLink, trunkSocket, hoodDims, type TrunkSpec } from './trunk';
import { makeBox } from 'replicad';
import { DEFAULT_MAGNET, MAG, PLATE, magnetAdapter, magnetCoupling, magnetThread, magnetThreadOverlap, magnetBed, magnetLayout, magnetPlate, plateTubeTop, portLayout, capFloor, type MagnetSpec, type PlatePort } from './magnet';
import { UserError } from '../errors';
import { DEFAULT_HOLDER, dockLayout, dockPlate, quiver, quiverLayout, hook, cableClip, clipPlaces, type HolderSpec } from './holder';
import { femaleProbe, maleProbe, linkProbe, swivelProbe, probeRadius, probeCode, type ProbeRef, type ProbeSpec } from './probe';

export interface Body {
  name: string;
  shape: Shape3D;
  /** Druckhilfe – nach dem Druck entfernen */
  helper?: boolean;
}

/**
 * Ein Körper, der erst bei Bedarf gebaut wird. key beschreibt alles, wovon der Körper abhängt
 * (Eingaben, Optionen, Lage): gleicher key → gleicher Körper, er kann aus einem Zwischenspeicher kommen.
 * So kann der Worker-Pool die Körper parallel und einzeln berechnen.
 */
export interface Part {
  name: string;
  helper?: boolean;
  key: string;
  /** grobe relative Rechenzeit (für die Verteilung auf die Worker) */
  cost: number;
  /** vom gemessenen Volumen abzuziehen (Überlappung mit einem anderen Körper) */
  volumeOffset?: number;
  /** von der gemessenen Oberfläche abzuziehen (Flächen, die im Inneren eines anderen Körpers liegen) */
  areaOffset?: number;
  /** gemessenes Volumen mal diesem Faktor (Gewinderippe, die in die Wand ragt; „Gewinde“ rechnet der Worker selbst) */
  volumeFactor?: number;
  /** eigenes Objekt im 3MF (z. B. die Schieberplatte, die getrennt gedruckt und eingesetzt wird) */
  object?: string;
  /** Schnitt in der Vorschau durch diesen Punkt mit dieser Normalen (sonst durch den Ursprung, Normale y): für Teile, die
   * neben der Achse liegen (z. B. zweites Teil der Magnetkupplung) */
  cut?: SectionCut;
  /** Kupplung: Maße der Dichtnut (für den Hinweis im Download-Schritt) */
  seal?: SealGroove;
  /** Teil, für das es ein Probestück gibt (Kupplung, Stecker, Drehring, Rohrteil am Stutzen; Kasten im Download-Schritt) */
  probe?: ProbeRef;
  make: () => Shape3D;
  /**
   * Herkunft für den dauerhaften Zwischenspeicher im Browser: Geometrie-Module (Dateinamen in src/lib/osvac ohne .ts),
   * aus deren Funktionen make das Teil baut, und der Quelltext von make (und von Hüllen wie placedPart). Ein
   * gespeichertes Teil bleibt dann gültig, solange sich weder diese Module (samt Importen) noch dieser Code ändern
   * (cad.worker.ts storeKey). Gilt nur, solange origin.make === make; wer make ersetzt, ohne rewrap zu nehmen, fällt
   * auf die globale Version zurück. Ob make nur Funktionen dieser Module aufruft, prüft npm run test:keys.
   */
  origin?: PartOrigin;
}

export interface PartOrigin {
  mods: string[];
  code: string[];
  make: () => Shape3D;
}

export interface BuildOptions {
  text?: boolean;
  knurl?: boolean;
  supports?: boolean;
  /** Rohr für Maschinenadapter */
  pipe?: PipeSpec;
  /** Aufbau des Freiform-Adapters */
  free?: FreeSpec;
  /** Schieber einzeln */
  gate?: GateSpec;
  /** Drehring-Lösehilfe: welche Halter */
  helper?: HelperSpec;
  cap?: CapSpec;
  drill?: DrillSpec;
  /** Saugrüssel */
  trunk?: TrunkSpec;
  /** Boden-Kehrdüse */
  sweep?: SweepSpec;
  /** Nebenluft-Regler: Anschluss oben, Spiel am Drehring */
  bleed?: BleedSpec;
  /** Magnet-Schnellkupplung Ø100 */
  magnet?: MagnetSpec;
  /** Magnet-Schnellkupplung: osVAC-Anschlüsse statt Schlauch („Gerät ↔ Kupplung/Stecker“) */
  magnetOsvac?: boolean;
  /** Drehring am Schlauch: 'print' = druckoptimiert (Standard in der App), 'fixed' = fest, dreht sich nicht, sonst wie im Original */
  swivel?: 'print' | 'fixed';
  /** Schlauchgewinde: 'right' = Rechtsgewinde, sonst links wie im Original */
  hoseHand?: 'right';
  /** Steigung des Schlauchgewindes in mm, nur wenn sie vom Original (5 mm) abweicht (nicht für die Magnetplatte) */
  hosePitch?: number;
  /** false: Schlauchteil ohne Knickschutz-Trichter (FxxHyy, Nebenluft-Regler); die Gewinderippe endet dann wie bei MxxHyy */
  skirt?: false;
  /** Lippendichtungen aus TPU für die Dichtnuten der Kupplungen (eigener Download im Schritt Download) */
  sealRing?: SealRingSpec;
  /** Probestücke zum Einstellen der Passung (eigener Download im Schritt Download) */
  probe?: ProbeSpec;
  /** Docks und Halter */
  holder?: HolderSpec;
  /** Schlauchverbinder: Seite B und Kabelausgang (Seite A: hoseDiameterInner, hoseHand, hosePitch) */
  link?: LinkSpec;
}

/** Lippendichtungen: Vorspannung der Lippe und je Kupplung Größe (und ob sie in der Kappe eines Steckers steckt) */
export interface SealRingSpec {
  squeeze: number;
  rings: { d: number; cap?: boolean }[];
}

/** Nebenluft-Regler: unten Schlauch (H), oben Kupplung (F, Standard) oder Stecker (M) */
export interface BleedSpec {
  top: 'female' | 'male';
  gap: number;
}
export const DEFAULT_BLEED: BleedSpec = { top: 'female', gap: BLEED.gap };

/** Drehring-Lösehilfe: Halter für Kupplungen (Größe = Kupplung) und/oder für Stecker (Größe = Stecker) */
export interface HelperSpec {
  forF: boolean;
  forM: boolean;
}
export const DEFAULT_HELPER: HelperSpec = { forF: true, forM: true };

/** Verschlusskappe: Stopfen für eine Kupplung (Größe = Kupplung) und/oder Kappe für einen Stecker (Größe = Stecker) */
export interface CapSpec {
  forF: boolean;
  forM: boolean;
  /** Öse am Boden für ein Band (Kappe am Schlauch oder Abzweig festbinden) */
  eye: boolean;
}
export const DEFAULT_CAP: CapSpec = { forF: true, forM: true, eye: true };
/** Öse: Loch für Schnur oder Kabelbinder, Ring außen, Abstand vom Boden */
export const CAP_EYE = { hole: 5, ring: 4, gap: 2 };

/** Übergangskonus Female-Unterseite → Male-Oberseite (MxxFyyTransitionCone). */
export function transitionConeMF(p: OsvacParams): Shape3D {
  const h = p.mxxFyyTransitionConeHeight;
  const rFi = p.femaleDiameterInner / 2;
  const rMi = p.maleDiameterInner / 2;
  const rMo = p.maleDiameterOuter / 2;
  return revolveProfile([rFi, 0], [L(rFi + p.generalMaterialWidth, 0), L(rMo, -h), L(rMi, -h)]);
}

type Dep = Partial<Record<keyof OsvacParams | 'text' | 'knurl' | 'pipe' | 'z' | 'rot' | 'variant' | 'kind', unknown>> | object;

interface PartExtra {
  helper?: boolean;
  seal?: SealGroove;
  probe?: ProbeRef;
  cut?: SectionCut;
  object?: string;
  volumeOffset?: number;
  volumeFactor?: number;
  areaOffset?: number;
  /** Geometrie-Module, aus denen make baut (siehe Part.origin); nur für teure Teile, die man oft wieder braucht */
  src?: string[];
}

function part(name: string, cost: number, dep: Dep, make: () => Shape3D, extra: PartExtra = {}): Part {
  const { src, ...rest } = extra;
  return { name, cost, key: JSON.stringify([name, dep]), make, ...rest, ...(src ? { origin: { mods: src, code: [make.toString()], make } } : {}) };
}

/** make eines Teils durch eine Hülle ersetzen (Verschieben, Drehen) und die Herkunft mitführen; mods: Module der Hülle */
function rewrap(q: Part, make: () => Shape3D, mods: string[], over: Partial<Part> = {}): Part {
  const origin = q.origin && q.origin.make === q.make ? { mods: [...q.origin.mods, ...mods], code: [...q.origin.code, make.toString()], make } : undefined;
  return { ...q, ...over, make, origin };
}

// Herkunft der teuren Teile (Part.origin)
const SRC_F = ['female'], SRC_M = ['male'], SRC_H = ['hose'], SRC_PIPE = ['machine'], SRC_HELPER = ['helper'];

/* Schlüssel: gleicher Name + gleiche Abhängigkeiten = gleicher Körper. Gleichnamige Körper verschiedener
   Adaptertypen mit anderer Form (z. B. „Übergang“) tragen deshalb kind im Schlüssel. */

/** Rändelring als eigener Körper (entfällt in der schnellen Vorschau); Überlappung mit dem Grundkörper herausgerechnet */
function knurlPart(name: string, o: BuildOptions, dep: Dep, make: () => Shape3D, ov: { volume: number; area: number }, src?: string[]): Part[] {
  return o.knurl === false ? [] : [part(name, 2, dep, make, { volumeOffset: ov.volume, areaOffset: ov.area, src })];
}

/** Alle Körper sofort bauen (Skripte, Tests). */
export function buildAll(parts: Part[]): Body[] {
  return parts.map((q) => ({ name: q.name, shape: q.make(), helper: q.helper }));
}

// Abhängigkeiten der Einzelteile (nur Eingaben, die das Teil wirklich beeinflussen)
const dF = (p: OsvacParams) => ({ femaleDiameterInner: p.femaleDiameterInner, generalMaterialWidth: p.generalMaterialWidth, maleFemaleGapSize: p.maleFemaleGapSize });
/** Rändelung und Textfelder hängen nur vom Außendurchmesser ab (Spaltmaß ändert ihn nicht) */
const dFK = (p: OsvacParams) => ({ femaleDiameterOuter: p.femaleDiameterOuter });
const dFT = (p: OsvacParams, o: BuildOptions) => ({ ...dFK(p), femaleDiameterInner: p.femaleDiameterInner, text: o.text });
const dM = (p: OsvacParams, o: BuildOptions) => ({ maleDiameterInner: p.maleDiameterInner, maleFemaleGapSize: p.maleFemaleGapSize, generalMaterialWidth: p.generalMaterialWidth, text: o.text });
/** Stecker: Probestück gleicher Größe */
const mP = (p: OsvacParams): PartExtra => ({ probe: { t: 'M', d: p.maleDiameterInner }, src: SRC_M });
const dS = (p: OsvacParams) => ({ maleDiameterInner: p.maleDiameterInner, maleFemaleGapSize: p.maleFemaleGapSize, generalMaterialWidth: p.generalMaterialWidth, supportStructureGapSize: p.supportStructureGapSize });
/** Schlüssel des Gewindekörpers: Rechtsgewinde nur, wenn gewählt (Linksgewinde behält die alten Schlüssel) */
const dHand = (o: BuildOptions) => (o.hoseHand === 'right' ? { hand: 'right' } : {});
const hand = (o: BuildOptions) => (o.hoseHand === 'right' ? 'right' : 'left');
/** Steigung im Schlüssel nur, wenn sie vom Original abweicht (alte Schlüssel bleiben) */
const dP = (p: OsvacParams) => (p.hosePitch ? { hosePitch: p.hosePitch } : {});
const dH = (p: OsvacParams) => ({ hoseDiameterInner: p.hoseDiameterInner, generalMaterialWidth: p.generalMaterialWidth, slipRingGapSize: p.slipRingGapSize });
/** Griffzone der Schlauchseite: nur beim Schlauchteil im Gehäuse hängt ihre Lage am Drehring-Spalt */
const dHK = (p: OsvacParams, housed = false) => ({ hoseDiameterInner: p.hoseDiameterInner, generalMaterialWidth: p.generalMaterialWidth, ...(housed ? { slipRingGapSize: p.slipRingGapSize } : {}) });
/** Übergänge: von allen Maßen abhängig, aber nicht von Schrift und Rändelung */
const dAll = ({ hosePitch: _pitch, ...p }: OsvacParams, _o?: BuildOptions) => ({ ...p });

const female = (p: OsvacParams, o: BuildOptions): Part[] => [
  part('Female', 8, dF(p), () => femaleRing(p, { text: false }), { seal: sealGroove(p), probe: { t: 'F', d: p.femaleDiameterInner }, src: SRC_F }),
  ...knurlPart('Rändelung Female', o, dFK(p), () => femaleKnurl(p), femaleKnurlOverlap(p), SRC_F),
  part('Textfeld Female', 7, dFT(p, o), () => femaleFields(p, o), { volumeOffset: femaleFieldsOverlap(p), src: SRC_F }),
];

/** Einzelteil Female (Kupplung). */
export function partsFemale(p: OsvacParams, o: BuildOptions = {}): Part[] {
  return female(p, o);
}

/** Einzelteil Male (Stecker) inkl. Druckhilfe. */
export function partsMale(p: OsvacParams, o: BuildOptions = {}): Part[] {
  const out = [part('Male', 9, dM(p, o), () => maleTube(p, o), mP(p))];
  if (o.supports !== false) out.push(part('Druckhilfe', 1, dS(p), () => maleSupport(p), { helper: true, src: SRC_M }));
  return out;
}

/** MxxFyy: Female oben, Übergangskonus, Male unten. */
export function partsMxxFyy(p: OsvacParams, o: BuildOptions = {}): Part[] {
  const zCone = -p.femaleHeight;
  const zMale = zCone - p.mxxFyyTransitionConeHeight;
  const out = [
    ...female(p, o),
    part('Übergang', 0.1, { ...dAll(p, o), kind: 'MF' }, () => transitionConeMF(p).translate([0, 0, zCone])),
    part('Male', 9, { ...dM(p, o), z: zMale }, () => maleTube(p, o).translate([0, 0, zMale]), mP(p)),
  ];
  if (o.supports !== false) out.push(part('Druckhilfe', 1, { ...dS(p), z: zMale }, () => maleSupport(p).translate([0, 0, zMale]), { helper: true, src: SRC_M }));
  return out;
}

/** Maschinenadapter mit Kupplung: Female oben, Übergang, Rohrkonus. */
export function partsMachineF(p: OsvacParams, o: BuildOptions = {}): Part[] {
  const { stop: _, ...s } = o.pipe ?? DEFAULT_PIPE;
  const zT = -p.femaleHeight;
  const zR = zT - s.transition - pipeStopHeight(o.pipe ?? DEFAULT_PIPE);
  const rFi = p.femaleDiameterInner / 2;
  return [
    ...female(p, o),
    part('Übergang', 0.1, { ...dAll(p, o), pipe: s, kind: 'pipeF' }, () => pipeTransition(rFi, rFi + p.generalMaterialWidth, s).translate([0, 0, zT])),
    part('Rohr', 12, { pipe: s, text: o.text, z: zR }, () => pipeCone(s, o).translate([0, 0, zR]), { probe: { t: 'P', pipe: s }, src: SRC_PIPE }),
    ...pipeStopPart(o.pipe, zR),
    ...pipeRibPart(s, o, zR),
  ];
}

/** Anschlagring über dem Rohrteil, falls gewählt (nur eingesteckt, eigener Körper) */
function pipeStopPart(s: PipeSpec | undefined, z: number): Part[] {
  if (!s || !pipeStopHeight(s)) return [];
  return [part('Anschlagring', 0.1, { d: s.d1Inner, w: s.wall, z, kind: 'pipeStop' }, () => pipeStop(s).translate([0, 0, z]))];
}

/** Klemmrippen am Rohr, falls gewählt (eigener Körper) */
function pipeRibPart(s: PipeSpec, o: BuildOptions, z: number): Part[] {
  if (!s.ribs || s.length < 8) return [];
  return [part('Klemmrippen', 0.5, { pipe: s, text: o.text, z, kind: 'pipeRibs' }, () => pipeRibs(s, o).translate([0, 0, z]))];
}

/** Maschinenadapter mit Stecker: Male (Spitze oben), Übergang, Rohrkonus. */
export function partsMachineM(p: OsvacParams, o: BuildOptions = {}): Part[] {
  const { stop: _, ...s } = o.pipe ?? DEFAULT_PIPE;
  const zT = -p.maleHeight;
  const zR = zT - s.transition - pipeStopHeight(o.pipe ?? DEFAULT_PIPE);
  return [
    part('Male', 9, { ...dM(p, o), rot: 'flip' }, () => flippedMale(p, o), mP(p)),
    part('Übergang', 0.1, { ...dAll(p, o), pipe: s, kind: 'pipeM' }, () => pipeTransition(p.maleDiameterInner / 2, p.maleDiameterOuter / 2, s).translate([0, 0, zT])),
    part('Rohr', 12, { pipe: s, text: o.text, z: zR }, () => pipeCone(s, o).translate([0, 0, zR]), { probe: { t: 'P', pipe: s }, src: SRC_PIPE }),
    ...pipeStopPart(o.pipe, zR),
    ...pipeRibPart(s, o, zR),
  ];
}

/**
 * Gewinderippe und Knickschutz am Schlauchteil (Oberkante bei z). Ohne Knickschutz (o.skirt === false) endet die Rippe
 * unten mit der senkrechten Ebene wie bei MxxHyy (Variante 'plain'), das Schlauchteil steht dann mit seiner Unterkante
 * auf dem Bett.
 */
function hoseEnd(p: OsvacParams, o: BuildOptions, z: number): Part[] {
  const hd = hand(o);
  const zk = z ? { z } : {};
  if (o.skirt === false) return [part('Gewinde', 8, { ...dH(p), ...dP(p), ...zk, variant: 'plain', ...dHand(o) }, () => hoseThreadBody(p, false, hd).translate([0, 0, z]), { src: SRC_H })];
  return [
    part('Gewinde', 8, { ...dH(p), ...dP(p), ...zk, variant: 'runout', ...dHand(o) }, () => hoseThreadBody(p, true, hd).translate([0, 0, z]), { src: SRC_H }),
    part('Knickschutz', 0.1, { ...dH(p), ...dP(p), ...zk }, () => hoseSkirt(p).translate([0, 0, z])),
  ];
}

/** Hose (Schlauch) einzeln: Gewindekörper + Knickschutz. */
export function partsHose(p0: OsvacParams, o: BuildOptions = {}): Part[] {
  const p = withPitch(p0, o.hosePitch);
  const hd = hand(o);
  return [
    part('Schlauchteil', 0.5, { ...dHK(p), ...dP(p), variant: 'plain' }, () => hoseBody(p, 'plain')),
    ...knurlPart('Rändelung Schlauchteil', o, { ...dHK(p), ...dP(p), variant: 'plain' }, () => hoseKnurl(p, 'plain'), hoseKnurlOverlap(p, 'plain'), SRC_H),
    part('Textfeld Schlauchteil', 7, { ...dHK(p), ...dP(p), text: o.text, variant: 'plain' }, () => hoseFields(p, 'plain', o), { volumeOffset: hoseFieldsOverlap(p, 'plain'), src: SRC_H }),
    ...hoseEnd(p, o, 0),
  ];
}

/** Abstände im Drehring-Stapel (gemessen, unabhängig von der Größe). */
const SWIVEL = { innerBelowOuter: 1.367, hoseBelowOuter: 6.0, housedHoseBelowInner: 6.634, housingH: 32, outerBelowHousing: 3.006 };

/** Schlauchteil unter der Oberkante des Drehrings an der Kupplung (FxxHyy, Nebenluft-Regler) */
const swivelHoseBelow = (o: BuildOptions) => (o.swivel ? SWIVEL_PRINT.hoseBelow : SWIVEL.hoseBelowOuter);

/**
 * Die beiden Ringe des Drehrings, Oberkante bei zO. Original: „Drehring außen“ (an Kupplung bzw. Gehäuse) und
 * „Drehring innen“ (am Schlauchteil). Druckoptimiert: „Drehring oben“ (innen, an Kupplung bzw. Gehäuse) und
 * „Drehring unten“ (Hülse am Schlauchteil), beide im selben System.
 */
function swivelParts(p: OsvacParams, o: BuildOptions, zO: number, housed: boolean): Part[] {
  const t = (sh: Shape3D, z: number) => sh.translate([0, 0, z]);
  const v = housed ? { variant: 'housed' } : {};
  if (o.swivel === 'fixed') return [part('Festes Zwischenstück', 0.1, { ...dH(p), z: zO, ...v, swivel: 'fixed' }, () => t(swivelFixed(p, housed), zO))];
  if (o.swivel === 'print') {
    const k = { ...dH(p), z: zO, ...v, swivel: 'print' };
    return [
      part('Drehring oben', 0.1, k, () => t(swivelPrintTop(p, housed), zO), { probe: { t: 'S', d: p.hoseDiameterInner, housed } }),
      part('Drehring unten', 0.1, k, () => t(swivelPrintBottom(p, housed), zO)),
    ];
  }
  const zI = zO - SWIVEL.innerBelowOuter;
  return [
    part('Drehring außen', 0.1, { ...dH(p), z: zO, ...v }, () => t(swivelOuter(p, housed), zO), { probe: { t: 'S', d: p.hoseDiameterInner, housed, orig: true } }),
    part('Drehring innen', 0.1, { ...dH(p), z: zI, ...v }, () => t(swivelInner(p, housed), zI)),
  ];
}

/** FxxHyy: Female oben, Übergang, Drehring, Gewindekörper, Knickschutz. */
export function partsFxxHyy(p0: OsvacParams, o: BuildOptions = {}): Part[] {
  const p = withPitch(p0, o.hosePitch);
  const h = p.hoseFemaleTransitionConeHeight + p.generalMiniValue * 5;
  const zO = -p.femaleHeight - h;
  const zH = zO - swivelHoseBelow(o);
  const t = (sh: Shape3D, z: number) => sh.translate([0, 0, z]);
  const hd = hand(o);
  return [
    ...female(p, o),
    part('Übergang', 0.1, { ...dAll(p, o), kind: 'FH' }, () => t(transitionConeFH(p).shape, -p.femaleHeight)),
    ...swivelParts(p, o, zO, false),
    part('Schlauchteil', 0.5, { ...dHK(p), ...dP(p), z: zH, variant: 'plain' }, () => t(hoseBody(p, 'plain'), zH)),
    ...knurlPart('Rändelung Schlauchteil', o, { ...dHK(p), ...dP(p), z: zH, variant: 'plain' }, () => hoseKnurl(p, 'plain').translate([0, 0, zH]), hoseKnurlOverlap(p, 'plain'), SRC_H),
    part('Textfeld Schlauchteil', 7, { ...dHK(p), ...dP(p), text: o.text, z: zH, variant: 'plain' }, () => hoseFields(p, 'plain', o).translate([0, 0, zH]), { volumeOffset: hoseFieldsOverlap(p, 'plain'), src: SRC_H }),
    ...hoseEnd(p, o, zH),
  ];
}

/** MxxHyy: Male (Spitze oben), Gehäuse, Drehring, Gewindekörper (ohne Knickschutz, wie im Original). */
export function partsMxxHyy(p0: OsvacParams, o: BuildOptions = {}): Part[] {
  const p = withPitch(p0, o.hosePitch);
  const zHousing = -p.maleHeight;
  const zO = zHousing - SWIVEL.outerBelowHousing;
  const zH = zO - SWIVEL.innerBelowOuter - SWIVEL.housedHoseBelowInner;
  const t = (sh: Shape3D, z: number) => sh.translate([0, 0, z]);
  const dHM = { ...dH(p), maleDiameterInner: p.maleDiameterInner, maleFemaleGapSize: p.maleFemaleGapSize };
  // druckoptimiert: Gehäuse-Unterkante 45°, Schulter des Schlauchteils folgt (eigene Schlüssel)
  const pr = !!o.swivel;
  const sw = pr ? { swivel: 'print' } : {};
  const hd = hand(o);
  return [
    part('Male', 9, { ...dM(p, o), rot: 'flip' }, () => flippedMale(p, o), mP(p)),
    part('Gehäuse', 0.5, { ...dHM, z: zHousing, ...sw }, () => t(maleHousing(p, { print: pr }), zHousing)),
    ...knurlPart('Rändelung Gehäuse', o, { ...dHK(p), z: zHousing }, () => housingKnurl(p).translate([0, 0, zHousing]), housingKnurlOverlap(p), SRC_H),
    part('Textfeld Gehäuse', 2, { ...dHK(p), text: o.text, z: zHousing }, () => housingFields(p, o).translate([0, 0, zHousing]), { volumeOffset: housingFieldsOverlap(p), src: SRC_H }),
    ...swivelParts(p, o, zO, true),
    part('Schlauchteil', 0.5, { ...dH(p), ...dP(p), z: zH, variant: 'housed', ...sw }, () => t(hoseBody(p, 'housed', { print: pr }), zH)),
    ...knurlPart('Rändelung Schlauchteil', o, { ...dHK(p, true), ...dP(p), z: zH, variant: 'housed', ...sw }, () => hoseKnurl(p, 'housed', pr).translate([0, 0, zH]), hoseKnurlOverlap(p, 'housed', pr), SRC_H),
    part('Textfeld Schlauchteil', 5, { ...dHK(p, true), ...dP(p), text: o.text, z: zH, variant: 'housed', ...sw }, () => hoseFields(p, 'housed', { ...o, print: pr }).translate([0, 0, zH]), { volumeOffset: hoseFieldsOverlap(p, 'housed', pr), src: SRC_H }),
    part('Gewinde', 8, { ...dH(p), ...dP(p), z: zH, variant: 'plain', ...dHand(o) }, () => hoseThreadBody(p, false, hd).translate([0, 0, zH]), { src: SRC_H }),
  ];
}

/**
 * HxxHyy: zwei Schläuche fest verbunden, wahlweise mit Kabelausgang (link.ts). Seite A (langer Schlauch) unten, Seite B
 * umgedreht oben. Kein Drehring, kein Knickschutz.
 */
export function partsLink(p0: OsvacParams, o: BuildOptions = {}): Part[] {
  const s = { ...DEFAULT_LINK, ...o.link };
  const pA = withPitch(p0, o.hosePitch), pB = linkParamsB(p0, s);
  const { zA, zB } = linkLayout(pA, pB, s);
  const hA = hand(o), hB = s.handB;
  const kA = { ...dHK(pA), ...dP(pA), z: zA }, kB = { ...dHK(pB), ...dP(pB), z: zB, cup: true };
  const cup = hoseCupGrip(pB);
  return [
    part('Verbinder', 1.5, { kind: 'link', a: { ...dHK(pA), ...dP(pA) }, b: { ...dHK(pB), ...dP(pB) }, cable: s.cable ? s.cableD : 0 }, () => linkBody(pA, pB, s)),
    ...knurlPart('Rändelung A', o, kA, () => hoseKnurl(pA, 'plain').translate([0, 0, zA]), hoseKnurlOverlap(pA, 'plain'), SRC_H),
    ...knurlPart('Rändelung B', o, kB, () => cup.knurl().translate([0, 0, zB]), cup.knurlOverlap),
    part('Textfeld A', 7, { ...kA, text: o.text }, () => hoseFields(pA, 'plain', o).translate([0, 0, zA]), { volumeOffset: hoseFieldsOverlap(pA, 'plain'), src: SRC_H }),
    part('Textfeld B', 7, { ...kB, text: o.text }, () => cup.fields({ text: o.text }).translate([0, 0, zB]), { volumeOffset: cup.fieldsOverlap }),
    part('Gewinde A', 8, { ...kA, hand: hA }, () => hoseThreadBody(pA, false, hA).translate([0, 0, zA]), { volumeFactor: threadNetVolumeFactor(pA), src: SRC_H }),
    part('Gewinde B', 8, { ...kB, hand: hB }, () => hoseThreadBody(pB, false, hB).rotate(180, [0, 0, 0], [1, 0, 0]).translate([0, 0, zB]), { volumeFactor: threadNetVolumeFactor(pB), src: SRC_H }),
  ];
}

// ---------------------------------------------------------------- Freiform

/** Teil an eine andere Lage legen (Schlüssel bekommt die Lage dazu; unverändert bei Einheitslage). */
function placedPart(q: Part, pl: Placement): Part {
  if (isIdentity(pl)) return q;
  return rewrap(q, () => placeShape(q.make(), pl), ['freeform'], { key: JSON.stringify([JSON.parse(q.key), placementKey(pl)]) });
}

/** Parameter mit eigenem Durchmesser für ein Ende (Spaltmaß, Materialstärke usw. bleiben). */
function withDiameter(p: OsvacParams, type: 'female' | 'male', d: number): OsvacParams {
  const i: OsvacInput = {
    maleDiameterInner: p.maleDiameterInner,
    femaleDiameterInner: p.femaleDiameterInner,
    hoseDiameterInner: p.hoseDiameterInner,
    generalMaterialWidth: p.generalMaterialWidth,
    maleFemaleGapSize: p.maleFemaleGapSize,
    slipRingGapSize: p.slipRingGapSize,
    supportStructureGapSize: p.supportStructureGapSize,
  };
  return deriveParams({ ...i, [type === 'female' ? 'femaleDiameterInner' : 'maleDiameterInner']: d });
}

const ringOf = (p: OsvacParams, type: 'female' | 'male') =>
  type === 'female' ? { rIn: p.femaleDiameterInner / 2, rOut: p.femaleDiameterInner / 2 + p.generalMaterialWidth } : { rIn: p.maleDiameterInner / 2, rOut: p.maleDiameterOuter / 2 };

/** Steht ein Stecker mit der Spitze auf dem Druckbett? Dann gibt es eine Druckhilfe. */
export function freeMaleOnBed(spec: FreeSpec): boolean {
  // mit Schieber stehen beide Teile auf ihrem Ende
  if (hasSplit(spec)) return spec.a.type === 'male' || spec.b.type === 'male';
  return spec.bed === 'A' ? spec.a.type === 'male' : spec.b.type === 'male';
}

/**
 * Freiform-Adapter: Anschluss A (osVAC neo, oben in der Achse wie bei den Stutzen-Adaptern), Formstücke,
 * Ende B (Gerät oder osVAC neo). Zum Schluss liegt das gewählte Ende flach auf dem Druckbett.
 */
export function partsFree(p: OsvacParams, o: BuildOptions = {}): Part[] {
  const spec = o.free ?? DEFAULT_FREE;
  const plan = planFree(spec);
  const err = plan.issues.find((x) => x.level === 'error');
  if (err) throw new UserError(err.text.replace(/^[^:]*\(Baustein (\d+)\): /, 'Baustein $1: '));
  const { p1, p2 } = partPlacements(spec, plan);
  const split = !!plan.split;
  const bedA = split || spec.bed === 'A', bedB = split || spec.bed === 'B';
  const w = spec.wall;
  const pipeFor = (d: number): PipeSpec => ({ d1Inner: d, d2Inner: d, length: 0, wall: w, transition: OSVAC_TRANSITION, screwHoles: false });
  const out: Part[] = [];
  const support = o.supports !== false && freeMaleOnBed(spec);

  // Anschluss A
  const pA = withDiameter(p, spec.a.type, spec.a.d);
  const rA = ringOf(pA, spec.a.type);
  if (spec.a.type === 'female') {
    out.push(...female(pA, o));
    out.push(part('Übergang A', 0.1, { kind: 'freeA', a: 'female', ...dAll(pA), w }, () => pipeTransition(rA.rIn, rA.rOut, pipeFor(spec.a.d)).translate([0, 0, -pA.femaleHeight])));
  } else {
    out.push(part('Male', 9, { ...dM(pA, o), rot: 'flip' }, () => flippedMale(pA, o), mP(pA)));
    if (support && bedA && spec.a.type === 'male')
      out.push(part('Druckhilfe', 1, { ...dS(pA), rot: 'flip' }, () => maleSupport(pA).rotate(180, [0, 0, 0], [1, 0, 0]).rotate(180, [0, 0, 0], [0, 0, 1]).translate([0, 0, -pA.maleHeight]), { helper: true, src: SRC_M }));
    out.push(part('Übergang A', 0.1, { kind: 'freeA', a: 'male', ...dAll(pA), w }, () => pipeTransition(rA.rIn, rA.rOut, pipeFor(spec.a.d)).translate([0, 0, -pA.maleHeight])));
  }

  // Formstücke und Geräteanschluss
  for (const b of plan.bodies) out.push(part(b.name, b.cost, b.dep as object, b.make, b.device ? { probe: { t: 'D', free: spec, end: b.device.end } } : {}));

  // Ende B (und Ende C am Abzweig) als Anschluss von osVAC neo
  const osvacEnd = (E: { type: 'female' | 'male'; d: number }, fe: { o: V3; t: V3; u: V3 }, tag: 'B' | 'C', withSupport: boolean) => {
    const type = E.type;
    const pB = withDiameter(p, type, E.d);
    const rB = ringOf(pB, type);
    const at = (d: number): V3 => [fe.o[0] + fe.t[0] * d, fe.o[1] + fe.t[1] * d, fe.o[2] + fe.t[2] * d];
    const cone = localPlacement(at(OSVAC_TRANSITION), fe.u, fe.t);
    out.push(placedPart(part(`Übergang ${tag}`, 0.1, { kind: tag === 'B' ? 'freeB' : 'freeC', b: type, ...dAll(pB), w }, () => pipeTransition(rB.rIn, rB.rOut, pipeFor(E.d))), cone));
    if (type === 'female') {
      const pl = localPlacement(at(OSVAC_TRANSITION + pB.femaleHeight), fe.u, fe.t);
      for (const q of female(pB, o)) out.push(placedPart({ ...q, name: `${q.name} ${tag}` }, pl));
    } else {
      const neg: V3 = [-fe.t[0], -fe.t[1], -fe.t[2]];
      const pl = localPlacement(at(OSVAC_TRANSITION), fe.u, neg);
      out.push(placedPart(part(`Male ${tag}`, 9, dM(pB, o), () => maleTube(pB, o), mP(pB)), pl));
      if (withSupport) out.push(placedPart(part(`Druckhilfe ${tag}`, 1, dS(pB), () => maleSupport(pB), { helper: true, src: SRC_M }), pl));
    }
  };
  if (spec.b.type === 'female' || spec.b.type === 'male') osvacEnd({ type: spec.b.type, d: spec.b.d }, plan.chainEnd.frame, 'B', support && bedB && spec.b.type === 'male');
  if (plan.cChainEnd && spec.c && (spec.c.type === 'female' || spec.c.type === 'male')) osvacEnd({ type: spec.c.type, d: spec.c.d }, plan.cChainEnd.frame, 'C', false);
  // gleiche Anschlüsse an beiden Enden: Namen eindeutig halten (Vorschau ordnet über den Namen zu)
  const seen = new Map<string, number>();
  for (const q of out) {
    const n = seen.get(q.name) ?? 0;
    seen.set(q.name, n + 1);
    if (n) q.name = `${q.name} ${n + 1}`;
  }
  // geteilt (Schieber): B-Teil eigene Lage und eigenes Objekt im 3MF
  const isB = inPart2(plan);
  const placed = out.map((q) => (p2 && isB(q.name) ? { ...placedPart(q, p2), object: 'Teil B' } : placedPart(q, p1)));
  // Schieberplatten flach hinter den Adapter legen (in +x), untereinander in y
  const lp = plan.loose.length ? loosePlacements(spec, plan) : [];
  plan.loose.forEach((q, i) => placed.push(placedPart(part(q.name, q.cost, q.dep as object, q.make, { object: q.name }), lp[i])));
  return placed;
}

// ---------------------------------------------------------------- Schieber einzeln

/** Absperrschieber mit Muffen, zweiteilig verschraubt: Unterteil (stehend), Oberteil umgedreht daneben, Platte flach davor, ggf. Wandhalter dahinter */
export function partsGate(_p: OsvacParams, o: BuildOptions = {}): Part[] {
  const s = { ...DEFAULT_GATE, ...o.gate };
  if (s.style === 'flap') return partsFlap(s, o);
  const lay = gateLayout(s);
  const bed = gateBed(s);
  const dep = { kind: 'gate2', d: s.d, gap: s.pipeGap, pg: s.plateGap, depth: s.depth };
  const out = [
    part('Schieber-Unterteil', 2, { ...dep, mount: s.mount === 'clip' ? 'none' : s.mount, A: s.mount === 'plate' || s.mount === 'keyhole' ? lay.A : 0, ...(lay.keyTurned ? { orient: 'turned' } : {}), text: o.text !== false }, () => gateLower(s, o.text !== false)),
    part('Schieber-Oberteil', 1.5, { ...dep, at: bed.upper }, () => upperOnBed(gateUpper(s), bed.upper), { object: 'Schieber-Oberteil' }),
    part('Schieberplatte', 0.4, { kind: 'gate2Plate', d: s.d, gap: s.pipeGap, pg: s.plateGap, at: bed.plate }, () => gateSlider(lay.g).translate(bed.plate) as Shape3D, { object: 'Schieberplatte' }),
  ];
  if (s.mount === 'clip') out.push(part('Wandhalter', 0.3, { kind: 'gateClip', d: s.d, A: lay.A, at: bed.clip }, () => gateClip(s).translate(bed.clip) as Shape3D, { object: 'Wandhalter' }));
  return out;
}

/**
 * Schieber in der Bauart Klappe (flap.ts): Gehäuse steht wie eingebaut, Klappe, Welle mit Hebel und Clip liegen flach
 * daneben (je ein eigenes Objekt im 3MF), der Wandhalter davor. Schnitt in der Vorschau je Teil durch seine Mitte.
 */
function partsFlap(s: GateSpec, o: BuildOptions): Part[] {
  const f = flapLayout(s);
  const bed = flapBed(s);
  const text = o.text !== false;
  const dep = { kind: 'flap', d: s.d, gap: s.pipeGap, depth: s.depth };
  const n = (p: [number, number, number]): SectionCut => ({ p, n: [0, 1, 0] });
  const out = [
    part('Klappen-Gehäuse', 1.5, { ...dep, mount: s.mount === 'clip' ? 'none' : s.mount, A: s.mount === 'plate' || s.mount === 'keyhole' ? f.A : 0, ...(f.keyTurned ? { orient: 'turned' } : {}), text }, () => flapHousing(s, text)),
    part('Klappe', 0.3, { kind: 'flapDisc', d: s.d, at: bed.keys.right }, () => bed.disc(flapDisc(s)), { object: 'Klappe', cut: n(bed.cuts.disc) }),
    part('Welle mit Hebel', 0.3, { kind: 'flapShaft', d: s.d, gap: s.pipeGap, at: bed.keys.right }, () => bed.shaft(flapShaft(s)), { object: 'Welle mit Hebel', cut: n(bed.cuts.shaft) }),
    part('Sicherungsclip', 0.1, { kind: 'flapClip', d: s.d, gap: s.pipeGap, at: bed.keys.right }, () => bed.clip(flapClip(s)), { object: 'Sicherungsclip', cut: n(bed.cuts.clip) }),
  ];
  if (s.mount === 'clip') out.push(part('Wandhalter', 0.3, { kind: 'gateClip', d: s.d, A: gateLayout(s).A, at: bed.keys.wallY, flap: true }, () => bed.wall(gateClip(s)), { object: 'Wandhalter', cut: n(bed.cuts.wall) }));
  return out;
}

// ---------------------------------------------------------------- Drehring-Lösehilfe

/**
 * Halter nebeneinander (6 mm Abstand): links der für Kupplungen (Größe der Kupplung), rechts der für Stecker
 * (Größe des Steckers). Spalt und Materialstärke wie eingestellt.
 */
export function partsHelper(p: OsvacParams, o: BuildOptions = {}): Part[] {
  const s = { ...DEFAULT_HELPER, ...o.helper };
  if (!s.forF && !s.forM) s.forF = s.forM = true;
  const base = { generalMaterialWidth: p.generalMaterialWidth, maleFemaleGapSize: p.maleFemaleGapSize };
  const pF = deriveParams({ ...base, maleDiameterInner: p.femaleDiameterInner, femaleDiameterInner: p.femaleDiameterInner });
  const pM = deriveParams({ ...base, maleDiameterInner: p.maleDiameterInner, femaleDiameterInner: p.maleDiameterInner });
  const both = s.forF && s.forM;
  const xF = both ? -(helperSide(pF) / 2 + 3) : 0, xM = both ? helperSide(pM) / 2 + 3 : 0;
  const text = o.text !== false;
  const out: Part[] = [];
  if (s.forF) out.push(part('Lösehilfe für Kupplung', 1.5, { kind: 'helperF', d: p.femaleDiameterInner, ...base, text, lang: text ? getLang() : undefined, x: xF }, () => helperForFemale(pF, text).translate([xF, 0, 0]) as Shape3D, { src: SRC_HELPER }));
  if (s.forM) out.push(part('Lösehilfe für Stecker', 1.5, { kind: 'helperM', d: p.maleDiameterInner, ...base, text, lang: text ? getLang() : undefined, x: xM }, () => helperForMale(pM, text).translate([xM, 0, 0]) as Shape3D, { src: SRC_HELPER, ...(both ? { object: 'Lösehilfe für Stecker' } : {}) }));
  return out;
}

/** Quader zwischen x0…x1, y0…y1, z0…z1 */
const makeBoxZ = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => makeBox([x0, Math.min(y0, y1), z0], [x1, Math.max(y0, y1), z1]) as unknown as Shape3D;

// ---------------------------------------------------------------- Verschlusskappe

/** breiteste Stelle einer Verschlusskappe (Radius): Stopfen mit Bajonettnasen bzw. Kappe mit Rändelung */
export const capWidest = (pq: OsvacParams, t: 'F' | 'M', d: number) => (t === 'F' ? pq.maleDiameterOuter / 2 + 2.5 : d / 2 + pq.generalMaterialWidth + 2);

/**
 * Flache Öse auf dem Druckbett, so dick wie der Kappenboden: Steg vom Boden (Achse bei x/y) in Richtung `ang` (Grad,
 * 0 = +x), Ring mit Loch außerhalb der breitesten Stelle `rWide`.
 */
function capEyeShape(x: number, y: number, ang: number, rWide: number, floorR: number): Shape3D {
  const e = CAP_EYE, rr = e.hole / 2 + e.ring;
  const yc = -(rWide + e.gap + e.hole / 2);
  // erst entlang −y bauen, dann um die Achse in die gewünschte Richtung drehen
  const ring = cylZ(rr, 0, PLATE.wall, 0, yc).fuse(makeBoxZ(-rr, rr, yc, -floorR + 1, 0, PLATE.wall)) as Shape3D;
  const eye = ring.cut(cylZ(e.hole / 2, -1, PLATE.wall + 1, 0, yc)).cut(cylZ(floorR - 0.5, -1, PLATE.wall + 1, 0, 0)) as Shape3D;
  return eye.rotate(ang + 90, [0, 0, 0], [0, 0, 1]).translate([x, y, 0]) as Shape3D;
}
const capEyePart = (x: number, y: number, ang: number, rWide: number, floorR: number, d: number, t: 'F' | 'M', extra: Partial<Part>): Part =>
  part('Öse', 0.1, { kind: 'capEye', d, t, rWide, floorR, x, y, ang }, () => capEyeShape(x, y, ang, rWide, floorR), extra);

/**
 * Verschlusskappe wie bei der Magnetplatte, nur einzeln: Stopfen = Stecker (Spitze oben) mit Übergang und Boden, Kappe =
 * Kupplung mit Übergang und Boden; beide stehen mit dem Boden auf dem Bett, ohne Druckhilfe. Wahlweise eine flache Öse am
 * Boden (Richtung −y) für ein Band. Stopfen links, Kappe rechts, je ein Objekt im 3MF.
 */
export function capLayout(p: OsvacParams, s: CapSpec) {
  const W = p.generalMaterialWidth;
  const one = (t: 'F' | 'M') => {
    const d = t === 'F' ? p.femaleDiameterInner : p.maleDiameterInner;
    const pq = portParams(p, d);
    // breiteste Stelle: Stecker mit Nasen bzw. Kupplung mit Rändelung
    const r = capWidest(pq, t, d);
    const h = (t === 'F' ? pq.maleHeight : pq.femaleHeight) + OSVAC_TRANSITION + PLATE.wall;
    return { t, d, pq, r, h, floorR: d / 2 + PLATE.wall };
  };
  const list = [...(s.forF ? [one('F')] : []), ...(s.forM ? [one('M')] : [])];
  const xs = list.length === 2 ? [-(list[0].r + 4), list[1].r + 4] : [0];
  return { list, xs };
}

export function partsCap(p: OsvacParams, o: BuildOptions = {}): Part[] {
  const s = { ...DEFAULT_CAP, ...o.cap };
  if (!s.forF && !s.forM) s.forF = s.forM = true;
  const W = p.generalMaterialWidth;
  const lay = capLayout(p, s);
  const noSupport: BuildOptions = { text: o.text, knurl: o.knurl, supports: false };
  const pipeFor = (d: number): PipeSpec => ({ d1Inner: d, d2Inner: d, length: 0, wall: PLATE.wall, transition: OSVAC_TRANSITION, screwHoles: false });
  const out: Part[] = [];
  lay.list.forEach((c, i) => {
    const x = lay.xs[i], pq = c.pq, d = c.d;
    const name = c.t === 'F' ? 'Stopfen' : 'Kappe';
    const v: [number, number, number] = [x, 0, c.h];
    const obj = { object: name, cut: { p: [x, 0, 0] as V3, n: [0, 1, 0] as V3 } };
    const mv = (r: Part): Part => ({ ...r, name: `${r.name} ${name}`, key: JSON.stringify([JSON.parse(r.key), 'cap', v]), make: () => r.make().translate(v) as Shape3D, ...obj, ...(r.seal ? { seal: { ...r.seal, cap: true } } : {}) });
    const floor = part('Kappenboden', 0.1, { kind: 'magnetCap', d, W, t: c.t }, () => capFloor(c.floorR, -c.h));
    const body =
      c.t === 'F'
        ? [part('Male', 9, { ...dM(pq, noSupport), rot: 'flip' }, () => flippedMale(pq, noSupport), mP(pq)), part('Übergang', 0.1, { kind: 'magnetM', ...dAll(pq) }, () => pipeTransition(pq.maleDiameterInner / 2, pq.maleDiameterOuter / 2, pipeFor(d)).translate([0, 0, -pq.maleHeight])), floor]
        : [...female(pq, noSupport), part('Übergang', 0.1, { kind: 'magnetF', ...dAll(pq) }, () => pipeTransition(d / 2, d / 2 + W, pipeFor(d)).translate([0, 0, -pq.femaleHeight])), floor];
    out.push(...body.map(mv));
    if (s.eye) out.push(capEyePart(x, 0, -90, c.r, c.floorR, d, c.t, obj));
  });
  return out;
}

// ---------------------------------------------------------------- Nebenluft-Regler

/**
 * Nebenluft-Regler, kompakt: oben Kupplung oder Stecker, darunter das Rohr mit drei Fenstern und Drehring, unten wie
 * beim Schlauchadapter Drehring für den Schlauch und Schlauchteil mit Gewinde. Rohr innen wie der
 * Schlauch, außen wie der Schlauchteil. Oberkante bei z = 0, gedruckt mit dem Schlauchteil unten.
 */
export function partsBleed(p0: OsvacParams, o: BuildOptions = {}): Part[] {
  const p = withPitch(p0, o.hosePitch);
  const s = { ...DEFAULT_BLEED, ...o.bleed };
  const lay = bleedLayout(p, s.top, s.gap);
  const { rH, rO, D, L, zT, zB, hC } = lay;
  const t = (sh: Shape3D, z: number) => sh.translate([0, 0, z]);
  const dB = { ...dH(p), gap: s.gap, top: s.top, kind: 'bleedH' };
  const hd = hand(o);
  const out: Part[] = [];
  if (s.top === 'female') {
    out.push(...female(p, o));
    out.push(part('Übergang', 0.1, { ...dAll(p, o), kind: 'FH' }, () => t(transitionConeFH(p).shape, -p.femaleHeight)));
  } else {
    const rMi = p.maleDiameterInner / 2, rMo = p.maleDiameterOuter / 2;
    out.push(part('Male', 9, { ...dM(p, o), rot: 'flip' }, () => flippedMale(p, o), mP(p)));
    out.push(part('Übergang', 0.1, { ...dAll(p, o), kind: 'MBleed' }, () => revolveProfile([rMi, -p.maleHeight], [L_(rMo, -p.maleHeight), L_(rO, zT), L_(rH, zT)])));
  }
  void hC;
  // darunter wie beim Schlauchadapter FxxHyy: Drehring (außen fest am Rohr, innen fest am Schlauchteil), Schlauchteil
  const zO = zB, zH = zO - swivelHoseBelow(o);
  out.push(
    part('Nebenluft · Rohr', 1, { ...dB, L, z: zB }, () => t(bleedBody(D, L), zB)),
    part('Nebenluft · Drehring', 1, { ...dB, z: zB }, () => t(bleedRing(D), zB)),
    ...swivelParts(p, o, zO, false),
    part('Schlauchteil', 0.5, { ...dHK(p), ...dP(p), z: zH, variant: 'plain' }, () => t(hoseBody(p, 'plain'), zH)),
    ...knurlPart('Rändelung Schlauchteil', o, { ...dHK(p), ...dP(p), z: zH, variant: 'plain' }, () => hoseKnurl(p, 'plain').translate([0, 0, zH]), hoseKnurlOverlap(p, 'plain'), SRC_H),
    part('Textfeld Schlauchteil', 7, { ...dHK(p), ...dP(p), text: o.text, z: zH, variant: 'plain' }, () => hoseFields(p, 'plain', o).translate([0, 0, zH]), { volumeOffset: hoseFieldsOverlap(p, 'plain'), src: SRC_H }),
    ...hoseEnd(p, o, zH),
  );
  return out;
}

// ---------------------------------------------------------------- Magnet-Schnellkupplung Ø100

/** Parameter für einen Anschluss auf der Magnetplatte: Kupplung, Stecker und Schlauch mit Durchmesser d */
function portParams(p: OsvacParams, d: number): OsvacParams {
  return deriveParams({
    maleDiameterInner: d, femaleDiameterInner: d, hoseDiameterInner: d,
    generalMaterialWidth: p.generalMaterialWidth, maleFemaleGapSize: p.maleFemaleGapSize,
    slipRingGapSize: p.slipRingGapSize, supportStructureGapSize: p.supportStructureGapSize,
  });
}

/**
 * Außenradius eines Anschlusses auf der Magnetplatte mit Gegenstück (gemessen): Kupplung d/2 + W + 1,5 (Rändelung und
 * Textfeld), Stecker ebenso (die aufgesteckte Kupplung ist das Breiteste), Schlauch d/2 + W + 0,5 (Rändelung am Becher).
 */
export function portEnvelope(W: number, t: 'F' | 'M' | 'H', d: number): number {
  return d / 2 + W + (t === 'H' ? 0.5 : 1.5);
}

/** Anschlüsse der Magnetplatte und ihre Lage (x), mit Prüfung, ob sie mit genug Abstand auf den Flansch passen */
export function magnetPortLayout(W: number, s: MagnetSpec, osvac: boolean) {
  const list: { t: 'F' | 'M' | 'H'; d: number; cap: boolean; eye?: boolean; hand: 'left' | 'right' }[] = osvac
    ? s.ports.map((q) => ({ ...q, hand: 'left' as const }))
    : s.hoses.map((h) => ({ t: 'H' as const, d: h.d, cap: false, hand: h.hand }));
  const env = list.map((q) => portEnvelope(W, q.t, q.d));
  const gap = !osvac ? PLATE.gapHose : list.every((q) => q.t === 'M') ? PLATE.gapMale : PLATE.gapBayonet;
  return { list, env, gap, ...portLayout(env, gap) };
}

/**
 * Maße der Magnetplatte für die Oberfläche (ohne zu bauen): Lage, passt es, Höhe über alles, Druckpause (Oberkante der
 * Magnettaschen über dem Druckbett).
 */
export function magnetPlateInfo(p: OsvacParams, s: MagnetSpec, osvac: boolean) {
  const W = p.generalMaterialWidth;
  const L = magnetPortLayout(W, s, osvac);
  const lay = magnetLayout(s);
  const pp: PlatePort[] = L.list.map((q, i) => ({ x: L.xs[i], rIn: q.d / 2, rOut: q.d / 2 + (q.t === 'H' ? W : PLATE.wall) }));
  const zTop = plateTubeTop(lay, pp);
  const g = Math.min(p.slipRingGapSize, SWIVEL_PRINT.gapMax);
  const prof = swivelPrintProfile(W, false, g);
  const lowBot = Math.min(...prof.bottom.map(([, z]) => z));
  const stack = (t: 'F' | 'M' | 'H', d: number) => {
    const q = portParams(p, d);
    return t === 'F' ? q.femaleHeight + OSVAC_TRANSITION : t === 'M' ? q.maleHeight + OSVAC_TRANSITION : -0.5 - lowBot + HOSE_CUP;
  };
  const height = Math.round((zTop + Math.max(...L.list.map((q) => stack(q.t, q.d)))) * 10) / 10;
  return { ...L, zTop, height, pause: Math.round((MAG.cover + lay.pH) * 100) / 100 };
}

/** Höhe des Bechers (Schlauchteil ohne Knickschutz, umgedreht) */
const HOSE_CUP = 27;

/** Kegel der 55°-Schulter am Schlauchkopf (wie hoseBody) */
const HEAD_CONE = 5.257 / 3.681;

/**
 * Magnet-Schnellkupplung Ø100: Maschinenadapter und/oder das Teil für den Schlauch bzw. für osVAC neo. Mit beiden
 * Teilen liegen sie diagonal nebeneinander, das zweite als eigenes Objekt im 3MF.
 * - Schlauch Ø100 (wie bisher): Schlauchkupplung mit Außengewinde, Kontaktfläche oben gedruckt.
 * - kleinere Schläuche (1 oder 2): flache Magnetplatte (Kontaktfläche unten), darauf je Schlauch ein Drehring
 *   (druckoptimiert) und ein Becher mit dem Innengewinde von osVAC neo (umgedreht: Öffnung oben). Platte und unterer
 *   Ring stehen, oberer Ring und Becher drehen.
 * - osVAC neo (1 oder 2): Magnetplatte mit Kupplung(en) oder Stecker(n) fest darauf, wahlweise mit Verschlusskappe.
 */
export function partsMagnet(p: OsvacParams, o: BuildOptions = {}): Part[] {
  const s = { ...DEFAULT_MAGNET, ...o.magnet };
  if (!s.adapter && !s.coupling) s.adapter = s.coupling = true;
  const osvac = !!o.magnetOsvac;
  const plate = osvac || s.hoseMode === 'small';
  const bed = magnetBed(s);
  const both = s.adapter && s.coupling;
  const place = (sh: Shape3D, at: [number, number, number], rot: number) => (rot ? sh.rotate(rot, [0, 0, 0], [0, 0, 1]) : sh).translate(at) as Shape3D;
  const dM = { kind: 'magnet', mag: s.magnet };
  const dC = { ...dM, hose: s.hose, fit: s.fitGap };
  const dT = { ...dM, hose: s.hose, pitch: s.pitch, hand: s.hand };
  const obj = both ? { object: plate ? (osvac ? 'Anschlussplatte' : 'Schlauchplatte') : 'Schlauchkupplung' } : {};
  const out: Part[] = [];
  // Schnitt in der Vorschau je Teil durch seine eigene Achse (die Teile liegen diagonal nebeneinander)
  const cutA: SectionCut = { p: bed.adapter, n: [0, 1, 0] };
  const cutC: SectionCut = { p: bed.coupling, n: [0, 1, 0] };
  if (s.adapter)
    out.push(part('Maschinenadapter', 2, { ...dM, stutzen: s.stutzen, depth: s.depth, gap: s.pipeGap, at: bed.adapter }, () => place(magnetAdapter(s), bed.adapter, 0), { cut: cutA }));
  if (s.coupling && !plate)
    out.push(
      part('Schlauchkupplung', 1.5, { ...dC, at: bed.coupling, rot: bed.rot }, () => place(magnetCoupling(s), bed.coupling, bed.rot), { ...obj, cut: cutC }),
      part('Gewinde', 1.5, { ...dT, at: bed.coupling, rot: bed.rot }, () => place(magnetThread(s), bed.coupling, bed.rot), { ...obj, volumeOffset: magnetThreadOverlap(s), cut: cutC }),
    );
  if (s.coupling && plate) out.push(...platePartsAll(p, s, osvac, bed, obj, o));
  return out;
}

/** Magnetplatte mit Anschlüssen (und Verschlusskappen) an ihrer Stelle auf dem Druckbett */
function platePartsAll(p: OsvacParams, s: MagnetSpec, osvac: boolean, bed: ReturnType<typeof magnetBed>, obj: PartExtra, o: BuildOptions): Part[] {
  const W = p.generalMaterialWidth;
  const L = magnetPortLayout(W, s, osvac);
  if (!L.fits)
    throw new UserError(
      L.list.length > 1
        ? tr(
            `Die beiden Anschlüsse passen mit genug Abstand nicht nebeneinander auf die Platte (${Math.round(L.width)} mm breit, höchstens ${2 * MAG.flangeR} mm). Bitte einen kleineren Durchmesser wählen.`,
            `The two connections don't fit side by side on the plate with enough spacing (${Math.round(L.width)} mm wide, at most ${2 * MAG.flangeR} mm). Please choose a smaller diameter.`,
          )
        : tr('Der Anschluss ist zu groß für die Platte. Bitte einen kleineren Durchmesser wählen.', 'The connection is too large for the plate. Please choose a smaller diameter.'),
    );
  const lay = magnetLayout(s);
  const pp: PlatePort[] = L.list.map((q, i) => ({ x: L.xs[i], rIn: q.d / 2, rOut: q.d / 2 + (q.t === 'H' ? W : PLATE.wall) }));
  const zTop = plateTubeTop(lay, pp);
  const dP = { kind: 'magnetPlate', mag: s.magnet, fit: s.fitGap, ports: pp, zTop };
  // alles in Plattenkoordinaten bauen, dann wie die Kupplung auf das Druckbett (Lage und Drehung) setzen
  const at = bed.coupling, rot = bed.rot;
  const onBed = (sh: Shape3D) => (rot ? sh.rotate(rot, [0, 0, 0], [0, 0, 1]) : sh).translate(at) as Shape3D;
  const bedKey = { at, rot };
  // Schnitt: eine Ebene durch die Plattenmitte und die Achsen aller Anschlüsse (sie liegen in Plattenkoordinaten auf y = 0)
  const a = (rot * Math.PI) / 180;
  const cut: SectionCut = { p: at, n: [-Math.sin(a), Math.cos(a), 0] };
  const moved = (q: Part, v: [number, number, number], tag: string): Part => ({
    ...q, name: tag ? `${q.name} ${tag}` : q.name, key: JSON.stringify([JSON.parse(q.key), v, bedKey]), make: () => onBed(q.make().translate(v) as Shape3D), ...obj, cut,
  });
  const out: Part[] = [part(osvac ? 'Anschlussplatte' : 'Schlauchplatte', 2, { ...dP, ...bedKey }, () => onBed(magnetPlate(s, pp, zTop)), { ...obj, cut })];
  const pipeFor = (d: number): PipeSpec => ({ d1Inner: d, d2Inner: d, length: 0, wall: PLATE.wall, transition: OSVAC_TRANSITION, screwHoles: false });
  const noSupport: BuildOptions = { text: o.text, knurl: o.knurl, supports: false };
  L.list.forEach((q, i) => {
    const tag = L.list.length > 1 ? String(i + 1) : '';
    const x = L.xs[i];
    const pq = portParams(p, q.d);
    const o2 = { ...noSupport };
    if (q.t === 'F') {
      const v: [number, number, number] = [x, 0, zTop + pq.femaleHeight + OSVAC_TRANSITION];
      for (const r of [...female(pq, o2), part('Übergang', 0.1, { kind: 'magnetF', ...dAll(pq) }, () => pipeTransition(q.d / 2, q.d / 2 + W, pipeFor(q.d)).translate([0, 0, -pq.femaleHeight]))])
        out.push(moved(r, v, tag));
    } else if (q.t === 'M') {
      const v: [number, number, number] = [x, 0, zTop + pq.maleHeight + OSVAC_TRANSITION];
      for (const r of [part('Male', 9, { ...dM(pq, o2), rot: 'flip' }, () => flippedMale(pq, o2), mP(pq)), part('Übergang', 0.1, { kind: 'magnetM', ...dAll(pq) }, () => pipeTransition(pq.maleDiameterInner / 2, pq.maleDiameterOuter / 2, pipeFor(q.d)).translate([0, 0, -pq.maleHeight]))])
        out.push(moved(r, v, tag));
    } else out.push(...hosePortParts(pq, q.hand, zTop, { text: o.text, knurl: o.knurl }).map((r) => moved(r, [x, 0, 0], tag)));
  });
  // Verschlusskappen neben der Platte: Stopfen (geschlossener Stecker) für eine Kupplung, Kappe (geschlossene Kupplung) für einen Stecker
  const caps = L.list.map((q, i) => ({ q, i })).filter(({ q }) => q.cap && q.t !== 'H');
  // Lage der Kappen: mit Adapter in den freien Ecken der Diagonale, sonst rechts und links neben der Platte
  const lugOut = MAG.R + magnetLayout(s).lugR;
  const capAt = (k: number, r: number): [number, number, number] => {
    const D = lugOut + 4 + r;
    if (s.adapter) {
      const a = Math.abs(at[0]);
      const c = Math.max(r + 2, Math.sqrt(Math.max(0, (D * D - 2 * a * a) / 2)));
      return k === 0 ? [c, -c, 0] : [-c, c, 0];
    }
    return [k === 0 ? at[0] + D : at[0] - D, at[1], 0];
  };
  caps.forEach(({ q, i }, k) => {
    const pq = portParams(p, q.d);
    const rCap = q.d / 2 + W + 1.5;
    const capObj = { object: `Verschlusskappe ${caps.length > 1 ? i + 1 : ''}`.trim() };
    const c = capAt(k, rCap);
    const h = (q.t === 'F' ? pq.maleHeight : pq.femaleHeight) + OSVAC_TRANSITION;
    const v: [number, number, number] = [c[0], c[1], h + PLATE.wall];
    const mv = (r: Part): Part => ({ ...r, name: `${r.name} Kappe${caps.length > 1 ? ` ${i + 1}` : ''}`, key: JSON.stringify([JSON.parse(r.key), v]), make: () => r.make().translate(v) as Shape3D, ...capObj, cut: { p: c, n: [0, 1, 0] }, ...(r.seal ? { seal: { ...r.seal, cap: true } } : {}) });
    const floor = part('Kappenboden', 0.1, { kind: 'magnetCap', d: q.d, W, t: q.t }, () => capFloor(q.d / 2 + PLATE.wall, -h - PLATE.wall));
    // Öse nach außen, weg von Platte und Adapter
    const m0 = s.adapter ? [0, 0] : [at[0], at[1]];
    const eye = q.eye && q.t !== 'H' ? [capEyePart(c[0], c[1], (Math.atan2(c[1] - m0[1], c[0] - m0[0]) * 180) / Math.PI, capWidest(pq, q.t, q.d), q.d / 2 + PLATE.wall, q.d, q.t, { ...capObj, cut: { p: c, n: [0, 1, 0] } })] : [];
    if (q.t === 'F')
      out.push(...[part('Male', 9, { ...dM(pq, noSupport), rot: 'flip' }, () => flippedMale(pq, noSupport), mP(pq)), part('Übergang', 0.1, { kind: 'magnetM', ...dAll(pq) }, () => pipeTransition(pq.maleDiameterInner / 2, pq.maleDiameterOuter / 2, pipeFor(q.d)).translate([0, 0, -pq.maleHeight])), floor].map(mv), ...eye);
    else
      out.push(...[...female(pq, noSupport), part('Übergang', 0.1, { kind: 'magnetF', ...dAll(pq) }, () => pipeTransition(q.d / 2, q.d / 2 + W, pipeFor(q.d)).translate([0, 0, -pq.femaleHeight])), floor].map(mv), ...eye);
  });
  return out;
}

/**
 * Schlauch-Anschluss auf der Platte (Achse x = 0, Plattenkoordinaten): unten fest der untere Drehring mit dem Kopf des
 * Schlauchteils (sitzt auf dem Rohr der Platte, Oberkante zTop), darüber drehbar der obere Ring und ein Becher mit dem
 * Innengewinde von osVAC neo, umgedreht (Öffnung oben, ohne Knickschutz).
 */
function hosePortParts(pq: OsvacParams, hand: 'left' | 'right', zTop: number, o: BuildOptions): Part[] {
  const cg = hoseCupGrip(pq);
  const W = pq.generalMaterialWidth, rH = pq.hoseDiameterInner / 2, rO = rH + W;
  const g = Math.min(pq.slipRingGapSize, SWIVEL_PRINT.gapMax);
  const prof = swivelPrintProfile(W, false, g);
  const lowBot = Math.min(...prof.bottom.map(([, z]) => z)); // Unterkante des unteren Rings (am Schulterkegel außen)
  const zO = zTop - 0.5 - lowBot; // Oberkante des oberen Rings
  const zH = zO - prof.below; // Oberkante Schlauchkopf
  const k = { kind: 'magnetHose', ...dH(pq), zTop };
  const t = (sh: Shape3D, z: number) => sh.translate([0, 0, z]) as Shape3D;
  // Becher: Schlauchteil umgedreht (Kopf unten auf dem oberen Ring), Schulter außen aufgefüllt (sonst Überhang)
  const flip = (sh: Shape3D) => t(sh.rotate(180, [0, 0, 0], [1, 0, 0]) as Shape3D, zO);
  const zs = -(rO - rH - 1.743) / HEAD_CONE;
  const cup = () => flip(hoseBody(pq, 'plain').fuse(revolveProfile([rH + 1.743, 0], [L(rO, 0), L(rO, zs - 0.1), L(rO - 0.01, zs - 0.1)])) as Shape3D);
  return [
    part('Drehring unten', 0.1, { ...k, swivel: 'print' }, () => t(swivelPrintBottom(pq, false), zO)),
    part('Schlauchkopf', 0.3, k, () => t(hoseBody(pq, 'plain'), zH).intersect(revolveProfile([rH, zTop - 1], [L(rO + 0.01, zTop - 1), L(rO + 0.01, zH + 1), L(rH, zH + 1)])) as Shape3D),
    part('Drehring oben', 0.1, { ...k, swivel: 'print' }, () => t(swivelPrintTop(pq, false), zO), { probe: { t: 'S', d: pq.hoseDiameterInner, housed: false } }),
    part('Schlauchbecher', 0.5, k, cup),
    ...knurlPart('Rändelung Schlauchbecher', o, k, () => t(cg.knurl(), zO), cg.knurlOverlap),
    part('Textfeld Schlauchbecher', 7, { ...k, text: o.text }, () => t(cg.fields(o), zO), { volumeOffset: cg.fieldsOverlap }),
    part('Gewinde', 8, { ...k, hand }, () => flip(hoseThreadBody(pq, false, hand))),
  ];
}

// ---------------------------------------------------------------- Docks und Halter

/**
 * Halter für die Wand. Docks: Wandplatte auf dem Bett, darauf Kupplungen (für Stecker) bzw. Stecker mit der Spitze
 * oben (für Kupplungen), unten geschlossen; Größe, Spiel und Materialstärke wie eingestellt. Köcher und Haken: eigene
 * Formen (holder.ts), ohne Anschluss von osVAC neo.
 */
export function partsHolder(p: OsvacParams, o: BuildOptions = {}): Part[] {
  const s = { ...DEFAULT_HOLDER, ...o.holder };
  const W = p.generalMaterialWidth;
  if (s.type === 'quiver') {
    const q = quiverLayout(s);
    return [part('Düsenköcher', 2, { kind: 'quiver', d: s.quiverD, h: s.quiverH, n: s.count }, () => quiver(s), { cut: { p: [q.xs[0], 0, 0], n: [1, 0, 0] } })];
  }
  if (s.type === 'hook') {
    return [part('Schlauchhaken', 1, { kind: 'hook', od: s.hoseOD, c: s.coils, w: s.hookW }, () => hook(s), { cut: { p: [0, 0, s.hookW / 2], n: [0, 0, 1] } })];
  }
  if (s.type === 'clip') {
    // jeder Clip ein eigenes Objekt im 3MF (der Slicer kann sie einzeln verschieben oder weglassen)
    return clipPlaces(s).map(([x, y], i) => {
      const name = s.count > 1 ? `Kabelclip ${i + 1}` : 'Kabelclip';
      return part(name, 0.3, { kind: 'cableClip', od: s.hoseOD, cd: s.cableD, at: [x, y] }, () => cableClip(s).translate([x, y, 0]) as Shape3D, { object: name, cut: { p: [x, y, 0], n: [0, 1, 0] } });
    });
  }
  const fem = s.type === 'female';
  const d = fem ? p.femaleDiameterInner : p.maleDiameterInner;
  const env = portEnvelope(W, fem ? 'F' : 'M', d);
  const lay = dockLayout(s.count, env, s.space);
  const h = fem ? p.femaleHeight : p.maleHeight;
  const out: Part[] = [part('Wandplatte', 0.5, { kind: 'dockPlate', env, n: s.count, sp: s.space, z: -h }, () => dockPlate(s.count, env, -h, s.space))];
  lay.xs.forEach((x, i) => {
    const tag = s.count > 1 ? ` ${i + 1}` : '';
    const mv = (q: Part): Part => (x ? rewrap(q, () => q.make().translate([x, 0, 0]) as Shape3D, [], { name: `${q.name}${tag}`, key: JSON.stringify([JSON.parse(q.key), x]) }) : { ...q, name: `${q.name}${tag}` });
    const list = fem ? female(p, o) : [part('Male', 9, { ...dM(p, o), rot: 'flip' }, () => flippedMale(p, o), mP(p))];
    out.push(...list.map(mv));
  });
  return out;
}

// Kompatible Bau-Funktionen (alle Körper sofort)
export const buildFemale = (p: OsvacParams, o: BuildOptions = {}) => buildAll(partsFemale(p, o));
export const buildCap = (p: OsvacParams, o: BuildOptions = {}) => buildAll(partsCap(p, o));

// ---------------------------------------------------------------- Bohrstaubfänger

/** Maße des Bohrstaubfängers: Anschluss (Ø, Parameter, breiteste Stelle) und Fuß mit Hals (drill.ts) */
export function drillDims(p: OsvacParams, s0: Partial<DrillSpec> = {}) {
  const s = { ...DEFAULT_DRILL, ...s0 };
  const hole = Math.min(DRILL.holeMax, Math.max(DRILL.holeMin, s.hole));
  const d = s.port === 'female' ? p.femaleDiameterInner : p.maleDiameterInner;
  const pq = portParams(p, d);
  // breiteste Stelle des Anschlusses: Kupplung mit Rändelung bzw. Stecker mit Nasen
  const rWide = capWidest(pq, s.port === 'female' ? 'M' : 'F', d);
  // im Druck unten: Stecker steht auf seiner Druckhilfe (1 mm darunter), Kupplung mit der Öffnung auf dem Bett
  const z0 = s.port === 'male' ? 1 : 0;
  const zT = z0 + (s.port === 'female' ? pq.femaleHeight : pq.maleHeight) + OSVAC_TRANSITION;
  const lay = drillLayout(d, rWide, hole, zT, PLATE.wall);
  return { s: { ...s, hole }, d, pq, rWide, z0, lay };
}

/**
 * Bohrstaubfänger, gedruckt mit dem Anschluss unten (wie Ende A der Freiform auf dem Bett): Kupplung mit der Öffnung
 * nach unten bzw. Stecker mit der Spitze auf der Druckhilfe, darüber Übergang, schräger Hals und Fuß (drill.ts). Ein Objekt.
 */
export function partsDrill(p: OsvacParams, o: BuildOptions = {}): Part[] {
  const { s, d, pq, z0, lay } = drillDims(p, o.drill);
  const W = pq.generalMaterialWidth;
  const opt: BuildOptions = { text: o.text, knurl: o.knurl, supports: false };
  const pipeFor: PipeSpec = { d1Inner: d, d2Inner: d, length: 0, wall: PLATE.wall, transition: OSVAC_TRANSITION, screwHoles: false };
  const obj = { object: 'Bohrstaubfänger', cut: { p: [0, 0, 0] as V3, n: [0, 1, 0] as V3 } };
  // Anschluss wie bei der Verschlusskappe gebaut (Öffnung bzw. Spitze oben bei z = 0), dann umgedreht aufs Bett
  const flip = (r: Part): Part => ({ ...r, key: JSON.stringify([JSON.parse(r.key), 'drill', z0]), make: () => r.make().rotate(180, [0, 0, 0], [1, 0, 0]).translate([0, 0, z0]) as Shape3D, ...obj });
  const port =
    s.port === 'male'
      ? [
          part('Male', 9, { ...dM(pq, opt), rot: 'flip' }, () => flippedMale(pq, opt), mP(pq)),
          ...(o.supports !== false ? [part('Druckhilfe', 1, { ...dS(pq), rot: 'flip' }, () => maleSupport(pq).rotate(180, [0, 0, 0], [1, 0, 0]).rotate(180, [0, 0, 0], [0, 0, 1]).translate([0, 0, -pq.maleHeight]), { helper: true, src: SRC_M })] : []),
          part('Übergang', 0.1, { kind: 'magnetM', ...dAll(pq) }, () => pipeTransition(pq.maleDiameterInner / 2, pq.maleDiameterOuter / 2, pipeFor).translate([0, 0, -pq.maleHeight])),
        ]
      : [...female(pq, opt), part('Übergang', 0.1, { kind: 'magnetF', ...dAll(pq) }, () => pipeTransition(d / 2, d / 2 + W, pipeFor).translate([0, 0, -pq.femaleHeight]))];
  const foot = part('Fuß', 0.5, { kind: 'drillFoot', d, lay, v: 4 }, () => drillFoot(lay, d), obj);
  return [...port.map(flip), foot];
}

// ---------------------------------------------------------------- Saugrüssel

/** Maße des Saugrüssels; Durchgang = Innen-Ø des Anschlusses, alles auf die erlaubten Bereiche begrenzt */
export function trunkDims(p: OsvacParams, s0: Partial<TrunkSpec> = {}) {
  const s: TrunkSpec = { ...DEFAULT_TRUNK, ...s0 };
  for (const k of Object.keys(TRUNK_LIMITS) as (keyof typeof TRUNK_LIMITS)[]) if (k !== 'column' || s.column > 0) s[k] = Math.min(TRUNK_LIMITS[k][1], Math.max(TRUNK_LIMITS[k][0], s[k]));
  s.links = Math.round(s.links);
  const d = Math.min(TRUNK_D[1], Math.max(TRUNK_D[0], s.port === 'female' ? p.femaleDiameterInner : p.maleDiameterInner));
  const pq = portParams(p, d);
  const j = jointDims(d, s.grip);
  const rPort = d / 2 + pq.generalMaterialWidth;
  const hood = s.end === 'ring' || s.end === 'crescent' ? hoodDims(j, s.hole, s.end === 'crescent') : null;
  return { s, d, pq, j, rPort, hood, bed: trunkBed(s, j, rPort), length: s.links * j.pitch };
}

/**
 * Saugrüssel, alle Teile einzeln in Drucklage auf dem Bett (trunk.ts), je Teil ein Objekt: Anschluss (Kupplung oder Stecker
 * wie im Original, oben auf dem Napf), Schelle vorne und hinten, Endstück und die Glieder.
 */
export function partsTrunk(p: OsvacParams, o: BuildOptions = {}): Part[] {
  const { s, d, pq, j, rPort, bed } = trunkDims(p, o.trunk);
  const { zk } = socketDims(j, s.port, rPort, s.clamp);
  const opt: BuildOptions = { text: o.text, knurl: o.knurl, supports: false };
  const cut = (q: { x: number; y: number }, x = false) => ({ p: [q.x, q.y, 0] as V3, n: (x ? [1, 0, 0] : [0, 1, 0]) as V3 });
  const mv = (sh: Shape3D, q: { x: number; y: number }) => sh.translate([q.x, q.y, 0]) as Shape3D;
  const zTop = zk + (s.port === 'female' ? pq.femaleHeight : pq.maleHeight);
  const obj = { object: 'Rüssel-Anschluss', cut: cut(bed.at.socket) };
  // um 90° gedreht: die Gabel (bei 90°) liegt zwischen den beiden Textfeldern
  const up = (r: Part): Part => ({ ...r, key: JSON.stringify([JSON.parse(r.key), 'trunk', zTop]), make: () => r.make().rotate(90, [0, 0, 0], [0, 0, 1]).translate([0, 0, zTop]) as Shape3D, ...obj });
  const port = s.port === 'female' ? female(pq, opt) : [part('Male', 9, { ...dM(pq, opt), rot: 'flip' }, () => flippedMale(pq, opt), mP(pq))];
  const rTop = s.port === 'female' ? rPort : pq.maleDiameterOuter / 2;
  const out: Part[] = [...port.map(up), part('Rüssel-Anschluss', 0.5, { kind: 'trunkSocket', j, port: s.port, rPort, rTop, clamp: s.clamp }, () => trunkSocket(j, s.port, rPort, rTop, s.clamp), obj)];
  if (s.clamp && s.column > 0)
    for (const side of ['front', 'back'] as const) {
      const name = side === 'front' ? 'Schelle vorne' : 'Schelle hinten', at = bed.at[side];
      out.push(part(name, 0.5, { kind: 'trunkClamp', column: s.column, dist: side === 'front' ? s.dist : 0, at }, () => mv(trunkClamp(side, s.column, s.dist), at), { object: name, cut: cut(at, true) }));
    }
  const e = bed.at.end;
  const end: [string, object, () => Shape3D] =
    s.end === 'funnel' ? ['Trichter', { D: s.funnelD }, () => trunkFunnel(j, s.funnelD)]
    : s.end === 'flat' ? ['Flachdüse', { W: s.flatW }, () => trunkFlat(j, s.flatW)]
    : [s.end === 'ring' ? 'Ringhaube' : 'Sichelhaube', { hole: s.hole }, () => trunkHood(j, s.hole, s.end === 'crescent')];
  out.push(part(end[0], 1, { kind: 'trunkEnd', j, ...end[1], at: e }, () => mv(end[2](), e), { object: end[0], cut: cut(e, s.end === 'ring' || s.end === 'crescent') }));
  for (let i = 0; i < s.links; i++) {
    const at = bed.at[`link${i}`], name = `Glied ${i + 1}`;
    out.push(part(name, 0.1, { kind: 'trunkLink', j, at }, () => mv(trunkLink(j), at), { object: name, cut: cut(at), ...(i === 0 ? { probe: { t: 'R' as const, d, grip: s.grip } } : {}) }));
  }
  return out;
}

// ---------------------------------------------------------------- Kehrdüse

/** Boden-Kehrdüse mit Fußschieber (sweep.ts), je Teil ein Objekt; mit grid „only“ nur das Gitter zum Nachrüsten */
export function partsSweep(_p: OsvacParams, o: BuildOptions = {}): Part[] {
  const l = sweepLayout(o.sweep), bed = sweepBed(l), { width, pipeGap, grid } = l.s;
  const cut = (x: number, y: number, n: V3 = [0, 1, 0]) => ({ p: [x, y, 0] as V3, n });
  const comb = part('Kehrdüse-Gitter', 0.3, { kind: 'sweepGrid', width, at: bed.grid }, () => bed.gridFlat(sweepGrid(l)), { object: 'Kehrdüse-Gitter', cut: cut(0, 0, [1, 0, 0]) });
  if (grid === 'only') return [comb];
  return [
    part('Kehrdüse', 3, { kind: 'sweepBody', width, gap: pipeGap }, () => bed.body(sweepBody(l)), { object: 'Kehrdüse', cut: cut(0, 0, [1, 0, 0]) }),
    part('Kehrdüse-Rohrmuffe', 2, { kind: 'sweepSocket', gap: pipeGap, at: bed.socket }, () => sweepSocket(l).translate(bed.socket) as Shape3D, { object: 'Kehrdüse-Rohrmuffe', cut: cut(bed.socket[0], bed.socket[1]) }),
    part('Kehrdüse-Schieberplatte', 1, { kind: 'sweepPlate', gap: pipeGap, at: bed.plate }, () => sweepPlate(l).translate(bed.plate) as Shape3D, { object: 'Kehrdüse-Schieberplatte', cut: cut(bed.plate[0], bed.plate[1]) }),
    ...(grid === 'with' ? [comb] : []),
  ];
}

export const buildSweep = (p: OsvacParams, o: BuildOptions = {}) => buildAll(partsSweep(p, o));
export const buildTrunk = (p: OsvacParams, o: BuildOptions = {}) => buildAll(partsTrunk(p, o));
export const buildDrill = (p: OsvacParams, o: BuildOptions = {}) => buildAll(partsDrill(p, o));
export const buildMale = (p: OsvacParams, o: BuildOptions = {}) => buildAll(partsMale(p, o));
export const buildMxxFyy = (p: OsvacParams, o: BuildOptions = {}) => buildAll(partsMxxFyy(p, o));
export const buildMachineF = (p: OsvacParams, o: BuildOptions = {}) => buildAll(partsMachineF(p, o));
export const buildMachineM = (p: OsvacParams, o: BuildOptions = {}) => buildAll(partsMachineM(p, o));
export const buildHose = (p: OsvacParams, o: BuildOptions = {}) => buildAll(partsHose(p, o));
export const buildFxxHyy = (p: OsvacParams, o: BuildOptions = {}) => buildAll(partsFxxHyy(p, o));
export const buildMxxHyy = (p: OsvacParams, o: BuildOptions = {}) => buildAll(partsMxxHyy(p, o));
export const buildLink = (p: OsvacParams, o: BuildOptions = {}) => buildAll(partsLink(p, o));
export const buildFree = (p: OsvacParams, o: BuildOptions = {}) => buildAll(partsFree(p, o));
export const buildGate = (p: OsvacParams, o: BuildOptions = {}) => buildAll(partsGate(p, o));
export const buildHelper = (p: OsvacParams, o: BuildOptions = {}) => buildAll(partsHelper(p, o));
export const buildBleed = (p: OsvacParams, o: BuildOptions = {}) => buildAll(partsBleed(p, o));
export const buildMagnet = (p: OsvacParams, o: BuildOptions = {}) => buildAll(partsMagnet(p, o));
export const buildHolder = (p: OsvacParams, o: BuildOptions = {}) => buildAll(partsHolder(p, o));

/**
 * Lippendichtungen aus TPU (eigene Datei, nicht im Adapter): je Kupplung ein Ring, nebeneinander in x, jeder ein eigenes
 * Objekt im 3MF. Ohne Angabe ein Ring für die Kupplung der Eingaben.
 */
export function partsSealRing(p: OsvacParams, o: BuildOptions = {}): Part[] {
  const spec = o.sealRing ?? { squeeze: SEAL_RING.squeeze, rings: [{ d: p.femaleDiameterInner }] };
  let x = 0;
  return spec.rings.map((q, i) => {
    const pq = withDiameter(p, 'female', q.d);
    const r = sealRing(sealGroove(pq), spec.squeeze);
    if (i > 0) x += r.outer / 2;
    const at = x;
    x += r.outer / 2 + 6;
    const name = `Lippendichtung F${q.d.toLocaleString('de-DE')}${q.cap ? ' Kappe' : ''}`;
    return part(name, 0.3, { kind: 'sealRing', d: q.d, g: p.maleFemaleGapSize, s: spec.squeeze, x: at }, () => sealRingSolid(r).translate([at, 0, 0]) as Shape3D, { object: name, cut: { p: [at, 0, 0], n: [0, 1, 0] } });
  });
}

/**
 * Probestücke zum Einstellen der Passung (eigene Datei, nicht im Adapter): nebeneinander in x, jedes ein eigenes Objekt
 * im 3MF. Spiel, Materialstärke und Drehring-Spiel wie eingestellt, Größe je Stück.
 */
export function partsProbe(p: OsvacParams, o: BuildOptions = {}): Part[] {
  const items: ProbeRef[] = o.probe?.items ?? [{ t: 'F', d: p.femaleDiameterInner }, { t: 'M', d: p.femaleDiameterInner }];
  const out: Part[] = [];
  // lang: die Stücke tragen Schrift in der Sprache der Oberfläche („Spiel 0,2“ bzw. „Clearance 0.2“)
  const base = { g: p.maleFemaleGapSize, W: p.generalMaterialWidth, lang: getLang() };
  let x = 0;
  items.forEach((r, i) => {
    const pq = r.t === 'P' || r.t === 'D' || r.t === 'R' ? p : r.t === 'S' ? deriveParams({ ...inputOf(p), hoseDiameterInner: r.d }) : withDiameter(p, r.t === 'F' ? 'female' : 'male', r.d);
    const rad = probeRadius(pq, r);
    if (i > 0) x += rad;
    const at = x;
    x += rad + 6;
    const name = `Probestück ${probeCode(r)}`;
    const ex = (extra: PartExtra = {}): PartExtra => ({ object: name, cut: { p: [at, 0, 0], n: [0, 1, 0] }, ...extra });
    const mv = (sh: Shape3D) => sh.translate([at, 0, 0]) as Shape3D;
    if (r.t === 'F') out.push(part(name, 4, { kind: 'probeF', d: r.d, ...base, x: at }, () => mv(femaleProbe(pq)), ex()));
    else if (r.t === 'M') out.push(part(name, 4, { kind: 'probeM', d: r.d, ...base, x: at }, () => mv(maleProbe(pq)), ex()));
    else if (r.t === 'S') {
      const k = { kind: 'probeS', ...dH(pq), housed: r.housed, x: at, lang: getLang(), ...(r.orig ? { orig: true } : {}) };
      out.push(
        part(`${name} oben`, 0.3, k, () => mv(swivelProbe(pq, r.housed, r.orig).top), ex()),
        part(`${name} unten`, 1, k, () => mv(swivelProbe(pq, r.housed, r.orig).bottom), ex()),
      );
    } else if (r.t === 'R') {
      // zwei Glieder des Saugrüssels nebeneinander: nach dem Druck zusammendrücken
      const j = jointDims(r.d, r.grip);
      [-1, 1].forEach((k, n) => {
        const xl = at + k * (j.ro + 3);
        out.push(part(`${name} Glied ${n + 1}`, 0.1, { kind: 'probeR', j, d: r.d, x: xl, label: 1 }, () => linkProbe(r.d, r.grip).translate([xl, 0, 0]) as Shape3D, { object: `${name} Glied ${n + 1}`, cut: { p: [xl, 0, 0], n: [0, 1, 0] } }));
      });
    } else if (r.t === 'D') {
      // Geräteanschluss der Freiform ohne Formstücke: Anfang (Seite zum Adapter) auf dem Bett, Achse senkrecht
      const plan = planFree(r.free);
      for (const b of plan.bodies.filter((q) => q.device?.end === r.end)) {
        const { o: O, t: T, u: U, v: V } = b.device!.frame;
        // Welt → Rahmen: Zeilen von R sind u, v, t
        const R: [V3, V3, V3] = [U, V, T];
        const tr: V3 = [0, 1, 2].map((k) => -(R[k][0] * O[0] + R[k][1] * O[1] + R[k][2] * O[2])) as V3;
        out.push(part(`${name} · ${b.name.replace(/^Geräteanschluss · /, '')}`, b.cost, { kind: 'probeD', dep: b.dep, x: at }, () => mv(placeShape(b.make(), { R, tr })), ex()));
      }
    } else {
      // wie im Adapter: offenes Ende (gerundet) unten; Unterkante auf z = 0
      const s = { ...r.pipe, screwHoles: false };
      const up = (sh: Shape3D) => mv(sh.translate([0, 0, -pipeCone(s, { text: false }).boundingBox.bounds[0][2]]) as Shape3D);
      out.push(part(name, 6, { kind: 'probeP', pipe: s, text: o.text, x: at }, () => up(pipeCone(s, o)), ex()));
      if (s.ribs && s.length >= 8) out.push(part(`${name} Klemmrippen`, 0.5, { kind: 'probePRibs', pipe: s, text: o.text, x: at }, () => up(pipeRibs(s, o)), ex()));
    }
  });
  return out;
}

/** Eingaben aus den abgeleiteten Parametern (für eine andere Größe) */
function inputOf(p: OsvacParams): OsvacInput {
  return {
    maleDiameterInner: p.maleDiameterInner,
    femaleDiameterInner: p.femaleDiameterInner,
    hoseDiameterInner: p.hoseDiameterInner,
    generalMaterialWidth: p.generalMaterialWidth,
    maleFemaleGapSize: p.maleFemaleGapSize,
    slipRingGapSize: p.slipRingGapSize,
    supportStructureGapSize: p.supportStructureGapSize,
  };
}
