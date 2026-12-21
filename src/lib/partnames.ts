/**
 * Körper- und Objektnamen sind intern deutsch (Schlüssel für Vorschau, Überhang-Zählung, Prüfungen). Für die Exporte
 * auf Englisch werden sie hier wortweise übersetzt (Objekte und Teile im 3MF).
 */
import { getLang } from './i18n';

/** längere Begriffe zuerst, damit „Schlauchteil“ nicht als „Schlauch“ + „teil“ übersetzt wird */
const WORDS: [string, string][] = [
  ['Lösehilfe für Stecker', 'Release tool for plugs'],
  ['Anschlussplatte', 'Port plate'],
  ['Schlauchplatte', 'Hose plate'],
  ['Lösehilfe für Kupplung', 'Release tool for couplings'],
  ['Geräteanschluss', 'Device connection'],
  ['Geraeteanschluss', 'Device connection'],
  ['Übergang zum Gerät', 'Transition to device'],
  ['Übergang zu Ende', 'Transition to end'],
  ['Klappen-Gehäuse', 'Flap housing'],
  ['Welle mit Hebel', 'Shaft with lever'],
  ['Sicherungsclip', 'Retaining clip'],
  ['Klappe', 'Flap'],
  ['Schieber-Unterteil', 'Gate lower part'],
  ['Schieber-Oberteil', 'Gate upper part'],
  ['Schieberplatte', 'Gate plate'],
  ['Verschlusskappe', 'Cap'],
  ['Maschinenadapter', 'Machine adapter'],
  ['Schlauchkupplung', 'Hose coupling'],
  ['Schlauchbecher', 'Hose cup'],
  ['Schlauchhaken', 'Hose hook'],
  ['Kabelclip', 'Cable clip'],
  ['Schlauchkopf', 'Hose head'],
  ['Schlauchteil', 'Hose part'],
  ['Verbinder', 'Connector'],
  ['Lippendichtung', 'Lip seal'],
  ['Probestück', 'Test piece'],
  ['Düsenköcher', 'Nozzle quiver'],
  ['Düsenrand', 'Nozzle rim'],
  ['Einführfase', 'Lead-in chamfer'],
  ['Anschlagring', 'Stop collar'],
  ['Klemmrippen', 'Crush ribs'],
  ['Rändelung', 'Knurl'],
  ['Stopfen', 'Stopper'],
  ['Knickschutz', 'Kink guard'],
  ['Kappenboden', 'Cap bottom'],
  ['Öse', 'Eye'],
  ['Wandplatte', 'Wall plate'],
  ['Wandhalter', 'Wall clip'],
  ['Druckhilfe', 'Print aid'],
  ['Nebenluft', 'Air bleed'],
  ['Formstück', 'Block'],
  ['Textfeld', 'Label field'],
  ['Drehring', 'Swivel ring'],
  ['Rohrteil', 'Pipe section'],
  ['Gehaeuse', 'Housing'],
  ['Gehäuse', 'Housing'],
  ['Übergang', 'Transition'],
  ['Abzweig', 'Branch'],
  ['Flansch', 'Flange'],
  ['Gewinde', 'Thread'],
  ['Anschluss', 'Connection'],
  ['Schlauch', 'Hose'],
  ['Gerät', 'Device'],
  ['Kupplung', 'Coupling'],
  ['Stecker', 'Plug'],
  ['Female', 'Coupling'],
  ['Male', 'Plug'],
  ['Gerade', 'Straight'],
  ['Absatz', 'Step'],
  ['Schieber', 'Blast gate'],
  ['Muffe', 'Sleeve'],
  ['Zapfen', 'Spigot'],
  ['Bogen', 'Bend'],
  ['Platte', 'Plate'],
  ['Kappe', 'Cap'],
  ['Rohr', 'Pipe'],
  ['Teil', 'Part'],
  ['Ende', 'End'],
  ['Düse', 'Nozzle'],
  ['Original', 'Original'],
  ['oben', 'top'],
  ['unten', 'bottom'],
  ['innen', 'inner'],
  ['außen', 'outer'],
  ['für', 'for'],
];

/** Name für den Export in der gewählten Sprache */
export function exportName(name: string): string {
  if (getLang() !== 'en') return name;
  let s = name;
  for (const [de, en] of WORDS) s = s.split(de).join(en);
  // Maße in Namen (z. B. Probestück „Rohrteil 29,3-33,3x30“) mit Dezimalpunkt
  return s.replace(/(\d),(\d)/g, '$1.$2');
}
