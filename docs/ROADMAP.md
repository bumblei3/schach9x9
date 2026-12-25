# schach9x9 — Roadmap

Stand: 2026-12-25 · v2.10.0 · Live: https://bumblei3.github.io/schach9x9/

Was als Nächstes kommt und was bewusst nicht. Ist-Stand und Zahlen stehen in
[`STATUS.md`](../STATUS.md), die erledigten Meilensteine M0–M6 in
[`archiv/ROADMAP-bis-v2.4.md`](archiv/ROADMAP-bis-v2.4.md).

## Ziel

**Poliertes Solo-Feenschach auf 9×9** mit einem Gegner, der sich stark anfühlt.
Erzbischof, Kanzler, Engel und Nachtreiter sind das Spiel, nicht Dekor. Tutor,
Puzzles und Kampagne erklären dieses Spiel, nicht nur 8×8-Matts.

## Als Nächstes

Nichts fest geplant. Die Reihenfolge richtet sich nach dem, was beim Spielen
auffällt.

## Geparkt

- **Schwarz in den Modi mit Einkauf** (Anheuern, Verbessern, Kreuz). Deren
  Aufbauphasen setzen voraus, dass Weiß zuerst kauft.
- **Playtest (#225)** mit eigenen Partien und drei Fremden, je 15 Minuten:
  [`PLAYTEST_PROTOCOL.md`](PLAYTEST_PROTOCOL.md). Zurzeit wird nicht öffentlich nach
  Testern gesucht.
- **Spielstärke neu messen.** Die Stockfish-Werte stammen von vor den
  Engine-Korrekturen vom 2026-12-22.
- Endspieltabellen für 8×8.

## Regeln für Engine-Änderungen

1. Die Engine ist eingefroren, nur Fehler werden behoben.
2. Ein Hebel, eine Messung: einzeln, mindestens 40 Partien, gleiche Flags.
3. Verworfenes nicht wiederholen: [`bench/NEGATIVE_RESULTS.md`](../bench/NEGATIVE_RESULTS.md).
4. 9×9 zuerst. 8×8 gegen Stockfish dient nur zum Eichen.

## Nicht tun

| Idee                                     | Warum nicht                           |
| ---------------------------------------- | ------------------------------------- |
| Multiplayer, Cloud-Sync                  | Es bleibt ein Solo-Spiel              |
| Bewertung nachstellen (Mobilität, Tempo) | In Messungen mit 40 Partien schwächer |
| Desktop-Hülle (Tauri)                    | Entfernt, das Spiel läuft im Browser  |
| NNUE                                     | −132 Elo, entfernt                    |
| Eröffnungsbuch auf Engine-Züge trimmen   | Das Buch soll Vielfalt liefern (#146) |
| Coverage-Ziel 85 % Branches              | Viel Aufwand, wenig Nutzen            |
| Fünfte Feenfigur                         | Die vier vorhandenen reichen          |
