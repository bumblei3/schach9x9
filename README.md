# ♟️ Schach 9x9

[![CI Status](https://github.com/bumblei3/schach9x9/actions/workflows/ci.yml/badge.svg)](https://github.com/bumblei3/schach9x9/actions/workflows/ci.yml)

Eine Schachvariante auf einem 9×9-Brett mit neuen Figuren. Läuft im Browser, mit KI-Gegner, Kampagne und Tutor. Mit KI-Hilfe entwickelt.

## 🚀 Live Demo

Das Spiel ist live unter folgender Adresse verfügbar:
**[https://bumblei3.github.io/schach9x9/](https://bumblei3.github.io/schach9x9/)**

## 🌟 Features

- **9x9 Spielbrett**: Ein größeres Schlachtfeld für mehr strategische Möglichkeiten.
- **Neue Figuren**:
  - **Erzbischof**: Kombiniert die Zugmöglichkeiten von Läufer und Springer.
  - **Kanzler**: Kombiniert die Zugmöglichkeiten von Turm und Springer.
  - **Engel**: Eine mächtige Premium-Figur für fortgeschrittene Strategien.
- **Kampagnen-Modus**: Spiele durch verschiedene Level, sammle XP für deine Figuren und schalte mächtige Talente frei.
- **Talentbaum**: Individualisiere deine Armee mit spezialisierten Fähigkeiten (z.B. Veteran, Plünderer, Unaufhaltsam).
- **Setup-Phase & Upgrade-Modus**: Platziere deinen König strategisch und verbessere deine Armee dynamisch.
- **Optimierte KI mit adaptiver Zeitverwaltung**:
  - Alpha-Beta-Suche mit **LMR, Null-Move Pruning, Singular Extensions**
  - **Transposition Table** mit depth-preferred Replacement
  - **Move Ordering** mit MVV-LVA, Killer Moves, History Heuristic, **Threat Detection** (hängende Figuren, entdeckte Angriffe, X-Ray, Fesselungen, Königssicherheit)
  - **5 KI-Persönlichkeiten** (Ausgewogen, Aggressiv, Defensiv, Positionell, Der Fallensteller) mit individuellen Eval-Gewichten und Suchverhalten
  - **Adaptives Zeitmanagement**: dynamische Zeitallokation basierend auf Positions-Komplexität, Spielphase, Restzeit, Inkrement und Persönlichkeit
- **Engine Analyse Modus**: Echtzeit-Evaluation mit vertikaler Bar, Top-Züge inkl. PV-Varianten und Engine-Statistiken.
- **Zug-Qualitäts-Indikatoren**: Sofortiges Feedback auf Züge (Brilliant, Best, Blunder) mit visuellen Badges.
- **Tutor-System**: Echtzeit-Analyse und Verbesserungsvorschläge während des Spiels.
- **3D-Schlachtmodus**: Flüssige 3D-Grafik mit Three.js, inklusive Kampfanimationen und anpassbaren Skins.
- **PWA & Mobile Ready**: Installierbar, offline spielbar, **Touch-Drag-Support**, Safe-Area-Inset für Notched Devices (incl. `viewport-fit=cover`, sonst wären alle `env()`-Werte 0), Touch-Targets ≥ 44×44px.
- **Zweisprachige UI**: Deutsch und Englisch umschaltbar (Einstellungen → Sprache), die Wahl wird gespeichert. Deckt die komplette Schale ab — Menüs, Toasts, Tutor, Kampagnen-, Puzzle- und Analyse-Texte. Ein Audit-Test verlangt fuer jeden Schluessel eine Setzstelle, damit keine Ausgabe in der falschen Sprache stehen bleibt.
- **Detaillierte Statistiken**: Analyse von Gewinnraten, Zügen und Spieler-Genauigkeit.
- **TypeScript Strict Mode**: Das Projekt ist vollständig typisiert. Einzige Ausnahme ist ein dokumentiertes, per ESLint-Deaktivierung gekennzeichnetes `any` in `App.ts` (Delegat-Prototyping für 75+ dynamische Game-Methoden).

## 🧠 Technische Highlights

### KI-Engine (`js/aiEngine.ts`)

- **Alpha-Beta Pruning** mit **LMR** (Late Move Reductions, log-Formel), **Null-Move Pruning** (R=1), **Singular Extensions** (depth≥6, margin=100cp)
- **Iterative Deepening** mit **Aspiration Windows** + **IIR** (Internal Iterative Reduction, adaptive 0.5×–2.0× Fenster)
- **Transposition Table** (Zobrist Hashing, 1.048.576 Einträge, `TT_SIZE = 1 << 20`)
- **Move Ordering**: MVV-LVA + SEE, Killer Moves, History Heuristic, Counter Moves, **Threat-Bonus** (Checks, Angriffe, entdeckte Angriffe, X-Ray, Pin-Breaks, Königssicherheit)
- **Quiescence Search** mit MVV-LVA-Sortierung
- **Opening Book** (PGN-Import, Merge-Strategien, Eröffnungsnamen-Anzeige)
- **JS-Suche als primäre Engine** (kein WASM-Backend nötig — läuft überall ohne native Build-Tools)

### Engine-Version & Stärkungs-Hebel (v1.5.0)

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
[`STATUS.md`](STATUS.md) und [`bench/NEGATIVE_RESULTS.md`](bench/NEGATIVE_RESULTS.md).

**Regression-Gates** (müssen grün sein, bevor ein Hebel gemergt wird). Kanonische
Doku mit den exakten Aufrufen: [`bench/ABSOLUTE_STRENGTH_BASELINE.md`](bench/ABSOLUTE_STRENGTH_BASELINE.md).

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

### Persönlichkeiten (`js/ai/personalities.ts`)

| Name                  | Stil                        | Aggression | Zeit-Faktor | Risiko | Interner Typ |
| --------------------- | --------------------------- | ---------- | ----------- | ------ | ------------ |
| **Ausgewogen**        | Universell                  | 1.0        | 1.0         | 0.5    | NORMAL       |
| **Aggressiv**         | Taktisch, angriffslustig    | 1.5        | 1.2         | 0.8    | AGGRESSIVE   |
| **Defensiv**          | Solide, prophylaktisch      | 0.6        | 1.1         | 0.2    | SOLID        |
| **Positionell**       | Strategisch, langfristig    | 0.8        | 1.0         | 0.3    | SOLID        |
| **Der Fallensteller** | Trickreich, opportunistisch | 1.3        | 1.3         | 0.9    | AGGRESSIVE   |

### Adaptives Zeitmanagement (`js/ai/timeManagement.ts`)

- Dynamische Allokation basierend auf: Positions-Komplexität (Schläge, Checks, forcierte Züge), Spielphase (Eröffnung/Mittelspiel/Endspiel), Restzeit, Inkrement
- Persönlichkeits-Faktor: Aggressiv = 20% mehr Zeit, Defensiv = sparsamer
- **Notfall-Reserve** bei < 10s Restzeit (max 30% der Zeit, 1s Reserve)
- Eröffnungsbuch-Phase (≤ Zug 20) = minimaler Search
- Gegner-Zeitdruck: Schneller spielen wenn Gegner in Zeitnot

### 3D Rendering (`js/battleChess3D.ts`)

- **Transparent Overlay**: Nahtlose Integration der 3D-Ansicht
- **Procedural Models**: Alle Schachfiguren werden prozedural generiert (`js/pieces3D.js`)
- **Skin-System**: Classic, Modern, Pixel, Infernale, Wood, Neon, Minimalist (`js/pieces3D.ts`)
- **Animationen**: Weiche Übergänge, Capture-Effekte, Partikel-System

### Architektur (`js/App.ts`)

- **Modulare Struktur**: Klare Trennung von Verantwortlichkeiten
  - **App**: Lifecycle-Management und Initialisierung
  - **Game** (`gameEngine.ts`): Zentrale Spiellogik, Board-State, Phasen
  - **GameController** (`gameController.ts`): Spiele-Steuerung, Setup, Shop, Clock
  - **MoveController** (`moveController.ts`): Zug-Ausführung, Validierung, Undo/Redo
  - **AIController** (`aiController.ts`): KI-Steuerung, Analyse-Modus, Worker-Pool
  - **DOMHandler** (`ui/DOMHandler.ts`): DOM-Zugriff und Event-Listener
- **Vollständig typisiert**: ein dokumentiertes `any` im Produktionscode (`App.ts`, Delegat-Prototyping)

## 🧪 Qualitätssicherung & Testing

Das Projekt legt großen Wert auf Robustheit und Korrektheit. Mit **3404 Vitest-Tests in 290 Dateien** plus 50 Playwright-E2E-Specs (zuletzt 180 Faelle gruen, inklusive Touch-Drag, Touch-Zielgroessen, Offline-Runde, Share-/GIF-Export, A11y-Auffahrt ueber 26 Zustaende und dem Kampagnen-Smoke über alle 25 Kapitel) wird eine extrem hohe Stabilitaet gewaehrleistet. Jede Änderung wird durch eine CI-Pipeline (Linting, Testing, Strict Type Checking) verifiziert.

Das Projekt ist **TypeScript Strict Mode compliant** (0 Errors, ein dokumentiertes `any`).

| Kennzahl       | Wert                     | Quelle                              |
| -------------- | ------------------------ | ----------------------------------- |
| **Zeilen**     | **91,3 %** (11560/12665) | `npx vitest run --coverage`, `main` |
| **Branches**   | **80,4 %** (7471/9295)   | dito                                |
| **Funktionen** | 89,4 %                   | dito                                |

Die Modulaufschlüsselung (Engine, 3D, Regeln, UI) steht im CI-Step-Summary
des `test`-Jobs, nicht hier: eine Tabelle mit fünf harten Prozentzahlen
veraltet bei jeder Änderung und sagt nichts aus, was nachprüfbar ist.

Test-Suite Highlights:

- 3404 Vitest-Tests in 290 Dateien plus 50 Playwright-Specs, zuletzt 180 Faelle gruen
- Unit-, Integrations- und E2E-Tests (Playwright, Chromium)

## 📁 Projektstruktur

```
schach9x9/
├── css/                    # Styling (Modular: base, themes, layout, board, components…)
├── js/
│   ├── ai/                 # KI-Logik
│   │   ├── personalities.ts    # Persönlichkeits-Definitionen (Shared)
│   │   ├── timeManagement.ts   # Adaptives Zeitmanagement
│   │   ├── OpeningBook.ts      # Eröffnungsbuch
│   │   ├── transpositionTable.ts
│   │   └── ruleState.ts        # Regeln (Rochade/EP) je Stellung
│   ├── search.ts               # JS Alpha-Beta mit LMR, NMP, Singular Extensions…
│   ├── aiEngine.ts             # JS-Such-Engine (primär, kein WASM)
│   ├── assets/             # Statische Assets (Figuren SVGs)
│   ├── campaign/           # Kampagnen-System
│   ├── input/              # Eingabe-Handler
│   ├── modes/              # Spielmodi-Strategien
│   ├── move/               # Zugvalidierung und Ausführung
│   ├── effects/            # Visuelle Effekte
│   ├── tutor/              # Tutor-System und Analyse
│   ├── ui/                 # UI-Komponenten
│   │   ├── 3d/             # 3D-Engine
│   │   └── BoardRenderer.ts    # Board-Rendering + Touch-Support
│   ├── utils/              # Hilfsfunktionen (PGN, ErrorManager)
│   ├── gameEngine.ts       # Kern-Spiellogik
│   ├── gameController.ts   # Spiele-Steuerung
│   ├── moveController.ts   # Zug-Steuerung
│   ├── aiController.ts     # KI-Steuerung
│   ├── App.ts              # Hauptanwendungsklasse
│   └── evaluate.ts         # Zentrale Evaluation
├── tests/                  # Test-Suite (Unit, Integration, E2E)
└── index.html              # Einstiegspunkt
```

## 🚀 Installation & Start

### Voraussetzungen

- Node.js (v18+)
- NPM

### Schritte

1. **Repository klonen:** `git clone https://github.com/bumblei3/schach9x9.git`
2. **Abhängigkeiten installieren:** `npm install`
3. **Spiel starten:** `npm run dev` (Vite dev server)
4. **Build für Produktion:** `npm run build`

## 🛠️ Entwicklung & CI

Das Projekt nutzt einen modernen Entwicklungs-Workflow:

- **Tests ausführen:** `npm test`
- **Linting (ESLint):** `npm run lint`
- **Formatting (Prettier):** `npm run format`
- **CI-Check:** `npm run lint && npm test` — `npm run format:check` ist auf `main` nicht grün: 145 Dateien (55 unter `tests/`, 40 unter `js/`, 13 unter `tools/`, 13 unter `e2e/`, 6 unter `docs/`, 18 weitere) sind nicht prettier-sauber, ausschließlich Formatierung (`[warn]`). Parser-Fehler (`[error]`) gibt es keine mehr: Zwei verwaiste `</div>` am Ende von `index.html` (a.F. Zeile 1662/1669) sind entfernt — der Browser ignorierte sie still, das gerenderte DOM ist unverändert — und `tests/platform/htmlTagBalance.test.ts` sperrt die Tag-Balance an der Quelle. Formatiere daher gezielt die Dateien, die du anfasst, und lasse `npm run format` nicht über den ganzen Baum laufen (Details in [`CONTRIBUTING.md`](CONTRIBUTING.md))

Details zu Branches, Commit-Regeln, dem Verifikationsgate und den
Projektkonventionen: [`CONTRIBUTING.md`](CONTRIBUTING.md).

## 🗺️ Roadmap / In Arbeit

Aktuelle Planung: **[`docs/ROADMAP.md`](docs/ROADMAP.md)**.
Mess-Ist-Stand: [`STATUS.md`](STATUS.md). Nicht wiederholen: [`bench/NEGATIVE_RESULTS.md`](bench/NEGATIVE_RESULTS.md).

**Aktuell: v2.9.0** (2026-12-23; deutlich stärkerer Computergegner, Warnung vor Patt und Wiederholung, Weiterspielen in jedem Modus, Tutor warnt vor drohendem Matt, sonst nur bei echten Fehlern und nennt den Grund, übersichtlichere Fenster, davor in v2.6 behobene Regelfehler, aufgeräumte Oberfläche, fairere Kampagne nach Akten, besserer Eröffnungs-Trainer, eigener Spielstand) — M2 und M3 sind im Release, dazu Kreuz-Modus, 8×8-Upgrade-Karte, Akt IV (Kapitel 19–25), Tagespuzzle-Zugmarker und ein gemeinsamer Partieende-Weg für Matt, Zeitüberschreitung und Remis nach Regel. Die zweisprachige UI (Deutsch/Englisch) samt Wiederholen-Button und den Restgruppen aus PR #294 ist im Release; Safe-Area-Insets wirken seit `viewport-fit=cover` (#284), Touch-Drag und Touch-Zielgrößen sind e2e-geprüft (#282/#283), die Offline-Runde gegen die ausgelieferte `dist/` ebendso (`e2e/offline-pwa.spec.ts`). NNUE ist verworfen und entfernt (−132 Elo, n=80). Die Engine ist eingefroren. Was als Nächstes kommt, richtet sich nach dem Spielen.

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

**Nächste Schritte — Details in [`docs/ROADMAP.md`](docs/ROADMAP.md) und [`STATUS.md`](STATUS.md):**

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

## 💬 Feedback

Rückmeldung zu schach9x9 ist ausdrücklich erwünscht.
Fehler, Unklarheiten und Ideen kannst du als [GitHub-Issue](https://github.com/bumblei3/schach9x9/issues/new) schicken oder in den [Discussions](https://github.com/bumblei3/schach9x9/discussions) schreiben.

## 📌 Bekannte Einschränkungen / Offen

- **TypeScript 7:** läuft als Side-by-Side-Alias (`@typescript/native`, #214) — `tsc` nutzt TS 7, der Linter bleibt auf der TS-6-API (`typescript-eslint` v8). Nicht wieder als Blocker führen.
- **Multiplayer:** bewusst nicht geplant (Solo-Fokus).

## 📄 Lizenz

WTFPL – Do What The F*** You Want To Public License. Siehe [LICENSE](./LICENSE).

Figuren (Cburnett, Wikimedia Commons), die Schrift Outfit, three.js und gifenc haben eigene Lizenzen, siehe [THIRD-PARTY-NOTICES.txt](./public/THIRD-PARTY-NOTICES.txt).
