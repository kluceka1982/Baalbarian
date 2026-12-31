# Baalbarian

https://kluceka1982.github.io/Baalbarian/

![Baalbarian – box art](docs/boxart-en.png)

**Deutsch** · [English](#english)

Aktuelle Version: **v0.10.35**

Ein 2D-Arena-Brawler im Browser (HTML5 Canvas, reines JavaScript). Spielbar auf Deutsch und Englisch.

Die Optik ist an 16-Bit-Konsolenspiele angelehnt: Die Welt wird in 480×270 Pixeln gezeichnet und pixelscharf hochskaliert, mit Farbstufen und Dithering statt weicher Verläufe, handgepixelten Sprites für den Barbaren und alle Monster (eigene Farbpaletten, Champions in Blutrot und Gold), einer eingebauten Pixelschrift (inkl. Umlaute), Mosaik-Übergängen und einem abschaltbaren Röhrenbild. Fackeln, Feuer und Blitze werfen echtes Licht (WebGL 2): Figuren, Säulen und Glocken bekommen lange Schlagschatten und einen Lichtrand, der Mond schickt Lichtfahnen durch die Wolken, Flammen glühen. Nebel zieht über den Boden, Lachen und Eis spiegeln die Figuren, über Lava und Sand flirrt die Luft. Im Höllengemäuer hängen schwere Ketten im Vordergrund und öffnen sich um den Barbaren. Blut, Brandflecken und Risse bleiben 20 Sekunden am Boden liegen. Gegner und manche Herren kommen in Größenstufen aus der Tiefe nach vorn, Portalringe haben eine Vorder- und eine Rückseite, und schwere Stampfer schleudern Brocken zur Kamera.

## Starten

`index.html` im Browser öffnen – läuft auch per Doppelklick (`file://`), keine Installation und kein Build-Schritt nötig.

## Menüs

Beim Start lädt das Spiel alles vor – Skripte, Figuren, die Kulissen aller Reiche und die Lichteffekte –, damit im Lauf nichts mehr stockt. So lange glüht in der Esse eine Klinge vom Heft bis zur Spitze durch. Ist alles bereit, bleibt das Bild stehen, bis du klickst oder eine Taste drückst („Entfache die Glut“) – so kannst du den Rat in Ruhe zu Ende lesen, und der Browser erlaubt ab da Ton, Musik und Effekte laufen also von Anfang an. Nach einem kurzen Studio-Intro (GlowishCoding, etwa 3 Sekunden – jede Taste oder ein Klick überspringt es) beginnt das Spiel im **Hauptmenü**. Es besteht aus Kacheln mit eigenem Pixel-Symbol: oben die Modi **Blutarena** · **Endloser Abstieg**, darunter **Ruhmeshalle** · **Ruhmestaten** · **Meisterschaft** · **Statistik** · **Optionen**. Liegt ein [Runenstein](#runenstein) bereit, steht **Fortsetzen** als erste Modus-Kachel davor, unter den Kacheln Welle, Abschnitt und Punkte des gesicherten Laufs. Eine Zeile unter den Kacheln beschreibt die gewählte. Ausgegraut mit Schloss stehen Kacheln, die noch versiegelt sind: der [Endlose Abstieg](#endloser-abstieg) öffnet sich nach deinem ersten Sieg über Baal, die Meisterschaft öffnet sich, sobald ein Barbar Erfahrung hat, Statistik und [Ruhmestaten](#ruhmestaten) nach deinem ersten beendeten Lauf. Gesperrte Kacheln lassen sich anwählen (die Zeile nennt die Bedingung), aber nicht öffnen. Im Hauptmenü wählen **←/→/↑/↓** (oder deine Bewegungstasten, Mausrad) die Kachel, ↑/↓ wechselt zwischen den Reihen. Dahinter ragt Baals gehörnter Schatten mit glühenden Augen über dem Höllengemäuer auf, unter dem Blutmond stehen die vier Barbaren auf Felsvorsprüngen – der zuletzt gewählte im Feuerschein. Alle Menüs bedienst du gleich – **↑/↓** (oder deine Tasten für Springen/Ducken, Mausrad) wählt, **Enter** bestätigt, **Esc** führt zurück. Auch die Maus funktioniert überall: Zeiger auf einen Eintrag markiert ihn, ein Linksklick wählt ihn aus (auch in Barbarenwahl, Segenswahl, Händler und Tastenbelegung).

- **Statistik** („Buch der Gefallenen“): öffnet sich im Hauptmenü, sobald dein erster Lauf geendet hat – durch Tod, Aufgeben oder den Sieg über Baal. Sie zählt über alle Läufe hinweg, in neun Reitern: **Chronik** (Läufe, Tode, Siege, Spielzeit, Rekorde wie Bestpunkte, höchste Welle, beste Combo, schnellster Sieg über Baal; dazu die Zerbrochenen Reiche: wie viele der elf mittleren Reiche du je betreten hast, gefolgte Trugportale, neu gewürfelte Portale), **Kampf** (Gegner, Champions, Kopfgelder, Wellen, Schaden ausgeteilt und eingesteckt, wuchtigster Treffer, Hiebe, Tritte, Blocks, Ausweichrollen, zertretene Deckungen, Wirbelangriffe, Sturzangriffe; unter „Kniffe der Herren“ im Sarg gesperrte Seelen, zerquetschte Ratten und gewonnene Ballwechsel), **Bestiarium** (alle 52 Gegnerarten nach Reich auf drei Seiten: je Art erschlagen, davon Champions und wie oft sie dich getötet hat – nie begegnete Gegner bleiben „???“; unter „Baals Traum“ steht der Schattenbarbar), **Sagen** (fünfzehn Seiten Vorgeschichte: je Reich seine Sage, sein Herr und seine vier Gegner, dazu die vier Barbaren und der Abgrund – jede Zeile öffnet sich erst beim Spielen, die Sage eines Herrn erst nach dem Sieg über ihn), **Schicksal** (Tode je Reich, häufigster Todesort, ärgster Feind, häufigster Pfad durch die drei mittleren Reiche, überstandene Omen je Art), **Bosse** (alle 13 auf drei Seiten: je Boss Kämpfe, Siege, Siegquote, Bestzeit und Niederlagen, dazu die Siege über Baal je Stufe – nie bekämpfte Bosse zeigen nur ein verpixeltes Schattenbild), **Barbaren** (Läufe, Siege, Erschlagene, Bestpunkte, Spielzeit und liebstes Reich – das mit den meisten Bossiegen – je Barbar), **NG+** (die Regeln der Aschenacht und von Baals Traum: Aschegänger aufgestanden und Aschehäufchen gelöscht, vom Blitz Erschlagene, überstandene Zangenschläge, Pulshiebe, besiegte Schattenbarbaren, genommene verdorbene Segen) und **Beute** (Gold, Waren, Blutsegen, Knochenwürfel, Tränke, Phönixfedern). Reiter mit **←/→**, Tab, Mausrad oder Klick, Seiten mit **↑/↓** oder Klick auf ◀ ▶, **Esc** führt zurück. Wie in der Ruhmeshalle exportiert **E** Ruhmeshalle und Statistik als `.json`-Datei, **I** importiert eine solche Datei. Testläufe (`?wave=…`, `?boss=…` usw.) zählen nicht. Wer schon vor der Statistik gespielt hat, findet sie sofort; die Rekorde stammen dann aus der Ruhmeshalle, die Summen zählen ab dem Update.
- **Neue Version:** Liegt auf dem Server eine neuere Spielversion, als dein Browser gerade zeigt, erscheint oben im Hauptmenü ein Banner. Ein Klick darauf (oder **U**, am Controller **X / □**) lädt sie. In der Pause steht der Hinweis neben der Versionsnummer, dort wird nichts neu geladen. Per Doppelklick (`file://`) gibt es keine Prüfung.
- **Chronik der Versionen:** Ein Klick auf die Versions-Plakette am Titel-Logo (oder **N**, am Controller **Ansicht / Create**) öffnet ein Fenster mit der Versionsgeschichte – nach Updates gruppiert, jedes mit einem Einleitungssatz, jede Version mit ein bis fünf Stichpunkten. Blättern mit **↑/↓** oder dem Mausrad, **←/→** springt von Update zu Update (Controller: Steuerkreuz oder **LB/RB**), **Bild↑/Bild↓** blättert seitenweise, **Pos1/Ende** führt an Anfang und Ende. **Esc**, **Enter**, Rechtsklick oder erneut **N** führt zurück.
- **Optionen:** Lautstärke für Musik und Effekte (10-%-Schritte, mit **←/→**, per Klick auf die Leiste oder durch Ziehen), Ton an/aus, Sprache, Röhrenbild, **Grafikeffekte** (siehe unten), Vollbild, Steuerungsart und **Tastenbelegung …**. Alles wird im Browser gespeichert. Erreichbar aus dem Hauptmenü und aus der Pause. Nur aus dem Hauptmenü: **Fortschritt zurücksetzen …** – Sicherung exportieren, Statistik löschen, Ruhmeshalle leeren, Meisterschaft zurücksetzen, Ruhmestaten zurücksetzen oder gesamten Fortschritt löschen (samt Meisterschaft, Ruhmestaten, NG+-Stufen, wahrem Ende und Runenstein); jede Löschung fragt nach, Einstellungen bleiben.
- **Pause** (**P** / **Esc**, P umbelegbar): Weiterkämpfen · Status · Ruhmestaten · Steuerung · Optionen · Lauf aufgeben. *Lauf aufgeben* fragt nach; der Lauf endet dann wie ein Tod, die Punkte zählen für die Ruhmeshalle. Nach einem Boss (solange Händler und Tor in der Arena stehen) kommt **Speichern & Beenden** hinzu – mit Rückfrage, danach geht es ins Hauptmenü.
- **Game Over:** nach der Namenseingabe Erneut kämpfen · Barbar wechseln · Ruhmeshalle · Hauptmenü. Trägt der Lauf einen [Runenstein](#runenstein), steht **Vom Runenstein weiterkämpfen** davor. Stirbst du in einer freigeschalteten NG+-Stufe, heißt der erste Eintrag „In New Game+1 erneut kämpfen“ (bzw. +2) und beginnt dort mit deinem Erbe. Im Endlosen Abstieg heißt er „Erneut absteigen“.
- **Sieg** (nach Baal und dem Abspann): Namenseingabe, Ruhmeshalle, dann New Game+ beginnen · Ruhmeshalle · Hauptmenü. Wer ins Hauptmenü geht, beendet den Lauf; die erreichte NG+-Stufe bleibt aber als Startpunkt freigeschaltet (siehe [Spielende & New Game+](#spielende--new-game)).

## Barbaren

Über die Kachel **Blutarena** (bzw. **Endloser Abstieg**) wählst du deinen Barbaren: **←/→** (im Mausmodus auch das Mausrad) oder **1–4** wählt, **Enter** oder die Hieb-Taste bestätigt, **Esc** führt zurück. Die Wahl wird gespeichert und ist beim nächsten Mal vorausgewählt. Jede Karte zeigt oben rechts den [Meistergrad](#meisterschaft) des Barbaren; **↑/↓** wechselt beim gewählten Barbaren die Palette (alle freigeschalteten: Normal, Gezeichnet, Knochenweiß, Blutgold, Abgrund).

**I** (Controller: **Y / △**, Maus: Rechtsklick, außerdem die Hilfe-Taste **H**) öffnet die **Kampfweise** des gewählten Barbaren: links Porträt, Waffe, Werte und Grad, rechts seine Spielweise und je ein Absatz zu Hieb, beiden Eigenheiten, Wirbel und Sturzangriff – mit den echten Grundwerten aus `js/config.js` (ohne Narben). **←/→**, Mausrad, **1–4** oder ◀ ▶ blättert durch die Barbaren, **Enter** oder die Hieb-Taste zieht mit ihm in den Kampf, **Esc**, **I** oder Rechtsklick führt zurück zur Wahl.

Kommst du aus dem Hauptmenü, folgt ein kurzer **Vorspann** aus fünf Bildern: Fünf Zeilen erzählen, wie der rote Mond die Horden der Nacht weckt – und wer sich ihnen entgegenstellt. **Enter**, die Hieb-Taste oder ein Klick schreibt die Zeile fertig bzw. blättert weiter, **Esc** überspringt; sonst läuft es von selbst. Danach erklärt die Steuerungs-Tafel Moves, Feinde und Überleben; sie bleibt stehen, bis du mit **Enter**, Wirbel oder Klick in den Kampf ziehst. Bei „Erneut kämpfen“, „Barbar wechseln“, einem Start in NG+ und New Game+ entfällt das Storybild.

Hast du schon einmal New Game+ erreicht, folgt auf die Barbarenwahl die **Stufenwahl** („Wähle deine Prüfung“): **Normal** oder jede freigeschaltete NG+-Stufe, darunter steht das Erbe der markierten Stufe. **↑/↓** oder die Maus wählt, **Enter** bzw. ein Klick bestätigt, **Esc** führt zurück zur Barbarenwahl. Die Wahl ist beim nächsten Mal vorausgewählt.

| | **Korvan** – Die Klinge der Ruinen | **Grakhul** – Der Schlächter | **Vesh’kar** – Der Blutrufer | **Rhazka** – Die Krallenbestie |
|---|---|---|---|---|
| Waffe | Breitschwert | zweihändige Kriegsaxt | Knochenstab mit Blutkristall | zwei Metallklauen an eisernen Fesseln |
| Hieb | 20 Schaden, schnell (0,46 s) | 30 Schaden, weit ausholend und träge (0,82 s), etwas mehr Reichweite und Rückstoß | 14 Schaden, mittleres Tempo (0,56 s), die größte Reichweite (90) | **zwei Schnitte** à 9 Schaden, das schnellste Tempo (0,34 s), die kürzeste Reichweite (55); wenig Energie je Schnitt |
| Eigenheiten | **Riposte:** Nach einem perfekten Block ist der nächste Hieb binnen 1,2 s eine Riposte – doppelter Schaden, bricht Schilde und den Block des Schattenbarbaren.<br>**Klingenkette:** Der dritte treffende Hieb in Folge (je höchstens 0,5 s Pause) wird zum **Ausfallstich**: +40 Reichweite, ×1,5 Schaden und Rückstoß, ein Satz nach vorn. Ein Tritt, eine Rolle oder ein voller Treffer reißt die Kette. | **Eiserner Wille:** Trifft ihn ein voller Treffer im Ausholen oder Zuschlagen, läuft der Hieb weiter – 30 % weniger Schaden, kein Rückstoß. Die Combo reißt trotzdem.<br>**Schildspalter:** Zwei Axthiebe binnen 2 s auf denselben Schild brechen die Deckung wie ein Tritt (auch beim Schattenbarbaren). Der erste prallt noch ab. | **Fluchmal:** Hieb, Seelensog und Blutbann setzen je ein violettes Mal (über dem Kopf sichtbar, auch im Nebel und bei *Schattenhaft*; es verblasst nach 4 s ohne neues Mal). Beim dritten **zerbirst der Fluch**: 25 Zusatzschaden, durch Panzer und Standfestigkeit, bricht *Gepanzert* wie ein Tritt und lässt den Moortroll 3 s lang nicht heilen. Das Mal sickert durch Schilde und den Block des Schattenbarbaren – das dritte bricht seinen Block –, nur die Glut des Höllenritter-Schilds frisst es; dafür fängt der Stab dort kein Feuer. Den Kriegsschrei und den Ansturm bricht der Fluch nicht.<br>**Seelenernte:** Jeder Fluchbruch gibt +10 Energie. | **Blutung:** Jeder Schnitt und der Reißwirbel lassen bluten – 2 s lang 3 Schaden pro Sekunde, frischt nur auf, geht durch jeden Panzer und hält den Moortroll vom Heilen ab; ein Blutstropfen über dem Kopf verrät den Gegner auch im Nebel. Auch Henkersstreich richtet durch Blutung hin, der Kultist kann blutend nicht opfern. Der Schwarzgoblin entkommt nur dem ersten Schnitt, Gegenhieb und *Stachelhaut* zählen einmal je Hieb.<br>**Raserei:** Jede Kombo-Stufe (alle 5 Treffer) macht sie 5 % schneller – Hieb, Tritt und Lauf, bis +20 %. Ein voller Treffer reißt die Kombo und damit die Raserei. |
| Wirbel | **Klingensturm:** 0,9 s, 5 Treffer à 10, wenig Rückstoß – er läuft dabei mit vollem Tempo | **Schlachtmühle:** 1,1 s, steht fest, die Axt kreist flach in Radius 140 (ein Glutring am Boden zeigt die Reichweite), 3 Treffer à 15, dann holt er aus zum **Endschlag** (30 Schaden, wirft um) | **Seelensog:** 0,9 s, ein Strudel aus Geistern in Radius 125, 3 Treffer à 10 – er **zieht die Gegner zu sich heran**, statt sie wegzustoßen (nicht Bosse, Kopfgeld-Ziele und den Schattenbarbaren); jeder Treffer setzt ein Mal | **Reißwirbel:** 0,6 s, sie **bohrt sich 260 px** in Blickrichtung durch die Arena, 6 Treffer à 7, jeden Gegner höchstens zweimal – alle bluten. An Arenawand, Säule, einem Stürmenden, einem gehobenen Schild, Vharogs Knochenschild (von vorn) oder dem Stein des Blutgötzen prallt sie ab und dreht dort aus; im Treibsand und im Bodennetz der Spinnenkönigin bohrt sie nur halb so weit. Aschehäufchen auf dem Weg verlöschen, Fässer rollen, Säulen fallen |
| Sturzangriff | **Sturzklinge:** kleinerer Kreis (100), 1,2 s betäubt, schon nach **5 s** wieder bereit | **Erdriss:** Aufprall wie gewohnt, dann läuft eine **Schockwelle** 240 px nach beiden Seiten über den Boden (betäubt 1 s, springende Gegner entgehen ihr); Abklingzeit **10 s** | **Blutbann:** 10 Schaden und nur 0,8 s betäubt, dafür ein Mal und ein **Bannkreis**, der 3 s liegen bleibt: Gegner darin laufen mit 40 % Tempo (Kopfgeld-Ziele mit 70 %, auch auf Treibsand nie langsamer), holen halb so schnell aus, springen nicht (kein Satz, kein Übersprung, kein Ausweichsprung) und tauchen nicht ab; Aschehäufchen darin verlöschen, der Ghul frisst dort nicht. Mit **Glutkrater** brennt der ganze Kreis (8 Schaden/s) und zündet Fässer | **Raubvogelsturz:** Sie stürzt **schräg** auf einen Landepunkt 120 px voraus (ein Fadenkreuz am Boden zeigt ihn). Wer dort steht, wird **aufgespießt**: dreifacher Schaden, 2,2 s betäubt, blutet. Der Rest im kleineren Ring (90) ist 1 s betäubt; eine Säule im Ring fällt in Sturzrichtung |

Tritt, Block, Ausweichrolle, Doppelsprung, Segen und Händlerwaren sind für alle gleich (Sturmwirbel gibt jedem Wirbel einen Treffer mehr). Damit der Wirbel trotz der langsameren Axt gleich schnell bereit ist, bringt jeder Axttreffer etwas mehr Energie. Beim Wirbel und beim Sturzangriff stößt der Barbar einen **Kampfschrei** aus – Grakhul mit tieferer, Vesh’kar mit der tiefsten, Rhazka mit einer hohen, fauchenden Stimme.

Wirbel und Sturzangriff heißen bei jedem Barbaren anders (Klingensturm und Sturzklinge, Schlachtmühle und Erdriss, Seelensog und Blutbann, Reißwirbel und Raubvogelsturz). Im Spiel steht immer der Name des gewählten Barbaren; „Wirbelangriff“ und „Sturzangriff“ sind nur die Oberbegriffe, etwa in Tastenbelegung, Statistik und Ruhmestaten.

## Meisterschaft

Jeder Barbar wächst über alle Läufe hinweg: Er sammelt in jedem Lauf **Erfahrung (EP)** – auch wenn er früh fällt – und steigt bis **Grad 100** auf. Jeder Barbar hat seinen eigenen Grad. Jeder Aufstieg bringt eine **Narbe**; so wird jeder Barbar langsam stärker, und auch ein gescheiterter Lauf bringt ihn voran.

- **Erfahrung:** 10 EP je überstandener Welle, 30 + 10 × Platz im Durchgang je Boss (40 … 80), 25 EP für ein Reich, das dieser Barbar zum ersten Mal betritt, 100 EP für Baals Sturz und 1 EP je 5 Erschlagene. Hart zählt ×1,5, Albtraum ×2; im Endlosen Abstieg gilt stattdessen der Kreisfaktor (I ×1, II ×1,5, III ×2, danach +0,25 je Kreis bis ×4), Baals Sturz zählt je Kreis. Testläufe (`?wave=…`, `?mastery=…`, Dev-Cheats …) zählen nicht.
- **Kurve:** Grad n → n + 1 kostet 60 + 12 × (n − 1) EP – vorn schnell (Grad 5 nach 312 EP, Grad 10 nach 972), hinten lang (Grad 50 nach 17.052, Grad 100 nach 64.152 EP).
- **Abrechnung am Laufende** (Tod, Aufgeben, Sieg, Speichern & Beenden): Rechts unten auf dem Game-Over-Bildschirm (beim Sieg neben den Punkten) stehen die EP je Quelle, der Grad-Balken füllt sich, jeder Aufstieg klingt wie ein Amboss mit Glocke, darunter die neuen Narben. Gezählt wird je Lauf nur der Zuwachs: Wer vom Runenstein weiterkämpft oder in New Game+ weiterspielt, bekommt nichts doppelt.
- **Der Grad gilt ab dem nächsten Lauf:** Zu Laufbeginn wird er eingefroren; Narben, die man im Lauf verdient, wirken erst im nächsten. Ein Runenstein behält den Grad, mit dem der Lauf begann.

| Narben | auf Grad | Wirkung |
|---|---|---|
| **Grundnarben** | jedem Grad, der nicht durch 5 teilbar ist (dazu die letzte auf Grad 100) | reihum Leben → Schaden → Ausdauer-Erholung → Rollenwert, je 20-mal, nach Rolle gewichtet (Tabelle unten) |
| **Barbaren-Narben** | 5, 15 … 95 | schärfen Eigenheiten, Wirbel und Sturzangriff (z. B. Korvans Riposte ×2,25, Grakhuls Endschlag 40, Vesh’kars Fluchbruch 35, Rhazkas Blutung 5/s) |
| **Startvorteile** | 10, 20 … 100 | Grad 10: +1 Heiltrank · 20: 50 Gold · 30: ein Knochenwürfel · 40: **Erste Weihe** (eine Segenswahl vor Welle 1) · 50: eine Phönixfeder · 60: +1 Heiltrank · 70: Startgold 150 · 80: ein zweiter Würfel · 90: alle Händlerpreise −10 % · 100: die Erste Weihe wird selten (mit Barbaren-Segen) |

| Grad 100 | Korvan | Grakhul | Vesh’kar | Rhazka |
|---|---|---|---|---|
| Leben (Grad 1: 100) | 140 | 160 | 140 | 120 |
| Schaden | +25 % | +20 % | +15 % (Wirbel und Sturzangriff ×1,61) | +20 % |
| Ausdauer-Erholung (20/s) | 26/s | 24/s | 26/s | 28/s |
| Rollenwert | Energiegewinn +30 % | erlittener Schaden −10 % | Wirbel und Sturzangriff +40 % | Lauftempo +15 % |

Narben gelten in jeder Stufe und lassen sich nicht ablegen; Gegner wachsen nicht mit. Sie stapeln mit den Blutsegen (Zuschläge addieren sich, Faktoren multiplizieren sich), die Untergrenzen der Segen bleiben. Startvorteile kommen auch zum NG+-Erbe hinzu, gedeckelt wie im Laden.

- **Gezeichnet:** Wer Grad 100 erreicht, ist **Gezeichnet** und bekommt eine eigene Palette – Korvan mit goldgefasster Klinge und blutrotem Umhang, Grakhul in schwarzem Fell mit glimmender Axt, Vesh’kar in blutroter Kutte mit goldenen Runen, Rhazka mit blutroten Klauen und Kriegsbemalung. Sie wird automatisch angelegt und lässt sich in der Barbarenwahl mit **↑/↓** oder in der **Gestalt** (Taste **G**) wieder abwählen; auch der Schattenbarbar trägt sie. Danach gibt es je 1.500 EP einen **Ruhmesstern** (★).
- **Anzeige:** Die Zahl in der Wappenspitze ist der Grad, der Wappenrahmen wechselt von Eisen (1–24) über Bronze, Silber und Gold bis zum glimmenden Gold (100). Im Kampf zeigt eine schmale **Erfahrungsleiste** unter der Energieleiste die EP zum nächsten Grad (ab Grad 100 zum nächsten Ruhmesstern), samt der EP dieses Laufs; steigt der Barbar mitten im Lauf auf, springt die Wappenzahl mit goldenem Winkel auf den neuen Grad und eine kurze Meldung nennt die neue Narbe – sie gilt wie alle Narben erst ab dem nächsten Lauf. In der Barbarenwahl steht oben rechts auf jeder Karte der Grad mit EP-Balken, darunter für den gewählten Barbaren die nächste Narbe. Im Status (Pause) zeigt der Reiter **Meisterschaft** Grad, Grundnarben mit Gesamtwirkung, Barbaren-Narben und Startvorteile; die Werte im Reiter „Werte“ enthalten die Narben schon. Ab Grad 50 weist die Stufenwahl auf Hart hin. Die Ruhmeshalle zeigt den Grad unter dem Barbaren-Symbol.
- **Zurücksetzen und Export:** Optionen → Fortschritt zurücksetzen → **Meisterschaft zurücksetzen** (alle Barbaren auf Grad 1, die Palette fällt auf Normal). Die Exportdatei (seit `version: 4`, jetzt `version: 6`) trägt die Meisterschaft mit; beim Import gilt je Barbar der höhere Stand.
- **Im Hauptmenü:** Die Kachel **Meisterschaft** (offen, sobald ein Barbar Erfahrung hat) zeigt je Barbar (Reiter, ←/→) Grad, EP, die Gesamtwirkung der Grundnarben und den ganzen Pfad von Grad 2 bis 100 – Errungenes hell, Offenes gedämpft, eine goldene Linie markiert den Stand; ↑/↓, Bild↑/↓, Pos1/Ende oder das Mausrad blättern, unter der Liste stehen Wirkung und wie viele EP bis dahin fehlen.
- **Test:** `?mastery=40` spielt alle Barbaren auf diesem Grad (1–100), speichert nichts und zählt als Testlauf.

## Ruhmestaten

93 Taten in zehn Gruppen – **Der Weg hinab**, **Kniffe der Herren**, **Kampfkunst**, **Omen & Horde**, **Gold, Händler & Askese**, **Barbaren & Meisterschaft**, **Asche & Traum**, **Zerbrochene Reiche & Arena**, **Der Abgrund** und **Geheimnisse** –, jede mit eigenem Pixel-Symbol und einem Rang: **Bronze**, **Silber** oder **Gold** (15 / 47 / 31). Der Lohn ist nur Zier – Beinamen und drei Paletten, keine Werte –, die Ruhmeshalle bleibt vergleichbar.

- **Bildschirm:** Die Kachel **Ruhmestaten** im Hauptmenü öffnet sich nach dem ersten beendeten Lauf, ihre Zeile zählt die errungenen Taten („27 von 71“); aus der Pause geht es ebenfalls hinein. Reiter je Gruppe mit **←/→**, Tab, Mausrad, Klick oder LB/RB, die Liste mit **↑/↓**, Bild↑/↓ und Pos1/Ende; **Esc**, B oder Rechtsklick führen zurück. Jede Zeile zeigt Symbol, Rang, Name und Bedingung, Zähler-Taten einen Fortschrittsbalken („347 / 1.000“), errungene das Datum. Oben stehen die errungenen Taten gesamt und je Rang, der getragene Beiname und der Weg zur Palette Blutgold.
- **Verhüllt bis zur Begegnung:** Die Kniff-Tat eines Herrn nennt Namen und Bedingung erst, wenn du ihn einmal bekämpft hast – davor steht dort ein verpixeltes Schattenbild. Taten aus Hart und Albtraum bleiben verhüllt, bis die Stufe erreicht ist. Die Gruppe **Der Abgrund** (neun Taten des [Endlosen Abstiegs](#endloser-abstieg): Kreis II, III und V erreichen, Welle 100, Baal in einem Abstieg dreimal stürzen, eine Welle mit allen zehn Flüchen, Kreis IV ohne gelösten Fluch und ohne Runenstein nach dem Tod, Kreis V ohne Baals Zehnt, alle elf mittleren Reiche in einem Abstieg) erscheint samt Reiter und Zählung erst, wenn dein erster Abstieg geendet hat. Die fünf **Geheimnisse** zeigen bis zum Erringen nur „???“ und eine dunkle Andeutung.
- **Im Kampf:** Eine Plakette unter den Vorräten nennt die Tat in ihrer Rangfarbe – an der Stelle der Grad-Meldung und nie zugleich mit ihr –, dazu ein tiefer Gong mit Amboss-Nachhall (je Rang ein heller Schlag mehr). Der Kampf läuft weiter. Game Over und Sieg führen die neuen Taten des Laufs in einer Zeile unter der Laufstatistik auf.
- **Beinamen:** Fünfzehn Taten schalten einen Beinamen frei, etwa Götzenstürzer, Gottesmörder, Zehntausendschlächter, Der Kartograf oder Abgrundgänger. **Enter** oder ein Klick auf eine errungene Tat legt ihn an, noch einmal legt ihn ab. Die Ruhmeshalle zeigt ihn klein unter dem Namen des Laufs.
- **Paletten:** **Knochenweiß** (Sieg über Baal im Albtraum) mit bleicher Haut, Knochenrüstung und kalt glimmender Waffe, **Blutgold** (46 Taten, die Hälfte; wer es vor v0.9.4 mit 35 Taten freigeschaltet hat, behält es) mit Rüstung in Blutrot und Gold. Dazu **Abgrund** (Kreis VI im Endlosen Abstieg, siehe [Lohn der Tiefe](#endloser-abstieg)). Alle stehen neben Normal und Gezeichnet in der **Gestalt** der Barbarenwahl (Taste **G** oder Knopf auf der Karte; **↑/↓** wechselt auf der Karte schnell zwischen errungenen), auch der Schattenbarbar trägt sie.
- **Was zählt:** nur echte Läufe, Testläufe (`?wave=…`, `?boss=…`, `?mastery=…`, `?endless=…`, Dev-Cheats …) nie. Im Endlosen Abstieg zählen die Zähler-Taten und die meisten Ereignis-Taten mit, nicht aber Geizkragen, Asket, Verdorben bis ins Mark und Wanderer ohne Wiederkehr, die an einen Durchgang der Blutarena gebunden sind. Die Trophäe im Titelbild verlangt nur die Gold-Taten der Blutarena. Ein Lauf, der in einer freigeschalteten NG+-Stufe beginnt, zählt voll; Erbe und Startvorteile gelten bei „nichts gekauft“ und „kein Trank“ nicht als Kauf bzw. Trank. Viele Taten lesen das Buch der Gefallenen (dort neu: zurückgetretene Geschosse). Wer schon gespielt hat, bekommt diese beim ersten Start nachträglich, markiert als „vor den Ruhmestaten errungen“, mit einem einzigen Hinweis im Hauptmenü.
- **Runenstein:** Nach „Speichern & Beenden“ geht nichts verloren. Wer nach dem Tod vom Runenstein weiterkämpft, verwirkt Geizkragen und Asket, und die Ketten (Makellos, Eiserne Wand, Pulshiebe) beginnen von vorn.
- **Zurücksetzen und Export:** Optionen → Fortschritt zurücksetzen → **Ruhmestaten zurücksetzen**; Taten, die auf der Statistik beruhen, kehren dabei sofort als „vor den Ruhmestaten errungen“ zurück. „Gesamten Fortschritt löschen“ nimmt die Taten mit. Die Exportdatei (`version: 5`, jetzt `version: 6`) trägt sie mit, samt dem tiefsten erreichten Kreis; beim Import gilt je Tat das frühere Datum. Im Entwicklermodus (`?dev=1`) löst der Reiter **Taten** einzelne Taten aus oder setzt alle zurück – das macht den Lauf zum Testlauf.

## Steuerung

Es gibt drei Steuerungsmodi mit je eigener Belegung: **Nur Tastatur**, **Tastatur + Maus** und **Controller** (siehe unten). Modus und Tasten stellst du unter **Optionen → Tastenbelegung** ein (aus dem Hauptmenü oder der Pause) oder direkt aus der Steuerungsübersicht (**Tab** oder Klick). Die Steuerungsübersicht selbst findest du unter **Optionen → Steuerung** und in der Pause. Alle Aktionen der ersten beiden Tabellen lassen sich frei umbelegen. Standardbelegung im Kampf:

| Aktion          | Nur Tastatur       | Tastatur + Maus             |
|-----------------|--------------------|-----------------------------|
| Bewegen         | WASD / Pfeiltasten | WASD                        |
| Springen / Doppelsprung (kostet Ausdauer) | W / ↑ (in der Luft erneut) | W (in der Luft erneut) |
| Sturzangriff (nach dem Doppelsprung) | S / ↓ in der Luft | S in der Luft |
| Sturzangriff, eigene Taste (optional) | unbelegt | unbelegt |
| Schlag          | J                  | Linke Maustaste             |
| Tritt           | K                  | F / Maustaste 4 (Daumen)    |
| Blocken         | L                  | Rechte Maustaste (halten)   |
| Ausweichrolle   | Umschalt (Shift)   | Umschalt / Maustaste 5      |
| Spezialangriff  | Leertaste          | Leertaste / Mittlere Maustaste |
| Heiltrank       | Q / U              | Q                           |

Allgemeine Aktionen (Standard in beiden Modi, ebenfalls umbelegbar):

| Aktion          | Taste              |
|-----------------|--------------------|
| Händler ansprechen / Tor durchschreiten | E (davor stehend; Enter geht immer) |
| Knochenwürfel werfen | R (bei der Segenswahl und vor den Toren) |
| Pause           | P (Esc geht immer) |
| Hilfe (Tastenleiste) | H             |
| Ton an/aus      | M                  |
| Sprache DE/EN   | T                  |
| Röhrenbild an/aus | C                |
| Vollbild an/aus | F (Tastatur + Maus: V) |

Feste Tasten (damit man sich nie aussperrt):

| Aktion          | Taste              |
|-----------------|--------------------|
| Menü: wählen / bestätigen / zurück | ↑↓ (oder die Bewegungstasten, Mausrad) / Enter oder Linksklick / Esc |
| Pause           | Esc                |
| Bestenliste exportieren / importieren | E / I (in der Ruhmeshalle) |
| Chronik der Versionen | N (im Hauptmenü) oder Klick auf die Versions-Plakette |
| Kampfweise des Barbaren | I (in der Barbarenwahl) oder Rechtsklick |
| Gestalt (Farben und Beiname) | G (in der Barbarenwahl und Kampfweise) |
| Laden: Reiter wechseln | ←/→ (oder die Lauftasten) oder Klick auf den Reiter |
| Laden verlassen | Esc, Rechtsklick oder Klick auf „Zurück in die Arena“ |

Beim ersten Start ist das Spiel auf Englisch; die Wahl (per **T** oder in den Optionen) wird gespeichert. Auch Röhrenbild (**C**, Scanlines) und Lautstärke merkt sich das Spiel.

**Grafikeffekte** (in den Optionen) hat drei Stufen: **Voll** zeigt alles: Licht, Schlagschatten, Randlicht, Lichtfahnen, Glühen, Spiegelungen, ziehenden Nebel, Hitzeflimmern und Druckwellen, **Sparsam** nur gröber gerechnetes Licht mit Schatten und Randlicht sowie den hohen Vordergrund, **Klassisch** das Bild ohne WebGL. Bodenspuren, Auftritte aus der Tiefe und Trümmer gibt es in jeder Stufe. Stockt das Bild im Kampf drei Sekunden lang (unter 50 Bildern pro Sekunde), schaltet das Spiel eine Stufe herunter und meldet es; das gilt nur bis zum nächsten Start und nie, wenn du die Stufe in dieser Sitzung selbst gewählt hast. Ohne WebGL 2 läuft das Spiel immer klassisch. Per Doppelklick (`file://`) gestartet, wird der Wechsel von „Klassisch“ zu einer anderen Stufe erst beim nächsten Start wirksam.

**Vollbild** (**F**, im Modus Tastatur + Maus **V**, oder in den Optionen) ist echtes Spiel-Vollbild statt nur Browser-Vollbild: Das Bild füllt den ganzen Bildschirm (16:9, bei 1080p und 4K pixelgenau). In Chrome und Edge bleibt **Esc** dabei die Pausetaste – zum Verlassen **Esc gedrückt halten** oder erneut **F**. Endet das Vollbild mitten im Kampf, pausiert das Spiel. Das Spiel merkt sich die Wahl und kehrt beim nächsten Start mit der ersten Taste oder dem ersten Klick ins Vollbild zurück (Browser erlauben das Umschalten nur nach einer Eingabe per Tastatur oder Maus, nicht per Controller).

Das Menü **Tastenbelegung** hat zwei Reiter, **Kampf** und **Allgemein**; du wechselst sie mit **Tab** oder per Klick. Mit **↑/↓** wählst du eine Aktion und mit **←/→** den ersten oder zweiten Platz (in der obersten Zeile wechselst du so den Modus). **Enter** oder ein Klick auf die Zelle belegt den Platz neu – einfach die gewünschte Taste bzw. Maustaste drücken, **Esc** bricht ab. **Entf** leert einen Platz, **R** stellt die Standardbelegung des Modus wieder her. Ist eine Taste schon vergeben, wandert sie zur neuen Aktion, und ein Hinweis nennt, wem sie vorher gehörte. Enter und Esc bleiben den Menüs vorbehalten; das Mausrad taugt nur für Aktionen, die man nicht halten muss. Die Menüs folgen zusätzlich zu den Pfeiltasten deinen Bewegungstasten. Alle Hinweise im Spiel zeigen die aktuelle Belegung; sie wird im Browser gespeichert.

### Controller

Ein Gamepad (Xbox, PlayStation, 8BitDo … – alles, was der Browser als Standard-Controller meldet) funktioniert sofort und in **jedem** Modus zusätzlich zu Tastatur und Maus: einstecken bzw. koppeln, eine Taste drücken, losspielen. Sobald du den Controller benutzt, zeigen HUD, Tastenleiste und alle Hinweise seine Tasten – bei PlayStation-Pads mit ✕ ○ □ △ und L1/R1, sonst mit A B X Y und LB/RB. Im Modus **Controller** (Optionen → Steuerungsart) bleiben sie auch dann stehen, wenn du zwischendurch die Tastatur benutzt; die Tastatur gilt dort mit der Belegung von „Nur Tastatur“, Maustasten lösen im Kampf nichts aus. Standardbelegung (Seite **Controller** im Belegungsmenü, frei umbelegbar):

| Aktion          | Controller (Xbox / PlayStation) |
|-----------------|--------------------|
| Bewegen         | Linker Stick / Steuerkreuz |
| Springen / Doppelsprung (kostet Ausdauer) | A / ✕ (in der Luft erneut) |
| Ducken, Sturzangriff in der Luft | Stick oder Steuerkreuz nach unten |
| Schlag          | X / □              |
| Tritt           | Y / △              |
| Blocken         | LT / L2 (halten)   |
| Ausweichrolle   | B / ○              |
| Spezialangriff  | RT / R2            |
| Heiltrank       | LB / L1            |
| Händler ansprechen / Tor durchschreiten | Steuerkreuz oder Stick nach oben |
| Knochenwürfel werfen | RB / R1 (bei der Segenswahl und vor den Toren) |
| Hilfe (Tastenleiste) | Ansicht / Create |
| Chronik der Versionen (Hauptmenü) | Ansicht / Create |
| Kampfweise (Barbarenwahl) | Y / △ |
| Gestalt (Barbarenwahl) | RB / R1 |
| Pause           | Menü / Options (fest) |

In allen Menüs wählst du mit Steuerkreuz oder Stick, **A / ✕** bestätigt, **B / ○** geht zurück. Im Belegungsmenü wechselst du in der obersten Zeile den Modus (und damit die Seite), die Reiter mit **LB/RB**; **A** belegt, **X** leert, **Y** stellt den Standard wieder her, **Menü** bricht eine Neubelegung ab. In der Steuerungsübersicht öffnet **Y** die Belegung. Für die Ruhmeshalle erscheint eine Buchstabenauswahl: **A** setzt das Zeichen, **X** löscht, **Menü** oder „Fertig“ meißelt den Namen ein. Bei schweren Treffern vibriert der Controller (abschaltbar unter **Optionen → Vibration**). Wird er im Kampf getrennt, pausiert das Spiel. Ton, Sprache und Röhrenbild stellst du mit dem Controller in den Optionen um.

Den Ton gibt der Browser nur nach einer Taste oder einem Klick frei – beim allerersten Start also einmal Tastatur oder Maus benutzen; der Startbildschirm wartet darauf.

## Abschnitte & Gegner

Alle fünf Wellen wechselt die Kulisse, und mit ihr die Gegner. Jeder Abschnitt hat vier eigene Monster – je eines pro Kampfrolle: **Springer** (schneller Satz nach vorn), **Schildträger** (ein Tritt bricht die Deckung), **Fernkämpfer** (Geschoss auf Kopfhöhe – ducken oder blocken) und **Schwergewicht** (gepanzert, später mit rot leuchtenden, unblockbaren Hieben; ab Hart zäher und standfester, und bei wenig Leben packt sie der **Zorn** – dann bringt sie nur noch ein Tritt ins Wanken). Nach der fünften Welle jedes Abschnitts wartet ein **Boss** (siehe unten).

| Wellen | Abschnitt | Springer | Schildträger | Fernkämpfer | Schwergewicht |
|---|---|---|---|---|---|
| 1–5 | Die Blutruinen | Ghul | Kultist | Skelettschütze | Brut |
| 6–10 | Der Finsterwald | Werwolf | Geweihjäger | Riesenspinne | Moderhüne |
| 11–15 | Das Totenmoor | Moorleiche | Echsenkrieger | Sumpfhexe | Moortroll |
| 16–20 | Die Schwarzen Stollen | Schwarzgoblin | Ork-Schildwache | Goblin-Speerwerfer | Ork-Kriegsherr |
| 21–25 | Das Höllengemäuer | Feuerimp | Höllenritter | Flammenbeschwörer | Gehörnter Schlächter |
| Portal | Der Krähenfriedhof | Grabhund | Geisterritter | Banshee | Totengräber |
| Portal | Das Pestdorf | Pestratte | Pestbüttel | Pestdoktor | Seuchenkoloss |
| Portal | Die Wrackküste | Schlickkrabbe | Wrackplünderer | Harpunier | Seepockenhüne |
| Portal | Das Feld der Gefallenen | Gefallener Berserker | Geisterlegionär | Belagerungsschütze | Kriegstrommler |
| Portal | Der Frostpass | Gipfelharpyie | Frostwächter | Eisschamane | Frostoger |
| Portal | Die Knochenwüste | Sandkriecher | Sonnenlegionär | Staubbeschwörer | Knochenkoloss |
| Portal | Der Drachenhort | Drakling | Schuppenritter | Wyrmpriesterin | Hortgolem |
| Portal | Der Sternenturm | Leerenpirscher | Runenwächter | Sternenseher | Leerenkoloss |

Die **Zerbrochenen Reiche** (seit v0.7.3) kommen nur über die Portalwahl und passen an jede mittlere Stelle: der **Krähenfriedhof** (schiefe Gräber, Mausoleen, fahle Grablaternen, Orgel und Spieluhr) und das **Pestdorf** (eine mit Brettern vernagelte Kirche, Fachwerkhäuser mit Pestkreuzen, Leichenkarren, Galgen, Pestfeuer, Drehleier und Pestklapper); seit v0.7.5 die **Wrackküste** (schwarzer Kiesstrand, ein Kriegsschiff in zwei Hälften auf dem Riff, der Leuchtturm der Strandräuber, das Gerippe eines Seeungeheuers, Blitze über dem Meer, Signalfeuer, ein Shanty in Moll) und das **Feld der Gefallenen** (eine gefallene Kriegsbestie vor der riesigen Abendsonne, kämpfende Geisterheere, Leichenberge und zerfetzte Banner, Feuerkörbe auf Lanzen, Marschtrommel und Fanfare); seit v0.7.7 der **Frostpass** (eine gewaltige vereiste Hängebrücke voller erfrorener Flüchtlinge, der Turm der Jarle mit verschlossenem Tor, Nordlicht, verschneite Tannen, Feuerkörbe im Wind, Alphorn und Kehlgesang) und die **Knochenwüste** (aschgraue Dünen unter roter Sonne, das Gerippe eines toten Titanen, dessen Hand noch nach ihr greift, halb versunkene Obelisken mit Glutschalen, Rahmentrommel und Rohrflöte); seit v0.7.8 der **Drachenhort** (eine Höhle, deren Decke im Dunkel verschwindet, Berge aus Gold, verkohlte Ritter in geschmolzenen Rüstungen, das Gerippe eines Urdrachen halb im Hort versunken – bewusst ohne Lava –, tiefe Blechbläser und ein schlafender Atem) und der **Sternenturm** (ein zersprungener Himmel, durch den ein gewaltiges Auge dem Barbaren folgt, der geborstene Turm der Seher, dessen Trümmer darauf zutreiben, versteinerte Seher, Fernrohr und Himmelskugel aus Messing, Kristallleuchten, Glasharmonika und Uhrenticken).

**Portalwahl:** Die Blutruinen stehen immer am Anfang, das Höllengemäuer immer am Ende – den Weg dazwischen wählst du (die Tabelle zeigt die gewohnte Folge). Nach dem Boss der Ruinen öffnen sich neben dem Händler **zwei Tore**. Jedes zeigt die Kulisse seines Reichs, darüber schwebt eine Plakette mit dem Reichsnamen und der Silhouette seines Bosses. Durch welches du schreitest, dieses Reich kommt als nächstes; nach dessen Boss wählst du zwischen den beiden übrigen, nach dem dritten bleibt ein Tor. Kein Reich kommt in einem Durchgang zweimal.
- **Neues zuerst:** Die Tore zeigen bevorzugt Reiche, die dein Lauf noch nicht betreten hat – über alle NG+-Stufen hinweg –, danach die am längsten nicht gesehenen.
- **Knochenwürfel:** Einmal je Händler würfelt **R** (Controller: RB) ein anderes Tor-Paar, solange es eines gibt. Der Hinweis steht unter den Toren.
- **Tiefenfaktor:** Ein Boss fern seines gewohnten Platzes wird zäher oder schwächer. Leben und Schaden wachsen mit dem Platz (×0,85 an 2., ×1,0 an 3., ×1,15 an 4. Stelle), gerechnet gegen seinen gewohnten Platz – die Spinnenkönigin an 4. Stelle hat etwa Vharogs Leben, Vharog an 2. Stelle etwa ihres. Sein Ausholtempo ändert sich nur gedämpft.
- **Lohn nach Platz:** Punkte und Gold eines Bosses richten sich nach seinem Platz im Durchgang, nicht nach seinem Reich – die Summe je Durchgang bleibt gleich.
- Das Pausemenü nennt die Reiche hinter den Toren, der [Runenstein](#runenstein) hält Weg und Angebot fest.

**Gedränge:** Nahkämpfer auf derselben Seite stehen nicht ineinander. Wer zum Angriff vorrückt und fast eine halbe Sekunde hinter einem Verbündeten feststeckt, drängelt nach seiner Rolle. **Springer** ducken sich kurz und setzen über den Vordermann hinweg; triffst du sie in der Luft, stürzen sie ab und taumeln eine Sekunde („AUS DER LUFT GEHOLT!“). **Schwergewichte** stoßen Kleinere grob beiseite („AUS DEM WEG!“) – der Gestoßene fliegt ohne Schaden nach hinten und taumelt kurz, ein angefangener Hieb von ihm bricht ab. **Schildträger** sind eine Wand: Kein Schwergewicht stößt sie fort, nur Springer kommen über sie hinweg. Je Seite gibt es höchstens alle paar Sekunden ein solches Manöver (Normal 6 s, Hart 3,5 s, Albtraum 2,5 s), so bleibt die Ecke ein wenig Schutz. Nur in den Wellen, nie im Bosskampf.

Bis Welle 20 steigt die Schwierigkeit allmählich. Das Höllengemäuer (Welle 21–25) ist der letzte Abschnitt: Die Gegnertypen aller Reiche dieses Durchgangs kehren zurück (alle 20), jeder kann als Champion auftreten, und Zahl, Leben, Schaden und Tempo der Gegner wachsen steil an. Dahinter wartet Baal – wer ihn bezwingt, hat das Spiel durchgespielt.

Jeder Abschnitt hat seine **eigene Musik** – Kriegstrommeln und Totenglocke in den Ruinen, ein lauernder Totentanz und tiefe Hörner im Finsterwald, schleppender Herzschlag im Moor, Amboss und Stammestrommeln in den Stollen, Chor und Doppelpauke in der Hölle. Mit jeder Welle im Abschnitt kommt eine Stimme dazu; Pause, Segenswahl und Händler dämpfen sie nur.

Zum Ausprobieren lässt sich das Spiel mit `index.html?wave=16` direkt in einer späteren Welle starten, mit `?boss=swamp` direkt beim Boss eines Abschnitts (`ruins`, `forest`, `swamp`, `cave`, `graveyard`, `blight`, `shore`, `field`, `pass`, `desert`, `lair`, `spire`, `hell`), mit `?ng=1` bzw. `?ng=2` in New Game+, mit `?ai=0` bis `?ai=2` mit der Gegner-KI einer anderen Stufe (z. B. Albtraum-KI in Normal), mit `?ng=1&ashen=1` hinterlässt in Hart jeder gewöhnliche Gegner ein Aschehäufchen, mit `?realms=cave,forest,swamp` legst du die Reihenfolge der mittleren drei Reiche fest (in jeder Stufe; jede Wahl zeigt dann nur ein Tor), mit `?portals=swamp,cave` das nächste Tor-Paar, mit `?lie=1` bzw. `?lie=0` ein Trugportal an bzw. aus (in jeder Stufe), mit `?visited=forest` gelten Reiche als schon betreten, mit `?boss=forest&depth=4` kämpft der Boss mit dem Tiefenfaktor dieses Platzes, mit `?ng=2&soul=ghoul:drowned` (mehrere mit Komma, Typ:Spender derselben Kampfrolle) einzelne fremde Seelen, mit `?shadow=1` tritt der Schattenbarbar schon in der ersten Welle auf (in jeder Stufe), mit `?taint=1` ist in jeder gewöhnlichen Segenswahl eine Karte verdorben (in jeder Stufe), mit `?formation=ambush` bzw. `?theme=pack` bekommt jede Welle diese Formation bzw. dieses Wellenthema (siehe „Gewürfelte Wellen“), mit `?affix=vampiric` bzw. `?affix=vampiric,swift` trägt jeder Champion genau diese Affixe (siehe „Champion-Affixe“), mit `?vow=1` öffnet sich nach jeder Welle ohne Segenswahl der Bluteid, und mit `?credits=1` (Abspann) bzw. `?credits=2` (Wahl des wahren Endes). Solche Testläufe zählen nicht für Rekord und Ruhmeshalle. Davon unabhängig stellt `?gfx=classic` das Bild ohne WebGL-Schicht dar (ebenso `?gfx=full` und `?gfx=light`; gilt nur für diesen Aufruf, ohne selbsttätiges Herunterschalten).

**Developer-Modus:** `index.html?dev=1` schaltet Cheats frei (lässt sich mit den Parametern oben kombinieren, z. B. `?dev=1&wave=16`). `^` (auf US-Tastaturen `` ` ``) öffnet im Kampf das Dev-Menü – alternativ Pause → „Dev-Menü“, so auch mit dem Controller. Dort gibt es Gottmodus, Ein-Treffer-Tod, endlose Ausdauer und Energie, Trefferflächen, FPS-Anzeige, Spieltempo (×0,25 bis ×4), alle Feinde vernichten, Welle bzw. Boss-Phase überspringen, Sprung zu jeder Welle, jedem Reich, jedem Boss und jeder New-Game+-Stufe, den Barbaren wechseln, Heilen, Gold, Vorräte und beliebige Blutsegen; im Reiter „Zufall“ einen Zwischenfall auslösen, ein Arena-Objekt vor dem Barbaren aufstellen, dem nächsten Gegner ein Affix verleihen und an den offenen Toren ein Trugportal an- oder abschalten oder ein Reich ins linke Tor legen und dem Barbaren Frost oder Fäulnis auflegen. Schnelltasten im Kampf:

| Taste | Wirkung |
|---|---|
| `F2` | Gottmodus an/aus |
| `F3` | Ein Hieb tötet an/aus (Bosse: ein Hieb je Phase) |
| `F4` | Alle Feinde vernichten |
| `F6` | Welle überspringen, im Bosskampf die Phase |
| `F7` | Leben, Energie und Ausdauer füllen |
| `F8` | Trefferflächen an/aus |
| `F9` | Spieltempo durchschalten |

Schalter und Tempo bleiben über ein Neuladen erhalten. Sobald ein Cheat benutzt wird, gilt der Lauf als Testlauf; Trefferflächen und FPS-Anzeige zählen nicht als Cheat.

### Eigenheiten

Ab dem Finsterwald hat jeder Gegner zusätzlich zu seiner Kampfrolle eine **eigene Mechanik**. Die Gegner der Blutruinen bleiben auf Normal ohne, dort lernst du die Grundregeln; ab Hart sind alle Eigenheiten **erwacht** (siehe unten). Champions haben dieselbe Eigenheit, in der Hölle treffen alle aufeinander. Rot leuchtende Angriffe („!!“) sind auch hier unblockbar.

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
| Grabhund | **Rudelheulen**: heult 0,8 s (rot „!!“), dann setzen alle Grabhunde im Umkreis von 400 px zugleich zum Satz an | das Heulen mit einem Treffer unterbrechen, sonst rollen |
| Geisterritter | **Körperlos**: Hiebe, Wirbel und Fluchbruch gleiten durch Schild und Leib (halb durchscheinend); nach seinem Angriff und nach einem Tritt ist er 2 s körperlich | Tritt, dann zuschlagen |
| Banshee | **Klageschrei**: jeder dritte Angriff ist ein Schrei auf Kopfhöhe, der durch den Block geht und 30 Energie raubt | ducken |
| Totengräber | **Grube**: jeder dritte Hieb reißt vor ihm ein offenes Grab auf (3 s); wer hineintritt, hängt 0,8 s fest (danach 2 s Schutz), hineingetretene Gegner stecken 2 s fest | springen, umgehen; Gegner hineintreten |
| Pestratte | **Pestbiss**: jeder Treffer bringt **Fäulnis** | blocken, rollen |
| Pestbüttel | **Barrikade**: stellt alle 10 s eine Bohlenbarrikade neben sich, die jedes Geschoss und den Barbaren am Boden aufhält (Gegner kommen durch) | ein Tritt oder Sturzangriff zerschlägt sie, darüber springen |
| Pestdoktor | **Miasma**: jede dritte Phiole setzt eine grüne Wolke frei, die dir 6 s lang folgt und Fäulnis bringt | Wirbel oder Sturzangriff zerstreuen sie, sonst ausweichen |
| Seuchenkoloss | **Blähbauch**: bei halbem Leben bläht er sich 4 s auf und platzt bei dir (Fäulnis-Kreis 120 px) – ein Tritt lässt ihn davonrollen und zwischen den Gegnern platzen | im richtigen Moment treten |
| Schlickkrabbe | **Einigeln**: nach jedem Treffer 1 s im Panzer – Hiebe und Wirbel prallen ab; ein Tritt (oder Sturzangriff) dreht sie 2 s auf den Rücken, dann trifft alles ×1,5 | treten, dann zuschlagen |
| Wrackplünderer | **Lukendeckelwurf**: wirft seinen Schild flach über den Boden (Kniehöhe), der kehrt nach 1,5 s zurück und trifft auch auf dem Rückweg; solange ist er ungedeckt | zweimal springen, dann zuschlagen |
| Harpunier | **Leinenharpune**: jede zweite Harpune hängt an einer Kette – trifft sie voll, reißt sie dich zu ihm heran | ducken oder blocken (geblockt zieht nicht) |
| Seepockenhüne | **Würgegriff**: ein rot angekündigter Griff hält dich 1,5 s und schüttelt dich (Schaden über Zeit); jeder Tritt-Druck befreit 0,2 s schneller. Teilt sich die Schutzzeit mit Grube und Geisterhand | rollen, nicht blocken – gepackt: Tritt hämmern |
| Gefallener Berserker | **Letzter Ansturm**: nicht jeden (40 %) fällt der Todesstoß sofort – er bäumt sich 0,5 s rot auf und stürmt dann 1,1 s geradeaus, ohne nachzuführen (Hiebe prallen ab), und sinkt | durchrollen (der Ansturm ist dann verbraucht), überspringen oder blocken (er ist nicht unblockbar) |
| Geisterlegionär | **Schildwall**: steht ein zweiter Legionär dicht neben ihm, verschränken sie die Schilde – Tritte lassen keinen taumeln | jeder Sturzangriff und der Endschlag der Schlachtmühle trennen sie; Riposte und Schildspalter brechen einen Schild – Klingensturm, Seelensog und Reißwirbel nicht. Verschärft bis zu drei im Wall |
| Belagerungsschütze | **Pfeilregen**: jede dritte Salve geht in den Himmel und fällt 1,2 s später in ein Warnband um dich – Ducken und Block nützen nichts | aus dem Band laufen oder rollen |
| Gipfelharpyie | **Sturzflug**: kreist in Sprunghöhe, stößt schräg herab (ein Warnkreis am Boden zeigt das Ziel), landet und ist 0,8 s offen. In der Luft trifft sie nur ein Hieb im Sprung oder ein Wirbel – Tritt und Sturzangriff erst am Boden; getroffen stürzt sie ab | blocken oder rollen, dann zuschlagen; im Sprung herunterholen |
| Frostwächter | **Festfrieren**: rammt den Schild in den Boden – dann bricht ihn kein Tritt, keine Riposte und kein Schildspalter, und er dreht sich nicht mehr | über ihn springen und in den Rücken schlagen, oder der Sturzangriff |
| Eisschamane | **Raureif**: Treffer geben **Frost**, jeder zweite Schuss vereist den Boden unter dir 3 s (du rutschst, die Rolle geht weiter) | ducken oder blocken, die Eisfläche verlassen |
| Frostoger | **Schneewalze**: jeder dritte Angriff (rot) rollt einen wachsenden Schneeball über den Boden, der Gegner mitreißt und an Wand oder Objekt zerschellt („ZERMALMT“) | springen; ein Wirbel zerschlägt ihn |
| Sandkriecher | **Sandsprung**: gräbt sich ein (nur ein wandernder Hügel), wölbt den Sand und bricht schräg nach oben hervor – trifft auch Springende | am Boden stehen und blocken |
| Sonnenlegionär | **Blendschild**: hebt den polierten Schild (Funkeln); wer ihm dabei zugewandt ist, wird 1 s **geblendet** – die Sicht zieht sich auf einen engen Kreis zusammen | sich abwenden oder rollen |
| Staubbeschwörer | **Staubteufel**: jeder dritte Zauber ruft einen Wirbelsturm, der 4 s auf dich zuwandert und dich ohne Doppelsprung in die Luft wirft | springen oder rollen; ein Wirbel zerstreut ihn |
| Knochenkoloss | **Zusammensetzen**: gefällt zerfällt er zu einem Knochenhaufen und setzt sich nach 3 s mit halbem Leben wieder zusammen; Hiebe, Wirbel und Fluch prallen am Haufen ab | den Schädel **wegtreten** oder ein Sturzangriff darauf; im Bannkreis bleibt er liegen |
| Drakling | **Hortdieb**: trifft sein Satz, stiehlt er 5 % deines Golds (höchstens 60 – die Münzen fliegen sichtbar zu ihm) und flieht zum Rand, wo er weiterkämpft; erschlagen gibt er das Doppelte zurück. Im Goldrausch stiehlt er auch liegende Münzen | blocken, dann jagen |
| Schuppenritter | **Drachenruf**: unter halbem Leben ruft er einmal den Atem von der Höhlendecke – nach 1,2 s Warnband brennt ein Feuerband über seiner Seite der Arena, das dich und Gegner trifft („VERKOHLT“) | ihn schnell fällen, aus dem Band gehen |
| Wyrmpriesterin | **Schuppensegen**: segnet alle 6 s einen Verbündeten – dessen nächste drei Treffer werden halbiert (goldener Schimmer) | zuerst fällen; ein **Tritt** bricht den Segen sofort |
| Hortgolem | **Goldhaut**: jeder Treffer lässt Münzen abplatzen; läuft er über liegende Münzen, frisst er sie und heilt je Münze 2 % | das Gold einsammeln, bevor er es erreicht; Fluchbruch stoppt die Heilung 3 s, Blutung, solange sie tickt |
| Leerenpirscher | **Blinzeln**: vor jedem zweiten Satz teleportiert er sich hinter dich (violettes Flackern am Zielort); im Bannkreis nicht | umdrehen und blocken |
| Runenwächter | **Aufladen**: jeder Hieb auf seinen Schild lädt eine Rune; nach drei entlädt er eine Druckwelle, die dich wegstößt und Ausdauer kostet. Ein Tritt bricht die Deckung und entlädt ihn harmlos (Rhazkas Doppelschnitt lädt nur eine Rune) | Tritt statt Hiebserie |
| Sternenseher | **Schwerkraftkugel**: jede dritte Kugel bleibt in der Luft stehen, zieht 2 s lang alles im Umkreis von 220 px an – dich und Gegner – und implodiert („ZERQUETSCHT“) | weglaufen oder rollen; Gegner hineinziehen lassen |
| Leerenkoloss | **Zeitbann**: jeder dritte Angriff stampft einen Kreis (180 px, 4 s), in dem du, Geschosse und andere Gegner halb so schnell sind – er selbst nicht; der Reißwirbel kommt darin nur halb so weit | hinausrollen, nicht darin kämpfen |
| Kriegstrommler | **Trommelwirbel**: jeder dritte Angriff ist ein rot angekündigter Wirbel (0,8 s) – drei Schläge im Takt (alle 0,8 s), jeder schickt eine Bodenwelle in Blickrichtung. Im Wirbel ist er gepanzert | im Takt springen oder hinter ihn stellen (dort läuft keine Welle); danach ist er 1,6 s außer Atem |

Gift und Brand zehren ein paar Sekunden an deinem Leben. **Fäulnis** (Pestdorf) kostet 6 s lang 1 Leben je Sekunde und **halbiert jede Heilung** (Tränke, Wellenheilung, Blutdurst, Trollblut); das Bannsiegel lässt sie abprallen, die Salamanderhaut mildert sie, neben dem Scheiterhaufen brennt sie in 1 s aus. **Frost** (Frostpass) stapelt sich bis drei: Jeder Stapel senkt die Ausdauer-Regeneration um 25 % und taut nach 3 s ab; beim dritten bist du 0,8 s **eingefroren** – keine Bewegung, und ein Treffer sprengt das Eis mit +20 % Schaden. Das Bannsiegel lässt Frost abprallen, die Salamanderhaut lässt ihn schneller tauen, und Brand löscht Frost (und umgekehrt). Auf Eis (Eisfläche, Raureif) rutschst du nach, im Sand- und Schneesturm schiebt dich der Wind. Welche Zustände gerade wirken, steht mit Restzeit neben deinen Vorräten. Netz, Gift, Brand, Fäulnis, Frost und alle Gefahrenzonen enden mit der Welle.

**Erwachte Eigenheiten (Hart und Albtraum).** Auch die Blutruinen haben dann eigene Kniffe (im Albtraum tragen die Gegner sie allerdings vertauscht, siehe [Baals Traum](#spielende--new-game)):

| Gegner | Eigenheit | Konter |
|---|---|---|
| Ghul | **Leichenfresser**: kauert 1,5 s über frischen Überresten (Knochen oder Aschehäufchen); ununterbrochen heilt er voll und wächst zum Champion | jeder Treffer unterbricht ihn |
| Kultist | **Blutopfer**: unter 30 % Leben ritzt er sich (rot „!!“, 0,8 s) und heilt den nächsten verletzten Gegner um die Hälfte seines Lebens | ein Treffer unterbricht ihn; ihn zuerst fällen |
| Skelettschütze | **Salve**: jeder dritte Schuss sind drei Pfeile – flach, auf Kopfhöhe und hoch (bzw. auf den Springenden) | blocken oder durchrollen |
| Brut | **Kettenhieb**: wird ihr Hieb geblockt, folgt sofort ein zweiter, roter; dafür holt sie gegen einen Blockenden nicht öfter rot aus | nach dem Block rollen |

Alle übrigen Eigenheiten werden **verschärft**: der Werwolf setzt zweimal nach, der Geweihjäger kontert auch einen Tritt von vorn (etwas später), jeder Schuss der Riesenspinne ist ein Netz (1,5 s), der Moderhüne schickt zwei Wurzelwellen, die Moorleiche taucht nach einem Fehlgriff sofort wieder ab, der Echsenkrieger fegt jeden zweiten Angriff, die Giftlache der Sumpfhexe ist größer und bleibt 4 s, der Moortroll heilt schon nach 1,5 s, der Schwarzgoblin weicht öfter aus und kontert nach der Landung, der Schildstoß der Ork-Schildwache wirft weiter zurück und lässt dich auch durch den Block kurz taumeln, der Goblin-Speerwerfer wirft zwei Bomben, der Kriegsschrei hält 7 s bei kürzerem Brüllen, der Feuertod reißt einen größeren Kreis und entzündet Aschehäufchen, der brennende Schild brennt länger, der Flammenbeschwörer ruft zwei Feuersäulen, und der Gehörnte Schlächter dreht nach dem Ansturm um und stürmt ein zweites Mal.

In den Reichen von v0.7.7: Die Harpyie stürzt zweimal hintereinander, wer gegen den festgefrorenen Schild schlägt, bekommt Frost, die Raureif-Fläche ist 160 px breit, der Frostoger rollt zwei Bälle, der Sandkriecher gräbt sich nach einem Fehlgriff sofort wieder ein, die Blendung hält 1,6 s, es kommen zwei Staubteufel, und der Knochenkoloss setzt sich nach 2 s und ein zweites Mal zusammen.

In den Reichen von v0.7.8: Der Drakling stiehlt 8 % (höchstens 100) und flieht schneller, der Schuppenritter ruft zwei Feuerbänder und ein zweites Mal bei 25 %, die Wyrmpriesterin segnet zwei Verbündete zugleich, der Hortgolem heilt 3 % je Münze und zieht Münzen aus 60 px an, der Leerenpirscher blinzelt zweimal (einmal als Finte), der Runenwächter entlädt schon nach zwei Hieben, die Schwerkraftkugel zieht aus 300 px, und der Zeitbann misst 240 px.

In den Reichen von v0.7.5: Die Schlickkrabbe bleibt 1,5 s im Panzer und kontert danach mit der Schere, der Lukendeckel fliegt bis zur Wand und prallt zurück, jede Harpune zieht und nach dem Heranziehen folgt ein Stoß, der Seepockenhüne schleudert dich nach dem Griff dorthin, wo die meisten Gegner stehen, der Berserker bäumt sich öfter auf (65 %), kündigt kürzer an (0,35 s), stürmt schneller und kehrt einmal um, bis zu drei Legionäre bilden einen Wall (120 px Reichweite), das Pfeilband ist 240 px breit, und der Kriegstrommler schlägt viermal, wobei die Wellen nach beiden Seiten laufen.

## Bosse

Nach der fünften Welle jedes Abschnitts und der Segenswahl wird der Barbar **geheilt** (auf Normal voll, ab Hart nur teilweise, siehe [Spielende & New Game+](#spielende--new-game)), die Arena schließt sich auf einen Bildschirm, und der Boss des Abschnitts tritt auf – mit eigener breiter Lebensleiste am unteren Rand (Kerben markieren die Phasen) und einem Taktik-Hinweis darüber. Jeder Boss verlangt eine eigene Taktik und wechselt bei halbem Leben in eine zweite Phase (kurz unverwundbar, Banner, Geschosse verlöschen). Wer im Bosskampf fällt, beendet den Lauf wie sonst auch; Phönixfeder und Unbeugsam retten wie gewohnt. Nach dem Sieg folgen Münzregen, Punkte (5.000 × Platz im Durchgang), eine **seltene** Segenswahl und dann Händler und Tore. Jeder Boss hat ein **eigenes, schnelleres Kampfthema**, das mit jeder Phase anzieht (Baals letzte Phase steigt einen Halbton höher).

| Abschnitt | Boss | Taktik | Phase 2 |
|---|---|---|---|
| Blutruinen | **Der Blutgötze** – ein riesiges Steinbild | Hiebe klirren am Stein ab. Er schleudert brennende Schädel, die auf den Barbaren zurollen – ein **Tritt** schießt sie ihm ins Gesicht. Drei Treffer brechen sein **Brustsiegel** auf: Er sackt vornüber, und kurz treffen Hiebe, Wirbel und Sturzangriffe voll. Faustschläge schicken eine Bodenwelle (springen), die **Blutsichel** fliegt auf Kopfhöhe (ducken). | Er **rückt auf dem Sockel vor** und engt die Arena ein – zurückgetretene Schädel drücken ihn zurück. Doppelwürfe, **Stachelkugeln**, die man nicht treten darf, Geröllregen, Doppelsichel (ducken, dann springen) und **Blutpilger**, die ihn heilen, wenn sie ihn erreichen |
| Finsterwald | **Die Spinnenkönigin** | Hängt hoch oben am Faden, spuckt Gift und Netze. **Sprunghiebe** treffen ihren Leib – hoch oben nur aus dem Doppelsprung, leichter, wenn sie sich herablässt. | Eiersäcke (Spinnlinge), der Faden reißt: Sprünge quer durch die Arena (Schatten zeigt die Landestelle), danach steckt sie kurz fest – nur dann trifft man voll (sonst prallt fast alles am Chitinpanzer ab, ×0,15) |
| Totenmoor | **Die Moorhydra** – drei Köpfe | Die Köpfe holen aus und beißen zu. **Daneben gebissen** (oder perfekt geblockt) stecken sie im Morast fest und lassen sich abschlagen. Ein getroffener oder normal geblockter Biss zuckt unversehrt zurück. | Der gekrönte Hauptkopf steigt auf; Nebenköpfe wachsen nach und halbieren seinen Schaden, solange sie leben. Giftatem über die halbe Arena |
| Schwarze Stollen | **Vharog der Ausgezehrte** – ein hagerer Dämon | Knochenschild vorn – von vorn wirkungslos. Wer ihm zu nah kommt oder im Rücken klebt, wird **weggekreischt** (raubt Ausdauer, stößt weg; rot angekündigt, die Rolle entgeht ihm). Seinem **Ansturm** im letzten Moment ausweichen (überspringen oder durchrollen): Er kracht in die Wand und ist 3 s betäubt (Schaden ×1,5). | Stalaktiten bei jedem Aufprall, Goblins, jeder zweite Ansturm prallt ab und kommt sofort zurück, das Kreischen schmerzt, Krallenhiebe schicken Bodenwellen |
| Krähenfriedhof | **Azhul, der Gruftkönig** – ein hünenhafter Totenkönig im Leichentuch, unter hoher Goldkrone, die Brust offen über der brennenden Seele, ein Rabe auf der Schulter | Drei offene **Sarkophage** halten seine Seele im Leib (Seelenfäden von jedem offenen Sarg zu seiner Brust): Der Leib ist **totes Fleisch und nimmt nie Schaden** – weder durch Hieb noch Tritt, Wirbel oder Sturzangriff. Verwundbar ist nur die Seele. Ein **Tritt** (oder ein Sturzangriff, der Reißwirbel) schlägt einen Deckel zu; er bleibt 7 s zu, rüttelt in den letzten 1,5 s und springt wieder auf. Sind **alle drei zugleich zu**, reißt der Anker: Die Seele liegt 3 s wehrlos (Schaden ×1,75, je Aussperren höchstens 25 % seines Lebens – dann entkommt sie sofort), danach springen alle Deckel auf und er steigt aus dem nächsten Sarg in einen neuen Leib. Sind zwei Deckel zu, springt er auf einen davon und reißt ihn auf (**Deckelsprung**, Ring am Landepunkt). **Totenhände** greifen alle 3,2 s unter dir aus dem Boden und halten dich fest, auch während die Seele liegt. Dazu eine Klauenkombo, die mitdreht (die dritte rot), der Grabesstoß als Reihe von drei Geisterhänden und ein Sprung auf dich. | Die Totenglocke ruft Grabhunde, die Deckel halten nur 5,5 s, Totenhände alle 2,4 s und zu zweit. Ein **Fegehieb** der langen Arme auf Kniehöhe (springen) |
| Pestdorf | **Der Rattenkönig** – ein buckliger Berg aus lebenden Ratten, deren Schwänze am Bauch zu einem glimmenden Knoten verwachsen sind, darüber Pestmaske und Knochenkrone | In seinem **Mantel aus Ratten** ist er **unverwundbar**; im vollen Mantel schiebt er höchstens einen Angriff ein, dann schickt er den Teppich. Jeder **Rattenteppich** ist ein Stück Mantel: Er läuft zur Wand (springen), wendet und kehrt zu ihm zurück (Doppelsprung oder ihm entgegenspringen) – der ganze Pulk trifft, nicht nur die Spitze; solange er fehlt, ist der König kleiner und verwundbar (ein fahler Schein zeigt es). Der **Sturzangriff** zerquetscht den Teppich unterwegs, ebenso Erdriss, Wirbel, Seelensog und der brennende Bannkreis; im Bannkreis steht er still. Dann schickt er keinen weiteren und bleibt offen, bis er **neue Ratten ruft** – spätestens nach 3 s. Jedes Fenster hat eine **Schmerzgrenze**: Nach 6,5 % seines Lebens (frühestens dem zweiten Treffer) kehrt der Teppich um und hetzt heim, nach 17 % ruft er sofort. Im Ruf (1 s) prallen Hiebe schon ab, am Ende bricht ein **Rattenschwall** aus dem Boden (zurückweichen oder springen). Schließt sich der Mantel, bleiben **Pestratten als Nachzügler** übrig: eine nach heimgekehrtem Teppich, nach dem Ruf bis zu zwei; höchstens zwei leben zugleich, in Phase 2 nur eine – an ihnen lädt sich der Wirbel auf. Dazu Biss mit Fäulnis und Wälzen am Barbaren vorbei (durchrollen); von der Wand rückt er zur Mitte zurück. | Er **reißt sich entzwei**: zwei kleinere Könige mit geteilter Leiste und je einem Stück Mantel. Es greift immer nur einer an, und nur er ist offen; der andere lauert im Mantel. Leben nach vier Zügen noch beide, vereinen sie sich und heilen 10 % – wer einen vorher fällt, kämpft danach nur gegen den anderen |
| Wrackküste | **Draugmar, der Ertrunkene Kapitän** – halb Krake, mit dem Wrack verwachsen, Tangbart, Dreispitz, ein Anker an rostiger Kette | Salzverkrustet und zäh (Schaden ×0,3), solange er weder verhakt ist noch nach einer Parade taumelt. Der **Ankerschwung** (1 s Ankündigung: die Kette klirrt, der Anker glüht weiß) fegt auf Kopf- und Sprunghöhe bis zum Arenarand – **duck dich** oder **roll durch**: Der Anker kracht ins Wrack und verhakt sich, Draugmar zerrt 3 s wehrlos an der Kette (Schaden ×1,5). Ein Sprung reicht nicht, ein Block kostet viel Ausdauer. Dazu Entersäbel-Kombo (die dritte rot), Kanonenschüsse vom Wrack mit Zielmarke und Salzwasser, das dich bremst. | Der Sturm bricht los: Flutwellen von der See (springen), Blitze, zwei Wrackplünderer – und ein Blitz unter der gespannten Kette fährt in den Kapitän (10 % seines Lebens) |
| Feld der Gefallenen | **Ulgroth, der Aasberg** – ein Berg aus verwachsenen Gefallenen, Schilden und Speeren hinter dem Schlachtfeld, mit gehörntem Haupt, riesigem Maul und Armen aus Leibern | Er steht **hinter dem Feld**, kein Hieb erreicht ihn. Er greift in sich hinein und **schleudert Gefallene aufs Feld** (Berserker, Geisterlegionär, Belagerungsschütze): Sie wachsen aus der Tiefe heran, ein Warnring zeigt den Einschlag (hinauslaufen oder rollen). Wer von ihnen fällt, bleibt als **Kadaver** liegen und steht nach 9 s wieder auf. Links und rechts steht je ein **Scheiterhaufen**, nur einer brennt (zufällig, nach jedem Opfer neu gewürfelt). **Ein Tritt lässt den Kadaver über den Boden schlittern** (rund 520 px; lebende Gegner halten ihn auf): Im brennenden Haufen verbrennt er, und das Seelenfeuer reißt 7,5 % aus dem Berg (auf Normal, auf höheren Stufen weniger), am kalten prallt er ab. Dazu schlägt seine **Faust** aus der Tiefe aufs Feld (wachsender Schatten, dann Bodenwellen nach beiden Seiten – springen); sie trifft auch seine eigenen Krieger mit der Hälfte ihres Lebens. Wer im brennenden Haufen steht, fängt Feuer. | Bis zu drei Würfe je Salve, darunter der Kriegstrommler (sein Kadaver zählt doppelt), zwei Faustschläge hintereinander, Kadaver stehen schon nach 7 s auf. Der **Sog** zieht liegende Kadaver langsam zur Arenamitte |
| Frostpass | **Hrimgar, der Frostjarl** – ein Riese in Fellen mit weißem Bart, Eiskrone und Eiskeule | Am **Eispanzer** kratzen Hiebe, Tritte und Sturzangriffe nur (×0,25). **Jeder Wirbel** sprengt ihn – Klingensturm, Schlachtmühle, Seelensog (ohne Heranziehen) und Reißwirbel (der prallt danach ab); dann ist er 6 s nackt (×1,25), bis das Eis knirschend nachwächst. Blutung und Fluchbruch gehen voll durch den Panzer, sprengen ihn aber nicht. Energie dafür: ein **perfekter Block** gegen die Keule (+30) und die **Eiswichte**, die alle 15 s aus dem Schnee steigen. Dazu Keulenkombo (die dritte rot), Frostatem im Kegel (gibt Frost, ducken hilft nicht – hinaus oder durchrollen) und drei Eisspeere nacheinander. | Schneesturm: enge Sicht, der Wind schiebt dich und wechselt die Richtung, jede Keule löst Lawinenbrocken; das Eis wächst schon nach 5 s nach |
| Knochenwüste | **Der Dünenschlund** – ein riesiger Sandwurm mit kreisrundem Schlund voller Zahnringe | Er spürt **Erschütterungen** und bricht dort hervor, wo du zuletzt gelaufen bist (1 s vorher wölbt sich ein Hügel; Staubringe unter deinen Füßen verraten dich). **Steh still** (0,8 s ohne Laufschritt; Hiebe und Block erlaubt) oder bleib in der Luft – dann taucht er suchend auf und **lauscht** 2,5 s mit offenem Schlund (Treffer ×2, sein Sandpanzer sonst ×0,3). Jeder **Sturzangriff** ködert ihn: 1 s später bricht er am Aufprallpunkt hervor (Erdriss: am Ende der Welle, Raubvogelsturz: am Landepunkt) und liegt offen (×1,5). Die Schlachtmühle zählt als Stillstand. Dazu Sandfontänen (drei Säulen) und Steinspucken. | Sandsturm: enge Sicht und Wind; er schwimmt in Bögen quer durch die Arena – spring über seinen Leib; er lauscht nur noch 2 s |
| Drachenhort | **Ignareth, die Aschenschwinge** – eine alte Drachin, die ihre Höhle am rechten Arenarand nicht verlässt: Kopf, Hals und eine Vorderpranke ragen aus dem Fels | Die **Schuppen** halten jeden Hieb ab, und an ihr kommt niemand vorbei. Ihre **Pranke** hebt sich (0,9 s) und stampft: eine Bodenwelle (springen), dann stürzen **Felsbrocken** mit Schattenwarnung von der Decke (wer darunter steht, wird getroffen) und bleiben liegen – höchstens drei, ein vierter lässt den ältesten zerbröckeln. **Tritt** die Brocken an ihren Kopf: Drei Treffer, und er kracht **benommen** zu Boden – 3,2 s lang treffen Hiebe voll (höchstens 12 % Leben je Fenster). **Flammenwalze:** Der Kopf senkt sich, der Rachen glüht (1 s), dann rollt eine Feuerwand über den Boden – springen, durchrollen oder hinter einem liegenden Brocken Deckung suchen, an dem sie sich staut – der Brocken zerspringt dabei (Phase 2: er glüht stattdessen). **Feuerbälle** schlagen im Bogen mit Warnkreis ein und lassen kurz Glut zurück. Wer an der Höhle klebt, wird **gebissen** (Ankündigung, zurückweichen oder durchrollen) | Phase 2: **Glutbrocken** – Walze und Feuerbälle bringen getroffene Brocken 4 s zum Glühen (ein Feuerball zielt eigens auf einen kalten); ein glühender Brocken verbrennt beim Tritt und rührt sich nicht. Das Stampfen löst drei Brocken, sie holt schneller aus |
| Sternenturm | **Malakar, der Sternenfresser** – ein ausgezehrter Hexenmeister in zerschlissener Kutte, aus dessen Brust Sternenlicht leckt | Hinter seiner **Runenbarriere** ist er unverwundbar. Seine weißen **Arkankugeln** schlägst du mit einem getimten **Hieb** zurück (die Kugel blitzt im richtigen Moment auf), er spielt sie zurück, jedes Mal schneller – ein **Ballwechsel**. Nach zwei Wechseln (Phase 2: drei) verfehlt er, die Kugel zerschlägt die Barriere, und er ist 4 s verwundbar. Grakhul muss früher schlagen, dafür fliegt seine Kugel schneller; bei Rhazka zählt der erste Schnitt; mit der **Spiegelklinge** schlägt auch ein perfekter Block zurück, ein Tritt nie. Dazu eine Kugelsalve auf Kopfhöhe (ducken), Sternenfall in Warnkreisen und ein Teleport an den anderen Rand. Phase 2: zwei **Trugbilder** – nur der echte Malakar wirft einen Schatten; sie täuschen jeden seiner Angriffe mit an, nur er lässt ihn los, und alle 6–8 s tauschen sie mit ihm die Plätze; ein Treffer löst ein Trugbild auf, nach 6 s entsteht es neu |
| Höllengemäuer | **Baal, der Blutgott** – drei Phasen | Auf dem Thron: Höllenkugeln **zurücktreten**, Feuersäulen, Imps und Flammenbeschwörer. | Phase 2: Schwertduell – nur ein **perfekter Block** öffnet seine Deckung (sonst 25 % Schaden). Phase 3: die wahre Gestalt, Lava kriecht von den Rändern. Das Herz ist hoch oben **versiegelt** (ein Doppelsprung-Hieb ritzt es nur, ×0,25; zurückgetretene Kugeln treffen voll) – erst ein **Sturzangriff** auf die festsitzende Faust lässt es herabsinken und öffnet es (×1,5) |

**Erwachte Bosse (Hart und Albtraum).** Die zweite Phase beginnt schon bei 60 % Leben (Baal: 75 % und 40 %), das Banner heißt „PHASE 2 · ERWACHT“, und jeder Boss hat einen neuen Kniff:

| Boss | Erwacht-Kniff |
|---|---|
| Blutgötze | wirft schon in Phase 1 Stachelkugeln zwischen die Schädel – erst hinsehen, dann treten |
| Spinnenkönigin | wo sie nach dem Sprung landet, bleibt ein Netz am Boden liegen, das verlangsamt |
| Moorhydra | sobald der Hauptkopf aufsteigt, wächst ein vierter Nebenkopf nach |
| Vharog | kreischt nach jedem Wandaufprall einmal, bevor die Betäubung greift – Abstand halten, dann zuschlagen |
| Baal | schon auf dem Thron kriecht Lava von den Rändern herein, die Arena ist schmaler |
| Azhul | eine Geisterhand drückt den am längsten geschlossenen Sargdeckel nach 1,8 s Warnung von innen auf (einmal je Anlauf) – ein zweiter Tritt schlägt ihn wieder zu |
| Rattenkönig | der Rattenteppich wendet ohne Pause an der Wand und kehrt doppelt so schnell zurück |
| Draugmar | der Ankerschwung kommt in Gegenrichtung zurück – zweimal ducken, verhakt wird erst der zweite |
| Ulgroth | der Faustschlag erstickt den brennenden Scheiterhaufen – das Feuer springt auf die andere Seite |
| Hrimgar | das Eis wächst schon nach 4 s nach (Phase 2: 3,5 s) |
| Dünenschlund | er lauscht nur 1,5 s (Phase 2: 1,2 s) |
| Ignareth | nach der Flammenwalze rollt 0,6 s später eine zweite – zweimal springen |
| Malakar | ein Ballwechsel mehr, bevor er verfehlt |

**Entfesselte Bosse (nur Albtraum).** Jeder Boss außer Baal bekommt eine **dritte Phase** bei einem Viertel seines Lebens (die Moorhydra, wenn ihr Hauptkopf unter ein Viertel fällt): „ENTFESSELT“, er holt schneller aus, und das **Echo des zuletzt besiegten Bosses** kämpft im Takt des Herzschlags mit – der Blutgötze schickt Bodenwellen vom Arenarand (springen), die Spinnenkönigin Netze und die Moorhydra Giftlachen unter dich (angekündigt durch einen Warnkreis), Vharog Geröll, Baal Feuersäulen. Weil die Portale den Weg bestimmen, trägt derselbe Boss in jedem Lauf ein anderes Echo; der erste Boss hat kein Vorbild und erinnert sich an Baal. Baal selbst ruft in seiner letzten Gestalt **alle vier Echos** dieses Durchgangs im Wechsel, in der Folge des gegangenen Wegs, je vier Herzschläge lang.

Die Echos der Wrackküste und des Felds der Gefallenen: Draugmars Echo schickt einen geisterhaften Ankerschwung auf Kopfhöhe vom fernen Arenarand (ducken), Ulgroths Echo einen Gefallenen, der aus der Tiefe auf dich herabstürzt (Warnkreis – hinauslaufen oder rollen). Hrimgars Echo lässt einen Eisspeer unter dir aus dem Boden stechen, das Echo des Dünenschlunds einen Sandstrudel, der dich 1 s zur Mitte zieht. Ignareths Echo lässt einen Feuerball mit Warnkreis auf dich stürzen, Malakars Echo eine violette Arkankugel auf Kopfhöhe vom Arenarand (ducken).

### Runenstein

Der [Endlose Abstieg](#endloser-abstieg) hat einen eigenen Runenstein, unabhängig von dem der Blutarena; er wird auch bei jedem Abstieg in einen neuen Kreis gesetzt und über die Kachel des Abstiegs fortgesetzt. Alles Weitere gilt für beide.

Nach jedem Boss – sobald Händler und Tore erscheinen – und zu Beginn jedes New Game+ setzt das Spiel einen **Runenstein** (Banner „Runenstein gesetzt“). Er sichert den Lauf: Welle, Punkte, Gold, Blutsegen, Lebensmaximum und Leben, Waren, Vorräte und Abschnitts-Vorräte, dazu den gegangenen Weg, das Tor-Angebot samt Trugportal, ob der Knochenwürfel vor den Toren schon fiel, und die bisher betretenen Reiche. Jeder Runenstein trägt dich **zweimal** zurück, jeweils nur **einmal**:

- **Nach dem Beenden:** über **Speichern & Beenden** im Pausemenü (sichert auch, was du beim Händler gekauft hast) oder wenn du den Browser einfach schließt – danach im Hauptmenü **Fortsetzen**.
- **Nach dem Tod:** im Game Over **Vom Runenstein weiterkämpfen** (verlässt du den Bildschirm, bleibt es über **Fortsetzen** im Hauptmenü erhalten).

Fortgesetzt wird immer beim Händler vor den Toren des gesicherten Abschnitts – mit demselben Angebot. Ist eine Ladung verbraucht, steht der Eintrag nicht mehr bereit bzw. „Speichern & Beenden (verbraucht)“ ist ausgegraut; der nächste Boss setzt einen frischen Runenstein mit beiden Ladungen. Ein neuer Lauf ersetzt den alten Runenstein erst mit seinem ersten Boss, nach dem Abspann verfällt er. Der Lauf behält seinen Eintrag in der Ruhmeshalle; Testläufe (`?wave=…`, `?boss=…` usw.) setzen keinen Runenstein.

## Spielende & New Game+

Nach Baal erzählen drei **Storybilder** den Epilog: Baals gestürztes Haupt in der Asche, dann steigt dein Barbar durch Glut, Stollen, Moor und Wurzeln hinauf zu den Ruinen – und in der Asche beginnt ein Herz zu schlagen, immer schneller (**Enter**, die Hieb-Taste oder ein Klick blättert weiter, **Esc** überspringt). Danach läuft der **Abspann**: Parade aller Bosse, die dein Lauf bezwungen hat, mit Kampfzeit – in New Game+ über alle Stufen, je Durchlauf mit eigener Zwischenzeile – und die Statistik des Laufs (**Enter** gehalten spult vor, **Esc** überspringt). Danach trägt man sich in die Ruhmeshalle ein und sieht die Liste, dann geht es mit **New Game+** weiter – höchstens bis NG+2.

Jeder Durchlauf ist eine **Schwierigkeitsstufe**: der erste Durchlauf ist **Normal**, NG+1 **Hart**, NG+2 **Albtraum**. Die Stufe steht im Pausemenü, in NG+ auch im HUD und im Banner.

- **Normal (erster Durchlauf):** Wellengegner haben ×0,9 Leben und ×0,8 Schaden, rote unblockbare Hiebe kommen seltener (×0,7), die Höllenwellen ab Welle 21 steigen langsamer an, jede überstandene Welle und jeder Boss heilt zusätzlich 10 %, und der Barbar beginnt mit einem Heiltrank. Die Bosse selbst bleiben unverändert.
- **Bleibt erhalten:** Blutsegen (samt Lebensmaximum), Gold, Ausrüstung, Tränke, Phönixfeder, Würfel und die Punkte. Unbeugsam lädt sich neu auf.
- **Wird härter:** Wellengegner haben in NG+1 ×1,75 Leben und ×1,45 Schaden, in NG+2 ×2,6 und ×1,85 (Bosse ×1,8 / ×1,35 bzw. ×2,6 / ×1,7), sind etwas schneller, kommen zahlreicher und dichter, öfter als Champions; auf Hart greift ab Welle 11 ein Gegner mehr zugleich an, Bosse holen schneller aus.
- **Blutmaß:** Ab Hart wachsen die Wellengegner mit deinem Barbaren. Gezählt werden Segenstufen (seltene doppelt), Warenstufen (Höllenstahl ×3, Blutpakt ×4, Schwur ×3, Krone des Zorns und Henkersmal ×2, Kettenpanzer ×1,5) und je 20 Lebensmaximum über dem Startwert ein Punkt. Liegt das über Baals Erwartung (Hart 48 in Welle 1, +2,1 je Welle; Albtraum 105, +2,3), steigen Leben um 1,2 % und Schaden um 0,6 % je Punkt Überschuss, höchstens ×2,0 bzw. ×1,45 (im Endlosen Abstieg je Kreis ab II +0,1 bzw. +0,05). Champions, Schwergewichte, Hauptleute und Schatten wachsen nur mit dem halben Überschuss. Ein schwacher Build wird nie entlastet. Die Herren wachsen ebenso: Leben um 1,5 % je Punkt (höchstens ×2,2, im Abstieg je Kreis +0,15), Schaden wie die Wellen; ihr Gefolge bleibt unberührt.
- **Teilheilung vor den Herren:** Ab Hart heilt der Barbar vor einem Herrn nur einen Teil des fehlenden Lebens – auf Hart 60 %, im Albtraum 40 % (im Endlosen Abstieg ab Kreis IV 30 %). Das Boss-Banner nennt die Regel.
- **Die Horde kämpft je Stufe anders:** Auf **Normal** lässt sie dir mehr Luft – längere Atempause nach einem Treffer und schon unter 35 % Leben, geduldigeres Aussitzen eines Blocks, seltener rote Hiebe gegen Blockende, gemächlichere Hiebfolge, seltener **Gedränge** (je Seite alle 6 s statt 3,5 s). **Hart:** Zwei Nahkämpfer auf gegenüberliegenden Seiten stimmen sich höchstens alle 12 s zum **Zangenschlag** ab (ab Welle 3): Rote Warnkreise unter beiden zeigen, wer heranrückt; dann wächst ein flackernder Strich am Boden über beide hinweg, ein Zischen ertönt, und beide holen im selben Augenblick aus. Der Block deckt nur eine Seite – rollen oder einen vorher wegtreten; springen hilft nicht. **Albtraum:** kürzere Atempause (erst unter 20 % Leben), ungeduldigere Gegner, mehr rote Hiebe gegen Blockende, Schützen nutzen deinen Rücken stärker, öfter Gedränge (je Seite alle 2,5 s) – und im **Herzschlag** greift ein Gegner mehr an (nicht im Bosskampf).
- **Aschenacht (nur Hart):** Ein Teil der erschlagenen gewöhnlichen Gegner (30 %) hinterlässt ein glimmendes **Aschehäufchen**. Es glüht immer heller, in der letzten Sekunde schlagen Funken hoch und es knistert – nach 3 s steigt ein **Aschegänger** auf: grau, halb durchscheinend, halbes Leben, ohne Eigenheit, kein Gold, halbe Punkte. Ein **Tritt**, ein **Sturzangriff** in Reichweite oder eine **Rolle** darüber löscht das Häufchen und gibt Energie. Glimmende Häufchen zählen in der Anzeige der übrigen Gegner mit und halten das Wellenende auf. Dazu wird das Wetterleuchten zum **Blitzschlag** (ab Welle 3, nicht im Bosskampf): bei jedem Blitz schlagen ein bis zwei Blitze ein – angekündigt 1 s vorher durch fahlblaue Warnkreise, einer nahe bei dir, einer mitten in der lauernden Meute. Sie treffen alle darin, dich wie die Gegner, am Boden wie in der Luft; ein Gegner, den der Blitz fällt, bringt +50 % Punkte („VOM BLITZ ERSCHLAGEN“). Trifft ein Blitz ein Aschehäufchen, steigt der Aschegänger sofort und mit vollem Leben auf.
- **Baals Traum (nur Albtraum):** Die Welt ist Baals Traum und gehorcht ihren Regeln nicht mehr.
  - **Trugportale:** Bei der Portalwahl lügt eines der beiden Tore: Es zeigt ein Reich, führt aber in ein drittes, das noch nicht an der Reihe war. Kurz nach jedem Herzschlag flackert seine Vorschau in die Kulisse des wahren Ziels, und seine Plakette zittert – wer hinsieht, erkennt die Lüge. Die Reichsbanner heißen „Traum vom Finsterwald“ usw.; nach einer Täuschung steht darunter „Baal hat dich getäuscht“. Der Knochenwürfel würfelt auch die Lüge neu, der Runenstein hält sie fest. Mit den drei mittleren Reichen kann nur die erste Wahl lügen – für die zweite bleibt kein drittes Reich.
  - **Fremde Seelen:** Jeder Gegnertyp trägt die Eigenheit eines anderen derselben Kampfrolle (in ihrer erwachten Fassung) – ein Ghul taucht ab wie die Moorleiche, ein Kultist brennt wie der Höllenritter. Beim ersten Auftreten eines Typs zeigt eine Rune über seinem Kopf, wessen Seele er trägt („SEELE: Moorleiche“); danach verrät ihn ein Schimmer in der Farbe des Herkunftsreichs.
  - **Pulshieb:** Ein Hieb, Tritt oder Wirbel im Herzschlag (±0,2 s) macht ×1,5 Schaden – rot aufblitzend, mit dumpfem Schlag; gegen Bosse ×1,25.
  - **Albdruck:** Jeder vierte Herzschlag (alle 16 s) zieht die Sicht 2 s lang eng um dich zusammen wie im Nebel; aufblitzende Angriffe, Warnkreise und Geschosse bleiben sichtbar. Der Schlag davor kommt doppelt und lauter. Nicht im Bosskampf und nicht in Nebel-Wellen.
  - **Der Schattenbarbar:** Baal träumt von dem, der ihn zweimal erschlagen hat. In jedem Reich nach dem ersten tritt mitten in der dritten oder vierten Welle (nie mit Duell, Kopfgeld oder Nebel – fällt eines davon auf die vierte Welle, weicht es ihm) ein schwarzes Abbild deines Barbaren durch ein rotes Portal – mit seinen Hieben (Korvan schnell, Grakhul schwer, Vesh’kar weit reichend, Rhazka doppelt), Tritt, Block samt perfektem Block, Ausweichrolle und im Höllengemäuer auch dem Wirbel in der Form seines Vorbilds (Klingensturm, Schlachtmühle mit Endschlag, ein Seelensog, der dich heranreißt – herausrollen –, bzw. ein Reißwirbel quer durch die Arena – darüberspringen oder durchrollen). Der Schatten des Vesh’kar zeichnet dich mit jedem vollen Stabhieb; beim dritten Mal zerbirst der **Schattenfluch** (Zusatzschaden, kurzes Taumeln). Die Krallen des Schattens der Rhazka lassen dich bei jedem vollen Treffer **bluten**. Er springt nie, kämpft außerhalb der Angriffs-Token und liest dich: Er blockt deine Hiebe, sitzt deinen Block aus und bricht ihn mit dem Tritt, setzt nach deiner Rolle nach und passt deine Landung ab. Trifft er dich voll, tritt er zurück und hebt die Klinge zum Gruß. Konter: Ein **Tritt bricht seinen Block**, ebenso Korvans Riposte, Grakhuls zweiter Axthieb in Folge und Vesh’kars drittes Fluchmal; nach seinem Angriff ist er lange offen, nach zwei Treffern in Folge rollt er heraus. Ein perfekter Block von ihm lässt dich kurz taumeln, dann kontert er. Er hat das Leben eines Champions, zahlt Gold wie einer, und fällt er, folgt nach der Welle eine **zusätzliche Segenswahl**. In Baals letzter Gestalt tritt er ein letztes Mal an dessen Seite.
  - **Albtraumsegen:** In jeder gewöhnlichen Segenswahl ist zu 30 % eine Karte **verdorben** – violett-schwarz, mit **doppelter Wirkung** (zwei Stufen auf einmal), dafür mit einem **Fluch** bis zum Ende des Laufs. Niemand zwingt dich: Nimm eine andere Karte oder wirf die Knochenwürfel. Nie nach Bossen, nur bei Segen, deren doppelte Stufe noch passt, jeder Fluch höchstens einmal. Die zehn Flüche: Blutdürre (Wellenheilung −50 %), Gier des Händlers (Preise +30 %), Unruhe (ein Angreifer mehr), Champions-Horde (+10 % Champions), Rote Klingen (+15 Punkte rote Hiebe, schon ab Welle 1), Verfluchtes Gold (Münzen verglühen doppelt so schnell, kein Einsammeln am Wellenende), Dunkle Omen (doppelt so viele Ereignisse, ohne Zusatzheilung), Blutzoll (Heilung durch Tötungen −50 %), Brüchiger Stahl (Rolle und Block +15 % Ausdauer), Zorn der Fürsten (Bosse +25 % Leben). Die Flüche stehen in der Narbenchronik unter den Blutsegen.
- **Zählung:** Die Wellen beginnen wieder bei 1, HUD und Banner zeigen „NG+1 · Hart“/„NG+2 · Albtraum“, Punkte zählen ×1,5 bzw. ×2, Gold ×1,25 bzw. ×1,5. Der Händler verlangt ×1,2 bzw. ×1,4, und Tötungen heilen nur noch zu 75 % bzw. 60 %.
- **Atmosphäre:** In Hart rieselt graue Asche durch einen fahlen Schleier, über dem Horizont flackert Wetterleuchten und fernes Donnergrollen folgt; im Albtraum fällt schwarze Asche, Glutfunken steigen vom Boden auf, Blutnebel kriecht über den Grund, das Licht färbt sich blutig und die Dunkelheit am Bildrand pocht im Takt eines dumpfen Herzschlags.
- **Gesicht der Stufen:** Nach dem Abspann leitet ein eigenes **Storybild** aus fünf bewegten Bildern in die nächste Stufe über – „Die Aschenacht“ (unter dem zertrümmerten Thron erwacht ein Funke, Baal steigt aus der Asche, und mit ihm stehen die Erschlagenen auf) bzw. „Baals Traum“ (du sinkst vor dem zerbrochenen Thron nieder, die Reiche treiben als Inseln durch die Nacht, und aus dem Wasser der Tiefe steigt dein Schatten); Esc überspringt es, beim Start aus der Stufenwahl entfällt es. In Hart heißen die Reichsbanner „… in Asche“, die Kulissen sind ausgeblichen und grau verhangen, und die Reichsthemen klingen einen Halbton tiefer mit dumpfer Totenglocke. Im Albtraum sind die Kulissen entsättigt mit Blutstich, roter Nebel hängt in der Ferne, jede zweite Stimme der Reichsthemen ist einen Viertelton verstimmt – und im Albdruck verstummt alles außer dem Herzschlag.
- **Händler zum Neubeginn:** Vor der ersten Welle jedes New Game+ steht schon der Händler in der Arena – mit dem Reiter **Höllenwaren**, die es nur in NG+ gibt. Das Tor daneben führt zurück in die Ruinen.
- **Startpunkt freischalten:** Wer NG+1 bzw. NG+2 erreicht, schaltet die Stufe dauerhaft frei. Gespeichert wird der Stand beim Eintritt: Blutsegen samt Lebensmaximum, gekaufte Waren und ihre Stufen, Tränke, Phönixfedern, Würfel und Gold. Ein neuer Lauf kann dann über die Stufenwahl oder „Erneut kämpfen“ direkt dort beginnen – mit genau diesem Erbe, dem Händler vor der ersten Welle und Punkten ab 0; er zählt normal für Rekord und Ruhmeshalle. Wer die Stufe erneut erreicht, überschreibt das Erbe. Testläufe (`?ng=…`, `?wave=…` usw.) speichern nichts.
- **Obergrenzen:** Albtraum hebt die Obergrenze jedes stapelbaren Segens und jeder Ware mit Stufen um eins, Hart noch nicht (seltene Segen bleiben einmalig; Blutschild, Sturmflug, Trankgürtel, Rabenschwinge und die Höllenwaren haben feste Obergrenzen).
- **Wahres Ende:** Nach Baal in NG+2 wählt der Barbar sein Schicksal – **den Thron besteigen** oder **den Thron zerschlagen**. Die Wahl fällt vor dem leeren, glühenden Thron. Jede Wahl hat ein eigenes Storybild mit Epilog – beim Besteigen sitzt der Barbar gekrönt auf dem Thron, die Horden knien nieder und Gold lodert auf; beim Zerschlagen zerbricht der Thron unter seinem Hieb, die Höllenglut erlischt und die Morgenröte bricht herein –, dazu eigene Farben und Musik; danach trägt das Titelbild ein Abzeichen.

## Endloser Abstieg

Der zweite Wellenmodus hat kein Ende. Die Kachel **Endloser Abstieg** im Hauptmenü öffnet sich, sobald du Baal in der Blutarena einmal gestürzt hast, gleich auf welcher Stufe (Testläufe zählen nicht). Gesperrt nennt ihre Zeile die Bedingung, offen deinen tiefsten Abstieg („Tiefster Abstieg: Welle 63 · Kreis III“). Nach der Barbarenwahl geht es ohne Stufenwahl und ohne Storybild in den Kampf.

- **Kreise:** Ein Kreis sind 25 Wellen wie in der Blutarena, mit Baal am Ende. Stürzt er, bleibt der Thron leer: **Kreisbonus** von 10.000 Punkten × Kreis (× Punktefaktor des Kreises und der Flüche), Heilung, eine **seltene Segenswahl**, dann die **Fluchwahl**. Danach stehen Händler und Tor in der Arena; das rot übertönte Tor führt in die Ruinen des nächsten Kreises, ein Banner mit römischer Ziffer und einem Spruch je Kreis empfängt dich. Jeder Kreis würfelt eine neue Reichsfolge, Ereignisse und Schatten beginnen von vorn; „Neues zuerst“ an den Portalen gilt über den ganzen Abstieg.
- **Zählung:** Die Welle zählt durch – Kreis II beginnt mit Welle 26. HUD, Banner, Pause und Status zeigen „KREIS III · WELLE 57“ samt Regelwerk. Punkte und Gold wachsen mit der durchgehenden Welle.
- **Härte und Regelwerke:** Kreis I spielt wie Normal, II wie Hart (Aschenacht), III wie Albtraum (Baals Traum). Ab Kreis IV wächst alles je Kreis weiter (Leben ×1,3, Schaden ×1,15, mehr, schnellere und dichtere Gegner, mehr Champions, Ereignisse, Zwischenfälle und Affixe, Punkte +0,5, Gold +0,25, Preise +0,1; Tötungen heilen je Kreis 5 Prozentpunkte weniger, nie unter 40 %), und die Regelwerke wechseln: **Asche** (IV, VI: Aschegänger, Blitzschlag, Zangenschlag), **Traum** (V, VII: Trugportale, fremde Seelen, Pulshieb, Schattenbarbar, verdorbene Segen, Baals Wette als Pflicht) und ab **VIII** der **Aschentraum** mit beidem. Ab Kreis II sind die Wellen 2–4 der Ruinen für Ereignisse offen; in Traum-Kreisen ab V und im Aschentraum kann in jedem Reich ab der zweiten Welle ein **Doppeltes Omen** fallen (30 %).
- **Blutmaß im Abstieg:** Ab Kreis II erwartet Baal 48 in der ersten Welle, +57 je weiteren Kreis und +2,2 je Welle; der Überschuss wirkt wie in der Blutarena (siehe [Spielende & New Game+](#spielende--new-game)).
- **Herren:** Ab Kreis III sind alle Herren **entfesselt** (dritte Phase mit Echo), auch in Asche-Kreisen. Ab Kreis IV bringt jeder Herr zwei Begleiter aus seinem Reich mit; im Feld der Gefallenen, im Pestdorf und im Höllengemäuer holt er stattdessen schneller aus. Der Schattenbarbar steht Baal nur in Traum-Kreisen bei.
- **Fluchwahl („Baals Tribut“):** Vor jedem Abstieg wählst du einen von drei Flüchen – dieselben zehn wie bei den Albtraumsegen. Trägst du alle zehn, kehren sie **verschärft** wieder (doppelte Wirkung). Jede Fluchstufe hebt alle Punkte um 20 %. Als vierte Karte steht **Baals Zehnt**: −15 % Lebensmaximum bis zum Ende des Abstiegs, ohne Punktebonus; versiegelt, sobald das Lebensmaximum dadurch unter 40 % des Startwerts fiele. Knochenwürfel und Ahnenschädel würfeln auch hier, der Fluchbrecher senkt eine Stufe bzw. löst den Fluch. Der Status zeigt Flüche mit Stufe und die gezahlten Zehnte.
- **Abgrundsegen:** Seltene Segenswahlen im Abstieg bieten vier Abgrundsegen ohne Obergrenze, jeden höchstens einmal je Kreis: **Abgrundmal** (+6 % Schaden), **Seelenpanzer** (−5 % erlittener Schaden), **Ewiges Blut** (+20 Lebensmaximum, heilt 20) und **Gierschlund** (+10 % Gold). Abgrundsegen und alles mit mehr als zehn Stufen zeigen Segenskarte, Status und Händler als Zahl statt als Kästchen.
- **Händler:** Die Waren der Aschenacht und von Baals Traum liegen aus, wenn der Kreis ihr Regelwerk trägt (der Traumfänger nur in Traum-Kreisen); Obergrenzen und Höllenwaren wachsen mit dem Kreis wie mit den NG+-Stufen.
- **Gesicht und Ton:** Asche-Kreise tragen das Gesicht der Aschenacht, Traum-Kreise das von Baals Traum. Der Aschentraum zeigt schwarze Asche und Wetterleuchten über dem Blutnebel, die Reichsthemen klingen einen Halbton tiefer *und* verstimmt. Ab Kreis IV wird die Musik je Kreis 3 % schneller, höchstens um 12 %.
- **Runenstein und Menüs:** Der Abstieg hat einen eigenen [Runenstein](#runenstein). Liegt einer bereit, fragt die Kachel zuerst: **Abstieg fortsetzen** (Kreis, Welle, Punkte) oder **Neuer Abstieg**. Game Over bietet Vom Runenstein weiterkämpfen · Erneut absteigen · Barbar wechseln · Ruhmeshalle · Hauptmenü; die Steuerungsübersicht führt mit Esc zurück zur Barbarenwahl.
- **Wertung:** eine eigene Tafel **Abgrund** in der [Ruhmeshalle](#ruhmeshalle-bestenliste) mit Kreis (römisch), Welle, Flüchen und Zehnten; ein eigener Rekord im HUD und in der Kachelzeile; im Buch der Gefallenen der Block **Abstieg** im Reiter NG+ (Abstiege, Stürze Baals, getragene Flüche, gezahlte Zehnte, tiefste Welle, tiefster Kreis) und die Abgrundsegen im Reiter Beute.
- **Meisterschaft:** EP wie in der Blutarena, mit **Kreisfaktor** statt Stufenfaktor: I ×1, II ×1,5, III ×2, danach +0,25 je Kreis bis ×4. Die 100 EP für Baals Sturz gibt es in jedem Kreis.
- **Lohn der Tiefe** (nur Zier, nur aus echten Läufen, gespeichert bei den Ruhmestaten): der Beiname **Abgrundgänger** (Kreis V), ein **Abgrund-Siegel** mit der römischen Ziffer des tiefsten je erreichten Kreises im Titelbild (ab Kreis V, ab VIII in Glut), **glimmende Rahmen** um Einträge der Abgrund-Tafel (ab Kreis V Blutviolett, ab VIII Glut) und die Palette **Abgrund** für alle vier Barbaren (ab Kreis VI): schwarz-violette Rüstung, aschfahle Haut, kalt-violett glimmende Waffe.
- **Test:** `index.html?endless=1&circle=4&wave=20` beginnt im Kreis IV bei Welle 20 (Testlauf: speichert nichts, setzt keinen Runenstein).

## Wellen-Ereignisse

Manche Wellen stehen unter einem bösen Omen. Ein violettes Banner kündigt das **Ereignis** an, und solange es andauert, steht sein Name unter der Wellenanzeige. Wer die Welle übersteht, erhält eine eigene Belohnung und heilt zusätzlich 10 % Leben (25 % statt 15 %).

| Ereignis | Wirkung | Belohnung |
|---|---|---|
| **Blutmond** | Gegner sind schneller, holen kürzer aus und greifen zu mehreren an; rotes Mondlicht | doppeltes Gold |
| **Belagerung** | nur Schildträger und Fernkämpfer, mehr Schützen | +750 Punkte |
| **Hatz** | nur Springer, fast doppelt so viele, schwächer, aber dicht hintereinander | +500 Punkte |
| **Duell** | ein einzelner, besonders zäher Champion | +1.000 Punkte |
| **Kopfgeld** | ein golden leuchtender Gezeichneter flieht vor dir und entkommt nach 15 s durch ein Portal; in die Ecke gedrängt springt er über dich hinweg | erlegt: Gold wie ein Champion und ein **Beutel Gold** (60 × Goldfaktoren, je Welle mehr) |
| **Nebel** | Sicht nur in einem engen Kreis um den Barbaren; außerhalb verrät nur das Aufblitzen der Angriffe (!) die Gegner, mehr Fernkämpfer | +750 Punkte |
| **Seuche** | jeder Gefallene verrottet zu einer kleinen Giftlache (in Hart entweder Lache oder Aschehäufchen) | +750 Punkte |
| **Champions-Nacht** | nur Champions, jeder mit Affix – dafür halb so viele (Albtraum: 40 %); nie mit dem Schattenbarbaren | Gold ×1,5, +1.000 Punkte |
| **Erdbeben** | alle 8 s bebt die Erde (1 s vorher rieselt Staub); wer am Boden steht, taumelt – Gegner ebenso; springen weicht aus. Im Albtraum bebt es im Takt des Herzschlags, nie zugleich mit dem Albdruck | +750 Punkte |
| **Goldrausch** | Münzen verglühen schon nach 5 s, und am Ende der Welle sammelt sich nichts von selbst; fällt mit dem Fluch *Verfluchtes Gold* aus | Gold ×2,5 |
| **Baals Wette** | vor der Welle eine Wahl (5 s, ←/→ oder 1/2): **annehmen** – Gegner richten 25 % mehr Schaden an – oder **ablehnen** – eine gewöhnliche Welle. Auf Normal erst ab Welle 11. **Im Albtraum gilt sie immer:** Ablehnen ist versiegelt, nach 3 s beginnt die Welle | angenommen: doppeltes Gold und ein **Beutel Gold** (60 × Goldfaktoren, je Welle mehr) |
| **Leibgarde** (ab Hart) | ein Champion-Hauptmann mit Leibwache führt die Horde gleich zu Beginn an; solange er lebt, heilen alle gewöhnlichen Gegner 2 % Leben je Sekunde (Fluchmale und Blutung halten sie auf) – weniger Gegner (×0,7) | Gold ×1,5, +1.500 Punkte |
| **Schattentribunal** (ab Hart, einmal je Durchgang) | keine Horde: die Schatten der drei Barbaren, die du nicht gewählt hast, mit deren Waffen, Wirbeln und Eigenheiten; höchstens zwei zugleich, und immer greift nur einer an. Auf Hart ein eigenes Ereignis (Abschnittswelle 3 oder 4, zu 30 % je Reich, sonst sicher im Höllengemäuer), im Albtraum an Stelle eines eigenen Schattens | Gold je Schatten, +3.000 Punkte und eine **seltene Segenswahl** |

In den Blutruinen (Welle 1–5) gibt es keine Ereignisse, ebenso wenig in der fünften Welle vor dem Boss, und nie zwei Ereignisse hintereinander. Wellen, in denen ein neuer Gegner auftritt, bekommen nur Ereignisse, die alle Gegner zulassen (alle außer Belagerung, Hatz und Duell). Kein Ereignis wiederholt sich, bevor alle elf an der Reihe waren. Wie oft das Omen zuschlägt, hängt von der Stufe ab:

| | Normal | Hart | Albtraum |
|---|---|---|---|
| Welle 6–20 | genau eine Welle je Abschnitt, die dritte oder vierte | zweite bis vierte Welle je 35 %, höchstens zwei je Abschnitt, mindestens eine | zweite bis vierte Welle je 50 %, höchstens zwei je Abschnitt, mindestens eine |
| Welle 21–24 | 35 % je Welle | 50 % je Welle | 60 % je Welle, davon jedes fünfte als **Doppeltes Omen** |

Der Fluch *Dunkle Omen* verdoppelt die Chance (höchstens 90 %). Beim **Doppelten Omen** (nur Albtraum, ab Welle 21) liegen zwei verträgliche Ereignisse zugleich über der Welle – Blutmond und Nebel, Blutmond und Hatz, Belagerung und Nebel, Kopfgeld und Nebel, Goldrausch und Blutmond, Erdbeben und Hatz oder Seuche und Belagerung. Beide Belohnungen werden gezahlt, die Zusatzheilung nur einmal. Jede Welle verträgt nur eine bestimmte Zahl großer Überraschungen (Normal eine, Hart und Albtraum zwei): Ein Ereignis und der Schattenbarbar zählen je eine, das Doppelte Omen zwei – kommt der Schatten, gibt es kein Doppeltes Omen. Zum Testen erzwingt `index.html?wave=8&event=fog` ein Ereignis in der ersten Welle (`bloodmoon`, `siege`, `hunt`, `duel`, `bounty`, `fog`, `plague`, `champions`, `quake`, `goldrush`, `wager`), `?event=bloodmoon,fog` ein Doppeltes Omen (zählt nicht für Rekorde).

### Zwischenfälle

Ein **Zwischenfall** kommt ohne Banner und ohne Vorwarnung mitten in der Welle: Sobald 40–70 % der Gegner gefallen sind, steigt ein kurzer Schriftzug über dir auf, dazu ein tiefer Gong (Gefahr) oder eine helle Glocke (Gelegenheit). Höchstens einer je Welle, ab Welle 6 – nie im Duell. Er wartet, solange ein Albdruck oder ein angekündigter Zangenschlag läuft; spätestens beim letzten Gegner kommt er aber, und das Wellenende wartet auf ihn. Chance je Welle: Normal 20 %, Hart 25 %, Albtraum 35 %. Er zählt wie ein Ereignis als große Überraschung – auf Normal gibt es ihn also nur in Wellen ohne Ereignis. In Albtraum-Wellen mit dem Schattenbarbaren steigt das Budget auf drei: Schatten, Ereignis und Zwischenfall können zusammenkommen (ein Doppeltes Omen nie).

| Zwischenfall | Wo | Wirkung |
|---|---|---|
| **Verstärkung** | überall | drei Springer brechen zugleich aus Portalen, auch über die übliche Höchstzahl hinaus |
| **Goldgeist** | überall | ein goldenes Wesen greift nie an und entkommt nach 10 s durchs Portal – erlegt zerplatzt es in einen Goldregen |
| **Blutaltar** | überall | wer 2 s daneben steht, bekommt volle Energie und 15 % Leben – aber alle Gegner rasen 8 s lang; nach 12 s versinkt er |
| **Wurzelbruch** | Finsterwald | zwei Wurzelwellen laufen von beiden Bildrändern aufeinander zu – springen |
| **Faulgas** | Totenmoor | vier Giftlachen blubbern nach einem Warnkreis hoch |
| **Steinschlag** | Schwarze Stollen | sechs Brocken fallen nacheinander, der erste nahe bei dir |
| **Feuerregen** | Höllengemäuer | fünf Feuersäulen, eine immer unter dir (in Hart seltener – dort blitzt es schon) |
| **Lavaflut** | Höllengemäuer | Lava kriecht 6 s lang von beiden Arenarändern herein und weicht wieder zurück |
| **Grabbruch** | Krähenfriedhof | drei Grabhunde brechen ohne Portal mitten im Feld aus dem Boden – aufspringende Erde warnt 1 s vorher |
| **Rattenflut** | Pestdorf | ein Schwarm flutet am Boden von einem Bildrand zum anderen (rot „!!“ vorher) – springen, sonst Fäulnis |
| **Springflut** | Wrackküste | ein Brecher rollt nach 1 s Rauschen über die ganze Arena – springen, sonst reißt er dich 200 px mit (Gegner und liegende Münzen ebenso) |
| **Lawine** | Frostpass | ein Schneebrett rauscht nach 1,5 s Grollen von einem Arenarand heran und schiebt alle am Boden 250 px weit, dazu ein Frost-Stapel – ein Sprung im richtigen Moment mildert sie (halber Schub, kein Frost); nie während eines Erdbebens |
| **Sandsturm** | Knochenwüste | 6 s lang enge Sicht, und Wind schiebt alle am Boden in eine Richtung (Pfeile im Sand zeigen sie); nie in einer Nebelwelle, der Albdruck setzt so lange aus |
| **Drachenschatten** | Drachenhort | ein Schatten zieht mit tiefem Grollen über die Arena, dann fegt nach 1,2 s Warnband ein Feuerstreifen aus der Höhe über ein Drittel des Bildes – er trifft dich und Gegner („AUS DER HÖHE VERBRANNT“), Aschehäufchen darin stehen sofort auf |
| **Zeitriss** | Sternenturm | Gelegenheit (helle Glocke): ein Riss öffnet sich über der Arena, 5 s lang sind alle Gegner und ihre Geschosse halb so schnell, du nicht; nie in einer Blutmondwelle |
| **Pfeilhagel** | Feld der Gefallenen | Geisterschützen am Horizont: drei Salven fallen nacheinander in Warnbänder, die erste nahe bei dir – sie treffen dich und die Gegner |

Auf Normal kommen Goldgeist und Altar am häufigsten, im Albtraum die Gefahren. Zum Testen bringt `?incident=cavein` diesen Zwischenfall in jede Welle (`reinforce`, `wraith`, `altar`, `roots`, `gas`, `cavein`, `gravebreak`, `rattide`, `stormsurge`, `arrowhail`, `avalanche`, `sandstorm`, `wyrmshadow`, `timerift`, `firerain`, `lavasurge`; zählt nicht für Rekorde). Die Statistik zählt überstandene Zwischenfälle, gefangene Goldgeister sowie angenommene und gewonnene Wetten.

### Arena-Objekte

Ab Welle 2 stehen in jeder Welle **Arena-Objekte** des Reichs mitten im Kampfgeschehen – vor allem neue Ziele für den Tritt. Das erste steht 150–280 px neben dem Barbaren auf einer gewürfelten Seite, das zweite ebenso weit auf der anderen; weitere irgendwo im Bild, notfalls woanders in der Arena. Den Streifen am Bildrand, wo die Portale aufgehen, lassen sie frei. Zu Wellenbeginn brechen sie nacheinander grollend aus dem Boden (flache wie Treibsand oder Eis breiten sich aus), danach steht kurz ihr Name über ihnen; am Wellenende versinken sie in Staub, die nächste Welle würfelt neu. Nie in Bosskämpfen.

| Reich | Objekt | Wirkung |
|---|---|---|
| Blutruinen | **Wankende Säule** | zwei Tritte oder ein Sturzangriff werfen sie um; ein Warnband zeigt, wohin sie fällt. Sie erschlägt gewöhnliche Gegner auf 160 px, Champions überleben betäubt; ihr Staub löscht Aschehäufchen |
| Finsterwald | **Dornenhecke** | wer hineingeschleudert wird, bleibt hängen und nimmt Schaden – Gegner per Tritt, aber auch du, wenn dich ein Treffer hineinwirft; hindurchlaufen bremst nur, darüberspringen geht |
| Totenmoor | **Treibsand** | alle darin halb so schnell, die Rolle ist kürzer; hineingetretene Gegner stecken 1,5 s fest; Aschehäufchen versinken |
| Schwarze Stollen | **Pulverfass** | ein Tritt lässt es rollen, bis es einen Gegner oder die Wand trifft – dann explodiert es (auch für dich, Radius 80). Feuer zündet es mit kurzer Lunte: Glutkrater, Blitz, Feuerregen, Lava, ein anderes Fass |
| Krähenfriedhof | **Totenglocke** | ein Tritt oder Sturzangriff läutet sie: alle Gegner im Umkreis von 200 px taumeln 1,2 s – aber neben ihr steigt ein Grabhund auf (ohne Gold). Nach dem zweiten Schlag zerspringt sie |
| Pestdorf | **Scheiterhaufen** | brennt dauerhaft: hineingetretene Gegner verbrennen („VERBRANNT“), das Fluchmal verglüht, Aschehäufchen vergehen; wer selbst hineinläuft, brennt. Daneben (80 px) brennt die Fäulnis in 1 s aus |
| Wrackküste | **Gezeitentümpel** | wer darin steht, ist durchnässt: Brand erlischt, Aschehäufchen darin erlöschen; hineingetretene Gegner rutschen aus (1 s). **Blitze** treffen jeden im Tümpel, auch wenn der Warnkreis woanders liegt („GEGRILLT“) – an der Küste schlägt je Gewitter ein Blitz mehr ein |
| Frostpass | **Eisfläche** | alle rutschen (doppelter Bremsweg, die Rolle geht weiter); hineingetretene Gegner schlittern bis zur Wand oder zum nächsten Objekt und zerschellen dort („ZERSCHELLT“). Aschehäufchen darauf glimmen doppelt so lange; Feuer (Bombe, Feuersäule, Glutkrater, brennender Bannkreis) taut sie zu einem Gezeitentümpel |
| Knochenwüste | **Knochenhügel** | ein Tritt schleudert einen Fächer aus Knochensplittern in Blickrichtung, der jeden Gegner darin zweimal trifft („DURCHBOHRT“); nach zwei Tritten ist er verbraucht. Sturzangriffe verstreuen ihn ohne Splitter (der Raubvogelsturz wirft den Fächer nach vorn), der Reißwirbel bohrt hindurch; der erwachte Ghul frisst daran |
| Drachenhort | **Drachenei** | ein Tritt (oder ein Sturzangriff, der Reißwirbel) zerschmettert es: 30 Gold und +20 Energie. Sonst schlüpft nach 20 s ein Drakling (mit Gold); Feuer lässt es sofort schlüpfen, im brennenden Bannkreis doppelt so schnell. Im Albtraum zertreten Ansturm und Schneewalze Eier, der Schattenbarbar tritt sie (ohne Lohn) |
| Sternenturm | **Runenspiegel** | wirft Geschosse zurück, die seine Spiegelseite treffen – zurückgeworfene gegnerische Geschosse treffen Gegner („GESPIEGELT“). Ein Tritt dreht ihn um, Sturzangriffe vom Aufprall weg (der Raubvogelsturz in Sturzrichtung), zwei Hiebe zerschlagen ihn; der Reißwirbel prallt an ihm ab. Schützen gehen um ihn herum, bevor sie schießen |
| Feld der Gefallenen | **Verwaistes Katapult** | ein Tritt oder Sturzangriff löst den Wurfarm: ein Felsbrocken fliegt in Blickrichtung (beim Raubvogelsturz in Sturzrichtung) und trifft nach einem Warnband alle am Einschlag, dich eingeschlossen („ZERSCHMETTERT“). Einmal je Welle |
| Höllengemäuer | **Lavaspalte** | bricht alle 6–8 s auf (im Albtraum auf jeden zweiten Herzschlag), 1 s vorher glüht ein Warnkreis; wer darübersteht, brennt; Aschehäufchen stehen sofort auf. Jedes Erdbeben reißt sie sofort auf |

| | Normal | Hart | Albtraum |
|---|---|---|---|
| Objekte je Welle (Hölle: eines mehr, dazu Objekte früherer Reiche) | 1–2 | 2 | 2–3 |
| Schaden am Barbaren | halb | voll | voll |
| Gegner lösen sie aus | – | – | Ansturm und Schildstoß werfen Säulen um, Bomben und Feuer zünden Fässer, der Schattenbarbar tritt sie |

Schützen und Wächter meiden Treibsand, Dornenhecken und glühende Lavaspalten und bleiben davor stehen – außer sie greifen gerade an; Springer und Schwergewichte rennen blind hinein. Hineintreten lassen sich alle.

Ein Kill durch ein Objekt ist ein **Umgebungs-Kill** wie der Blitz: **+50 % Punkte** und ein eigener Schriftzug („ZERMALMT“, „AUFGESPIESST“, „ZERFETZT“ …); die Statistik zählt ihn unter *Von der Arena erschlagen*. Zum Testen bringt `?prop=keg` dieses Objekt in jede Welle, `?prop=column,thorns` mehrere, auch außerhalb ihres Reichs (`column`, `thorns`, `quicksand`, `keg`, `bell`, `pyre`, `tidepool`, `catapult`, `ice`, `bones`, `egg`, `mirror`, `fissure`; zählt nicht für Rekorde).

## Gewürfelte Wellen

Keine Welle gleicht der anderen. Ab Welle 3 würfelt Baal still, ohne Banner, wie sich die Horde zusammensetzt und wie sie anrückt.

- **Streuung:** Der Anteil von Springern, Schildträgern, Fernkämpfern und Schwergewichten schwankt von Welle zu Welle – in Normal um ±20 %, in Hart um ±30 %, im Albtraum um ±40 %. Die Obergrenzen für Fernkämpfer und Schwergewichte bleiben.
- **Wellenthema** (ab Welle 6, nicht bei Belagerung, Hatz und Duell): meist gewöhnlich; als **Rudel** beherrscht eine Kampfrolle die Welle (×2,5, Fernkämpfer und Schwergewichte bis zu zwei mehr als sonst); als **Streuner** mischen sich ein bis drei Gegner aus Reichen darunter, die du in diesem Lauf schon hinter dir hast (im Albtraum in der gewürfelten Reihenfolge). Im Höllengemäuer, wo sich ohnehin alle Reiche mischen, gibt es nur das Rudel.
- **Formationen** – so treten die Gegner durch die Portale:

| Formation | Ablauf | Stufen |
|---|---|---|
| **Rinnsal** | einer nach dem anderen, bevorzugt auf der Seite mit weniger Nahkämpfern | alle (Normal 40 %, sonst 30 %) |
| **Doppelportal** | immer zwei zugleich, einer links, einer rechts, dafür seltener | alle |
| **Sturmflut** | Stöße zu dreien, jeder mit einem kurzen Kriegshorn, dann eine lange Pause | alle |
| **Flanke** | die erste Hälfte der Welle kommt nur von einer Seite, dann wechselt sie | alle |
| **Hinterhalt** | jeder vierte Gegner erscheint in deinem Rücken; sein Portal öffnet sich etwas länger | Hart, Albtraum (dort doppelt so oft) |

Ein kleines Symbol links neben der Wellenzahl zeigt die Formation (das Rinnsal ohne Symbol), das Pausemenü nennt sie beim Namen – zusammen mit dem Omen und den Affixen der Champions im Feld. In Hart ruht der Zangenschlag in Wellen mit Hinterhalt. Zum Testen legen `?formation=` (`trickle`, `twin`, `surge`, `flank`, `ambush`) und `?theme=` (`ordinary`, `pack`, `strays`) Formation bzw. Thema jeder Welle fest (zählt nicht für Rekorde).

## Champion-Affixe

Champions tragen zufällige **Affixe** – Zusatzregeln, die sich mit ihrer Kampfrolle und Eigenheit mischen. Jedes Affix hat einen passiven Teil und eine **Fähigkeit**. Über dem Lebensbalken stehen seine **Siegel** (kleine Runen in Affixfarbe), unter ihm liegt ein **Bodenring** in Affixfarbe (bei mehreren im Wechsel), und wenn er fertig erschienen ist, steigen seine Affixnamen kurz über ihm auf.

**Ankündigung und Konter:** Jede Fähigkeit kündigt sich an – das Siegel blinkt, über dem Kopf stehen Glyphe, Name und ein Balken, dazu erklingt ein eigener Ton. Ein **Tritt oder der Sturzangriff** bricht die Ankündigung ab: Der Champion taumelt 0,6 s, die Abklingzeit beginnt neu (Ruhmestat *Unterbrecher*). Hiebe lassen ihn in der Ankündigung nicht taumeln. Zugleich kündigen sich höchstens 1 / 2 / 3 Fähigkeiten an (Normal / Hart / Albtraum); auf Normal sind Abklingzeiten ×1,5 und Ankündigungen ×1,2 so lang.

**Wie viele und wie stark:** Jede Welle hat ab einer bestimmten Welle mindestens so viele Champions (die zwei leichten Springer am Anfang zählen nicht mit); fehlen welche, werden gewöhnliche Gegner zu Champions. Dazu kommt die Champion-Chance je Gegner.

| | Normal | Hart | Albtraum | Abstieg ab Kreis IV (k = Kreis − 3) |
|---|---|---|---|---|
| Champions je Welle | 1 ab Welle 6 | 2 ab Welle 3 | 3 ab Welle 3 | 3 + ⌊k/2⌋, höchstens 6 |
| Champion-Chance je Gegner (bis Welle 20) | 0 | 12 % | 20 % | +5 % je Kreis, höchstens 40 % |
| Affixe | 1 | 1, jeder zweite 2 | 2, jeder vierte 3 | 3 |
| Leben / Schaden der Champions | ×1,6 / ×1,25 | ×1,8 / ×1,3 | ×2,0 / ×1,35 | Leben +0,1 je Kreis, höchstens ×2,6 |
| Abklingzeiten der Fähigkeiten | ×1,5 | ×1 | ×0,85 | ×0,95 je Kreis, mindestens ×0,6 |
| Gold eines Champions | ×4 | ×2,5 | ×2,5 | ×2,5 |

| Affix | Wirkung | Fähigkeit | Konter |
|---|---|---|---|
| **Vampirisch** | heilt sich um das Doppelte des Schadens, den er dir zufügt, auch des Restschadens geblockter Hiebe (kein Fernkämpfer) | **Blutsog** (alle 7–9 s, bis 220 px): ein Blutband entzieht dir 1,2 s lang 4 Leben/s und heilt ihn um das Dreifache | zwei Treffer oder mehr als 260 px Abstand reißen das Band |
| **Rachsüchtig** | zerplatzt kurz nach dem Tod wie der Feuerimp | **Racheglut**: fällt er unter die Hälfte, glüht ein Feuerring (Radius 110) um ihn auf und zündet nach 0,8 s | wegrollen |
| **Flink** | rund 30 % schneller, holt kürzer aus | **Hechtsprung** (alle 5–7 s, aus 150–400 px): setzt heran und schlägt bei der Landung mit seinem gewöhnlichen Hieb zu | perfekter Block: 1,5 s aus dem Tritt |
| **Gepanzert** | die ersten drei Hiebe prallen ab (wenig Schaden, kein Taumeln); ein Tritt oder der Sturzangriff bricht die Panzerung sofort, er taumelt 0,8 s | **Platten wachsen** nach, wenn ihn 6 s kein Tritt und kein Sturzangriff trifft | immer wieder treten |
| **Beschwörer** | ruft bei halbem Leben zwei Springer seines Reichs herbei (ohne Aschehäufchen) – auch, wenn ihn die Blutung dorthin bringt | **Ruf der Brut** (alle 9–11 s): ein Springer durch ein Portal, höchstens drei eigene zugleich | unterbrechen, schnell niederringen |
| **Brennend** | hinterlässt beim Laufen eine Glutspur und im Stand einen Glutfleck unter sich, die dich in Brand setzen | **Glutwurf** (alle 6–8 s): Glut fliegt dorthin, wo du beim Ausholen stehst, und brennt 3 s | ausweichen, springen |
| **Schattenhaft** | wird alle 6 s für 1,5 s fast unsichtbar – bleibt aber treffbar | **Schattenschritt**: am Ende des Schleiers steht er hinter dir und schlägt nach 0,5 s zu | umdrehen und blocken oder rollen |
| **Gebieter** | Gegner in seinem Ring (300 px, gestrichelt am Boden) sind rasend und nehmen 15 % weniger Schaden | **Schlachtruf** (alle 10–12 s): 3 s lang ein Angreifer mehr; sein Tod lähmt alle im Ring 1 s („führungslos“) | ihn zuerst fällen |
| **Stachelhaut** | jeder Hieb und jeder Wirbel auf ihn kostet dich 2 Leben + 5 % seines Schadens; Tritte und Sturzangriffe nicht | **Dornenhülle** (alle 8–10 s, 2 s): Treffer werfen 8 Schaden und einen Rückstoß zurück | abwarten; ein Tritt bricht die Hülle und betäubt ihn |
| **Eisig** | jeder volle Treffer kühlt dich: 2 s lang 30 % langsamer (rollen geht; das Bannsiegel schützt) | **Eisnova** (alle 8–10 s, bis 140 px): nach 0,9 s ein Frostring (Radius 120) um ihn, kein Schaden, aber 0,8 s lang 60 % langsamer | wegrollen oder springen, unterbrechen |
| **Sturmgeladen** | beim Tod ein letzter Blitz auf deine Stelle | **Blitzruf** (alle 8 s): nach 0,5 s ein Blitzschlag wie in der Aschenacht auf deine Stelle, mit demselben Warnkreis – er trifft auch Gegner | aus dem Warnkreis gehen; Gegner hineinlocken |
| **Seelenband** | an den nächsten gewöhnlichen Gegner gebunden (Geisterfaden): die Hälfte jedes Treffers auf ihn trifft den Gebundenen. Stirbt dieser, bindet er nach 4 s den nächsten | – | den Gebundenen zuerst töten |

Ein Affix verträgt sich nicht mit jeder Eigenheit: kein *Rachsüchtig* mit dem Feuertod, kein *Schattenhaft* mit dem Abtauchen, kein *Gebieter* mit dem Kriegsschrei, kein *Vampirisch* mit dem Blutopfer (und dem Hortdieb), kein *Eisig* bei Frostwächter und Frostoger – im Albtraum zählt die fremde Seele, die der Champion trägt. *Sturmgeladen* gibt es nicht, wo ohnehin Blitze fallen (Hart, Asche-Kreise und Aschentraum des Abstiegs). Jedes Affix bringt **+50 % Gold** und **+100 Punkte**. Die Statistik zählt die erschlagenen Affix-Champions. Bosse, Kopfgeld-Ziele, Aschegänger und der Schattenbarbar tragen keine Affixe.

## Blutsegen

Nach jeder zweiten überstandenen Welle (2, 4, 6 …) und nach der letzten Welle vor jedem Boss (5, 10, 15 …) bietet Baal drei Gaben an, eine davon nimmst du: **←/→** (oder **A/D**, im Mausmodus auch das Mausrad) wählt, **Enter** oder die Hieb-Taste nimmt an, **1–3** nimmt direkt. Die Segen gelten für den laufenden Lauf – auch über New Game+ hinweg. Jeder neue Lauf beginnt wieder beim nackten Barbaren – außer er startet in einer freigeschalteten NG+-Stufe mit deren Erbe. Welche Segen du schon hast, zeigt der Status-Bildschirm (Pause → Status).

Die Wellen dazwischen bleiben ohne Gabe – nur selten ruft dort der **Bluteid** (siehe unten).

Gewöhnliche Segen lassen sich mehrfach nehmen (ab Albtraum einmal mehr, im Endlosen Abstieg je zwei Kreise einmal mehr, höchstens dreimal; Blutschild und Sturmflug wachsen nicht mit):

| Segen | Wirkung je Stufe | max. |
|---|---|---|
| Eisenhaut | +20 max. Leben, heilt sofort 20 | 5 |
| Schwerer Stahl | Waffenhieb +15 % Schaden | 5 |
| Eisenstiefel | Tritt +50 % Schaden, +25 % Rückstoß | 3 |
| Zähes Blut | Ausdauer regeneriert 20 % schneller | 4 |
| Schlangenrolle | Rolle kostet 20 % weniger Ausdauer (insgesamt höchstens −80 %) | 3 |
| Blutdurst | +2 Leben je Tötung (auf Hart 75 %, auf Albtraum 60 % davon, im Abstieg ab Kreis IV weniger, nie unter 40 %) | 3 |
| Zorn | +25 % Energiegewinn | 3 |
| Wachsamkeit | Fenster für den perfekten Block +40 ms | 3 |
| Bollwerk | geblockte Treffer −25 % Schaden, Block −15 % Ausdauer | 3 |
| Wundbrand | nach jeder Welle und jedem Boss zusätzlich 10 % des Lebensmaximums geheilt | 3 |
| Flinke Füße | +8 % Laufgeschwindigkeit | 3 |
| Erdgrollen | Sturzangriff 1 s früher bereit (nie unter 2 s), 10 % mehr Reichweite | 3 |
| Dornenrolle | die Rolle durch einen Gegner fügt ihm 8 Schaden zu und lässt ihn kurz taumeln (jeden einmal je Rolle) | 3 |
| Schwung | der erste Hieb binnen 1,5 s nach einer Rolle +30 % Schaden | 3 |
| Fallwucht | Hiebe und Tritte in der Luft +20 % Schaden | 3 |
| Sturmflug | Doppelsprung kostet 30 % weniger Ausdauer | 2 |
| Vergeltung | ein perfekter Block gibt zusätzlich 10 Energie und 10 Ausdauer | 3 |
| Blutschild | vor jeder Welle und jedem Boss ein Schild, der einen vollen Treffer schluckt (die Welle bleibt makellos); die Schildchen stehen rechts neben der Lebensleiste | 2 |
| Schädelbrecher | +20 % Schaden gegen taumelnde und betäubte Gegner (nicht gegen Bosse) | 3 |
| Erster Streich | der erste Treffer auf einen unverletzten Gegner +30 % Schaden (nicht gegen Bosse) | 3 |
| Blutrhythmus | nach einem vollen Treffer bleiben 25 % der Combo erhalten (höchstens 80 %) | 3 |
| Schnitter | jede Tötung gibt 5 Ausdauer zurück | 3 |
| Letztes Gefecht | unter 35 % Leben +15 % auf allen Schaden (nicht auf Blutung und Glut) | 3 |
| Goldgier | +7 % Gold | 3 |

Die ersten zwölf Segen verändern Werte, die zweiten zwölf knüpfen an eine Handlung – rollen, springen, blocken, treten, die Combo halten. Damit sich bei 24 Segen noch ein Stapel aufbauen lässt, hat Baal eine **Neigung**: Zeigt eine Wahl keinen Segen, den du schon trägst, tauscht er zu 60 % eine Karte gegen einen solchen aus.

Nach jedem Boss stehen stattdessen **seltene Segen** zur Wahl, jeder nur einmal pro Lauf:

| Segen | Wirkung |
|---|---|
| Sturmwirbel | Wirbelangriff mit 35 % mehr Reichweite und einem Treffer mehr |
| Spiegelklinge | ein perfekter Block wirft Geschosse mit doppelter Wucht auf die Gegner zurück – auch Malakars Arkankugeln |
| Erdstoß | ein Tritt, der trifft, lässt alle Gegner im Umkreis von 90 px 0,6 s taumeln |
| Unbeugsam | einmal: ein tödlicher Treffer lässt dich mit 30 % Leben zurück; lädt sich mit New Game+ neu auf |
| Schlächterrausch | jede Combo-Stufe (alle 5 Treffer) gibt Hieb und Tritt +5 % Schaden, höchstens +30 % |
| Henkersstreich | Gegner unter 15 % Leben sterben durch jeden Treffer (nicht gegen Bosse) |
| Glutkrater | der Sturzangriff hinterlässt 3 s lang brennenden Boden (8 Schaden pro Sekunde an Gegnern darin, nicht an Bossen) |

Dazu hat jeder Barbar drei eigene **Barbaren-Segen** – selten, einmal pro Lauf und nur für ihn. Nach jedem Boss ist einer davon unter den drei Karten, solange noch einer übrig ist; die Karte trägt Namen, Waffensymbol und Farbe des Barbaren. Auch die Verbotene Reliquie zeigt sie.

| Barbar | Segen | Wirkung |
|---|---|---|
| Korvan | Fechtmeister | nach einer treffenden Riposte ist der nächste Hieb sofort ein Ausfallstich |
| Korvan | Durchstoß | der Ausfallstich lässt bluten (2 s) und taumeln |
| Korvan | Sturmschritt | jeder Treffer des Klingensturms macht die Sturzklinge 0,5 s früher bereit |
| Grakhul | Nachbeben | der Endschlag der Schlachtmühle schickt die Schockwelle des Erdrisses aus; wen der Endschlag traf, den trifft sie nicht noch einmal |
| Grakhul | Unaufhaltsam | Eiserner Wille dämpft 50 % statt 30 % und gibt je durchgestandenem Treffer 15 Energie |
| Grakhul | Henkersaxt | Schildspalter schon beim ersten Hieb; Hiebe auf taumelnde und betäubte Gegner ×1,5 (nicht gegen Bosse) |
| Vesh’kar | Seuchenfluch | ein Fluchbruch setzt je ein Mal auf alle Gegner in 120 px; ein so ausgelöster Bruch springt nicht weiter |
| Vesh’kar | Blutmahl | jeder Fluchbruch heilt 3 Leben, auch am Boss |
| Vesh’kar | Bannmeister | der Bannkreis liegt 6 s statt 3 s und setzt alle 1,5 s ein Mal auf alle darin |
| Rhazka | Tiefe Wunden | Blutung stapelt bis dreifach (bis 9 Schaden pro Sekunde), auch am Boss |
| Rhazka | Blutwitterung | stirbt ein blutender Gegner, springt die Blutung auf alle in 100 px über, +5 Energie |
| Rhazka | Hetzjagd | tötet der Raubvogelsturz den Aufgespießten, ist er sofort wieder bereit; Raserei bis +30 % |

**Bund-Segen** gehen aus zwei Segen hervor, die du schon trägst: Erst wenn du beide mindestens einmal genommen hast, mischen sie sich unter die seltenen Karten nach einem Boss. Sie gelten für alle Barbaren, jeder einmal pro Lauf; die Karte trägt „BUND“ und nennt die beiden Segen.

| Bund-Segen | Bund aus | Wirkung |
|---|---|---|
| Eherner Konter | Wachsamkeit + Bollwerk | ein perfekter Block lässt alle Gegner in 90 px taumeln |
| Blutrausch | Blutdurst + Zorn | ab Combo ×2,0 heilt jede Tötung 1,5-fach und gibt 5 Energie |
| Schattentritt | Eisenstiefel + Schlangenrolle | der erste Tritt binnen 1 s nach einer Rolle trifft doppelt und lässt lange taumeln |
| Donnerkeil | Erdgrollen + Zorn | der Sturzangriff gibt je getroffenem Gegner 8 Energie |
| Zweiter Atem | Eisenhaut + Wundbrand | fällt das Leben unter 30 %, heilst du einmal je Welle (und je Boss) 15 % |

Ist alles ausgeschöpft, bleibt das **Blutopfer**: 30 % Leben und 500 Punkte.

### Bluteid

Nach den Wellen ohne Segenswahl (1, 3, 7, 9, 11, 13, 17, 19, 21, 23) geht es meist gleich in die nächste Welle. Selten öffnet sich dort die Tafel des **Bluteids**: höchstens einmal je Reich, im Schnitt etwa dreimal je Durchgang, und manches Reich bleibt ganz ohne. Oben steht das **Vorzeichen** der nächsten Welle: welche Gegner kommen, welche davon neu sind und ob danach der Herr des Reichs wartet (Ereignisse bleiben eine Überraschung). Darunter liegen zwei zufällige Eide und „Weiterziehen“: **←/→** wählt, **1–3** nimmt direkt, **Enter** oder die Hieb-Taste bestätigt. Die Tafel wartet, bis du gewählt hast. Ein Eid erschwert nur die nächste Welle; hältst du durch, zahlt sie mehr Gold (auf jede Münze) und Punkte. Schatten und Tribunal schenken ihre Zusatzwahl weiterhin, sie kommt dann vor der Tafel. Ein Duell bricht nie über eine beschworene Welle herein.

| Eid | Erschwernis der nächsten Welle | Lohn |
|---|---|---|
| Eid der Klingen | Gegner +40 % Schaden | +100 % Gold, 1.500 Punkte |
| Eid der Horde | +50 % Gegner | +75 % Gold, 1.500 Punkte |
| Eid des Eisens | Gegner +50 % Leben | +90 % Gold, 1.500 Punkte |
| Eid der Fürsten | zwei Champions mehr | +75 % Gold, 2.000 Punkte |
| Eid des Durstes | keine Heilung in und nach der Welle, nur Heiltränke wirken | +100 % Gold, 1.500 Punkte |
| Eid der Hast | Gegner +25 % Tempo, ein Angreifer mehr zugleich | +90 % Gold, 1.500 Punkte |

## Gold & Händler

Jeder erschlagene Gegner lässt Gold fallen – Schwergewichte mehr als Springer, Champions das Vierfache (ab Hart, wo es mehr von ihnen gibt, das 2,5-Fache), und mit jeder Welle etwas mehr. Münzen in deiner Nähe fliegen dir von selbst zu; was am Ende einer Welle noch liegt, sammelt sich ebenfalls bei dir. Liegengelassene Münzen verglühen erst nach einiger Zeit.

Nach jedem Boss der ersten vier Abschnitte tritt nach der Segenswahl ein **Wanderhändler** aus einem Portal, in New Game+ auch schon vor der ersten Welle. Geh zu ihm und drücke **Enter** (oder **E**), um zu handeln – oder klick ihn einfach an: Der Barbar läuft von selbst hin (jede eigene Bewegung bricht das ab). Im Laden wechselt **←/→** (oder ein Klick) den Reiter, **↑/↓** (oder das Mausrad, **1–9**) wählt – längere Reiter scrollen –, **Enter**, die Hieb-Taste oder ein Klick kauft; **Esc**, ein Rechtsklick oder „Zurück in die Arena“ führt zurück – der Händler wartet. Zugleich öffnen sich auf der anderen Seite die **Tore** der Portalwahl (siehe „Abschnitte & Gegner“), in denen schon die Kulisse des nächsten Reichs zu sehen ist. Wenn du fertig bist, stell dich in eines hinein und drücke **Enter** (oder **E**) oder klick es an: Du schreitest hindurch, und die nächste Welle beginnt. Unter dem Mauszeiger leuchten Händler und Tore auf. Gold und Waren gelten wie die Segen für den ganzen Lauf, auch in New Game+ – Waren mit Stufen erhalten ab Albtraum eine weitere (teurere) Stufe, im Endlosen Abstieg je zwei Kreise eine (höchstens drei). Alles auf einmal kann sich niemand leisten: Wähle.

**Preise:** Die Tabellen nennen Grundpreise. Der Händler verlangt davon das 1,5-Fache (Heiltrank und Knochenwürfel das 1,25-Fache; Reliquien und Fluchbrecher wie angegeben), auf Hart noch ×1,2, auf Albtraum ×1,4 und im Abstieg ab Kreis IV je Kreis 0,1 mehr. Gegner zahlen auf Hart ×1,25 und auf Albtraum ×1,5 Gold (Champions ×2,5).

**Die Auslage:** Der Händler hat weit mehr im Wagen, als er zeigt. Bei jedem Besuch legt er je Reiter nur eine Auswahl aus: Vorräte 6 Plätze, Rüstzeug 5, Arkana 5, Höllenwaren 5. Heiltrank, Knochenwürfel und Blutreliquie (einmal je Besuch; in Albtraum auch die Verbotene Reliquie) liegen immer aus, der Rest wird gezogen. Waren, die du schon trägst und noch steigern kannst, kommen doppelt so oft. Was beim letzten Besuch auslag, kommt seltener. Ausverkauftes, Waren anderer Barbaren und Waren anderer Stufen fehlen. Einmal je Besuch legt **R** (Controller **RB**, oder ein Klick auf die Zeile unten rechts) gegen einen **Knochenwürfel** neu aus. Die Krähenkarte erweitert jeden Reiter um einen Platz. Runenstein und „Speichern & Beenden“ merken sich die Auslage.

**Vorräte** – Verbrauchsgüter; alle ab der Kriegsbemalung wirken bis zum nächsten Händler und verlöschen, sobald er erscheint.

| Ware | Wirkung | Preis |
|---|---|---|
| Heiltrank | heilt 40 % Leben auf Tastendruck (**Q**), höchstens 3 im Gepäck (mit Trankgürtel mehr) | 40 |
| Phönixfeder | rettet einmal vor dem Tod (50 % Leben), danach neu kaufbar | 300, jedes Mal teurer |
| Knochenwürfel | bei der Segenswahl mit **R** neue Karten ziehen – oder einmal je Händler eine neue Auslage und ein anderes Tor-Paar; höchstens 3 | 50 |
| Kriegsbemalung | +15 % Schaden mit allen Angriffen (nicht auf Blutung und Glut) | 110 |
| Kriegshorn | jede Welle und jeder Boss beginnt mit voller Energie | 100 |
| Bannsiegel | Gift, Brand, Netze, Kälte, Frost und Fäulnis prallen ab | 75 |
| Steinhautsalbe | −15 % erlittener Schaden | 110 |
| Krähenmünze | +30 % Gold | 90 |
| Blutrauschtrunk | jede Tötung heilt 2 Leben (Abzug je Stufe wie beim Blutdurst) | 100 |
| Wetzstein | +20 % Schaden gegen Champions und Bosse | 95 |
| Knochenamulett | wehrt in jeder Welle und jedem Bosskampf den ersten vollen Treffer ab | 120 |
| Wutelixier | +40 % Energie | 80 |
| Eiserne Ration | Ausdauer kehrt 30 % schneller zurück | 70 |
| Schattenöl | die Ausweichrolle schützt 0,1 s länger | 90 |

**Rüstzeug** – Ausrüstung mit Stufen (meist 5).

| Ware | Wirkung je Stufe | Preis |
|---|---|---|
| Geschmiedete Klinge | Hieb und Tritt +12 % Schaden | 75 / 140 / 225 / 330 / 460 |
| Kettenpanzer | −10 % erlittener Schaden (Stufen multiplizieren sich) | 90 / 165 / 260 / 380 / 520 |
| Bärenherz | +20 Lebensmaximum | 75 / 140 / 215 / 310 / 430 |
| Trollblut | nach 3 s ohne Treffer +0,4 Leben pro Sekunde | 75 / 150 / 240 / 350 / 480 |
| Wolfsläufe | +6 % Lauftempo, Rolle −10 % Ausdauer | 65 / 120 / 190 / 280 / 390 |
| Eisenarmschienen | Block −15 % Ausdauer, −20 % Restschaden | 70 / 125 / 200 / 295 / 410 |
| Salamanderhaut | Gift, Brand und Fäulnis −25 % Schaden; Netze, Kälte, Frost und Fäulnis halten 25 % kürzer | 55 / 105 / 165 / 240 / 335 |
| Eisensporen | Tritt +15 % Schaden, +20 % Rückstoß | 65 / 120 / 190 / 280 / 390 |
| Eisenlunge | Ausdauer kehrt 15 % schneller zurück | 60 / 115 / 180 / 265 / 370 |
| Vampirzahn | jede Tötung heilt 1 Leben (Abzug je Stufe wie beim Blutdurst) | 80 / 150 / 235 / 345 / 480 |
| Wolfspelzmantel | Geschosse −12 % Schaden (Stufen multiplizieren sich) | 70 / 130 / 205 / 300 / 420 |
| Trophäengürtel | +10 % Schaden gegen Champions (auch gegen den Schattenbarbaren) | 80 / 150 / 235 / 345 / 480 |
| Schildbuckel | jeder Block stößt den Angreifer zurück, nach dem perfekten Block taumelt er 0,3 s länger (3 Stufen) | 85 / 160 / 250 |
| Kriegerzopf | 20 % mehr der Kombo überstehen einen vollen Treffer, zusammen mit Blutrhythmus höchstens 80 % (3 Stufen) | 90 / 170 / 270 |

**Arkana** – Reliquien und Verbesserungen für Trank, Wirbel, Block und Sturzangriff.

| Ware | Wirkung | Preis |
|---|---|---|
| Blutreliquie | sofort ein zusätzlicher Blutsegen, einmal je Besuch | 200, jedes Mal +125 |
| Trankgürtel | +1 Trankplatz, gefüllt (3 Stufen) | 110 / 200 / 320 |
| Alchemistenkessel | Tränke heilen zusätzlich 10 % des Lebensmaximums (5 Stufen) | 90 / 150 / 225 / 330 / 460 |
| Sturmrune | +15 % Energie, Wirbel +20 % Schaden – bei Vesh’kar stattdessen Seelensog +10 % Reichweite (5 Stufen) | 100 / 175 / 265 / 380 / 520 |
| Bebenstein | Sturzangriff −1 s Abklingzeit und +25 % Schaden; ist die Abklingzeit bei 2 s angekommen, gibt jede weitere Stufe +50 % Schaden (5 Stufen) | 100 / 175 / 265 / 380 / 520 |
| Rabenschwinge | +10 % Sprungkraft (rund 21 % mehr Höhe), Sturzangriff +10 % Reichweite (4 Stufen) | 75 / 140 / 215 / 310 |
| Geierkralle | +10 % Gold, Münzen fliegen aus 33 % größerer Entfernung zu (5 Stufen) | 90 / 150 / 225 / 330 / 460 |
| Wirbelkette | Wirbel +8 % Reichweite – Rhazkas Reißwirbel bohrt sich stattdessen 8 % weiter (5 Stufen) | 85 / 155 / 240 / 350 / 480 |
| Duellantenring | Zeitfenster für den perfekten Block +30 ms (3 Stufen) | 90 / 170 / 270 |
| Feldscherbeutel | nach jeder Welle und jedem Boss zusätzlich 5 % des Lebensmaximums geheilt (5 Stufen) | 70 / 130 / 205 / 300 / 420 |
| Krähenkarte | jeder Reiter legt einen Platz mehr aus, sofort (2 Stufen) | 150 / 300 |
| Feilschmünze | alle Preise −5 % (3 Stufen) | 120 / 220 / 340 |
| Ahnenschädel | in jeder Segenswahl ist der erste Wurf neuer Karten umsonst | 320 |
| Schlachtgesang | jede Welle und jeder Boss beginnt mit +15 Energie (3 Stufen) | 80 / 150 / 235 |

**Barbarenwaren** – liegen im Reiter Arkana, aber nur für den gewählten Barbaren aus.

| Ware | Barbar | Wirkung je Stufe | Preis |
|---|---|---|---|
| Fechterhandschuh | Korvan | Riposte +25 % Schaden (3 Stufen) | 90 / 170 / 265 |
| Sturmriemen | Korvan | Klingensturm +1 Treffer (2 Stufen) | 120 / 230 |
| Spaltkeil | Grakhul | Endschlag der Schlachtmühle +25 % Schaden (3 Stufen) | 90 / 170 / 265 |
| Eisenwille-Gurt | Grakhul | Eiserner Wille dämpft volle Treffer um weitere 10 Prozentpunkte (mindestens 25 % kommen durch; 3 Stufen) | 85 / 160 / 250 |
| Hexenknochen | Vesh’kar | Fluchbruch +25 % Schaden (3 Stufen) | 90 / 170 / 265 |
| Ernte-Phiole | Vesh’kar | jeder Fluchbruch heilt 2 Leben (3 Stufen) | 80 / 150 / 235 |
| Aderlasser | Rhazka | Blutung +25 % Schaden (3 Stufen) | 90 / 170 / 265 |
| Witterungskraut | Rhazka | jede Stufe der Raserei +1 Prozentpunkt Tempo (3 Stufen) | 85 / 160 / 250 |

**Höllenwaren** – nur in New Game+; die Auslage zeigt nur Waren der erreichten Stufe. Die Höllenwaren aus NG+1 kosten in NG+2 25 % mehr.

| Ware | ab | Wirkung | Preis |
|---|---|---|---|
| Höllenstahl | NG+1 | +12 % Schaden für Hieb, Tritt, Wirbel und Sturzangriff (3 Stufen) | 375 / 560 / 800 |
| Dornenpanzer | NG+1 | 40 % des erlittenen Nahkampfschadens trifft den Angreifer, auch durch den Block; Bosse sind gefeit (3 Stufen) | 325 / 500 / 720 |
| Seelenkäfig | NG+1 | jeder erschlagene Champion füllt einen Heiltrank, solange ein Platz frei ist | 440 |
| Ewige Glut | NG+1 | je Stufe eine weitere Phönixfeder tragbar (2 Stufen) | 375 / 600 |
| Henkersmal | NG+1 | +5 Prozentpunkte Hinrichtungsschwelle je Stufe: Feinde darunter fallen durch jeden Treffer, zusätzlich zum Henkersstreich; Bosse trotzen dem Mal (3 Stufen) | 350 / 525 / 750 |
| Krone des Zorns | NG+1 | jede Combo-Stufe +2,5 % auf Hieb und Tritt (höchstens +15 % je Stufe der Krone), zusätzlich zum Schlächterrausch (2 Stufen) | 400 / 600 |
| Erdungsrune | NG+1 | Blitze der Aschenacht −50 % Schaden; liegt nur in Hart aus | 360 |
| Aschenurne | NG+1 | Gefallene steigen 35 % seltener als Aschegänger auf; liegt nur in Hart aus (2 Stufen) | 300 / 450 |
| Wucherbrief | NG+1 | sofort 200 Gold × Goldfaktor der Stufe (Hart 250, Albtraum 300); beim nächsten Händler fordert er 30 % mehr zurück, was fehlt, kostet 1 Lebensmaximum je 10 Gold (nie unter 40); einmal je Besuch, nur ohne offene Schuld | Kredit |
| Verbotene Reliquie | NG+2 | sofort ein **seltener** Blutsegen, einmal je Händlerbesuch | 800, jedes Mal +400 |
| Blutpakt | NG+2 | +25 % auf allen Schaden, dafür −20 % Lebensmaximum | 500 |
| Schwur des Unbeugsamen | NG+2 | einmal je Abschnitt statt des Todes mit 30 % Leben aufstehen; lädt sich bei jedem Händler neu | 900 |
| Fluchbrecher | NG+2 | löst einen zufälligen Fluch, der verdorbene Segen bleibt; liegt nur aus, solange ein Fluch auf dir liegt; einmal je Besuch | 500, jedes Mal +250 |
| Traumfänger | NG+2 | Pulshiebe +25 Prozentpunkte Schaden, gegen Bosse die Hälfte (2 Stufen) | 450 / 650 |

Gold, Tränke, Feder, Würfel und die wirkenden Vorräte zeigt das HUD unter der Ausdauerleiste, die gekaufte Ausrüstung der Status-Bildschirm (Pause → Status). Zum Testen startet `index.html?wave=5&gold=500` mit Startgold (zählt nicht für Rekorde), `?ng=1` in New Game+. Im Entwicklermodus (`?dev=1`, Reiter Vorräte) zeigt „Händler: volles Sortiment“ den ganzen Pool, „Händler: neue Auslage“ würfelt neu.

## Ruhmeshalle (Bestenliste)

Wer es unter die besten 10 schafft, trägt am Ende seinen Namen ein (bis 12 Zeichen, **Enter** bestätigt, **Esc** verzichtet). Ein kleines Schwert-, Axt-, Stab- oder Klauen-Symbol vor dem Namen zeigt, mit welchem Barbaren der Rekord errungen wurde, die Spalte „Pfad“ mit drei Farbtupfern in den Farben der Reiche den Weg durch die drei mittleren Reiche des letzten Durchgangs (zeigt der Mauszeiger auf einen Eintrag, stehen die Namen unter der Liste), eine Krone in der Spalte „Siege“ jeden vollendeten Durchlauf (zerbrochen nach dem Zerschlagen des Throns). Ein Lauf steht nur einmal in der Liste: Spielt man nach dem Abspann in New Game+ weiter, wird sein Eintrag später mit der höheren Punktzahl aktualisiert. Die Liste wird im Browser gespeichert (`localStorage`). In der Ruhmeshalle exportiert **E** sie als `.json`-Datei, **I** importiert eine solche Datei und führt sie mit der vorhandenen Liste zusammen – etwa um die Bestenliste auf einen anderen Rechner mitzunehmen. Die Datei enthält auch die [Statistik](#menüs); beim Import gilt je Wert der höhere Stand (nichts wird doppelt gezählt, auch wenn dieselbe Datei zweimal eingelesen wird). Ältere Dateien ohne Statistik oder ohne Pfad (Dateiformat vor `version: 3`) lassen sich weiter importieren. Seit `version: 5` trägt die Datei auch die [Ruhmestaten](#ruhmestaten); ein Eintrag behält den Beinamen, den du bei diesem Lauf getragen hast, er steht klein unter dem Namen.

Seit v0.9.0 hat die Ruhmeshalle zwei Tafeln: **Blutarena** und **Abgrund** ([Endloser Abstieg](#endloser-abstieg)), umzuschalten mit **←/→**, Tab, LB/RB oder Klick auf die Reiter; nach einem Lauf öffnet sich die passende. Die Abgrund-Tafel zeigt statt Pfad und Siegen den tiefsten Kreis sowie Flüche und Zehnte, Einträge ab Kreis V tragen einen glimmenden Rahmen. Die Exportdatei (`version: 6`) trägt beide Tafeln; ältere Dateien landen in der Blutarena.

## Sprites austauschen

Alle Figuren liegen als PNG-Bögen in `assets/sprites/` und lassen sich mit jedem Grafikprogramm (Aseprite, GIMP, Photoshop …) bearbeiten oder ersetzen – einfach die Datei überschreiben und das Spiel neu laden.

**Per Doppelklick (`file://`)** lädt das Spiel die Bögen aus den Sprite-Paketen in `assets/sprites/data/`, weil der Browser Bilddateien dort nicht für WebGL freigibt. Nach einer Änderung also `node tools/sprite-pack.js` ausführen (schreibt nur geänderte Pakete neu) oder das Spiel mit `index.html?gfx=classic` bzw. mit den Grafikeffekten auf „Klassisch“ starten, dann nimmt es immer die PNG-Dateien. Fehlt ein Paket, zeigt das Spiel das Bild ohne WebGL-Schicht. Veraltete Pakete meldet die Konsole im Developer-Modus über `http` (`?dev=1`).

- **Ein Bogen pro Figur** (`player.png`, `axeman.png`, `hexer.png` und `clawer.png` für die vier Barbaren, `ghoul.png`, `werewolf.png`, `treant.png` … sowie die Schilde `shield.png`, `shieldbark.png`, `shieldshell.png`, `shieldorc.png`, `shieldhell.png`): alle Animationsbilder in einem Raster aus gleich großen Zellen, zeilenweise von links nach rechts. Alle Figuren einer Kampfrolle haben dieselben Bildnamen.
- **Bosse:** eigene Bögen mit wenigen Schlüsselposen – `idol.png` (Blutgötze: Körper, mit Rissen für Phase 2) und `idolarm.png` (sein vorderer Arm, Fußpunkt = Schulter), `queen.png` (Spinnenkönigin, Fußpunkt = Körpermitte), die Moorhydra in vier Teilen (`hydrahead.png` Neben- und Hauptkopf, Fußpunkt = Schädelmitte; `hydraneck.png` Halsringe je Größe und Richtung; `hydrastump.png` Stumpf und Knospen; `hydrabody.png` Rumpf, Fußpunkt = Wasserlinie), `vharog.png`, `baal.png` (sitzend und als Krieger), `baalthrone.png` (Thron ganz und zerstört), `baalcolossus.png` (wahre Gestalt ohne Arme), `baalfist.png` (ihr Arm je Abstand der Faust, Fußpunkt = Faustmitte) und `baalpauldron.png` (Schulterstück). Fehlt ein Boss-Bogen, zeichnet das Spiel den Boss wie bisher selbst.
- **1 Bildpixel = 1 Spielpixel.** Alle Figuren schauen nach **rechts**; nach links spiegelt das Spiel selbst.
- **Fußpunkt:** In jeder Zelle steht die Figur an derselben Stelle auf dem Boden. Zellgröße (`cell`), Fußpunkt (`foot`), Bilder pro Zeile (`cols`) und die Reihenfolge der Bilder (`frames`) stehen in `assets/sprites/manifest.js`.
- **Vorlagen:** `assets/sprites/guides/*-guide.png` zeigen jeden Bogen vergrößert mit Bildnamen, Bodenlinie und rot markiertem Fußpunkt.
- **Farbvarianten** sind eigene Bögen im selben Raster: `player-glow.png`, `axeman-glow.png`, `hexer-glow.png` und `clawer-glow.png` (glühende Klinge, Axt, lodernder Blutkristall bzw. eisblaue Klauen bei voller Energie), `*-marked.png` und `*-marked-glow.png` (Palette „Gezeichnet“ der vier Barbaren, Meisterschaft), `*-bone.png`, `*-bone-glow.png`, `*-gold.png` und `*-gold-glow.png` (Paletten Knochenweiß und Blutgold, Ruhmestaten), `*-abyss.png` und `*-abyss-glow.png` (Palette Abgrund, Endloser Abstieg), `*-elite.png` (Champions), `*-rage.png` und `*-elite-rage.png` (unblockbarer Hieb der Schwergewichte). Sie sind optional – fehlt eine, nimmt das Spiel den normalen Bogen.
- **Neu erzeugen:** `tools/sprite-export.html` im Browser öffnen; die Seite erzeugt alle Bögen, Vorlagen und `manifest.js` aus dem Generator (`tools/sprite-generator.js`) und bietet sie zum Herunterladen an. Achtung: Das überschreibt eigene Änderungen – vorher sichern.
- **Programm-Icon:** `assets/icon/baalbarian.ico` (Hörnerhelm mit glühenden Augen, Pixel-Art, 16–256 px) dient als Favicon und als Symbol für eine Desktop-Verknüpfung. `node tools/icon-generator.js` erzeugt es neu (samt `baalbarian-256.png` und `favicon-32.png`).

## Soundtrack

Das Spiel erzeugt seine Musik live per WebAudio – sie wächst mit jeder Welle um eine Schicht, Bosse legen je Phase eine Schicht nach und werden schneller. Zum Anhören außerhalb des Spiels lässt sich jedes Thema als Audiodatei exportieren:

- **Erzeugen:** `tools/music-export.html` im Browser öffnen; die Seite rendert alle Themen aus `js/audio.js`, spielt sie zur Vorschau ab und bietet sie einzeln, alle nacheinander oder als **ZIP** zum Herunterladen an (mit Fortschrittsbalken, jederzeit abbrechbar). Die Tabelle lässt sich per Klick auf den Spaltenkopf nach Thema, Datei, Größe oder Tempo sortieren; die **Suche** filtert nach Thema (deutsch/englisch), Dateiname oder BPM – „Alle herunterladen“ und ZIP nehmen dann nur die gefundenen Themen. Die Spalte „Größe“ schätzt vorab (≈) und zeigt nach dem Rendern die genaue Größe. Je Thema erstellt **Rendern** die Datei zunächst nur im Browser, danach speichert **Herunterladen** sie; **▶** rendert bei Bedarf und spielt ab (Schleifen nahtlos wiederholt, Regler **Vorschau-Lautstärke** bis 400 %); die **Zeitleiste** zeigt die Position, Ziehen oder Tippen springt, ■ hält an und ▶ spielt an derselben Stelle weiter. Die Vorschau läuft über WebAudio statt über Audio-Player und reagiert daher nicht auf Medientasten oder auf Kopfhörer, die abgesetzt und wieder aufgesetzt werden.
- **Format:** standardmäßig **OGG (Opus, mono, 48 kHz, 96 kbit/s)**, je Thema etwa 0,5–0,7 MB; der Browser kodiert selbst (WebCodecs, z. B. Chrome, Edge, Firefox). Wahlweise **MP3** (mono, 44,1 kHz, 128 kbit/s, etwa 0,7–0,8 MB je Thema; kodiert mit [lamejs](https://github.com/zhuker/lamejs), LGPL-3.0, unverändert in `tools/vendor/` – nur das Werkzeug lädt es, nicht das Spiel; ein LAME-Info-Rahmen macht die Schleife lückenlos) oder **WAV** (16 Bit, mono, 44,1 kHz, etwa 4–5 MB je Thema). Browser ohne Opus-Encoder exportieren statt OGG automatisch WAV.
- **Reiche:** `ruins`, `forest`, `swamp`, `cave`, `graveyard`, `blight`, `shore`, `field`, `pass`, `desert`, `lair`, `spire`, `hell` – in voller Besetzung (alle fünf Schichten).
- **Bosse:** `boss-ruins` … `boss-hell` (alle 13) – in der letzten Phase.
- **Abspann:** `credits-normal`, `credits-throne`, `credits-shatter` – je Ende eine Fassung.
- **Schnitt:** als **nahtlose Schleife** (Standard; ganze Durchläufe des Themas, ca. 45–55 s) – die Datei beginnt mitten im Klang, darum kann es beim allerersten Start knacken, beim Wiederholen nicht. Oder **zum Anhören**: 10 ms Einblenden, 3 s Ausblenden am Ende – ohne Knacken, aber nicht mehr nahtlos. Beide auf −1 dBFS normalisiert.
- **Nur ein Export:** Das Spiel liest diese Dateien nicht. Sie gehören nicht ins Repository – der Ordner `assets/music/` steht in der `.gitignore` und eignet sich als Ablage.

**Soundeffekte:** Auch alle Effekte (Hiebe, Treffer, Kampfschreie, Gegner, Bosse, Ereignisse, Menüklänge …) lassen sich exportieren – mit `tools/sfx-export.html`, aufgebaut wie der Musik-Export (OGG, MP3 oder WAV; Suche, Sortieren, Vorschau, einzeln, alle oder als ZIP, abbrechbar). Effekte mit Varianten stehen einzeln da, z. B. die Kampfschreie je Barbar, die Geschossarten oder die Stufen der Raserei – zusammen 189 Dateien. Wählbar ist der **Pegel wie im Spiel** (Effekte behalten ihre Lautstärke zueinander) oder **normalisiert** (jeder Effekt mit Spitze bei −1 dBFS). Viele Effekte sind leicht zufällig; der Export hält eine Variante fest. Stille am Ende wird abgeschnitten. Ablage z. B. in `assets/sfx/` (ebenfalls in der `.gitignore`). Zum Anhören gibt es einen Regler **Vorschau-Lautstärke** (bis 400 %, nur für die Vorschau, nicht für die Dateien) und eine Pegelanzeige je Effekt. Beide Export-Seiten lassen sich oben rechts zwischen **DE** und **EN** umschalten (gespeichert, Standard ist Deutsch); die Namen in den Tabellen stehen immer in beiden Sprachen, die gewählte oben. Auf dem Smartphone werden die Zeilen zu Karten, die Spaltenköpfe zu Sortierknöpfen. Effekte, die in `js/audio.js` neu hinzukommen, erscheinen automatisch unter „Sonstige“, bis sie in der Liste der Seite einen Namen bekommen.

## Lizenz

Copyright © 2026 Philipp Kluck – **alle Rechte vorbehalten**. Spielen ist erlaubt, ebenso das Ansehen des Quellcodes; Kopieren, Verändern, Weitergeben oder Verwenden von Code, Grafik, Musik und Texten in anderen Projekten nur mit schriftlicher Erlaubnis. Einzelheiten in [`LICENSE`](LICENSE). Ausgenommen ist [lamejs](https://github.com/zhuker/lamejs) in `tools/vendor/` (LGPL-3.0).

## Versionsverlauf

Die Versionen sind nachträglich viermal auf diese Zählung umgestellt worden; die Commit-Nachrichten im Git-Verlauf nennen noch die alten Nummern. Commits bis „Doppelsprung und Erdspalter (v1.6)“ tragen die erste Zählung (v0.5–v1.6). Die Commits danach bis „Vharog: Zorn bei Treffern in den Rücken (v1.4)“ tragen eine Zwischenzählung, die so aufgeht: v0.6 → v0.5.0, v0.7 und v0.8 → v0.5.1, v0.9 und v1.0 → v0.5.2, v1.1 bis v1.3 → v0.5.3, v1.4 → v0.5.4. Die Commits danach bis „Zerbrochene Reiche: Abgleich mit dem Konzept“ liegen eine Nebenversion zu hoch: v0.4 → v0.4.0, v0.5 → v0.4.1, v0.6.x → v0.5.x, v0.7.x → v0.6.x, v0.8.0 und v0.8.1 → v0.7.0 und v0.7.1, v0.9.0 bis v0.9.7 → v0.7.2 bis v0.7.9. Zuletzt die Blutadel-Pakete: Die Commits von „Champions erwachen: aktive Affix-Fähigkeiten (v0.9.4)“ bis „Ruhmestaten des Blutadels: Blutgold ab 46 Taten (v0.9.13)“ tragen v0.9.4–v0.9.13; zusammen sind sie v0.9.4.

### v0.10.35 – Der Wanderhändler, neu geformt

Der Händler und sein Laden sind neu gemalt. Waren, Preise, Auslage, Tasten und Texte sind unverändert.

- **Gestalt** (`haendler` in `tools/sprite-generator.js`, Bogen `merchant`): als räumliche Form berechnet wie die Bosse. Ein gebeugter Alter in geflickter Kutte mit Schulterfell, Geldkatze und Schlüsselring; unter der Kapuze sieht man goldene Augen, eine lange Nase und den Bart. Er atmet, blinzelt, zählt ab und zu Münzen und weist auf seine Waren, wenn du vor ihm stehst.
- **Karren** (`merchantcart`): gestreifte Plane mit Münzen am Rand, darunter Schädel, Klingen, Säcke, Tränke und eine Truhe voll Gold. Er bleibt stehen, wenn sich der Händler umdreht. Auch ein Klick auf den Karren führt zum Händler.
- **Laterne** (`merchantlamp`): hängt am Haken des Stabs und pendelt, ihr Licht geht mit.
- **Laden** (`js/shopart.js`, Bögen `merchantstall`, `merchantbust`, `merchantglim`): Der Händler sitzt groß hinter der Theke. Nach einem Kauf hebt er eine Münze und die Augen blitzen auf, fehlt dir das Gold, blickt er streng. Die Warenliste steht auf dunklen Bohlen mit Eisenrahmen, bei den Höllenwaren in Violett.
- **Stufen:** eigene Farben für die Aschenacht (`ashen`) und Baals Traum (`dream`).

### v0.10.34 – Bilder und Klang mit langem Atem

Jedes Storybild steht jetzt drei Takte lang (rund 13 s statt 4 bis 7 s): der Vorspann etwa 64 s, jedes Ende knapp 39 s, „Die Aschenacht“ und „Baals Traum“ je etwa 64 s. Texte, Schreibtempo und Tasten sind unverändert.

- **Im Takt:** Geblättert wird auf dem Taktanfang (`storyLen` in `js/game.js`, `STORY_BPM` und `STORY_BARS` in `js/config.js`), und die neue Musikschicht setzt genau dort ein. Wer von Hand blättert, ist mit dem nächsten Bild wieder im Takt. Den Text mit **Enter** fertig schreiben zu lassen, verkürzt das Bild nicht mehr.
- **Musik der Enden** (`story.normal`, `story.throne`, `story.shatter` in `js/audio.js`): drei eigene Stücke, die mit jeder Seite anschwellen – a-Moll mit Grabchor, Streichern und Nebelhörnern, C-Dur mit Pauken und Blech, D-Dur mit Glocken, Flöte und Chor. Das Abspann-Thema folgt danach im Abspann.
- **Bilder:** Kamerafahrten, Aufstieg, Riss im Gewölbe und Sonnenaufgang laufen über die ganze Standzeit, im dritten Takt regt sich in vielen Bildern noch etwas. Das Herz schlägt ruhiger an und wird bis zum Schluss schneller.
- Die drei Stücke stehen auch im Musik-Export (`tools/music-export.html`).

### v0.10.33 – Das Tor des Gemäuers

Das Hauptmenü hat ein neues Titelbild in der Machart der neuen Reiche (`js/titleart.js`). Es liegt auch hinter allen Menüs, die von dort aufgehen. Lage der Kacheln, Tasten und Texte sind unverändert.

- **Das Tor:** Zwei gefesselte Steinriesen (`titan`) tragen den Sturz, als Schlussstein blickt Baals steinernes Haupt herab (dieselbe Form wie im Vorspann) und blinzelt. Dahinter stehen die Türme des Gemäuers vor dem Blutmond.
- **Der Schlund:** Hinter dem Menü führen gestaffelte Bögen in die Tiefe, unten pocht Glut.
- **Die Stufen:** Feuerschalen, Kerzen, Gebein und Glutadern, dazwischen die vier Barbaren.
- **Das Logo** hat eigene Buchstaben statt der Pixelschrift (`js/logo.js`): Klingen mit Mittelgrat und Dornen in einer eisernen Fassung, ein großes B und N mit Schwüngen unter dem Wort. Die Füße sind in Blut getaucht, es tropft herab, Risse glühen, und ab und zu wandert ein Glanz darüber. Es sitzt mit der kleiner gewordenen Versions-Plakette auf dem Sturz.
- **Der Ladebildschirm** trägt denselben Schriftzug: erst kaltes Eisen, das dann mit der Klinge durchglüht.
- **Ruhiges Bild:** Das Titelbild folgt nicht mehr der Maus und pendelt nicht mehr von selbst.
- **Die Kacheln** sind in genietetes Eisen auf dunklem Stein gefasst (`frame`): die gewählte glüht, gesperrte liegen in Ketten.

### v0.10.32 – Baals Traum, neu gemalt

Auch das Storybild vor dem Albtraum hat jetzt fünf eigene Bilder, eines je Zeile (`SCENES.dream` in `js/storyart.js`), in Violett und Blut. Der Schein pocht im selben Herzschlag wie später die Welt. Texte, Tempo und Tasten sind unverändert.

- **Zweimal erschlagen:** Vor dem Stumpf des Throns liegen zwei Häupter Baals, das ältere grau, das jüngere noch warm. Der Barbar sinkt nieder, die Kerzen verlöschen, und unter den Lidern des jüngeren zuckt es.
- **Baal träumt:** Sein schlafendes Haupt liegt wie ein Gebirge im Wolkenmeer (`ridge`); aus seinem Atem wächst der rote Mond.
- **Die Reiche treiben:** Die Welt zerbricht in dreizehn Inseln, jede mit dem Wahrzeichen ihres Reichs (`ISLES`).
- **Der Schatten:** Im stillen Wasser folgt das Spiegelbild dem Barbaren nicht mehr. Es öffnet die Augen und steigt heraus, in der Gestalt des gewählten Barbaren.
- **Erwache:** Der Mond schlägt das Lid auf, dahinter blickt Baals Auge. Über der Scholle des Barbaren hängt eine Stadt kopfüber, an der Decke zieht die Horde, und die Glut fällt nach oben.
- Die alte gemeinsame Bühne für beide Storybilder ist aus `js/render.js` entfernt.

### v0.10.31 – Die Aschenacht, neu gemalt

Das Storybild vor Hart zeigte bisher für alle fünf Zeilen dieselbe Höllenkulisse mit einem Farbfilter. Jetzt hat jede Zeile ein eigenes Bild wie Vorspann und Enden (`SCENES.ash` in `js/storyart.js`): Alles ist grau, nur die Glut hat Farbe. Texte, Tempo und Tasten sind unverändert.

- **Der Thron in Trümmern:** ein aufgerissenes Kirchenschiff, darin der Stumpf des Throns in Aschewehen. Zum Donner fährt ein Blitz durch den Spalt.
- **Die Glut darunter:** Die Kamera sinkt durch Asche, Ketten und Gebein bis zu einem Glutnest, nach dem eine Riesenhand greift.
- **Funke, Atemzug, Herzschlag:** Baals versteinertes Gesicht ganz nah (`cinder`). Ein Funke fällt hinein, Asche fährt aus den Nüstern, und mit jedem Schlag glühen Risse und Lidspalten auf.
- **Baal erhebt sich:** Hörner, Haupt und Schultern brechen aus der Asche (`riser`), davor graben sich die Erschlagenen frei.
- **Was fällt, steht wieder auf:** Dein Barbar steht auf dem Felssporn aus dem Vorspann unter einer fahlen Scheibe, ringsum erheben sich Aschegänger aus glimmenden Häufchen.
- Donner und Herzschlag bleiben mit dem Bild zusammen, auch wenn du den Text mit **Enter** vorzeitig fertig schreiben lässt (`STORY_BEAT` in `js/config.js`).

### v0.10.30 – Drei Enden, neu gemalt

Nach dem Vorspann haben auch die drei Enden eigene Bilder in der Machart der neuen Reiche (`js/storyart.js`), eines je Seite. Texte, Musik, Tempo und Tasten sind unverändert.

- **Baal ist gefallen:** das gestürzte Haupt des Blutgotts in der Asche; der Aufstieg durch Glut, Kristallstollen, Moor und Wurzeln bis zu den Ruinen unter dem roten Mond; das Herz zwischen den Rippen, dessen Schläge die Asche zum Glühen bringen.
- **Den Thron besteigen:** der leere Thron neben Baals Haupt; die Hörnerkrone senkt sich auf den Barbaren, und die Horden sinken auf die Knie; der neue Blutgott mit der Waffe deines Barbaren vor dem goldenen Mond.
- **Den Thron zerschlagen:** Der Thron zerbirst unter dem Hieb in Stücke, das Feuer verlischt, und das Gewölbe reißt auf; am Ende geht über dem Felssporn aus dem Vorspann die Sonne auf.
- Die Schicksalswahl zeigt denselben leeren Thron.
- Hieb und Herzschlag bleiben mit dem Ton zusammen, auch wenn du den Text mit **Enter** vorzeitig fertig schreiben lässt.

### v0.10.29 – Der rote Mond erwacht

Der Vorspann nach der Barbarenwahl zeigte bisher für alle fünf Zeilen dasselbe Bild, Baal auf seinem Thron. Jetzt hat jede Zeile ein eigenes Bild in der Machart der neuen Reiche (`js/storyart.js`, gezeichnet von `drawStoryScene` in `js/render.js`). Texte, Musik, Tempo und Tasten sind unverändert.

- **Der Schläfer:** Baal sitzt versteinert in der Krypta, von Ketten gehalten und von Wurzeln überwachsen, vor ihm Betende in einem Meer aus Kerzen. Unter den geschlossenen Lidern glimmt es. Haupt und Schultern sind als räumliche Form aus mehreren Stoffen berechnet (`baalForm`, `sculpt`).
- **Der rote Mond:** Blut läuft über die fahle Scheibe, Himmel und Land färben sich mit. Im Gemäuer gehen die Lichter an, Fackeln quellen aus dem Tor, und die Horde setzt sich in Marsch.
- **Die Horden:** links der Finsterwald, in der Mitte das Totenmoor, rechts die Stollen; ihre Brut zieht auf die brennenden Ruinen zu.
- **Der eine:** Der gewählte Barbar steht in seiner Gestalt vor der Mondscheibe, umringt von der Horde.
- **Der Abstieg:** Am Ende der Treppe schlägt Baal die Augen auf, dann hebt die Glut sein Haupt aus dem Dunkel.
- **Übergänge:** Beim Umblättern löst sich das alte Bild im Raster auf, in jedem Bild fährt die Kamera langsam über mehrere Ebenen. Alles wird beim Laden gebacken.

### v0.10.28 – Der Herr des Höllengemäuers, neu geformt

Baal ist in allen drei Gestalten als räumliche Form neu berechnet, wie zuvor Hrimgar und Malakar. Schaden, Zeiten und Ablauf der Phasen sind unverändert.

- **Gestalt** (`baal`, `baHaupt` in `tools/sprite-generator.js`): ein Stiergott mit geringelten Hörnern, goldener Krone, Nasenring und Hauern, in schwarzem Eisen und Gold, die gesprengten Fesseln noch an den Armen. Sein Herz hängt am Himmel in Ketten, darum klafft auf dem Thron und als Krieger hinter den Rippen ein leeres Loch.
- **Thron** (`baThron`): Basalt mit Goldkanten, Schädeln und Hörnern, im Strahlenkranz glüht Baals Siegel. Zerbricht er, bleiben zwei Splitter mit glühenden Bruchkanten stehen.
- **Krieger:** zwölf statt acht Bilder, mit vier Schritten, zwei verschiedenen Hieben und einer eigenen Haltung nach dem Schlag. Das schwarze Schwert hat eine glühende Schneide.
- **Wahre Gestalt** (`baKoloss`, `baArm`): trägt das Herz selbst in der Brust, es schlägt hinter den Rippen. Sackt sie zusammen, spreizen sich die Rippen, und das Herz liegt frei. Das Haupt ist jetzt im Bild, und die Arme sind gezeichnet und folgen der Faust. Ihre Kugeln kommen aus den Siegeln auf den Schulterstücken.
- **Trefferzonen** (`BAAL.box` in `js/bosses.js`): beim Krieger eine je Haltung, am neuen Bogen nachgemessen und breiter als bisher (108 bis 130 statt 92 Einheiten). Auch das Herz (72 statt 60) und die Faust am Boden (104 statt 88) sind etwas größer.
- **Wappen** am Lebensbalken: sein gekröntes Haupt.

### v0.10.27 – Das Herz in Ketten

Die ganze Kulisse des Höllengemäuers ist neu gemalt. Gegner, Baal, Schaden, Zeiten und die Wirkung der Lavaspalte sind unverändert.

- **Herz** (`HEART`, `heartDist`, `hellFarFx` in `js/backdrops.js`): Vor der schwarzen Sonne hängt ein gewaltiges Herz in Eisenbändern mit einem Schloss, als räumliche Form berechnet. Es schlägt etwa alle 1,3 Sekunden, im Albtraum genau im Takt des Herzschlags. Mit jedem Schlag glühen die Kranzgefäße auf, der Puls läuft die Adern hinauf ins Dunkel, und auf dem See ziehen Ringe. In Baals dritter Phase und nach seinem Fall hängen die Ketten leer.
- **Riesen und Festung** (`giantDist`, `hellFar`): Zwei gehörnte Steinriesen stehen im Blutsee und halten die Ketten straff, an den Seiten ragen gotische Türme auf.
- **Ufer** (`hellMid`, `hellMidFx`): Dämonenfratzen speien Blut, Verdammte schleppen Ketten, an Galgen hängen Käfige. Pfeiler rahmen die Enden der Arena.
- **Boden** (`hellGround`, `hellWet`): Basaltkruste mit Lavaadern und Blutlachen, in denen sich die Figuren spiegeln.
- **Feuerschalen, Lavaspalte und Vordergrund:** Dreibeine mit Schädeln (`hellLight`), aufgeworfene Kruste mit einer Lohe in voller Schadensbreite (`hellFissure`), Ketten und Haken im Vordergrund.
- **Bildstimmung** (`hell` in `js/biomes.js`): kühlerer, dünnerer Dunst, damit sich rote Gegner abheben. Auch die Storybilder und Enden zeigen die neue Kulisse.

### v0.10.26 – Der Herr des Sternenturms, neu geformt

Malakar ist als räumliche Form neu berechnet, wie zuvor Hrimgar. Schaden, Zeiten, Kugeln und Ballwechsel sind unverändert.

- **Gestalt** (`malakar` in `tools/sprite-generator.js`): ein ausgezehrter Hexenmeister mit Kapuze, Stirnreif und langem, geteiltem Bart vor einem Strahlenkranz aus Messing. Die Brust ist aufgebrochen, zwischen den gespreizten Rippen brennt ein verschluckter Stern in der Form der Pupille am Himmel; sein Licht dringt durch Risse in Hals und Gesicht. Unter der Kutte ist kein Leib mehr, nur Nachthimmel. Der Stab ist aus einem Stück und hält einen Kristallsplitter zwischen zwei Krallen. In Phase 2 färben sich Kutte und Licht purpurn.
- **Haltungen:** vier statt zwei Bilder im Schweben, neue Bilder für Zauber, Rückspiel, Sternenfall und Taumel. Beim Ausholen glüht der Kristall auf, bei den Trugbildern ebenso (`mkLicht` in `js/bossart.js`).
- **Tod:** Die leere Kutte sinkt zu Boden, die Trugbilder verwehen, und der Stern steigt aus der Brust zum Auge auf (`mkStern`).
- **Trefferzonen** (`MALA.box` in `js/bosses.js`): eine je Haltung, am neuen Bogen nachgemessen. Sie sind breiter als bisher (rund 144 statt 110 Einheiten), auch bei den Trugbildern.
- **Wappen** am Lebensbalken: sein Haupt vor dem Strahlenkranz.

### v0.10.25 – Das Auge der Leere

Die ganze Kulisse des Sternenturms ist neu gemalt. Gegner, Schaden, Zeiten und die Wirkung des Runenspiegels sind unverändert.

- **Auge** (`VOID_EYE`, `bakeEye`, `spireSkyFx` in `js/backdrops.js`): Der Himmel ist wie Glas zersprungen, durch das Loch blickt ein gewaltiges Auge. Es hat einen schwarzen Augapfel, eine glühende Iris und eine sternförmige Pupille, die sich weitet und verengt, folgt dem Barbaren träge und blinzelt etwa alle zehn Sekunden. Bei Blutmond wird die Iris rot. Scherben und Sternenstaub stürzen hinein.
- **Turm der Seher** (`SPIRE`, `spireFar`, `spireFarFx`): Vom Hauptturm steht nur noch der Stumpf mit dem Nebenturm. Darüber schweben zwei ganze Scheiben des Turms davon, die obere mit der Kuppel der Sternwarte; man schaut von unten in ihre offenen Böden. Steine und Balken ziehen im Sog hinterher. Rechts zeigt ein großes Messingfernrohr auf das Auge, darunter liegt ein Wolkenmeer.
- **Terrasse** (`spireMid`, `spireMidFx`): versteinerte Seher mit glimmenden Augen und eine Himmelskugel mit drehenden Ringen, beide gedämpft, damit sich die Kämpfer abheben. Bücherwände, Kerzen und geborstene Pfeiler rahmen die Enden der Arena, einzelne Buchseiten flattern hinauf.
- **Boden** (`spireGround`, `spireWet`): polierter Stein mit Sternkarten aus Messing, in dem sich die Kämpfer spiegeln; durch Sprünge schimmert die Leere.
- **Kristallleuchte** (`spireLightPic`, `spireLight`): Messingständer mit drei Krallen, darüber ein schwebender Splitter; mal mit Schlange, mal mit Büchern am Fuß.
- **Runenspiegel** (`runeMirror`): Steinrahmen mit Runen, schräg gesehen. Das helle Glas zeigt, zu welcher Seite er zurückwirft, nach dem ersten Hieb ist es gesprungen. Breite und Höhe der Wirkung wie bisher.
- **Vordergrund** (`spireFront`): Zahnrad, Bücher, Kristalle, Schädel und Säulentrommel, alles unter den Füßen.
- **Bosskampf:** Die Ferne tritt zurück (`bossVeil`), Himmelskugel und Seiten werden matter, damit Malakars weiße Kugeln lesbar bleiben.

### v0.10.24 – Der Herr des Frostpasses, neu geformt

Hrimgar ist neu gestaltet. Schaden, Zeiten, Reichweiten und die Regeln um den Eispanzer sind unverändert.

- **Gestalt:** als räumliche Form berechnet wie Draugmar (`tools/sprite-generator.js`). Ein gebückter Frostriese in zottigem Pelz, mit frostverbrannter Haut, Runen aus Waid, Hauern, Raureifbart, bronzenen Armreifen und eiserner Krone. In Phase 2 glimmen Runen, Augen und Eis heller.
- **Gletscherpanzer:** Kürass, Schulterstücke, Schienen, Zackengrat und Eiskrone sind ein eigenes Eisteil, durch das der Leib schimmert. Ohne Panzer gibt es eigene Bilder (`nwalk0` …) statt umgefärbter.
- **Zerspringen und Nachwachsen:** Beim Wirbel fliegen Platten und Zacken davon (`hrimgareis`). Kurz vor Ablauf der Zeit wächst das Eis sichtbar von den Füßen herauf nach.
- **Gletscherkeule:** Baumstamm mit Eisenbändern und Eisblock, darin ein erfrorener Krieger mit Hörnerhelm.
- **Trefferzone:** eine Zone je Haltung (`HRIM.box`), am neuen Bogen nachgemessen; vorher stand eine feste Box vor dem Leib. Das Warnzeichen steht über der Krone.
- **Lebensbalken:** Dort prangt jetzt sein Haupt mit der Eiskrone.

### v0.10.23 – Die Brücke der Erfrorenen

Die ganze Kulisse des Frostpasses ist neu gemalt. Hrimgar folgt in v0.10.24. Gegner, Schaden, Zeiten und die Wirkung der Eisfläche sind unverändert.

- **Hängebrücke** (`SPAN`, `passFar` in `js/backdrops.js`): Sie überspannt den ganzen Abgrund, an Tragseilen, Hängern und Balken hängen Eiszapfen. Links halten sie zwei Pfosten mit Drachenhäuptern, ein Hänger ist gerissen.
- **Die Erfrorenen** (`frozen`, `rime`): Flüchtlinge mit Bündeln, Alte am Stock, Mütter mit Kindern, ein Pferd vor dem Karren. Zwei hängen unter den Balken, andere strecken am Tor die Hand aus. Jede Figur ist ausgeleuchtet und mit Reif überzogen; in drei Laternen glimmt noch kaltes Licht.
- **Turm der Jarle:** Quadermauer mit vereistem Fallgatter, erleuchteten Fenstern und wehendem Wolfsbanner, darunter ein gefrorener Wasserfall.
- **Himmel** (`passSky`, `passSkyFx`): Nordlicht in zwei bewegten Vorhängen, dazu ein Mond mit Eishalo und zwei Nebenmonden statt der fahlen Sonne.
- **Mittelgrund** (`passMid`, `passMidFx`): Schneewehen, verschneite Tannen als Rahmen, Schädelpfähle und eine zweite Gruppe Erfrorener mit Karren und Pferd. Schnee fegt über die Wehen.
- **Boden** (`passGround`, `passWet`): verwehter Schnee mit Fährten, Schilden, Klingen und Bündeln. Dazwischen liegt blankes Eis, in dem sich die Kämpfer spiegeln; darunter drücken bleiche Gesichter und Hände dagegen.
- **Feuerkorb** (`passLightPic`, `passLight`): beschlagener, vereister Pfahl mit Eisenkorb, mal mit Hirschschädel, mal mit Rundschild. Die Flamme schlägt in Böen zur Seite.
- **Eisfläche** (`iceSheet`): klares Eis mit Sprüngen in einem Schneeloch, darüber wandert ein Glanzlicht. Breite wie bisher.
- **Vordergrund** (`passFront`): Schneewehen mit Runenstein, vereistem Karrenrad, einer Hand, Helmen und Tannenspitzen.
- **Bosskampf:** Die Ferne tritt zurück (`bossVeil`), damit sich Hrimgar von Brücke und Eis abhebt.

### v0.10.22 – Der Herr des Schlachtfelds, neu geformt

Ulgroth ist neu gestaltet. Schaden, Zeiten, Reichweiten und die Regeln um Kadaver und Scheiterhaufen sind unverändert.

- **Gestalt** (neue Datei `js/ulgroth.js`): Ein Tiefenpuffer (`sculpt`) setzt den Berg aus einzelnen Gefallenen zusammen und leuchtet ihn aus, mit Schlagschatten und dunklen Fugen. Nordmänner, Stierlegionäre und Geplünderte haben Köpfe, Helme, Arme und Beine. Das Haupt trägt die Stoßzähne einer Kriegsbestie, dahinter steht ein Kranz aus Lanzen.
- **Maul und Augen:** Das Maul öffnet sich in vier Stufen, zwei Zahnreihen stehen um die Glut. Die Augen liegen schräg unter eisernen Brauen, die kleinen blinzeln. Aus dem Leib greifen Arme.
- **Arme und Faust:** aus Leiberklumpen, jeder Finger ist ein Gefallener. In Ruhe stützen sich die Pranken auf den Horizont; im Auftritt zieht er sich daran hoch. Die Faust hat Schilde als Knöchel.
- **Phase 2:** In den Fugen zwischen den Leibern glüht es. Jeder verbrannte Kadaver hinterlässt einen verkohlten Krater.
- **Scheiterhaufen:** Holzstoß mit Schädelpfahl, brennend verkohlt und voller Glut. Er ist jetzt eine echte Lichtquelle, und die Randabdunklung des Bildes spart ihn aus; vorher ging das Ziel des Kampfs dort unter.
- **Bodenebene:** dunkler Schlamm passend zum neuen Feld, am Horizont ein Wall aus Toten.
- **Lebensbalken:** Als Wappen steht dort sein gehörntes Haupt.

### v0.10.21 – Die Schlacht endet nie

Die ganze Kulisse des Felds der Gefallenen ist neu gemalt. Gegner, Ulgroth, Schaden, Zeiten und die Wirkung des Katapults sind unverändert.

- **Kriegsbestie** (`bruteDist`, `brute` in `js/backdrops.js`): als räumliche Form berechnet, vorn in die Knie gebrochen, mit Schienenpanzer, Dornen, Rüssel und einem abgebrochenen Stoßzahn. Die nahe Flanke ist bis auf die Rippen offen, Speere und Pfeile stecken im Leib. In der Arenamitte steht ihr Haupt vor der Sonne.
- **Belagerungsturm** (`siegeTower`): Bohlenturm auf ihrem Rücken, oben zerborsten und in Flammen, mit Schilden, Funkenflug und ziehendem Rauch (`warSmoke`). Drei weitere Türme brennen am Horizont vor der belagerten Stadt.
- **Geisterheere** (`ghostClash`, `GHOST_ART`): Auf dem Kamm schlagen die Toten beider Heere aufeinander ein, fallen, lösen sich auf und stehen wieder auf. Von beiden Seiten rücken Speerträger, Reiter und Feldzeichen nach. Im Bosskampf verblassen sie.
- **Himmel** (`fieldSky`): eine riesige Sonne hinter aufgerissenen Rauchbänken statt des einheitlich rostroten Himmels.
- **Mittelgrund** (`fieldMid`, `fieldMidFx`): Leichenberge aus Leibern, Schilden und Helmen, Gepfählte, Ramme, Kriegstrommel und totes Ross. Die Banner der Stierlegion und des Nordheers schwingen im Wind, Krähen fliegen auf und landen wieder. Auf dem höchsten Berg steckt die Streitaxt des letzten Lebenden. Belagerungsturm und Sturmleiter rahmen die Arena.
- **Boden** (`fieldGround`, `fieldWet`): zertrampelter Schlamm mit Karrenspuren, Huftritten, Schilden und Klingen. In den Senken steht Blut und spiegelt.
- **Feuerkorb** (`warFirePic`, `fieldLight`): drei zum Bock gebundene Lanzen mit Eisenkorb und Wimpel.
- **Verwaistes Katapult** (`siegeEngine`): Gestell, Scheibenräder und Wurfarm sind neu gezeichnet, die Maße sind gleich.
- **Vordergrund** (`fieldFront`): Schlammwälle mit Karrenrad, Turmschild, einer Faust am Schwertgriff, Helmen auf Schädeln und Lanzen.

### v0.10.20 – Der Herr der Wrackküste, neu geformt

Draugmar ist neu gestaltet. Schaden, Zeiten, Reichweiten und die Regeln um Anker, Kette und Blitz sind unverändert.

- **Gestalt** (`draugmar` in `tools/sprite-generator.js`): als räumliche Form berechnet wie Azhul. Fünf Krakenarme mit Saugnäpfen tragen einen aufgedunsenen Leib im zerrissenen Kapitänsmantel. Aus dem Rücken brechen Schiffsspanten mit Plankenresten, an der höchsten hängt eine Laterne. Im aufgerissenen Bauch glimmt Geisterlicht. Dazu ein Bart aus Tang und Fühlern und ein Dreispitz mit Totenkopf.
- **Haltungen:** Der hintere Arm ist ein Krakenarm und holt in jedem Hieb der Kombo anders aus, der Schlag von oben kommt im Bogen über den Hut. An der verhakten Kette stemmt er sich zurück. Auch im Stand winden sich die Arme.
- **Anker und Kette** (`draugmaranchor`): Der Anker fliegt mit den Flunken voran, die Kette besteht aus einzelnen Gliedern und beginnt in seiner Faust. Streifen in der Luft zeigen, wie hoch der Schwung reicht.
- **Auf Kopfhöhe:** Fliegender Anker und hoher Peitschenhieb sind jetzt dort gezeichnet, wo sie treffen. Vorher zogen sie sichtbar über den Barbaren hinweg.
- **Trefferzonen:** am neuen Bild nachgemessen, mit eigener Höhe und Neigung je Haltung (`DRAUG.pose`, `DRAUG.lean`). Die Krakenarme am Boden haben eine eigene flache Zone (`DRAUG.legs`) und lassen sich treffen.
- **Phase 2:** Laterne, Augen, Bauch und Adern gleißen.
- **Wrackteile** (`wreckEdge` in `js/backdrops.js`): An beiden Rändern steht ein Stück Bordwand mit Spanten, aus der Pforte ragt die Kanone, die für ihn feuert.
- **Lebensbalken:** Als Wappen steht dort sein Haupt mit dem Dreispitz.

### v0.10.19 – Das falsche Leuchtfeuer

Die ganze Kulisse der Wrackküste ist neu gemalt. Gegner, Draugmar, Schaden, Zeiten und die Wirkung der Gezeitentümpel sind unverändert.

- **Wrack** (`wreckDist`, `wreckForm` in `js/backdrops.js`): zwei Schiffshälften, als räumliche Form berechnet, mit gerissenen Planken, Spanten, Decks, Reling und Geschützpforten. In der Arenamitte steht der Mond genau im Bruch. Darüber Masten mit zerrissenen Segeln, Wanten, Krähennest und Gehenkten.
- **Leuchtturm** (`shoreFar`, `lampBeam`): brennt auf der Klippe über dem Haus der Strandräuber, sein Lichtkegel dreht sich über die See. Am Horizont liegen frühere Opfer im Dunst.
- **See und Himmel** (`shoreFarFx`, `shoreSky`, `shoreSkyFx`): Mondstraße, Schaumkronen, Brecher am Riff und pulsierendes Geisterlicht in den Pforten. Verästelte Blitze schlagen hinter dem Wrack ein statt davor.
- **Strand** (`shoreMid`, `shoreMidFx`): eine betende Galionsfigur (`figurehead`) und der Schädel des Seeungeheuers (`mauler`) als räumliche Formen, dazu Rippenbögen, ein Schleppnetz mit Ertrunkenen, Anker, Fässer, eine Truhe, Laternen der Strandräuber und Möwen. Schiffsspanten rahmen die Arena, Wellen laufen den Kies hinauf und ziehen sich zurück.
- **Boden** (`shoreGround`, `shoreWet`): runder schwarzer Kies mit Sandzungen, Tang und Muscheln. In den Senken steht Meerwasser und spiegelt.
- **Signalfeuer** (`beaconPic`, `shoreLight`): ein Eisenkorb auf einem Mastrest, daran Netz und Schwimmer oder eine Schiffsglocke.
- **Gezeitentümpel** (`tidePool`): ein Felsbecken mit Seestern und Seeigel, in dem der Regen Ringe schlägt.
- **Vordergrund** (`shoreFront`): niedrige nasse Felsen mit Steuerrad, Kanonenrohr, Schädeln im Tang, Poller und Beiboot. Die bildhohen Masten sind weg.

### v0.10.18 – Der Herr des Pestdorfs, neu geformt

Der Rattenkönig ist neu gestaltet. Schaden, Zeiten, die Reichweite des Bisses und die Regeln um Mantel, Teppich und Ruf sind unverändert.

- **Gestalt** (`ratKing` in `tools/sprite-generator.js`): als räumliche Form berechnet wie Azhul. Jede Ratte ist ein eigener Körper mit Fell, Ohren, Augen und Schwanz. Alle streben von dem Knoten am Bauch weg, in dem ihre Schwänze zusammenlaufen und die Seuche glimmt. Das Haupt trägt eine Lederkapuze, eine Pestmaske mit Messingglas und eine Knochenkrone; im Biss klafft der Schnabel auf und zeigt Zähne. Die Arme aus Rattenleibern enden in Knochenkrallen.
- **Drei Größen:** Fehlt ein Stück Mantel, werden es weniger Ratten statt kleinerer.
- **Bewegung:** vier statt zwei Schrittbilder; der Berg wimmelt auch im Stand.
- **Phase 2:** Knoten, Glas und die Risse der Maske gleißen.
- **Rattenteppich und Rattenflut** (`ratkingrat`): neue Laufbilder mit Beinen. Die Reihen des Teppichs liegen richtig hintereinander.
- **Trefferzonen:** am neuen Bild nachgemessen. Biss, beide Ausholbewegungen und das Zurückweichen haben eigene Werte (`RATKING.pose`, `RATKING.lean`), der Schein von Glas und Knoten folgt jeder Haltung.
- **Lebensbalken:** Als Wappen steht dort sein gekröntes Haupt.

### v0.10.17 – Die vernagelte Pestkirche

Die ganze Kulisse des Pestdorfs ist neu gemalt. Gegner, Rattenkönig, Schaden, Zeiten und die Wirkung der Scheiterhaufen sind unverändert.

- **Pestkirche** (`kirkDist`, `kirk` in `js/backdrops.js`): als räumliche Form berechnet und schräg von vorn gesehen, mit bröckelndem Treppengiebel, aufgerissenem Dach und einem Turm mit schiefem Helm. Das Portal ist kreuz und quer mit Brettern vernagelt, darüber ist ein rotes Pestkreuz geschmiert.
- **Leben in der Kirche** (`blightFarFx`): Hinter Rose, Fenstern und Torfugen flackert Licht. Ab und zu geht jemand daran vorbei, und Finger tasten durch die Ritzen. Ratten laufen die Mauern hinab und über den Kirchhügel davon.
- **Himmel und Rauch** (`blightSky`, `plume`): ein großer, fleckiger Mond hinter einer Rauchdecke. Über den Pestfeuern im Dorf und dem Kirchendach steigen Rauchballen auf, statt als starre Säulen zu stehen.
- **Fachwerkhäuser** (`plagueHouse`, `drawHouse`, `hazeHouse`): zwei Geschosse mit Balken, Streben, abgeplatztem Putz und Schindeldach, Fenster und Türen vernagelt, in manchen brennt Licht. In der Ferne stehen dieselben Häuser gestaffelt im Dunst.
- **Kirchplatz** (`blightMid`, `blightMidFx`): Tote in geschnürten Leichentüchern, der beladene Leichenkarren mit Fliegenschwarm, Brunnen, Särge, ein Galgen mit zwei Gehenkten und ein Pestwächter aus Mantel, Hut und Schnabelmaske. Ratten huschen am Boden entlang.
- **Boden** (`blightGround`, `blightWet`): Kopfsteinpflaster unter Schlamm mit zwei Karrenspuren. In den Senken steht fauliges Wasser und spiegelt.
- **Pestfeuer** (`pestLampPic`): ein Eisenkorb auf einem Pfahl, daran Schnabelmaske, Kräuterbündel oder Räucherkugel.
- **Scheiterhaufen der Arena** (`pestPyre`): geschichtete Scheite, am Pfahl zwei Tote im Leichentuch, dazu Flammen und Funken.
- **Vordergrund** (`blightFront`): Schutt und Stroh mit Ratten, umgestürztem Fass, der Maske eines toten Pestarztes, einem gebrochenen Rad und vernagelten Brettern.
- **Bosskampf:** Die Ferne wird dunkler (`bossVeil`), solange der Rattenkönig lebt.

### v0.10.16 – Der Herr des Krähenfriedhofs

Azhul ist neu gestaltet. Schaden, Zeiten, Reichweiten und die Regeln um Särge und Seele sind unverändert.

- **Gestalt** (`azhul` in `tools/sprite-generator.js`): als räumliche Form berechnet wie Vharog. Der Leib ist geliehenes totes Fleisch, die Brust steht offen, und zwischen den Rippen brennt die Seele. Dazu ein Totenschädel mit Bart in der Kapuze des weinroten Leichentuchs, eine hohe Krone aus angelaufenem Gold, geborstene Fesseln, blutige Klauen und ein Rabe auf dem Schulterstück. Beim Aussperren erlischt das Licht in der Brust.
- **Phase 2:** Seele, Augen und Adern gleißen, der Rabe wird grün.
- **Seele** (`azSeele`): derselbe Schädel aus Licht mit wehenden Fahnen, liegend mit Rippen und Arm.
- **Steinsärge** (`cryptDist`, `cryptLidDist` in `js/backdrops.js`): Truhen mit Nischen, darin ein gekrönter Totenkopf zwischen Trauernden. Auf jedem Deckel liegt das Bild des Königs. Offen lehnt der Deckel daneben und Seelenlicht steigt auf, zugetreten liegt er auf der Truhe.
- **Lebensbalken:** Als Wappen steht dort sein gekröntes Haupt statt der ganzen, winzigen Figur.
- **Trefferzonen:** am neuen Bild gemessen, der Leib verschiebt sich je Haltung um höchstens 16 Einheiten. Verschnauft er nach einem Angriff, passt die Zone jetzt zum gezeigten Bild.

### v0.10.15 – Der geborstene Glockenturm

Die ganze Kulisse des Krähenfriedhofs ist neu gemalt. Gegner, Azhul, Schaden, Zeiten und die Wirkung der Totenglocken sind unverändert.

- **Glockenturm** (`belfryDist`, `belfry` in `js/backdrops.js`): als räumliche Form berechnet und über Eck gesehen. Die vordere Ecke der Glockenstube ist bis ins Dach herausgebrochen, ein Riss läuft bis zum Tor hinab. Quader und die Spitze des Helms liegen am Fuß, und der Glöckner hängt an seinem eigenen Seil.
- **Glocke** (`bellDist`, `bakeBell`): Bronze mit Grünspan und Inschrift, durch den Sprung bricht Seelenlicht. Sie schwingt in 15 gebackenen Lagen hinter der Bruchkante. Bei jedem Schlag stieben schwache Funken hinaus.
- **Krähen** (`crowFly`, `crowSit`): Ein Schwarm kreist um den Turm. Andere sitzen auf Mauern, Gräbern und Engeln, schauen sich um und stieben beim Schlag auf.
- **Totenstadt** (`tomb`, `graveyardFar`): gestaffelte Reihen aus Mausoleen, Obelisken, Kreuzen und Grabsteinen mit roten Grablichtern statt der runden Hügel, dahinter eine große Mondsichel.
- **Mittelebene** (`graveyardMid`, `graveyardMidFx`): weinende Engel (`angel`), aufgebrochene Mausoleen mit einer Gestalt an der Schwelle, offene Gräber, aus denen Hände tasten, Eisenzaun, Kerzen und tote Bäume. In der Mitte bleibt alles niedrig, damit der Turm frei steht.
- **Boden** (`graveyardGround`, `graveWet`): gefrorene Erde mit eingesunkenen Grabplatten, darauf Kreuze, Totenköpfe und verwitterte Schrift. In den Mulden steht Regenwasser und spiegelt.
- **Totenleuchten** (`lanternDist`, `graveLampPic`): steinerne Pfeiler mit Lichthäuschen statt der Holzpfähle, darin brennt eine Seelenflamme.
- **Totenglocken der Arena** (`tollBell`): ein Glockenstuhl mit Schindeldach, darin dieselbe Bronze wie im Turm. Nach dem ersten Schlag klafft ein leuchtender Sprung, der zweite zerbricht sie wie bisher. Auf dem First wacht eine Krähe, bis die Glocke schlägt.
- **Vordergrund** (`graveyardFront`): Erdhügel mit Grabsteinen, einem offenen Sarg, einer Krähe auf dem Kreuz, der Schwinge eines Engels und Eisenzaun.
- **Bosskampf:** Die Ferne wird dunkler (`bossVeil`), solange Azhul lebt.

### v0.10.14 – Der Herr der Schwarzen Stollen

Vharog der Ausgezehrte ist neu gezeichnet. Schaden, Zeiten und Ablauf des Kampfes sind unverändert.

- **Gestalt** (`vharog` in `tools/sprite-generator.js`): als räumliche Form berechnet wie die Spinnenkönigin. Fahle Haut spannt sich über Rippen, Sehnen und knotige Gelenke, das Rückgrat liegt blank. Dazu geringelte Hörner, eines davon abgebrochen, strähniges Haar, lange Krallen und geborstene Fesseln mit Kettenresten an Handgelenk und Knöchel.
- **Knochenschild:** gebunden aus Oberschenkelknochen, Rippen, vier Schädeln und Hauern. Im Ansturm duckt sich Vharog ganz dahinter.
- **Phase 2:** Adern, Augen und der gehörnte Schädel im Schild glühen.
- **Wappen:** Am Lebensbalken steht sein gehörntes Haupt statt der ganzen, kaum erkennbaren Gestalt.
- **Trefferzonen** am neuen Bild gemessen (`VHAROG.box`): Im Stand reicht der Schild 88 statt 96 Einheiten nach vorn, im Ansturm 114 statt 122. Betäubt ist Vharog 124 statt 132 Einheiten hoch. Die Reichweiten von Prankenhieb und Hammerschlag bleiben gleich.

### v0.10.13 – Die Kampfgrube

Die Kulisse der Schwarzen Stollen ist neu gemalt. Gegner, Vharog, Schaden und Zeiten sind unverändert.
- **Tretrad** (`bakeWheel`, `caveFarFx` in `js/backdrops.js`): ein riesiges Rad aus zwei Kränzen mit Trittsprossen und Dornen an einem schiefen Gerüst. Es dreht sich langsam: Ein Speichenabstand ist in 15 Bildern gebacken und wiederholt sich. Daran hängen Käfige mit Gefangenen und Gebeinen sowie Gehenkte, sie bleiben im Lot und pendeln.
- **Kampfgrube** (`caveFar`): steinerne Ränge um einen glühenden Schacht. Darauf steht die Horde und reißt im Takt der Trommeln Waffen und Fackeln hoch. Ketten laufen vom Rad in die Tiefe, Funken steigen auf.
- **Fels-Maler** (`crag`): gebrochene Flächen in zwei Größen mit Spalten, beleuchtet von Kristallen und Feuer.
- **Höhle:** Kristalle an der Decke geben kaltes Licht, dazu Tropfsteine, Stege, Leitern und Stollenmünder (`toothGate`), in denen zugespitzte Pfähle wie Zähne stehen.
- **Rand der Grube** (`caveMid`, `caveMidFx`): Förderturm mit Käfig und Banner, zwei Kriegstrommeln mit bebendem Fell, Loren auf dem Gleis, Pfahlzaun, Schädelpfähle und Kristalle. In der Mitte bleibt alles niedrig, damit Rad und Grube frei stehen.
- **Boden** (`caveGround`, `caveWet`): gebrochene Steinplatten, Bohlenstege, altes Blut, Ketten mit Handschellen und Gitter, durch die Hände greifen; in den Mulden steht Sickerwasser und spiegelt (WebGL-Stufe „Voll“).
- **Pechfeuer** (`caveLightPic`, `caveLight`): Eisenkörbe auf rohen Stämmen, mit Schädeln und Knochen an Ketten.
- **Pulverfässer** (`bakeKegs`): bauchige Fässer mit Eisenreifen und einem roten Flammenzeichen. Rollt eines, dreht sich der Deckel mit. Größe und Wirkung sind unverändert.
- **Vordergrund** (`caveFront`): Abraumhalden mit Spitzhacke und Schaufel, Kristallen, einem Lorenrad, einem Orkschädel und Pfählen, alles unter den Füßen.
- **Freie Sicht:** Die schwarzen Stützbalken über die ganze Bildhöhe, die Gegner und Fässer verdeckten, sind weg.
- **Bosskampf:** Die Ferne tritt dunkler zurück (`bossVeil`).

### v0.10.12 – Die Herrin des Totenmoors

Die Moorhydra ist neu gezeichnet. Schaden, Zeiten, Reichweite und Ablauf ihrer Angriffe sind unverändert.
- **Köpfe** (`hydrahead`, 21 Bilder): räumlich berechnete Muränenschädel mit Nadelzähnen, Bartfäden, Algen und einer Halskrause, die sich vor dem Biss spreizt. Der Hauptkopf trägt eine Krone aus Knochen, einen Reif aus Tempelgold und die Mondsichel der Blutrufer. Sein Kehlsack bläht sich vor dem Giftatem, danach schießt der Schwall sichtbar aus dem Rachen.
- **Hälse** (`hydraneck`): Ringe in sechs Größen und 17 Richtungen, aneinandergereiht entlang einer Kurve fester Länge. In Ruhe steht der Hals als S, beim Biss schlägt er im Bogen über den Rumpf, und beim Wenden schwingt er um.
- **Rumpf** (`hydrabody`): ein Buckel mit Dornensegel. Im Fleisch stecken die Versenkten: Schädel, Gesichter unter der Haut, Rippen und greifende Hände. Beim Auftritt hebt er sich aus dem Morast.
- **Stümpfe** (`hydrastump`): Ein abgeschlagener Hals bleibt blutig stehen. In Phase 2 schwillt daraus in den letzten Sekunden eine Knospe an, bevor der Kopf nachwächst.
- **Phase 2:** rote Augen und Segel, Gift in den Rissen der Schuppen. Der mittlere Nebenkopf ruht jetzt im Rücken des Hauptkopfs, statt von ihm verdeckt zu werden.
- **Todeskampf:** Die Köpfe kippen nacheinander in den Morast, dann versinkt der Rumpf.
- **Trefferzonen** (`HYDRA.skull` in `js/bosses.js`): am neuen Schädel gemessen und deshalb größer, 106 statt 76 Einheiten breit bei den Nebenköpfen, 146 statt 110 beim Hauptkopf. Die Halskrause zählt nicht.
- **Wappen und Bildnis:** Am Lebensbalken sieht man das Auge des gekrönten Haupts, im Bildnis alle drei Köpfe.

### v0.10.11 – Die versunkene Stadt

Das Totenmoor ist neu gemalt. Gegner, Moorhydra, Schaden und Zeiten sind unverändert.
- **Versunkene Stadt** (`swampFar` in `js/backdrops.js`): Die Stadt der Blutrufer sinkt in den schwarzen See, jeder Turm neigt sich in eine andere Richtung. In der Mitte steht ein schiefer Mondtempel mit Säulenhalle und Galerie. Steht die Kamera in der Arenamitte, liegt der Mond genau in seiner geborstenen Kuppel. Die Stadt spiegelt sich im See.
- **Rundbau-Maler** (`rotunda`): Tempel, Türme, Kuppeln und Säulen entstehen als runde Körper mit Tiefe, mit gewölbten Gesimsen, Bogenfenstern, Algenbahnen und Bruchkanten, durch die man hinein- und hindurchsieht.
- **Leben im See** (`swampFarFx`): Hinter den Fenstern und tief unter Wasser glimmt Geisterlicht, die Mondstraße zittert, Totenlichter treiben vorbei, und alle 34 Sekunden bricht ein großer Rücken durch die Fläche.
- **Ufer** (`swampMid`): zwei steinerne Blutrufer mit Feuerschalen (dem linken fehlt das Haupt), Säulen eines Prachttors, versunkene Dächer, tote Weiden mit schwingenden Moosbärten, ein toter Fährmann in seinem Kahn, Leichen in Tüchern, Schilf und Hände der Ertrunkenen.
- **Boden** (`swampGround`, `swampWet`): das alte Pflaster der Uferstraße, halb im Schlamm, dazwischen Wasser mit Seerosen, das spiegelt (WebGL-Stufe „Voll“).
- **Irrlichter** (`swampLightDirect`): Schädel in Geisterfeuer statt leuchtender Kugeln.
- **Treibsand** (`mirePit`): ein kreisender Strudel aus Schlamm mit Schädel, Rippen und einer Hand am Rand. Breite und Wirkung sind unverändert.
- **Vordergrund** (`swampFront`): Schlammhügel mit Schilf, einem versunkenen Standbild, einem Krug, einer Knochenhand und einer Säulentrommel, alles unter den Füßen.
- **Licht:** weniger Dunst über der Ferne, etwas schwächere Irrlichter (`haze`, `fog`, `lightK` in `js/biomes.js`). Im Bosskampf tritt die Stadt dunkler zurück (`bossVeil`).

### v0.10.10 – Der Galgenbaum

Der Finsterwald und die Spinnenkönigin sind neu gemalt. Schaden, Zeiten und Angriffsfolge sind unverändert; die Trefferzone der Königin ist an der neuen Gestalt gemessen und etwas größer.
- **Galgenbaum** (`forestFar` in `js/backdrops.js`): ein riesiger toter Baum auf einer Lichtung, mit verdrehten Strängen, Krallenwurzeln und einem Astloch wie ein schreiendes Gesicht, in dessen Augen es ab und zu glimmt. Steht die Kamera in der Arenamitte, hängt der lange Galgenast genau vor dem Mond. Zwischen den Wurzeln liegen Schädel und Kerzen.
- **Was daran hängt** (`hangPic`, `forestFarFx`): Gehenkte, Käfige und eingesponnene Leiber pendeln im Wind, Raben kreisen um die Krone.
- **Rundholz-Maler** (`timber`): Stämme, Äste, Wurzeln und hängende Leiber entstehen als Röhren mit Tiefe, Rinde, Mondkante, Schlagschatten und Feuerschein.
- **Lichtung** (`forestMid`): mächtige Stämme stehen nur noch an den Seiten und verdecken weder Mond noch Stamm des Baums. Dazwischen ein gestürzter Stamm, ein Stumpf mit Beil, Speere und Schädelpfähle der Jäger, Netze und Augen im Unterholz. Dahinter drei Lagen Tannen im Dunst.
- **Boden** (`forestGround`, `forestWet`): Erde, Moospolster, Laubhaufen, Wurzeln und Pilze; in den Senken steht Wasser und spiegelt (WebGL-Stufe „Voll“).
- **Laternen** (`forestLightPic`, `forestLight`): eiserne Laternen an knorrigen Pfählen mit Seil und Schädel oder Rune.
- **Dornenhecken** (`thornHedge`): dicke, verschlungene Ranken mit langen Dornen, Blutrosen und Beeren in zwei Fassungen. Breite und Wirkung sind unverändert.
- **Vordergrund** (`forestFront`): Mooshügel mit Wurzelbögen, Hirschschädeln, Pilzen, Fangeisen und Farn, alles unter den Füßen. Die schwarzen Stämme über die ganze Bildhöhe, die viel verdeckten, sind weg.
- **Spinnenkönigin** (`queen` in `tools/sprite-generator.js`): als räumliche Form berechnet wie Ignareth und der Blutgötze. Haariger Hinterleib mit Knochendornen und einem roten Totenkopf als Brutmal, Knochenkrone, acht Augen, Giftklauen und gegliederte Beine. 18 statt 9 Bilder, neu sind Speien, Ausholen zum Stich, Netzsalve, Eiablage und Sturz sowie ein flüssigerer Gang. In Phase zwei glühen Brutmal, Augen und Gelenke.
- **Netzdach** (`bakeQueenRoof` in `js/bossart.js`): Radnetze, Kokons und Gebein über der ganzen Arena statt der neun Bögen. Es senkt sich mit ihrem Auftritt herab und vergeht mit ihrem Tod.
- **Trefferzone** (`QUEEN` in `js/bosses.js`): deckt Leib und Haupt, nicht die Beine, 242 × 110 statt 195 × 92 Einheiten, hängend 14 höher. Gift und Netze kommen aus den Giftklauen, Eier fallen aus dem Hinterleib, das Ausrufezeichen steht über den Augen.
- **Lebensbalken:** Ihr Wappen zeigt nur Haupt und Krone (`crest`).
- **Bosskampf:** Die Ferne tritt dunkler zurück (`bossVeil`), damit sich die Königin abhebt.

### v0.10.9 – Die geborstene Kathedrale

Die Blutruinen und der Blutgötze sind neu gemalt. Schaden, Zeiten, Trefferzonen und Angriffsfolge sind unverändert.
- **Kathedrale** (`cathStone` in `js/backdrops.js`): Fassade aus Quadern mit Glockenturm, Königsgalerie und gestaffeltem Portal. Der Blutmond steht hinter der zerbrochenen Fensterrose; steht die Kamera in der Arenamitte, deckt er sich genau mit ihr. Blut läuft aus der Rose und glänzt auf der Freitreppe, im Portal pulst Glut. Dahinter die Fensterwände des eingestürzten Langhauses.
- **Haupt des Kolosses** (`fallenDist`): gehörnt und bärtig, als plastische Form berechnet wie Titan und Urdrache; es weint Blut. Im Bosskampf versinkt es im Dunst (`bossVeil`).
- **Seitenschiff** (`bakeRuins`, `ruinsMidFx`): Bündelpfeiler mit Gewölberesten, Mauern mit Spitzbogenfenstern, kniende Trauernde aus Stein, Säulentrommeln, Schädelspeere und ein toter Baum. Blutfahnen wehen, Käfige pendeln, Kerzen flackern.
- **Boden** (`bakeGround`, `ruinsWet`): Platten des Mittelschiffs, zum Betrachter hin breiter; Blut steht in Fugen und Lachen und spiegelt (WebGL-Stufe „Voll“).
- **Vordergrund und Fackeln:** Chorgitter, Kapitell, Götzenkopf, Schwerter und Maßwerk im Schutt statt schwarzer Säulen über die ganze Bildhöhe, die viel verdeckten. Feuerkörbe auf Pfeilerstümpfen.
- **Blutgötze** (`idol`, `idolarm`): in `tools/sprite-generator.js` als räumliche Form berechnet, verwandt mit dem gestürzten Haupt: Hörner, Bart in Lockenreihen, Hauer vor einem glühenden Rachen, Bronzereifen, das Siegel in einem Ring auf der Brust, Schädel und Blutrunen am Sockel. In Phase 2 bricht ein Horn, und Glutrisse ziehen über den Stein.

### v0.10.8 – Die Könige im Gold

Die übrigen Teile des Drachenhorts sind neu gemalt und passen nun zu Urdrachenschädel und Ignareth. Am Spielablauf ändert sich nichts.
- **Vordergrund** (`lairFront` in `js/backdrops.js`): dunkle Goldhaufen mit glimmendem Kamm statt gleicher Buckel, dazwischen im Wechsel Schwerter mit Schild, Tropfsteine, ein gekrönter Schädel, eine offene Truhe und Rippen. Alles bleibt unter den Füßen.
- **Feuerschalen** (`lairLight`): Steinsäule mit umlaufendem Goldwurm, Krallen halten eine Schale voller Münzen, darin ein mehrzüngiges Feuer.
- **Boden** (`lairGround`): Steinplatten einer versunkenen Halle mit Fugen und Rissen, darüber Zungen aus Gold, Münzen und Edelsteine.
- **Zwischen den Goldbergen** (`hoardDead`, `hoardHide`): verbrannte Könige und Ritter in drei Haltungen, dazu abgestreifte Drachenhaut mit überlappenden Schuppen und Rückendornen.
- **Felsbrocken** (`igRock` in `js/bossart.js`): kantiger Stein mit Goldadern, in 24 Drehungen und vier Glutstufen vorab gebacken; das Licht bleibt beim Rollen oben rechts. Glühende Brocken sind durch helle Risse deutlicher von kalten zu unterscheiden.
- **Drachenei:** Schuppenschale in einem Nest aus Münzen; vor dem Schlüpfen reißt sie in zwei Stufen, zuletzt glüht es heraus.
- **Bosskampf:** Der Urdrachenschädel tritt dunkel zurück und hält das Auge geschlossen, solange Ignareth lebt (`bossVeil`); danach hellt die Halle wieder auf.

### v0.10.7 – Haupt aus Glut und Horn

Ignareth ist neu gezeichnet und passt nun zur Kulisse des Drachenhorts. Schaden, Zeiten und Angriffsfolge sind unverändert.
- **Ganz aus Sprites:** Haupt, Hals, Pranke und Höhle werden in `tools/sprite-generator.js` als räumliche Formen mit Licht, Schatten und Widerschein des Golds berechnet und auf die Pixelpalette gerastert. Bisher war nur der Kopf ein Sprite, der Rest glatte Flächen im Code (sie bleiben als Ersatz, falls ein Bogen fehlt).
- **Haupt** (`ignarethhead`, 13 statt 5 Bilder): überlappende Schuppenreihen, geschwungene Hörner, Wangenkamm, Schlitzaugen unter schwerem Brauenwulst, einzelne Zähne, am Horn die Krone eines Königs. Sie blinzelt, knurrt, brüllt beim Auftritt und beim Phasenwechsel; benommen hängt ihr die Zunge heraus.
- **Hals** (`ignarethneck`): Ringe in fünf Größen und 13 Richtungen, die sich entlang einer Kurve fester Länge überlappen. Zieht sie den Kopf zurück, bäumt er sich auf, beim Biss streckt er sich.
- **Pranke** (`ignarethpaw`): hebt sich in acht Stufen, mit Krallen, Ellbogendornen und Goldreif. Beim Ausholen nimmt sie den Kopf hoch, damit die erhobene Pranke gut zu sehen ist.
- **Höhle und Hort** (`ignarethden`): zerklüfteter Fels mit Goldadern und Krallenspuren, im Dunkel eine Windung ihres Leibs, davor Münzen, Truhe, Kelch und ein gekrönter Schädel.
- **Glut:** Beim Atemholen steigt sie durch den Hals ins Maul, die Flammenwalze beginnt mit einem Feuerstrahl aus dem Rachen, aus den Nüstern zieht Rauch. In Phase 2 glühen die Risse zwischen den Schuppen.
- **Trefferzonen:** an allen Haltungen nachgemessen; die Zone der Pranke folgt jetzt dem Bild und steigt mit ihr auf. Der Kopf liegt beim Feueratem und benommen etwas höher, damit der Unterkiefer nicht im Boden steckt.

### v0.10.6 – Was der Sand freigibt

Die übrigen Ebenen der Knochenwüste sind neu gemalt, und der Dünenschlund hat eine neue Gestalt; am Kampfablauf ändert sich nichts.
- **Dünenschlund** (`dunemaw` in `tools/sprite-generator.js`): Der Wurm wird als räumliche Form mit Licht und Schatten berechnet und auf die Pixelpalette gerastert. Überlappende Hornplatten mit dunklem Fleisch in den Fugen, Rückendornen, Hakenborsten am Bauch und Speere der Legion im Leib. Der Kopf schließt sich mit fünf Kieferlappen zum Schnabel; offen klappen sie auf wie eine Blüte, innen mahlen zwei Zahnkränze vor dem glühenden Rachen. In Phase 2 glüht es in den Fugen. 11 statt 6 Einzelbilder, ein aufgeworfener Sandwall verdeckt, wo der Leib im Boden steckt, Sand rinnt aus den Platten.
- **Trefferzonen:** Schlund und herabgebeugter Leib sind am neuen Bild nachgemessen (`parts` in `js/bosses.js`); Schaden, Zeiten und Reichweiten seiner Angriffe sind unverändert.
- **Vordergrund** (`desertFront` in `js/backdrops.js`): fast schwarze Dünen mit glimmender Kante statt gleicher Kuppen, dazwischen im Wechsel Rippenbögen, Speere mit Schild, ein Rinderschädel und die Spitze eines Obelisken. Alles bleibt unter den Füßen.
- **Tempelruine** (`sunTemple`): Säulenhalle mit Kanneluren, Gebälk und Giebel, eine Säule geborsten, die Trümmer liegen davor. Das Licht fällt von der Sonne her ein.
- **Boden:** Windrippeln, die nach vorn breiter werden, dazu Tonscherben, Knochen und halb zugewehte Schädel.
- **Himmel:** Die sechs fest gemalten, kaum sichtbaren Geier sind weg; es kreisen nur noch die drei bewegten.

### v0.10.5 – Der Griff nach dem Mond

Ferne und Mittelebene der Knochenwüste sind neu gemalt; am Spielablauf ändert sich nichts.
- **Titan** (`TITAN` in `js/backdrops.js`): Statt des flachen Umrisses liegt ein plastisch ausgeleuchteter Riese auf dem Rücken im Sand. Der gehörnte Schädel ist zur Sonne gekippt, das ferne Horn abgebrochen; dahinter wölbt sich der Brustkorb mit naher und ferner Rippenreihe, einige Rippen sind gebrochen. Links ragt die Knochenhand aus der Düne und greift nach der roten Scheibe, die er der Legende nach löschen sollte.
- **Leben:** Sand rinnt aus der Augenhöhle, drei Geier kreisen zwischen Hand und Schädel.
- **Dünen:** Die fernen Dünen sind gerastert, zur Sonne hin heller und an den Knochen angeweht.
- **Mittelebene** (`desertMid`): Dünen mit Licht- und Schattenflanke statt geknickter Linien, geneigte Obelisken mit Zeichenspalte, eine halb versunkene Sonnenscheibe, Speere und Schilde der gefallenen Legion, Gerippe von Lasttieren, vier unterschiedliche Richtpfähle. Stofffetzen flattern, Sand kriecht über die Dünen (`desertMidFx`). Die Farben sind gedämpft, damit sich Sonnenlegionäre und Knochenkolosse klar abheben; hohe Obelisken stehen so, dass sie Hand und Schädel höchstens kurz streifen.
- **Technik:** Der Strahlenrechner des Drachenschädels ist jetzt ein gemeinsames Werkzeug (`relief`) für alle plastischen Formen; die Kulisse des Drachenhorts bleibt Pixel für Pixel gleich. Auch der Titan entsteht beim Laden.

### v0.10.4 – Klinge in der Esse

Ein Ladebildschirm bereitet alles vor, bevor das Spiel beginnt. Am Spielablauf ändert sich nichts.
- **Bild** (`js/loader.js`): In der Esse liegt eine Klinge, die Glut wandert vom Heft zur Spitze und ist der Ladebalken. Im Stahl steht ihr Name in echten Runen, ᛒᛅᛅᛚᛋ᛬ᛒᛅᚾᛁ (jüngeres Futhark, altnordisch *Baals bani*, „Baals Töter“); jede flammt auf, sobald die Glut sie erreicht, der Schriftzug darüber glüht mit, und hinter ihm öffnet Baals Schatten die Augen. Darunter stehen eine Statuszeile, die Prozentzahl und ein Rat (dieselben Sätze wie nach dem Tod, mit den eigenen Tasten). Ist alles bereit, wartet das Bild auf einen Klick oder Tastendruck („Entfache die Glut“); dann flammt die Klinge auf, und das Studio-Intro folgt.
- **Vorladen:** Skripte (online parallel angefordert), alle Sprite-Bögen, Titelbild, die Kulissen aller dreizehn Reiche, Lichtscheine und Shader (`Render.warmSteps` in `js/render.js`, `Gl.warm` in `js/gl.js`). Bisher entstand die nächste Kulisse mitten im Kampf und die Shader beim ersten Bild der Arena.
- **Ton:** Der Tastendruck gibt zugleich den Ton frei; der eigene Startbildschirm davor entfällt. Eine Controller-Taste genügt nur, wenn der Ton schon läuft oder aus ist.
- **Fehler:** Lädt ein Skript auch beim dritten Versuch nicht, erlischt die Glut, und ein Klick oder Tastendruck lädt die Seite neu. Bisher blieb das Bild schwarz.
- **Technik:** Die Spielskripte stehen in `index.html` als `<script type="text/x-game">`, der Lader hängt sie der Reihe nach ein. Der Start per Doppelklick (`file://`) funktioniert weiterhin.

### v0.10.3 – Der Schädel im Hort

Die Kulisse des Drachenhorts ist neu gemalt; am Spielablauf ändert sich nichts.
- **Urdrache** (`wyrmSkull` in `js/backdrops.js`): Statt des flachen Torbogens liegt ein plastischer Drachenschädel mit Hörnern, Reißzähnen und aufgerissenem Kiefer halb im Gold, dahinter Wirbelsäule und Rippenbögen. Lanzen gescheiterter Helden stecken in Stirn und Schnauze. Der Schädel wird als räumliche Form mit Licht, Schatten und Rissen berechnet und auf die Pixelpalette gerastert.
- **Leben:** Rachen und Augenhöhle glimmen im Takt eines Atems, ab und zu öffnet sich darin ein Auge mit Schlitzpupille (ersetzt das Augenpaar im Schlund). Staub sinkt durch einen Lichtschacht.
- **Höhle und Hort:** Felssäulen, zerklüftete Decke, gerasterte Goldhänge mit Münzen, Edelsteinen, Truhen, Kelchen und Klingen. Der Dunst ist dünner, damit Tiefe und Kontrast bleiben.
- **Technik:** Der Schädel entsteht nach dem Laden zeilenweise nebenher, damit das Vorbereiten des Reichs nicht mitten im Kampf ruckelt.

### v0.10.2 – Hinweis auf neue Versionen

Wer den Tab offen lässt oder alte Skripte aus dem Browser-Cache bekommt, erfährt jetzt, dass eine neuere Version bereitliegt.
- **Prüfung** (`Updater` in `js/update.js`): beim Start und danach höchstens alle 10 Minuten, nur im Hauptmenü und in der Pause. Gelesen wird `GAME_VERSION` aus der `js/config.js` auf dem Server; nur eine höhere Nummer zählt. Offline bleibt es still, per `file://` wird nicht geprüft.
- **Banner im Hauptmenü:** Klick, **U** oder am Controller **X / □** lädt die neue Version. Vorher werden alle Skripte und Bilder im Cache aufgefrischt, damit sich alte und neue nicht mischen. So lange nimmt das Menü keine Eingaben an. Schlägt das Laden fehl, läuft das Spiel mit der alten Version weiter.
- **Pausemenü:** Zeile neben der Versionsnummer, ohne Neuladen.

### v0.10.1 – Klare Werte

Die Beschreibungen von Waren, Blutsegen, Flüchen und Heimsuchungen sagen jetzt knapp und genau, was sie bewirken, und der Laden zeigt vor dem Kauf, was sich ändert. An der Balance ändert sich nichts.
- **Wertvorschau** (`previewStats` in `js/status.js`, `drawPreview` in `js/render.js`): Im Laden steht unter der Beschreibung, wie sich die betroffenen Werte ändern (z. B. „Lebensmaximum 100 → 120“), in der Segenswahl unter den Karten für die gewählte. Verbesserungen sind golden, Nachteile rot. Eine verdorbene Karte rechnet mit zwei Stufen und ihrem Fluch. Gerechnet wird an einer Kopie des Barbaren mit denselben Formeln wie im Status-Bildschirm. Ohne Vorschau bleiben Waren und Segen, die keinen Wert ändern.
- **Texte:** Wirkung mit Zahl zuerst, dann Bedingung, dann Grenze. Neu genannt werden Obergrenzen (Rolle, Combo, Eiserner Wille, Abklingzeit), Umkreis und Dauer in Zahlen und was nicht gegen Bosse wirkt. Baals Wette nennt den Beutel in Gold, die Heimsuchungen nennen Zahlen statt „mehr“.
- **Zusätze nach Lage** (`note` in `BOONS` und `SHOP_ITEMS`): Heilung je Tötung nennt den Abzug der Stufe; Schadensboni weisen darauf hin, dass Blutung und Glut unverändert bleiben, wenn du sie hast.
- **Einheitliche Wörter:** überall „Energie“ statt „Wut“ und „Tötung“ statt „Kill“.
- **Behoben im Status-Bildschirm:** Leben je Tötung rechnet Stufe und Blutzoll ein, Ausdauer-Erholung die Eiserne Ration, Energiegewinn das Wutelixier, Rolle und Block den Brüchigen Stahl, Heilung je Welle die Blutdürre.

### v0.10.0 – Fire & Shadow Update

Feuer wirft lange Schatten: Die 2D-Welt bekommt echtes Licht und Tiefe. Das Update kam in fünf Paketen und ändert nur die Optik – Regeln, Schaden und Trefferzonen bleiben gleich.
- **Echtes Licht** (WebGL 2, `js/gl.js`): Fackeln, Feuer, Lava, Explosionen und Blitze beleuchten Kulisse und Figuren, höchstens 16 Lichter je Bild. Die drei stärksten werfen Schlagschatten von Figuren, Säulen und Glocken. Dazu Randlicht, Lichtfahnen vom Mond und Glühen.
- **Grafikeffekte** (neu in den Optionen): Voll, Sparsam und Klassisch (Bild ohne WebGL). Stockt das Bild im Kampf, schaltet das Spiel für diese Sitzung eine Stufe herunter. Ohne WebGL 2 oder nach einem Verlust des Grafikkontexts läuft es klassisch weiter. Testparameter `?gfx=full|light|classic`.
- **Raum und Luft:** Der Boden läuft nach vorn schneller, ferne Ebenen liegen im Dunst, Beben bewegt die Ebenen verschieden stark, Asche und Funken fliegen in drei Tiefen. Das Titelbild folgt der Maus.
- **Boden:** Blut, Brandflecken und Risse bleiben 20 Sekunden liegen. Lachen, Gezeitentümpel und Eis spiegeln die Figuren, Nebel zieht über den Boden, über Lava und Sand flirrt die Luft.
- **Hoher Vordergrund** in fünf Reichen (Blutruinen, Finsterwald, Schwarze Stollen, Wrackküste, Höllengemäuer): Säulen, Stämme und Masten öffnen sich um Barbar, Boss und Gefahrenzonen.
- **Auftritt aus der Tiefe:** Gegner wachsen im Portal in fünf Größenstufen heran. Vharog, Azhul, der Rattenkönig, Draugmar und Hrimgar kommen aus der Kulisse nach vorn; der Auftritt dauert weiter 2,8 s. Portale und Tore haben eine hintere und eine vordere Ringhälfte.
- **Trümmer und Druckwelle:** Bossstampfer, stürzende Säulen und Pulverfässer schleudern Brocken zur Kamera. Erdspalter, Bossstampfer und Explosionen schicken eine Druckwelle durch die Kulisse (nur in der Stufe Voll).
- **Sprites per Doppelklick:** Mit `file://` lädt das Spiel in den Stufen Voll und Sparsam gepackte Sprites aus `assets/sprites/data/` (erzeugt mit `node tools/sprite-pack.js`).

### v0.9.7 – Blood Nobility Update: Bluteid

Blutsegen und Händlerwaren haben Hart und Albtraum zu leicht gemacht. Die Segenswahl kommt jetzt seltener, die Ausreißer sind gestutzt, der Händler verlangt mehr, und das Blutmaß wächst länger mit.
- **Segen-Rhythmus:** Gewöhnliche Blutsegen gibt es nur noch nach jeder zweiten Welle und nach der letzten Welle vor jedem Boss (2, 4, 5, 6, 8, 10 … – 15 statt 25 je Durchgang, `boonWave`). Seltene Segen nach den Bossen bleiben.
- **Bluteid und Vorzeichen** (neu, `js/vows.js`, Zustand `VOW`): Wellen ohne Segenswahl gehen meist direkt in die nächste über. Selten, höchstens einmal je Reich und im Schnitt etwa dreimal je Durchgang (`vowDue`, `VOW_CFG.chance`), zeigt eine Tafel die Gegner der nächsten Welle (neue Typen hervorgehoben, Hinweis auf den folgenden Herrn) und bietet ohne Frist zwei von sechs Eiden oder „Weiterziehen“ an. Eide: Klingen (Schaden +40 % → Gold +100 %), Horde (+50 % Gegner → +75 %), Eisen (Leben +50 % → +90 %), Fürsten (+2 Champions → +75 %), Durst (keine Heilung in und nach der Welle außer Heiltränken → +100 %), Hast (Tempo +25 %, +1 Angreifer → +90 %); dazu 1.500–2.000 Punkte. Kein Duell unter einem Eid. Testparameter `?vow=1`. Schatten- und Tribunalwahl kommen vor der Tafel.
- **Zusatzwahlen:** Kopfgeld und gewonnene Wette geben statt einer Segenswahl einen Beutel Gold (60 × Goldfaktoren × Wellenstaffel, `EVENT_PURSE`). Die Blutreliquie gibt es nur noch einmal je Besuch (200, +125 je Kauf), die Verbotene Reliquie kostet 800, +400.
- **Segen gestutzt:** Schlächterrausch +8 → +5 % je Combo-Stufe, Erster Streich 40 → 30 %, Fallwucht 25 → 20 %, Goldgier 10 → 7 %, Blutrausch heilt ×1,5 statt doppelt; Blutschild und Sturmflug wachsen nicht mehr mit der Stufe. Abgrundsegen: Abgrundmal +6 % (statt 10), Seelenpanzer −5 % (statt 8), Ewiges Blut +20 (statt 25), Gierschlund +10 % (statt 20).
- **Waren gestutzt:** Höllenstahl +12 % (statt 20) je Stufe, Blutpakt +25 % (statt 35), Krone des Zorns +2,5 % (statt 4), Kriegsbemalung +15 % (statt 25), Steinhautsalbe −15 % (statt 20), Krähenmünze +30 % (statt 50), Geierkralle +10 % (statt 15), Blutrauschtrunk 2 Leben (statt 3), Schwur des Unbeugsamen 900 (statt 650), Bärenherz in NG+ +20 (statt 30).
- **Teurer:** Alle Waren kosten das 1,5-Fache, Heiltrank und Knochenwürfel das 1,25-Fache (`SHOP_PRICE`; Reliquien, Fluchbrecher und Kredit ausgenommen). Dazu neuer Stufen-Preisfaktor `price`: Hart ×1,2, Albtraum ×1,4, Abstieg ab Kreis IV +0,1 je Kreis.
- **Stufen:** Gold Hart ×1,25 (statt 1,5), Albtraum ×1,5 (statt 2); neue Kill-Heilung `leech` Hart ×0,75, Albtraum ×0,6. Obergrenzen der Segen und Waren steigen nur noch alle zwei Stufen (Hart +0, Albtraum +1; Abstieg höchstens +3, `CAP_GROW`).
- **Endloser Abstieg:** Gold wächst ab Kreis IV nur noch um +0,25 je Kreis (bisher +0,5 zusammen mit den Punkten), Preise +0,1, Kill-Heilung −5 Prozentpunkte je Kreis (nie unter 40 %).
- **Blutmaß:** Deckel Wellen ×2,0 Leben / ×1,45 Schaden (statt 1,5 / 1,25), Bosse ×2,2 (statt 1,6), im Abstieg je Kreis höher (`endlessCap`). Starke Waren zählen mehr (`gearW`). Erwartung an die seltenere Wahl angepasst (Hart 48 + 2,1 je Welle, Albtraum 105 + 2,3, Abstieg 48 + 57 je Kreis + 2,2 je Welle) – geschätzt, echte Erbe-Läufe justieren nach.
- **Gesicherte Stände:** NG+-Erbe und Runenstein tragen einen Balancing-Stand (`bal`); ältere werden beim Laden nachgerechnet (`rebalanceKit`), damit niemand die alten Werte mitnimmt.

### v0.9.6 – Blood Nobility Update: Die Tafel vor dem Kampf

Die Steuerungsübersicht vor der ersten Welle ist jetzt eine bebilderte Tafel mit drei Seiten – und sie startet den Lauf nicht mehr von selbst.
- **Drei Reiter:** **Dein Barbar** · **Die Feinde** · **Überleben**, blättern mit ←/→ (bzw. den Bewegungstasten), Mausrad, LB / RB oder Klick auf den Reiter. Jedes Öffnen beginnt auf Seite 1.
- **Dein Barbar:** neun Karten im 3 × 3-Raster mit Standbild aus dem Sprite-Bogen des gewählten Barbaren in seiner getragenen Farbe – Laufen & Ducken, Springen, Sturz (Sturzklinge / Erdriss / Blutbann / Raubvogelsturz, Tasten ↑ ↑ ↓), Hieb, Tritt, Blocken, Ausweichrolle, Wirbel („bei voller Energie“) und Heiltrank, jeweils mit Tastenkappen und Unterzeile. Neue kurze Unterzeilen für den Sturz je Barbar (`hero.<id>.smashSub`).
- **Die Feinde:** die vier Rollen am Beispiel der Ruinen mit Konter – Ghul (Springer, mit „!“), Kultist (Schildträger, Tritt bricht den Schild), Skelettschütze (Schütze, ducken oder blocken), Brut (Hüne, gepanzert, flackert beim roten Hieb mit „!!“). Darunter die **Warnzeichen** „!“ und „!!“ und die **Champions**: ein Kultist in Elite-Farben kündigt seine Gabe mit Siegel, Name und Leiste an – Tritt oder Sturz bricht sie ab.
- **Überleben:** Ausdauer, Energie, Combo, Wellenheilung und Gold/Heiltränke, je mit dem passenden Stück HUD (Leisten, Combo-Anzeige, Münze, Tränke); darunter **Pause & System** mit allen Tastenkappen (mit dem Controller Pause und Tastenleiste, der Rest in den Optionen).
- **Kein Autostart mehr:** Die 15-Sekunden-Leiste ist entfallen; die Tafel wartet auf **Enter**, Wirbel oder Klick auf „In den Kampf“. Esc führt wie bisher zurück, Tab zur Tastenbelegung. Aus Pause und Optionen öffnet sich dieselbe Tafel zum Ansehen.
- Neuer Helfer `drawSpriteUI` / `placeSprite` (Figur am gemessenen Umriss in eine Bildfläche stellen); `controls.rows` und `controls.tips` sind durch die neuen Texte `controls.*` ersetzt.

### v0.9.5 – Blood Nobility Update: Gestalt der Barbaren

Die Barbarenwahl führt jetzt sichtbar zu Kampfweise und Aussehen jedes Barbaren.
- **Knöpfe auf jeder Karte:** Statt des kleinen „i Kampfweise“-Links stehen unten auf allen vier Karten zwei gerahmte Knöpfe **Kampfweise** und **Gestalt**, jeweils mit Tastenkappe (I / Y bzw. G / RB, passend zum Gerät). Ein Klick öffnet den Bildschirm genau dieses Barbaren, ohne ihn zu bestätigen. Die Werte-Balken rücken dafür 4 Einheiten nach oben.
- **Gestalt (neuer Bildschirm `GUISE`):** links das animierte Porträt in der Farbe unter dem Zeiger, darunter Name, getragener Beiname und Palette, Seite n / 4 mit ◀ ▶. Rechts die **Farben des Blutes**: fünf große Plätze mit Vorschau des Barbaren, Name und Zähler „n / 5 errungen“; unter dem Zeiger steht die Herkunft der Farbe (z. B. „errungen durch die Ruhmestaten“). Darunter der **Beiname** (gilt für alle Barbaren): „keiner“ und alle errungenen im Raster, der getragene mit ◆.
- **Nichts wird gespoilert:** Nicht errungene Farben sind dunkle Plätze mit Schloss und „???“ – ohne Farbe, Name oder Bedingung; das Porträt zeigt dann nur eine Silhouette. Nicht errungene Beinamen erscheinen nur als Anzahl („??? · n weitere noch verborgen“). Die alten Hinweise beim Anwählen gesperrter Paletten (`palette.locked*`) sind entfallen.
- **Bedienung:** ←→↑↓ bewegen den Zeiger, ENTER / Hieb / Klick legt an; 1–4, Mausrad, LB / RB und ◀ ▶ wechseln den Barbaren; I / Y führt zur Kampfweise, ESC / B / G / Rechtsklick zurück zur Wahl. Die Kampfweise hat im Fuß einen Link „G – Gestalt“.
- **Barbarenwahl:** Die Farbtupfer oben auf der Karte sind entfallen; **↑/↓** wechselt weiter schnell, aber nur noch zwischen errungenen Farben (ohne Hinweis-Toast). Die Hilfezeile nennt ↑↓ und G.
- Neue feste Taste `KEYS.heroGuise` (G, Controller RB).

### v0.9.4 – Blood Nobility Update

Baals Adel erwacht: Das Blutadel-Update kam in neun Paketen – Champions mit aktiven Fähigkeiten, Schwergewichte, Hauptleute mit Leibgarde, Schattentribunal, Heimsuchungen, Blutmaß, zähere Herren, Siegesmal und der Abschluss der Ruhmestaten (jetzt 93). Vor allem ab Hart wird Baals Horde zur echten Gefahr.

Die Pakete wurden einzeln als v0.9.4 bis v0.9.13 committet und erscheinen hier und in der Chronik zusammen als v0.9.4 (siehe oben).

**Champions erwachen.** Erstes Paket des Blutadel-Konzepts: Champions setzen ihre Affixe aktiv ein, auf allen Stufen.
- **Ablauf:** Jedes Affix bekommt eine Fähigkeit (`act` in `AFFIXES`, `js/affixes.js`) mit Abklingzeit, Reichweite und Ankündigung. `affixTick` startet sie, wenn der Champion frei ist (Zustand `cast`, danach ggf. `channel`). Tritt oder Erdspalter in der Ankündigung brechen sie ab (0,6 s Taumeln, Abklingzeit neu, Zähler `affixBreaks`); andere Taumler beenden sie ohne Wirkung. Hiebe lassen ihn in Ankündigung und Kanalisierung nicht taumeln.
- **Affix-Token:** höchstens 1 / 2 / 3 Ankündigungen und Kanalisierungen zugleich (`waves.affixTokens`); Normal mild mit Abklingzeiten ×1,5 und Ankündigungen ×1,2 (`affixCd`, `affixTele`).
- **Die neun Fähigkeiten:** Blutsog (Vampirisch, heilt jetzt auch am Restschaden geblockter Hiebe), Racheglut (Rachsüchtig, Feuerring r 110 beim Fall unter 50 %), Hechtsprung (Flink, perfekter Block → 1,5 s Taumeln), nachwachsende Platten (Gepanzert, Plattenbruch → 0,8 s Taumeln), Ruf der Brut (Beschwörer, höchstens drei eigene; die Hälfte-Schwelle löst jetzt auch durch Blutung aus), Glutwurf und Glutfleck im Stand (Brennend), Schattenschritt (Schattenhaft), Schlachtruf, sichtbarer Ring, 15 % Schutz und „führungslos“ (Gebieter), Dornenhülle und Wirbel-Dornen mit 2 + 5 % Schaden (Stachelhaut).
- **Erkennbarkeit:** Affix-Siegel (5 × 5 Runen) statt der Namenszeile über dem Lebensbalken, Bodenring in Affixfarbe, Verkündung der Namen beim Erscheinen, Glyphe mit Name und Fortschrittsbalken in der Ankündigung, eigener Ton je Affix (`Sfx.affixCast`, `Sfx.affixBreak`). Hitboxen: Racheglut nutzt den Warnkreis des Feuerimps (Radius = Wirkbereich), der Glutwurf-Fleck die Breite der Glutspur, Hechtsprung und Schattenschritt den gewöhnlichen Hieb des Typs.
- **Ruhmestat:** *Unterbrecher* (Kampfkunst, Silber): 50 Affix-Fähigkeiten unterbrochen.

**Mehr Champions.** Zweites Paket des Blutadel-Konzepts: mehr und stärkere Champions ab Hart, drei neue Affixe.
- **Mindestzahl:** `waves.champMin` ab `waves.champFrom` (Normal 1 ab Welle 6, ersetzt den gezeichneten Champion; Hart 2 und Albtraum 3 ab Welle 3, auch in der Hölle). Fehlende Champions werden aus gewöhnlichen Gegnern nach den zwei leichten Springern gewürfelt.
- **Stärke je Stufe:** `champHp` / `champDmg` statt fest ×1,6 / ×1,25 (Hart ×1,8 / ×1,3, Albtraum ×2,0 / ×1,35); Champion-Chance Hart 12 %; Affixe Hart 1 (50 % 2), Albtraum 2 (25 % 3); Abklingzeiten im Albtraum ×0,85.
- **Abstieg ab Kreis IV:** Champions 3 + ⌊k/2⌋ (höchstens 6), Leben ×2,0 + 0,1 je Kreis (höchstens ×2,6), drei Affixe, Abklingzeiten ×0,85 · 0,95^k (mindestens ×0,6).
- **Neue Affixe (Pool 12):** *Eisig* (volle Treffer kühlen 2 s um 30 %, Eisnova r 120 verlangsamt 0,8 s um 60 %, ohne Schaden; neuer Zustand Kälte `p.chill` mit HUD-Plakette, das Bannsiegel schützt), *Sturmgeladen* (Blitzruf alle 8 s: ein Blitzschlag mit `BOLT`-Warnkreis auf die Stelle des Barbaren, beim Tod ein letzter; nicht in Stufen mit Blitzschlag), *Seelenband* (Geisterfaden zum nächsten gewöhnlichen Gegner, der die Hälfte jedes Treffers trägt; neues Ziel nach 4 s).
- **Gold-Ausgleich:** Champions zahlen ab Hart ×2,5 statt ×4 (`champGold`); Kopfgeld-Ziel und Schattenbarbar bleiben bei ×4. Punkte unverändert.

**Schwergewichte.** Drittes Paket des Blutadel-Konzepts: Die Schwergewichte (Rolle `heavy`) werden ab Hart zur echten Gefahr.
- **Leben und Schaden:** zusätzlich zu den Stufenwerten `heavyHp` / `heavyDmg` = Hart ×1,35 / ×1,1, Albtraum ×1,6 / ×1,15 (Normal unverändert). Champion-Schwergewichte multiplizieren das mit `champHp` / `champDmg`.
- **Standfestigkeit je Stufe** (`NG_PLUS[n].poise`): Normal wie bisher nach 2 Taumlern 1,4 s gepanzert, Hart 2 / 1,8 s, Albtraum schon nach **einem** Taumler 2,0 s.
- **Erdspalter:** Betäubung der Schwergewichte × `stunCut` (Hart 0,75, Albtraum 0,6); bei Champions zusätzlich × 0,6 wie bisher.
- **Zorn** (`wrath`, Hart unter 35 %, Albtraum unter 40 % Leben): roter Dampf, Brüllen und rötlicher Schein, Lauftempo ×1,2, Ausholen ×0,85 (`WRATH`). Hiebe und Wirbel lassen ihn nicht mehr taumeln, Tritte und der Erdspalter schon. Geprüft in `Enemy.update`, damit auch Blutung, Glut und Arena-Objekte ihn auslösen; Kopfgeld-Ziele nie.
- **Abstieg:** Kreis I–III übernehmen die Stufen, ab Kreis IV wie Albtraum, Leben +0,05 je Kreis (`ENDLESS.grow.heavyHp`).
- **Ruhmestat:** *Zornbrecher* (Kampfkunst, Bronze, ab Hart sichtbar): 50 Schwergewichte im Zorn gefällt (Zähler `wrathKills`).

**Hauptleute.** Viertes Paket des Blutadel-Konzepts: Champion-Hauptmann, Leibwache und das Ereignis Leibgarde (neue Datei `js/captains.js`).
- **Hauptmann** (ab Hart, `NG_PLUS[n].captains`): je Reich einmal in Abschnittswelle 3 (zur Hälfte) oder 4, in den Ruinen nur in 4; nie in der Welle des Schattenbarbaren (steht er noch aus, kommt der Hauptmann sicher in Abschnittswelle 3), nie bei Duell oder Leibgarde; zählt nicht zum Überraschungsbudget. Im Abstieg ab Kreis IV zwei je Reich (Abschnittswelle 2 und 4).
- **Werte:** zu 60 % ein Schwergewicht, sonst ein Schildträger des Reichs (im Höllengemäuer aus dem Pfad); Leben ×4 (Hart) bzw. ×5 (Albtraum) eines gewöhnlichen Gegners seines Typs mal `heavyHp`, Schaden ×1,4, Affixe 2 / 3 (Abstieg +1 je zwei Kreise, höchstens 4). Er erscheint nach 50–60 % der Welle durch ein schwarzrotes Portal, mit Banner „EIN HAUPTMANN NAHT“, seinem Namen (Vor- und Beiname je Reich) und Kriegshorn (`Sfx.captainHorn`).
- **Gestalt und Hitboxen:** das Champion-Bild mit Maßstab 1,2 (`drawSpriteXf`), dazu ein Kriegsbanner hinter der Schulter. Körper, Hieb (`Enemy.attackBox`, `reach`; beim Schwergewicht bis zur am Bild gemessenen Waffenspitze, `CAPTAIN_TIP`), Überkopfhieb und die festen Maße der Sonderangriffe (Schweif, Schildstoß, Wurzelwelle, Lukendeckel, Trommelwelle) wachsen mit `e.scale`. Die Dev-Hitbox-Anzeige zeigt jetzt auch den Hieb der Gegner.
- **Anzeige:** eigener Lebensbalken unten an der Stelle der Bossleiste mit Name und Affix-Siegeln; über dem Kopf nur die Siegel.
- **Leibwache:** zwei Schildträger seines Reichs (Leben ×1,3, nie Champions); solange er lebt und der Barbar fern ist, stellen sie sich zwischen beide. Fällt er, fliehen sie 1,5 s (neuer Zustand `rout`).
- **Lohn:** 2.500 Punkte × Stufe, Gold wie drei Champions, ein Heiltrank (Gürtel voll: +25 % Leben).
- **Leibgarde** (`WAVE_EVENTS.warband`, ab Hart): der Hauptmann kommt gleich zu Beginn; solange er lebt, heilen alle Nicht-Champions 2 % Leben je Sekunde (nicht verflucht oder blutend) und tragen einen Wimpel. Weniger Gegner (×0,7), Gold ×1,5, +1.500 Punkte. Doppeltes Omen mit Nebel oder Blutmond; nie mit dem Schattenbarbaren. Neues Ereignisfeld `ng` (erst ab dieser Stufe, `eventAllowed`).
- **Ruhmestaten** (Omen & Horde, ab Hart sichtbar): *Hauptmannsjäger* (Silber, 10 Hauptleute), *Unberührt vom Banner* (Gold, ohne von ihm getroffen zu werden), *Durch die Leibwache* (Silber, solange seine Leibwache steht). *Omendeuter* zählt nur Ereignisse, die es auf jeder Stufe gibt – das Ziel bleibt 11.
- **Test:** `?captain=1` bringt den Hauptmann in die erste Welle (jede Stufe), `?event=warband` die Leibgarde.

**Schattentribunal.** Paket 4b des Blutadel-Konzepts: das Ereignis Schattentribunal (`WAVE_EVENTS.tribunal`, Ablauf in `js/shadow.js`).
- **Wann** (`NG_PLUS[n].tribunal`, ab Hart; im Abstieg ab Kreis II): höchstens einmal je Durchgang bzw. Kreis, nie in den Ruinen. **Asche-Regel** (Hart, Asche-Kreise): zu Beginn jedes mittleren Reichs zu 30 % eingeplant (Abschnittswelle 3 oder 4), sonst sicher im Höllengemäuer; verdrängt andere Ereignisse seiner Welle (`tribunalPlan`). **Traum-Regel** (Albtraum, Traum- und Misch-Kreise): tritt zu 30 % an die Stelle des gewöhnlichen Schattenbarbaren eines Reichs, im Höllengemäuer sicher, und belastet das Budget wie er (`tribunalDue`). Der Hauptmann weicht ihm aus wie dem Schatten. Nie aus dem Ereignisbeutel (`own`), nicht im Doppelten Omen; der Runenstein merkt sich, ob es schon kam.
- **Ablauf:** keine Horde, die Schatten der drei anderen Barbaren in zufälliger Folge durch das schwarzrote Portal, mit Bildern, Hieb, Tritt, Wirbel und Eigenheiten ihres Vorbilds (`Shadow` mit `o.hero`). Höchstens zwei zugleich: der nächste tritt hinzu, sobald der stehende unter 35 % (Albtraum 50 %) Leben fällt oder nach 25 s (20 s), steht keiner mehr, sofort (`tribunalTick`). Gemeinsames Token: immer greift nur einer an, der andere hält Abstand. Leben ×0,65 (Albtraum ×0,8) eines gewöhnlichen Schattens; Gegner-KI der Stufe (Albtraum: Albtraum-KI). Über dem Kopf steht der Name des Vorbilds.
- **Lohn:** Gold wie je ein Schatten, +3.000 Punkte, statt der Zusatzwahl je Schatten eine **seltene Segenswahl** („Schattengabe“).
- **Ruhmestaten** (Asche & Traum, ab Hart sichtbar): *Vor dem Tribunal* (Silber), *Alle Spiegel* (Gold, Beiname „Der Spiegelbrecher“: mit jedem der vier Barbaren), *Unberührt vom Tribunal* (Gold, ohne Treffer eines Schattens). *Unberührt vom Schatten* bleibt beim eigenen Schatten, der Gruß der Tribunal-Schatten zählt für das Geheimnis. Neue Zähler `tribunals` (gesamt und je Barbar).
- **Test:** `?tribunal=1` bringt das Tribunal in die erste Welle (jede Stufe), `?event=tribunal` ebenso. Die Dev-Hitbox-Anzeige zeigt jetzt auch Hieb, Tritt und Wirbel der Schatten.
- **Behoben:** Ein Duell in Abschnittswelle 4 verdrängte den noch ausstehenden Hauptmann des Reichs (etwa jedes zehnte Reich ohne Hauptmann); es geht jetzt zurück in den Beutel (`captainLast`). Buch der Gefallenen, Seite Schicksal: etwas engere Zeilen für 13 Ereignisse.

**Heimsuchungen.** Paket 5 des Blutadel-Konzepts: Heimsuchungen je Reich (neue Datei `js/hauntings.js`).
- **Am Tor:** Ab Hart trägt jedes Tor beim Würfeln des Angebots eine Heimsuchung – eine Regel für alle Wellen des Reichs dahinter, nie im Bosskampf. Die Plakette zeigt Siegel, Name und 1–3 Schädel (Gefahr); steht der Barbar am Tor oder liegt die Maus darauf, auch die Regel und den Lohn. Zwei Tore tragen möglichst verschiedene. Der Knochenwürfel würfelt sie mit neu; ein Trugportal lügt nur über das Reich, die Heimsuchung gehört zum Tor und stimmt.
- **Wie viele** (`NG_PLUS[n].haunts` / `hauntRuins`): Hart je Reich eine, die Ruinen bleiben die Atempause; Albtraum alle fünf Reiche (die der Ruinen am Tor beim NG+-Start). Endloser Abstieg: Kreis I–III wie die Stufen, ab Kreis IV zwei je Reich und eine in den Ruinen, ab Kreis VIII je Tor mindestens eine mit Gefahr ≥ 2. Ausgeschlossen ist, was die Stufe ohnehin bringt (Gewitterhimmel bei Blitzschlag, Ruhelose Tote bei Aschegängern).
- **Die zwölf:** *Eisenhaut* (1: alle Schildträger tragen zwei Gepanzert-Platten, Tritt bricht sie), *Ruhelose Tote* (1: 30 % Aschegänger), *Gewitterhimmel* (1: Blitzschlag samt Wetterleuchten), *Dichte Reihen* (2: zwei Gegner mehr zugleich, Nachschub ×0,8), *Blutdurst* (2: Gegner heilen sich um 25 % des Schadens, den sie anrichten – auch Schützen und geblockte Hiebe), *Fürstenblut* (2: Champion-Chance +0,15, Hauptmann +1 Affix), *Kolossnacht* (2: ein Schwergewicht mehr je Welle, Zorn ab 50 %), *Aschenregen* (2: alle 7 s 2–3 angekündigte Glutflecken), *Rote Stunde* (2: rote Hiebe +0,15), *Mondlose Nacht* (3: keine Heilung nach der Welle, Kill-Heilung +3), *Rudelzeit* (3: ab Abschnittswelle 2 jede Welle ein Rudel, auch in den Ruinen), *Kriegszug* (3: die Leibgarde kommt sicher, einmal, in einer anderen Welle als der feste Hauptmann).
- **Lohn:** Gold und Punkte +15 / 30 / 50 % je Gefahr 1 / 2 / 3 (mehrere addieren sich; im Abstieg zusätzlich mal Fluchfaktor), solange die Heimsuchung wirkt.
- **Anzeige:** Banner beim Betreten des Reichs, Siegel im HUD neben der Wellenanzeige, Zeilen im Pausemenü (am Tor je Portal), Einträge im Status (Reiter Blutsegen). Der Runenstein sichert die Heimsuchungen des Angebots; ältere Runensteine würfeln sie nach.
- **Ruhmestaten** (Zerbrochene Reiche & Arena, ab Hart sichtbar): *Heimgesucht* (Gold, Beiname „Der Heimgesuchte“: jede der zwölf einmal bis zum Herrn ihres Reichs überstanden), *Drei Schädel* (Silber: ein Reich mit Gefahr 3 bis zu seinem Herrn). Neuer Zähler `haunt` je Heimsuchung im Buch der Gefallenen.
- **Test:** `?haunt=ashfall` bzw. `?haunt=ashfall,ironskin` legt die Heimsuchungen jedes Tors und des ersten Reichs fest (jede Stufe, ohne Ausschlüsse). Im Dev-Menü (Reiter Zufall) lässt sich jede Heimsuchung für das laufende Reich an- und abschalten.

**Blutmaß.** Paket 6 des Blutadel-Konzepts: Das Blutmaß wirkt, neue Grundzahlen für Hart und Albtraum.
- **Blutmaß** (`js/might.js`): P = Segenstufen (seltene doppelt) + Warenstufen + (Lebensmaximum − Startwert) / 20. Erwartung P_ref, aus der Wirtschaft im Code geschätzt (Pflicht-Segen, seltene Segen nach den Bossen, Warenkäufe aus dem Gold je Durchgang): Hart 60 in Welle 1, +2,6 je Welle; Albtraum 130, +2,8; Endloser Abstieg ab Kreis II 60 + 70 je weiteren Kreis, +2,7 je Welle. Die bisherigen Arbeitswerte (40/70, +1,2) lagen unter dem, was ein gewöhnlicher Build mitbringt.
- **Wirkung in den Wellen:** Überschuss E = P − P_ref hebt Leben um 1,2 % und Schaden um 0,6 % je Punkt (höchstens ×1,5 / ×1,25, nie unter 1). Gewöhnliche Gegner, Beschworene, Leibwachen und Gefahren (Blitze, Zwischenfälle, Arena-Objekte) voll; Champions, Schwergewichte, Hauptleute und Schatten (auch die des Tribunals) nur mit dem halben Überschuss (höchstens ×1,25 / ×1,125). Bosse und ihr Gefolge bleiben unberührt (folgt in Paket 7).
- **Grundzahlen:** Hart Leben ×1,6 → ×1,75, Schaden ×1,35 → ×1,45, ab Welle 11 ein Angriffs-Token mehr (`tokensLate`); Albtraum ×2,3 → ×2,6 und ×1,7 → ×1,85. Bosse unverändert. Kreis II übernimmt Hart, die Kreise ab IV rechnen vom neuen Albtraum aus weiter.
- **Dev-Menü:** Reiter Blutmaß mit eigener Zeile für Sondergegner.

**Zähere Herren.** Paket 7 des Blutadel-Konzepts: Blutmaß, Grundleben und Teilheilung für die Bosse (keine neuen Angriffe).
- **Blutmaß am Boss:** `startBoss` gibt die Faktoren aus `Might.measure('boss')` an den `Boss`-Konstruktor: Leben × (1 + 0,015 · E), höchstens ×1,6; Schaden wie in den Wellen (höchstens ×1,25). Wirkt auf `N.hp`/`N.dmg` und damit auch auf Hydraköpfe und Tritt-Schaden; der Phasenschutz bleibt, keine Phase wird übersprungen. Gefolge und Echos ohne eigenes Blutmaß.
- **Grundleben:** `bossHp` Hart 1,6 → 1,8, Albtraum 2,3 → 2,6; im Endlosen Abstieg ab Kreis IV weiter ×1,3 je Kreis. `bossDmg`, Pausen und Ausholen unverändert.
- **Teilheilung** (`bossHeal`): vor jedem Herrn wird nur ein Anteil des fehlenden Lebens geheilt – Normal 1 (voll), Hart 0,6, Albtraum 0,4, Abstieg ab Kreis IV 0,3. Das Boss-Banner nennt die Regel in einer eigenen Zeile.
- **Ruhmestat** *Am seidenen Faden* (Kniffe der Herren, Silber, ab Hart sichtbar): einen Herrn besiegen, obwohl der Kampf mit weniger als 30 % Leben begann.
- **Dev-Menü:** Reiter Blutmaß zeigt für die Herren Leben und Schaden.

**Siegesmal.** Paket 8 des Blutadel-Konzepts: Siegel je Stufe am Barbaren.
- **Daten:** je Barbar `baal = [Normal, Hart, Albtraum]` (Baal-Stürze je Stufe, gezählt in `Stats.cleared`) und `deep` (tiefster Abstiegs-Kreis, beim Kreiswechsel und am Laufende) im Buch der Gefallenen; Export und Import nehmen beide mit.
- **Rückwirkend** (einmalig, `sealMigrate`): Einträge der Ruhmeshalle mit Barbar ergeben aus `clears` ≥ 1 / 2 / 3 (bzw. einem wahren Ende) die Siegel Normal / Hart / Albtraum – ein Erbe-Start zählt die übersprungenen Stufen mit; die Abgrund-Tafel ergibt den tiefsten Kreis; ein Barbar mit Siegen, aber ohne Siegel, bekommt das Normal-Siegel. Ein Import trägt seine Siegel genauso nach.
- **Anzeige:** drei kleine Siegel in Stufenfarbe (Gold, Aschstahl, Blutrot) auf der Barbarenkarte unter der Tastenkappe, darunter die römische Ziffer des tiefsten Kreises; Hart- und Albtraum-Siegel bleiben ein Umriss mit „?“, bis die Stufe erreicht ist. Die Zeile unter den Karten nennt „Baal gestürzt: Normal · Hart“. Dazu hinter dem Namen im Statistik-Reiter Barbaren und hinter dem Grad im Status (Reiter Meisterschaft).
- **Ruhmestaten** (Barbaren & Meisterschaft): *Drei Siegel* (Gold, Beiname „Dreifach gesiegelt“: ein Barbar trägt alle drei Siegel), *Bund der Albträume* (Gold, ab Albtraum sichtbar: alle vier Barbaren tragen das Albtraum-Siegel). Beide fallen nach der Migration auch rückwirkend.

**Ruhmestaten des Blutadels.** Paket 9 des Blutadel-Konzepts: Abschluss der Ruhmestaten. Die 13 neuen Taten kamen mit ihren Paketen; jetzt 93 Taten, 15 / 47 / 31 in Bronze / Silber / Gold, 15 Beinamen.
- **Palette Blutgold:** verlangt jetzt 46 Taten (die Hälfte, abgerundet) statt 35. Wer sie mit einem älteren Stand schon hatte, behält sie: Speicher `baalbarian.deeds` jetzt `v: 2` mit dem Vermerk `gold`, gesetzt beim ersten Laden eines `v: 1`-Stands mit mindestens 35 Taten; ein Import älterer Exportdateien trägt ihn genauso nach.
- **Rückwirkend:** Alle neuen Zähler-Taten (Vor dem Tribunal, Alle Spiegel, Hauptmannsjäger, Unterbrecher, Zornbrecher, Heimgesucht, Drei Siegel, Bund der Albträume) fallen beim Start aus dem Buch der Gefallenen nach und zählen auch im Endlosen Abstieg.

### v0.9.3 – Endless Descent: Die Vier erheben die Stimme

Barks: Der gespielte Barbar sagt zu wenigen, gewichtigen Anlässen einen kurzen Satz, der über der Figur mitwandert.
- **Vier Anlässe:** der Herr eines Reichs fällt (`boss`), ein Reich wird zum ersten Mal mit diesem Barbaren betreten (`realm`), dem Tod entronnen durch Unbeugsam oder Phönixfeder (`revive`), ein Kreistor des Endlosen Abstiegs durchschritten (`circle`).
- **Vier Stimmen:** Korvan wortkarg, Grakhul höhnisch, Vesh’kar gelehrt, Rhazka tierhaft. Je Anlass drei Zeilen je Barbar, höchstens 40 Zeichen, reihum über `rotaNext` (`bark.<held>.<anlass>`, 52 Zeilen je Sprache).
- **Heimat:** Im Reich seiner Sage hat jeder Barbar einen eigenen Satz (`bark.<held>.home`): Korvan in den Blutruinen, Grakhul auf dem Feld der Gefallenen, Vesh’kar im Totenmoor, Rhazka in den Schwarzen Stollen.
- **Zurückhaltung:** Ein Bark wartet, bis kein Banner mehr steht und kein Herr in der Arena ist, und verfällt nach 12 Sekunden Warten; im Bosskampf selbst fällt keiner (`revive` entfällt dort). „Einmal je Reich und Barbar“ nutzt den Merker der Meisterschaft (`realmXp`), also kein neuer Speicherstand; in Testläufen fällt dieser Bark deshalb nicht.
- **Technik:** `bark()` / `updateBark()` in `js/game.js`, `drawBark` in `js/render.js`; gemerkt wird `{ key, i }`, damit der Sprachwechsel stimmt.

### v0.9.2 – Endless Descent: Sagen der gefallenen Reiche

Die Vorgeschichte zum Nachlesen: ein neunter Reiter **SAGEN** im Buch der Gefallenen, der sich beim Spielen füllt.
- **Fünfzehn Seiten:** je Reich eine (links die Sage des Reichs und sein Herr, rechts die vier Gegner mit je einem Satz), dann **Die Vier** (die Barbaren) und **Der Abgrund**. Blättern mit **↑/↓** oder ◀ ▶ wie im Bestiarium.
- **Freischaltung ohne neuen Speicherstand** (`Lore` in `js/stats.js`, liest nur vorhandene Zähler): Reich ab dem ersten Betreten (die Blutruinen immer), Gegner wie im Bestiarium, der Name des Herrn ab der ersten Begegnung, seine Sage erst nach dem ersten Sieg, Barbar ab dem ersten Lauf. Verdecktes zeigt `???` oder einen verhüllten Satz.
- **Der Abgrund:** vier Absätze, der erste ab dem ersten Abstieg, die weiteren ab Kreis II, IV und VIII (`LORE_ABYSS`).
- **Kanon:** Der rote Mond ist Baals offenes Auge. Der Thron ist nur ein Deckel: Darunter liegen ältere Höllen, in denen Baal schon einmal fiel und wiederkam. Jeder Barbar stammt aus einem gefallenen Reich – Korvan war der letzte Wächter der Blutruinen, Grakhul der letzte Lebende auf dem Feld der Gefallenen, Vesh’kar ein Blutrufer vom Ufer des Totenmoors, Rhazka Grubenkämpferin der Schwarzen Stollen.
- **Texte:** 86 Einträge je Sprache (`lore.realm.*`, `lore.foe.*`, `lore.boss.*`, `lore.hero.*`, `lore.abyss.1–4`), Englisch sinngemäß neu geschrieben. Gezeichnet in `drawStatsLore` (`js/render.js`).

### v0.9.1 – Endless Descent: Stimmen der Nacht

Mehr Stimme für die Nacht: neue Sprüche, Todeszeilen und Händlergrüße in beiden Sprachen, dazu ein Feinschliff an 22 vorhandenen Zeilen.
- **Sprüche je Stufe:** je Reich drei Wellen-Sprüche für die Aschenacht und drei für Baals Traum (`lines.<reich>.ash` / `.dream`; die Ruinen haben je vier, zusammen 80 je Sprache). Gewählt wird über `runTier().look` wie beim Reichsbanner, also gleich in Hart, Albtraum und den Kreisen des Endlosen Abstiegs; der Aschentraum zieht aus beiden Listen (`waveLines`, `js/waves.js`).
- **Mehr Platz für Sprüche:** Ab der ersten Stufe (und im Abstieg ab Kreis II) entfallen die Lernhinweise der Ruinen, in den übrigen Reichen bleibt nur der erste; die Abschnittswellen 2 und 3 zeigen dann Sprüche. Die Boss-Ankündigung bleibt.
- **Reihum statt immer gleich:** Sprüche wechseln sich ab (`rotaNext`), statt über `n % length` fast immer dieselbe Zeile zu zeigen – auch auf Normal. Kein Zufall: Der Startpunkt wandert mit der Zahl der Läufe.
- **Zeile im Todesbild:** unter „DU BIST GEFALLEN“ ein Satz zum Reich des Todes (`over.lines.<reich>`, im Abstieg ab Kreis II auch `over.lines.abyss`) oder ein Tipp (`over.tips`, im Abstieg auch `over.tips.endless`). In den ersten Läufen überwiegen Tipps; wer aufgibt, bekommt nur Tipps.
- **Händler:** Grüße je Reich (`shop.greet.<reich>`), je Stufe (`.ash`, `.dream`) und am Kreistor (`.gate`), doppelt gewichtet gegenüber dem allgemeinen Vorrat (`merchantGreets`, `js/shop.js`).
- **Feinschliff:** Das Leitwort „Hunger“ bleibt nur bei Vharog; neue Untertitel für Schwarze Stollen, Krähenfriedhof und Höllengemäuer, einzelne Sprüche und englische Zeilen sinngemäß neu gefasst.

### v0.9.0 – Endless Descent: Der Endlose Abstieg

Der zweite Wellenmodus ohne Ende: Nach Baal geht es hinab in einen tieferen Kreis, und alles beginnt von vorn, nur härter (siehe [Endloser Abstieg](#endloser-abstieg)). Neues Update „ENDLESS DESCENT“ mit eigener Banderole und Gruppe in der Chronik.
- **Kreise:** Kachel „Endloser Abstieg“ offen nach dem ersten Sieg über Baal (Buch der Gefallenen). Kreis I–III wie Normal, Hart und Albtraum, ab IV wachsende Werte und wechselnde Regelwerke Asche, Traum und ab VIII Aschentraum (neue Abstraktion `runTier()`/`circleTier()` in `js/config.js` statt `ngOf(g.ng)`). `g.wave` bleibt die Welle im Kreis, `absWave()` die durchgehende für Anzeige, Punkte, Gold und Rekorde. Thron-Banner, Kreisbonus 10.000 × Kreis × Punktefaktor, seltene Segenswahl, Händler und rot übertöntes Tor in die Ruinen, Kreis-Banner mit römischer Ziffer und Spruch.
- **Herren und Wellen:** Entfesselt ab Kreis III in jedem Regelwerk, Gefolge ab IV (zwei Begleiter, sonst schnellere Hiebe), Schattenbarbar bei Baal nur in Traum-Kreisen; Ereignisse in den Ruinen ab II, Doppeltes Omen in jedem Reich in Traum-Kreisen ab V. Gesicht des Aschentraums (schwarze Asche, Wetterleuchten, Blutnebel), Musik einen Halbton tiefer und verstimmt, Tempo ab IV +3 % je Kreis.
- **Flüche und Zehnt:** Fluchwahl „Baals Tribut“ vor jedem Abstieg (drei Flüche, verschärfte Stufe 2, +20 % Punkte je Stufe) oder Baals Zehnt (−15 % Lebensmaximum, Untergrenze 40 %). Vier Abgrundsegen ohne Obergrenze (Abgrundmal, Seelenpanzer, Ewiges Blut, Gierschlund), je Kreis einer. Mehr als zehn Stufen stehen als Zahl statt als Kästchen.
- **Spielstände und Wertung:** eigener Runenstein (`baalbarian.checkpoint.endless`) mit Fortsetzen-Menü, Abgrund-Tafel in der Ruhmeshalle mit Reitern (`baalbarian.scores.endless`, Export `version: 6`), Block „Abstieg“ im Buch der Gefallenen, Kreisfaktor der Meisterschaft. Außerdem: Meisterschafts-EP merken sich die Hochwassermarke je Lauf (bis zu acht Läufe) statt nur des letzten.
- **Der Abgrund und Lohn der Tiefe:** neun Ruhmestaten in einer neuen, bis zum ersten Abstieg verhüllten Gruppe, Beiname Abgrundgänger, Abgrund-Siegel im Titelbild, glimmende Rahmen auf der Abgrund-Tafel, Palette „Abgrund“ für alle vier Barbaren (acht neue Bögen `*-abyss*.png`). Die Blutarena-Taten Geizkragen, Asket, Verdorben bis ins Mark und Wanderer ohne Wiederkehr zählen im Abstieg nicht; die Trophäe im Titelbild verlangt nur die Gold-Taten der Blutarena.

### v0.8.14 – Scars of Mastery: Ruhmestaten

Die Kachel „Ruhmestaten“ ist offen: 71 Taten in neun Gruppen, Beinamen und zwei neue Paletten als Lohn (siehe [Ruhmestaten](#ruhmestaten)).
- **Taten:** 13 in Bronze, 36 in Silber, 22 in Gold – vom ersten Blut bis zum zerschlagenen Thron, je Herr ein Kniff (zehn Schädel zum Blutgötzen zurücktreten, Vharog dreimal gegen die Wand, Hrimgar ohne Einfrieren, Malakar ohne Treffer auf ein Trugbild, Baals Schwertgestalt ohne Treffer …), Kampfkunst, Omen, Askese (Geizkragen, Asket), Barbaren und Meisterschaft, Asche & Traum, Reiche & Arena und fünf Geheimnisse. Neues Modul `js/deeds.js`, Speicher `baalbarian.deeds`: Zähler-Taten lesen das Buch der Gefallenen, Ereignis-Taten hängen an Kampf, Bossen, Händler, Segenswahl, Arena-Objekten und Schattenbarbar; der Laufzustand wandert mit in den Runenstein.
- **Bildschirm:** Reiter je Gruppe, Zeilen mit Symbol, Rang, Bedingung, Fortschritt und Datum. Herren-Kniffe bleiben verhüllt bis zur ersten Begegnung, Hart und Albtraum bis zur Stufe, Geheimnisse zeigen eine Andeutung. Auch aus der Pause erreichbar.
- **Meldung:** Plakette unter den Vorräten (nach einer Grad-Meldung), Gong `Sfx.deed` (auch im Soundeffekt-Export, drei Ränge); neue Taten als Zeile auf Game Over und Sieg.
- **Lohn:** elf Beinamen (Ruhmeshalle, klein unter dem Namen), Paletten Knochenweiß und Blutgold für alle vier Barbaren (16 neue Bögen `*-bone*.png` und `*-gold*.png` aus dem Sprite-Generator), Trophäe im Titelbild, sobald alle Gold-Taten errungen sind.
- **Außerdem:** neuer Zähler „Geschosse zurückgetreten“ in der Statistik, Exportformat `version: 5` mit Ruhmestaten und Beinamen, „Ruhmestaten zurücksetzen“ im Zurücksetzen-Menü, Reiter „Taten“ im Dev-Menü. Testläufe zählen nie; der Altstand wird beim ersten Start nachträglich gutgeschrieben.

### v0.8.13 – Scars of Mastery: Die Kampfweise auf einen Blick

Die Infoseite „Kampfweise“ ist aus der Barbarenwahl jetzt direkt erreichbar, nicht nur über Taste I / Y oder Rechtsklick.
- **Link auf jeder Karte:** unter den Werte-Balken steht ein „i Kampfweise“-Link (hebt sich unter dem Zeiger hervor). Ein Klick öffnet die Kampfweise genau dieses Barbaren, ohne ihn schon zu bestätigen; von dort geht es mit ENTER in den Kampf oder mit ESC zurück zur Wahl. Ein Klick auf die übrige Karte wählt den Barbaren wie bisher.
- Das Raster der Karten (Porträt, Name, Waffe, Eigenheiten, Werte) ist dafür 8 px nach oben gerückt.

### v0.8.12 – Scars of Mastery: Narben im Kampf

Die Meisterschaft ist jetzt auch mitten im Lauf zu sehen, nicht erst in der Abrechnung.
- **Erfahrungsleiste:** schmale Leiste unter der Energieleiste (Grad-Winkel als Symbol), daneben „EP / benötigt“ zum nächsten Grad, ab Grad 100 Ruhmessterne und EP zum nächsten Stern (goldene Füllung). Gezählt werden die gespeicherten EP plus die EP dieses Laufs (mit Faktor der Stufe, ohne schon per Runenstein verbuchte doppelt zu zählen); die Leiste blitzt kurz, wenn EP dazukommen. Im Übungslauf (`?wave=`) ausgeblendet.
- **Aufstieg im Lauf:** Wird ein neuer Grad erreicht, erklingt der Aufstiegs-Amboss (Gezeichnet auf Grad 100 mit eigenem Klang), über dem Barbaren steigt „GRAD n“ auf, und unter den Vorräten erscheint für einige Sekunden eine Meldung mit der neuen Narbe (Barbaren-Narben und Startvorteile bevorzugt) und dem Hinweis, dass sie ab dem nächsten Lauf brennt. Ab Grad 100 meldet sie neue Ruhmessterne.
- **Wappen:** Zahl und Rahmenfarbe folgen dem erreichten Grad; ein goldener Winkel oben auf dem Schild zeigt, dass im Lauf aufgestiegen wurde, während der Meldung pulsiert der Rahmen. Die Narben des Laufs bleiben beim Startgrad (Status-Reiter **Meisterschaft**), die Abrechnung am Laufende zeigt weiter „GRAD a → b“.

### v0.8.11 – Scars of Mastery: Das Lied des roten Mondes

Das Storybild nach der Barbarenwahl („Tausend Jahre schlief Baal …“) hat eine eigene Musik.
- **Vorspiel:** eigenes Thema in a-phrygisch, langsam und schwer (56 BPM, ein Takt ≈ eine Zeile). Es beginnt mit Herzschlag-Trommel, tiefem Bass und leisem Grabchor; mit jeder Zeile kommt eine Schicht dazu: Streichertremolo und Totenglocke, eine kriechende Halbton-Melodie (A–B♭) mit Trommelwirbeln, Nebelhörner, zuletzt bei „Steig hinab. Stürz den Blutgott.“ Bläser-Akkordstöße, ein hoher Chor und Kriegstrommeln.
- Die Musik folgt den Seiten: Vorspulen mit ENTER zieht sie mit, ESC oder das Ende blendet sie aus, danach bleibt die Grund-Drohne. Der Omen-Gong beim Öffnen bleibt als Auftakt.
- Im Musik-Export (`tools/music-export.html`) als „Vorspiel: Der rote Mond“.

### v0.8.10 – Scars of Mastery: Das neue Hauptmenü

Das Hauptmenü ist keine schlichte Liste mehr, sondern eine Tafel aus Kacheln – und zeigt schon, was noch kommt.
- **Kacheln mit Symbolen:** oben die großen Modus-Kacheln (Fortsetzen bei bereitem Runenstein, **Blutarena**, **Blutsaga**, **Endloser Abstieg**), darunter fünf kleine Menü-Kacheln (Ruhmeshalle, Ruhmestaten, Meisterschaft, Statistik, Optionen), jede mit eigenem Pixel-Symbol auf durchsichtigem Grund. Die Kacheln sind nur leicht getönt, die Titel-Szene scheint durch; die gewählte leuchtet in Bronze, hinter dem Symbol glimmt Glut. Die Menü-Reihe steht schmal in der Mitte, so bleiben die Barbaren der Titel-Szene links und rechts frei.
- **Steuerung in den Optionen:** Die Steuerungsübersicht hat keine eigene Kachel mehr; sie steht als **Steuerung …** in den Optionen (aus Hauptmenü und Pause), zurück geht es in die Optionen. In der Pause bleibt sie zusätzlich direkt erreichbar.
- **Blutarena:** der Wellenlauf heißt auf seiner Kachel jetzt Blutarena, wie es das 2.0-Konzept neben der **Blutsaga** vorsieht, dem kommenden Sidescroller-Modus.
- **Versiegelte Kacheln:** Blutsaga (Baalbarian 2.0), Endloser Abstieg und Ruhmestaten stehen ausgegraut mit Schloss und Banderole „BALD“. Meisterschaft und Statistik verschwinden nicht mehr, bis sie freigespielt sind: Sie warten ausgegraut mit Schloss und öffnen sich, sobald ein Barbar Erfahrung hat bzw. dein erster Lauf geendet hat. Gesperrte Kacheln lassen sich anwählen, aber nicht öffnen (Verweigert-Ton, „Noch versiegelt“).
- **Beschreibungszeile** unter den Kacheln: kurz, was die gewählte Kachel bietet, bei gesperrten die Bedingung.
- **Bedienung:** Pfeil- oder Bewegungstasten innerhalb der Reihe, ↑/↓ wechselt die Reihe (zur Kachel, deren Mitte am nächsten liegt), Mausrad blättert durch alle Kacheln, Zeiger und Klick wie gewohnt.

### v0.8.9 – Scars of Mastery: Der Wagen des Händlers

Der Händler zeigt nicht mehr alles auf einmal. Damit nicht jeder Lauf mit denselben Käufen beginnt, legt er bei jedem Besuch nur eine Auswahl aus, und sein Wagen ist deutlich voller (64 statt 38 Waren).
- **Auslage:** je Besuch Vorräte 6, Rüstzeug 5, Arkana 5, Höllenwaren 5 Plätze. Heiltrank, Knochenwürfel und Blutreliquie (in Albtraum die Verbotene Reliquie) liegen immer aus. Gezogen wird gewichtet: besessene, noch steigerbare Waren ×2, die Auslage des letzten Besuchs ×0,5. Ausverkauftes, fremde Barbarenwaren und Waren anderer Stufen fehlen. Runenstein und „Speichern & Beenden“ sichern die Auslage; ältere Runensteine würfeln beim Fortsetzen neu.
- **Knochenwürfel im Laden:** einmal je Besuch **R** / **RB** oder ein Klick auf die Zeile unten rechts: neue Auslage für einen Würfel (das eben Gezeigte kommt kaum wieder).
- **Neue Vorräte:** Wetzstein (+20 % gegen Champions und Bosse), Knochenamulett (erster voller Treffer je Welle und Bosskampf), Wutelixier (+40 % Wut), Eiserne Ration (+30 % Ausdauer-Erholung), Schattenöl (Rolle 0,1 s länger unverwundbar).
- **Neues Rüstzeug:** Wolfspelzmantel (Geschosse −12 % je Stufe), Trophäengürtel (+10 % gegen Champions und den Schattenbarbaren), Schildbuckel (Block stößt zurück, perfekter Block lässt länger taumeln), Kriegerzopf (Kombo übersteht volle Treffer, mit Blutrhythmus höchstens 80 %).
- **Neue Arkana:** Krähenkarte (+1 Platz je Reiter, sofort), Feilschmünze (−5 % je Stufe), Ahnenschädel (erster Wurf jeder Segenswahl umsonst; ursprünglich als vierte Segenskarte gedacht, die passt bei 960 px Bildbreite nicht), Schlachtgesang (+15 Wut zu Beginn jeder Welle und jedes Bosses).
- **Barbarenwaren** (nur für den eigenen Barbaren): Korvan Fechterhandschuh (Riposte) und Sturmriemen (Klingensturm +1 Treffer), Grakhul Spaltkeil (Endschlag) und Eisenwille-Gurt (Eiserner Wille, Untergrenze ×0,25), Vesh’kar Hexenknochen (Fluchbruch) und Ernte-Phiole (Heilung je Fluchbruch), Rhazka Aderlasser (Blutung) und Witterungskraut (Tempo je Raserei-Stufe).
- **Neue Höllenwaren:** Erdungsrune (Blitze −50 %) und Aschenurne (35 % weniger Aschegänger) nur in Hart; Wucherbrief (Kredit: Gold sofort, beim nächsten Händler +30 % zurück, Fehlbetrag kostet Lebensmaximum); in Albtraum Fluchbrecher (löst einen Fluch, nur mit Fluch) und Traumfänger (Pulshiebe härter).
- **Abgleich:** Wirbelkette wirkt bei Rhazka auf die Bohrstrecke (eigener Text), Sturmrune gibt Vesh’kar Sog-Reichweite statt Wirbelschaden, Bebenstein gibt am Minimum der Abklingzeit doppelten Schaden statt nichts, Bärenherz in NG+ +30, Höllenwaren der Hart-Stufe kosten in Albtraum 25 % mehr.
- **Behoben:** Eisenarmschienen drückten die Blockkosten mit Bollwerk fast auf 0 (jetzt Untergrenze wie die Segen), Wolfsläufe nutzen die Rollen-Untergrenze der Segen, Bossgold und das Ei des Drachenhorts beachten Geierkralle bzw. Krähenmünze.
- **Entwicklermodus:** „Händler: volles Sortiment“ und „Händler: neue Auslage“ im Reiter Vorräte.

### v0.8.8 – Scars of Mastery: Der Mantel aus Ratten

Der Kampf gegen den Rattenkönig ist neu aufgebaut: Statt eines Gehackes am Arenarand gibt es jetzt einen klaren Wechsel aus Mantel und Fenster.
- **Mantel aus Ratten:** Im vollen Mantel ist er unverwundbar: kein Schaden, keine Wut, nur ein dumpfer Schlag und ein Hinweis. Damit daraus kein Leerlauf wird, schiebt er im vollen Mantel höchstens einen Angriff ein, dann schickt er den Teppich. Es fallen keine Ratten mehr bei jedem Treffer ab, und die Heilung je Ratte entfällt.
- **Der Rattenteppich ist ein Stück Mantel:** Schickt er ihn los, schrumpft der König (die drei Sprite-Größen) und ist verwundbar (ein fahler Schein am Leib zeigt es); die geteilten Könige nehmen ohne Mantel ×1,25. Der Teppich läuft zur Wand, wimmelt dort 0,5 s und kehrt langsamer zurück – zweimal springen. Es trifft der ganze Pulk, wer am Boden steht: über den hinlaufenden Teppich reicht ein Sprung aus dem Stand, über den langsameren Rückweg braucht es den Doppelsprung oder einen Sprung ihm entgegen. Beim Wenden drehen die Ratten auf der Stelle um. Es ist immer nur ein Teppich unterwegs.
- **Zerquetschen:** Erdspalter jeder Form, Erdriss, Wirbel, Seelensog und der brennende Bannkreis vernichten den Teppich (+12 Wut), im Bannkreis steht er still. Der König zuckt zusammen und schickt in diesem Fenster keinen weiteren Teppich; offen bleibt er höchstens 3 s (Phase 2: 2,5 s), dann ruft er neue Ratten.
- **Schmerzgrenze:** Niederprügeln lässt er sich nicht. Hat er in einem Fenster 6,5 % seines Lebens eingesteckt (frühestens nach dem zweiten Treffer), kehrt der Teppich um („DIE RATTEN KEHREN UM“), hält 0,3 s inne und hetzt heim. Nach 17 % ruft er sofort, auch mitten im Ausholen. Im Ruf (1 s) steigen die Ratten schon an ihm hoch und Hiebe prallen ab; am Ende bricht ein Rattenschwall aus dem Boden und stößt weg, wer noch am Boden neben ihm steht (springen oder zurückweichen). Ein Fenster kostet ihn so rund 10–15 % der Leiste, mit zerquetschtem Teppich knapp 20 %.
- **Nachzügler:** Schließt sich der Mantel, passen nicht alle Ratten hinein. Kehrt der Teppich heim, bleibt eine Pestratte übrig (frühestens 4 s nach der letzten, damit schnelle Runden keine Flut bringen); nach dem Ruf kommen so viele, bis zwei leben. Sie erscheinen im Portal 260 px im Rücken des Barbaren (ist dort die Wand, auf der Seite des Königs), haben 70 % Leben (zwei Hiebe Korvans) und beißen mit Fäulnis. So gibt es auch im geschlossenen Mantel etwas zu treffen, und der Wirbel lädt sich rund anderthalbmal so schnell auf. In Phase 2 lebt höchstens eine.
- **Stellung:** Das Wälzen endet ein Stück hinter dem Barbaren statt an der Wand; steht er an der Wand, rückt er erst zur Mitte.
- **Phase 2:** Die Teilung bleibt, aber als ein Duell zur Zeit: Der König am Zug schickt gleich seinen Teppich, greift an und ist als einziger offen, der andere lauert unverwundbar im Mantel. Der Zug wechselt erst, wenn sein Mantel wieder voll ist. Statt nach 10 s vereinen sich beide nach vier Zügen (jeder zweimal), also nie mitten in einem Fenster.
- **Erwacht:** Der Teppich wendet ohne Pause und kehrt doppelt so schnell zurück.

### v0.8.7 – Scars of Mastery: Der Boden bricht auf

Die Arena-Objekte lagen bisher fast immer am Rand: Sie mussten mindestens 300 px vom Barbaren entfernt stehen, das Bild ist aber nur 960 px breit – also landeten sie im Portalstreifen am Bildrand oder ganz außerhalb des Bildes. Jetzt stehen sie mitten im Kampf und treten auch so auf.
- **Platzierung:** Das erste Objekt steht 150–280 px neben dem Barbaren (Seite gewürfelt, sonst die andere), das zweite ebenso weit auf der Gegenseite, weitere irgendwo im Bild, notfalls woanders in der Arena. 110 px Abstand zum Bildrand, wo die Portale aufgehen; untereinander 200 px (vorher 250). Das Bild wird aus dem Barbaren berechnet, nicht aus der nachziehenden Kamera.
- **Auftritt:** Zu Wellenbeginn grollt der Boden, dann brechen die Objekte im Abstand von 0,22 s aus dem Boden (0,45 s; flache wie Treibsand, Eis, Tümpel und Lavaspalte breiten sich von der Mitte aus). Beim Durchbruch wirbelt Staub auf, die Kamera ruckt, hohe Objekte knarren. Ihr Name erscheint erst, wenn sie aus dem Boden sind, und steht 4,5 s statt 3 s. Rein optisch, die Wirkung beginnt wie bisher sofort.
- **Mehr und früher:** ab Welle 2 statt 3; je Welle Normal 1–2 (vorher 1), Hart 2 (vorher 1–2), Albtraum 2–3 (vorher 2), im Höllengemäuer weiterhin eines mehr.

### v0.8.6 – Scars of Mastery: Der Kriegstrommler

Das Kadaverross ist fort. Das Schwergewicht im Feld der Gefallenen ist jetzt ein aufgedunsener Hüne mit einer Kriegstrommel vor dem Bauch – passend zur Marschtrommel, die das Reich begleitet.
- **Kriegstrommler:** 150 Leben, Eisenhut, Knochenschlägel, auf dem Rücken ein zerfetztes Feldzeichen mit Schädel. Neuer Sprite-Bogen (`wardrummer`, 88 × 88, mit Champion- und Zorn-Variante) auf dem gemeinsamen Gerüst der Schwergewichte.
- **Trommelwirbel:** Jeder dritte Angriff ist ein rot angekündigter Wirbel (0,8 s). Drei Schläge im Abstand von 0,8 s, jeder schickt eine Bodenwelle in Blickrichtung (0,7 × Schaden, unblockbar – springen). Hinter ihm läuft keine Welle. Im Wirbel ist er gepanzert, danach 1,6 s außer Atem.
- **Verschärft:** vier Schläge, die Wellen laufen nach beiden Seiten.
- **Ulgroth** wirft in Phase 2 statt des Rosses den Kriegstrommler; sein Kadaver zählt weiter doppelt.
- **Entfernt:** Kadaverross samt Hinterhuf, Aufbäumen und Sprite-Bögen. Seine Zähler im Buch der Gefallenen gehen auf den Kriegstrommler über.
- **Balancing (Gefallener Berserker):** Der Letzte Ansturm löst nur noch bei 40 % aus (verschärft 65 %), kündigt sich 0,5 s an und läuft dann geradeaus, ohne nachzuführen. Durchrollen verbraucht ihn; verschärft kehrt er einmal um.

### v0.8.5 – Scars of Mastery: Ulgroth, der Aasberg

Valdrek, der Ewige Feldherr, ist fort. Über das Feld der Gefallenen herrscht jetzt ein Dämon, der riesig im Hintergrund lauert und nur indirekt zu besiegen ist.
- **Ulgroth, der Aasberg:** ein Berg aus verwachsenen Gefallenen hinter dem Feld, mit einem Kranz aus Mäulern und Armen aus Leibern, Schilden und Speeren. Er hat keine Trefferzone: Hiebe, Wirbel, Erdspalter, Blutung und Fluchmal erreichen ihn nicht. 740 Leben, Phase 2 ab 50 % (erwacht 60 %).
- **Würfe mit Mode-7-Zoom:** Er greift in sich hinein und schleudert Berserker, Geisterlegionäre und Belagerungsschützen aufs Feld (60 % Leben). Der Körper wächst im Flug in festen Achtelstufen und dreht sich in 16 Stufen, ein Glutschweif zieht ihm nach. Am Boden wachsen Schatten und Warnring; der Einschlag trifft im kleinen Umkreis (14 Schaden, unblockbar). Zwei Würfe je Salve, höchstens drei Geworfene leben zugleich.
- **Kadaver:** Jeder gefallene Geworfene bleibt als tretbarer Kadaver liegen (höchstens fünf, der älteste zerfällt). Nach 9 s steht er mit halbem Leben wieder auf; in den letzten 2,5 s blinkt er.
- **Scheiterhaufen:** Je einer am linken und rechten Arenarand, nur einer brennt (ein Zeiger steht darüber). Ein Tritt lässt den Kadaver in Blickrichtung schlittern (Reichweite rund 520 px). Ein lebender Gegner im Weg hält ihn auf („AUFGEHALTEN“), am kalten Haufen prallt er ab („KALTE ASCHE“). Im brennenden Haufen verbrennt er („DEM FEUER ÜBERGEBEN!“): Ein Seelenfeuer fährt in den Berg und reißt 7,5 % seines Lebens heraus, dort klafft fortan ein Glutloch. Danach wird die Seite neu gewürfelt. Wer selbst im brennenden Haufen steht, fängt Feuer.
- **Faust aus der Tiefe:** Der Schatten wächst 1,1 s am Standort des Barbaren, dann schlägt die Faust ein (26 Schaden, unblockbar) und schickt Bodenwellen nach beiden Seiten. Seine eigenen Krieger unter der Faust verlieren die Hälfte ihres Lebens; wer daran stirbt („ZERMALMT“), hinterlässt einen Kadaver.
- **Phase 2:** drei Würfe je Salve, bis zu vier Lebende, jede dritte Salve mit einem Kadaverross (45 % Leben, sein Kadaver zählt doppelt). Zwei Faustschläge hintereinander, Kadaver stehen nach 7 s auf, und der Sog zieht sie mit 16 px/s zur Arenamitte.
- **Erwacht:** Der Faustschlag erstickt den brennenden Scheiterhaufen, das Feuer springt auf die andere Seite.
- **Echo (Entfesselt):** Statt des Geisterreiters stürzt ein Gefallener aus der Tiefe auf den Barbaren herab (Warnkreis, kein Gegner).
- **Mode-7-Ebene:** Im Kampf weicht die Mittelschicht der Kulisse einer perspektivischen Bodenebene, die Zeile für Zeile aus einer Bodentextur gezeichnet wird; an ihrem Horizont steht der Berg, der im Auftritt dahinter aufsteigt. In Phase 2 strömt die Ebene zum Horizont. Auch die Faust rast in festen Größenstufen heran.
- **Entfernt:** Valdrek mit Lanzenangriff, Banner und Geisterreiter-Echo samt seinen Sprite-Bögen. Die Kampfmusik des Feldes bleibt vorerst die alte.
- **Grafik:** Ulgroth, Scheiterhaufen und Faust sind im Code gezeichnet (keine neuen Sprite-Bögen); Geworfene und Kadaver nutzen die Sprites der Gegner.

### v0.8.4 – Scars of Mastery: Azhul neu – Seelenanker

Der Gruftkönig kämpft nach neuen Regeln: Sein Kniff läuft den ganzen Kampf über und liegt in der Hand des Barbaren.
- **Seelenanker:** Die drei offenen Sarkophage halten Azhuls Seele im Leib; von jedem offenen Sarg läuft ein Seelenfaden zu seiner Brust. Der Leib selbst nimmt nie Schaden (bisher ×0,45) – Hinweis „DIE SÄRGE HALTEN IHN“. Verwundbar ist nur die ausgesperrte Seele, damit niemand an der Mechanik vorbeikommt. Ein Tritt, Erdspalter oder Reißwirbel schlägt einen Deckel zu; er hält 7 s (Phase 2: 5,5 s), rüttelt in den letzten 1,5 s und springt wieder auf.
- **Ausgesperrt:** Sind alle drei Deckel zugleich zu, sackt der Leib zusammen, die Seele reißt los und liegt 3 s wehrlos (×1,75 statt bisher ×2,5, weil das Fenster jetzt viel öfter kommt). Je Aussperren nimmt sie höchstens 25 % seines Lebens, dann entkommt sie sofort („DIE SEELE ENTKOMMT!“). Danach springen alle Deckel auf und er steigt aus dem nächsten Sarg. Der spröde Leib, die Seelenflüge bei 75, 50 und 25 %, die Finte und die Heilung entfallen.
- **Totenhände:** Unabhängig von seinem Angriff greift alle 3,2 s (Phase 2: 2,4 s, zu zweit) eine Geisterhand unter dem Barbaren aus dem Boden, auch 1 s nach dem Aussperren, während die Seele liegt. Sein Grabesstoß ruft eine Reihe von drei Händen und kommt jetzt auch im Nahkampf.
- **Mehr Druck:** Tempo 80 → 110, Pausen nach Angriffen 0,8–0,9 → 0,6 s (nach dem Grabesstoß 0,4 s), Gehzeit dazwischen 0,5–0,9 → 0,3–0,6 s. Die Klauenkombo dreht vor jedem Hieb mit und stößt weiter vor (160 → 240).
- **Deckelsprung:** Sind zwei Deckel zu, springt er auf den, der dem Barbaren ferner liegt, und reißt ihn auf (höchstens alle 9 s). Wer den dritten Deckel vorher schließt, sperrt ihn mitten im Sprung aus.
- **Erwacht:** Eine Geisterhand drückt den am längsten geschlossenen Deckel nach 1,8 s Warnung von innen auf (einmal je Anlauf); ein zweiter Tritt schlägt ihn wieder zu. Das ersetzt „springt nach 1 s wieder auf“.
- **Trefferzonen passend zur Grafik:** Die Zonen stammten noch vom Ritter mit Zweihänder. Jetzt hat jede Haltung ihre eigene Leib-Zone (vornübergebeugt, geduckt, im Sprung; beim Aufstieg aus dem Sarg nur der sichtbare Teil). Kronenzacken, Umhangfetzen und ausgestreckte Arme zählen nicht. Klauenkombo 185 → 140, Fegehieb 270 → 170, Sprunglandung 100 → 80 mit Warnring am Boden; die Ausrufezeichen stehen über der Krone statt im Kopf.
- **Am Sarg:** Hiebe und Wirbel gehen an den Särgen vorbei und gelten dem Leib, ein Tritt gilt zuerst dem Deckel, ein Erdspalter schließt jeden Deckel in Reichweite. Der verlassene Leib zerfällt, während die Seele liegt.
- **Behoben:** Geisterhände und ihre Warnkreise verschwanden hinter den Sarkophagen; sie werden jetzt vor ihnen gezeichnet.

### v0.8.3 – Scars of Mastery: Ignareth neu gestaltet

Die Aschenschwinge kämpft wie der Blutgötze als große, feste Gestalt.
- **Neue Gestalt:** Ignareth verlässt ihre Höhle am rechten Arenarand nicht mehr – Kopf, Hals und eine Vorderpranke ragen aus dem Fels, niemand kommt an ihr vorbei. Ihre Schuppen halten jeden Hieb ab. Kopf als neuer Sprite-Bogen (`ignarethhead`, fünf Bilder, Zorn-Variante); Höhle, Hals und Pranke im Code. Die alten Ganzkörper-Bögen sind entfernt.
- **Pranke und Felsbrocken:** Sie stampft (Bodenwelle), Brocken stürzen mit Schattenwarnung von der Decke und bleiben liegen (höchstens drei). Getreten fliegen sie an ihren Kopf; drei Treffer werfen ihn benommen zu Boden, dann treffen Hiebe 3,2 s lang voll (bis 12 % Leben je Fenster).
- **Feuer:** Flammenwalze über den Boden (springen, durchrollen, Deckung hinter einem Brocken, der dabei zerspringt) und Feuerbälle im Bogen mit Warnkreis und kurzer Nachglut. Biss gegen jeden, der an der Höhle klebt.
- **Phase 2 – Glutbrocken:** Feuer bringt getroffene Brocken 4 s zum Glühen; glühend verbrennen sie beim Tritt. Ein Feuerball zielt eigens auf kalte Brocken, das Stampfen löst drei.
- **Erwacht:** zwei Flammenwalzen kurz hintereinander. **Echo (Albtraum):** ein Feuerball mit Warnkreis statt des Feuerstreifens. Liegende Brocken überdauern den Phasenwechsel.

### v0.8.2 – Scars of Mastery: Buch der Narben

Die Meisterschaft ist jetzt auch außerhalb eines Laufs einsehbar.
- **Hauptmenü → Meisterschaft** (erscheint, sobald ein Barbar Erfahrung hat): ein Reiter je Barbar (←/→, Tab/LB/RB, Klick, Mausrad neben der Liste). Links Porträt in der gewählten Palette, Grad in der Farbe des Wappenrahmens, EP-Balken (ab Grad 100 Gezeichnet und Ruhmessterne), die Gesamtwirkung der vier Grundnarben und die Zahl der Barbaren-Narben und Startvorteile.
- **Pfad:** rechts alle Aufstiege von Grad 2 bis 100 als Liste (↑/↓, Bild↑/↓, Pos1/Ende, Mausrad über der Liste, Klick) – errungene hell, Barbaren-Narben und Startvorteile golden, offene gedämpft; eine goldene Linie (und ein Strich auf der Bildlaufleiste) zeigt den Stand. Beim Öffnen steht die Auswahl auf der nächsten offenen Narbe. Darunter Wirkung (bei Grundnarben samt Gesamtwirkung danach) und „Errungen auf Grad n“ bzw. „Noch offen – ab Grad n (noch X EP)“.
- Esc, Enter, Rechtsklick oder der Link führen zurück ins Hauptmenü. Die Palette wählt man weiter in der Barbarenwahl.

### v0.8.1 – Scars of Mastery: Kampfweise der Barbaren

Jeder Barbar erklärt sich jetzt schon in der Wahl.
- **Kampfweise:** neuer Infobildschirm aus der Barbarenwahl (**I**, Controller **Y**, Maus Rechtsklick, Hilfe-Taste **H**). Links animiertes Porträt, Name, Beiname, Waffe, Wucht/Tempo/Reichweite und Meistergrad; rechts ein Satz zur Spielweise und je ein Absatz zu Hieb, beiden Eigenheiten (Riposte/Klingenkette, Eiserner Wille/Schildspalter, Fluchmal/Seelenernte, Blutung/Raserei), Wirbel und Erdspalter, mit Tastenkappen der aktuellen Belegung.
- **Werte:** die Zahlen in den Texten (Riposte-Fenster und -Faktor, Kettenlänge, Schadensminderung des Eisernen Willens, Schildspalter-Fenster, Male und Fluchbruch, Blutung, Raserei, Reißwirbel-Weite, Aufspießen, Betäubung und Abklingzeit des Erdspalters) kommen direkt aus `js/config.js` und bleiben so beim Balancing aktuell; Narben der Meisterschaft sind nicht eingerechnet.
- **Bedienung:** ←/→, Mausrad, 1–4 oder ◀ ▶ blättert, Enter/Hieb wählt den gezeigten Barbaren, Esc/I/Rechtsklick führt zurück; die Hilfszeile der Barbarenwahl nennt die neue Taste. Neuer fester Schlüssel `KEYS.heroInfo`.

### v0.8.0 – Scars of Mastery

Jeder Lauf zählt: Die Barbaren wachsen über alle Läufe hinweg (siehe [Meisterschaft](#meisterschaft)).
- **Meisterschaft:** Erfahrung je Barbar aus Wellen, Bossen, neuen Reichen, Baals Sturz und Erschlagenen (Hart ×1,5, Albtraum ×2), Grad 1–100 mit der Kurve 60 + 12 × (n − 1). Abgerechnet wird am Laufende als Hochwassermarke je Lauf (Runenstein und New Game+ zählen nichts doppelt); der Grad wird zu Laufbeginn eingefroren.
- **Narben:** 80 Grundnarben (Leben, Schaden, Ausdauer-Erholung, Rollenwert – nach Rolle gewichtet, Leben auf Grad 100: 140/160/140/120), je Barbar zehn Barbaren-Narben an Eigenheiten, Wirbel und Erdspalter, zehn Startvorteile (Tränke, Gold, Würfel, Phönixfeder, Händlerrabatt, Erste Weihe vor Welle 1, ab Grad 100 selten).
- **Gezeichnet:** auf Grad 100 eine eigene Palette je Barbar (8 neue Bögen `*-marked.png` / `*-marked-glow.png` aus dem Sprite-Generator), wählbar mit ↑/↓ in der Barbarenwahl und gespeichert unter `baalbarian.palette`; der Schattenbarbar trägt sie mit. Danach Ruhmessterne je 1.500 EP.
- **Anzeige:** Grad in der Wappenspitze, Wappenrahmen Eisen/Bronze/Silber/Gold; Grad und EP-Balken in der Barbarenwahl; Abrechnung auf Game Over und Sieg; Status-Reiter **Meisterschaft**, der Werte-Reiter rechnet die Narben ein; Hinweis auf Hart ab Grad 50; Grad in der Ruhmeshalle.
- **Speicher:** `baalbarian.mastery`; „Meisterschaft zurücksetzen“ im Zurücksetzen-Menü, „Alles löschen“ nimmt sie mit; Exportformat `version: 4` mit Meisterschaft. Testparameter `?mastery=N`.
- Banderole „SCARS OF MASTERY UPDATE“, neue Gruppe in der Chronik der Versionen.

### v0.7.20 – Rites of Blood: Klarheit der Gaben

Blutsegen zeigen jetzt offen, was sie bewirken und wie weit sie gestapelt sind.
- **Gesamtwirkung:** jeder Segen mit Zahlenwirkung hat einen Kurztext für seine Wirkung bei der aktuellen Stufe (z. B. „+30 % Hiebschaden“ für Schwerer Stahl auf Stufe 2). Gerechnet wird mit denselben Werten und Untergrenzen wie im Kampf (Schlangenrolle und Bollwerk bleiben bei 80 % bzw. 90 % Ersparnis stehen, Sturmflug bei 90 %, Blutrhythmus bei 80 %).
- **Segenswahl:** unter den Stufenkästchen steht neben „Stufe 3 von 5“ golden die Gesamtwirkung nach der Wahl („Gesamt danach: +45 % Hiebschaden“); die Karten sind dafür etwas höher.
- **Nach der Wahl:** ab Stufe 2 steigt über dem Barbaren die neue Gesamtwirkung auf („Stufe 3 – +45 % Hiebschaden“) statt der Wirkung einer einzelnen Stufe.
- **Status, Reiter Blutsegen:** jede Zeile zeigt die Gesamtwirkung zwischen Namen und Stufen (bzw. vor „SELTEN“), soweit sie dazwischen passt. Die Beschreibung der Auswahl nennt „Wirkung jetzt“, die Wirkung je Stufe und „Stufe n von m · nächste Stufe: …“ bzw. „voll ausgeschöpft“; Bund-Segen nennen ihre beiden Ursprungssegen. Damit sind auch die handlungsgebundenen Segen (Dornenrolle, Schwung, Fallwucht, Schädelbrecher, Erster Streich, Letztes Gefecht, Sturmflug, Vergeltung, Schnitter, Blutrhythmus, Blutschild), die im Werte-Reiter keine eigene Zeile haben, mit ihrer Wirkung sichtbar.

### v0.7.19 – Rites of Blood: Neues Gesicht der Schlacht

Das HUD ist überarbeitet: schlanker, lesbarer und im Stil der Arena.
- **Wappen:** ein gehörntes Schild führt die Leisten an; darin füllt sich die Erdspalter-Rune mit Glut und glüht golden, sobald er bereit ist (mit eigener Taste darunter, falls belegt).
- **Schlanke Leisten:** Leben, Ausdauer und Energie als schmale Bronzeleisten mit Symbolen statt Beschriftung; die Werte stehen rechts daneben, der Nachlauf überdeckt sie nicht mehr.
- **Zustände** (Brand, Gift, Blutung, Netz, Frost, Fäulnis) als eigene Plaketten; Welle, Ereignis und Testlauf in einer festen Spalte auf gemeinsamer Hinterlegung, mit Zierlinien um den Titel.
- **Meldungen:** Toasts und Taktik-Hinweise der Bosse stehen auf Plaketten und rücken über Bossleiste und Tastenleiste; die Bossleiste ist schlanker.
- **Lesbarkeit:** Kampfrufe über den Köpfen ab mittlerer Größe in der größeren Schriftstufe, alle mit Schlagschatten und am Bildrand nach innen gerückt; Tastenleiste kontrastreicher.
- **Erdspalter bereit:** wie beim Wirbel ein eigener Ton und „ERDSPALTER BEREIT!“ über dem Barbaren; für drei Sekunden nennt das HUD den Griff samt Namen des Barbaren-Erdspalters (z. B. „2× W, dann S – STURZKLINGE!“).

### v0.7.18 – Rites of Blood: Blutbünde

Wer zwei Segen zusammenführt, bekommt einen dritten angeboten.
- **Bund-Segen:** fünf seltene Segen, die erst erscheinen, wenn du beide Voraussetzungen trägst – *Eherner Konter* (Wachsamkeit + Bollwerk), *Blutrausch* (Blutdurst + Zorn), *Schattentritt* (Eisenstiefel + Schlangenrolle), *Donnerkeil* (Erdgrollen + Zorn), *Zweiter Atem* (Eisenhaut + Wundbrand).
- Sie mischen sich unter die seltenen Karten nach einem Boss (und in die Verbotene Reliquie); der Barbaren-Segen bleibt daneben garantiert.
- Die Karte trägt „BUND“, einen roten Rahmen und die Zeile mit den beiden Segen, aus denen der Bund hervorgeht.

### v0.7.17 – Rites of Blood: Das Blut der Vier

Die seltenen Segen waren für alle Barbaren dieselben. Jetzt hat jeder drei eigene, die seine Eigenheit, seinen Wirbel oder seinen Erdspalter verändern.
- **Korvan:** *Fechtmeister* (Riposte führt sofort zum Ausfallstich), *Durchstoß* (der Ausfallstich lässt bluten und taumeln), *Sturmschritt* (Klingensturm lädt die Sturzklinge).
- **Grakhul:** *Nachbeben* (der Endschlag schickt eine Schockwelle aus), *Unaufhaltsam* (stärkerer Eiserner Wille, Wut je Treffer), *Henkersaxt* (Schildspalter beim ersten Hieb, mehr Schaden auf Taumelnde).
- **Vesh’kar:** *Seuchenfluch* (der Fluchbruch zeichnet die Umstehenden), *Blutmahl* (Heilung je Fluchbruch), *Bannmeister* (längerer Bannkreis, der Male setzt).
- **Rhazka:** *Tiefe Wunden* (Blutung stapelt dreifach), *Blutwitterung* (die Blutung springt beim Tod über), *Hetzjagd* (der Raubvogelsturz lädt sich beim Kill neu, Raserei bis +30 %).
- **Angebot:** Nach jedem Boss ist ein Segen des gespielten Barbaren unter den drei Karten, solange noch einer übrig ist. Die Karte trägt seinen Namen, sein Waffensymbol und seine Farbe.
- In New Game+ gehen die seltenen Segen damit nicht mehr so früh aus.

### v0.7.16 – Rites of Blood: Zwölf neue Gaben

Der Barbar wuchs bisher fast nur über Prozentwerte. Zwölf neue gewöhnliche Blutsegen verdoppeln die Auswahl und knüpfen an das, was du im Kampf tust.
- **Rolle:** *Dornenrolle* (die Rolle durch einen Gegner verletzt ihn) und *Schwung* (der erste Hieb nach der Rolle trifft härter).
- **Luft:** *Fallwucht* (Hiebe und Tritte in der Luft) und *Sturmflug* (billigerer Doppelsprung).
- **Block:** *Vergeltung* (mehr Wut und Ausdauer je perfektem Block) und *Blutschild* (schluckt je Welle einen vollen Treffer, Anzeige neben der Lebensleiste).
- **Kontrolle und Combo:** *Schädelbrecher* (gegen Taumelnde und Betäubte), *Erster Streich* (gegen Unverletzte), *Blutrhythmus* (ein Teil der Combo übersteht einen vollen Treffer), *Schnitter* (Ausdauer je Tötung).
- **Risiko und Gold:** *Letztes Gefecht* (mehr Schaden unter 35 % Leben) und *Goldgier*.
- **Neigung:** Zeigt eine Wahl keinen Segen, den du schon trägst, tauscht Baal zu 60 % eine Karte gegen einen solchen aus – so bleibt ein Stapel auch bei 24 Segen erreichbar.
- Banderole „RITES OF BLOOD UPDATE“, neue Gruppe in der Chronik der Versionen.

### v0.7.15 – Shattered Realms: Neue Gestalten

Drei der neuen Bosse waren Humanoide auf demselben Gerüst – jetzt sind sie Kreaturen mit eigenem Umriss und eigenen Angriffen.
- **Azhul, der Gruftkönig:** ein ausgezehrter Leichnam in gleicher Größe – überlange Glieder, pergamentene Haut, die Brust aufgerissen, hinter den Rippen das Seelenlicht; blutige Klauen statt des Zweihänders, rostige Fesseln, Schädel mit Reißzähnen unter der Zackenkrone. Der Sensenhieb in Phase 2 ist jetzt ein Fegehieb der langen Arme.
- **Draugmar, der Ertrunkene Kapitän:** Kapitänsoberkörper unter einem zerfetzten Dreispitz mit Kokarde, Tang und Seepocken, der vordere Arm nackt und aufgedunsen mit Kettenwicklung, auf einem Gewirr aus Krakenarmen mit Saugnäpfen und Seepocken, Kiemen am Hals, ein aufgerissener Bauch voller Tentakel, der hintere Arm ein Tentakel. Statt der Säbel-Kombo kommt eine Tentakel-Kombo: unten fegen (springen), oben peitschen (ducken), rot von oben schlagen (rollen). Das Spucken ist jetzt ein Tintenstrahl. Trefferzone breiter (150) und etwas niedriger (240).
- **Hrimgar, der Frostjarl:** ein gebückter Frostriese – kurze Beine, gewaltige Arme, die hintere Faust am Boden, der Kopf tief vorn mit Hauern und Raureifbart; der Eispanzer ist ein Gletscherbuckel mit Zackengrat, die Keule ein Baumstamm mit einem Eisblock, in dem ein Erfrorener steckt. Auf der Haut: Runen aus Waid (sie glimmen in Phase 2), Narben mit groben Nähten, Raureif, Bronzeringe, eine Kette aus Wolfszähnen und Schädel erschlagener Feinde am Gürtel. Neu ist der Lawinensprung: Hält der Barbar Abstand, springt er auf allen vieren zu ihm, ein Ring zeigt die Landung. Trefferzone breiter (200) und niedriger (240).

### v0.7.14 – Shattered Realms: Finstere Kulissen

Die Kulissen der Reiche sind neu ausgestaltet: mehr Tiefe, mehr Atmosphäre, mehr Bedrohung – und einige Darstellungsfehler sind behoben. Spielfläche, Lichtquellen und Partikel bleiben, wo sie waren.
- **Himmel:** Wolkenbänke mit Lichtsaum statt flacher Balken, schräge Mondbahnen durch Dunst.
- **Blutruinen:** ein Koloss Baals mit glühenden Augen auf dem Kamm, eine Burg mit flackernden Fenstern, Galgen und Pfähle; eingestürzte Mauern mit leeren Spitzbögen, eine Kriegerstatue mit Hörnerhelm und erhobenem Schwert, aufgespießte Schädel, ein Gehenkter am toten Baum, Blutlachen und zerbrochene Klingen am Boden. Fledermäuse ziehen vor dem Mond.
- **Finsterwald:** Nebelbänke und Mondbahnen zwischen den Tannen, ferne Fackeln; Spinnennetze mit eingesponnenen Leibern, Krallenspuren und Warnrunen in der Rinde, Schädel im Wurzelwerk, fahl leuchtende Pilze. Die Augen im Dunkel blinzeln, wandern und verlöschen.
- **Totenmoor:** ein versinkender Turm mit pulsierendem Geisterlicht, eine Pfahlhütte, Vorhänge aus Hängeästen, ein versunkener Kahn, ein Käfig am Galgen über dem Wasser, Hände der Ertrunkenen; der Mond spiegelt sich flimmernd im Wasser.
- **Schwarze Stollen:** eine tiefe Halle mit flackernden Goblin-Lagerfeuern, Gehenkte und ein Käfig an der Hängebrücke, Fleischerhaken an Ketten, Lorenschienen mit umgekippten Erzloren, Blutspuren und Krallenabdrücke; die Kristalle funkeln.
- **Krähenfriedhof:** ein Krähenschwarm vor der Mondsichel, ein Galgenbaum mit drei Gehenkten, Krähen auf den Kreuzen, ein flackerndes Kapellenfenster; aufgebrochene Mausoleen mit umgestürzten Steintüren und pulsierendem Geisterlicht, Wächterengel auf den Dächern, offene Gräber mit Schaufel und Sarg.
- **Pestdorf:** giftiger Schein am Horizont, eingestürzte Dächer, flackernde Fenster und brennende Scheiterhaufen zwischen den Häusern; Pestmasken auf Pfählen, Ratten im Unrat, über dem Leichenkarren kreist ein Fliegenschwarm.
- **Höllengemäuer:** ein Feuerkranz lodert reihum um die schwarze Sonne, Aschewolken glühen von unten, riesige Ketten hängen aus dem Rauch; eine Dämonenfratze über dem Festungstor, Dornen auf dem Kamm, Glutbrocken rutschen die Lavafälle hinab; Verdammte, Käfige und Schädelbündel an den Haken, Wasserspeier auf den Mauern, Verkohlte am Boden.
- **Wrackküste:** eine Sturmwolke schiebt sich vor den Mond, Regenschleier ziehen über die See, Schaumkronen laufen übers Wasser; Takelage und ein Gehenkter an der Rah des Wracks, Gischt an der Klippe; am Ufer das Gerippe eines gestrandeten Seeungeheuers, ein Galgen mit Käfig und ein rostiger Anker, im Vordergrund die Hand eines Ertrunkenen am Fels.
- **Feld der Gefallenen:** Rauch zieht in Schlieren vor der Sonne vorbei, Krähen kreisen über dem Schlachtfeld; die Belagerungstürme brennen und qualmen, Gepfählte auf dem Hügel und zwischen den Speeren, Krähen auf den Bannerstangen, die Banner flattern im Wind.
- **Frostpass:** Schneefahnen wehen von den Gipfeln, in einer Eiswand steckt ein eingeschlossener Riese mit erhobener Faust; Eiszapfen am Grenzturm, Erfrorene im Schnee, Speere mit Schädeln als Grenzmal. Die fahle Sonne steht höher und verschwindet seltener hinter den Gipfeln.
- **Knochenwüste:** Staubschlieren vor der roten Sonne, Geier hoch oben, Sandschleier wehen von den Dünenkämmen; das Titanengerippe ist neu gebaut – ein geschwungenes Rückgrat, über dem sich Rippen wölben, ein gehörnter Schädel mit Glut in der Augenhöhle und klaffendem Kiefer, halb im Sand –, daneben ein versunkener Tempel; Geier auf den Obelisken, ausgedörrte Gekreuzigte an Pfahlkreuzen.
- **Drachenhort:** Im Schlund des Drachenschädels öffnet sich von Zeit zu Zeit langsam ein Augenpaar mit Schlitzpupillen; der Schädel fängt den Goldwiderschein, die Goldberge sind schattiert statt flach gelb und funkeln, dazwischen liegen abgeworfene Schuppenplatten.
- **Sternenturm:** Die Risse im Himmel pulsieren, hinter ihnen blickt ein fernes Auge aus der Leere; der zerborstene Turm hebt sich mit violettem Kantenlicht vom Himmel ab und wurzelt auf einem Felssockel im Abgrundrand, das Messingfernrohr ist fort, aus den schwebenden Brocken wachsen Kristalle; zwischen den Säulen eine zerborstene Armillarsphäre und die Überreste des Hexenmeisters.
- **Behoben:** Der Vordergrund ragt nicht mehr in die Spielfläche (die Speere im Feld der Gefallenen verdeckten die Beine, ebenso die Rippe der Knochenwüste und die Tropfsteine des Drachenhorts; im Sternenturm schwebten Brocken mitten im Kampfgeschehen; Felsen und Pfähle in Frostpass, Wrackküste und Pestdorf reichten an die Füße). Der Turm des Sternenturms schwebte über dem Abgrundrand und verschwand im Himmel, sodass sein Fernrohr in der Luft zu hängen schien. Der Blutmond färbt jetzt auch in Frostpass und Knochenwüste Sonne bzw. Mond (die Lage stammt nun direkt aus der Kulisse); das Geisterlicht im versunkenen Turm des Totenmoors fiel beim Backen weg; die Lavafälle der Hölle wurden vom Felskamm übermalt; über der Mondsichel des Krähenfriedhofs lag eine dunkle Scheibe, die Himmel und Mondschein verdeckte.

### v0.7.13 – Shattered Realms: Die Schwergewichte

Alle dreizehn Schwergewichte sind neu gezeichnet: bedrohlicher, detailreicher und ohne Darstellungsfehler. Trefferzonen, Reichweite, Timing und Taktik bleiben unverändert.
- **Neues Gerüst:** gebeugt unter einem Buckel, der Kopf sitzt tiefer zwischen den Schultern; Brustmuskeln, Bauchfalte und Knöchel an den Fäusten. Die Köpfe sind größer und tragen Brauenwulst, Glutaugen, Hauer und Hörner. Wie bei den Bossen veredelt der Sprite-Generator jedes Bild mit Kantenlicht, Schattenkanten, weichen Farbübergängen, Körnung und farbiger Kontur.
- **Jedes trägt sein Reich am Leib:** die Brut mit Kammhelm, Narben und Kettenriemen; die Moderhüne mit Astgeweih, Rindenfurchen, glühender Brusthöhle und Pilzen auf dem Buckel; der Moortroll mit Warzen und Moosmähne; der Ork-Kriegsherr mit Trophäenschädel; der Gehörnte Schlächter mit Glutrissen und Knochendornen; der Totengräber mit Lederschürze und Laterne; der Seuchenkoloss mit Eiterbeulen und Bauchnaht; der Seepockenhüne mit Seepockenkrusten und Tanghaar; der Frostoger mit Eiszapfenbart und Eiszacken; der Knochenkoloss mit Brustkorb und Wirbeldornen; der Hortgolem mit Krone, Münzkruste und Edelstein; der Leerenkoloss mit Plattenfugen, Sternbildern und Runenkern.
- **Waffen:** Hackbeile mit Scharten, Aufhängeloch und Blut (beim Kriegsherrn mit Sägezähnen), die Doppelaxt des Schlächters mit Halbmondblättern in Flammen, Keulen mit Aststummeln, Eisdornen, Gelenkknorren, als Goldbarren oder Kristall, der Anker mit Tang, die Schaufel mit Rost, der Bootshaken mit Tau.
- **Kadaverross:** eine schmalere Satteldecke, unter der die Rippen frei liegen, und ein zerzauster Schweif aus mehreren Strähnen. Valdreks Schlachtross bleibt unverändert.
- **Behoben:** Die Rückenteile (Beulen, Laterne, Seepocken, Schneehauben, Wirbel) lagen fast ganz hinter dem Leib und blieben nur als Streupixel sichtbar; jetzt wachsen sie aus dem Buckel. Der Goldklotz des Hortgolems schwebt nicht mehr über der Schulter, das Schulterstück von Brut und Kriegsherr wirkt nicht mehr wie ein Zahnkranz unter dem Visier, und die Flammenaxt ist als Axt zu erkennen. Der Sprite-Generator meldet fehlende Palettenfarben, statt sie still magenta zu zeichnen.

### v0.7.12 – Shattered Realms: Asche zu Asche

Fortschritt lässt sich jetzt im Spiel selbst zurücksetzen.
- **Fortschritt zurücksetzen …** in den Optionen (nur aus dem Hauptmenü, nicht aus der Pause) öffnet einen eigenen Bildschirm mit Warnung: **Sicherung exportieren** (dieselbe Datei wie in Ruhmeshalle und Statistik), **Statistik löschen**, **Ruhmeshalle leeren** (samt Rekord im Titel) und **Gesamten Fortschritt löschen** (zusätzlich freigeschaltete NG+-Stufen und Startstufe, wahres Ende, Runenstein und der Gold-Hinweis).
- Jede Löschung fragt rot nach, „Nein, behalten“ ist vorgewählt, ESC bricht ab. Einträge ohne Daten sind gedimmt.
- Einstellungen, Tastenbelegung, gewählter Barbar und der zuletzt eingetragene Name bleiben erhalten.

### v0.7.11 – Shattered Realms: Die Herren erwachen

Die Bosse wirken größer: feiner gezeichnet, mehr Atmosphäre im Kampf, ein neuer Auftritt und eine eigene Lebensleiste. Spielmechanik, Trefferzonen und Taktik bleiben unverändert.
- **Feiner gezeichnete Bosse:** Der Sprite-Generator veredelt jedes Bossbild, ohne den Umriss zu ändern: Kantenlicht von oben rechts, Schattenkanten, weiche Farbübergänge, Stein-, Fell- und Schuppenkörnung, farbige Außenkontur. Dazu Handarbeit je Boss: Moos, Kerben, Armfugen und Finger am Blutgötzen; Gelenke, Borsten und Chitinbänder an der Spinnenkönigin; Schuppen, Brauen und Kiemenlappen an den Hydraköpfen, Bauchplatten an den Hälsen; Schädelnaht und Knochengelenke an Vharog; Plattenränder an Azhul; Ohren und Nasen an den Ratten; Faltenwurf und Tang an Draugmar; Federbusch in Messinghülse, Visier und kräftige Mähne an Valdrek; geschlossener Bart an Hrimgar; Panzerringe am Dünenschlund; hellere Schuppen, gezackte Flughaut und Glutring ums Auge an Ignareth; Kapuzengesicht, Falten und Sternenkrone an Malakar. **Baal** trägt Brustmuskeln, Glutadern, ein kantiges Gesicht mit Hauern, Schulterdornen und gezackte Flügel, sein Thron Hörner, Schädelreihen, Ketten und eine glühende Rune, sein Koloss Rippenbögen und Glut im offenen Brustkorb.
- **Zorn in Phase zwei:** eigene Farben jetzt auch für Spinnenkönigin, Hydraköpfe, Vharog, Azhuls Seele, die Läuferratten und Valdreks Feldzeichen; Vharogs Augen glimmen (in Phase zwei rot).
- **Arena-Licht und Aura:** Jeder Boss taucht die Arenaränder in seine Farbe (Blutrot, Gift-Violett, Moorgrün, Geistertürkis, Frostblau, Sternviolett …), in der zweiten Phase kräftiger und flackernd. Dazu ein Schein hinter dem Boss, ein Bodenschatten und Partikel je Reich: Glut, Sporen, Sumpfblasen, Staub, Geisterlichter, Pestfliegen, Gischt, Rostfunken, Schnee, Sand und Sternenstaub.
- **Auftritt und Tod:** Kino-Balken beim Auftritt und im Todeskampf; die Titelkarte trägt Ornamentlinien, Dornen und eine Wappenraute in der Farbe des Bosses. Beim Phasenwechsel laufen ein Lichtstoß und zwei Ringe über die Arena, im Todeskampf brechen Lichtstrahlen aus dem Leib.
- **Boss-Lebensleiste:** Wappen mit dem Bildnis des Bosses, Füllung und Rahmen in seiner Farbe, Runen an den Phasengrenzen (erlöschen, sobald überschritten), Dornen an den Enden, ab der zweiten Phase ein wandernder Glutschimmer.
- **Behoben:** Augen und Glühen zittern mit dem Boss (vorher zitterten sie getrennt), die Augen des Blutgötzen sinken im Todeskampf mit und erlöschen zugleich mit dem Vornübersacken, die Augen der Spinnenkönigin sitzen auch nach links gewandt am Kopf, die des Dünenschlunds wandern beim Auftauchen nicht mehr, Azhuls Seele blitzt bei Treffern auf, Hydraköpfe tauchen hinter dem Wasser auf statt davor, Vharogs Ansturmglut erlischt beim Tod, ein verirrter weißer Pixel beim Feueratem ist fort, Vharogs Schrei geht vom Maul des Sprites aus, die Glut von Baals Augen und Orb-Hand sitzt auf dem Thron-Sprite, und Baals Fäuste zittern mit Rumpf und Armen. Im Generator: Ignareths Schwanzspitze, Valdreks Lanzenspitze und das liegende Feldzeichen werden nicht mehr abgeschnitten; Malakars Krone sitzt auf der Kapuze statt darüber zu schweben; Hrimgars Bart lässt den Hintergrund nicht mehr durchscheinen; Ankerkugel, Malakars Kristall und Arkankugeln sind von oben rechts beleuchtet; Baals sitzender Arm liegt im Licht; drei Farbtöne der Varianten, die nichts bewirkten (Zorn von Valdrek und Ignareth, glühender Anker), wirken jetzt. Per `file://` sind die Boss-Silhouetten über den Toren gegen nicht auslesbare Bilder abgesichert.

### v0.7.10 – Shattered Realms: Die lange Chronik

Die Chronik der Versionen erzählt jetzt die ganze Geschichte des Spiels.
- **Jede Version mit Stichpunkten:** alle 40 Versionen von v0.1 bis heute mit drei bis fünf kurzen Punkten, auch die frühen Tage; nichts wird mehr gekürzt.
- **Einleitung je Update:** unter jeder Update-Überschrift ein Satz, worum es darin ging.
- **Schneller blättern:** **←/→** springt von Update zu Update (Controller: Steuerkreuz oder **LB/RB**), **Bild↑/Bild↓** seitenweise, **Pos1/Ende** an Anfang und Ende; die Hinweiszeile nennt die Tasten.

### v0.7.9 – Shattered Realms: Das Buch der dreizehn Reiche

Abschluss der Zerbrochenen Reiche: Buch der Gefallenen, Ruhmeshalle und Abspann kennen jetzt alle dreizehn Reiche.
- **Buch der Gefallenen:** Bestiarium (52 Gegner) und Bosse (13) zum Blättern auf drei Seiten – die alten Reiche, dann je vier Zerbrochene; **↑/↓** oder ◀ ▶. Schicksal mit Toden je Reich in engeren Zeilen und dem **häufigsten Pfad**.
- **Neue Zähler:** Reiche betreten (x / 11), Trugportalen gefolgt, Portale neu gewürfelt; „Kniffe der Herren“ mit gesperrten Seelen, zerquetschten Ratten und gewonnenen Ballwechseln; je Barbar das **liebste Reich**. Ältere Spielstände übernehmen als betreten, wessen Boss schon bekämpft wurde.
- **Ruhmeshalle mit Pfad:** drei Farbtupfer je Eintrag, die Reichsnamen unter dem Mauszeiger. Exportformat `version: 3`; ältere Dateien ohne Pfad lassen sich weiter importieren.
- **Abspann:** Die Bossparade zeigt alle Bosse des Laufs über alle NG+-Stufen, je Durchlauf mit Zwischenzeile (auch nach dem Fortsetzen am Runenstein).

### v0.7.8 – Shattered Realms: Gold und Sterne

Zwei weitere Zerbrochene Reiche öffnen sich hinter den Toren – damit stehen neun der elf mittleren Reiche zur Wahl.
- **Der Drachenhort:** Drakling (Hortdieb – stiehlt Gold und flieht zum Rand), Schuppenritter (Drachenruf), Wyrmpriesterin (Schuppensegen – ein Tritt bricht ihn) und Hortgolem (heilt sich an liegenden Münzen). Kulisse mit Goldbergen und Drachenschädel, tiefe Blechbläser.
- **Ignareth, die Aschenschwinge:** Die Schuppen halten jeden Hieb – bäumt sie sich zum Atem auf, roll unter ihren Bauch. Phase 2: Flug, Feuerregen, krachende Landung, danach liegt der Bauch offen.
- **Der Sternenturm:** Leerenpirscher (blinzelt in deinen Rücken), Runenwächter (lädt seinen Schild – treten statt hacken), Sternenseher (Schwerkraftkugel) und Leerenkoloss (Zeitbann). Kulisse mit zerborstener Sternwarte und schwebenden Kristallen, Glasharmonika und Uhrenticken.
- **Malakar, der Sternenfresser:** Der Ballwechsel – schlag seine Arkankugeln per Hieb zurück, bis er verfehlt und die Barriere bricht. Phase 2 mit zwei Trugbildern, nur der echte wirft einen Schatten.
- **Objekte und Zwischenfälle:** Drachenei (Gold und Wut, sonst schlüpft ein Drakling) und Runenspiegel (wirft Geschosse zurück), Drachenschatten und Zeitriss; im Goldrausch stehlen Draklinge auch liegendes Gold, im Blutmond gibt es keinen Zeitriss.
- Testparameter `?boss=lair`, `?boss=spire`, `?prop=egg`, `?prop=mirror`, `?incident=wyrmshadow`, `?incident=timerift`; vier neue Musikthemen samt WAV-Export.

### v0.7.7 – Shattered Realms: Eis und Sand

Zwei weitere Zerbrochene Reiche öffnen sich hinter den Toren, mit ihren Herren als große Sprite-Bosse.
- **Der Frostpass:** Gipfelharpyie (der erste Fluggegner – Sturzflug, in der Luft nur per Sprunghieb zu treffen), Frostwächter (friert seinen Schild fest – in den Rücken springen), Eisschamane (Frost und Raureif) und Frostoger (Schneewalze). Kulisse mit Grenzturm, Hängebrücke und Schneetreiben, Alphorn und Kehlgesang.
- **Hrimgar, der Frostjarl:** Am Eispanzer kratzen Hiebe nur – jeder Wirbel sprengt ihn. Wut geben perfekte Blocks gegen die Keule und die Eiswichte. Phase 2 mit Schneesturm, Wind und Lawinenbrocken.
- **Die Knochenwüste:** Sandkriecher (Sandsprung, trifft auch Springende), Sonnenlegionär (Blendschild), Staubbeschwörer (Staubteufel) und Knochenkoloss (setzt sich wieder zusammen – tritt den Schädel weg). Kulisse mit Titanengerippe und roter Sonne, Rahmentrommel und Rohrflöte.
- **Der Dünenschlund:** Er spürt jeden Schritt – steh still, dann lauscht er mit offenem Schlund; ein Erdspalter ködert ihn an den Aufprallpunkt. Phase 2 mit Sandsturm und Bögen durch die Arena.
- **Neue Zustände und Kräfte:** Frost (stapelt bis zum Einfrieren), Eisglätte, Wind, Blendung, enge Sicht im Sand- und Schneesturm.
- **Objekte und Zwischenfälle:** Eisfläche (schlittern, taut zum Tümpel) und Knochenhügel (Splitterfächer), Lawine und Sandsturm; im Frostpass löst ein Erdbeben Lawinenbrocken, in der Wüste schüttelt es die Sandkriecher heraus, und die Hatz bleibt dort aus.
- Testparameter `?boss=pass`, `?boss=desert`, `?prop=ice`, `?prop=bones`, `?incident=avalanche`, `?incident=sandstorm`; vier neue Musikthemen samt WAV-Export.

### v0.7.6 – Shattered Realms: Die Taktik zählt

Alle Bosse geprüft: Wer nur drauflos hackt, kämpft jetzt lange – die Taktik ist der Weg.
- **Zähe Bosse:** Azhuls Leib (×0,45), Draugmar (×0,3, außer verhakt oder pariert), Valdrek im Sattel (×0,25) und zu Fuß bei stehendem Banner (×0,4), Baals versiegeltes Herz (×0,25, gesunken ×1,5) und die Spinnenkönigin am Boden (×0,15). Ein kurzer Hinweis zeigt, dass der Hieb kaum durchdringt.
- **Azhul:** Eine eingesperrte Seele kehrt in einen spröden Leib zurück (5 s voller Schaden), die wehrlose Seele nimmt ×2,5.
- **Moorhydra:** Ein getroffener oder normal geblockter Biss bietet kein Fenster mehr – nur festgebissen (danebengebissen oder perfekt geblockt).
- **Behoben:** Azhuls Seele heilte an einer Phasengrenze (50 %, im Albtraum auch 25 %) nicht; die Blutung am Boss traf bei wechselnden Trefferzonen die falsche Stelle; fiel im Albtraum ein Rattenkönig unter die Entfesselungsgrenze, hob der nächste Treffer das Leben wieder an.

### v0.7.5 – Shattered Realms: Brandung und Banner

Zwei weitere Zerbrochene Reiche öffnen sich hinter den Toren – mit ihren Herren gleich in großer Sprite-Gestalt.
- **Die Wrackküste:** Schlickkrabbe (igelt sich ein – tritt sie auf den Rücken), Wrackplünderer (wirft seinen Lukendeckel flach über den Boden), Harpunier (reißt dich an der Leine heran) und Seepockenhüne (Würgegriff, Tritt-Hämmern befreit). Kulisse mit Wrack, Leuchtturm und Wetterleuchten, ein Shanty mit Brandung.
- **Draugmar, der Ertrunkene Kapitän:** Duck dich unter seinen Ankerschwung, dann verhakt sich der Anker im Wrack und er zerrt wehrlos an der Kette. Phase 2 mit Sturm, Flutwellen und Blitzen, die durch die Kette in ihn fahren.
- **Das Feld der Gefallenen:** Gefallener Berserker (Letzter Ansturm nach dem Todesstoß), Geisterlegionär (Schildwall – der Erdspalter trennt), Belagerungsschütze (Pfeilregen ins Warnband) und Kadaverross (Hinterhuf, Aufbäumen). Kulisse unter blutroter Sonne, Marschtrommel und Fanfare.
- **Valdrek, der Ewige Feldherr:** Nur ein perfekter Block gegen seinen Lanzenangriff holt ihn aus dem Sattel. Zu Fuß pflanzt er ein Banner, das die Gefallenen wieder aufstehen lässt – tritt es um.
- **Objekte und Zwischenfälle:** Gezeitentümpel (löscht Brand, leitet Blitze) und Verwaistes Katapult, Springflut und Pfeilhagel.
- **Einbindung:** Echos beider Bosse (Geisterankerschwung, Geisterreiter), Seelen- und Echo-Farben, Affix-Ausschlüsse (Rachsüchtig, Gepanzert), 31 neue Sprite-Bögen samt Wut-Fassungen, vier neue Musikthemen samt WAV-Export.

### v0.7.4 – Shattered Realms: Gruft und Knoten

Die Herren der ersten beiden Zerbrochenen Reiche bekommen ihre wahre Gestalt.
- **Azhul, der Gruftkönig**, als eigener Sprite-Bogen: ein Totenkönig von gut 250 Einheiten Höhe unter rostiger Zackenkrone, mit Dornen-Schulterstücken, aufgebrochenem Brustpanzer voller Seelenlicht, zerrissenem Umhang, schartigem Zweihänder und einem Raben auf der Schulter. Seine Seele fliegt als glimmender Schädel.
- **Der Rattenkönig** als eigener Bogen: ein buckliger Berg aus Ratten mit Pestmaske, Knochenkrone und Armen aus Rattenleibern – in drei festen Größen für die Teilung. Abgeschlagene Ratten, Rattenteppich und Rattenflut laufen als Sprites.
- **Größer und gefährlicher:** Beide Bosse sind etwa 1,3-mal so groß; Trefferzonen, Kombo- und Sensenreichweite, Sprunglandung und Särge wachsen mit.
- **Wut-Fassung in Phase 2:** Seelenfeuer und Umhangsaum Azhuls glühen weißgrün, Augen und Maskenrisse des Rattenkönigs giftig gelb.
- **Behoben:** Über der betäubten Spinnenkönigin und Baal kreisen wieder die Sterne.

### v0.7.3 – Shattered Realms: Krähen und Pest

Hinter den Toren warten die ersten beiden Zerbrochenen Reiche – sie passen an jede mittlere Stelle des Wegs.
- **Der Krähenfriedhof:** Grabhund (Rudelheulen), Geisterritter (körperlos, nur der Tritt macht ihn greifbar), Banshee (Klageschrei raubt Wut, durch den Block) und Totengräber (Gruben, in denen du festhängst und Gegner stecken bleiben). Kulisse mit Kapelle, Mausoleen und Grablaternen, eigenes Thema mit Orgel und Spieluhr.
- **Azhul, der Gruftkönig:** Seine Seele flieht zu einem leuchtenden Sarkophag – ein Tritt schlägt den Deckel zu und sie liegt wehrlos, sonst steigt sie in einen neuen Leib. Phase 2 mit Totenglocke, Finte und Sensenhieb.
- **Das Pestdorf:** Pestratte (Fäulnis-Biss, in Hart paarweise), Pestbüttel (Barrikaden gegen Geschosse und Gegner), Pestdoktor (Miasma, das dir folgt) und Seuchenkoloss (Blähbauch – tritt ihn zu den anderen). Kulisse mit Fachwerk, Pestkreuzen, Galgen und Leichenkarren.
- **Der Rattenkönig:** Abgeschlagene Ratten kriechen zurück und heilen ihn – Erdspalter, Erdriss, Wirbel und Bannkreis halten dagegen. In Phase 2 reißt er sich in zwei Könige, die sich nach 10 s wieder vereinen.
- **Fäulnis:** neuer Zustand, halbiert jede Heilung; Bannsiegel und Salamanderhaut wirken, der Scheiterhaufen brennt sie aus. Eine Zeile neben den Vorräten zeigt Fäulnis, Gift, Brand, Blutung und Netz mit Restzeit.
- **Objekte und Zwischenfälle:** Totenglocke und Scheiterhaufen, Grabbruch und Rattenflut. Nebel heißt auf dem Friedhof Grabnebel, die Seuche hinterlässt im Pestdorf Fäulnislachen, Belagerungen bringen dort doppelte Barrikaden.
- **Einbindung:** Echos beider Bosse (Geisterhand, Pestwolke), Seelen- und Echo-Farben, Affix-Ausschlüsse (Rachsüchtig, Schattenhaft, Gebieter), Buch der Gefallenen mit enger gesetzten Zeilen für sieben Reiche, 24 neue Sprite-Bögen, vier neue Musikthemen samt WAV-Export.

### v0.7.2 – Shattered Realms: die Portalwahl

Der Weg durch Baals Reiche ist nicht mehr vorgezeichnet. Das neue Update „SHATTERED REALMS“ beginnt mit dem Portalsystem – noch mit den drei bekannten mittleren Reichen, bereit für neue.
- **Zwei Tore nach jedem Boss:** Neben dem Händler stehen zwei Tore mit Vorschau und einer Plakette aus Reichsname und Boss-Silhouette. Das gewählte Reich kommt als nächstes; nach dem zweiten Boss entscheidest du zwischen den beiden übrigen, danach bleibt ein Tor. Die Blutruinen bleiben vorn, das Höllengemäuer hinten, kein Reich kommt doppelt.
- **Neues zuerst:** Die Tore bevorzugen Reiche, die der Lauf noch nicht betreten hat, über alle NG+-Stufen hinweg.
- **Knochenwürfel vor den Toren:** einmal je Händler ein anderes Tor-Paar (**R** / RB).
- **Tiefenfaktor und Lohn nach Platz:** Bosse fern ihres gewohnten Platzes werden zäher oder schwächer (×0,85 / ×1,0 / ×1,15, gegen den gewohnten Platz gerechnet, Tempo gedämpft). Punkte und Gold zählen nach dem Platz im Durchgang, die Summe bleibt gleich.
- **Baals Traum: Trugportale statt Verzerrter Reiche.** Ein Tor lügt und führt in ein drittes Reich; im Herzschlag flackert seine Vorschau in das wahre Ziel, das Banner verrät die Täuschung danach.
- **Folgen des Wegs:** Die Echos der entfesselten Bosse und Baals letzte Gestalt folgen dem gegangenen Weg; die Hölle mischt Gegner, Objekte und Verstärkung aus den Reichen dieses Durchgangs.
- **Runenstein** sichert Weg, Tor-Angebot, Trugportal, Würfel und betretene Reiche; ältere Runensteine laden weiter. Das Pausemenü nennt die Reiche hinter den Toren.
- Neue Testparameter `?portals=`, `?lie=`, `?visited=`, `?depth=`; `?realms=` gilt in jeder Stufe. Dev-Menü: Trugportal an/aus. Banderole „SHATTERED REALMS UPDATE“, neue Gruppe in der Chronik der Versionen.

### v0.7.1 – Blood & Claw: Rhazka, die Krallenbestie

Die vierte im Bund: eine Grubenkämpferin aus den Schwarzen Stollen, die sich aus den Ketten der Orks gerissen hat.
- **Rhazka, die Krallenbestie:** wilde Mähne, blaue Kriegsbemalung, zwei Metallklauen an den gesprengten Fesseln. Der **Krallenhieb** schneidet zweimal (2 × 9, 0,34 s, Reichweite 55). Neuer Sprite-Bogen `clawer.png` samt eisblauer Glüh-Variante, eigene Klänge für Krallen, Bohrer, Sturz und Aufspießen, eine hohe, fauchende Stimme.
- **Blutung und Raserei:** Jeder Schnitt lässt 2 s bluten (3 Schaden/s, durch jeden Panzer, auch an Bossen), ein Blutstropfen verrät den Gegner. Jede Kombo-Stufe macht sie 5 % schneller, bis +20 %.
- Der **Reißwirbel** bohrt sich 260 px quer durch die Arena und prallt an Wand, Säule, Stürmenden und Schilden ab; der **Raubvogelsturz** stürzt schräg auf einen markierten Landepunkt und **spießt** den Gegner dort auf (×3 Schaden, 2,2 s betäubt).
- **Schatten der Rhazka** (Albtraum): Doppelschnitt, der bluten lässt, und ein Reißwirbel quer durch die Arena.
- Barbarenwahl mit vier Karten (**1–4**), Rhazka im Titelbild, Klauen-Symbol in der Ruhmeshalle, „Rhazkas Krallen“ im Buch der Gefallenen (Aufgespießt, Ausgeblutet). Storybild ohne „Nur einer …“.
- Feinschliff für Vesh’kar und Rhazka: Der Statusbildschirm zeigt die **Kampfkunst** des Barbaren (Fluchbruch, Blutung, Raserei) und den Krallenhieb als „2 × 9“; der Reißwirbel prallt an Vharogs Knochenschild und am Stein des Blutgötzen ab, im Bodennetz der Spinnenkönigin bohrt er nur halb so weit; mit Glutkrater brennt der Bannkreis, mit Treibsand wird er nie langsamer als 40 %; beim Raubvogelsturz fällt die Säule in Sturzrichtung. Das Dev-Menü wechselt den Barbaren mitten im Lauf.

### v0.7.0 – Blood & Claw: Vesh’kar, der Blutrufer

Ein dritter Barbar betritt die Arena – kein Fernkämpfer, sondern ein Hexer, der die Horde verflucht und an sich reißt.
- **Vesh’kar, der Blutrufer:** Widderschädel als Maske, Knochenstab mit Blutkristall; der Hieb reicht am weitesten (90), trifft aber leicht (14). Neuer Sprite-Bogen `hexer.png` samt Glüh-Variante, eigene Klänge für Stab, Fluchmal, Fluchbruch, Seelensog und Blutbann, die tiefste Stimme.
- **Fluchmal und Seelenernte:** Jeder Treffer setzt ein Mal, das dritte zerbirst durch Panzer und Standfestigkeit (+25 Schaden, bricht *Gepanzert*, stoppt die Regeneration) und gibt Wut. Das Mal sickert durch Schilde – nur die Glut des Höllenritters frisst es. Auch an Bossen, sobald ein Hieb wirklich trifft.
- **Seelensog** zieht die Gegner heran statt sie wegzustoßen, der **Blutbann** hinterlässt einen Bannkreis, der 3 s bremst, das Ausholen verlangsamt und Sprünge, Abtauchen und Ausweichen verbietet.
- **Schatten des Vesh’kar** (Albtraum): Schattenfluch und ein Seelensog, der dich heranreißt; Vesh’kars drittes Mal bricht seinen Block.
- Barbarenwahl mit drei Karten, Vesh’kar im Titelbild, Stab-Symbol in der Ruhmeshalle, „Vesh’kars Blutmagie“ im Buch der Gefallenen (Flüche zerborsten, Bannkreise gezogen).

### v0.6.9 – Ashes & Dreams: Gedränge

- **Gedränge:** Nahkämpfer, die hinter einem Verbündeten feststecken, drängeln nach ihrer Rolle – der Stau in der Ecke löst sich, und auch Schwergewichte kommen nach vorn.
- **Springer** setzen über den Vordermann hinweg; in der Luft getroffen stürzen sie ab und taumeln eine Sekunde.
- **Schwergewichte** stoßen Kleinere ohne Schaden beiseite; der Gestoßene taumelt kurz, sein angefangener Hieb bricht ab.
- **Schildträger** sind eine Wand, an der nur Springer vorbeikommen. Höchstens ein Manöver je Seite alle 6 s (Normal), 3,5 s (Hart) bzw. 2,5 s (Albtraum); nur in den Wellen.

### v0.6.8 – Ashes & Dreams: Die Chronik

- **Chronik der Versionen:** Die Versions-Plakette am Titel-Logo ist anklickbar (Zeiger darüber: goldener Rahmen und Hinweis) und öffnet ein Fenster mit der Versionsgeschichte in Kurzform – nach Updates gruppiert, die jüngsten mit Stichpunkten, ältere je eine Zeile, mit Bildlaufleiste.
- Im Hauptmenü öffnet auch **N** (Controller: **Ansicht / Create**) die Chronik; die Hinweiszeile nennt die Taste.

### v0.6.7 – Ashes & Dreams: Der Blutgötze erwacht neu

Der erste Boss ist kein Steinblock mehr, an dem man nur Schädel zurücktritt.
- **Siegelbruch:** Jeder zurückgetretene Schädel schlägt einen Riss in sein Brustsiegel. Beim dritten sackt der Götze vornüber, das Siegel klafft glühend auf, und gut 3 Sekunden lang treffen **Hiebe, Wirbel und Erdspalter** voll – bis das Siegel sich wieder schließt.
- **Blutsichel:** Er holt quer vor der Brust aus und schleudert eine Sichel aus Blut auf Kopfhöhe durch die Arena – **ducken**, rollen oder drüberspringen. In Phase 2 folgt eine zweite am Boden: erst ducken, dann springen.
- **Phase 2 – er reißt sich los:** Alle paar Sekunden rückt der Götze auf seinem Sockel vor und engt die Arena ein (bis auf 300 px); jeder zurückgetretene Schädel drückt ihn ein Stück zurück. An die Wand gedrängt holt er schneller aus.
- **Blutpilger:** In Phase 2 schreiten immer wieder zwei schildlose Kultisten vom linken Rand zum Götzen. Wer ihn erreicht, kniet nieder und opfert sich – der Götze heilt um 5 % (nie über die Phasengrenze). Ein Treffer unterbricht das Opfer.
- Neue Posen im Sprite-Generator: vornübergesackter Götze mit aufgebrochenem Siegel, Armhaltungen für die Blutsichel.

### v0.6.6 – Ashes & Dreams: Klinge und Schlächter

Korvan und Grakhul unterscheiden sich jetzt nicht mehr nur im Hieb.
- **Korvan, der Duellant:** **Riposte** nach dem perfekten Block (doppelter Schaden, bricht Schilde), **Klingenkette** (jeder dritte treffende Hieb in Folge wird zum Ausfallstich mit mehr Reichweite), **Klingensturm** (5 schnelle Treffer in vollem Lauf) und **Sturzklinge** (kleinerer Erdspalter, schon nach 5 s wieder bereit).
- **Grakhul, der Unaufhaltsame:** **Eiserner Wille** (Treffer im Ausholen brechen den Axthieb nicht ab, −30 % Schaden), **Schildspalter** (zwei Axthiebe brechen einen Schild), **Schlachtmühle** (steht fest, weiter Kreis, Endschlag wirft um) und **Erdriss** (Schockwelle über den Boden, 10 s Abklingzeit).
- Der Schattenbarbar wirbelt in der Form seines Vorbilds; Riposte und Schildspalter brechen auch seinen Block.
- Barbarenwahl, Steuerungsübersicht und Statusbildschirm zeigen die Eigenheiten; das Buch der Gefallenen zählt Riposten, Ausfallstiche, gespaltene Schilde, weggesteckte Treffer und Erdriss-Treffer.
- Sturmwirbel gibt jetzt jedem Wirbel einen Treffer mehr (statt fest vier).

### v0.6.5 – Ashes & Dreams: Feinschliff des Zufalls

- **Baals Wette im Albtraum Pflicht:** Ablehnen ist versiegelt, nach 3 s beginnt die Welle.
- **Formationen sichtbar:** Symbol neben der Wellenzahl; das Pausemenü nennt Omen, Formation und die Affixe der Champions im Feld.
- **Schützen und Wächter weichen Arena-Objekten aus**, Springer und Schwergewichte nicht.
- Albtraum-Wellen mit dem Schattenbarbaren haben ein Budget von drei großen Überraschungen – mit Zwischenfall.
- Ein Zwischenfall, der auf Albdruck oder Zangenschlag wartet, kommt spätestens beim letzten Gegner; das Wellenende wartet auf ihn.
- Developer-Modus: neuer Reiter „Zufall“ (Zwischenfall, Arena-Objekt, Affix).

### v0.6.4 – Ashes & Dreams: Arena-Objekte

- **Arena-Objekte** ab Welle 3, je Welle neu gewürfelt: Wankende Säule (Blutruinen), Dornenhecke (Finsterwald), Treibsand (Totenmoor), Pulverfass (Schwarze Stollen), Lavaspalte (Höllengemäuer); in der Hölle dazu Objekte früherer Reiche.
- Vor allem Ziele für den Tritt: Säulen umwerfen, Gegner in Hecken und Treibsand treten, Fässer in die Meute rollen. Der Erdspalter wirft Säulen um und lässt Fässer rollen.
- Je Stufe: Normal 1 Objekt mit halbem Schaden am Barbaren, Hart 1–2, Albtraum 2 – dort lösen auch Gegner sie aus, und die Lavaspalte bricht im Herzschlag auf.
- Umgebungs-Kills: +50 % Punkte, eigene Schriftzüge, Statistikzeile „Von der Arena erschlagen“.
- Testparameter `?prop=`.

### v0.6.3 – Ashes & Dreams: Zwischenfälle und Baals Wette

- **Zwischenfälle:** unangekündigt mitten in der Welle – Verstärkung, Goldgeist, Blutaltar und je Reich Wurzelbruch, Faulgas, Steinschlag, Feuerregen und Lavaflut; Chance je Stufe 20 / 25 / 35 %, eingebunden ins Überraschungs-Budget.
- **Fünf neue Wellen-Ereignisse:** Seuche, Champions-Nacht, Erdbeben (im Albtraum im Herzschlag), Goldrausch und **Baals Wette** – eine Omen-Wahl vor der Welle: mehr Schaden gegen doppeltes Gold und eine weitere Gabe. Der Beutel wächst auf elf Ereignisse.
- Drei neue Paare für das Doppelte Omen.
- Neue Statistikgruppe „Zufall“: Zwischenfälle, Goldgeister, Wetten.
- Testparameter `?incident=` und `?event=wager`.

### v0.6.2 – Ashes & Dreams: Champion-Affixe

- **Champion-Affixe:** neun zufällige Zusatzregeln für Champions – Vampirisch, Rachsüchtig, Flink, Gepanzert, Beschwörer, Brennend, Schattenhaft, Gebieter, Stachelhaut –, mit eigener Farbe, Namenszeile über dem Lebensbalken und Ausschlüssen je Eigenheit.
- Normal: ab Welle 6 ein **gezeichneter Champion** je Welle; Hart: ein Affix, jeder vierte Champion zwei; Albtraum: zwei.
- Lohn je Affix +50 % Gold und +100 Punkte; neue Statistikzeile „Affix-Champions erschlagen“.
- Testparameter `?affix=`.

### v0.6.1 – Ashes & Dreams: Gewürfelte Wellen

- **Ereignisse je Stufe:** Hart und Albtraum werden in Welle 6–20 öfter heimgesucht (zweite bis vierte Welle je 35 % bzw. 50 %, höchstens zwei je Abschnitt), ab Welle 21 zu 50 % bzw. 60 %; Normal bleibt wie bisher.
- **Doppeltes Omen (Albtraum):** ab Welle 21 zwei verträgliche Ereignisse zugleich, beide Belohnungen.
- **Überraschungen mit Maß:** Jede Welle verträgt eine (Normal) bzw. zwei große Überraschungen; der Schattenbarbar zählt mit.
- **Gewürfelte Wellen:** Streuung der Kampfrollen je Stufe, Wellenthemen Rudel und Streuner, fünf Formationen (Rinnsal, Doppelportal, Sturmflut, Flanke, Hinterhalt); in Hart ruht der Zangenschlag während eines Hinterhalts.
- Wellen mit einem neuen Gegner bringen nur Ereignisse, die alle Gegner zulassen – jetzt auch im Höllengemäuer.
- Testparameter `?formation=`, `?theme=` und `?event=bloodmoon,fog`.

### v0.6.0 – Ashes & Dreams: Hart und Albtraum mit eigenem Gesicht

Das Großupdate fasst v0.5.8–v0.5.13 zusammen: Die beiden New-Game+-Stufen unterscheiden sich nicht mehr nur in Zahlen, sondern in ihren Regeln.

- **Hart – Die Aschenacht:** Aschegänger steigen aus den Gefallenen, Blitze schlagen ein, die Blutruinen haben erwachte Eigenheiten, alle übrigen eine verschärfte Stufe, die Horde greift im Zangenschlag an.
- **Albtraum – Baals Traum:** gewürfelte Reiche, fremde Seelen, Pulshieb und Albdruck, der Herzschlag der Horde, der Schattenbarbar und verdorbene Segen mit Flüchen.
- **Bosse:** erwacht in Hart und Albtraum, im Albtraum zusätzlich entfesselt mit dem Echo des vorigen Bosses.
- **Gesicht der Stufen:** eigene Storybilder, Banner, Kulissen und Stimmung der Musik.
- **Neu in v0.6.0:** Reiter **NG+** im Buch der Gefallenen mit sieben Zählern zu den neuen Regeln (Aschegänger, Aschehäufchen, Blitz-Kills, Zangenschläge, Pulshiebe, Schattenbarbaren, verdorbene Segen); Banderole „ASHES & DREAMS UPDATE“.

### v0.5.13 – Chronicle of Scars: Asche und Traum

- **Albtraumsegen (Albtraum):** In jeder gewöhnlichen Segenswahl ist zu 30 % eine Karte verdorben – doppelte Wirkung, dafür einer von zehn Flüchen bis zum Ende des Laufs. Flüche in der Narbenchronik; Testparameter `?taint=1`.
- **Storybilder** beim Übergang in Hart („Die Aschenacht“) und Albtraum („Baals Traum“).
- **Hart:** Reichsbanner „… in Asche“, ausgeblichene, grau verhangene Kulissen, Reichsthemen einen Halbton tiefer, dumpfere Totenglocke.
- **Albtraum:** entsättigte Kulissen mit Blutstich und rotem Nebel, verstimmte Reichsthemen, im Albdruck verstummt die Musik.

### v0.5.12 – Chronicle of Scars: Der Schattenbarbar

- **Schattenbarbar (Albtraum):** ein schwarzes Abbild des gewählten Barbaren mit dessen Hieben, Tritt, Block samt perfektem Block, Ausweichrolle und im Höllengemäuer dem Wirbel – einmal je Reich nach dem ersten, mitten in der dritten oder vierten Welle. Er kämpft außerhalb der Angriffs-Token, liest Block, Rolle und Landung und grüßt nach einem vollen Treffer. Ein Tritt bricht seinen Block. Lohn: Gold wie ein Champion und eine zusätzliche Segenswahl. In Baals letzter Gestalt tritt er ein letztes Mal an dessen Seite.
- Das Bestiarium führt ihn unter „Baals Traum“.
- Testparameter `?shadow=1`.

### v0.5.11 – Chronicle of Scars: Erwacht und Entfesselt

- **Erwachte Bosse (Hart, Albtraum):** zweite Phase schon bei 60 % (Baal 75 % / 40 %), Banner „PHASE 2 · ERWACHT“ und je ein neuer Kniff – Stachelkugeln in Phase 1, Netz an der Landestelle, vierter Hydrakopf, Kreischen nach dem Wandaufprall, Lava schon auf dem Thron.
- **Entfesselte Bosse (Albtraum):** dritte Phase bei einem Viertel des Lebens; das Echo des zuletzt besiegten Bosses kämpft im Herzschlag mit (Bodenwelle, Netz, Giftlache, Geröll oder Feuersäule). Baal ruft in seiner letzten Gestalt alle vier Echos im Wechsel.

### v0.5.10 – Chronicle of Scars: Baals Traum

- **Verzerrte Reiche (Albtraum):** Finsterwald, Totenmoor und Schwarze Stollen kommen in gewürfelter Reihenfolge, Banner „Traum vom …“.
- **Fremde Seelen (Albtraum):** jeder Gegnertyp trägt die Eigenheit eines anderen derselben Rolle; Rune beim ersten Auftreten, Schimmer in der Farbe des Herkunftsreichs.
- **Pulshieb (Albtraum):** Treffer im Herzschlag machen ×1,5 Schaden (Bosse ×1,25).
- **Albdruck (Albtraum):** alle 16 s zieht sich die Sicht 2 s lang eng zusammen, angekündigt durch einen doppelten Herzschlag.
- Der Runenstein sichert Reichsfolge und Seelen; Testparameter `?realms=…` und `?soul=…`.

### v0.5.9 – Chronicle of Scars: Die Aschenacht

- **Aschegänger (Hart):** Erschlagene Gegner hinterlassen manchmal ein glimmendes Aschehäufchen, aus dem nach 3 s ein grauer Aschegänger aufsteigt – Tritt, Erdspalter oder Rolle löschen es und geben Wut.
- **Blitzschlag (Hart):** Das Wetterleuchten schlägt ein – fahlblaue Warnkreise, dann trifft der Blitz Barbar und Gegner; Blitz-Kills bringen +50 % Punkte, ein Blitz in ein Aschehäufchen weckt den Aschegänger sofort.
- **Erwachte Blutruinen (Hart, Albtraum):** Ghul (Leichenfresser), Kultist (Blutopfer), Skelettschütze (Salve) und Brut (Kettenhieb) bekommen eigene Eigenheiten.
- **Verschärfte Eigenheiten (Hart, Albtraum):** alle 16 übrigen Eigenheiten bekommen eine härtere Stufe.
- Testparameter `?ashen=1`: in Hart hinterlässt jeder gewöhnliche Gegner ein Aschehäufchen.

### v0.5.8 – Chronicle of Scars: Jede Stufe ein eigener Feind

- **Gegner-KI je Stufe:** Atempause, Geduld beim Aussitzen eines Blocks, rote Hiebe gegen Blockende, Nachsetzen nach der Rolle, Schüsse in den Rücken, Hiebfolge und Seitenwahl beim Erscheinen haben jetzt eigene Werte für Normal, Hart und Albtraum. Normal wird dadurch etwas nachsichtiger, Hart bleibt beim bisherigen Stand.
- **Zangenschlag (Hart):** Zwei Nahkämpfer von beiden Seiten holen gleichzeitig aus – angekündigt durch rote Warnkreise unter beiden, einen flackernden Strich am Boden und ein Zischen.
- **Herzschlag der Horde (Albtraum):** Im Takt des Herzschlags greift ein Gegner mehr an.
- Testparameter `?ai=0` bis `?ai=2`: Gegner-KI einer anderen Stufe.

### v0.5.7 – Chronicle of Scars: Keine Zuflucht in der Luft

- **Landung abpassen:** Springt der Barbar, holen Nahkämpfer nicht mehr ins Leere aus – sie warten und schlagen so zu, dass der Hieb bei der Landung trifft. Das „!“ erscheint kurz davor: nach der Landung blocken oder rollen.
- **Springer setzen nach oben nach:** Ghul, Werwolf und ihre Verwandten passen ihren Satz der Höhe des Barbaren an; der Hieb der Schwergewichte reicht höher.
- **Schützen zielen nach oben:** Pfeile, Speere und Gift fliegen auf die Höhe, in der der Barbar beim Eintreffen sein wird. Am Boden fliegen sie flach wie bisher – Ducken hilft weiter.
- **Der Doppelsprung kostet:** Er zehrt so viel Ausdauer wie eine Rolle (verhindert wird er nie), in der Luft lädt die Ausdauer nicht nach, und nach der Landung ist der Barbar einen Wimpernschlag lang gebunden. Löst du aus ihm den Erdspalter aus, gibt es die Ausdauer zurück; im Bosskampf ist er frei.
- Bodenwellen, Feger, Pfützen und Stampfer lassen sich weiterhin überspringen.

### v0.5.6 – Chronicle of Scars: Gegner lesen den Kampf

- **Block aussitzen:** Wer seine Deckung lange hält, wird nicht mehr stur bearbeitet – Nahkämpfer warten auf die Lücke und stoßen hinein, sobald der Block fällt; nach kurzer Zeit schlagen sie trotzdem zu.
- **Schwergewichte durchbrechen:** Gegen einen Blockenden holen sie öfter zum roten, unblockbaren Hieb aus (erst ab den Wellen, in denen es rote Hiebe gibt).
- **Nachsetzen:** Springer nutzen das Ende einer Rolle und setzen sofort nach.
- **Klügere Fernkämpfer:** Schützen und Werfer bleiben hinter den eigenen Nahkämpfern, weichen vor einem Ansturm zurück (bis sie am Rand stehen) und schießen schneller, wenn du ihnen den Rücken zukehrst.
- **Angriffsdirektor:** Nach einem vollen Treffer und bei wenig Leben greift kurz einer weniger an; wer mit langer Combo unberührt dominiert, bekommt einen Angreifer mehr.

### v0.5.5 – Chronicle of Scars: Gegner kreisen ein

- **Zange statt Klumpen:** Nahkämpfer greifen bevorzugt von der Seite an, auf der gerade niemand zuschlägt, und neue Gegner erscheinen eher dort, wo weniger stehen.
- **Abstand untereinander:** Gegner auf derselben Seite stehen nicht mehr ineinander; wer angreifen darf, drängt sich durch die Wartenden nach vorn.
- **Gestaffelte Angriffe:** zwei Nahkampf-Hiebe beginnen nie im selben Augenblick.
- **Lauern auf Abstand:** wer nicht angreift, wartet außer Reichweite des Erdstoßes und zieht sich nach dem eigenen Angriff zügig dorthin zurück – ein Tritt erwischt nicht mehr die ganze Meute.

### v0.5.4 – Chronicle of Scars: Status-Bildschirm, Runenstein und Statistik

- **Runenstein:** nach jedem Boss und zu Beginn jedes New Game+ wird der Lauf gesichert. Einmal nach dem Tod (Game Over → Vom Runenstein weiterkämpfen) und einmal nach dem Beenden (Pause → Speichern & Beenden, Hauptmenü → Fortsetzen) geht es beim Händler weiter. Banner, Rückfrage und Hinweise im Hauptmenü und im Game Over weisen auf die einmalige Nutzung hin.
- **Status-Bildschirm** (Pause → Status): links dein Barbar mit Leben, Gold, Welle, Erschlagenen, Schwierigkeit, Vorräten und wirkenden Abschnitts-Vorräten; rechts vier Reiter.
- **Werte:** alle Kampfwerte auf einen Blick – Schaden von Hieb, Tritt, Wirbel und Erdspalter, Reichweiten, Abklingzeit, Schadensreduktion, Block, Ausdauer, Tempo, Heilung und Goldertrag. Was Segen, Ausrüstung oder Vorräte verändert haben, leuchtet golden (gestärkt) oder rot (geschwächt).
- **Ausrüstung, Blutsegen, Vorräte:** jede gekaufte Ware, jeder Segen und jeder Vorrat mit Stufe und Beschreibung.
- Bedienung mit ←/→ bzw. Tab (Reiter), ↑/↓, Maus und Controller; Esc führt zurück in die Pause.
- Das Pausemenü ist wieder kompakt – die Listen von Segen und Ausrüstung sind in den Status-Bildschirm gewandert.
- **Statistik** („Buch der Gefallenen“, Hauptmenü nach dem ersten beendeten Lauf): dauerhafte Zähler über alle Läufe in sieben Reitern – Chronik mit Rekorden, Kampf (auch Schaden, Hiebe, Tritte, Blocks, Ausweichen), Bestiarium (alle 20 Gegnerarten), Schicksal (Todesorte, ärgster Feind, Omen), Bosse (Kämpfe, Siegquote, Bestzeit, Niederlagen, Baal je Stufe; unbekannte Bosse verpixelt), Barbaren und Beute. Testläufe zählen nicht; ältere Spielstände übernehmen ihre Rekorde aus der Ruhmeshalle. Export und Import der Ruhmeshalle nehmen die Statistik mit.
- **Atmosphäre je Stufe:** Hart mit Ascheregen, fahlem Schleier, Wetterleuchten und Donnergrollen, Albtraum mit schwarzer Asche, aufsteigender Glut, Blutnebel, blutigem Licht und einer Dunkelheit, die im Herzschlag pocht.

### v0.5.3 – Bazaar of the Damned: Händler mit Reitern, volle Tastenbelegung, Controller

**Neue Waren, mehr Stufen, höhere Preise**
- **12 neue Waren:** Steinhautsalbe, Krähenmünze und Blutrauschtrunk als Vorräte bis zum nächsten Händler; Eisensporen, Eisenlunge und Vampirzahn im Rüstzeug; Wirbelkette, Duellantenring und Feldscherbeutel bei den Arkana; Henkersmal, Krone des Zorns und Schwur des Unbeugsamen bei den Höllenwaren.
- **Mehr Stufen:** Rüstzeug und Arkana haben 5 Stufen statt 3 (in New Game+ weiterhin eine mehr je NG+-Stufe), der Trankgürtel 3, die Rabenschwinge 4; Höllenstahl und Dornenpanzer 3, die Ewige Glut 2.
- **Höhere Preise:** alle Waren rund 25 % teurer; der Kettenpanzer wirkt jetzt multiplikativ.
- **Scrollende Warenliste:** Reiter mit mehr als 7 Waren scrollen, **1–9** wählt direkt.
- Henkersstreich und Schlächterrausch addieren sich mit Henkersmal und Krone des Zorns.

**Volle Tastenbelegung, Händler und Tor per Maus, Controller**
- **Alles umbelegbar:** Neben den Kampfaktionen lassen sich jetzt auch Händler/Tor (E), Knochenwürfel (R), Pause (P), Tastenleiste (H), Ton (M), Sprache (T) und Röhrenbild (C) frei belegen – auch mit Maustasten. Fest bleiben nur Enter, Esc und die Pfeiltasten, damit man sich nicht aussperrt.
- **Tastenbelegung mit Reitern** (Kampf / Allgemein, Wechsel mit **Tab** oder Klick); ein Hinweis nennt, wem eine übernommene Taste vorher gehörte. Ältere gespeicherte Belegungen werden ohne Doppelbelegung ergänzt.
- **Erdspalter auf eigener Taste:** Er lässt sich zusätzlich auf eine eigene Taste legen (weiterhin nach dem Doppelsprung); Ducken in der Luft löst ihn wie gewohnt aus.
- **Menüs folgen den Bewegungstasten:** Wer die Bewegung umlegt, steuert auch die Menüs damit.
- **Händler und Tor per Maus:** anklicken, und der Barbar läuft selbst hin und öffnet den Laden bzw. schreitet durchs Tor; unter dem Zeiger leuchten beide auf. Den Laden verlässt man auch per Rechtsklick oder „Zurück in die Arena“.
- Alle Hinweise (Pause, Optionen, Steuerung, Segenswahl, Händler) zeigen die aktuelle Belegung.
- **Controller-Unterstützung:** Gamepads funktionieren per Plug & Play im Kampf und in allen Menüs, parallel zu Tastatur und Maus. Neuer Steuerungsmodus **Controller** mit eigener, frei umbelegbarer Belegung; Tastensymbole passen sich an (Xbox bzw. PlayStation ✕ ○ □ △). Buchstabenauswahl für die Ruhmeshalle, Vibration bei schweren Treffern (abschaltbar), Pause beim Trennen.

**Höllenwaren und Reiter beim Händler**
- **Der Laden hat Reiter:** Vorräte, Rüstzeug, Arkana und – nur in New Game+ – Höllenwaren. Wechsel mit **←/→** oder per Klick, die Auswahl je Reiter bleibt erhalten.
- **19 neue Waren:** Abschnitts-Vorräte bis zum nächsten Händler (Kriegsbemalung, Kriegshorn, Bannsiegel), neues Rüstzeug (Bärenherz, Wolfsläufe, Eisenarmschienen, Salamanderhaut), Verbesserungen für Trank, Wirbel und Erdspalter (Trankgürtel, Alchemistenkessel, Sturmrune, Bebenstein, Rabenschwinge) und die Geierkralle für mehr Gold.
- **Höllenwaren für New Game+:** Höllenstahl, Dornenpanzer, Seelenkäfig und Ewige Glut ab NG+1, Verbotene Reliquie (seltener Segen) und Blutpakt ab NG+2.
- **New Game+ lohnt sich:** Gegner lassen in NG+1 das 1,5-fache, in NG+2 das Doppelte an Gold fallen, und vor der ersten Welle jedes NG+ wartet schon der Händler.
- Neue Pixel-Symbole für alle Waren; wirkende Vorräte im HUD; die Abklingzeit des Erdspalters sinkt höchstens bis 2 s.

### v0.5.2 – Trials of Baal: Schwierigkeitsstufen und Vharog der Ausgezehrte

**Vharog der Ausgezehrte**
- **Neuer Boss der Schwarzen Stollen:** **Vharog der Ausgezehrte**, ein hagerer, gebeugter Dämon mit Schädelgesicht, kleinen schwarzen Hörnern und einem Schild aus verwachsenen Knochen, ersetzt Kragg den Mauerbrecher. Die Taktik bleibt: Von vorn hält sein Schild jeden Hieb, also seinen Ansturm in die Wand lenken – betäubt nimmt er 1,5-fachen Schaden.
- **Krallen und Kreischen:** schneller Klauenstoß (blockbar) und Überkopf-Krallenhieb (nicht blockbar, in Phase 2 mit Bodenwellen). Wer ihm zu nah kommt oder im Rücken klebt, wird **weggekreischt** – rot angekündigt, raubt Ausdauer und stößt weg; die Rolle entgeht ihm. In Phase 2 schmerzt das Kreischen zusätzlich.
- Neuer handgepixelter Sprite-Bogen `vharog.png` mit 15 Posen (Laufen, Klaue, Hieb, Kreischen, Ansturm, betäubt, taumelnd, Tod), eigener Kreisch-Ton, kleineres Bildnis in der Boss-Parade des Abspanns.

**Schwierigkeitsstufen**
- Die Durchläufe sind jetzt benannte **Schwierigkeitsstufen**: erster Durchlauf **Normal**, NG+1 **Hart**, NG+2 **Albtraum** – angezeigt im Pausemenü, im HUD, im NG+-Banner und im Siegesmenü.
- **Normal ist gut schaffbar:** Wellengegner mit ×0,9 Leben und ×0,8 Schaden, seltener rote Hiebe, sanftere Höllenwellen, +10 % Heilung nach jeder Welle und jedem Boss, ein Heiltrank zum Start. Bosse unverändert.
- Hart und Albtraum behalten die bisherigen NG+-Werte; Bosse haben eigene Faktoren für Leben und Schaden.
- **Neue Musik:** ein eigenes Thema für jeden Abschnitt (wächst mit den Wellen) und für jeden Boss (zieht mit jeder Phase an), weiche Überblendungen, gedämpft in Pause und Menüs. **Kampfschreie** des Barbaren bei Wirbel und Erdspalter.

### v0.5.1 – Fall of Baal: Bosse, Spielende, New Game+

**Beasts of Baal: handgepixelte Bosse**
- Alle fünf Bosse sind jetzt **handgepixelte Sprites** aus dem Sprite-Generator statt Laufzeit-Zeichnungen – im selben Stil wie die übrigen Monster, mit Schlüsselposen: Blutgötze (Körper mit Rissen in Phase 2, eigener Arm für Wurf und Faustschlag), Spinnenkönigin (hängend, Stich, Laufen, Sprung, feststeckend), Hydraköpfe (geschlossen, offen, Biss; Hauptkopf mit Knochenkrone), Kragg (Laufen, Schildstoß, Hammer, Ansturm, betäubt) und Baal (auf dem Thron, Krieger, wahre Gestalt und Fäuste).
- Treffer-Blitz, Auftauchen und Verblassen funktionieren ohne Auslesen der Bilddateien und damit auch per Doppelklick (`file://`); fehlt ein Bogen, zeichnet das Spiel den Boss wie zuvor selbst.
- Die Boss-Parade im Abspann zeigt die neuen Sprites. Der Generator kennt jetzt eigene Rastergrößen für große Figuren; Vorlagen für alle Boss-Bögen liegen in `assets/sprites/guides/`.

**Echte Bosse statt Champions**
- Nach der fünften Welle jedes Abschnitts ein eigener **Bosskampf** in einer gesperrten Arena, mit voller Heilung davor, eigener breiter Lebensleiste mit Phasen-Kerben, Taktik-Hinweis, Titelkarte, Phasenwechsel und eigener Musik. Der Champion am Abschnittsende entfällt.
- **Der Blutgötze** (Schädel zurücktreten, Stachelkugeln meiden), **die Spinnenkönigin** (Sprunghiebe, dann Bodenkampf), **die Moorhydra** (Köpfe beißen fest, Hauptkopf mit Giftatem), **Kragg der Mauerbrecher** (Ansturm in die Wand lenken) und **Baal** mit drei Phasen (Kugeln zurücktreten, parieren, Erdspalter auf die Faust und ins Herz).
- Neu: Geschosse lassen sich mit dem Tritt zurückschleudern; Geröll, Netzteppiche, Eiersäcke, Giftatem und Lava als Gefahren der Bosse.
- Seltene Segen und der Händler kommen jetzt nach jedem Boss.

**Das Spiel ist durchspielbar**
- Das Höllengemäuer ist nicht mehr endlos: Welle 21–25, dann Baal und ein **Abspann** mit Epilog, Parade der Bosse und Statistik.
- **New Game+** bis NG+2: Segen, Gold, Ausrüstung und Punkte bleiben, Gegner und Bosse werden stärker und zahlreicher, Punkte zählen ×1,5 / ×2, Obergrenzen von Segen und Waren steigen je Stufe.
- **Wahres Ende** nach NG+2: Thron besteigen oder zerschlagen – zwei Epiloge, eigenes Siegesbild, Abzeichen im Titel.
- Ruhmeshalle: ein Eintrag je Lauf (wird in New Game+ aktualisiert), Kronen für vollendete Durchläufe.
- Testparameter `?boss=<abschnitt>`, `?ng=1|2`, `?credits=1|2`.

### v0.5.0 – Earthsplitter: Wellen-Ereignisse, Eigenheiten, Doppelsprung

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

### v0.4.1 – Shop from Hell: Händler, zweiter Barbar, Menüs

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

### v0.4.0 – Abschnitte und Blutsegen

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

Current version: **v0.10.35**

A 2D arena brawler for the browser (HTML5 Canvas, plain JavaScript). Playable in German and English.

The look is inspired by 16-bit console games: the world is drawn at 480×270 pixels and scaled up crisply, with colour bands and dithering instead of smooth gradients, hand-pixelled sprites for the barbarian and every monster (each with its own palette, champions in blood red and gold), a built-in pixel font (umlauts included), mosaic transitions and an optional CRT filter. Torches, fires and lightning cast real light (WebGL 2): figures, columns and bells throw long shadows and catch a rim of light, the moon sends shafts through the clouds, and flames glow. Fog drifts across the ground, pools and ice mirror the figures, and the air shimmers above lava and sand. In the Infernal Keep heavy chains hang in the foreground and open up around the barbarian. Blood, scorch marks and cracks stay on the ground for 20 seconds. Enemies and some of the lords step forward out of the depth in stages of size, portal rings have a front and a back, and heavy stomps hurl rubble at the camera.

### Getting started

Open `index.html` in your browser – it also works with a double-click (`file://`); no installation or build step required.

### Menus

On start-up the game loads everything in advance – scripts, characters, the scenery of every realm and the light effects – so nothing stutters during a run. Meanwhile a blade in the forge heats through from hilt to tip. Once everything is ready, the screen stays until you click or press a key (“Kindle the embers”) – so you can finish reading the word of counsel, and as browsers only allow sound after that, music and effects play from the very start. After a short studio intro (GlowishCoding, about 3 seconds – any key or click skips it) the game opens on the **main menu**. It is made of tiles, each with its own pixel icon: on top the modes **Blood Arena** · **Endless Descent**, below them **Hall of Legends** · **Deeds** · **Mastery** · **Statistics** · **Options**. When a [runestone](#runestone) awaits, **Continue** comes first as an extra mode tile, with the wave, region and score of the saved run below the tiles. A line beneath the tiles describes the one you chose. Tiles that are still sealed stand greyed out with a lock: the [Endless Descent](#endless-descent) opens after your first victory over Baal, Mastery opens once a barbarian has experience, Statistics and [Deeds](#deeds) after your first finished run. You can select a locked tile (the line names what it takes) but not open it. In the main menu **←/→/↑/↓** (or your movement keys, mouse wheel) choose a tile, ↑/↓ switches between the rows. Behind it Baal’s horned shadow looms over the Infernal Keep with glowing eyes, and beneath the blood moon the four barbarians stand on rocky ledges – the one you chose last lit by firelight. Every menu works the same way – **↑/↓** (or your jump/duck keys, mouse wheel) chooses, **Enter** confirms, **Esc** goes back. The mouse works everywhere too: point at an entry to highlight it, left-click to pick it (also for the barbarian choice, boon cards, the merchant and key bindings).

- **Statistics** (“Book of the Fallen”): opens in the main menu once your first run has ended – by death, by yielding or by defeating Baal. It counts across all runs, in nine tabs: **Chronicle** (runs, deaths, victories, time played, records such as best score, highest wave, best combo, swiftest victory over Baal; plus the Shattered Realms: how many of the eleven middle realms you have ever entered, false gates followed, gates recast), **Battle** (foes, champions, bounties, waves, damage dealt and taken, mightiest blow, strikes, kicks, blocks, evasions, guards kicked apart, whirlwinds, plunge attacks; under “The Lords’ Undoing” souls sealed in the coffin, rats crushed and rallies won), **Bestiary** (all 52 kinds of foe by realm across three pages: slain, champions among them and how often it slew you – foes you never met stay “???”; the Shadow Barbarian is listed under “Baal's Dream”), **Sagas** (fifteen pages of backstory: for every realm its saga, its lord and its four foes, plus the four barbarians and the abyss – each line opens only as you play, a lord's saga only once you have beaten him), **Fate** (deaths per realm, deadliest ground, your nemesis, your most travelled path through the three middle realms, dark omens endured by kind), **Bosses** (all 13 across three pages: fights, victories, win rate, best time and defeats per boss, plus your victories over Baal per tier – bosses you never fought show only a pixelated shadow), **Barbarians** (runs, victories, foes slain, best score, time played and favourite realm – the one with the most boss kills – per barbarian), **NG+** (the rules of the Night of Ash and of Baal's Dream: ash walkers risen and ash heaps doused, foes struck down by lightning, pincer strikes survived, pulse strikes, Shadow Barbarians slain, tainted boons taken) and **Spoils** (gold, wares, blood boons, bone dice, potions, phoenix feathers). Switch tabs with **←/→**, Tab, the mouse wheel or a click, pages with **↑/↓** or a click on ◀ ▶; **Esc** goes back. Just like in the Hall of Legends, **E** exports the Hall of Legends and your statistics as a `.json` file and **I** imports such a file. Test runs (`?wave=…`, `?boss=…` etc.) never count. If you played before the statistics existed, you will find them right away; records are then taken from the Hall of Legends, totals count from the update on.
- **New version:** when the server holds a newer version of the game than your browser is showing, a banner appears at the top of the main menu. Click it (or press **U**, **X / □** on a controller) to load it. While paused, the notice stands beside the version number; nothing reloads from there. There is no check when the game is opened with a double-click (`file://`).
- **Chronicle of Ages:** click the version badge on the title logo (or press **N**, **View / Create** on a controller) to open a window with the version history – grouped by update, each with an opening line, every version with one to five key points. Scroll with **↑/↓** or the mouse wheel, **←/→** leaps from update to update (controller: d-pad or **LB/RB**), **PgUp/PgDn** turns a page, **Home/End** jumps to the start or the end. **Esc**, **Enter**, right-click or **N** again leads back.
- **Options:** separate music and effects volume (10% steps, with **←/→**, by clicking the bar or by dragging), sound on/off, language, CRT filter, **Visual effects** (see below), fullscreen, input mode and **Key bindings …**. Everything is saved in your browser. Available from the main menu and while paused. From the main menu only: **Reset progress …** – export a backup, erase the statistics, clear the Hall of Legends, reset mastery, reset deeds or erase all progress (mastery, deeds, NG+ tiers, true ending and runestone included); every erasure asks first, settings remain.
- **Pause** (**P** / **Esc**, P rebindable): Fight on · Status · Deeds · Controls · Options · Yield the run. *Yield the run* asks first; the run then ends as if you had fallen, and your score still counts for the Hall of Legends. After a boss (while the merchant and the gate stand in the arena) **Save & quit** joins the list – it asks first, then takes you to the main menu.
- **Game over:** after entering your name: Fight again · Change barbarian · Hall of Legends · Main menu. If the run bears a [runestone](#runestone), **Rise at the runestone** comes first. If you fall in an unlocked NG+ tier, the first entry reads “Fight again in New Game+1” (or +2) and starts there with your legacy. In the Endless Descent it reads “Descend again”.
- **Victory** (after Baal and the credits): name entry, Hall of Legends, then Begin New Game+ · Hall of Legends · Main menu. Going to the main menu ends the run, but the NG+ tier you reached stays unlocked as a starting point (see [Ending & New Game+](#ending--new-game)).

### Barbarians

Via the **Blood Arena** tile (or **Endless Descent**) you choose your barbarian: **←/→** (plus the mouse wheel in mouse mode) or **1–4** chooses, **Enter** or your slash key confirms, **Esc** goes back. Your choice is saved and preselected next time. Each card shows the barbarian's [mastery rank](#mastery) at the top right; **↑/↓** switches the chosen barbarian's palette (every one unlocked: Normal, Marked, Bone White, Blood Gold, Abyss).

**I** (controller: **Y / △**, mouse: right-click, also the help key **H**) opens the chosen barbarian's **Ways of War**: portrait, weapon, stats and rank on the left; on the right their style of fighting and a paragraph each on slash, both traits, whirlwind and plunge attack – with the true base values from `js/config.js` (without scars). **←/→**, the mouse wheel, **1–4** or ◀ ▶ pages through the barbarians, **Enter** or your slash key takes the one shown into battle, **Esc**, **I** or right-click returns to the selection.

Coming from the main menu, a short **prologue** in five pictures follows: five lines tell how the red moon wakes the hordes of the night – and who stands against them. **Enter**, your slash key or a click finishes the line or turns to the next, **Esc** skips; otherwise it plays on by itself. Then the controls board explains moves, foes and survival; it stays until you march into battle with **Enter**, your whirl or a click. “Fight again”, “Change barbarian”, starting in NG+ and New Game+ skip the story picture.

Once you have reached New Game+, choosing your barbarian is followed by the **tier choice** (“Choose your trial”): **Normal** or any unlocked NG+ tier, with the legacy of the highlighted tier shown below. **↑/↓** or the mouse chooses, **Enter** or a click confirms, **Esc** returns to the barbarian choice. Your choice is preselected next time.

| | **Korvan** – Blade of the Ruins | **Grakhul** – The Butcher | **Vesh’kar** – The Bloodcaller | **Rhazka** – The Clawbeast |
|---|---|---|---|---|
| Weapon | broadsword | two-handed war axe | bone staff with a blood crystal | twin steel claws on broken iron shackles |
| Strike | 20 damage, swift (0.46 s) | 30 damage, a wide and sluggish swing (0.82 s), a little more reach and knockback | 14 damage, middling speed (0.56 s), the longest reach (90) | **two cuts** of 9 damage, the fastest of all (0.34 s), the shortest reach (55); little energy per cut |
| Traits | **Riposte:** after a perfect block, your next slash within 1.2 s is a riposte – double damage, breaks shields and the Shadow Barbarian's guard.<br>**Blade chain:** the third landed slash in a row (at most 0.5 s apart) becomes a **lunge**: +40 reach, ×1.5 damage and knockback, a leap forward. A kick, a roll or a full hit breaks the chain. | **Iron will:** a full hit taken while winding up or striking does not stop the swing – 30% less damage, no knockback. The combo still breaks.<br>**Shieldsplitter:** two axe blows within 2 s on the same shield break the guard like a kick (the Shadow Barbarian's too). The first still glances off. | **Hex mark:** strike, soul vortex and blood ward each set a violet mark (shown above the head, even in fog and on *shrouded* champions; it fades after 4 s without a new one). The third one **bursts**: 25 extra damage, through armour and poise, breaks *ironclad* like a kick and keeps the bog troll from healing for 3 s. A mark seeps through shields and the Shadow Barbarian's guard – the third one breaks his block – only the embers of the hell knight's shield devour it; in return the staff never catches fire there. The burst does not break a war cry or a charge.<br>**Soul harvest:** every hex burst grants +10 energy. | **Bleed:** every cut and the rending whirl draw blood – 3 damage per second for 2 s, it only refreshes, ignores all armour and keeps the bog troll from healing; a drop of blood above the head gives the foe away even in fog. Headsman’s Strike executes through bleeding too, and a bleeding cultist cannot make his offering. The black goblin only escapes the first cut; counter-strike and *thorned* count once per strike.<br>**Frenzy:** every combo tier (every 5 hits) makes her 5% faster – strike, kick and stride, up to +20%. A full hit breaks the combo, and the frenzy with it. |
| Whirl | **Blade storm:** 0.9 s, 5 hits of 10, little knockback – he keeps moving at full speed | **Slaughter mill:** 1.1 s, stands firm, the axe sweeps flat around him at radius 140 (a ring of embers on the ground shows its reach), 3 hits of 15, then he heaves it up for a **final blow** (30 damage, fells everyone) | **Soul vortex:** 0.9 s, a maelstrom of ghosts at radius 125, 3 hits of 10 – it **drags foes in** instead of hurling them away (not bosses, bounty targets or the Shadow Barbarian); every hit sets a mark | **Rending whirl:** 0.6 s, she **drills 260 px** across the arena in the direction she faces, 6 hits of 7, each foe at most twice – all of them bleed. The arena wall, a column, a charging brute, a raised shield, Vharog's bone shield (from the front) or the Blood Idol's stone deflect her and she spins out on the spot; in quicksand and in the Spider Queen's ground web she drills only half as far. Ash piles in her path go out, kegs roll, columns topple |
| Plunge attack | **Falling blade:** smaller ring (100), 1.2 s stun, ready again after just **5 s** | **Earthrift:** the usual impact, then a **shockwave** runs 240 px along the ground to both sides (1 s stun, leaping foes escape it); cooldown **10 s** | **Blood ward:** 10 damage and only a 0.8 s stun, but a mark and a **binding circle** that lingers for 3 s: foes inside move at 40% speed (bounty targets at 70%, never slower even on quicksand), wind up at half speed, cannot leap (no lunge, no vault, no evasive hop) and cannot burrow; ash piles inside go out, and ghouls cannot feed there. With **Magma Crater** the whole circle burns (8 damage/s) and lights kegs | **Raptor dive:** she plunges **at a slant** onto a landing point 120 px ahead (a crosshair on the ground marks it). Whoever stands there is **impaled**: triple damage, 2.2 s stun, bleeding. Everyone else in the smaller ring (90) is stunned for 1 s; a column in the ring topples in the direction of the dive |

Kick, block, dodge roll, double jump, boons and the merchant's wares are the same for all (Stormwhirl grants every whirl one more hit). So that the whirl charges just as fast despite the slower axe, every axe hit grants a little more energy. The whirl and the plunge attack tear a **battle cry** from the barbarian's throat – Grakhul's runs deeper, Vesh’kar's deepest of all, Rhazka's is a high, snarling hiss.

Each barbarian has their own names for the whirl and the plunge attack (Blade storm and Falling blade, Slaughter mill and Earthrift, Soul vortex and Blood ward, Rending whirl and Raptor dive). In the game you always see the chosen barbarian's names; “whirlwind” and “plunge attack” are only the umbrella terms, as in key bindings, statistics and deeds.

### Mastery

Every barbarian grows across all runs: each run earns **experience (XP)** – even one that ends early – and the barbarian climbs to **rank 100**. Each barbarian has a rank of their own. Every rank brings a **scar**; so every barbarian slowly grows stronger, and even a failed run moves them forward.

- **Experience:** 10 XP per wave survived, 30 + 10 × the boss's place in the run (40 … 80), 25 XP for a realm this barbarian enters for the first time, 100 XP for Baal's fall and 1 XP per 5 kills. Hard counts ×1.5, Nightmare ×2; in the Endless Descent the circle factor applies instead (I ×1, II ×1.5, III ×2, then +0.25 per circle up to ×4), and Baal's fall counts in every circle. Test runs (`?wave=…`, `?mastery=…`, dev cheats …) do not count.
- **Curve:** rank n → n + 1 costs 60 + 12 × (n − 1) XP – quick at first (rank 5 after 312 XP, rank 10 after 972), long at the top (rank 50 after 17,052, rank 100 after 64,152 XP).
- **Settled at the end of a run** (death, giving up, victory, save & quit): at the bottom right of the game-over screen (next to the score on victory) you see the XP per source, the rank bar fills, every rank rings like an anvil and bell, and the new scars are listed below. Each run only counts its gains: fighting on from the runestone or continuing in New Game+ never counts twice.
- **A new rank takes hold in the next run:** the rank is frozen when a run begins; scars earned during the run apply from the next one. A runestone keeps the rank the run started with.

| Scars | at rank | Effect |
|---|---|---|
| **Base scars** | every rank not divisible by 5 (plus the last one at rank 100) | in turn health → damage → stamina recovery → role value, 20 times each, weighted by role (table below) |
| **Barbarian scars** | 5, 15 … 95 | sharpen traits, whirlwind and plunge attack (e.g. Korvan's riposte ×2.25, Grakhul's final blow 40, Vesh’kar's hex burst 35, Rhazka's bleed 5/s) |
| **Starting boons** | 10, 20 … 100 | rank 10: +1 healing potion · 20: 50 gold · 30: a bone die · 40: **First rite** (a boon choice before wave 1) · 50: a phoenix feather · 60: +1 healing potion · 70: starting gold 150 · 80: a second die · 90: all merchant prices −10% · 100: the first rite turns rare (with barbarian boons) |

| Rank 100 | Korvan | Grakhul | Vesh’kar | Rhazka |
|---|---|---|---|---|
| Health (rank 1: 100) | 140 | 160 | 140 | 120 |
| Damage | +25% | +20% | +15% (whirlwind and plunge attack ×1.61) | +20% |
| Stamina recovery (20/s) | 26/s | 24/s | 26/s | 28/s |
| Role value | energy gain +30% | damage taken −10% | whirlwind and plunge attack +40% | running speed +15% |

Scars apply on every tier and cannot be set aside; enemies do not grow with them. They stack with blood boons (bonuses add up, factors multiply), and the boons' floors remain. Starting boons are added to an NG+ legacy too, capped as in the shop.

- **Marked:** reaching rank 100 makes a barbarian **Marked** with a palette of their own – Korvan with a gold-edged blade and blood-red cloak, Grakhul in black fur with a smouldering axe, Vesh’kar in a blood-red robe with golden runes, Rhazka with blood-red claws and war paint. It is put on automatically and can be taken off in the barbarian selection with **↑/↓** or in the **Guise** (key **G**); the shadow barbarian wears it too. After that, every 1,500 XP earn a **star of glory** (★).
- **Display:** the number in the crest's tip is the rank, and the crest's rim turns from iron (1–24) through bronze, silver and gold to smouldering gold (100). In battle a slim **experience bar** below the energy bar shows the XP to the next rank (from rank 100 to the next star of glory), including this run's XP; rise in rank mid-run and the crest's number jumps to the new rank with a golden chevron while a short notice names the new scar – like every scar, it only takes hold in the next run. In the barbarian selection, each card shows the rank with an XP bar at the top right, and the line below names the chosen barbarian's next scar. On the status screen (pause), the **Mastery** tab lists rank, base scars with their total effect, barbarian scars and starting boons; the values on the stats tab already include the scars. From rank 50 on, the tier selection points you to Hard. The Hall of Legends shows the rank below the barbarian icon.
- **Reset and export:** Options → Reset progress → **Reset mastery** (all barbarians back to rank 1, the palette returns to Normal). The export file (since `version: 4`, now `version: 6`) carries the mastery; on import, each barbarian keeps the higher progress.
- **In the main menu:** the **Mastery** tile (open once a barbarian has experience) shows each barbarian (tabs, ←/→) with rank, XP, the total effect of the base scars and the whole path from rank 2 to 100 – earned bright, open muted, a golden line marks where you stand; ↑/↓, PgUp/PgDn, Home/End or the mouse wheel scroll, and below the list you see the effect and how much XP is still missing.
- **Test:** `?mastery=40` plays every barbarian at that rank (1–100), saves nothing and counts as a test run.

### Deeds

93 deeds in ten groups – **The Descent**, **Lords' Tricks**, **War Arts**, **Omens & Horde**, **Gold, Merchant & Abstinence**, **Barbarians & Mastery**, **Ash & Dream**, **Shattered Realms & Arena**, **The Abyss** and **Secrets** – each with a pixel icon of its own and a rank: **bronze**, **silver** or **gold** (15 / 47 / 31). The rewards are purely cosmetic – titles and three palettes, no stats – so the Hall of Legends stays comparable.

- **Screen:** the **Deeds** tile in the main menu opens after your first finished run, and its line counts the deeds earned (“27 of 71”); you can also open it from the pause menu. Switch groups with **←/→**, Tab, mouse wheel, click or LB/RB, move through the list with **↑/↓**, PgUp/PgDn and Home/End; **Esc**, B or right-click lead back. Each row shows icon, rank, name and condition, counter deeds a progress bar (“347 / 1,000”), earned deeds their date. At the top you see the deeds earned in total and per rank, the title you wear and how close Blood Gold is.
- **Veiled until you meet them:** a lord's trick deed reveals its name and condition only once you have fought that lord – until then a pixelated silhouette stands there. Deeds of Hard and Nightmare stay veiled until you reach the tier. The group **The Abyss** (nine deeds of the [Endless Descent](#endless-descent): reach circles II, III and V, wave 100, cast Baal down three times in one descent, a wave under all ten curses, circle IV without breaking a curse and without rising from the runestone after death, circle V without Baal's Tithe, all eleven middle realms in one descent) appears with its tab and its count only once your first descent has ended. The five **secrets** show only “???” and a dark hint until earned.
- **In battle:** a plaque below your supplies names the deed in its rank colour – in the place of the rank-up notice and never at the same time – along with a deep gong and an anvil echo (one bright strike more per rank). The fight goes on. Game over and victory list the run's new deeds in a line below the run statistics.
- **Titles:** fifteen deeds unlock a title, such as Idolbreaker, Godslayer, Slayer of Ten Thousand, The Cartographer or The Abyss Walker. **Enter** or a click on an earned deed puts it on, again takes it off. The Hall of Legends shows it in small letters below the run's name.
- **Palettes:** **Bone White** (defeat Baal in Nightmare) with pale skin, bone armour and a coldly glowing weapon, **Blood Gold** (46 deeds, half of them; if you unlocked it with 35 deeds before v0.9.4, you keep it) with armour in blood red and gold. Then **Abyss** (circle VI of the Endless Descent, see [Rewards of the deep](#endless-descent)). All sit next to Normal and Marked in the **Guise** of the barbarian selection (key **G** or the button on the card; **↑/↓** on the card quickly cycles through the earned ones), and the Shadow Barbarian wears them too.
- **What counts:** only real runs, never test runs (`?wave=…`, `?boss=…`, `?mastery=…`, `?endless=…`, dev cheats …). In the Endless Descent counter deeds and most event deeds count as well, but not Miser, Ascetic, Tainted to the Marrow and Wanderer Without Return, which belong to a run through the Blood Arena. The trophy on the title screen asks only for the gold deeds of the Blood Arena. A run that starts on an unlocked NG+ tier counts in full; legacy and starting boons do not count as a purchase or a potion for “bought nothing” and “no potion”. Many deeds read the Book of the Fallen (new there: projectiles kicked back). If you have played before, you receive those on the first start after the fact, marked as “earned before the deeds”, with a single notice in the main menu.
- **Runestone:** after “Save & quit” nothing is lost. Fight on from the runestone after death and the run forfeits Miser and Ascetic, and the chains (Flawless, Wall of Iron, pulse strikes) start over.
- **Reset and export:** Options → Reset progress → **Reset deeds**; deeds built on your statistics return at once, marked as earned before the deeds. “Erase all progress” takes the deeds along. The export file (`version: 5`, now `version: 6`) carries them along with the deepest circle reached, and on import each deed keeps the earlier date. In developer mode (`?dev=1`) the **Deeds** tab grants single deeds or resets them all – that makes the run a test run.

### Controls

There are three control modes, each with its own bindings: **Keyboard only**, **Keyboard + Mouse** and **Controller** (see below). Pick the mode and your keys under **Options → Key bindings** (from the main menu or while paused), or straight from the controls screen (**Tab** or a click). The controls screen itself is under **Options → Controls** and in the pause menu. Every action in the first two tables can be rebound freely. Default combat bindings:

| Action          | Keyboard only      | Keyboard + Mouse            |
|-----------------|--------------------|-----------------------------|
| Move            | WASD / arrow keys  | WASD                        |
| Jump / double jump (costs stamina) | W / ↑ (again in mid-air) | W (again in mid-air) |
| Plunge attack (after the double jump) | S / ↓ in mid-air | S in mid-air |
| Plunge attack, own key (optional) | unbound | unbound |
| Slash           | J                  | Left mouse button           |
| Kick            | K                  | F / mouse button 4 (thumb)  |
| Block           | L                  | Right mouse button (hold)   |
| Dodge roll      | Shift              | Shift / mouse button 5      |
| Special attack  | Space              | Space / middle mouse button |
| Healing potion  | Q / U              | Q                           |

General actions (same defaults in both modes, also rebindable):

| Action          | Key                |
|-----------------|--------------------|
| Talk to the merchant / step through the gate | E (standing in front; Enter always works) |
| Cast a bone die | R (during a boon choice and before the gates) |
| Pause           | P (Esc always works) |
| Help (key bar)  | H                  |
| Sound on/off    | M                  |
| Language DE/EN  | T                  |
| CRT filter on/off | C                |
| Fullscreen on/off | F (keyboard + mouse: V) |

Fixed keys (so you can never lock yourself out):

| Action          | Key                |
|-----------------|--------------------|
| Menus: choose / confirm / back | ↑↓ (or your movement keys, mouse wheel) / Enter or left click / Esc |
| Pause           | Esc                |
| Export / import high scores | E / I (in the Hall of Legends) |
| Chronicle of Ages | N (in the main menu) or click the version badge |
| Ways of War of a barbarian | I (in the barbarian selection) or right-click |
| Guise (colours and title) | G (in the barbarian selection and ways of war) |
| Shop: switch tabs | ←/→ (or your run keys) or click a tab |
| Leave the shop  | Esc, right-click or click “Back to the arena” |

On first launch the game is in English; your choice (via **T** or in the options) is saved. The CRT filter (**C**, scanlines) and the volume are remembered as well.

**Visual effects** (in the options) has three levels: **Full** shows everything: light, cast shadows, rim light, light shafts, glow, reflections, drifting fog, heat haze and shock waves, **Light** only coarser light with shadows and rim light plus the tall foreground, **Classic** the picture without WebGL. Ground marks, entrances from the depth and rubble appear at every level. If the picture stutters for three seconds in a fight (below 50 frames per second), the game drops one level and tells you; this only lasts until the next start and never happens if you picked the level yourself in that session. Without WebGL 2 the game always runs in Classic. When started with a double-click (`file://`), switching from "Classic" to another level only takes effect at the next start.

**Fullscreen** (**F**, **V** in keyboard + mouse mode, or in the options) is true game fullscreen rather than mere browser fullscreen: the picture fills the whole screen (16:9, pixel-perfect at 1080p and 4K). In Chrome and Edge **Esc** stays the pause key – **hold Esc** or press **F** again to leave. If fullscreen ends mid-battle, the game pauses. Your choice is remembered, and on the next launch the first key press or click takes you back into fullscreen (browsers only allow the switch after keyboard or mouse input, not from a controller).

The **Key bindings** menu has two tabs, **Combat** and **General**; switch with **Tab** or a click. **↑/↓** selects an action and **←/→** the first or second slot (on the top row this switches the mode). **Enter** or a click on the cell rebinds the slot – just press the key or mouse button you want, **Esc** cancels. **Del** clears a slot, **R** restores the mode's defaults. A key that is already taken moves over to the new action, and a notice tells you which action it came from. Enter and Esc are reserved for the menus, and the mouse wheel only works for actions you don't have to hold. Menus follow your movement keys as well as the arrow keys. Every hint in the game shows your current bindings, and they are saved in your browser.

#### Controller

A gamepad (Xbox, PlayStation, 8BitDo … – anything the browser reports as a standard controller) works right away and in **every** mode alongside keyboard and mouse: plug it in or pair it, press a button, play. As soon as you use it, the HUD, the key bar and every hint show its buttons – ✕ ○ □ △ and L1/R1 on PlayStation pads, A B X Y and LB/RB otherwise. In **Controller** mode (Options → Input) they stay that way even when you touch the keyboard; the keyboard then uses the “Keyboard only” bindings, and mouse buttons do nothing in combat. Default bindings (the **Controller** page in the key bindings menu, freely rebindable):

| Action          | Controller (Xbox / PlayStation) |
|-----------------|--------------------|
| Move            | Left stick / D-pad |
| Jump / double jump (costs stamina) | A / ✕ (again in mid-air) |
| Duck, plunge attack in mid-air | Stick or D-pad down |
| Slash           | X / □              |
| Kick            | Y / △              |
| Block           | LT / L2 (hold)     |
| Dodge roll      | B / ○              |
| Special attack  | RT / R2            |
| Healing potion  | LB / L1            |
| Talk to the merchant / step through the gate | D-pad or stick up |
| Cast a bone die | RB / R1 (during a boon choice and before the gates) |
| Help (key bar)  | View / Create      |
| Chronicle of Ages (main menu) | View / Create |
| Ways of War (barbarian selection) | Y / △ |
| Guise (barbarian selection) | RB / R1 |
| Pause           | Menu / Options (fixed) |

In every menu you choose with the D-pad or stick, **A / ✕** confirms and **B / ○** goes back. In the key bindings menu the top row switches the mode (and with it the page) and **LB/RB** switch the tabs; **A** rebinds, **X** clears, **Y** restores the defaults and **Menu** cancels a rebind. On the controls screen **Y** opens the bindings. For the Hall of Legends a letter picker appears: **A** sets a letter, **X** erases, **Menu** or “Done” carves the name in stone. Heavy blows make the controller rumble (switch it off under **Options → Rumble**). If it disconnects mid-fight, the game pauses. With a controller, sound, language and CRT filter are changed in the options.

Browsers only allow sound after a key press or a click – so on the very first launch use the keyboard or mouse once; the start screen waits for it.

### Regions & enemies

Every five waves the scenery changes, and the enemies with it. Each region has four monsters of its own – one for each combat role: **leaper** (fast lunge), **shield-bearer** (a kick breaks the guard), **ranged** (missile at head height – duck or block) and **heavyweight** (armoured, later with red-glowing, unblockable blows; from Hard on tougher and steadier, and when badly wounded they fall into **wrath** – then only a kick makes them reel). After the fifth wave of every region a **boss** awaits (see below).

| Waves | Region | Leaper | Shield-bearer | Ranged | Heavyweight |
|---|---|---|---|---|---|
| 1–5 | The Blood Ruins | Ghoul | Cultist | Skeleton Archer | Brood |
| 6–10 | The Blackwood | Werewolf | Antlered Hunter | Giant Spider | Mouldering Giant |
| 11–15 | The Deadmire | Bog Corpse | Lizard Warrior | Swamp Hag | Bog Troll |
| 16–20 | The Black Deeps | Black Goblin | Orc Shieldguard | Goblin Spear-Thrower | Orc Warlord |
| 21–25 | The Infernal Keep | Fire Imp | Hell Knight | Flame Conjurer | Horned Butcher |
| Portal | The Crowgraves | Gravehound | Phantom Knight | Banshee | Gravedigger |
| Portal | Blightholm | Plague Rat | Plague Warden | Plague Doctor | Blight Colossus |
| Portal | The Wreckshore | Reefclaw | Wrecker | Harpooner | Barnacle Brute |
| Portal | The Field of the Fallen | Fallen Berserker | Phantom Legionnaire | Siege Archer | War Drummer |
| Portal | The Frostfang Pass | Peak Harpy | Frostwarden | Rimeshaman | Frost Ogre |
| Portal | The Bone Wastes | Dune Stalker | Sun Legionnaire | Dust Conjurer | Bone Colossus |
| Portal | The Wyrm’s Hoard | Drakeling | Scaleguard | Wyrmspeaker | Hoard Golem |
| Portal | The Star-Sundered Spire | Void Stalker | Rune Sentinel | Starseer | Void Colossus |

The **Shattered Realms** (since v0.7.3) come only through the portal choice and fit any middle place: the **Crowgraves** (leaning graves, mausoleums, pale grave lanterns, organ and music box) and **Blightholm** (a church boarded shut with planks, a corpse cart, nailed-up timber houses with plague crosses, a gallows, plague fires, hurdy-gurdy and plague clappers); since v0.7.5 also the **Wreckshore** (a black shingle beach, a warship on the reef in two halves, the wreckers’ lighthouse, the skeleton of a sea monster, lightning over the sea, signal fires, a shanty in a minor key) and the **Field of the Fallen** (a fallen war beast before an enormous evening sun, ghost armies locked in battle, mounds of the dead and torn banners, fire baskets on lances, marching drum and fanfare); since v0.7.7 the **Frostfang Pass** (a vast iced-over suspension bridge full of frozen refugees, the tower of the jarls with its gate shut, northern lights, snow-laden firs, fire baskets in the wind, alphorn and throat singing) and the **Bone Wastes** (ash-grey dunes under a red sun, the skeleton of a dead titan whose hand still reaches for it, half-buried obelisks with fire bowls, frame drum and reed flute); since v0.7.8 the **Wyrm’s Hoard** (a cavern whose roof vanishes into darkness, mountains of gold, charred knights in melted armour, the bones of an elder dragon half sunk in the hoard – deliberately without lava –, deep brass and a sleeping breath) and the **Star-Sundered Spire** (a shattered sky through which a colossal eye follows the barbarian, the seers’ broken tower whose rubble drifts towards it, petrified seers, a brass telescope and armillary sphere, crystal lamps, glass harmonica and a ticking clock).

**Choosing the portal:** the Blood Ruins always come first and the Infernal Keep always comes last – the road between them is yours to choose (the table shows the usual order). After the boss of the ruins, **two gates** open beside the merchant. Each shows the scenery of its realm, and above it floats a plaque with the realm's name and the silhouette of its boss. Whichever you step through, that realm comes next; after its boss you choose between the remaining two, and after the third only one gate is left. No realm comes twice in one pass.
- **New ground first:** the gates favour realms your run has not yet entered – across every NG+ tier – and after those the ones you have not seen for longest.
- **Bone die:** once per merchant, **R** (controller: RB) rolls a different pair of gates, as long as there is one. The hint sits beneath the gates.
- **Depth:** a boss far from its usual place grows tougher or weaker. Health and damage scale with the place (×0.85 2nd, ×1.0 3rd, ×1.15 4th), measured against its usual place – the Brood Queen in 4th place has about Vharog's health, Vharog in 2nd place about hers. Its wind-up speed changes only gently.
- **Reward by place:** a boss's score and gold follow its place in the pass, not its realm – the total per pass stays the same.
- The pause menu names the realms behind the gates, and the runestone keeps your road and the offer.

**The crush:** melee foes on the same side never stand inside one another. Whoever advances to attack and is stuck behind an ally for almost half a second jostles according to his role. **Lungers** crouch briefly and vault over the one in front; strike them in mid-air and they crash down, reeling for a second (“SWATTED DOWN!”). **Heavies** shove smaller kin brutally aside (“OUT OF MY WAY!”) – the one shoved flies backwards without damage and staggers briefly, cancelling any blow he had begun. **Shield bearers** hold the line: no heavy shoves them away, only lungers get over them. Each side allows at most one such move every few seconds (Normal 6 s, Hard 3.5 s, Nightmare 2.5 s), so a corner still offers a little cover. Waves only, never in boss fights.

Up to wave 20 the difficulty climbs gradually. The Infernal Keep (waves 21–25) is the final region: the enemy types of every realm on this pass return (all 20), any of them can appear as a champion, and enemy numbers, health, damage and speed rise steeply. Beyond it waits Baal – defeat him and you have beaten the game.

Every region has **music of its own** – war drums and a death knell in the ruins, a lurking dance of the dead and low horns in the Blackwood, a dragging heartbeat in the mire, anvils and tribal drums in the deeps, choir and pounding double drums in hell. Each wave of a region adds another voice; pausing, choosing a boon or visiting the merchant only muffles it.

To try things out, start straight into a later wave with `index.html?wave=16`, at a region's boss with `?boss=swamp` (`ruins`, `forest`, `swamp`, `cave`, `graveyard`, `blight`, `shore`, `field`, `pass`, `desert`, `lair`, `spire`, `hell`), in New Game+ with `?ng=1` or `?ng=2`, with the enemy AI of another tier with `?ai=0` to `?ai=2` (e.g. Nightmare AI on Normal), with every ordinary foe leaving an ash heap on Hard with `?ng=1&ashen=1`, with a fixed order of the three middle realms with `?realms=cave,forest,swamp` (on any tier; every choice then shows a single gate), with a forced pair of gates with `?portals=swamp,cave`, with a false portal switched on or off with `?lie=1` or `?lie=0` (on any tier), with realms counted as already entered with `?visited=forest`, with a boss fought at the depth of a given place with `?boss=forest&depth=4`, with chosen foreign souls with `?ng=2&soul=ghoul:drowned` (several separated by commas, type:donor of the same combat role), with the Shadow Barbarian already in the first wave with `?shadow=1` (on any tier), with a tainted card in every ordinary boon choice with `?taint=1` (on any tier), with a fixed formation or wave theme for every wave with `?formation=ambush` or `?theme=pack` (see “Rolled waves”), with exactly these affixes on every champion with `?affix=vampiric` or `?affix=vampiric,swift` (see “Champion affixes”), with `?vow=1` the Blood Vow opens after every wave without a boon choice, and with `?credits=1` (credits) or `?credits=2` (true-ending choice). Such practice runs don't count towards the high score or the Hall of Legends. Independently of that, `?gfx=classic` draws the picture without the WebGL layer (likewise `?gfx=full` and `?gfx=light`; valid for this visit only, without the automatic drop to a lower level).

**Developer mode:** `index.html?dev=1` unlocks cheats (combines with the parameters above, e.g. `?dev=1&wave=16`). `` ` `` (`^` on German keyboards) opens the dev menu in battle – or Pause → “Dev menu”, which also works with a controller. It offers god mode, one-hit kills, endless stamina and energy, hitboxes, a frame-rate counter, game speed (×0.25 to ×4), slay all foes, skip a wave or boss phase, jump to any wave, realm, boss or New Game+ tier, switching barbarians, healing, gold, supplies and any blood boon; the “Fortune” tab triggers an incident, places an arena object in front of the barbarian, bestows an affix on the nearest foe and switches a false portal on or off at the open gates or puts a chosen realm in the left gate, and lays frost or blight on the barbarian. Battle shortcuts:

| Key | Effect |
|---|---|
| `F2` | God mode on/off |
| `F3` | One blow kills on/off (bosses: one blow per phase) |
| `F4` | Slay all foes |
| `F6` | Skip wave, or the phase in a boss fight |
| `F7` | Restore life, energy and stamina |
| `F8` | Hitboxes on/off |
| `F9` | Cycle game speed |

Toggles and speed survive a reload. As soon as a cheat is used, the run counts as a practice run; hitboxes and the frame-rate counter don't count as cheats.

#### Traits

From the Blackwood on, every enemy has a **mechanic of its own** on top of its combat role. On Normal the foes of the Blood Ruins have none – that is where you learn the basics; from Hard on every trait is **awakened** (see below). Champions share their kind's trait, and in hell they all meet. Red-glowing attacks ("!!") are unblockable here too.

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
| Gravehound | **Pack howl**: howls for 0.8 s (red “!!”), then every gravehound within 400 px leaps at once | break the howl with a hit, otherwise roll |
| Phantom Knight | **Incorporeal**: slashes, whirls and hex bursts pass through shield and body (half see-through); after his own attack and after a kick he is solid for 2 s | kick, then strike |
| Banshee | **Wail**: every third attack is a scream at head height that goes through your guard and steals 30 energy | duck |
| Gravedigger | **Pit**: every third blow tears open a grave in front of him (3 s); step in and you are held for 0.8 s (then 2 s of protection), foes kicked in are stuck for 2 s | jump, go around; kick foes in |
| Plague Rat | **Plague bite**: every hit brings **blight** | block, roll |
| Plague Warden | **Barricade**: every 10 s he sets up a plank barricade that stops every missile and the barbarian on the ground (foes pass through) | a kick or plunge attack smashes it, or jump over |
| Plague Doctor | **Miasma**: every third vial releases a green cloud that follows you for 6 s and brings blight | a whirl or plunge attack scatters it, otherwise dodge |
| Blight Colossus | **Bloated belly**: at half health he swells for 4 s and bursts on you (blight ring 120 px) – a kick sends him rolling to burst among the others | kick at the right moment |
| Reefclaw | **Shell up**: for 1 s after every hit it hides in its shell – strikes and whirls glance off; a kick (or plunge attack) flips it onto its back for 2 s, and then everything hits ×1.5 | kick, then strike |
| Wrecker | **Hatch throw**: hurls his shield flat across the ground (knee height); it returns after 1.5 s and hits on the way back too – meanwhile he is open | jump twice, then strike |
| Harpooner | **Line harpoon**: every second harpoon trails a chain – a clean hit hauls you in to him | duck or block (a blocked one doesn't pull) |
| Barnacle Brute | **Chokehold**: a grab announced in red holds you for 1.5 s and shakes you (damage over time); every kick press frees you 0.2 s sooner. Shares its protection time with pits and ghost hands | roll, don't block – once seized, hammer kick |
| Fallen Berserker | **Last charge**: not every one (40%) falls to the killing blow at once – he rears up in red for 0.5 s, then charges straight ahead for 1.1 s without tracking you (strikes glance off) and sinks | roll through (that spends the charge), jump over him or block (he is not unblockable) |
| Phantom Legionnaire | **Shield wall**: with a second legionnaire close beside him they lock shields – kicks stagger neither | any plunge attack and the Slaughter mill's final blow split them; a riposte or shield-splitter breaks one shield – Blade storm, Soul vortex and Rending whirl do not. Sharpened: up to three in a wall |
| Siege Archer | **Arrow rain**: every third volley goes into the sky and falls 1.2 s later into a marked band around you – ducking and blocking won't help | leave the band or roll |
| Peak Harpy | **Swoop**: circles at jump height, dives at an angle (a ring on the ground marks the target), lands and stays open for 0.8 s. In the air only a jumping slash or a whirl reaches her – kick and plunge attack only once she is down; struck in flight she crashes | block or roll, then strike; bring her down with a jumping slash |
| Frostwarden | **Frozen fast**: rams his shield into the ground – then no kick, riposte or shieldsplitter breaks it, and he no longer turns | jump over him and strike his back, or the plunge attack |
| Rimeshaman | **Rime**: hits give **frost**, and every second shot ices the ground beneath you for 3 s (you slide, the roll carries further) | duck or block, leave the ice |
| Frost Ogre | **Snow roller**: every third attack (red) rolls a growing snowball along the ground that sweeps up foes and shatters against a wall or object (“FLATTENED”) | jump; a whirl smashes it |
| Dune Stalker | **Sand leap**: burrows (only a wandering mound shows), heaves the sand and bursts upward at an angle – it hits you mid-jump too | stay on the ground and block |
| Sun Legionnaire | **Glare shield**: raises his polished shield (it glints); face him at that moment and you are **blinded** for 1 s – your view closes to a narrow circle | turn away or roll |
| Dust Conjurer | **Dust devil**: every third spell calls a whirlwind that wanders towards you for 4 s and hurls you into the air without a double jump | jump or roll; a whirl scatters it |
| Bone Colossus | **Reassemble**: felled, it collapses into a heap of bones and rises again after 3 s at half health; slashes, whirls and hexes glance off the heap | **kick the skull** away or drop a plunge attack on it; inside a warding circle it stays down |
| Drakeling | **Hoard thief**: if its leap lands, it steals 5% of your gold (at most 60 – you see the coins fly to it) and flees to the edge, where it fights on; slain, it drops twice as much. During a gold rush it also steals coins lying about | block, then hunt it down |
| Scaleguard | **Wyrmcall**: below half health it calls down the breath from the cavern roof once – after a 1.2 s warning band a band of fire burns across its side of the arena, striking you and foes (“CHARRED”) | fell it fast, step out of the band |
| Wyrmspeaker | **Scale blessing**: every 6 s blesses an ally – its next three hits taken are halved (a golden shimmer) | fell her first; a **kick** breaks the blessing at once |
| Hoard Golem | **Gold hide**: every hit knocks coins loose; walking over coins on the ground, it devours them and heals 2% per coin | gather the gold before it gets there; a hex burst stops the healing for 3 s, bleeding while it ticks |
| Void Stalker | **Blink**: before every second leap it teleports behind you (a violet flicker at the target spot); not inside a warding circle | turn around and block |
| Rune Sentinel | **Charge**: every slash on its shield charges a rune; after three it discharges a shockwave that pushes you away and costs stamina. A kick breaks its guard and defuses it harmlessly (Rhazka’s double cut charges only one rune) | kick instead of a flurry |
| Starseer | **Gravity orb**: every third orb hangs in the air, pulls everything within 220 px – you and foes – for 2 s and implodes (“CRUSHED”) | run or roll away; let foes be dragged in |
| Void Colossus | **Time-binding**: every third attack stamps a circle (180 px, 4 s) in which you, projectiles and other foes move at half speed – but not itself; the Rending drill only gets half as far inside | roll out, don’t fight inside it |
| War Drummer | **Drum roll**: every third attack is a roll announced in red (0.8 s) – three beats in time (every 0.8 s), each sending a ground wave the way he faces. He is armoured while he drums | jump on the beat or get behind him (no wave runs there); afterwards he is winded for 1.6 s |

Poison and fire gnaw at your health for a few seconds. **Blight** (Blightholm) costs 1 health per second for 6 s and **halves all healing** (potions, wave healing, bloodthirst, troll blood); the Warding Sigil repels it, Salamander Hide softens it, and next to a pyre it burns away in 1 s. **Frost** (Frostfang Pass) stacks up to three: each stack lowers stamina regeneration by 25% and thaws after 3 s; at the third you are **frozen solid** for 0.8 s – you cannot move, and a hit shatters the ice for +20% damage. The Warding Sigil repels frost, Salamander Hide thaws it faster, and fire puts out frost (and the other way round). On ice (ice sheet, rime) you slide, and in a sandstorm or blizzard the wind drives you. The afflictions currently on you are listed beside your supplies with their remaining time. Webs, poison, fire, blight, frost and every hazard end with the wave.

**Awakened traits (Hard and Nightmare).** The Blood Ruins learn tricks of their own (on Nightmare, though, the foes wear them swapped – see [Baal's Dream](#ending--new-game)):

| Enemy | Trait | Counter |
|---|---|---|
| Ghoul | **Corpse eater**: crouches over fresh remains (bones or an ash heap) for 1.5 s; left alone, it heals fully and grows into a champion | any blow breaks it off |
| Cultist | **Blood offering**: below 30% health it cuts itself (red "!!", 0.8 s) and heals the nearest wounded foe by half its health | any blow breaks it off; slay it first |
| Skeleton Archer | **Volley**: every third shot is three arrows – low, at head height and high (or at you mid-jump) | block or roll through |
| Brood | **Chain blow**: if its blow is blocked, a second, red one follows at once; in return it no longer reaches for red blows more often against a blocker | roll after the block |

Every other trait is **sharpened**: the werewolf springs again twice, the antlered hunter also counters a kick from the front (a little later), every shot of the giant spider is a web (1.5 s), the mouldering giant sends two root waves, the bog corpse dives again at once after a miss, the lizard warrior sweeps every second attack, the swamp hag's pool is larger and lasts 4 s, the bog troll heals after just 1.5 s, the black goblin sidesteps more often and strikes back after landing, the orc shieldguard's ram throws you further and staggers you briefly even through your block, the goblin spear-thrower hurls two bombs, the war cry lasts 7 s with a shorter roar, the death blaze tears a wider ring and ignites ash heaps, the burning shield burns longer, the flame conjurer raises two fire pillars, and the horned butcher turns after its onslaught and charges a second time.

In the realms of v0.7.7: the harpy dives twice in a row, striking the frozen shield gives you frost, the rime patch is 160 px wide, the frost ogre rolls two balls, the dune stalker burrows again at once after a miss, the glare lasts 1.6 s, two dust devils come, and the bone colossus rises after 2 s and a second time.

In the realms of v0.7.8: the drakeling steals 8% (at most 100) and flees faster, the scaleguard calls two bands of fire and a second time at 25%, the wyrmspeaker blesses two allies at once, the hoard golem heals 3% per coin and pulls coins in from 60 px, the void stalker blinks twice (once as a feint), the rune sentinel discharges after only two slashes, the gravity orb pulls from 300 px, and the time-binding spans 240 px.

In the realms of v0.7.5: the reefclaw stays shelled for 1.5 s and then counters with its claw, the hatch flies all the way to the wall and bounces back, every harpoon pulls and a thrust follows the haul, the barnacle brute flings you towards the thickest crowd after a grab, the berserker rears up more often (65%), with a shorter warning (0.35 s), charges faster and turns back once, up to three legionnaires form a wall (120 px reach), the arrow band is 240 px wide, and the war drummer strikes four times, with the waves running both ways.

### Bosses

After the fifth wave of a region and your boon choice, the barbarian is **healed** (fully on Normal, only partly from Hard on, see New Game+), the arena closes to a single screen and the region's boss appears – with a wide health bar of its own along the bottom (notches mark the phases) and a tactic tip above it. Every boss demands its own tactic and enters a second phase at half health (briefly untouchable, banner, missiles fade away). Fall in a boss fight and the run ends as usual; the Phoenix Feather and Unbroken save you as always. Victory brings a shower of coins, points (5,000 × place in the pass), a **rare** boon choice, then the merchant and the gates. Every boss has a **battle theme of its own**, faster and fiercer, that tightens with each phase (Baal's last phase climbs a semitone).

| Region | Boss | Tactic | Phase 2 |
|---|---|---|---|
| Blood Ruins | **The Blood Idol** – a towering stone effigy | Blades glance off the stone. It hurls burning skulls that roll towards you – a **kick** sends them back into its face. Three hits crack its **chest seal** open: it slumps forward, and for a moment blades, whirlwinds and the plunge attack land in full. Fist slams send a ground wave (jump), the **blood sickle** flies at head height (duck). | It **grinds forward on its plinth** and narrows the arena – skulls you kick back drive it back. Double throws, **spiked balls** you must not kick, falling rubble, a double sickle (duck, then jump) and **blood pilgrims** that heal it if they reach it |
| Blackwood | **The Brood Queen** | Hangs high on her thread, spitting venom and webs. **Jumping strikes** reach her body – up high only from a double jump, more easily when she descends. | Egg sacs (spiderlings), the thread snaps: leaps across the arena (a shadow marks the landing spot), then she is briefly stuck – only then do blows land in full (otherwise her chitin turns almost everything, ×0.15) |
| Deadmire | **The Mire Hydra** – three heads | The heads rear back and bite. When they **miss** (or are perfectly blocked) they stick in the mud and can be hacked off. A bite that lands or is merely blocked snaps back unharmed. | The crowned great head rises; lesser heads grow back and halve its damage while they live. Poison breath across half the arena |
| Black Deeps | **Vharog the Withered** – a gaunt demon | A bone shield in front – useless to attack from the front. Crowd him or cling to his back and he **shrieks** you away (drains stamina, knocks you back; warned in red, a roll slips through it). Dodge his **charge** at the last moment (jump over or roll through): he smashes into the wall and is stunned for 3 s (damage ×1.5). | Stalactites with every crash, goblins, every second charge bounces off and comes straight back, the shriek wounds, claw slams send ground waves |
| Crowgraves | **Azhul, the Crypt King** – a hulking dead king in a burial shroud beneath a tall golden crown, his chest gaping over the burning soul, a raven on his shoulder | Three open **sarcophagi** anchor his soul in the body (soul threads run from every open coffin to his chest): the body is **dead flesh and never takes damage** – not from a blow, a kick, a whirl or a plunge attack. Only the soul can be hurt. A **kick** (or a plunge attack, the rending whirl) slams a lid; it stays shut for 7 s, rattles for the last 1.5 s and springs open again. Once **all three are shut at the same time**, the anchor tears: the soul lies defenceless for 3 s (damage ×1.75, at most 25% of his health per lockout – then it slips away at once), then every lid bursts open and he rises from the nearest coffin in new flesh. With two lids shut he leaps onto one of them and tears it open (**lid leap**, ring at the landing spot). **Hands of the dead** claw from the ground beneath you every 3.2 s and hold you fast, even while the soul lies there. Plus a claw combo that turns with you (the third one red), the grave thrust as a row of three ghostly hands, and a leap onto you. | The death bell calls gravehounds, the lids hold for only 5.5 s, hands of the dead every 2.4 s and in pairs. A **sweep** of the long arms at knee height (jump) |
| Blightholm | **The Rat King** – a hunched mound of living rats whose tails have grown into a glowing knot at the belly, beneath a plague mask and a crown of bone | In his **cloak of rats** he **cannot be hurt**; in his full cloak he fits in one attack at most, then sends out the carpet. Every **rat carpet** is a piece of that cloak: it runs to the wall (jump), turns and returns to him (double jump, or jump towards it) – the whole pack bites, not just its front; while it is gone, the king is smaller and vulnerable (a pale glow shows it). The **plunge attack** crushes the carpet on its way, as do the earth rift, whirls, the soul vortex and a burning binding circle; inside a binding circle it stands still. He then sends no further carpet and stays open until he **calls new rats** – after 3 s at the latest. Every opening has a **pain threshold**: after 6.5% of his life (the second hit at the earliest) the carpet turns back and races home, after 17% he calls at once. During the call (1 s) blows already glance off, and it ends in a **rush of rats** bursting from the ground (step back or jump). Whenever the cloak closes, **plague rats are left behind as stragglers**: one after the carpet comes home, up to two after the call; two alive at most, only one in phase 2 – they are what charges your whirlwind. Plus a bite with blight and a roll past the barbarian (roll through); from the wall he moves back to the middle. | He **tears himself in two**: two smaller kings with a shared bar and one piece of cloak each. Only one attacks at a time, and only he lies open; the other lurks in his cloak. If both still live after four turns, they join and heal 10% – fell one first and only the other fights on |
| Wreckshore | **Draugmar, the Drowned Captain** – half kraken, grown into the wreck, kelp-bearded, a tricorn hat, an anchor on a rusted chain | Salt-crusted and tough (damage ×0.3) unless snagged or staggered by a parry. The **anchor swing** (1 s warning: the chain rattles, the anchor glows white) sweeps at head and jump height to the edge of the arena – **duck** or **roll through**: the anchor crashes into the wreck and snags, and Draugmar tugs at the chain for 3 s, defenceless (damage ×1.5). A jump isn't enough, a block costs a lot of stamina. Plus a cutlass combo (the third one red), cannon shots from the wreck with a target mark and brine that slows you. | The storm breaks: flood waves from the sea (jump), lightning, two wreckers – and lightning beneath the taut chain runs into the captain (10% of his health) |
| Field of the Fallen | **Ulgroth, the Carrion Mountain** – a mountain of fused dead, shields and spears behind the battlefield, with a horned head, a gigantic maw and arms made of bodies | It stands **behind the field**; no blow can reach it. It digs into itself and **hurls the fallen onto the field** (berserker, phantom legionnaire, siege archer): they grow as they fly in from the depths, and a warning ring marks the impact (step or roll out). Whoever you slay stays behind as a **carcass** and rises again after 9 s. A **pyre** stands at either edge, and only one burns (at random, rolled anew after every offering). **A kick sends the carcass sliding across the ground** (about 520 px; living foes stop it): in the burning pyre it is consumed and the soul fire tears 7.5 % out of the mountain (on Normal, less on higher tiers), at the cold one it bounces off. On top of that its **fist** crashes down from the depths (a growing shadow, then ground waves to both sides – jump); it also strikes its own warriors for half their health. Stand in the burning pyre and you catch fire. | Up to three throws per volley, the war drummer among them (his carcass counts double), two fist slams in a row, carcasses rise after only 7 s. The **pull** slowly drags lying carcasses toward the middle of the arena |
| Frostfang Pass | **Hrimgar, the Frost Jarl** – a giant in furs with a white beard, a crown of ice and an ice club | Slashes, kicks and plunge attacks only scratch his **ice armour** (×0.25). **Any whirl** shatters it – Blade storm, Slaughter mill, Soul vortex (without the pull) and Rending whirl (which then glances off); then he stands bare for 6 s (×1.25) until the ice grinds back. Bleeding and hex bursts pass fully through the armour but don't shatter it. Energy for the whirl: a **perfect block** against the club (+30) and the **ice wights** that climb out of the snow every 15 s. Plus a club combo (the third one red), frost breath in a cone (gives frost, ducking won't help – step out or roll through) and three ice spears in a row. | Blizzard: narrow view, the wind drives you and changes direction, every club blow brings rocks down; the ice grows back after only 5 s |
| Bone Wastes | **The Dune Maw** – a vast sandworm with a round maw full of rings of teeth | It feels **tremors** and bursts out where you last walked (a mound heaves 1 s before; dust rings under your feet give you away). **Stand still** (0.8 s without a step; slashes and blocks are fine) or stay in the air – then it surfaces, searching, and **listens** for 2.5 s with its maw agape (hits ×2, its sand-hide otherwise ×0.3). Every **plunge attack** lures it: 1 s later it bursts out at the impact point (Earthrift: at the end of the wave, Raptor dive: at the landing point) and lies open (×1.5). The Slaughter mill counts as standing still. Plus sand fountains (three columns) and spat stones. | Sandstorm: narrow view and wind; it swims in arcs across the arena – jump its body; it listens for only 2 s |
| Wyrm’s Hoard | **Ignareth, the Ashwing** – an ancient wyrm who never leaves her cave at the right edge of the arena: head, neck and one forepaw jut from the rock | Her **scales** turn every blow, and no one gets past her. Her **claw** rises (0.9 s) and stamps: a shockwave (jump), then **boulders** fall from the roof with shadow warnings (whoever stands beneath is hit) and stay where they land – three at most; a fourth crumbles the oldest. **Kick** the boulders at her head: three hits and it crashes down **stunned** – for 3.2 s your blows strike in full (at most 12 % of her life per window). **Rolling flame:** her head lowers, her throat glows (1 s), then a wall of fire rolls along the ground – jump, roll through, or take cover behind a lying boulder, where it breaks – and the boulder shatters (phase 2: it glows instead). **Fireballs** crash down in arcs with warning circles and leave embers for a moment. Whoever clings to the cave gets **bitten** (telegraphed – back off or roll through) | Phase 2: **glowing boulders** – the rolling flame and fireballs set boulders they hit aglow for 4 s (one fireball aims at a cold one); a glowing boulder burns you when kicked and doesn't budge. Her stamp drops three boulders, and she strikes faster |
| Star-Sundered Spire | **Malakar, the Star-Eater** – a gaunt warlock in tattered robes, starlight leaking from his chest | Behind his **rune barrier** he cannot be harmed. Strike his white **arcane orbs** back with a well-timed **slash** (the orb flashes at the right moment); he returns them, faster every time – a **rally**. After two exchanges (phase 2: three) he misses, the orb shatters the barrier, and he is vulnerable for 4 s. Grakhul has to swing early but sends the orb back faster; for Rhazka the first cut counts; with the **Mirror Blade** a perfect block returns it too, a kick never does. Add a volley of orbs at head height (duck), falling stars in warning circles and a teleport to the far edge. Phase 2: two **false images** – only the true Malakar casts a shadow; they feint his every attack, only he lets it loose, and every 6–8 s they trade places with him; one hit dispels an image, and it re-forms after 6 s |
| Infernal Keep | **Baal, the Blood God** – three phases | On the throne: **kick** his hellfire orbs back, fire pillars, imps and flame conjurers. | Phase 2: a sword duel – only a **perfect block** opens his guard (25% damage otherwise). Phase 3: his true form, lava creeps in from the edges. High up the heart is **sealed** (a double-jump strike only grazes it, ×0.25; orbs kicked back hit in full) – only a **plunge attack** on his stuck fist makes it sink and lie open (×1.5) |

**Awakened bosses (Hard and Nightmare).** The second phase starts as early as 60% health (Baal: 75% and 40%), the banner reads “PHASE 2 · AWAKENED”, and every boss has a new trick:

| Boss | Awakened trick |
|---|---|
| Blood Idol | throws spiked balls among the skulls from phase 1 on – look before you kick |
| Brood Queen | where she lands after a leap, a web stays on the ground and slows you |
| Mire Hydra | as soon as the great head rises, a fourth lesser head grows back |
| Vharog | shrieks once after every crash into the wall before the stun takes hold – keep your distance, then strike |
| Baal | lava creeps in from the edges while he is still on his throne; the arena is narrower |
| Azhul | a ghostly hand shoves the longest-shut coffin lid open from inside after a 1.8 s warning (once per attempt) – a second kick slams it shut again |
| Rat King | the rat carpet turns at the wall without pausing and returns twice as fast |
| Draugmar | the anchor swing comes back the other way – duck twice, only the second one snags |
| Ulgroth | the fist slam smothers the burning pyre – the fire leaps to the other side |
| Hrimgar | the ice grows back after only 4 s (phase 2: 3.5 s) |
| Dune Maw | it listens for only 1.5 s (phase 2: 1.2 s) |
| Ignareth | a second rolling flame follows 0.6 s after the first – jump twice |
| Malakar | one more exchange before he misses |

**Unchained bosses (Nightmare only).** Every boss except Baal gains a **third phase** at a quarter of its health (the Mire Hydra when its great head drops below a quarter): “UNCHAINED”, it winds up faster, and the **echo of the last boss you slew** fights along to the beat of the heart – the Blood Idol sends ground waves from the edge of the arena (jump), the Brood Queen webs and the Mire Hydra poison pools beneath you (announced by a warning ring), Vharog falling rock, Baal fire pillars. Since the portals decide the road, the same boss carries a different echo in every run; the first boss has no forebear and remembers Baal. In his last form Baal himself calls **all four echoes** of this pass in turn, in the order of the road you took, four heartbeats each.

The echoes of the Wreckshore and the Field of the Fallen: Draugmar's echo sends a ghostly anchor swing at head height from the far edge of the arena (duck), Ulgroth's one of the fallen, hurled out of the depths onto you (warning circle – step or roll out). Hrimgar's echo drives an ice spear up out of the ground beneath you, the Dune Maw's a sand vortex that drags you to its centre for 1 s. Ignareth’s echo hurls a fireball down on you (warning circle), Malakar’s a violet arcane orb at head height from the arena’s edge (duck).

#### Runestone

The [Endless Descent](#endless-descent) has a runestone of its own, separate from the Blood Arena's; it is also raised at every descent into a new circle and resumed through the descent's tile. Everything else applies to both.

After every boss – as soon as the merchant and the gates appear – and at the start of every New Game+, the game raises a **runestone** (banner “Runestone raised”). It holds your run: wave, score, gold, blood boons, max and current health, wares, supplies and section supplies, plus the road so far, the offer of gates including any false portal, whether the bone die has already been cast before the gates, and the realms entered so far. Every runestone carries you back **twice**, each only **once**:

- **After quitting:** via **Save & quit** in the pause menu (which also keeps what you bought from the merchant) or simply by closing the browser – then **Continue** in the main menu.
- **After death:** **Rise at the runestone** on the game over screen (leave that screen and it stays available as **Continue** in the main menu).

You always resume at the merchant before the gates of the saved region – with the same offer. Once a return is spent, its entry disappears or “Save & quit (spent)” is greyed out; the next boss raises a fresh runestone with both returns. A new run only replaces the old runestone with its first boss, and it crumbles after the credits. The run keeps its entry in the Hall of Legends; test runs (`?wave=…`, `?boss=…` etc.) raise no runestone.

### Ending & New Game+

After Baal three **story pictures** tell the epilogue: Baal's fallen head in the ashes, then your barbarian climbing through embers, mines, mire and roots up to the ruins – and in the ashes a heart begins to beat, faster and faster (**Enter**, your slash key or a click turns the page, **Esc** skips). Then the **credits** roll: a parade of every boss your run slew, with fight times – in New Game+ across all tiers, each run with its own heading – and your run's statistics (hold **Enter** to speed up, **Esc** skips). Then you carve your name into the Hall of Legends and see the list, and continue with **New Game+** – up to NG+2.

Every run is a **difficulty tier**: the first run is **Normal**, NG+1 **Hard**, NG+2 **Nightmare**. The pause menu shows the tier; in New Game+ the HUD and banner do too.

- **Normal (first run):** wave foes have ×0.9 health and ×0.8 damage, red unblockable blows come less often (×0.7), the hell waves from wave 21 climb more gently, every wave and every boss you survive heals an extra 10%, and the barbarian starts with one healing potion. The bosses themselves stay as they are.
- **Carried over:** blood boons (including max health), gold, gear, potions, Phoenix Feather, dice and your score. Unbroken recharges.
- **Harder:** wave foes have ×1.75 health and ×1.45 damage in NG+1, ×2.6 and ×1.85 in NG+2 (bosses ×1.8 / ×1.35 and ×2.6 / ×1.7), are a little faster, come in larger and denser numbers and more often as champions; on Hard one more foe attacks at once from wave 11 on, and bosses wind up faster.
- **Blood Measure:** from Hard on, wave foes grow with your barbarian. It counts boon stacks (rare ones double), ware ranks (Hellforged Steel ×3, Blood Pact ×4, the Oath ×3, Crown of Wrath and Headsman’s Mark ×2, chain mail ×1.5) and one point per 20 max health above the starting value. Whatever lies above Baal’s expectation (Hard 48 in wave 1, +2.1 per wave; Nightmare 105, +2.3) raises health by 1.2% and damage by 0.6% per point of surplus, at most ×2.0 and ×1.45 (in the Endless Descent +0.1 and +0.05 per circle from II). Champions, heavyweights, captains and shades grow with only half the surplus. A weak build is never eased. The lords grow likewise: health by 1.5% per point (at most ×2.2, in the Descent +0.15 per circle), damage as in the waves; their retinue stays untouched.
- **Partial healing before the lords:** from Hard on, the barbarian heals only part of the missing health before a lord – 60% on Hard, 40% in Nightmare (30% in the Endless Descent from circle IV). The boss banner names the rule.
- **The horde fights differently on every tier:** on **Normal** it gives you more room – a longer breather after a hit and already below 35% health, more patience before it sits out your block, fewer red blows against a blocker, a slower rhythm of blows, less **jostling** (every 6 s per side instead of 3.5 s). **Hard:** at most every 12 s, two melee foes on opposite sides coordinate a **pincer strike** (from wave 3): red warning rings beneath both show who is closing in; then a flickering line grows across the ground over both of them, a hiss sounds, and both wind up at the same instant. Your block covers only one side – roll, or kick one away first; jumping won't help. **Nightmare:** a shorter breather (only below 20% health), more impatient foes, more red blows against a blocker, archers exploit your back harder, more jostling (every 2.5 s per side) – and on every **heartbeat** one more foe attacks (not in boss fights).
- **Ash night (Hard only):** some of the ordinary foes you slay (30%) leave a smouldering **ash heap**. It glows ever brighter, sparks fly and it crackles in its last second – after 3 s an **ash walker** rises from it: grey, half-translucent, half health, no trait, no gold, half the points. A **kick**, a **plunge attack** in range or a **roll** across it snuffs the heap out and grants energy. Smouldering heaps count towards the foes still left and hold back the end of the wave. On top of that, the heat lightning turns into **lightning strikes** (from wave 3, not in boss fights): with every flash one or two bolts come down – announced 1 s ahead by pale blue warning rings, one close to you, one right in the lurking pack. They strike everyone inside, you and your foes alike, on the ground or in the air; a foe felled by lightning is worth +50% points (“STRUCK DOWN”). If a bolt hits an ash heap, the ash walker rises at once and at full health.
- **Baal's Dream (Nightmare only):** the world is Baal's dream and no longer obeys its own rules.
  - **False portals:** when you choose a portal, one of the two gates lies: it shows one realm but leads into a third that was not yet due. Just after every heartbeat its preview flickers into the scenery of its true destination and its plaque trembles – look closely and you will see the lie. The realm banners read “Dream of the Blackwood” and so on; after a deception the line beneath reads “Baal deceived you”. The bone die rolls the lie anew as well, and the runestone keeps it. With the three middle realms only the first choice can lie – the second leaves no third realm.
  - **Foreign souls:** every kind of foe carries the trait of another of the same combat role (in its awakened form) – a ghoul dives like the bog corpse, a cultist burns like the hell knight. The first time a kind appears, a rune above its head shows whose soul it carries (“SOUL: Bog Corpse”); after that a shimmer in the colour of its home realm gives it away.
  - **Pulse strike:** a slash, kick or whirl on the heartbeat (±0.2 s) deals ×1.5 damage – with a red flash and a dull thud; ×1.25 against bosses.
  - **Night terror:** every fourth heartbeat (every 16 s) your sight closes in tight around you for 2 s, as in the fog; flashing attacks, warning rings and projectiles stay visible. The beat before comes doubled and louder. Not in boss fights and not in fog waves.
  - **The Shadow Barbarian:** Baal dreams of the one who slew him twice. In every realm after the first, halfway through the third or fourth wave (never alongside a duel, bounty or fog – should one fall on the fourth wave, it gives way to him), a black likeness of your barbarian steps through a red portal – with his slashes (Korvan fast, Grakhul heavy, Vesh’kar far-reaching, Rhazka twofold), kick, block including the perfect block, dodge roll and, in the Infernal Keep, the whirl as well, in the form of his original (blade storm, slaughter mill with its final blow, a soul vortex that drags you in – roll out – or a rending whirl straight across the arena – jump over it or roll through). Vesh’kar's shadow marks you with every full staff blow; on the third mark the **shadow hex** bursts (extra damage, a brief stagger). The claws of Rhazka's shadow make you **bleed** with every full hit. He never jumps, fights outside the attack tokens and reads you: he blocks your slashes, waits out your guard and breaks it with a kick, follows up on your roll and times your landing. When he lands a full hit, he steps back and raises his blade in salute. Counter: a **kick breaks his block**, and so do Korvan's riposte, Grakhul's second axe blow in a row and Vesh’kar's third hex mark; after his own attack he stays open for long, and after two hits in a row he rolls out. A perfect block of his makes you stagger briefly, then he strikes back. He has a champion's health, pays gold like one, and if he falls, an **extra boon choice** follows the wave. In Baal's last form he stands at his side one final time.
  - **Nightmare boons:** in every ordinary boon choice, there is a 30% chance that one card is **tainted** – violet and black, with a **double effect** (two ranks at once) but bearing a **curse** until the end of the run. Nothing forces you: take another card or throw the bone dice. Never after bosses, only for boons whose double rank still fits, each curse at most once. The ten curses: Bloodthirst Drought (wave healing −50%), Merchant's Greed (prices +30%), Restless Horde (one more attacker), Horde of Champions (+10% champions), Crimson Blades (+15 points of red blows, from wave 1 on), Cursed Gold (coins burn away twice as fast, nothing gathered at the end of a wave), Dark Omens (twice as many omens, without extra healing), Blood Toll (healing from kills −50%), Brittle Steel (rolling and blocking +15% stamina), Wrath of the Lords (bosses +25% health). Your curses are listed in the Chronicle of Scars below your blood boons.
- **Counting:** waves start again at 1, the HUD and banners show “NG+1 · Hard”/“NG+2 · Nightmare”, points count ×1.5 and ×2, gold ×1.25 and ×1.5. The merchant asks ×1.2 and ×1.4, and kills heal only 75% and 60% as much.
- **Atmosphere:** on Hard, grey ash drifts down through a pallid veil, heat lightning flickers on the horizon and distant thunder follows; on Nightmare, black ash falls, embers rise from the ground, blood mist crawls across the earth, the light turns to blood and the darkness at the edges throbs to a dull heartbeat.
- **Faces of the tiers:** after the credits, a story scene of its own in five moving pictures leads into the next tier – “The Night of Ash” (a spark wakes beneath the shattered throne, Baal rises from the ashes, and the slain rise with him) or “Baal's Dream” (you sink down before the broken throne, the realms drift through the night as islands, and your shadow climbs from the water of the deep); Esc skips it, and it is left out when you start from the tier choice. On Hard the realm banners read “… in ashes”, the backdrops are bleached and veiled in grey, and the realm themes sound a semitone lower with a muffled death knell. On Nightmare the backdrops are drained of colour with a tinge of blood, red mist hangs in the distance, every second voice of the realm themes is a quarter tone off – and during the night terror everything falls silent but the heartbeat.
- **A merchant for the new beginning:** before the first wave of every New Game+ the merchant already stands in the arena – with the **Infernal Wares** tab, sold only in NG+. The gate beside him leads back into the ruins.
- **Unlocking a starting point:** reaching NG+1 or NG+2 unlocks that tier for good. What you carry as you enter is saved: blood boons including max health, the wares you bought and their ranks, potions, Phoenix Feathers, dice and gold. A new run can then begin right there via the tier choice or “Fight again” – with exactly that legacy, the merchant before the first wave and a score starting at 0; it counts normally for the high score and the Hall of Legends. Reaching the tier again overwrites the legacy. Practice runs (`?ng=…`, `?wave=…` and so on) save nothing.
- **Caps:** Nightmare raises the cap of each stackable boon and each ranked ware by one, Hard does not yet (rare boons stay once-only; Blood Shield, Storm Flight, Potion Belt, Raven Wing and the infernal wares have fixed caps).
- **True ending:** after Baal in NG+2 the barbarian chooses his fate – **ascend the throne** or **shatter the throne**. The choice is made before the empty, glowing throne. Each has a story picture of its own with its epilogue – ascending, the barbarian sits crowned upon the throne while the hordes kneel and gold flares up; shattering, the throne breaks beneath his blow, the fires of hell die out and dawn breaks – plus its own colours and music; afterwards the title screen bears a badge.

### Endless Descent

The second wave mode has no end. The **Endless Descent** tile in the main menu opens once you have cast Baal down in the Blood Arena, on any tier (test runs do not count). While locked, its line names the condition; once open, it shows your deepest descent (“Deepest descent: wave 63 · circle III”). After the barbarian choice you go straight into battle, without the tier choice or the story picture.

- **Circles:** a circle is 25 waves as in the Blood Arena, with Baal at the end. When he falls, the throne stands empty: a **circle bonus** of 10,000 points × circle (× the score factor of the circle and your curses), healing, a **rare boon choice**, then the **curse choice**. Then the merchant and the gate stand in the arena; the blood-tinted gate leads into the ruins of the next circle, where a banner with a Roman numeral and a line of its own greets you. Every circle rolls a new order of realms, events and the shadow start over; “new first” at the portals holds for the whole descent.
- **Counting:** the wave count runs on – circle II begins with wave 26. HUD, banners, pause and status show “CIRCLE III · WAVE 57” along with the rule set. Score and gold grow with the running wave.
- **Harshness and rule sets:** circle I plays like Normal, II like Hard (Night of Ash), III like Nightmare (Baal's Dream). From circle IV everything keeps growing per circle (health ×1.3, damage ×1.15, more, faster and denser foes, more champions, events, incidents and affixes, score +0.5, gold +0.25, prices +0.1; kills heal 5 percentage points less per circle, never below 40%), and the rule sets alternate: **Ash** (IV, VI: ash walkers, lightning strikes, pincer strikes), **Dream** (V, VII: false portals, foreign souls, pulse strikes, the Shadow Barbarian, tainted boons, Baal's Wager forced) and from **VIII** on the **Ashen Dream** with both. From circle II on, waves 2–4 of the ruins are open to events; in dream circles from V and in the Ash Dream a **double omen** can strike in any realm from the second wave (30 %).
- **Blood Measure in the Descent:** from circle II on, Baal expects 48 in the first wave, +57 per further circle and +2.2 per wave; the surplus works as in the Blood Arena (see the Blood Measure entry under New Game+).
- **Lords:** from circle III every lord is **unchained** (third phase with an echo), in ash circles too. From circle IV each lord brings two companions from his realm; on the Field of the Fallen, in Blightholm and in the Infernal Keep he strikes faster instead. The Shadow Barbarian stands at Baal's side only in dream circles.
- **Curse choice (“Baal's Tribute”):** before each descent you choose one of three curses – the same ten as with the nightmare boons. Once you bear all ten, they return **worsened** (double effect). Every curse level raises all points by 20 %. The fourth card is **Baal's Tithe**: −15 % max health until the descent ends, no score bonus; sealed once it would drop your max health below 40 % of its starting value. Bone dice and the Ancestor's Skull reroll here too, and the Cursebreaker lowers a level or lifts the curse. The status screen lists your curses with their level and the tithes paid.
- **Abyss boons:** rare boon choices in the descent offer four abyss boons without a cap, each at most once per circle: **Mark of the Abyss** (+6 % damage), **Soul Plate** (−5 % damage taken), **Undying Blood** (+20 max health, heals 20) and **Gold Maw** (+10 % gold). Abyss boons and anything with more than ten levels show a number instead of boxes on the boon card, in the status and at the merchant.
- **Merchant:** the wares of the Night of Ash and of Baal's Dream are on offer when the circle carries their rule set (the Dreamcatcher only in dream circles); caps and infernal wares grow with the circle as they do with the NG+ tiers.
- **Look and sound:** ash circles wear the face of the Night of Ash, dream circles that of Baal's Dream. The Ashen Dream shows black ash and sheet lightning above the blood mist, and the realm themes sound a semitone lower *and* detuned. From circle IV the music grows 3 % faster per circle, by 12 % at most.
- **Runestone and menus:** the descent has its own [runestone](#runestone). When one awaits, the tile asks first: **Continue the descent** (circle, wave, score) or **New descent**. Game over offers Rise at the runestone · Descend again · Change barbarian · Hall of Legends · Main menu; Esc on the controls overview leads back to the barbarian choice.
- **Records:** a board of its own, **Abyss**, in the [Hall of Legends](#hall-of-legends-high-scores) with circle (Roman), wave, curses and tithes; a record of its own in the HUD and the tile line; in the Book of the Fallen the **Descent** block on the NG+ tab (descents, Baal's falls, curses borne, tithes paid, deepest wave, deepest circle) and the abyss boons on the Spoils tab.
- **Mastery:** XP as in the Blood Arena, with a **circle factor** instead of the tier factor: I ×1, II ×1.5, III ×2, then +0.25 per circle up to ×4. The 100 XP for Baal's fall come in every circle.
- **Rewards of the deep** (purely cosmetic, only from real runs, stored with the deeds): the title **The Abyss Walker** (circle V), an **abyss seal** on the title screen with the Roman numeral of the deepest circle ever reached (from circle V, in ember from VIII), **glowing frames** around entries on the Abyss board (blood violet from circle V, ember from VIII) and the **Abyss** palette for all four barbarians (from circle VI): black-and-violet armour, ashen skin, a coldly violet-glowing weapon.
- **Test:** `index.html?endless=1&circle=4&wave=20` starts in circle IV at wave 20 (a test run: saves nothing, raises no runestone).

### Wave events

Some waves fall under an evil omen. A violet banner heralds the **event**, and while it lasts its name stands below the wave display. Survive the wave and it pays a reward of its own, and you heal an extra 10% of your health (25% instead of 15%).

| Event | Effect | Reward |
|---|---|---|
| **Blood Moon** | foes are faster, wind up quicker and attack in greater numbers; red moonlight | double gold |
| **Siege** | only shield-bearers and ranged foes, more archers | +750 points |
| **The Hunt** | only leapers, almost twice as many, weaker but in quick succession | +500 points |
| **Duel** | a single, especially tough champion | +1,000 points |
| **Bounty** | a gold-glowing marked foe flees from you and escapes through a portal after 15 s; cornered, it leaps over you | slain: gold like a champion and a **purse of gold** (60 × gold factors, more each wave) |
| **Fog** | you only see a narrow circle around the barbarian; beyond it only the flash of their attacks (!) gives foes away, more ranged foes | +750 points |
| **Plague** | every fallen foe rots into a small pool of venom (on Hard either a pool or an ash pile) | +750 points |
| **Night of Champions** | champions only, each with an affix – but half as many (Nightmare: 40%); never with the Shadow Barbarian | gold ×1.5, +1,000 points |
| **Earthquake** | the ground heaves every 8 s (dust trickles 1 s before); whoever stands on the ground staggers – foes too; jumping avoids it. On Nightmare it quakes to the heartbeat, never during the night terror | +750 points |
| **Gold Rush** | coins fade after just 5 s, and nothing gathers by itself at the end of the wave; never comes under the *Cursed Gold* curse | gold ×2.5 |
| **Baal's Wager** | a choice before the wave (5 s, ←/→ or 1/2): **accept** – foes deal 25% more damage – or **decline** – an ordinary wave. On Normal only from wave 11. **On Nightmare it always stands:** declining is sealed, the wave begins after 3 s | accepted: double gold and a **purse of gold** (60 × gold factors, more each wave) |
| **Warband** (from Hard) | a champion captain with his bodyguard leads the horde from the start; while he lives, every ordinary foe heals 2% health per second (hex marks and bleeding hold them back) – fewer foes (×0.7) | gold ×1.5, +1,500 points |
| **Tribunal of Shades** (from Hard, once per playthrough) | no horde: the shadows of the three barbarians you did not choose, with their weapons, whirls and gifts; at most two at once, and only one strikes at a time. On Hard an event of its own (section wave 3 or 4, 30% per realm, otherwise certain in the Hell Keep), in Nightmare in place of one of your own shadows | gold per shade, +3,000 points and a **rare boon choice** |

The Blood Ruins (waves 1–5) have no events, nor does the fifth wave before the boss, and never two events in a row. Waves in which a new foe appears only get events that allow every foe (all but Siege, The Hunt and Duel). No event repeats before all eleven have had their turn. How often the omen strikes depends on the tier:

| | Normal | Hard | Nightmare |
|---|---|---|---|
| Waves 6–20 | exactly one wave per region, the third or fourth | second to fourth wave 35% each, at most two per region, at least one | second to fourth wave 50% each, at most two per region, at least one |
| Waves 21–24 | 35% per wave | 50% per wave | 60% per wave, one in five of them a **Double Omen** |

The *Dark Omens* curse doubles the chance (at most 90%). Under a **Double Omen** (Nightmare only, from wave 21) two compatible events darken the wave at once – Blood Moon and Fog, Blood Moon and The Hunt, Siege and Fog, Bounty and Fog, Gold Rush and Blood Moon, Earthquake and The Hunt, or Plague and Siege. Both rewards are paid, the extra healing only once. Every wave only bears a certain number of great surprises (one on Normal, two on Hard and Nightmare): an event and the Shadow Barbarian count one each, a Double Omen two – if the Shadow comes, there is no Double Omen. For testing, `index.html?wave=8&event=fog` forces an event in the first wave (`bloodmoon`, `siege`, `hunt`, `duel`, `bounty`, `fog`, `plague`, `champions`, `quake`, `goldrush`, `wager`), `?event=bloodmoon,fog` a Double Omen (not ranked).

#### Incidents

An **incident** strikes without banner or warning in the middle of a wave: once 40–70% of the foes have fallen, a short line of text rises above you, with a deep gong (danger) or a bright bell (opportunity). At most one per wave, from wave 6 – never in a duel. It waits while a night terror or an announced pincer strike is running; but with the last foe at the latest it comes, and the end of the wave waits for it. Chance per wave: Normal 20%, Hard 25%, Nightmare 35%. Like an event it counts as a great surprise – so on Normal it only comes in waves without an event. In Nightmare waves with the Shadow Barbarian the budget rises to three: shadow, event and incident may come together (a Double Omen never).

| Incident | Where | Effect |
|---|---|---|
| **Reinforcements** | everywhere | three leapers burst from portals at once, even beyond the usual maximum |
| **Gold Wraith** | everywhere | a golden creature never attacks and escapes through a portal after 10 s – slain, it bursts into a rain of gold |
| **Blood Altar** | everywhere | stand beside it for 2 s for full energy and 15% health – but every foe rages for 8 s; it sinks after 12 s |
| **Root Upheaval** | Blackwood | two root waves run towards each other from both edges of the screen – jump |
| **Bog Gas** | Deadmire | four pools of venom bubble up after a warning ring |
| **Cave-in** | Black Deeps | six boulders fall one after another, the first close to you |
| **Rain of Fire** | Infernal Keep | five fire pillars, one always beneath you (rarer on Hard – lightning already strikes there) |
| **Lava Surge** | Infernal Keep | lava creeps in from both edges of the arena for 6 s and then recedes |
| **Gravebreak** | Crowgraves | three gravehounds burst from the ground mid-field without a portal – leaping earth warns 1 s ahead |
| **Rat Tide** | Blightholm | a swarm floods along the ground from one edge of the screen to the other (red “!!” first) – jump, or suffer blight |
| **Storm Surge** | Wreckshore | after 1 s of roaring a breaker rolls across the whole arena – jump, or it sweeps you 200 px along (foes and coins on the ground too) |
| **Avalanche** | Frostfang Pass | after 1.5 s of rumbling a slab of snow roars in from one edge of the arena and shoves everyone on the ground 250 px, with a stack of frost – a well-timed jump softens it (half the shove, no frost); never during an earthquake |
| **Sandstorm** | Bone Wastes | for 6 s a narrow view, and the wind drives everyone on the ground one way (arrows in the sand show which); never in a fog wave, and the night terror pauses meanwhile |
| **Wyrm’s Shadow** | Wyrm’s Hoard | a shadow passes over the arena with a deep rumble, then after a 1.2 s warning band a streak of fire sweeps down across a third of the screen – it strikes you and foes (“BURNED FROM ON HIGH”), and ash heaps in it rise at once |
| **Time Rift** | Star-Sundered Spire | an opportunity (bright bell): a rift opens above the arena, and for 5 s all foes and their projectiles move at half speed – you don’t; never in a blood-moon wave |
| **Arrow Hail** | Field of the Fallen | ghost archers on the horizon: three volleys fall one after another into marked bands, the first close to you – they hit you and your foes |

On Normal the Gold Wraith and the Altar come most often, on Nightmare the dangers. For testing, `?incident=cavein` brings this incident into every wave (`reinforce`, `wraith`, `altar`, `roots`, `gas`, `cavein`, `gravebreak`, `rattide`, `stormsurge`, `arrowhail`, `avalanche`, `sandstorm`, `wyrmshadow`, `timerift`, `firerain`, `lavasurge`; not ranked). The statistics count incidents survived, gold wraiths caught, and wagers accepted and won.

#### Arena objects

From wave 2, every wave places **arena objects** of the realm in the thick of the fight – above all, new targets for your kick. The first stands 150–280 px beside the barbarian on a random side, the second just as far on the other; any more somewhere on screen, or elsewhere in the arena if there is no room. They keep clear of the strip at the screen's edge where the portals open. When the wave begins they burst rumbling from the earth one after another (flat ones such as quicksand or ice spread out), then their names hang briefly above them; at the end of the wave they sink into dust and the next wave rolls anew. Never in boss fights.

| Realm | Object | Effect |
|---|---|---|
| Blood Ruins | **Crumbling Column** | two kicks or a plunge attack topple it; a warning band shows where it falls. It slays ordinary foes along 160 px, champions survive stunned; its dust puts out ash piles |
| Blackwood | **Thornbush** | whoever is flung into it gets caught and takes damage – foes you kick, but you too when a blow hurls you in; walking through only slows you, and you can jump over it |
| Deadmire | **Quicksand** | everyone inside moves at half speed and your roll is shorter; foes kicked in are stuck for 1.5 s; ash piles sink |
| Black Deeps | **Powder Keg** | a kick sends it rolling until it hits a foe or the wall – then it explodes (for you too, radius 80). Fire lights it with a short fuse: ember crater, lightning, rain of fire, lava, another keg |
| Crowgraves | **Death Bell** | a kick or plunge attack rings it: every foe within 200 px staggers for 1.2 s – but a gravehound rises beside it (no gold). After the second toll it cracks |
| Blightholm | **Pyre** | burns for good: foes kicked in burn (“BURNED”), hex marks burn off, ash heaps vanish; step in yourself and you burn. Beside it (80 px) blight burns away in 1 s |
| Wreckshore | **Tide Pool** | standing in it soaks you: burning goes out, ash heaps in it are doused; foes kicked in slip (1 s). **Lightning** strikes everyone in the pool, even when the warning ring lies elsewhere (“FRIED”) – on the shore every storm brings one more bolt |
| Frostfang Pass | **Ice Sheet** | everyone slides (twice the stopping distance, the roll carries further); foes kicked onto it skid to the wall or the next object and shatter there (“SHATTERED”). Ash heaps on it smoulder twice as long; fire (bomb, fire pillar, Magma Crater, burning ward) thaws it into a tide pool |
| Bone Wastes | **Bone Mound** | a kick hurls a fan of bone splinters the way you face, striking every foe in it twice (“IMPALED”); after two kicks it is spent. Plunge attacks scatter it without splinters (the Raptor dive throws the fan forward), the Rending whirl bores through; the awakened ghoul feeds on it |
| Wyrm’s Hoard | **Dragon Egg** | a kick (or a plunge attack, the Rending drill) smashes it: 30 gold and +20 energy. Otherwise a drakeling hatches after 20 s (with gold); fire hatches it at once, a burning warding circle twice as fast. On Nightmare charges and snow rollers crush eggs, and the Shadow Barbarian kicks them (no reward) |
| Star-Sundered Spire | **Rune Mirror** | throws back projectiles that strike its mirror side – reflected enemy projectiles hit foes (“REFLECTED”). A kick turns it round, plunge attacks away from the impact (the Raptor dive along its dive), two slashes shatter it; the Rending drill bounces off it. Archers walk round it before they shoot |
| Field of the Fallen | **Abandoned Catapult** | a kick or plunge attack releases the arm: a boulder flies the way you face (with the raptor dive, the way you dived) and after a warning band hits everyone at the impact, you included (“CRUSHED”). Once per wave |
| Infernal Keep | **Lava Fissure** | bursts open every 6–8 s (on Nightmare on every second heartbeat), a warning ring glows 1 s before; whoever stands above it burns; ash piles rise at once. Every earthquake tears it open immediately |

| | Normal | Hard | Nightmare |
|---|---|---|---|
| Objects per wave (Keep: one more, plus objects of earlier realms) | 1–2 | 2 | 2–3 |
| Damage to the barbarian | half | full | full |
| Foes trigger them | – | – | charges and shield bashes topple columns, bombs and fire light kegs, the Shadow Barbarian kicks them |

Archers and guards shun quicksand, thornbushes and glowing lava fissures and stop before them – unless they are about to strike; leapers and heavies charge in blindly. Any of them can be kicked in.

A kill by an object is an **environment kill** like the lightning kill: **+50% points** and a line of its own (“CRUSHED”, “IMPALED”, “BLOWN APART” …); the statistics count it under *Slain by the arena*. For testing, `?prop=keg` brings this object into every wave, `?prop=column,thorns` several, even outside their realm (`column`, `thorns`, `quicksand`, `keg`, `bell`, `pyre`, `tidepool`, `catapult`, `ice`, `bones`, `egg`, `mirror`, `fissure`; not ranked).

### Rolled waves

No wave is like the last. From wave 3 on, Baal silently rolls – without a banner – what the horde is made of and how it marches in.

- **Spread:** the share of leapers, shield-bearers, ranged foes and heavies varies from wave to wave – by ±20% on Normal, ±30% on Hard, ±40% on Nightmare. The caps on ranged foes and heavies remain.
- **Wave theme** (from wave 6, not with Siege, The Hunt or Duel): mostly ordinary; as a **Pack** one combat role rules the wave (×2.5, up to two more ranged foes or heavies than usual); as **Strays** one to three foes from realms you have already left behind in this run join in (on Nightmare in the shuffled order). In the Infernal Keep, where all realms mix anyway, there is only the Pack.
- **Formations** – how the foes come through the portals:

| Formation | Pattern | Tiers |
|---|---|---|
| **Trickle** | one after another, preferably on the side with fewer melee foes | all (Normal 40%, otherwise 30%) |
| **Twin Gates** | always two at once, one left, one right, but less often | all |
| **Surge** | bursts of three, each with a short war horn, then a long pause | all |
| **Flank** | the first half of the wave comes from one side only, then it switches | all |
| **Ambush** | every fourth foe appears at your back; its portal stays open a little longer | Hard, Nightmare (twice as often there) |

A small symbol left of the wave number shows the formation (Trickle has none), and the pause menu names it – along with the omen and the affixes of the champions on the field. On Hard the pincer strike rests in waves with an ambush. For testing, `?formation=` (`trickle`, `twin`, `surge`, `flank`, `ambush`) and `?theme=` (`ordinary`, `pack`, `strays`) fix the formation or theme of every wave (not ranked).

### Champion affixes

Champions bear random **affixes** – extra rules that mix with their combat role and trait. Every affix has a passive part and an **ability**. Its **sigils** (small runes in the affix colour) sit above the health bar, a **ground ring** in the affix colour lies beneath the champion (alternating if it has several), and once it has fully appeared its affix names briefly rise above it.

**Call and counter:** every ability is called forth first – the sigil flashes, glyph, name and a bar hover above the head, and a tone of its own rings out. A **kick or the plunge attack** breaks the call: the champion reels for 0.6 s and the cooldown starts over (deed *Interrupter*). Slashes do not make it reel while it calls. At most 1 / 2 / 3 abilities are called at once (Normal / Hard / Nightmare); on Normal cooldowns are ×1.5 and calls ×1.2 as long.

**How many and how strong:** from a set wave on, every wave has at least this many champions (the two light leapers at the start do not count); if some are missing, ordinary foes become champions. On top of that comes the champion chance per foe.

| | Normal | Hard | Nightmare | Descent from Circle IV (k = circle − 3) |
|---|---|---|---|---|
| Champions per wave | 1 from wave 6 | 2 from wave 3 | 3 from wave 3 | 3 + ⌊k/2⌋, at most 6 |
| Champion chance per foe (up to wave 20) | 0 | 12% | 20% | +5% per circle, at most 40% |
| Affixes | 1 | 1, every second 2 | 2, every fourth 3 | 3 |
| Champion health / damage | ×1.6 / ×1.25 | ×1.8 / ×1.3 | ×2.0 / ×1.35 | health +0.1 per circle, at most ×2.6 |
| Ability cooldowns | ×1.5 | ×1 | ×0.85 | ×0.95 per circle, at least ×0.6 |
| Gold per champion | ×4 | ×2.5 | ×2.5 | ×2.5 |

| Affix | Effect | Ability | Counter |
|---|---|---|---|
| **Vampiric** | heals for twice the damage it deals you, blocked chip damage included (never a ranged foe) | **Blood Siphon** (every 7–9 s, within 220 px): a blood bond drains 4 health/s from you for 1.2 s and heals it threefold | two hits or more than 260 px of distance tear the bond |
| **Vengeful** | bursts shortly after death like the fire imp | **Vengefire**: when it drops below half health, a ring of fire (radius 110) flares around it and ignites after 0.8 s | roll away |
| **Swift** | about 30% faster, shorter wind-up | **Pounce** (every 5–7 s, from 150–400 px): leaps in and strikes with its usual blow on landing | a perfect block throws it off for 1.5 s |
| **Ironclad** | the first three slashes glance off (little damage, no stagger); a kick or the plunge attack shatters the armor at once and it reels for 0.8 s | **Plates Reform** when no kick or plunge attack has struck it for 6 s | keep kicking |
| **Summoner** | at half health calls two leapers of its realm (they leave no ash) – bleeding counts too | **Call of the Brood** (every 9–11 s): one leaper through a portal, at most three of its own at once | interrupt, bring it down fast |
| **Blazing** | leaves a trail of embers while moving and a patch of embers beneath it while standing, both setting you ablaze | **Ember Hurl** (every 6–8 s): embers fly to where you stand as it winds up and burn for 3 s | dodge, jump |
| **Shrouded** | every 6 s turns almost invisible for 1.5 s – but can still be hit | **Shadowstep**: as the veil ends it stands behind you and strikes after 0.5 s | turn and block, or roll |
| **Commanding** | foes in its ring (300 px, dashed on the ground) are enraged and take 15% less damage | **Rallying Cry** (every 10–12 s): one more attacker for 3 s; its death paralyses everyone in the ring for 1 s (“leaderless”) | fell it first |
| **Thorned** | every slash and whirl on it costs you 2 health + 5% of its damage; kicks and the plunge attack don't | **Thorn Mantle** (every 8–10 s, 2 s): hits throw 8 damage and a knockback back at you | wait it out; a kick breaks the mantle and stuns it |
| **Frostbound** | every full hit chills you: 30% slower for 2 s (you can still roll; the ward sigil protects) | **Ice Nova** (every 8–10 s, within 140 px): after 0.9 s a ring of frost (radius 120) around it – no damage, but 60% slower for 0.8 s | roll away or jump, interrupt |
| **Stormcharged** | one last bolt on your spot when it dies | **Call the Storm** (every 8 s): after 0.5 s a lightning strike as in the Night of Ash lands where you stand, with the same warning ring – it strikes foes too | step out of the ring; lure foes into it |
| **Soulbound** | bound to the nearest ordinary foe by a ghostly thread: half of every hit on it strikes the bound one instead. If that one dies, it binds the next after 4 s | – | kill the bound one first |

Not every affix goes with every trait: no *Vengeful* with the fire death, no *Shrouded* with burrowing, no *Commanding* with the war cry, no *Vampiric* with the blood offering (and the hoard thief), no *Frostbound* on Frostwardens and Frost Ogres – on Nightmare the foreign soul the champion carries is what counts. *Stormcharged* never appears where lightning already falls (Hard, the ash circles and the Ashen Dream of the Descent). Each affix is worth **+50% gold** and **+100 points**. The statistics count the affixed champions you slay. Bosses, bounty targets, ash walkers and the Shadow Barbarian bear no affixes.

### Blood boons

After every second wave you survive (2, 4, 6 …) and after the last wave before each boss (5, 10, 15 …), Baal offers three gifts and you take one: **←/→** (or **A/D**, plus the mouse wheel in mouse mode) chooses, **Enter** or your slash key accepts, **1–3** takes one straight away. Boons last for the current run – New Game+ included. Every new run starts with the bare barbarian again – unless it begins in an unlocked NG+ tier with that tier's legacy. The status screen (Pause → Status) lists the boons you hold.

The waves between bring no gift – only rarely does the **Blood Vow** call there (see below).

Common boons can be taken several times (one more rank from Nightmare on, one more per two circles in the Endless Descent, three at most; Blood Aegis and Windstep do not grow):

| Boon | Effect per rank | Max |
|---|---|---|
| Iron Hide | +20 max health, heals 20 at once | 5 |
| Heavy Steel | weapon strike +15% damage | 5 |
| Iron-Shod Boots | kick +50% damage, +25% knockback | 3 |
| Stubborn Blood | stamina regenerates 20% faster | 4 |
| Serpent Roll | roll costs 20% less stamina (−80% in total at most) | 3 |
| Bloodthirst | +2 health per kill (75% of it on Hard, 60% on Nightmare, less from circle IV of the Descent on, never below 40%) | 3 |
| Wrath | +25% energy gain | 3 |
| Vigilance | perfect-block window +40 ms | 3 |
| Bulwark | blocked blows −25% damage, block −15% stamina | 3 |
| Cauterise | after every wave and boss, heal an extra 10% of max health | 3 |
| Fleet Foot | +8% running speed | 3 |
| Rumbling Earth | Plunge attack ready 1 s sooner (never below 2 s), 10% more reach | 3 |
| Thorned Roll | rolling through a foe deals 8 damage to it and staggers it briefly (each foe once per roll) | 3 |
| Momentum | the first slash within 1.5 s of a roll deals +30% damage | 3 |
| Skyfall | slashes and kicks in mid-air deal +20% damage | 3 |
| Windstep | the double jump costs 30% less stamina | 2 |
| Reprisal | a perfect block grants 10 more energy and 10 more stamina | 3 |
| Blood Aegis | before every wave and every boss a shield that swallows one full hit (the wave stays flawless); the shield pips sit to the right of the health bar | 2 |
| Skullbreaker | +20% damage against staggered and stunned foes (not against bosses) | 3 |
| First Strike | the first hit on an unwounded foe deals +30% damage (not against bosses) | 3 |
| Blood Rhythm | after a full hit you keep 25% of your combo (80% at most) | 3 |
| Reaper | every kill returns 5 stamina | 3 |
| Last Stand | below 35% health +15% to all damage (not to bleeding and embers) | 3 |
| Gold Hunger | +7% gold | 3 |

The first twelve boons change numbers, the second twelve answer an action – rolling, jumping, blocking, kicking, holding the combo. So that a stack can still be built from 24 boons, Baal has a **leaning**: when a choice shows no boon you already carry, there is a 60% chance he swaps one card for such a boon.

After every boss you choose from **rare boons** instead, each once per run:

| Boon | Effect |
|---|---|
| Stormwhirl | whirlwind with 35% more reach and one more hit |
| Mirror Blade | a perfect block hurls missiles back at the enemy with double force – Malakar’s arcane orbs too |
| Earthshaker | a kick that lands staggers every foe within 90 px for 0.6 s |
| Unbroken | once, a killing blow leaves you at 30% health instead; recharges with New Game+ |
| Butcher’s Frenzy | every combo tier (5 hits) adds +5% damage to slash and kick, +30% at most |
| Headsman’s Stroke | foes below 15% health die to any blow (not bosses) |
| Magma Crater | the plunge attack leaves burning ground for 3 s (8 damage per second to foes standing in it, not to bosses) |

Every barbarian also has three **barbarian boons** of their own – rare, once per run and only for them. After every boss one of them is among the three cards for as long as any remain; the card bears the barbarian's name, weapon icon and colour. The Forbidden Relic shows them as well.

| Barbarian | Boon | Effect |
|---|---|---|
| Korvan | Swordmaster | after a riposte that lands, the next slash is a lunge at once |
| Korvan | Run Through | the lunge makes its victim bleed (2 s) and stagger |
| Korvan | Gale Step | every hit of the Blade storm readies the Falling blade 0.5 s sooner |
| Grakhul | Aftershock | the final blow of the Slaughter mill sends out the shockwave of the Earthrift; whoever the final blow hit is not hit again |
| Grakhul | Unstoppable | Iron will dampens 50% instead of 30% and grants 15 energy per hit stood through |
| Grakhul | Headsman's Axe | Shieldsplitter on the very first blow; slashes on staggered and stunned foes ×1.5 (not against bosses) |
| Vesh’kar | Spreading Curse | a hex burst puts one mark on every foe within 120 px; a burst caused that way does not spread on |
| Vesh’kar | Blood Feast | every hex burst heals 3 health, on bosses too |
| Vesh’kar | Wardmaster | the binding circle lingers 6 s instead of 3 s and marks everyone inside every 1.5 s |
| Rhazka | Deep Wounds | bleeding stacks up to three times (up to 9 damage per second), on bosses too |
| Rhazka | Blood Scent | when a bleeding foe dies, the bleeding leaps to all within 100 px, +5 energy |
| Rhazka | The Chase | if the Raptor dive kills the impaled, it is ready again at once; frenzy up to +30% |

**Bond boons** grow out of two boons you already carry: only once you have taken both at least once do they join the rare cards after a boss. They work for every barbarian, each once per run; the card says “BOND” and names the two boons.

| Bond boon | Bond of | Effect |
|---|---|---|
| Iron Counter | Vigilance + Bulwark | a perfect block staggers every foe within 90 px |
| Bloodrush | Bloodthirst + Wrath | from combo ×2.0 on, every kill heals 1.5 times as much and grants 5 energy |
| Shadow Kick | Iron-Shod Boots + Serpent Roll | the first kick within 1 s of a roll hits twice as hard and leaves the foe reeling |
| Thunderbolt | Rumbling Earth + Wrath | the plunge attack grants 8 energy per foe it hits |
| Second Wind | Iron Hide + Cauterise | when health drops below 30%, you heal 15% once per wave (and per boss) |

Once everything is used up, the **Blood Offering** remains: 30% health and 500 points.

#### Blood Vow

After the waves without a boon choice (1, 3, 7, 9, 11, 13, 17, 19, 21, 23) the next wave usually follows at once. Only rarely does the **Blood Vow** board open there: once per realm at most, about three times per run on average, and some realms go without. At the top stand the **portents** of the next wave: which foes are coming, which of them are new and whether the lord of the realm waits beyond it (events stay a surprise). Below lie two random vows and “Move on”: **←/→** chooses, **1–3** takes one straight away, **Enter** or your slash key confirms. The board waits until you have chosen. A vow only hardens the next wave; endure it and that wave pays more gold (on every coin) and points. The Shadow and the Tribunal still grant their extra choice, which then comes before the board. A duel never falls upon a sworn wave.

| Vow | Hardship of the next wave | Reward |
|---|---|---|
| Vow of Blades | foes +40% damage | +100% gold, 1,500 points |
| Vow of the Horde | +50% foes | +75% gold, 1,500 points |
| Vow of Iron | foes +50% health | +90% gold, 1,500 points |
| Vow of Lords | two more champions | +75% gold, 2,000 points |
| Vow of Thirst | no healing in or after the wave, only potions work | +100% gold, 1,500 points |
| Vow of Haste | foes +25% speed, one more attacker at once | +90% gold, 1,500 points |

### Gold & the merchant

Every foe you slay drops gold – heavyweights more than leapers, champions four times as much (2.5 times from Hard on, where there are more of them), and a little more with every wave. Coins near you fly to you on their own, and whatever is still lying around when a wave ends gathers to you as well. Coins left behind only burn away after a while.

After each boss of the first four regions a **wandering merchant** steps out of a portal once you have chosen your boon – in New Game+ he is also there before the first wave. Walk up to him and press **Enter** (or **E**) to trade – or simply click him: your barbarian walks over on his own (any movement of yours takes over again). In the shop **←/→** (or a click) switches tabs, **↑/↓** (or the mouse wheel, **1–9**) chooses – longer tabs scroll –, **Enter**, your slash key or a click buys, and **Esc**, a right-click or “Back to the arena” takes you back – the merchant waits. At the same time the **gates** of the portal choice open on your other side (see the realm table), already showing the scenery of the next realm. When you are done, step into one and press **Enter** (or **E**) or click it: you pass through and the next wave begins. Merchant and gates light up under the mouse pointer. Like boons, gold and wares last for the whole run, New Game+ included – ranked wares gain one more (dearer) rank from Nightmare on, and one per two circles in the Endless Descent (three at most). No one can afford it all: choose.

**Prices:** the tables list base prices. The merchant asks 1.5 times as much (Healing Potion and Bone Die 1.25 times; relics and the Curse Breaker as listed), on top of that ×1.2 on Hard, ×1.4 on Nightmare and 0.1 more per circle from circle IV in the Descent. Foes pay ×1.25 gold on Hard and ×1.5 on Nightmare (champions ×2.5).

**The wares on display:** the merchant carries far more than he shows. On every visit he lays out only a selection per tab: Supplies 6 slots, Armory 5, Arcana 5, Infernal Wares 5. Healing Potion, Bone Die and Blood Relic (once per visit; on Nightmare also the Forbidden Relic) are always there; the rest is drawn. Wares you already own and can still raise come up twice as often. Whatever lay out at the last visit comes up less often. Sold-out wares, other barbarians’ wares and wares of other tiers stay in the cart. Once per visit **R** (controller **RB**, or a click on the line at the bottom right) recasts the display for a **bone die**. The Crow Map adds one slot to every tab. Runestone and “Save & quit” remember the display.

**Supplies** – consumables; everything from War Paint on lasts until the next merchant and fades the moment he appears.

| Ware | Effect | Price |
|---|---|---|
| Healing Potion | heals 40% health at the press of a key (**Q**), carry up to 3 (more with the Potion Belt) | 40 |
| Phoenix Feather | saves you from death once (50% health), can be bought again afterwards | 300, dearer each time |
| Bone Die | press **R** during a boon choice to draw new cards – or once per merchant for new wares and a different pair of gates; carry up to 3 | 50 |
| War Paint | +15% damage with all attacks (not to bleeding and embers) | 110 |
| War Horn | every wave and every boss begins with full energy | 100 |
| Warding Sigil | poison, fire, webs, cold, frost and blight cannot touch you | 75 |
| Stoneskin Salve | −15% damage taken | 110 |
| Crow’s Coin | +30% gold | 90 |
| Bloodlust Draught | every kill heals 2 health (reduced per tier like Bloodthirst) | 100 |
| Whetstone | +20% damage against champions and bosses | 95 |
| Bone Charm | turns aside the first full hit of every wave and every boss fight | 120 |
| Rage Draught | +40% energy | 80 |
| Iron Ration | stamina returns 30% faster | 70 |
| Shadow Oil | the dodge roll protects 0.1 s longer | 90 |

**Armory** – gear with ranks (mostly 5).

| Ware | Effect per rank | Price |
|---|---|---|
| Forged Blade | slash and kick +12% damage | 75 / 140 / 225 / 330 / 460 |
| Chainmail | −10% damage taken (ranks multiply) | 90 / 165 / 260 / 380 / 520 |
| Bear Heart | +20 maximum health | 75 / 140 / 215 / 310 / 430 |
| Troll Blood | after 3 s unharmed, +0.4 health per second | 75 / 150 / 240 / 350 / 480 |
| Wolf Treads | +6% running speed, dodge roll −10% stamina | 65 / 120 / 190 / 280 / 390 |
| Iron Bracers | block −15% stamina, −20% damage let through | 70 / 125 / 200 / 295 / 410 |
| Salamander Hide | poison, fire and blight −25% damage; webs, cold, frost and blight last 25% shorter | 55 / 105 / 165 / 240 / 335 |
| Iron Spurs | kick +15% damage, +20% knockback | 65 / 120 / 190 / 280 / 390 |
| Iron Lungs | stamina returns 15% faster | 60 / 115 / 180 / 265 / 370 |
| Vampire Fang | every kill heals 1 health (reduced per tier like Bloodthirst) | 80 / 150 / 235 / 345 / 480 |
| Wolfpelt Cloak | missiles −12% damage (ranks multiply) | 70 / 130 / 205 / 300 / 420 |
| Trophy Belt | +10% damage against champions (and the shadow barbarian) | 80 / 150 / 235 / 345 / 480 |
| Shield Spike | every block drives the attacker back, after a perfect block he reels 0.3 s longer (3 ranks) | 85 / 160 / 250 |
| War Braid | 20% more of your combo survives a full hit, together with Blood Rhythm at most 80% (3 ranks) | 90 / 170 / 270 |

**Arcana** – relics and upgrades for potions, whirl, block and plunge attack.

| Ware | Effect | Price |
|---|---|---|
| Blood Relic | an extra blood boon at once, once per visit | 200, +125 each time |
| Potion Belt | +1 potion slot, filled (3 ranks) | 110 / 200 / 320 |
| Alchemist's Cauldron | potions heal an extra 10% of max health (5 ranks) | 90 / 150 / 225 / 330 / 460 |
| Storm Rune | +15% energy, whirl +20% damage – for Vesh’kar the soul vortex reaches +10% farther instead (5 ranks) | 100 / 175 / 265 / 380 / 520 |
| Quake Stone | Plunge attack −1 s cooldown and +25% damage; once the cooldown is down to 2 s, every further rank gives +50% damage (5 ranks) | 100 / 175 / 265 / 380 / 520 |
| Raven Wing | +10% jump power (about 21% more height), plunge attack +10% reach (4 ranks) | 75 / 140 / 215 / 310 |
| Vulture Talon | +10% gold, coins fly to you from 33% farther away (5 ranks) | 90 / 150 / 225 / 330 / 460 |
| Whirling Chain | whirl +8% reach – Rhazka’s rending whirl drills 8% farther instead (5 ranks) | 85 / 155 / 240 / 350 / 480 |
| Duelist’s Ring | perfect-block window +30 ms (3 ranks) | 90 / 170 / 270 |
| Field Surgeon’s Kit | after every wave and boss, heal an extra 5% of max health (5 ranks) | 70 / 130 / 205 / 300 / 420 |
| Crow Map | every tab lays out one more slot, at once (2 ranks) | 150 / 300 |
| Haggler's Coin | all prices −5% (3 ranks) | 120 / 220 / 340 |
| Ancestor's Skull | in every boon choice your first reroll is free | 320 |
| War Song | every wave and every boss begins with +15 energy (3 ranks) | 80 / 150 / 235 |

**Barbarian wares** – laid out in the Arcana tab, but only for the barbarian you play.

| Ware | Barbarian | Effect per rank | Price |
|---|---|---|---|
| Fencer's Gauntlet | Korvan | riposte +25% damage (3 ranks) | 90 / 170 / 265 |
| Storm Strap | Korvan | blade storm +1 hit (2 ranks) | 120 / 230 |
| Splitting Wedge | Grakhul | final blow of the slaughter mill +25% damage (3 ranks) | 90 / 170 / 265 |
| Iron Will Girdle | Grakhul | iron will softens full hits by another 10 percentage points (at least 25% gets through; 3 ranks) | 85 / 160 / 250 |
| Hex Bone | Vesh’kar | hex burst +25% damage (3 ranks) | 90 / 170 / 265 |
| Harvest Vial | Vesh’kar | every hex burst heals 2 health (3 ranks) | 80 / 150 / 235 |
| Bloodletter | Rhazka | bleeding +25% damage (3 ranks) | 90 / 170 / 265 |
| Bloodscent Herb | Rhazka | every frenzy stage +1 percentage point of speed (3 ranks) | 85 / 160 / 250 |

**Infernal Wares** – New Game+ only; the display shows only wares of the tier you have reached. The NG+1 wares cost 25% more on NG+2.

| Ware | From | Effect | Price |
|---|---|---|---|
| Hellforged Steel | NG+1 | +12% damage for slash, kick, whirl and plunge attack (3 ranks) | 375 / 560 / 800 |
| Thornmail | NG+1 | 40% of the melee damage you take strikes the attacker, even through your block; bosses are immune (3 ranks) | 325 / 500 / 720 |
| Soul Cage | NG+1 | every champion you slay fills a healing potion, as long as a slot is free | 440 |
| Undying Embers | NG+1 | carry one more Phoenix Feather per rank (2 ranks) | 375 / 600 |
| Headsman’s Brand | NG+1 | +5 percentage points of execution threshold per rank: foes below it fall to any blow, on top of Headsman’s Stroke; bosses defy the brand (3 ranks) | 350 / 525 / 750 |
| Crown of Wrath | NG+1 | every combo tier +2.5% to slash and kick (+15% at most per rank of the crown), on top of Butcher’s Frenzy (2 ranks) | 400 / 600 |
| Grounding Rune | NG+1 | Night of Ash lightning −50% damage; only laid out on Hard | 360 |
| Ash Urn | NG+1 | the fallen rise as ash walkers 35% less often; only laid out on Hard (2 ranks) | 300 / 450 |
| Usurer's Bond | NG+1 | 200 gold × the tier’s gold factor at once (Hard 250, Nightmare 300); at the next merchant he wants 30% more back, and whatever is missing costs 1 max health per 10 gold (never below 40); once per visit, only without open debt | loan |
| Forbidden Relic | NG+2 | a **rare** blood boon at once, once per merchant visit | 800, +400 each time |
| Blood Pact | NG+2 | +25% to all damage, at the cost of −20% maximum health | 500 |
| Oath of the Unbroken | NG+2 | once per region, rise with 30% health instead of dying; renews at every merchant | 900 |
| Cursebreaker | NG+2 | breaks a random curse, the tainted boon stays; only laid out while a curse lies on you; once per visit | 500, +250 each time |
| Dreamcatcher | NG+2 | pulse strikes +25 percentage points of damage, half against bosses (2 ranks) | 450 / 650 |

The HUD shows your gold, potions, feather, dice and active supplies below the stamina bar; the status screen (Pause → Status) lists the gear you bought. For testing, `index.html?wave=5&gold=500` starts with gold in your purse (not ranked), `?ng=1` in New Game+. In developer mode (`?dev=1`, Supplies tab) “Merchant: full stock” shows the whole pool and “Merchant: new wares” recasts the display.

### Hall of Legends (high scores)

Make the top 10 and you carve your name into the list at the end of a run (up to 12 characters, **Enter** confirms, **Esc** skips). A small sword, axe, staff or claw icon before the name shows which barbarian earned the score, the “Path” column shows three dots in the colours of the realms for the way through the three middle realms of the latest run (point the mouse at an entry to read their names below the list), and a crown in the “Wins” column marks every completed run (broken after shattering the throne). A run appears only once: keep playing in New Game+ after the credits and its entry is later updated with the higher score. The list is stored in your browser (`localStorage`). In the Hall of Legends, **E** exports it as a `.json` file and **I** imports such a file, merging it with your current list – handy for taking your high scores to another computer. The file carries your [statistics](#menus) too; on import each value keeps the higher of the two (nothing is counted twice, even if you read in the same file again). Older files without statistics or without a path (file format before `version: 3`) still import fine. Since `version: 5` the file also carries your [deeds](#deeds); an entry keeps the title you wore on that run, shown in small letters below the name.

Since v0.9.0 the Hall of Legends has two boards: **Blood Arena** and **Abyss** ([Endless Descent](#endless-descent)), switched with **←/→**, Tab, LB/RB or a click on the tabs; after a run the matching one opens. Instead of path and wins, the Abyss board shows the deepest circle plus curses and tithes, and entries from circle V on wear a glowing frame. The export file (`version: 6`) carries both boards; older files go to the Blood Arena.

### Replacing sprites

Every character lives as a PNG sheet in `assets/sprites/` and can be edited or replaced with any image editor (Aseprite, GIMP, Photoshop …) – just overwrite the file and reload the game.

**With a double-click (`file://`)** the game loads the sheets from the sprite packs in `assets/sprites/data/`, because browsers don't release image files to WebGL there. So after a change run `node tools/sprite-pack.js` (it only rewrites packs that changed), or start the game with `index.html?gfx=classic` or with the visual effects set to "Classic", which always uses the PNG files. If a pack is missing, the game shows the picture without the WebGL layer. In developer mode over `http` (`?dev=1`) the console reports outdated packs.

- **One sheet per character** (`player.png`, `axeman.png`, `hexer.png` and `clawer.png` for the four barbarians, `ghoul.png`, `werewolf.png`, `treant.png` … plus the shields `shield.png`, `shieldbark.png`, `shieldshell.png`, `shieldorc.png`, `shieldhell.png`): all animation frames in a grid of equally sized cells, row by row from left to right. All characters of a combat role share the same frame names.
- **Bosses:** sheets of their own with a few key poses – `idol.png` (Blood Idol: body, cracked for phase 2) and `idolarm.png` (its front arm, foot point = shoulder), `queen.png` (Brood Queen, foot point = body centre), the Mire Hydra in four parts (`hydrahead.png` lesser and great head, foot point = centre of the skull; `hydraneck.png` neck rings by size and direction; `hydrastump.png` stump and buds; `hydrabody.png` body, foot point = waterline), `vharog.png`, `baal.png` (seated and as a warrior), `baalthrone.png` (throne whole and shattered), `baalcolossus.png` (true form without arms), `baalfist.png` (its arm by distance of the fist, foot point = centre of the fist) and `baalpauldron.png` (pauldron). If a boss sheet is missing, the game draws the boss itself as before.
- **1 image pixel = 1 game pixel.** All characters face **right**; the game mirrors them for facing left.
- **Foot point:** in every cell the character stands on the ground at the same spot. Cell size (`cell`), foot point (`foot`), frames per row (`cols`) and frame order (`frames`) are listed in `assets/sprites/manifest.js`.
- **Guides:** `assets/sprites/guides/*-guide.png` show each sheet enlarged with frame names, ground line and the foot point marked in red.
- **Colour variants** are separate sheets on the same grid: `player-glow.png`, `axeman-glow.png`, `hexer-glow.png` and `clawer-glow.png` (glowing blade, axe, blazing blood crystal or ice-blue claws at full energy), `*-marked.png` and `*-marked-glow.png` (the four barbarians' Marked palette, mastery), `*-bone.png`, `*-bone-glow.png`, `*-gold.png` and `*-gold-glow.png` (the Bone White and Blood Gold palettes, deeds), `*-abyss.png` and `*-abyss-glow.png` (the Abyss palette, Endless Descent), `*-elite.png` (champions), `*-rage.png` and `*-elite-rage.png` (the heavyweights' unblockable blow). They are optional – if one is missing, the game uses the regular sheet.
- **Regenerating:** open `tools/sprite-export.html` in your browser; it builds all sheets, guides and `manifest.js` from the generator (`tools/sprite-generator.js`) and offers them as downloads. Note: this overwrites your own edits – make a backup first.
- **App icon:** `assets/icon/baalbarian.ico` (horned helm with glowing eyes, pixel art, 16–256 px) serves as favicon and as the icon for a desktop shortcut. `node tools/icon-generator.js` rebuilds it (along with `baalbarian-256.png` and `favicon-32.png`).

### Soundtrack

The game creates its music live with WebAudio – it gains a layer with every wave, and bosses add a layer and speed up with each phase. To listen outside the game, every theme can be exported as an audio file:

- **Creating:** open `tools/music-export.html` in your browser; it renders every theme from `js/audio.js`, plays it as a preview and offers it as a download – one by one, all in a row or as a **ZIP** (with a progress bar, cancellable at any time). Click a column header to sort the table by theme, file, size or tempo; the **search** filters by theme (German/English), file name or BPM – “Download all” and ZIP then take only the themes found. The “Size” column estimates beforehand (≈) and shows the exact size once rendered. Per theme, **Render** first creates the file in the browser only, then **Download** saves it; **▶** renders if needed and plays it (loops repeat seamlessly, **preview volume** slider up to 400%); the **timeline** shows the position, drag or tap to jump, ■ pauses and ▶ resumes from the same spot. The preview runs on WebAudio instead of audio players, so media keys and headphones being taken off and put back on do not affect it.
- **Format:** by default **OGG (Opus, mono, 48 kHz, 96 kbit/s)**, about 0.5–0.7 MB per theme; the browser does the encoding itself (WebCodecs, e.g. Chrome, Edge, Firefox). Optionally **MP3** (mono, 44.1 kHz, 128 kbit/s, about 0.7–0.8 MB per theme; encoded with [lamejs](https://github.com/zhuker/lamejs), LGPL-3.0, unmodified in `tools/vendor/` – only the tool loads it, never the game; a LAME info frame makes the loop gapless) or **WAV** (16-bit, mono, 44.1 kHz, about 4–5 MB per theme). Browsers without an Opus encoder export WAV instead of OGG automatically.
- **Realms:** `ruins`, `forest`, `swamp`, `cave`, `graveyard`, `blight`, `shore`, `field`, `pass`, `desert`, `lair`, `spire`, `hell` – in their full arrangement (all five layers).
- **Bosses:** `boss-ruins` … `boss-hell` (all 13) – in the final phase.
- **Credits:** `credits-normal`, `credits-throne`, `credits-shatter` – one version per ending.
- **Cut:** as a **seamless loop** (default; whole passes of the theme, about 45–55 s) – the file starts mid-sound, so the very first start may click, repeats never do. Or **for listening**: a 10 ms fade-in and a 3 s fade-out at the end – no click, but no longer seamless. Both normalized to −1 dBFS.
- **Export only:** the game does not read these files. They do not belong in the repository – the folder `assets/music/` is listed in `.gitignore` and makes a good place to keep them.

**Sound effects:** every effect (strikes, hits, war cries, foes, bosses, events, menu sounds …) can be exported as well – with `tools/sfx-export.html`, built like the music export (OGG, MP3 or WAV; search, sorting, preview, one by one, all or as a ZIP, cancellable). Effects with variants are listed one by one, e.g. the war cries per barbarian, the missile kinds or the stages of frenzy – 189 files in all. Choose **level as in game** (effects keep their loudness relative to each other) or **normalized** (every effect peaks at −1 dBFS). Many effects are slightly random; the export captures one variant. Trailing silence is trimmed. Store them e.g. in `assets/sfx/` (also listed in `.gitignore`). For listening there is a **preview volume** slider (up to 400%, preview only, not the files) and a level meter per effect. Both export pages switch between **DE** and **EN** at the top right (remembered, German by default); names in the tables always show both languages, the chosen one on top. On smartphones the rows become cards and the column headers sort buttons. Effects newly added to `js/audio.js` show up automatically under “Other” until the page's list gives them a name.

### License

Copyright © 2026 Philipp Kluck – **all rights reserved**. You may play the game and read the source code; copying, modifying, redistributing or reusing its code, art, music or texts in other projects requires written permission. See [`LICENSE`](LICENSE) for details. The only exception is [lamejs](https://github.com/zhuker/lamejs) in `tools/vendor/` (LGPL-3.0).

### Version history

All versions have been renumbered retroactively four times to arrive at this scheme; commit messages in the Git history still carry the old numbers. Commits up to “Doppelsprung und Erdspalter (v1.6)” use the first scheme (v0.5–v1.6). The commits after that, up to “Vharog: Zorn bei Treffern in den Rücken (v1.4)”, use an interim scheme that maps as follows: v0.6 → v0.5.0, v0.7 and v0.8 → v0.5.1, v0.9 and v1.0 → v0.5.2, v1.1 to v1.3 → v0.5.3, v1.4 → v0.5.4. The commits after that, up to “Zerbrochene Reiche: Abgleich mit dem Konzept”, sit one minor version too high: v0.4 → v0.4.0, v0.5 → v0.4.1, v0.6.x → v0.5.x, v0.7.x → v0.6.x, v0.8.0 and v0.8.1 → v0.7.0 and v0.7.1, v0.9.0 to v0.9.7 → v0.7.2 to v0.7.9. Lastly the Blood Nobility packages: the commits from “Champions erwachen: aktive Affix-Fähigkeiten (v0.9.4)” to “Ruhmestaten des Blutadels: Blutgold ab 46 Taten (v0.9.13)” carry v0.9.4–v0.9.13; together they are v0.9.4.

#### v0.10.35 – The Wandering Merchant, Reshaped

The merchant and his shop have been repainted. Wares, prices, stock, keys and texts are unchanged.

- **Form** (`haendler` in `tools/sprite-generator.js`, sheet `merchant`): computed as a solid form like the bosses. A stooped old man in a patched robe with a fur mantle, a purse and a ring of keys; under the hood you see golden eyes, a long nose and his beard. He breathes, blinks, counts coins now and then, and points to his wares when you stand before him.
- **Cart** (`merchantcart`): a striped awning edged with coins, below it a skull, blades, sacks, potions and a chest full of gold. It stays put when the merchant turns around. Clicking the cart leads to the merchant too.
- **Lantern** (`merchantlamp`): hangs from the hook of his staff and swings, and its light moves with it.
- **Shop** (`js/shopart.js`, sheets `merchantstall`, `merchantbust`, `merchantglim`): the merchant sits large behind the counter. After a purchase he raises a coin and his eyes flash; if you lack the gold, he looks stern. The list of wares stands on dark planks in an iron frame, violet for the infernal wares.
- **Tiers:** colours of their own for the Night of Ash (`ashen`) and Baal’s Dream (`dream`).

#### v0.10.34 – Pictures and Music That Breathe

Every story picture now stays for three bars (about 13 s instead of 4 to 7 s): the prologue takes about 64 s, each ending just under 39 s, “The Night of Ash” and “Baal’s Dream” about 64 s each. Texts, writing pace and keys are unchanged.

- **In time:** pages turn at the start of a bar (`storyLen` in `js/game.js`, `STORY_BPM` and `STORY_BARS` in `js/config.js`), and the new layer of music comes in right there. Turn a page by hand and the next one is back in time. Finishing the text with **Enter** no longer shortens the picture.
- **Music for the endings** (`story.normal`, `story.throne`, `story.shatter` in `js/audio.js`): three pieces that swell with every page – A minor with a funeral choir, strings and fog horns, C major with war drums and brass, D major with bells, flute and choir. The credits theme follows in the credits.
- **Pictures:** camera moves, the climb, the tear in the vault and the sunrise run over the whole time, and in the third bar something still stirs in many pictures. The heart starts more calmly and quickens to the end.
- The three pieces are in the music export too (`tools/music-export.html`).

#### v0.10.33 – The Gate of the Keep

The main menu has a new title picture in the manner of the repainted realms (`js/titleart.js`). It also stands behind every menu opened from there. Tile positions, keys and texts are unchanged.

- **The gate:** two shackled stone giants (`titan`) bear the lintel, and Baal's head of stone looks down as its keystone (the same shape as in the opening story), blinking now and then. Behind it the towers of the keep rise before the blood moon.
- **The maw:** behind the menu, arch after arch leads into the depths, where embers throb.
- **The steps:** fire bowls, candles, bones and veins of ember, and among them the four barbarians.
- **The logo** has letters of its own instead of the pixel font (`js/logo.js`): thorned blades with a central ridge in an iron setting, a large B and N with flourishes beneath the word. Their feet are steeped in blood that drips down, cracks glow, and a gleam wanders across from time to time. It sits on the lintel together with the version badge, now smaller.
- **The loading screen** bears the same lettering: cold iron at first, then glowing through along with the blade.
- **A steady picture:** the title picture no longer follows the mouse, nor does it sway by itself.
- **The tiles** are set in riveted iron on dark stone (`frame`): the chosen one glows, locked ones lie in chains.

#### v0.10.32 – Baal's Dream, Repainted

The story scene before Nightmare now has five pictures of its own too, one per line (`SCENES.dream` in `js/storyart.js`), in violet and blood. Its glow throbs to the same heartbeat as the world that follows. Texts, pace and keys are unchanged.

- **Twice slain:** two of Baal's heads lie before the stump of the throne, the older one grey, the younger still warm. The barbarian sinks down, the candles die, and something twitches beneath the younger one's lids.
- **Baal dreams:** his sleeping head lies like a mountain range in a sea of clouds (`ridge`); the red moon grows from his breath.
- **The realms adrift:** the world breaks into thirteen islands, each with the landmark of its realm (`ISLES`).
- **The shadow:** in the still water the reflection no longer follows the barbarian. It opens its eyes and climbs out, wearing the shape of the barbarian you chose.
- **Awaken:** the moon opens its lid, and Baal's eye looks out from behind it. A city hangs upside down above the barbarian's floating rock, the horde marches along the ceiling, and the embers fall upwards.
- The old stage both story scenes shared is gone from `js/render.js`.

#### v0.10.31 – The Night of Ash, Repainted

The story scene before Hard used to show the same infernal backdrop with a colour filter for all five lines. Now each line has a picture of its own, like the prologue and the endings (`SCENES.ash` in `js/storyart.js`): everything is grey, only the embers have colour. Texts, pace and keys are unchanged.

- **The throne in ruins:** a nave torn open, in it the stump of the throne among drifts of ash. With the thunder a bolt strikes through the gap.
- **The ember beneath:** the camera sinks through ash, chains and bones to a nest of embers that a giant hand reaches for.
- **A spark, a breath, a heartbeat:** Baal's petrified face, very close (`cinder`). A spark falls in, ash bursts from the nostrils, and with every beat the cracks and the slits of the lids flare up.
- **Baal rises:** horns, head and shoulders break out of the ash (`riser`), and before him the slain dig themselves free.
- **What falls shall rise again:** your barbarian stands on the rocky spur from the prologue beneath a pale disc, while ash walkers rise from smouldering heaps all around.
- Thunder and heartbeat stay in step with the picture even if you finish the text early with **Enter** (`STORY_BEAT` in `js/config.js`).

#### v0.10.30 – Three Endings, Repainted

After the prologue, the three endings have pictures of their own too, made like the new realms (`js/storyart.js`), one per page. Texts, music, pace and keys are unchanged.

- **Baal has fallen:** the Blood God's fallen head in the ashes; the climb through embers, crystal mines, mire and roots up to the ruins under the red moon; the heart between the ribs, whose beats set the ashes glowing.
- **Ascend the throne:** the empty throne beside Baal's head; the horned crown descends upon the barbarian and the hordes sink to their knees; the new Blood God with your barbarian's weapon before the golden moon.
- **Shatter the throne:** the throne bursts into pieces beneath the blow, the fire dies and the vault tears open; in the end the sun rises over the rock spur from the prologue.
- The choice of fate shows the same empty throne.
- Blow and heartbeat stay in time with the sound even if you finish the text early with **Enter**.

#### v0.10.29 – The Red Moon Wakes

The prologue after choosing a barbarian used to show the same picture for all five lines, Baal on his throne. Now each line has a picture of its own, made like the new realms (`js/storyart.js`, drawn by `drawStoryScene` in `js/render.js`). Texts, music, pace and keys are unchanged.

- **The sleeper:** Baal sits petrified in the crypt, held by chains and overgrown with roots, worshippers before him in a sea of candles. Something smoulders beneath his closed lids. Head and shoulders are computed as a solid form made of several materials (`baalForm`, `sculpt`).
- **The red moon:** blood runs down the pale disc, and sky and land take on its colour. Lights kindle in the keep, torches pour from the gate, and the horde begins to march.
- **The hordes:** the Blackwood on the left, the mire in the middle, the mines on the right; their brood makes for the burning ruins.
- **The one:** the chosen barbarian stands before the moon in their chosen guise, ringed by the horde.
- **The descent:** at the foot of the stairs Baal opens his eyes, then the glow lifts his head out of the dark.
- **Transitions:** when the page turns, the old picture dissolves in a dither pattern, and in every picture the camera drifts slowly across several layers. Everything is baked while loading.

#### v0.10.28 – The Lord of the Infernal Keep, Reshaped

Baal has been recomputed as a solid form in all three guises, like Hrimgar and Malakar before him. Damage, timings and the course of the phases are unchanged.

- **Form** (`baal`, `baHaupt` in `tools/sprite-generator.js`): a bull god with ringed horns, golden crown, nose ring and tusks, clad in black iron and gold, the broken shackles still on his arms. His heart hangs in chains in the sky, so on the throne and as a warrior an empty hole gapes behind his ribs.
- **Throne** (`baThron`): basalt with gold edges, skulls and horns, with Baal's sigil glowing in a wreath of rays. Once it breaks, two shards with glowing fracture edges remain.
- **Warrior:** twelve frames instead of eight, with four steps, two different slashes and a pose of its own after the blow. The black sword has a molten edge.
- **True form** (`baKoloss`, `baArm`): carries the heart in its own chest, beating behind the ribs. When it slumps, the ribs spread and the heart lies open. The head is now on screen, and the arms are drawn sprites that follow the fist. Its orbs come from the sigils on the pauldrons.
- **Hit zones** (`BAAL.box` in `js/bosses.js`): one per pose for the warrior, measured on the new sheet and wider than before (108 to 130 instead of 92 units). The heart (72 instead of 60) and the planted fist (104 instead of 88) are slightly larger as well.
- **Crest** on the health bar: his crowned head.

#### v0.10.27 – The Heart in Chains

The entire backdrop of the Infernal Keep has been repainted. Enemies, Baal, damage, timings and the effect of the lava fissure are unchanged.

- **Heart** (`HEART`, `heartDist`, `hellFarFx` in `js/backdrops.js`): before the black sun hangs a colossal heart in iron bands with a padlock, computed as a solid form. It beats about every 1.3 seconds, on Nightmare exactly in time with the heartbeat. With every beat the coronary vessels flare, the pulse runs up the arteries into the dark, and rings spread across the lake. In Baal's third phase and after his fall the chains hang empty.
- **Giants and fortress** (`giantDist`, `hellFar`): two horned stone giants stand in the lake of blood and hold the chains taut, with gothic towers rising at the sides.
- **Shore** (`hellMid`, `hellMidFx`): demon faces spew blood, the damned haul chains, and cages hang from gibbets. Piers frame the ends of the arena.
- **Floor** (`hellGround`, `hellWet`): a basalt crust with veins of lava and pools of blood that mirror the figures.
- **Fire bowls, lava fissure and foreground:** tripods with skulls (`hellLight`), a torn-up crust with a blaze as wide as its damage zone (`hellFissure`), chains and hooks in the foreground.
- **Atmosphere** (`hell` in `js/biomes.js`): cooler, thinner haze so that red enemies stand out. The story pictures and endings show the new backdrop too.

#### v0.10.26 – The Lord of the Star-Sundered Spire, Reshaped

Malakar has been recomputed as a solid form, like Hrimgar before him. Damage, timings, orbs and rallies are unchanged.

- **Form** (`malakar` in `tools/sprite-generator.js`): an emaciated warlock with cowl, circlet and a long, parted beard before a brass halo of rays. His chest is broken open, and between the splayed ribs burns a swallowed star shaped like the pupil in the sky; its light seeps through cracks in his neck and face. Beneath the robe there is no body left, only night sky. The staff is a single piece and holds a crystal shard between two claws. In phase 2 robe and light turn a deep magenta.
- **Poses:** four frames instead of two while hovering, new frames for casting, returning the orb, starfall and reeling. The crystal flares as he winds up, on the false images as well (`mkLicht` in `js/bossart.js`).
- **Death:** the empty robe sinks to the ground, the false images blow away, and the star rises from his chest to the eye (`mkStern`).
- **Hit zones** (`MALA.box` in `js/bosses.js`): one per pose, measured on the new sheet. They are wider than before (about 144 instead of 110 units), on the false images too.
- **Crest** on the health bar: his head before the halo.

#### v0.10.25 – The Eye of the Void

The entire backdrop of the Star-Sundered Spire has been repainted. Enemies, damage, timings and the effect of the rune mirror are unchanged.

- **Eye** (`VOID_EYE`, `bakeEye`, `spireSkyFx` in `js/backdrops.js`): the sky has shattered like glass, and a colossal eye peers through the hole. It has a black eyeball, a glowing iris and a star-shaped pupil that widens and narrows; it follows the barbarian sluggishly and blinks about every ten seconds. Under a blood moon the iris turns red. Shards and stardust plunge into it.
- **Tower of the seers** (`SPIRE`, `spireFar`, `spireFarFx`): only the stump of the main tower and its side turret still stand. Above them two whole slices of the tower float away, the upper one bearing the observatory dome; you look up into their open floors. Stones and beams are drawn after them. On the right a great brass telescope points at the eye, above a sea of clouds.
- **Terrace** (`spireMid`, `spireMidFx`): petrified seers with glimmering eyes and an armillary sphere with turning rings, both muted so that the fighters stand out. Walls of books, candles and broken pillars frame the ends of the arena, and a few pages flutter upwards.
- **Ground** (`spireGround`, `spireWet`): polished stone inlaid with brass star charts, mirroring the fighters; the void shimmers through the cracks.
- **Crystal lamp** (`spireLightPic`, `spireLight`): a brass stand with three claws and a shard floating above; some with a serpent, some with books at the foot.
- **Rune mirror** (`runeMirror`): a stone frame with runes, seen at an angle. The bright glass shows to which side it throws projectiles back, and after the first slash it is cracked. Width and height of its effect as before.
- **Foreground** (`spireFront`): cogwheel, books, crystals, skulls and a column drum, all below the feet.
- **Boss fight:** the distance steps back (`bossVeil`), and the armillary sphere and pages grow fainter so that Malakar’s white orbs stay readable.

#### v0.10.24 – The Lord of the Frostfang Pass, Reshaped

Hrimgar has been redesigned. Damage, timings, reaches and the rules around the ice armour are unchanged.

- **Form:** computed as a solid shape like Draugmar (`tools/sprite-generator.js`). A hunched frost giant in shaggy furs, with frostbitten skin, woad runes, tusks, a beard of rime, bronze arm rings and an iron crown. In phase 2 runes, eyes and ice glow brighter.
- **Glacier armour:** cuirass, pauldrons, bracers, greaves, jagged ridge and crown of ice are a separate piece of ice, with the body showing through. Without the armour he has images of his own (`nwalk0` …) instead of recoloured ones.
- **Shattering and regrowing:** a whirl sends plates and shards flying (`hrimgareis`). Shortly before the time runs out, the ice visibly grows back from the feet up.
- **Glacier club:** a tree trunk with iron bands and a block of ice, holding a frozen warrior in a horned helmet.
- **Hit zone:** one zone per stance (`HRIM.box`), measured on the new sheet; before, a fixed box stood in front of the body. The warning sign sits above the crown.
- **Health bar:** it now bears his head with the crown of ice.

#### v0.10.23 – The Bridge of the Frozen

The entire backdrop of the Frostfang Pass has been repainted. Hrimgar follows in v0.10.24. Enemies, damage, timings and the effect of the ice sheet are unchanged.

- **Suspension bridge** (`SPAN`, `passFar` in `js/backdrops.js`): it spans the whole abyss, with icicles on cables, hangers and beams. On the left two posts with dragon heads hold it, and one hanger has snapped.
- **The frozen** (`frozen`, `rime`): refugees with bundles, old folk leaning on sticks, mothers with children, a horse before its cart. Two dangle below the beams, others reach out at the gate. Every figure is lit and covered in rime; cold light still glows in three lanterns.
- **Tower of the jarls:** ashlar walls with an iced-over portcullis, lit windows and a waving wolf banner, a frozen waterfall below.
- **Sky** (`passSky`, `passSkyFx`): northern lights in two moving curtains, and a moon with an ice halo and two moon dogs in place of the pale sun.
- **Middle ground** (`passMid`, `passMidFx`): snowdrifts, snow-laden firs as a frame, skull pikes and a second group of the frozen with cart and horse. Snow sweeps across the drifts.
- **Ground** (`passGround`, `passWet`): drifted snow with tracks, shields, blades and bundles. Between them lies bare ice that mirrors the fighters; beneath it pale faces and hands press upwards.
- **Fire basket** (`passLightPic`, `passLight`): an iron-bound, iced-over post with an iron basket, some with a stag skull, some with a round shield. The flame is blown sideways in gusts.
- **Ice sheet** (`iceSheet`): clear, cracked ice in a hollow of snow, with a glint wandering across it. Same width as before.
- **Foreground** (`passFront`): snowdrifts with a rune stone, an iced-over cart wheel, a hand, helmets and fir tops.
- **Boss fight:** the distance steps back (`bossVeil`) so that Hrimgar stands out from bridge and ice.

#### v0.10.22 – The Lord of the Battlefield, Reshaped

Ulgroth has been redesigned. Damage, timings, reaches and the rules around carcasses and pyres are unchanged.

- **Form** (new file `js/ulgroth.js`): a depth buffer (`sculpt`) assembles the mountain from individual bodies and lights it, with cast shadows and dark crevices. Northmen, legionaries of the Bull and the plundered dead have heads, helmets, arms and legs. The head bears the tusks of a war beast, with a crown of lances behind it.
- **Maw and eyes:** the maw opens in four stages, with two rows of teeth around the embers. The eyes slant beneath iron brows, and the small ones blink. Arms reach out of the body.
- **Arms and fist:** made of clumps of bodies, every finger one of the fallen. At rest the claws lean on the horizon, and as it enters, it hauls itself up by them. The fist has shields for knuckles.
- **Phase 2:** embers glow in the crevices between the bodies. Every burned carcass leaves a charred crater.
- **Pyres:** a stack of logs with a skull on a stake, charred and full of embers when burning. The burning pyre is now a true light source, and the darkened picture edge leaves it clear; before, the target of the fight got lost there.
- **Ground plane:** dark mud to match the new field, with a rampart of the dead on the horizon.
- **Health bar:** its horned head serves as the crest.

#### v0.10.21 – The Battle Never Ends

The entire backdrop of the Field of the Fallen has been repainted. Enemies, Ulgroth, damage, timings and the effect of the catapult are unchanged.

- **War beast** (`bruteDist`, `brute` in `js/backdrops.js`): computed as a solid form, sunk to its front knees, with banded armour, spikes, a trunk and one broken tusk. The near flank is torn open to the ribs, and spears and arrows stick in the body. From the middle of the arena its head stands before the sun.
- **Siege tower** (`siegeTower`): a tower of planks on its back, shattered at the top and in flames, with shields, flying sparks and drifting smoke (`warSmoke`). Three more towers burn on the horizon before the besieged city.
- **Ghost armies** (`ghostClash`, `GHOST_ART`): on the ridge the dead of both armies hack at each other, fall, dissolve and rise again. Spearmen, riders and standards keep moving up from either side. They fade during the boss fight.
- **Sky** (`fieldSky`): an enormous sun behind torn banks of smoke instead of the uniformly rust-red sky.
- **Middle ground** (`fieldMid`, `fieldMidFx`): mounds of bodies, shields and helmets, the impaled, a ram, a war drum and a dead horse. The banners of the Bull Legion and the northern host sway in the wind, and crows take off and settle again. In the highest mound stands the battle axe of the last one living. A siege tower and a scaling ladder frame the arena.
- **Ground** (`fieldGround`, `fieldWet`): trampled mud with cart ruts, hoofprints, shields and blades. Blood stands in the hollows and reflects.
- **Fire basket** (`warFirePic`, `fieldLight`): three lances lashed into a trestle, with an iron basket and a pennant.
- **Abandoned catapult** (`siegeEngine`): frame, disc wheels and throwing arm have been redrawn at the same size.
- **Foreground** (`fieldFront`): banks of mud with a cart wheel, a tower shield, a fist on a sword hilt, helmets on skulls and lances.

#### v0.10.20 – The Lord of the Wreckshore, Reshaped

Draugmar has been redesigned. Damage, timings, reaches and the rules around anchor, chain and lightning are unchanged.

- **Form** (`draugmar` in `tools/sprite-generator.js`): computed as a solid form like Azhul. Five kraken arms with suckers carry a bloated body in a torn captain’s coat. Ribs of a ship with remnants of planking break from his back, and a lantern hangs from the highest. Ghost light glows in the torn belly. Add a beard of kelp and feelers and a tricorn with a skull.
- **Stances:** the rear arm is a kraken arm and winds up differently for every blow of the combo; the overhead strike arcs across the hat. On the snagged chain he braces himself backwards. His arms writhe even when he stands still.
- **Anchor and chain** (`draugmaranchor`): the anchor flies flukes first, and the chain is made of single links that start in his fist. Streaks in the air show how high the swing reaches.
- **At head height:** the flying anchor and the high lash are now drawn where they hit. Before, they visibly passed above the barbarian.
- **Hit zones:** measured again on the new picture, with a height and lean of their own for each stance (`DRAUG.pose`, `DRAUG.lean`). The kraken arms on the ground have a flat zone of their own (`DRAUG.legs`) and can be hit.
- **Phase 2:** lantern, eyes, belly and veins blaze.
- **Wreckage** (`wreckEdge` in `js/backdrops.js`): a piece of hull with ribs stands at either edge, and from its port juts the cannon that fires for him.
- **Health bar:** his head with the tricorn serves as the crest.

#### v0.10.19 – The False Beacon

The entire backdrop of the Wreckshore has been repainted. Enemies, Draugmar, damage, timings and the effect of the tide pools are unchanged.

- **Wreck** (`wreckDist`, `wreckForm` in `js/backdrops.js`): two halves of a ship, computed as solid forms, with torn planking, ribs, decks, railings and gunports. From the middle of the arena the moon stands right in the breach. Above them rise masts with ragged sails, shrouds, a crow’s nest and hanged men.
- **Lighthouse** (`shoreFar`, `lampBeam`): burns on the cliff above the wreckers’ house, its beam sweeping across the sea. Earlier victims lie in the haze on the horizon.
- **Sea and sky** (`shoreFarFx`, `shoreSky`, `shoreSkyFx`): moon glitter, whitecaps, breakers on the reef and ghost light pulsing in the gunports. Forked lightning now strikes behind the wreck instead of in front of it.
- **Beach** (`shoreMid`, `shoreMidFx`): a praying figurehead (`figurehead`) and the skull of the sea monster (`mauler`) as solid forms, along with arching ribs, a dragnet with the drowned, an anchor, barrels, a chest, the wreckers’ lanterns and gulls. Ships’ ribs frame the arena, and waves run up the shingle and draw back.
- **Ground** (`shoreGround`, `shoreWet`): round black shingle with tongues of sand, kelp and shells. Sea water stands in the hollows and reflects.
- **Signal fires** (`beaconPic`, `shoreLight`): an iron basket on the stump of a mast, hung with a net and floats or a ship’s bell.
- **Tide pools** (`tidePool`): a rock basin with a starfish and a sea urchin, where the rain draws rings.
- **Foreground** (`shoreFront`): low wet rocks with a ship’s wheel, a cannon barrel, skulls in the kelp, bollards and a dinghy. The full-height masts are gone.

#### v0.10.18 – The Lord of Blightholm, Reshaped

The Rat King has been redesigned. Damage, timings, the reach of his bite and the rules around cloak, carpet and call are unchanged.

- **Form** (`ratKing` in `tools/sprite-generator.js`): computed as a solid form like Azhul. Every rat is a body of its own with fur, ears, eyes and tail. All of them strain away from the knot at the belly, where their tails run together and the plague glows. The head wears a leather cowl, a plague mask with a brass-rimmed lens and a crown of bone; in the bite the beak gapes open and shows its teeth. The arms made of rat bodies end in claws of bone.
- **Three sizes:** when a piece of the cloak is missing, there are fewer rats rather than smaller ones.
- **Motion:** four walking frames instead of two; the mound swarms even when he stands still.
- **Phase 2:** the knot, the lens and the cracks in the mask blaze.
- **Rat carpet and rat tide** (`ratkingrat`): new running frames with legs. The rows of the carpet now lie properly one behind the other.
- **Hit zones:** measured again on the new picture. The bite, both wind-ups and the recoil have their own values (`RATKING.pose`, `RATKING.lean`), and the glow of lens and knot follows every stance.
- **Health bar:** his crowned head serves as the crest.

#### v0.10.17 – The Boarded Plague Church

The entire backdrop of Blightholm has been repainted. Enemies, the Rat King, damage, timings and the effect of the pyres are unchanged.

- **Plague church** (`kirkDist`, `kirk` in `js/backdrops.js`): computed as a solid form and seen at an angle from the front, with a crumbling stepped gable, a torn roof and a tower with a crooked spire. Planks are nailed across the gate every which way, with a red plague cross daubed over them.
- **Life inside the church** (`blightFarFx`): light flickers behind the rose window, the lancets and the gaps in the gate. Now and then someone walks past it, and fingers grope through the cracks. Rats run down the walls and away across the church hill.
- **Sky and smoke** (`blightSky`, `plume`): a large, blotched moon behind a pall of smoke. Billows rise from the plague fires in the village and from the church roof instead of standing as rigid columns.
- **Timbered houses** (`plagueHouse`, `drawHouse`, `hazeHouse`): two storeys with beams, braces, flaking plaster and shingled roofs, windows and doors nailed shut, light burning in some. In the distance the same houses stand in staggered rows in the haze.
- **Church square** (`blightMid`, `blightMidFx`): the dead in bound shrouds, the laden corpse cart with its swarm of flies, a well, coffins, a gallows with two hanged men and a plague warden made of coat, hat and beaked mask. Rats scurry along the ground.
- **Ground** (`blightGround`, `blightWet`): cobblestones under mud with two cart ruts. Foul water stands in the hollows and reflects.
- **Plague fires** (`pestLampPic`): an iron basket on a post, hung with a beaked mask and a bundle of herbs or a censer.
- **Pyres of the arena** (`pestPyre`): stacked logs, two shrouded dead at the stake, flames and sparks.
- **Foreground** (`blightFront`): rubble and straw with rats, a toppled barrel, the mask of a dead plague doctor, a broken wheel and nailed boards.
- **Boss fight:** the distance darkens (`bossVeil`) while the Rat King lives.

#### v0.10.16 – The Lord of the Crowgraves

Azhul has been redesigned. Damage, timings, reach and the rules around coffins and soul are unchanged.

- **Form** (`azhul` in `tools/sprite-generator.js`): computed as a solid form like Vharog. The body is borrowed dead flesh, the chest gapes open and the soul burns between the ribs. Added to that are a bearded skull inside the hood of a wine-red burial shroud, a tall crown of tarnished gold, broken shackles, bloodied claws and a raven on the pauldron. When the soul is locked out, the light in his chest dies.
- **Phase 2:** soul, eyes and veins blaze, and the raven turns green.
- **Soul** (`azSeele`): the same skull made of light with trailing wisps; lying down it shows ribs and an arm.
- **Stone coffins** (`cryptDist`, `cryptLidDist` in `js/backdrops.js`): chests with niches holding a crowned skull between mourners. The king's likeness lies on every lid. When open, the lid leans beside the chest and soul light rises; kicked shut, it rests on top.
- **Health bar:** his crowned head serves as the crest instead of the whole tiny figure.
- **Hit zones:** measured on the new sprite, the body shifts by at most 16 units depending on the pose. While he catches his breath after an attack, the zone now matches the frame on screen.

#### v0.10.15 – The Broken Belfry

The entire backdrop of the Crowgraves has been repainted. Enemies, Azhul, damage, timings and the effect of the death bells are unchanged.

- **Belfry** (`belfryDist`, `belfry` in `js/backdrops.js`): computed as a solid form and seen corner-on. The front corner of the bell chamber has broken away right up into the roof, and a crack runs down to the gate. Blocks and the tip of the spire lie at its foot, and the ringer hangs from his own rope.
- **Bell** (`bellDist`, `bakeBell`): bronze with verdigris and an inscription, soul light breaking through the crack. It swings through 15 baked positions behind the broken edge. With every toll faint sparks drift outward.
- **Crows** (`crowFly`, `crowSit`): a flock circles the tower. Others perch on walls, graves and angels, look around and burst into flight at the toll.
- **City of tombs** (`tomb`, `graveyardFar`): staggered rows of mausoleums, obelisks, crosses and headstones with red grave lights instead of the round hills, and a large crescent moon behind them.
- **Middle layer** (`graveyardMid`, `graveyardMidFx`): weeping angels (`angel`), broken mausoleums with a figure at the threshold, open graves with groping hands, iron fence, candles and dead trees. Everything stays low in the centre so the tower stands clear.
- **Ground** (`graveyardGround`, `graveWet`): frozen earth with sunken grave slabs bearing crosses, skulls and weathered script. Rainwater stands in the hollows and reflects.
- **Lanterns of the dead** (`lanternDist`, `graveLampPic`): stone pillars with a lamp house instead of the wooden posts, a soul flame burning inside.
- **Death bells of the arena** (`tollBell`): a bell frame with a shingled roof, holding the same bronze as the tower. After the first toll a glowing crack gapes, the second shatters the bell as before. A crow keeps watch on the ridge until the bell tolls.
- **Foreground** (`graveyardFront`): mounds of earth with headstones, an open coffin, a crow on a cross, an angel's wing and iron fence.
- **Boss fight:** the distance darkens (`bossVeil`) while Azhul lives.

#### v0.10.14 – The Lord of the Black Deeps

Vharog the Withered has been redrawn. Damage, timing and the course of the fight are unchanged.

- **Form** (`vharog` in `tools/sprite-generator.js`): computed as a solid shape like the Brood Queen. Pallid skin stretches over ribs, sinew and knotted joints, and the spine lies bare. He has ringed horns, one of them snapped off, stringy hair, long claws, and broken shackles with ends of chain at wrist and ankle.
- **Bone shield:** bound from thigh bones, ribs, four skulls and tusks. When he charges, Vharog ducks right behind it.
- **Phase 2:** his veins, his eyes and the horned skull in the shield glow.
- **Crest:** the health bar shows his horned head instead of the whole figure, which could hardly be made out.
- **Hit zones** measured on the new image (`VHAROG.box`): standing, the shield reaches 88 units forward instead of 96, and 114 instead of 122 in the charge. Stunned, Vharog is 124 units tall instead of 132. The reach of the claw strike and the hammer blow is unchanged.

#### v0.10.13 – The Fighting Pit

The backdrop of the Black Deeps has been repainted. Enemies, Vharog, damage and timing are unchanged.
- **Treadwheel** (`bakeWheel`, `caveFarFx` in `js/backdrops.js`): a giant wheel of two rims with treads and spikes, hung in a crooked frame. It turns slowly: one spoke’s distance is baked in 15 frames and then repeats. From it hang cages with captives and bones as well as hanged men; they stay plumb and sway.
- **Fighting pit** (`caveFar`): tiers of stone around a glowing shaft. The horde stands on them and throws up weapons and torches to the beat of the drums. Chains run from the wheel into the depths, sparks rise.
- **Rock painter** (`crag`): fractured faces in two sizes with clefts between them, lit by crystals and fire.
- **Cavern:** crystals in the roof give cold light, along with stalactites, walkways, ladders and tunnel mouths (`toothGate`) in which sharpened stakes stand like teeth.
- **Edge of the pit** (`caveMid`, `caveMidFx`): a hoist tower with a cage and a banner, two war drums with trembling skins, ore carts on the rails, a palisade, skull stakes and crystals. Everything stays low in the middle so that the wheel and the pit stand clear.
- **Ground** (`caveGround`, `caveWet`): broken slabs of stone, plank walkways, old blood, chains with shackles and grates with hands reaching through; seepage stands in the hollows and reflects the scene (WebGL level “Full”).
- **Pitch fires** (`caveLightPic`, `caveLight`): iron baskets on rough-hewn posts, hung with skulls and bones on chains.
- **Powder kegs** (`bakeKegs`): bulging barrels with iron hoops and a red flame brand. When one rolls, its lid turns with it. Size and effect are unchanged.
- **Foreground** (`caveFront`): spoil heaps with a pickaxe and shovel, crystals, a cart wheel, an orc skull and stakes, all below the fighters’ feet.
- **Clear view:** the black props running the full height of the screen, which hid enemies and kegs, are gone.
- **Boss fight:** the distance recedes into the dark (`bossVeil`).

#### v0.10.12 – The Lady of the Deadmire

The Mire Hydra has been redrawn. The damage, timing, reach and sequence of her attacks are unchanged.
- **Heads** (`hydrahead`, 21 frames): spatially computed moray skulls with needle teeth, barbels, weeds and a frill that flares before the bite. The great head wears a crown of bone, a circlet of temple gold and the bloodcallers’ crescent moon. Its throat sac swells before the poison breath, and the gush then visibly bursts from its jaws.
- **Necks** (`hydraneck`): rings in six sizes and 17 directions, strung along a curve of fixed length. At rest the neck stands in an S, for the bite it lashes over the body in an arc, and when turning it swings around.
- **Body** (`hydrabody`): a hump with a spined sail. Lodged in the flesh are the drowned dead: skulls, faces beneath the skin, ribs and grasping hands. On her entrance it heaves itself out of the mire.
- **Stumps** (`hydrastump`): a severed neck stays behind, bleeding. In phase 2 it swells into a bud during the last seconds before the head grows back.
- **Phase 2:** red eyes and sails, venom in the cracks between the scales. The middle lesser head now rests behind the great head’s back instead of being hidden by it.
- **Death throes:** the heads topple into the mire one after another, then the body sinks.
- **Hit zones** (`HYDRA.skull` in `js/bosses.js`): measured on the new skull and therefore larger, 106 instead of 76 units wide for the lesser heads, 146 instead of 110 for the great head. The frill does not count.
- **Crest and portrait:** the health bar shows the eye of the crowned head, the portrait all three heads.

#### v0.10.11 – The Drowned City

The Deadmire has been repainted. Enemies, the Mire Hydra, damage and timing are unchanged.
- **Drowned city** (`swampFar` in `js/backdrops.js`): the city of the bloodcallers sinks into the black lake, every tower leaning a different way. At its heart stands a tilted moon temple with a colonnade and a gallery. When the camera is at the centre of the arena, the moon rests exactly in its shattered dome. The city is mirrored in the lake.
- **Rotunda painter** (`rotunda`): temple, towers, domes and columns are built as round bodies with depth, with curving cornices, arched windows, trails of weed and broken edges you can see into and through.
- **Life in the lake** (`swampFarFx`): ghost light glows behind the windows and deep under water, the moon’s path trembles, grave-lights drift past, and every 34 seconds a great back breaks the surface.
- **Shore** (`swampMid`): two bloodcallers of stone with bowls of fire (the left one has lost its head), the columns of a grand gate, sunken roofs, dead willows with swaying beards of moss, a dead ferryman in his boat, shrouded corpses, reeds and the hands of the drowned.
- **Ground** (`swampGround`, `swampWet`): the old paving of the shore road, half sunk in mud, with water and water lilies in between that reflects the scene (WebGL level “Full”).
- **Will-o’-the-wisps** (`swampLightDirect`): skulls wreathed in ghost fire instead of glowing orbs.
- **Quicksand** (`mirePit`): a turning whirl of mud with a skull, ribs and a hand at its rim. Width and effect are unchanged.
- **Foreground** (`swampFront`): mounds of mud with reeds, a sunken statue, an urn, a skeletal hand and a column drum, all below the fighters’ feet.
- **Light:** less haze over the distance, slightly weaker will-o’-the-wisps (`haze`, `fog`, `lightK` in `js/biomes.js`). In the boss fight the city recedes into the dark (`bossVeil`).

#### v0.10.10 – The Hanging Tree

The Blackwood and the Brood Queen have been repainted. Damage, timing and attack order are unchanged; the queen's hit zone was measured on her new form and is slightly larger.
- **Hanging tree** (`forestFar` in `js/backdrops.js`): a vast dead tree in a clearing, with twisted strands, clawing roots and a hollow like a screaming face whose eyes smoulder now and then. When the camera is at the centre of the arena, the long gallows bough hangs right in front of the moon. Skulls and candles lie among the roots.
- **What hangs from it** (`hangPic`, `forestFarFx`): hanged men, cages and cocooned bodies sway in the wind, ravens circle the crown.
- **Timber painter** (`timber`): trunks, boughs, roots and hanging bodies are built from tubes with depth, bark, a moonlit rim, cast shadows and firelight.
- **Clearing** (`forestMid`): mighty trunks now stand only at the sides and hide neither the moon nor the trunk of the tree. Between them are a fallen trunk, a stump with an axe, the hunters’ spears and skull stakes, webs, and eyes in the undergrowth. Behind them stand three layers of firs in the haze.
- **Ground** (`forestGround`, `forestWet`): earth, cushions of moss, drifts of leaves, roots and mushrooms; water stands in the hollows and reflects the scene (WebGL level “Full”).
- **Lanterns** (`forestLightPic`, `forestLight`): iron lanterns on gnarled posts with a rope and a skull or rune.
- **Thornbushes** (`thornHedge`): thick, tangled canes with long thorns, blood roses and berries in two versions. Width and effect are unchanged.
- **Foreground** (`forestFront`): mossy mounds with root arches, stag skulls, mushrooms, a bear trap and ferns, all below the fighters’ feet. The black full-height trunks that hid much of the view are gone.
- **Brood Queen** (`queen` in `tools/sprite-generator.js`): computed as a spatial form like Ignareth and the Blood Idol. A hairy abdomen with bone spines and a red skull as brood mark, a crown of bone, eight eyes, venomous fangs and jointed legs. 18 frames instead of 9; new are spitting, the wind-up to the stab, the web volley, egg laying and the fall, plus a smoother walk. In phase two the brood mark, eyes and joints glow.
- **Web roof** (`bakeQueenRoof` in `js/bossart.js`): orb webs, cocoons and bones above the whole arena instead of the nine arcs. It lowers as she enters and fades with her death.
- **Hit zone** (`QUEEN` in `js/bosses.js`): covers body and head, not the legs, 242 × 110 instead of 195 × 92 units, 14 taller while she hangs. Venom and webs come from her fangs, eggs drop from her abdomen, the exclamation mark sits above her eyes.
- **Health bar:** her crest shows only head and crown (`crest`).
- **Boss fight:** the distance recedes into the dark (`bossVeil`) so that the queen stands out.

#### v0.10.9 – The Shattered Cathedral

The Blood Ruins and the Blood Idol have been repainted. Damage, timing, hit zones and attack pattern are unchanged.
- **Cathedral** (`cathStone` in `js/backdrops.js`): an ashlar facade with a bell tower, a gallery of kings and a stepped portal. The blood moon hangs behind the broken rose window and lines up with it exactly when the camera is at the centre of the arena. Blood runs from the rose and glistens on the steps, embers pulse in the portal. Behind it stand the window walls of the collapsed nave.
- **Head of the colossus** (`fallenDist`): horned and bearded, computed as a solid shape like the titan and the great wyrm; it weeps blood. During the boss fight it sinks into the haze (`bossVeil`).
- **Side aisle** (`bakeRuins`, `ruinsMidFx`): clustered piers with remnants of vaulting, walls with pointed windows, kneeling mourners of stone, column drums, skull spears and a dead tree. Blood banners stir, cages sway, candles flicker.
- **Ground** (`bakeGround`, `ruinsWet`): the flagstones of the nave, wider towards the viewer; blood stands in joints and pools and reflects the scene (WebGL level “Full”).
- **Foreground and torches:** choir screen, capital, idol’s head, swords and tracery in the rubble instead of black full-height columns that hid much of the view. Fire baskets on stumps of piers.
- **Blood Idol** (`idol`, `idolarm`): computed as a solid shape in `tools/sprite-generator.js`, akin to the fallen head: horns, a beard in rows of curls, tusks before a glowing throat, bands of bronze, the seal set in a ring on his chest, skulls and blood runes on the plinth. In phase 2 one horn breaks and glowing cracks spread across the stone.

#### v0.10.8 – Kings in the Gold

The remaining parts of the Wyrm’s Hoard have been repainted to match the great skull and Ignareth. Gameplay is unchanged.
- **Foreground** (`lairFront` in `js/backdrops.js`): dark heaps of gold with a smouldering crest instead of identical humps, with swords and a shield, stalagmites, a crowned skull, an open chest and ribs taking turns between them. Everything stays below the fighters’ feet.
- **Fire bowls** (`lairLight`): a stone column with a golden wyrm coiled around it, claws holding a bowl full of coins, and a fire of several tongues within.
- **Ground** (`lairGround`): the flagstones of a sunken hall with joints and cracks, covered by drifts of gold, coins and gems.
- **Between the mountains of gold** (`hoardDead`, `hoardHide`): burnt kings and knights in three poses, and shed dragon hide with overlapping scales and dorsal spines.
- **Boulders** (`igRock` in `js/bossart.js`): angular stone with veins of gold, baked in advance in 24 rotations and four stages of heat; the light stays at the upper right as they roll. Bright cracks make glowing boulders easier to tell from cold ones.
- **Dragon egg:** a scaled shell in a nest of coins; before hatching it cracks in two stages and finally glows from within.
- **Boss fight:** the great skull recedes into the dark and keeps its eye shut while Ignareth lives (`bossVeil`); afterwards the hall brightens again.

#### v0.10.7 – Crowned in Horn and Ember

Ignareth has been redrawn and now matches the backdrop of the Wyrm’s Hoard. Damage, timing and attack pattern are unchanged.
- **All sprites:** head, neck, forepaw and cave are computed in `tools/sprite-generator.js` as solid shapes with light, shadow and the glow of the gold, then dithered to the pixel palette. Until now only the head was a sprite and the rest flat shapes drawn in code (kept as a fallback in case a sheet is missing).
- **Head** (`ignarethhead`, 13 frames instead of 5): overlapping rows of scales, sweeping horns, a cheek frill, slit eyes beneath a heavy brow, individual teeth, and a king’s crown stuck on one horn. She blinks, snarls, and roars at her entrance and at the phase change; when dazed, her tongue lolls out.
- **Neck** (`ignarethneck`): rings in five sizes and 13 directions, overlapping along a curve of fixed length. It rears up when she draws her head back and stretches out when she bites.
- **Forepaw** (`ignarethpaw`): rises in eight steps, with claws, elbow spines and a gold band. She lifts her head while winding up, so the raised paw is easy to see.
- **Cave and hoard** (`ignarethden`): craggy rock with veins of gold and claw marks, a coil of her body in the dark, and in front of it coins, a chest, a goblet and a crowned skull.
- **Embers:** as she draws breath they climb through her neck into her maw, the rolling flame starts with a jet of fire from her throat, and smoke trails from her nostrils. In phase 2 the cracks between her scales glow.
- **Hit zones:** measured against every pose; the paw’s zone now follows the image and rises with it. Her head sits slightly higher while breathing fire and while dazed, so the lower jaw no longer sinks into the ground.

#### v0.10.6 – What the Sand Gives Up

The remaining layers of the Bone Wastes have been repainted, and the Dune Maw has a new shape; the fight itself plays as before.
- **Dune Maw** (`dunemaw` in `tools/sprite-generator.js`): the worm is computed as a solid shape with light and shadow, then dithered to the pixel palette. Overlapping plates of horn with dark flesh in the joints, dorsal spines, hooked bristles on the belly, and the legion’s spears lodged in its body. The head closes into a beak of five jaw flaps; open, they unfold like a blossom, with two rings of teeth grinding in front of the glowing throat. In phase 2 the joints smoulder. 11 frames instead of 6, a bank of churned sand hides where the body enters the ground, and sand trickles from the plates.
- **Hit zones:** maw and bent body have been measured against the new sprite (`parts` in `js/bosses.js`); damage, timing and reach of its attacks are unchanged.
- **Foreground** (`desertFront` in `js/backdrops.js`): near-black dunes with a smouldering edge instead of identical humps, with arching ribs, spears and a shield, an ox skull and the tip of an obelisk taking turns between them. Everything stays below the fighters’ feet.
- **Temple ruin** (`sunTemple`): a columned hall with fluting, entablature and pediment, one column shattered, its rubble in front. The light falls in from the sun.
- **Ground:** wind ripples that widen towards the viewer, plus potsherds, bones and half-buried skulls.
- **Sky:** the six painted, barely visible vultures are gone; only the three moving ones still circle.

#### v0.10.5 – Reaching for the Moon

The far and middle distance of the Bone Wastes have been repainted; gameplay is unchanged.
- **Titan** (`TITAN` in `js/backdrops.js`): the flat outline has given way to a sculpted giant lying on his back in the sand. The horned skull is tilted towards the sun, its far horn snapped off; behind it arches the rib cage with a near and a far row of ribs, some of them broken. On the left the skeletal hand rises from the dune and reaches for the red disc that, so the legend goes, he was sent to put out.
- **Signs of life:** sand trickles from the eye socket, and three vultures circle between hand and skull.
- **Dunes:** the distant dunes are dithered, brighter towards the sun and drifted up against the bones.
- **Middle distance** (`desertMid`): dunes with a lit and a shaded flank instead of kinked lines, leaning obelisks with a column of glyphs, a half-buried sun disc, spears and shields of the fallen legion, skeletons of pack animals, four different execution posts. Scraps of cloth flutter and sand creeps over the dunes (`desertMidFx`). The colours are muted so that sun legionnaires and bone colossi stand out clearly; the tall obelisks are placed so that they brush past hand and skull only briefly, if at all.
- **Under the hood:** the ray caster of the dragon skull is now a shared tool (`relief`) for all sculpted shapes; the scenery of the Wyrm’s Hoard stays identical pixel for pixel. The titan, too, is built while loading.

#### v0.10.4 – Blade in the Forge

A loading screen prepares everything before the game begins. Gameplay is unchanged.
- **Picture** (`js/loader.js`): a blade lies in the forge; the heat creeps from hilt to tip and serves as the progress bar. The steel bears its name in real runes, ᛒᛅᛅᛚᛋ᛬ᛒᛅᚾᛁ (Younger Futhark, Old Norse *Baals bani*, “Baal’s slayer”); each flares up as the heat reaches it, the logo above glows along, and behind it Baal’s shadow opens its eyes. Below are a status line, the percentage and a word of counsel (the same lines as after death, with your own keys). Once everything is ready, the screen waits for a click or key press (“Kindle the embers”); then the blade blazes up and the studio intro follows.
- **Preloading:** scripts (requested in parallel when online), every sprite sheet, the title picture, the scenery of all thirteen realms, light glows and shaders (`Render.warmSteps` in `js/render.js`, `Gl.warm` in `js/gl.js`). Until now the next scenery was built in the middle of a fight, and the shaders on the first frame of the arena.
- **Sound:** the key press also unlocks sound, so the separate start screen is gone. A controller button is enough only if sound is already running or switched off.
- **Errors:** if a script fails to load three times, the embers die and a click or key press reloads the page. Until now the screen stayed black.
- **Under the hood:** the game scripts sit in `index.html` as `<script type="text/x-game">`, and the loader inserts them in order. Starting with a double-click (`file://`) still works.

#### v0.10.3 – The Skull in the Hoard

The scenery of the Wyrm’s Hoard has been repainted; gameplay is unchanged.
- **Elder dragon** (`wyrmSkull` in `js/backdrops.js`): the flat archway has given way to a sculpted dragon skull with horns, fangs and gaping jaws, half sunk in the gold, with spine and ribs behind it. The lances of failed heroes stick in its brow and snout. The skull is computed as a solid shape with light, shadow and cracks, then dithered to the pixel palette.
- **Signs of life:** maw and eye socket smoulder in time with a breath, and now and then an eye with a slit pupil opens in the socket (replacing the pair of eyes in the maw). Dust sinks through a shaft of light.
- **Cavern and hoard:** rock pillars, a jagged roof, dithered slopes of gold with coins, gems, chests, goblets and blades. The haze is thinner, so depth and contrast remain.
- **Under the hood:** the skull is built row by row after loading, so preparing the realm does not stutter in the middle of a fight.

#### v0.10.2 – Notice of new versions

If you leave the tab open or your browser serves old scripts from its cache, the game now tells you that a newer version is available.
- **Check** (`Updater` in `js/update.js`): at the start and then every 10 minutes at most, only in the main menu and while paused. It reads `GAME_VERSION` from `js/config.js` on the server; only a higher number counts. Offline it stays silent, and with `file://` there is no check.
- **Banner in the main menu:** a click, **U** or **X / □** on a controller loads the new version. All scripts and images in the cache are refreshed first, so old and new ones don't mix. The menu takes no input meanwhile. If loading fails, the game carries on with the old version.
- **Pause menu:** a line beside the version number, without reloading.

#### v0.10.1 – Clear Values

The descriptions of wares, blood boons, curses and hauntings now say briefly and exactly what they do, and the shop shows what will change before you buy. The balance stays the same.
- **Value preview** (`previewStats` in `js/status.js`, `drawPreview` in `js/render.js`): in the shop, the line below the description shows how the affected values change (e.g. “Max health 100 → 120”); in the boon choice it stands below the cards for the selected one. Improvements are gold, drawbacks red. A tainted card counts two ranks and its curse. The numbers come from a copy of the barbarian and the same formulas as the status screen. Wares and boons that change no value have no preview.
- **Texts:** effect and number first, then the condition, then the limit. Now stated: caps (roll, combo, Iron will, cooldown), radius and duration in numbers, and what has no effect on bosses. Baal's Wager names its purse in gold, hauntings give numbers instead of “more”.
- **Notes when they matter** (`note` in `BOONS` and `SHOP_ITEMS`): healing per kill names the tier's reduction; damage bonuses point out that bleeding and embers stay unchanged if you have them.
- **One word for one thing:** “energy” everywhere instead of “rage” and “fury”.
- **Fixed in the status screen:** health per kill includes the tier and Blood Toll, stamina recovery the Iron Ration, energy gain the Rage Draught, roll and block Brittle Steel, healing per wave the drought curse.

#### v0.10.0 – Fire & Shadow Update

Fire casts long shadows: the 2D world gains real light and depth. The update came in five packages and changes only the look – rules, damage and hit zones stay the same.
- **Real light** (WebGL 2, `js/gl.js`): torches, fires, lava, explosions and lightning light up backdrop and figures, 16 lights per frame at most. The three strongest cast shadows of figures, columns and bells. Plus rim light, shafts of moonlight and glow.
- **Visual effects** (new in the options): Full, Light and Classic (the picture without WebGL). If the picture stutters in a fight, the game drops one level for that session. Without WebGL 2, or after losing the graphics context, it carries on in Classic. Test parameter `?gfx=full|light|classic`.
- **Space and air:** the ground moves faster towards the front, distant layers lie in haze, quakes shake the layers by different amounts, ash and sparks fly at three depths. The title picture follows the mouse.
- **Ground:** blood, scorch marks and cracks stay for 20 seconds. Pools, tide pools and ice mirror the figures, fog drifts across the ground, and the air shimmers above lava and sand.
- **Tall foreground** in five realms (Blood Ruins, Blackwood, Black Deeps, Wreckshore, Infernal Keep): columns, trunks and masts open up around the barbarian, the boss and danger zones.
- **Out of the depth:** foes grow in their portal in five stages of size. Vharog, Azhul, the Rat King, Draugmar and Hrimgar step forward out of the backdrop; the entrance still takes 2.8 s. Portals and gates have a back and a front half of the ring.
- **Rubble and shock wave:** boss stomps, falling columns and powder kegs hurl rubble at the camera. The Earthsplitter, boss stomps and explosions send a shock wave through the backdrop (level Full only).
- **Sprites on double-click:** with `file://` the game loads packed sprites from `assets/sprites/data/` at the Full and Light levels (made with `node tools/sprite-pack.js`).

#### v0.9.7 – Blood Nobility Update: Blood Vow

Blood boons and the merchant’s wares had made Hard and Nightmare too easy. Boon choices now come less often, the outliers are cut back, the merchant asks more, and the Blood Measure keeps growing for longer.
- **Boon rhythm:** common blood boons now come only after every second wave and after the last wave before each boss (2, 4, 5, 6, 8, 10 … – 15 instead of 25 per run, `boonWave`). Rare boons after the bosses remain.
- **Blood Vow and portents** (new, `js/vows.js`, state `VOW`): waves without a boon choice usually lead straight into the next. Rarely, once per realm at most and about three times per run on average (`vowDue`, `VOW_CFG.chance`), a board shows the foes of the next wave (new types highlighted, a note on the lord that follows) and offers two of six vows or “Move on”, with no time limit. Vows: Blades (damage +40% → gold +100%), Horde (+50% foes → +75%), Iron (health +50% → +90%), Lords (+2 champions → +75%), Thirst (no healing in or after the wave except potions → +100%), Haste (speed +25%, +1 attacker → +90%); plus 1,500–2,000 points. No duel under a vow. Test parameter `?vow=1`. Shadow and Tribunal choices come before the board.
- **Extra choices:** bounty and a won wager grant a purse of gold instead of a boon choice (60 × gold factors × wave scaling, `EVENT_PURSE`). The Blood Relic is now once per visit (200, +125 per purchase); the Forbidden Relic costs 800, +400.
- **Boons cut back:** Butcher’s Frenzy +8 → +5% per combo tier, First Strike 40 → 30%, Skyfall 25 → 20%, Gold Hunger 10 → 7%, Bloodrush heals ×1.5 instead of double; Blood Aegis and Windstep no longer grow with the tier. Abyss boons: Mark of the Abyss +6% (was 10), Soul Plate −5% (was 8), Undying Blood +20 (was 25), Gold Maw +10% (was 20).
- **Wares cut back:** Hellforged Steel +12% (was 20) per rank, Blood Pact +25% (was 35), Crown of Wrath +2.5% (was 4), War Paint +15% (was 25), Stoneskin Salve −15% (was 20), Crow’s Coin +30% (was 50), Vulture Talon +10% (was 15), Bloodlust Draught 2 health (was 3), Oath of the Unbroken 900 (was 650), Bear Heart in NG+ +20 (was 30).
- **Dearer:** all wares cost 1.5 times as much, Healing Potion and Bone Die 1.25 times (`SHOP_PRICE`; relics, Curse Breaker and the loan excepted). Plus a new tier price factor `price`: Hard ×1.2, Nightmare ×1.4, Descent +0.1 per circle from IV.
- **Tiers:** gold Hard ×1.25 (was 1.5), Nightmare ×1.5 (was 2); new kill healing factor `leech` Hard ×0.75, Nightmare ×0.6. Caps of boons and wares now rise only every two tiers (Hard +0, Nightmare +1; Descent +3 at most, `CAP_GROW`).
- **Endless Descent:** from circle IV gold grows by only +0.25 per circle (was +0.5 together with score), prices +0.1, kill healing −5 percentage points per circle (never below 40%).
- **Blood Measure:** caps for waves ×2.0 health / ×1.45 damage (was 1.5 / 1.25), bosses ×2.2 (was 1.6), higher with every circle of the Descent (`endlessCap`). Strong wares count more (`gearW`). Expectation adjusted to the rarer choice (Hard 48 + 2.1 per wave, Nightmare 105 + 2.3, Descent 48 + 57 per circle + 2.2 per wave) – estimated; real legacy runs will fine-tune it.
- **Saved states:** NG+ legacy and Runestone carry a balance revision (`bal`); older ones are recalculated on load (`rebalanceKit`), so nobody keeps the old values.

#### v0.9.6 – Blood Nobility Update: The Board Before Battle

The controls overview before the first wave is now an illustrated board of three pages – and it no longer starts the run by itself.
- **Three tabs:** **Your barbarian** · **The foes** · **Survival**, turned with ←/→ (or the movement keys), the mouse wheel, LB / RB or a click on the tab. It always opens on page 1.
- **Your barbarian:** nine cards in a 3 × 3 grid with a still from the chosen barbarian’s sprite sheet in the colours he wears – Move & duck, Jump, plunge (Falling blade / Earthrift / Blood ward / Raptor dive, keys ↑ ↑ ↓), slash, Kick, Block, Dodge roll, whirl (“at full energy”) and Healing potion, each with key caps and a sub line. New short plunge lines per barbarian (`hero.<id>.smashSub`).
- **The foes:** the four roles as met in the Ruins, with their counters – Ghoul (leaper, with “!”), Cultist (shield-bearer, a kick breaks the shield), Skeleton archer (marksman, duck or block), Brood (brute, armoured, flickers red with “!!” for its red blow). Below them the **warning signs** “!” and “!!” and the **champions**: a cultist in elite colours heralds his gift with sigil, name and bar – a kick or the plunge breaks it off.
- **Survival:** stamina, energy, combo, wave healing and gold/potions, each with the matching piece of HUD (bars, combo display, coin, potions); below it **Pause & system** with every key cap (with a controller pause and key bar, the rest in the options).
- **No more autostart:** the 15-second bar is gone; the board waits for **Enter**, your whirl or a click on “Into battle”. Esc still leads back, Tab to the key bindings. From the pause menu and the options the same board opens for viewing.
- New helpers `drawSpriteUI` / `placeSprite` (stand a figure in a picture frame by its measured outline); `controls.rows` and `controls.tips` are replaced by the new `controls.*` texts.

#### v0.9.5 – Blood Nobility Update: Guise of the Barbarians

The barbarian selection now leads visibly to every barbarian’s ways of war and appearance.
- **Buttons on every card:** instead of the small “i Ways of war” link, all four cards carry two framed buttons, **Ways of war** and **Guise**, each with a key cap (I / Y or G / RB, matching the device). A click opens that barbarian’s screen without confirming the choice. The stat bars move up 4 units to make room.
- **Guise (new `GUISE` screen):** on the left the animated portrait in the colour under the cursor, with name, worn title and palette, page n / 4 with ◀ ▶. On the right the **Colours of the blood**: five large slots with a preview of the barbarian, the name and an “n / 5 earned” counter; the line below tells where the colour under the cursor came from (e.g. “earned through deeds of glory”). Below that the **Title** (shared by every barbarian): “none” and all earned titles in a grid, the worn one marked with ◆.
- **No spoilers:** colours not yet earned are dark slots with a lock and “???” – no colour, name or condition; the portrait then shows only a silhouette. Titles not yet earned appear only as a count (“??? · n more still veiled”). The old hints when picking a locked palette (`palette.locked*`) are gone.
- **Controls:** ←→↑↓ move the cursor, ENTER / slash / click wears; 1–4, mouse wheel, LB / RB and ◀ ▶ switch the barbarian; I / Y leads to the ways of war, ESC / B / G / right-click back to the selection. The ways of war gained a “G – Guise” link in the footer.
- **Barbarian selection:** the colour dots on top of the card are gone; **↑/↓** still switches quickly, but only between earned colours (no hint toast). The help line mentions ↑↓ and G.
- New fixed key `KEYS.heroGuise` (G, controller RB).

#### v0.9.4 – Blood Nobility Update

Baal’s nobility awakens: the Blood Nobility update came in nine packages – champions with active abilities, heavyweights, captains with bodyguards, the Tribunal of Shades, hauntings, the Blood Measure, tougher lords, the Mark of Victory and the completion of the deeds (now 93). From Hard on above all, Baal’s horde becomes a real threat.

The packages were committed one by one as v0.9.4 to v0.9.13 and appear here and in the chronicle together as v0.9.4 (see above).

**Champions Awaken.** First package of the Blood Nobility concept: champions now wield their affixes, on every tier.
- **Flow:** every affix gains an ability (`act` in `AFFIXES`, `js/affixes.js`) with a cooldown, range and call. `affixTick` starts it when the champion is free (state `cast`, then possibly `channel`). A kick or the Earthsplitter during the call breaks it (0.6 s reel, cooldown restarts, counter `affixBreaks`); other staggers end it without effect. Slashes do not make it reel while it calls or channels.
- **Affix tokens:** at most 1 / 2 / 3 calls and channels at once (`waves.affixTokens`); Normal is mild with cooldowns ×1.5 and calls ×1.2 (`affixCd`, `affixTele`).
- **The nine abilities:** Blood Siphon (Vampiric, now also heals on blocked chip damage), Vengefire (Vengeful, ring of fire r 110 when dropping below 50%), Pounce (Swift, perfect block → 1.5 s reel), reforming plates (Ironclad, shattered plates → 0.8 s reel), Call of the Brood (Summoner, at most three of its own; the half-health threshold now also triggers through bleeding), Ember Hurl and an ember patch while standing (Blazing), Shadowstep (Shrouded), Rallying Cry, a visible ring, 15% protection and “leaderless” (Commanding), Thorn Mantle and whirl thorns for 2 + 5% damage (Thorned).
- **Readability:** affix sigils (5 × 5 runes) instead of the name line above the health bar, a ground ring in the affix colour, the names announced on appearing, a glyph with name and progress bar during the call, a tone of its own per affix (`Sfx.affixCast`, `Sfx.affixBreak`). Hitboxes: Vengefire uses the fire imp's warning ring (radius = area of effect), the Ember Hurl patch the width of the ember trail, Pounce and Shadowstep the usual blow of the type.
- **Deed:** *Interrupter* (War Arts, silver): break 50 affix abilities.

**More Champions.** Second package of the Blood Nobility concept: more and stronger champions from Hard on, three new affixes.
- **Minimum count:** `waves.champMin` from `waves.champFrom` (Normal 1 from wave 6, replacing the marked champion; Hard 2 and Nightmare 3 from wave 3, in hell as well). Missing champions are rolled from ordinary foes after the two light leapers.
- **Strength per tier:** `champHp` / `champDmg` instead of a fixed ×1.6 / ×1.25 (Hard ×1.8 / ×1.3, Nightmare ×2.0 / ×1.35); champion chance on Hard 12%; affixes Hard 1 (50% 2), Nightmare 2 (25% 3); cooldowns on Nightmare ×0.85.
- **Descent from Circle IV:** champions 3 + ⌊k/2⌋ (at most 6), health ×2.0 + 0.1 per circle (at most ×2.6), three affixes, cooldowns ×0.85 · 0.95^k (at least ×0.6).
- **New affixes (pool of 12):** *Frostbound* (full hits chill for 2 s by 30%, Ice Nova r 120 slows by 60% for 0.8 s, no damage; new chill state `p.chill` with a HUD plate, the ward sigil protects), *Stormcharged* (Call the Storm every 8 s: a lightning strike with the `BOLT` warning ring on the barbarian's spot, one last when it dies; not on tiers with lightning), *Soulbound* (ghostly thread to the nearest ordinary foe, which takes half of every hit; a new one after 4 s).
- **Gold balance:** from Hard on, champions pay ×2.5 instead of ×4 (`champGold`); bounty targets and the Shadow Barbarian stay at ×4. Points unchanged.

**Heavyweights.** Third package of the Blood Nobility concept: from Hard on, the heavyweights (role `heavy`) become a real threat.
- **Health and damage:** on top of the tier values, `heavyHp` / `heavyDmg` = Hard ×1.35 / ×1.1, Nightmare ×1.6 / ×1.15 (Normal unchanged). Champion heavyweights multiply this with `champHp` / `champDmg`.
- **Poise per tier** (`NG_PLUS[n].poise`): Normal as before, armoured for 1.4 s after 2 staggers; Hard 2 / 1.8 s; Nightmare after a **single** stagger, 2.0 s.
- **Earthsplitter:** the stun on heavyweights × `stunCut` (Hard 0.75, Nightmare 0.6); champions additionally × 0.6 as before.
- **Wrath** (`wrath`, Hard below 35 %, Nightmare below 40 % health): red steam, a roar and a reddish glow, move speed ×1.2, wind-up ×0.85 (`WRATH`). Slashes and whirls no longer make him reel, kicks and the Earthsplitter still do. Checked in `Enemy.update`, so bleeding, embers and arena props trigger it too; never bounty targets.
- **Descent:** circles I–III take the tiers, from circle IV on as Nightmare, health +0.05 per circle (`ENDLESS.grow.heavyHp`).
- **Deed:** *Wrathbreaker* (War Arts, bronze, revealed from Hard on): fell 50 heavyweights in wrath (counter `wrathKills`).

**Captains.** Fourth package of the Blood Nobility concept: champion captain, bodyguard and the Warband event (new file `js/captains.js`).
- **Captain** (from Hard on, `NG_PLUS[n].captains`): once per realm in section wave 3 (half the time) or 4, in the ruins only in 4; never in the Shadow Barbarian's wave (if the shadow is still due, the captain comes in section wave 3 for certain), never with Duel or Warband; does not count towards the surprise budget. In the Descent from circle IV on, two per realm (section waves 2 and 4).
- **Stats:** 60% a heavyweight, otherwise a shield-bearer of the realm (in the Infernal Keep from the path); health ×4 (Hard) or ×5 (Nightmare) of an ordinary foe of his type times `heavyHp`, damage ×1.4, affixes 2 / 3 (Descent +1 per two circles, at most 4). He arrives after 50–60% of the wave through a black-red portal, with the banner "A CAPTAIN APPROACHES", his name (first name and epithet per realm) and a war horn (`Sfx.captainHorn`).
- **Look and hitboxes:** the champion sprite at scale 1.2 (`drawSpriteXf`) plus a war banner behind his shoulder. Body, strike (`Enemy.attackBox`, `reach`; for heavyweights up to the weapon tip measured on the sprite, `CAPTAIN_TIP`), overhead blow and the fixed sizes of special attacks (tail sweep, shield bash, root wave, hatch lid, drum wave) grow with `e.scale`. The dev hitbox overlay now shows foes' strikes as well.
- **Display:** a health bar of his own at the bottom, where the boss bar sits, with name and affix sigils; above his head only the sigils.
- **Bodyguard:** two shield-bearers of his realm (health ×1.3, never champions); while he lives and the barbarian is far off, they stand between the two. When he falls, they flee for 1.5 s (new state `rout`).
- **Reward:** 2,500 points × tier, gold like three champions, a healing potion (belt full: +25% health).
- **Warband** (`WAVE_EVENTS.warband`, from Hard on): the captain comes at once; while he lives, every non-champion heals 2% health per second (unless hexed or bleeding) and wears a pennant. Fewer foes (×0.7), gold ×1.5, +1,500 points. Double omen with Fog or Blood Moon; never with the Shadow Barbarian. New event field `ng` (only from this tier on, `eventAllowed`).
- **Deeds** (Omens & Horde, revealed from Hard on): *Captain Hunter* (silver, 10 captains), *Untouched by the Banner* (gold, without being hit by him), *Through the Guard* (silver, while his bodyguard stands). *Omen Reader* only counts events found on every tier – the goal stays 11.
- **Test:** `?captain=1` brings the captain into the first wave (any tier), `?event=warband` the Warband.

**Tribunal of Shades.** Package 4b of the Blood Nobility concept: the Tribunal of Shades event (`WAVE_EVENTS.tribunal`, logic in `js/shadow.js`).
- **When** (`NG_PLUS[n].tribunal`, from Hard on; in the Descent from circle II): at most once per playthrough or circle, never in the ruins. **Ash rule** (Hard, ash circles): planned at the start of each middle realm with a 30% chance (section wave 3 or 4), otherwise certain in the Hell Keep; it replaces any other event of its wave (`tribunalPlan`). **Dream rule** (Nightmare, dream and mixed circles): takes the place of a realm's ordinary Shadow Barbarian with a 30% chance, certain in the Hell Keep, and weighs on the budget like him (`tribunalDue`). The captain makes way for it as for the shadow. Never drawn from the event bag (`own`), not part of the double omen; the runestone remembers whether it has come.
- **Flow:** no horde – the shadows of the three other barbarians step through the black-red portal in random order, with the sprites, slash, kick, whirl and gifts of their original (`Shadow` with `o.hero`). At most two at once: the next joins once the one standing drops below 35% (Nightmare 50%) health or after 25 s (20 s), at once if none stands (`tribunalTick`). Shared token: only one strikes at a time, the other keeps its distance. Health ×0.65 (Nightmare ×0.8) of an ordinary shadow; the tier's enemy AI (Nightmare: Nightmare AI). The original's name stands above its head.
- **Reward:** gold as for each shadow, +3,000 points, and instead of an extra choice per shadow one **rare boon choice** (“Shadow’s Gift”).
- **Deeds** (Ash & Dream, revealed from Hard on): *Before the Tribunal* (silver), *All Mirrors* (gold, title “The Mirrorbreaker”: with each of the four barbarians), *Untouched by the Tribunal* (gold, without a hit from a shade). *Untouched by the Shadow* stays with your own shadow; the tribunal shades’ salute counts for the secret. New counters `tribunals` (total and per barbarian).
- **Test:** `?tribunal=1` brings the tribunal into the first wave (any tier), so does `?event=tribunal`. The dev hitbox view now also shows the shades’ slash, kick and whirl.
- **Fixed:** a Duel in section wave 4 pushed out a realm's still-pending captain (roughly one realm in ten went without one); it now goes back into the bag (`captainLast`). Book of the Fallen, Fate page: slightly tighter rows for 13 events.

**Hauntings.** Package 5 of the Blood Nobility concept: hauntings per realm (new file `js/hauntings.js`).
- **At the gate:** from Hard on, every gate bears a haunting when the offer is rolled – one rule for all waves of the realm beyond, never in the boss fight. The plaque shows its sigil, name and 1–3 skulls (danger); when the barbarian stands at the gate or the mouse rests on it, also the rule and the reward. Two gates bear different ones where possible. The bone die rerolls them too; a false portal lies only about the realm – the haunting belongs to the gate and holds true.
- **How many** (`NG_PLUS[n].haunts` / `hauntRuins`): Hard one per realm, the ruins stay a breather; Nightmare all five realms (the ruins’ one at the gate of the NG+ start). Endless Descent: circles I–III follow the tiers, from circle IV two per realm and one in the ruins, from circle VIII each gate bears at least one of danger ≥ 2. Whatever the tier already brings is excluded (Stormsky with lightning, Restless Dead with ash walkers).
- **The twelve:** *Ironskin* (1: every shieldbearer wears two ironclad plates, a kick shatters them), *Restless Dead* (1: 30% ash walkers), *Stormsky* (1: lightning strikes with sheet lightning), *Serried Ranks* (2: two more foes at once, reinforcements ×0.8), *Bloodthirst* (2: foes heal for 25% of the damage they deal – archers and blocked blows included), *Lordsblood* (2: champion chance +0.15, captain +1 affix), *Night of Giants* (2: one more heavyweight per wave, wrath from 50%), *Ashfall* (2: every 7 s, 2–3 heralded embers), *Crimson Hour* (2: red blows +0.15), *Moonless Night* (3: no healing after the wave, kill healing +3), *Packtime* (3: from section wave 2 every wave is a pack, ruins included), *Warpath* (3: the Warband is sure to come, once, in a different wave than the fixed captain).
- **Reward:** gold and score +15 / 30 / 50% for danger 1 / 2 / 3 (several add up; in the Descent also times the curse factor) while the haunting holds.
- **Display:** a banner on entering the realm, sigils in the HUD beside the wave counter, lines in the pause menu (per portal at the gates), entries in the status screen (Blood Boons tab). The runestone keeps the offer’s hauntings; older runestones reroll them.
- **Deeds** (Broken Realms & Arena, revealed from Hard on): *Haunted* (gold, title “The Haunted”: each of the twelve endured once up to the lord of its realm), *Three Skulls* (silver: a realm of danger 3 endured up to its lord). New counter `haunt` per haunting in the Book of the Fallen.
- **Test:** `?haunt=ashfall` or `?haunt=ashfall,ironskin` sets the hauntings of every gate and of the first realm (any tier, no exclusions). In the dev menu (Fortune tab) each haunting can be switched on and off for the current realm.

**Blood Measure.** Package 6 of the Blood Nobility concept: the Blood Measure takes effect, new base numbers for Hard and Nightmare.
- **Blood Measure** (`js/might.js`): P = boon stacks (rare ones double) + ware ranks + (max health − starting value) / 20. Expectation P_ref, estimated from the economy in the code (mandatory boons, rare boons after the lords, wares bought from each playthrough’s gold): Hard 60 in wave 1, +2.6 per wave; Nightmare 130, +2.8; Endless Descent from circle II 60 + 70 per further circle, +2.7 per wave. The former working values (40/70, +1.2) sat below what an ordinary build brings along.
- **Effect in the waves:** surplus E = P − P_ref raises health by 1.2% and damage by 0.6% per point (at most ×1.5 / ×1.25, never below 1). Ordinary foes, summons, bodyguards and hazards (lightning, incidents, arena objects) in full; champions, heavyweights, captains and shades (the Tribunal’s too) with only half the surplus (at most ×1.25 / ×1.125). Lords and their retinue stay untouched (package 7).
- **Base numbers:** Hard health ×1.6 → ×1.75, damage ×1.35 → ×1.45, one more attack token from wave 11 (`tokensLate`); Nightmare ×2.3 → ×2.6 and ×1.7 → ×1.85. Bosses unchanged. Circle II takes on Hard, circles from IV keep growing from the new Nightmare.
- **Dev menu:** the Blood Measure tab gains a line for special foes.

**Tougher Lords.** Package 7 of the Blood Nobility concept: Blood Measure, base health and partial healing for the bosses (no new attacks).
- **Blood Measure on bosses:** `startBoss` hands the factors from `Might.measure('boss')` to the `Boss` constructor: health × (1 + 0.015 · E), at most ×1.6; damage as in the waves (at most ×1.25). It acts on `N.hp`/`N.dmg`, so hydra heads and kick damage follow; phase protection stays, no phase is skipped. Retinue and echoes get no Blood Measure of their own.
- **Base health:** `bossHp` Hard 1.6 → 1.8, Nightmare 2.3 → 2.6; in the Endless Descent from circle IV a further ×1.3 per circle. `bossDmg`, pauses and wind-ups unchanged.
- **Partial healing** (`bossHeal`): before each lord only a share of the missing health is restored – Normal 1 (full), Hard 0.6, Nightmare 0.4, Descent from circle IV 0.3. The boss banner names the rule on a line of its own.
- **Deed** *Hanging by a Thread* (Lords, silver, revealed from Hard on): defeat a lord although the fight began with less than 30% health.
- **Dev menu:** the Blood Measure tab shows health and damage for the lords.

**Mark of Victory.** Package 8 of the Blood Nobility concept: seals per tier on the barbarian.
- **Data:** per barbarian `baal = [Normal, Hard, Nightmare]` (Baal felled per tier, counted in `Stats.cleared`) and `deep` (deepest Descent circle, on each new circle and at run end) in the Book of the Fallen; export and import carry both.
- **Retroactive** (once, `sealMigrate`): Hall of Fame entries with a barbarian turn `clears` ≥ 1 / 2 / 3 (or a true ending) into the Normal / Hard / Nightmare seals – a legacy start counts the skipped tiers; the Abyss board yields the deepest circle; a barbarian with wins but no seal gets the Normal seal. An import fills in its seals the same way.
- **Display:** three small seals in tier colours (gold, ash steel, blood red) on the barbarian card below the key cap, the Roman numeral of the deepest circle beneath; the Hard and Nightmare seals stay an outline with “?” until the tier is reached. The line below the cards reads “Baal felled: Normal · Hard”. They also follow the name in the Barbarians tab of the statistics and the rank in the status screen (Mastery tab).
- **Deeds** (Barbarians & Mastery): *Three Seals* (gold, title “Thrice-Sealed”: one barbarian bears all three seals), *Bond of Nightmares* (gold, revealed from Nightmare: all four barbarians bear the Nightmare seal). Both can also fall retroactively after the migration.

**Deeds of the Blood Nobility.** Package 9 of the Blood Nobility concept: the deeds are complete. The 13 new deeds came with their packages; now 93 deeds, 15 / 47 / 31 in bronze / silver / gold, 15 titles.
- **Blood Gold palette:** now asks for 46 deeds (half, rounded down) instead of 35. If an older save had already unlocked it, you keep it: storage `baalbarian.deeds` is now `v: 2` with the flag `gold`, set when a `v: 1` save with at least 35 deeds is first loaded; importing an older export file fills it in the same way.
- **Retroactive:** all new counter deeds (Before the Tribunal, All Mirrors, Captain Hunter, Interrupter, Wrathbreaker, Haunted, Three Seals, Bond of Nightmares) fall after the fact on start from the Book of the Fallen and count in the Endless Descent as well.

#### v0.9.3 – Endless Descent: The Four Find Their Voices

Barks: on a few weighty occasions the barbarian you play speaks a short line that travels above the figure.
- **Four occasions:** the lord of a realm falls (`boss`), a realm is entered for the first time with this barbarian (`realm`), death is cheated through Unbroken or a Phoenix Feather (`revive`), a circle gate of the Endless Descent is passed (`circle`).
- **Four voices:** Korvan terse, Grakhul mocking, Vesh’kar learned, Rhazka feral. Three lines per occasion and barbarian, 40 characters at most, taking turns through `rotaNext` (`bark.<hero>.<occasion>`, 52 lines per language).
- **Home:** in the realm of their saga each barbarian has a line of their own (`bark.<hero>.home`): Korvan in the Blood Ruins, Grakhul on the Field of the Fallen, Vesh’kar in the Deadmire, Rhazka in the Black Deeps.
- **Restraint:** a bark waits until no banner is showing and no lord stands in the arena, and lapses after 12 seconds of waiting; none falls during a boss fight itself (`revive` is dropped there). “Once per realm and barbarian” uses the mastery marker (`realmXp`), so there is no new save data; in test runs this bark therefore never fires.
- **Under the hood:** `bark()` / `updateBark()` in `js/game.js`, `drawBark` in `js/render.js`; the game stores `{ key, i }` so that switching language stays correct.

#### v0.9.2 – Endless Descent: Sagas of the Fallen Realms

The backstory, there to be read: a ninth tab, **SAGAS**, in the Book of the Fallen that fills as you play.
- **Fifteen pages:** one per realm (on the left the saga of the realm and its lord, on the right its four foes with a sentence each), then **The Four** (the barbarians) and **The Abyss**. Turn pages with **↑/↓** or ◀ ▶, as in the bestiary.
- **Unlocking without a new save** (`Lore` in `js/stats.js`, reading existing counters only): a realm once you have entered it (the Blood Ruins always), foes as in the bestiary, the lord's name from your first encounter, his saga only after your first victory, a barbarian from the first run. Anything still hidden shows `???` or a veiled sentence.
- **The Abyss:** four paragraphs, the first from your first descent, the others from circles II, IV and VIII (`LORE_ABYSS`).
- **Canon:** the red moon is Baal's open eye. The throne is only a lid: beneath it lie older hells where Baal fell once before and came back. Each barbarian hails from a fallen realm – Korvan was the last warden of the Blood Ruins, Grakhul the last one living on the Field of the Fallen, Vesh’kar a bloodcaller from the shore of the Deadmire, Rhazka a pit fighter of the Black Deeps.
- **Texts:** 86 entries per language (`lore.realm.*`, `lore.foe.*`, `lore.boss.*`, `lore.hero.*`, `lore.abyss.1–4`), the English rewritten for sense. Drawn in `drawStatsLore` (`js/render.js`).

#### v0.9.1 – Endless Descent: Voices of the Night

More voice for the night: new wave lines, death lines and merchant greetings in both languages, plus a polish pass over 22 existing lines.
- **Lines per tier:** three wave lines per realm for the Night of Ash and three for Baal's Dream (`lines.<realm>.ash` / `.dream`; the ruins have four each, 80 per language in all). They are chosen through `runTier().look`, just like the realm banner, so Hard, Nightmare and the circles of the Endless Descent all share one rule; the Ashen Dream draws from both lists (`waveLines`, `js/waves.js`).
- **More room for lines:** from the first tier on (and from circle II of the descent) the tutorial hints of the ruins are dropped and every other realm keeps only its first; section waves 2 and 3 show lines instead. The boss announcement stays.
- **Taking turns:** lines now rotate (`rotaNext`) instead of showing almost always the same one through `n % length` – on Normal too. No randomness: the starting point moves with the number of runs.
- **A line on the death screen:** beneath “YOU HAVE FALLEN”, a sentence about the realm you died in (`over.lines.<realm>`, from circle II of the descent also `over.lines.abyss`) or a tip (`over.tips`, in the descent also `over.tips.endless`). Tips dominate in your first runs; those who yield get tips only.
- **Merchant:** greetings per realm (`shop.greet.<realm>`), per tier (`.ash`, `.dream`) and at the circle gate (`.gate`), weighted double against the general pool (`merchantGreets`, `js/shop.js`).
- **Polish:** the motif of hunger now belongs to Vharog alone; new subtitles for the Black Deeps, the Crowgraves and the Infernal Keep, and several lines rewritten for sense rather than word for word.

#### v0.9.0 – Endless Descent: The Endless Descent

The second wave mode, without end: after Baal you descend into a deeper circle and everything begins anew, only harsher (see [Endless Descent](#endless-descent)). A new update, “ENDLESS DESCENT”, with its own ribbon and group in the chronicle.
- **Circles:** the “Endless Descent” tile opens after the first victory over Baal (Book of the Fallen). Circles I–III play like Normal, Hard and Nightmare; from IV on the numbers keep growing and the rule sets alternate between Ash, Dream and, from VIII, Ashen Dream (new abstraction `runTier()`/`circleTier()` in `js/config.js` in place of `ngOf(g.ng)`). `g.wave` stays the wave within the circle, `absWave()` is the running wave for display, score, gold and records. Throne banner, circle bonus of 10,000 × circle × score factor, rare boon choice, merchant and a blood-tinted gate into the ruins, circle banner with Roman numeral and a line of its own.
- **Lords and waves:** unchained from circle III under every rule set, a retinue from IV (two companions, otherwise faster blows), the Shadow Barbarian at Baal's side only in dream circles; events in the ruins from II, double omens in every realm in dream circles from V. The look of the Ash Dream (black ash, sheet lightning, blood mist), music a semitone lower and detuned, tempo +3 % per circle from IV.
- **Curses and tithe:** the “Baal's Tribute” curse choice before each descent (three curses, a worsened level 2, +20 % score per level) or Baal's Tithe (−15 % max health, floor of 40 %). Four abyss boons without a cap (Mark of the Abyss, Soul Plate, Undying Blood, Gold Maw), one per circle. More than ten levels show as a number instead of boxes.
- **Saves and records:** a runestone of its own (`baalbarian.checkpoint.endless`) with a continue menu, the Abyss board in the Hall of Legends with tabs (`baalbarian.scores.endless`, export `version: 6`), the “Descent” block in the Book of the Fallen, the circle factor for mastery. Also: mastery XP now remember the high-water mark per run (up to eight runs) instead of only the latest.
- **The Abyss and rewards of the deep:** nine deeds in a new group that stays veiled until your first descent, the title The Abyss Walker, an abyss seal on the title screen, glowing frames on the Abyss board, the “Abyss” palette for all four barbarians (eight new sheets `*-abyss*.png`). The Blood Arena deeds Miser, Ascetic, Tainted to the Marrow and Wanderer Without Return do not count in the descent; the trophy on the title screen asks only for the gold deeds of the Blood Arena.

#### v0.8.14 – Scars of Mastery: Deeds of Renown

The Deeds tile is open: 71 deeds in nine groups, rewarded with titles and two new palettes (see [Deeds](#deeds)).
- **Deeds:** 13 in bronze, 36 in silver, 22 in gold – from first blood to the shattered throne, one trick per lord (kick ten skulls back at the Blood Idol, slam Vharog into the wall three times, beat Hrimgar without being frozen, Malakar without striking a false image, Baal's sword form without a hit …), war arts, omens, abstinence (Miser, Ascetic), barbarians and mastery, ash & dream, realms & arena and five secrets. New module `js/deeds.js`, storage `baalbarian.deeds`: counter deeds read the Book of the Fallen, event deeds hook into combat, bosses, merchant, boon choice, arena props and the Shadow Barbarian; the run state travels with the runestone.
- **Screen:** a tab per group, rows with icon, rank, condition, progress and date. Lords' tricks stay veiled until the first encounter, Hard and Nightmare until the tier is reached, secrets show a hint. Also reachable from the pause menu.
- **Notice:** a plaque below your supplies (after a rank-up notice), the gong `Sfx.deed` (also in the sound effect export, three ranks); new deeds as a line on game over and victory.
- **Rewards:** eleven titles (Hall of Legends, small below the name), the Bone White and Blood Gold palettes for all four barbarians (16 new sheets `*-bone*.png` and `*-gold*.png` from the sprite generator), a trophy on the title screen once every gold deed is earned.
- **Also:** a new counter “projectiles kicked back” in the statistics, export format `version: 5` with deeds and titles, “Reset deeds” in the reset menu, a “Deeds” tab in the dev menu. Test runs never count; existing progress is credited on the first start.

#### v0.8.13 – Scars of Mastery: Ways of War at a Glance

The “Ways of war” info page can now be reached straight from the barbarian selection, not only via the I / Y key or a right-click.
- **Link on every card:** below the stat bars sits an “i Ways of war” link (highlighted under the pointer). Clicking it opens the ways of war of exactly that barbarian without confirming the choice; from there ENTER leads into battle and ESC back to the selection. Clicking the rest of the card picks the barbarian as before.
- The card layout (portrait, name, weapon, traits, stats) moved up 8 px to make room.

#### v0.8.12 – Scars of Mastery: Scars in Battle

Mastery now shows during a run, not only in the settlement at its end.
- **Experience bar:** a slim bar below the energy bar (a rank chevron as its icon), with “XP / needed” to the next rank beside it; from rank 100 the stars of glory and the XP to the next star (golden fill). It counts the saved XP plus this run's XP (with the tier factor, never counting XP already booked via a runestone twice); the bar flashes briefly when XP comes in. Hidden in practice runs (`?wave=`).
- **Rank up mid-run:** reaching a new rank sounds the rank-up anvil (Marked at rank 100 with its own sound), “RANK n” rises above the barbarian, and a notice below the supplies names the new scar for a few seconds (barbarian scars and starting boons first), reminding you that it burns from your next run. From rank 100 it announces new stars of glory.
- **Crest:** its number and rim colour follow the rank reached; a golden chevron atop the shield shows a rank gained during the run, and the rim pulses while the notice is up. The run's scars stay at the starting rank (**Mastery** status tab), and the settlement at the end still shows “RANK a → b”.

#### v0.8.11 – Scars of Mastery: Song of the Red Moon

The story screen after choosing your barbarian (“For a thousand years Baal …”) now has music of its own.
- **Overture:** its own theme in A Phrygian, slow and heavy (56 BPM, one bar ≈ one line). It opens with a heartbeat drum, a deep bass and a faint grave choir; every line adds a layer: string tremolo and a death knell, a creeping half-step melody (A–B♭) with drum rolls, fog horns, and finally, at “Descend. Cast down the Blood God.”, brass stabs, a high choir and war drums.
- The music follows the pages: skipping ahead with ENTER pulls it along, ESC or the end fades it out, leaving the ambient drone. The omen gong on opening stays as the upbeat.
- Available in the music export (`tools/music-export.html`) as “Overture: The Red Moon”.

#### v0.8.10 – Scars of Mastery: The New Main Menu

The main menu is no longer a plain list but a board of tiles, and it already shows what is still to come.
- **Tiles with icons:** on top the large mode tiles (Continue when a runestone awaits, **Blood Arena**, **Blood Saga**, **Endless Descent**), below five small menu tiles (Hall of Legends, Deeds, Mastery, Statistics, Options), each with its own pixel icon on a clear background. The tiles are only lightly tinted so the title scene shows through; the selected one glows in bronze with embers behind its icon. The menu row sits narrow in the middle, leaving the barbarians of the title scene free on either side.
- **Controls in the options:** the controls screen no longer has a tile of its own; it is listed as **Controls …** in the options (from the main menu and the pause menu), and going back returns to the options. The pause menu still offers it directly as well.
- **Blood Arena:** the wave run is now called Blood Arena on its tile, as the 2.0 concept plans it next to the **Blood Saga**, the side-scrolling mode still to come.
- **Sealed tiles:** Blood Saga (Baalbarian 2.0), Endless Descent and Deeds stand greyed out with a lock and a “SOON” ribbon. Mastery and Statistics no longer hide until unlocked: they wait greyed out with a lock and open once a barbarian has experience or your first run has ended. Locked tiles can be selected but not opened (denied sound, “Still sealed”).
- **Description line** beneath the tiles: a short line on the selected tile, or what it takes to unlock it.
- **Controls:** arrow keys or movement keys move within a row, ↑/↓ switch rows (the tile whose centre lies nearest), mouse wheel steps through all tiles, hover and click as before.

#### v0.8.9 – Scars of Mastery: The Merchant’s Cart

The merchant no longer shows everything at once. So that runs don’t all open with the same purchases, he lays out only a selection on every visit, and his cart holds far more (64 wares instead of 38).
- **Display:** per visit Supplies 6, Armory 5, Arcana 5, Infernal Wares 5 slots. Healing Potion, Bone Die and Blood Relic (on Nightmare the Forbidden Relic) are always there. The draw is weighted: owned wares that can still be raised ×2, the last visit’s display ×0.5. Sold-out wares, other barbarians’ wares and wares of other tiers stay out. Runestone and “Save & quit” keep the display; older runestones recast it on resume.
- **Bone die in the shop:** once per visit **R** / **RB** or a click on the line at the bottom right: new wares for one die (what was just shown hardly returns).
- **New supplies:** Whetstone (+20% against champions and bosses), Bone Charm (first full hit per wave and boss fight), Rage Draught (+40% fury), Iron Ration (+30% stamina recovery), Shadow Oil (dodge roll untouchable 0.1 s longer).
- **New armory:** Wolfpelt Cloak (missiles −12% per rank), Trophy Belt (+10% against champions and the shadow barbarian), Shield Spike (block drives back, perfect block makes foes reel longer), War Braid (combo survives full hits, with Blood Rhythm at most 80%).
- **New arcana:** Crow Map (+1 slot per tab, at once), Haggler's Coin (−5% per rank), Ancestor's Skull (first reroll of every boon choice free; first planned as a fourth boon card, which does not fit a 960 px screen), War Song (+15 fury at the start of every wave and boss).
- **Barbarian wares** (only for your own barbarian): Korvan Fencer's Gauntlet (riposte) and Storm Strap (blade storm +1 hit), Grakhul Splitting Wedge (final blow) and Iron Will Girdle (iron will, floor ×0.25), Vesh’kar Hex Bone (hex burst) and Harvest Vial (healing per hex burst), Rhazka Bloodletter (bleeding) and Bloodscent Herb (speed per frenzy stage).
- **New infernal wares:** Grounding Rune (lightning −50%) and Ash Urn (35% fewer ash walkers) on Hard only; Usurer's Bond (loan: gold now, +30% back at the next merchant, any shortfall costs max health); on Nightmare Cursebreaker (breaks a curse, only while cursed) and Dreamcatcher (harder pulse strikes).
- **Rebalanced:** Whirling Chain extends Rhazka’s drilling distance (own text), Storm Rune gives Vesh’kar vortex reach instead of whirl damage, Quake Stone gives double damage instead of nothing once the cooldown is at its minimum, Bear Heart +30 in NG+, Hard-tier infernal wares cost 25% more on Nightmare.
- **Fixed:** Iron Bracers with Bulwark pushed block cost almost to 0 (now floored like the boons), Wolf Treads use the boons’ roll floor, boss gold and the dragon hoard’s egg respect Vulture Talon and Crow’s Coin.
- **Developer mode:** “Merchant: full stock” and “Merchant: new wares” in the Supplies tab.

#### v0.8.8 – Scars of Mastery: The Cloak of Rats

The fight against the Rat King has been rebuilt: instead of a hack-fest at the edge of the arena there is now a clear rhythm of cloak and opening.
- **Cloak of rats:** in his full cloak he cannot be hurt: no damage, no fury, just a dull thud and a hint. So that this never turns into idle time, he fits in one attack at most while fully cloaked, then sends out the carpet. Rats no longer drop off with every hit, and the healing per rat is gone.
- **The rat carpet is a piece of the cloak:** when he sends it out, the king shrinks (the three sprite sizes) and is vulnerable (a pale glow on his body shows it); the split kings take ×1.25 with no cloak left. The carpet runs to the wall, mills about there for 0.5 s and returns more slowly – jump twice. The whole pack bites anyone on the ground: a standing jump clears the carpet on its way out, the slower way back takes a double jump or a jump towards it. At the turn the rats wheel about where they are. Only one carpet is ever on its way.
- **Crushing:** every form of the Earthsplitter, the earth rift, whirls, the soul vortex and a burning binding circle destroy the carpet (+12 fury); inside a binding circle it stands still. The king flinches and sends no further carpet in that opening; he stays open for 3 s at most (phase 2: 2.5 s), then calls new rats.
- **Pain threshold:** he no longer lets himself be beaten down. Once he has taken 6.5% of his life in one opening (after the second hit at the earliest), the carpet turns back ("THE RATS TURN BACK"), pauses for 0.3 s and races home. After 17% he calls at once, even in the middle of a windup. During the call (1 s) the rats are already climbing him and blows glance off; it ends in a rush of rats bursting from the ground that throws back anyone still standing beside him (jump or step back). An opening now costs him roughly 10–15% of his bar, just under 20% with a crushed carpet.
- **Stragglers:** when the cloak closes, not every rat fits back in. When the carpet comes home, one plague rat is left behind (4 s after the last one at the earliest, so quick rounds bring no flood); after the call they keep coming until two are alive. They appear in a portal 260 px behind the barbarian (on the king's side if the wall is there), have 70% health (two of Korvan's slashes) and bite with blight. That leaves something to hit even while the cloak is closed, and the whirlwind charges roughly one and a half times as fast. In phase 2 only one is alive at a time.
- **Positioning:** the roll ends a little way past the barbarian instead of at the wall; when he stands at the wall, he first moves back to the middle.
- **Phase 2:** the split stays, but as one duel at a time: the king whose turn it is sends out his carpet at once, attacks and is the only one open, while the other lurks invulnerable in his cloak. The turn only passes once his cloak is whole again. Instead of after 10 s, the two join after four turns (two each), so never in the middle of an opening.
- **Awakened:** the carpet turns without pausing and returns twice as fast.

#### v0.8.7 – Scars of Mastery: The Ground Breaks Open

Arena objects almost always ended up at the edge: they had to stand at least 300 px from the barbarian, but the screen is only 960 px wide – so they landed in the portal strip at the screen's edge or off screen entirely. Now they stand in the thick of the fight and make an entrance.
- **Placement:** the first object stands 150–280 px beside the barbarian (random side, otherwise the other), the second just as far on the opposite side, any more somewhere on screen, or elsewhere in the arena if there is no room. 110 px clear of the screen's edge where the portals open; 200 px apart (was 250). The screen is worked out from the barbarian, not from the trailing camera.
- **Entrance:** at the start of the wave the ground rumbles, then the objects burst from the earth 0.22 s apart (0.45 s each; flat ones – quicksand, ice, tide pool and lava fissure – spread out from the middle). Dust flies as they break through, the camera jolts, tall ones creak. Their name appears only once they are out of the ground and stays for 4.5 s instead of 3 s. Purely visual: their effect still begins at once.
- **More and earlier:** from wave 2 instead of 3; per wave Normal 1–2 (was 1), Hard 2 (was 1–2), Nightmare 2–3 (was 2), the Infernal Keep still one more.

#### v0.8.6 – Scars of Mastery: The War Drummer

The carrion steed is gone. The heavyweight of the Field of the Fallen is now a bloated giant with a war drum strapped to his belly – a match for the marching drum that follows you through the realm.
- **War Drummer:** 150 health, kettle helm, bone mallet, a tattered standard with a skull on his back. New sprite sheet (`wardrummer`, 88 × 88, with champion and rage variants) on the shared heavyweight rig.
- **Drum roll:** every third attack is a roll announced in red (0.8 s). Three beats 0.8 s apart, each sending a ground wave the way he faces (0.7 × damage, unblockable – jump). No wave runs behind him. He is armoured while he drums and winded for 1.6 s afterwards.
- **Sharpened:** four beats, and the waves run both ways.
- **Ulgroth** now hurls the war drummer in phase 2 instead of the steed; his carcass still counts double.
- **Removed:** the carrion steed with its rear hoof, rearing and sprite sheets. Its counters in the Book of the Fallen pass to the war drummer.
- **Balancing (Fallen Berserker):** the last charge now triggers for only 40% (sharpened 65%), is announced for 0.5 s and then runs straight ahead without tracking you. Rolling through spends it; sharpened, he turns back once.

#### v0.8.5 – Scars of Mastery: Ulgroth, the Carrion Mountain

Valdrek, the Undying Marshal, is gone. The Field of the Fallen now belongs to a demon that looms huge in the background and can only be beaten indirectly.
- **Ulgroth, the Carrion Mountain:** a mountain of fused dead behind the field, crowned with a ring of maws, its arms made of bodies, shields and spears. It has no hit zone: cuts, whirl, Earthsplitter, bleed and hex mark cannot reach it. 740 health, phase 2 from 50 % (awakened 60 %).
- **Throws with a Mode 7 zoom:** it digs into itself and hurls berserkers, phantom legionnaires and siege archers onto the field (60 % health). The body grows in fixed steps of an eighth as it flies and spins in 16 steps, trailing embers. A shadow and a warning ring grow on the ground; the impact hits a small radius (14 damage, unblockable). Two throws per volley, at most three of the hurled alive at once.
- **Carcasses:** every hurled foe you slay stays behind as a kickable carcass (five at most, the oldest crumbles). After 9 s it rises again at half health; it flashes for the last 2.5 s.
- **Pyres:** one at the left and one at the right edge of the arena, and only one burns (a marker hovers above it). A kick sends the carcass sliding the way you face (about 520 px). A living foe in its path stops it (“BLOCKED”), the cold pyre bounces it off (“COLD ASH”). In the burning pyre it is consumed (“GIVEN TO THE FIRE!”): soul fire shoots into the mountain and tears out 7.5 % of its health, leaving a glowing hole. Then the side is rolled anew. Stand in the burning pyre yourself and you catch fire.
- **Fist from the depths:** its shadow grows for 1.1 s where the barbarian stands, then the fist lands (26 damage, unblockable) and sends ground waves to both sides. Its own warriors under the fist lose half their health; any that die of it (“CRUSHED”) leave a carcass.
- **Phase 2:** three throws per volley, up to four alive, every third volley with a carrion steed (45 % health, its carcass counts double). Two fist slams in a row, carcasses rise after 7 s, and the pull drags them toward the middle at 16 px/s.
- **Awakened:** the fist slam smothers the burning pyre, and the fire leaps to the other side.
- **Echo (unchained):** instead of the ghost rider, one of the fallen crashes down on the barbarian from the depths (warning circle, no foe).
- **Mode 7 plane:** during the fight the middle layer of the scenery gives way to a perspective ground plane, drawn line by line from a ground texture; the mountain stands on its horizon and rises behind it in the entrance. In phase 2 the plane streams toward the horizon. The fist, too, rushes in at fixed size steps.
- **Removed:** Valdrek with his lance charge, banner and ghost-rider echo, along with his sprite sheets. The field's battle music stays the old one for now.
- **Art:** Ulgroth, the pyres and the fist are drawn in code (no new sprite sheets); the hurled foes and carcasses use the enemy sprites.

#### v0.8.4 – Scars of Mastery: Azhul reworked – the soul anchor

The Crypt King fights by new rules: his trick now runs through the whole battle and lies in the barbarian's hands.
- **Soul anchor:** the three open sarcophagi hold Azhul's soul in his body; a soul thread runs from every open coffin to his chest. The body itself never takes damage (formerly ×0.45) – cue “THE COFFINS HOLD HIM”. Only the locked-out soul can be hurt, so no one gets past the mechanic. A kick, an Earthsplitter or the rending whirl slams a lid; it holds for 7 s (phase 2: 5.5 s), rattles for the last 1.5 s and springs open again.
- **Locked out:** once all three lids are shut at the same time, the body collapses, the soul tears loose and lies defenceless for 3 s (×1.75 instead of the former ×2.5, since the window now comes far more often). Each lockout costs it at most 25% of his health, then it slips away at once (“THE SOUL SLIPS AWAY!”). Then every lid bursts open and he rises from the nearest coffin. The brittle body, the soul flights at 75, 50 and 25%, the feint and the healing are gone.
- **Hands of the dead:** independent of his own attacks, a ghostly hand claws from the ground beneath the barbarian every 3.2 s (phase 2: 2.4 s, in pairs), also 1 s after a lockout while the soul lies there. His grave thrust now calls a row of three hands and is used in melee as well.
- **More pressure:** speed 80 → 110, pauses after attacks 0.8–0.9 → 0.6 s (0.4 s after the grave thrust), walking time in between 0.5–0.9 → 0.3–0.6 s. The claw combo turns with you before every blow and lunges further (160 → 240).
- **Lid leap:** with two lids shut he leaps onto the one farther from the barbarian and tears it open (at most every 9 s). Shut the third lid first and you lock him out in mid-air.
- **Awakened:** a ghostly hand shoves the longest-shut lid open from inside after a 1.8 s warning (once per attempt); a second kick slams it shut again. This replaces “springs open again after 1 s”.
- **Hit zones that match the art:** the zones still dated from the knight with the greatsword. Now every pose has its own body zone (hunched forward, crouched, in the leap; while rising from the coffin only the visible part). Crown spikes, cloak tatters and outstretched arms do not count. Claw combo 185 → 140, sweep 270 → 170, leap landing 100 → 80 with a warning ring on the ground; the exclamation marks sit above the crown instead of inside the head.
- **At the coffin:** blows and whirls pass the coffins and go to the body, a kick goes to the lid first, an Earthsplitter slams every lid in reach. The abandoned body crumbles while the soul lies there.
- **Fixed:** ghostly hands and their warning circles vanished behind the sarcophagi; they are now drawn in front of them.

#### v0.8.3 – Scars of Mastery: Ignareth reworked

The Ashwing now fights like the Blood Idol, as a huge, rooted figure.
- **New shape:** Ignareth no longer leaves her cave at the right edge of the arena – head, neck and one forepaw jut from the rock, and no one gets past her. Her scales turn every blow. The head is a new sprite sheet (`ignarethhead`, five frames, wrath variant); cave, neck and paw are drawn in code. The old full-body sheets are gone.
- **Claw and boulders:** she stamps (shockwave), boulders fall from the roof with shadow warnings and stay where they land (three at most). Kicked, they fly at her head; three hits knock it down stunned, and for 3.2 s your blows strike in full (up to 12 % of her life per window).
- **Fire:** a rolling wall of flame along the ground (jump, roll through, or take cover behind a boulder, which shatters) and fireballs in high arcs with warning circles and brief embers. A bite for anyone clinging to the cave.
- **Phase 2 – glowing boulders:** fire sets boulders it hits aglow for 4 s; glowing, they burn you when kicked. One fireball aims at cold boulders, and her stamp drops three.
- **Awakened:** two rolling flames in quick succession. **Echo (Nightmare):** a fireball with a warning circle instead of the streak of fire. Lying boulders survive the phase change.

#### v0.8.2 – Scars of Mastery: Book of Scars

Mastery can now be viewed outside a run, too.
- **Main menu → Mastery** (appears once a barbarian has experience): one tab per barbarian (←/→, Tab/LB/RB, click, mouse wheel beside the list). On the left the portrait in the chosen palette, the rank in the colour of the crest's rim, the XP bar (Marked and stars of glory from rank 100), the total effect of the four base scars and the number of barbarian scars and starting boons.
- **Path:** on the right every rank from 2 to 100 as a list (↑/↓, PgUp/PgDn, Home/End, mouse wheel over the list, click) – earned ones bright, barbarian scars and starting boons golden, open ones muted; a golden line (and a mark on the scrollbar) shows where you stand. On opening, the selection rests on the next open scar. Below, its effect (for base scars with the total effect after it) and "Earned at rank n" or "Still ahead – from rank n (X XP to go)".
- Esc, Enter, right-click or the link return to the main menu. The palette is still chosen in the barbarian selection.

#### v0.8.1 – Scars of Mastery: Ways of War

Every barbarian now explains themselves right in the selection.
- **Ways of War:** a new info screen from the barbarian selection (**I**, controller **Y**, mouse right-click, help key **H**). On the left an animated portrait, name, epithet, weapon, might/speed/reach and mastery rank; on the right a line on their style of fighting and a paragraph each on slash, both traits (Riposte/Blade chain, Iron will/Shieldsplitter, Hex mark/Soul harvest, Bleed/Frenzy), whirlwind and Earthsplitter, with key caps for the current bindings.
- **Numbers:** the values in the texts (riposte window and multiplier, chain length, Iron will's damage reduction, Shieldsplitter window, marks and curse burst, bleed, frenzy, Rending whirl distance, impaling, Earthsplitter stun and cooldown) come straight from `js/config.js`, so they stay true through balancing; mastery scars are not included.
- **Controls:** ←/→, mouse wheel, 1–4 or ◀ ▶ pages, Enter/slash picks the barbarian shown, Esc/I/right-click returns; the selection's hint line names the new key. New fixed key `KEYS.heroInfo`.

#### v0.8.0 – Scars of Mastery

Every run counts: barbarians now grow across all runs (see [Mastery](#mastery)).
- **Mastery:** experience per barbarian from waves, bosses, new realms, Baal's fall and kills (Hard ×1.5, Nightmare ×2), rank 1–100 on the curve 60 + 12 × (n − 1). It is settled at the end of a run as a high-water mark per run (runestone and New Game+ never count twice); the rank is frozen when a run begins.
- **Scars:** 80 base scars (health, damage, stamina recovery, role value – weighted by role, health at rank 100: 140/160/140/120), ten barbarian scars each for traits, whirlwind and Earthsplitter, ten starting boons (potions, gold, dice, phoenix feather, merchant discount, a first rite before wave 1, rare from rank 100).
- **Marked:** at rank 100 a palette of their own for each barbarian (8 new sheets `*-marked.png` / `*-marked-glow.png` from the sprite generator), chosen with ↑/↓ in the barbarian selection and saved as `baalbarian.palette`; the shadow barbarian wears it too. After that, stars of glory every 1,500 XP.
- **Display:** rank in the crest's tip, crest rim iron/bronze/silver/gold; rank and XP bar in the barbarian selection; settlement on game over and victory; a **Mastery** status tab, the stats tab includes the scars; a hint towards Hard from rank 50; rank in the Hall of Legends.
- **Storage:** `baalbarian.mastery`; "Reset mastery" in the reset menu, "Erase all" includes it; export format `version: 4` with mastery. Test parameter `?mastery=N`.
- "SCARS OF MASTERY UPDATE" banner, a new group in the version chronicle.

#### v0.7.20 – Rites of Blood: Clarity of Gifts

Blood boons now show openly what they do and how far they are stacked.
- **Total effect:** every boon with a numeric effect has a short text for its effect at the current rank (e.g. “+30% strike damage” for Heavy Steel at rank 2). It is computed from the same values and floors as in battle (Serpent Roll and Bulwark stop at 80% and 90% savings, Windstep at 90%, Blood Rhythm at 80%).
- **Boon choice:** beneath the rank boxes, next to “Rank 3 of 5”, the total effect after the choice is shown in gold (“Total after: +45% strike damage”); the cards are slightly taller for it.
- **After the choice:** from rank 2 on, the new total effect rises above the barbarian (“Rank 3 – +45% strike damage”) instead of the effect of a single rank.
- **Status, Blood boons tab:** every row shows the total effect between name and ranks (or before “RARE”) where it fits. The description of the selection names the “Current effect”, the effect per rank and “Rank n of m · next rank: …” or “fully forged”; bond boons name their two source boons. This also makes the action-bound boons (Thorned Roll, Momentum, Skyfall, Skullbreaker, First Strike, Last Stand, Windstep, Reprisal, Reaper, Blood Rhythm, Blood Aegis), which have no row of their own in the stats tab, visible with their effect.

#### v0.7.19 – Rites of Blood: A New Face of Battle

The HUD has been reworked: slimmer, more legible and in the style of the arena.
- **Crest:** a horned shield heads the bars; within it the Earthsplitter rune fills with embers and glows gold once it is ready (with its own key beneath, if one is bound).
- **Slim bars:** health, stamina and energy as slender bronze bars with symbols instead of labels; the values sit to the right and the trailing damage no longer covers them.
- **Afflictions** (burning, poison, bleeding, webbed, frost, blight) get plaques of their own; wave, event and practice run sit in a fixed column on a shared backing, with ornamental lines around the title.
- **Messages:** toasts and boss tactical hints stand on plaques and move above the boss bar and key strip; the boss bar is slimmer.
- **Legibility:** battle cries above heads use the larger font step from medium size up, all with a drop shadow and nudged inwards at the screen edge; the key strip has more contrast.
- **Earthsplitter ready:** as with the whirl, a sound of its own and “EARTHSPLITTER READY!” above the barbarian; for three seconds the HUD shows the input along with the name of the barbarian’s Earthsplitter (e.g. “2× W, then S – FALLING BLADE!”).

#### v0.7.18 – Rites of Blood: Blood Bonds

Bring two boons together and a third is offered to you.
- **Bond boons:** five rare boons that only appear once you carry both prerequisites – *Iron Counter* (Vigilance + Bulwark), *Bloodrush* (Bloodthirst + Wrath), *Shadow Kick* (Iron-Shod Boots + Serpent Roll), *Thunderbolt* (Rumbling Earth + Wrath), *Second Wind* (Iron Hide + Cauterise).
- They join the rare cards after a boss (and the Forbidden Relic); the barbarian boon stays guaranteed alongside them.
- The card says “BOND”, has a red frame and a line naming the two boons the bond springs from.

#### v0.7.17 – Rites of Blood: The Blood of the Four

The rare boons used to be the same for every barbarian. Now each has three of their own that change their trait, their whirl or their Earthsplitter.
- **Korvan:** *Swordmaster* (a riposte leads straight into the lunge), *Run Through* (the lunge makes foes bleed and stagger), *Gale Step* (the Blade storm readies the Falling blade).
- **Grakhul:** *Aftershock* (the final blow sends out a shockwave), *Unstoppable* (a stronger Iron will, rage per hit), *Headsman's Axe* (Shieldsplitter on the first blow, more damage to the staggered).
- **Vesh’kar:** *Spreading Curse* (a hex burst marks those nearby), *Blood Feast* (healing per hex burst), *Wardmaster* (a longer binding circle that sets marks).
- **Rhazka:** *Deep Wounds* (bleeding stacks three times), *Blood Scent* (bleeding leaps on at death), *The Chase* (the Raptor dive resets on a kill, frenzy up to +30%).
- **Offer:** after every boss a boon of the barbarian you play is among the three cards for as long as any remain. The card bears their name, weapon icon and colour.
- In New Game+ the rare boons no longer run out as early.

#### v0.7.16 – Rites of Blood: Twelve New Gifts

Until now the barbarian grew almost only through percentages. Twelve new common blood boons double the choice and answer what you do in a fight.
- **Roll:** *Thorned Roll* (rolling through a foe wounds it) and *Momentum* (the first slash after a roll hits harder).
- **Air:** *Skyfall* (slashes and kicks in mid-air) and *Windstep* (a cheaper double jump).
- **Block:** *Reprisal* (more rage and stamina per perfect block) and *Blood Aegis* (swallows one full hit per wave, shown next to the health bar).
- **Control and combo:** *Skullbreaker* (against the staggered and stunned), *First Strike* (against the unwounded), *Blood Rhythm* (part of the combo survives a full hit), *Reaper* (stamina per kill).
- **Risk and gold:** *Last Stand* (more damage below 35% health) and *Gold Hunger*.
- **Leaning:** when a choice shows no boon you already carry, there is a 60% chance Baal swaps one card for such a boon – so a stack stays within reach even with 24 boons.
- Ribbon “RITES OF BLOOD UPDATE”, a new group in the chronicle of ages.

#### v0.7.15 – Shattered Realms: New Shapes

Three of the new bosses were humanoids built on the same frame – now they are creatures with their own silhouettes and attacks.
- **Azhul, the Crypt King:** a wasted corpse at the same size – overlong limbs, parchment skin, a torn-open chest with soul-light behind the ribs; bloody claws instead of the greatsword, rusted shackles, a fanged skull under the spiked crown. The phase 2 scythe is now a sweep of the long arms.
- **Draugmar, the Drowned Captain:** a captain's torso under a tattered tricorn with cockade, weed and barnacles, the front arm bare and bloated with chain wrapped round it, on a tangle of kraken arms with suckers and barnacles, gills at the neck, a torn belly full of tentacles, the rear arm a tentacle. The sabre combo becomes a tentacle combo: a low sweep (jump), a high whip (duck), a red slam from above (roll). His spit is now a jet of ink. Hitbox wider (150) and a little lower (240).
- **Hrimgar, the Frost Jarl:** a hunched frost giant – short legs, huge arms, the rear fist on the ground, the head low in front with tusks and a rime-frosted beard; the ice armour is a glacier hump with a jagged ridge, the club a tree trunk bearing a block of ice with a frozen warrior inside. On his skin: woad runes (glowing in phase 2), crudely stitched scars, rime, bronze rings, a necklace of wolf teeth and the skulls of slain foes on his belt. New avalanche leap: keep your distance and he bounds at you on all fours, a ring marks the landing. Hitbox wider (200) and lower (240).

#### v0.7.14 – Shattered Realms: Darker Realms

The backdrops of the realms are reworked: more depth, more atmosphere, more menace – and a few rendering glitches are fixed. The arena, light sources and particles stay where they were.
- **Skies:** cloud banks with lit edges instead of flat bars, slanted moonbeams through the haze.
- **Blood Ruins:** a colossus of Baal with glowing eyes on the ridge, a castle with flickering windows, gallows and stakes; collapsed walls with empty pointed arches, a warrior statue with horned helm and raised sword, skulls on pikes, a hanged man on the dead tree, pools of blood and broken blades on the ground. Bats cross the moon.
- **Blackwood:** fog banks and moonbeams between the firs, distant torches; spider webs with cocooned bodies, claw marks and warning runes in the bark, skulls among the roots, pale glowing mushrooms. The eyes in the dark blink, wander and fade.
- **Deadmire:** a sinking tower with a pulsing ghost light, a stilt hut, curtains of hanging branches, a sunken boat, a cage on a gallows above the water, the hands of the drowned; the moon’s reflection shimmers on the water.
- **Black Deeps:** a deep hall with flickering goblin campfires, hanged men and a cage on the rope bridge, butcher hooks on chains, mine rails with toppled ore carts, blood trails and claw prints; the crystals glint.
- **Crowgraves:** a flock of crows across the crescent moon, a gallows tree with three hanged men, crows on the crosses, a flickering chapel window; broken-open mausoleums with toppled stone doors and a pulsing ghost light, guardian angels on the roofs, open graves with shovel and coffin.
- **Blightholm:** a poisonous glow on the horizon, caved-in roofs, flickering windows and burning pyres between the houses; plague masks on stakes, rats in the filth, a swarm of flies circling the corpse cart.
- **Infernal Keep:** a ring of fire flares around the black sun, ash clouds glow from below, giant chains hang from the smoke; a demon face above the fortress gate, thorns on the ridge, embers sliding down the lava falls; the damned, cages and bundles of skulls on the hooks, gargoyles on the walls, the charred on the ground.
- **Wreckshore:** a storm cloud slides in front of the moon, veils of rain sweep across the sea, whitecaps run over the water; rigging and a hanged man on the wreck’s yard, spray at the cliff; on the beach the skeleton of a stranded sea monster, a gibbet cage and a rusty anchor, in the foreground a drowned man’s hand on the rock.
- **Field of the Fallen:** smoke drifts in streaks across the sun, crows circle above the battlefield; the siege towers burn and smoke, the impaled stand on the hill and among the spears, crows perch on the banner poles, the banners flap in the wind.
- **Frostfang Pass:** plumes of snow blow off the peaks, a wall of ice holds a trapped giant with a raised fist; icicles on the border tower, the frozen dead in the snow, spears with skulls as boundary marks. The pale sun sits higher and hides behind the peaks less often.
- **Bone Wastes:** streaks of dust before the red sun, vultures high above, veils of sand blowing off the dune crests; the titan’s skeleton is rebuilt – a curving spine with ribs arching over it, a horned skull with embers in its eye socket and a gaping jaw, half buried in sand – beside a sunken temple; vultures on the obelisks, sun-dried crucified bodies on stake crosses.
- **Wyrm’s Hoard:** now and then, deep in the dragon skull’s maw, a pair of slit-pupilled eyes slowly opens; the skull catches the glow of the gold, the gold mounds are shaded instead of flat yellow and glitter, shed scale plates lie between them.
- **Star-Sundered Spire:** the rifts in the sky pulse, behind them a distant eye stares out of the void; the shattered tower stands out from the sky with a violet rim light and is rooted on a rocky base in the abyss rim, the brass telescope is gone, crystals grow from the floating rocks; among the pillars a shattered armillary sphere and the remains of the sorcerer.
- **Fixed:** the foreground no longer reaches into the arena (the spears on the Field of the Fallen covered legs, as did the Bone Wastes’ rib and the Wyrm’s Hoard’s stalagmites; in the Star-Sundered Spire rocks floated right in the middle of the fight; rocks and posts in the Frostfang Pass, the Wreckshore and Blightholm reached the feet). The spire’s tower floated above the abyss rim and vanished into the sky, so its telescope seemed to hang in mid-air. The blood moon now also tints the sun or moon in the Frostfang Pass and the Bone Wastes (its position now comes straight from the backdrop); the ghost light in the Deadmire’s sunken tower got lost while baking; the Infernal Keep’s lava falls were painted over by the rock ridge; a dark disc over the Crowgraves’ crescent moon hid the sky and the moonlight.

#### v0.7.13 – Shattered Realms: The Heavyweights

All thirteen heavyweights are drawn anew: more menacing, more detailed and free of rendering glitches. Hitboxes, reach, timing and tactics stay untouched.
- **A new frame:** hunched beneath a hump, the head sunk between the shoulders; chest muscles, a belly fold and knuckles on the fists. The heads are larger and carry a heavy brow, ember eyes, tusks and horns. As with the bosses, the sprite generator refines every image with rim light, shadow edges, softened colour steps, grain and a coloured outline.
- **Each wears its realm upon its body:** the Brood with a crested helm, scars and a chain strap; the Mouldering Giant with antlers of branches, bark furrows, a glowing hollow in its chest and toadstools on its hump; the Bog Troll with warts and a mane of moss; the Orc Warlord with a trophy skull; the Horned Butcher with ember cracks and bone spikes; the Gravedigger with a leather apron and a lantern; the Blight Colossus with boils and a stitched belly; the Barnacle Brute with barnacle crusts and kelp hair; the Frost Ogre with an icicle beard and ice spikes; the Bone Colossus with a ribcage and spinal spikes; the Hoard Golem with a crown, a crust of coins and a gem; the Void Colossus with plate seams, constellations and a rune core.
- **Weapons:** cleavers with notches, a hanging hole and blood (the Warlord’s with saw teeth), the Butcher’s double axe with crescent blades wreathed in flame, clubs with branch stubs, ice thorns or knuckled bone, a gold bar or a crystal, the anchor hung with kelp, the shovel rusted, the boathook wrapped in rope.
- **Carrion Steed:** a narrower saddle cloth that bares the ribs, and a ragged tail of several strands. Valdrek’s warhorse stays as it was.
- **Fixed:** the back pieces (boils, lantern, barnacles, snow caps, vertebrae) hid almost entirely behind the body and showed only as stray pixels; now they grow from the hump. The Hoard Golem’s lump of gold no longer floats above its shoulder, the pauldron of Brood and Warlord no longer looks like a row of teeth beneath the visor, and the flame axe reads as an axe. The sprite generator now reports missing palette colours instead of silently painting them magenta.

#### v0.7.12 – Shattered Realms: Ashes to Ashes

Progress can now be reset from within the game.
- **Reset progress …** in the options (from the main menu only, not while paused) opens a screen of its own with a warning: **Export a backup** (the same file as in the Hall of Legends and the statistics), **Erase statistics**, **Clear the Hall of Legends** (the record on the title screen too) and **Erase all progress** (also unlocked NG+ tiers and starting tier, the true ending, the runestone and the gold hint).
- Every erasure asks in red first, “No, keep it” is preselected, ESC backs out. Entries with nothing to erase are dimmed.
- Settings, key bindings, the chosen barbarian and the last name entered are kept.

#### v0.7.11 – Shattered Realms: The Lords Awaken

The bosses loom larger: drawn in finer detail, with more atmosphere in the fight, a new entrance and a health bar of their own. Mechanics, hitboxes and tactics stay untouched.
- **Finer boss sprites:** the sprite generator now refines every boss image without touching its outline: rim light from the upper right, shadow edges, softened colour steps, stone, fur and scale grain, a coloured outer contour. On top of that, handwork for each lord: moss, chips, arm joints and fingers on the Blood Idol; joints, bristles and chitin bands on the Brood Queen; scales, brows and gill frills on the hydra heads, belly plates on their necks; a skull seam and bony joints on Vharog; plate rims on Azhul; ears and noses on the rats; folds and kelp on Draugmar; a plume in a brass socket, a visor and a heavier mane on Valdrek; a solid beard on Hrimgar; armoured rings on the Dune Maw; brighter scales, scalloped wings and an ember ring around the eye on Ignareth; a hooded face, folds and a star crown on Malakar. **Baal** now bears chest muscles, ember veins, an angular face with tusks, shoulder spikes and scalloped wings; his throne carries horns, rows of skulls, chains and a burning rune; his colossus shows rib arches and embers in the open chest.
- **Wrath in phase two:** its own colours now also for the Brood Queen, the hydra heads, Vharog, Azhul’s soul, the running rats and Valdrek’s banner; Vharog’s eyes glow (red in phase two).
- **Arena light and aura:** every boss bathes the arena edges in its colour (blood red, venom violet, mire green, ghost teal, frost blue, star violet …), stronger and flickering in the second phase. Behind the boss glows a halo, beneath it lies a ground shadow, and each realm sends its particles: embers, spores, swamp bubbles, dust, ghostlights, plague flies, spray, rust sparks, snow, sand and stardust.
- **Entrance and death:** cinema bars for the entrance and the death throes; the title card carries ornate lines, spikes and a crest diamond in the boss’s colour. A phase shift sends a burst of light and two rings across the arena; in the death throes, beams tear from the body.
- **Boss health bar:** a crest with the boss’s portrait, fill and frame in its colour, runes at the phase marks (they go dark once passed), spikes at both ends and, from the second phase on, a wandering ember sheen.
- **Fixed:** eyes and glows now shake together with the boss (they used to jitter on their own); the Blood Idol’s eyes sink with it in its death throes and go dark the moment it slumps; the Brood Queen’s eyes stay on her head when she faces left; the Dune Maw’s eyes no longer drift while it surfaces; Azhul’s soul flashes when struck; hydra heads rise behind the water instead of in front of it; Vharog’s charge glow dies with him; a stray white pixel in the fire breath is gone; Vharog’s shriek leaves the sprite’s mouth; the glow of Baal’s eyes and orb hand sits on the throne sprite; Baal’s fists shake with his torso and arms. In the generator: Ignareth’s tail tip, Valdrek’s lance tip and the fallen banner are no longer clipped; Malakar’s crown sits on his hood instead of floating above it; Hrimgar’s beard no longer lets the background show through; the anchor ball, Malakar’s crystal and the arcane orbs are lit from the upper right; Baal’s seated arm catches the light; three variant tones that did nothing (Valdrek’s and Ignareth’s wrath, the glowing anchor) now take effect. Under `file://`, the boss silhouettes above the gates are now guarded against unreadable images.

#### v0.7.10 – Shattered Realms: The Long Chronicle

The chronicle of ages now tells the whole story of the game.
- **Every version with key points:** all 40 versions from v0.1 to today with three to five short points, the early days included; nothing is trimmed any more.
- **An opening line per update:** beneath every update heading, a sentence about what it brought.
- **Faster leafing:** **←/→** leaps from update to update (controller: d-pad or **LB/RB**), **PgUp/PgDn** turns a page, **Home/End** jumps to the start or the end; the hint line names the keys.

#### v0.7.9 – Shattered Realms: The Book of Thirteen Realms

The Shattered Realms are complete: the Book of the Fallen, the Hall of Legends and the credits now know all thirteen realms.
- **Book of the Fallen:** the bestiary (52 foes) and the bosses (13) leaf across three pages – the old realms, then four Shattered Realms each; **↑/↓** or ◀ ▶. Fate lists deaths per realm in tighter rows and your **most travelled path**.
- **New counters:** realms entered (x / 11), false gates followed, gates recast; “The Lords’ Undoing” with souls sealed, rats crushed and rallies won; each barbarian’s **favourite realm**. Older saves count a realm as entered if its boss has been fought.
- **Hall of Legends with paths:** three coloured dots per entry, the realm names under the mouse pointer. Export format `version: 3`; older files without a path still import fine.
- **Credits:** the boss parade shows every boss of the run across all NG+ tiers, each run with its own heading (also after resuming at a runestone).

#### v0.7.8 – Shattered Realms: Gold and Stars

Two more Shattered Realms open behind the gates – nine of the eleven middle realms are now on offer.
- **The Wyrm’s Hoard:** drakeling (hoard thief – steals gold and flees to the edge), scaleguard (wyrmcall), wyrmspeaker (scale blessing – a kick breaks it) and hoard golem (heals on coins lying about). Scenery with mountains of gold and a dragon skull, deep brass.
- **Ignareth, the Ashwing:** her scales turn every blow – when she rears to breathe, roll beneath her belly. Phase 2: flight, fire rain, a crashing landing, then her belly lies bare.
- **The Star-Sundered Spire:** void stalker (blinks into your back), rune sentinel (charges its shield – kick, don’t hack), starseer (gravity orb) and void colossus (time-binding). Scenery with a shattered observatory and floating crystals, glass harmonica and a ticking clock.
- **Malakar, the Star-Eater:** the rally – strike his arcane orbs back until he misses and the barrier breaks. Phase 2 with two false images; only the true one casts a shadow.
- **Objects and incidents:** dragon egg (gold and rage, or a drakeling hatches) and rune mirror (throws projectiles back), wyrm’s shadow and time rift; during a gold rush drakelings also steal coins on the ground, and blood-moon waves bring no time rift.
- Test parameters `?boss=lair`, `?boss=spire`, `?prop=egg`, `?prop=mirror`, `?incident=wyrmshadow`, `?incident=timerift`; four new music themes with their WAV exports.

#### v0.7.7 – Shattered Realms: Ice and Sand

Two more Shattered Realms open behind the gates, their lords as large sprite bosses.
- **The Frostfang Pass:** peak harpy (the first flying foe – swoop, in the air only a jumping slash reaches her), frostwarden (freezes his shield to the ground – leap into his back), rimeshaman (frost and rime) and frost ogre (snow roller). Scenery with a border tower, a rope bridge and driving snow, alphorn and throat singing.
- **Hrimgar, the Frost Jarl:** blows only scratch his ice armour – any whirl shatters it. Perfect blocks against the club and the ice wights give rage. Phase 2 brings a blizzard, wind and falling rocks.
- **The Bone Wastes:** dune stalker (sand leap, hits you mid-jump too), sun legionnaire (glare shield), dust conjurer (dust devils) and bone colossus (reassembles – kick the skull away). Scenery with a titan's skeleton and a red sun, frame drum and reed flute.
- **The Dune Maw:** it feels every step – stand still and it listens with its maw agape; an Earthsplitter lures it to the impact point. Phase 2 brings a sandstorm and arcs across the arena.
- **New afflictions and forces:** frost (stacks until you freeze), slippery ice, wind, glare, a narrow view in sandstorm and blizzard.
- **Objects and incidents:** ice sheet (skid, thaws into a pool) and bone mound (fan of splinters), avalanche and sandstorm; in the pass an earthquake shakes rocks loose, in the wastes it shakes the dune stalkers out, and the hunt stays away from the pass.
- Test parameters `?boss=pass`, `?boss=desert`, `?prop=ice`, `?prop=bones`, `?incident=avalanche`, `?incident=sandstorm`; four new music themes with their WAV exports.

#### v0.7.6 – Shattered Realms: Tactics Matter

Every boss reviewed: hacking away blindly now makes for a long fight – the tactic is the way.
- **Tough bosses:** Azhul's flesh (×0.45), Draugmar (×0.3 unless snagged or parried), Valdrek in the saddle (×0.25) and on foot while his banner stands (×0.4), Baal's sealed heart (×0.25, ×1.5 once sunk) and the Brood Queen on the ground (×0.15). A short cue shows the blow barely bites.
- **Azhul:** a caged soul returns to brittle flesh (full damage for 5 s), and the defenceless soul takes ×2.5.
- **Mire Hydra:** a bite that lands or is merely blocked no longer opens a window – only a stuck head does (a miss or a perfect block).
- **Fixed:** Azhul's soul failed to heal at a phase threshold (50%, in Nightmare also 25%); bleeding on a boss struck the wrong spot when its hit zones changed; if a Rat King fell below the unchaining threshold in Nightmare, the next hit raised his health back up.

#### v0.7.5 – Shattered Realms: Surf and Banner

Two more Shattered Realms open behind the gates – and their lords arrive straight away in large sprite form.
- **The Wreckshore:** reefclaw (shells up – kick it onto its back), wrecker (hurls his hatch cover flat across the ground), harpooner (hauls you in on the line) and barnacle brute (chokehold – hammer kick to break free). Scenery with a wreck, a lighthouse and sheet lightning, a shanty with the surf.
- **Draugmar, the Drowned Captain:** duck beneath his anchor swing and the anchor snags in the wreck while he tugs at the chain, defenceless. Phase 2 brings a storm with flood waves and lightning that runs down the chain into him.
- **The Field of the Fallen:** fallen berserker (a last charge after the killing blow), phantom legionnaire (shield wall – the Earthsplitter splits it), siege archer (arrow rain into a marked band) and carrion steed (rear hoof, rearing). Scenery beneath a blood-red sun, marching drum and fanfare.
- **Valdrek, the Undying Marshal:** only a perfect block against his lance charge unhorses him. On foot he plants a banner that raises the fallen – kick it down.
- **Objects and incidents:** tide pool (douses fire, conducts lightning) and abandoned catapult, storm surge and arrow hail.
- **Integration:** echoes of both bosses (ghostly anchor swing, ghost rider), soul and echo colours, affix exclusions (Vengeful, Ironclad), 31 new sprite sheets with wrath variants, four new music themes with WAV export.

#### v0.7.4 – Shattered Realms: Crypt and Knot

The lords of the first two Shattered Realms take on their true shapes.
- **Azhul, the Crypt King**, as a sprite sheet of his own: a dead king a good 250 units tall beneath a rusted spiked crown, with spiked pauldrons, a broken breastplate full of soul-light, a torn cloak, a notched greatsword and a raven on his shoulder. His soul flies as a glowing skull.
- **The Rat King** as a sheet of his own: a hunched mound of rats with a plague mask, a crown of bone and arms made of rat bodies – in three fixed sizes for the split. Rats knocked loose, the rat carpet and the rat tide now run as sprites.
- **Bigger and deadlier:** both bosses are about 1.3 times their former size; hit zones, combo and scythe reach, the leap's landing and the coffins grow with them.
- **Wrath in phase 2:** Azhul's soulfire and cloak hem glow white-green, the Rat King's eyes and mask cracks a venomous yellow.
- **Fixed:** stars circle the stunned Brood Queen and Baal again.

#### v0.7.3 – Shattered Realms: Crows and Plague

Behind the gates wait the first two Shattered Realms – they fit any middle place on the road.
- **The Crowgraves:** gravehound (pack howl), phantom knight (incorporeal, only a kick makes him solid), banshee (her wail steals fury, through your guard) and gravedigger (pits that hold you and trap foes). Scenery with a chapel, mausoleums and grave lanterns, a theme of its own with organ and music box.
- **Azhul, the Crypt King:** his soul flees to a glowing sarcophagus – a kick slams the lid and it lies defenceless, otherwise it rises in new flesh. Phase 2 with the death bell, a feint and a scythe sweep.
- **Blightholm:** plague rat (blighting bite, in pairs on Hard), plague warden (barricades against missiles and foes), plague doctor (miasma that follows you) and blight colossus (bloated belly – kick him into the others). Scenery with timber houses, plague crosses, a gallows and a corpse cart.
- **The Rat King:** rats knocked loose crawl back and heal him – Earthsplitter, earth rift, whirls and the binding circle hold them off. In phase 2 he tears into two kings who join again after 10 s.
- **Blight:** a new affliction that halves all healing; the Warding Sigil and Salamander Hide work against it, a pyre burns it away. A line beside your supplies shows blight, poison, fire, bleeding and webs with their remaining time.
- **Objects and incidents:** death bell and pyre, gravebreak and rat tide. Fog becomes grave mist in the graveyard, the plague leaves blight pools in Blightholm, sieges bring double barricades there.
- **Integration:** echoes of both bosses (ghostly hand, plague cloud), soul and echo colours, affix exclusions (vengeful, shrouded, commanding), the Book of the Fallen with tighter rows for seven realms, 24 new sprite sheets, four new music themes with WAV export.

#### v0.7.2 – Shattered Realms: choosing the portal

The road through Baal's realms is no longer drawn for you. The new “SHATTERED REALMS” update begins with the portal system – still with the three familiar middle realms, ready for new ones.
- **Two gates after every boss:** beside the merchant stand two gates with a preview and a plaque bearing the realm's name and its boss's silhouette. The realm you choose comes next; after the second boss you decide between the remaining two, then a single gate is left. The Blood Ruins stay first, the Infernal Keep last, and no realm comes twice.
- **New ground first:** the gates favour realms the run has not yet entered, across every NG+ tier.
- **Bone die before the gates:** once per merchant, a different pair of gates (**R** / RB).
- **Depth and reward by place:** bosses far from their usual place grow tougher or weaker (×0.85 / ×1.0 / ×1.15, measured against their usual place, speed eased). Score and gold follow the place in the pass; the total stays the same.
- **Baal's Dream: false portals instead of distorted realms.** One gate lies and leads into a third realm; on the heartbeat its preview flickers into the true destination, and the banner reveals the deception afterwards.
- **The road matters:** the echoes of unchained bosses and Baal's last form follow the road you took; hell mixes foes, objects and reinforcements from the realms of this pass.
- The **runestone** keeps the road, the offer of gates, the false portal, the die and the realms entered; older runestones still load. The pause menu names the realms behind the gates.
- New test parameters `?portals=`, `?lie=`, `?visited=`, `?depth=`; `?realms=` works on every tier. Dev menu: false portal on/off. Ribbon “SHATTERED REALMS UPDATE”, a new group in the chronicle of ages.

#### v0.7.1 – Blood & Claw: Rhazka, the Clawbeast

The fourth of the band: a pit fighter from the Black Deeps who tore herself free of the orcs' chains.
- **Rhazka, the Clawbeast:** a wild mane, blue war paint, twin steel claws on her broken shackles. Her **claw strike** cuts twice (2 × 9, 0.34 s, reach 55). New sprite sheet `clawer.png` with an ice-blue glow variant, her own sounds for claws, drill, dive and impaling, a high, snarling voice.
- **Bleed and frenzy:** every cut bleeds for 2 s (3 damage/s, through any armour, bosses included), a drop of blood gives the foe away. Every combo tier makes her 5% faster, up to +20%.
- The **rending whirl** drills 260 px straight across the arena and is deflected by walls, columns, charging brutes and shields; the **raptor dive** plunges at a slant onto a marked landing point and **impales** the foe there (×3 damage, 2.2 s stun).
- **Rhazka's shadow** (Nightmare): a double cut that makes you bleed, and a rending whirl straight across the arena.
- Barbarian choice with four cards (**1–4**), Rhazka on the title screen, a claw icon in the Hall of Legends, “Rhazka's claws” in the Book of the Fallen (impaled, bled out).
- Polish for Vesh’kar and Rhazka: the status screen shows the barbarian's **fighting art** (hex burst, bleed, frenzy) and the claw strike as “2 × 9”; the rending whirl is deflected by Vharog's bone shield and the Blood Idol's stone and drills only half as far in the Spider Queen's ground web; with Magma Crater the binding circle burns, and with quicksand it never slows below 40%; the raptor dive topples columns in the direction of the dive. The dev menu switches barbarians mid-run.

#### v0.7.0 – Blood & Claw: Vesh’kar, the Bloodcaller

A third barbarian enters the arena – no archer, but a hexer who curses the horde and drags it to him.
- **Vesh’kar, the Bloodcaller:** a ram skull for a mask, a bone staff crowned with a blood crystal; his strike reaches furthest (90) but hits lightly (14). New sprite sheet `hexer.png` with its glow variant, his own sounds for staff, hex mark, hex burst, soul vortex and blood ward, and the deepest voice.
- **Hex mark and soul harvest:** every hit sets a mark, the third one bursts through armour and poise (+25 damage, breaks *ironclad*, halts regeneration) and grants fury. A mark seeps through shields – only the hell knight's embers devour it. It works on bosses too, as soon as a blow truly lands.
- **Soul vortex** drags foes in instead of hurling them away; **blood ward** leaves a binding circle that slows them for 3 s, drags out their wind-up and forbids leaping, burrowing and evasive hops.
- **Vesh’kar's shadow** (Nightmare): the shadow hex and a soul vortex that drags you in; Vesh’kar's third mark breaks his guard.
- Barbarian choice with three cards, Vesh’kar on the title screen, a staff icon in the Hall of Legends, “Vesh’kar's blood magic” in the Book of the Fallen (hexes burst, wards drawn).

#### v0.6.9 – Ashes & Dreams: The Crush

- **The crush:** melee foes stuck behind an ally jostle according to their role – the jam in the corner breaks up, and heavies make it to the front as well.
- **Lungers** vault over the one in front; struck in mid-air they crash down and reel for a second.
- **Heavies** shove smaller kin aside without damage; the one shoved staggers briefly and any blow he had begun is cancelled.
- **Shield bearers** hold the line, passable only by lungers. At most one move per side every 6 s (Normal), 3.5 s (Hard) or 2.5 s (Nightmare); waves only.

#### v0.6.8 – Ashes & Dreams: The Chronicle

- **Chronicle of Ages:** the version badge on the title logo can be clicked (hovering shows a golden frame and a hint) and opens a window with the version history in brief – grouped by update, the latest with key points, older ones a line each, with a scroll bar.
- In the main menu **N** (controller: **View / Create**) opens the chronicle as well; the hint line names the key.

#### v0.6.7 – Ashes & Dreams: The Blood Idol Reawakened

The first boss is no longer a block of stone you merely kick skulls at.
- **Seal break:** every skull you kick back cracks the seal on its chest. On the third crack the idol slumps forward, the seal gapes open in a glowing wound, and for a little over 3 seconds **blades, whirlwinds and the Earthsplitter** strike in full – until the seal closes again.
- **Blood sickle:** it winds up across its chest and hurls a sickle of blood through the arena at head height – **duck**, roll or leap over it. In phase 2 a second one follows along the ground: duck first, then jump.
- **Phase 2 – it tears free:** every few seconds the idol grinds forward on its plinth and narrows the arena (down to 300 px); every skull you kick back drives it back a step. Pressed to the wall, it strikes faster.
- **Blood pilgrims:** in phase 2 pairs of shieldless cultists keep marching from the left edge towards the idol. Whoever reaches it kneels and offers itself up – the idol heals 5 % (never past the phase threshold). A single blow breaks the offering.
- New poses from the sprite generator: the idol slumped forward with its seal torn open, arm poses for the blood sickle.

#### v0.6.6 – Ashes & Dreams: Blade and Butcher

Korvan and Grakhul no longer differ in their strike alone.
- **Korvan, the duellist:** **riposte** after a perfect block (double damage, breaks shields), **blade chain** (every third landed slash in a row becomes a far-reaching lunge), **blade storm** (5 swift hits at full stride) and **falling blade** (a smaller Earthsplitter, ready again after just 5 s).
- **Grakhul, the unstoppable:** **iron will** (blows taken mid-swing do not stop the axe, −30% damage), **shieldsplitter** (two axe blows break a shield), **slaughter mill** (stands firm, wide ring, a final blow fells everyone) and **Earthrift** (a shockwave along the ground, 10 s cooldown).
- The Shadow Barbarian whirls in the form of his original; riposte and shieldsplitter break his guard as well.
- Barbarian selection, controls overview and status screen show the traits; the Book of the Fallen counts ripostes, lunges, cleaved shields, blows shrugged off and Earthrift hits.
- Stormwhirl now grants every whirl one more hit (instead of a flat four).

#### v0.6.5 – Ashes & Dreams: fine-tuning fortune

- **Baal's Wager is mandatory on Nightmare:** declining is sealed, the wave begins after 3 s.
- **Formations made visible:** a symbol beside the wave number; the pause menu names the omen, the formation and the affixes of the champions on the field.
- **Archers and guards avoid arena objects**, leapers and heavies do not.
- Nightmare waves with the Shadow Barbarian get a budget of three great surprises – incident included.
- An incident waiting for a night terror or pincer strike comes with the last foe at the latest; the end of the wave waits for it.
- Developer mode: new “Fortune” tab (incident, arena object, affix).

#### v0.6.4 – Ashes & Dreams: arena objects

- **Arena objects** from wave 3, rolled anew every wave: Crumbling Column (Blood Ruins), Thornbush (Blackwood), Quicksand (Deadmire), Powder Keg (Black Deeps), Lava Fissure (Infernal Keep); in the Keep, objects of earlier realms as well.
- Above all, targets for your kick: topple columns, kick foes into thorns and quicksand, roll kegs into the pack. The Earthsplitter topples columns and sends kegs rolling.
- Per tier: Normal 1 object with half damage to the barbarian, Hard 1–2, Nightmare 2 – there foes trigger them too, and the lava fissure bursts to the heartbeat.
- Environment kills: +50% points, lines of their own, statistics row “Slain by the arena”.
- Test parameter `?prop=`.

#### v0.6.3 – Ashes & Dreams: incidents and Baal's Wager

- **Incidents:** unannounced, in the middle of a wave – Reinforcements, Gold Wraith, Blood Altar and per realm Root Upheaval, Bog Gas, Cave-in, Rain of Fire and Lava Surge; chance per tier 20 / 25 / 35%, part of the surprise budget.
- **Five new wave events:** Plague, Night of Champions, Earthquake (on Nightmare to the heartbeat), Gold Rush and **Baal's Wager** – an omen choice before the wave: more damage for double gold and one more gift. The bag grows to eleven events.
- Three new pairs for the Double Omen.
- New statistics group “Fortune”: incidents, gold wraiths, wagers.
- Test parameters `?incident=` and `?event=wager`.

#### v0.6.2 – Ashes & Dreams: champion affixes

- **Champion affixes:** nine random extra rules for champions – Vampiric, Vengeful, Swift, Ironclad, Summoner, Blazing, Shrouded, Commanding, Thorned – each with its own colour, a name line above the health bar and exclusions by trait.
- Normal: a **marked champion** in every wave from wave 6; Hard: one affix, every fourth champion two; Nightmare: two.
- Each affix +50% gold and +100 points; new statistics line “Affixed champions slain”.
- Test parameter `?affix=`.

#### v0.6.1 – Ashes & Dreams: rolled waves

- **Events per tier:** Hard and Nightmare are struck more often in waves 6–20 (second to fourth wave 35% or 50% each, at most two per region), from wave 21 at 50% or 60%; Normal stays as it was.
- **Double Omen (Nightmare):** from wave 21 two compatible events at once, both rewards.
- **Surprises in measure:** every wave bears one (Normal) or two great surprises; the Shadow Barbarian counts.
- **Rolled waves:** combat roles spread per tier, the wave themes Pack and Strays, five formations (Trickle, Twin Gates, Surge, Flank, Ambush); on Hard the pincer strike rests during an ambush.
- Waves that introduce a new foe only get events that allow every foe – now in the Infernal Keep too.
- Test parameters `?formation=`, `?theme=` and `?event=bloodmoon,fog`.

#### v0.6.0 – Ashes & Dreams: Hard and Nightmare with faces of their own

This major update gathers v0.5.8–v0.5.13: the two New Game+ tiers no longer differ only in numbers, but in their rules.

- **Hard – the Night of Ash:** ash walkers rise from the fallen, lightning strikes, the Blood Ruins have awakened traits and all other foes a sharpened stage, the horde attacks in pincer strikes.
- **Nightmare – Baal's Dream:** shuffled realms, foreign souls, pulse strike and night terror, the heartbeat of the horde, the Shadow Barbarian and tainted boons with curses.
- **Bosses:** awakened on Hard and Nightmare, and on Nightmare unchained as well, with the echo of the previous boss.
- **Faces of the tiers:** story scenes, banners, backdrops and tunings of the music of their own.
- **New in v0.6.0:** an **NG+** tab in the Book of the Fallen with seven counters for the new rules (ash walkers, ash heaps, lightning kills, pincer strikes, pulse strikes, Shadow Barbarians, tainted boons); the “ASHES & DREAMS UPDATE” banner.

#### v0.5.13 – Chronicle of Scars: ash and dream

- **Nightmare boons (Nightmare):** in every ordinary boon choice there is a 30% chance of a tainted card – double effect, but one of ten curses until the end of the run. Curses in the Chronicle of Scars; test parameter `?taint=1`.
- **Story scenes** on entering Hard (“The Night of Ash”) and Nightmare (“Baal's Dream”).
- **Hard:** realm banners “… in ashes”, bleached backdrops veiled in grey, realm themes a semitone lower, a muffled death knell.
- **Nightmare:** desaturated backdrops with a tinge of blood and red mist, detuned realm themes, the music falls silent during the night terror.

#### v0.5.12 – Chronicle of Scars: the Shadow Barbarian

- **Shadow Barbarian (Nightmare):** a black likeness of your chosen barbarian with his slashes, kick, block including the perfect block, dodge roll and, in the Infernal Keep, the whirl – once per realm after the first, halfway through the third or fourth wave. He fights outside the attack tokens, reads your block, roll and landing and salutes after a full hit. A kick breaks his block. Reward: gold like a champion and an extra boon choice. In Baal's last form he stands at his side one final time.
- The Bestiary lists him under “Baal's Dream”.
- Test parameter `?shadow=1`.

#### v0.5.11 – Chronicle of Scars: awakened and unchained

- **Awakened bosses (Hard, Nightmare):** the second phase starts at 60% (Baal 75% / 40%), the banner reads “PHASE 2 · AWAKENED”, and each boss has a new trick – spiked balls in phase 1, a web where the queen lands, a fourth hydra head, a shriek after the wall crash, lava while Baal is still enthroned.
- **Unchained bosses (Nightmare):** a third phase at a quarter of their health; the echo of the last boss you slew fights along on the heartbeat (ground wave, web, poison pool, falling rock or fire pillar). In his last form Baal calls all four echoes in turn.

#### v0.5.10 – Chronicle of Scars: Baal's dream

- **Distorted realms (Nightmare):** the Blackwood, the Deadmire and the Black Deeps come in a shuffled order, with “Dream of the …” banners.
- **Foreign souls (Nightmare):** every kind of foe carries the trait of another of the same role; a rune on first sight, a shimmer in the colour of its home realm.
- **Pulse strike (Nightmare):** blows on the heartbeat deal ×1.5 damage (bosses ×1.25).
- **Night terror (Nightmare):** every 16 s your sight closes in for 2 s, announced by a doubled heartbeat.
- The runestone keeps the realm order and the souls; test parameters `?realms=…` and `?soul=…`.

#### v0.5.9 – Chronicle of Scars: the ash night

- **Ash walkers (Hard):** slain foes sometimes leave a smouldering ash heap, and after 3 s a grey ash walker rises from it – a kick, the Earthsplitter or a roll snuffs it out and grants rage.
- **Lightning strikes (Hard):** the heat lightning comes down – pale blue warning rings, then the bolt strikes barbarian and foes alike; lightning kills are worth +50% points, and a bolt in an ash heap wakes the ash walker at once.
- **Awakened Blood Ruins (Hard, Nightmare):** ghoul (corpse eater), cultist (blood offering), skeleton archer (volley) and brood (chain blow) get traits of their own.
- **Sharpened traits (Hard, Nightmare):** all 16 other traits get a harder stage.
- Test parameter `?ashen=1`: on Hard every ordinary foe leaves an ash heap.

#### v0.5.8 – Chronicle of Scars: every tier a foe of its own

- **Enemy AI per tier:** the breather after a hit, patience before sitting out your block, red blows against a blocker, chasing after a roll, shots into your back, the rhythm of blows and which side foes appear on now have their own values on Normal, Hard and Nightmare. Normal becomes a little more forgiving; Hard keeps the previous behaviour.
- **Pincer strike (Hard):** two melee foes wind up from both sides at once – announced by red warning rings beneath both, a flickering line on the ground and a hiss.
- **Heartbeat of the horde (Nightmare):** on every heartbeat one more foe attacks.
- Test parameter `?ai=0` to `?ai=2`: enemy AI of another tier.

#### v0.5.7 – Chronicle of Scars: no refuge in the air

- **Waiting for the landing:** when the barbarian leaps, melee foes no longer swing at empty air – they wait and time their blow to strike as he lands. The “!” appears just before: block or roll once you touch down.
- **Leapers follow you up:** ghouls, werewolves and their kin match their pounce to the barbarian’s height; the blows of the heavies reach higher.
- **Marksmen aim high:** arrows, spears and venom fly to where the barbarian will be when they arrive. Against a grounded barbarian they still fly flat – ducking still works.
- **The double jump has a price:** it drains as much stamina as a roll (it is never denied), stamina does not recover in mid-air, and the barbarian is bound for a heartbeat after landing. Unleash the Earthsplitter from it and the stamina returns; in boss fights it is free.
- Ground waves, sweeps, pools and stomps can still be leapt over.

#### v0.5.6 – Chronicle of Scars: foes read the fight

- **Waiting out the guard:** hold your guard for long and foes stop hammering it blindly – melee foes wait for the opening and lunge in the moment it drops; after a short while they strike anyway.
- **Heavies break through:** against a blocking barbarian they wind up the red, unblockable blow more often (only from the waves that bring red blows).
- **Pressing the attack:** leapers seize the end of a roll and strike at once.
- **Cannier marksmen:** archers and throwers keep behind their own melee kin, give ground before a charge (until their backs hit the edge) and loose faster when you turn your back on them.
- **Battle director:** after a full hit and while your life runs low, one attacker fewer presses in for a moment; whoever dominates untouched with a long combo draws one more.

#### v0.5.5 – Chronicle of Scars: foes close in

- **Pincers, not a pile:** melee foes prefer to strike from the side where no one is attacking, and new foes rather emerge where fewer stand.
- **Room to breathe:** foes on the same side no longer stand inside each other; whoever may attack shoulders past those who wait.
- **Staggered assaults:** two melee blows never begin in the same instant.
- **Lurking at a distance:** foes who are not attacking wait beyond the reach of the Earthshaker and fall back there swiftly after their own strike – one kick no longer catches the whole pack.

#### v0.5.4 – Chronicle of Scars: status screen, runestone and statistics

- **Runestone:** after every boss and at the start of every New Game+ your run is saved. Once after death (Game over → Rise at the runestone) and once after quitting (Pause → Save & quit, main menu → Continue) you pick up again at the merchant. A banner, a confirmation and notes in the main menu and on the game over screen point out that each return works only once.
- **Status screen** (Pause → Status): on the left your barbarian with health, gold, wave, foes slain, difficulty, supplies and active section supplies; on the right four tabs.
- **Attributes:** every combat value at a glance – damage of strike, kick, whirlwind and Earthsplitter, reach, cooldown, damage reduction, blocking, stamina, speed, healing and gold yield. Whatever your boons, gear or supplies have changed glows gold (empowered) or red (weakened).
- **Gear, Blood Boons, Supplies:** every ware you bought, every boon and every supply with its rank and description.
- Navigate with ←/→ or Tab (tabs), ↑/↓, mouse and controller; Esc returns to the pause menu.
- The pause menu is compact again – the boon and gear lists have moved to the status screen.
- **Statistics** (“Book of the Fallen”, main menu after your first finished run): lasting counters across all runs in seven tabs – Chronicle with records, Battle (including damage, strikes, kicks, blocks, evasions), Bestiary (all 20 kinds of foe), Fate (where you fall, your nemesis, omens), Bosses (fights, win rate, best time, defeats, Baal per tier; unknown bosses pixelated), Barbarians and Spoils. Test runs never count; older saves take their records from the Hall of Legends. Exporting and importing the Hall of Legends carries the statistics along.
- **Atmosphere per tier:** Hard with falling ash, a pallid veil, heat lightning and rolling thunder, Nightmare with black ash, rising embers, blood mist, blood-red light and darkness that throbs with a heartbeat.

#### v0.5.3 – Bazaar of the Damned: merchant tabs, fully rebindable controls, controller support

**New wares, more ranks, higher prices**
- **12 new wares:** Stoneskin Salve, Crow’s Coin and Bloodlust Draught as supplies until the next merchant; Iron Spurs, Iron Lungs and Vampire Fang in the armory; Whirling Chain, Duelist’s Ring and Field Surgeon’s Kit among the arcana; Headsman’s Brand, Crown of Wrath and Oath of the Unbroken among the infernal wares.
- **More ranks:** armory and arcana wares have 5 ranks instead of 3 (still one more per NG+ level in New Game+), the Potion Belt 3, the Raven Wing 4; Hellforged Steel and Thornmail 3, Undying Embers 2.
- **Higher prices:** every ware costs about 25% more; Chainmail now stacks multiplicatively.
- **Scrolling ware list:** tabs with more than 7 wares scroll, **1–9** picks directly.
- Headsman’s Stroke and Butcher’s Frenzy stack with Headsman’s Brand and Crown of Wrath.

**Fully rebindable controls, merchant and gate by mouse, controller support**
- **Rebind everything:** besides the combat actions you can now freely bind merchant/gate (E), bone die (R), pause (P), key bar (H), sound (M), language (T) and CRT filter (C) – mouse buttons included. Only Enter, Esc and the arrow keys stay fixed, so you can never lock yourself out.
- **Key bindings with tabs** (Combat / General, switch with **Tab** or a click); a notice tells you which action a taken key came from. Older saved bindings are filled in without duplicates.
- **Earthsplitter on its own key:** it can also get a key of its own (still after the double jump); ducking in mid-air triggers it as before.
- **Menus follow your movement keys:** rebind movement and the menus come along.
- **Merchant and gate by mouse:** click one and your barbarian walks over, opens the shop or steps through the gate; both light up under the pointer. Leave the shop with a right-click or “Back to the arena” as well.
- Every hint (pause, options, controls, boon choice, merchant) shows your current bindings.
- **Controller support:** gamepads work plug-and-play in combat and in every menu, alongside keyboard and mouse. A new **Controller** control mode with its own freely rebindable bindings; button symbols adapt (Xbox or PlayStation ✕ ○ □ △). A letter picker for the Hall of Legends, rumble on heavy blows (can be switched off), and the game pauses if the pad disconnects.

**Infernal wares and merchant tabs**
- **The shop has tabs:** Supplies, Armory, Arcana and – New Game+ only – Infernal Wares. Switch with **←/→** or a click; each tab remembers its selection.
- **19 new wares:** supplies that last until the next merchant (War Paint, War Horn, Warding Sigil), new gear (Bear Heart, Wolf Treads, Iron Bracers, Salamander Hide), upgrades for potions, whirl and Earthsplitter (Potion Belt, Alchemist's Cauldron, Storm Rune, Quake Stone, Raven Wing) and the Vulture Talon for more gold.
- **Infernal wares for New Game+:** Hellforged Steel, Thornmail, Soul Cage and Undying Embers from NG+1, Forbidden Relic (a rare boon) and Blood Pact from NG+2.
- **New Game+ pays off:** foes drop 1.5 times the gold in NG+1 and twice as much in NG+2, and the merchant already waits before the first wave of every NG+.
- New pixel icons for every ware; active supplies in the HUD; the Earthsplitter cooldown never drops below 2 s.

#### v0.5.2 – Trials of Baal: difficulty tiers and Vharog the Withered

**Vharog the Withered**
- **New boss of the Black Deeps:** **Vharog the Withered**, a gaunt, hunched demon with a skull face, little black horns and a shield of fused bones, takes the place of Kragg the Wallbreaker. The tactic stays: his shield stops every blow from the front, so lure his charge into the wall – stunned, he takes 1.5× damage.
- **Claws and shriek:** a quick claw thrust (blockable) and an overhead claw slam (unblockable, ground waves in phase 2). Crowd him or cling to his back and he **shrieks** you away – announced in red, it drains stamina and knocks you back; a roll slips through it. In phase 2 the shriek wounds as well.
- New hand-pixelled sprite sheet `vharog.png` with 15 poses (walk, claw, slam, shriek, charge, stunned, stagger, death), its own shriek sound, a smaller portrait in the credits boss parade.

**Difficulty tiers**
- Runs are now named **difficulty tiers**: first run **Normal**, NG+1 **Hard**, NG+2 **Nightmare** – shown in the pause menu, the HUD, the NG+ banner and the victory menu.
- **Normal is very beatable:** wave foes with ×0.9 health and ×0.8 damage, fewer red blows, gentler hell waves, +10% healing after every wave and boss, one healing potion to start. Bosses unchanged.
- Hard and Nightmare keep the previous NG+ values; bosses now have their own health and damage factors.
- **New music:** a theme of its own for every region (growing with the waves) and for every boss (tightening with each phase), smooth crossfades, muffled while paused and in menus. **Battle cries** from the barbarian on the whirl and the Earthsplitter.

#### v0.5.1 – Fall of Baal: bosses, an ending, New Game+

**Beasts of Baal: hand-pixelled bosses**
- All five bosses are now **hand-pixelled sprites** from the sprite generator instead of runtime drawings – in the same style as every other monster, with key poses: the Blood Idol (body cracked in phase 2, its own arm for throws and fist slams), the Brood Queen (hanging, stab, walking, leap, stuck), the Hydra heads (closed, open, bite; the great head with a bone crown), Kragg (walk, shield bash, hammer, charge, stunned) and Baal (on the throne, as a warrior, his true form and fists).
- Hit flash, rising from the ground and fading out work without reading the image files, so they also run with a double-click (`file://`); if a sheet is missing, the game draws the boss itself as before.
- The boss parade in the credits shows the new sprites. The generator now supports custom grid sizes for large figures; guides for every boss sheet live in `assets/sprites/guides/`.

**True bosses instead of champions**
- After the fifth wave of every region a **boss fight** of its own in a locked arena, with a full heal beforehand, a wide health bar with phase notches, a tactic tip, a title card, phase changes and its own music. The champion at the end of a region is gone.
- **The Blood Idol** (kick the skulls back, avoid the spiked balls), **the Brood Queen** (jumping strikes, then a ground fight), **the Mire Hydra** (heads bite themselves stuck, a great head with poison breath), **Kragg the Wallbreaker** (steer his charge into the wall) and **Baal** with three phases (kick back his orbs, parry, Earthsplitter the fist and strike the heart).
- New: missiles can be kicked back; rubble, web carpets, egg sacs, poison breath and lava as boss hazards.
- Rare boons and the merchant now follow every boss.

**The game can be beaten**
- The Infernal Keep is no longer endless: waves 21–25, then Baal and **credits** with an epilogue, a parade of the bosses and your statistics.
- **New Game+** up to NG+2: boons, gold, gear and score carry over, foes and bosses grow stronger and more numerous, points count ×1.5 / ×2, boon and ware caps rise per level.
- **True ending** after NG+2: ascend or shatter the throne – two epilogues, a victory screen of their own, a badge on the title screen.
- Hall of Legends: one entry per run (updated in New Game+), crowns for completed runs.
- Test parameters `?boss=<region>`, `?ng=1|2`, `?credits=1|2`.

#### v0.5.0 – Earthsplitter: wave events, traits, double jump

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

#### v0.4.1 – Shop from Hell: merchant, second barbarian, menus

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

#### v0.4.0 – Regions and blood boons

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
