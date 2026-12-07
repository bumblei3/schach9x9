# Maschinen-Baseline — vollständige Spiele

Stand: 2026-12-07 · 5 Partien Classic 9×9 · Hotseat, beide Seiten Bot

Aufruf: `node scripts/playtest-games.mjs --games 5`

Das ist **kein menschlicher Playtest**. Ein Bot spielt beide Seiten; die Zahlen zeigen nur, ob Partien im Browser zu Ende gespielt werden, wie lang sie laufen und ob Konsolenfehler auftreten. Sie ersetzen keine Spielerdaten.

| #   | Züge |  Dauer | Ergebnis                              |
| --- | ---: | -----: | ------------------------------------- |
| 1   |   89 |  7.7 s | Unentschieden (Stellungswiederholung) |
| 2   |  105 | 12.1 s | Unentschieden (Stellungswiederholung) |
| 3   |   94 |  8.6 s | Unentschieden (Stellungswiederholung) |
| 4   |   75 |  6.7 s | Unentschieden (Stellungswiederholung) |
| 5   |  105 |  9.6 s | Unentschieden (Stellungswiederholung) |

**Züge gesamt:** 468 · **zu Ende gespielt:** 5/5 · **Konsolenfehler:** 0

Keine Konsolenfehler.

## Grenzen des Bot

Der Bot hat kein Gedächtnis; Partien können durch Stellungswiederholung enden.
Das ist eine Eigenschaft des Bot, nicht des Spiels.
Die Zahlen messen Ablauf, Game-End-Flow und Stabilität — nicht Ausgang oder
Spielqualität. Für „Züge bis Matt“ braucht es Spieler, wie im Protokoll verdient.
