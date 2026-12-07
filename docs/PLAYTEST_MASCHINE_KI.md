# Maschinen-Baseline — vollständige Spiele

Stand: 2026-12-07 · 3 Partien Classic 9×9 · Weiß=Bot, Schwarz=KI

Aufruf: `node scripts/playtest-games.mjs --games 3 --vs-ai`

Das ist **kein menschlicher Playtest**. Der Bot spielt Weiß, die KI Schwarz; die Zahlen zeigen, ob Partien im Browser zu Ende gespielt werden, wie lange die KI rechnet und ob Konsolenfehler auftreten. Sie ersetzen keine Spielerdaten.

| #   | Züge |  Dauer | Ergebnis                              |
| --- | ---: | -----: | ------------------------------------- |
| 1   |  128 | 69.7 s | Unentschieden (Stellungswiederholung) |
| 2   |   83 | 44.8 s | Unentschieden (Stellungswiederholung) |
| 3   |  133 | 72.3 s | Unentschieden (Stellungswiederholung) |

**Züge gesamt:** 344 · **zu Ende gespielt:** 3/3 · **Konsolenfehler:** 0

**KI-Zeit:** Ø 996 ms, max 1060 ms · Difficulty: beginner

Keine Konsolenfehler.

## Grenzen des Bot

Der Bot hat kein Gedächtnis; Partien können durch Stellungswiederholung enden.
Das ist eine Eigenschaft des Bot, nicht des Spiels.
Die Zahlen messen Ablauf, Game-End-Flow und Stabilität — nicht Ausgang oder
Spielqualität. Für „Züge bis Matt“ braucht es Spieler, wie im Protokoll verdient.
