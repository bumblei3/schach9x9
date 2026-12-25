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
| Unit-Tests       | `vitest`: 325 Dateien, **3732/3732**                                                                                                                                        | lokal, 2026-12-25             |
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

Die letzten fünf Versionen. Ältere stehen in [`docs/HISTORY.md`](docs/HISTORY.md).

| Version     | Inhalt                                                                                  | Stand                             |
| ----------- | --------------------------------------------------------------------------------------- | --------------------------------- |
| v2.9.2      | „Klare Worte“: Begründungen des Tutors stimmen mit dem Brett                            | getaggt (2026-12-24)              |
| v2.9.3      | „Wacher Blick“: Tutor übersieht kaum noch grobe Fehler, Rochade am Brettrand            | getaggt (2026-12-25)              |
| v2.10.0     | „Doppelter Boden“: Tutor warnt auch auf 8×8 vor groben Fehlern                          | getaggt (2026-12-25)              |
| v2.10.1     | „Sicherer Stand“: Zurücknehmen und schnelles Klicken bringen nichts mehr durcheinander  | getaggt (2026-12-25)              |
| **v2.10.2** | „Ehrliche Karte“: fortgesetzte Partien bleiben, Kampagne zeigt passende Schwierigkeiten | **getaggt (2026-12-25), aktuell** |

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

- 2026-12-25: v2.10.2 getaggt. Weiterspielen verliert keine 8×8-Partie mehr (#507). Kampagne gemessen:
  Schwierigkeit neu angegeben, Zugziele in fünf Kapiteln gelockert.
- 2026-12-25: Zufallsbots im Repo (`npm run bot`), laufen nur lokal und vor jedem Release. Der alte Bot
  und seine Berichte sind weg.
- 2026-12-25: v2.10.1 getaggt. Zufallsbots in allen Modi: Zurücknehmen stellt alles wieder her (#503),
  eine Sperre schützt laufende Züge (#504).
- 2026-12-25: v2.10.0 getaggt. Warnfenster auch auf 8×8: 280 von 282 groben Fehlern gemeldet (#498).
  Doppelte Tests und toter Code entfernt, Prettier als CI-Prüfung (#499–#501).
- 2026-12-25: v2.9.3 getaggt. Warnfenster auf 9×9: 176 von 181 groben Fehlern gemeldet statt 126 (#493).
  Rochade am Brettrand (#494) und strategische Hinweise (#495) korrigiert.

Älteres und die Details: [`docs/HISTORY.md`](docs/HISTORY.md).

## Nächster sinnvoller Schritt

Ein paar Partien spielen, die nächste Version richtet sich danach. Siehe [`docs/ROADMAP.md`](docs/ROADMAP.md).

## Lizenz

WTFPL (Commit 8ec8ceb, 2026-08-02). Einheitlich mit trischach.
