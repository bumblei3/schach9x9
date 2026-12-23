# ♟️ Schach 9x9

[![CI Status](https://github.com/bumblei3/schach9x9/actions/workflows/ci.yml/badge.svg)](https://github.com/bumblei3/schach9x9/actions/workflows/ci.yml)

Eine Schachvariante auf einem 9×9-Brett mit neuen Figuren. Läuft im Browser, mit KI-Gegner, Kampagne und Tutor. Mit KI-Hilfe entwickelt.

**Spielen: [bumblei3.github.io/schach9x9](https://bumblei3.github.io/schach9x9/)**

## 🌟 Was drin ist

**Neue Figuren**

| Figur           | Zieht wie                    |
| --------------- | ---------------------------- |
| **Erzbischof**  | Läufer und Springer          |
| **Kanzler**     | Turm und Springer            |
| **Engel**       | Dame und Springer            |
| **Nachtreiter** | Springer, mehrfach geradeaus |

**Spielmodi**

- **9×9 Classic** und **Standard 8×8**, mit Weiß oder Schwarz
- **Anheuern, Verbessern und Kreuz:** Armee vor der Partie kaufen, aufwerten oder auf dem Kreuz-Brett spielen
- **Kampagne:** 25 Kapitel in vier Akten und eine Endspiel-Schule. Figuren sammeln Erfahrung und lernen Talente
- **Puzzles**, dazu jeden Tag ein neues, und ein **Eröffnungs-Trainer**

**Helfer**

- **Tutor:** warnt vor groben Fehlern und drohendem Matt, gibt Tipps und nennt den Grund
- **Analyse:** Bewertung, beste Züge und Varianten. Eigene Fehler werden danach zu Aufgaben
- **Computergegner** in fünf Stufen und mit fünf Spielweisen

**Außerdem:** Partien nach dem Schließen fortsetzen, 3D-Ansicht, PGN-Export, Stellung teilen, Deutsch und Englisch, am Handy bedienbar, installierbar und offline spielbar.

## 🚀 Lokal starten

Node.js 24, wie in der CI.

```bash
git clone https://github.com/bumblei3/schach9x9.git
cd schach9x9
npm ci
npm run dev
```

| Zweck                 | Befehl                              |
| --------------------- | ----------------------------------- |
| Unit-Tests            | `npm test`                          |
| Typen und Stil prüfen | `npm run typecheck`, `npm run lint` |
| Build                 | `npm run build`                     |

Browser-Tests, Commit-Regeln und Ablauf bis zum Merge: [`CONTRIBUTING.md`](CONTRIBUTING.md).

## 🧠 Technik

TypeScript im Strict Mode, ohne UI-Framework. Vite baut, Three.js zeichnet die 3D-Ansicht. Getestet wird mit Vitest und Playwright, jeder Merge auf `main` geht nach grüner CI live.

**Engine:** Alpha-Beta-Suche in Web Workern, ohne WASM. Mit Iterative Deepening, Transposition Table, Late Move Reductions, Null-Move Pruning, Singular Extensions und Quiescence Search. Sie ist eingefroren, nur Fehler werden behoben. Gemessene Stärke steht in [`STATUS.md`](STATUS.md), der Messaufbau in [`bench/ABSOLUTE_STRENGTH_BASELINE.md`](bench/ABSOLUTE_STRENGTH_BASELINE.md).

```
index.html              Einstiegspunkt
css/                    Styling
js/
├── App.ts              Start und Lebenszyklus
├── gameEngine.ts       Spielzustand und Phasen
├── gameController.ts   Ablauf, Aufbau, Shop, Uhr
├── moveController.ts   Züge, Rückgängig, Wiederholen
├── aiController.ts     KI-Züge, Analyse, Worker
├── search.ts           Suche
├── evaluate.ts         Bewertung einer Stellung
├── i18n.ts             Texte, Deutsch und Englisch
├── ai/                 Zuggenerator, Eröffnungsbuch, Spielweisen, Zeiteinteilung
├── campaign/           Missionen, Talente, Fortschritt
├── modes/              Spielmodi
├── move/               Zugprüfung und Ausführung
├── tutor/              Tipps, Warnungen, Nachbesprechung
└── ui/                 Oberfläche, 3D in ui/3d/
tests/                  Unit-Tests
e2e/                    Browser-Tests
bench/, tools/          Messungen und Werkzeuge
```

## 📚 Mehr

- [`STATUS.md`](STATUS.md): Ist-Stand, Testzahlen, Versionen
- [`docs/ROADMAP.md`](docs/ROADMAP.md): was als Nächstes kommt und was nicht
- [`CHANGELOG.md`](CHANGELOG.md): Änderungen je Version
- [`bench/NEGATIVE_RESULTS.md`](bench/NEGATIVE_RESULTS.md): was die Engine nicht stärker machte

## 💬 Feedback

Rückmeldung zu schach9x9 ist ausdrücklich erwünscht.
Fehler, Unklarheiten und Ideen kannst du als [GitHub-Issue](https://github.com/bumblei3/schach9x9/issues/new) schicken oder in den [Discussions](https://github.com/bumblei3/schach9x9/discussions) schreiben.

## 📄 Lizenz

WTFPL – Do What The F*** You Want To Public License. Siehe [LICENSE](./LICENSE).

Figuren (Cburnett, Wikimedia Commons), die Schrift Outfit, three.js und gifenc haben eigene Lizenzen, siehe [THIRD-PARTY-NOTICES.txt](./public/THIRD-PARTY-NOTICES.txt).
