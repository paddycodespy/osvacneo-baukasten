/**
 * Druckbarkeit der Saugdüsen, des Nebenluft-Reglers, der Freiform-Vorlagen, Stutzen, Schieber und Lösehilfe: Netze wie beim Export
 * (zusammengeführte Ecken) in Schichten schneiden (tools/druck/islands.py, braucht python3 mit trimesh und shapely).
 * Geprüft wird, ob die App recht hat: sagt sie „ohne Stützen“ (Überhang ≤ 40 mm²), darf nichts frei in der Luft
 * beginnen; erlaubt ist nur die unterste Schicht des mitgedruckten Drehrings. Offene Netzkanten sind immer ein Fehler.
 */
import opencascade from 'replicad-opencascadejs';
import { setOC, measureVolume, type Shape3D } from 'replicad';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { deriveParams } from '../src/lib/osvac/params';
import { initFont } from '../src/lib/osvac/text';
import { partsFree } from '../src/lib/osvac/assemblies';
import { TEMPLATES, newBlock, planFree, tiltedEnds, bleedMinLen, DEFAULT_DEVICE, sec, type FreeSpec } from '../src/lib/osvac/freeform';
import { DEFAULT_NOZZLE, NOZZLE_KINDS, nozzleLayout, nozzleToFree, type NozzleSpec } from '../src/lib/osvac/nozzle';
import { bleedTransition } from '../src/lib/osvac/bleed';
import { prepare as prepareContour, bbox as contourBox, clipperReady } from '../src/lib/osvac/contour';
import { weld, meshTolerance } from '../src/lib/worker/threemf';
import { overhangArea, COUNTED, COUNTED_MACHINE, COUNTED_GATE, COUNTED_TRUNK, COUNTED_SWEEP } from '../src/lib/overhang';
import { kindById } from '../src/lib/osvac/catalog';
import { DEFAULT_PIPE, type PipeSpec } from '../src/lib/osvac/machine';
import { DEFAULT_GATE, type GateSpec } from '../src/lib/osvac/gate';
import { DEFAULT_MAGNET, type MagnetSpec } from '../src/lib/osvac/magnet';
import { DEFAULT_HOLDER } from '../src/lib/osvac/holder';
import { DEFAULT_TRUNK } from '../src/lib/osvac/trunk';
import { DEFAULT_SWEEP } from '../src/lib/osvac/sweep';
import { DEFAULT_LINK } from '../src/lib/osvac/link';

const root = path.resolve(import.meta.dirname, '..');
setOC(await opencascade({ locateFile: (f: string) => path.join(root, 'node_modules/replicad-opencascadejs/dist/', f) }));
await clipperReady; // Clipper (Kontur-Versatz) wird nachgeladen
await initFont(fs.readFileSync(path.join(root, 'public/fonts/LiberationSans-Regular.ttf')).buffer as ArrayBuffer);
const p = deriveParams({});

const nz = (v: Partial<NozzleSpec>): FreeSpec => {
  const n = { ...structuredClone(DEFAULT_NOZZLE), ...v };
  n.length = Math.max(n.length, nozzleLayout(n).minLength);
  return nozzleToFree(n);
};
const bl = (m: number, f: number, gap = 0.4): FreeSpec => ({
  a: { type: 'male', d: m },
  wall: 3,
  blocks: [newBlock('bleed', { length: bleedMinLen(m, 3, gap) })],
  b: { type: 'female', d: f, device: { ...DEFAULT_DEVICE }, transition: bleedTransition(m, f) },
  bed: 'A',
  bleedGap: gap,
});
/** Haube mit eigener Kontur (Nase, gewölbte Oberseite), Übergang lang genug für den Druck ohne Stützen */
function konturHaube(): FreeSpec {
  const raw: [number, number][] = [[-27, -17], [27, -17], [27, -6], [29.5, -5], [29.5, 1], [27, 2], [27, 8]];
  const half = 27, sag = 7, R = (half * half + sag * sag) / (2 * sag), cy = 15 - R, a0 = Math.atan2(8 - cy, 27);
  for (let i = 0; i <= 40; i++) raw.push([R * Math.cos(a0 + ((Math.PI - 2 * a0) * i) / 40), cy + R * Math.sin(a0 + ((Math.PI - 2 * a0) * i) / 40)]);
  const pts = prepareContour(raw).pts, b = contourBox(pts);
  const s = TEMPLATES.find((t) => t.id === 'hood')!.make();
  s.b.device = { ...s.b.device, section: { ...s.b.device.section, shape: 'contour', pts, w: b.w, h: b.h, d: Math.max(b.w, b.h) } };
  s.b.transition = 34;
  return s;
}
const cases: [string, FreeSpec][] = [
  ...NOZZLE_KINDS.map((k) => [`duese-${k.id}`, nz({ kind: k.id, ...k.values })] as [string, FreeSpec]),
  ...NOZZLE_KINDS.map((k) => [`duese-${k.id}-ring-buerste`, nz({ kind: k.id, ...k.values, ring: true, brush: true, tip: 30 })] as [string, FreeSpec]),
  ['duese-kupplung', nz({ kind: 'crevice', ...NOZZLE_KINDS[1].values, a: { type: 'female', d: 32 } })],
  // Rückmeldung aus dem Forum: Breitdüse M50 → 150 × 20, Bogen 35°, Schutzring (Stufen unter dem Ring wollten Stützen)
  ['duese-breit-gebogen-ring', nz({ kind: 'wide', a: { type: 'male', d: 50 }, w: 150, h: 20, bend: 35, tip: 0, wall: 4, ring: true })],
  ['duese-fuge-gebogen-ring-45', nz({ kind: 'bent', ...NOZZLE_KINDS[2].values, bend: 45, tip: 30, ring: true })],
  ['nebenluft-32', bl(32, 32)],
  ['nebenluft-15', bl(15, 15, 0.2)],
  ['nebenluft-25-50', bl(25, 50, 0.6)],
  ...TEMPLATES.filter((t) => !['gate'].includes(t.id)).map((t) => [`vorlage-${t.id}`, t.make()] as [string, FreeSpec]),
  ['kontur-haube', konturHaube()],
];
/** Stutzen-Adapter und Schieber einzeln (keine Freiform): Teile und die Überhang-Regel der App */
const others: [string, string, object, RegExp, object?][] = [
  ['stutzen-F-auf', 'MACHINE_F', { pipe: { ...DEFAULT_PIPE, d1Inner: 32.2, d2Inner: 33.2, mode: 'over', screwHoles: true, slots: true, ribs: true } as PipeSpec }, COUNTED_MACHINE],
  ['stutzen-M-ein-anschlag', 'MACHINE_M', { pipe: { ...DEFAULT_PIPE, d1Inner: 40, d2Inner: 40, mode: 'into', screwHoles: true, stop: true } as PipeSpec }, COUNTED_MACHINE],
  ['stutzen-F-ein-anschlag', 'MACHINE_F', { pipe: { ...DEFAULT_PIPE, d1Inner: 26.8, d2Inner: 25.8, mode: 'into', screwHoles: true, ribs: true, stop: true } as PipeSpec }, COUNTED_MACHINE],
  ['stutzen-M-ein', 'MACHINE_M', { pipe: { ...DEFAULT_PIPE, d1Inner: 26.8, d2Inner: 25.8, mode: 'into', screwHoles: true, ribs: true } as PipeSpec }, COUNTED_MACHINE],
  ['schieber-50-wandplatte', 'GATE', { gate: { ...DEFAULT_GATE, d: 50, mount: 'plate' } as GateSpec }, COUNTED_GATE],
  ['schieber-32-wandhalter', 'GATE', { gate: { ...DEFAULT_GATE, d: 32, mount: 'clip' } as GateSpec }, COUNTED_GATE],
  // Bauart Klappe: Gehäuse steht, Klappe/Welle/Clip liegen flach (die Klappe zählt nicht: D-Loch mit 4-mm-Brücke)
  ['klappe-50-wandplatte', 'GATE', { gate: { ...DEFAULT_GATE, style: 'flap', d: 50, mount: 'plate' } as GateSpec }, COUNTED_GATE],
  ['klappe-25-ohne', 'GATE', { gate: { ...DEFAULT_GATE, style: 'flap', d: 25, mount: 'none' } as GateSpec }, COUNTED_GATE],
  ['klappe-32-wandhalter', 'GATE', { gate: { ...DEFAULT_GATE, style: 'flap', d: 32, mount: 'clip' } as GateSpec }, COUNTED_GATE],
  ['klappe-60-schluessel-quer', 'GATE', { gate: { ...DEFAULT_GATE, style: 'flap', d: 60, mount: 'keyhole', orient: 'turned' } as GateSpec }, COUNTED_GATE],
  ['loesehilfe-32', 'HELPER', {}, /^Lösehilfe/],
  ['kappe-32', 'CAP', {}, /^$/],
  ['kappe-F25-M50-W9-ohne-oese', 'CAP', { cap: { forF: true, forM: true, eye: false } }, /^$/, { femaleDiameterInner: 25, maleDiameterInner: 50, generalMaterialWidth: 9 }],
  ['kappe-nur-stopfen-50', 'CAP', { cap: { forF: true, forM: false, eye: true } }, /^$/, { femaleDiameterInner: 50 }],
  ['bohrstaub-F32', 'DRILL', {}, /^Fuß$/],
  ['bohrstaub-M32-loch30', 'DRILL', { drill: { port: 'male', hole: 30 } }, /^Fuß$/],
  ['bohrstaub-F50-loch8-W9', 'DRILL', { drill: { port: 'female', hole: 8 } }, /^Fuß$/, { femaleDiameterInner: 50, generalMaterialWidth: 9 }],
  ['bohrstaub-M25', 'DRILL', { drill: { port: 'male', hole: 16 } }, /^Fuß$/, { maleDiameterInner: 25 }],
  ['kehrduese-236-gitter', 'SWEEP', { sweep: { ...DEFAULT_SWEEP, grid: 'with' } }, COUNTED_SWEEP],
  ['kehrduese-150-spiel', 'SWEEP', { sweep: { ...DEFAULT_SWEEP, width: 150, pipeGap: 0.8 } }, COUNTED_SWEEP],
  ['kehrduese-300-eng', 'SWEEP', { sweep: { width: 300, grid: 'with', pipeGap: 0.1 } }, COUNTED_SWEEP],
  ['kehrduese-200-nur-gitter', 'SWEEP', { sweep: { ...DEFAULT_SWEEP, width: 200, grid: 'only' } }, COUNTED_SWEEP],
  ['ruessel-F32-ring-65', 'TRUNK', { trunk: { ...DEFAULT_TRUNK, column: 65, links: 2 } }, COUNTED_TRUNK],
  ['ruessel-M32-sichel-100-W9', 'TRUNK', { trunk: { ...DEFAULT_TRUNK, port: 'male', column: 100, dist: 40, links: 2, end: 'crescent', hole: 100 } }, COUNTED_TRUNK, { generalMaterialWidth: 9 }],
  ['ruessel-F50-trichter-150', 'TRUNK', { trunk: { ...DEFAULT_TRUNK, column: 150, links: 2, end: 'funnel', funnelD: 160 } }, COUNTED_TRUNK, { femaleDiameterInner: 50 }],
  ['ruessel-M50-ring-40', 'TRUNK', { trunk: { ...DEFAULT_TRUNK, port: 'male', column: 45, links: 2, hole: 40, grip: 0.3 } }, COUNTED_TRUNK, { maleDiameterInner: 50 }],
  ['ruessel-F25-duese-ohne', 'TRUNK', { trunk: { ...DEFAULT_TRUNK, clamp: false, links: 3, end: 'flat', flatW: 120 } }, COUNTED_TRUNK, { femaleDiameterInner: 25 }],
  ['probe-gelenk', 'PROBE', { probe: { items: [{ t: 'R', d: 32, grip: 0.05 }] } }, /Glied/],
  ['probe-gelenk-20', 'PROBE', { probe: { items: [{ t: 'R', d: 20, grip: -0.15 }] } }, /Glied/],
  ['probe-gelenk-50', 'PROBE', { probe: { items: [{ t: 'R', d: 50, grip: 0.3 }] } }, /Glied/],
  // wie beim ersten Öffnen der App (Nebenluft-Ring 0,35, Drehring 0,35)
  ['nebenluft-F32-H36', 'BLEED', { bleed: { top: 'female', gap: 0.35 } }, /^$/, { femaleDiameterInner: 32, hoseDiameterInner: 36, slipRingGapSize: 0.35 }],
  ['nebenluft-M32-H27-W9', 'BLEED', { bleed: { top: 'male', gap: 0.3 } }, /^$/, { maleDiameterInner: 32, hoseDiameterInner: 27, generalMaterialWidth: 9 }],
  ['nebenluft-F50-H50', 'BLEED', { bleed: { top: 'female', gap: 0.6 } }, /^$/, { femaleDiameterInner: 50, hoseDiameterInner: 50 }],
  // druckoptimierter Drehring (in Entwicklung): Schlauchadapter beider Arten und Nebenluft-Regler
  ['drehring-druck-F32-H36', 'FH', { swivel: 'print' }, /^$/, { femaleDiameterInner: 32, hoseDiameterInner: 36 }],
  ['drehring-druck-M32-H27-W9', 'MH', { swivel: 'print' }, /^$/, { maleDiameterInner: 32, hoseDiameterInner: 27, generalMaterialWidth: 9, slipRingGapSize: 0.5 }],
  ['nebenluft-druck-F32-H36', 'BLEED', { bleed: { top: 'female', gap: 0.35 }, swivel: 'print' }, /^$/, { femaleDiameterInner: 32, hoseDiameterInner: 36 }],
  // eigene Steigung des Schlauchgewindes (breitere Rippe, längeres Schlauchteil)
  ['steigung-12.8-F32-H40', 'FH', { swivel: 'print', hoseHand: 'right', hosePitch: 12.8 }, /^$/, { femaleDiameterInner: 32, hoseDiameterInner: 40 }],
  ['steigung-12.8-M32-H40', 'MH', { swivel: 'print', hoseHand: 'right', hosePitch: 12.8 }, /^$/, { maleDiameterInner: 32, hoseDiameterInner: 40 }],
  ['steigung-8-F32-H32-W9', 'FH', { swivel: 'print', hosePitch: 8 }, /^$/, { femaleDiameterInner: 32, hoseDiameterInner: 32, generalMaterialWidth: 9 }],
  ['steigung-16-nebenluft-H36', 'BLEED', { bleed: { top: 'female', gap: 0.35 }, swivel: 'print', hosePitch: 16 }, /^$/, { femaleDiameterInner: 32, hoseDiameterInner: 36 }],
  ['ohne-knickschutz-F32-H36', 'FH', { swivel: 'print', skirt: false }, /^$/, { femaleDiameterInner: 32, hoseDiameterInner: 36 }],
  ['ohne-knickschutz-steigung-12.8-F32-H40', 'FH', { swivel: 'print', hoseHand: 'right', hosePitch: 12.8, skirt: false }, /^$/, { femaleDiameterInner: 32, hoseDiameterInner: 40 }],
  ['ohne-knickschutz-nebenluft-H36', 'BLEED', { bleed: { top: 'female', gap: 0.35 }, swivel: 'print', skirt: false }, /^$/, { femaleDiameterInner: 32, hoseDiameterInner: 36 }],
  // Drehring fest: nichts schwebt (beim Stecker greift das Zwischenstück in die Nachbarn, seine Unterseite zählt deshalb nicht)
  ['drehring-fest-F32-H36', 'FH', { swivel: 'fixed' }, /^Festes/, { femaleDiameterInner: 32, hoseDiameterInner: 36 }],
  ['drehring-fest-M32-H27-W9', 'MH', { swivel: 'fixed' }, /^$/, { maleDiameterInner: 32, hoseDiameterInner: 27, generalMaterialWidth: 9 }],
  ['drehring-fest-M50-H50', 'MH', { swivel: 'fixed' }, /^$/, { maleDiameterInner: 50, hoseDiameterInner: 50 }],
  // Schlauchverbinder: gleiche und sehr verschiedene Schläuche, mit und ohne Kabelausgang
  ['verbinder-36-27-kabel', 'HH', {}, /^Verbinder$/, { hoseDiameterInner: 36 }],
  ['verbinder-27-50-kabel10-W9', 'HH', { link: { ...DEFAULT_LINK, hoseB: 50, cableD: 10 } }, /^Verbinder$/, { hoseDiameterInner: 27, generalMaterialWidth: 9 }],
  ['verbinder-60-15-kabel5', 'HH', { link: { ...DEFAULT_LINK, hoseB: 15, cableD: 5 } }, /^Verbinder$/, { hoseDiameterInner: 60 }],
  ['verbinder-15-60-ohne', 'HH', { link: { ...DEFAULT_LINK, hoseB: 60, cable: false } }, /^Verbinder$/, { hoseDiameterInner: 15 }],
  ['verbinder-36-36-ohne', 'HH', { link: { ...DEFAULT_LINK, hoseB: 36, cable: false } }, /^Verbinder$/, { hoseDiameterInner: 36 }],
  ['verbinder-40-32-steigung', 'HH', { hoseHand: 'right', hosePitch: 12.8, link: { ...DEFAULT_LINK, hoseB: 32, handB: 'right', pitchB: 8 } }, /^Verbinder$/, { hoseDiameterInner: 40 }],
  ['loesehilfe-F25-M50-W9', 'HELPER', {}, /^Lösehilfe/, { femaleDiameterInner: 25, maleDiameterInner: 50, generalMaterialWidth: 9, maleFemaleGapSize: 0.3 }],
  // Magnetkupplung: alles in 45°, Taschen geschlossen. Überhang zählt nicht (die Decken der Taschen sind Brücken über den
  // Magneten), dafür darf nichts schwebend beginnen
  ['magnet-10x3', 'MAGNET', { magnet: { ...DEFAULT_MAGNET } as MagnetSpec }, /^$/],
  ['magnet-12x5-rechts-110', 'MAGNET', { magnet: { ...DEFAULT_MAGNET, magnet: '12x5', hand: 'right', stutzen: 110, hose: 110, pitch: 8, depth: 20 } as MagnetSpec }, /^$/],
  ['magnet-15x3-90', 'MAGNET', { magnet: { ...DEFAULT_MAGNET, magnet: '15x3', stutzen: 90, hose: 90, pitch: 20, depth: 60 } as MagnetSpec }, /^$/],
  // flache Magnetplatte (Kontaktfläche unten): kleinere Schläuche mit Drehring und osVAC-Anschlüsse mit Verschlusskappen
  ['magnet-schlauch-32', 'MAGNET', { magnet: { ...DEFAULT_MAGNET, hoseMode: 'small', hoses: [{ d: 32, hand: 'left' }] } as MagnetSpec }, /^$/],
  ['magnet-schlauch-32-36-12x5', 'MAGNET', { magnet: { ...DEFAULT_MAGNET, magnet: '12x5', hoseMode: 'small', hoses: [{ d: 32, hand: 'left' }, { d: 36, hand: 'right' }] } as MagnetSpec }, /^$/],
  ['magnet-schlauch-50-W9', 'MAGNET', { magnet: { ...DEFAULT_MAGNET, adapter: false, hoseMode: 'small', hoses: [{ d: 50, hand: 'left' }] } as MagnetSpec }, /^$/, { generalMaterialWidth: 9, slipRingGapSize: 0.5 }],
  ['magnet-osvac-F32-kappe', 'MAGNET_OSVAC', { magnet: { ...DEFAULT_MAGNET, ports: [{ t: 'F', d: 32, cap: true }] } as MagnetSpec }, /^$/],
  ['magnet-osvac-F32-M25-kappen', 'MAGNET_OSVAC', { magnet: { ...DEFAULT_MAGNET, ports: [{ t: 'F', d: 32, cap: true }, { t: 'M', d: 25, cap: true }] } as MagnetSpec }, /^$/],
  ['magnet-osvac-F32-M25-kappen-oese', 'MAGNET_OSVAC', { magnet: { ...DEFAULT_MAGNET, ports: [{ t: 'F', d: 32, cap: true, eye: true }, { t: 'M', d: 25, cap: true, eye: true }] } as MagnetSpec }, /^$/],
  ['magnet-osvac-ohne-adapter-oese', 'MAGNET_OSVAC', { magnet: { ...DEFAULT_MAGNET, adapter: false, ports: [{ t: 'F', d: 32, cap: true, eye: true }, { t: 'M', d: 25, cap: true, eye: true }] } as MagnetSpec }, /^$/],
  ['magnet-osvac-M36-M36', 'MAGNET_OSVAC', { magnet: { ...DEFAULT_MAGNET, ports: [{ t: 'M', d: 36, cap: true }, { t: 'M', d: 36, cap: false }] } as MagnetSpec }, /^$/],
  // Docks und Halter
  ['halter-dock-F32x2', 'HOLDER', { holder: { ...DEFAULT_HOLDER, type: 'female', count: 2 } }, /^$/],
  ['halter-dock-M25x3-W9', 'HOLDER', { holder: { ...DEFAULT_HOLDER, type: 'male', count: 3 } }, /^$/, { maleDiameterInner: 25, generalMaterialWidth: 9 }],
  ['halter-koecher-2', 'HOLDER', { holder: { ...DEFAULT_HOLDER, type: 'quiver', count: 2 } }, /^$/],
  ['halter-haken', 'HOLDER', { holder: { ...DEFAULT_HOLDER, type: 'hook' } }, /^$/],
  ['halter-haken-lang-schmal', 'HOLDER', { holder: { ...DEFAULT_HOLDER, type: 'hook', coils: 6, hoseOD: 80, hookW: 20 } }, /^$/],
  ['halter-kabelclip', 'HOLDER', { holder: { ...DEFAULT_HOLDER, type: 'clip', count: 1 } }, /^$/],
  ['halter-kabelclip-x5-duenn', 'HOLDER', { holder: { ...DEFAULT_HOLDER, type: 'clip', count: 5, hoseOD: 20, cableD: 3 } }, /^$/],
  ['halter-kabelclip-x2-dick', 'HOLDER', { holder: { ...DEFAULT_HOLDER, type: 'clip', count: 2, hoseOD: 80, cableD: 16 } }, /^$/],
  // Probestücke (Schritt Download): Bajonett-Ringe, Drehring an der Kupplung und im Gehäuse, Rohrteil am Stutzen
  ['probe-F32-M32-drehring', 'PROBE', { probe: { items: [{ t: 'F', d: 32 }, { t: 'M', d: 32 }, { t: 'S', d: 36, housed: false }, { t: 'S', d: 27, housed: true }] } }, /^$/, { slipRingGapSize: 0.35 }],
  ['probe-F15-M50-W9', 'PROBE', { probe: { items: [{ t: 'F', d: 15 }, { t: 'M', d: 15 }, { t: 'F', d: 50 }, { t: 'M', d: 50 }, { t: 'S', d: 50, housed: false }] } }, /^$/, { generalMaterialWidth: 9, maleFemaleGapSize: 0.4, slipRingGapSize: 0.5 }],
  ['probe-drehring-original', 'PROBE', { probe: { items: [{ t: 'S', d: 36, housed: false, orig: true }, { t: 'S', d: 27, housed: true, orig: true }, { t: 'S', d: 50, housed: false, orig: true }] } }, /^$/, { slipRingGapSize: 0.3 }],
  ['probe-drehring-original-W9', 'PROBE', { probe: { items: [{ t: 'S', d: 32, housed: false, orig: true }, { t: 'S', d: 32, housed: true, orig: true }] } }, /^$/, { generalMaterialWidth: 9, slipRingGapSize: 0.5 }],
  // Geräteanschluss der Freiform als Probestück: alle Vorlagen mit aufgestecktem/eingestecktem Gerät an B oder C
  ...TEMPLATES.flatMap((t) => {
    const sp = t.make();
    const ends = (['B', 'C'] as const).filter((e) => {
      const E = e === 'B' ? sp.b : sp.c;
      return E?.type === 'device' && E.device.mode !== 'flange' && (e === 'B' || sp.blocks.some((q) => q.type === 'branch'));
    });
    return ends.length ? [[`probe-geraet-${t.id}`, 'PROBE', { probe: { items: ends.map((end) => ({ t: 'D', free: sp, end })) } }, /^$/] as [string, string, object, RegExp]] : [];
  }),
  ['probe-geraet-rechteck-rippen', 'PROBE', { probe: { items: [{ t: 'D', end: 'B', free: { a: { type: 'female', d: 32 }, wall: 2.4, blocks: [], bed: 'B', b: { type: 'device', d: 32, transition: 20, device: { ...DEFAULT_DEVICE, mode: 'into', section: sec('rect', { w: 60, h: 30, r: 5, r2: 5 }), collar: true, ribs: true, chamfer: true } } } }] } }, /^$/],
  ['probe-geraet-konus-schlitze', 'PROBE', { probe: { items: [{ t: 'D', end: 'B', free: { a: { type: 'female', d: 32 }, wall: 3, blocks: [newBlock('bend', { angle: 60 })], bed: 'B', b: { type: 'device', d: 32, transition: 10, device: { ...DEFAULT_DEVICE, mode: 'over', section: sec('circle', { d: 36 }), dDepth: 37.5, length: 40, ribs: true, slots: true, holes: true } } } }] } }, /^$/],
  ['probe-muffe', 'PROBE', { probe: { items: [{ t: 'P', pipe: { ...DEFAULT_PIPE, d1Inner: 32.2, d2Inner: 33.2, mode: 'over', ribs: true, slots: true } }] } }, /^$/],
  ['magnet-osvac-M50-15x3', 'MAGNET_OSVAC', { magnet: { ...DEFAULT_MAGNET, adapter: false, magnet: '15x3', ports: [{ t: 'M', d: 50, cap: true }] } as MagnetSpec }, /^$/],
];
const only = process.argv.slice(2).filter((a) => !a.startsWith('--'));
// Ohne Auswahl: jede Gruppe (Name bis zum ersten „-“) in einem eigenen Prozess. Alle Fälle in einem Lauf bringen
// den CAD-Kern (WASM) irgendwann zum Absturz („table index is out of bounds“), auch auf GitHub.
if (!only.length) {
  const groups = [...new Set([...cases.map(([id]) => id), ...others.map(([id]) => id)].map((id) => id.split('-')[0]))];
  const tsx = path.join(root, 'node_modules/.bin/tsx');
  const failed: string[] = [];
  for (const g of groups) {
    console.log(`— ${g}`);
    const r = spawnSync(tsx, [import.meta.filename, `${g}-`], { stdio: 'inherit' });
    if (r.status !== 0) failed.push(g);
  }
  console.log(failed.length ? `Fehler in: ${failed.join(', ')}` : `Alle Gruppen in Ordnung (${groups.join(', ')})`);
  process.exit(failed.length ? 1 : 0);
}
const dir = path.join(root, 'out/islands');
fs.rmSync(dir, { recursive: true, force: true });
fs.mkdirSync(dir, { recursive: true });
const claim = new Map<string, number>();
for (const [id, spec] of cases) {
  if (only.length && !only.some((o) => id.startsWith(o))) continue;
  const plan = planFree(spec);
  if (plan.issues.some((x) => x.level === 'error')) throw new Error(`${id}: ${plan.issues.map((x) => x.text).join(' / ')}`);
  const parts = partsFree(p, { text: true, knurl: true, supports: true, free: spec });
  const tilted = tiltedEnds(spec, plan);
  const bodies: { name: string; helper: boolean; v: number[]; t: number[] }[] = [];
  const meshes = [];
  for (const q of parts) {
    const sh = q.make() as Shape3D;
    const m = sh.mesh({ tolerance: meshTolerance(q.name), angularTolerance: 0.1 });
    const w = weld({ name: q.name, vertices: new Float32Array(m.vertices), triangles: new Uint32Array(m.triangles) });
    bodies.push({ name: q.name, helper: q.name.startsWith('Druckhilfe'), v: Array.from(w.vertices), t: Array.from(w.triangles) });
    meshes.push({ name: q.name, helper: q.name.startsWith('Druckhilfe'), positions: m.vertices, normals: m.normals, indices: m.triangles });
  }
  claim.set(id, overhangArea(meshes, (n) => COUNTED.test(n) || tilted(n)));
  fs.writeFileSync(path.join(dir, `${id}.json`), JSON.stringify({ id, allow: ['Drehring'], bodies }));
}
let overlapFail = 0;
for (const [id, kind, o, counted, input] of others) {
  if (only.length && !only.some((x) => id.startsWith(x))) continue;
  const parts = kindById(kind).parts!(input ? deriveParams(input) : p, { text: true, knurl: true, supports: true, ...o });
  const bodies: { name: string; helper: boolean; v: number[]; t: number[] }[] = [];
  const meshes = [];
  for (const q of parts) {
    const sh = q.make() as Shape3D;
    const m = sh.mesh({ tolerance: meshTolerance(q.name), angularTolerance: 0.1 });
    const w = weld({ name: q.name, vertices: new Float32Array(m.vertices), triangles: new Uint32Array(m.triangles) });
    const helper = !!q.helper || q.name.startsWith('Druckhilfe');
    bodies.push({ name: q.name, helper, v: Array.from(w.vertices), t: Array.from(w.triangles) });
    meshes.push({ name: q.name, helper, positions: m.vertices, normals: m.normals, indices: m.triangles });
  }
  claim.set(id, overhangArea(meshes, counted, 25));
  // Probestück Drehring: die beiden Ringe (mit Sockel und Bund) dürfen sich nirgends durchdringen, sonst wachsen sie zusammen
  if (kind === 'PROBE')
    for (const q of parts.filter((x) => x.name.endsWith(' oben'))) {
      const u = parts.find((x) => x.name === q.name.replace(/ oben$/, ' unten'));
      if (!u) continue;
      const v = measureVolume(q.make().intersect(u.make()) as Shape3D);
      if (v > 0.001) {
        console.log(`FEHLER ${id}: ${q.name} und unten durchdringen sich (${v.toFixed(2)} mm³)`);
        overlapFail++;
      }
    }
  fs.writeFileSync(path.join(dir, `${id}.json`), JSON.stringify({ id, allow: allowFor(kind), bodies }));
}
/**
 * Körper, deren unterste Schicht frei beginnen darf (Namensende): mitgedruckte Ringe, die mit dem eingestellten Spiel über
 * dem Teil darunter liegen (gewollt, siehe Druckhinweis „Slicer-Meldung“), und beim Stecker mit Schlauch (MxxHyy) die
 * Unterkante des Gehäuses über der Schulter des Schlauchteils (wie im Original, siehe maleHousing).
 */
function allowFor(kind: string): string[] {
  // druckoptimierter Ring: nur die erste Schicht darf frei beginnen („start:“, siehe tools/druck/islands.py);
  // Außenring wie im Original: hängt auch weiter oben flach über dem Spalt (bekannt, deshalb sitzt er oft fest)
  const rings = ['Drehring außen', ...['Drehring oben', 'Drehring oben 1', 'Drehring oben 2'].map((n) => `start:${n}`)];
  if (kind === 'BLEED') return ['Drehring', ...rings];
  if (kind === 'FH') return rings;
  if (kind === 'MH') return [...rings, 'start:Gehäuse'];
  if (kind === 'MAGNET') return rings;
  if (kind === 'PROBE') return [' Original oben', 'start: oben'];
  return [];
}
const py = spawnSync('python3', [path.join(root, 'tools/druck/islands.py'), dir], { encoding: 'utf8', maxBuffer: 1 << 26 });
if (py.status !== 0) {
  console.error(py.stderr);
  console.error('python3 mit trimesh und shapely nötig: pip install trimesh shapely');
  process.exit(1);
}
let fail = 0;
for (const line of py.stdout.trim().split('\n')) {
  const r = JSON.parse(line) as { id: string; edges: [string, number, boolean][]; islands: [string, number, number][] };
  const ov = claim.get(r.id) ?? 0;
  const bad: string[] = [];
  for (const [n, e, wind] of r.edges) bad.push(`${n}: ${e} offene Kanten${wind ? '' : ', Flächen falsch herum'}`);
  // Insel auf Schicht 1 liegt auf dem Bett
  const isl = r.islands.filter(([, z]) => z > 0.2);
  if (ov <= 40 && isl.length) bad.push(`App sagt „ohne Stützen“ (${ov.toFixed(0)} mm²), aber schwebend: ${isl.slice(0, 3).map(([n, z, a]) => `${n} bei z ${z} (${a} mm²)`).join(', ')}${isl.length > 3 ? ' …' : ''}`);
  if (bad.length) fail++;
  console.log(`${bad.length ? 'FEHLER' : 'ok    '} ${r.id.padEnd(30)} Überhang ${ov.toFixed(0).padStart(5)} mm², ${isl.length} schwebend${bad.length ? ' — ' + bad.join(' | ') : ''}`);
}
fail += overlapFail;
console.log(fail ? `${fail} Fälle fehlerhaft` : 'Alle Fälle in Ordnung');
process.exit(fail ? 1 : 0);
