# schach9x9 — Verlauf

Dies ist der frühere Inhalt von [`STATUS.md`](../STATUS.md), unverändert
übernommen am 2026-12-10 (nur Überschriften eine Ebene tiefer und Links an
den neuen Ort angepasst). `STATUS.md` ist seitdem eine kurze Ist-Seite; die
ausführlichen Absätze einer Runde (Ursache, Messung, Verifikation) kommen ab
jetzt oben in diese Datei.

Die Zeitangaben und Commit-Bezüge in den Absätzen gelten für ihren Tag,
nicht für heute. Ist-Stand: [`STATUS.md`](../STATUS.md).

## 2026-12-25 — Kurzliste und Versionen aus STATUS.md

Aus [`STATUS.md`](../STATUS.md) hierher verschoben, damit sie eine Bildschirmseite bleibt.

- 2026-12-25: Kampagne gemessen, Anfänger gegen Anfänger, je rund 38 Partien ohne Rochade und En passant. Angabe nach
  Siegquote: ab 90 % leicht, ab 70 % mittel, darunter schwer, unter 25 % Experte. Anheuer-Kapitel eine Stufe höher, weil
  der Computer besser einkauft als die meisten. Kapitel 7 bleibt mittel, die Matt-Aufgaben 19 bis 25 sind unverändert.
  Zwei Läufer: Matt aus der Startstellung in 19 Zügen erzwingbar (vollständig gerechnet), Ziele 40 und 28 bleiben.
- 2026-12-24: v2.9.2 getaggt. Jede Tutor-Meldung in Zufallspartien nachgerechnet: vorher viele falsch,
  danach keine in 364 Partien (#490).
- 2026-12-24: v2.9.1 getaggt. Kampagne, Moduswechsel und Handy-Ansicht korrigiert (#474–#483).
- 2026-12-24: Desktop-Hülle (Tauri) und zwei alte Messskripte entfernt.
- 2026-12-23: Kampagne: Akt II auch ohne die Endspiele offen, Anleitung für „Zwei Läufer“ (#476).
- 2026-12-23: README neu geschrieben, alte Abschnitte im Archiv.
- 2026-12-23: v2.9.0 getaggt. Bewertung für beide Farben gleich: „Experte“ holt 96 % ± 7 gegen
  die alte Fassung (28 Partien, 9×9).
- 2026-12-23: v2.8.1 getaggt. „Weiterspielen“ in 15 Fällen nachgespielt, vorher klappten 2.
- 2026-12-23: v2.8.0 getaggt. Tutor prüft vor jedem Zug auf Matt in einem Zug: 1 Fehlalarm bei
  278 guten Zügen, 35 von 36 groben Fehlern gemeldet.
- 2026-12-23: v2.7.0 getaggt. Tutor geprüft: keine Warnung mehr bei 245 besten Zügen.
- 2026-12-23: v2.6.1 getaggt. Alle Modi, Missionen und Puzzles automatisch durchgespielt.

| Version | Inhalt                                                                                       | Stand                |
| ------- | -------------------------------------------------------------------------------------------- | -------------------- |
| v1.7.0  | Eval-Patch, Replay, Share-Link, 8×8-Regeln                                                   | released             |
| v1.8.0  | M0: LMR4 + NMP R=1, dokumentierte Baseline                                                   | getaggt              |
| v1.9.0  | M1.1: inkrementeller Hash + Quiesce-Fix (+52 Elo gegen SF 1400)                              | getaggt              |
| v2.0.0  | Kampagne Akt II, Fairy-Tactics, Coach, Tagespuzzle                                           | getaggt (2026-08-23) |
| v2.1.0  | „Kreuz & Aufstellung“: quadratisches Brett, Kreuz-Korridore, KI-Aufstellung, Statuspille     | getaggt (2026-11-16) |
| v2.2.0  | „Zweisprachig & regelkorrekt“: englische UI, KI mit Rochaden-/EP-Zustand                     | getaggt (2026-12-07) |
| v2.2.1  | „Zugänglicher & schneller“: Dialog-Semantik, Sounds, CSS-Split, Coverage                     | getaggt (2026-12-07) |
| v2.2.2  | „Schneller Start“: Lazy-Chunks nach dem ersten Paint, 3D-Fixes, letzte Übersetzungen         | getaggt (2026-12-10) |
| v2.2.3  | „Bereit für den Playtest“: Rückmeldung nach jeder Partie, Wörterbücher nach dem ersten Paint | getaggt (2026-12-12) |
| v2.3.0  | „Bereit für Besuch“: Handy-Bedienung, richtig bewertete Tipps, „Fehler melden“               | getaggt (2026-12-16) |
| v2.3.1  | „Aufgeräumt“: „Mehr“-Menü neben dem Brett, Wiederholen, Preise für Engel/Nachtreiter         | getaggt (2026-12-18) |
| v2.4.0  | „Aus Fehlern lernen“: Aufgaben aus eigenen Fehlern, echte Analyse, Spielstufen, Mattsetzen   | getaggt (2026-12-22) |
| v2.5.0  | „Mit Schwarz“: Schwarz-Modus, erklärte Fehler, Zugliste neben dem Brett, genauere Suche      | getaggt (2026-12-22) |
| v2.6.0  | „Klare Sicht“: übersichtlichere Oberfläche, fairere Kampagne, Trainer, eigener Spielstand    | getaggt (2026-12-22) |
| v2.6.1  | „Regelfest“: keine verbotenen Computerzüge, En passant, doppelte Figuren, Puzzles            | getaggt (2026-12-23) |
| v2.7.0  | „Guter Rat“: Tutor warnt nur bei echten Fehlern, Regelfenster, „Rate den Zug!“               | getaggt (2026-12-23) |
| v2.8.0  | „Matt voraus“: Tutor warnt vor drohendem Matt, Puzzle „Matt im dritten Zug“                  | getaggt (2026-12-23) |
| v2.8.1  | „Weiterspielen“: Spielstände in jedem Modus fortsetzen, Aufbauphase gesperrt                 | getaggt (2026-12-23) |
| v2.9.0  | „Starker Gegner“: Computer spielt stärker, Warnung vor Remis, Tipps bis zum Matt             | getaggt (2026-12-23) |
| v2.9.1  | „Freie Bahn“: Kampagne ohne Sackgassen, saubere neue Partien, freies Brett am Handy          | getaggt (2026-12-24) |

## 2026-12-23 — Kurzliste aus STATUS.md

Bisherige Zeilen aus „Erledigt“, aus [`STATUS.md`](../STATUS.md) hierher verschoben.

- 2026-12-22: Oberfläche: Menü, Shop, Aktionsleiste, Dialoge, Stufe im Startdialog.
- 2026-12-22: v2.5.0 und v2.6.0 getaggt.
- 2026-12-22: CI schneller (5 E2E-Shards, weniger jsdom) und mit kleinerem Cache.
- 2026-12-22: Mit Schwarz spielen (9×9 Classic und 8×8), Pfeile wieder sichtbar.
- 2026-12-22: Totes CSS, doppelte Icons und ungenutzte Texte entfernt, Roadmap gekürzt.
- 2026-12-22: Nachspiel-Analyse rechnet mit der Engine, Fehler werden zu Aufgaben.
- 2026-12-22: Aufgeräumt: ungenutzte Zugsortierung und doppelte Eröffnungsbücher
  entfernt, alte Pläne nach `docs/archiv/`.
- 2026-12-22: v2.4.0 getaggt.
- 2026-12-18: v2.3.1 getaggt.
- 2026-12-16: v2.3.0 getaggt.
- 2026-12-12: v2.2.3 getaggt.
- 2026-12-11: Wörterbücher (`js/i18n.ts`) aus dem Einstiegs-Chunk: `main.js`
  132 → 6 KiB. Die CI misst Lighthouse jetzt komprimiert wie GitHub Pages
  (vorher 713 KiB unkomprimiert statt ~200 KiB). Alle Lighthouse-Warnwerte
  eingehalten.
- 2026-12-10: Rückmeldung nach jeder Partie (Sterne und Text, lokal,
  kopierbar) für den Playtest (#366).
- 2026-12-10: v2.2.2 getaggt.
- 2026-12-10: Lazy-Chunks (App, OverlayManager, views.css, AchievementUI)
  starten erst nach dem ersten Paint (`js/utils/afterFirstPaint.ts`).
  Lighthouse 12.6.1: 0,75 → 0,96. Für echte Nutzer neutral (gemessen).
- 2026-12-10: Die Tagespuzzle-Karte wird nicht mehr nach dem Laden umgehängt
  (PR #362). Das LCP-Element ist damit stabil; die CI-Zahl bleibt 0,75
  (die zuerst gemeldeten 0,82 → 1,00 kamen von Lighthouse 13, siehe Historie).
- 2026-12-07 – 12-08: Coverage-Runden 3–19 (#342–#361), Touch-Drag-E2E pollt
  statt fester Wartezeit (#359), Konsolen-Gate als E2E-Spec.
- 2026-12-07: v2.2.1 und v2.2.0 getaggt.

## 2026-12-23 — Bewertung für beide Farben gleich

Die Suche fragt `evaluate` mal für Weiß, mal für Schwarz. Läuferpaar, Doppel- und
Freibauern, Königsschutz und Tempo hatten aber feste Vorzeichen für Weiß. Auf 8×8 wurden
außerdem Freibauern und Türme auf Feldern des 9×9-Bretts gesucht, und die weißen Figuren
standen in den Tabellen eine Reihe zu weit vorn. Nachtreiter fehlten im Suchspeicher.

Jetzt rechnet `evaluate` immer aus Sicht von Weiß und tauscht am Ende das Vorzeichen.
`tests/evaluate.symmetry.test.ts` vergleicht getauschte Farben auf beiden Brettern.

Neu gegen alt, Punkte der neuen Fassung (Partien):

| Stufe    | 9×9            | 8×8            |
| -------- | -------------- | -------------- |
| Anfänger | 54 % ± 6 (240) | 70 % ± 5 (300) |
| Einfach  | 68 % ± 8 (120) | 75 % ± 6 (200) |
| Mittel   | 92 % ± 12 (18) | 95 % ± 4 (74)  |
| Schwer   | 90 % ± 10 (24) | 94 % ± 9 (24)  |
| Experte  | 96 % ± 7 (28)  | nicht gemessen |

Die Stufen auf 9×9 liegen weiter auseinander: Anfänger → Einfach 95 % ± 6 (60), Einfach →
Mittel 97 % ± 5 (59). Die Fehlerquoten in `AI_MISTAKES` sind unverändert.

## 2026-12-22 — Oberfläche nach v2.5.0

Vier PRs (#425–#428). Der Pfeil des letzten Zuges hing außerhalb von `#board-wrapper`
und lag dadurch hinter dem Brett. Er nutzt jetzt eine `viewBox` und skaliert mit. Das
Menü zeigt ab 769 px drei Karten pro Reihe, der Shop die Figuren in 3×3.

`checkBlunder` in `js/tutor/MoveAnalyzer.ts` zieht auf 9×9 `staticExchangePenalty` ab,
sonst galt ein Zug als gut, der eine Figur einstellt. Der Warndialog und die
Genauigkeit in der Statistik rechnen unverändert.

`#start-difficulty` im Startdialog übernimmt die Stufen aus `#difficulty-select` in den
Einstellungen und löst dort `change` aus. Gespeichert wird also nur an einer Stelle.

Entfernt: `TooltipManager`, der seit #307 nirgends mehr erzeugt wurde. Die Knöpfe haben
`title`-Hinweise.

## 2026-12-22 — Ansicht in der Partie

Ab 900 px Breite im Querformat hat `.game-area` drei Zeilen neben dem Brett: rechts
Gegner, `#side-moves` und Spieler, links `#tutor-feedback`. Die Zugliste füllt
`updateSideMoves()` in `js/ui/GameStatusUI.ts`, die Schreibweise teilt sie sich mit der
Liste in der Spielinfo (`moveText()`, jetzt auch mit Nachtreiter und richtigen Reihen auf
8×8). Handy-Ansichten bleiben bis auf die Spielstufe gleich.

Dabei gefunden und behoben: `renderBoard` entfernte `last-move-from`, `last-move-to` und
`in-check` nie, und `executeMove` zeichnete, bevor der neue Zug gesetzt war. Geschlagene
Figuren kamen aus `window._svgCache`, das niemand füllte.

## 2026-12-22 — Mit Schwarz spielen

Die Farbwahl steht im Startdialog von Classic 9×9 und Standard 8×8 und wird gemerkt
(`chess_player_color`). `colorForNewGame()` in `js/playerSide.ts` setzt sie nur gegen den
Computer und nur in diesen beiden Modi. Gedreht wird die Reihenfolge der Felder im DOM,
`data-r`/`data-c` bleiben gleich, deshalb funktionieren Klick, Ziehen und Hervorhebungen
unverändert. Angepasst sind Pfeile, Pfeiltasten, Uhren, Bewertungsbalken und 3D-Kamera.
`letAiMove()` stößt den ersten Zug an und auch den nach dem Laden. Aufgaben aus eigenen
Fehlern zeigen das Brett aus Sicht der damaligen Farbe.

Dabei gefunden und behoben: Die Pfeilebene hing am falschen Element, 57 px neben und
hinter dem Brett. Nach dem Laden zog der Computer nicht, wenn er dran war. In 3D waren
die Reihen verkehrt herum beschriftet.

## 2026-12-22 — Totes CSS und gekürzte Roadmap

98 CSS-Regeln entfernt, deren Klassen weder in `index.html` noch in `js/` vorkommen,
darunter `css/debug.css` komplett (das Debug-Panel gibt es nicht mehr). Icons und
Manifest lagen doppelt im Wurzelordner, ausgeliefert wird nur `public/`. Dazu fielen
ein alter Snapshot und sechs ungenutzte Texte weg.
Die Meilensteine M0–M6 stehen jetzt in `docs/archiv/ROADMAP-bis-v2.4.md`.

## 2026-12-22 — Deutscher Text beim englischen Start

Ein E2E-Test fiel in einem von rund 60 Läufen aus: `main.ts` setzt `i18n-pending` als Modul,
und der Browser darf davor schon ein Bild zeigen. `public/lang-guard.js` läuft jetzt
blockierend im `<head>` (eigene Datei, weil die CSP Inline-Skripte sperrt). Der Test
verzögert auch das Einstiegsskript und scheitert ohne die Datei jedes Mal.

## 2026-12-22 — Spielerfarbe statt fest Weiß

Vorbereitung für „Mit Schwarz spielen“. Dass der Computer Schwarz hat, stand an rund
zwanzig Stellen fest im Code (Eingabe, Rückgängig, Wiederholen, Tipps, Remis, Aufgabe,
Statistik, Partieende). Alle fragen jetzt `js/playerSide.ts`, Grundlage ist
`game.playerColor`. Speicherstände merken sich die Farbe, ältere gelten als Weiß.
Dabei behoben: Geschlagene Figuren und Materialvorteil standen beim falschen Spieler.

## 2026-12-22 — Ungenutzter Code und Debug-Protokolle

Funktionen entfernt, die nur noch Tests aufriefen: die leeren Platzhalter aus der
Wasm-Zeit in `aiEngine.ts` (`storeTT`, `probeTT`, `extractPV`, `PST` und weitere), der
Knotenzähler, `isBlack`, `pieceToString`, `coordToAlgebraic` und
`getDiscoveredAttackPotential`. Mit ihnen fallen 25 Tests weg. Die Tests für
Abzugsangriffe prüfen jetzt `getXRayThreats`.

In `bench/` sind fünf Debug-Protokolle (2,8 MB) gelöscht. Ihre Ergebnisse stehen in
`bench/NEGATIVE_RESULTS.md`, die Dateien selbst zuletzt im Tag `v2.4.0`.

## 2026-12-22 — Verkürzte Suche richtig nachrechnen

Ab Tiefe 4 werden späte, ruhige Züge erst flacher geprüft (LMR). Genau nachgerechnet
wurde nur bei `>= beta`. Für den Gegner war das verkehrt herum, und auf der eigenen Seite
zählten ungenaue Werte zwischen `alpha` und `beta`. Jetzt wird jeder Zug nachgerechnet,
der flach geprüft besser aussieht als der bisher beste.

Neu gegen alt, Punkte der neuen Fassung aus zwei Messungen:

| Stufe   | Erste Messung  | Zweite Messung (neue Eröffnungen) |
| ------- | -------------- | --------------------------------- |
| Schwer  | 65 % ± 25 (13) | 65 % ± 18 (20)                    |
| Experte | 42 % ± 36 (6)  | 79 % ± 12 (38)                    |

Die Abstände der Stufen bleiben: Einfach → Mittel 91 % ± 9 (28), Mittel → Schwer 87 % ± 13
(26), Schwer → Experte 59 % ± 22 (17).

Nur zu spiegeln (`<= alpha` für den Gegner) war schneller, spielte auf „Schwer“ aber viel
schwächer: 23 % ± 18 (15 Partien).

## 2026-12-22 — Eigene Fehler mit Erklärung

Zu jeder neuen Aufgabe wird die stärkste Antwort des Gegners gesucht und gespeichert
(`reply`). `js/tutor/mistakeReason.ts` leitet daraus einen Satz ab: Matt, Figurenverlust,
Doppelangriff oder Schach mit Angriff. Behauptet wird nur, was auf dem Brett
nachprüfbar ist. Gleicher Abtausch und Figuren, die auch nach dem besten Zug verloren
gingen, zählen nicht. Ohne klaren Grund bleibt der bisherige Text. Ältere Aufgaben haben
keine Antwort gespeichert und zeigen nur, was der bessere Zug gewinnt.

## 2026-12-22 — Mattsetzen

**Befund:** Mit klarem Vorsprung gewann der Computer oft nicht. „Anfänger“ setzte mit der
Dame allein in keiner von vier Teststellungen matt, „Einfach“ auch nicht mit Dame und Turm.

**Ursachen:**

- **Suchfenster:** Nach einem Fehlschlag wurde es je Tiefe nur um 500 geöffnet. Bei mehr
  Vorsprung stieß jeder Zug an diese Grenze (Bewertung immer genau 1000 oder 1500), und der
  erstbeste wurde gespielt. Jetzt folgt eine Suche mit offenem Fenster.
- **Suchspeicher:** Die TT überlebte zwischen den Suchen, ihre Werte gelten aber nur aus
  Sicht der Seite an der Wurzel. `getTopMoves` (Tipps, Analyse) wechselt die Seiten ab, da
  passte das Vorzeichen nicht. Als bester Zug war zudem der Antwortzug des Gegners
  gespeichert, daher vereinzelt gar kein gültiger Zug. Jetzt leert jede Suche die TT (über
  einen Generationszähler, ohne messbaren Zeitverlust), und Ober- und Untergrenzen stimmen.
- **Bewertung:** Beweglichkeit und Turm-Bonus wogen mehr als der König am Rand.
  `evaluateWonEndgame` zählt bei klarem Vorsprung gegen höchstens 6,5 Bauern Figurenwert nur
  noch Material, Königsabstand und Bauernvormarsch.

**Gemessen:** Klarer Vorsprung gewonnen in 98 von 98 Partien der Stufen untereinander.
Punkte der höheren Stufe: Anfänger → Einfach 88 % ± 10 (n=40), Einfach → Mittel 86 % ± 11
(n=38), Mittel → Schwer 83 % ± 14 (n=23). Dafür macht „Einfach“ jetzt in 26 % statt 18 %
der Züge einen Fehler bis 3,5 Bauern.

Neu gegen alt, Punkte der neuen Fassung:

| Stufe    | Punkte    | Partien |
| -------- | --------- | ------- |
| Anfänger | 81 % ± 13 | 26      |
| Einfach  | 75 % ± 14 | 24      |
| Mittel   | 62 % ± 15 | 21      |
| Schwer   | 67 % ± 27 | 9       |
| Experte  | 54 % ± 21 | 12      |

Anfänger bis Mittel sind vor der Korrektur des Suchspeichers und mit den alten
Fehlerquoten gemessen. Bei „Experte“ ist kein Unterschied belegt.

## 2026-12-22 — Messwerkzeug für Spielstufen

`tools/level-match.ts` (`npm run match:levels`) ersetzt `selfmatch.ts`. Dort liefen beide
Seiten im selben Prozess mit gemeinsamem Suchspeicher, und die Stufen ließen sich nicht
messen. Jetzt hat jede Seite einen eigenen Worker und geht denselben Weg wie im Spiel. Mit
`--old=ORDNER` spielt ein anderer Checkout, z. B. aus `git worktree`. Versuche brauchen
deshalb keine Schalter mehr in der Engine: `bishopPairBonus`, `passedPawnEgMult`,
`lmrBaseDepth` und `nullMoveR` sind mit ihren bisherigen Werten fest eingetragen.

## 2026-12-22 — Spielstufen angeglichen

**Vorher:** „Anfänger“ zog in 25 % der Züge zufällig, „Einfach“ rechnete in 10 % mit
Tiefe 2, „Mittel“ machte keine Fehler.

**Jetzt:** `AI_MISTAKES` legt je Stufe fest, wie oft ein Fehler kommt und was er
höchstens kostet. `getPlausibleMistake` wählt ihn aus acht naheliegenden Zügen, die
0,5 Bauern bis zum Höchstwert schlechter sind als der beste. Die Suchtiefen sind
unverändert.

| Stufe    | Fehler | höchstens |
| -------- | ------ | --------- |
| Anfänger | 35 %   | 5 Bauern  |
| Einfach  | 18 %   | 3 Bauern  |
| Mittel   | 9 %    | 2 Bauern  |

**Gemessen** (Punkte der höheren Stufe, 95-%-Bereich; Partien nach 200 Halbzügen
remis): Anfänger → Einfach 73 % ± 6 (n=60), Einfach → Mittel 67 % ± 10 (n=49), Mittel →
Schwer 72 % ± 13 (n=29), Schwer → Experte 74 % ± 12 (n=17). Anfänger neu gegen alt:
50 % ± 9 (n=50). Zählt man in Remispartien den Materialvorsprung mit, ist der erste
Schritt größer (95 %), die anderen bleiben bei 71 bis 72 %.

## 2026-12-22 — NNUE entfernt

Der Versuch von August war mit −132 Elo [−223..−55] gegen die normale Bewertung
gescheitert (30 % Netz, Tiefe 3, n=80) und seitdem abgeschaltet. Entfernt: Trainingsdaten
und Netze (`data/nnue_*`, 36 MB), sechs Skripte in `tools/`, `js/ai/nnue.ts` und der
Schalter in `evaluate.ts`. Die Messprotokolle `bench/selfmatch_*nnue30*` bleiben. Alles
andere liegt in der Git-Historie, letzter Stand mit NNUE: `7325dc3`.

## 2026-12-22 — Drei Engine-Fehler

Aufgefallen beim Messen der Spielstufen (257 Partien): „Experte“ holte gegen
„Schwer“ 1 Sieg, 6 Remis und 32 Niederlagen.

**ProbCut (ab Tiefe 6, also nur „Experte“):** Nach einem Abbruch gab der Knoten den
Startwert ±30000 zurück, in 9 von 12 Stellungen meldete die Wurzel sofort Gewinn.
Außerdem lag die Schwelle unter Beta statt darüber und galt für beide Seiten
gleich. Entfernt. Die alte Messung „PROBCUT_REDUCTION=3 besser als 2“ betraf Tiefe 5,
wo ProbCut an der Wurzel gesperrt ist und nie lief. Die Singular-Suche nutzte für alle
Alternativen denselben TT-Schlüssel (0,0), jetzt den der Stellung.

**Zeitlimit:** Nach Ablauf kehrte nur jeder 256. Knoten zurück, kleine Schlagfolgen
zählten gar nicht mit. Einzelne Züge dauerten bis zu 100 s. `SearchClock` gilt für
die ganze Suche und beendet sie sofort. Die Sortierung der Schlagzüge verglich nur
einen der beiden Züge, jetzt ist es MVV-LVA.

**Wiederholung:** Der Worker bekommt `positionHistory`. Eine Stellung der Partie zählt
in den ersten zwei Halbzügen als Remis.

**Alt gegen neu** (gleiche Eröffnungen, Farben getauscht, je Stufe; nicht alle Partien
wurden im Zeitfenster fertig): Experte 18/2/0, Schwer 7/8/3, Mittel 4/9/4, Einfach 4/21/3
(Siege/Remis/Niederlagen der neuen Fassung). „Experte“ gegen „Schwer“, beide neu:
8/9/0. Längster Zug 8,2 s statt 99,6 s.

## 2026-12-22 — Nachspiel-Analyse und Aufgaben aus eigenen Fehlern

**Befund:** Kein Zug bekam je eine `classification`. `analyzeGame` zählte jeden als
„Gut“, deshalb zeigte das Spielende-Fenster immer 80 %. Der Code mit der
Engine-Analyse (`AnalysisUI.startFullAnalysis`) wird nirgends aufgerufen.

**Lösung:** `js/tutor/gameReview.ts` lässt jeden Zug des Spielers zusammen mit den
besten Kandidaten suchen (`getTopMoves` mit `include`), beide Werte haben also
dieselbe Tiefe. Dafür laufen bis zu drei eigene Worker. Ohne Analyse steht jetzt
„–“ statt einer Prozentzahl.

**Aufgaben:** ab 2 Bauern Verlust, höchstens drei gleich gute Lösungen, Stellung
nicht schon entschieden (±10), tiefer nachgerechnet, höchstens drei je Partie.
Unbekannte Züge prüft die Engine, bevor sie als falsch gelten. Vorerst nur auf dem
normalen 9×9-Brett.

**Gemessen** (Partien von der Grundstellung, 20 % Zufallszüge, 30 eigene Züge):
1,7 bis 4,9 s auf 64 Kernen. Auf langsamen Geräten begrenzt die Suchzeit von 1,5 s
je Zug die Dauer.

## 2026-12-22 — Falsche Anzeigen

**Puzzles:** `executeMove` lief nach einem gelösten Puzzle in `finishMove`. Das Matt
beendete die „Partie“, mit Spielende-Fenster, Bestenliste, Statistik und Erfolg.
`finishPuzzleMove` wechselt jetzt nur die Seite. Alte Einträge bleiben stehen, sie
sind von echten Siegen nicht sicher zu unterscheiden.

**Kampagne:** `CampaignReview` schätzte die Genauigkeit aus Partielänge und
Schlagzügen. Klasse und Anzeige sind entfernt.

**Toter Code:** `AnalysisUI.startFullAnalysis` und `showAnalysisPrompt` entfernt,
niemand rief sie auf.

## 2026-12-22 — Aufräumen

Entfernt: `js/ai/MoveOrdering.ts` (nur noch von eigenen Tests importiert, die Suche
sortiert in `search.ts`) mit drei Testdateien (deshalb 3828 → 3790 Tests),
`.eslintrc.json` (ESLint 10 liest nur `eslint.config.mjs`) und die Eröffnungsbücher
im Hauptordner. Das 8×8-Buch dort war identisch mit `public/`, das 9×9-Buch ein
Stummel. `npm run train` schreibt weiter in den Hauptordner, der Pfad ist jetzt in
`.gitignore`.

Umbenannt: `js/ai/AnalysisManager.ts` → `js/campaign/CampaignReview.ts`, weil es
zwei Klassen namens `AnalysisManager` gab. Alte Pläne liegen in `docs/archiv/`.

Dabei aufgefallen, nicht geändert: Die „Genauigkeit“ nach einem Kampagnensieg ist
eine Schätzung aus Partielänge und Schlagzügen, keine Analyse.

## 2026-12-16 — Figurenpreise gemessen

Selbstspiel mit zufälligen Armeen im 3×3-Feld (Tiefe 4, Farben getauscht, 3386
Partien, Budget 25 gegen 25 und 25 gegen 17 bis 24), danach logistische
Regression auf die Figurenzahlen. Werte in Punkten: Bauer 0,4 · Springer 2,3 ·
Läufer 3,1 · Turm 4,4 · Nachtreiter 4,1 · Erzbischof 6,5 · Kanzler 8,0 ·
Dame 8,4 · Engel 14,1. Weiß ist rund 1,6 Punkte im Vorteil (57 %).

Geändert: Engel 12 → 14, Nachtreiter 6 → 4. Die kleineren Abweichungen bleiben,
sie hängen zu stark an der geringen Suchtiefe.

Beim Messen aufgefallen: `EVAL_VALUES` in `evaluate.ts` und `search.ts` hatte
keinen Eintrag für den Nachtreiter. Mit 600 holt die Engine 54,8 % ± 2,8 gegen
die alte Fassung (Armeen mit Nachtreiter). 430 statt 600 macht keinen messbaren
Unterschied (49,3 % ± 1,5). Partien ohne Nachtreiter sind nicht betroffen.

## 2026-12-16 — Wiederholen und Umwandlung

`undoMove()` nimmt gegen die KI Zug und Antwort zurück, `redoMove()` brachte nur
den Zug zurück; danach rechnete die KI neu. Jetzt spielt es die gespeicherte
Antwort mit (`game.replayingReply` hält die KI so lange an) und übernimmt die
damals gewählte Umwandlungsfigur. Im Modus `standard8x8` bietet der Dialog nur
noch Dame, Turm, Läufer und Springer an; die KI wandelte schon immer nur so um.

## 2026-12-16 — Partie-Ansicht: freies Brett

**Gemessen** (Menü offen, 9×9): 1280×720 verdeckte 18 Felder und 358 px des Menüs
lagen im Scrollbereich; 1024×768 ebenfalls 18 Felder. Im Handy-Querformat
667×375 lag schon die geschlossene Aktionsleiste über der weißen Grundreihe.

**Lösung:** `DOMHandler.placeOverflowMenu()` legt das Menü rechts neben das Brett,
wenn dort mindestens 170 px frei sind. Im Querformat steht die Leiste senkrecht am
Rand, das Menü öffnet sich links davon. Am PC und Tablet jetzt 0 verdeckte Felder,
kein Scrollen. Auf Handys liegt das offene Menü weiter über dem Brett, dort fehlt
der Platz.

## 2026-12-16 — Aktionsprotokoll im Fehlerbericht

Der Tastaturfehler unten löste keine Warnung aus; sichtbar wäre er nur im Ablauf
gewesen. `js/utils/actionLog.ts` merkt sich deshalb die letzten 40 Aktionen im
Speicher und gibt sie nur im Bericht aus, nicht in der Konsole. Klicks und Tasten
kommen aus je einem zentralen Listener, dazu Partiestart mit Nummer, Züge, Dialoge,
Meldungen und Dauer der Tippsuche. Eingaben in Textfelder werden nicht erfasst.

## 2026-12-16 — Tastatur ab der zweiten Partie

`App.init()` läuft bei jedem Partiestart und legte jedes Mal einen weiteren
`KeyboardManager` an, ohne den alten zu entfernen. Ab der zweiten Partie wirkte
jede Taste mehrfach. Jetzt ruft `init()` vorher `dispose()` auf. Die Module lädt
es parallel; vorher blieben Tasten beim ersten Start ein bis zwei Sekunden ohne
Wirkung.

## 2026-12-16 — Deploy wartet auf das Paket

Drei Veröffentlichungen scheiterten mit `No artifacts named "github-pages"`,
obwohl der Upload 0,4 s vorher geklappt hatte: GitHub listete das Paket noch
nicht. Ein Neustart lud ein zweites mit gleichem Namen hoch und scheiterte an
`Multiple artifacts`. Der Job wartet jetzt, bis das Paket gelistet ist, und
benennt es je Versuch.

## 2026-12-16 — „Fehler melden“ mit Konsolenmeldungen

**Anlass:** Die Zeitüberschreitungen der Tipps fielen nur auf, weil ein Nutzer
seine Konsole kopiert hat. Der vorhandene Bericht enthielt nur Abstürze aus
`ErrorManager`, keine Warnungen.

**Lösung:** `js/utils/consoleLog.ts` merkt sich ab dem Start die letzten 40
Warnungen und Fehler im Speicher. Kopiert werden alle, in die GitHub-URL kommen
wegen der Längengrenze zwölf. Meldungen aus Workern landen nur dann im Bericht,
wenn der Hauptthread sie ausgibt.

**Nebenbei:** `window.open` mit `noopener` liefert immer `null`, deshalb kam bei
jeder Meldung „Popup blockiert“. Der alte E2E-Test ersetzte `window.open`.

## 2026-12-16 — Tipps: falsche Bewertung und Zeitüberschreitungen

**Anlass:** Konsolenprotokoll eines echten Nutzers, `requestTopMoves timed out`
in Serie. Automatisierte Browser suchen per `navigator.webdriver` nur 1 s auf
Tiefe 2 und zeigen sonst Platzhalter; deshalb war kein Test rot.

**Zeitüberschreitung:** `H` war in `DOMHandler` und `KeyboardManager` belegt.
`requestTopMoves` tauschte `worker.onmessage` aus; bei zwei Anfragen stellte die
erste Antwort den alten Handler wieder her, die zweite ging verloren. Tipps
haben jetzt einen eigenen Worker, gleiche Anfragen teilen sich eine Suche, eine
neue Stellung beendet die alte.

**Bewertung:** `getTopMoves` durchsuchte für jeden Kandidaten die Stellung vor
dem Zug. Jetzt wird der Zug ausgeführt und die Antwort des Gegners gesucht; der
beste Zug der Hauptsuche ist immer Kandidat. Auch Analyse und Variantenbaum
nutzen das. Die Spielstärke der KI bleibt gleich: Der absichtliche Patzer unter
1400 Elo wählt weiter nach der Schnellbewertung.

## 2026-12-16 — Aufräumen vor dem ersten Beitrag

`withHalo` (`js/assets/pieces/halo.ts`) zeichnet jede Figur einmal breiter und
einfarbig hinter sich selbst. „Minimalistisch“ (beide Farben, Weiß jetzt weiß
gefüllt) und das schwarze „Holz“ bekommen so eine helle Kontur, ohne die Formen
zu ändern. Die Statuspille startet übersetzt („Lädt…“/„Loading…“), und die
Zugbewertung blendet sich aus, solange das „Mehr“-Menü offen ist.

## 2026-12-16 — Sprache nach Browser, Link-Vorschau

**Anlass:** Vor dem ersten öffentlichen Beitrag: Die Seite startete immer
deutsch, und geteilte Links hatten keine Vorschau.

**Lösung:** `readInitialLocale` nimmt die gespeicherte Wahl, sonst
`navigator.language` (`de*` → Deutsch, alles andere Englisch). Englisch lädt
die Wörterbücher vor dem ersten Paint (`html.i18n-pending`). Open-Graph-Angaben
stehen statisch und englisch in `index.html`, weil Vorschaudienste kein
JavaScript ausführen; `public/og-image.png` ist 1200×630.

**Tests:** Vitest und Playwright laufen fest mit `de-DE`, `e2e/locale.spec.ts`
prüft Englisch und Französisch. Die Lighthouse-Messung der CI sieht seitdem
die englische Fassung.

## 2026-12-16 — Shop mit echten Figuren

**Anlass:** Im Shop war der Erzbischof eine Burg, der Kanzler eine Waage, der
Nachtreiter ein Einhorn, ohne Namen. Auf dem Brett sahen alle anders aus.

**Lösung:** `renderShopIcons` zeichnet `PIECE_SVGS` in die Knöpfe, dazu
`piece.*` als Name. Die Auswahlzeile steht über dem Raster und nutzt
`moveHint` aus `PieceHint`, damit die Zugweise nur an einer Stelle steht.

**Nebenbefund:** Das Panel lag je nach Breite über bis zu sechs Brettspalten.
Im Querformat rückt das Brett jetzt daneben (Spielerkarten beim Aufstellen
ausgeblendet), auf hohen Tablets kommt das Panel von unten.
`e2e/shop-layout.spec.ts` prüft sieben Bildschirmgrößen per Hit-Test.

## 2026-12-16 — Handy-Rundgang: Antippen, Shop und „Mehr“-Menü

**Anlass:** Alle Modi auf 390×844 mit echten Touch-Ereignissen durchgespielt,
Konsole mitgeschnitten. Die Konsole war leer, die Bedienung trotzdem kaputt.

**Antippen:** `touchstart` unterdrückt per `preventDefault` den Klick,
`touchend` wertete den Tipp als Zug auf dasselbe Feld (`invalid-move`). Figuren
ließen sich nur ziehen. Jetzt wählt ein Tipp aus. `touch-drag.spec.ts` hatte
das alte Verhalten festgeschrieben, die übrigen Handy-Specs nutzten `click()`,
also eine Maus.

**Abdunklung:** `#sheet-backdrop` war Geschwister von `#game-layer` (z-index
99 gegen 50) und lag damit über Shop, „Mehr“-Menü und Brett. Es liegt jetzt im
Layer; der Shop dunkelt gar nicht mehr ab, weil das Brett beim Aufstellen
antippbar sein muss.

**Einstellungen:** Zwei verfrühte `</div>` schlossen `#view-settings` nach
„Spiel & Sound“. Die Tag-Balance stimmte, weil am Dateiende zwei fehlten.

**Verifikation:** `e2e/mobile-touch.spec.ts` mit `tap()`: Zug, „Mehr“-Menü,
Aufstellen samt Kauf, Puzzle-Liste, Einstellungs-Tab.

## 2026-12-16 — Figuren-Erklärung beim Antippen

**Anlass:** Beim Antippen des Erzbischofs erschienen nur Zugpunkte. Wer das
Tutorial wegklickt, erfährt in der Partie nicht, was die Figur ist.

**Umsetzung:** `js/ui/PieceHint.ts` schreibt am Ende von `renderBoard` eine
Zeile in `#piece-hint` (`role="status"`), für `a`, `c`, `e`, `j` beider Farben.
Sie schwebt über der Aktionsleiste und belegt keinen Platz, damit das Brett
nicht verrutscht; im Handy-Querformat steht sie rechts neben der Leiste.

**Verifikation:** `tests/ui/PieceHint.test.ts`, `e2e/piece-hint.spec.ts` (vier
Bildschirmgrößen: Text, Brett bleibt stehen, Hinweis nicht auf dem Brett).

## 2026-12-16 — Figuren und Handy-Layout vor dem Playtest

**Anlass:** Die Live-Seite einmal wie ein neuer Spieler angespielt, auf
1280×800 und 390×844, vor den Einladungen zu #225.

**Figuren:** Der Königs-Pfad war in sechs Sets kaputt und lief schief aus der
Figur. Beim Erzbischof hatte der Körper in Klassisch, Frost und Infernale
`fill="none"`: Der weiße sah auf seinem dunklen Startfeld schwarz aus. Beide
sind neu gezeichnet. Schwarze Figuren in Klassisch und Modern haben eine helle
statt einer schwarzen Kontur. In Modern, Holz, Minimalistisch und Pixel fehlte
der Nachtreiter, `BoardRenderer` schrieb dafür „undefined“ aufs Feld;
`index.pure.test.ts` verlangt jetzt alle zehn Figuren je Set und Farbe.

**Handy:** Die Seitenleiste stand als Block über dem Inhalt, „Klassisch 9×9“
begann bei ~1270 px. Sie ist jetzt eine Tab-Leiste, die Karten sind kompakt.
Der Bewertungsbalken lag auf den Reihenzahlen, sein Wert auf der 1; er hat
jetzt eine eigene Spalte. `#board-container` war `100vw` breit, obwohl
`.game-area` seitliches Padding hat.

**Erfolge-Knopf:** Er hing direkt im Flex-Container `#main-menu` und wurde zur
bildschirmhohen gelben Spalte, auch auf dem Desktop. Jetzt steht er in der
Navigation.

**Verifikation:** `e2e/mobile-layout.spec.ts` (390×844) prüft Sichtbarkeit und
Überdeckung, dazu Screenshots bei 320, 390, 700 und 1280 px.

**Offen:** „Minimalistisch“ und das schwarze „Holz“-Set haben auf dunklen
Feldern weiter wenig Kontrast.

## 2026-12-11 — Wörterbücher nach dem ersten Paint, Lighthouse komprimiert

**Anlass:** Die Lighthouse-Warnungen aus `STATUS.md`: FCP 1,97 s (Warnwert
1,8 s), Gesamtgewicht 708 KiB (Warnwert 500 KiB). `main.js` hatte 132 KiB,
fast alles die beiden Wörterbücher aus `js/i18n.ts`, weil `main.ts`
`initI18n()` statisch importierte.

**Umsetzung:** `js/i18nLocale.ts` liest die gespeicherte Sprache ohne
Wörterbücher. Bei `de` lädt `main.ts` `i18n.ts` erst nach dem ersten Paint,
wie die übrigen Chunks: Das Markup ist deutsch, vorher gibt es nichts zu
tun. Bei einer anderen Sprache lädt es sofort, und `html.i18n-pending` hält
den Body unsichtbar, bis übersetzt ist. App und AchievementUI starten erst,
wenn die Sprache gesetzt ist. `main.js`: 132 → 6 KiB.

**Was dabei auffiel:** Der erste Lauf maß FCP 2,12 → 1,50 s, aber LCP
2,64 → 5,29 s. `applyI18n` schrieb auch unter `de` jeden Text zurück. Das
ersetzte die Textknoten, und weil das jetzt nach dem ersten Paint geschah,
zählte Lighthouse sie als neues LCP-Element. Seitdem schreibt `applyI18n`
nur, wenn sich Text oder Attribut ändert: 0,99 / FCP 1,50 s / LCP 2,10 s.

**Gesamtgewicht:** Die CI lieferte `dist/` mit `http-server` ohne
Kompression aus, GitHub Pages komprimiert. Die 713 KiB waren unkomprimierte
Bytes; ein Browser lädt von der Live-Seite rund 200 KiB (`main.js` dort
43 KB statt 132 KB, mit `curl --compressed` gemessen). Der Lighthouse-Job
komprimiert den Build jetzt vor (`gzip -k`) und serviert mit `-g`.
Komprimiert, je 5 Läufe: `main` 1,00 / FCP 1,07 s / LCP 1,52 s / 203 KiB,
nach dem Umbau 1,00 / 0,92 s / 1,35 s / 201 KiB.

**Verifikation:** `tests/i18nLocale.test.ts`, `tests/i18n.noRewrite.test.ts`
(schlägt fehl, wenn das Zurückschreiben wiederkommt) und in
`e2e/i18n.spec.ts` ein Reload unter Englisch mit um 800 ms gebremstem
Wörterbuch-Chunk, der in jedem sichtbaren Frame den Titel notiert. Ohne die
`i18n-pending`-Regel sah er 20 Frames „Neues Spiel“ und schlug fehl. vitest
3759/3759, Playwright 186/186 (zweimal hintereinander).

## 2026-12-10 — Rückmeldung nach jeder Partie (PR #366)

**Anlass:** Der Playtest (#225) hat keine Daten. Der einzige Rückkanal im Spiel
war „Problem melden“, und der öffnet ein GitHub-Issue. Tester ohne Konto
kommen da nicht weiter, und für „das war nett, aber der Shop war unklar“ ist
ein Issue zu schwer.

**Umsetzung:** `js/ui/gameFeedback.ts`. Das Spielende-Fenster zeigt fünf Sterne
(native Radio-Buttons, 44-px-Ziele) und ein optionales Textfeld. Ein Stern
speichert sofort in `localStorage` (`schach9x9_playtest_feedback`, die neuesten
100), denn „Nächste Mission“ in der Kampagne lädt die Seite neu. Der Text hängt
sich an denselben Eintrag; ohne Stern entsteht keiner. Pro Eintrag: Modus,
Brett, Level, KI-Stufe, Ergebnis aus Spielersicht, Zugzahl, Version.
„Rückmeldungen kopieren“ liefert Klartext, eine Zeile pro Partie. Der Aufruf
sitzt im zentralen `handleGameEnd`, damit Matt, Aufgabe, Remis und Zeit
gleich behandelt werden.

**Verifikation:** Unit-Tests für Speicher, Export und Karte (100 % der
Zeilen), neue E2E-Spec `e2e/game-feedback.spec.ts` (aufgeben, bewerten,
kopieren, neu laden). Die zwei DOM-Snapshots unterscheiden sich nur um die
neue Sektion. Lokal vitest 3752/3752, 43/43 E2E in den betroffenen Specs, Axe
ohne Verstöße; CI auf dem PR grün. Screenshots Desktop und 390 px geprüft.

## 2026-12-10 — Release v2.2.2 „Schneller Start“ (PR #365)

**Inhalt:** alles seit `v2.2.1`. Lazy-Chunks nach dem ersten Paint (#364,
Lighthouse 12.6.1: 0,75 → 0,96), statische Tagespuzzle-Karte (#362), 3D-Ringe,
Ressourcen-Lecks und Kamera (#338), die letzten Übersetzungsreste (#338), der
Spielername aus dem base3-Link (#339) und die Coverage-Runden 3–19.

**Schnitt:** `package.json` 2.2.1 → 2.2.2, kuratierter CHANGELOG-Abschnitt,
neuer Stand in STATUS, README und ROADMAP. Tag `v2.2.2` (annotiert) auf dem
Merge-Commit `073a788`, GitHub-Release mit deutschen Notizen.

**Verifikation:** Pre-Push-Hook lokal (eslint, vitest 3744/3744). CI auf dem PR
und auf `main` `073a788` grün, inklusive E2E und CodeQL (Run 48536688715).

**Anmerkung:** Streng nach SemVer wäre das v2.3.0, weil #339 ein kleines
Feature ist. Es blieb bei 2.2.2, weil der Spielername nur eine Anzeige ist und
kein neuer Modus.

## 2026-12-10 — Lazy-Chunks nach dem ersten Paint (Branch `perf/defer-lazy-chunks`)

**Ursache:** `js/main.ts` startete die Imports von `views.css`, `AchievementUI` und `App` (mit OverlayManager, zusammen ≈ 390 KiB) sofort beim Ausführen, ~88 ms nach der Navigation. Der Browser zeichnete das Menü erst bei ~135 ms. Lighthouse 12.6.1 (die CI-Version) rechnet in seiner Simulation jede Anfrage, die vor dem ersten Zeichnen startet, in FCP und LCP ein: 0,75, FCP 3,26 s, LCP 4,92 s.

**Fix:** `js/utils/afterFirstPaint.ts` löst auf, sobald der `paint`-Eintrag `first-contentful-paint` da ist, danach starten die drei Imports. `requestAnimationFrame` allein reicht nicht: es feuert, wenn das Bild erzeugt wird (~81 ms), präsentiert wird es später (~135 ms) — gemessen, die Anfragen lagen damit noch vor dem Paint. Ein Hintergrund-Tab zeichnet nie; eine Zeitgrenze von 1 s startet die App dann trotzdem. Ohne Paint-Timing (jsdom, alte Engines) reicht ein Animation-Frame.

**Messung** (`tools/lighthouse-local.mjs`, jetzt fest auf 12.6.1, `http-server dist -s`, je 5 Läufe):

|         | perf     | FCP    | LCP    |
| ------- | -------- | ------ | ------ |
| `main`  | 0,75     | 3,26 s | 4,92 s |
| mit Fix | **0,96** | 1,97 s | 2,50 s |

Die Anfragen starten jetzt 3–5 ms nach dem beobachteten ersten Paint (drei Einzelläufe). **Für echte Nutzer neutral:** Playwright mit CPU 4× ergab erstes Zeichnen 240 → 216 ms und App bedienbar 255 → 257 ms (Median aus 5). Mit langsamem 4G + CPU 4× waren es 1336 → 1332 ms und 3829 → 3831 ms. Der Gewinn liegt in der Lighthouse-Simulation, nicht in der gefühlten Ladezeit. Er kostet aber auch nichts.

**Messfehler unterwegs (zur Warnung):** Eine Zwischenmessung zeigte 0,75 für den fertigen Build. Auf demselben Port lief noch der Server der vorigen Variante (`pkill -f` hatte den `node`-Kindprozess nicht getroffen). Vor jeder Messung prüfen, welcher Build ausgeliefert wird (Hash von `main-*.js`).

**E2E:** Die App startet jetzt nach dem `load`-Ereignis, nicht mehr davor. Fünf Specs klickten direkt nach `page.goto`/`reload` ins Menü, ohne auf `body.app-ready` zu warten (drei davon schlugen fehl: `accessibility.spec.ts` „Game Board“, `campaign.spec.ts` „a learned talent“, `fuzz.spec.ts`). Sie warten jetzt wie die übrigen Specs auf `app-ready`. Playwright 184/184.

**Tests:** `tests/utils/afterFirstPaint.test.ts` (4): löst sofort auf, wenn schon gezeichnet wurde; wartet auf `first-contentful-paint` und nicht auf `first-paint`; gibt nach der Zeitgrenze auf; fällt ohne Paint-Timing auf einen Frame zurück. `vitest` 307 Dateien / 3744 Tests, `npm run lint` und Build grün.

## Bis 2026-11-22 — ehemals „Nächster konkreter Schritt“ in ROADMAP.md

Unverändert aus [`ROADMAP.md`](ROADMAP.md) übernommen am 2026-12-11. Die
Roadmap nennt dort seitdem nur noch den nächsten Schritt.

**Nächster konkreter Schritt:** `main` ist `5473520` (2026-11-22). PR #294
(i18n-Restgruppen, DOM-Timer zentral) ist gemerged und damit auf der Live-Seite
wirksam; der Playtest aus [`PLAYTEST_PROTOCOL.md`](PLAYTEST_PROTOCOL.md) samt
[`PLAYTEST_BOBLATT.md`](archiv/playtest-lang/PLAYTEST_BOBLATT.md) bleibt der nächste Datenpunkt.
Track B bei SF 1600 ist jetzt gemessen (`bench/sf_match_m5_elo1600_n40.log`:
0.100 / ≈ −382, n=40) — die M5-Schwelle bleibt zu, die Engine eingefroren.
Die Runde davor hat die **i18n-Schale geschlossen** (#271 Puzzletexte + Kampagnen-Intro + Rest-UI/Logs, #276 zweite Textschicht; de bytegleich, Audit-Test je Schlüssel), **zwei Axe-Befunde behoben**, die durch die Mobil-Fix erst sichtbar wurden (#271/#272), **zwei flaky vitest-Quellen entfernt** und den Angel-Timing-Assert entschärft (#271/#277), **die dokumentierten Git-Haken wirklich aktiviert** (#274), **die Lighthouse-Abfrage auf Median aus drei Läufen** umgestellt (#278) und **README/STATUS/ROADMAP auf den Ist-Stand** gebracht (#273/#275/#279/#280). Der Playtest aus [`PLAYTEST_PROTOCOL.md`](PLAYTEST_PROTOCOL.md) samt [`PLAYTEST_BOBLATT.md`](archiv/playtest-lang/PLAYTEST_BOBLATT.md) bleibt der nächste Datenpunkt; Lighthouse misst jetzt als Median 0,75 (CI-Drosselung) bei Budget 0,90. Die Engine bleibt eingefroren. Akt IV (Kapitel 19–25) sind Mattaufgaben auf `main`; Kapitel 26 gibt es nicht. Zeitüberschreitung und die Remisregeln laufen über `handleGameEnd`. Brett-Quadrat, Kreuz-Korridore, die KI-Aufstellung (weiß wie schwarz) und die Statuspille bei `GAME_OVER` sind repariert und live verifiziert. jsdom 31.0.1, vite 8.3.8 und prettier 3.10.1 sind gemergt (#238/#239), die jsdom-31-Serialisierung dreier CSS-Erwartungen ist gefixt (#240), der Promotions-Visual-Test prüft jetzt wirklich (#242), der 3D-Visual-Test wieder (#247), die Icons sind echte PNGs (#248), der PWA-Precache gefüllt (#246). Der Playtest aus [`PLAYTEST_PROTOCOL.md`](PLAYTEST_PROTOCOL.md) samt [`PLAYTEST_BOBLATT.md`](archiv/playtest-lang/PLAYTEST_BOBLATT.md) ist der nächste Datenpunkt. Lighthouse misst seit dem Budget-Fix echt (Zahlen in [`STATUS.md`](../STATUS.md)): Performance 0,68 bei einem Budget von 0,90. Der Skin-Hebel ist ausgemacht und fallen gelassen — er senkt die Übertragung (566 → 504 KiB), aber nicht die Zeit; `tools/lighthouse-local.mjs` misst das. Der View-CSS-Hebel ist dagegen umgesetzt (#252): Shop, Analyse, Promotion und Debug liegen in `css/views.css`, per Dynamic Import nachgeladen — FCP 1,95 → 1,69 s (Median aus 5 Läufen, deterministisch), Startseite pixelgleich. Was dann noch übrig bleibt, ist JS, nicht CSS: 175 KiB ungenutztes JavaScript im Initial-Bundle (der 3D-Chunk ist schon lazy, die Analyse-Oberfläche nicht), dazu TTI 3,5 s. Die Schrift ist seit #253 selbst gehostet (`public/fonts/outfit-latin.woff2`), die App macht **keine** Third-Party-Requests mehr, und offline lädt die Schrift aus dem Precache (`document.fonts` meldet `Outfit loaded`). Was die Barriere betrifft: eine Axe-Auffahrt über sieben Zustände (`692680d`) fand das Brett ohne `role="row"`-Ebene (81 gridcells ohne Reihe, zwei critical-Regeln), ein inaktives Menü im Accessibility-Tree, eine `display:none`-H1 und h1→h3-Überschritte — alles behoben, **0 Verstöße**. Dabei fiel auf, dass die Brett-Zellen auf kleinen Viewports 24×26 statt 24×24 maßen, weil `1fr` den Min-Inhalt der Figuren zulässt; `minmax(0, 1fr)` stellt die Quadratur wieder her. Axe ist seitdem der vierte Gate-Pfeiler neben `vitest`, `tsc`/`eslint` und `playwright` — `e2e/a11y.spec.ts` läuft im blocking e2e-test-Job. Aus derselben Live-Messung kam noch der 3D-Befund: `App.init()` rief `init3D()` selbst auf, sodass jeder Partiestart den 595-KiB-3D-Chunk lädt (511 → 1234 KiB Transfer, nach dem Fix 652 KiB) und offline eine ungehandelte Rejection auslöst; der Toggle erzeugt die Engine jetzt wirklich erst beim ersten Klick. Dabei kam ein CI-Befund ans Licht: der CI-Gate-Step prüfte `lint`, `test` und `build`, nicht aber `e2e-test`, obwohl die Branch-Protection „E2E Tests (Playwright)" als required check verlangt — der Gate konnte grün sein, während E2E rot war. Die Bedingung enthält jetzt `e2e-test`.

**Zweisprachige UI (geschlossen, #271/#276):** deutsch/englisch umschaltbar, Wahl persistent, **komplette Schale** über `t()` — statische Menüs, Toasts, Tutor, Kampagnen-, Puzzle- und Analyse-Texte, Rest-UI und Spiel-Logs (`log.*`). Zwei Sweeps (Umlaut-Filter, dann deutsche Wörter) sowie ein Audit-Test, der für jeden Schlüssel eine Setzstelle verlangt; `tests/puzzle/puzzleI18n.test.ts` prüft zusätzlich, dass sich die englischen Werte je Puzzle von den deutschen unterscheiden.

## Bis 2026-12-10 (ehemals STATUS.md)

Laufender Zustand des Repos `bumblei3/schach9x9`.
Release-Tag ist `v2.2.1`. `main` ist `2e0b544` (Merge von PR #360). Akt IV (Kapitel 19–25) liegt auf `main`: stille Mattaufgaben, kein Stellungstext. Kapitel 26 gibt es nicht.
`ROADMAP.md` ist die Planung, `bench/NEGATIVE_RESULTS.md` die verworfenen Hebel.

**Tagespuzzle-Karte nicht mehr nach dem Laden umgehängt (2026-12-10, Branch `perf/daily-card-lcp`, PR #362) — korrigiert: die CI-Zahl ändert sich nicht.** `index.html` stellte die Tagespuzzle-Karte an Position drei, `syncDailyPuzzleMenu()` verschob sie nach dem JS-Load für „heute ungelöst“ (jeder Erstbesuch) hinter Fortsetzen. Das Umhängen zeichnete die Karte neu, und ihr 📅-Symbol wurde zum LCP-Element. Fix: die Karte steht im HTML schon an der Position für „ungelöst“, und die Funktion verschiebt nur noch, wenn sie nicht schon richtig steht. **Messung, korrigiert:** Die erste Fassung dieses Eintrags meldete perf 0,82 → 1,00 und LCP 4,84 → 1,20 s. Das kam aus `tools/lighthouse-local.mjs`, das `lighthouse@latest` holt (13.8.0); die CI fährt 12.6.1 und simuliert anders. Mit 12.6.1 lokal (je 5 Läufe, `http-server dist -s`): `main` 0,75 / LCP 4,92 s (LCP-Element 4× Karte, 1× Logo), mit Fix 0,75 / LCP 4,92 s (5× Logo). Die CI misst auf dem PR ebenfalls 0,75 wie auf `main`. Der Fix macht das LCP-Element stabil und spart das Umhängen, die Zeit bleibt. **Die eigentliche Ursache der 4,9 s:** Im Browser beobachtet sind FCP und LCP 135 ms; Lighthouse 12 rechnet in der Simulation alle Anfragen ein, die vor dem ersten Zeichnen starten — und `main.js` fordert App, OverlayManager und weitere Chunks (≈ 390 KiB) schon nach ~88 ms an. Nächster Hebel: diese Imports erst nach dem ersten Zeichnen starten, gemessen mit 12.6.1. Tests: drei neue in `tests/ui/dailyPuzzleMenu.test.ts` (keine DOM-Mutation, wenn die Karte richtig steht; `index.html` platziert sie für „ungelöst“), ohne den Fix rot. Verifiziert: `vitest` 306 Dateien / 3740 Tests, `tsc`/`eslint` grün, Playwright 184/184.

**Coverage-Restrunde 19: CampaignUI (2026-12-08, Branch `test/coverage-campaign-ui`):** Die letzten Statement-Lücken von `js/ui/CampaignUI.ts` geschlossen (JSON-Messbasis über die volle Suite): 175/175 Statements (100 % — keine offene Zeile). Neu abgedeckt (neue Datei `tests/ui/CampaignUI.coverage.test.ts`, 8 Tests): der `i18n:locale-changed`-Listener (Labels neu gesetzt, sichtbare Ansicht per `switchView(currentView)` neu gerendert), die Guards bei fehlenden View-/Grid-Elementen in `switchView`/`renderLevels`/`renderPerks`/`renderArmy`, der Kauf-Button-Klick im Shop (Gold ausgeben, Perk freischalten, Erfolgs-Toast), `buyPerk` bei bereits freigeschaltetem Perk (ohne Goldausgabe) und bei zu wenig Gold (Fehler-Toast), sowie die Difficulty-Farben `medium`/`expert` in der Level-Liste. Keine Produktionscode-Änderung. Verifiziert: `vitest` 306 Dateien / 3737 Tests, `tsc`/`eslint` (geänderte Dateien) grün; Build + Smoke-/Kampagnen-E2E 40/40.

**Coverage-Restrunde 18: puzzleManager (2026-12-08, Branch `test/coverage-puzzle-manager`):** Die letzten Statement-Lücken von `js/puzzleManager.ts` geschlossen (JSON-Messbasis über die volle Suite): 103/103 Statements (100 % — keine offene Zeile). Neu abgedeckt (neue Datei `tests/puzzleManager.coverage.test.ts`, 6 Tests): der Infinite-Mode-Abbruch in `loadPuzzle` (Generator liefert `null` → `false`), der fehlende Slot innerhalb der Liste (`false` ohne State-Änderung), `randomPuzzle` in allen drei Zweigen (leere Liste → `false`; deterministisch erstes ungelöstes Puzzle bei `Math.random() === 0` nach Markieren des ersten als gelöst; Fallback auf alle Puzzles, wenn alle gelöst sind) und der Storage-Fehlerpfad in `markSolved` (werfendes `getItem` → Warnung, kein Throw). Keine Produktionscode-Änderung. Verifiziert: `vitest` 305 Dateien / 3729 Tests, `tsc`/`eslint` (geänderte Dateien) grün; Build + Smoke-/Puzzle-E2E 12/12.

**Touch-Drag-Spec entkoppelt von fixer Wartezeit (2026-12-08, Branch `fix/touch-drag-polling`):** `e2e/touch-drag.spec.ts` wartete nach der Geste fix 600/500 ms und behauptete dann `moveHistory.length === 1` — eine Rennbedingung (langsamer Runner: Zug noch nicht durch; schnelle KI-Antwort: schon 2 Züge in der Historie), die den main-Lauf von PR #358 einmal rot gemacht hat, während der PR-Lauf mit identischem Produktionscode grün war. Jetzt pollen alle drei Tests auf den beobachtbaren Endeffekt: Test 1 auf Bauer auf e4 plus erster History-Eintrag exakt `(7,4) -> (5,4)` (unabhängig davon, ob die KI schon geantwortet hat), Tests 2/3 auf die Invalid-Move-Feedback-Klasse am Zielfeld als Nachweis der touchend-Verarbeitung, danach die Null-Züge-Aussage. Keine Produktionsänderung. Verifiziert: Spec lokal 9/9 (3 Tests × 3 Wiederholungen), `tsc` grün.

**Coverage-Restrunde 16: aiEngine (2026-12-08, Branch `test/coverage-ai-engine`):** Die letzten Statement-Lücken von `js/aiEngine.ts` geschlossen (JSON-Messbasis über die volle Suite): 186/189 Statements — die drei offenen Zeilen (323/423/426) sind die defensiven Null-/Catch-Fallbacks um die JS-Suche: `createJsSearch().run()` liefert stets ein Ergebnisobjekt (in `search.ts` gibt es weder einen Null-Return noch einen Throw), sodass ein `null`-Ergebnis über die öffentliche API nicht eintreten kann. Neu abgedeckt (neue Datei `tests/aiEngine.fallback.test.ts`, 3 Tests): die Zuglos-Stellung (Damen-Stalemate auf `(1,2)` gegen den König auf `(0,0)`) — `getBestMoveDetailed` liefert `move: null` über `convertMoveToResult(null)`, `getBestMove` mappt das zu `null`; explizite Rule-State-Übergabe an `getBestMoveDetailed` (`setRules`); und der garantierte Quick-Eval-Fallback in `getTopMoves` bei 100-ms-Budget (unter der 200-ms-Kandidaten-Schwelle: keine Kandidaten-Suche, Rückgabe der drei besten Quick-Eval-Züge mit `nodes: 0`). Keine Produktionscode-Änderung. Verifiziert: `vitest` 304 Dateien / 3723 Tests, `tsc`/`eslint` (geänderte Dateien) grün; Build + Smoke-/KI-E2E 10/10.

**Coverage-Restrunde 15: evaluate (2026-12-08, Branch `test/coverage-evaluate`):** Die letzten Statement-Lücken von `js/evaluate.ts` geschlossen (JSON-Messbasis über die volle Suite): 344/344 Statements (100 % — keine offene Zeile). Neu abgedeckt (neue Datei `tests/evaluate.coverage.test.ts`, 6 Tests): die GENTLE-Personality-Gewichte, die Nachtreiter-PST-Zeile (Springertabelle), die blockierte 7.-Rang-Datei des schwarzen Turms in beiden Perspektiven (Bauer in der Datei nimmt dem Turm den Open-File-Bonus — Vorzeichen je Seite explizit behauptet), sowie das NNUE-Blend-Gating: Wurf ohne geladene Gewichte, und nach `preloadNnueWeights` (Loader gemockt, winziges Null-Netz `[1134,2,2,1]`, echte Forward-Pass-Implementierung) exakt der halbierte PST-Score (Null-Gewichte → 0 cp → `round(0.5 * pst)`). Keine Produktionscode-Änderung. Verifiziert: `vitest` 303 Dateien / 3720 Tests, `tsc`/`eslint` (geänderte Dateien) grün; Build + Smoke-/KI-E2E 10/10.

**Coverage-Restrunde 14: MoveExecutor (2026-12-08, Branch `test/coverage-move-executor`):** Die letzten Statement-Lücken von `js/move/MoveExecutor.ts` geschlossen (JSON-Messbasis über die volle Suite): 320/323 Statements — die drei offenen Zeilen (25/52/59) sind die Unbekannt-Typ-Guards von `unlockedTalents`/`pieceAccusative`/`pieceNominative`: sämtliche Aufrufer übergeben Board-Figurentypen, und `UNIT_TALENT_TREES` wie `PIECE_NAMES` enthalten je alle zehn Typen — der Guard kann über die öffentliche API nicht eintreffen. Neu abgedeckt (neue Datei `tests/moveExecutor.coverage.test.ts`, 7 Tests; echtes `Game`, UI/Puzzle/Sounds/Daily gemockt): das Löschen stale Better-Move-Highlights beim Zug, die Eval-Bar-Aktualisierung, der Daily-Puzzle-Solved-Zweig (markSolvedToday + Menü-Sync + Streak-Status), der Puzzle-Autoplay des Gegnerzugs nach 600 ms, der Schwarz-Inkrement der Uhr, das Stalemate-Game-Over über `gameController.handleGameEnd('draw', null)` (Damen-Stalemate auf `(1,2)`) und der Hotseat-`updateBestMoves`-Prototype-Aufruf nach 10 ms (App-Verdrahtung im Test nachgestellt). Keine Produktionscode-Änderung. Verifiziert: `vitest` 302 Dateien / 3714 Tests, `tsc`/`eslint` (geänderte Dateien) grün; Build + Smoke-/Classic-E2E 10/10.

**Coverage-Restrunde 13: SceneManager3D (2026-12-08, Branch `test/coverage-scene-manager-3d`):** Die letzten Statement-Lücken von `js/ui/3d/SceneManager3D.ts` geschlossen (JSON-Messbasis über die volle Suite): 243/243 Statements (100 % — keine offene Zeile). Neu abgedeckt (neue Datei `tests/ui/3d/SceneManager3D.coverage.test.ts`, 8 Tests; echtes THREE, nur `WebGLRenderer` und `OrbitControls` gemockt): die `init()`-Fallbacks (Container `null`, werfende Dimensions-Abfrage → äußerer Catch, werfender bzw. fehlender WebGL-Kontext → `false` ohne Renderer) und die erfolgreiche Initialisierung inkl. Container-Cleanup (`firstChild`-Schleife); die No-Scene-Guards von `setupLighting`/`ensureBoard`/`createBoard`/`addCoordinateLabels`/`animate`; sowie die Array-Material-Zweige in `disposeBoard` und `dispose` (beide Materialien einer Array-Mesh werden disposed). Keine Produktionscode-Änderung. Verifiziert: `vitest` 301 Dateien / 3707 Tests, `tsc`/`eslint` (geänderte Dateien) grün; Build + Smoke-/3D-E2E 10/10.

**Coverage-Restrunde 12: MoveGenerator (2026-12-08, Branch `test/coverage-move-generator`):** Die letzten Statement-Lücken von `js/ai/MoveGenerator.ts` geschlossen (JSON-Messbasis über die volle Suite): 604/608 Statements — die vier offenen Statements in drei Zeilen sind nachweislich tot: Zeile 488 (Spalten-Wrap-Check im Vertikal-Offset-Pfad von `generateSlidingMoves`: bei konstantem Offset ±Brettgröße ändert sich die Spalte eines gültigen Felds nie, `toC !== c` kann nicht eintreten) und Zeilen 1048/1049 (`isValidSquare(idx, from)`-Datei-Delta: kein einziger Aufrufer im Modul übergibt den `from`-Parameter). Neu abgedeckt (neue Datei `tests/ai/MoveGenerator.coverage.test.ts`, 12 Tests): SEE-LVA-Reihenfolge und Rand-Wraps über `see()` (Bauer als LVA mit NxP-Tausch −220, Bauern-Ursprung am Dateirand, Springer-Wraps auf `(1,8)` mit Zeilen- und Spalten-Continue, Läufer als LVA bei QxP −800, König-Wrap-Continue mit anschließendem Königsfund −400, Läufer-Ray-Wrap-Break in `findRayLVA`), sowie in `getAllThreats` der Bauern-Wrap an der Kante, die Cross-Blockaden in Springer-, Slider- (beide Pässe) und Pin-Scan (blockiertes Beyond-Feld), der Pin-Threat über die eigene Blockadefigur zur Dame dahinter, und der Nachtreiter-Beyond-Scan, der am gewrappten Rittersprung abbricht. Keine Produktionscode-Änderung. Verifiziert: `vitest` 300 Dateien / 3699 Tests, `tsc`/`eslint` (geänderte Dateien) grün; Build + Smoke-/KI-E2E 10/10.

**Coverage-Restrunde 11: sounds (2026-12-08, Branch `test/coverage-sounds`):** Die letzten Statement-Lücken von `js/sounds.ts` geschlossen (JSON-Messbasis über die volle Suite): 396/400 Statements — die vier offenen Zeilen (401/426/452/478) sind die `if (!this.audioContext) return`-Guards in den `forEach`-Callbacks von `playCheck`/`playPromotion`/`playGameStart`/`playGameOver`: derselbe Guard steht bereits vor der Schleife, und synchron dazwischen kann nichts den Kontext auf `null` setzen — über die öffentliche API unerreichbar. Neu abgedeckt (neue Datei `tests/sounds.fallback.test.ts`, 7 Tests): alle StereoPanner-losen Else-Zweige über einen Fake-AudioContext ohne `createStereoPanner` (Gain verbindet direkt mit `destination`) für die vier Skins classic/infernale/frost/neon bei Move und Capture; fehlendes WebAudio (alle `play*`-Methoden kehren stumm zurück, inkl. `playHint`/`playSetup`); werfender AudioContext-Konstruktor in `init()`; und die First-Interaction-Unlock-Verdrahtung (`DOMContentLoaded` registriert die Listener, `pointerdown` initialisiert den Singleton-Kontext und entfernt sie wieder). Keine Produktionscode-Änderung. Verifiziert: `vitest` 299 Dateien / 3687 Tests, `tsc`/`eslint` (geänderte Dateien) grün; Build + Smoke-E2E 8/8.

**Coverage-Restrunde 10: BoardRenderer (2026-12-08, Branch `test/coverage-board-renderer`):** Die letzten Statement-Lücken von `js/ui/BoardRenderer.ts` geschlossen (JSON-Messbasis über die volle Suite): 536/537 Statements — die eine offene Zeile 513 (`continue` bei fehlender Brettreihe in `renderBoard`) ist mit konsistentem Zustand unerreichbar: `initBoardUI` erzeugt immer alle Zellen, und die nachfolgende Highlights-Schleife dereferenziert `game.board[r][c]` ohne Guard — eine fehlende Reihe würde dort werfen, bevor der Defensive-Pfad je produktiv werden könnte. Neu abgedeckt (neue Datei `tests/ui/BoardRenderer.coverage.test.ts`, 17 Tests): Vibration beim ungültigen Zug (inkl. werfendem `navigator.vibrate`), `initBoardUI` ohne `#board`, Cross-Blockade-Markierung + Klick-Guard, Drag-over-/Drop-Guards (leere Daten, fehlende/falsche Ursprungsfigur), Touchstart-Guard außerhalb PLAY und ungültiges Touch-Ziel mit Feedback, die drei Skin-Klassen (infernale/frost/neon), ein kürzerer `_previousBoardState` nach Brettgrößenwechsel, Upgrade-Highlight nur für eigene Nicht-Königs-Figuren, Kampagnen-Ränge Veteran/Elite/Champion + Titel-Cleanup ohne Talente, `animateMove` bei deaktivierten Animationen und bei fehlenden Zellen, sowie die Trail-Farben Champion-Gold/Elite-Lila/Veteran-Grün und der Capture-Burst bei schwerer Figur. Keine Produktionscode-Änderung. Verifiziert: `vitest` 298 Dateien / 3680 Tests, `tsc`/`eslint` (geänderte Dateien) grün; Build + Smoke-/Classic-E2E 10/10.

**Coverage-Restrunde 9: HintGenerator (2026-12-08, Branch `test/coverage-hint-generator`):** Die letzten Statement-Lücken von `js/tutor/HintGenerator.ts` geschlossen (JSON-Messbasis über die volle Suite): 222/223 Statements — die eine offene Zeile 262 (Kosten-Mismatch-Warnung in `createTemplate`) ist über die öffentliche API unerreichbar: `createTemplate` wird nur von `getSetupTemplates` mit kostenstimmigen Vorlagen aufgerufen, und die dynamische Generation zieht pro Stück exakt den `PIECE_VALUES`-Betrag vom Rest ab (`expectedCost = points - remaining` ist damit per Konstruktion gleich dem berechneten Preis, auch bei erreichtem `MAX_PIECES`-Cap). Neu abgedeckt (neue Datei `tests/tutor/HintGenerator.coverage.test.ts`, 11 Tests): der `aiController.requestTopMoves`-Pfad in `getTutorHints` (Engine-Mock bleibt ungenutzt), der Leer-Rückgabepfad der Engine inkl. `console.warn`, die Filterung ungültiger Kandidaten (null / ohne Zug), die High-Severity-Taktik-Highlights (Filter + Cap bei zwei), der Test-Env-Mock-Hint-Fallback über `__PLAYWRIGHT__` (inkl. leerer Legal-Moves-Liste), der Kanzler-Zweig der dynamischen Template-Generation (8 Punkte), die Boundary- und Blocked-Cell-Guards in `getOptimalSquare` (8×8-Korridor am Rand, Cross-Ecke komplett blockiert), sowie in `applySetupTemplate` die Out-of-board-Spalte in der Clear-Schleife und das Überlauf-Template (10 Bauern im 3×3-Korridor: 9 platziert, 10. ohne Slot übersprungen). Keine Produktionscode-Änderung. Verifiziert: `vitest` 297 Dateien / 3663 Tests, `tsc`/`eslint` (geänderte Dateien) grün; Build + Smoke-/Tutor-E2E 12/12.

**Coverage-Restrunde 8: MoveAnalyzer (2026-12-07, Branch `test/coverage-move-analyzer`):** Die letzten Statement-Lücken von `js/tutor/MoveAnalyzer.ts` geschlossen (JSON-Messbasis über die volle Suite): 364/365 Statements — die eine offene Zeile 334 (`typeof document === 'undefined'`-Guard in `clearBetterMoveHighlights`) ist in jsdom unerreichbar, dort ist `document` stets definiert. Neu abgedeckt: Pre-Move-Pfade (leeres Von-Feld → null ohne Eval-Aufruf, Schwarz-Penalty auf der Weiß-Perspektive, Angreifer-Feld leer → SEE übersprungen), alle `buildTutorSummary`-Kategorie-Fallbacks plus Skip/Dedupe/Cap-Logik, die Feen-Headline in `analyzeMoveWithExplanation` (Erklärung zuerst, Frage mit Figurname) und die `warnKingInCheck`-Warnung, der Better-Move-Pfeil über `checkBlunder` (updateCellSize/clearArrows/drawArrow) und der Auto-Hinweis-Toast bei aktiviertem Setting, das Feedback-Panel-Fade inkl. Highlight-Cleanup, der Guess-Mode-Guard für Züge außerhalb der legalen Liste, sowie `findBetterAlternative` komplett (kein Brett, besetztes Von-Feld, leere Kandidatenliste, Gleichzug-Fallthrough auf den zweiten Kandidaten, fehlender zweiter Kandidat, Engine-Wurf — jeweils mit restauriertem Brett). Keine Produktionscode-Änderung. Verifiziert: `vitest` 296 Dateien / 3652 Tests, `tsc`/`eslint` (geänderte Dateien) grün; Build + Smoke-/Tutor-E2E 9/9.

**Coverage-Restrunde 7: TacticsDetector (2026-12-07, Branch `test/coverage-tactics-detector`):** Die letzten Statement-Lücken von `js/tutor/TacticsDetector.ts` geschlossen (JSON-Messbasis über die volle Suite): 479/480 Statements — die eine offene Zeile 583 (`dr === 0 && dc === 0` in `detectDiscoveredAttacks`) ist nachweislich unerreichbar: der Skip für das Zieherfeld in Zeile 576 trifft exakt dieselbe Bedingung. Neu abgedeckt: alle `canPieceAttackSquare`-Äste über `detectRemovingGuard` (Bauer/König/Läufer/Erzbischof/Kanzler als Verteidiger, falsche Richtung, Stück- und Brettblockade), die Blocked-Cell-Abbrüche in `detectSkewers`/`detectPins`/`detectDiscoveredAttacks`/`detectBattery` (Cross-Form), die Muster-Pushes in `detectTacticalPatterns` (Check mit Königsfund, Discovered, Defense, Skewer, Battery, Removing Guard), die Feen-Muster `archbishop_skewer` und `chancellor_fork` samt Null-Move-Guard, sowie in `detectThreatsAfterMove` die SEE-Auswertung gegen den echten Angreifer, die Discovered-/Pinned-(König/Dame)-/Xray-Warnungen inkl. Direct-Suffix und die King-Direct-/DiscoveredCheck-Warnungen. Keine Produktionscode-Änderung. Verifiziert: `vitest` 295 Dateien / 3628 Tests, `tsc`/`eslint` (geänderte Dateien) grün; Build + Smoke-/Tutor-E2E 9/9.

**Coverage-Restrunde 6: gameController (2026-12-07, Branch `test/coverage-game-controller`):** Die letzten Statement-Lücken von `js/gameController.ts` geschlossen (JSON-Messbasis über die volle Suite): 634/634 Statements. Neu abgedeckt: Strategie-Wahl in `initGame` (Campaign, Daily-Puzzle- und Opening-Trainer-Start per Spy, Setup-Fallback), die gespeicherten Menü-Einstellungen (Gegner, Persönlichkeit, Schwierigkeit, Uhr, Zeitsteuerung, Tutor-Modus — der TimeManager-Mock exportiert jetzt auch `TIME_CONTROLS`, damit der echte `initGame` im Harness läuft), der `handleCellClick`-Fallback ohne Strategie plus `sync3DSelection`, die `placeKing`-Guards (Cross-Korridor-Ablehnung, nicht-relocierbares Geschenk-Stück), `upgradePiece`-Delegation, der `loadGame`-Restore-Fehlschlag, `startPuzzleMode` ohne Index, die 3D-Updates in `loadPuzzle`/`randomPuzzle`/`nextPuzzle` inkl. Daily-Guard, das Menu-Destroy beim Trainer-Neustart, `loadTrainerPosition` ohne Manager und mit 3D, der `requestHint`-Fallback ohne Tutor/AI-Controller, der `checkKingOnlyWin`-No-Board-Guard, der Opening-Book-Catch in `handleGameEnd` (der Harness-Spy wird dafür restoriert) und die `checkCampaignObjectives`-Guards plus Capture-Target-Sieg. Keine Produktionscode-Änderung. Verifiziert: `vitest` 295 Dateien / 3600 Tests, `tsc`/`eslint` (geänderte Dateien) grün; Build + Smoke-/Classic-E2E 10/10.

**Coverage-Restrunde 5: aiController (2026-12-07, Branch `test/coverage-ai-controller`):** Die letzten Statement-Lücken von `js/aiController.ts` geschlossen (JSON-Messbasis über die volle Suite): 457/457 Statements. Neu abgedeckt: `setBoardVariantForWorkers` (Einzel- und Pool-Worker), die Setup-Guards in `aiSetupPieces` (nichts leistbar, Korridor voll), die Fehlerpfade von `initWorkerPool` (Fetch-Reject und HTTP-404 beim Buchladen, Worker-Konstruktion wirft, leerer Pool), `requestTopMoves` komplett (Happy Path mit Weiterleitung fremder Nachrichten und Handler-Restore, Timeout mit `maxTimeMs + 2500` und leerem Ergebnis, leere Pool-Rückgabe mit Warnung), der Easy-Inaccuracy-Pfad (Tiefe 2 bei Roll < 0,1), die PV-Anzeige aus der Worker-Antwort inklusive Kurz-UCI-Fallback, der Worker-Error-Abschluss aller Worker und der 30-s-Timeout mit Fallback-Log plus Spätantwort-Guard, sowie `analyzePosition` Guard und Dispatch (Tiefe 8 im Analyse-Modus). Keine Produktionscode-Änderung. Verifiziert: `vitest` 295 Dateien / 3576 Tests, `tsc`/`eslint` (geänderte Dateien) grün; Build + Smoke-/KI-E2E 10/10.

**Coverage-Restrunde 4: aiWorker-Protokoll (2026-12-07, Branch `test/coverage-aiworker`):** Die letzten Statement-Lücken von `js/ai/aiWorker.ts` geschlossen (JSON-Messbasis über die volle Suite): 125/125 Statements. Neu abgedeckt: ID-Sanitisierung (numerisch gültig, Objekt → undefined, Heartbeat-No-op), Origin-Ablehnung samt Warnung, Nicht-Objekt-Nachrichten und fehlender String-Typ, `setBoardVariant` in allen drei Ästen (Variante-Konstante und `'8x8'`-Alias setzen 8×8-Regeln mit `ep: -1`, Default setzt Schach9x9-Regeln zurück), TT-Clear bei `moveNumber === 0`, die `if (!data) break`-Guards aller vier Handler, die Null-Analyse bei werfendem `getTopMoves`, Legacy-`SEARCH` ohne Payload und der äußere Catch über einen werfenden Buch-Metadata-Getter. Keine Produktionscode-Änderung. Verifiziert: `vitest` 295 Dateien / 3562 Tests, `tsc`/`eslint` (geänderte Dateien) grün; Build + Smoke-/KI-E2E 10/10.

**Coverage-Restrunde 3: moveController/TalentTreeUI/pieces3D (2026-12-07, Branch `test/coverage-round-3`):** Die letzten Statement-Lücken der drei Module geschlossen (JSON-Messbasis über die volle Suite): alle drei jetzt 100 % Statements (moveController 105/105, TalentTreeUI 105/105, pieces3D 254/254). Neu abgedeckt: der Mentor-Warnpfad im MoveController (Zug wird erst nach Bestätigung ausgeführt, Stats- und Tutor-Tracking inklusive — die Bewegung zählt dabei wie im Produkt einmal im Tracking und einmal in finishMove), die Delegationen finishMove/redoMove (Guards + Erfolgspfad + Pop-Guard)/showPromotionUI/animateMove/reconstructBoardAtMove/undoMoveForReplay/setTheme, im TalentTreeUI show mit Unit-Arg, noneAvailable, Unlocked-Markierung, Node-Klick/-Tastatur, selectTalent-Guard, alreadyLearned/requiresLevel/requiresTalent sowie Kauf-Fehlschlag und deaktivierter Kaufbutton, und im pieces3D der Nightrider (7 Teile, Schattenwurf) — der THREE-Mock bildet jetzt Kinder/Traverse echt ab statt No-ops. Keine Produktionscode-Änderung. Verifiziert: `vitest` 295 Dateien / 3553 Tests, `tsc`/`eslint` (geänderte Dateien) grün; Build + Smoke-/3D-E2E 10/10.

**Coverage-Restrunde UI: GameStatusUI/ShopUI/ui.ts/ArrowRenderer (2026-12-07, Branch `test/coverage-round-2`):** Die letzten Statement-Lücken der vier UI-Module geschlossen (JSON-Messbasis über die volle Suite): alle vier jetzt 100 % Statements (GameStatusUI 349/349, ShopUI 83/83, ui.ts 34/34, ArrowRenderer 80/80). Neu abgedeckt: Zugliste mit Bauernschlagen, Damenflügel-Rochade, En passant, Zeit- und Qualitäts-Badge plus der Catch-Pfad bei fehlerhaften Einträgen, Captured-SVG-Cache und Container-Guard, Eröffnungsname gefunden/versteckt/synchronisiert, Black-Low-Time, Eval-Graph-Guard und Klicks (Hintergrund/Punkt), leere Material-/Zugzeit-Graphen, VariantTree-Render inkl. Fortsetzungszeilen, negative Materialanzeige in der Statistik, Shop-Backdrop (mobil/geschlossen/offen) und die globalen Tutor-Empfehlungs-Fallbacks, Schach-/Matt-Animationen inkl. Timer-Callbacks und Status-Restore, der Arrow-Animate-Pfad (Dash-Animation in jsdom per getTotalLength-Stub). Keine Produktionscode-Änderung. Verifiziert: `vitest` 295 Dateien / 3532 Tests, `tsc`/`eslint` (geänderte Dateien) grün; Build + Smoke-E2E 8/8.

**Konsolen-Gate als E2E-Spec verankert (2026-12-07, Branch `test/browser-probe-findings`):** Explorative Browser-Probe über alle Modi (Classic bis Replay, Setup-Kauf, Kampagne, Puzzle, Eröffnungstrainer, 8×8, 3D, Tutorial, Einstellungen) auf dem frischen Build: keine Konsolenfehler, Page-Errors oder fehlgeschlagenen Requests; einzige Warnungen sind Headless-WebGL-Treiberhinweise (ReadPixels, Umgebungsrauschen). Die Probe ist jetzt der Spec `e2e/console-clean.spec.ts` (4 Tests: Classic-Replay-Loop, Setup-Kauf, Kampagnenstart, 3D-Umschaltung; schlägt bei `console.error`/`pageerror`/`requestfailed` fehl, Warnungen bewusst nicht) — Konsolenfehler beim Spielen fielen bisher still durch die CI. Gegenprobe mit injiziertem `console.error` fällt rot. Keine Produktionscode-Änderung. Verifiziert: Spec 4/4 lokal, `tsc` grün.

**Coverage-Restrunde: i18n/Erfolge/playerProfile/AnalysisManager/tutorController (2026-12-07, Branch `test/coverage-rest-round`):** Die letzten Statement-Lücken der fünf kleinsten Module geschlossen (Messbasis JSON-Coverage über die volle Suite): `achievements.ts` 76/76 und `ai/AnalysisManager.ts` 54/54 Statements vollständig; `i18n.ts` 50/51, `playerProfile.ts` 35/36, `tutorController.ts` 39/40 — je eine aufrufer-gegatete Zeile bleibt offen (i18n 2473: `applyI18n` läuft produktiv nur mit `document` als Root, der Element-Zweig ist über die öffentliche API unerreichbar; playerProfile 35: `URLSearchParams` wirft auf String-Eingaben spezifikationsgemäß nie, der Catch schützt nur exotische Nicht-String-Aufrufer; tutorController 72: Document-undefined-Guard des Debounce-Callbacks, in jsdom stets definiert). Neu: initI18n-Pfade (gespeichert/ungültig/werfend/fehlend), translateElement-Mehrtextknoten und Kein-Text-Fall, t()-Fallback, nameOf/descriptionOf für alle 6 Erfolge in beiden Sprachen plus Rohdaten-Fallback, playerProfile-Speicherfehler- und No-Window-Pfade, der Best-Zug-Pfeil-Zyklus (Zeichnen/Entfernen) inkl. Dataset- und Container-Guards im AnalysisManager, Delegationen und Debounce-Durchlauf im TutorController. Keine Produktionscode-Änderung. Verifiziert: `vitest` 295 Dateien / 3506 Tests, `tsc`/`eslint` (geänderte Dateien) grün; Build + Smoke-E2E 8/8.

**Playwright-Import in den Standalone-Scripts deklariert (2026-12-07, Branch `test/knip-playwright-import`):** Knip-Sweep (ohne Config, daher mit False Positives): Die 27 „ungenutzten“ Dateien sind Standalone-Einstiegspunkte mit Importern (`engineNode` als Prozess-Entry von `matchRefs`, `engineMatch` über die Tools, `asymmetryProbe`/`BookGenerator` als dokumentierte CLIs, `preloadNnueWeights` über `selfmatch`) oder der ausgelieferte Service Worker — alle Keeper, jeder per Importer-Suche verifiziert. Echt war nur die undeklarierte Dependency: `scripts/playtest-games.mjs` und `tools/boot-timing.mjs` importierten `playwright`, deklariert ist nur `@playwright/test` (ersteres kam nur transitiv mit). Beide Scripts importieren jetzt `chromium` aus dem deklarierten `@playwright/test`; knip meldet keine undeklarierte Dependency mehr. Verifiziert: `boot-timing` 3 Läufe gegen `dist` (Menü-Median 279 ms), Syntax-Check beider Scripts. Keine Produktionscode-Änderung.

**Maschinen-Baseline auf gemergtem main neu gefahren (2026-12-07, Branch `test/playtest-baseline`):** Alle vier Konfigurationen auf dem ausgelieferten Build von `0055fb9` neu gefahren (vorheriger Stand 2026-12-04/05, vor den 31 Commits aus PR #338): Hotseat 5/5 (468 Züge), gegen KI beginner 3/3 (KI-Zeit Ø 996 ms, max 1060 ms), expert 9×9 5/5 (Ø 1456 ms, max 2613 ms), expert 8×8 3/3 (Ø 1191 ms, max 1647 ms) — 16/16 Partien bis Game Over durchgespielt, 0 Konsolenfehler in allen Läufen, alle KI-Zeiten deutlich unter dem 8-s-Such-Cap. Ergebnisdateien `docs/PLAYTEST_MASCHINE*.md` auf Stand 2026-12-07 aktualisiert (Bot/Proxy, keine Menschen-Daten); `docs/PLAYTEST_ERGEBNISSE.md` bleibt unverändert ohne Daten — der menschliche Playtest ist der offene Datenpunkt. Keine Produktionscode-Änderung.

**Status-/Overlay-Reste lokalisiert (2026-12-07, Branch `test/domhandler-rest`):** Sweep über `textContent`-/Aria-Setzstellen und dynamisch erzeugte Overlays: „ohne Analyse“ (Replay-Sidepanel) und die `<h3>Weiß/Schwarz</h3>` im Analyse-Summary über `t()` (Farben über die zentralen `piece.colorWhite|Black`), „KI rechnet…“ im `aiController` über den bestehenden, bisher ungenutzten Key `game.aiThinking`, und im TutorUI-Setup-Flow Aria-Label + Überschrift des Vorlagen-Overlays, Anwenden-Modal (Titel + „Anwenden“/„Abbrechen“ über `tutor.cancel`) sowie das Kategorie-Badge, das rohe Enum-Werte (`BLUNDER`) zeigte — jetzt die lokalisierten `tutor.shortLabel.*` wie im MoveAnalyzer-Feedback. Neue Keys `analysis.noClassification`, `tutor.setupTemplatesTitle`, `tutor.applySetupTitle`, `tutor.applySetup`; deutsche Werte bytegleich bis auf das Badge (Enum → lokalisiertes Label, kein Test pinnt das Enum). Vier neue EN-Tests (Sidepanel-Fallback, Summary-Modal, Setup-Overlay inkl. Anwenden-Modal, KI-Status). Im selben Zug der E2E-Catch-Sweep: alle vier `.catch`-Stellen sind dokumentierte Soft-Signale mit harten Assertions danach — kein Schein-Grün. Verifiziert: `vitest` 294 Dateien / 3472 Tests, `tsc`/`eslint` (geänderte Dateien) grün; E2E Tutor/Analyse/Post-Game/Shop 7/7 im frischen Build.

**Restliche Log-/Toast-Literale lokalisiert (2026-12-07, Branch `test/domhandler-rest`):** Sweep über alle `game.log`- und Toast-Setzstellen: 15 hartcodierte deutsche Strings in 6 Dateien gefunden und über `t()` ersetzt — Shop-Ablehnungen (Korridor, Feld besetzt, Brettform), die KI-Aufgabe- und Remis-Annahme-Gründe im `aiController`, „Unentschieden durch unzureichendes Material“ (`MoveExecutor`), der Mittelkorridor-Hinweis (`gameController`), die Kontinuierliche-Analyse- und Analyse-Modus-Logs (`AnalysisController`) sowie Setup-Template-Log und Auto-Hinweis-Präfix im Tutor. Neue Keys `log.aiAcceptBadPosition`/`aiResigns*`/`drawInsufficientMaterial`/`onlyCenterCorridor`/`continuousAnalysisOn|Off`/`analysisModeEndedRestored|Kept`/`setupTemplateApplied`, `shop.mustPlaceInOwnCorridor`/`cellNotInBoardForm`/`cellOccupied` und `tutor.autoHintToast`; deutsche Werte bytegleich, die Bestandspins unverändert grün. Drei neue EN-Tests pinnen die Shop-Ablehnungen, den Analyse-Toggle und das KI-Aufgabe-Log (der ShopManager-Test stubbt `document` ohne `documentElement`, dort wirft `setLocale` — der EN-Test lebt darum in der Core-Datei mit echtem jsdom). Die übrigen Sweep-Treffer sind Content-Daten mit Render-Helfern (Eröffnungen, Kampagne, Puzzles, Erfolge, Talente, Lehrbuch) oder reine Konsolen-Logs — kein Live-Befund. Verifiziert: `vitest` 294 Dateien / 3468 Tests, `tsc`/`eslint` (geänderte Dateien) grün; E2E Shop/Upgrade/Tutorial/Analyse 10/10 im frischen Build.

**Shop-Figurnamen und Upgrade-Strings lokalisiert (2026-12-07, Branch `test/domhandler-rest`):** Der `ShopManager` rendert die deutschen Datennamen aus `SHOP_PIECES[].name` direkt — in der Auswahl-Anzeige (`#selected-piece-display`), im Upgrade-Modal-Titel und in den Upgrade-Optionen — dazu hartcodiert „Upgrade-Kosten: … Pkt“ und „Zu teuer“; die englische UI zeigte im Shop Deutsch. Jetzt kommen die Namen an den Render-Stellen aus den zentralen `piece.*`-Keys (das Datenfeld bleibt als Fallback stehen, wie bei den Erfolgen), plus zwei neue Keys `shop.upgradeCost`/`shop.tooExpensive`. Deutsche Werte bytegleich, die Bestandspins („Springer“, „Upgrade für Bauer“) unverändert grün; zwei neue EN-Tests in `shopManager.core.test.ts` pinnen Auswahl-Anzeige und komplettes Upgrade-Modal inkl. Zu-teuer-Zweig. Im selben Zug der Phantom-ID-Sweep Richtung Code→Markup: 231 referenzierte IDs, kein Phantom. Verifiziert: `vitest` 294 Dateien / 3465 Tests, `tsc`/`eslint` (geänderte Dateien) grün; E2E Upgrade/Shop 9/9 im frischen Build.

**Tutorial-Reste lokalisiert (2026-12-07, Branch `test/domhandler-rest`):** Die Tutorial-Templates enthielten noch hartcodiertes Deutsch — in englischer UI blieb die Upgrade-Demo deutsch (Figurnamen, Kostenzeile, Schrittliste), dazu ShopDemo-Intro, die Korridor-Abkürzung, Quick3-Reste („Punkte“, „Upgrade-Modus“) und die Navi-Buttons („Fertig ✓“/„Weiter ▶“). Jetzt durchgehend über `t()` mit neuen de+en Keys; die Figurnamen kommen aus den zentralen `piece.*`-Keys. Deutsche Werte bytegleich bis auf zwei Stellen: der Tippfehler „Figurowerte“ ist jetzt „Figurenwerte“ und „Nachtr.“ ausgeschrieben „Nachtreiter“. Gleicher Sweep: die Quick-4-Labels standen umgekehrt englisch in der deutschen UI („Move:“/„Keyboard:“/„Timers:“ → `tutorial.quick4.moveLabel`/`keyboardLabel`/`timersLabel` mit „Zug:“/„Tastatur:“/„Uhren:“). Tests: EN-Upgrade-Demo in `tests/tutorial.test.ts`, Quick-4-Labels in beiden Sprachen in `tests/tutor/tutorial.i18n.test.ts` gepinnt. Verifiziert: `vitest` 294 Dateien / 3463 Tests, `tsc`/`eslint` (geänderte Dateien) grün; E2E Tutorial+i18n 3/3, Smoke 6/6 im frischen Build.

**Spielername aus base3 übernommen (2026-12-07):** Kommt der Spieler über einen base3-Link (`?spieler=…`), wird der Name bereinigt lokal gespeichert (`schach9x9-player-name`), in der Kopfzeile statt „Du“ angezeigt und aus der URL entfernt; ohne Parameter bleibt der gespeicherte Name stehen. Modul `js/playerProfile.ts` + 12 Tests (`tests/playerProfile.test.ts`), DOM-Snapshot um die neue `id=player-name` nachgezogen. `vitest` 291 Dateien / 3416 Tests, `tsc`/`eslint` grün, Build grün. Kein Konto, keine Übertragung (Cross-Origin-Speicher getrennt).

**3D: Pan-Sperre + Doppelklick-Reset (2026-12-07, Branch `test/domhandler-rest`):** Rechtsklick-Pan konnte das `OrbitControls`-Target vom Brettzentrum ziehen — danach war das Brett aus dem Bild gepant, und die Kamera-Wiederherstellung der Schlachtanimation (die ein Origin-Target annimmt) griff ins Leere. Jetzt `enablePan = false` in der Scene-Initialisierung (Orbit/Zoom bleiben) und ein Doppelklick auf dem Canvas setzt die Kamera über `SceneManager3D.resetCamera()` auf die Standard-Weißansicht (0,12,12 → Origin) zurück; der InputHandler verdrahtet `dblclick` in enable/disable mit. Die ursprünglich erwogene Kamera-Autoorientierung für Schwarz wurde verworfen: `playerColor = 'black'` wird im Code nie vergeben (alle 30 Kampagnen-Level und der Default sind Weiß) — das wäre toter Code gewesen. Neue Tests: ResetCamera (Wiederherstellung + No-op ohne Kamera), dblclick-Verdrahtung und `enablePan === false` nach Init. Verifiziert: `vitest` 294 Dateien / 3462 Tests, `tsc`/`eslint` (geänderte Dateien) grün; E2E `3d_toggle` + Smoke 10/10 im frischen Build.

**3D: Battle-Partikel-Disposal + En-passant-Removal (2026-12-07, Branch `test/domhandler-rest`):** Der `BattleAnimator` entfernte seine Effekt-Meshes (Dust/Sparks/Smoke/Flash/Shockwave, pro Aufruf neu erzeugt) nur aus der Szene — Geometrien/Materialien leakten pro Schlagzug. Neuer `disposeMesh`-Helfer an allen fünf Remove-Stellen. Zweiter Befund: Beim En-passant-Schlagen entfernte der MoveExecutor in 3D nur das Zielfeld — der geschlagene Bauer blieb als verwaiste Mesh auf dem Ursprungsfeld stehen (Map-Eintrag vom Angreifer überschrieben, sichtbar bis zum nächsten Full-Sync). Jetzt wird zusätzlich `capturedPawnPos` entfernt. Neue Tests: Partikel-Disposal über den Charge-Pfad und EP-Removal (inkl. Vervollständigung des `ui.js`-Mocks um `renderEvalGraph`/`animateCheck` — der bisherige Testpfad returnte vor dem Königs-Check und erreichte das `finishMove`-Ende nie). Verifiziert: `vitest` 294 Dateien / 3459 Tests, `tsc`/`eslint` (geänderte Dateien) grün; E2E `3d_toggle` + Smoke 10/10 im frischen Build.

**3D: GPU-Disposal beim Entfernen (2026-12-07, Branch `test/domhandler-rest`):** `removePiece`/`updateFromGameState`/`setSkin` sowie `clearHighlights` und die Last-Move-Marker entfernten Meshes nur aus der Szene — Geometrien und Materialien (pro Figur neu erzeugt in `pieces3D`, keine Caches) blieben im GPU-Speicher; über eine lange Session mit jedem Sync und — seit der Auswahl-Synchronisation — jedem Klick ein wachsender Leak. Neuer `disposeObject`-Helfer im `PieceManager3D` (Set-dedupte Geometrien/Materialien inkl. Maps, wie das `disposeBoard`-Muster im SceneManager; die Capture-Partikel disposeden schon immer vorbildlich) an allen Remove-Pfaden verdrahtet; defensiver Children-Walk für partielle Object3D-Doubles in Tests, denen `traverse` fehlt. Neue Tests pinnen die dispose-Aufrufe auf `removePiece`, Full-Sync-Clear und Highlight-Ringen. Verifiziert: `vitest` 294 Dateien / 3457 Tests, `tsc`/`eslint` (geänderte Dateien) grün; E2E `3d_toggle` + Smoke 10/10 im frischen Build.

**3D: Auswahl-/Zug-Highlights und Drag-Guard (2026-12-07, Branch `test/domhandler-rest`):** `PieceManager3D.highlightMoves` hatte keinen Aufrufer — im 3D-Modus (2D-Brett per `opacity: 0` versteckt) waren weder die gewählte Figur noch ihre legalen Züge sichtbar. Jetzt spiegelt `syncSelectionFromGame` Auswahl und `validMoves` aus dem Spielzustand (bei jedem Full-Sync und per `GameController.sync3DSelection` nach jedem `handleCellClick`): ein persistenter Auswahl-Marker (wiederverwendetes Ring-Mesh, himmelblau) an der Figur, die vorhandenen grünen Zug-Ringe an den Zielen; Setup-Phasen behalten ihre Zonen-Highlights unangetastet. Zweiter Befund: Orbit-Drags endeten als Brett-Klicks, weil der `InputHandler3D` nur `click` hörte — ein Drag über 6 px Pointer-Travel zwischen `pointerdown` und `click` wird jetzt verworfen (Jitter bleibt ein Klick). Live verifiziert im frischen Build: `board3dclick` auf e2 → Auswahl gesetzt, 2 Zug-Ringe + Marker sichtbar; echter Maus-Drag über dem Canvas ändert die Auswahl nicht. Neue Tests: Selection-Sync (PLAY mit/ohne Auswahl, Setup unangetastet) und Drag-Guard. Verifiziert: `vitest` 294 Dateien / 3455 Tests, `tsc`/`eslint` (geänderte Dateien) grün; E2E `3d_toggle` 2/2 plus Live-Probe.

**Kampagnen-Gegnernamen lokalisiert (2026-12-07, Branch `test/domhandler-rest`):** Die Kopfzeile im Kampagnen-Spiel zeigte den Gegnernamen aus den Daten direkt („Bauernführer Hans“, „Königin Isolde“, „Engel-Wächter Uriel“ …) — in englischer UI deutsch. Jetzt `OPPONENT_I18N_KEYS` nach Level-ID in `campaignData.ts` (neben den Level-Keys) plus `campaignOpponentName()` als Render-Helfer mit Daten-Fallback; `CampaignMode` setzt `#opponent-name` über den Helfer. 30 Keys `campaign.opponent.<levelId>` (de bytegleich aus den Daten, en übersetzt: Peasant Leader Hans, Queen Isolde, Angel Guardian Uriel …; die fünf Endspiel-„Trainer“ bleiben namensgleich). Neuer Test `opponentNames.i18n.test.ts` pinnt de = Daten für alle 30 und en ≠ de (bis auf Trainer) inkl. Fallback für unbekannte IDs. Geprüft ohne Befund: Die Kampagnen-Goal-Texte (`goals[].description`) werden nirgends gerendert (nur `type`/`value` zählen), ebenso wenig Lehrbuch-Linienname/-beschreibungen (nur IDs/Züge) — keine Live-Strings, kein Churn. Verifiziert: `vitest` 294 Dateien / 3453 Tests, `tsc`/`eslint` (geänderte Dateien) grün; E2E Campaign-Smoke + Smoke 40/40 im frischen Build.

**OpeningDatabase lokalisiert (2026-12-07, Branch `test/domhandler-rest`):** Die 31 Eröffnungen wurden im OpeningBookUI und in der Statuszeile (`getOpeningName`) mit deutschen Namen/Beschreibungen gerendert — in englischer UI deutsch. Jetzt wie bei den Talenten: `OPENING_I18N_KEYS`-Map im Datenmodul (Schlüssel = deutscher Name, alle 31 eindeutig), `openingEntryName`/`openingEntryDescription` als Render-Helfer, die Datenbank selbst unangetastet (die Invariante pinnt `Grundstellung` weiter). Deutsche Key-Werte bytegleich aus den Daten extrahiert, englische Namen in Standardform (French Defence, King’s Indian …), Beschreibungen übersetzt (31 Sätze). `searchOpenings` matcht jetzt auch den lokalisierten Namen; `getOpeningName` liefert den lokalisierten Namen. Gleiche Runde: hartcodiertes „Abgeschlossen“ im Kampagnen-Level-Raster ersetzt (`campaign.completed`). Geprüft ohne Befund: Puzzle-Map 15/15, Kampagnen-Level-Map 30/30, Talent-Map 22/22 — die deutschen Datenfelder sind dort überall nur noch Fallback. Neuer Test `openingDatabase.i18n.test.ts` pinnt de = Daten für alle 31 und en ≠ de (bis auf die drei namensgleichen Eigennamen) inkl. Suche. Verifiziert: `vitest` 293 Dateien / 3450 Tests, `tsc`/`eslint` (geänderte Dateien) grün; E2E Smoke + i18n 10/10 im frischen Build.

**Board-Aria-Labels lokalisiert (2026-12-07, Branch `test/domhandler-rest`):** `spokenPiece` in `BoardRenderer` trug eine eigene deutsche Figurnamen-Map (`SPOKEN_PIECE`) und bildete die Adjektivformen von Hand („weißer Bauer“, „schwarze Dame“) — die Zell-`aria-label`s waren in englischer UI deutsch (gleiche Klasse wie der Heatmap-Fix aus #312). Jetzt kommen die Namen aus den zentralen `piece.*`-Keys und die Formen aus vier neuen `board.spoken*`-Keys (de mit Flexion, en ohne); die Map ist gelöscht. Deutsche Labels bytegleich (Bestandstests unverändert grün), ein neuer Test pinnt die englischen Labels (`e2: white Pawn`). Ebenfalls geprüft: Die `label`-Felder in `PostGameAnalyzer.QUALITY_METADATA` werden im UI nicht gelesen (nur `symbol`/`color`, Texte über `qualityLabel()`) — kein Live-Befund. Verifiziert: `vitest` 292 Dateien / 3448 Tests, `tsc`/`eslint` (geänderte Dateien) grün; E2E Smoke + i18n 10/10 im frischen Build.

**Toast-/Victory-Feedback lokalisiert (2026-12-07, Branch `test/domhandler-rest`):** Umlaut-/Literal-Sweep über `js/` (die Content-Daten — Kampagnenkapitel, Eröffnungsbuch-Beschreibungen, Puzzle- und Talent-Texte — bleiben bewusst deutsch und sind eine eigene Baustelle). Die Notification-Schicht ist jetzt durchgehend über `t()`: `NotificationUI`-Default-Titel (`toast.title*`), GIF-Export-Erfolg und Canvas-Fehler, Tipp-Präfix und Erfahrung-Titel im `gameController`, Level-abgeschlossen- und Belohnungs-Toasts, MoveExecutor-`LEVEL UP`/`Aufstieg` plus SCHACHMATT- und En-Passant-Logs, `victoryXpLine` mit Figurnamen aus den zentralen `piece.*`-Keys statt eigener deutscher Map, Campaign-Victory-Modal (Mission erfüllt, Hervorragende Leistung, Genauigkeit, Sieg-Titel) und TalentTree-Platzhalter; dazu `chart.moveTooltip` für die SVG-Tooltips in `GameStatusUI` (Loop-Variable `t` → `timeVal` gegen Shadowing des i18n-`t`). Deutsche Zielwerte bytegleich, bestehende Tests unverändert grün; neu: `tests/campaign/victoryXp.test.ts` (de+en, Figurenfilter) und der EN-Default-Titel in `NotificationUI.test`; `toast.titleInfo` steht in der Identisch-Whitelist des dynamischen Audits (gleiches Wort in beiden Sprachen). Verifiziert: `vitest` 291 Dateien / 3435 Tests, `tsc`/`eslint` (geänderte Dateien) grün; E2E Smoke + i18n + Undo/Redo 11/11 im frischen Build.

**Kritischer-Fehler-Overlay lokalisiert (2026-12-07, Branch `test/domhandler-rest`):** Der Injektions-Zweig von `ErrorManager.showCriticalError` enthielt hartcodierte deutsche Strings („Kritischer Fehler“, Beschreibungssatz, „Neustarten“, „Kopieren“) und bestätigte den Kopier-Button mit nativem `alert('Kopiert!')` — in der englischen UI blieb der Fallback deutsch und blockierend. Jetzt über `t()` mit fünf neuen Keys `error.criticalTitle`/`criticalDescription`/`restart`/`copy`/`copied` (de+en); die Kopier-Bestätigung läuft per `notificationUI`-Toast statt Alert (der `alert()`-Fallback für den Fall, dass `#error-overlay` gar nicht existiert, bleibt als letztes Mittel). Gleicher Zug: Der Static-Markup-Button `#critical-restart-btn` trägt jetzt `data-i18n="error.restart"` (vorher unmarkiert deutsch in der englischen Schale); der DOM-Snapshot entsprechend um ein Attribut gezogen. Ein neuer Test fährt den Injektions-Zweig auf Englisch (Überschrift/Buttons englisch, Copy-Klick → Toast statt Alert); die i18n-Audits bleiben grün. Verifiziert: `vitest` 290 Dateien / 3430 Tests, `tsc`/`eslint` (geänderte Dateien) grün; E2E Smoke + Undo/Redo 9/9 im frischen Build.

**Phantom-ID-Sweep: zwei tote UI-Pfade repariert (2026-12-07, Branch `test/domhandler-rest`):** Frischer Abgleich aller `getElementById`/`querySelector`-Referenzen in `js/` gegen die IDs in `index.html` plus dynamisch erzeugte IDs (220 referenzierte IDs, null Phantome in der üblichen Richtung) — aber zwei Markup-Elemente, die nie befüllt bzw. nie eingeblendet wurden: (1) `OpeningBookUI.showCurrentOpening`/`hideCurrentOpening` schalteten das ganze `#opening-book-panel` statt der Section `#current-opening-display`: Die „Aktuelle Eröffnung“ blieb für immer `hidden`, und jeder Zug ohne Bucheintrag schloss ein vom Nutzer geöffnetes Panel (inkl. `visible`-Desync zum Toggle-Button). Jetzt togglen beide Methoden nur die Section; die Panel-Sichtbarkeit gehört `show()`/`hide()`/`toggle()`. (2) `ErrorManager.showCriticalError` befüllte im Static-Markup-Zweig (echte `index.html`) nie `#error-message` — der kritische Fehler-Overlay zeigte nur die generische Überschrift, die eigentliche Nachricht ging verloren; sie landet jetzt im Markup-Slot (der Injektions-Zweig mit `#error-details-content` bleibt unverändert). Fixture in `OpeningBookUI.test.ts` spiegelt jetzt die echte Section-Struktur, drei bestehende Tests pinnen das korrigierte Panel-Eigentum, ein neuer ErrorManager-Test deckt den Markup-Zweig ab — vorher rot mit genau diesen 4 Assertions. Verifiziert: `vitest` 290 Dateien / 3429 Tests, `tsc`/`eslint` (geänderte Dateien) grün; Live-Probe im frischen Build (Overflow-Menü → Eröffnungsbuch öffnen, Zug spielen): Panel bleibt offen, Section bei buchfremder Stellung korrekt `hidden` (Show-Pfad per Unit-Test mit Mock-Eintrag gepinnt); E2E Smoke + Undo/Redo 9/9.

**Chromium-Auflösung der Mess-Tools vereinheitlicht (2026-12-07, Branch `test/domhandler-rest`):** `tools/boot-timing.mjs` und `tools/lighthouse-local.mjs` zeigten hart auf `chromium-1248` im Playwright-Cache — die Revision liegt nicht mehr auf der Maschine, beide Skripte wären am Browser-Launch gescheitert. Neu: der geteilte Helper `tools/chrome-path.mjs` (`CHROME_PATH` falls vorhanden, sonst System-Chromium falls vorhanden, sonst neuestes Cache-`chromium-<rev>`, sonst `null`) — genutzt von beiden Tools (Boot-Timing fällt auf den Playwright-Default zurück, Lighthouse bricht mit Hinweis ab), von `scripts/playtest-games.mjs` (ersetzt das lokale `findChrome`, Fehlermeldung unverändert) und von `playwright.config.ts` (der Inline-Resolver des letzten Commits ist durch den Import ersetzt — eine Quelle statt zweier Kopien). Verifiziert: Helper default → Cache-1255 (der dangling System-Symlink zählt per `existsSync` nicht als Treffer), gesetztes `CHROME_PATH` → 1234er-Revision, gesetztes aber nicht existentes `CHROME_PATH` → Fallback auf den Cache; `boot-timing` 1 Lauf gegen `dist` (Menü 286 ms), `lighthouse-local` 1 Lauf (perf 0.83 / FCP 1.20 s / 683 KiB — Einzelwerte wie bekannt bimodal), Playwright Undo/Redo mit Default-Config und mit `CHROME_PATH` je 1/1. Gates: `vitest` 290 Dateien / 3428 Tests, `tsc`/`eslint` (geänderte Dateien) grün. Keine Produktionscode-Änderung.

**DOMHandler-Rest abgedeckt und Playwright-Chromium-Auflösung gehärtet (2026-12-07, Branch `test/domhandler-rest`):** 24 neue Fälle in `tests/ui/DOMHandler_wiring.test.ts` (42 → 66) für die letzten ungedeckten Pfade des Moduls: Restart-Overlay-Fallback ohne `restartCurrentMode` (Overlay verstecken + Reload), Toggle-3D an/aus inkl. fehlendem Board-Wrapper, abgelehnter Lazy-Init (Toast) und Init-Erfolg ohne Engine, Continue-Button mit vorhandenem Controller (lädt ohne Re-Init), PGN-Export mit Clipboard-Erfolg, GIF-Export Erfolg und Fehler, Share ohne Controller, Fullscreen-Icon beider Zustände plus Klick, Mentor `STANDARD`, Hint-Warnung ohne `requestHint`, Doppel-`init()`-Guard, werfendes `classList.add('app-ready')`, Leaderboard ohne Listen-Element, Puzzle-Hint ohne Lösungszug, Overflow-Klick im offenen Menü, mobiles Overflow ohne Backdrop-Element, Webdriver-Expand sowie die Early-Return-Guards (leere Modus-Karte, leerer Info-Tab, Menu-Tab ohne `data-tab`, Aufgeben/Remis ohne Controller). Dabei fiel auf, dass der `utils.js`-Mock der Datei nur `debounce` lieferte und `parseShareQuery` damit im Shared-Position-Deep-Link immer in den Catch lief — der Mock spreizt jetzt das echte Modul (nur `debounce` bleibt synchron), und der Deep-Link ist erstmals per Unit-Test gefahren (Auto-Start `classic`, `loadSharedPosition(fen, 'white')`, Query per `replaceState` gestrippt). Bilanz `DOMHandler.ts` über seine drei Testdateien: Statements 682/724 → **723/724** (einzig Zeile 694, der Desktop-Guard in `setSheetBackdrop`, bleibt offen — der einzige Aufrufer ruft die Funktion nur bei Mobile-Treffer, der Guard ist über den öffentlichen Pfad unerreichbar), Branches 75,4 → 81,8 % (392/479), Funktionen weiter 124/124. Daneben die E2E-Baustelle aus dem Tageslauf: `playwright.config.ts` schrieb `/usr/bin/chromium-browser` hart — lokal zeigt der Symlink auf die entfernte Cache-Revision 1248, jeder Default-E2E-Lauf scheiterte am Browser-Launch. Die Auflösung ist jetzt `CHROME_PATH` (Repo-Präzedenz aus den Tool-Skripten), sonst das System-Chromium falls vorhanden (CI-Pfad unverändert), sonst das neueste Playwright-Cache-Chromium, sonst der Playwright-Default. Verifiziert mit der Default-Config ohne Env und ohne Temp-Config: Undo/Redo + Touch-Targets 3/3, Smoke + Visual + Share/GIF 15/15 (Visual-Baselines unverändert), dazu Undo/Redo 1/1 mit explizitem `CHROME_PATH` auf der 1234er-Revision. Gates: `vitest` 290 Dateien / 3428 Tests, `tsc`/`eslint` (geänderte Dateien) grün. Keine Produktionscode-Änderung.

**Code-Scanning-Board geleert: alle fünf offenen Alerts behoben (PR #318, 2026-12-07):** Stand-Abfrage (npm audit 0 Findings voll wie `--omit=dev`, Dependabot-Alerts offen 0, CI-Security-Job grün) zeigte fünf offene CodeQL-Alerts, keiner davon high/critical: eine redundante Undefined-Prüfung hinter einem Guard in `AnalysisUI` (`comparison-between-incompatible-types`, die äußere Bedingung garantiert den Wert längst), zwei ungenutzte Diagnostic-Lokals im Postgame-E2E-Spec, eine ungenutzte Variable im Coverage-Rangskript und ein `file-system-race`-Muster im i18n-Audit-Test (`statSync` + `readFileSync` → `readdirSync` mit `withFileTypes`, ohne TOCTOU-Fenster). Alle fünf an der Quelle behoben statt dismissed; `vitest` 290/3328, `tsc`/`eslint` grün, Postgame-E2E 6/6.

**Release v2.2.1 geschnitten (PR #334, 2026-12-07):** Tag „Zugänglicher & schneller" auf dem Merge-Commit dieses PRs. Inhalt seit `v2.2.0`: vollständige Dialog-Semantik aller Overlays mit Axe-Auffahrt über 26 Zustände (#310-#312, #314), verdrahtete Undo-/Kauf-/Hinweis-Sounds (#315), FCP-Verbesserungen durch CSS-Split (#313) und HTML-Minify (#316; lokal 1,50 → 1,20 s, CI-Median 3454 → 3155 ms), geleertes CodeQL-Board (#318) und die Coverage-Runde über Issue-Reporter, DOMHandler, PieceManager3D, GameController, KeyboardManager, ShopManager und OverlayManager (#317, #319-#322, #325-#333). Dazu Playwright 1.65.2 (#323) sowie Prettier 3.10.2 und Vite 8.4.1 (#324). Engine bleibt eingefroren — nächster Datenpunkt bleibt der Playtest mit Menschen.

**KeyboardManager komplett, ShopManager-Upgrade-Verdrahtung getestet (PR #333, 2026-12-07):** Vier neue Fälle: Feld-Auswahl per Tastatur im `KeyboardManager` (Shift+Buchstabe → Ziffer selektiert das Feld inkl. gültiger Züge und Render, Pending-Expiry nach 2000 ms per Fake-Timer, Ziffer ohne Pending ist No-op) — Modul jetzt 100 % Zeilen (152/152), 81,6 % Branches, 6/6 Funktionen. Dazu die Upgrade-Button-Verdrahtung in `ShopManager.showUpgradeOptions` (Click delegiert mit geparsten `data-r/c/symbol` an `performUpgrade`, Modal-Inhalt enthält die Optionen). Bilanz `ShopManager.ts`: Zeilen 93,7 → 97,2 % (140/144), Branches 76,1 → 77,5 %, Funktionen 20 → 22/23. `vitest` 290 Dateien / 3395 Tests, `tsc`/`eslint` grün. Keine Produktionscode-Änderung.

**OverlayManager komplett abgedeckt: Zeilen 89 % → 99 % (PR #332, 2026-12-07):** Vier neue Fälle in `tests/ui/OverlayManager.test.ts` für die letzten ungedeckten Funktionen: `showCampaignVictoryModal` komplett ungetestet (jetzt mit und ohne Analyse-Block, Sternanimation nach dem 100-ms-Delay über Fake-Timer gegen den echten `UIEffects`-Import), die Missing-SVG-Protokollierung in `showPromotionUI` (Optionen rendern trotz leerer SVG-Map weiter, erste empfohlene Option erhält den Fokus) und die Schwierigkeitszeile in `showPuzzleOverlay`, deren Element im bisherigen Fixture fehlte. Bilanz `OverlayManager.ts`: Zeilen 89,2 → 99,1 % (110/111), Branches 75,0 → 81,2 %, Funktionen 13 → 15/15. `vitest` 290 Dateien / 3391 Tests, `tsc`/`eslint` grün. Keine Produktionscode-Änderung.

**AnalysisUI Replay-Navigation getestet: 74 % → 98 % Zeilen (PR #331, 2026-12-07):** Vier neue Fälle in `tests/ui/AnalysisUI.replay.test.ts` für die letzten ungedeckten Funktionen des Moduls: Prev/Next-Buttons schreiten durch die Partie (inkl. No-op am Anfang und Leerzustand der „Besserer Zug“-Anzeige ohne Cache), Tastatursteuerung (ArrowLeft/Right stepping, Escape beendet und meldet alle Handler wieder ab — danach sind Pfeiltasten wirkungslos), der Klon-Pfad in `renderReplayBoard` (Board-Container wird ohne Landmarke und ohne zweite `#board`-ID ins Overlay geklont, Folgeschritte klonen erneut statt zu stapeln) und der Top-Move-Klick im Analyse-Panel (loggt das Dataset). Bilanz `AnalysisUI.ts`: Zeilen 91,0 → 98,3 % (338/344), Branches 74,1 → 79,5 %, Funktionen 34 → 38/39. `vitest` 290 Dateien / 3387 Tests, `tsc`/`eslint` grün. Keine Produktionscode-Änderung.

**TutorUI komplett abgedeckt: 100 % Zeilen (PR #337, 2026-12-07):** Drei neue Fälle in `tests/tutor/TutorUI_coverage.test.ts` für die letzten ungedeckten Funktionen: Close-Button im Setup-Overlay versteckt es, fehlende Stück-SVGs fallen auf den Rohbuchstaben in der Vorschau zurück (Fixture mit leerer SVG-Map für einen Symboltyp), und ein Hint mit `tacticsHighlight` rendert die Taktik-Zeilen im Hint-Overlay. Bilanz `TutorUI.ts`: Zeilen 98,3 → 100 % (118/118), Branches 77,2 → 82,6 %, Funktionen 16 → 18/18. `vitest` 290 Dateien / 3404 Tests, `tsc`/`eslint` grün. Keine Produktionscode-Änderung.

**ShopManager-Reste abgedeckt: 23/23 Funktionen (PR #336, 2026-12-07):** Drei neue Fälle in `tests/shop/ShopManager.test.ts`: Verkauf mit aktivem 3D-Board ruft `battleChess3D.removePiece` (die 3D-Zweigzeile im Sell-Pfad war die einzige ungedeckte Funktion des Moduls), Kauf auf ein blockiertes Kreuz-Eckfeld wird mit dem Brettform-Log abgelehnt, und der Abbrechen-Callback des Upgrade-Modals ist ein No-op (kein zweiter Kauf nach dem Button-Klick). Bilanz `ShopManager.ts`: Zeilen 97,2 → 99,3 % (143/144), Branches 77,5 → 79,6 %, Funktionen 22 → 23/23. `vitest` 290 Dateien / 3401 Tests, `tsc`/`eslint` grün. Keine Produktionscode-Änderung.

**BoardRenderer- und AnalysisUI-Reste abgedeckt: beide 100 % der Funktionen (PR #335, 2026-12-07):** Die letzten ungedeckten Funktionen beider Module waren Clear-Callbacks in Drag/Touch- und Replay-Pfaden. BoardRenderer: `dragend` räumt ein hängendes Drag-over-Highlight ab (die zweite `forEach`-Schleife lief in den bisherigen Flows immer leer, weil der Drop sie schon geräumt hatte), und ein zweiter Touchmove räumt das vorherige Highlight per Callback, bevor er es neu setzt. AnalysisUI: Close-Button beendet den Replay-Modus, ein Cache-Treffer aus der Klassifikation zeigt die Notation statt des Leerzustands, ein vorhandenes `#board` im Replay-Container wird umgehängt statt geklont, und eine Position jenseits der Historie löscht `lastMove`. Bilanzen: `BoardRenderer.ts` Zeilen 95,1 → 95,3 % (464/487), Funktionen 55 → 57/57; `AnalysisUI.ts` Zeilen 98,3 → 100 % (344/344), Branches 79,5 → 81,8 %, Funktionen 38 → 39/39. `vitest` 290 Dateien / 3399 Tests, `tsc`/`eslint` grün. Keine Produktionscode-Änderung.

**BoardRenderer Drag & Drop + Touch getestet (PR #330, 2026-12-07):** Sieben neue Fälle in `tests/ui/BoardRenderer.test.ts` für die verbliebenen Zell-Handler: Dragstart (Ziel-Markierungen, Drag-Image-Lebenszyklus per Fake-Timer, Verhinderung auf leerer Zelle), Dragover/Leave/Drop/Dragend (legaler Drop selektiert und klickt die Zielzelle, illegaler Drop tut es nicht), kompletter Touch-Drag (Start markiert Ziele, Move hebt das Drop-Ziel hervor und positioniert das Drag-Element, End droppt per `handleCellClick` und räumt auf), Touch-Guards ohne vorheriges Touchstart sowie das Label-Cleanup beim Re-Init (`initBoardUI` zweimal → keine doppelten Koordinaten-Labels). Bilanz `BoardRenderer.ts`: Zeilen 92,0 → 95,1 % (463/487), Branches 76,0 → 79,7 %, Funktionen 49 → 55/57. `vitest` 290 Dateien / 3383 Tests, `tsc`/`eslint` grün. Keine Produktionscode-Änderung.

**BoardRenderer: Engine-Pfeil und Square-Flash getestet (PR #329, 2026-12-07):** Drei neue Fälle in `tests/ui/BoardRenderer.test.ts` für die komplett ungetesteten exportierten Helfer `drawEngineArrow` und `flashSquare`: Pfeil-Geometrie aus gestubbten Zellen-Rechtecken (Start/Center, Länge, -90°-Rotation), Fade nach 2000 ms und Entfernung nach weiteren 500 ms (Fake-Timer), Guard bei fehlenden Zellen, Check-Flash mit 1000-ms-Abräumen, Mate-Flash bleibt bestehen. Bilanz `BoardRenderer.ts`: Zeilen 87,1 → 92,0 % (448/487), Branches 74,9 → 76,0 %, Funktionen 45 → 49/57. `vitest` 290 Dateien / 3376 Tests, `tsc`/`eslint` grün. Keine Produktionscode-Änderung.

**GameController-Reste abgedeckt: 74/74 Funktionen (PR #328, 2026-12-07):** Die letzten sieben ungedeckten Funktionen waren fast durchweg Timer-Callbacks der KI-Aufstellung und des Trainer-Retrys. Sieben neue Fälle: Weiß-König platzieren plant die KI-Königsplatzierung per `afterDom` (Fake-Timer), `loadGame` triggert in beiden Setup-Phasen die jeweilige KI-Aktion nach der Verzögerung, der Trainer-Menü-Callback lädt die nächste Position, `submitTrainerMove` im Fehlerpfad lädt erst nach 900 ms nach, `handleGameEnd` (echte Methode statt Spy) wendet das Ergebnis aufs Opening Book an (Move-History-Mapping), und die Kampagnen-Survival-Prüfung gewinnt mit lebendem König nach genügend Zügen. Bilanz `gameController.ts`: Zeilen 90,0 → 93,3 % (561/601), Branches 74,3 → 79,2 %, Funktionen 67 → 74/74. `vitest` 290 Dateien / 3373 Tests, `tsc`/`eslint` grün. Keine Produktionscode-Änderung.

**GameController Mode-Starter getestet, OpeningBook-`load()` gehärtet (PR #327, 2026-12-07):** Sechs neue Fälle in `tests/gameController.test.ts` für den ungedeckten Mode-Start-Cluster: `randomPuzzle` (Erfolgspfad und Nichts-tun-Pfad), `startDailyPuzzleMode` (stellt `daily-puzzle` nach dem `loadPuzzle`-Modus-Reset wieder her, versteckt das Katalog-Menü), `submitTrainerMove` (Feedback, Fortschritts-Update, nächster Load; Guard ohne Manager) und `startOpeningTrainerMode` (Manager-, Menü- und Strategie-Verdrahtung). Der Trainer-Start legte einen echten Bug frei: Der globale Fetch-Mock liefert `{}` als „erfolgreich geladenes Buch“ — `OpeningBook.load({})` ersetzte die Daten, ohne `positions` zu normalisieren, und `listPositions()` warf auf `Object.entries(undefined)`. In Produktion passiert dasselbe bei korrupter Buchdatei. `load()` normalisiert jetzt auf `{positions:{}}`, `listPositions()` guardet mit `?? {}`. Bilanz `gameController.ts`: Zeilen 83,7 → 90,0 % (541/601), Branches 70,7 → 74,3 %, Funktionen 63 → 67/74. `vitest` 290 Dateien / 3366 Tests, `tsc`/`eslint` grün.

**DOMHandler-Verdrahtung Teil 3: Hilfe, Remis, Export/Teilen, Skin, Auto-Hint, Puzzle (PR #326, 2026-12-07):** Zehn weitere Fälle in `tests/ui/DOMHandler_wiring.test.ts` für die verbliebenen Handler-Clustern: Hilfe-Overlay öffnen/schließen, Remis-Buttons delegieren, GIF-Export ohne Züge warnt nur, Teilen delegiert an den Controller, Skin-Menü synchronisiert das Display-Select und wendet den Skin an, Auto-Hint-Checkboxen restaurieren/synchronisieren/persistieren, Puzzle-Random delegiert, Puzzle-Hinweis selektiert den Lösungszug (plus Guard ohne aktives Puzzle), Overflow-Backdrop schließt Menü und mobilen Shop, `isInitialized` kippt nach Init. `showToast` kommt im Handler direkt aus `OverlayManager.js` (nicht über den Barrel) — der Test mockt das Modul jetzt per `importOriginal` mit ersetztem Toast. Der Reporter-Copy-Fall legte zudem einen echten Bug frei: `clip()`/`clean()` warfen bei `undefined` aus der Umgebung (z. B. fehlendes `location.href` in Embeds/Test-Stubs) — der Melde-Flow starb lautlos in einer unbehandelten Rejection. Beide sind jetzt null-sicher. Bilanz `DOMHandler.ts`: Zeilen 88,2 → 96,1 % (642/668), Branches 69,7 → 76,2 %, Funktionen 108 → 124/124. `vitest` 290 Dateien / 3360 Tests, `tsc`/`eslint` grün.

**DOMHandler-Verdrahtung Teil 2: Settings-Toggles, Neustart, Leaderboard (PR #322, 2026-12-07):** Fünf weitere Fälle in `tests/ui/DOMHandler_wiring.test.ts` für den nächstgrößten ungedeckten Block: KI-Gegner-Schalter (Restore aus `chess_ai_opponent` beim Init, Change persistiert und setzt `game.isAI` — Hotseat-Umschaltung), Uhr-Schalter (Restore aus `chess_clock_enabled`, Change setzt `game.clockEnabled` und ruft `updateClockVisibility`), Critical-Restart-Button (Reload) und die Leaderboard-Verdrahtung (Rendern geseedeter Einträge über den echten `leaderboardManager`, Clear mit Leer-Render, Close). `DOMHandler.ts` jetzt 88,2 % Zeilen (589/668), 69,7 % Branches, 108/124 Funktionen. `vitest` 290 Dateien / 3347 Tests, `tsc`/`eslint` grün. Keine Produktionscode-Änderung.

**PieceManager3D komplett abgedeckt: Zeilen 74 % → 100 % (PR #321, 2026-12-07):** Die Coverage-Auffahrt zeigte als nächstes Modul `js/ui/3d/PieceManager3D.ts` (57,6 % Branches, 20/26 Funktionen). Ungedeckt waren vier Live-Pfade: der Clear-Loop in `updateFromGameState` (alte Figuren aus der Szene), die Last-Move-Marker in `highlightLastMove` (Anlegen, Ersetzen, Abräumen ohne Zugverlauf), die Weiß-Königs-Zone in `updateSetupHighlights` und der komplette Capture-Partikel-Effekt (`spawnCaptureParticles` inkl. Animation und Cleanup nach 600 ms). Vier neue Fälle in `tests/ui/3d/PieceManager3D.test.ts` (19 statt 15) fahren alle vier über die öffentlichen Methoden mit den vorhandenen THREE-Mocks und Fake-Timern. Bilanz: Zeilen 200/200 = 100 %, Branches 57,6 → 73,9 %, Funktionen 26/26. `vitest` 290 Dateien / 3342 Tests, `tsc`/`eslint` grün. Keine Produktionscode-Änderung.

**Track-A-Config extrahiert und getestet, Env-Härtung (PR #320, 2026-12-07):** Die Coverage-Auffahrt zeigte in `js/matchRefs.ts` nur noch die CLI-`main()` ungedeckt (Zeilen 293-341) — die Env-Config las sie inline, und ein Tippfehler wie `MATCH_GAMES=abc` wurde still zu NaN: leere Messung, NaN-Verdict, eine verschwendete Baseline-Messung. Extrahiert zu `matchConfigFromEnv()` mit Fallback-Härtung (nicht-positive/nicht-finite Zahlen → dokumentierte Defaults 6/1600/200, Brüche werden geflort, leere Strings gelten als unset) und fünf Unit-Tests zu Defaults, Overrides, Garbage-Inputs und Leer-Strings. `main()` destrukturiert nur noch daraus. Bilanz `matchRefs.ts`: Zeilen 72,8 → 76,4 %, Branches 69,5 → 81,5 % — der Rest ist die CLI-Schleife selbst (Prozess-Entrypoint, bewusst ungetestet). `vitest` 290 Dateien / 3338 Tests, `tsc`/`eslint` grün.

**DOMHandler-Verdrahtung Info/Statistik getestet (PR #319, 2026-12-07):** Die Coverage-Auffahrt nach dem Issue-Reporter zeigte als nächstgrößte absolute Lücke `DOMHandler.ts` (131 ungedeckte Zeilen, 33 Funktionen ohne einen Test). Der größte zusammenhängende Block davon ist die Info-/Statistik-Verdrahtung in `initMenuHandlers` (Zeilen ~205-251): Toggle und Schließen für beide Overlays plus der Tab-Wechsel im Info-Panel waren auf Unit-Ebene komplett ungetestet (E2E fährt die Flows, aber die Unit-Suite ist die schnelle Sperre). Fünf neue Fälle in `tests/ui/DOMHandler_wiring.test.ts` (Toggle-Spiegelung, Close-Buttons, Tab-Pane-Wechsel in beide Richtungen, Statistik-Delegation an `showStatisticsOverlay` plus Zurückschalten) schließen den Block; `DOMHandler.ts` jetzt 84,0 % Zeilen (561/668), 66,8 % Branches, 100/124 Funktionen. `vitest` 290 Dateien / 3333 Tests, `tsc`/`eslint` grün. Keine Produktionscode-Änderung.

**Issue-Reporter-Tests: Abdeckung von 76 % auf 97 % Zeilen (PR #317, 2026-12-07):** Die Coverage-Auffahrt (Modul-Ranking nach Branch-Coverage) zeigte `js/ui/issueReporter.ts` als Schlusslicht — ausgerechnet der Melde-Kanal, über den Nutzerfehler überhaupt ankommen. Ungedeckt waren Öffnen über beide Einstiege (`#report-issue-btn` und `[data-report-issue]`), alle drei Schließwege (Cancel, Backdrop-Klick, Escape), der komplette Copy-Flow inkl. Clipboard-Fallback per Textarea und der Popup-Blocked-Fallback beim Absenden sowie das Clipping überlanger Fehlerzeilen. Sieben neue Fälle in `tests/ui/issueReporter.test.ts` (13 statt 6) decken das jetzt ab; Modulbilanz: Zeilen 76,0 → 97,3 % (142/146), Funktionen 25/25, Branches 51,8 → 62,6 %. Zwei der neuen Fälle fingen echte Test-Isolationsfallen (akkumulierte Document-Listener früherer Binds schlucken via `stopImmediatePropagation` das Escape des aktuellen — im selben Test gebunden fährt der eigene Listener noch vor den alten, deren Overlays versteckt sind und per Guard aussteigen). `vitest` 290 Dateien / 3328 Tests, `tsc`/`eslint` grün.

**Lighthouse: HTML-Minify im Build an Blockgrenzen (PR #316, 2026-12-07):** Das ausgelieferte `index.html` war 83,7 KiB groß, davon 18,8 KiB Whitespace zwischen Tags und 3,7 KiB Kommentare. Neuer Build-Plugin in `vite.config.ts` (nur `apply: 'build'`, Quelltext unverändert lesbar): Kommentare fliegen raus, Whitespace zwischen zwei Tags kollabiert nur, wenn mindestens eine Seite ein Block-Element ist — dort entfernt der Browser den Leerraum ohnehin; zwischen Inline-Elementen bleibt alles stehen, Script-/Style-Inhalte werden nicht angefasst. Gemessen lokal (`tools/lighthouse-local.mjs`, 5 Läufe vor/nach auf identischem Build): HTML 83,7 → 73,1 KiB, **FCP-Median 1,35 → 1,20 s** (5/5 Läufe konstant auf beiden Seiten), Bytes gesamt 693 → 683 KiB, Boot 0,04 s. Perf-Score/LCP bleiben bimodal (0,82/1,00 bzw. 1,2/4,8-s-Cluster) — keine Score-Behauptung, die deterministischen Metriken FCP/Bytes tragen die Aussage. Rendering unverändert verifiziert: Visual 5/5 ohne Baseline-Bewegung, Smoke + A11y (39/39 gesamt), `vitest` 290/3321, `tsc`/`eslint` grün.

**Vier tote Sound-Methoden verdrahtet bzw. gestrichen, `init()` gehärtet (PR #315, 2026-12-07):** Die Coverage-Auffahrt (`vitest --coverage`, `sounds.ts` 80,7 % Zeilen) zeigte vier öffentliche Methoden mit null Aufrufern: `playUIClick`, `playHint`, `playSetup`, `playUndo`. Die letzten drei haben präzise Ereignis-Orte und sind jetzt verdrahtet — Undo-Swisch zentral in `GameController.undoMove` (gilt für Button und Tastatur; der Puzzle-Fehlzug-Pfad ruft `moveController.undoMove` direkt und spielt weiter nur den Error-Sound), Holzblock-Klang beim erfolgreichen Kauf in `ShopManager.handleBuyPiece`, Hinweis-Blip am Ende von `TutorController.showHint` (nur wenn Hinweise vorliegen). `playUIClick` ist gestrichen: ein delegierter Klick-Sound auf alle Buttons hätte mit Undo-/Beförderungs-Sounds gestapelt, einen präzisen Ort gibt es nicht. Nebenbei gehärtet: `SoundManager.init()` wirft ohne WebAudio (`new undefined`) — in jsdom/Embeds bleibt der Manager jetzt stumm statt zu crashen, und der Preload-Guard prüft `document.addEventListener`. Partial-Mocks in sieben Testdateien um die neuen Methoden ergänzt (sonst `Errors 2` durch unhandled rejections in `fullGame`). Ergebnis: `sounds.ts` 94,9 % Zeilen (354/373), `vitest` 290/3321 mit 0 Errors, `tsc`/`eslint` grün.

**A11y-Welle 4: 3D-Ansicht, Kampagnen-Unteransichten und Erfolge-Modal (PR #314, 2026-12-07):** Vier weitere Zustände im Spec — 3D-Ansicht (Canvas besteht die Auffahrt unverändert), Kampagnen-Shop und Kampagnen-Armee (beide sauber) sowie das Erfolge-Modal. Dessen Funde: `region`, weil das dynamisch erzeugte Modal keine Landmarke war, und dahinter `scrollable-region-focusable` auf dem Modal-Body. Fix im Erzeugungscode (`AchievementUI`): Modal ist jetzt Dialog mit Titelbindung, der Body ist per `tabindex=0` tastaturfokussierbar. Damit sind auch alle dynamisch erzeugten Overlays (Kampagne, Tutor, Erfolge) per Axe abgedeckt. Gates: A11y 26/26, Visual + 3D-Toggle 7/7, `vitest` 290/3321, `tsc`/`eslint` grün. E2E-Gesamt 180 Fälle in 50 Specs.

**Lighthouse: Board- und Animations-CSS aus dem render-blockenden Bundle genommen (PR #313, 2026-12-07):** Zweite Stufe des View-CSS-Splits (#252-Muster): `css/board.css` und `css/animations.css` lagen weiter im blockierenden Haupt-Stylesheet, obwohl die Startseite (Hauptmenü) weder Brett noch Spiel-Animationen zeigt. Jetzt liegen beide in `css/views.css` (Dynamic Import ab `js/main.ts`, also parallel zum ersten Paint da, lange bevor ein Modus startet). Gemessen lokal (`tools/lighthouse-local.mjs`, 5 Läufe, identischer Build): main.css 63,5 → 54,0 KiB render-blockierend, **FCP-Median 1,50 → 1,35 s** (5/5 Läufe auf beiden Seiten konstant), Bytes gesamt unverändert 693 KiB (nur verschoben), Boot 0,04 s. Den Perf-Score selbst behaupte ich nicht: Er ist lokal bimodal (0,82/1,00, LCP-Cluster 1,5 vs 5,0 s) und mit 5 Läufen nicht vergleichbar — die CI-Zahl (Median 0,74 aus 3 Läufen, Budget 0,90, Job `continue-on-error`) bleibt ein Runner-Drossel-Artefakt; lokale Zahlen sind Rankings, CI-Zahlen Budgets. Verifiziert: Visual 5/5 ohne Baseline-Bewegung, Smoke/Setup/Shop 17/17, `vitest` 290/3321, `tsc` grün. Messbasis im Kopfkommentar von `css/views.css` festgehalten.

**A11y-Welle 3: Replay- und Remis-Overlay, Heatmap-Zellen korrigiert (PR #312, 2026-12-07):** Die letzten beiden unscanned Overlays sind jetzt im Spec (Replay über den Postgame-Flow, Remis über Hotseat-Angebot). Funde in drei Schichten: `region` am Remis- und Replay-Overlay (beide sind jetzt Dialoge mit Titelbindung), `aria-prohibited-attr` auf allen 81 Heatmap-Zellen (aria-label auf rollenlosem div, dazu hartcodiert deutsch statt i18n) und `landmark-unique`, weil der Replay-Board-Klon Landmarke und `#board`-ID des Originals duplizierte. Fixes: Heatmap-Zellen sind jetzt wie die Brett-Zellen strukturiert (Zeilen-Wrapper `role=row` mit `display:contents`, Zellen `role=gridcell` mit `tabindex=-1`, lokalisierter Zelltext aus `heatmap.cellTitle`); der Replay-Klon streift Landmarken-Rolle, Labels, `#board`-ID und `data-testid` ab (das Original bleibt das echte Brett). Damit sind alle statischen Overlays als Dialoge markiert und per Axe abgedeckt. Gates: A11y 22/22, Visual 5/5, Postgame/Remis-Specs 13/13, `vitest` 290/3321 (Snapshot nur Dialog-Attribute), `tsc`/`eslint` grün. E2E-Gesamt 176 Fälle in 50 Specs.

**A11y-Welle 2: restliche statische Overlays gescannt und als Dialoge markiert (PR #311, 2026-12-07):** Acht weitere Zustände im A11y-Spec (Info-Panel, Statistik, Hilfe, Tutorial, Puzzle-Menü, Puzzle-Panel, Bestenliste, Generic-Modal) — sieben waren rot, nur das Generic-Modal (Welle 1) war schon sauber. Durchgehend `region`-Verstöße (Inhalt außerhalb jeder Landmarke), dazu `scrollable-region-focusable` auf der Puzzle-Liste. Fix wie in Welle 1: alle sieben Overlays sind `role=dialog` mit `aria-modal` und Titelbindung (Überschriften bekamen IDs), die Puzzle-Liste ist per `tabindex=0` tastaturfokussierbar. Nicht in dieser Welle: Replay- und Remis-Overlays (eigene Flows) — als nächste Zustände vorgemerkt. Gates: A11y 20/20, Visual 5/5 unverändert, `vitest` 290/3321 (Snapshot nur die Dialog-Attribute), `tsc`/`eslint` grün. E2E-Gesamt 174 Fälle in 50 Specs.

**A11y-Auffahrt auf zwoelf Zustaende erweitert, Dialog-Semantik nachgezogen (PR #310, 2026-12-07):** Der A11y-Spec scannte bisher 7 Zustaende; dazu kamen Kampagnen-Overlay, Aufstellungs-Shop (sauber), Partieende-Overlay, Beförderungs-Modal und Tutor-Overlay. Funde: `region`-Verstöße in Kampagnen-, Game-over- und Beförderungs-Overlay (Inhalt außerhalb jeder Landmarke) und ein `label-content-name-mismatch` (serious) bei allen sieben Beförderungsoptionen (div mit `role=button` und `aria-label`, sichtbarer Text ist Figurenname plus Kosten). Fix: Overlays sind jetzt `role=dialog` mit `aria-modal` und Titelbindung (statisch: Game-over, Beförderung, Generic-Modal; dynamisch: Kampagne, Tutor); Beförderungsoptionen sind echte `<button>` ohne `aria-label` (Name aus dem Inhalt, ★-Badge `aria-hidden`, `font/color: inherit` gegen Button-Defaults, Key `promotion.to` gestrichen). Scan-Ausgabe nennt jetzt die Knoten-Targets. Gates: A11y 12/12, Visual 5/5 unverändert, `vitest` 290/3321 (Snapshot nur die Dialog-Attribute), `tsc`/`eslint` grün. E2E-Gesamt 166 Fälle in 50 Specs.

**Share- und GIF-Export erstmals E2E-gefahren (PR #309, 2026-12-07):** Zwei beworbene Aktionsleisten-Funktionen hatten null Specs — `#share-position-btn` und `#export-gif-btn` kamen in keinem E2E vor (PGN war abgedeckt). Live-Probe gegen `dist`: Teilen schreibt einen `?fen=…`-Link plus FEN-Zeile in die Zwischenablage, GIF-Export lädt nach e2–e4 samt KI-Antwort ein nicht-leeres `schach9x9-replay.gif`. Neu `e2e/share-and-gif-export.spec.ts` (2 Fälle über den echten Overflow-Menü-Pfad mit Clipboard-Capture wie beim PGN-Spec; zwei Läufe grün, ~3 s). E2E-Gesamt jetzt 161 Fälle in 50 Specs. Die Funktionen selbst waren heil — die Lücke war reine fehlende Absicherung.

**Release v2.2.0 geschnitten (2026-12-07):** Tag „Zweisprachig & regelkorrekt" auf dem Merge-Commit dieses PRs. Inhalt seit `v2.1.0` (164 Commits): die abgeschlossene zweisprachige UI (#294/#297 — Englisch ist nicht mehr teilweise deutsch), die Engine-Regelkorrektheit (Suche mit Rochaden-/EP-Zustand, TT-Root-Hash mit Rechten/EP, TT pro Partie geleert) und die Sweep-Runde #305–#307 (valides HTML, Phantom-IDs raus, Floating-Pieces-Effekt repariert). `CHANGELOG.md` kuratiert neu gefasst (der `[Unreleased]`-Block war noch der Stand von `feat/i18n-shell`); Version in `package.json`/Lock auf 2.2.0. Engine bleibt eingefroren, NNUE geparkt — nächster Datenpunkt bleibt der Playtest mit Menschen.

**Rest-Sweep Phantom-IDs und tote Dateien (PR #307, 2026-12-07):** `setTutorLoading` entfernt — es war immer ein No-op, weil `#tutor-suggestions` weder im Markup steht noch je erzeugt wird; die drei Aufrufe in `HintGenerator` sind raus (inklusive des `try/finally`, das nur den No-op aufraeumte), der Loading-Test prueft jetzt die leere Rueckgabe bei ungueltiger Phase. `showTutorSuggestions` laeuft ohne den Panel-Guard — der Overlay-Pfad war schon immer der einzige (der Guard selbst war der tote Teil). Weiter raus: der `#puzzle-mode-btn`-Listener in `DOMHandler` (Live-Pfad sind Karten und `PuzzleMenu`), die `#tutor-points-display`-Zeile in `ShopUI`, `scripts/debug.ts` (680 Zeilen; unverdrahtetes Relikt, das nur noch der DOM-Wiring-Test als Text las — kein `data-dbg`-Element im Markup) und `tests/jest.setup.cjs` (3 Zeilen, null Referenzen). Dazu neun knip-Unexporte mit verifizierter interner Nutzung (Budgets/Kosten, `LOCALES`/`applyI18n`, `uniqueReasons`, `currentEnvironment`) und zwei echte Leichen: `LOCALE_LABELS` (null interne Nutzung) und die `tooltipManager`-Singleton-Instanz (null Aufrufer) geloescht. Gegenprobe zu knip: `preloadNnueWeights` bleibt exportiert — `tools/selfmatch.ts` importiert es live, knips Tool-Ausgrenzung sieht das nicht. Whitespace-bereinigter Diff der Tutor-Dateien = reine Loeschungen. Gates: `vitest` 290 Dateien / 3321 Tests, `tsc`, `eslint`, Build gruen; E2E Tutor/Smoke/A11y/Puzzle 23 passed.

**Phantom-ID `#points-selection-overlay` entfernt, Floating-Pieces-Effekt repariert (PR #306, 2026-12-07):** `App.init` ruft bei jedem Spielstart `UIEffects.startFloatingPieces()` — das Gate hing aber an `#points-selection-overlay`, einer ID, die weder in `index.html`/`dist` steht noch je erzeugt wird (0 Treffer, Nachweis per Grep). Live gegen den `dist`-Build gemessen: 0 `.floating-bg-piece` nach Spielstart, der fürs Hauptmenü gedachte Hintergrund-Effekt lief in Produktion nie. Gate entfernt (Duplikat-Schutz bei Re-Init bleibt); neu `tests/ui/uiEffects.test.ts` — Gegenprobe rot mit 0 Figuren, grün mit 15, zweiter Aufruf stapelt nicht. Die Figuren sind dekorativ und tragen `aria-hidden` — ohne landeten sie als Body-Kinder ausserhalb jeder Landmarke (Axe `region`, 15 Knoten in allen Spiel-Zustaenden; CI-E2E Nr. 1 von #306 hat das gefangen, danach lokal A11y + Visual 12/12 gruen). Derselbe Sweep: tote `.points-btn`-Bindung in `DOMHandler` (24 Zeilen; kein Element im Markup, Bindung an nichts — der Live-Pfad sind die Modus-Karten mit `data-init-mode` plus `#generic-modal`), die Campaign-Start-Overlay-Zeile und der Initial-Visibility-Block. Drei Testdateien erfanden Overlay und Buttons im Mock-DOM und hielten den toten Pfad grün: Fixtures und die drei Tests auf den toten Pfad entfernt, Campaign-Assertions auf `#main-menu` umgestellt. Visual-E2E in zwei Läufen unverändert grün (zufällige Figurenpositionen, `z-index:-1` hinter den Panels, unter den Diff-Schwellen). Gates: `vitest` 290 Dateien / 3322 Tests, `tsc`, `eslint`, `vite build` grün; Live-Nachweis gegen `dist`: 0 → 15 Figuren beim Spielstart, keine Konsolenfehler.

**Zwei verwaiste `</div>` am Ende von `index.html` entfernt (PR #305, 2026-12-07):** Der Prettier-HTML-Parser meldete weiterhin `SyntaxError: Unexpected closing tag "div"` (Zeile 1662) — anders als die README-Formulierung („Parser-Differenz") ein echter Strukturfehler in der Quelle. Stack-Rechnung über die Quelldatei: Zeile 1662 (nach den Compat-Divs) und 1669 (nach dem Modul-Skript) schlossen nichts mehr; `#game-layer`/`#app-container`/`#main-menu` waren bei 1653–1656 bereits korrekt geschlossen. Der Browser ignorierte beide Tags still — das gerenderte DOM ist per jsdom-Vergleich vor/nach bytegleich. Beide Zeilen entfernt; neu `tests/platform/htmlTagBalance.test.ts` sperrt die Balance an der Quelle (Stray-Close/Mismatch/leerer End-Stack, Kommentare und script/style ausgeblendet) — Gegenprobe: auf dem alten Stand rot mit genau diesen zwei Zeilen. Prettier danach: **0 `[error]`**, 145 `[warn]` (nur Formatierung, kein Gate). DOM-Snapshot nur um die zwei Whitespace-Zeilen gewandert. Gates: `vitest` 289 Dateien / 3323 Tests grün, `tsc --noEmit --incremental false`, `eslint --max-warnings=0`, `vite build` grün; E2E-Smoke (Smoke + Visual + A11y, 20 passed) lokal über den Playwright-Cache-Chromium 1255, weil `/usr/bin/chromium-browser` auf die entfernte Revision 1248 zeigt. README/CONTRIBUTING sagten den Fehler als Parser-Differenz ab — korrigiert, Zahlen neu gemessen. Ein vorbestehender toter Link in der README (`docs/STATUS.md` statt `STATUS.md`) ist mitbehoben; der Doc-Link-Check meldet jetzt 0 kaputte Links.

**PR #294 ist gemerged (2026-11-22):** die i18n-Restgruppen und der zentrale
DOM-Timer-Guard liegen jetzt auf `main` (Merge-Commit `6d238d0`, 53 Dateien). Alle Required Checks waren vor dem Merge grün (CI Gate, Lint/Type, Unit 24,
E2E, Lighthouse, CodeQL, Security Audit); Push und Pages-Deployment liefen
anschließend durch. Das Live-Bundle ist Byte-gleich mit dem `production-build`-
Artefakt des main-Runs (der abweichende Hash gegenüber einem lokalen Build
kommt von Node 24 in CI gegen Node 26 lokal). Damit ist der englische UI-Text
auch auf der Live-Seite nicht mehr teilweise deutsch, und die `Errors 1`-Funde
aus dem Node-26-/jsdom-Abriss haben ihren zentralen Guard im ausgelieferten Build.

**PR #295 ist gemerged (2026-11-22):** `js-yaml`-Override 5.3.0 → 5.4.1
schließt GHSA-r3ph-w7gj-g6xm (CPU-DoS in Merge-Keys) zusätzlich zu dem
bereits über 5.3.0 gefixten CVE-2026-59870. Der Pfad war Dev-only
(`commitlint → cosmiconfig → js-yaml`) und damit für die CI-Audit-Stufe
(`--omit=dev`) unsichtbar; der Job zeigt jetzt zusätzlich einen Full-Audit
im Step-Summary und lädt das zweite JSON als Artefakt hoch, ohne den Gate
zu verschärfen. `npm audit` und `npm audit --omit=dev`: je 0 Findings.

**Track B bei SF 1600 gemessen, Gate bleibt zu (2026-11-22):**
`bench/sf_match_m5_elo1600_n40.log` (n=40, d5 vs SF d8/1600, `lite-single`):
2–4–34, Score 0.100, ≈ −382 Elo, Intervall ≈ −860..−249, 0 `illegal-ours`.
Das ist _kein_ Engine-Regressionsfall — die Kanonik misst gegen SF 1400
(0.575 / +52). Es bestätigt nur, dass die M5-Schwelle „SF 1600 erst bei Score
≥ 0.30 gegen 1400" weiterhin nicht erreicht ist. Der Lauf bleibt als Datenpunkt
im Repo, nicht als Hebel.

**Timer-Klasse jetzt zentral geschuetzt (2026-11-21):** Nach dem
`TutorUI`-Fix tauchte der Fehler sofort wieder, diesmal aus `StandardModeStrategy.startGame`
(`StandardMode.ts:98`, `document.querySelector` in einem `setTimeout`, gestartet
ueber `handleTransition`/`finishSetupPhase`). Ein Guard pro Callback ist
Whack-a-Mole — die Klasse hat ~48 Aufrufstellen in 19 Dateien. Neu
`js/domTimer.ts` mit `afterDom`/`everyDom`/`frameDom`: Argumentreihenfolge wie
`setTimeout`/`setInterval`/`requestAnimationFrame`, aber der Callback ist ohne
DOM ein No-Op. Rein textuell ausgetauscht, im Browser identisches Verhalten.
Ausgenommen: `js/utils.ts` (Debounce-Mechanismus selbst), `js/ai/aiWorker.ts`
und `js/matchRefs.ts` (kein DOM) sowie das `setTimeout` in
`SceneManager3D` (`new Promise(r => setTimeout(r, 100))` — ein Wrap laesst die
Promise ohne DOM nie aufloesen). Gegenprobe: vor dem Fix 1 von 6 Laeufen mit
`Errors 1 error`, danach 6 von 6 sauber.

**`Errors 1 error` bei sonst grüner Suite (2026-11-21):** Der intermittierende vitest-Fund aus der CI-Umgebung hatte eine konkrete Quelle: `ReferenceError: document is not defined` in `TutorUI.showTutorSuggestions`, ausgelöst über den 300-ms-Debounce in `TutorController`. Node 26 legt einen globalen `navigator` ab, `document` ist nach dem jsdom-Abriss weg — der Timer feuert noch, die Promise-Rejection blieb ungefangen, und vitest zählte sie als Unhandled Error, ohne dass ein einziger Test rot wurde (drei von sechs Läufen in einer Serie betroffen; der pre-commit-Haken hat deshalb einmal einen sauberen Commit abgelehnt). Guard in `showTutorSuggestions` und im Debounce, gleiches Muster wie `MoveAnalyzer.clearBetterMoveHighlights`. Neu `tests/tutor/tutorUi.domGuard.test.ts`; Gegenprobe (Guard entfernt) fällt rot.

**Die Knotenzahl im Analyse-Panel war tot (2026-11-21):** Die Zeile `Tiefe: 5 | Knoten: -` zeigte seit dem Feature existiert dauerhaft den Bindestrich — `getTopMoves` setzte fuer jeden Kandidaten `nodes: 0` in die Rueckgabe, `updatePanel` schrieb daher immer `-`. `runJsSearch` hat die Zahl lokal berechnet, sie ging nur in der Uebergabe verloren. Behoben: `moveScores` traegt `nodes` je Kandidat (Buchzug und Quick-Eval-Fallback bleiben 0), der Worker `analyze` reicht `best.nodes` durch. Neu `tests/aiEngine.topMovesNodes.test.ts` (Invariante: mindestens ein Kandidat mit `nodes > 0`; gegenprochen durch den Codezustand vor dem Fix). Live im `dist`-Build: **Tiefe: 5 | Knoten: 5629**. Damit ist das im README beworbene „Engine-Statistiken"-Feld erstmals echt. (Der `isAnalyzing`-Gate von `updateLiveProgress` bleibt bewusst stehen — zwei Specs pinnen ihn als Absicht.)

**Die i18n-Restgruppen sind geschlossen (2026-11-21):** Die letzte Runde (#271) hatte die Umlaut-Filter-Suche erschöpft — der Live-Abgleich von `de` gegen `en` im ausgelieferten `dist/` zeigte fünf deutsche Restgruppen in der englischen Ausgabe: Tutor (`MoveAnalyzer`: `analyzeStrategicValue`, `getScoreDescription`, `getMoveNotation`, `showBlunderWarning`), `TacticsDetector` (Fork/Spieß/Fesselung/Batterie/Abzug plus X-Ray- und Fessel-Warnungen), `ShopUI`/`ShopManager` („Fertig", „Ausgewählt:", Upgrade-Hinweis), `AnalysisUI` (Replay-Zugnummer, Ganganalyse-Modal), `PostGameAnalysisUI` („Weiß", „n Züge"), `TalentTreeUI`, `CampaignUI`, `NotificationUI`/`AchievementUI` (`aria-label="Schließen"`), `aiController` („Bester Zug: …"), `openingTrainer`, `issueReporter` (Vorschau + Report-Körper), dazu `index.html` ohne Marker (`#info-overlay` Überschrift + beide Tabs, `#featured-modes-label`, `#help-btn`-Label, `#finish-setup-btn`, „Pkt", „Buchzug-Vorschlag", Menü-Tabs „Spielen"/„Lernen", „Uhr"/„Spieluhr", Issue-Report-Labels, Remis-Knöpfe). 204 neue Schlüssel in `de`/`en`, Setzstellen auf `t()`, Qualitäts-Labels über einen `qualityLabel`-Helfer mit Literal-Map (statt Template-String, damit der Audit die Schlüssel als genutzt sieht). **`de` bleibt bytegleich** — die eine Abweichung (`deinen Bauer` statt `deinen Bauern`) wurde sofort als Testfehler erkannt und über eine Akkusativ-Map korrigiert. Neu `tests/i18n.residual.test.ts`: die Restgruppen-Liste mit der Invariante „`en` ist nicht `de`" plus Existenz in beiden Wörterbüchern. Gates: `tsc` sauber, `eslint --max-warnings=0` sauber, `vitest` 285 Dateien / 3316 Tests grün, `vite build` grün. Live verifiziert im `dist`-Build: Tutor-Toast „⭐ Best move: 🏰 Controls the center", Kampagnen-Shop „Mercenary Shop / Recruit advantages for your troops.", Armee „Your Army / Improve your units through experience.", Info-Overlay „Game info / History / Log" — inklusive des Mid-Session-Sprachwechsels (das Kampagnen-Overlay baut sein Template einmal; die statischen Texte werden jetzt über `renderStaticLabels()` beim `i18n:locale-changed`-Ereignis neu gesetzt).

**Die i18n-Grenze ist geschlossen (2026-11-18, #271):** Nach Puzzletexten und dem Kampagnen-Intro-Dialog lief ein Sweep über `js/` (Umlaute in Setzstellen) die übrigen hartkodierten Texte hinter `t()`: Undo/Redo samt Zähler, Eröffnungs-Trainer (Titel, Hinweis, Fortschritt, Knopf), Shop-Header/-Status, Heatmap, Beförderungs-Overlay (Figurname jetzt zentral über `piece.*`), Remis-Nachricht, „Alle Puzzles gelöst!", „Zum Menü"/„Neues Spiel" und die Spiel-Logs als Gruppe `log.*`. Deutsch bleibt bytegleich, Englisch deckt alle Stellen ab; `tests/puzzle/puzzleI18n.test.ts` und die erweiterte `tests/campaign/hiringBudget.test.ts` prüfen die Differenz je Sprache. Damit sind statische Schale, Status/Game-over, Toasts, Tutor, Tutorial, Kampagnen, Puzzle, Skins und Rest-UI gleichzeitig übersetzt.

**Eine Layout-Fix machte Axe-Befunde sichtbar (2026-11-18, #271+#272):** `#action-overflow-menu` wuchs ohne Obergrenze (bei 720 px Viewport 982 px, sechs von siebzehn Einträgen außerhalb des Viewports) und der Debug-Knopf lag auf der mobilen Action-Bar (#272: max-height + Scrollen, Knopf bei 84 px). Die begrenzte Höhe machte zwei Einträge erst erreichbar — und damit sichtbar, dass `#toggle-opening-book-btn` (Name „Eröffnungsbuch", sichtbar „Eröffnung") und `#toggle-analysis-btn` (Name „Engine-Analyse (A)", sichtbar „Analyse A") Accessible-Name-Mismatches hatten (#271: Namen am sichtbaren Text). Axe verlangt hier wortlich „Analyse A", Klammern helfen nicht. Der globale Tooltip lag als body-Direktkind außerhalb jeder Landmarke (`region`) und bekommt `aria-hidden`, da er ein visuelles Duplikat von `title`/`aria-label` ist. Auffahrt über sieben Zustände: 0 Befunde.

**Vitest-Volllauf war flaky, jetzt deterministisch (2026-11-18, #271):** „Errors 1" nach 3277 grünen Tests hatte zwei Ursachen: `HintGenerator`/`MoveAnalyzer` prüften nur `typeof navigator` — Node 26 legt einen globalen `navigator` ab, während `window` nach dem jsdom-Abriss fehlt, die Referenz warf dann in einem Timer; und `tests/tutorController.test.ts` mokte `../js/ui.js` teilweise ohne `showTutorSuggestions`, das der 300-ms-Debounce dynamisch importiert. Guard jetzt `typeof window` zuerst, Mock mit `importOriginal`. Vier Vollläufe: 0 Errors.

**Die dokumentierten Git-Haken liefen nie (#274, 2026-11-18):** `CONTRIBUTING.md` behauptete `pre-commit` (lint + test) und `commit-msg` (commitlint), aber husky v9 ohne `prepare`-Skript installierte nichts, `.husky/` hatte nur `pre-commit`, und commitlint war gar nicht als Paket abgelegt (`npx commitlint` griff auf Adhoc-Installationen). Neu: `prepare=husky`, `.husky/commit-msg`, `@commitlint/cli` + `config-conventional` als DevDependencies. Dabei zwei Config-Funde: `commitlint.config.js` war ein ESM-Duplikat, das mit installierter CLI still die aktive Config würde (Header-Limit 100 weg); `.huskyrc` ist tote Husky-v4. In `.cjs` bleibt `header-max-length: 100`, `subject-case` aus — die Historie wechselt bewusst zwischen Groß-/Kleinschreibung.

**Safe-Area-Insets wirkten nie (#284):** Die README wirbt mit "Safe-Area-Inset für Notched Devices", `css/layout.css`/`board.css`/`tutorial.css` verwenden `env(safe-area-inset-*)` an Aktionsleiste, Panels und Tutorial — aber das Viewport-Meta hatte **kein `viewport-fit=cover`**, sodass der Browser die Insets immer mit 0 rechnete. Behoben; neu `tests/platform/safe-area.test.ts` sperrt die Kombination (Meta + `env()`-Verwendung + Manifest/Theme-Farbe) und faellt ohne `viewport-fit=cover` rot (gegenproebelt).

**Kampagnen-Smoke über alle Kapitel (2026-11-19):** M2.1 verlangte je Kapitel „einzigartige FEN, Persönlichkeit, 2★/3★-Ziele, E2E-Smoke" — die E2E-Seite blieb bei zwei Kapiteln stehen. Neu `e2e/campaign-smoke.spec.ts` (32 Fälle): eine Struktur-Invariante (jedes Kapitel trägt FEN, `opponentPersonality` und 2★/3★; IDs eindeutig) plus je Kapitel ein Lauf über `App.startCampaignLevel(id)`, der prüft, dass `currentLevelId` sitzt, `campaignMode` aktiv ist, die FEN Figuren erzeugt und die Persönlichkeit in `game.aiPersonality` ankommt. Die IDs kommen aus `CAMPAIGN_LEVELS`, nicht aus einer Handliste. Gegenproben: leere FEN in `fairy_sacrifice` → rot; Übernahme in `CampaignMode` ausgeschaltet → 22/32 rot (die 10 grünen sind die `'balanced'`-Kapitel, deren Wert mit dem Default zusammenfällt). Alle 25 Kapitel haben FEN, Persönlichkeit und 2★/3★ — die behauptete M2.1-Akzeptanz ist jetzt geprüft.

**Offline war behauptet, nie gefahren (2026-11-19):** Die README wirbt mit "offline spielbar". `tests/serviceWorker.test.ts` prüft den Worker gegen einen Mock-Scope, `tests/serviceWorkerRegistration.test.ts` die Guard-Logik — aber kein Spec hatte je einen Browser offline geschaltet. Neu `e2e/offline-pwa.spec.ts`: registriert den Worker per `page.evaluate` (der `webdriver`-Guard springt in CI sonst ab, deshalb `?disable-sw` + manuelle Registrierung), verlangt `serviceWorker.ready`, >0 Cache-Einträge und das Eröffnungsbuch im Precache, schaltet dann `Network.emulateNetworkConditions {offline:true}` um, lädt neu und spielt e2–e4 samt KI-Antwort. Bei Entfernung von `./opening-book.json` aus `SHELL_PRECACHE` fällt der Spec rot (gegenproebelt).Live: 31 Cache-Einträge, `app-ready` offline, 2 Züge, 0 Konsolenfehler. Damit ist "offline spielbar" erstmals ein gemessener Lauf.

**Ein `</button>` fehlte in `index.html` (2026-11-19):** `#fullscreen-btn` wurde nie geschlossen — `</button>` stak in `#resign-btn` hinein, der Browser reparierte das still zu einem verschachtelten Button (`</button><button id="resign-btn" …>`). Belege: 81 `<button>` gegen 80 `</button>`, und der Prettier-HTML-Parser brach seitdem mit `Unexpected closing tag "div"` ab. Deshalb war `npm run format:check` nie ein Gate (die README behauptete "Linting, Formatting, Testing" als CI-Pipeline, während kein Format-Job existierte). Nach dem Fix: 81/81, `tsc`/`eslint`/`vitest` unverändert grün, E2E 127 passed. Der Snapshot-Test musste nachgezogen werden — der Browser hatte die fehlende Klammer schon immer automatisch geschlossen, das gerenderte DOM ist identisch.

**Touch-Zielgroessen waren ungetestet (2026-11-19, #283):** Die README wirbt mit "Touch-Targets >= 44x44px", `css/base.css` erzwingt das unter `@media (pointer: coarse)` — nie geprueft. Neu `e2e/touch-targets.spec.ts`: emuliert coarse-Pointer (iPhone-13-Felder ohne `defaultBrowserType`, sonst launch er WebKit; ohne `isMobile` meldet Chrome `pointer: fine` und die Regel gaebe nicht) und verlangt in Menue und Partie 0 Unterschreitungen. Brettfelder bewusst ausgenommen (keine Steuerelemente, Groesse folgt der Brettgeometrie).

**Touch-Drag war ungetestet (2026-11-19, #282):** Die README wirbt mit "Touch-Drag-Support", `BoardRenderer` implementiert touchstart/-move/-end — aber kein einziger Spec hat je eine Beruehrungsgeste ausgeloest. Neu `e2e/touch-drag.spec.ts` (CDP `Input.dispatchTouchEvent`, eine Geste pro CDP-Sitzung, sonst vergißt der Browser den Touch-Zustand): Drag e2–e4 setzt den Bauern, Drag auf ein illegales Feld und reines Tippen tun nichts. Volle Suite dadurch 121 → 124.

**Planung aktuell (2026-11-19):** `docs/ROADMAP.md` traegt die i18n-Runde, den Median-Messbetrieb in der CI (#278), den Hook-Stand (#274) und die README-Korrekturen; Kopf dort auf `main` `9f2fe1b`. Der naeschte Datenpunkt bleibt der Playtest.

**Die KI suchte ohne Rochaden-/EP-Regeln (2026-11-20):** `MoveGenerator` haelt `castling`/`ep` in Modul-Globalzustand; die Worker-Anfragen und die Tutor-/Analyse-Pfade setzten ihn nie. Folge: 9x9 suchte ohne en passant, 8x8 mit vollen Rochadenrechten, auch nachdem der Koenig gelaufen war — die KI verpasste EP taktisch und konnte eine illegale Rochade zurueckgeben (`executeMove` validiert nicht). Neu `js/ai/ruleState.ts` (`rulesFromPosition`), `rules`-Parameter in `getBestMoveDetailed`/`getTopMoves`/`runJsSearch`, Weiterleitung im Worker (`getBestMove`/`getTopMoves`/`search`/`analyze`) und in `aiController`/`HintGenerator`/`MoveAnalyzer`/`variantTree`/`GameStatusUI`. `tests/aiEngine.rules.test.ts` deckt EP (9x9), Rochadenrechte (8x8) und die Worker-Weiterleitung ab; die Gegenprobe (Regeln nicht installieren) ist rot. Die Mess-Harnesses reichen den Zustand mit (`f851466`): `engineMatch`, `matchRefs`/`engineNode` und `OpeningBookTrainer` leiten `lastMove` → `rulesFromPosition` weiter, `codeToPiece` in `pieceCodes.ts` ist die Inverse zu `pieceToCode`; die Track-A-Elo und das Vielfalt-Buch gelten jetzt dieselbe EP-Regel wie die App.

**Live-Sweep ohne Konsolenfehler (2026-11-20):** frischer `dist`-Build auf `http://localhost:3000`, Konsolen-Sammler per `Page.addScriptToEvaluateOnNewDocument` (log/warn/error/info + `pageerror`), dann Initial-Load plus Classic 9×9, Standard 8×8, Opening-Trainer, Puzzle, Cross, Daily-Puzzle, Kampagne (`peasant_revolt`) und Setup/Shop durchgespielt: 0 `error`/`pageerror` in jedem Modus, Zugaustausch mit der KI funktioniert. Der Playtest mit 3–5 Menschen (#225) bleibt der nächste Datenpunkt.

**Track-B-Neumessung nach dem TT-Fix (2026-11-20):** n=40, d5, sfDepth 8, SF 1400 → **11–8–21, Score 0,375, ≈ −89 Elo [−215..17]**. Gate (≥ 0,30) erfüllt, aber unter dem publizierten 0,575/+53 [−55..+171]; die Intervalle überlappen sich. Kontrolliertes A/B gegen den Stand vor dem TT-Fix (`27d54a0`) über `matchRefs` mit taktischen FENs: **NEW 2 – OLD 1 – 5 Remis von 8**, also keine erkennbare Stärkeänderung durch den Fix — die 0,375 ist Lauf-zu-Lauf-Varianz, nicht der Fix. Fallen weiter: die 40 Partien teilen sich eine nie geleerte TT (Modul-Global, `38455b8` hat nur die Hash-Korrektheit hergestellt, nicht das Leeren), darum sind sie nicht vollständig unabhängig und die Intervalle zu schmal. Erstes Teil des Mechanismus, aber keine Einzelmessung: n=40 kann eine 0,2-Differenz nicht auflösen. Behoben (2026-11-20, `601afa1`): `clearTranspositionTable()` am Partie-Start — Worker bei `moveNumber 0`, `engineMatch` im Prozess, `engineNode`/`search-server` sowie `matchRefs`/`stockfish-match` über `newGame` — die Partien sind jetzt unabhängig.

**README-Beanpruchungen gegen den Code (2026-11-20):** jede Engine-Abschnitt-Aussage des README ist gegen den Code gegangen. Echt: `ProbCut (depth≥5, β−150 cp)`, `Singular Extensions (depth≥6, margin=100 cp)`, `Null-Move R=1`, `LMR`-Log-Formel, `Aspiration 0.5×–2.0×` + `IIR`, `TT_SIZE=1<<20` depth-preferred, `MVV-LVA + SEE`, die Threat-Terme (hängende Figur, Pin-Break, X-Ray, Königssicherheit), `OpeningBook.merge`, Eröffnungsnamen und „ein dokumentiertes `any`". Drei Aussagen sind falsch und korrigiert: **„Adaptives Zeitmanagement … Uhrzeit"** — `js/ai/timeManagement.ts` kennt keinen Tageszeitfaktor (nur Komplexität, Phase, Restzeit, Inkrement, Persönlichkeit); im Projektstruktur-Block waren **`js/ai/search.ts`** und **`js/ai/aiEngine.ts`** als Kinder von `js/ai/` geführt, beide liegen direkt in `js/`; dazu Zahlen-Drift (3311/283 → **3314/284**, `format:check` 129 → **135 Dateien**, `main`-Referenz in README/STATUS/ROADMAP).

**Tipp-Farbe korrigiert (2026-11-20, `efcf1f1`):** `aiController.getHint` schickte `color = turn === 'white' ? 0 : 1`. Die Engine liest den Wert als `Player` und wertet `0` als Schwarz — ein Tipp fuer den weissen Spieler haette fuer Schwarz gesucht. Jetzt wird `this.game.turn` (`'white'`/`'black'`) durchgereicht. Der Test `posts the side-to-move as a color string, not 0/1` faellt mit 0/1 rot (Gegenprobe).

**E2E-Volllauf braucht `--workers=8` (2026-11-18):** mit den Default-32-Workern wird der Playwright-Prozess auf dieser Maschine mit SIGKILL beendet (Log bricht mitten in der Suite ab, `test-results/` bleibt halb stehen); mit acht Workern läuft dieselbe Suite in ~33 s komplett durch (**159 passed**, 2026-11-20).

### Gesundheit

| Gate             | Befehl                                                  | Ergebnis                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| ---------------- | ------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tests            | `npx vitest run`, Node 26.8.1, `3eaba47` + Rest-Sweep   | 290 Dateien, **3321/3321**, 0 Errors                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Tests (CI)       | PR-Runs #271/#272, `c6e72e5`/`12f6895`                  | grün, inklusive E2E                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| A11y             | axe-core über sieben Zustände der Live-Seite, `e644567` | **0 Befunde** (vorher sechs Regeln, davon zwei critical; 2026-11-18 erneut sauber)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| Typecheck + Lint | `15fb97a`                                               | grün (`tsc --noEmit --incremental false`, `eslint . --ext .ts --max-warnings=0`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| Build            | `15fb97a`                                               | grün                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| E2E              | lokal, `15fb97a`                                        | **127 passed** (33 s mit `--workers=8`), darin die neue `e2e/offline-pwa.spec.ts` (SW-Precache + Offline-Partie mit KI-Antwort). `e2e/visual.spec.ts` 5/5 ohne Baseline-Bewegung. `e2e/a11y.spec.ts` (7 Zustände, axe), `e2e/undo-redo.spec.ts` (Undo→Redo), `e2e/info-panel.spec.ts`, `e2e/statistics-overlay.spec.ts` und `e2e/tutor-mode.spec.ts` sind mittendrin — der e2e-test-Job ist in der Branch-Protection required. Lighthouse-Abfrage läuft seit dem Budget-Fix echt: Performance 0,68 < 0,90 → rot; Job bleibt `continue-on-error`, siehe Eintrag unten |
| Security         | CodeQL, Run 44125184376 (`a4cb270`)                     | grün                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| CI               | GitHub Actions                                          | `main` `15fb97a` grün (#284, inkl. Pages-Deploy). Seit `6a4714a` prüft der CI Gate auch `e2e-test` — vorher meldete er grün, während E2E rot war.                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Git              | `main` `15fb97a` (2026-11-19)                           | Tag `v2.1.0`. Brett-Quadrat, Kreuz-Korridore, KI-Aufstellung (weiß wie schwarz), Statuspille, A11y-Grid und quadratische Zellen (`692680d`/`a4cb270`) sind auf `main`. Der Axe-Gate liegt auf `6a4714a`, der 3D-Lazy-Fix auf `8606db0`, die Reaktivierung der überdeckten Axe-Regeln auf `0e3b27a`, die KI-Persönlichkeits-Fixes auf `f514323`, die Schwierigkeits-Fixes auf `4ef6014`.                                                                                                                                                                              |

**Abhängigkeiten 2026-11-16:** jsdom 30.1.3 → 31.0.1 (#238), vite 8.3.6 → 8.3.8 und prettier 3.9.10 → 3.10.1 (#239) sind gemergt. jsdom 31 serialisiert `#abc` als `rgb(170, 187, 204)` und `translateY(0)` als `translateY(0px)`; drei Assertions prüften auf die Serialisierung statt auf die Wirkung und blockierten den Bump — Fix #240. #239 lag vor `8c1664a` (Header-Fix) und hatte deshalb falsche visuelle Baselines plus zehn Click-Timeouts in der CI; nach dem Rebase auf `main` war die E2E-Suite lokal grün (106 passed, 1 skipped, 3,4 min). `main` `a4eaad4` ist grün inklusive E2E und Pages-Deploy.

**Lighthouse-Gate lief nie (2026-11-16):** `.github/lighthouse-ci.json` ist eine LHCI-Config (`ci.assert.assertions`), wurde aber als `budgetPath` an `treosh/lighthouse-ci-action` übergeben — `budgetPath` erwartet eine `budgets.json`. `lhci assert` crashte seit dem ersten Lauf mit `Budget file is not defined as an array of budgets`, die Assertions liefen nie, und `continue-on-error: true` (auf Job und Step) zeichnete den Job grün. Die eigentlichen Zahlen standen nur im Artifact. Mit `configPath` statt `budgetPath` läuft die Abfrage jetzt — gegen den Lauf vom 16.11.2026 (Artifact `lhr-1794848942658`, gebautes `dist/`) und den PR-Lauf danach: **Performance 0,68 bzw. 0,75** (Budget ≥ 0,90, error — die Schwankung zwischen den Läufen ist die Runner-CPU, nicht die App), Accessibility 1,00 (≥ 0,95), Best-Practices 0,96 (≥ 0,90), SEO 1,00 (≥ 0,90); FCP 3,8 s (≤ 1,8 s), LCP 5,1 s bzw. 4,7 s (≤ 2,5 s), TTI 5,4 s bzw. 5,0 s (≤ 3,5 s), Byte-Gewicht 576 KiB (≤ 500 kB), CLS 0,008. Der Job bleibt `continue-on-error`, weil Performance ein bekannter, offener Hebel ist: 3D ist bereits lazy geladen, aber ungenutztes JS (175 KiB) und ungenutztes CSS (65 KiB, davon liegen 34 KiB seit #252 in `css/views.css` und sind damit nicht mehr render-blockend) liegen im initialen Bundle, und das render-blockende Google-Fonts-Stylesheet kostet 0,8 s. Die Abfrage ist jetzt ein Maßstab statt eine Dekoration.

**PWA-Precache war leer (2026-11-16):** `public/service-worker.js` präcachete `['/', '/index.html', '/style.css']`. `style.css` wird nicht mehr ausgeliefert — Vite bündelt das CSS in `assets/main-*.css` — also scheiterte `cache.addAll` von Anfang an, und `.catch(() => {})` verschlang den Fehler. Im Browser gemessen: Cache `schach9x9-v8` mit **0 Einträgen**, ein frischer Install hatte also keinen Offline-Shell. Die Pfade außerdem absolut und deshalb auf GitHub Pages (`/schach9x9/`) falsch. Neu: `SHELL_PRECACHE` mit relativen Pfaden, `BUILD_PRECACHE` wird von einem kleinen Vite-Plugin aus `dist/` gefüllt (gehashte Assets; alles über 256 KiB bleibt außen vor, damit der 595-KiB-3D-Chunk nicht beim Install mitgeladen wird), Cache `schach9x9-v9`, und jede URL wird einzeln `cache.add`ed, damit ein einzelner Fehlschlag den Rest nicht kippt. Verifiziert: nach `register()` stehen 32 Einträge im Cache, und mit `Network.emulateNetworkConditions {offline:true}` lädt die Seite und erreicht `app-ready` — vorher war der Cache leer. `tests/serviceWorker.test.ts` prüft das Install-Verhalten, inklusive toleriertem Fehlschlag. Damit ist „PWA/Offline-fähig" erstmals echt wahr.

**3D-Visual-Test war tot (2026-11-16):** `e2e/visual.spec.ts` trug `test.skip(true, 'Skipping 3D visual test due to headless WebGL inconsistencies')` — danach 25 unerreichbare Zeilen, dazu ein verwaister Webkit-Baseline. Im Headless-Chromium läuft WebGL2 einwandfrei: der 3D-Container bekommt `active`, ein Canvas, `window.app.battleChess3D` existiert, und die Screenshot der Szene ist 277.791 Bytes (eine leere Fläche wäre im unteren Kilobyte-Bereich). Die eigentliche Ursache des alten Skip ist die bekannte Actionability-Falle an der Aktionsleiste, die `domClick` löst. Der Test läuft jetzt mit Baseline und ist dreimal stabil (5 passed, ~12,5 s). Damit ist die größte gelieferte Funktion — der 595-KiB-3D-Chunk — erstmals visuell gedeckt. Nebeneinander entfernt: neun verwaiste Baselines (`main-board-initial-*`, `menu-overlay-*`, `shop-panel-15-points-*`; kein `toHaveScreenshot` referenziert sie).

**Icons waren JPEG mit PNG-Endung (2026-11-16):** `public/icon-192.png` und `public/icon-512.png` waren **byte-identisch**, 321.204 Bytes, und in Wahrheit ein **1024×1024-JPEG** mit `.png`-Endung. `index.html` und `manifest.json` (root und `public/`) referenzierten zusätzlich `/schach9x9/icon-*.png` — auf GitHub Pages korrekt, in CI und lokal 404, im Lighthouse-Report der einzige Fehler. Beides behoben: die Icons sind jetzt echte PNGs in der deklarierten Größe (192×192 → 2.600 Bytes, 512×512 → 8.027 Bytes; das Bild hat nur 29 Farben, Quantisierung auf 64 Farben ist maximal 14/255 Abweichung), und die Pfade sind relativ — `../icon-192.png` im Manifest, weil das Manifest in `dist/assets/` liegt und `icon-192.png` dort nach `/assets/icon-192.png` (404) gelandet wäre. `../` landet in beiden Lagen richtig: `/icon-192.png` an Root, `/schach9x9/icon-192.png` auf Pages. Lighthouse gegen `dist/`: **0 Fehler**. `curl` gegen `dist/`: `/icon-192.png` → 200 `image/png` 2.600 B. Depotgröße der vier Icon-Dateien: 1.284.816 → 21.254 Bytes.

**Lokales Mess-Setup und die Skin-Frage (2026-11-16):** Der Performance-Score ist auf dieser Maschine bimodal — fünf Läufe auf einem identischen Build streuen zwischen 0,82 und 0,98, die LCP zwischen 1,95 s und 4,71 s, während der FCP konstant 1,95 s bleibt. Ein Einzellauf ist damit keine Aussage, und das galt auch für den CI-Budget-Wert. `tools/lighthouse-local.mjs` misst N Läufe und gibt Median plus Streuung aus (`node tools/lighthouse-local.mjs http://localhost:5050/ 5`). Damit nachgerechnet: alle acht Figuren-Skins liegen im Initial-Bundle (75,4 KiB), aktiv ist genau eine. Lazy-Skins (nur `classic` statisch, die anderen per Dynamic Import) senken die Übertragung deterministisch 566 → 504 KiB (−62 KiB), aber Median von Performance, LCP, TTI und Bootup-Zeit bleibt identisch (0,97 / 1,95 s / 3,3–3,5 s / 0,04 s). Die Skins sind also **nicht** umgebaut: Der Hebel ist die Übertragung, nicht die Zeit — und für 62 KiB wäre die Async-Umstellung von `setPieceSkin` plus drei Testdateien nicht gerechtfertigt.

**Bundle-Aufgliederung nach den i18n-Runden (2026-11-18):** Mit `npx vite build --logLevel info` und einem gemessenen Ladelauf (Playwright, `content-length` über Slow-4G-Emulation, 400 kbit/s): Startseite lädt 582 KiB unkomprimiert in 12 Dateien, `app-ready` nach 2,1 s — Top-Posten `App` 126 KiB, `OverlayManager` 121 KiB (darin die acht Skins, 75 KiB, über `BoardRenderer`), `main` 116 KiB (darin `js/i18n.ts` mit 73 KiB Quelltext für 501 Schlüssel in zwei Sprachen), `main.css` 62 KiB, `ui` 46 KiB, `views.css` 26 KiB (lazy), `outfit-latin.woff2` 32 KiB. `tools/lighthouse-local.mjs` (3 Läufe, Median): Performance 0,82 (min 0,82, max 1,00), FCP 1,50 s, LCP 4,76 s (min 1,50 s — die bekannte Bimodalität), TTI 4,76 s, Bootup 0,07 s, Byte-Gewicht 650 KiB. Unter 4×-CPU-Throttling (ohne Netzwerkdrossel) ist `app-ready` nach 4,3 s, aber es gibt nur **einen** Long Task (146 ms) — die Zeit steckt in der Übertragung, nicht in der JS-Ausführung. Konsequenz: Jede weitere JS-Sparnis wirkt auf die Bytes, nicht auf Bootup; der einzige verbleibende Bytes-Hebel mit relevanter Größe sind die acht Skins (62 KiB), der aber laut dem Eintrag oben ohne Zeitgewinn bleibt.

**View-CSS aus dem render-blockenden Bundle (2026-11-16, #252):** Die Stylesheets für Shop, Analyse, Promotion und Debug-Konsole lagen im Haupt-Stylesheet und damit auf dem ersten Paint — 34 von 88,5 KiB, für eine Startseite, die keine der vier Ansichten zeigt. Jetzt liegen sie in `css/views.css`, das `js/main.ts` per Dynamic Import nachlädt (Module-Skripte sind deferred, die Anfrage läuft parallel zum ersten Paint, nicht danach). Gemessen, Median aus 5 Läufen, FCP deterministisch: render-blockierend 88,5 → 54,6 KiB, Übertragung 566 → 547 KiB, **FCP 1,95 → 1,69 s**, LCP 1,95 → 1,69 s, Performance 0,97 → 0,98. Die Startseite blieb pixelgleich (`e2e/visual.spec.ts` 5/5, keine Baseline bewegt), und alle vier Ansichten sind im Live-System gegengeprüft, ob ihr Stylesheet greift (Shop `position:fixed` + 4×72px-Grid, Analyse `#evaluation-bar-wrapper` 44px, Promotion 4×112px-Grid, Debug `fixed`/`9000`/`400px`). Der PWA-Precache nimmt den neuen Chunk automatisch mit.

**Schrift selbst gehostet (2026-11-17, #253):** Outfit kam von `fonts.googleapis.com` — ein render-blockierendes Stylesheet plus eine `gstatic`-Anfrage, und außerhalb der PWA: offline fiel die Schrift auf Systemfonts zurück, obwohl der Rest der App aus dem Cache kam. Jetzt liegt `public/fonts/outfit-latin.woff2` (32,3 KiB, Variable Font) im Repo, `@font-face` mit `font-weight: 100 900` in `css/base.css`, `index.html` preloadet die Datei. Damit ist die App **komplett ohne Third-Party-Requests**. Gemessen (Median, FCP deterministisch, min = max): **FCP 1,69 → 1,35 s**, Bootup 0,04 → 0,01 s, Übertragung 547 → 548 KiB, LCP 1,69 → 1,35 s. Die CSP hat die Google-Domains abgegeben (`style-src`/`font-src` nur noch `'self'`). Offline Ende-zu-Ende gegengeprüft (Chrome ohne `navigator.webdriver`, sonst springt der Guard ab): `Network.emulateNetworkConditions {offline:true}` + Reload → `app-ready`, `document.fonts` meldet `Outfit loaded`, 0 Konsolenfehler. Der Precache-Generator in `vite.config.ts` las vorher nur `dist/` und `dist/assets/` flach und hätte `dist/fonts/` ausgespart; er geht jetzt rekursiv (33 Einträge statt 31). `e2e/visual.spec.ts` 5/5 ohne Baseline-Bewegung.

**Das Brett war kein Gitter (2026-11-17, `692680d`):** `#board` trug `role="grid"`, die 81 Zellen `role="gridcell"` — aber als **direkte** Kinder des Grids, ohne `role="row"` dazwischen. Axe meldete `aria-required-children` auf `#board` und 81× `aria-required-parent` auf den Zellen (beide **critical**): ein Screenreader bekommt 81 gridcells, die zu keiner Reihe gehören. Neu: `BoardRenderer.initBoardUI` legt pro Reihe einen `.board-row`-Wrapper mit `role="row"` und `display:contents` an — das CSS-Grid des Bretts bleibt unverändert, die Zellen behalten dieselben Achsen, und `:nth-child`-Selektoren, die über das ganze Brett zählten, mußten zu `data-c`/`data-r` wechseln. Die selbe Auffahrt über sieben Zustände (Menü, Partie, Overflow-Menü, Analyse, Einstellungen, Mehr-Modi, Menü-Overlay) fand noch: `#main-menu` war inaktiv `opacity:0`, aber noch im Accessibility-Tree → `landmark-no-duplicate-main` (jetzt `visibility:hidden`, und das Menü-Inhaltsgebiet ist eine `region` statt `main`); die H1 war `display:none` → `page-has-heading-one` (jetzt `.sr-only` innerhalb der `main`-Region); die Panel-Überschriften hopsten h1→h3 → jetzt h2/h3. Ergebnis: **0 Verstöße**, vorher sechs Regeln, davon zwei critical. `tests/ui/BoardRenderer.test.ts` sperrt die Hierarchie und die Grid-Tracks; `e2e/a11y.spec.ts` wiederholt die Auffahrt als blocking Check in CI (sieben Zustände, WCAG 2.0/2.1 A/AA + best-practice). Der Spec ist beißend: ohne die Row-Wrapper schlägt er in vier von sieben Zuständen fehl. Dabei fand sich ein Rest aus der Zeit vor dem Fix: `e2e/accessibility.spec.ts` deaktivierte in vier Scans genau die Regeln, die behoben worden waren (`landmark-unique`, `page-has-heading-one`, `landmark-no-duplicate-main`, `scrollable-region-focusable`) — die Liste war nur noch eine Rückfall-Falle. Sie ist weg, der Spec läuft mit allen Regeln und ist grün (4/4); mit einer `.hidden`-H1 anstelle von `.sr-only` schlägt er in drei von vier Scans fehl.

**Zellen waren auf kleinen Viewports 24×26 (2026-11-17, `692680d`):** `grid-template-rows: repeat(9, 1fr)` ist `minmax(auto, 1fr)`, und der Min-Inhalt der Figuren-SVGs (`.piece-svg { height: 90% }`) hob die Reihen mit Figuren an — bei 780×380 maßen die Zellen 24,2×25,8, während sie bei 1440×900 quadratisch waren (73×73). `minmax(0, 1fr)` in `BoardRenderer` und `css/board.css`: 24×24 bzw. 73×73, die 4px-Korridorrahmen sitzen noch an derselben Stelle. Visuell unverändert — `e2e/visual.spec.ts` 5/5, keine Baseline bewegt. Derselbe Befund galt für 8×8.

**Die KI-Persönlichkeit war nicht wählbar und ging verloren (2026-11-17, `f514323`):** zwei Defekte an derselben Stelle. Erstens war `trapper` („Der Fallensteller“) in `AI_PERSONALITIES` definiert und im README als fünfte Persönlichkeit beworben, aber im `<select>` fehlte die Option — toter Config. Zweitens schrieb der Change-Listener `if (this.game) this.game.aiPersonality = value`, aber das Select liegt im Hauptmenü, wo `game` `null` ist: die Wahl ging **immer** verloren, jedes Spiel startete mit `balanced`. Jetzt das gleiche Muster wie beim KI-Mentor (Init aus `localStorage`, Change speichern + anwenden, `GameController.initGame` liest den Wert nur wenn gesetzt — die Kampagne überschreibt mit ihrer Level-Vorgabe). Live verifiziert: fünf Optionen, `chess_ai_personality` persistiert, nach Reload steht der Select auf „trapper“ und `game.aiPersonality` ist `trapper`. `tests/personalities.invariant.test.ts` vergleicht die Config mit den Optionen des ausgelieferten `index.html`. Nebenbei zwei falsche Fakten im README korrigiert (Null-Move `R=2` → `R=1` laut `knobs.nullMoveR ?? 1`, Testzahl 2819 → 3298) und die „0 `any`“-Behauptungen ehrlich formuliert.

**Die Uhren standen dauerhaft auf 5:00 (2026-11-17, `78d0eff`):** `clockEnabled` wurde im Game-Konstruktor auf `false` gesetzt und in Produktivcode nie mehr gesetzt, und es gab keinen Schalter — live gemessen: Partie starten, 13 s warten, `whiteTime` 300 und Anzeige 5:00. Die Sichtbarkeitslogik suchte zudem nach `#chess-clock`, einer ID, die im Markup nicht existiert (die Uhr wurde später in `.header-clocks` + `#clock-white`/`#clock-black` aufgeteilt). Jetzt gibt es eine „Uhr"-Gruppe im Menü (Schalter + Zeitsteuerung, Code und Testfixtures lagen bereits vor), die Wahl wird gespeichert und von `initGame` übernommen; die Uhren blenden aus, solange die Uhr aus ist. Live: Uhr an + rapid10 → 600/600, läuft (9:57 → 9:51), Reload hält die Wahl.

**Die Schwierigkeit im Menü war wirkungslos (2026-11-17, `4ef6014`):** derselbe Fehler wie bei der KI-Persönlichkeit, aber mit großer Wirkung. `#difficulty-select` schrieb `if (this.game) this.game.difficulty = value`, im Menü ist `game` `null`, und es gab keinen Speicherpunkt. Live gemessen: „Experte" wählen → `game.difficulty` nach dem Start `beginner`, und nach einem Reload stand der Select wieder auf `beginner`. Die Schwierigkeit ist der stärkste Hebel auf die KI-Stärke (`AI_DIFFICULTY_TIMEOUT_MS`: 2 s bis 8 s Suchzeit) — kein Menü-Besucher ist je angekommen. Jetzt dasselbe Drei-Punkte-Muster (Init liest `chess_ai_difficulty`, Change speichert, `initGame` setzt den Wert nur wenn gespeichert); Live verifiziert mit `expert` und Reload.

**3D wurde doch nicht lazy geladen (2026-11-17, `8606db0`):** `App.init3D()` trägt den Kommentar „Lazy-load battleChess3D only when 3D mode is first enabled", aber `App.init()` rief sie selbst auf — jeder Partiestart lädt also den 595-KiB-`battleChess3D`-Chunk per Dynamic Import und baut eine komplette Three.js-Szene, auch wenn der Spieler 3D nie anklickt. Gemessen über `performance.getEntriesByType('resource')`: **511 KiB nach dem Laden → 1234 KiB nach dem Partiestart** (+723 KiB, davon 582 KiB das 3D-Modul); nach dem Weglassen des Aufrufs **652 KiB**. Der Toggle in `DOMHandler` erzeugt die Engine ohnehin beim ersten Klick. Dabei fand sich: offline ist der Chunk bewusst nicht im Precache (alles über 256 KiB bleibt draußen), der Import schlug also fehl und erschien als **ungehandelte Rejection** `Failed to fetch dynamically imported module` plus einem 408-Ressourcenfehler — die Offline-Runde war damit nie fehlerfrei. Und `try { this.init3D(); } catch {…}` ohne `await` fängt grundsätzlich nichts. Jetzt: 0 Konsolenfehler offline (Reload → `app-ready` → Partie → Zug → KI-Antwort), und der Toggle meldet einen Fehlschlag als Toast. `e2e/3d_toggle.spec.ts` sperrt beide Richtungen; ohne das Fix schlägt er fehl.

**Englische UI-Schale, Pilot (2026-11-17, `feat/i18n-shell`, rebasiert auf `a4cb270`):** Vorher gab es keine i18n-Infrastruktur — keine Lokalisierungsdateien, kein `t()`, keine Sprachauswahl. Neu `js/i18n.ts` mit `de`/`en`-Wörterbuch (131 Schlüssel), `t()` (mit `{param}`-Interpolation), `applyI18n()`, `setLocale()`, `initI18n()`, Persistenz über `chess_locale` und `<html lang>`. 152 `data-i18n`-Marker in `index.html` (131 Schlüssel, davon Text plus `aria-label`/`title`/`placeholder`); verifiziert, dass das Strippen der Marker das Original **byte-identisch** reproduziert, und dass jedes markierte Element im Deutschen exakt seinem Wörterbuch-Eintrag entspricht (dabei drei Fehler aufgedeckt und behoben: die Standard-8×8-Kartenbeschreibung hatte `data-i18n="classic"` erhalten und wurde im Deutschen zu „Klassisch" statt „Klassisches Schach mit Rochade und En passant…" — eigener Schlüssel `modes.classicChessDesc`; die Zeitsteuerung „Klassisch 30" trug ebenfalls `classic" und wurde zu „Klassisch" — eigener Schlüssel `timeControl.classical30`; und `Eröffnung: <span id="opening-name">`verlor sein Leerzeichen, weil der Marker am Container saß — jetzt am eigenen Span).`applyI18n`schreibt auch für`de`, sonst bliebe die Rückschaltung am überschriebenen Englischen hängen; bei gemischtem Inhalt (`<button><span>⚙️</span> Einstellungen</button>`) wird gezielt der Textknoten ersetzt, damit Icons nicht verloren gehen. Live: Deutsch unverändert, Englisch übersetzt Menüs, Karten und Einstellungen, Reload hält die Wahl. **Grenze:** dynamische Texte (Toasts, Tutor, KI-Ausgaben, Kampagnen- und Puzzleinhalte) sind noch deutsch. `e2e/i18n.spec.ts`deckt Umschaltung, Reload und Rückschaltung ab — bewusst ohne`addInitScript`, das `chess_locale` löscht: das liefe auf jeder Navigation und hätte den Reload-Test genau dann gescheitert, wenn die Persistenz funktioniert.

**Der Rebase auf `main` revertierte drei Fixes (2026-11-17):** `feat/i18n-shell` war aus `a0ceff8` gebrancht und trug die main-Fixes aus `f514323` (KI-Persönlichkeit), `4ef6014` (Schwierigkeit) und `78d0eff` (Spieluhr) nicht — der i18n-Commit löschte die drei Speicher-Blöcke in `DOMHandler.ts` und den `init3D()`-Fehlerzweig, also **wider Willen** main-Code. Ein naives „theirs" beim Rebase hätte das in `main` übernommen: Schwierigkeit und Uhr wären wieder im Menü wirkungslos gewesen, die Persönlichkeitswahl wieder verloren. Da keine Unit-Tests an diesen drei Blöcken hängen (nur `gameController.initGame` liest die Schlüssel), wäre das in der CI grün durchgefallen. Aufgelöst mit HEAD als Basis plus den i18n-Änderungen (Import, Sprachschalter, Wörterbuch, Marker). Lehre: vor einem Rebase prüfen, ob der Branch Commits aus `main` löscht — `git diff <main> <branch> -- <datei>` zeigt es als Löschung, und die Stellen gehören nicht weg.

**Redo war nur per Tastatur erreichbar (2026-11-17, `feat/i18n-shell`):** `redoStack`, `moveController.redoMove()` und der Kürzel-Eintrag (`R`, Strg+Y) existierten, aber **weder ein Button im Markup noch ein Klick-Listener** — `updateUndoRedoButtons()` behandelte beide Seiten symmetrisch und lief damit für Redo in einen toten Zweig. Ein Sweep aller `getElementById`/`querySelector('#…')`-Referenzen gegen das Markup zeigte das: 253 Referenzen, 218 Markup-IDs, und nach Abzug der in Tests als Mock angelegten IDs drei echte Phantome — `redo-btn` (nie im Markup, siehe `git log -S 'id="redo-btn"'`), `analysis-score-value` (Feld `panelScore` in `AnalysisUI`, nie im Markup, unbenutzt) und die sechs `pgn-*`-Elemente in `PGNImportReplay.ts`, das von niemandem importiert wird (572 Zeilen toter Code). Neu: `#redo-btn` in der Aktionsleiste neben `#undo-btn`, Listener in `DOMHandler`, `analysis.redo`/`analysis.redoTitle` im Wörterbuch, und `updateUndoRedoButtons` ersetzt jetzt den Label-Knoten statt `textContent` auf dem Button (sonst würde das `data-i18n`-Attribut samt Icon zerstört). `tests/ui/DOMHandler_wiring.test.ts` prüft Listener und Markup-Position, `e2e/undo-redo.spec.ts` fährt die echte Runde e2–e4 → Rückgängig → Wiederholen.

**Tutor-Fade-Timer brach den vitest-Lauf ab (2026-11-17):** `clearBetterMoveHighlights()` lief aus einem `window.setTimeout` (400 ms nach dem Ausblenden des Tutor-Panels) und nutzte `document`, ohne zu prüfen, dass es noch existiert. Fiel der Timer auf den Moment nach dem jsdom-Abriss, war der Lauf **trotz 3307 grüner Tests rot** — `Errors 1 error` mit `ReferenceError: document is not defined`, der vitest dem gerade laufenden Test-Datei anlastet (hier `tests/gameFlow.integration.test.ts`). Deshalb war der Fehler flaky: in vier Läufen trat er zweimal auf, und niemand hätte ihn einem Test zu können. Guard `typeof document === 'undefined'` in `clearBetterMoveHighlights` (gleiches Muster wie `TooltipManager.ts`), danach drei Läufe mit 0 Errors. Regel: `Errors`-Zeile immer lesen, und ein Timer in Produktivcode, den ein Test startet, muss entweder im `afterEach` gestoppt werden oder sich selbst ohne DOM aufhalten können.

**Toter Code entfernt (2026-11-17):** Der Phantom-ID-Sweep hatte `js/PGNImportReplay.ts` angesagt (572 Zeilen, 16 KB, sechs `#pgn-*`-Elemente ohne Markup). Es wird von **niemandem importiert**, hat keine Tests, keinen CLI-Einstieg und keinen Eintrag als Feature in Doku oder README — die erwähnte „PGN-Import/Replay"-Fähigkeit ist der Öffnungsbuch-Import in `js/ai/OpeningBook.ts`, nicht dieses Modul. Entfernt, zusammen mit `js/campaign/levels.ts` (ein Re-Export von `CAMPAIGN_LEVELS`, den die Importer direkt aus `campaignData.ts` ziehen). Übrig bleiben drei nicht-importierte Dateien, die bewusst so stehen: `js/main.ts` (Einstiegspunkt), `js/types/index.ts` (Barrel) und `js/types/gifenc.d.ts` sowie `js/global.d.ts` (Typdeklarationen). `js/utils/BookGenerator.ts` ist ebenfalls nicht importiert, aber ein CLI-Werkzeug (`process.argv`, `Usage: node js/utils/BookGenerator.js …`) und damit kein toter Code. Nach dem Entfernen: `tsc`, `eslint`, `build`, `vitest` unverändert grün (3307/3307).

**Info-Panel war ohne Einstieg (2026-11-17, `feat/i18n-shell`):** Die andere Richtung des ID-Sweeps — Markup-IDs ohne JS-Referenz — fand einen Button `#info-toggle-btn`, ein Panel `#info-overlay` mit Tabs und Inhalte (`#move-history`, `#log-panel`), die **per JS befüllt** werden, aber weder Einstieg, noch Schließen (`#info-close-btn`), noch Tab-Wechsel hatten: der Button war wirkungslos, das Panel unsichtbar. Jetzt verdrahtet (`DOMHandler`): Toggle-Button öffnet/verbirgt und markiert sich `active`, der Panel-Kopf schließt, `.info-tabs .tab-btn[data-tab]` wechselt die Pane wie die Hauptmenü-Tabs. `e2e/info-panel.spec.ts` fährt Öffnen → Historie mit Zug-Eintrag → Tab „Log" → Schließen. Gleichzeitig der tote `#confirmation-overlay`-Block entfernt (kein JS, keine Delegation, keine CSS-Referenz; Modale kommen über `OverlayManager.showModal`) samt seines `setup.confirm`-Schlüssels.

**Statistik-Overlay war unvollständig (2026-11-17, `feat/i18n-shell`):** `updateStatistics()` lief auf jedem Zug, `showStatisticsOverlay()` war exportiert — aber es gab **keinen Einstieg**, `#stats-close-btn` hatte keinen Listener, und zwei der vom Code erwarteten Karten fehlten im Markup: `#stat-moves` und `#stat-captures` (Phantom-IDs, die der ID-Sweep nur wegen `querySelectorAll<…>()`-Generics übersehen hatte). Dadurch zeigte das Overlay nur 4 von 6 Werten und war ohne Tastaturweg unsichtbar. Neu: `#stats-btn` im Aktionsmenü neben `#info-toggle-btn` (ohne Shortcut-Vorgabe — `S` ist bereits „Speichern"), Listener für Öffnen/Schließen, die zwei Karten nachgerüstet, Labels und Knopfnamen übersetzt (`game.statistics*`, `statistics.*`). `tests/ui.test.ts` pinnte ausdrücklich `expect(…stat-moves).toBeNull(); // Old ID removed` — also den Fehler selbst; angepasst auf Existenz. `e2e/statistics-overlay.spec.ts` prüft Öffnen, alle sechs Karten und Schließen.

**Ein Phantom-Panel-Paar ist übrig (2026-11-17):** `GameStateManager` und `gameController` schalten bei PLAY `#move-history-panel` und `#captured-pieces-panel` sichtbar — beides gibt es im Markup nicht, die null-Guards schlucken es. Die Historie steckt stattdessen im jetzt verdrahteten `#info-overlay`. Produktentscheidung, kein stiller Fix: entweder eigene Panels im Markup oder diese beiden Zweige weg.

**KI-Gegner-Schalter wurde nie synchronisiert (2026-11-17, `chore/legacy-id-cleanup`):** `gameController` und `GameStateManager` setzten den Schalter nach dem Laden auf `game.isAI` — aber suchten dabei `#ai-toggle`, eine ID, die es **nie im Markup gab** (der Schalter heißt `#ai-opponent-toggle`). Die null-Guard schluckte es, der Schalter zeigte nach einem geladenen Partiestand den alten Wert — genau der Fehler, den #250 bei der Schwierigkeit behoben hat, nur dass hier der Test die falsche ID mockte und deshalb grün war. Beide Stellen auf `#ai-opponent-toggle` umgebogen, `tests/gameStateManager.test.ts` liefert den existierenden Schalter und prüft die Übernahme aus `isAI: false`; mit der alten ID schlägt der Test fehl.

**Legacy-Modus-Buttons entfernt (2026-11-17, `chore/legacy-id-cleanup`):** `#standard-8x8-btn`, `#upgrade-8x8-btn`, `#classic-mode-btn`, `#puzzle-start-btn` und `#restart-btn` wurden in `DOMHandler` per ID gesucht, aber nie im Markup erzeugt — der Start läuft über die Delegation `[data-init-mode]` (`offerClassicStart`/`offerStandard8x8Start`/`startMode`), die alle sieben Modi abdeckt. Die fünf Blöcke ( samt dem `confirm()`-Reload) sind weg, mit den acht Tests, die genau diese toten Pfade fixierten. Übrig bleibt `#campaign-start-btn`, der existiert, und `#puzzle-mode-btn` (`startPuzzleMode`) als ungeklärter Rest.

**Logging war im Produktiv-Default auf DEBUG (2026-11-17, `chore/legacy-id-cleanup`):** `js/logger.ts` startete ohne gespeicherten `logLevel` mit `LOG_LEVELS.DEBUG` und `enabled = true` — jeder User bekam pro KI-Worker mehrere `console.log`-Ausgaben (Live-Messung: mehrere DEBUG-Zeilen pro Zug). Der Kommentar „Kann für Production-Mode deaktiviert werden" wurde von nichts umgesetzt, und `tests/logger.test.ts` setzt das Level ohnehin selbst in `beforeEach`. Default jetzt `WARN`; die Debug-Konsole (Ctrl+D) schaltet bei Öffnen auf `DEBUG` und persistiert das in `localStorage`. Live verifiziert: Default 0 DEBUG-Logs, mit geöffneter Konsole zurück.

**`AnalysisUI.updateBar` war toter Doppelcode (2026-11-17, `chore/legacy-id-cleanup`):** Die Methode setzte `this.fill.style.height` auf `#eval-fill`, `#eval-text`, `#eval-marker` und `#evaluation-bar` — keines davon existiert im Markup (die Leiste heißt `#eval-bar` und ist **width**-basiert). Der Guard `if (!this.bar || !this.fill) return;` brach also immer ab; die acht Tests darüber erfanden die Elemente im Mock-DOM und waren grün. Live gemessen: `#eval-bar` width 100 % und `#eval-score` +300.00 nach `#continuous-analysis-btn` — der aktive Pfad ist `updatePanel`. `updateBar` samt den vier Feldern entfernt, die Tests auf `updatePanel` umgebogen (Clamp 0–100, `+`-Präfix, width-Prozente).

**Live-Konsolen-Sweep sauber (2026-11-17):** `STATUS.md` nannte als nächsten Schritt die Durchspielung von Setup/Shop, Kampagnen und Opening-Trainer. Menü, Partie inkl. KI-Antwort, Analyse-Panel, Info-Overlay, Statistik-Overlay, Setup (König platzieren, Figur kaufen 25→24 Punkte, setzen), Opening-Trainer und Puzzle-Menü liefen mit **0 Fehlern und 0 Warnungen**. Damit ist `#points-selection-overlay` auch live widerlegt: die Punkte-Auswahl läuft über `#generic-modal` mit drei Buttons ohne ID.

**Nativ-Dialoge durch die eigene Modal-/Toast-Ebene ersetzt (2026-11-17, `chore/legacy-id-cleanup`):** `confirm()`/`alert()` blockieren den Thread, sehen fremd aus und sind in E2E nur über `page.on('dialog')` erreichbar — die App hat dafür `showModal` (`#generic-modal`) und `showToast`. Umgestellt: Aufgeben und Remis-Angebot in `DOMHandler`, Aufstellung-Vorlage in `TutorUI`. Dadurch waren auch zwei Specs zu rewrite (`postgame-features` assertete `/Wirklich aufgeben/` aus dem OS-Dialog, `draw-offer-hotseat` akzeptierte Dialoge blind). `TutorUI.showTutorSuggestions` hatte außerdem einen ~260 Zeilen langen Block auf Funktionsebene, der `#tutor-panel`/`#tutor-suggestions` nutzte — beides nur in Test-Mocks existent, im Markup nie erzeugt; der Block war unerreichbar (das äußere `if` returned immer) und ist entfernt. `alert('Tutor nicht verfügbar!')` → `showToast`. Verifiziert live: Vorlagen-Overlay → Karte → Modal „Aufstellung … anwenden?" → Anwenden schließt Modal und Overlay.

**Dynamische i18n: Game-over-Durchlauf ist zweisprachig (2026-11-17, `chore/legacy-id-cleanup`):** Der i18n-Pilot hatte bewusst nur die statische Schale. Jetzt sind die sichtbarsten dynamischen Texte per `t()` gezogen: Statuspille (Setup-Zweige, Zug, Schach, Analyse, Game over), Sieger-Zeile in allen neun GAME_OVER-Stellen (`MoveValidator` ×3, `MoveExecutor` ×4, `TimeManager`, `gameController`), Aufgeben-/Remis-Modal und das Start-Modal („Klassisch 9×9"). 28 neue Schlüssel. Zwei Nebenbefunde: `setLocale` aktualisierte die bereits gesetzte Statuspille nicht — der Sprachschalter rendert sie jetzt sofort neu; und `tests/i18n.test.ts` verlangte Marker für jeden Schlüssel, sodass `t()`-Schlüssel als „tot" galten — der Audit liest jetzt auch `js/**/*.ts`. Live verifiziert: englisches Start-Modal („Classic 9×9 … Play now / Improve with 15 points / Back"), `Game over! Black has won!`, `White resigns! Black wins.`, und der Wechsel mitten im Spiel stellt die Pille sofort auf Deutsch.

**Tutor-Modus „Rate den Zug!" war unerreichbar (2026-11-17, `feat/tutor-mode-select`):** `MoveAnalyzer` wertet `game.tutorMode === 'guess_the_move'` aus (+10 Tutor-Punkte für den besten Zug, Toast „Richtig geraten!"), Tests setzen den Modus — aber das Einstellungs-Select `#tutor-mode-select` existierte **nicht im Markup**, nur noch in einem verwaisten Snapshot aus Oktober. Der Code-Pfad in `DOMHandler` lief dadurch ins Leere. Wieder eingebaut (Einstellungen → KI & Hilfe, daneben KI-Mentor), mit dem Drei-Punkte-Muster wie Mentor/Schwierigkeit: Init aus `chess_tutor_mode`, Change speichert **und** wendet an, `GameController.initGame` übernimmt den Wert (additiv, nur wenn gespeichert — sonst überschreibt er den Kampagne-Default). `e2e/tutor-mode.spec.ts` prüft Wahl → Übernahme beim Start → Reload → erneuter Start. Dadurch übrigens belegt: nach einem Reload startet die App **kein** Spiel automatisch (`app.game` ist dann null) — die Werte mussten immer über `initGame` gehen.

**Toasts sind zweisprachig (2026-11-17, `feat/i18n-toasts`):** 32 `showToast`-Aufrufe in neun Dateien liefen auf Deutsch, inklusive der häufigsten („Nicht genug Gold!", „Keine Züge zum Exportieren!", KI-Mentor-Stufen, Tutor-Antworten). 34 Schlüssel unter `toast.`, Parameter über `{name}`/`{square}`. Live verifiziert: „No moves to export!". `tests/i18n.dynamic.test.ts` prüft zusätzlich, dass die `toast.`-Schlüssel sich im Englischen tatsächlich unterscheiden — ein kopiertes Deutsch wäre sonst still geblieben.

**Replay war bis zum Betreten unbenutzbar (2026-11-17, `chore/dead-replay`):** Zwei Befunde. (1) `reconstructBoardAtMove` baut auf `game.savedGameState` auf; `AnalysisUI` setzte den Snapshot nie, also blieb das Brett bei der Navigation auf der Endstellung stehen und nur die Hervorhebung wechselte (in #261 repariert). (2) `game.replayMode` wurde von keiner lebendigen Stelle gesetzt, also schirmte er das Brett nicht ab — im Replay ließ sich auf dem Brett auswählen und ziehen. `enterReplayMode()` setzt ihn jetzt, `exitReplayMode()` löst ihn. Zugleich ist die parallele Replay-Maschinen tot: `GameStatusUI.enterReplayMode/exitReplayMode/updateReplayUI`, `GameStateManager.enterReplayMode/exitReplayMode`, `moveController.enterReplayMode/exitReplayMode/replayFirst/replayPrevious/replayNext/replayLast/updateReplayUI` und die `GP`-Wrapper hatten **keinen Aufrufer** — `AnalysisUI` ist der einzige Pfad. Zusammen mit ihren Tests entfernt (~150 Zeilen); `reconstructBoardAtMove`, `undoMoveForReplay` und `savedGameState` bleiben, sie sind über AnalysisUI und den GIF-Export lebendig.

Regressionsnotiz 2026-10-20: `bf89c14` („toter Settings-Store entfernt“) löschte `js/settings.ts`, ließ aber `tests/settings.test.ts` stehen → `TS2307` im Lint-Job, `Failed to resolve import` im Unit-Test-Job, CI-Gate zu. Fix `1a3947d` (Test entfernt). Lokal grün (255/3124, `tsc`, `eslint`, `build`), CI nach dem Fix grün inkl. E2E (84 passed) und Pages-Deploy. Lehre: ein gelöschtes Modul muss zusammen mit seinen Importern _und_ seinen Tests im selben Commit gehen.

Tutor-Warndialog 2026-10-20 (#220, `182c923`): Der Vorab-Dialog („Grober Fehler?") nannte denselben Grund einmal pro bedrohter Figur und behauptete danach „Kein konkretes taktisches Motiv erkannt". Fix: `uniqueReasons()` in `js/tutor/MoveAnalyzer.ts` entdoppelt `warnings`/`tacticalExplanations`/`strategicExplanations`; der „kein Motiv"-Satz greift nur noch, wenn wirklich nichts gefunden wurde; die Zusammenfassung fällt im Dialog weg. Gefunden nur durch Dogfooding der Live-Seite, kein Test deckte es ab.

Bestätigungslauf: `bench/sf_match_m13_n40.log`, gleiches Protokoll wie `bench/sf_match_m1_symfix_n40.log`. Dependabot #198 und #199 sind geschlossen (Vitest 5 kam über #212).

### Release-Linie

| Version | Inhalt | Stand |
|-------|---------|--------|-------|
| **v1.7.0** | Eval-Patch, Replay, Share-Link, 8×8-Regeln | released |
| **v1.8.0** | M0: LMR4 + NMP R=1, aufgeräumte Knobs, dokumentierte Baseline | released/getaggt |
| **v1.9.0** | M1.1 (inkrementeller Hash + Quiesce-Fix) | released. Kanonische Stärke ist der Symfix-Log (+52), nicht die alte „+230“-Notiz |
| **v2.0.0** | M2+M3: Kampagne Akt II + Fairy-Tactics + M3 Coach (Feenmuster, Figurennamen-Microcopy) + Daily Puzzle (deterministisch) | released/gemerged (PR #188, 2026-08-23) |
| **main nach v2.0.0** | A11y-Labels, Vitest 5 (#212), TypeScript 7 Side-by-Side (#214), M1.3 64-bit-Zobrist (#215), Tagespuzzle als Sitzungseinstieg (#217/#219), Neues Spiel startet denselben Modus (#218), Akt IV, Partieende über `handleGameEnd`, 3D-Brett folgt 8×8/9×9 und der Kreuz-Form | auf `main`, kein neuer Tag |
| **v2.1.0** | „Kreuz & Aufstellung": quadratisches Brett, Kreuz-Korridore, KI-Aufstellung (weiß + schwarz) ohne Bauern auf der Grundreihe, Statuspille mit Sieger, 8×8-Korridorrekatur; `Problem melden` já vorbefüllt | released/getaggt (2026-11-16, `7c68a72`) |
| **v2.2.0** | „Zweisprachig & regelkorrekt": Englische UI komplett (Restgruppen #294), KI sucht mit Rochaden-/EP-Regelzustand, TT-Root-Hash und TT-Reset pro Partie, Floating-Pieces reaktiviert, Phantom-ID-/Dead-Code-Sweeps (#305–#307) | released/getaggt (2026-12-07) |
| **v2.2.1** | „Zugänglicher & schneller": Dialog-Semantik aller Overlays (Axe 26 Zustände), verdrahtete Undo-/Kauf-/Hinweis-Sounds, FCP-Verbesserungen durch CSS-Split und HTML-Minify, CodeQL-Board geleert, Coverage-Runde (#309–#333) | released/getaggt (2026-12-07) |

`main` ist v2.2.1 plus die Doku-Commits danach. Der M1.3-Lauf ist neutral zur v1.9-Messung — die Engine bleibt eingefroren.

### Engine — feature-complete / geparkt

Alle Eval- und Pruning-Knöpfe seit v1.7.0 sind gemessen und entweder eingefroren oder verworfen. Der 64-bit-Hash ist gemessen und neutral.

#### Was gemerged (M1.1 — der Hebel, der funktionierte)

- Inkrementeller Zobrist-Hash + Quiesce-Negamax-Fix (commit f91e116, 2026-08-22).
- Kanonische Zahl: `bench/sf_match_m1_symfix_n40.log`. n=40, Tiefe 5, Stockfish Tiefe 8, Elo 1400, `lite-single`, Farbwechsel an, Buch aus. **17–12–11, Score 0.575, +52 Elo, 95%-Intervall etwa −55..+171.** Abschlussgründe: Matt 28, Max-Plies 12, **0 illegal-ours**.
- Die ältere Zeile „−269 Elo“ ist v1.8.0 (`NULL_MOVE_R=1`, Score 0.175), nicht der Ist-Stand. „+230 gesamt“ steht so in älteren Notizen und lässt sich aus diesen beiden Scores nicht ableiten (−269 → +52 ist rund +321). Weiter zitieren wir den Log.
- M1.1 hat den vollen 81-Felder-Hash pro Knoten abgelöst. Tiefe 5 ist seitdem das Messprotokoll.
- MAX_SEARCH_TIME 10s gemessen 2026-08-22: −44 → **8s bleibt im Freeze** (Commit b5b6ca7).

#### M1.3 — gemergt und gemessen, neutral

- 64-bit-Zobrist (`Hash64` aus zwei Int32) in TT und Suche. PR #215, `main` `fb20831`. CI grün.
- `bench/sf_match_m13_n40.log`, gleiches Protokoll: **19–6–15, Score 0.550, +35 Elo, 95%-Intervall etwa −73..+151.** Matt 34, Max-Plies 6, **0 illegal-ours**.
- Gegen den Symfix-Lauf (0.575 / +52, Intervall −55..+171) liegt das im Rauschen. Der 64-bit-Hash ändert die Stärke nicht. Erwartung war etwa 0 cp.

#### Was nicht funktioniert hat (verworfen, dokumentiert)

- Alle Eval-Hypothesen (mob=1.2, pawn=110, tempo=20, eg-passpawn 2.5): n=40-Regressionen → nie wieder.
- PROBCUT_RED=2: neutral/schlechter als 3 (0.150 vs 0.1625) → auf 3 bleiben.
- LMR_MAX_REDUCTION=2: −53 cp auf d4 → verworfen.
- QSearch-Check-Extension: schwächer bei fester Zeit.
- Opening-Book auf Engine-PV: zerstört das Vielfalt-Buch (#146) → bewusst Vielfalt.

Siehe: `bench/ABSOLUTE_STRENGTH_BASELINE.md`, `bench/NEGATIVE_RESULTS.md`, `tools/stockfish-match.ts`, `tools/selfmatch.ts`.

#### Native Selfmatch-Messung (Track A — echtes 9×9-Elo)

SF kann kein 9×9 → echte 9×9-Stärke via `tools/selfmatch.ts` (zwei Configs, Farbwechsel, Elo + 95%-CI; kalibriert: d4-vs-d3 = +280). Alle Knob-Experimente 2026-08-22 nativ n=30:
E1 bp50 −47, E2 passedPawnEgMult2.5 −58, S1 lmrBase3 **−280**, S2 lmr5 −12, S3 nmr2 −12 → **v1.8.0-Freeze nativ bestätigt**, alle verworfen.

#### NNUE-Track — GEPARKT 2026-08-23 (Gate negativ)

Pipeline komplett committed: Datengen (`tools/nnue-datagen.ts`), Trainer (`tools/nnue-train.py`, venv `.venv-nnue/`), Export, JS-Inference (`js/ai/nnue.ts`), Blend-Hook in evaluate.ts (default off), selfmatch-Wiring.

**Gate-Ergebnis (selfmatch baseline vs nnue30, n=80, d3):**
W-D-L 32–45–3, Score 0.681 → **nnue30 = −132 Elo [−223..−55] vs PST**.
72.8% Agreement reicht nicht; PST-Eval schlägt das Netz klar. Blend bleibt default-off.

|| Netz | Daten | Val decisive-agreement | corr |
| ---- | ----- | ---------------------- | ---- |
| e200 (256→32) | big-gen0 35k d3 | 71.9% | 0.324 |
| v2 (256×256→32) | + gen2 d4 (39.5k) | 72.8% | 0.346 |

Lehren: Mehr Daten gleicher Art bringt ~nichts (+1pp); Epochen helfen monoton (65→72 über 40→200); d4-Selfplay ohne Opening-Vielfalt bricht bei Ø 11 plies ab (370/400 Remis kurz); Netz schlägt Suchscore (d3 sign-agreement nur 60.6%), verliert aber gegen den fertigen PST-Eval.

**Falls wiederbelebt:** Opening-Randomisierung im Datengen (diverse, entschieden Partien), tiefere Labels (d5+), größerer Netzentwurf — erst dann neues Gate. Bis dahin: geparkt.

### v2.0.0 — was das Release brachte (M2+M3)

v2.0.0 ist das erste Release, das die 9×9-Identität ernst nimmt — nicht nur als Dekor.

#### Kampagne Akt II (M2.1, PR #185)

- +6 Kapitel, die _eine_ Feenfigur ins Zentrum stellen (Erzbischof-Gabeln, Kanzler-X-Ray, Engel vs Dame, Nachtreiter-Linien).
- Jedes Kapitel: einzigartige FEN, Persönlichkeit, 2★/3★-Ziele, E2E-Smoke.

#### Fairy-Tactics-Set (M2.2, PR #186)

- Handgemachte Fairy-Puzzles statt nur procedural Matt-in-1.
- Puzzle-Menü: Filter "Feenfiguren"; Daily Puzzle darf daraus ziehen.
- 8 handgemachte Feen-Puzzles in `js/puzzleManager.ts` (`fairy-archbishop-*`, `fairy-angel-*`, `fairy-chancellor-*`) plus 5 klassische; danach procedural via `js/puzzleGenerator.ts` / `js/puzzle/ProceduralGenerator.ts`. Kein `puzzles.json` — die frühere Notiz „155 Self-play-Puzzles in puzzles.json“ bezieht sich auf eine Datei, die es im Repo nie gab.

#### Daily Puzzle (neu in v2.0.0, PR #188; `js/dailyPuzzle.ts`)

- Deterministisches Tagespuzzle: FNV-1a über Datum → gleiches Puzzle für alle an einem Tag.
- Sa/So = easy-Tier, Mo–Fr = medium.
- Damit hat das Spiel ein tägliches "Wiederkommen"-Anker-Event (Solo-Fokus).

#### Tagespuzzle als Sitzungseinstieg (PR #217/#219, `main` `a9b1e0e`)

- `js/ui/dailyPuzzleMenu.ts` verschiebt die Karte: **ungelöst** → direkt hinter „Fortsetzen“ (bzw. an Position 1), **gelöst** → hinter „Klassisch 9×9“.
- Badge „Heute gelöst ✓“ und Serien-Anzeige (`daily-puzzle-streak`) auf der Karte.
- E2E-Assert in `e2e/daily-puzzle.spec.ts`: Reihenfolge in beiden Zuständen.
- Der Wiederkommen-Anker ist damit nicht mehr nur ein Modus unter mehreren, sondern der Einstieg der Sitzung.

#### Tutor / Coach (M3.1–M3.4, PRs #187, #189)

- `TacticsDetector` um Feenmuster: Erzbischof-Gabel (Läufer+Springer), Kanzler-Spieß (Turm+Springer), Engel-Batterie.
- Tutor-Erklärung nutzt Figurennamen (Erzbischof, nicht "Läufer/Springer").
- M3.3: optionaler auto-Hint nach Blunder (Setting, default aus).
- M3.4: handkuratierte 20–30 Linien als "Lehrbuch"-Modus im Opening-Trainer (getrennt vom Vielfalt-Buch, 0 unlösbar).

#### Sonstiges aus M4 / vorherigen Merges

- Sound-Settings persistieren (PR #184).
- Deutsche Microcopy weitgehend geschlossen (Puzzle-Generator war der letzte große englische Rest — nach M3.4 lokalisiert).
- CSP self-host für Three.js (jsDelivr aus Import-Map entfernt, eigenes `script-src`).
- A11y-Regeln im Playwright-Smoke angeschaltet (#184), erweitert #216. Verifiziert — siehe unten.
- Post-Game-Replay-Overlay ab v1.7.0.
- Position teilen per Link.
- PGN-Export der gespielten Partie (`#export-pgn-btn` in `DOMHandler.ts`, `js/utils/PGNGenerator.ts`, Copy + Download).
- PWA/Offline-fähig.

### Verifizierte vs. behauptete Lücken

**Verifiziert (gemessen oder grün):**

- Engine bis M1.1: der Symfix-Log oben. Verworfene Hebel in `bench/NEGATIVE_RESULTS.md`.
- NNUE-Gate: n=80 Selbstmatch, −132 Elo gegen PST.
- CI auf #214 und #215: Lint, Tests, Build, E2E, Lighthouse, CodeQL, CI-Gate grün.
- M4.1: `e2e/accessibility.spec.ts` lässt `color-contrast`, `label`, `select-name` und `nested-interactive` an. Aus sind nur `landmark-unique`, `page-has-heading-one`, `scrollable-region-focusable`, `landmark-no-duplicate-main`. E2E auf #215 grün, inklusive der A11y-Label-Fixes vom 2026-10-19.
- PWA/Offline: behauptet seit v2.0.0, war aber nie aktiv — der Registrierungsaufruf in `main.ts` steckte kommentiert, `public/service-worker.js` wurde lediglich nach `dist/` kopiert. Behoben und gemergt (PR #219, `f491a2b`, `js/serviceWorkerRegistration.ts`): Guard auf Produktions-Build + `navigator.webdriver` (Playwright/Lighthouse) + `?disable-sw`. Der tote Doppelgänger `service-worker.ts` im Repo-Root ist gelöscht; `tests/serviceWorker.test.ts` testet das ausgelieferte Worker-File.

**Zwei Läufe, dieselbe Aussage:**

- 32-bit (Symfix) 0.575 / +52 und 64-bit (M1.3) 0.550 / +35. Beide Intervalle enthalten die 0 und schließen einen Einbruch auf 0,2 aus. „Ebenbürtig mit Stockfish 1400“ schreiben wir nicht fest. „Wieder bei −269“ ist widerlegt.

### Offene Punkte

- **Track B lief nicht — die FEN war ungültig, nicht Stockfish (2026-11-19, behoben).** `npm run match:stockfish` brach mit `Stockfish wait timeout (120000ms)`. Stockfish selbst war nie kaputt: das WASM antwortet isoliert in 11–169 ms. Entscheidend war der Inhalt des Backlogs, den ein Timeout-Instrument zeigte: `CRITICAL ERROR: Command 'position fen … w k c5 0 13' failed. Reason: Invalid FEN. Invalid en-passant square.` `boardToFen` gab das En-passant-Feld ungeprüft aus; Stockfish verweigerte das `position`-Kommando und antwortete nie auf `go`. Erst danach brach der Waiter nach 120 s ab — die Ursache stand also die ganze Zeit im Log. Behoben durch `epFen(ep, board, turn)`: das Feld wird nur ausgegeben, wenn es auf der für die Seite gültigen Reihe liegt, der geschlagen wird ein Bauer des Gegners und ein eigener Bauer neben dem Zielfeld steht. Dazu wird eine `CRITICAL ERROR`-Meldung des Engines jetzt sofort als Fehler an den wartenden Aufrufer gegeben statt als Timeout. Verifiziert: **8 von 8 Partien ohne Timeout** (`depth=5`, SF 1600), danach **39 von 40** über einen n=40-Lauf. **Baseline 2026-11-20, nach dem Id-Fix (#293, sauberer Lauf, load 0,78):** SF 1600, `depth=5`, `sfDepth=8`, `movetime 5000` → `W-D-L (ours) 0-5-35`, `score 0.063`, `Elo -470` [95 % ~ −1200 … −319], `checkmate=35 max-plies=3 engine-error=2`, **`illegal-ours=0`**. Der Lauf vor dem Fix hatte `illegal-ours=5`, der erste Lauf nach dem Fix `illegal-ours=0` über 20 Partien; damit ist die Anfrage-Id als Ursache gesichert. `engine-error=2` ist weiter offen (siehe unten).

**Ältere Baselines (zur Einordnung, nicht EP-valide bzw. mit Race):** EP-verfälscht `0.075 / −436 / illegal-ours=2`; gestörter Lauf unmittelbar nach dem Merge `0.125 / −338 / illegal-ours=2 / engine-error=5` — dieser Wert ist wegen der Parallelaktion (Merge + Pull) nicht als Baseline verwendet worden.

**`illegal-ours` — Ursache gefunden und behoben (#293, 2026-11-20).** Die Fälle waren **keine** illegalen Züge der Engine, sondern **Zug-Antworten aus einer anderen Partie**. Mit Board-Logging auf beiden Seiten stand die Reihenfolge im Lauf: `Game 29/40 — we play white...` → `[dbg-server] turn=black zug=6->21` → `[dbg-illegal] partie=29 zug=g8f6 turn=white`. `6->21` ist `g8f6`, korrekt für Partie 28 (Schwarz am Zug), aber Partie 29 (Weiß am Zug, Startstellung) hat es abgerufen.

Der Mechanismus: `searchLineResolve` war **eine einzige globale Variable**. Eine verspätete Antwort einer abgebrochenen Partie überlebte den Abbruch und wurde vom nächsten Aufruf resolve't. Behoben durch eine laufende Anfrage-Id: der Server trägt sie in der Antwort zurück, der Client verwirft Antworten mit fremder Id. Verifiziert: `illegal-ours=0` über 40 Partien (vorher 5), plus ein 20-Partien-Lauf mit 0.

Ausgeschlossen ist der Transposition Table als Ursache: `js/search.ts` erzeugt ihn pro `run`-Aufruf (`new TranspositionTable()`), nicht als Modul-Global, und `ttBest` wird nur für die Zugordnung genutzt, nie als gespielter Zug. Ebenso **ausgeschlossen** ist die Board-Serialisierung: `JSON.stringify(Int8Array)` liefert tatsächlich ein Objekt mit `length === undefined`, die Suche kommt damit aber zurecht (sie liest ausschließlich per Index) — ein Test, der beide Formen durchlässt, ist mit und ohne Normalisierung grün. Der Server normalisiert zusätzlich auf `Int8Array` (billig, defensiv), aber das erklärt die Fälle nicht. Die Diagnose (Server-Eingang und -Ausgang je Anfrage inkl. Board) steht hinter `DBG_SEARCH` in `tools/search-server.ts` und `tools/stockfish-match.ts`; das Kind-stderr des Servers wird seitdem an den Aufrufer weitergeleitet.

**`engine-error` = `search-server timeout` (2026-11-20, mit Log belegt).** Beide Fälle eines n=40-Laufs stehen im Log:

```
game 11 error: Error: search-server timeout   (plies=60, 100530ms)
game 33 error: Error: search-server timeout   (plies=50, 62611ms)
```

Kein `CRITICAL ERROR` von Stockfish, keine FEN-Ungültigkeit. Der Such-Server antwortete nicht innerhalb von 20 s. Das ist **dieselbe Wurzel wie `illegal-ours`**, nur die andere Hälfte: eine verspätete Antwort wurde vor #293 fälschlich wiederverwendet (Zug aus einer anderen Partie), seit #293 wird sie korrekt verworfen — und die Partie bricht dann ab. Der Fix hat also die unsichere Wiederverwendung durch einen sicheren Abbruch ersetzt, nicht die Latenz beseitigt.

Die Latenz selbst ist jetzt gemessen (40 Läufe, 1706 Anfragen): **Median 399 ms**, 16 Anfragen zwischen 8 und 17,7 s, **keine über 20 s**. Der `search-server timeout` entsteht also nicht durch eine einzelne Anfrage.

**Neuer Befund: 19 Antworten kamen in `ms=0`, und sie hängen mit einem Endlos-Zustand zusammen.** Eine echte Suche dauert ~400 ms; `ms=0` bedeutet, `search.run` war instant zurück. Der eine `illegal-ours`-Fall des Laufs war genau so eine Antwort (`zug=33->51 ms=0`). Die 0-ms-Fälle stehen nicht isoliert da, sondern in Abschnitten, die so aussehen:

```
[dbg-server] turn=white zug=4->25 ms=20  board=…
[dbg-server] turn=white zug=25->4 ms=33  board=…
[dbg-server] turn=white zug=4->25 ms=0   board=…   ← ab hier ms=0, Züge pendeln
[dbg-server] turn=white zug=25->4 ms=0   board=…
       g21 ply 170 pieces=8 last=d1c1
```

Ab diesem Punkt kommen **ausschließlich** `turn=white`-Antworten, und es kreisen genau zwei Boards (`4->25` und `25->4`).

**Repro (`tools/repro-inconsistent.ts`):** Die Boards aus dem Log in derselben Reihenfolge an den Server schicken ergibt **18 von 19 identische Antworten** — der Server ist bei gegebenem Board und `turn` also **deterministisch** und damit nicht die Ursache. Ein früherer Vergleich („Board B ist nicht Board A nach dem Zug“) ist **zurückzunehmen**: er beruhte auf `makeMove` ohne Promotion-/EP-/Rochade-Flags und ist damit nicht valide.

**Mechanismus jetzt geklärt (2026-11-20, `38455b8`):** Die Transpositionstabelle liegt in Modul-Globalarrays und wird nie geleert — sie überlebt jede Suche und jede Partie im Server-Prozess. Der Root-Hash war `computeZobristHash(board, color)` ohne Rechte, während `makeMoveHash` Rechte und EP inkrementell pflegt. Zwei Stellungen, die sich nur in Rochadenrechten/EP unterscheiden, kollidierten also im Root-Slot; die gespeicherte Antwort konnte in der aktuellen Stellung illegal sein — das ist der `illegal-ours` und die 0-ms-Antworten (TT-Treffer statt echte Suche). Nun trägt der Root-Hash Rechte + EP; `tests/search.rootHash.test.ts` prüft, dass eine Rechte-Änderung keine TT-Wiederverwendung auslöst (Gegenprobe rot). Das Instrument (Board und Antwort je Anfrage) steht im Server-Log hinter `DBG_SEARCH`; das Repro liegt als Skript im Repo. Der Such-Server (`tools/search-server.ts`) bleibt als zweite, unabhängige Maßnahme erhalten: die Suche ist synchron und hätte den Event-Loop blockieren können; er macht den Lauf darüber hinaus robust. **Protokollwarnung:** `movetime 5000` ist neu — die Zahlen sind mit den alten `go depth`-Läufen (1400er) nicht direkt vergleichbar. `tsx` ist jetzt eine deklarierte DevDependency.

- **M1.2 (Hash-Keys für Rochade/EP auf 8×8):** jetzt wirklich zu — `makeMoveHash` pflegte die Rechte, der Root-Hash nicht (`38455b8`).
- **TypeScript 7:** erledigt in #214 (tsc 7, Linter bleibt auf der TS-6-API). Nicht wieder als Blocker führen.
- **MAX_SEARCH_TIME 10s:** gemessen 2026-08-22 (−44) → 8s eingefroren.
- **SF Elo 1600:** Gate Score ≥ 0.30 bei Elo 1400 ist in beiden Läufen erfüllt (0.575 und 0.550). Ein 1600er-Lauf misst die Decke, er macht den Gegner nicht stärker. Zurückgestellt, bis ein Produkt-Schnitt fertig ist.
- **Geparkt:** NNUE, Multiplayer, Tauri, Coverage-Ziel 85 % Branches, Eval-Knöpfe aus `NEGATIVE_RESULTS.md`, Opening-Book auf Engine-PV.

### Nächste Schritte

**Produktions-404 behoben (2026-11-20, #291):** `index.html` lud `scripts/debug.ts` als Modul — 680 Zeilen ohne HTML-Anker, ohne Import und ohne `data-dbg`-Element. Vite bündelt nur `js/main.ts`; der Browser bekam `GET /scripts/debug.ts` mit **404** auf jeder Seite. Tag entfernt, CSP-Kommentar korrigiert.

**Lighthouse-Baseline (2026-11-20, `tools/lighthouse-local.mjs`, 5 Läufe, Median):** perf **0,82** (min 0,82 / max 1,00), FCP 1,50 s, LCP 4,85 s, TTI 4,85 s, Boot 0,07 s, 679 KiB. Budget ist 0,90. Die Messung ist **bimodal** (Läufe 1–2: LCP 1,5 s; Läufe 3–5: LCP 4,85 s) — der Median liegt zwischen zwei Clustern, ein Einzellauf ist keine Aussage. Flaschenhals ist LCP/TTI, nicht Boot (0,07 s) und nicht der Transfer allein. **Boot-Zeit getrennt gemessen (2026-11-20, `tools/boot-timing.mjs`):** Die App selbst ist **deterministisch schnell** — 10 Läufe unter CPU-4×-Drosselung ohne Netzwerkdrosselung: Menü-Karten median **~290 ms** (269–326 ms), DCL ~91 ms, load ~238 ms. Mit Slow-4G-ähnlicher Drosselung (200 KB/s, 150 ms RTT): median **1,595 ms** (1,563–1,608 ms) bei **182 KiB** Transfer. Die 679 KiB der Lighthouse-Messung sind die Summe über alle Ressourcen, also inklusive lazy Chunks, die erst bei Bedarf nachgeladen werden. **Folge: die bimodale LCP-Schwankung (1,5 s vs. 4,85 s) ist ein Mess-Artefakt dieser Maschine, nicht die App.** Ein Bundle-Umbau von `OverlayManager` würde das Initial-Volumen um höchstens ~30 KiB (gzip) von 182 KiB senken — der Effekt auf LCP ist damit klein und bleibt ungemessen.

Erledigt und nicht wieder öffnen: Tagespuzzle-Einstieg (#217/#219, `a9b1e0e`), PGN-Export, `js/types/` in `core.ts`, `matchRefs.ts`-Coverage 71,7 %. Der offene Schritt steht am Ende dieser Datei.

### Lizenz

WTFPL (Commit 8ec8ceb, 2026-08-02). Einheitlich mit trischach.

### Solo-UX

- Standard 8×8 spielbar (Worker + Opening Book + volle Regeln: Rochade, EP, Unterpromotion).
- 9×9 Classic, Standard 8×8, Setup/Shop, Upgrade, Cross, Kampagne, Puzzle, Daily Puzzle, Opening-Trainer, Analyse, 3D.
- Post-Game-Replay-Overlay ab v1.7.0.
- Position teilen per Link.
- PGN-Export (Copy + Download).
- PWA/Offline-fähig.

**Erledigt 2026-10-20 (#221, `162df4b`):** Vorab-Warnung kalibriert. `analyzePlayerMovePreExecution` zählt nicht mehr den vollen Materialwert jeder bedrohten Figur, sondern eine statische Tauscheinschätzung (`staticExchangePenalty` über `aiEngine.getAllThreats` + `aiEngine.see`) auf der simulierten Stellung. Gedeckte Figur = 0, hängende = echter Wert. Vorher schlug der Dialog schon auf `e2-e4` an („2.9 Bauern“, Schwelle 200 cp) und blockierte den Zug. Zwei Fehler maskierten sich dabei gegenseitig: die Summenregel und der Verteidiger-Zähler, der am leeren `from`-Feld lief.

Belegt durch `tests/tutor/premoveWarning.penalty.test.ts` (5) und `e2e/tutor-premove-warning.spec.ts` (neu: ein normaler Eröffnungszug wird nicht abgefangen). Lokal `vitest` 257/3134, `tsc`/`eslint`/`prettier` sauber, `ai-move.spec.ts` + neuer Spec 3 passed; CI grün inkl. E2E.

**Erledigt 2026-10-20 (#222, `1d6eebc`):** `detectThreatsAfterMove` korrigiert. `pos` ist jetzt das Feld der bedrohten Figur (vorher das Startfeld — nach der Simulation leer), und die Deckung kommt aus `aiEngine.isSquareAttacked` + `aiEngine.see` statt aus `countDefenders`. `countDefenders` prüft `getValidMoves` und kann eine belegte Figur grundsätzlich nicht als gedeckt melden — deshalb meldete der Detektor gedeckte Figuren als „wird ungeschützt angegriffen!", eine falsche Coach-Aussage an den Spieler. Beide Fehler waren auf `main` reproduzierbar (2 rote Tests), jetzt grün. Der Detektor teilt sich das Kriterium mit dem Drohungen-Overlay (`js/AnalysisManager.ts`).

**Erledigt 2026-10-20 (#223, `eab8ad0`):** 3D-Schatten-Typ korrigiert. `SceneManager3D` wies `THREE.PCFSoftShadowMap` zu — in three.js r186 entfernt. Der Renderer wird beim Laden des 3D-Moduls aufgebaut, deshalb meldete three.js die Warnung bei _jedem_ Seitenaufruf, auch ohne geöffnete 3D-Ansicht:

```
THREE.WebGLShadowMap: PCFSoftShadowMap has been removed. Using PCFShadowMap instead.
```

Fix: benannte Konstante `SHADOW_MAP_TYPE = THREE.PCFShadowMap` mit Begründung; `tests/ui/3d/shadowMapType.test.ts` hält das fest; die unvollständigen `three`-Mocks in `tests/battleChess3D.{boost,coords,dynamic}.test.ts` kannten nur den alten Namen. Gefunden durch Mitschreiben der Browser-Konsole auf der Live-Seite — kein Test und kein Coverage-Werkzeug zeigte es. Browser-Gegenprobe: Live-Build warnt, lokaler Build nicht.

**Seit 2026-10-21 auf `main`:** Akt IV ist committed, nicht mehr nur im Arbeitsbaum. Puzzle 12 und 13 hatten eine leere Reihe zu viel; der Zugmarker wird am String-Ende gelesen (`bbebe3c`), sonst wurde Weiß am Zug als Schwarz gelesen und der Tagespuzzle-Tipp öffnete kein Overlay. Zeitüberschreitung und die Remisregeln (50 Züge, Stellungswiederholung, zu wenig Material) laufen über `handleGameEnd` (`2f38b73`), wie Matt und Patt. Dependabot-Bumps bis three 0.187, Playwright 1.65, Actions 7 und tokio 1.54.1 sind gemergt. `minimatch` 10 unter ESLint und `typescript-estree` ist auf 11.0.5 gepinnt (`d1b1e41`); die 3er-Linie für `eslint-plugin-import` bleibt. Keine offene Dependabot-Meldung.

**Seit 2026-11-16 auf `main`:** `d925254` (3D-Brett folgt 8×8/9×9), `b8d75d1` (Fix: `syncToGame` nur mit Partie, Drehung nur bei Feen-Figuren — der Rotlauf d925254 war `TS2345` in `App.ts` plus `rotation` ohne Deckung im Test) und `98d6f6b` (3D-Kreuzform: `ensureBoard`/`createBoard` bekommen `boardShape`, `isBlockedCell` überspringt die vier Ecken, `battleChess3D.fitBoard` leitet Size und Shape weiter). Live gegengeprüft: der Kreuz-Modus erzeugt genau 45 3D-Felder. Konsolen-Abnahme der Live-Seite (Klassisch 9×9, Kreuz, 3D, Eröffnungs-Trainer, Puzzle, Setup, Analyse, Drohungen/Chancen, Eröffnungsbuch, Save/Load, Share, GIF-/PGN-Export): 0 Fehler, 0 Warnungen.

**Brett und Aufstellung 2026-11-16 (`d6e49bf`):** Die Eval-Bar ist ein Flex-Kind von `#board-container` und brachte den Brett-Wrapper auf 279×335 — die Zellen wurden 31×37 Rechtecke, in jedem Modus. `#board` trägt jetzt `aspect-ratio: 1` (verifiziert: 279×279, Zellen 31×31). Der Kreuz-Modus bot 27 „wählbare" Korridorfelder an, 18 davon blockierte Ecken, auf die nicht einmal geklickt werden konnte; Korridor-Highlight, `placeKing` und `handleBuyPiece` prüfen jetzt blockierte Felder (verifiziert: genau 9 wählbare Felder, d1–f3). Die KI-Aufstellung legte Bauern auf die Grundreihe (`gambit_15` → Bauer auf r8c5); `getOptimalSquare` meidet die Grundreihe, solange ein anderes Feld frei ist (verifiziert: Bauer auf r7c5). Weiße Korridor-Reihen sind `boardSize`-basiert — 8×8 nutzte vorher nur 6 der 9 Felder und die Grundreihen-Boni wirkten nie.

**Schwarze KI-Aufstellung 2026-11-16 (`27021a6`):** `aiSetupPieces` fiel bei voller vorderer Reihe auf einen zufälligen freien Platz zurück — inklusive der Grundreihe. Live reproduziert: zwei Schwarze Bauern auf r0/r1, während (1,3) noch frei war. Jetzt greift zuerst ein Nicht-Grundreihen-Fallback; der Zufallsfallback bleibt nur, wenn wirklich nichts mehr frei ist. Verifiziert: 6 Live-Läufe, 0 Bauern auf r0; der neue Test ist ohne den Fix rot.

**Statuspille 2026-11-16 (`24eb9b0`):** `GameStatusUI` leitete den Sieger bei `GAME_OVER` aus `game.turn` ab — das ist am Ende die _bedrängte_ Seite. Weiß setzt matt, `turn` ist schwarz, die Pille sagte „Schwarz hat gewonnen!", während das Overlay korrekt „Weiß gewinnt!" zeigte. Neu ist `Game.winner` (`'white' | 'black' | 'draw' | null`), gesetzt an allen neun `GAME_OVER`-Stellen (Matt, Patt, ungenügendes Material, 50-Züge, Stellungswiederholung, Zeitüberschreitung, Aufgabe, Remis) und im Save/Load mitgeführt. Verifiziert am Puzzle `mate-in-1-001`: Pille, Overlay und `winner`-Feld nennen jetzt gleich Weiß. Test gegen die Verwechslung angebunden.

**Feedback-Kanäle (alle vorhanden, geprüft 2026-11-16):** Der Einstieg lag in „Menü → Einstellungen → ganz unten" — niemand fand ihn. Neu ist `#feedback-btn` im Aktionsmenü („Mehr"), das mit **einem Klick** im laufenden Spiel denselben Reporter öffnet (`9ace284`). Der Reporter baut ein vorbefülltes GitHub-Issue (`labels=playtest`, Titel `[Fehler|Unklar|Vorschlag] …`, Body mit Version, Modus/Phase, Stellung, letzten Client-Fehlern und Umgebung) — live verifiziert. Dazu GitHub Issues und das Playtest-Blatt [`docs/PLAYTEST_BOBLATT.md`](archiv/playtest-lang/PLAYTEST_BOBLATT.md), das die 30-Minuten-Sitzung in die Nordstern-Metriken von [`docs/PLAYTEST_PROTOCOL.md`](PLAYTEST_PROTOCOL.md) überträgt und nach `docs/PLAYTEST_ERGEBNISSE.md` aggregiert wird.

**Erledigt 2026-11-16 (#242, `898a750`):** Der Visual-Test „Pawn Promotion Modal" lief stillschweigend durch. `e2e/visual.spec.ts` hatte im vierten Schritt ein `try { … } catch { return; }` um das Promotion-Overlay — wenn es nicht erschien, endete der Test ohne Fehlermeldung, grün und ohne den Baseline-Vergleich zu erreichen (lokal: „Promotion modal not visible, skipping screenshot", `1 passed`). Ursache für das fehlende Overlay war der KI-Mentor: `showBlunderWarning` fängt den Zug mit einem Bestätigungsdialog ab, bevor die Promotions-UI auftauchen kann. Das Szenario baut jetzt die Stellung sauber auf (klassisch 9×9, Könige e1/i9, weißer Bauer e8, `phase='PLAY'`, `isAI=false`, `kiMentorEnabled=false`, `ki_mentor_level='OFF'` im `addInitScript`) und prüft das Overlay sichtbar. Damit ist `promotion-modal.png` wirklich gedeckt; der Test braucht 3,9 s statt 18 s. E2E: 4 passed, 1 skipped.

**Nächster sinnvoller Schritt:** Die Engine bleibt eingefroren. `v2.2.1` ist draußen. Die A11y-Auffahrt (`692680d`) hat die kritischen Befunde behoben, aber sie kostet nichts weiter — der Playtest mit 3–5 Spielern aus `docs/PLAYTEST_PROTOCOL.md` bleibt der nächste Datenpunkt, nicht weiterer Code. Das Ziel für das erste Blatt existiert jetzt: [`docs/PLAYTEST_ERGEBNISSE.md`](PLAYTEST_ERGEBNISSE.md) (Sitzungen, Pro-Spieler-Tabelle, Akt-II-gegen-Akt-IV-Vergleich, Kommentare, Konsolen-Auffälligkeiten) — bisher bewusst leer. NNUE bleibt geparkt, M1.2 bleibt zu. Die Abhängigkeiten sind auf dem Stand von `main` (`26e7099`): jsdom 31.0.1, vite 8.3.8, prettier 3.10.1.
