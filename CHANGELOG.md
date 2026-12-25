# Changelog

Alle nennenswerten Änderungen an Schach 9x9. Versionierung folgt [SemVer](https://semver.org/lang/de/).
Generiert aus den Git-Commits via `npm run changelog`.

## [Unreleased]

## [2.10.2] – 2026-12-25

Tag „Ehrliche Karte“. Changes since `v2.10.1`: Fortgesetzte Partien gehen nicht mehr verloren, und die Kampagne zeigt
passende Schwierigkeiten.

### Geändert

- **Kampagne, Schwierigkeit:** Die Angabe passt jetzt zu dem, was in Testpartien herauskam. Der „Nachtreiter-Sturm“ ist
  zum Beispiel schwer statt leicht. Wie stark der Gegner spielt, bestimmt weiter die Stufe in den Einstellungen.
- **Kampagne, Sterne:** In den Kapiteln 7, 8, 10, 13 und 16 sind für den zweiten Stern mehr Züge erlaubt. Vorher war er
  kaum zu schaffen.

### Behoben

- **Weiterspielen:** Eine 8×8-Partie ging verloren, wenn man sie fortsetzte und die Seite ohne Zug wieder schloss.
- **Weiterspielen:** Beim Laden steht nicht mehr kurz eine fremde Partie auf dem Brett.

## [2.10.1] – 2026-12-25

Tag „Sicherer Stand“. Changes since `v2.10.0`: Zurücknehmen, schnelles Klicken und Analyse bringen den Spielstand nicht mehr
durcheinander.

### Behoben

- **Zurücknehmen:** Danach ist alles wieder wie vor dem Zug. Vorher konnten Rochade, Doppelschritt oder En passant
  verloren gehen, und ein Remis durch Wiederholung wurde nicht mehr erkannt.
- **Schnelles Klicken:** Solange ein Zug läuft, beginnt kein zweiter. Vorher konnte eine Seite zweimal ziehen, und beim
  Zurücknehmen, Speichern oder Laden mitten im Zug stimmte der Spielstand nicht mehr.
- **Analyse:** Nach dem Verlassen stimmen die geschlagenen Figuren wieder, und der Computer zieht, wenn er dran ist.
- **Neue Partie:** Ein Klick aus der vorigen Partie zeichnet nichts mehr auf das neue Brett.
- **Umwandlung:** Das Brett zeigt sofort die neue Figur. Vorher stand dort manchmal noch kurz der Bauer.

## [2.10.0] – 2026-12-25

Tag „Doppelter Boden“. Changes since `v2.9.3`: Der Tutor warnt jetzt auch auf 8×8 vor groben Fehlern.

### Neu

- **Vor Fehlern warnen, auch auf 8×8:** Der Tutor fragt dort jetzt vor jedem groben Fehler nach, nicht mehr nur
  vor einem drohenden Matt.

## [2.9.3] – 2026-12-25

Tag „Wacher Blick“. Changes since `v2.9.2`: Der Tutor warnt zuverlässiger vor groben Fehlern, und eine Lücke
bei der Rochade ist geschlossen.

### Behoben

- **Strategische Hinweise:** „Entwickelt eine Figur“ kommt auf 8×8 jetzt auch für Weiß, das Zentrum hat dort vier
  Felder, und „Territoriumsgewinn“ gibt es auch für Schwarz. „Starker Springer-Vorposten“ erscheint nur noch,
  wenn kein Bauer den Springer vertreiben kann.
- **Rochade am Brettrand:** Steht der König dicht neben einem unbewegten Turm, galt ein Zug auf den Turm oder
  neben das Brett als erlaubt. Betroffen waren die Shop-Modi. In 8×8 konnte außerdem eine Tutor-Erklärung zu
  Ke1–f1 den Turm h1 durch einen zweiten König ersetzen.
- **Vor Fehlern warnen:** Das Warnfenster übersieht auf 9×9 kaum noch grobe Fehler. Vorher blieb etwa jeder
  vierte bis dritte ungemeldet. Bei guten Zügen wartet man außerdem seltener.

## [2.9.2] – 2026-12-24

Tag „Klare Worte“. Changes since `v2.9.1`: Was der Tutor in Tipps und Warnungen sagt, stimmt jetzt mit dem
Brett überein.

### Behoben

- **Tutor:** Er meldet keinen Spieß mehr, wenn Erzbischof, Kanzler oder Engel per Springersprung angreifen.
- **Tipps und Warnfenster:** Die Begründungen stimmen jetzt mit dem Brett überein. Vorher meldete der Tutor
  oft Schach oder Fesselungen, die es nicht gab, und nannte jeden Schlagzug vorteilhaft.
- **Tipps:** Der Tutor nennt jetzt auch, wenn ein Zug eine angegriffene Figur deckt.
- **Drohungen anzeigen:** Gut gedeckte Figuren bekommen keinen roten Pfeil mehr.

## [2.9.1] – 2026-12-24

Tag „Freie Bahn“. Changes since `v2.9.0`: In der Kampagne bleibt niemand mehr hängen, neue Partien
beginnen ohne Reste der alten, und am Handy bleibt das Brett frei.

### Geändert

- **Einführung vor der ersten Partie:** Eine Seite statt vier. Sie zeigt nur die neuen Figuren, die im
  gewählten Modus vorkommen. Auf 8×8 entfällt sie.
- **Kampagne:** Nach Akt I sind Akt II und die Endspiel-Schule beide offen. Wer in einem Endspiel
  festhängt, kommt jetzt trotzdem weiter. Die Endspiel-Schule steht am Ende der Liste.
- **Endspiel „Zwei Läufer“:** Die Aufgabe erklärt jetzt Schritt für Schritt, wie das Matt gelingt.

### Behoben

- **Neue Partie nach einem Puzzle:** Wer das Puzzle über das Menü verließ, hatte in der nächsten Partie noch
  den Puzzle-Kasten und keine Knopfleiste.
- **Neue Partie aus dem Shop heraus:** Der Shop blieb offen und verdeckte Gegner und Menü.
- **Gegnername:** Nach einer Mission hieß der Gegner auch in anderen Partien wie in der Kampagne.
- **Umwandlung in Engel, Kanzler oder Erzbischof:** Der Zug wird jetzt bewertet, auch unter „Fehler
  ansehen“. Vorher brach die Berechnung ab.
- **Kampagne nach 8×8 oder Kreuz:** Die Mission übernahm Brettgröße und Zugliste der alten Partie. Der
  Computer zog dann zufällig, und Tipps blieben leer. Jetzt beginnt jede Mission mit einer neuen Partie.
- **Kapitel 5 „Der Ritt der Gerechten“:** Weiß hat jetzt fünf Bauern dazu. Vorher war die Mission kaum zu
  gewinnen. Für den zweiten Stern gelten 40 statt 20 Züge.
- **Bosse ohne Matt im ersten Zug:** Der erste Boss war von eigenen Bauern eingemauert und oft sofort matt,
  auch Kapitel 6 und Kapitel 18 hatten so eine Lücke. Alle drei Gegner stehen jetzt anders.
- **Kapitel 6 „Der Kampf um den Eisernen Thron“:** 60 statt 50 Punkte für die eigene Armee.
- **Nachtreiter-Missionen:** Der Gegner spielt wieder leichter, seit v2.9.0 war er dort zu stark.
- **Tipps bei „Zwei Läufer“:** Sie führen jetzt zuverlässig zum Matt. Vorher endete manche
  Partie nach der 50-Züge-Regel remis.
- **Interaktives Tutorial:** Es schloss sich nach der ersten Seite, wenn man vorher die Einführung
  gesehen hatte. Außerdem stimmen jetzt der Preis des Kanzlers und ein Beispiel im Shop.
- **Niedrige Handys:** Die Zugbewertung verdeckt nicht mehr die eigenen Figuren, sie steht dort jetzt über
  dem Brett. In der Kampagne sitzt das × oben rechts.
- **Puzzle am Handy:** Der Aufgabenkasten verdeckt nicht mehr die unteren Reihen.
- **Spielende:** Die letzte Zugbewertung liegt nicht mehr über dem Fenster.

## [2.9.0] – 2026-12-23

Tag „Starker Gegner“. Changes since `v2.8.1`: Der Computer spielt deutlich stärker, das Spiel warnt vor
einem verschenkten Sieg, und Tipps führen im Endspiel zum Matt.

### Neu

- **Warnung vor dem Remis:** Wer klar gewinnt und den Gegner patt setzen oder eine Stellung zum
  dritten Mal wiederholen würde, wird vorher gefragt.
- **Endspiel „Damen-Matt“:** Die Aufgabe erklärt jetzt Schritt für Schritt, wie das Matt gelingt.

### Behoben

- **Spielstärke:** Der Computer bewertete Stellungen je nach Farbe verschieden und hielt eigene
  Freibauern teils für schlecht. Auf 8×8 sah er die weißen Figuren zusätzlich eine Reihe zu weit vorn.
  Er spielt jetzt deutlich stärker, vor allem ab „Mittel“.
- **Nachtreiter:** Die Suche verwechselt Stellungen nicht mehr, die sich nur durch ihn unterscheiden.
- **Tutor:** Auf langsamen oder ausgelasteten Geräten fehlte manchmal die Bewertung des eigenen Zugs.
- **Tipps:** Bei laufender Live-Analyse stürzte die Anzeige der Tipps ab.
- **Tipps im Endspiel:** Sie drehen sich nicht mehr im Kreis und führen bei Dame und Turm zum Matt, bei
  zwei Läufern fast immer.
- **Stellungswiederholung:** Sie zählt nur noch, wenn auch dieselbe Seite am Zug ist.

### Intern

- Zweite, ungenutzte Fassung von Speichern und Laden entfernt.

## [2.8.1] – 2026-12-23

Tag „Weiterspielen“. Changes since `v2.8.0`: Gespeicherte Partien lassen sich in jedem Modus
fortsetzen, und die Aufbauphase kommt nicht mehr durcheinander.

### Behoben

- **Aufbauphase:** Während der Computer einkauft und verbessert, sind „Fertig“ und das Brett gesperrt.
  Vorher begann die Partie bei ungeduldigen Klicks, bevor seine Figuren standen.
- **8×8 mit Upgrades:** Der Computer verbessert jetzt auch seine Figuren. Bisher ließ er seine
  Punkte liegen, anders als auf 9×9.
- **Weiterspielen:** Nach dem Neuladen der Seite lassen sich 8×8-Partien und begonnene Aufbauphasen
  fortsetzen. Vorher stürzte 8×8 ab, und im Aufbau ging es nicht weiter.
- **Weiterspielen in der Kampagne:** Eine fortgesetzte Mission bleibt eine Mission. Vorher zählte der
  Sieg nicht.
- **Remis nach dem Laden:** Stellungswiederholung und 50-Züge-Regel zählen weiter, statt von vorn zu
  beginnen.
- **Beendete Partie laden:** Es steht wieder der richtige Gewinner da.
- **Uhr nach dem Laden:** Sie ist wieder zu sehen, wenn die Partie mit Uhr gespielt wird.
- **Puzzle:** „Falscher Zug!“ erscheint nicht mehr im nächsten Puzzle.

## [2.8.0] – 2026-12-23

Tag „Matt voraus“. Changes since `v2.7.0`: Der Tutor warnt jetzt auch vor einem drohenden Matt,
dazu ein Puzzle mit der schnellsten Falle auf 9×9.

### Neu

- **Puzzle „Matt im dritten Zug“:** Die schnellste Falle auf 9×9, mit dem Erzbischof aus der
  Grundstellung.

### Behoben

- **Rückgängig:** Wer seinen Zug zurücknimmt, bevor der Computer geantwortet hat, ist wieder am
  Zug. Vorher zog der Computer trotzdem, manchmal sogar zweimal. Ein Klick, während der Tutor den
  Zug noch prüft, geht auch nicht mehr verloren.
- **Neue Partie, Laden und Aufgeben:** Direkt nach einem eigenen Zug zog der Computer noch weiter, in der
  neuen Partie sogar zweimal für Schwarz.
- **Puzzle:** Nach dem Matt steht oben „SCHACHMATT!“ statt „SCHACH — Schwarz am Zug“.
- **Tutor:** Rochade, En passant und Umwandlung werden jetzt auch nachgerechnet und zählen bei
  „Rate den Zug!“ mit.
- **Tutor-Warnung:** Sie kommt jetzt auch, wenn der Gegner danach sofort mattsetzen kann, auf 9×9
  und 8×8. Übersieht die Schätzung vor dem Zug einen anderen groben Fehler, nennt der Tutor
  danach den Grund und bietet die Rücknahme an.

## [2.7.0] – 2026-12-23

Tag „Guter Rat“. Changes since `v2.6.1`: Der Tutor warnt nur noch bei echten Fehlern und
erklärt sie, dazu übersichtlichere Fenster.

### Geändert

- **Tutor-Warnung:** Sie kommt nur noch, wenn der Zug wirklich etwas kostet, und nennt den
  Grund in einem Satz, zum Beispiel „Darauf schlägt e6–d5 deine Dame.“ Vorher warnte sie auch
  vor jedem dritten besten Zug.
- **Zugbewertung:** Jeder Zug wird kurz nachgerechnet. Vorher hießen auf 8×8 auch zufällige Züge
  meist „Bester Zug“. Was der Gegner vorher geschlagen hat, zählt nicht mehr als dein Fehler.
- **Aufwerten-Fenster:** Karten nebeneinander, nach Preis sortiert, statt einer Liste über die
  ganze Bildschirmhöhe.
- **KI-Tipps:** Jeder Grund steht nur einmal da, die Tipps sind klar getrennt und auch mit der
  Tastatur wählbar. Das × sitzt wieder im Fenster.
- **Lernen:** Neben dem Tutorial stehen dort jetzt auch Regeln, Puzzle und Eröffnungs-Trainer.
- **Einstellungen:** Der Tutor hat einen eigenen Bereich, „KI-Mentor“ heißt verständlicher
  „Vor Fehlern warnen“, und die Lautstärke steht neben dem Regler.
- **KI-Vorlagen:** Alle Vorlagen untereinander statt rechts abgeschnitten. Sie erscheinen nur
  noch, wenn sie auch etwas bewirken.

### Behoben

- **Rate den Zug!:** Der Modus prüft jetzt jeden Zug und zählt mit, zum Beispiel „2 von 5“.
  Vorher reagierte er nur, wenn die Tipps schon offen waren.
- **Statistik:** „Beste Züge“ blieb immer auf 0.
- **Regelfenster:** Die Namen der neuen Figuren fehlten, Engel und Nachtreiter ganz. Jetzt steht
  jede mit Bild da.
- **Fesselung:** Ein Springersprung gilt nicht mehr als Fesselung.

## [2.6.1] – 2026-12-23

Tag „Regelfest“. Changes since `v2.6.0`: Fehler in den Spielregeln behoben.

### Behoben

- **Verbotene Computerzüge:** Bauern des Computers zogen manchmal zwei Felder, obwohl sie
  schon gezogen hatten. Auch „Bester Zug“ und das Eröffnungsbuch schlugen das vor.
- **En passant:** Der geschlagene Bauer konnte wieder auftauchen, und ein Bauer durfte danach
  noch einmal zwei Felder ziehen.
- **Zufällige Puzzles:** Einzelne „Matt in 2“ gingen nicht auf, weil sich ein Bauer des Gegners
  umwandeln konnte.
- **Doppelte Figuren:** Klickte man noch einmal, während der Tutor einen Zug prüfte, konnte
  die Figur zweimal auf dem Brett stehen.
- **Kampagne mit Einkauf:** Man konnte Figuren so aufstellen, dass der gegnerische König im
  ersten Zug fiel. Das Spiel startet jetzt erst, wenn er nicht im Schach steht.
- **König im ersten Zug weg:** In „Aufstellung“ und „Kreuz“ stand der König des Computers
  manchmal schon beim Start im Schach. In „8×8 Upgrade“ ging das sogar mit Absicht. Der
  Computer stellt seinen König jetzt geschützt auf, und Aufwertungen mit sofortigem
  Schach sind gesperrt.

## [2.6.0] – 2026-12-22

Tag „Klare Sicht“. Changes since `v2.5.0`: übersichtlichere Oberfläche, fairere
Kampagne, besserer Eröffnungs-Trainer und viele Korrekturen.

### Neu

- **Schwierigkeit im Startdialog:** Vor „Klassisch 9×9“ und „Standard 8×8“ wählst du
  die Stufe direkt neben der Farbe. Sie bleibt gespeichert.
- **Sterne in der Kampagne:** Vor dem Start stehen alle drei Ziele da, nach dem Sieg
  siehst du, welche du geschafft hast. Bei Umwandlungszielen zählt nur die genannte
  Figur.
- **Figuren kennenlernen:** Beim Einkaufen steht schon beim Überfahren, wie eine
  Sonderfigur zieht.

### Geändert

- **Eröffnungs-Trainer:** Die Aufgabe steht neben dem größeren Brett, Gegner und
  Partie-Knöpfe sind dort weg. Nach einem Fehler zeigt ein Pfeil den Buchzug, und die
  Stellung bleibt stehen, bis du weitergehst.
- **Nach der Partie:** Oben steht, ob du gewonnen oder verloren hast, direkt
  darunter „Neues Spiel“ und „Fehler ansehen“. Die Auswertung erscheint im selben
  Fenster. Diagramme öffnen sich nur noch auf Knopfdruck, die Umfrage ist
  eingeklappt.
- **Hauptmenü am PC:** Drei flache Karten pro Reihe, „Klassisch 9×9“ zuerst, „Mehr
  Modi“ ist aufgeklappt, auf Laptops passt alles ohne Scrollen. „Fortsetzen“ hat eine
  eigene Zeile.
- **Shop am PC:** Größere Figuren in drei Reihen. Aktionsleiste und
  Bewertungsbalken sind beim Einkaufen ausgeblendet.
- **Aktionsleiste am PC:** Größere Beschriftung, auch im „Mehr“-Menü, und neue
  Symbole.
- **Dialoge:** Der Hintergrund ist deckend, der Text dadurch besser lesbar.
- **Kreuz-Modus:** 21 statt 15 Punkte zum Anheuern, mit drei passenden Vorlagen.
- **Kampagne:** Die Missionen sind nach Akten gruppiert, mit Fortschritt je Akt. Offen ist
  der Akt mit der nächsten Mission, und die ist markiert.

### Behoben

- **Offener Tab nach einem Update:** Partien starten wieder. Fehlen alte Dateien, kommen
  sie aus dem Cache, sonst lädt sich die Seite im Menü einmal neu.
- **App-Symbol** beim Installieren wird wieder gefunden.
- **Fenster in der Partie:** Statistik, Spielinfo und Hilfe sind deckend und lesbar. Das
  Schließen-Kreuz sitzt bei Statistik und Eröffnungsbuch wieder am Fenster.
- **Speichern und Laden** melden jetzt, ob es geklappt hat. Der eigene Spielstand hat einen
  eigenen Platz, das automatische Speichern überschreibt ihn nicht mehr.
- **„Mehr“-Menü:** Es schließt sich nach der Wahl, statt über dem Fenster stehen zu bleiben.
- **Einstellungen:** Das Brett-Design aus dem Hauptmenü wirkt und bleibt nach dem Neuladen
  erhalten. Der Figuren-Skin zeigt dort den gewählten statt immer „Klassisch“.
- **Puzzle:** Die Partie-Knöpfe liegen nicht mehr halb unter der Puzzle-Leiste.
- **Neues Spiel:** Geschlagene Figuren, Bewertung, Zugzähler und Kommentar der alten Partie
  bleiben nicht mehr stehen.
- **Feld-Hitze:** Sie stand auf dem Kopf und nannte das falsche Feld.
- **Bestenliste:** Sie öffnete sich unsichtbar hinter dem Hauptmenü.
- **Eröffnungs-Trainer:** Stehen mehrere gleich gute Züge im Buch, zählt jeder davon.
  Bisher galt nur einer als richtig.
- **Gewählte Figur:** Sie ist jetzt farbig markiert, Zielfelder haben gut sichtbare
  Punkte und schlagbare Figuren einen Ring.
- **Analyse-Modus:** Das Fenster steht links und verdeckt weder Gegner noch
  Zugliste. Es rechnet sofort los und zeigt Züge als „♘ b1–c3“, beim Überfahren mit
  Pfeil. Die Bewertung zählt immer aus Sicht von Weiß.
- **Aufstellen:** Solange der König fehlt, sind Einkauf und „Fertig“ gesperrt.
- **Kampagne:** Das Schließen-Kreuz liegt nicht mehr auf dem Shop-Knopf.
- **Puzzles:** In Puzzle 5 spielte das Programm den Mattzug selbst, Puzzle 3, 12 und
  13 waren nicht lösbar. Es zählt jetzt jeder Zug, der das Matt erzwingt. Neue
  „Matt in 2“-Puzzles laden viel schneller.
- **Sterne in den Endspielen:** Bei Turm- und Damen-Matt war der 3. Stern bei guter
  Verteidigung nicht zu schaffen. Die Grenzen sind jetzt großzügiger, und die
  Beschreibung erklärt, wie das Matt geht.
- **Remis in der Kampagne:** Ein Remisangebot reicht nicht mehr zum Sieg, es gibt dort
  keins mehr. Ein echtes Remis bringt in den Kapiteln 1 bis 18 noch einen Stern.
- **Kampagne:** In den fünf Endspielen zählt nur noch das Matt, ein Remis nicht mehr.
  Endspiel 3 und 4 sind jetzt wirklich zu gewinnen, Kapitel 16 hat eine eigene
  Stellung, und die Kapitel 19 bis 25 geben einen Tipp statt der Lösung.
- **Shop:** Nach der Auswahl steht dort immer der Figurenname, nicht mehr manchmal nur
  ein Kürzel wie „J“.
- **Zugbewertung:** Auf 9×9 zählt jetzt mit, was der Gegner nach deinem Zug
  schlagen kann.
- **Pfeil des letzten Zuges:** Er liegt auf dem Brett statt dahinter und passt sich
  der Fenstergröße an.

## [2.5.0] – 2026-12-22

Tag „Mit Schwarz“. Changes since `v2.4.0`: mit Schwarz spielen, erklärte Fehler,
Zugliste neben dem Brett und eine genauere Suche.

### Neu

- **Mit Schwarz spielen:** Vor „Klassisch 9×9“ und „Standard 8×8“ wählst du jetzt
  Weiß, Schwarz oder Zufall. Mit Schwarz ist das Brett gedreht, auch in 3D, und der
  Computer beginnt. Wer vorher Punkte zum Verbessern ausgibt, spielt weiter Weiß.
- **Eigene Fehler mit Erklärung:** Die Aufgaben sagen jetzt, was am Zug schlecht
  war, zum Beispiel „Darauf schlägt e5–e4 deinen Turm.“, oder was der bessere Zug
  gewinnt.
- **Neben dem Brett:** Auf breiten Bildschirmen steht rechts die Zugliste zwischen
  dir und dem Gegner, unter „Gegner“ die Spielstufe. Die Bewertung deines Zuges
  steht links und erscheint nur noch einmal statt doppelt.

### Behoben

- **Zugmarkierung:** Markiert ist nur noch der letzte Zug, auch der des Gegners.
  Bisher blieben alte Felder hell und der König nach einem Schach rot.
- **Pfeile auf dem Brett:** „Bester Zug“, Drohungen und Tutor zeigen ihre Pfeile
  wieder. Sie lagen bisher unsichtbar hinter dem Brett.
- **Geladene Partien:** War beim Speichern der Computer am Zug, zieht er nach dem
  Laden jetzt weiter.
- **3D-Ansicht:** Die Reihen sind richtig herum beschriftet.
- **Stärkere Suche:** „Schwer“ und „Experte“ übersehen seltener gute Antworten.
- **Geschlagene Figuren:** Unter „Du“ stehen jetzt deine Beute und dein
  Materialvorteil. Bisher standen dort die des Gegners. Sie erscheinen als Figuren
  statt als Buchstaben.
- **Ruhiger:** Die Meldung „Spiel automatisch gespeichert“ entfällt, gespeichert
  wird weiterhin.
- **Aufgabenfeld:** Es ist flacher und verdeckt die eigene Grundreihe nicht mehr,
  auch nicht am quer gehaltenen Handy.

## [2.4.0] – 2026-12-22

Tag „Aus Fehlern lernen“. Changes since `v2.3.1`: Aufgaben aus eigenen Fehlern,
eine Nachspiel-Analyse, die wirklich rechnet, angeglichene Spielstufen und ein
Computer, der gewonnene Partien auch gewinnt.

### Neu

- **Aufgaben aus eigenen Fehlern:** Nach einer 9×9-Partie macht die
  Nachspiel-Analyse aus deinen größten Fehlern bis zu drei Aufgaben. Sie stehen
  oben im Puzzle-Modus und kommen nach 1, 3, 7 und 21 Tagen wieder.

### Geändert

- **Spielstufen:** Die Abstände zwischen den Stufen sind jetzt etwa gleich groß.
  „Anfänger“ zieht nicht mehr zufällig, sondern macht naheliegende Fehler und
  bleibt etwa gleich schwer. „Einfach“ und „Mittel“ machen auch welche und sind
  leichter als bisher.

### Behoben

- **Mattsetzen:** Liegt der Computer klar vorn, setzt er jetzt viel öfter matt.
  Bisher sahen für ihn dann viele Züge gleich gut aus.
- **Tipps und Analyse:** Bewertungen früherer Suchen konnten mit falschem
  Vorzeichen einfließen.
- **Stufe „Experte“:** Sie spielte schwächer als „Schwer“, weil die Suche oft
  einen Gewinn meldete, den es nicht gab. Jetzt ist sie die stärkste Stufe.
- **Remis durch Wiederholung:** Steht der Computer besser, weicht er Stellungen
  aus, die schon auf dem Brett waren.
- **Lange Wartezeiten:** Ein Zug dauert höchstens rund 8 Sekunden. Bisher waren
  es vereinzelt über 30, danach zog der Computer zufällig.
- **Nachspiel-Analyse:** Sie bewertet deine Züge jetzt wirklich mit der Engine.
  Bisher stand dort immer rund 80 %, egal wie du gespielt hattest.
- **Englisch:** Beim Laden blitzt kein deutscher Text mehr auf.
- **Puzzles:** Ein gelöstes Matt-Puzzle zählt nicht mehr als gewonnene Partie.
  Bisher landete es in Bestenliste, Statistik und Erfolgen.
- **Kampagne:** Nach einem Sieg steht dort keine geschätzte Genauigkeit mehr.
- **Offline-Daten der Nachbarseiten:** Beim Aktualisieren löscht das Spiel nicht
  mehr die Offline-Daten von Trischach, Mage Knight und base3.

## [2.3.1] – 2026-12-18

Tag „Aufgeräumt“. Changes since `v2.3.0`: das „Mehr“-Menü neben dem Brett,
Wiederholen mit Antwort des Computers, regelkonforme Umwandlung im 8×8 und
gemessene Preise für Engel und Nachtreiter. Die Engine bleibt eingefroren.

### Geändert

- **Neue Preise:** Der Engel kostet 14 statt 12 Punkte, der Nachtreiter 4 statt 6.
  Grundlage sind rund 3400 Partien der Engine gegen sich selbst. Sieben
  Armee-Vorlagen mit Engel sind angepasst, und das Tutorial nennt dieselben
  Preise wie der Shop.
- **„Mehr“-Menü:** Öffnet sich am PC und Tablet neben dem Brett statt darüber
  und passt ohne Scrollen. Die 18 Einträge stehen in vier Gruppen: Hilfen,
  Partie, Ansicht, Teilen & Hilfe.

### Behoben

- **Nachtreiter:** Der Computer hielt ihn für fast wertlos und gab ihn leicht her.
  Auch Analyse, Materialverlauf und Taktik-Hinweise kennen jetzt seinen Wert.
- **Wiederholen** bringt gegen den Computer Zug und Antwort zurück, so wie
  Rückgängig beide zurücknimmt. Bisher rechnete er neu und zog oft anders.
- **Standard 8×8:** Bauern werden nur noch Dame, Turm, Läufer oder Springer,
  nicht mehr Engel, Kanzler oder Erzbischof.
- **Handy quer:** Die Aktionsleiste lag über der eigenen Grundreihe. Sie steht
  jetzt senkrecht am rechten Rand. „Gegner“ ist nicht mehr abgeschnitten.

## [2.3.0] – 2026-12-16

Tag „Bereit für Besuch“. Changes since `v2.2.3`: auf dem Handy richtig
spielbar, Tipps, die den Zug wirklich bewerten, und ein Fehlerbericht zum
Kopieren. Die Engine bleibt eingefroren; es gibt keine neuen Modi.

### Hinzugefügt

- **Figuren-Erklärung beim Antippen:** Wer Erzbischof, Kanzler, Engel oder
  Nachtreiter antippt (auch beim Gegner), liest unter dem Brett, wie die Figur
  zieht. Deutsch und Englisch, auch für Screenreader.

### Geändert

- **„Fehler melden“** (Menü „Mehr“ und Einstellungen, bisher „Problem melden“):
  Der Bericht enthält jetzt auch die letzten Warnungen und Fehler der Konsole.
  Dazu die letzten 40 Aktionen: Klicks, Tasten, Züge, Meldungen und Tippsuchen.
  Kopieren geht ohne Beschreibung. Verschickt wird nichts automatisch.
- **Truppen anheuern:** Die wählbaren Korridore sind beim Aufstellen grün
  markiert. Im Standarddesign waren sie bisher gar nicht zu sehen.
- **Sprache:** Beim ersten Besuch folgt die Seite dem Browser: Deutsch für
  deutschsprachige, sonst Englisch. Die eigene Wahl in den Einstellungen gilt
  weiter.
- **Geteilte Links** zeigen Vorschaubild, Titel und Beschreibung.
- **Shop:** Zeigt die Figuren so, wie sie auf dem Brett aussehen (im gewählten
  Skin), mit Namen. Bei Erzbischof, Kanzler, Engel und Nachtreiter steht nach
  der Auswahl die Zugweise.

### Behoben

- **Tipps bewerten jetzt den vorgeschlagenen Zug.** Bisher bekam jeder Vorschlag
  denselben Wert, und oben stand oft der größte Schlagzug, auch wenn er die Dame
  kostete.
- **Tipps laufen nicht mehr ins Zeitlimit:** Die Taste H startete zwei Suchen,
  deren Antworten sich verdrängten. Wer inzwischen gezogen hat, bekommt keinen
  Tipp mehr für die alte Stellung.
- **Auf GitHub öffnen:** Meldete „Popup blockiert“, obwohl der Tab aufging.
- **Meldedialog im Handy-Querformat:** Die Knöpfe lagen außerhalb des Bildschirms.
- **Tasten ab der zweiten Partie** wirkten mehrfach: T, B und O schalteten sich
  sofort wieder aus, U nahm mehrere Züge zurück.
- **Erster Partiestart:** Die Module laden gleichzeitig statt nacheinander.
- **Tasten B, T und O** schalteten ihre Anzeige ein und sofort wieder aus.
- **Startdialog am PC, Tablet und Handy quer:** „Sofort spielen“ war
  zusammengequetscht und abgeschnitten. Drei Knöpfe stehen jetzt untereinander.
- **Designs „Minimalistisch“ und „Holz“:** Figuren haben eine helle Kontur und
  sind auch auf dunklen Feldern gut zu sehen.
- **„Bester Zug“** verdeckt auf dem Handy nicht mehr das offene „Mehr“-Menü.
- **Englische Fassung:** Beim Start steht „Loading…“ statt „Initialisiere...“.
- **Englische Fassung:** Letzte deutsche Reste übersetzt („Du“, „Abbrechen“,
  Taktikhinweise, Erfahrungspunkte, Remisangebot). Am Spielende steht „1 Zug“
  statt „1 Züge“.
- **Shop verdeckt das Brett nicht mehr:** Auf Laptop, Tablet und im
  Handy-Querformat lag er über den rechten Spalten.
- **Antippen auf dem Handy:** Figur antippen, Ziel antippen funktioniert. Bisher
  ging mit dem Finger nur Ziehen, ein Tipp galt als ungültiger Zug.
- **Shop und „Mehr“-Menü auf dem Handy:** Eine Abdunklung lag über allem und
  fing jedes Tippen ab. Truppen anheuern, Kreuz-Modus und Verbessern waren
  damit auf dem Handy nicht spielbar.
- **Einstellungen:** Uhr und KI standen durch ein falsch gesetztes `</div>` in
  jedem Menü-Tab. Die Schwierigkeit steht jetzt unter „KI & Hilfe“.
- **Handy-Darstellung:** Puzzle-Karten, Dialogknöpfe, „Mehr“-Beschriftungen und
  die Anleitung beim Aufstellen sind nicht mehr abgeschnitten; der
  Tutorial-Kopf hat wieder Abstand, „Bester Zug“ verdeckt die Leiste nicht.
- **Credits** nennen bumblei3 und die Unterstützung durch KI statt fälschlich
  das „Google Deepmind Team“.
- **Kampagne:** Die Schwierigkeit ist übersetzt (statt „EASY“).
- **Figuren lesbar:** Der König war in sechs Figurensets verzeichnet, der
  Erzbischof teils hohl (Weiß wirkte auf dunklen Feldern schwarz). Schwarze
  Figuren in „Klassisch“ und „Modern“ haben jetzt eine helle Kontur.
- **Nachtreiter in Modern, Holz, Minimalistisch und Pixel:** Die Grafik
  fehlte, auf dem Feld stand „undefined“.
- **Handy-Menü:** Die Navigation ist eine Tab-Leiste statt eines halben
  Bildschirms, „Klassisch 9×9“ ist auf 390×844 ohne Scrollen sichtbar.
- **Handy-Brett:** Der Bewertungsbalken überdeckt keine Koordinaten mehr, das
  Brett ragt nicht mehr über den Container hinaus.
- **Erfolge** steht in der Navigation statt als gelbe Spalte am rechten Rand.

## [2.2.3] – 2026-12-12

Tag „Bereit für den Playtest“. Changes since `v2.2.2`: eine Rückmeldung nach
jeder Partie und ein kleinerer Einstiegs-Chunk. Die Engine bleibt
eingefroren; es gibt keine neuen Modi.

### Hinzugefügt

- **Rückmeldung nach jeder Partie** (#366): Das Spielende-Fenster fragt „Wie
  hat dir die Partie gefallen?“ (1–5 Sterne) und optional „Was war verwirrend
  oder störend?“. Ein Stern speichert sofort auf dem Gerät (höchstens 100
  Partien), „Rückmeldungen kopieren“ legt alles als Text in die
  Zwischenablage. Kein Konto, kein Server. Für den Playtest (#225).

### Tempo

- **Wörterbücher nach dem ersten Paint** (#369): Die deutschen und englischen Texte
  (`js/i18n.ts`) liegen nicht mehr im Einstiegs-Chunk, `main.js` schrumpft
  von 132 auf 6 KiB. Bei gespeicherter englischer Sprache laden sie sofort,
  und die Seite bleibt bis zur Übersetzung unsichtbar, damit kein deutsches
  Menü aufblitzt. Gleicher Text wird nicht mehr neu geschrieben.
- **Lighthouse misst komprimiert** (#369): Die CI liefert den Build wie GitHub Pages
  mit gzip aus. Vorher zählte sie unkomprimierte Bytes (713 statt ~200 KiB).
  Lighthouse 12.6.1, je 5 Läufe, komprimiert: FCP 1,07 → 0,92 s, LCP 1,52 →
  1,35 s, Score 1,00.

## [2.2.2] – 2026-12-10

Tag „Schneller Start“. Changes since `v2.2.1`: deutlich schnellerer erster
Bildaufbau, die letzten Übersetzungsreste, korrekte 3D-Ansicht und breite
Testabdeckung. Die Engine bleibt eingefroren; es gibt keine neuen Modi.

### Tempo

- **Lazy-Chunks erst nach dem ersten Paint** (#364): App, OverlayManager,
  `views.css` und AchievementUI laden erst, nachdem das Menü gezeichnet ist
  (`js/utils/afterFirstPaint.ts`). Lighthouse 12.6.1 (wie CI), je 5 Läufe:
  Score 0,75 → 0,96, FCP 3,26 → 1,97 s, LCP 4,92 → 2,50 s. Die Zeit, bis die
  App bedienbar ist, ändert sich für echte Nutzer nicht (gemessen).
- **Tagespuzzle-Karte steht statisch** (#362): Sie wird nicht mehr nach dem
  Laden umgehängt, das LCP-Element bleibt stabil.
- `tools/lighthouse-local.mjs` misst mit derselben Lighthouse-Version wie
  die CI (12.6.1).

### 3D-Ansicht

- **Auswahl- und Zugringe in 3D** (#338); ein Kamera-Dreh zählt nicht mehr
  als Klick aufs Brett.
- **Ressourcen-Lecks geschlossen** (#338): Figuren, Markierungen und
  Kampfeffekte geben Geometrie und Material beim Entfernen frei. Der en
  passant geschlagene Bauer verschwindet jetzt auch in 3D.
- **Kamera** (#338): kein Verschieben mehr; ein Doppelklick setzt die Ansicht
  zurück.

### Sprache & Texte

- **Letzte Übersetzungsreste** (#338): Status, Overlays, Toasts,
  Siegmeldungen, Tutorial, Shop-Figurennamen, Upgrade-Texte,
  Kampagnen-Gegner, Eröffnungsdatenbank, Brett-`aria-label`s und das
  Fehler-Overlay folgen der gewählten Sprache.

### Hinzugefügt

- **Spielername aus base3 übernehmen**: Kommt der Spieler über einen base3-Link
  (`?spieler=…`), wird der Name lokal gespeichert, in der Kopfzeile statt „Du“
  angezeigt und aus der URL entfernt. Ohne Parameter bleibt der gespeicherte
  Name stehen; ein Konto gibt es weiterhin nicht (Cross-Origin bleibt
  Cross-Origin — base3 und das Spiel haben getrennte Browser-Speicher). (#339)

### Behoben

- **Fehler-Overlay** füllt `#error-message` auch im statischen Markup.
- **Eröffnungsbuch** blendet nur den aktuellen Abschnitt um statt des ganzen
  Panels.

### Tests & Werkzeuge

- **Coverage-Runden 3–19** (#335–#337, #342–#361): Engine, Controller,
  Tutor und UI-Kernmodule bei 100 % Statements. Gesamt: 3744 Vitest-Tests in
  307 Dateien, 184 E2E-Fälle, Axe ohne Verstöße.
- **Konsolen-Gate als E2E-Spec** (#343): Kernabläufe laufen ohne Fehler oder
  Warnungen in der Konsole.
- **Touch-Drag-E2E pollt** statt fester Wartezeiten (#359) und ist damit
  stabil.
- Chromium wird für Tools, Playtests und Playwright gleich aufgelöst
  (`CHROME_PATH`, Systempfad, Cache); die maschinelle Playtest-Baseline lief
  erneut auf `main` (#340).

## [2.2.1] – 2026-12-07

Tag „Zugänglicher & schneller". Changes since `v2.2.0` — ein Politur- und
Härtungs-Release ohne neue Modi: Barrierefreiheit, Klang-Feedback,
Startgeschwindigkeit und Testabdeckung.

### Barrierefreiheit & Dialoge

- **Alle Overlays sind echte Dialoge** (#310-#312, #314): `role=dialog` mit
  `aria-modal` und Titelbindung für Spielende, Beförderung, Generic-Modal,
  Kampagne, Tutor, Info, Statistik, Hilfe, Tutorial, Puzzle-Menü/-Panel,
  Bestenliste, Replay, Remis-Angebot und Erfolge. Die Axe-Auffahrt deckt
  jetzt 26 Zustände ab (vorher 7).
- **Beförderungsoptionen sind native Buttons** (#310): Name aus dem sichtbaren
  Inhalt statt `aria-label` auf einem div — der Million-Mismatch
  (`label-content-name-mismatch`, serious) ist weg.
- **Heatmap-Zellen als echtes Grid** (#312): Zeilen-Wrapper, fokussierbare
  Gridcells mit lokalisierten Zelltexten statt hartcodiertem Deutsch.
- **Replay-Board-Klon ohne Duplikate** (#312): keine zweite Landmarke und
  keine zweite `#board`-ID im Overlay mehr.

### Klang & Rückmeldung

- **Feedback-Sounds verdrahtet** (#315): Undo (Button und Tastatur),
  Shop-Kauf und Tutor-Hinweis spielen jetzt ihre Sounds — die Methoden
  existierten, wurden aber nie aufgerufen. `SoundManager.init()` wirft ohne
  WebAudio nicht mehr.

### Performance

- **Board- und Animations-CSS aus dem render-blockenden Bundle** (#313):
  63,5 → 54,0 KiB; FCP lokal 1,50 → 1,35 s.
- **HTML-Minify im Build** (#316): Kommentare und Whitespace an Blockgrenzen
  kollabiert (Inline-Grenzen unangetastet) — HTML 83,7 → 73,1 KiB, FCP
  1,35 → 1,20 s. CI-FCP-Median über beide Stufen: 3454 → 3155 ms.

### Sicherheit & Qualität

- **Code-Scanning-Board geleert** (#318): alle fünf offenen CodeQL-Alerts
  an der Quelle behoben; `npm audit` (voll und `--omit=dev`) bei 0 Findings.
- **Gezielte Testabdeckung** (#317, #319-#322, #325-#333): Issue-Reporter
  76 → 97 %, DOMHandler 124/124 Funktionen, PieceManager3D 100 % Zeilen,
  AnalysisUI 98 %, KeyboardManager 100 %, OverlayManager 99 %,
  GameController Mode-Starter und Timer-Pfade. Share- und GIF-Export
  erstmals E2E-abgedeckt. Gesamt: 3395 Vitest-Tests + 180 E2E-Fälle.

### Abhängigkeiten

- Playwright 1.65.2 (#323), Prettier 3.10.2 und Vite-Bump (#324).

## [2.2.0] – 2026-12-07

Tag „Zweisprachig & regelkorrekt". Changes since `v2.1.0`.

### Neue Funktionen & UI

- **Englische UI komplett**: Nach der Schale (Pilot in #255) sind jetzt auch
  alle dynamischen Texte zweisprachig — Tutor, Shop, Analyse, Replay,
  Kampagne, Toasts, Status/Game-over, Logs und Rest-UI (#294, #271, #297).
  Deutsch bleibt bytegleich; die Sprachwahl ist persistent.
- **Tutor-Modus „Rate den Zug!" wieder wählbar** (`6a7106c`) — das Select
  existierte nur noch im Test-Snapshot, der Modus war ohne UI unerreichbar.
- **Feedback mit einem Klick** im Aktionsmenü (`9ace284`) — derselbe
  vorbefüllte Issue-Reporter wie in den Einstellungen, jetzt aus der Partie.
- **Schwebende Menü-Figuren laufen wieder** (#306): Das Gate hing an einer
  Phantom-ID, die es nie gab — der Effekt lief in Produktion nie.

### Engine-Korrektheit

- **Die KI sucht mit den Regeln der Stellung** (`9e134dd`, `f851466`):
  Rochadenrechte und En passant kommen jetzt in Suche, Worker, Tutor und
  Analyse an — vorher suchte 9×9 ganz ohne EP und 8×8 mit vollen Rechten,
  auch nachdem der König gelaufen war.
- **TT-Root-Hash um Rechte + EP erweitert** (`38455b8`): Stellungen, die sich
  nur in Rechten/EP unterschieden, kollidierten im Root-Slot — Quelle der
  illegalen Züge und 0-ms-Antworten in den Track-B-Läufen.
- **Transpositionstabelle pro Partie geleert** (`601afa1`): Messpartien sind
  jetzt unabhängig; die Track-B-Intervalle waren vorher zu schmal.

### Korrekturen & Hygiene

- `index.html` ist jetzt valides Markup (#305): Zwei verwaiste `</div>` am
  Dateiende sind entfernt, ein Tag-Balance-Test sperrt die Struktur an der
  Quelle. Gerendertes DOM unverändert.
- Phantom-IDs und toter Code entfernt (#306, #307): u. a. `#points-selection-overlay`,
  `#puzzle-mode-btn`, `setTutorLoading`, `scripts/debug.ts`, `tests/jest.setup.cjs`.
- Safe-Area-Insets wirken (`viewport-fit=cover`, #284); Offline-Runde, Touch-Drag
  und Touch-Zielgrößen erstmals als E2E gefahren (#282, #283, `e2e/offline-pwa.spec.ts`).
- Abhängigkeiten: `js-yaml`-Override 5.4.1 (#295), `minimatch` 11.0.10 —
  `npm audit` und `--omit=dev` je 0 Findings.

### Qualität

- 290 Testdateien / 3321 Vitest-Tests; 159 E2E-Fälle in 49 Specs; CI Gate
  schließt Lint, Typecheck, Unit, Build und E2E ein.
- Playtest-Kit mit Maschinen-Baseline (5 Vollpartien gegen die KI) liegt bei;
  der Playtest mit Menschen steht als Nächstes aus.

## [2.1.0] – 2026-11-16

Tag „Kreuz & Aufstellung". Changes since `v2.0.0`.

### Neue Modi & Brettformen

- **Kreuz-Modus**: eine Brettform mit 45 Felder, inkl. 3D-Ansicht; das Brett folgt
  8×8 oder 9×9 und Weiß schaut wieder zu Schwarz (`98d6f6b`, `d925254`, `b8d75d1`).
- **Standard 8×8 als eigene Karte** mit 15 Upgrade-Punkten — Schwarz rüstet mit
  (`92f0ded`).

### Kampagne & Inhalte

- Armee und Shop zurück in die Kampagne (`181cef5`), Feenfiguren in die Armee
  (`d1cb8bb`), gelernte Talente auf der Figur und der Armeekarte (`262dabe`,
  `b4a89c9`), Erfahrung beim ersten Kapitelsieg (`413104b`), Talentstufen
  (`4392f7d`).
- Neue Talente mit Preis- bzw. Werbe-Effekt: Sprungfeder, Pfeil, Taktiker,
  Plünderer, Majestät, Festung.

### UI & Korrekturen

- Klassisch 9×9 fragt „sofort oder mit 25 Punkten“ (`593e344`), Issue-Reporter
  unter Einstellungen (`40afb58`), Feedback-Knopf im Aktionsmenü (`9ace284`).
- **Statuspille nennt den Sieger**, nicht die bedrängte Seite (`24eb9b0`).
- Brett quadratisch, KI-Aufstellung meidet Grundreihe und blockierte Felder
  (`d6e49bf`); die schwarze Aufstellung legt keine Bauern mehr auf die
  Grundreihe (`27021a6`).
- Obere Reihe nicht mehr vom Header verdeckt (`8c1664a`); Mentor-Warnung blockierte
  8×8-Züge nicht mehr (`768f343`).

### Qualität

- Snapshots für Menü und Brettansage (`7ea3384`), Tauri-Build auf dem Tag grün
  (`7c40fbe`).
- **Testzahlen**: 272 Unit-Testdateien / 3307 Tests, 42 Playwright-Specs / 118
  Fälle. CI-Gate prüft seit `6a4714a` auch `e2e-test`.

## [2.0.0] – 2026-08-23

Changes since `v1.9.0`. Der Meilenstein-Release: **M2 9×9-Identität komplett +
M3 Coach-Kern** — laut Roadmap „das eigentliche 9×9-Spiel".

### Kampagne (M2.1)

- **Akt II — Feenfiguren-Kapitel 7–12**: Erzbischof-Gabel, Kanzler-Spieß,
  Engel vs Dame, Nachtreiter-Linien, Feenrat (alle 4 Figuren), Imperator-Finale
  (Budget-Setup). Zweig startet bei Kapitel 6, parallel zu den Endspielen.

### Taktik (M2.2)

- **8 handgemachte Fairy-Puzzles** (3× Erzbischof, 3× Engel, 2× Kanzlerin),
  jede Lösung engine-verifiziert Matt in 1; Test-Suite `fairyPuzzles.test.ts`.

### Fortschritt (M2.4/M2.5)

- **Perk taktik_genie wirksam**: Tipps in Kampagnen-Missionen nur mit gekauftem
  Perk (alle 3 Perks kaufbar + nachweisbar).
- **Ein Talent pro Feenfigur** mit echtem Effekt: Gabelmeister (+2 Gold),
  Röntgenblick (+5 XP), Engelsflügel (+3 Gold), Spurwechsel (+5 XP).

### Coach (M3.1/M3.2)

- **Feenmuster-Detektion**: `detectFairyPatterns` erkennt und benennt
  Erzbischof-Gabel, Kanzler-Spieß, Engel-Batterie und Nachtreiter-Gabel.
- Engel in allen Slider-Detektoren (Pin/Skewer/Battery/Discovered);
  Nightrider-Bewegungsgeometrie modelliert.
- Tutor spricht Figurennamen (inkl. Nachtreiter); Feenmuster als Headline im
  Move-Feedback.

### 3D / Polish (M4.4)

- **Letzter Zug sichtbar** im 3D-Board: gelbes Zwei-Felder-Highlight
  (from + to) nach jedem Zug. Capture-Juice (BattleAnimator + Screen-Shake)
  war bereits vorhanden.

## [1.9.0] – 2026-08-23

Changes since `v1.8.0`.

### Engine

- **M1.1: Inkrementeller Zobrist-Hash + Quiesce-Negamax-Fix** (Fenster +
  Perspektive gekoppelt). Track B n=40 vs SF-1400 (d5 vs SF d8): 0.575 /
  Elo +52 → **~+230 Elo gegenüber der v1.8.0-Baseline**. (`f91e116`)
- NMP-Symmetrie + Maximizing-Handoff im rekursiven Suchpfad gefixt. (`5c07f0a`)

### Added

- **NNUE-Pipeline** (Datagen-Tool, NumPy-Trainer, JS-Inference, Eval-Blend-Hook
  default-off, Selfmatch-Wiring). (`9526e9e`…`e5b4e81`)
- **selfmatch.ts:** nativer 9×9-Selbstspiel-Match-Runner mit Elo + binomialem
  95%-CI — kalibriert d4-vs-d3 n=30: +280 Elo. (`7e9133a`)
- Eval-Knobs als `EvalConfig`-Optionen: bishopPairBonus, passedPawnEgMult;
  SearchKnobs (lmrBaseDepth, nullMoveR, probcutReduction). Defaults unverändert.
- NNUE v2-Netz (2×256 hidden, 39.5k Samples): 72.8% Agreement.

### Measured / Negative Results

- E1 bishopPairBonus 50: −47 [−185..+78] → keep 30. E2 passedPawnEgMult 2.5:
  −58 [−200..+65] → keep 2.0. S1 lmrBaseDepth 3: −280 → keep 4. S2 lmr5,
  S3 nmr2: neutral. MAX_SEARCH_TIME 10s: −44 → keep 8s. Alle nativ selfmatch
  n=30/40; Logs unter `bench/`.
- **NNUE-Gate NEGATIV:** blend w=0.3 n=80 d3 → −132 Elo [−223..−55] vs PST.
  Blend bleibt default-off, Track geparkt. (`473765c`)

### Fixed

- Datagen argv-Parsing-Bug (`--data=x` wurde nie erkannt). (`0bc36a2`)
- Lint: ungenutzter `readFileSync`-Import in evaluate.ts (CI-Gate). (`568f253`)

## [1.7.0] – 2026-08-20

Changes since `v1.6.2`.

### Engine

- **Static eval:** Läuferpaar (zentrale, unbelastete Paare), Freibauer-Endspiel
  (2.0×), Turm auf der 7. Reihe mit File-Scaling. (`59164cf`)
- **LMR_MAX_REDUCTION 2 → 3.** LMR=2 war auf d4 eine Regression (−53 cp vs
  +9 cp bei LMR=3, n=40). d3 innerhalb des Rauschens. (`8b84535` / `5cd2324`)
- **Track B (8×8 vs SF Elo 1400, d4 vs SF d8, n=20):** Release-Check 0–1–19 /
  0.025 / −636. Same-harness A/B danach: pre-eval `fbba0c8` 0.100 (−382),
  v1.7.0-Rerun 0.125 (−338). Die −200 cp vs. der August-Baseline sind
  **n=20-Rauschen**, kein Eval-Rückschritt. Logs unter `bench/sf_match_*.log`.

### Added

- **Interaktiver Post-Game-Replay-Overlay.** Partie nach dem Ende Zug für Zug
  nachspielen. (`d6f0b3f`)
- **Position teilen per Link.** (`f418f44`)

### Fixed

- TypeScript-Fehler im Replay-Overlay (`AnalysisUI.ts`). (`fbba0c8`)
- Lint: ungenutzte Replay-Handler-Parameter. (`ff07329`)

### Notes

- 8×8-Regel-Repair (Rochade, EP, Unterpromotion, size-aware Move-Gen) und
  Worker/Opening-Book für Standardschach sind im 1.6.2-Abschnitt dokumentiert
  (Commits nach dem 1.6.2-Tag, vor 1.7.0).
- d5-Diagnose (LMR=2, n=40): EloDiff −147 cp, avgMaxDepth 4.8 bei 8 s/Zug —
  Suche erreicht die angeforderte Tiefe nicht. Keine neuen Eval-Terme; n=20
  kann 200-cp-Claims nicht tragen (n≥40 für künftige Hebel).
- 9×9-Such-Hebel bleiben feature-complete / geparkt.

## [1.6.2] – 2026-07-20

Changes since `v1.6.1`.

### Bug Fixes

- **Standard 8×8 Solo-UX: AI geometry + opening book.** Workers now receive
  `setBoardVariant` (8×8 move-gen + castling/EP rules); `opening-book-8x8.json`
  shipped under `public/`; menu copy no longer claims “9×9 rules”. Main-thread
  book loader can switch files. (2026-08-02)
- **8x8 underpromotion (illegal-sf root cause).** Pawn promotions now generate
  all of q/r/b/n (queen first for ordering). Stockfish underpromotions such as
  `c7c8b` no longer void match games; n=20 SF Elo1400 re-run → 0 illegal-sf.
  (2026-08-02)
- **8x8 full standard rules on integer engine: castling + en passant +
  double-push + promotions.** `RuleState` (`setRules`/`getRules`) tracks
  castling rights + EP square; `makeMove`/`undoMove` update and restore them.
  9×9 default remains rights=0 (no behaviour change without opt-in). Double-push
  ranks size-aware. (2026-08-02)
- **8x8 pawn double-push + auto-queen promotion (Integer-Engine).**
  Doppelzug-Startreihen waren hardcodiert (weiß rank 6 / schwarz rank 2) und
  passten nicht zu `gameEngine` (weiß `size-2`, schwarz rank 1) — nach e2e4
  hatte Schwarz nur 12 statt 20 legale Züge. Jetzt size-aware (+ Legacy 6/2
  für alte 9×9-Testbretter). Bauern auf der letzten Reihe promoten Auto-Dame;
  `makeMove`/`undoMove` wenden Promotion korrekt an. (2026-08-02)
- **8x8-Modus repariert — Move-Generierung size-aware (gemessen, 2936 Tests grün).**
  Der `standard8x8`-Modus war fundamental broken: `genLegalInt`/MoveGenerator war
  hart auf 9x9 codiert (SQUARE_COUNT=81, fixe Offsets UP=-9, isValidSquare ohne
  Wrap-Schutz, indexToRow/Col mit /9) → `getAllLegalMoves` auf 8x8 lieferte 19/38
  out-of-range Züge, Engine konnte nicht legal ziehen. Repair: Offsets +
  SQUARE_COUNT + isValidSquare (Spalten-Wrap) + indexToRow/Col aus
  `getCurrentBoardSize()` abgeleitet (lazy, nicht beim Modul-Laden — sonst
  Load-Order-Crash via circular import). Bei size=9 exakt No-Op (keine 9x9-
  Regression). 8x8 liefert jetzt korrekte 20 Startzüge, 0 out-of-range. Der
  absolute Stockfish-Match (README-Lücke) ist damit wieder möglich. (2026-08-02)
- **analysis:** repair live analysis entry, arrow + remaining pipeline bugs (#153) (#153) (13c3d7e)
- **analysis:** repair live engine analysis pipeline (3 bugs) (#152) (113359d)
- **engine:** respect explicit search depth in benchmarks + add depth-aware harness (#148) (ac1391b)

### Tools

- **Absolute strength vs Stockfish (8×8):** `tools/stockfish-match.ts` +
  `npm run match:stockfish`. Headless Child-Process UCI gegen `stockfish@18`
  (lite-single). Symmetrische Regeln (keine Rochade/EP, Auto-Dame). Baseline
  in `bench/ABSOLUTE_STRENGTH_BASELINE.md`. (2026-08-02)

### Documentation

- **Absolute Stockfish baseline** dokumentiert (Track B 8×8 + Track A 9×9 refs).
  STATUS.md: nächster Hebel = Rochade/EP, nicht weitere 9×9-Search-Knobs.
- **8x8-Modus repariert (siehe Bug Fixes).** Vorheriger Eintrag "8x8-Modus broken
  — absoluter Stockfish-Match gescheitert" wird hiermit durch den erfolgreichen
  Repair ersetzt: die Move-Generierung ist jetzt size-aware, der `standard8x8`-
  Modus funktional. (2026-08-02)

### Performance

- **search:** raise MAX_SEARCH_TIME 5s -> 8s (H3, deeper search) (#149) (3b00581)

### Documentation

- reflect verified reality — engine feature-complete/parked, book-eval measured (#156) (#157) (a54e277)

### Chores

- chore(deps-dev)(deps-dev): bump vite from 8.1.4 to 8.1.5 in the runtime-dependencies group (#155) (316ebfa)
- chore(deps-dev)(deps-dev): bump the development-dependencies group with 3 updates (#154) (6b37dd7)
- **bench:** document negative engine-tuning results (mobility lever rejected) (#151) (7061f42)
- **tests:** delete dead _repro debug files (0-assertion scratch) (#147) (442d44a)
- **tools:** opening-book quality evaluator (#156) (842b262)
- **tools:** benchmark + analysis tooling and documented baselines (#150) (db99ed9)

### Notes (verified reality)

- **Engine-Stärkung: feature-complete / geparkt.** Alle Such-Hebel (H3 8s,
  H-Q1 Delta-Pruning, LMR 2.0, IIR-Skip, H4 time-probe, H-P1 PSQT) sind
  gemergt, aber bei fester Zeit/Depth nicht messbar stärker (40 Partien
  15:15 equal). **Mobility-Lever abgelehnt** (#151, negative Tuning-Messung),
  **NNUE geparkt** (2026-07-17).
- **Eröffnungsbuch-Qualität gemessen (#156):** `tools/book-eval.ts` verglich
  den Buch-Zug mit den Engine-Top-Moves (depth 6, 200 Stichproben) →
  **Top-1 16%, Top-3 42.5%, Top-5 62%, Eval-Loss 16.1cp.** Bewusstes
  **Vielfalt-Buch** (kein Engine-Optimum); Stärkungs-Nachbesserung würde den
  Vielfalt-Zweck (#146) torpedieren → ⏸️ geparkt.
