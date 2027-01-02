<!--
  Quelle der Anleitung in der App (public/anleitung.html).
  Nach Änderungen: „npm run docs“. Bilder neu aufnehmen: „npm run build && npm run docs:bilder“.
  Bitte bei jeder Änderung an der Oberfläche prüfen, ob Text oder Bilder angepasst werden müssen (siehe docs/entwicklung.md).
  Erlaubtes Markdown steht oben in scripts/anleitung.ts.
-->

# Anleitung

Mit dem osVAC neo Baukasten stellst du Adapter für das Absaugsystem osVAC neo selbst zusammen und lädst sie als Datei für deinen 3D-Drucker herunter. Du brauchst dafür kein CAD-Programm: Du wählst aus, gibst ein paar Maße ein und siehst das Ergebnis sofort in der 3D-Vorschau.

Diese Anleitung zeigt Schritt für Schritt, wie das geht, und erklärt alle Einstellungen. Über das Inhaltsverzeichnis springst du direkt zu dem Adapter, den du bauen möchtest.

[[INHALT]]

## So ist die App aufgebaut {#aufbau}

![Die App auf einen Blick](anleitung/uebersicht.webp)

1. **Die vier Schritte.** Jeder Adapter entsteht in vier Schritten: *Verbindung* (was für ein Adapter), *Größen* oder *Aufbau* (die Maße), *Passung* (wie stramm alles sitzt) und *Download*. Du kannst jederzeit auf einen Schritt klicken und zurückspringen.
2. **Einstellungen.** Rechts stehen die Einstellungen des gerade gewählten Schritts.
3. **Name des Adapters.** Links oben steht der Name, unter dem die Datei gespeichert wird, z. B. *M32F32* für Stecker 32 auf Kupplung 32. Darunter steht die Art des Adapters.
4. **Ansicht.** *Schnitt* schneidet das Modell in der Mitte auf, so siehst du das Innere. Ein zweiter Klick schaltet ihn wieder aus. Auf den Download hat der Schnitt keinen Einfluss. *Druckhilfe* blendet die kleinen Hilfsteile ein oder aus. *Ansicht zurücksetzen* dreht das Modell wieder in die Ausgangslage. Mit der Maus drehst du das Modell (linke Taste), verschiebst es (rechte Taste) und zoomst (Mausrad).
5. **Stand der Berechnung.** Hier steht, ob die App gerade rechnet, ob der Adapter fertig ist (*Bereit zum Download*) oder ob noch etwas fehlt.
6. **Maße und Material.** Höhe, größter Durchmesser und wie viel Filament (PETG) der Druck ungefähr braucht.
7. **Weiter.** Führt zum nächsten Schritt.
8. **Anleitung.** Öffnet diese Anleitung in einem eigenen Fenster.
9. **Hell oder dunkel.** Der Knopf mit dem Mond schaltet auf die [dunkle Ansicht](#darstellung), die Sonne wieder auf hell. Die App merkt sich deine Wahl.
10. **Sprache.** Die Flagge zeigt die aktuelle Sprache. Ein Klick schaltet zwischen Deutsch und Englisch um (siehe [Darstellung und Sprache](#darstellung)).

> Tipp: Die App speichert deine Eingaben automatisch im Browser bzw. im Programm. Wenn du sie schließt und wieder öffnest, ist alles noch da. Mit **Neu anfangen** (unten im Schritt *Verbindung*, sobald du etwas geändert hast) setzt du alles auf den Anfang zurück. Das Druckbett und fertige Dateien bleiben dabei erhalten.

### Was die Zeichen bedeuten {#begriffe}

- **Stecker (M)** – der Teil, der *in* etwas hineingesteckt wird (M wie *male*). Er hat außen kleine Nasen für den Bajonett-Verschluss.
- **Kupplung (F)** – der Teil, *in den* ein Stecker gesteckt wird (F wie *female*). Ein kurzer Dreh, und der Stecker sitzt fest.
- **Schlauch (H)** – ein Gewinde, auf das der Saugschlauch gedreht wird (H wie *hose*).
- **Die Zahl** dahinter ist der Innendurchmesser in Millimetern. *M32F36* ist also ein Stecker mit 32 mm auf eine Kupplung mit 36 mm. Die meisten Geräte und Schläuche nutzen 32 mm.
- **Stutzen** – das runde Rohrstück an einem Gerät (Säge, Schleifer, Sauger), an das der Schlauch kommt.
- **Spiel** – der kleine Abstand zwischen zwei Teilen, die ineinander passen sollen. Mehr Spiel: geht leichter, sitzt lockerer. Weniger Spiel: sitzt strammer.
- **Druckhilfe** – ein kleines Hilfsteil (in der Vorschau weiß), auf dem der Stecker beim Drucken steht. Nach dem Druck wird es abgebrochen.
- **Drehring** – ein Ring, der gleich mitgedruckt wird und sich danach frei dreht, z. B. damit sich der Schlauch nicht verdrillt.

## Schritt 1: Verbindung wählen {#verbindung}

Im ersten Schritt wählst du, was für einen Adapter du brauchst. Die Arten sind nach ihrem Zweck sortiert.

![Schritt „Verbindung“ mit allen Adapterarten](anleitung/verbindung.webp){klein}

- **osVAC neo untereinander:** [Stecker ↔ Kupplung](#stecker-kupplung) verbindet zwei Größen. *Kupplung einzeln* und *Stecker einzeln* sind nur der Verschluss, z. B. zum Einbau in eigene Konstruktionen.
- **An den Schlauch:** [Kupplung ↔ Schlauch und Stecker ↔ Schlauch](#schlauch) – zum Aufdrehen auf den Saugschlauch. [Schlauch ↔ Schlauch](#verbinder) verbindet zwei Schläuche, auf Wunsch mit Ausgang für ein Netzkabel.
- **An ein Gerät:** [Kupplung → Stutzen und Stecker → Stutzen](#stutzen) – für ein Gerät mit rundem Stutzen, den du selbst ausmisst.
- **Eigener Aufbau:** [Freiform](#freiform) – ein Adapter aus Bausteinen, z. B. für eckige Auslässe, Bögen, Abzweige oder Geräte mit ungewöhnlicher Form.
- **Zubehör:** [Saugdüse](#duese), [Nebenluft-Regler](#nebenluft), [Schieber einzeln](#schieber), [Drehring-Lösehilfe](#loesehilfe), [Verschlusskappe](#kappe), [Bohrstaubfänger](#bohrstaub), [Saugrüssel](#ruessel), [Kehrdüse](#kehrduese) und [Docks und Halter](#halter).
- **Magnet-Schnellkupplung Ø100:** [Adapter und Kupplung für 100-mm-Schläuche](#magnet), die mit eingedruckten Magneten zusammenhalten, auch mit [kleineren Schläuchen](#magnet-schlauch) oder [Kupplung/Stecker](#magnet-osvac). Ein eigenes System für Geräte mit 100-mm-Stutzen.

Rechts auf vielen Karten steht ein Kurzname, z. B. *MxxFyy* bei *Stecker ↔ Kupplung*. Die Buchstaben sagen, was an den Enden ist (siehe [Was die Zeichen bedeuten](#begriffe)), *xx* und *yy* stehen für die Durchmesser, die du im nächsten Schritt wählst. Nach diesem Kurznamen heißt später die Datei, z. B. *osVAC neo M32F36*.

## Stecker ↔ Kupplung {#stecker-kupplung}

Der einfachste Adapter: Er verbindet zwei Teile von osVAC neo, z. B. einen Schlauch mit Kupplung 36 und ein Gerät mit Stecker 32.

### Größen

![Größen für Stecker und Kupplung](anleitung/groessen-stecker-kupplung.webp){klein}

Wähle für die **Kupplung (F)** und den **Stecker (M)** je einen Durchmesser. Die Knöpfe 25 bis 50 sind die üblichen Größen. Andere Werte tippst du rechts in das Feld ein (von 15 bis 60 mm, auch mit Komma, z. B. 34,5).

Bei *Kupplung einzeln* und *Stecker einzeln* gibt es nur das eine Feld.

### Passung

![Passung: Spiel zwischen Stecker und Kupplung](anleitung/passung-stecker-kupplung.webp){klein}

**Spiel zwischen Stecker und Kupplung:** Standard sind 0,2 mm. Sitzt der Stecker nach dem Druck zu stramm, stell mehr Spiel ein. Wackelt er, weniger. Das Fragezeichen neben dem Namen blendet eine kurze Erklärung ein.

> Tipp: Drucke beim ersten Mal einen Adapter mit dem Standardwert und probiere ihn aus. Erst wenn er nicht gut sitzt, lohnt es sich, die Passung zu ändern. Mit dem [Druckbett](#druckbett) kannst du mehrere Varianten auf einmal drucken.

Wie es danach weitergeht, steht unter [Download](#download).

## Schlauchadapter {#schlauch}

*Kupplung ↔ Schlauch* (FxxHyy) und *Stecker ↔ Schlauch* (MxxHyy) werden auf den Saugschlauch gedreht. Der Schlauchteil sitzt in einem **Drehring**: Er dreht sich frei, damit sich der Schlauch beim Arbeiten nicht verdrillt.

![Kupplung ↔ Schlauch in der Vorschau](anleitung/schlauch-vorschau.webp)

### Größen

![Größen beim Schlauchadapter](anleitung/groessen-schlauch.webp){klein}

- **Kupplung (F)** bzw. **Stecker (M):** die Seite für osVAC neo.
- **Schlauch (H):** der Innendurchmesser des Schlauchs. Miss ihn innen oder schau in die Angaben deines Saugers. Viele Schläuche haben 32 oder 36 mm.
- **Links- oder Rechtsgewinde:** Standard ist *Linksgewinde* wie im Original. Je nach Hersteller ist die Drahtspirale im Schlauch aber auch rechtsherum gewickelt. Den Schlauch senkrecht halten und von außen auf die Spirale schauen: Steigt sie nach links an, ist es ein Linksgewinde, nach rechts ein Rechtsgewinde. Die Wahl gilt auch für den [Nebenluft-Regler](#nebenluft); beim Rechtsgewinde steht „Rechtsgewinde“ im Dateinamen.
- **Steigung:** der Abstand von einer Windung der Spirale zur nächsten. Miss ihn am besten über zehn Windungen und teile durch zehn. Standard sind 5 mm wie im Original, einstellbar bis 16 mm. Bei größerer Steigung macht die App die Gewinderippe breiter, damit sie die Rille des Schlauchs ausfüllt, und das Schlauchteil länger, damit mindestens 2,5 Umdrehungen greifen (bei 12,8 mm sind es 16,5 mm mehr). Auch diese Wahl gilt für den Nebenluft-Regler und steht im Dateinamen.
- **Gewinde:** Unter dem Schlauchfeld stehen die Durchmesser des Gewindes. Das Gewinde ist leicht konisch, am Eingang weiter als hinten. Der Schlauch passt, wenn sein **Außendurchmesser** höchstens so groß ist wie der *Gewindegrund am Eingang*. Schläuche mit gleichem Innendurchmesser sind außen oft verschieden dick: Ist deiner zu dick, stell einen etwas größeren Wert bei *Schlauch (H)* ein.
- **Schlauch drehbar (Drehring)** (beide Schlauchadapter und Nebenluft-Regler, für jeden einzeln): Standard an. Ohne Haken ist der Schlauchteil fest: Statt des Drehrings sitzt dort ein massives Stück ohne Spalt. Der Schlauch kann sich dann nicht mehr im Adapter drehen und dreht sich beim Verriegeln am Gerät mit. Fass dabei den Adapter an, nicht den Schlauch: Sonst kann sich der Schlauch je nach Drehrichtung aus dem Gewinde drehen. Die Einstellungen zum Drehring in *Passung* entfallen, der Dateiname bekommt „ohne Drehring“.
- **Knickschutz am Schlauchende** (Kupplung ↔ Schlauch und Nebenluft-Regler, für jeden einzeln): Standard an, wie im Original sitzt unter dem Gewinde ein Trichter, damit der Schlauch am Adapter nicht so leicht abknickt. Ohne ihn wird der Adapter etwa 20 mm kürzer, das Gewinde endet unten wie bei *Stecker ↔ Schlauch* (der hat keinen Knickschutz). Der Dateiname bekommt dann „ohne Knickschutz“.

### Passung

![Passung beim Schlauchadapter](anleitung/passung-schlauch.webp){klein}

- **Spiel zwischen Stecker und Kupplung:** wie bei [Stecker ↔ Kupplung](#stecker-kupplung).
- **Drehring:** Standard ist *Druckoptimiert*, eine eigene Form: Alle Flächen, die beim Druck nach unten zeigen, sind mindestens 45° steil, und nichts hängt flach über einem Spalt. Frei in der Luft beginnt nur die schmale Spitze eines Rings, 0,65 mm über dem anderen. So dreht sich der Ring direkt nach dem Druck, auch mit PETG. Der Ring an der Kupplung bzw. am Gehäuse sitzt dabei innen, der Ring am Schlauchteil liegt außen als Hülse darüber. Der Schlauchadapter mit Kupplung wird 0,5 mm länger. Mit Ersatzteilen des Originals passt er nicht zusammen. *Wie Original* hat die Form von osVAC neo; nimm sie, wenn du Teile mit dem Original tauschen willst.
- **Spiel am Drehring:** Der Ring wird gleich mitgedruckt. Ist das Spiel zu klein, klebt er fest. Standard sind 0,3 mm wie im Original. Beim druckoptimierten Drehring gilt der Wert für die beiden senkrechten Dichtflächen, an den Schrägen ist der Spalt 0,15 mm weiter, mindestens 0,45 mm (Spiel höchstens 0,5 mm). Sitzt der Ring nach dem Druck fest, hilft die [Drehring-Lösehilfe](#loesehilfe).
- **Materialstärke:** 9 mm statt 7 mm macht die Kupplung stabiler, sie wird dann außen 4 mm dicker.

> Hinweis: Nach dem Druck den Schlauchteil einmal gegen die Kupplung bzw. das Gehäuse drehen. Der druckoptimierte Drehring löst sich mit einem leichten Ruck. Der Ring in der Form des Originals braucht oft Kraft; sitzt er richtig fest, hilft die [Drehring-Lösehilfe](#loesehilfe).

## Schlauch ↔ Schlauch {#verbinder}

Verbindet zwei Schläuche fest miteinander, auch verschieden dicke. Mit **Kabelausgang** lässt sich das Netzkabel einer Maschine innen im Schlauch führen, so wie bei den Schlauchpaketen mancher Schleifmaschinen: Es hängt dann nicht mehr lose neben dem Schlauch.

![Schlauch ↔ Schlauch in der Vorschau](anleitung/verbinder-vorschau.webp)

Ein ganzes Schlauchpaket besteht aus: Sauger, kurzes Stück Schlauch, **Verbinder** (Kabel hinein), langer Schlauch mit dem Kabel innen, **Verbinder** (Kabel heraus), kurzes Stück Schlauch, Maschine. Beide Verbinder sind das gleiche Teil, nur umgekehrt montiert. Sind die kurzen Schläuche verschieden dick, lade für jedes Ende eine eigene Datei herunter.

![Größen beim Schlauchverbinder](anleitung/verbinder.webp){klein}

- **Mit Ausgang für ein Netzkabel:** abschalten für einen einfachen Schlauchverbinder.
- **Kabel-Ø:** 5 bis 10 mm. Der Ausgang ist 0,4 mm weiter als das Kabel. Darunter steht, wie viel vom Querschnitt des langen Schlauchs das Kabel belegt.
- **Unten: langer Schlauch:** die Seite, in der das Kabel läuft (A).
- **Oben: kurzer Schlauch:** die Seite, neben der das Kabel herauskommt (B). Beide Seiten haben eigene Werte für Durchmesser, Links-/Rechtsgewinde und Steigung, siehe [Schlauchadapter](#schlauch).

In *Passung* gibt es nur die Materialstärke. Drehring und Knickschutz hat der Verbinder nicht.

**Drucken:** mit Kabelausgang aus TPU (z. B. 95A), denn der Ausgang muss nachgeben, damit die Schelle ihn ans Kabel drücken kann. Mindestens 4 Wände, keine Stützen.

**Zusammenbauen:** Erst das Kabel ohne Stecker durch den langen Schlauch und den Ausgang ziehen, dann beide Schläuche eindrehen. Danach eine Schlauchschelle oder einen Kabelbinder in die Rille am Ausgang legen und festziehen, bis das Kabel nicht mehr rutscht, aber nicht gequetscht wird.

> Achtung: Am Kabel liegt Netzspannung. Nur ein unbeschädigtes, biegsames Kabel verwenden und den Stecker von jemandem anschließen lassen, der sich damit auskennt.

## Adapter auf einen Stutzen {#stutzen}

*Kupplung → Stutzen* und *Stecker → Stutzen* verbinden osVAC neo mit einem Gerät, das einen runden Absaugstutzen hat. Du misst den Stutzen mit einem Messschieber aus, die App baut den passenden Adapter.

![Adapter auf einen Stutzen in der Vorschau](anleitung/stutzen-vorschau.webp)

### Größen und Stutzen messen

![Stutzen am Gerät ausmessen](anleitung/groessen-stutzen.webp){klein}

1. Wähle oben die Größe der **Kupplung** bzw. des **Steckers**.
2. Wähle, wie der Adapter am Gerät sitzt:
   - **Adapter kommt über den Stutzen:** Der Adapter wird außen über den Stutzen geschoben. Miss den Stutzen *außen*.
   - **Adapter kommt in die Öffnung:** Der Adapter wird in eine Öffnung gesteckt. Miss die Öffnung *innen*.
3. Trage die Maße ein. Die Zeichnung zeigt, wo gemessen wird:
   - **Ø vorne:** Durchmesser an der vorderen Kante.
   - **Ø in der Tiefe:** Durchmesser dort, wo der Adapter enden soll. Viele Stutzen sind leicht kegelförmig. Ist er überall gleich dick, trägst du zweimal denselben Wert ein.
   - **Tiefe:** wie weit der Adapter über den Stutzen geht bzw. in die Öffnung reicht. 20 bis 30 mm halten gut.
4. Nur bei „in die Öffnung“: Mit **Rand außen, damit der Adapter nicht zu tief rutscht** bekommt der Adapter einen Anschlag, der auf der Kante der Öffnung aufsitzt. Praktisch bei Rohren (z. B. HT-Rohr), in denen der Adapter sonst ganz verschwinden könnte.

Passt etwas nicht zusammen (z. B. der Stutzen ist kleiner als der Anschluss), erscheint ein gelber Hinweis mit Knöpfen, die das Problem mit einem Klick beheben.

### Feineinstellungen

Unter **Feineinstellungen** (meist nicht nötig) findest du:

![Feineinstellungen beim Stutzen](anleitung/stutzen-fein.webp){klein}

- **Luft (Zugabe):** etwas Spiel, damit der Adapter passt. Geht er nicht drauf bzw. hinein: Wert erhöhen. Sitzt er zu locker: verringern, bis 0.
- **Wandstärke:** Dicke der Wand am Rohrteil. 3 mm sind stabil.
- **Übergangslänge:** Länge des schrägen Stücks zwischen Anschluss und Rohrteil. Länger ist flacher und lässt sich besser drucken.
- **3 Löcher für Schrauben:** Mit kleinen Senkkopfschrauben (Ø4 mm) hält der Adapter zusätzlich am Stutzen.
- **Klemmrippen:** schmale Rippen, die sich beim Aufstecken etwas zusammendrücken. Hilft, wenn der Stutzen nicht genau rund ist.
- **Schlitze für eine Schlauchschelle:** Eine Schelle außen drückt den Adapter fest auf den Stutzen (nur bei „über den Stutzen“).

Die kleine Tabelle darunter zeigt, wie weit das Rohrteil am Ende innen und außen wird.

> Tipp: Für Geräte mit eckigem oder ungewöhnlichem Auslass nimm die [Freiform](#freiform). Dort gibt es auch einen [Flansch zum Anschrauben](#flansch) und [eigene Konturen](#kontur).

## Freiform {#freiform}

Mit der Freiform baust du Adapter, die es so nicht fertig gibt: eckige Hauben, Bögen, versetzte Anschlüsse, Abzweige, Flansche zum Anschrauben oder einen Anschluss in der genauen Form deines Geräts. Der Adapter wird aus **Bausteinen** zusammengesetzt, vom **Anschluss A** bis zum **Ende B**.

![Freiform: Winkel 90° in der Vorschau](anleitung/freiform-vorschau.webp)

### Vorlagen

![Vorlagen als Startpunkt](anleitung/freiform-vorlagen.webp){klein}

Am einfachsten startest du mit einer Vorlage und passt sie an:

- **Winkel 90°:** Kupplung, Bogen, Stecker.
- **Rechteckige Haube:** für eckige Auslässe.
- **Versatz mit Knick:** geschwungen, mit Anschlag.
- **Gerade auf Stutzen:** einfacher Anfang für ein Gerät.
- **Flansch am Gehäuse:** zum Anschrauben an eine Gerätewand.
- **Y-Abzweig 45°:** zwei Abgänge an einem Anschluss.
- **Absperrschieber:** Schieber zwischen zwei Steckern, in zwei Teilen gedruckt.

Hast du schon etwas geändert, fragt die App, bevor eine Vorlage deinen Aufbau ersetzt.

### Der Aufbau als Kette

![Der Aufbau: Anschluss A, Bausteine, Ende B](anleitung/freiform-aufbau.webp){klein}

Unter den Vorlagen steht dein Adapter als Kette von Karten. Ein Klick auf eine Karte klappt sie auf:

- **A – Anschluss A:** der Anschluss von osVAC neo, Kupplung (F) oder Stecker (M) mit Größe.
- **1, 2, 3 … – Bausteine:** die Formstücke dazwischen. Mit den Pfeilen verschiebst du einen Baustein näher zu A oder B, mit × entfernst du ihn.
- **B – Ende B:** das andere Ende, entweder wieder ein Anschluss von osVAC neo oder das [Gerät](#ende-b-am-geraet).
- **Baustein hinzufügen:** Knöpfe für neue Bausteine.

Ein **Ausrufezeichen** an einer Karte zeigt einen Hinweis: rot heißt, so geht es nicht (der Download ist gesperrt), gelb ist eine Warnung, blau heißt, es fehlt noch eine Eingabe.

### Die Bausteine

![Ein Bogen, aufgeklappt](anleitung/freiform-bogen.webp){klein}

- **Gerade:** ein gerades Stück, macht den Adapter länger.
- **Bogen:** lenkt um, z. B. um 90°. Einstellbar sind Winkel, Radius und Richtung.
- **Übergang:** ändert die Form fließend, z. B. von rund auf eckig. Er kann dabei auch versetzen, knicken und drehen (*Versetzen, knicken, drehen*).
- **Absatz:** wechselt die Form auf kurzem Weg, z. B. als Anschlag.
- **Abzweig:** ein zweiter Abgang (Y oder T) mit eigenem **Ende C**. Einstellbar sind Winkel, Richtung und Durchmesser.
- **Schieber:** eine Platte zum Auf- und Zumachen. Mit Schieber wird der Adapter in zwei Teilen gedruckt und verschraubt.

Bausteine mit Formwechsel haben eine **Form am Ende**: *Kreis*, *Ellipse*, *Langloch*, *Rechteck*, *D-Form*, *Trapez*, *Dreieck* oder *Eigene* ([eigene Kontur](#kontur)). Die Skizze neben den Feldern zeigt, welches Maß was ist.

Unter **Wandstärke** (unten im Aufbau) stellst du die Wanddicke aller Bausteine ein; der Standard passt meistens.

### Ende B am Gerät {#ende-b-am-geraet}

![Ende B: Gerät mit rechteckiger Öffnung](anleitung/freiform-ende-b.webp){klein}

Ist Ende B ein **Gerät**, wählst du, wie der Adapter dort sitzt:

- **Über den Stutzen:** der Adapter geht außen über den Anschluss des Geräts.
- **In die Öffnung:** der Adapter steckt in einer Öffnung.
- **Mit Flansch:** der Adapter wird [an die Gerätewand geschraubt](#flansch).

Darunter wählst du die **Form** des Stutzens bzw. der Öffnung (Kreis, Ellipse, Langloch, Rechteck, D-Form, Trapez oder [Eigene](#kontur)) und trägst die Maße ein. Die Skizze zeigt, welcher Buchstabe welches Maß ist, z. B. B = Breite, H = Höhe, R und r = Eckradien oben und unten. **Tiefe** ist, wie weit der Adapter über den Stutzen geht.

- **Extras:** Klemmrippen, Löcher für Schrauben und eine Aussparung (z. B. für einen Hebel oder ein Kabel am Gerät).
- **Feineinstellungen:** Luft (Zugabe) und Übergang, meist nicht nötig.

![Rechteckige Haube in der Vorschau](anleitung/freiform-haube.webp)

### Flansch zum Anschrauben {#flansch}

![Einstellungen des Flanschs](anleitung/freiform-flansch.webp){klein}

Mit Flansch wird der Adapter mit einer Platte an das Gehäuse geschraubt. Du misst die **Öffnung** im Gerät innen und stellst **Rand** (wie weit die Platte über die Öffnung hinausgeht) und **Dicke** der Platte ein. Die Löcher für Senkkopfschrauben M4 verteilt die App automatisch. Der Flansch liegt beim Drucken unten auf dem Bett, so geht es ohne Stützen.

- **Extras:** eine Nut für ein Dichtband, damit der Flansch dicht anliegt.
- **Feineinstellungen:** ein eigenes **Lochbild** nach Maß (z. B. passend zu vorhandenen Löchern im Gerät) und die Länge des Übergangs.

![Flansch am Gehäuse in der Vorschau](anleitung/freiform-flansch-vorschau.webp)

### Abzweig und Schieber

![Y-Abzweig 45°](anleitung/freiform-abzweig.webp)

Mit einem **Abzweig** bekommt der Adapter ein drittes Ende C, z. B. um zwei Geräte an einen Schlauch zu hängen.

![Absperrschieber aus der Freiform, in zwei Teilen](anleitung/freiform-schieber.webp)

Mit einem **Schieber** wird der Adapter geteilt und in zwei Teilen gedruckt. Das Spiel der Platte stellst du in *Passung* ein.

### Was liegt beim Drucken unten?

Unten im Aufbau wählst du, welches Ende auf dem Druckbett steht. Die Vorschau zeigt das Teil genau so, wie es gedruckt wird. Am besten steht das Ende unten, das flach ist und eine große Fläche hat.

### Hinweise und Vorschläge

![Hinweis mit Knopf zum Beheben](anleitung/freiform-hinweis.webp){klein}

Die App prüft den Aufbau laufend. Ist etwas nicht druckbar oder passt nicht zusammen, erscheint an der Karte ein Hinweis. Im Bild ist der Radius des Bogens zu klein. Oft gibt es Knöpfe, die das Problem mit einem Klick lösen, hier *Radius auf 20 mm setzen*.

## Eigene Kontur {#kontur}

Hat dein Gerät einen Auslass mit ungewöhnlicher Form, wählst du in der Freiform bei der Form **Eigene**. Dann gibt es drei Wege zur Kontur:

![Drei Wege zur eigenen Kontur](anleitung/kontur-auswahl.webp){klein}

- **Datei laden:** eine SVG- oder DXF-Datei, z. B. aus Inkscape, Fusion oder FreeCAD. Maße in mm.
- **Am Foto nachzeichnen:** ein Foto des Auslasses mit einem Lineal daneben.
- **Selbst zeichnen:** Punkte auf ein Millimeterraster setzen, z. B. nach Messschieber.

Solange noch keine Kontur da ist, zeigt die App einen blauen Hinweis und rechnet noch nicht.

### Am Foto nachzeichnen

1. **Foto wählen.** Fotografiere den Auslass möglichst genau senkrecht von oben und mit etwas Abstand (Zoom), mit einem Lineal in derselben Ebene daneben. Schräg fotografiert wird die Kontur verzerrt.
2. **Maßstab setzen.** Klicke auf zwei Marken des Lineals (z. B. 0 und 5 cm) und trage ein, wie weit sie auseinander liegen (hier 50 mm). Die Punkte lassen sich danach noch verschieben.

   ![Maßstab am Lineal setzen](anleitung/kontur-foto-massstab.webp)

3. **Umriss anklicken.** Klicke rund um den Auslass auf jede Ecke. Die gestrichelte Linie zeigt, wie sich der Umriss schließt. Rechts siehst du die Lage des gewählten Punkts und kannst einer Ecke einen Radius geben (*Ecke runden R*).

   ![Umriss nachzeichnen](anleitung/kontur-foto-umriss.webp)

4. **Prüfen.** Die App zeigt die gemessene Größe. Miss zur Sicherheit mit dem Messschieber nach: Unter *Breite laut Messschieber* trägst du das echte Maß ein, dann wird die Kontur passend vergrößert oder verkleinert. Stimmt alles, klicke auf **Übernehmen**.

   ![Kontur prüfen und übernehmen](anleitung/kontur-foto-pruefen.webp)

### Selbst zeichnen und bearbeiten

![Punkte auf dem Millimeterraster](anleitung/kontur-zeichnen.webp)

Beim Selbstzeichnen klickst du die Ecken auf ein Millimeterraster, z. B. nach Maßen vom Messschieber. So geht's, hier wie beim Foto:

- **Punkt setzen:** auf die Fläche klicken.
- **Punkt verschieben:** ziehen, oder rechts X und Y genau eintragen.
- **Punkt einfügen:** Doppelklick auf eine Linie.
- **Runde Stellen:** mehrere Punkte setzen oder einer Ecke einen Radius geben (*Ecke runden R*).
- **Punkt löschen** bzw. **Alle Punkte löschen:** rechts unter dem Punkt.
- **Ansicht:** leere Fläche ziehen verschiebt, Mausrad oder zwei Finger zoomen, die Knöpfe + und − ebenso.
- **Rückgängig:** der Pfeil oder Strg+Z.

Mit **Bearbeiten** öffnest du eine fertige Kontur wieder.

### Nach dem Übernehmen

![Übernommene Kontur in der Karte](anleitung/kontur-fertig.webp){klein}

Die Kontur erscheint als Skizze mit Maßen. Darüber steht, woher sie kommt, mit *Andere Datei …* bzw. *Bearbeiten*.

- **90° drehen** und **Spiegeln** richten sie aus. Die Kontur gilt mit Blick von außen auf den Stutzen; ist die Zeichnung von der anderen Seite gesehen, hilft *Spiegeln*.
- **B · Breite** und **H · Höhe:** Weicht das Maß vom Messschieber ab (z. B. Datei in Zoll oder Foto ungenau), hier das echte Maß eintragen. Die Kontur wird gleichmäßig vergrößert oder verkleinert.
- Die **Prüfliste** darunter zeigt, ob die Kontur geschlossen ist, ob die Größe passt und was die App angepasst hat (z. B. spitze Ecken leicht gerundet).

![Adapter mit eigener Kontur](anleitung/kontur-vorschau.webp)

## Saugdüse {#duese}

Eine eigene Düse zum Aufstecken auf den Schlauch. Die Düse wird stehend gedruckt, mit dem Anschluss unten und der Spitze oben.

![Die Breitdüse in der Vorschau](anleitung/duese-breit.webp)

![Einstellungen der Saugdüse](anleitung/duese.webp){klein}

### Düsenart

- **Rundrohr:** dünnes Rohr, z. B. für Bohrlöcher.
- **Fugendüse:** schmal mit schräger Spitze, für Ritzen.
- **Fugendüse gebogen:** wie die Fugendüse, aber gebogen, für Ecken und Spalten.
- **Breitdüse:** flach und breit, für Flächen.
- **Polsterdüse:** breit mit gerader Kante.
- **Eigene Form:** übernimmt die Düse in die [Freiform](#freiform), wo du sie aus Bausteinen weiterbauen kannst. Liegt dort schon ein eigener Aufbau, fragt die App vorher nach.

### Anschluss

Ob die Düse mit einem **Stecker (M)** oder einer **Kupplung (F)** angeschlossen wird, und in welcher Größe. Meist ist es ein Stecker, der in den Saugschlauch gesteckt wird.

### Maße

- **Länge:** Gesamtlänge der Düse.
- **Biegung:** Winkel, um den die Düse gebogen ist (0° = gerade).
- **Öffnung breit** und **Öffnung hoch:** Größe der Öffnung an der Spitze.

### Spitze

- **Schräge:** Winkel, mit dem die Spitze schräg abgeschnitten ist.
- **Wandstärke:** 2 mm sind stabil.
- **Schutzring an der Spitze:** ein dickerer Rand, der Möbel schont und nicht so leicht abbricht. Er ist auf 5 mm Höhe voll dick, darunter geht er mit einer glatten Schräge in die Wand über. An einer geraden Düse und nach einem Bogen bis etwa 30° druckt er so ohne Stützen; bei stärkeren Bögen zeigt die App an, ob Stützen nötig sind. An einer geraden, gerade abgeschnittenen Düse ist die Schräge steil und kurz (gut 1 mm), nach einem Bogen und bei schräger Spitze flacher und länger (höchstens so lang, wie der Ring hoch ist); das gerade Stück an der Spitze wird entsprechend länger.
- **Nut für eine Bürstenleiste:** eine Rille rundum zum Einkleben einer Streifenbürste.

Unter den Einstellungen steht, ob die Düse ohne Stützen druckbar ist.

## Nebenluft-Regler {#nebenluft}

Der Nebenluft-Regler kommt direkt auf den Schlauch. Oben steckst du die Düse oder das Werkzeug an. Mit dem oberen Drehring regelst du, wie viel Luft seitlich mit angesaugt wird: Das nimmt Sog von der Düse, z. B. für Vorhänge, Polster oder lose Teile.

![Nebenluft-Regler in der Vorschau](anleitung/nebenluft-vorschau.webp)

![Einstellungen des Nebenluft-Reglers](anleitung/nebenluft.webp){klein}

- **Oben:** Kupplung (F, Standard) oder Stecker (M) und die Größe.
- **Unten: Schlauch (H):** wie beim [Schlauchadapter](#schlauch). Der Schlauch wird eingedreht und kann sich mit dem unteren Drehring drehen, wenn *Schlauch drehbar* eingeschaltet ist (Standard).
- **Bedienung:** Den Nebenluft-Ring um 60° drehen: von ganz auf bis ganz zu, dazwischen stufenlos. Kerben am oberen Bund zeigen, wo die Fenster sind.

In **Passung** stellst du das **Spiel am Nebenluft-Ring** ein (Standard 0,35 mm) und das **Spiel am Drehring** für den Schlauch (Standard 0,3 mm; auch hier gibt es den druckoptimierten Drehring). Das Spiel am Nebenluft-Ring gilt für die Innenfläche, an den schrägen Flanken oben und unten ist der Spalt 0,15 mm weiter (mindestens 0,45 mm). Der Ring beginnt beim Druck gut 1 mm über dem unteren Bund und hängt sonst nirgends flach über einem Spalt. Dreht ein Ring nach dem Druck zu schwer, mehr Spiel einstellen.

## Schieber {#schieber}

Ein Absperrschieber für Rohre, in zwei Bauarten:

- **Schieber:** Eine Platte gleitet seitlich heraus. Er besteht aus zwei Gehäuseteilen und der Platte und wird verschraubt (Muttern und Schrauben M3). Dichtet sehr gut und lässt offen das ganze Rohr frei, braucht beim Öffnen aber Platz neben dem Gehäuse (bei Rohr Ø50 rund 200 mm).
- **Klappe:** Eine runde Klappe dreht sich mit einem Hebel um 90° im Rohr, wie beim Kugelhahn: Hebel nach vorne heißt zu, Hebel entlang des Rohrs heißt offen; zwei eingravierte Schlösser neben dem Hebel zeigen die Stellungen, und in beiden rastet der Hebel hörbar ein (eine Federzunge im Hebel drückt einen kleinen Noppen in eine Mulde am Gehäuse). Sie braucht beim Bedienen keinen Platz neben dem Gehäuse, nur etwa ein Drittel des Filaments und keine Schrauben im Gehäuse. Sie besteht aus Gehäuse, Klappe, Welle mit Hebel und einem Sicherungsclip. Offen stehen Welle und Klappe quer im Rohr (bei Ø50 bleiben etwa drei Viertel des Querschnitts frei), und ganz so dicht wie der Schieber ist sie nicht. Die Klappe gibt es ab Rohr Ø25; bei kleinen Rohren ist der Schieber besser.

![Schieber in der Vorschau](anleitung/schieber-vorschau.webp)

![Einstellungen des Schiebers](anleitung/schieber.webp){klein}

![Klappe in der Vorschau](anleitung/klappe-vorschau.webp)

- **Bauart:** *Schieber* oder *Klappe*.
- **Rohr (außen):** Außendurchmesser des Rohrs, das auf beiden Seiten eingesteckt wird.
- **Tiefe der Muffen:** wie weit das Rohr auf jeder Seite im Schieber steckt. 20 mm halten gut.
- **Befestigung:** *Ohne* (hängt nur am Rohr), *Wandplatte* (vier Schraublöcher, hält am festesten), *Schlüssellöcher* (zum Einhängen auf zwei Schrauben) oder *Wandhalter* (eigenes Teil für das Rohr daneben). Bei der Klappe liegen die Schraublöcher weiter außen als Hebel und Clip, du kommst also auch mit angebauter Klappe von vorne an die Schrauben.
- **Wand bis Rohrmitte:** Abstand von der Wand bis zur Mitte des Rohrs, z. B. um über eine Fußleiste zu kommen.

Die Anleitung zum Zusammenbauen steht im Schritt [Download](#download) unter *Druckhinweise*.

> Tipp: Einen Schieber direkt zwischen zwei Anschlüssen von osVAC neo baust du in der [Freiform](#freiform) mit der Vorlage *Absperrschieber*.

## Drehring-Lösehilfe {#loesehilfe}

Sitzt der Drehring eines [Schlauchadapters](#schlauch) nach dem Druck fest, hilft dieses Werkzeug: Es hält die Kupplung bzw. den Stecker fest, damit du den Schlauchteil kräftig drehen kannst.

![Drehring-Lösehilfe in der Vorschau](anleitung/loesehilfe-vorschau.webp)

![Einstellungen der Lösehilfe](anleitung/loesehilfe.webp){klein}

- **Für Kupplungen (FxxHyy):** Block mit Stutzen, auf den die Kupplung gesteckt wird.
- **Für Stecker (MxxHyy):** Block mit Bohrung, in die der Stecker gesteckt wird.
- Darunter wählst du die Größen. Die Blöcke sind beschriftet wie im Original: Der Halter für Kupplungen ist selbst ein Stecker und trägt „M“, der für Stecker trägt „F“.

So geht's: Adapter aufstecken, den Block festhalten (z. B. im Schraubstock) und den Schlauchteil drehen, bis der Ring frei läuft.

## Verschlusskappe {#kappe}

Verschließt eine freie Kupplung oder einen freien Stecker, zum Beispiel den unbenutzten Ast am Abzweig, das Schlauchende beim Transport oder die Saugerseite, damit kein Staub herausfällt.

![Verschlusskappe in der Vorschau](anleitung/kappe-vorschau.webp)

![Einstellungen der Verschlusskappe](anleitung/kappe.webp){klein}

- **Stopfen für eine Kupplung (F):** ein geschlossener Stecker, wird wie ein Stecker in die Kupplung gesteckt und gedreht.
- **Kappe für einen Stecker (M):** eine geschlossene Kupplung, wird wie eine Kupplung auf den Stecker gesteckt und gedreht.
- **Öse für ein Band:** flache Öse am Boden für eine Schnur oder einen Kabelbinder bis 5 mm, damit die Kappe nicht verloren geht.

Beide stehen beim Druck auf ihrem Boden und brauchen keine Stützen. Die Kappe hat wie jede Kupplung die Nut für die Lippendichtung; mit Dichtung schließt sie dicht.

## Bohrstaubfänger {#bohrstaub}

Fängt den Staub beim Bohren in Wand oder Decke direkt am Bohrloch ab. Der Fuß liegt flach an der Wand, der Bohrer geht durch das Loch im Fuß. Der Sauger hält den Fänger fest und zieht die Luft durch den Spalt um den Bohrer hinein, unter dem Fuß entlang und durch den schrägen Hals in den Schlauch.

![Bohrstaubfänger in der Vorschau](anleitung/bohrstaub-vorschau.webp)

![Einstellungen des Bohrstaubfängers](anleitung/bohrstaub.webp){klein}

- **Anschluss:** Kupplung (F) oder Stecker (M), Größe wie gewohnt.
- **Loch für den Bohrer:** Ø 8–30 mm, Standard 16. Etwa 4–6 mm größer als der dickste Bohrer, den du nutzt. Ist es viel größer, saugt der Fänger schwächer und hält schlechter.

Der Hals steht 35° zur Wand und neigt sich vom Bohrloch weg, so bleibt das Bohrfutter frei. Der Rand des Fußes hat eine Nut, in die du bei Bedarf eine Dichtung einlegen kannst, z. B. eine Moosgummi-Rundschnur Ø4 mm oder ein schmales Dichtband. Damit dichtet er auch auf rauem Putz. Am Loch ist der Fuß mit Dichtschnur etwa 15 mm dick, so viel Bohrtiefe geht verloren.

Gedruckt wird er mit dem Anschluss unten auf dem Bett, der Stecker steht dabei auf seiner Druckhilfe. Der Fuß liegt oben schräg, so wird die Dichtfläche sauber, und es braucht keine Stützen. Bei F32 ist er im Druck etwa 15 cm hoch.

## Saugrüssel {#ruessel}

Ein beweglicher Rüssel aus Kugelgliedern, zum Beispiel für die Säulenbohrmaschine. Er bleibt stehen, wie du ihn biegst. Eine zweiteilige Schelle hält ihn an der Säule, hinten kommt der Schlauch an, vorne sitzt eine Haube oder Düse.

![Saugrüssel in der Vorschau](anleitung/ruessel-vorschau.webp)

![Einstellungen des Saugrüssels](anleitung/ruessel.webp){klein}

- **Schelle:** Trag den Durchmesser der Säule ein (30–150 mm), ohne ihn ist der Download gesperrt. *Mehr Abstand* rückt den Rüssel weiter von der Säule weg. Ohne Haken bei der Schelle gibt es nur Anschluss, Glieder und Endstück.
- **Endstück vorne:** *Ringhaube* und *Sichelhaube* liegen flach auf dem Werkstück. Der Bohrer geht durch das Loch, die Sichelhaube ist vorne offen. *Trichter* und *Flachdüse* sind für alles andere.
- **Loch für den Bohrer:** mindestens 20 mm größer als Bohrer und Bohrfutter. Bei F32 und Loch 60 ist die Haube am Bohrer 14 mm hoch. Passt das Futter durch das Loch, geht praktisch keine Bohrtiefe verloren.
- **Anzahl der Glieder:** Jedes Gelenk schwenkt bis 20°. Mit 10 Gliedern bei F32 liegt das Loch der Haube rechnerisch etwa 12 bis 34 cm von der Säulenmitte entfernt.
- **Anschluss:** Kupplung (F) oder Stecker (M), 20 bis 50 mm. Der ganze Rüssel ist innen so weit wie der Anschluss.

**Zuerst zwei Glieder probedrucken.** Im Download gibt es dafür das Probestück *Kugelgelenk*. Außen stehen Durchgang und Klemmung, so kannst du mehrere Versuche auseinanderhalten. Die Glieder müssen sich von Hand zusammendrücken lassen und danach die Stellung halten. Hält der Rüssel nicht, stell die Klemmung in *Passung* größer. Gehen die Glieder kaum zusammen oder lassen sie sich nur schwer bewegen, stell sie kleiner, auch unter 0. Im Testdruck (PETG, Ø32) saß der Standard von 0,05 mm eher stramm.

**Das brauchst du für die Schelle:** 2 Zylinderschrauben M5 × 30, 1 Zylinderschraube M5 × 35, 3 selbstsichernde Muttern M5 (DIN 985), einen Streifen Gummi (1 mm dick, 24 mm breit) und einen 4-mm-Innensechskantschlüssel.

1. Gummi innen in beide Hälften der Schelle legen. Ohne Gummi kann sie auf der glatten Säule rutschen.
2. Muttern in die Sechskanttaschen drücken, beide Hälften um die Säule legen und die Schrauben abwechselnd anziehen.
3. Die Gabel des Anschlusses über die Zunge der Schelle schieben und mit der langen Schraube verbinden. Der Rüssel lässt sich dort zur Seite schwenken.
4. Glieder nacheinander aufdrücken, zuletzt das Endstück.

Gedruckt wird ohne Stützen. Die Hauben stehen hochkant auf einer schmalen Fläche, sie brauchen einen Brim. Für die Schelle sind 4 Wände und 60 % Füllung sinnvoll.

**Beim Benutzen:** Haube und Rüssel nur bei stehender Maschine verstellen und das Futter vor dem Einschalten einmal von Hand durchdrehen. Ein zu kleines Loch kann dazu führen, dass der Bohrer die Haube mitreißt. Keine heißen Metallspäne in einen Sauger mit Holzstaub saugen, das kann brennen.

## Kehrdüse {#kehrduese}

Steht an der Wand auf dem Werkstattboden. Du kehrst die Späne davor, öffnest den Schieber mit dem Fuß, und der Sauger holt sie weg. Die Düse ist unten offen, der Boden ist ihre Unterseite; es gibt also keine Kante, über die du kehren musst. Oben kommt ein senkrechtes HT50-Rohr hinein. Gedacht ist sie für einen Werkstattsauger.

![Kehrdüse in der Vorschau, kopfüber wie im Druck](anleitung/kehrduese-vorschau.webp)

![Einstellungen der Kehrdüse](anleitung/kehrduese.webp){klein}

- **Breite der Öffnung:** 150–300 mm, Standard 236. Die Düse ist außen 8 mm breiter: 236 mm passen auf ein Druckbett mit 256 mm, 200 mm auf eines mit 220 mm. Schmaler saugt kräftiger.
- **Gitter:** *Ohne Gitter*, *Mit Gitter* oder *Nur Gitter* zum Nachrüsten. Der Kamm steht lose in zwei kurzen Führungen vor der Öffnung, die immer an der Düse sind. Er hält quer liegende Holzstücke zurück. Lange, dünne Stücke können längs durchrutschen, lange Hobelspäne an den Zinken hängen bleiben. Zum Reinigen ziehst du ihn nach oben heraus.
- **Spiel am Rohr** (in *Passung*): 0,4 mm passen meistens. Dicht wird die Muffe durch die Dichtschnur, nicht durch ein enges Spiel.

> Hinweis: Die Kehrdüse ist noch nicht probegedruckt. Druck zuerst nur die Rohrmuffe und probiere sie mit Dichtschnur am Rohr.

**Das brauchst du:** 4 Zylinderschrauben M3 × 14 mit Muttern, 4 Senkkopfschrauben Ø4 mm für die Wand, etwa 17 cm Moosgummi-Rundschnur Ø4 mm und eine Rohrschelle für das HT50-Rohr.

1. Dichtschnur in die Nut der Rohrmuffe legen.
2. Die vier Muttern seitlich in die Schlitze der Düse schieben. Die hinteren erreichst du nach der Montage nicht mehr.
3. Schieberplatte mit den Trittflächen nach oben einlegen, Rohrmuffe aufsetzen und über Kreuz verschrauben, nur so fest, dass die Platte noch gleitet.
4. Düse auf den Boden stellen und an die Wand schrauben. Eine Fußleiste muss dort ausgespart sein. Die Rohrmitte liegt 38,5 mm vor der Wand, die Lochabstände stehen in den Druckhinweisen.
5. Rohr bis zum Anschlag einstecken und mit der Schelle halten.

**Bedienen:** Immer gegen die Trittfläche treten, die seitlich heraussteht. Von vorne gesehen öffnet die rechte nach links, die linke schließt nach rechts. Lass auf beiden Seiten etwa 20 cm Platz für den Fuß.

Gedruckt wird ohne Stützen. Die Düse steht dabei kopfüber und braucht einen Brim. Keine heißen Metallspäne oder Glut einsaugen, zusammen mit Holzstaub kann das brennen.

## Docks und Halter {#halter}

Halter für die Wand, zum Anschrauben mit Senkkopfschrauben (Ø4 mm), und Clips für das Kabel am Schlauch. Unter *Halter* wählst du die Art:

![Halter in der Vorschau: Dock mit zwei Kupplungen](anleitung/halter-vorschau.webp)

![Einstellungen der Halter](anleitung/halter.webp){klein}

- **Dock für Stecker:** eine bis vier Kupplungen auf einer Wandplatte, hinten geschlossen. Schlauchenden und Düsen mit Stecker steckst du ein und drehst sie wie an einem Gerät, dann hängen sie fest. Darunter wählst du die Größe; Spiel und Materialstärke stellst du wie gewohnt in [Passung](#passung) ein.
- **Dock für Kupplungen:** dasselbe mit Steckern, Spitze vorne. Für Schlauchenden und Teile mit Kupplung. Bei mehreren Docks stellst du den *Platz zwischen den Docks* ein, wenn dicke Schlauchenden (mit Drehring) oder breite Düsen nebeneinander hängen sollen.
- **Düsenköcher:** eine bis drei oben offene Röhren mit Wandplatte und seitlichen Laschen zum Anschrauben. Innen-Ø und Höhe stellst du ein; etwa halb so hoch wie die längste Düse reicht. Im Boden ist ein Loch, damit Staub durchfällt.
- **Schlauchhaken:** für den aufgerollten Schlauch. Du gibst den Außendurchmesser des Schlauchs und die Zahl der Windungen an, daraus ergibt sich die Länge der Ablage. Vorne hält ein Rand den Schlauch, die Kanten der Ablage sind gerundet. Bei langer Ablage wird der Arm stärker, damit er sich unter dem Gewicht nicht mehr biegt als bei der Standardlänge.
- **Kabelclip:** hält das Netzkabel des Werkzeugs am Saugschlauch, damit es nicht lose herumhängt. Der große Ring schnappt über den Schlauch, das Kabel drückst du von außen in den kleinen Ring. Du gibst den Außendurchmesser des Schlauchs, die Dicke des Kabels und die Anzahl an; etwa ein Clip alle 50 cm Schlauch. Alle Clips liegen zusammen auf einem Druckbett, jeder als eigenes Teil. Passen nicht alle auf ein Bett von 220 × 220 mm, sagt dir der Baukasten, wie viele auf ein Bett passen; dann druckst du die Datei mehrmals. Sitzt ein Clip zu locker, stellst du *Schlauch außen* um 1 mm kleiner, geht er schwer drauf, um 1 mm größer. Am besten erst einen drucken und ausprobieren.

Gedruckt wird ohne Stützen: Die Docks liegen mit der Wandplatte auf dem Druckbett, der Köcher steht auf dem Boden, der Haken liegt auf der Seite, die Clips liegen flach. So verlaufen die Schichten beim Haken entlang des Arms, dann ist er an der Wand am stabilsten; die Ringe der Clips biegen sich beim Aufschnappen entlang der Schichten und brechen nicht. Für den Haken mindestens 4 Wände und 30 % Füllung einstellen. Für die Clips ist PETG besser als PLA, weil es zäher ist.

## Magnet-Schnellkupplung Ø100 {#magnet}

Für große Geräte mit 100-mm-Absaugung. Am Gerät sitzt ein **Maschinenadapter**, darauf die Kupplung für den Schlauch. Beide halten über je acht Neodym-Magnete zusammen; ein Bund in der Mitte zentriert sie. Zum Umstecken ziehst du die Kupplung ab und setzt sie am nächsten Gerät an. Das ist ein eigenes System; über die Karte *Gerät ↔ Kupplung/Stecker* schließt du daran aber auch Teile von osVAC neo an.

In Schritt 1 gibt es zwei Karten:

- **Gerät ↔ Schlauch:** Kupplung für einen 100er-Schlauch (Gewinde außen) oder eine Platte für einen oder zwei kleinere Schläuche mit Drehring.
- **Gerät ↔ Kupplung/Stecker:** eine Platte mit einem oder zwei Anschlüssen von osVAC neo, wahlweise mit Verschlusskappe.

Adapter, Magnete und Stutzen sind bei beiden Karten gleich; jede Kupplung und jede Platte passt an jeden Adapter mit derselben Magnetgröße.

![Magnet-Schnellkupplung in der Vorschau](anleitung/magnet-vorschau.webp)

![Einstellungen der Magnet-Schnellkupplung](anleitung/magnet.webp){klein}

- **Teile:** Maschinenadapter, Schlauchkupplung oder beides. Für jedes Gerät brauchst du einen Adapter, für jeden Schlauch eine Kupplung. Beide zusammen brauchen ein Druckbett von etwa 240 mm; ist deins kleiner, druckst du sie nacheinander.
- **Magnete:** Scheibenmagnete 10 × 3, 12 × 5 oder 15 × 3 mm (Ø × Höhe). Größere halten fester. Adapter und Kupplung immer mit derselben Größe drucken.
- **Stutzen außen Ø** und **Tiefe:** Außendurchmesser des Stutzens am Gerät und wie weit er im Adapter steckt, bis zum Anschlag innen.
- **Schlauch innen Ø**, **Steigung** und **Links- oder Rechtsgewinde:** passend zur Drahtspirale deines Schlauchs. Die Steigung misst du am besten über fünf Windungen und teilst durch fünf.

In *Passung* stellst du das Spiel am Stutzen und am Zentrierbund ein.

### Kleinere Schläuche mit Drehring {#magnet-schlauch}

Bei *Gerät ↔ Schlauch* unter *Schlauch* auf **Kleiner, mit Drehring** stellen. Statt der Kupplung Ø100 entsteht eine **Schlauchplatte**: eine flache Platte mit den Magneten, darauf ein oder zwei Becher mit dem Schlauchgewinde von osVAC neo. Jeder Becher dreht sich auf einem Drehring, so verdreht sich der Schlauch beim Arbeiten nicht.

![Schlauchplatte mit zwei Schläuchen in der Vorschau](anleitung/magnet-schlauch-vorschau.webp)

![Einstellungen für zwei Schläuche](anleitung/magnet-schlauch.webp){klein}

- **Ein Schlauch** oder **zwei Schläuche**, je mit eigenem Innendurchmesser (15 bis 60 mm). Jeder Schlauch hat seine eigene [Gewindetabelle](#schlauch) wie bei den Schlauchadaptern.
- **Links- oder Rechtsgewinde** wählst du für jeden Schlauch einzeln. Auf jedem Becher steht vorne „osVAC neo“ und sein Durchmesser, hinten die Lizenz.
- Zwei Schläuche gehen nur, wenn zwischen den Bechern mindestens 8 mm Luft bleibt und beide auf die Platte passen (z. B. 32 + 32, 32 + 36, 25 + 40). Sonst meldet die App einen Fehler und du wählst einen kleineren Durchmesser.
- In *Passung* gibt es dazu das **Spiel am Drehring** (druckoptimierter Drehring wie bei den Schlauchadaptern).

Platte, Drehring und Becher druckst du in einem Stück, mit der Kontaktfläche auf dem Druckbett. Nach dem Druck den Becher festhalten und die Platte einmal kräftig dagegen drehen, bis er frei läuft.

### Gerät ↔ Kupplung/Stecker {#magnet-osvac}

Eine flache **Anschlussplatte** mit einem oder zwei Anschlüssen von osVAC neo. Je Anschluss wählst du **Kupplung (F)** oder **Stecker (M)** und den Durchmesser; beide Anschlüsse dürfen verschieden sein. Die Anschlüsse sitzen fest auf der Platte, ohne Drehring: Die Schläuche drehen sich in ihren eigenen Schlauchadaptern von osVAC neo.

![Anschlussplatte mit Kupplung, Stecker und Verschlusskappe in der Vorschau](anleitung/magnet-anschluss-vorschau.webp)

![Einstellungen für zwei Anschlüsse](anleitung/magnet-anschluss.webp){klein}

- Zwei Anschlüsse brauchen Luft zwischen den aufgesteckten Teilen, damit du sie greifen und drehen kannst: 15 mm, bei zwei Steckern 12 mm zwischen den aufgesteckten Kupplungen. Möglich sind z. B. 32 + 32, F32 + F36, 25 + 40 oder 2 × M36; zu große Kombinationen sperrt die App.
- **Verschlusskappe dazu:** Für eine Kupplung gibt es einen Stopfen (ein geschlossener Stecker), für einen Stecker eine Kappe (eine geschlossene Kupplung). Sie liegt als eigenes Teil daneben und verschließt einen Anschluss, an dem gerade kein Schlauch hängt – sonst zieht er Falschluft. Mit **Öse für ein Band an der Kappe** bekommt sie eine flache Öse für eine Schnur oder einen Kabelbinder bis 5 mm, nach außen gerichtet.
- In *Passung* stellst du das **Spiel zwischen Stecker und Kupplung** ein, wie bei den anderen Teilen von osVAC neo.

Der Adapter wird mit einer Schraubklemme festgezogen: eine Zylinderschraube M5 × 25 (ISO 4762) und eine selbstsichernde Mutter M5 (DIN 985). Die Mutter sitzt verdrehsicher in einer Sechskant-Tasche.

### Magnete eindrucken {#magnete-eindrucken}

Die Magnete liegen in geschlossenen Taschen unter der Kontaktfläche. Beim Drucken hältst du an der richtigen Schicht an, legst die Magnete ein und druckst weiter; drei Schichten darüber schließen die Taschen.

1. Im Slicer an der Höhe, die im [Download](#download) unter *Druckhinweise* steht, eine Pause einfügen (Bambu Studio: Schieber der Schichtvorschau auf diese Höhe, Rechtsklick auf das Plus, *Pause hinzufügen*). Mit 0,2 mm Schichthöhe drucken.
2. In der Pause die Magnete bis zum Boden in die Taschen drücken. Nichts darf überstehen.
3. **Polung:** Alle Magnete eines Teils gleich herum einlegen, beim Adapter mit der einen Seite nach oben, bei der Kupplung Ø100 mit der anderen. Schlauch- und Anschlussplatte liegen mit der Kontaktfläche unten auf dem Druckbett, deshalb kommen ihre Magnete wie beim Adapter hinein. Dann ziehen sich alle Kupplungen, Platten und Adapter an.
4. Weiterdrucken.

## Schritt Passung {#passung}

In *Passung* stellst du ein, wie stramm die Teile sitzen. Welche Regler es gibt, hängt vom Adapter ab:

- **Spiel zwischen Stecker und Kupplung** – bei allen Anschlüssen von osVAC neo, Standard 0,2 mm.
- **Spiel am Drehring** – bei [Schlauchadaptern](#schlauch).
- **Materialstärke** – 7 oder 9 mm bei der Kupplung und beim [Schlauchverbinder](#verbinder).
- **Spiel am Nebenluft-Ring** – beim [Nebenluft-Regler](#nebenluft).
- **Spiel am Rohr** und **Spiel der Platte** – beim [Schieber](#schieber).
- **Extras: Druckhilfe unter dem Stecker** – der Stecker steht beim Drucken auf einer kleinen Hilfe, die danach abgebrochen wird (empfohlen).

Die Standardwerte passen meistens. Ändern lohnt sich erst, wenn ein Testdruck nicht gut sitzt. **Auf Standard zurücksetzen** stellt die Werte wieder her.

## Download {#download}

![Schritt „Download“](anleitung/download.webp){klein}

- **Material:** wie viel Filament der Druck ungefähr braucht. Gerechnet wird wie im Slicer mit 0,2 mm Schichthöhe, 3 Wänden und 15 % Füllung.
- **Speichern in:** der Ordner für die Dateien. Mit *Ordner wählen …* nimmst du einen anderen.
- **3MF:** empfohlen für Bambu Studio, PrusaSlicer, Orca und Cura. Die Teile liegen schon richtig auf dem Druckbett.
- **STL:** funktioniert mit jedem Slicer.
- **STEP:** das exakte CAD-Modell, zum Weiterkonstruieren.
- **Druckhinweise:** was du beim Drucken und Zusammenbauen beachten musst. Lies sie vor dem ersten Druck.
- **Dichtung in der Kupplung:** Maße der Nut unten in der Kupplung (Bohrung, größter Durchmesser, Rundung außen, Höhe, Abstand der Steckerspitze vom Boden), mit Skizze. Damit kannst du eine passende Dichtung kaufen, ohne eine Kupplung aufzuschneiden. Der Kasten schlägt dazu O-Ringe mit 3,5 mm Schnur vor, die außen so groß sind wie der größte Durchmesser der Nut oder etwas größer (Händler geben mal den Innen-, mal den Außen-Ø an, am besten außen nachmessen). Oder du lädst dort eine **Lippendichtung aus TPU** herunter, die genau in die Nut passt: Ihre dünne Lippe legt sich von unten an die Steckerspitze. Der Stecker biegt sie beim Eindrehen etwas nach unten, so liegt sie rundum an und dichtet. Mit *Vorspannung der Lippe* stellst du ein, wie weit der Stecker sie nach unten biegt (Standard 0,5 mm). Neues TPU ist leicht klebrig, die ersten Male geht die Verriegelung deshalb schwerer. Sie wird flach ohne Stützen gedruckt, aus TPU 85A–95A; bewährt haben sich 0,16 mm Schichthöhe, 0,4-mm-Düse, Füllung 100 % und Nahtposition „Zufällig“. Zum Einsetzen die Lippendichtung etwas oval drücken, schräg durch die Bohrung schieben und rundum in die Nut drücken, Lippe nach oben. Der Kasten erscheint bei jedem Adapter mit Kupplung, nicht bei den Docks.

### Probestück zum Testen der Passung {#probestueck}

![Kasten „Probestück zum Testen der Passung“](anleitung/probestueck.webp){klein}

Bevor du einen ganzen Adapter druckst, kannst du nur die Stellen drucken, auf die es bei der Passung ankommt. Der Kasten bietet an, was der gewählte Adapter hat:

- **Kupplung:** der untere Teil der Kupplung mit Bajonett und Dichtnut, 18 mm hoch.
- **Stecker:** der vordere Teil des Steckers mit den Nasen, 16 mm hoch, Spitze oben. Kupplung und Stecker gibt es immer beide in derselben Größe, damit du sie ineinanderdrehen kannst.
- **Drehring:** beide Ringe wie im Adapter, unten ein Sockel, oben ein Bund zum Anfassen. Es gilt die Bauart, die in [Passung](#passung) gewählt ist, druckoptimiert oder wie im Original.
- **Rohrteil am Stutzen:** das Rohrteil eines [Stutzen-Adapters](#stutzen) ohne Anschluss, zum Ausprobieren am Gerät.
- **Geräteanschluss der Freiform:** Muffe oder Zapfen am Gerät mit Fase, Klemmrippen und Anschlagring, ohne Formstücke. Die Seite zum Adapter liegt auf dem Druckbett.

Neben jedem Stück steht, wie viel Material es ungefähr braucht. Häkchen setzen, dann *Probestück herunterladen*. Alle gewählten Stücke kommen nebeneinander in eine Datei. Auf Kupplung, Stecker und Drehring steht das Spiel, auf dem Rohrteil die Maße; so lassen sich mehrere Versuche auseinanderhalten. Der Geräteanschluss der Freiform ist nicht beschriftet. Passt etwas nicht, in [Passung](#passung) das Spiel ändern und noch einmal probieren.

> Hinweis: Beim Probestück steht der Stecker mit der Spitze oben. Bei *Stecker einzeln* und *Stecker ↔ Kupplung* wird er mit der Spitze nach unten auf einer Druckhilfe gedruckt; dort kann die Passung leicht anders ausfallen.

### Mehrere Adapter auf ein Druckbett {#druckbett}

![Zwei Adapter auf einem Druckbett](anleitung/druckbett.webp){klein}

Praktisch zum Testen: Klicke auf **Aktuellen Adapter hinzufügen**, ändere etwas (z. B. das Spiel) und füge ihn noch einmal hinzu. Alle Adapter kommen nebeneinander in eine Datei. Die Liste zeigt das Filament je Adapter und zusammen.

## Drucken {#drucken}

- **Material:** PETG ist ideal. Es ist zäh und hält Wärme besser aus als PLA. Den [Schlauchverbinder](#verbinder) mit Kabelausgang druckst du aus TPU.
- **Schichthöhe:** 0,2 mm. Beim Schieber ist das wichtig, weil die Dichtlippen genau darauf ausgelegt sind.
- **Nicht drehen:** Die Dateien liegen schon richtig herum, genau wie in der Vorschau.
- **Stützen:** Die Druckhinweise sagen dir, ob Stützen nötig sind. Wenn ja: im Slicer „Stützen nur auf dem Druckbett“ einschalten.
- **Druckhilfe:** nach dem Druck mit einer Zange abbrechen.
- **Wände:** Für Düsen und stark belastete Teile mindestens 3 Wände.

> Hinweis: Bei Teilen mit Drehring meldet Bambu Studio „schwebende Bereiche“ oder „fliegender Träger“. Das ist gewollt: Der Ring wird mit Abstand über dem Teil darunter mitgedruckt. Die Meldung kannst du bestätigen.

## Häufige Fragen {#fragen}

### Der Stecker passt nicht oder wackelt.

In [Passung](#passung) das Spiel ändern: zu stramm → größer, wackelt → kleiner. Dann neu drucken. Schneller geht es mit einem [Probestück](#probestueck); mit dem [Druckbett](#druckbett) kannst du mehrere Werte auf einmal ausprobieren.

### Der Drehring dreht sich nicht.

Kräftig drehen, z. B. mit der [Drehring-Lösehilfe](#loesehilfe). In der Form des Originals sitzt der Ring mit PETG oft fest, auch mit mehr Spiel; beim nächsten Druck in [Passung](#passung) besser *Druckoptimiert* wählen. Klemmt auch der druckoptimierte Drehring, das Spiel etwas erhöhen.

### Der Download ist gesperrt.

Irgendwo ist ein roter Hinweis. Die Karte mit dem roten Ausrufezeichen öffnen und den Hinweis beheben, oft mit einem Klick auf den vorgeschlagenen Knopf. Bei einer [eigenen Kontur](#kontur) fehlt vielleicht noch die Kontur (blauer Hinweis).

### Die Vorschau ist blass.

Die App rechnet gerade neu oder es gibt einen Fehler. Unten in der Vorschau steht, was los ist.

### Wo sind meine Dateien?

Im Ordner, der im [Download](#download) unter *Speichern in* steht. Standard ist der Download-Ordner.

### Wie fange ich neu an?

Im Schritt *Verbindung* ganz unten auf **Neu anfangen** klicken. Einzelne Bereiche setzt du mit *… auf Standard zurücksetzen* zurück.

## Darstellung und Sprache {#darstellung}

![Die App in der dunklen Ansicht](anleitung/dunkel.webp)

Mit dem runden Knopf ganz rechts in der Kopfzeile (Mond bzw. Sonne) wechselst du zwischen heller und dunkler Ansicht. Die App startet immer hell und merkt sich deine Wahl.

Daneben zeigt eine Flagge die Sprache der App. Beim ersten Start richtet sie sich nach der Sprache deines Systems bzw. Browsers: Deutsch, wenn es auf Deutsch eingestellt ist, sonst Englisch. Ein Klick auf die Flagge schaltet um; auch das merkt sich die App. Auf Englisch heißt die App *osVAC neo Kit*, und auch die Dateinamen und die Angaben in den Dateien sind dann englisch. Die Anleitung gibt es ebenfalls auf Englisch: oben rechts auf die Flagge klicken.

## Neue Version {#update}

Welche Version du benutzt, steht oben neben dem Logo.

Kurz nach dem Start fragt die App bei GitHub nach, ob es eine neuere Version gibt. Wenn ja, erscheint unter der Kopfzeile ein Hinweis mit der neuen Versionsnummer:

- **Update herunterladen** öffnet die Release-Seite im Browser. Dort lädst du die neue Version herunter und installierst sie wie beim ersten Mal. Deine Eingaben bleiben erhalten.
- **Später** blendet den Hinweis bis zum nächsten Start aus.
- **Diese Version überspringen** meldet diese Version nicht mehr. Kommt danach eine noch neuere, erscheint der Hinweis wieder.

Die App lädt dabei nichts herunter und schickt keine Daten über deine Adapter. Sie ruft nur die öffentliche Angabe zur neuesten Version ab; GitHub sieht dabei, wie bei jeder Webseite, deine IP-Adresse. Ohne Internet erscheint einfach kein Hinweis.
