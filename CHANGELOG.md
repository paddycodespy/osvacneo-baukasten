# Was ist neu

Änderungen je Version (in der App nicht mehr angezeigt).

## Unveröffentlicht

- **Kehrdüse (neu, Zubehör):** steht an der Wand auf dem Boden, Späne davorkehren und absaugen. Für ein senkrechtes HT50-Rohr. Fußschieber mit zwei Trittflächen, die man nur drücken muss (Schloss und Pfeil oben zeigen die Richtung), Öffnung 150 bis 300 mm breit (Standard 236), 25 mm hoch, unten offen ohne Kante. *Gitter* wahlweise: ohne, mit oder nur das Gitter zum Nachrüsten; die Führungen sind immer an der Düse. Die Rohrmuffe hat eine Nut für eine Moosgummi-Rundschnur Ø4 mm. Alle Teile ohne Stützen, die Düse steht beim Druck kopfüber. Noch nicht probegedruckt.
- **Anleitung:** Das Inhaltsverzeichnis links springt nicht mehr zurück, wenn man darin am Ende weiterscrollt, und die Seite rechts bewegt sich dabei nicht mehr mit.

## 0.15.0

- **Saugrüssel (neu, Zubehör):** beweglicher Rüssel aus Kugelgliedern, z. B. für die Säulenbohrmaschine. Zweiteilige Schelle für Säulen von Ø30 bis 150 mm (2 × M5 × 30, für den Rüssel 1 × M5 × 35, selbstsichernde Muttern), Kupplung oder Stecker, 2 bis 20 Glieder, vorne Ringhaube, Sichelhaube, Trichter oder Flachdüse. Der Durchgang folgt dem Anschluss. Die Hauben sind am Bohrer ab 14 mm hoch. Klemmung der Gelenke in „Passung“ einstellbar, dazu ein Probestück aus zwei Gliedern, auf denen Durchgang und Klemmung stehen. Alle Teile ohne Stützen. Die Gelenke sind an einzelnen Gliedern (PETG, Ø32) probegedruckt: Der Napf greift 12° unter die Kugel, der Standard von 0,05 mm Klemmung sitzt eher stramm. Der ganze Rüssel ist noch nicht gedruckt.
- **Drehring abschaltbar:** Bei *Kupplung ↔ Schlauch*, *Stecker ↔ Schlauch* und dem *Nebenluft-Regler* lässt sich unter dem Schlauchfeld *Schlauch drehbar (Drehring)* abwählen, für jeden Adapter einzeln. Dann sitzt dort ein massives Stück ohne Spalt, und der Schlauch dreht sich nicht mehr. Dateiname mit „ohne Drehring“.
- **Anschlag am Stutzen-Adapter:** Bei *Adapter kommt in die Öffnung* gibt es jetzt den Schalter *Rand außen, damit der Adapter nicht zu tief rutscht*, wie bisher schon in der Freiform. Der Rand steht 3 mm über, druckt ohne Stützen und macht den Adapter 5 mm länger; die Stecktiefe bleibt gleich. Die Maßskizze zeigt ihn mit an, auch in der Freiform. Dateiname mit „Anschlag“. Wunsch aus dem Forum (Adapter für HT-Rohr).
- **Bohrstaubfänger:** mehr Abstand zwischen dem Hinweis unter dem Loch und der Überschrift „Kupplung (F)“ bzw. „Stecker (M)“.

## 0.14.0

- **Bohrstaubfänger (neu, Zubehör):** liegt beim Bohren an der Wand, der Sauger hält ihn fest und saugt den Staub direkt am Bohrloch ab. Anschluss Kupplung oder Stecker, Loch für den Bohrer Ø8–30 mm. Schräger Hals (35° zur Wand, vom Bohrloch weg), Nut im Rand für eine Dichtung nach Wahl (z. B. Moosgummi-Rundschnur Ø4 mm). Gedruckt mit dem Anschluss unten und dem Fuß schräg oben, ohne Stützen: Decke innen als 45°-Satteldach, Bohrloch als Tropfen, Nut mit 45°-Flanken, unter dem Fuß ein Kegel am Hals.

## 0.13.0

- **Verschlusskappe (neu, Zubehör):** Stopfen für eine Kupplung und/oder Kappe für einen Stecker, Größen wie gewohnt, wahlweise mit flacher Öse für ein Band. Beide stehen beim Druck auf ihrem Boden, ohne Stützen; die Kappe hat die Nut für die Lippendichtung. Bisher gab es Verschlusskappen nur an der Magnet-Schnellkupplung.
- **Magnet-Schnellkupplung:** Die Verschlusskappe an der Anschlussplatte gibt es jetzt auch mit Öse, nach außen gerichtet; der Dateiname sagt dann „mit Kappe und Oese“.
- **Vorschau:** Nach dem Wechsel des Bauteiltyps startet die Ansicht wieder in der normalen Größe. Ein bloßer Klick ins Bild hielt vorher die alte Kamera fest, und ein größeres Modell wirkte herangezoomt.
- **Magnet-Schnellkupplung:** Im Hinweis unter den Teilen stand „{t('Magnete', 'Magnets')}“ statt „Magnete“.

## 0.12.1

- **Knickschutz je Adapter:** Der Schalter *Knickschutz am Schlauchende* gilt jetzt für *Kupplung ↔ Schlauch* und den *Nebenluft-Regler* getrennt. In 0.12.0 schaltete er bei beiden zugleich um.

## 0.12.0

- **Schnittansicht ohne Hinweis:** Der Kasten „Schnittansicht: nur hier aufgeschnitten …“ ist wieder weg; ausgeschaltet wird der Schnitt wie bisher mit dem Knopf *Schnitt*.
- **Vorschau passt sich wieder an:** Solange du die Ansicht nicht selbst gedreht oder gezoomt hast, wird sie bei jeder Änderung neu eingepasst (wie *Ansicht zurücksetzen*). Bisher blieb die Kamera vom ersten Modell stehen; ein größeres Modell oder ein größeres Druckbett wirkte dann herangezoomt. Hast du die Ansicht verändert, bleibt sie stehen, bis du *Ansicht zurücksetzen* drückst. Auch bei geänderter Fenstergröße wird neu eingepasst.
- **Weniger Abbrüche bei langen Sitzungen:** Stürzt OpenCascade in einem Rechen-Worker mit einem Speicherfehler ab, wird der Worker jetzt ersetzt und das Teil einmal neu berechnet. Bisher scheiterte danach jede weitere Berechnung in diesem Worker mit „ließ sich mit diesen Maßen nicht berechnen“, bis die Seite neu geladen wurde.
- **Knickschutz abschaltbar:** Bei *Kupplung ↔ Schlauch* und beim *Nebenluft-Regler* lässt sich der Trichter unter dem Schlauchgewinde abwählen (Schalter unter dem Schlauchfeld, Standard an). Ohne ihn wird der Adapter etwa 20 mm kürzer; die Gewinderippe endet unten wie bei *Stecker ↔ Schlauch* mit der senkrechten Schnittfläche des Originals. Dateiname mit „ohne Knickschutz“. *Stecker ↔ Schlauch* hat wie im Original keinen.

## 0.11.0

- **Schlauch ↔ Schlauch:** neue Karte unter *An den Schlauch*. Der Verbinder nimmt zwei Schläuche auf, jede Seite mit eigenem Durchmesser, eigener Steigung und Links-/Rechtsgewinde. Mit dem abschaltbaren *Kabelausgang* (Kabel Ø5 bis 10 mm) läuft das Netzkabel einer Maschine innen im langen Schlauch und kommt am Verbinder schräg heraus; eine Schlauchschelle oder ein Kabelbinder in der Rille hält es fest. Einteilig, ohne Stützen, gedacht für TPU. Idee aus dem Forum, mit echtem Schlauch noch nicht getestet.
- Druckbett: Derselbe Schlauchadapter mit anderer *Steigung* oder *Links-/Rechtsgewinde* galt als „bereits vorhanden“ und ließ sich nicht hinzufügen. Jetzt ist er ein eigener Eintrag.
- Versionsnummer in der Kopfzeile: steht jetzt auch auf Englisch direkt hinter *KIT* (vorher mit großer Lücke). Auf sehr schmalen Handys ist sie ausgeblendet, weil sie dort den Knopf zur Anleitung zusammendrückte.

## 0.10.0

- **Steigung des Schlauchgewindes einstellbar:** Bei den Schlauchadaptern und beim Nebenluft-Regler gibt es unter *Links-/Rechtsgewinde* das neue Feld *Steigung* (5 bis 16 mm). Standard bleibt 5 mm wie im Original, dort ändert sich nichts. Bei größerer Steigung wird die Gewinderippe breiter und das Schlauchteil länger, damit genug Windungen greifen (bei 12,8 mm: 2,5 Umdrehungen, 16,5 mm länger). Mit echtem Schlauch noch nicht getestet.
- **Versionsnummer** steht jetzt immer oben neben dem Logo, nicht nur im Schritt Download.
- **Einheitliche Breite in den Einstellungen:** Umschalter, Kästen und Texte gehen jetzt überall über die volle Breite; die Gewindetabelle und einige Umschalter waren schmaler.
- **Schnittansicht verständlicher:** *Schnitt* nimmt jetzt die Hälfte weg, auf die man gerade schaut, man sieht also sofort das Innere (bisher in der Ausgangslage die Außenseite). Beim Drehen bleibt es dabei; bisher sprang die Ansicht dabei manchmal auf die andere Hälfte. Solange der Schnitt an ist, steht ein Hinweis in der Vorschau, mit *Ganz zeigen* zum Ausschalten. *Ansicht zurücksetzen* wählt die Seite neu.
- **Absperrklappe:** Der Schieber einzeln hat jetzt zwei Bauarten. Neu ist die *Klappe*: Eine runde Klappe dreht sich mit einem Hebel um 90° im Rohr (Hebel nach vorne: zu, entlang des Rohrs: offen; zwei eingravierte Schlösser zeigen die Stellungen, in beiden rastet der Hebel hörbar ein). Sie braucht beim Bedienen keinen Platz neben dem Gehäuse, nur etwa ein Drittel des Filaments (Rohr Ø50: rund 45 g statt 130 g) und keine Schrauben im Gehäuse; die Schrauben der Wandplatte erreicht man auch mit angebauter Klappe von vorne. Offen stehen Welle und Klappe quer im Rohr, und ganz so dicht wie der Schieber mit seinen Dichtlippen ist sie nicht. Ab Rohr Ø25. Der bisherige Schieber bleibt unverändert und ist weiter die Voreinstellung.
- **Kabelclip:** neue Art in *Docks und Halter*. Ein Clip schnappt über den Saugschlauch und hält daneben das Netzkabel des Werkzeugs. Einstellbar sind Schlauch außen, Kabel-Ø und Anzahl (1 bis 10); alle Clips liegen flach auf einem Druckbett (höchstens 220 mm breit; passen nicht alle drauf, sagt ein Hinweis, wie viele passen), jeder als eigenes Teil im 3MF. Beide Ringe haben unten innen eine kleine Fase gegen den „Elefantenfuß“ der ersten Schicht.
- **Schneller nach Updates:** Gespeicherte Teile wie Kupplung, Stecker, Gewinde und Beschriftung bleiben nach einem Update erhalten, wenn sich an ihnen nichts geändert hat. Bisher wurde nach jedem Update alles beim ersten Mal neu berechnet. Nach diesem Update einmal noch nicht, danach schon.
- **Beschriftung etwas schneller berechnet** (gleiche Form, insgesamt rund 6 %, beim Stutzen-Rohr 10–15 %).

## 0.9.1

- **Sprache der Anleitung und der Lizenzseite per Flagge umschalten:** Oben rechts steht statt des Textlinks *English*/*Deutsch* jetzt ein runder Knopf mit der Flagge der aktuellen Sprache, wie in der App.

## 0.9.0

- **Hinweis auf neue Versionen:** Kurz nach dem Start fragt die App bei GitHub nach der neuesten Version. Ist sie neuer, erscheint unter der Kopfzeile ein Hinweis mit **Update herunterladen** (öffnet die Release-Seite im Browser), **Später** (bis zum nächsten Start) und **Diese Version überspringen** (meldet erst die nächste wieder). Heruntergeladen oder übertragen wird dabei nichts außer der Abfrage selbst; ohne Internet erscheint kein Hinweis. Gilt für das Programm und den im Browser gestarteten Baukasten. Der Hinweis kommt erst ab dieser Version, auf 0.9.0 also noch einmal von Hand aktualisieren.

## 0.8.1

- Schrift auf den Teilen: Zahlen stehen jetzt überall mit Punkt, wie auf Kupplung, Stecker und Rohrteil im Original (Schieber „Ø32.2“ statt „Ø32,2“, Lösehilfe „M34.5“ statt „M34,5“, Probestücke „Spiel 0.2“). Wörter folgen der Sprache: auf Englisch tragen die Probestücke „Clearance 0.2“ bzw. „Swivel 0.35“ und die Lösehilfe „Swivel release tool“ statt „Spiel“, „Drehring“ bzw. „Drehring-Lösehilfe“.
- Englische Exporte: In der 3MF-Datei hießen die Schlauchplatte und die Anschlussplatte der Magnet-Schnellkupplung sowie die Rändelungen noch deutsch, Maße in den Namen der Probestücke hatten ein Komma. Eine neue Prüfung geht alle Teilenamen durch.
- Hinweise aus der Berechnung (z. B. weggelassene Klemmrippen) und Fehlermeldungen erscheinen nach dem Umschalten der Sprache sofort in der neuen Sprache; vorher blieben sie bis zur nächsten Änderung in der alten.
- Programm für Windows, macOS und Linux: Der Fenstertitel folgt jetzt der Sprache („osVAC neo Kit“ auf Englisch); vorher blieb er „osVAC neo Baukasten“.
- Englische Anleitung: Das Beispiel für den Dateinamen lautete fälschlich „osVAC neo Kit M32F36“; die Datei heißt „osVAC neo M32F36“.

## 0.8.0

- **Englische Oberfläche (osVAC neo Kit):** Die App gibt es jetzt auch auf Englisch. Beim ersten Start gilt die Sprache des Systems bzw. Browsers: Deutsch, wenn es auf Deutsch eingestellt ist, sonst Englisch. Ein Knopf mit Flagge neben hell/dunkel zeigt die aktuelle Sprache und schaltet um; die Wahl bleibt gemerkt. Auf Englisch sind auch Dateinamen, die Namen der Objekte in der 3MF-Datei und die Angaben in den Dateien englisch, Zahlen erscheinen mit Punkt. Die eingeprägte Schrift auf den Teilen bleibt unverändert. Die Anleitung gibt es ebenfalls auf Englisch (`manual.html`, mit eigenen Bildern der englischen Oberfläche), ebenso die Seite mit den Lizenzen (`licenses.html`); oben auf jeder dieser Seiten führt ein Link zur anderen Sprache.
- Das „?“ für Erklärungen steht immer in derselben Zeile wie das letzte Wort davor; bei langen Beschriftungen rutschte es vorher allein in die nächste Zeile bzw. stand neben einem mehrzeiligen Text.
- **Probestück zum Testen der Passung:** Neuer Kasten im Schritt Download. Er bietet zum gewählten Adapter kleine Stücke an, mit denen sich die Passung prüfen lässt, bevor der ganze Adapter gedruckt wird: den unteren Teil der Kupplung mit Bajonett und Dichtnut (18 mm hoch), den vorderen Teil des Steckers mit den Nasen (16 mm hoch, Spitze oben, ohne Druckhilfe), beim Drehring (druckoptimiert oder wie im Original) beide Ringe mit Sockel und Bund, beim Stutzen-Adapter das Rohrteil ohne Anschluss und bei der Freiform den Geräteanschluss (Muffe oder Zapfen) ohne Formstücke. Neben jedem Stück steht, wie viel Material es braucht. Kupplung und Stecker gibt es immer beide in derselben Größe. Auf Kupplung, Stecker und Drehring steht das Spiel, auf dem Rohrteil die Maße. Alle gewählten Stücke kommen nebeneinander in eine Datei, jedes als eigenes Objekt.
- **Docks und Halter:** Neue Karte unter Zubehör mit vier Haltern für die Wand, alle für Senkkopfschrauben Ø4 mm und ohne Stützen druckbar: Dock für Stecker (1–4 Kupplungen auf einer Wandplatte, hinten geschlossen), Dock für Kupplungen (1–4 Stecker), Düsenköcher (1–3 Röhren mit Ablaufloch, Innen-Ø und Höhe einstellbar) und Schlauchhaken (Ablage nach Schlauch-Außen-Ø und Zahl der Windungen, Kanten der Ablage gerundet, Arm wird bei langer Ablage stärker, liegt beim Druck auf der Seite). Bei mehreren Docks ist der Platz dazwischen einstellbar, für dicke Schlauchenden oder breite Düsen.
- Interne Prüfung der Druckbarkeit erfasst jetzt auch die Schlauch-, Stutzen- und Magnet-Adapter und den Nebenluft-Regler (Einzelheiten in `docs/entwicklung.md`).
- **Anleitung und Hinweis zum Schutzring genauer:** „druckt ohne Stützen“ gilt nur an geraden Düsen und nach Bögen bis etwa 30°; bei stärkeren Bögen meldet die App weiter Stützen (ob ein Slicer dort ohne auskommt, ist nicht getestet).

## 0.7.2

Schutzring an der Saugdüse stabiler: Im Test aus dem Forum brach er in 0.7.1 am dünnen Ansatz ab.

- **Saugdüse, Schutzring und Rand mit Bürstennut stabiler:** Der Ring ist jetzt über die ganze Höhe (5 mm, mit Bürstennut 6 mm) voll dick, die glatte Schräge zur Wand sitzt darunter. In 0.7.1 lag die Schräge innerhalb des Rings, voll dick war er nur auf den letzten 0,5 mm an der Spitze; im Test aus dem Forum (PLA, 0,24 mm Schicht) brach er schon beim Einsetzen in einen Stecker am dünnen Ansatz ab (gemessen 0,74 mm am Ansatz, 1,44 mm oben). Die Neigung der Schräge richtet sich nach der Neigung des Düsenendes beim Druck: an einer geraden Düse 44° zur Mittellinie (Schräge 1,2 mm lang), nach einem Bogen entsprechend flacher, höchstens bis 15° (nach 45° Bogen 4,5 mm lang). Bei schräger Spitze folgt die Unterkante der Spitze, auf einer Seite wird die Schräge dadurch flacher; dafür wird sie um Ringdicke × tan(Schräge der Spitze) länger (Schutzring bei 30°: 0,7 mm). Die Schräge wird höchstens so lang, wie der Ring hoch ist (betrifft den breiten Rand der Bürstennut), und dort entsprechend steiler. Das gerade Stück an der Spitze muss um die Länge der Schräge länger sein; das Düsen-Formular rechnet das selbst ein, im Freiform-Aufbau gibt es eine Meldung mit Vorschlag.

## 0.7.1

Rückmeldungen aus dem Forum nach Drucktests: O-Ring-Vorschlag nach dem Außen-Ø, Lippendichtung mit Fuß entlang der Rundung (dichtet im Test vollständig) und ein Schutzring an der Saugdüse, der ohne Stufen druckt.

- O-Ring-Vorschlag im Kasten *Dichtung in der Kupplung* nach dem **Außen-Ø** statt nach dem Innen-Ø: außen so groß wie B (größter Ø der Nut) oder etwas größer, Schnur **3,5 mm** statt 4 mm, mit Beispielen in ganzen Millimetern (F32: 33 × 3,5 oder 34 × 3,5; F50: 51 × 3,5 oder 52 × 3,5). Hinweis, außen mit dem Messschieber nachzumessen, weil Händler unterschiedlich zählen. Grundlage ist ein Test aus dem Forum (F25 und F50, PLA, 0,2 mm Spiel): außen kleiner als B liegt der Ring hinten nicht an, so groß wie B oder etwas mehr sitzt er perfekt; ohne Dichtung hat die Verbindung Spiel, mit 3,5-mm-Ring sitzt sie fest, 4 mm wäre zu stramm.
- **Lippendichtung:** Der Fuß folgt außen der Rundung der Nut (unten anliegend, oben 0,1 mm Luft) statt unten einer 45°-Schräge mit Hohlraum dahinter; er liegt so überall an der Kupplung an und hält fester. Lippe und Maße der Lippe unverändert; am Modell geprüft (F15–F50, Spiel 0,1–0,5): der Ring berührt die Kupplung nicht. Anregung aus dem Forum.
- **Lippendichtung, Texte:** Sie dichtet durch die Vorspannung; die Aussage, die Außenluft drücke sie unter Sog fester an („je stärker der Sog, desto dichter“), ist entfernt, ebenso „lässt sich leicht eindrehen“. Neu der Hinweis, dass neues TPU leicht klebt und die Verriegelung die ersten Male schwerer geht. Druckhinweis nach dem Test aus dem Forum: 0,16 mm Schichthöhe, 0,4-mm-Düse, Füllung 100 %, Nahtposition „Zufällig“ (bei „Ausgerichtet“ Fehlstellen). Grundlage: Test aus dem Forum (dichtet vollständig; mit dem neuen Fuß kippt sie nicht mehr; Kupplung wie berechnet, D gemessen 3,61 mm statt 3,65 mm).
- **Saugdüse, Schutzring und Rand mit Bürstennut:** unten eine glatte Schräge (15° zur Mittellinie) statt Stufen von 0,6 mm, deren waagerechte Unterseiten der Slicer stützen wollte (Rückmeldung aus dem Forum, Breitdüse nach einem Bogen von 35°). Bei schräger Spitze folgen Unterkante und Schräge der Spitze als ein Körper (vorher in Streifen); das rechnet auch schneller. Bürstennut: Wo die Schräge am Nutgrund noch nicht bis an die Außenwand der Nut reicht, bleibt dort eine kleine Stufe stehen, sonst begänne die Außenlippe frei in der Luft. Die App zählt die Schräge als Überhang, wenn das Düsenende nach einem Bogen so schräg steht, dass sie steiler als 45° überhängt (bei 35° Bogen 50° zur Senkrechten).
- Prüfungen: `test:islands` mit zwei neuen Düsen (Breitdüse 150 × 20 nach 35°-Bogen mit Schutzring, Fugendüse 45° gebogen mit Schutzring und schräger Spitze).

## 0.7.0

Dichtung in der Kupplung: Maße der Dichtnut im Download und eine Lippendichtung aus TPU zum Herunterladen (Anregung aus dem Forum), dazu Feinschliff nach der Durchsicht der ganzen App.

- **Maße der Dichtnut** im Schritt *Download*: Bei jedem Adapter mit Kupplung zeigt der Kasten *Dichtung in der Kupplung* eine maßstäbliche Skizze und die Maße für eine eigene Dichtung: Bohrung über der Nut, größter Ø der Nut, Rundung außen (R1,95), Höhe an der Bohrung, Abstand der Steckerspitze vom Boden (unter Sog und ohne Sog), Durchgang und Auflagefläche der Steckerspitze, dazu ein passender O-Ring und wie stark er zusammengedrückt wird. Bei zwei Kupplungen verschiedener Größe je eine Tabelle (bei der Magnet-Platte auch für die Kupplung in der Kappe eines Steckers). Hinweise: gedruckt weicht die Nut etwas ab (Probering drucken), genau nachmessen lässt sie sich im STEP-Modell; die Werte gelten für einen Stecker mit demselben Spiel. Die Lage der Steckerspitze ist am Modell nachgemessen (F32, Spiel 0,2 und 0,4). Wunsch aus dem Forum (bisher half nur, eine Kupplung aufzuschneiden).
- Neu: **Lippendichtung aus TPU** im Kasten *Dichtung in der Kupplung* (Schritt *Download*), als eigene Datei (3MF, STL, STEP) für alle Kupplungen des Adapters. Lippendichtung: Ein Fuß hält in der Hinterschneidung der Nut (unten 45°, 0,1 mm Luft zur Rundung), eine 0,8 mm dünne Lippe wächst innen schräg nach oben außen (mindestens 55° steil, druckt flach ohne Stützen) und legt sich von unten an die Steckerspitze. Die Außenluft kommt über den Spalt an der Bohrung unter die Lippe und drückt sie gegen den Stecker, unter Sog wird es also dichter; weil sich nur die Lippe biegt, lässt sich der Stecker leicht eindrehen. *Vorspannung der Lippe* 0,2–1,0 mm (Standard 0,5); die Lippe wird steiler, wenn sie sonst an die Bohrung käme. Skizze mit Ring, Maße und Gewicht (etwa 0,5–1,5 g). Am Modell geprüft: der Ring berührt die Kupplung nicht, der Stecker berührt nur die Lippe. Hinweise zu TPU (85A–95A), Einsetzen und Probedruck.
- Texte zur Dichtnut korrigiert: Der Sog zieht den Stecker kaum tiefer (bei 35 kPa etwa 35 N), maßgeblich ist, wie stark die Dichtung zusammengedrückt ist, wenn die Nasen oben in der Nut anliegen. Zeile E nennt den Spielraum der Nasen; die Skizze zeigt den Stecker in dieser Stellung.
- Dateinamen: „Spiel 0,3“ statt „Spalt 0,3“, wie in der Oberfläche („Spiel zwischen Stecker und Kupplung“). Beim Magnet-Adapter heißt das Spiel am Stutzen im Dateinamen jetzt „Stutzen 0,4“, damit es sich vom Spiel am Bajonett unterscheidet.
- *Größen* beim Stutzen: Die Tabelle „So wird das Rohrteil des Adapters“ zeigt die Werte mit Einheit (Ø29,3 mm statt 29,3).
- Der Kasten *Dichtung in der Kupplung* bleibt aufgeklappt, wenn man zwischen den Schritten wechselt.
- Schreibweise: „R0,5“ statt „R 0,5“ bei den Hinweisen zu gerundeten Ecken der eigenen Kontur, wie sonst Ø und R ohne Leerzeichen.
- Anleitungsbilder *kontur-foto-pruefen* und *kontur-fertig* (Schreibweise R0,5), *druckbett* (Dateiname mit „Spiel“) und *stutzen-fein* (Tabelle mit Einheiten) neu.
- Technik: three.js (3D-Vorschau) liegt in einer eigenen Datei, die Startdatei ist dadurch 450 statt 1040 kB groß; keine Datei mehr über 800 kB. `tsconfig.json` ohne veraltete Einstellung (moduleResolution node10, mit TypeScript 7 nicht mehr erlaubt). README: Ø und R ohne Leerzeichen, auf den aktuellen Stand gebracht (Dichtung in der Kupplung und Lippendichtung, Drehring druckoptimiert als Standard, Gewinde links oder rechts, Prüfungen und ihre Dauer).
- Prüfung der Anleitungsbilder auf GitHub vergleicht zwei dort aufgenommene Stände (aktuell und Stand der letzten Bilder) statt direkt mit den eingecheckten Bildern; vorher meldete sie wegen kleiner Unterschiede beim Zeichnen 45 Bilder fälschlich als veraltet. GitHub-Actions auf aktuelle Versionen (setup-python v6, upload-artifact v6).

## 0.6.1

Fehlerbehebungen und Feinschliff nach 0.6.0.

- **Dichtnut der Kupplung frei** bei *Kupplung → Stutzen*, in der Freiform (Kupplung an A, B oder C, auch bei der Saugdüse mit Kupplung) und an der Magnet-Anschlussplatte (Kupplung und Kappe für einen Stecker). Bisher füllte dort eine 45°-Schräge die Dichtnut unter dem Rand auf (wie beim Maschinenadapter im Original), sodass keine Dichtung hineinpasste und Nebenluft gezogen wurde. Jetzt ist die Kupplung innen überall wie beim Schlauchadapter (*Kupplung ↔ Schlauch*): Eine Dichtung lässt sich unter den Rand klemmen. Hinweis aus dem Forum.
- **Schnitt in der Vorschau** schneidet jedes Teil durch seine eigene Achse. Bei der Magnet-Schnellkupplung wurde bisher nur ein Teil (oder nur ein Streifen der Platte) geschnitten, weil die gemeinsame Ebene in der Mitte aller Teile lag; jetzt Adapter, Kupplung bzw. Platte mit Anschlüssen (Ebene durch alle Anschlüsse) und Verschlusskappen je für sich. Auch bei den übrigen Adaptern liegt der Schnitt jetzt genau auf der Achse (vorher je nach Nasen und Beschriftung etwas daneben).
- Neue Prüfung `npm run docs:pruefen`: nimmt alle Anleitungsbilder neu auf und nennt die, die nicht mehr zur App passen. Läuft auch in den Tests auf GitHub (nur Warnung, die neuen Bilder liegen als Artefakt bei).
- Prüfungen im Browser (`test:ui`, `test:sketches`, `docs:bilder`, `docs:pruefen`) finden Chrome, Chromium oder Edge selbst (Linux, macOS, Windows, auch den Browser von `npx playwright install chromium`); ohne Browser gibt es eine Anleitung statt eines Absturzes. `docs:pruefen` prüft Python mit Pillow und numpy vor der Aufnahme.
- Vorschau: Regel für die Zeichenfläche war ungültig (`:global` in app.css) und wurde beim Build verworfen; Warnung beim Build weg.
- Anleitung: Abschnitte in derselben Reihenfolge wie die Karten in Schritt 1 (Freiform und eigene Kontur nach den Stutzen-Adaptern, dann Zubehör, Magnet-Schnellkupplung zuletzt). Bilder von Schritt 1 und der Magnet-Schnellkupplung neu (neues Symbol und Name der Karte *Gerät ↔ Kupplung/Stecker*, Kontrollkästchen im einheitlichen Stil).
- Hilfetext „Spiel am Zentrierbund“: Satzbau korrigiert. Anleitung: Satz zum Kurznamen auf den Karten (z. B. *MxxFyy*) verständlicher.

## 0.6.0

Entwicklungsumgebung und Programm haben jetzt denselben Stand: Was bisher nur unter `npm run dev` zu sehen war, gibt es überall.

- Neu: **Magnet-Schnellkupplung Ø100** für große Geräte mit 100-mm-Absaugung. Maschinenadapter mit Schraubklemme (M5 × 25 und selbstsichernde Mutter) und Schlauchkupplung mit Links- oder Rechtsgewinde halten über je 8 eingedruckte Neodym-Magnete (10 × 3, 12 × 5 oder 15 × 3 mm) zusammen, ein Bund zentriert sie. Die Druckhinweise nennen die Höhe der Druckpause zum Einlegen der Magnete. Druckt ohne Stützen. Die Kupplung selbst ist ein eigenes System; an osVAC neo schließt sie über die Platten an (nächster Punkt). Anleitung mit eigenem Abschnitt.
- Magnet-Schnellkupplung Ø100 mit **kleineren Schläuchen** und **Anschlüssen von osVAC neo**. Bei *Gerät ↔ Schlauch* lässt sich statt der Kupplung Ø100 eine Schlauchplatte für einen oder zwei kleinere Schläuche wählen (15–60 mm, Gewinde von osVAC neo, je Schlauch links oder rechts, eigene Gewindetabelle); jeder Schlauch dreht sich auf einem druckoptimierten Drehring, der Becher trägt vorne „osVAC neo“ und den Durchmesser, hinten die Lizenz. Neue Karte *Gerät ↔ Kupplung/Stecker*: Platte mit einem oder zwei Anschlüssen (Kupplung oder Stecker, Größen gemischt), fest ohne Drehring, wahlweise mit Verschlusskappe (Stopfen bzw. Kappe) als eigenem Teil. Zwei Anschlüsse nur mit genug Luft dazwischen (Bajonett 15 mm, zwei Stecker 12 mm zwischen den aufgesteckten Kupplungen, Schläuche 8 mm), zu große Kombinationen sperrt die App. Flache Platten wie beim Vorbild (die Platte schließt die Bohrung Ø97 selbst, Löcher nur unter den Anschlüssen; Ringnut für den Bund), mit der Kontaktfläche unten gedruckt, ohne Stützen; etwa 45–50 mm hoch. Neue Prüffälle in `test:islands` und `test:ui`. Beide Karten haben eigene Symbole (Schlauch bzw. Platte mit Kupplung und Stecker).
- Neu und Standard: **druckoptimierter Drehring** am Schlauchadapter (Kupplung ↔ Schlauch, Stecker ↔ Schlauch) und am Nebenluft-Regler. Er dreht sich direkt nach dem Druck, auch mit PETG: Alle Flächen, die beim Druck nach unten zeigen, sind mindestens 45° steil, nichts hängt flach über einem Spalt, frei beginnt nur die schmale Spitze eines Rings (0,65 mm über dem anderen statt 0,4 mm, rund 15 statt 700 mm²). Spiel an den senkrechten Dichtflächen wie eingestellt, an den Schrägen 0,15 mm mehr (mindestens 0,45 mm). Der Ring an der Kupplung bzw. am Gehäuse sitzt innen, der am Schlauchteil außen als Hülse; beim Stecker ↔ Schlauch ist die Unterkante des Gehäuses 45° statt 35° steil. Der Schlauchadapter mit Kupplung wird 0,5 mm länger. Neue Prüfung `npm run test:swivel`. *Wie Original* bleibt in „Passung“ wählbar, dann steht „Drehring wie Original“ im Dateinamen; „Passung auf Standard“ stellt druckoptimiert ein. Wer die App schon benutzt hat, behält seine gespeicherte Wahl. Beim Drehring wie im Original ist das Standard-Spiel wieder 0,3 mm wie im Original (vorher 0,35 mm); gespeicherte Werte bleiben.
- Neu: **Rechtsgewinde** für Schlauchadapter (Kupplung ↔ Schlauch, Stecker ↔ Schlauch) und Nebenluft-Regler, in *Größen* unter dem Schlauchfeld wählbar. Standard bleibt das Linksgewinde wie im Original. Das Rechtsgewinde ist das Spiegelbild des Originalgewindes (gleiche Steigung, gleicher Anschnitt und Auslauf); im Dateinamen steht dann „Rechtsgewinde“.
- Schlauchadapter und Nebenluft-Regler: In *Größen* steht unter dem Schlauchfeld eine kleine Tabelle mit den Durchmessern des Gewindes (Gewindegrund und Rippen innen, jeweils am Eingang und hinten). So sieht man vor dem Druck, ob ein Schlauch mit dickerer Wand noch hineingeht: Sein Außendurchmesser sollte höchstens so groß sein wie der Gewindegrund am Eingang (Anregung aus dem Forum).
- Nebenluft-Regler: **Nebenluft-Ring druckoptimiert**. An den schrägen Flanken oben und unten ist der Spalt 0,15 mm weiter als das eingestellte Spiel (mindestens 0,45 mm), an der Innenfläche bleibt es wie eingestellt. Der untere Bund ist außen unter dem Anfang des Rings etwas abgesenkt: Die erste Schicht des Rings, die frei beginnt, liegt gut 1 mm über dem Bund statt knapp 0,5 mm. Die Griffzähne wachsen unten schräg aus dem Ring, statt flach in der Luft zu beginnen. Die Mulden der Raste haben etwas mehr Luft. Der Regler wird dadurch 0,4 mm höher (bei 0,2 mm Spiel 0,7 mm). Neue Prüfung `npm run test:bleed`.
- Exporte: Als Ersteller steht jetzt **osVAC neo Baukasten** in 3MF (Designer), STEP (Autor) und im STL-Kopf, statt Ludo Kerz bei jedem Teil. Die Namensnennung „Basiert auf osVAC neo von Ludo Kerz …“ und die Lizenz stehen wie bisher in der Beschreibung.

## 0.5.5

- Drehring am Schlauchadapter und am Nebenluft-Regler: Standard-Spiel wieder 0,35 mm (vorher 0,45 mm). Testdrucke mit PETG haben gezeigt, dass 0,45 mm nicht besser löst, aber deutlich mehr Fäden zieht. Sitzt der Ring nach dem Druck fest, hilft die Drehring-Lösehilfe. Wer die App schon benutzt hat, behält seinen gespeicherten Wert; „Passung auf Standard zurücksetzen“ stellt 0,35 mm ein.
- Eingaben werden beim Neuladen oder Schließen sofort gespeichert. Vorher konnte eine Änderung der letzten halben Sekunde verloren gehen.

## 0.5.4

- Programm unter Linux und macOS: Beim Start kam oft die Meldung „Ein Teil des Adapters ließ sich mit diesen Maßen nicht berechnen“, obwohl alles stimmte. Ursache: WebKit startete den Rechen-Worker doppelt, eine Kopie ohne geladenen CAD-Kern. Der Worker ist jetzt eine einzige Datei.

## 0.5.3

- Lizenzen: Die Seite „Verwendete Bausteine und ihre Lizenzen“ nennt jetzt auch alles, was nur im installierten Programm steckt: 355 Rust-Bausteine (Tauri u. a.) mit ihren Lizenztexten zum Aufklappen, dazu NSIS (Windows-Installer) und die AppImage-Laufzeit. Vollständig auch in `lizenzen-programm.txt`.

## 0.5.2

- Downloads für alle: Jede Version erscheint jetzt auf der Release-Seite von GitHub (Windows, macOS, Linux), herunterladen geht ohne GitHub-Konto. Dazu Prüfsummen in `SHA256SUMS.txt`.
- Neue Anleitung, um den Baukasten ohne Installation im Browser zu nutzen (`docs/im-browser.md`). README auf den aktuellen Stand gebracht.

## 0.5.1

- Programm unter Linux und macOS: Der Knopf „Anleitung“ und der Link „Verwendete Bausteine und ihre Lizenzen“ öffnen wieder ein eigenes Fenster (vorher passierte nichts).

## 0.5.0

- Installer einheitlich benannt: `osVAC-neo-Baukasten-0.5.0-Windows-Setup.exe`, `…-macOS.dmg`, `…-Linux.AppImage`, `…-Linux.deb`. Tests auf GitHub nur noch von Hand und bei Versions-Tags.
- Standard-Spiel nach Testdruck (Nebenluft F32H36, PETG): Drehring am Schlauch 0,45 mm statt 0,3 mm (bei 9 mm Materialstärke an der Kupplung 0,35 mm, mehr geht dort nicht), Nebenluft-Ring 0,35 mm statt 0,4 mm. Einstellbereiche unverändert.
- Anleitung: Bilder öffnen groß in der Seite (Klick oder Esc schließt), auch im Programmfenster. `npm run build` erzeugt die Anleitung jedes Mal mit.
- Kopfzeile: Knöpfe beim Darüberfahren mit weißem Rahmen und leicht aufgehellter Fläche statt Rot. Kein Pfeil mehr hinter „osVAC neo“ im Download.
- Anleitung: „nach oben“ springt an den Seitenanfang; das Inhaltsverzeichnis zeigt farbig, wo man gerade liest.
- Kopfzeile: „Anleitung“ als Knopf mit Buch-Symbol und Rahmen (auf schmalen Handys nur das Buch). Der Link zu osvacneo.de ist jetzt im Download bei „Basiert auf osVAC neo“.
- Anleitung in der App: Link „Anleitung“ in der Kopfzeile öffnet eine bebilderte Seite mit Inhaltsverzeichnis zu allen Adapterarten und Einstellungen (auch offline, hell und dunkel). Quelle `docs/anleitung.md`, Bilder werden mit `npm run docs:bilder` automatisch aufgenommen.
- Druckbett: Filament je Adapter und zusammen.
- Filamentangabe bei schnellen Änderungen schneller: veraltete Messungen werden übersprungen. Das „?“ steht nicht mehr allein in der nächsten Zeile.
- Startdatei rund 120 kB kleiner: Kontur-Versatz, SVG/DXF-Leser und Zeichenfenster werden erst bei Bedarf geladen.
- Lizenz-Seite folgt der dunklen Ansicht.
- Rückfragen: Neben-Knopf (z. B. „Abbrechen“, „Behalten“) mit eigener Fläche, auch in der dunklen Ansicht gut zu erkennen. Die Rückfrage bei der Saugdüse sieht aus wie die anderen (gelber Streifen links) und rollt ins Bild.
- Einheitliche Knöpfe: Rückfrage bei der Saugdüse, „Datei wählen …“, „Foto wählen …“, „Zeichnen …“, „90° drehen“ und „Spiegeln“ jetzt rund wie im Rest der App (Haupt-Knopf rot, Neben-Knopf mit Rahmen). Kästchen wie „andersherum“ stehen bündig; Auswahlen neben Zahlenfeldern (z. B. „Schräge über“) sitzen auf gleicher Höhe. Farben für Fehler, OK und Warnung vereinheitlicht (auch in der dunklen Ansicht).
- Saugdüse: Die Rückfrage „Freiform ersetzen?“ erscheint direkt beim geklickten Knopf. Bei „Eigene Form“ stand sie vorher ganz unten außer Sicht, sodass der Klick scheinbar nichts tat.
- Freiform: „Düse“ an Ende B ist nicht mehr wählbar (von Hand ließ sie sich nicht sinnvoll formen). Sie erscheint nur noch, wenn eine Saugdüse mit „In der Freiform weiterbauen“ übernommen wurde.
- Eigene Kontur: „Selbst zeichnen“ als dritte Möglichkeit neben „Datei laden“ und „Am Foto nachzeichnen“. „Datei wählen …“ im Browser ohne Dateifilter (manche Browser unter Linux öffneten sonst kein Fenster; die Endung wird beim Lesen geprüft). Beim Nachzeichnen stehen „Foto wählen …“ und „Anderes Foto …“ unter dem Hilfetext.
- Filamentangabe wie im Slicer: Das Teil wird in 0,2-mm-Schichten geschnitten (3 Wände, 5 Lagen oben, 3 unten, 15 % Füllung). Statt einer Spanne steht jetzt eine Zahl, abgeglichen mit Bambu Studio (Nebenluft 78 g, M36F36 40 g, Flansch D63 64 g; Abweichung unter 1 %). Die Meter Filament passen jetzt zur Grammzahl.
- Freiform, Form „Eigene“: Solange noch keine Kontur da ist, kein „Fehler beim Berechnen“ mehr. Stattdessen blauer Hinweis an der Karte, Status „Kontur fehlt noch“, in der Vorschau „Sobald die Kontur angelegt ist, erscheint hier der Adapter“. Download bleibt bis dahin gesperrt.
- Helle und dunkle Ansicht: Umschalter (Mond/Sonne) ganz rechts in der Kopfzeile. Start immer hell, die Wahl wird gemerkt.
- Texte: Auslassungspunkte einheitlich mit (geschütztem) Leerzeichen, z. B. „Ordner wählen …“, „Wird berechnet …“.
- Filamentangabe genauer: Volumen und Außenfläche des ganzen Teils (alle Körper vereinigt, manifold-3d) statt der Summe der Einzelkörper; vorher bis zu 25 % zu hoch.
- Druckhinweis bei mitgedruckten Ringen (Schlauchadapter, Nebenluft-Regler): Slicer-Meldung „schwebende Bereiche“ bzw. „fliegender Träger“ ist gewollt, keine Stützen einschalten.
- Freiform: Form „Eigene“ für Stutzen, die zu keiner Grundform passen. Kontur aus SVG- oder DXF-Datei laden, am Foto nachzeichnen (mit Lineal als Maßstab) oder selbst zeichnen; drehen, spiegeln, auf das gemessene Maß bringen, mit Prüfliste. Geht überall, wo es eine Form gibt (Gerät aufgesteckt, eingesteckt, Flansch, Übergang, Absatz). Die Kontur gilt mit Blick auf den Stutzen (von vorne). Zeichnen: Rückgängig (Strg+Z), Zoom mit zwei Fingern und Knöpfen, Rückfrage vor dem Verwerfen. Eingesteckt: Hinweis, wenn schmale Stellen in der Wand verschwinden. SVG mit <use> wird gelesen.
- Neu unter Zubehör: „Drehring-Lösehilfe“ nach Odul. Halter für Kupplungen (FxxHyy) und/oder für Stecker (MxxHyy), beschriftet wie im Original (M32 bzw. F32), Größen frei, stehend ohne Stützen gedruckt (15–20 % Füllung reicht).
- Download: Ordner wählbar („Speichern in … Ordner wählen …“, Standard bleibt „Downloads“, wird gemerkt). Im Programm auf allen Systemen, dazu „Im Ordner zeigen“; im Browser in Chrome und Edge (dort speichert „Speichern“ in der Liste wieder in den gewählten Ordner), sonst legt der Browser den Ordner fest.
- Freiform: Was nicht geht, ist ausgegraut (Grund im Tooltip): zweiter Schieber, zweiter Abzweig, Schieber oder Abzweig bei Düse an Ende B und „Düse“ bei Schieber oder Abzweig.
- Nebenluft-Regler: „In der Freiform weiterbauen“ (mit Rückfrage) und „Zurück zum Nebenluft-Regler“; in der Freiform muss er beim Drucken senkrecht stehen (Fehler mit Vorschlag „anderes Ende nach unten“), schräg würden Stützen den Ring festschweißen.
- Dateinamen enthalten auch das Spiel am Nebenluft-Ring („Ring 0,5“) und der Schieberplatte in der Freiform („Platte 0,4“), wenn es vom Standard abweicht.
- Drehring am Schlauchadapter: Standard bleibt 0,3 mm wie im Original, mit deutlichem Hinweis für PETG (0,35–0,5 mm) in „Passung“ und in den Druckhinweisen.
- Vorschau: vor dem ersten Modell ganzes Druckbett mit „Vorschau wird berechnet …“; Web-App startet schneller (Hauptdatei ohne CAD-Bibliothek, 1,26 → 0,93 MB).
- test:islands prüft auch Stutzen-Adapter und Schieber einzeln.
- Schritt 1: Verbindungen in Gruppen (osVAC neo untereinander, An den Schlauch, An ein Gerät, Zubehör, Eigener Aufbau).
- Neu: Verbindung „Saugdüse“. Düsenart wählen (Rundrohr, Fugendüse, Fugendüse gebogen, Breitdüse, Polsterdüse), Anschluss (Stecker oder Kupplung, Ø), Länge, Biegung bis 45°, Öffnung, Schräge der Spitze und Wandstärke einstellen. Extras: Schutzring, Nut für eine Bürstenleiste. Gedruckt stehend mit dem Anschluss unten, ohne Stützen. „In der Freiform weiterbauen“ übernimmt die Düse als Bausteine.
- Freiform: Ende B kann eine Düsenspitze sein (gerade oder schräg, Schräge über die breite oder schmale Seite, mit denselben Extras).
- Neu: Verbindung „Nebenluft-Regler“: kommt direkt auf den Schlauch. Unten Schlauchteil mit Gewinde (H) und Drehring für den Schlauch wie beim Schlauchadapter, oben Kupplung (Standard) oder Stecker, dazwischen Rohr mit drei Fenstern und mitgedrucktem Nebenluft-Ring (um 60° drehen = auf bis zu, stufenlos, Raste bei auf und zu). Spiel beider Ringe in „Passung“. Nicht mehr als Baustein in der Freiform.
- Saugdüse: „Zurück zur Düse“ in der Freiform, wenn sie aus der Saugdüse übernommen wurde; „In der Freiform weiterbauen“ fragt nach, bevor es einen eigenen Freiform-Aufbau ersetzt.
- Nebenluft-Regler: oberer Bund wächst vom Rohr aus (hing vorher frei über dem Ring), Raste bei „auf“ und „zu“, Kerben über den Fenstern, Spiel am Drehring standardmäßig 0,4 mm, Übergang zur Kupplung passt sich dem Größenunterschied an (keine Stützen mehr bei z. B. M25 → F50).
- Schutzring an der Düse: Stufen quer zur Düse statt parallel zur schrägen Spitze (hing vorher auf der tiefen Seite frei); nach einem Bogen meldet die App, wenn er Stützen braucht.
- Stützen-Prüfung der Freiform: Kupplungen und Stecker, die nach einem Bogen oder am Abzweig schräg stehen, zählen jetzt mit.
- Neue Prüfung `npm run test:islands` (Schichten wie im Slicer, braucht Python mit trimesh/shapely), auch auf GitHub.

## 0.4.1

- Schieber (einzeln und in der Freiform): Auflagen für Schraubenkopf und Mutter 2,4 statt 1,5 mm dick und mit Brückenhilfe gedruckt (gerade Brücken statt Kreise in der Luft), dadurch sauberer und fester; Schrauben M3 × 14 statt × 12. Kleine Schieber (um Ø15) mit nur einer Schraube je Seite, sonst berühren sich die Muttern.

## 0.4.0

- Neu: Programm für Linux (AppImage und .deb). Downloads landen jetzt auch unter macOS und Linux im Ordner „Downloads“.
- Freiform: Übergänge, die so stark gebogen sind, dass sich die Wand innen überschneiden würde, werden erkannt (Fehler mit Vorschlag „Länge auf … setzen“). Stutzen-Adapter: Hinweis mit Vorschlag, wenn das schräge Stück zwischen Anschluss und Rohrteil steiler als 45° ist.
- Im Download-Schritt bei Lizenz und Version: „osVAC neo Baukasten von paddycodespy“ mit Link auf das GitHub-Profil.
- Neu: Schieber einzeln (Absperrschieber, Blast Gate) für Rohre Ø15–60 mm außen, aus Unterteil und Oberteil mit vier Schrauben M3 und Muttern. Beide Teile werden mit der Muffe nach unten ohne Stützen und ohne Brücke über einem Schlitz gedruckt. Die Platte ist 4 mm dick; Dichtlippen um die Bohrung drücken leicht auf die Platte (gegen Falschluft, die Platte bleibt durch Reibung stehen). Das Rohr wird beidseitig in eine Muffe mit Anschlag gesteckt. Befestigung: ohne, Wandplatte mit vier Senklöchern, Schlüssellöcher oder eigener Wandhalter, alle für Rohr senkrecht oder waagerecht (Schlüssellöcher mit eigener Wahl der Lage); Wandabstand bis Rohrmitte wählbar (bis 50 mm mehr als direkt an der Wand). Spiel am Rohr und der Platte in „Passung“.
- Freiform: Schieber als neuer Baustein (rund, Richtung der Platte wählbar), Vorlage „Absperrschieber“. Wie beim Schieber einzeln verschraubt mit Dichtlippen; der Adapter wird am Schieber in zwei Teilen gedruckt, die jeweils auf ihrem Ende stehen. Die Platte ist ein eigenes Teil, wird flach daneben gedruckt, beide Enden sind Anschläge.
- Freiform: Abzweig als neuer Baustein (Y- oder T-Stück, Winkel 30–90°) mit eigenem Ende C (Kupplung, Stecker oder Gerät), Vorlage „Y-Abzweig 45°“. Innen ausgerundete Einmündung, ab 50° auch gebogen (Bogen-T) für bessere Strömung.
- Flansch: Lochbild „Dreieck“ (abgerundetes Dreieck mit 3 Löchern).
- Stützen-Prüfung auch für Stutzen-Adapter und Schieber (eigene Teile, kleine Stellen wie Lochdecken zählen nicht); Messskizze und eingravierter Ø beim Schieber; Spiel der Schieberplatte auch in der Freiform; Schieberplatte liegt in der Freiform vor dem Adapter (kleinere Grundfläche); eigene Formstücke mit gröberem Netz (0,02 mm, kleinere Dateien); Fehler aus dem Aufbau erscheinen nicht mehr doppelt.

## 0.3.0

- Neuer Name „osVAC neo Baukasten“ mit eigenem Symbol (vorher „osVAC neo Konfigurator“). Das Programm hat eine neue App-Kennung und installiert sich neben dem alten; das alte bitte deinstallieren. Der zuletzt bearbeitete Adapter wird im Programm nicht übernommen.
- Freiform: Flansch zum Anschrauben an Ende B. Löcher automatisch oder nach Maß (rechteckig mit Löchern je Seite oder rund mit Lochkreis), Nut für Dichtband 6, 9 oder 10 mm, Skizze, neue Vorlage „Flansch am Gehäuse“, Brim-Hinweis bei großen Platten.
- Meldungen nennen das Feld und den Grenzwert; ein Knopf „… auf … setzen“ übernimmt den passenden Wert, das Feld ist markiert.
- Die Druckhilfe gilt je Verbindung statt für die ganze App.
- Das Mehrfach-Druckbett bleibt nach dem Schließen oder Neuladen erhalten.
- Hinweise im Download führen mit einem Klick zum passenden Schritt.
- Vorschau: kein Flackern und keine schwarzen Striche mehr im Schnitt.

## 0.2.0

- Erste Testversion für Windows und Mac mit Freiform-Adaptern aus Bausteinen, Extras am Geräteanschluss und Stutzen-Adaptern.
