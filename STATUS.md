# schach9x9 — Status (Stand: 2026-12-10)

Kurze Ist-Seite des Repos `bumblei3/schach9x9`. Planung:
[`docs/ROADMAP.md`](docs/ROADMAP.md). Verworfene Engine-Hebel:
[`bench/NEGATIVE_RESULTS.md`](bench/NEGATIVE_RESULTS.md). Wie es dazu kam
(Ursachen, Messungen, Verifikation jeder Runde): [`docs/HISTORY.md`](docs/HISTORY.md).

**Regel für diese Datei:** Sie bleibt eine Bildschirmseite. Wer eine Runde
abschließt, aktualisiert hier die Tabelle und die betroffene Zeile und
schreibt den ausführlichen Absatz oben in `docs/HISTORY.md`.

## Gesundheit

| Gate             | Ergebnis                                                                                                                                                                  | Gemessen                                                   |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| Unit-Tests       | `vitest`: 307 Dateien, **3744/3744**                                                                                                                                      | lokal, 2026-12-10 (PR „Lazy-Chunks nach dem ersten Paint“) |
| Typecheck + Lint | `tsc --noEmit --incremental false`, `eslint . --max-warnings=0` grün                                                                                                      | lokal, 2026-12-10                                          |
| E2E              | Playwright **184/184**, inklusive Visual-Baselines und Axe (0 Verstöße)                                                                                                   | lokal, 2026-12-10                                          |
| Performance      | Lighthouse 12.6.1 (wie CI): **0,96**, FCP 1,97 s, LCP 2,50 s — Budget 0,90 (vorher 0,75 / 3,26 s / 4,92 s). Im Browser: erstes Zeichnen ~0,2 s, App bedienbar unverändert | lokal, je 5 Läufe, 2026-12-10                              |
| CI               | `main` `073a788` (Release v2.2.2) grün (CI/CD inklusive E2E, CodeQL)                                                                                                      | Run 48536688715, 2026-12-10                                |
| Coverage         | Kernmodule (Engine, Controller, Tutor, UI) bei 100 % Statements; Runden 3–19 in der Historie                                                                              | 2026-12-08                                                 |

`lighthouse` läuft in CI mit `continue-on-error`; seine Zahl steht im Artifact.
Ein Einzellauf ist keine Aussage. `tools/lighthouse-local.mjs` misst seit
2026-12-10 mit derselben Version wie die CI (12.6.1); vorher holte es 13.x und
meldete andere Zahlen.

## Release-Linie

| Version    | Inhalt                                                                                   | Stand                             |
| ---------- | ---------------------------------------------------------------------------------------- | --------------------------------- |
| v1.7.0     | Eval-Patch, Replay, Share-Link, 8×8-Regeln                                               | released                          |
| v1.8.0     | M0: LMR4 + NMP R=1, dokumentierte Baseline                                               | getaggt                           |
| v1.9.0     | M1.1: inkrementeller Hash + Quiesce-Fix (+52 Elo gegen SF 1400)                          | getaggt                           |
| v2.0.0     | Kampagne Akt II, Fairy-Tactics, Coach, Tagespuzzle                                       | getaggt (2026-08-23)              |
| v2.1.0     | „Kreuz & Aufstellung“: quadratisches Brett, Kreuz-Korridore, KI-Aufstellung, Statuspille | getaggt (2026-11-16)              |
| v2.2.0     | „Zweisprachig & regelkorrekt“: englische UI, KI mit Rochaden-/EP-Zustand                 | getaggt (2026-12-07)              |
| v2.2.1     | „Zugänglicher & schneller“: Dialog-Semantik, Sounds, CSS-Split, Coverage                 | getaggt (2026-12-07)              |
| **v2.2.2** | „Schneller Start“: Lazy-Chunks nach dem ersten Paint, 3D-Fixes, letzte Übersetzungen     | **getaggt (2026-12-10), aktuell** |

Seit v2.2.2 auf `main` (noch ohne Tag): nichts.

## Engine — eingefroren

- Stärke: etwa auf Höhe von Stockfish 1400, nicht fest darüber.
  Kanonisch `bench/sf_match_m1_symfix_n40.log` (Score 0,575, +52 Elo, Intervall
  −55..+171) und `bench/sf_match_m13_n40.log` (0,550, +35, −73..+151).
  SF 1600: 0,100 / ≈ −382 (`bench/sf_match_m5_elo1600_n40.log`).
- Zeitbudget 8 s (10 s gemessen: −44). Eval-Knöpfe sind ausgereizt.
- Track B (`npm run match:stockfish`) läuft sauber: 0 `illegal-ours`, Root-Hash
  mit Rochaden-/EP-Rechten, TT-Reset pro Partie.
- NNUE geparkt (−132 Elo gegen PST, n=80). M1.2 zu.

## Spiel

9×9 Classic, Standard 8×8, Setup/Shop, Upgrade, Kreuz, Kampagne (Akt II und
Akt IV, Kapitel 19–25; Kapitel 26 gibt es nicht), Puzzles mit Fairy-Set,
Tagespuzzle als Sitzungseinstieg, Opening-Trainer, Analyse, Tutor, 3D-Ansicht,
Replay, PGN-Export, Position teilen, PWA/offline, Deutsch/Englisch.

## Offene Punkte

- **Playtest (Issue #225):** 3–5 Spieler nach
  [`docs/PLAYTEST_PROTOCOL.md`](docs/PLAYTEST_PROTOCOL.md) und
  [`docs/PLAYTEST_BOBLATT.md`](docs/PLAYTEST_BOBLATT.md).
  [`docs/PLAYTEST_ERGEBNISSE.md`](docs/PLAYTEST_ERGEBNISSE.md) hat noch
  **keine Daten**. Seit #366 bewerten Tester jede Partie im Spielende-Fenster
  und schicken die kopierten Rückmeldungen ohne Konto. Ohne sie ist jede Produktentscheidung Spekulation.
- **Lighthouse-Restwarnungen:** FCP 1,97 s über dem Warnwert 1,8 s
  (`main.js` 128 KiB, davon ein großer Teil das Wörterbuch in `js/i18n.ts`),
  Gesamtgewicht 708 KiB über 500 KiB, ungenutztes JS (App 134 von 174 KiB,
  OverlayManager 79 von 199 KiB). Warnungen, keine Fehler.
- **Geparkt:** NNUE, Multiplayer, Tauri, Branch-Coverage-Ziel 85 %, Eval-Knöpfe
  aus `NEGATIVE_RESULTS.md`, Opening-Book auf Engine-PV.

## Erledigt (jüngste Runden)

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

Älteres und die Details: [`docs/HISTORY.md`](docs/HISTORY.md).

## Nächster sinnvoller Schritt

Der Playtest. Die Engine bleibt eingefroren, die Tests sind breit, Lighthouse
liegt im Budget. Was fehlt, sind Daten von echten Spielern.

## Lizenz

WTFPL (Commit 8ec8ceb, 2026-08-02). Einheitlich mit trischach.
