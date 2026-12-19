/// <reference lib="webworker" />
/**
 * CAD-Worker: OpenCascade (replicad) läuft hier, damit die Oberfläche flüssig bleibt.
 * Mehrere dieser Worker bilden einen Pool (siehe ../cad.ts); jeder baut einzelne Körper eines Adapters
 * und hält sie in einem Zwischenspeicher, damit unveränderte Teile nicht neu berechnet werden.
 */
import { setLang, getLang, type Lang } from '../i18n';
import opencascade from 'replicad-opencascadejs';
import wasmUrl from 'replicad-opencascadejs/wasm?url';
import { setOC, getOC, makeCompound, measureVolume, measureArea, deserializeShape, type Shape3D } from 'replicad';
import { threadNetVolumeFactor, withPitch } from '../osvac/thread';
import { credit, changes, creator, appName, LICENSE_NAME, licenseUrl } from '../credits';
import { deriveParams } from '../osvac/params';
import { initFont } from '../osvac/text';
import { kindById } from '../osvac/catalog';
import { meshTolerance } from './threemf';
import { clipperReady } from '../osvac/contour';
import type { Part } from '../osvac/assemblies';
import type { PartRef, WorkerRequest, WorkerReply } from './protocol';
import { UserError, genericError, partLabel, partNotes } from '../errors';
import { t } from '../i18n';

let ready: Promise<void> | null = null;

/** STEP-Zeichenkette nach ISO 10303-21 (Nicht-ASCII als \X2\hhhh\X0\) */
function stepStr(t: string) {
  let out = '';
  for (const ch of t.replace(/'/g, "''")) {
    const c = ch.codePointAt(0)!;
    out += c < 128 ? ch : `\\X2\\${c.toString(16).toUpperCase().padStart(4, '0')}\\X0\\`;
  }
  return `'${out}'`;
}

/** Kopf der STEP-Datei: Urheber, Hinweis auf Änderungen und Lizenz statt der OpenCascade-Platzhalter */
async function stepWithCredits(blob: Blob, name: string) {
  const text = await blob.text();
  const ts = /FILE_NAME\([^,]*,'([^']*)'/.exec(text)?.[1] ?? '';
  const head =
    `FILE_DESCRIPTION((${[name, credit(), changes(), `${t('Lizenz', 'Licence')}: ${LICENSE_NAME} ${licenseUrl()}`].map(stepStr).join(',')}),'2;1');\n` +
    `FILE_NAME(${stepStr(name)},${stepStr(ts)},(${stepStr(creator())}),(${stepStr('')}),'Open CASCADE',${stepStr(appName())},'');\n`;
  const i = text.indexOf('FILE_DESCRIPTION(');
  const j = text.indexOf('FILE_SCHEMA(');
  return new Blob([i >= 0 && j > i ? text.slice(0, i) + head + text.slice(j) : text], { type: 'application/step' });
}

function init(baseUrl: string, module?: WebAssembly.Module) {
  if (!ready) {
    ready = (async () => {
      // Das WebAssembly-Modul übersetzt die Hauptseite einmal für alle Worker (spart beim Start je Worker
      // mehrere Sekunden); ohne Modul lädt der Worker es selbst
      const OC = await opencascade({
        locateFile: () => wasmUrl,
        ...(module
          ? {
              instantiateWasm: (imports: WebAssembly.Imports, done: (i: WebAssembly.Instance, m: WebAssembly.Module) => void) => {
                WebAssembly.instantiate(module, imports).then((inst) => done(inst, module));
                return {};
              },
            }
          : {}),
      } as never);
      setOC(OC);
      const font = await fetch(baseUrl + 'fonts/LiberationSans-Regular.ttf').then((r) => r.arrayBuffer());
      await initFont(font);
    })();
  }
  return ready;
}

// --- Zwischenspeicher: Körper nach Schlüssel (LRU) ---
const MAX_CACHE = 40;
/** lang: Sprache der Hinweise (notes); ein Eintrag mit Hinweisen gilt nur in dieser Sprache */
type Entry = { shape: Shape3D; volume: number; area: number; zMin: number; notes: string[]; lang?: Lang };
const cache = new Map<string, Entry>();

// --- Dauerhafter Zwischenspeicher im Browser (IndexedDB): teure Körper überleben ein Neuladen der Seite ---
// Schlüssel enthält eine Prüfsumme des Geometrie-Codes, damit nach einem Update nichts Veraltetes erscheint:
// - Teile mit Herkunft (Part.origin): Prüfsumme nur über ihre Module (samt Importen, __GEOM_MODULES__) und den
//   Quelltext von make. Bleiben über ein Update gültig, wenn sich daran nichts geändert hat. Beginnt mit „m“.
// - alle anderen: Prüfsumme über den ganzen Geometrie-Code (__GEOM_VERSION__, 16 Hex-Zeichen, nie „m“).
const STORE = 'parts';
const MAX_STORED = 150;
const persist = !import.meta.env.DEV && typeof indexedDB !== 'undefined';
let dbp: Promise<IDBDatabase | null> | null = null;
function db() {
  dbp ??= new Promise((res) => {
    try {
      const r = indexedDB.open('osvacneo-konfigurator', 1); // alter Name: Cache bleibt erhalten
      r.onupgradeneeded = () => r.result.createObjectStore(STORE);
      r.onsuccess = () => res(r.result);
      r.onerror = () => res(null);
    } catch {
      res(null);
    }
  });
  return dbp;
}
const reqP = <T>(r: IDBRequest<T>) => new Promise<T>((res, rej) => ((r.onsuccess = () => res(r.result)), (r.onerror = () => rej(r.error))));
/** FNV-1a (53 Bit) als Hex: kurzer Schlüssel aus Modul-Versionen und Quelltext */
function fnv(s: string): string {
  let h1 = 0x811c9dc5, h2 = 0x01000193;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 0x01000193);
    h2 = Math.imul(h2 ^ c, 0x5bd1e995);
  }
  return (h1 >>> 0).toString(16).padStart(8, '0') + (h2 >>> 0).toString(16).padStart(8, '0');
}

/** Schlüssel im dauerhaften Speicher (siehe oben) */
function storeKey(q: Part): string {
  const o = q.origin;
  if (o && o.make === q.make) {
    const vs = o.mods.map((m) => __GEOM_MODULES__[m]);
    if (vs.length && vs.every(Boolean)) return 'm' + fnv(o.mods.map((m, i) => `${m}=${vs[i]}`).join(',') + '\n' + o.code.join('\n')) + q.key;
  }
  return __GEOM_VERSION__ + q.key;
}
/** Eintrag gehört zur aktuellen Version: Teile mit Herkunft immer (veraltete fallen über MAX_STORED heraus) */
const current = (k: string) => k.startsWith('m') || k.startsWith(__GEOM_VERSION__);

type Stored = { brep: string; volume: number; area: number; zMin: number; used: number; notes?: string[]; lang?: Lang };
async function loadStored(key: string): Promise<Stored | undefined> {
  // key: storeKey(q)
  if (!persist) return undefined;
  try {
    const d = await db();
    if (!d) return undefined;
    const v = (await reqP(d.transaction(STORE, 'readonly').objectStore(STORE).get(key))) as Stored | undefined;
    if (v) d.transaction(STORE, 'readwrite').objectStore(STORE).put({ ...v, used: Date.now() }, key);
    return v;
  } catch {
    return undefined;
  }
}
async function saveStored(key: string, e: Entry) {
  if (!persist) return;
  try {
    const d = await db();
    if (!d) return;
    const st = d.transaction(STORE, 'readwrite').objectStore(STORE);
    st.put({ brep: e.shape.serialize(), volume: e.volume, area: e.area, zMin: e.zMin, notes: e.notes, lang: e.lang, used: Date.now() } satisfies Stored, key);
    // aufräumen: fremde Versionen und die am längsten unbenutzten Einträge entfernen
    const keys = (await reqP(d.transaction(STORE, 'readonly').objectStore(STORE).getAllKeys())) as string[];
    const stale = keys.filter((k) => !current(k));
    let drop = stale;
    const own = keys.length - stale.length;
    if (own > MAX_STORED) {
      const all = (await reqP(d.transaction(STORE, 'readonly').objectStore(STORE).getAll())) as Stored[];
      const used = keys.map((k, i) => ({ k, u: all[i]?.used ?? 0 })).filter((x) => current(x.k));
      used.sort((a, b) => a.u - b.u);
      drop = [...stale, ...used.slice(0, own - MAX_STORED).map((x) => x.k)];
    }
    if (drop.length) {
      const w = d.transaction(STORE, 'readwrite').objectStore(STORE);
      for (const k of drop) w.delete(k);
    }
  } catch {
    /* Speicher voll oder nicht erlaubt: dann eben ohne */
  }
}

function partSpec(r: PartRef): Part {
  const kind = kindById(r.kind);
  if (!kind.parts) throw new UserError(t(`Adaptertyp ${kind.code} ist noch nicht verfügbar.`, `Adapter type ${kind.code} is not available yet.`));
  const parts = kind.parts(deriveParams(r.input), r.options);
  const q = parts[r.index];
  if (!q) throw new Error('Unbekannter Körper');
  return q;
}

function remember(key: string, entry: Entry) {
  const old = cache.get(key);
  if (old && old !== entry) {
    // ersetzt (Hinweise in anderer Sprache): alten Körper freigeben
    cache.delete(key);
    old.shape.delete?.();
  }
  cache.set(key, entry);
  while (cache.size > MAX_CACHE) {
    const [k, v] = cache.entries().next().value as [string, Entry];
    cache.delete(k);
    v.shape.delete?.();
  }
}

async function getPart(r: PartRef) {
  const q = partSpec(r);
  // Körper mit Hinweisen (z. B. weggelassene Klemmrippen) nur in der Sprache wiederverwenden, in der sie gebaut wurden
  const usable = (e: { notes?: string[]; lang?: Lang }) => !e.notes?.length || e.lang === getLang();
  const hit = cache.get(q.key);
  if (hit && usable(hit)) {
    cache.delete(q.key);
    cache.set(q.key, hit);
    return { q, ...hit };
  }
  // teure Körper zuerst im Browser-Speicher suchen
  if (q.cost >= 0.5) {
    const st = await loadStored(storeKey(q));
    if (st && usable(st)) {
      try {
        const entry: Entry = { shape: deserializeShape(st.brep) as Shape3D, volume: st.volume, area: st.area, zMin: st.zMin, notes: st.notes ?? [], lang: st.lang };
        remember(q.key, entry);
        return { q, ...entry };
      } catch {
        /* beschädigt: neu berechnen */
      }
    }
  }
  // Meldung, falls dieser Körper nicht entsteht: bei Bausteinen mit Namen, sonst allgemein
  const failed = () => new UserError(t(`${partLabel(q.name)} ließ sich mit diesen Maßen nicht berechnen. Bitte ein Maß etwas ändern.`, `${partLabel(q.name)} could not be calculated with these dimensions. Please change a dimension slightly.`));
  let shape: Shape3D;
  partNotes.length = 0;
  try {
    shape = q.make();
  } catch (e) {
    if (e instanceof UserError) throw e;
    // z. B. WebAssembly.Exception aus OpenCascade: Ursache in die Konsole, in der Oberfläche der betroffene Teil
    console.error('[CAD-Worker]', q.name, e);
    // Laufzeitfehler des WebAssembly-Moduls (z. B. Speicherzugriff außerhalb der Grenzen): der Speicher von
    // OpenCascade kann danach kaputt sein, jede weitere Berechnung in diesem Worker scheitert dann auch
    if (e instanceof WebAssembly.RuntimeError) broken = true;
    throw failed();
  }
  let volume = measureVolume(shape);
  // Plausibilität: OpenCascade liefert bei gescheiterten Booleschen Operationen mitunter kaputte Körper
  const oc = getOC();
  const check = new oc.BRepCheck_Analyzer((shape as unknown as { wrapped: unknown }).wrapped as never, false, false);
  const valid = check.IsValid();
  check.delete();
  if (!valid || !(volume > 0)) {
    shape.delete?.();
    throw failed();
  }
  // Gewinde: die 0,5-mm-Überlappung mit der Wand nicht als Filament zählen
  if (q.name === 'Gewinde') volume *= threadNetVolumeFactor(withPitch(deriveParams(r.input), r.options.hosePitch));
  if (q.volumeFactor) volume *= q.volumeFactor;
  if (q.volumeOffset) volume -= q.volumeOffset;
  const area = measureArea(shape) - (q.areaOffset ?? 0);
  const entry: Entry = { shape, volume, area, zMin: shape.boundingBox.bounds[0][2], notes: [...partNotes], lang: getLang() };
  remember(q.key, entry);
  if (q.cost >= 0.5) void saveStored(storeKey(q), entry);
  return { q, ...entry };
}

/** WebAssembly-Laufzeitfehler aufgetreten: der Hauptthread ersetzt diesen Worker */
let broken = false;

const post = (msg: WorkerReply, transfer: Transferable[] = []) => (self as unknown as Worker).postMessage(msg, transfer);

self.onmessage = async (ev: MessageEvent<WorkerRequest>) => {
  const msg = ev.data;
  try {
    if (msg.type === 'init') {
      await init(msg.baseUrl, msg.module);
      post({ type: 'ready' });
      return;
    }
    await ready;
    await clipperReady;
    if ('lang' in msg && msg.lang) setLang(msg.lang);
    if (msg.type === 'part') {
      const t0 = performance.now();
      const { q, shape, volume, area, zMin, notes } = await getPart(msg);
      const m = shape.mesh({ tolerance: msg.options.text ? 0.03 : 0.05, angularTolerance: 0.25 });
      const body = {
        name: q.name,
        helper: !!q.helper,
        positions: new Float32Array(m.vertices),
        normals: new Float32Array(m.normals),
        indices: new Uint32Array(m.triangles),
      };
      post({ type: 'part', id: msg.id, body, volume, area, zMin, notes, ms: performance.now() - t0 }, [body.positions.buffer, body.normals.buffer, body.indices.buffer]);
      return;
    }
    if (msg.type === 'partMesh') {
      const { q, shape } = await getPart(msg);
      const placed = shape.clone().translate([msg.dx ?? 0, msg.dy ?? 0, msg.dz]) as Shape3D;
      const m = placed.mesh({ tolerance: meshTolerance(q.name), angularTolerance: 0.1 });
      placed.delete();
      const vertices = new Float32Array(m.vertices);
      const triangles = new Uint32Array(m.triangles);
      post({ type: 'partMesh', id: msg.id, vertices, triangles }, [vertices.buffer, triangles.buffer]);
      return;
    }
    if (msg.type === 'partBrep') {
      const { shape } = await getPart(msg);
      const placed = shape.clone().translate([msg.dx ?? 0, msg.dy ?? 0, msg.dz]) as Shape3D;
      const data = placed.serialize();
      placed.delete();
      post({ type: 'partBrep', id: msg.id, data });
      return;
    }
    if (msg.type === 'step') {
      const shapes = msg.breps.map((b) => deserializeShape(b) as Shape3D);
      const c = makeCompound(shapes) as Shape3D;
      const blob = await stepWithCredits(c.blobSTEP(), msg.name ?? 'osVAC neo');
      c.delete();
      post({ type: 'file', id: msg.id, blob });
      return;
    }
  } catch (e) {
    const id = 'id' in msg ? msg.id : -1;
    // technische Fehler (z. B. WebAssembly-Ausnahmen) nur in der Konsole, in der Oberfläche ein verständlicher Satz
    if (!(e instanceof UserError)) console.error('[CAD-Worker]', e);
    if (e instanceof WebAssembly.RuntimeError) broken = true;
    post({ type: 'error', id, message: e instanceof UserError ? e.message : genericError(), user: e instanceof UserError, fatal: broken });
  }
};
