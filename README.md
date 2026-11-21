# Baalbarian

**Deutsch** · [English](#english)

Aktuelle Version: **v0.6**

Ein 2D-Arena-Brawler im Browser (HTML5 Canvas, reines JavaScript). Spielbar auf Deutsch und Englisch.

Die Optik ist an 16-Bit-Konsolenspiele angelehnt: Die Welt wird in 480×270 Pixeln gezeichnet und pixelscharf hochskaliert, mit Farbstufen und Dithering statt weicher Verläufe, handgepixelten Sprites für den Barbaren und alle Monster (eigene Farbpaletten, Champions in Blutrot und Gold), einer eingebauten Pixelschrift (inkl. Umlaute), Mosaik-Übergängen und einem abschaltbaren Röhrenbild.

## Starten

`index.html` im Browser öffnen – läuft auch per Doppelklick (`file://`), keine Installation und kein Build-Schritt nötig.

## Menüs

Nach einem kurzen Studio-Intro (GlowishCoding, etwa 3 Sekunden – jede Taste oder ein Klick überspringt es) beginnt das Spiel im **Hauptmenü**: Kampf beginnen · Ruhmeshalle · Steuerung · Optionen. Alle Menüs bedienst du gleich – **↑/↓** (oder W/S, Mausrad) wählt, **Enter** bestätigt, **Esc** führt zurück. Auch die Maus funktioniert überall: Zeiger auf einen Eintrag markiert ihn, ein Linksklick wählt ihn aus (auch in Barbarenwahl, Segenswahl, Händler und Tastenbelegung).

- **Optionen:** Lautstärke für Musik und Effekte (10-%-Schritte, mit **←/→**, per Klick auf die Leiste oder durch Ziehen), Ton an/aus, Sprache, Röhrenbild, Steuerungsart und **Tastenbelegung …**. Alles wird im Browser gespeichert. Erreichbar aus dem Hauptmenü und aus der Pause.
- **Pause** (**P** / **Esc**): Weiterkämpfen · Steuerung · Optionen · Lauf aufgeben. Darunter stehen deine Blutsegen und deine Ausrüstung. *Lauf aufgeben* fragt nach; der Lauf endet dann wie ein Tod, die Punkte zählen für die Ruhmeshalle.
- **Game Over:** nach der Namenseingabe Erneut kämpfen · Barbar wechseln · Ruhmeshalle · Hauptmenü.

## Barbaren

Über **Kampf beginnen** wählst du deinen Barbaren: **←/→** (im Mausmodus auch das Mausrad) oder **1/2** wählt, **Enter** oder die Hieb-Taste zieht in den Kampf, **Esc** führt zurück. Die Wahl wird gespeichert und ist beim nächsten Mal vorausgewählt.

| Barbar | Waffe | Hieb |
|---|---|---|
| **Korvan** – Die Klinge der Ruinen | Breitschwert | 18 Schaden, schnell (0,55 s) |
| **Grakhul** – Der Schlächter | zweihändige Kriegsaxt | 30 Schaden, weit ausholend und träge (0,82 s), etwas mehr Reichweite und Rückstoß |

Tritt, Block, Ausweichrolle, Wirbel, Segen und Händlerwaren sind für beide gleich. Damit der Wirbel trotz der langsameren Axt gleich schnell bereit ist, bringt jeder Axttreffer etwas mehr Energie.

## Steuerung

Es gibt zwei Steuerungsmodi mit je eigener Belegung: **Nur Tastatur** und **Tastatur + Maus**. Modus und Tasten stellst du unter **Optionen → Tastenbelegung** ein (aus dem Hauptmenü oder der Pause). Standardbelegung:

| Aktion          | Nur Tastatur       | Tastatur + Maus             |
|-----------------|--------------------|-----------------------------|
| Bewegen         | WASD / Pfeiltasten | WASD                        |
| Springen / Doppelsprung | W / ↑ (in der Luft erneut) | W (in der Luft erneut) |
| Erdspalter (nach dem Doppelsprung) | S / ↓ in der Luft | S in der Luft |
| Schlag          | J                  | Linke Maustaste             |
| Tritt           | K                  | F / Maustaste 4 (Daumen)    |
| Blocken         | L                  | Rechte Maustaste (halten)   |
| Ausweichrolle   | Umschalt (Shift)   | Umschalt / Maustaste 5      |
| Spezialangriff  | Leertaste          | Leertaste / Mittlere Maustaste |
| Heiltrank       | Q / U              | Q                           |

Feste Tasten (in beiden Modi):

| Aktion          | Taste              |
|-----------------|--------------------|
| Menü: wählen / bestätigen / zurück | ↑↓ (W/S, Mausrad) / Enter oder Linksklick / Esc |
| Pause           | P / Esc            |
| Ton an/aus      | M                  |
| Hilfe           | H                  |
| Sprache DE/EN   | T                  |
| Röhrenbild an/aus | C                |
| Bestenliste exportieren / importieren | E / I (in der Ruhmeshalle) |
| Händler ansprechen / Tor durchschreiten | Enter / E (davor stehend) |
| Knochenwürfel werfen | R (bei der Segenswahl) |

Die Sprache richtet sich beim ersten Start nach der Browsersprache; die Wahl (per **T** oder in den Optionen) wird gespeichert. Auch Röhrenbild (**C**, Scanlines) und Lautstärke merkt sich das Spiel.

Im Menü **Tastenbelegung** wählst du mit **↑/↓** eine Aktion und mit **←/→** den ersten oder zweiten Platz (in der obersten Zeile wechselst du so den Modus). **Enter** oder ein Klick auf die Zelle belegt den Platz neu – einfach die gewünschte Taste bzw. Maustaste drücken, **Esc** bricht ab. **Entf** leert einen Platz, **R** stellt die Standardbelegung des Modus wieder her. Ist eine Taste schon vergeben, wandert sie zur neuen Aktion. Enter und Esc bleiben den Menüs vorbehalten; das Mausrad taugt nur für Aktionen, die man nicht halten muss. Belegt man eine feste Taste wie M oder H, hat im Kampf die Aktion Vorrang. Alle Hinweise im Spiel zeigen die aktuelle Belegung; sie wird im Browser gespeichert.

## Abschnitte & Gegner

Alle fünf Wellen wechselt die Kulisse, und mit ihr die Gegner. Jeder Abschnitt hat vier eigene Monster – je eines pro Kampfrolle: **Springer** (schneller Satz nach vorn), **Schildträger** (ein Tritt bricht die Deckung), **Fernkämpfer** (Geschoss auf Kopfhöhe – ducken oder blocken) und **Schwergewicht** (gepanzert, später mit rot leuchtenden, unblockbaren Hieben). Am Ende jedes Abschnitts wartet ein Champion.

| Wellen | Abschnitt | Springer | Schildträger | Fernkämpfer | Schwergewicht |
|---|---|---|---|---|---|
| 1–5 | Die Blutruinen | Ghul | Kultist | Skelettschütze | Brut |
| 6–10 | Der Finsterwald | Werwolf | Geweihjäger | Riesenspinne | Moderhüne |
| 11–15 | Das Totenmoor | Moorleiche | Echsenkrieger | Sumpfhexe | Moortroll |
| 16–20 | Die Schwarzen Stollen | Schwarzgoblin | Ork-Schildwache | Goblin-Speerwerfer | Ork-Kriegsherr |
| ab 21 | Das Höllengemäuer | Feuerimp | Höllenritter | Flammenbeschwörer | Gehörnter Schlächter |

Bis Welle 20 steigt die Schwierigkeit allmählich. Ab Welle 21 bleibt das Höllengemäuer, und das Spiel geht endlos weiter: Alle 20 Gegnertypen kehren zurück, jeder kann als Champion auftreten, und Zahl, Leben, Schaden und Tempo der Gegner wachsen nun steil an. Ziel bleibt der Highscore.

Zum Ausprobieren eines Abschnitts lässt sich das Spiel mit `index.html?wave=16` direkt in einer späteren Welle starten. Solche Testläufe zählen nicht für Rekord und Ruhmeshalle.

### Eigenheiten

Ab dem Finsterwald hat jeder Gegner zusätzlich zu seiner Kampfrolle eine **eigene Mechanik**. Die Gegner der Blutruinen bleiben ohne, dort lernst du die Grundregeln. Champions haben dieselbe Eigenheit, in der Hölle treffen alle aufeinander. Rot leuchtende Angriffe („!!“) sind auch hier unblockbar.

| Gegner | Eigenheit | Konter |
|---|---|---|
| Werwolf | **Doppelsprung**: geht der Satz ins Leere oder wird geblockt, setzt er sofort nach | zweimal blocken oder rollen |
| Geweihjäger | **Gegenhieb**: ein Hieb auf den Schild löst einen schnellen Konter aus | Tritt statt Hieb |
| Riesenspinne | **Netz**: jeder zweite Schuss verlangsamt dich 2 s und verhindert die Rolle | ducken oder blocken |
| Moderhüne | **Wurzelwelle**: stampft aus der Ferne, eine Welle läuft am Boden heran | springen oder rollen |
| Moorleiche | **Abtauchen**: versinkt, wandert unsichtbar heran (nur Blasen) und bricht unter dir hervor | in Bewegung bleiben, rollen |
| Echsenkrieger | **Schwanzfeger**: jeder dritte Angriff fegt flach über den Boden | springen oder rollen |
| Sumpfhexe | **Giftlache**: jeder dritte Wurf geht im Bogen und hinterlässt 3 s lang eine Lache, die vergiftet | Zielmarke und Lache meiden |
| Moortroll | **Regeneration**: heilt sich nach 2 s ohne Treffer | dranbleiben |
| Schwarzgoblin | **Ausweichen**: springt manchen Hieben davon; Tritte treffen immer | treten |
| Ork-Schildwache | **Schildstoß**: stürmt mit dem Schild heran; geblockt kostet das viel Ausdauer | springen oder rollen |
| Goblin-Speerwerfer | **Bombe**: jeder dritte Wurf ist eine Bombe im Bogen, die kurz nach dem Aufschlag explodiert | raus aus dem Feuerkreis |
| Ork-Kriegsherr | **Kriegsschrei**: macht alle Gegner ringsum 5 s schneller und angriffslustiger | ein Tritt unterbricht das Brüllen |
| Feuerimp | **Feuertod**: zerplatzt kurz nach dem Tod | nach dem Kill zurückweichen |
| Höllenritter | **Brennender Schild**: wer mit der Klinge auf den Schild schlägt, fängt Feuer | Tritt statt Hieb |
| Flammenbeschwörer | **Feuersäule**: jeder zweite Zauber lässt unter dir Flammen aufsteigen (Glutkreis) | Platz wechseln |
| Gehörnter Schlächter | **Ansturm**: stürmt aus der Ferne quer durch die Arena | durch ihn hindurchrollen oder springen |

Gift und Brand zehren ein paar Sekunden an deinem Leben. Netz, Gift, Brand und alle Gefahrenzonen enden mit der Welle.

## Wellen-Ereignisse

Manche Wellen stehen unter einem bösen Omen. Ein violettes Banner kündigt das **Ereignis** an, und solange es andauert, steht sein Name unter der Wellenanzeige. Wer die Welle übersteht, erhält eine eigene Belohnung und heilt zusätzlich 10 % Leben (25 % statt 15 %).

| Ereignis | Wirkung | Belohnung |
|---|---|---|
| **Blutmond** | Gegner sind schneller, holen kürzer aus und greifen zu mehreren an; rotes Mondlicht | doppeltes Gold |
| **Belagerung** | nur Schildträger und Fernkämpfer, mehr Schützen | +750 Punkte |
| **Hatz** | nur Springer, fast doppelt so viele, schwächer, aber dicht hintereinander | +500 Punkte |
| **Duell** | ein einzelner, besonders zäher Champion | +1.000 Punkte |
| **Kopfgeld** | ein golden leuchtender Gezeichneter flieht vor dir und entkommt nach 15 s durch ein Portal; in die Ecke gedrängt springt er über dich hinweg | erlegt: Gold wie ein Champion und eine **zusätzliche Segenswahl** |
| **Nebel** | Sicht nur in einem engen Kreis um den Barbaren; außerhalb verrät nur das Aufblitzen der Angriffe (!) die Gegner, mehr Fernkämpfer | +750 Punkte |

In den Blutruinen (Welle 1–5) gibt es keine Ereignisse. Danach trifft es in jedem Abschnitt genau eine Welle, die dritte oder vierte. Champion-Wellen und das Auftreten neuer Gegner bleiben unberührt. Ab Welle 21 droht in jeder Welle außer den Champion-Wellen mit 35 % ein Ereignis, nie zweimal hintereinander. Kein Ereignis wiederholt sich, bevor alle sechs an der Reihe waren. Zum Testen erzwingt `index.html?wave=8&event=fog` ein Ereignis in der ersten Welle (`bloodmoon`, `siege`, `hunt`, `duel`, `bounty`, `fog`; zählt nicht für Rekorde).

## Blutsegen

Nach jeder überstandenen Welle bietet Baal drei Gaben an, eine davon nimmst du: **←/→** (oder **A/D**, im Mausmodus auch das Mausrad) wählt, **Enter** oder die Hieb-Taste nimmt an, **1–3** nimmt direkt. Die Segen gelten nur für den laufenden Durchlauf. Jeder neue Lauf beginnt wieder beim nackten Barbaren, so bleibt die Ruhmeshalle vergleichbar. Welche Segen du schon hast, zeigt das Pausemenü.

Gewöhnliche Segen lassen sich mehrfach nehmen:

| Segen | Wirkung je Stufe | max. |
|---|---|---|
| Eisenhaut | +20 max. Leben, heilt sofort 20 | 5 |
| Schwerer Stahl | Waffenhieb +15 % Schaden | 5 |
| Eisenstiefel | Tritt +50 % Schaden, +25 % Rückstoß | 3 |
| Zähes Blut | Ausdauer regeneriert 20 % schneller | 4 |
| Schlangenrolle | Rolle kostet 20 % weniger Ausdauer | 3 |
| Blutdurst | +2 Leben je Tötung | 3 |
| Zorn | +25 % Energiegewinn | 3 |
| Wachsamkeit | Fenster für den perfekten Block +40 ms | 3 |
| Bollwerk | geblockte Treffer −25 % Schaden, Block −15 % Ausdauer | 3 |
| Wundbrand | Heilung nach der Welle +10 % | 3 |
| Flinke Füße | +8 % Laufgeschwindigkeit | 3 |
| Erdgrollen | Erdspalter 1 s früher bereit, 10 % mehr Reichweite | 3 |

Nach jeder Champion-Welle (alle fünf Wellen) stehen stattdessen **seltene Segen** zur Wahl, jeder nur einmal pro Lauf:

| Segen | Wirkung |
|---|---|
| Sturmwirbel | Wirbelangriff mit 35 % mehr Reichweite und vier statt drei Treffern |
| Spiegelklinge | ein perfekter Block wirft Geschosse mit doppelter Wucht auf die Gegner zurück |
| Erdstoß | ein Tritt lässt alle Gegner in der Nähe taumeln |
| Unbeugsam | einmal pro Lauf: ein tödlicher Treffer lässt dich mit 30 % Leben zurück |
| Schlächterrausch | jede Combo-Stufe gibt +8 % Schaden |
| Henkersstreich | Gegner unter 15 % Leben sterben durch jeden Treffer |
| Glutkrater | der Erdspalter hinterlässt 3 s lang brennenden Boden (8 Schaden pro Sekunde an Gegnern darin) |

Ist alles ausgeschöpft, bleibt das **Blutopfer**: 30 % Leben und 500 Punkte.

## Gold & Händler

Jeder erschlagene Gegner lässt Gold fallen – Schwergewichte mehr als Springer, Champions das Vierfache, und mit jeder Welle etwas mehr. Münzen in deiner Nähe fliegen dir von selbst zu; was am Ende einer Welle noch liegt, sammelt sich ebenfalls bei dir. Liegengelassene Münzen verglühen erst nach einiger Zeit.

Nach jeder Champion-Welle (Welle 5, 10, 15, 20 und danach alle fünf Wellen) tritt nach der Segenswahl ein **Wanderhändler** aus einem Portal. Geh zu ihm und drücke **Enter** (oder **E**), um zu handeln: **↑/↓** (oder das Mausrad, **1–7**) wählt, **Enter** oder die Hieb-Taste kauft, **Esc** führt zurück in die Arena – der Händler wartet. Zugleich öffnet sich auf der anderen Seite ein **Tor**, in dem schon die Kulisse des nächsten Abschnitts zu sehen ist. Wenn du fertig bist, stell dich hinein und drücke **Enter** (oder **E**): Du schreitest hindurch, und die nächste Welle beginnt. Gold und Waren gelten wie die Segen nur für den laufenden Lauf.

| Ware | Wirkung | Preis |
|---|---|---|
| Heiltrank | heilt 40 % Leben auf Tastendruck (**Q**), höchstens 3 im Gepäck | 30 |
| Geschmiedete Klinge | Hieb und Tritt +12 % Schaden (3 Stufen) | 60 / 110 / 180 |
| Kettenpanzer | −10 % erlittener Schaden (3 Stufen) | 70 / 130 / 210 |
| Trollblut | nach 3 s ohne Treffer +0,4 Leben pro Sekunde (3 Stufen) | 60 / 120 / 190 |
| Phönixfeder | rettet einmal vor dem Tod (50 % Leben), danach neu kaufbar | 250, jedes Mal teurer |
| Blutreliquie | sofort ein zusätzlicher Blutsegen | 120, jedes Mal +60 |
| Knochenwürfel | bei der Segenswahl mit **R** neue Karten ziehen, höchstens 3 | 40 |

Gold, Tränke, Feder und Würfel zeigt das HUD unter der Ausdauerleiste, die gekaufte Ausrüstung das Pausemenü. Zum Testen startet `index.html?wave=5&gold=500` mit Startgold (zählt nicht für Rekorde).

## Ruhmeshalle (Bestenliste)

Wer es unter die besten 10 schafft, trägt am Ende seinen Namen ein (bis 12 Zeichen, **Enter** bestätigt, **Esc** verzichtet). Ein kleines Schwert- oder Axt-Symbol vor dem Namen zeigt, mit welchem Barbaren der Rekord errungen wurde. Die Liste wird im Browser gespeichert (`localStorage`). In der Ruhmeshalle exportiert **E** sie als `.json`-Datei, **I** importiert eine solche Datei und führt sie mit der vorhandenen Liste zusammen – etwa um die Bestenliste auf einen anderen Rechner mitzunehmen.

## Sprites austauschen

Alle Figuren liegen als PNG-Bögen in `assets/sprites/` und lassen sich mit jedem Grafikprogramm (Aseprite, GIMP, Photoshop …) bearbeiten oder ersetzen – einfach die Datei überschreiben und das Spiel neu laden.

- **Ein Bogen pro Figur** (`player.png` und `axeman.png` für die beiden Barbaren, `ghoul.png`, `werewolf.png`, `treant.png` … sowie die Schilde `shield.png`, `shieldbark.png`, `shieldshell.png`, `shieldorc.png`, `shieldhell.png`): alle Animationsbilder in einem Raster aus gleich großen Zellen, zeilenweise von links nach rechts. Alle Figuren einer Kampfrolle haben dieselben Bildnamen.
- **1 Bildpixel = 1 Spielpixel.** Alle Figuren schauen nach **rechts**; nach links spiegelt das Spiel selbst.
- **Fußpunkt:** In jeder Zelle steht die Figur an derselben Stelle auf dem Boden. Zellgröße (`cell`), Fußpunkt (`foot`), Bilder pro Zeile (`cols`) und die Reihenfolge der Bilder (`frames`) stehen in `assets/sprites/manifest.js`.
- **Vorlagen:** `assets/sprites/guides/*-guide.png` zeigen jeden Bogen vergrößert mit Bildnamen, Bodenlinie und rot markiertem Fußpunkt.
- **Farbvarianten** sind eigene Bögen im selben Raster: `player-glow.png` und `axeman-glow.png` (glühende Klinge bzw. Axt bei voller Energie), `*-elite.png` (Champions), `*-rage.png` und `*-elite-rage.png` (unblockbarer Hieb der Schwergewichte). Sie sind optional – fehlt eine, nimmt das Spiel den normalen Bogen.
- **Neu erzeugen:** `tools/sprite-export.html` im Browser öffnen; die Seite erzeugt alle Bögen, Vorlagen und `manifest.js` aus dem Generator (`tools/sprite-generator.js`) und bietet sie zum Herunterladen an. Achtung: Das überschreibt eigene Änderungen – vorher sichern.

## Versionsverlauf

Die Versionen sind nachträglich auf diese Zählung umgestellt. Die Commit-Nachrichten im Git-Verlauf nennen noch die alten Nummern (v0.5–v1.6).

### v0.6 – Earthsplitter: Wellen-Ereignisse, Eigenheiten, Doppelsprung

**Earthsplitter: Doppelsprung und Erdspalter**
- **Doppelsprung**: ein zweiter Sprung mitten in der Luft, mit Salto – um Wurzelwellen, Schwanzfegern und Ansturm zu entgehen.
- **Erdspalter**: nach dem Doppelsprung nach unten drücken – der Barbar stürzt herab, ist dabei unverwundbar und **betäubt** alle Gegner ringsum (1,6 s, Champions kürzer). Durchschlägt Panzer, Schilde und Ausweichen und unterbricht Ansturm und Kriegsschrei.
- Nicht beliebig wiederholbar: nur aus dem Doppelsprung heraus, danach 8 s Abklingzeit (Anzeige neben der Ausdauerleiste).
- Schockwelle am Boden, kreisende Sterne über betäubten Gegnern, eigene Klänge für Sturz und Aufprall.
- Zwei neue Blutsegen: **Erdgrollen** (stapelbar, kürzere Abklingzeit und mehr Reichweite) und der seltene **Glutkrater** (brennender Boden an der Aufschlagstelle).
- Ausgleich für Ereignisse und Eigenheiten: Ein perfekter Block gibt eine Ladung Ausdauer zurück, nach einem Treffer bleibt der Barbar 0,9 statt 0,7 s unverwundbar, Eigenheiten kündigen sich früher an (die Moorleiche zeigt beim Hervorbrechen ein „!“), Ereignis-Wellen heilen 25 statt 15 %.

**Bestiary: Gegner-Eigenheiten**
- Jeder Gegner ab dem Finsterwald hat eine **eigene Mechanik**: Doppelsprung, Gegenhieb, Netz, Wurzelwelle, Abtauchen, Schwanzfeger, Giftlache, Regeneration, Ausweichen, Schildstoß, Bombe, Kriegsschrei, Feuertod, brennender Schild, Feuersäule und Ansturm.
- Neue Zustände für den Barbaren (im Netz gefangen, vergiftet, in Flammen) und Gefahrenzonen am Boden mit Ankündigung, die auch im Nebel sichtbar bleibt.
- Bogenwürfe mit Zielmarke, eigene Klänge für alle Eigenheiten, neue Abschnittshinweise mit dem jeweiligen Konter.

**Omens of Baal: Wellen-Ereignisse**
- Neue **Wellen-Ereignisse**: Blutmond, Belagerung, Hatz, Duell, Kopfgeld und Nebel verändern einzelne Wellen und bringen eigene Belohnungen (Punkte, doppeltes Gold, eine zusätzliche Segenswahl).
- Ab dem Finsterwald trifft es in jedem Abschnitt genau eine Welle, ab Welle 21 jede Welle mit 35 % Wahrscheinlichkeit. Ein Beutel sorgt dafür, dass sich nichts zu früh wiederholt.
- Eigenes violettes Banner mit Gong, Anzeige im HUD, rotes Mondlicht beim Blutmond, Dunkelheit mit Sichtkreis beim Nebel, ein fliehendes, golden leuchtendes Kopfgeld-Ziel mit Frist.
- Testparameter `?event=<id>`.

### v0.5 – Shop from Hell: Händler, zweiter Barbar, Menüs

**Throne Room: klassisches Menüsystem**
- Neues **Hauptmenü** statt Kurztasten auf dem Titelbild: Kampf beginnen · Ruhmeshalle · Steuerung · Optionen.
- Neues Menü **Optionen** mit getrennten Reglern für **Musik- und Effektlautstärke**, Ton, Sprache, Röhrenbild, Steuerungsart und Tastenbelegung – aus Hauptmenü und Pause erreichbar, alles gespeichert.
- **Pause** und **Game Over** sind jetzt Menülisten; neu sind *Lauf aufgeben* (mit Rückfrage, Punkte zählen) und *Barbar wechseln* / *Hauptmenü* nach dem Tod. Die Steuerungsübersicht lässt sich jederzeit ansehen.
- **Maus in allen Menüs:** Zeiger markiert, Linksklick wählt – auch bei Barbarenwahl, Segenskarten, Händler, Tastenbelegung und Ruhmeshalle. Im Kampf ist der Mauszeiger ausgeblendet.
- Einheitliche Bedienung (↑↓ / Enter / Esc) und Bronze-Auswahlbalken in allen Menüs; die Kurztasten B und R im Titel entfallen.

**Brothers in Blood: zweiter Barbar mit Kriegsaxt**
- Neuer wählbarer Barbar **Grakhul, der Schlächter**: martialischer gerüstet (geschlossener Hörnerhelm mit glühendem Sehschlitz, Bart, Kriegsbemalung, Stachel-Schulterstück) und mit einer großen zweihändigen Kriegsaxt. Der Axthieb holt weit aus und ist langsamer als das Schwert, trifft aber mit 30 statt 18 Schaden, etwas mehr Reichweite und Rückstoß.
- Der bisherige Barbar heißt jetzt **Korvan, die Klinge der Ruinen**. Alle Fähigkeiten (Tritt, Block, Rolle, Wirbel) sind für beide gleich.
- Neuer Auswahlbildschirm zwischen Titel und Steuerung mit animierten Porträts und Werten (Wucht, Tempo, Reichweite); die Wahl wird gespeichert.
- Eigene Klänge für Axthieb und Axttreffer, eigene Hiebspur; Steuerungsübersicht und HUD nennen die Waffe des gewählten Barbaren.
- Die Ruhmeshalle merkt sich den Barbaren (Waffen-Symbol, Feld `hero` im Export).

**Shop from Hell: Gold und Wanderhändler**
- Gegner lassen Gold fallen, das dir zufliegt; Champions zahlen besonders gut. Goldzähler im HUD.
- Nach jeder Champion-Welle erscheint ein Wanderhändler mit Handkarren und Laterne in der Arena. Sein Laden: Heiltränke, Geschmiedete Klinge, Kettenpanzer, Trollblut (Regeneration), Phönixfeder (Wiederbelebung), Blutreliquie (zusätzlicher Segen) und Knochenwürfel (Segenswahl neu würfeln).
- Neue Kampfaktion **Heiltrank** (Q / U), frei belegbar; Tränke, Feder und Würfel im HUD, gekaufte Ausrüstung im Pausemenü.
- Eigene Klänge für Münzen, Kauf, Trank, Würfel und den Händler. Testlauf mit Startgold über `index.html?gold=N`.

### v0.4 – Abschnitte und Blutsegen

**Blutsegen**
- Nach jeder Welle wählst du 1 aus 3 Blutsegen. Elf gewöhnliche Segen sind stapelbar: mehr Leben, Hieb- und Trittschaden, Ausdauer, Energie, Tempo, ein stärkerer Block, Heilung durch Tötungen.
- Nach jeder Champion-Welle gibt es eine seltene Wahl: Sturmwirbel, Spiegelklinge (zurückgeworfene Geschosse), Erdstoß, Unbeugsam (einmal dem Tod entkommen), Schlächterrausch und Henkersstreich.
- Neuer Auswahlbildschirm mit drei Karten und Stufenanzeige. Das Pausemenü listet die gewählten Segen auf. Eigener Klang beim Annehmen.
- Segen gelten nur für den laufenden Durchlauf, die Ruhmeshalle bleibt vergleichbar.

**Abschnitte: Wald, Sumpf, Höhle, Hölle**
- Alle fünf Wellen ein neuer Abschnitt mit eigener Kulisse, eigenem Licht und eigenen Partikeln: Finsterwald (Welle 6–10), Totenmoor (11–15), Schwarze Stollen (16–20) und ab Welle 21 das brennende Höllengemäuer, das bis zum Ende bleibt. Wechsel mit Abschnitts-Banner und Mosaik-Übergang.
- 16 neue Gegner, vier pro Abschnitt, je einer für Springer, Schildträger, Fernkämpfer und Schwergewicht – alle mit Champion-Färbung, die Schwergewichte auch mit Zorn-Palette. Vier neue Schilde und neue Geschosse: Giftspucke, Giftkugel, Wurfspeer, Feuerball.
- Champion im Finale jedes Abschnitts; ab Welle 21 kehren alle 20 Gegnertypen zurück und jeder kann als Champion auftreten.
- Neue Schwierigkeitskurve: Welle 1–20 steigt sanft an, ab Welle 21 steil (mehr und gleichzeitig mehr Gegner, mehr Leben und Schaden, kürzere Abstände).
- Testlauf ab beliebiger Welle mit `index.html?wave=N` (zählt nicht für Rekorde).

### v0.3 – Ausweichrolle, Ausdauer und Steuerung

**Steuerungsmodi und freie Tastenbelegung**
- Zwei Steuerungsmodi: **Nur Tastatur** und **Tastatur + Maus** (Linksklick Hieb, Rechtsklick Block, Daumentasten für Tritt und Rolle).
- Neues Menü **Tastenbelegung** (**B**): jede Kampfaktion mit zwei frei wählbaren Tasten oder Maustasten, getrennt für beide Modi, gespeichert im Browser.
- Tastenleiste, Steuerungsübersicht, Wellenhinweise und Kampftexte zeigen stets die aktuelle Belegung.

**Ausweichrolle und Ausdauer**
- Neue Ausweichrolle auf **Umschalt**: Hechtrolle in Laufrichtung, kurz unverwundbar, flach genug für Pfeile, rollt durch Gegner hindurch und entgeht auch den unblockbaren Hieben der Brut.
- Ausdauerleiste unter der Energie: Rolle und jeder geblockte Treffer kosten je ein Viertel, die volle Leiste reicht also für vier Aktionen. Sie füllt sich ständig von selbst wieder auf (leer bis voll in etwa 7 Sekunden). Ein perfekter Block kostet nichts.
- Bei leerer Leiste bricht die Deckung, und der Treffer geht voll durch.
- Vier neue Bilder für den Barbaren (Hechtsprung und Rolle) mit Nachbildern; eigener Rollen-Sound.

### v0.2 – 16-Bit-Optik und Sprites

**Austauschbare Sprite-Bögen**
- Alle Figuren liegen als PNG-Bögen in `assets/sprites/` und lassen sich mit jedem Grafikprogramm bearbeiten oder ersetzen.
- Festes Raster pro Figur (gleiche Zellgröße, gemeinsamer Fußpunkt), Aufbau in `assets/sprites/manifest.js`, Zeichenvorlagen in `assets/sprites/guides/`.
- Farbvarianten (glühende Klinge, Champions, Zorn der Brut) als eigene, optionale Bögen.
- Spiegeln, weißer Treffer-Blitz und Auflösen laufen ohne Pixel-Lesen – das Spiel startet weiterhin per `file://`.
- Generator und Export-Seite (`tools/`) erzeugen Bögen, Vorlagen und Manifest auf Wunsch neu.

**Handgepixelte Sprites und Versionsnummer**
- Handgepixelte 16-Bit-Sprites ersetzen die alten Vektorfiguren.
- Barbar mit 24 Bildern (Stehen, Laufen, Sprung, Ducken, Hieb, Tritt, Block, Treffer, Tod, Wirbel); die Klinge glüht bei voller Energie.
- Ghul, Kultist (Schild als eigene Ebene), Skelettschütze und Brut mit je 7–9 Bildern, eigenen Farbpaletten und Champions in Blutrot und Gold; rote Zorn-Palette für die unblockbaren Hiebe der Brut.
- Ducken ist so tief, dass Pfeile sichtbar über die Hörner fliegen.
- Versionsnummer auf dem Titelbildschirm, im Pausemenü und im Highscore-Export.

**16-Bit-Optik im SNES-Stil**
- Die Welt wird in 480×270 Pixeln gezeichnet und ganzzahlig, pixelscharf hochskaliert.
- Kulisse mit Farbstufen und Dithering statt weicher Verläufe, 15-Bit-Farben.
- Eingebaute Pixelschrift inkl. Umlaute und Akzente (keine Webfonts mehr nötig).
- HUD und Menüs als Fenster mit Bronze-Rahmen, segmentierten Leisten und Farbzyklus.
- Mosaik-Übergang bei jedem Bildwechsel; Röhrenbild (Scanlines) mit **C** umschaltbar.

### v0.1 – Erste Fassung: Kampf, Sprachen, Ruhmeshalle

**Ruhmeshalle**
- Bestenliste der besten 10 mit Namenseintrag am Spielende.
- Ruhmeshalle über **R** im Titel- und Game-Over-Bild.
- Export (**E**) als `.json`-Datei und Import (**I**) mit Zusammenführen der Listen.

**Deutsch und Englisch**
- Alle Spieltexte auf Deutsch und Englisch, Umschalten mit **T** (gespeichert, erster Start nach Browsersprache).
- Zahlen im Format der gewählten Sprache.

**Erste spielbare Fassung**
- Arena-Brawler über zwei Bildschirmbreiten mit endlosen, immer stärkeren Wellen.
- Kampf mit Hieb, Tritt und Block; perfekter Block kurz vor dem Treffer lädt Energie auf.
- Spezialangriff Wirbel bei voller Energie; Kombo-Multiplikator für Punkte.
- Vier Gegnertypen, die nach und nach erscheinen: Ghul, Schildkultist (Tritt bricht die Deckung), Skelettschütze (Pfeile auf Kopfhöhe – ducken oder blocken) und die gepanzerte Brut mit unblockbaren Hieben.
- Elite-Welle alle fünf Wellen mit einem Champion.
- Synthetisierter Ton, Pause- und Hilfebildschirm.

---

## English

Current version: **v0.6**

A 2D arena brawler for the browser (HTML5 Canvas, plain JavaScript). Playable in German and English.

The look is inspired by 16-bit console games: the world is drawn at 480×270 pixels and scaled up crisply, with colour bands and dithering instead of smooth gradients, hand-pixelled sprites for the barbarian and every monster (each with its own palette, champions in blood red and gold), a built-in pixel font (umlauts included), mosaic transitions and an optional CRT filter.

### Getting started

Open `index.html` in your browser – it also works with a double-click (`file://`); no installation or build step required.

### Menus

After a short studio intro (GlowishCoding, about 3 seconds – any key or click skips it) the game opens on the **main menu**: Begin the battle · Hall of Legends · Controls · Options. Every menu works the same way – **↑/↓** (or W/S, mouse wheel) chooses, **Enter** confirms, **Esc** goes back. The mouse works everywhere too: point at an entry to highlight it, left-click to pick it (also for the barbarian choice, boon cards, the merchant and key bindings).

- **Options:** separate music and effects volume (10% steps, with **←/→**, by clicking the bar or by dragging), sound on/off, language, CRT filter, input mode and **Key bindings …**. Everything is saved in your browser. Available from the main menu and while paused.
- **Pause** (**P** / **Esc**): Fight on · Controls · Options · Yield the run. Your blood boons and gear are listed below. *Yield the run* asks first; the run then ends as if you had fallen, and your score still counts for the Hall of Legends.
- **Game over:** after entering your name: Fight again · Change barbarian · Hall of Legends · Main menu.

### Barbarians

Via **Begin the battle** you choose your barbarian: **←/→** (plus the mouse wheel in mouse mode) or **1/2** chooses, **Enter** or your slash key marches into battle, **Esc** goes back. Your choice is saved and preselected next time.

| Barbarian | Weapon | Strike |
|---|---|---|
| **Korvan** – Blade of the Ruins | broadsword | 18 damage, swift (0.55 s) |
| **Grakhul** – The Butcher | two-handed war axe | 30 damage, a wide and sluggish swing (0.82 s), a little more reach and knockback |

Kick, block, dodge roll, whirl, boons and the merchant's wares are the same for both. So that the whirl charges just as fast despite the slower axe, every axe hit grants a little more energy.

### Controls

There are two control modes, each with its own bindings: **Keyboard only** and **Keyboard + Mouse**. Pick the mode and your keys under **Options → Key bindings** (from the main menu or while paused). Default bindings:

| Action          | Keyboard only      | Keyboard + Mouse            |
|-----------------|--------------------|-----------------------------|
| Move            | WASD / arrow keys  | WASD                        |
| Jump / double jump | W / ↑ (again in mid-air) | W (again in mid-air) |
| Earthsplitter (after the double jump) | S / ↓ in mid-air | S in mid-air |
| Slash           | J                  | Left mouse button           |
| Kick            | K                  | F / mouse button 4 (thumb)  |
| Block           | L                  | Right mouse button (hold)   |
| Dodge roll      | Shift              | Shift / mouse button 5      |
| Special attack  | Space              | Space / middle mouse button |
| Healing potion  | Q / U              | Q                           |

Fixed keys (in both modes):

| Action          | Key                |
|-----------------|--------------------|
| Menus: choose / confirm / back | ↑↓ (W/S, mouse wheel) / Enter or left click / Esc |
| Pause           | P / Esc            |
| Sound on/off    | M                  |
| Help            | H                  |
| Language DE/EN  | T                  |
| CRT filter on/off | C                |
| Export / import high scores | E / I (in the Hall of Legends) |
| Talk to the merchant / step through the gate | Enter / E (standing in front) |
| Cast a bone die | R (during a boon choice) |

On first launch the language follows your browser setting; your choice (via **T** or in the options) is saved. The CRT filter (**C**, scanlines) and the volume are remembered as well.

In the **Key bindings** menu, **↑/↓** selects an action and **←/→** the first or second slot (on the top row this switches the mode). **Enter** or a click on the cell rebinds the slot – just press the key or mouse button you want, **Esc** cancels. **Del** clears a slot, **R** restores the mode's defaults. A key that is already taken moves over to the new action. Enter and Esc are reserved for the menus, and the mouse wheel only works for actions you don't have to hold. If you bind a fixed key such as M or H, the action wins during battle. Every hint in the game shows your current bindings, and they are saved in your browser.

### Regions & enemies

Every five waves the scenery changes, and the enemies with it. Each region has four monsters of its own – one for each combat role: **leaper** (fast lunge), **shield-bearer** (a kick breaks the guard), **ranged** (missile at head height – duck or block) and **heavyweight** (armoured, later with red-glowing, unblockable blows). A champion awaits at the end of every region.

| Waves | Region | Leaper | Shield-bearer | Ranged | Heavyweight |
|---|---|---|---|---|---|
| 1–5 | The Blood Ruins | Ghoul | Cultist | Skeleton Archer | Brood |
| 6–10 | The Blackwood | Werewolf | Antlered Hunter | Giant Spider | Mouldering Giant |
| 11–15 | The Deadmire | Bog Corpse | Lizard Warrior | Swamp Hag | Bog Troll |
| 16–20 | The Black Deeps | Black Goblin | Orc Shieldguard | Goblin Spear-Thrower | Orc Warlord |
| 21+ | The Infernal Keep | Fire Imp | Hell Knight | Flame Conjurer | Horned Butcher |

Up to wave 20 the difficulty climbs gradually. From wave 21 on the Infernal Keep stays and the game goes on forever: all 20 enemy types return, any of them can appear as a champion, and enemy numbers, health, damage and speed now rise steeply. The goal is still the high score.

To try out a region, start the game straight into a later wave with `index.html?wave=16`. Such practice runs don't count towards the high score or the Hall of Legends.

#### Traits

From the Blackwood on, every enemy has a **mechanic of its own** on top of its combat role. The foes of the Blood Ruins have none – that is where you learn the basics. Champions share their kind's trait, and in hell they all meet. Red-glowing attacks ("!!") are unblockable here too.

| Enemy | Trait | Counter |
|---|---|---|
| Werewolf | **Double lunge**: if the leap misses or is blocked, it springs again at once | block twice or roll |
| Antlered Hunter | **Counterstrike**: a blow to its shield triggers a swift riposte | kick instead of slash |
| Giant Spider | **Web**: every second shot slows you for 2 s and stops you rolling | duck or block |
| Mouldering Giant | **Root wave**: stomps from afar, a wave races along the ground | jump or roll |
| Bog Corpse | **Submerge**: sinks, creeps closer unseen (only bubbles) and bursts up beneath you | keep moving, roll |
| Lizard Warrior | **Tail sweep**: every third attack sweeps low across the ground | jump or roll |
| Swamp Hag | **Poison pool**: every third throw arcs high and leaves a pool that poisons for 3 s | avoid the target mark and the pool |
| Bog Troll | **Regeneration**: heals after 2 s without being hit | keep up the pressure |
| Black Goblin | **Sidestep**: leaps away from some slashes; kicks always land | kick |
| Orc Shieldguard | **Shield ram**: charges in behind its shield; blocking costs a lot of stamina | jump or roll |
| Goblin Spear-Thrower | **Bomb**: every third throw is an arcing bomb that blows up shortly after landing | get out of the fire ring |
| Orc Warlord | **War cry**: makes every foe nearby faster and fiercer for 5 s | a kick breaks off the roar |
| Fire Imp | **Death blaze**: bursts shortly after dying | step back after the kill |
| Hell Knight | **Burning shield**: strike the shield with your blade and you catch fire | kick instead of slash |
| Flame Conjurer | **Fire pillar**: every second spell raises flames beneath you (glowing ring) | change your footing |
| Horned Butcher | **Onslaught**: charges across the arena from afar | roll through it or jump |

Poison and fire gnaw at your health for a few seconds. Webs, poison, fire and every hazard end with the wave.

### Wave events

Some waves fall under an evil omen. A violet banner heralds the **event**, and while it lasts its name stands below the wave display. Survive the wave and it pays a reward of its own, and you heal an extra 10% of your health (25% instead of 15%).

| Event | Effect | Reward |
|---|---|---|
| **Blood Moon** | foes are faster, wind up quicker and attack in greater numbers; red moonlight | double gold |
| **Siege** | only shield-bearers and ranged foes, more archers | +750 points |
| **The Hunt** | only leapers, almost twice as many, weaker but in quick succession | +500 points |
| **Duel** | a single, especially tough champion | +1,000 points |
| **Bounty** | a gold-glowing marked foe flees from you and escapes through a portal after 15 s; cornered, it leaps over you | slain: gold like a champion and an **extra boon choice** |
| **Fog** | you only see a narrow circle around the barbarian; beyond it only the flash of their attacks (!) gives foes away, more ranged foes | +750 points |

The Blood Ruins (waves 1–5) have no events. After that, exactly one wave per region is struck, the third or fourth. Champion waves and the arrival of new enemies are never affected. From wave 21 every non-champion wave has a 35% chance of an event, never twice in a row. No event repeats before all six have had their turn. For testing, `index.html?wave=8&event=fog` forces an event in the first wave (`bloodmoon`, `siege`, `hunt`, `duel`, `bounty`, `fog`; not ranked).

### Blood boons

After every wave you survive, Baal offers three gifts and you take one: **←/→** (or **A/D**, plus the mouse wheel in mouse mode) chooses, **Enter** or your slash key accepts, **1–3** takes one straight away. Boons last for the current run only. Every new run starts with the bare barbarian again, which keeps the Hall of Legends fair. The pause menu lists the boons you hold.

Common boons can be taken several times:

| Boon | Effect per rank | Max |
|---|---|---|
| Iron Hide | +20 max health, heals 20 at once | 5 |
| Heavy Steel | weapon strike +15% damage | 5 |
| Iron-Shod Boots | kick +50% damage, +25% knockback | 3 |
| Stubborn Blood | stamina regenerates 20% faster | 4 |
| Serpent Roll | roll costs 20% less stamina | 3 |
| Bloodthirst | +2 health per kill | 3 |
| Wrath | +25% energy gain | 3 |
| Vigilance | perfect-block window +40 ms | 3 |
| Bulwark | blocked blows −25% damage, block −15% stamina | 3 |
| Cauterise | +10% healing after each wave | 3 |
| Fleet Foot | +8% running speed | 3 |
| Rumbling Earth | Earthsplitter ready 1 s sooner, 10% more reach | 3 |

After every champion wave (every five waves) you choose from **rare boons** instead, each once per run:

| Boon | Effect |
|---|---|
| Stormwhirl | whirlwind with 35% more reach and four hits instead of three |
| Mirror Blade | a perfect block hurls missiles back at the enemy with double force |
| Earthshaker | a kick staggers every foe nearby |
| Unbroken | once per run, a killing blow leaves you at 30% health instead |
| Butcher’s Frenzy | every combo tier adds +8% damage |
| Headsman’s Stroke | foes below 15% health die to any blow |
| Magma Crater | the Earthsplitter leaves burning ground for 3 s (8 damage per second to foes standing in it) |

Once everything is used up, the **Blood Offering** remains: 30% health and 500 points.

### Gold & the merchant

Every foe you slay drops gold – heavyweights more than leapers, champions four times as much, and a little more with every wave. Coins near you fly to you on their own, and whatever is still lying around when a wave ends gathers to you as well. Coins left behind only burn away after a while.

After every champion wave (waves 5, 10, 15, 20 and every five waves after that) a **wandering merchant** steps out of a portal once you have chosen your boon. Walk up to him and press **Enter** (or **E**) to trade: **↑/↓** (or the mouse wheel, **1–7**) chooses, **Enter** or your slash key buys, **Esc** takes you back to the arena – the merchant waits. At the same time a **gate** opens on your other side, already showing the scenery of the next region. When you are done, step into it and press **Enter** (or **E**): you pass through and the next wave begins. Like boons, gold and wares last for the current run only.

| Ware | Effect | Price |
|---|---|---|
| Healing Potion | heals 40% health at the press of a key (**Q**), carry up to 3 | 30 |
| Forged Blade | slash and kick +12% damage (3 ranks) | 60 / 110 / 180 |
| Chainmail | −10% damage taken (3 ranks) | 70 / 130 / 210 |
| Troll Blood | after 3 s unharmed, +0.4 health per second (3 ranks) | 60 / 120 / 190 |
| Phoenix Feather | saves you from death once (50% health), can be bought again afterwards | 250, dearer each time |
| Blood Relic | an extra blood boon at once | 120, +60 each time |
| Bone Die | press **R** during a boon choice to draw new cards, carry up to 3 | 40 |

The HUD shows your gold, potions, feather and dice below the stamina bar; the pause menu lists the gear you bought. For testing, `index.html?wave=5&gold=500` starts with gold in your purse (not ranked).

### Hall of Legends (high scores)

Make the top 10 and you carve your name into the list at the end of a run (up to 12 characters, **Enter** confirms, **Esc** skips). A small sword or axe icon before the name shows which barbarian earned the score. The list is stored in your browser (`localStorage`). In the Hall of Legends, **E** exports it as a `.json` file and **I** imports such a file, merging it with your current list – handy for taking your high scores to another computer.

### Replacing sprites

Every character lives as a PNG sheet in `assets/sprites/` and can be edited or replaced with any image editor (Aseprite, GIMP, Photoshop …) – just overwrite the file and reload the game.

- **One sheet per character** (`player.png` and `axeman.png` for the two barbarians, `ghoul.png`, `werewolf.png`, `treant.png` … plus the shields `shield.png`, `shieldbark.png`, `shieldshell.png`, `shieldorc.png`, `shieldhell.png`): all animation frames in a grid of equally sized cells, row by row from left to right. All characters of a combat role share the same frame names.
- **1 image pixel = 1 game pixel.** All characters face **right**; the game mirrors them for facing left.
- **Foot point:** in every cell the character stands on the ground at the same spot. Cell size (`cell`), foot point (`foot`), frames per row (`cols`) and frame order (`frames`) are listed in `assets/sprites/manifest.js`.
- **Guides:** `assets/sprites/guides/*-guide.png` show each sheet enlarged with frame names, ground line and the foot point marked in red.
- **Colour variants** are separate sheets on the same grid: `player-glow.png` and `axeman-glow.png` (glowing blade or axe at full energy), `*-elite.png` (champions), `*-rage.png` and `*-elite-rage.png` (the heavyweights' unblockable blow). They are optional – if one is missing, the game uses the regular sheet.
- **Regenerating:** open `tools/sprite-export.html` in your browser; it builds all sheets, guides and `manifest.js` from the generator (`tools/sprite-generator.js`) and offers them as downloads. Note: this overwrites your own edits – make a backup first.

### Version history

All versions were renumbered retroactively to this scheme. Commit messages in the Git history still carry the old numbers (v0.5–v1.6).

#### v0.6 – Earthsplitter: wave events, traits, double jump

**Earthsplitter: double jump and ground smash**
- **Double jump**: a second leap in mid-air, with a somersault – to clear root waves, tail sweeps and onslaughts.
- **Earthsplitter**: press down after the double jump – the barbarian plunges, untouchable on the way down, and **stuns** every foe around him (1.6 s, shorter for champions). It cuts through armour, shields and sidesteps and breaks off onslaughts and war cries.
- No spamming: only out of a double jump, then an 8 s cooldown (shown beside the stamina bar).
- A shockwave across the ground, stars circling stunned foes, sounds of their own for the plunge and the impact.
- Two new blood boons: **Rumbling Earth** (stackable, shorter cooldown and more reach) and the rare **Magma Crater** (burning ground where you strike).
- Balancing against events and traits: a perfect block gives back a charge of stamina, after a hit the barbarian stays untouchable for 0.9 s instead of 0.7 s, traits are telegraphed earlier (the bog corpse shows a “!” as it bursts forth), event waves heal 25% instead of 15%.

**Bestiary: enemy traits**
- Every enemy from the Blackwood on has a **mechanic of its own**: double lunge, counterstrike, web, root wave, submerge, tail sweep, poison pool, regeneration, sidestep, shield ram, bomb, war cry, death blaze, burning shield, fire pillar and onslaught.
- New states for the barbarian (caught in a web, poisoned, ablaze) and ground hazards with warnings that stay visible in the fog.
- Arcing throws with a target mark, sounds of their own for every trait, new region hints naming each counter.

**Omens of Baal: wave events**
- New **wave events**: Blood Moon, Siege, The Hunt, Duel, Bounty and Fog change single waves and pay rewards of their own (points, double gold, an extra boon choice).
- From the Blackwood on, exactly one wave per region is struck; from wave 21 every wave with a 35% chance. A shuffled bag keeps events from repeating too soon.
- A violet banner of its own with a gong, an HUD display, red moonlight during the Blood Moon, darkness with a circle of sight in the Fog, and a fleeing, gold-glowing bounty target with a deadline.
- Test parameter `?event=<id>`.

#### v0.5 – Shop from Hell: merchant, second barbarian, menus

**Throne Room: a classic menu system**
- A new **main menu** replaces the shortcut keys on the title screen: Begin the battle · Hall of Legends · Controls · Options.
- New **Options** menu with separate **music and effects volume** sliders, sound, language, CRT filter, input mode and key bindings – reachable from the main menu and the pause, all of it saved.
- **Pause** and **game over** are now menus too; new are *Yield the run* (asks first, your score counts) and *Change barbarian* / *Main menu* after death. The controls overview can be opened at any time.
- **Mouse in every menu:** point to highlight, left-click to choose – including the barbarian choice, boon cards, the merchant, key bindings and the Hall of Legends. The cursor is hidden during battle.
- The same controls (↑↓ / Enter / Esc) and bronze selection bar in every menu; the B and R shortcuts on the title screen are gone.

**Brothers in Blood: a second barbarian with a war axe**
- New selectable barbarian **Grakhul, the Butcher**: more martial in his gear (closed horned helm with a glowing eye slit, beard, war paint, spiked pauldron) and wielding a huge two-handed war axe. The axe swing winds up wide and is slower than the sword, but hits for 30 instead of 18 damage with a little more reach and knockback.
- The original barbarian is now called **Korvan, Blade of the Ruins**. All abilities (kick, block, roll, whirl) are the same for both.
- New selection screen between title and controls with animated portraits and stats (might, speed, reach); your choice is saved.
- Sounds of their own for the axe swing and axe hits, a trail of its own; the controls overview and the HUD name the chosen barbarian's weapon.
- The Hall of Legends remembers the barbarian (weapon icon, `hero` field in the export).

**Shop from Hell: gold and the wandering merchant**
- Enemies drop gold that flies to you; champions pay especially well. Gold counter in the HUD.
- After every champion wave a wandering merchant with handcart and lantern appears in the arena. His wares: healing potions, Forged Blade, Chainmail, Troll Blood (regeneration), Phoenix Feather (revive), Blood Relic (an extra boon) and Bone Die (reroll a boon choice).
- New combat action **Healing potion** (Q / U), freely rebindable; potions, feather and dice in the HUD, bought gear in the pause menu.
- Sounds of their own for coins, buying, potions, dice and the merchant. Practice run with starting gold via `index.html?gold=N`.

#### v0.4 – Regions and blood boons

**Blood boons**
- After every wave you choose 1 of 3 blood boons. Eleven common boons stack: more health, slash and kick damage, stamina, energy, speed, a sturdier block, healing from kills.
- Every champion wave offers a rare choice: Stormwhirl, Mirror Blade (missiles hurled back), Earthshaker, Unbroken (cheat death once), Butcher’s Frenzy and Headsman’s Stroke.
- New selection screen with three cards and rank pips. The pause menu lists your boons. A sound of its own when you accept one.
- Boons last for the current run only, so the Hall of Legends stays fair.

**Regions: forest, swamp, cave, hell**
- A new region every five waves, each with its own scenery, light and particles: the Blackwood (waves 6–10), the Deadmire (11–15), the Black Deeps (16–20) and from wave 21 the burning Infernal Keep, which stays until the end. Regions change with a banner and a mosaic transition.
- 16 new enemies, four per region – one each for leaper, shield-bearer, ranged and heavyweight – all with champion colours, the heavyweights with a rage palette too. Four new shields and new missiles: venom spit, poison orb, thrown spear, fireball.
- A champion closes every region; from wave 21 all 20 enemy types return and any of them can appear as a champion.
- New difficulty curve: waves 1–20 rise gently, from wave 21 steeply (more enemies, more at once, more health and damage, shorter gaps).
- Practice run from any wave with `index.html?wave=N` (not ranked).

#### v0.3 – Dodge roll, stamina and controls

**Control modes and key remapping**
- Two control modes: **Keyboard only** and **Keyboard + Mouse** (left click slashes, right click blocks, thumb buttons kick and roll).
- New **Key bindings** menu (**B**): every combat action takes two keys or mouse buttons of your choice, separately for each mode, saved in your browser.
- The key bar, controls overview, wave hints and combat texts always show your current bindings.

**Dodge roll and stamina**
- New dodge roll on **Shift**: a diving roll in the direction you are moving, briefly invulnerable, low enough for arrows, rolls straight through enemies and even escapes the Brood's unblockable blows.
- Stamina bar below the energy bar: a roll and every blocked hit each cost a quarter, so a full bar lasts four actions. It keeps refilling on its own (empty to full in about 7 seconds). A perfect block costs nothing.
- With an empty bar your guard breaks and the blow lands in full.
- Four new barbarian frames (dive and roll) with afterimages, plus a sound of its own for the roll.

#### v0.2 – 16-bit look and sprites

**Replaceable sprite sheets**
- Every character lives as a PNG sheet in `assets/sprites/` and can be edited or replaced with any image editor.
- Fixed grid per character (same cell size, shared foot point), layout in `assets/sprites/manifest.js`, drawing guides in `assets/sprites/guides/`.
- Colour variants (glowing blade, champions, the Brood's rage) as separate, optional sheets.
- Mirroring, the white hit flash and the dissolve effect work without reading pixels – the game still runs via `file://`.
- Generator and export page (`tools/`) rebuild sheets, guides and manifest on demand.

**Hand-pixelled sprites and version number**
- Hand-pixelled 16-bit sprites replace the old vector figures.
- Barbarian with 24 frames (idle, run, jump, crouch, slash, kick, block, hit, death, whirlwind); the blade glows at full energy.
- Ghoul, cultist (shield on its own layer), skeleton archer and Brood with 7–9 frames each, their own palettes and champions in blood red and gold; a red rage palette marks the Brood's unblockable blows.
- Crouching is low enough for arrows to visibly pass over the horns.
- Version number on the title screen, in the pause menu and in the high-score export.

**SNES-style 16-bit look**
- The world is drawn at 480×270 pixels and scaled up by whole numbers, pixel-sharp.
- Backdrop with colour bands and dithering instead of smooth gradients, 15-bit colours.
- Built-in pixel font with umlauts and accents (no web fonts required).
- HUD and menus as windows with bronze frames, segmented bars and colour cycling.
- Mosaic transition on every screen change; CRT filter (scanlines) toggled with **C**.

#### v0.1 – First build: combat, languages, Hall of Legends

**Hall of Legends**
- Top-10 high-score list with name entry at the end of a run.
- Hall of Legends via **R** on the title and game-over screens.
- Export (**E**) as a `.json` file and import (**I**) that merges both lists.

**German and English**
- All game text in German and English, switch with **T** (saved; first launch follows the browser language).
- Numbers formatted for the chosen language.

**First playable build**
- Arena brawler spanning two screen widths with endless, ever-stronger waves.
- Combat with slash, kick and block; a perfect block just before impact charges energy.
- Whirlwind special attack at full energy; combo multiplier for points.
- Four enemy types unlocked over time: ghoul, shield cultist (a kick breaks their guard), skeleton archer (arrows at head height – crouch or block) and the armoured Brood with unblockable blows.
- Elite wave every fifth wave with a champion.
- Synthesised sound, pause and help screens.
