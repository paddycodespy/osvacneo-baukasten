# Entwicklung

Hinweise für Entwickler. Die Übersicht für Anwender steht in der [README](../README.md).

## Wie der Baukasten funktioniert

Die Oberfläche ist mit Svelte gebaut. Die Teile berechnet OpenCascade (über replicad) als WebAssembly in mehreren Web Workern, alles im Browser und ohne Server. Die Vorschau zeigt three.js. Das Programm für Windows, macOS und Linux ist dieselbe Oberfläche in einem Tauri-Fenster.

Jeder Adapter ist eine Liste einzelner Teile, zum Beispiel Kupplung, Drehring, Gewinde und Beschriftung. Jedes Teil hat einen Schlüssel aus den Werten, von denen es abhängt. Ändert man nur einen Wert, wird nur das betroffene Teil neu berechnet, der Rest kommt aus dem Zwischenspeicher. Teure Teile werden auch im Browser gespeichert, damit ein Adapter beim nächsten Öffnen schnell wieder da ist.

### Gespeicherte Teile und Updates

Teure Teile (Kupplung, Stecker, Rändelung, Textfelder, Gewinde, Rohr, Lösehilfe) speichert der Browser dauerhaft (IndexedDB, `src/lib/worker/cad.worker.ts`). Damit nach einem Update keine veraltete Geometrie erscheint, steckt im Schlüssel eine Prüfsumme des Codes:

- Teile mit Herkunft (`src` in `assemblies.ts`, z. B. `src: SRC_F` für die Kupplung): Prüfsumme nur über die genannten Module in `src/lib/osvac` samt allem, was sie importieren (`scripts/lib/geom-modules.ts`, beim Build als `__GEOM_MODULES__`), über die Schrift, `package-lock.json` und den Quelltext der `make`-Funktion. Ein Update, das andere Dateien ändert (neuer Halter, Texte in `assemblies.ts` …), lässt diese Teile im Speicher. Damit der Quelltext von `make` stabil bleibt, kürzt der Build im Worker keine Namen.
- alle anderen Teile: Prüfsumme über den ganzen Geometrie-Code wie bisher (`__GEOM_VERSION__`).

Regeln für Teile mit Herkunft:
- `make` ruft nur Funktionen auf, die `assemblies.ts` aus den genannten Modulen (oder deren Importen) importiert, dazu Methoden wie `.translate()`. Keine lokalen Hilfsfunktionen aus `assemblies.ts` (z. B. `t(…)` zum Verschieben): ändert man sie, bliebe der Schlüssel gleich. `npm run test:keys` prüft das.
- Wer `make` durch eine Hülle ersetzt (Verschieben, Drehen), nimmt `rewrap` (wie `placedPart`). Ohne `rewrap` fällt das Teil sicher auf die globale Prüfsumme zurück.
- Alle Werte, die `make` benutzt, gehören wie immer in den Schlüssel (`dep`).

Ein Adapter besteht wie in Fusion aus mehreren Körpern, die sich berühren oder überlappen. Der Slicer verschmilzt sie beim Laden.

Die genaue Geometrie der einzelnen Teile steht im Code unter `src/lib/osvac/`, jeweils am Anfang der Datei und an den Funktionen.

## Lokal starten

Voraussetzung ist Node.js 22 oder neuer.

```bash
npm ci
npm run dev        # Entwicklungsserver auf http://localhost:5173
npm run build      # fertige Website in dist/
npm run preview    # dist/ ansehen auf http://localhost:4173
```

`dist/` läuft mit jedem Webserver, aber nicht per Doppelklick als `file://`, weil Browser dort keine Web Worker und kein WebAssembly laden.

## Wo was liegt

```
src/
  App.svelte            Gerüst der App
  lib/app.svelte.ts     Zustand aller Schritte
  components/           Oberfläche (Schritte, Freiform-Aufbau, Skizzen)
  lib/i18n.ts           Texte deutsch/englisch (t), Sprache
  lib/osvac/            Geometrie der Teile (params.ts enthält die Formeln aus Fusion)
  lib/worker/           Berechnung im Web Worker, 3MF-Export, Filamentschätzung
  lib/cad.ts            verteilt die Teile auf die Worker, Export STL/STEP/3MF
scripts/                Prüfungen und Hilfsskripte
src-tauri/              Programm für Windows, macOS und Linux
docs/                   Anleitung, Installation, diese Datei
tools/fusion/           Abgleich mit dem Fusion-Original
tools/druck/            Schichtprüfung für die Druckbarkeit (Python)
.github/workflows/      Tests, Installer, Release
```

## Prüfungen

| Befehl | Prüft |
|---|---|
| `npm run check` | Typen |
| `npm run test:keys` | Zwischenspeicher liefert gleiche Körper |
| `npm run test:freeform` | Freiform-Vorlagen, Formen, Extras, Flansch, Schieber |
| `npm run test:geometry` | alle Adaptertypen mit Grenzwerten |
| `npm run test:sketches` | Beschriftungen in Skizzen überlappen nicht |
| `npm run test:ui` | Bedienabläufe im Browser |
| `npm run test:sprache` | englische Oberfläche: Sprache erkennen und umschalten, englischer Dateiname, kein deutscher Text übrig, Skizzen auf Englisch ohne Überschneidungen |
| `npm run test:swivel` | druckoptimierter Drehring |
| `npm run test:bleed` | Ring des Nebenluft-Reglers |
| `npm run test:islands` | Druckbarkeit ohne Stützen |

`test:sketches`, `test:ui` und `test:sprache` brauchen vorher `npm run build` und Chrome, Chromium oder Edge. `test:bleed` und `test:islands` brauchen python3 mit trimesh, shapely, rtree, networkx und scipy (`pip install trimesh shapely rtree networkx scipy`; ohne networkx/rtree/scipy meldet `test:islands` falsche schwebende Stellen).

`test:islands` schneidet jeden Fall in Schichten von 0,2 mm (tools/druck/islands.py) und meldet Flächen ohne Verbindung zur Schicht darunter. Das Teil liegt dabei mit seiner Unterkante auf dem Druckbett; eine Druckhilfe darunter zählt nicht mit (bis Dezember 2026 begann die Prüfung fest bei z = 0, Teile unter z = 0 wurden dadurch gar nicht geprüft). Erlaubt sind nur gewollte Stellen, festgelegt in `allowFor` (scripts/islands.ts): Ein Eintrag mit `start:` erlaubt nur die erste Schicht des Körpers (der druckoptimierte Drehring und beim Stecker mit Schlauch die Unterkante des Gehäuses beginnen frei über dem Teil darunter), ohne `start:` den ganzen Körper (Außenring des Drehrings wie im Original: er hängt auch weiter oben flach über dem Spalt). Bei Probestücken mit zwei Ringen prüft der Test außerdem, dass sie sich nicht durchdringen.

Auf GitHub laufen alle Prüfungen von Hand (**Actions → Tests → Run workflow**) und vor jedem Release, zusammen etwa 20 Minuten. Bei einem normalen Push laufen sie nicht, nach größeren Änderungen also von Hand starten.

## Zwei Sprachen

Die App gibt es auf Deutsch und Englisch (englischer Name **osVAC neo Kit**). Beim ersten Start gilt die Sprache des Systems bzw. Browsers (`navigator.languages`): Deutsch, wenn die erste Sprache Deutsch ist, sonst Englisch. Der Knopf mit der Flagge neben hell/dunkel schaltet um und zeigt die aktuelle Sprache (Deutschland bzw. Großbritannien); die Wahl steht in `localStorage` unter `osvacneo-lang`. Das Repository (Code, Kommentare, README, Commits) bleibt deutsch.

- **Texte stehen als Paar im Code:** `t('Deutsch', 'English')` aus `src/lib/i18n.ts` (in `src/lib/osvac/` als `tr`, weil dort oft eine Variable `t` heißt). `i18n.ts` ist reines TypeScript und läuft auch im Worker und in Node-Skripten; reaktiv in der Oberfläche wird es über `src/lib/lang.svelte.ts`.
- **Konstanten auf Modulebene als Getter** (`get title() { return t(…) }`) oder Funktion, sonst stehen sie beim Laden fest und bleiben deutsch.
- **Namen der Körper bleiben intern deutsch** (Viewer, Überhang-Prüfung, `allowFor`); für Dateien übersetzt sie `exportName()` (`src/lib/partnames.ts`). Dateinamen, 3MF-Objektnamen und die Angaben in STL/STEP/3MF folgen der Sprache; der Worker bekommt sie mit jedem Auftrag (`PartRef.lang`).
- **Markierte Felder:** Die `fields` einer Meldung müssen genau dem `aria-label` des Zahlenfelds entsprechen, in beiden Sprachen mit demselben Paar (z. B. `nozzleFields()`, `MF` in app.svelte.ts, `secName()`).
- **Eingeprägte Schrift auf den Teilen bleibt fest** (Zahlen mit deutschem Komma, Beschriftungen wie „Drehring-Lösehilfe“), damit die Geometrie nicht von der Sprache abhängt.
- **Lizenzseite:** `scripts/licenses.py` schreibt `public/lizenzen.html` und `public/licenses.html` (Anmerkungen je Baustein als Paar deutsch/englisch, die deutschen Zeilen aus `lizenzen-programm.txt` ersetzt `RUST_EN`). `THIRD_PARTY_LICENSES.txt` und `lizenzen-programm.txt` bleiben deutsch.
- **„?“-Knöpfe** nie allein umbrechen: `<HelpToggle id=… text={t(…)} />` bzw. `Field` mit `help` setzen das letzte Wort und das „?“ in ein `.nw` (white-space: nowrap).
- **Zahlen** zeigt die Oberfläche mit dem Dezimalzeichen der Sprache (`fmt`, `NumberField`); Eingaben nehmen Komma und Punkt.

`npm run test:ui` und `test:sketches` laufen auf Deutsch (Browser auf `de-DE`), `npm run test:sprache` mit englischem Browser. Es geht alle Adaptertypen, Schritte, Auswahlen und Karten durch und meldet jeden Text, der noch deutsch aussieht. Neue Texte daher immer gleich als Paar schreiben.

## Anleitung

Die Anleitung in der App kommt aus `docs/anleitung.md`, die englische aus `docs/manual.md` (gleicher Aufbau, Begriffe wie in der englischen Oberfläche). `npm run docs` baut daraus `public/anleitung.html` und `public/manual.html`, die HTML-Dateien nicht von Hand ändern. Die Bilder liegen in `public/anleitung/`, mit englischer Oberfläche in `public/anleitung/en/`, und werden mit `npm run build && npm run docs:bilder` neu aufgenommen (einzelne Szenen: `npm run docs:bilder -- kontur duese`, nur eine Sprache: `--sprache=de` bzw. `--sprache=en`). Die Szenen bedienen die App auf Deutsch und schalten für jedes Bild kurz auf Englisch um.

**Bei jeder Änderung an der Oberfläche prüfen, ob die Anleitung betroffen ist.** Dann beide Anleitungen anpassen, betroffene Bilder neu aufnehmen und alles mit committen. Ein Eintrag im CHANGELOG reicht dafür nicht. Der Workflow „Tests“ warnt, wenn ein Bild nicht mehr zur App passt.

## Hinweis auf neue Versionen

`src/lib/update.svelte.ts` fragt 3 s nach dem Start `api.github.com/repos/paddycodespy/osvacneo-baukasten/releases/latest` ab (ohne Anmeldung, Grenze 60 Abfragen pro Stunde und IP-Adresse; Entwürfe und Vorabversionen liefert GitHub dort nicht). Ist der Tag neuer als `__APP_VERSION__` (Vergleich in `src/lib/update.ts`), zeigt `UpdateBanner.svelte` den Hinweis unter der Kopfzeile. Übersprungene Version im `localStorage` unter `osvacneo-update-skip`. Im Programm öffnet der Link über `lib/desktop.ts` den Standardbrowser; die Tauri-Einstellungen brauchen dafür nichts Neues (`csp` ist `null`, `opener:allow-open-url` erlaubt https).

Mit `npm run dev` und in automatisierten Browsern (`navigator.webdriver`) wird nicht gefragt, damit Prüfungen und Anleitungsbilder nicht vom Stand auf GitHub abhängen. `test:ui` setzt `window.__OSVAC_UPDATE_TEST__ = true` und beantwortet die Abfrage selbst (neuere, gleiche, ältere Version, keine Verbindung, Überspringen, Englisch).

## Abgleich mit Fusion

Die Standardteile sind gegen STEP-Exporte aus dem Fusion-Master osVAC neo v366 geprüft, in mehreren Größen und mit beiden Materialstärken. Alle Flächen liegen innerhalb von 0,1 mm am Original, nur die Schrift ist ausgenommen. Werkzeuge und Einzelheiten stehen in `tools/fusion/`.

Nicht nachgemessen sind Größen unter 25 und über 50 mm sowie ungewöhnliche Spaltmaße. Die Dichtnut-Füllung des Originals entfällt mit Absicht, damit eine Dichtung in die Kupplung passt.

## Programme bauen

- **Windows** (mit Rust und Visual Studio Build Tools): `npm run desktop:build`, zum Entwickeln `npm run desktop:dev`.
- **Linux** (Ubuntu/Debian): `sudo apt install libwebkit2gtk-4.1-dev libappindicator3-dev librsvg2-dev patchelf libxdo-dev`, dann `npx tauri build --bundles appimage,deb`.
- **macOS** wird auf GitHub gebaut.

Zum Testen lässt sich jeder Installer auf GitHub einzeln bauen: **Actions → Windows-Installer** (bzw. macOS-, Linux-Installer) **→ Run workflow**. Die Datei liegt dann unter **Artifacts**, ein Release entsteht nicht.

## Neue Version veröffentlichen

1. Version erhöhen in `package.json`, `package-lock.json`, `src-tauri/tauri.conf.json`, `src-tauri/Cargo.toml` und `src-tauri/Cargo.lock`. In `CHANGELOG.md` einen Abschnitt `## <Version>` anlegen.
2. Bei geänderten Abhängigkeiten die Lizenzdateien neu erzeugen (siehe unten).
3. Committen, pushen, dann den Tag setzen: `git tag v<Version> && git push origin v<Version>`.

Der Tag startet `release.yml`. Es prüft Versionsnummern, CHANGELOG und Lizenzdateien, lässt alle Tests laufen und baut die drei Installer (etwa 15–20 Minuten). Nur wenn alles grün ist, entsteht unter **Releases** die neue Version mit allen Dateien. Ein Tag mit Bindestrich (z. B. `v0.6.1-beta.1`) wird als Vorabversion veröffentlicht.

Schlägt etwas fehl, entsteht kein Release:
- Störung ohne Fehler im Code: im Lauf **Re-run failed jobs**.
- Fehler im Code: beheben, pushen, dann Tag löschen und neu setzen:
  `git tag -d v0.6.1 && git push origin :refs/tags/v0.6.1 && git tag v0.6.1 && git push origin v0.6.1`.
  Das geht nur, solange es zu dem Tag noch kein Release gibt. Sonst lieber eine neue Version.

## Lizenzen

Der Baukasten und alle damit erzeugten Teile stehen wie osVAC neo unter CC BY-NC-SA 4.0, siehe `LICENSE`. Die exportierten Dateien tragen Namensnennung und Lizenz in ihren Metadaten.

Die Lizenzen der Bausteine Dritter stehen in `public/lizenzen.html`. Nach neuen Abhängigkeiten die Dateien neu erzeugen und mit committen:

```bash
python3 scripts/licenses-rust.py   # nach Änderungen an src-tauri/Cargo.lock, braucht cargo
python3 scripts/licenses.py        # braucht npm ci
```

Vor jedem Release prüft `release.yml`, ob sie aktuell sind, und bricht sonst ab.
