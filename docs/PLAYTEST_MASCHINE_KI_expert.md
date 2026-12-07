# Maschinen-Baseline — vollständige Spiele

Stand: 2026-12-07 · 5 Partien Classic 9×9 · Weiß=Bot, Schwarz=KI

Aufruf: `node scripts/playtest-games.mjs --games 5 --vs-ai --difficulty expert --out PLAYTEST_MASCHINE_KI_expert.md`

Das ist **kein menschlicher Playtest**. Der Bot spielt Weiß, die KI Schwarz; die Zahlen zeigen, ob Partien im Browser zu Ende gespielt werden, wie lange die KI rechnet und ob Konsolenfehler auftreten. Sie ersetzen keine Spielerdaten.

| #   | Züge |  Dauer | Ergebnis                              |
| --- | ---: | -----: | ------------------------------------- |
| 1   |   42 | 33.1 s | Schwarz gewinnt!                      |
| 2   |   58 | 43.0 s | Unentschieden (Stellungswiederholung) |
| 3   |    4 |  3.7 s | Schwarz gewinnt!                      |
| 4   |   44 | 36.3 s | Schwarz gewinnt!                      |
| 5   |   32 | 23.1 s | Schwarz gewinnt!                      |

**Züge gesamt:** 180 · **zu Ende gespielt:** 5/5 · **Konsolenfehler:** 0

**KI-Zeit:** Ø 1456 ms, max 2613 ms · Difficulty: expert

Keine Konsolenfehler.

## Grenzen des Bot

Der Bot hat kein Gedächtnis; Partien können durch Stellungswiederholung enden.
Das ist eine Eigenschaft des Bot, nicht des Spiels.
Die Zahlen messen Ablauf, Game-End-Flow und Stabilität — nicht Ausgang oder
Spielqualität. Für „Züge bis Matt“ braucht es Spieler, wie im Protokoll verdient.
