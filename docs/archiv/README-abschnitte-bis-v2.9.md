# README-Abschnitte bis v2.9.0

Am 2026-12-23 aus der [`README.md`](../../README.md) hierher verschoben und nicht mehr gepflegt.
Zahlen und Aussagen gelten für ihre Zeit. Ist-Stand: [`STATUS.md`](../../STATUS.md).

## Engine-Version & Stärkungs-Hebel (v1.5.0)

Die Solo-KI wird kontinuierlich über isolierte, messbare Hebel gestärkt
(jeder Hebel ein eigener Branch + PR, gemessen durch einen Regression-Gate):

| Hebel                                 | Wirkung                                                             | Status                   |
| ------------------------------------- | ------------------------------------------------------------------- | ------------------------ |
| **H3** – `MAX_SEARCH_TIME` 3s→5s      | tiefere Suche pro Zug (stärker, längere UI-Blockade)                | ✅ v1.4.2                |
| **H-Q1** – Quiescence Delta-Pruning   | sound: schneidet aussichtslose QSearch-Zweige ab                    | ✅ v1.5.0                |
| **H-Q2** – Quiescence Check-Extension | reverted: bei fester Zeit messbar schwächer (8:5 im Baseline-Match) | ↩️ revertiert            |
| **H-P1** – PSQT für 9x9 zentrieren    | Center-(4,4)-PST — **schwächer** auf Taktik-FENs (5:10 vs v1.5.0)   | ↩️ revertiert 2026-07-31 |

Aktueller Stand: `MAX_SEARCH_TIME` 8 s (10 s gemessen: −44 cp), die Engine ist
seit v1.8.0 eingefroren; Messstaende und verworfene Hebel stehen in
[`STATUS.md`](../../STATUS.md) und [`bench/NEGATIVE_RESULTS.md`](../../bench/NEGATIVE_RESULTS.md).

**Regression-Gates** (müssen grün sein, bevor ein Hebel gemergt wird). Kanonische
Doku mit den exakten Aufrufen: [`bench/ABSOLUTE_STRENGTH_BASELINE.md`](../../bench/ABSOLUTE_STRENGTH_BASELINE.md).

- **Track A (relativ, 9×9):** `js/matchRefs.ts` (Worktrees `NEW_REF`/`OLD_REF`,
  Engine-Line-Server `js/engineNode.ts`) gegen einen eingefrorenen git-Ref;
  Self-Play wäre wertlos, weil beide Seiten dasselbe replayen. Mit
  `MATCH_FENS=1` spielen echte 9×9-Taktik-FENs (Forks, Skewers, Back-Rank),
  bei Zeitablauf zählt das Material-Delta zur Ausgangsstellung.
- **Track B (absolut, 8×8):** `npm run match:stockfish -- --games=8 --depth=4
--sf-depth=8 --sf-elo=1400` (Stockfish 18 als Child-Prozess).
- **Statik:** `npx vitest run` (3404 Tests in 290 Dateien), `npx tsc --noEmit`,
  eslint sauber.

Die Farbbalance-Probe `js/asymmetryProbe.ts` ist ein eigenes Skript ohne
Import im Produktionspfad (knip: ungenutzte Datei) — kein Teil der CI.

## Roadmap-Abschnitt

**Bereits released (in v1.1.0–v1.3.0):**

- **Eröffnungs-Trainer (v1.1.0):** Solo-Spielmodus — eine Stellung aus dem
  trainierten Eröffnungsbuch wird gezeigt, der Spieler soll den engine-bewerteten
  Buch-Zug finden; Streak + Trefferquote werden gespeichert.
  _Status: in v1.1.0 released, aber bis **PR #122** effektiv kaputt (70/71
  Buchpositionen unlösbar — Start-Feld des erwarteten Zuges war leer). PR #122
  hat recordOpeningPosition + applyGameResult gefixt, die kaputte `.cjs`
  entfernt und das Buch neu generiert (jetzt 0 unlösbar)._
- **Tägliches Puzzle (v1.2.0):** Solo-Spielmodus — ein jeden Tag rotierendes
  Schachtaktik-Puzzle (reuse `puzzleManager`).
- **Post-Game-Analyse (E2E, v1.3.0):** Browser-Spec verifiziert Blunder/Accuracy-
  Auswertung im echten Browser (`e2e/post-game-analysis.spec.ts`).

**Phase A (Solo-UX):**

- [✅] **Quick-Start Tutorial** — 3 Screens (Feenfiguren, Setup, Shop)
- [✅] **Daily-Puzzle-Streak** — Serie + Best auf der Menükarte / nach dem Lösen
- [✅] **Opening-Trainer-Feedback** — algebraisch, deutsch, Serie/Treffer
- [✅] **Tutor-Hints via Worker** — kein Main-Thread-Freeze bei getTopMoves

**UI-A (Interface):**

- [✅] **Action-Bar Primary + Mehr-Overflow**
- [✅] **Menü Empfohlen / Mehr Modi**
- [✅] **Deutsche Microcopy + Streak-Look + Last-Move-Highlight**

**UI-B (Mobile & Flow, Unreleased):**

- [✅] **Bottom-Sheets** (Shop + Mehr-Menü mobil + Backdrop)
- [✅] **Compact Header** mit Header-Uhren (erscheinen, wenn die Uhr an ist)
- [✅] **Landscape-Layout**
- [✅] **Menü-Cards als Buttons** (`data-init-mode`, kein inline onclick)

**Solo-Analyse (v1.6.0):**

- [✅] **Variant-Tree Panel** — Top-Engine-Kandidaten + Best-Reply-Fortsetzung
  nach Solo-Spielende (`buildVariantTree` + `#variant-tree`, PR #144)

**Nächste Schritte — Details in [`docs/ROADMAP.md`](../ROADMAP.md) und [`STATUS.md`](../../STATUS.md):**

- **Engine:** eingefroren. M0 (v1.8.0) und M1.1 (v1.9.0, inkrementeller Zobrist) sind released. Kanonische Stärke ist der Symfix-Lauf, +52 Elo, nicht die v1.8-Zeile −269. M1.3 ist neutral (+35). **NNUE** ist verworfen (−132 Elo, n=80), Code und Daten sind entfernt. Mobility-Lever abgelehnt (chore #151).
- **H-P1 — PSQT für 9x9 zentrieren:** ↩️ **reverted 2026-07-31.**
  `buildCenteredPST` blieb als Experiment-Helper, Produktion nutzt wieder
  handgetunte Tabellen. Gate: `bench/ABSOLUTE_STRENGTH_BASELINE.md`
  (main+H-P1 5:10 vs v1.5.0; hand-tuned 6:5 vs H-P1).
- **Eröffnungsbuch erweitern** — ✅ v1.6.1: 71→2604 Positionen
  (Multi-Persönlichkeit + Elo-1100 Blunder-RNG; Trainer-Weiß: 1271 Positionen).
  - **Buch-Qualität gemessen (2026-07-20, #156):** `tools/book-eval.ts`
    verglich den Buch-Zug jeder Position mit den Engine-Top-Moves (depth 6,
    200 Stichproben) → **Top-1 16%, Top-3 42.5%, Top-5 62%, Eval-Loss 16.1cp.**
    Das Buch ist ein bewusstes **Vielfalt-Buch** (kein Engine-Optimum); nur
    16% Engine-Erstwahl sind erwartbar und designbedingt. ⏸️ **Geparkt:**
    eine Stärkungs-Nachbesserung würde den Vielfalt-Zweck (#146) torpedieren.
- **Daily Puzzle v1.1.0: Engine-Zugvorschläge + Varianten** — ✅ verifiziert
  (PR #121, E2E im echten Browser). Tutor-System liefert Top-Züge + PV-
  Varianten; im Puzzle-Modus via Hint-Button/`h` verfügbar.
- **Coverage:** war 82% Branches (Ziel 85%). Bei Projektumfang (7277 Branches)
  ist 85% mit vertretbarem Aufwand nicht erreichbar — _diminishing returns,
  daher kein hartes Ziel mehr. Gezielte Branch-Tests für gameController/
  aiController landed in v1.5.x (Branch 82.27%)._
