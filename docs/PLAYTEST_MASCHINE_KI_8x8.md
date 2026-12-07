# Maschinen-Baseline — vollständige Spiele

Stand: 2026-12-07 · 3 Partien Standard 8×8 · Weiß=Bot, Schwarz=KI

Aufruf: `node scripts/playtest-games.mjs --games 3 --mode standard --vs-ai --difficulty expert --out PLAYTEST_MASCHINE_KI_8x8.md`

Das ist **kein menschlicher Playtest**. Der Bot spielt Weiß, die KI Schwarz; die Zahlen zeigen, ob Partien im Browser zu Ende gespielt werden, wie lange die KI rechnet und ob Konsolenfehler auftreten. Sie ersetzen keine Spielerdaten.

| #   | Züge |   Dauer | Ergebnis                              |
| --- | ---: | ------: | ------------------------------------- |
| 1   |   52 |  34.1 s | Schwarz gewinnt!                      |
| 2   |   48 |  31.2 s | Schwarz gewinnt!                      |
| 3   |  175 | 110.3 s | Unentschieden (Stellungswiederholung) |

**Züge gesamt:** 275 · **zu Ende gespielt:** 3/3 · **Konsolenfehler:** 0

**KI-Zeit:** Ø 1191 ms, max 1647 ms · Difficulty: expert

Keine Konsolenfehler.

## Grenzen des Bot

Der Bot hat kein Gedächtnis; Partien können durch Stellungswiederholung enden.
Das ist eine Eigenschaft des Bot, nicht des Spiels.
Die Zahlen messen Ablauf, Game-End-Flow und Stabilität — nicht Ausgang oder
Spielqualität. Für „Züge bis Matt“ braucht es Spieler, wie im Protokoll verdient.
