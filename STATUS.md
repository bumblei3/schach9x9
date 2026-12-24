# schach9x9 — Status (Stand: 2026-12-24)

Kurze Ist-Seite des Repos `bumblei3/schach9x9`. Planung:
[`docs/ROADMAP.md`](docs/ROADMAP.md). Verworfene Engine-Hebel:
[`bench/NEGATIVE_RESULTS.md`](bench/NEGATIVE_RESULTS.md). Wie es dazu kam
(Ursachen, Messungen, Verifikation jeder Runde): [`docs/HISTORY.md`](docs/HISTORY.md).

**Regel für diese Datei:** Sie bleibt eine Bildschirmseite. Wer eine Runde
abschließt, aktualisiert hier die Tabelle und die betroffene Zeile und
schreibt den ausführlichen Absatz oben in `docs/HISTORY.md`.

## Gesundheit

| Gate             | Ergebnis                                                                                                                                                                    | Gemessen                      |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------- |
| Unit-Tests       | `vitest`: 327 Dateien, **3804/3804**                                                                                                                                        | lokal, 2026-12-25             |
| Typecheck + Lint | `tsc --noEmit --incremental false`, `eslint . --max-warnings=0` grün                                                                                                        | lokal, 2026-12-25             |
| E2E              | Playwright **313/313**, inklusive Visual-Baselines und Axe (0 Verstöße)                                                                                                     | CI zu #484, 2026-12-24        |
| Performance      | Lighthouse 12.6.1 (wie CI), gzip wie GitHub Pages: **1,00**, FCP 0,92 s, LCP 1,35 s, 201 KiB — alle Warnwerte eingehalten (`main` vorher: 1,00 / 1,07 s / 1,52 s / 203 KiB) | lokal, je 5 Läufe, 2026-12-11 |
| CI               | `main` `33a811e` (nach #476) grün (CI/CD inklusive E2E, CodeQL)                                                                                                             | 2026-12-23                    |
| Coverage         | 95,2 % Zeilen, 94,2 % Statements, 93,8 % Funktionen, 86,9 % Branches                                                                                                        | lokal, 2026-12-23             |

`lighthouse` läuft in CI mit `continue-on-error`; seine Zahl steht im Artifact.
Ein Einzellauf ist keine Aussage. `tools/lighthouse-local.mjs` misst seit
2026-12-10 mit derselben Version wie die CI (12.6.1); vorher holte es 13.x und
meldete andere Zahlen.

## Release-Linie

| Version    | Inhalt                                                                                       | Stand                             |
| ---------- | -------------------------------------------------------------------------------------------- | --------------------------------- |
| v1.7.0     | Eval-Patch, Replay, Share-Link, 8×8-Regeln                                                   | released                          |
| v1.8.0     | M0: LMR4 + NMP R=1, dokumentierte Baseline                                                   | getaggt                           |
| v1.9.0     | M1.1: inkrementeller Hash + Quiesce-Fix (+52 Elo gegen SF 1400)                              | getaggt                           |
| v2.0.0     | Kampagne Akt II, Fairy-Tactics, Coach, Tagespuzzle                                           | getaggt (2026-08-23)              |
| v2.1.0     | „Kreuz & Aufstellung“: quadratisches Brett, Kreuz-Korridore, KI-Aufstellung, Statuspille     | getaggt (2026-11-16)              |
| v2.2.0     | „Zweisprachig & regelkorrekt“: englische UI, KI mit Rochaden-/EP-Zustand                     | getaggt (2026-12-07)              |
| v2.2.1     | „Zugänglicher & schneller“: Dialog-Semantik, Sounds, CSS-Split, Coverage                     | getaggt (2026-12-07)              |
| v2.2.2     | „Schneller Start“: Lazy-Chunks nach dem ersten Paint, 3D-Fixes, letzte Übersetzungen         | getaggt (2026-12-10)              |
| v2.2.3     | „Bereit für den Playtest“: Rückmeldung nach jeder Partie, Wörterbücher nach dem ersten Paint | getaggt (2026-12-12)              |
| v2.3.0     | „Bereit für Besuch“: Handy-Bedienung, richtig bewertete Tipps, „Fehler melden“               | getaggt (2026-12-16)              |
| v2.3.1     | „Aufgeräumt“: „Mehr“-Menü neben dem Brett, Wiederholen, Preise für Engel/Nachtreiter         | getaggt (2026-12-18)              |
| v2.4.0     | „Aus Fehlern lernen“: Aufgaben aus eigenen Fehlern, echte Analyse, Spielstufen, Mattsetzen   | getaggt (2026-12-22)              |
| v2.5.0     | „Mit Schwarz“: Schwarz-Modus, erklärte Fehler, Zugliste neben dem Brett, genauere Suche      | getaggt (2026-12-22)              |
| v2.6.0     | „Klare Sicht“: übersichtlichere Oberfläche, fairere Kampagne, Trainer, eigener Spielstand    | getaggt (2026-12-22)              |
| v2.6.1     | „Regelfest“: keine verbotenen Computerzüge, En passant, doppelte Figuren, Puzzles            | getaggt (2026-12-23)              |
| v2.7.0     | „Guter Rat“: Tutor warnt nur bei echten Fehlern, Regelfenster, „Rate den Zug!“               | getaggt (2026-12-23)              |
| v2.8.0     | „Matt voraus“: Tutor warnt vor drohendem Matt, Puzzle „Matt im dritten Zug“                  | getaggt (2026-12-23)              |
| v2.8.1     | „Weiterspielen“: Spielstände in jedem Modus fortsetzen, Aufbauphase gesperrt                 | getaggt (2026-12-23)              |
| v2.9.0     | „Starker Gegner“: Computer spielt stärker, Warnung vor Remis, Tipps bis zum Matt             | getaggt (2026-12-23)              |
| v2.9.1     | „Freie Bahn“: Kampagne ohne Sackgassen, saubere neue Partien, freies Brett am Handy          | getaggt (2026-12-24)              |
| v2.9.2     | „Klare Worte“: Begründungen des Tutors stimmen mit dem Brett                                 | getaggt (2026-12-24)              |
| **v2.9.3** | „Wacher Blick“: Tutor übersieht kaum noch grobe Fehler, Rochade am Brettrand                 | **getaggt (2026-12-25), aktuell** |

## Engine — eingefroren, nur Fehler werden behoben

- 2026-12-22: Fehler behoben (falscher Gewinn auf „Experte“, Zeitlimit, Remis
  durch Wiederholung, Mattsetzen, Suchspeicher). Zahlen in `docs/HISTORY.md`. Die
  Stockfish-Werte unten stammen von davor.
- Stärke: etwa auf Höhe von Stockfish 1400, nicht fest darüber.
  Kanonisch `bench/sf_match_m1_symfix_n40.log` (Score 0,575, +52 Elo, Intervall
  −55..+171) und `bench/sf_match_m13_n40.log` (0,550, +35, −73..+151).
  SF 1600: 0,100 / ≈ −382 (`bench/sf_match_m5_elo1600_n40.log`).
- Zeitbudget 8 s (10 s gemessen: −44). Eval-Knöpfe sind ausgereizt.
- Track B (`npm run match:stockfish`) läuft sauber: 0 `illegal-ours`, Root-Hash
  mit Rochaden-/EP-Rechten, TT-Reset pro Partie.
- NNUE verworfen (−132 Elo gegen PST, n=80), Code und Daten entfernt. M1.2 zu.

## Spiel

9×9 Classic, Standard 8×8, Setup/Shop, Upgrade, Kreuz, Kampagne (25 Kapitel in
vier Akten, dazu fünf Endspiele, die nach Akt I offen sind), Puzzles mit Fairy-Set,
Tagespuzzle als Sitzungseinstieg, Opening-Trainer, Analyse, Tutor, 3D-Ansicht,
Replay, PGN-Export, Position teilen, PWA/offline, Deutsch/Englisch.

## Offene Punkte

- **Playtest (Issue #225):** noch **keine Daten**. Der Ablauf dauert jetzt nur noch
  15 Minuten: [`docs/PLAYTEST_PROTOCOL.md`](docs/PLAYTEST_PROTOCOL.md). Eigene Partien
  zählen mit, drei Fremde reichen. Ergebnisse nach [`docs/PLAYTEST_ERGEBNISSE.md`](docs/PLAYTEST_ERGEBNISSE.md).
- **Ungenutztes JavaScript:** App nutzt beim Start 40 von 176 KiB,
  OverlayManager 120 von 199 KiB. Lighthouse meldet das als Hinweis, kein
  Warnwert ist gerissen. Hebel wäre, Ansichten aus `App` in eigene Chunks zu
  schneiden.
- **Geparkt:** Multiplayer, Eval-Knöpfe
  aus `NEGATIVE_RESULTS.md`, Opening-Book auf Engine-PV.

## Erledigt (jüngste Runden)

- 2026-12-25: v2.9.3 getaggt. Warnfenster auf 9×9: 176 von 181 groben Fehlern gemeldet statt 126 (#493).
  Rochade am Brettrand (#494) und strategische Hinweise (#495) korrigiert.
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

Älteres und die Details: [`docs/HISTORY.md`](docs/HISTORY.md).

## Nächster sinnvoller Schritt

Ein paar Partien spielen, die nächste Version richtet sich danach. Siehe [`docs/ROADMAP.md`](docs/ROADMAP.md).

## Lizenz

WTFPL (Commit 8ec8ceb, 2026-08-02). Einheitlich mit trischach.
