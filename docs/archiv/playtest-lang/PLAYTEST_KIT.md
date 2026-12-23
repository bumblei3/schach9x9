# Playtest-Kit — Einladung, Ablauf, Auswertung

> Archiviert am 2026-12-23, wird nicht mehr gepflegt. Es gilt [`PLAYTEST_PROTOCOL.md`](../../PLAYTEST_PROTOCOL.md).

Stand: 2026-12-10 · Ergänzt [`PLAYTEST_PROTOCOL.md`](PLAYTEST_PROTOCOL.md) und
[`PLAYTEST_BOBLATT.md`](PLAYTEST_BOBLATT.md). Das Protokoll sagt _warum_ und _was
gemessen wird_, dieses Blatt ist die operative Hälfte: wie man Spieler
einlädt, wie die 2× 30 Min ablaufen und wie die Blätter zu einer Entscheidung
werden.

## 1. Einladung (copy-paste)

> **Testest du 30 Minuten Schach 9×9?**
>
> Ich baue ein Schachspiel auf 9×9 mit eigenen Figuren (Erzbischof, Kanzler,
> Engel, Nachtreiter) und will vor dem nächsten Schritt wissen, ob es beim
> Spielen auch _spaßig_ bleibt — nicht nur ob es funktioniert.
>
> Du spielst zwei Durchgänge à 30 Minuten gegen die KI, solo, im Browser.
> Kein Account, keine Installation, keine Aufnahme. Am Ende füllst du ein
> kurzes Blatt aus (Zeilen, Sätze, keine Umschreibungspflicht). Nach jeder
> Partie fragt das Spiel nach 1–5 Sternen; am Ende tippst du auf
> „Rückmeldungen kopieren“ und schickst mir den Text.
>
> Was ich konkret wissen will:
>
> - Hält Akt IV (Kapitel 19–25, Mattaufgaben) in 2× 30 Min?
> - Fühlt sich die KI an, wie du sie erwartest — nicht stärker/schwächer als nötig?
> - Was stört dich, ohne dass es ein Bug ist?
>
> Zeitfenster: [ZONE A] oder [ZONE B], jeweils ca. 45 Min inkl. Ausfüllen.
> Wenn du magst, spielst du direkt auf der Live-Seite — sonst schicke ich dir
> den Build. Antwort einfach mit einem der beiden Zeitfenster.
>
> Datenschutz: nur das ausgefüllte Blatt und dein Feedback. Keine Login-Daten,
> keine Telemetrie. Du entscheidest, was du schreibst; „nahm nicht teil" ist
> auch eine gültige Antwort.

Kurzfassung für Discord/Forum (3 Zeilen):

> 30 Min Schach 9×9 testen? 2× 30 Min gegen die KI, danach 10 Min Blatt.
> Kein Account, kein Install. Zwei Zeitfenster: [A] / [B]. Interesse? Antwort.

## 2. Vorher (Gastgeber)

1. **Build liefern, nicht Dev-Server.** `npm ci && npm run build`, dann
   `npx http-server dist -p 3000 -s -c-1`. Die Live-URL nur, wenn sie exakt
   diesen Stand ist.
2. **Baseline einmal laufen lassen.** E2E-Suite mit `--workers=8` (aktuell
   159 Tests) plus Live-Sweep — ein Konsolenfehler ist im Playtest ein neuer
   Befund, kein Rauschen. Für den Spielablauf zusätzlich
   `npm run playtest:games` (5 vollständige Bot-Partien, schreibt
   `docs/PLAYTEST_MASCHINE.md`). Gegen die KI zusätzlich
   `npm run playtest:games -- --vs-ai --games 3` (schreibt
   `docs/PLAYTEST_MASCHINE_KI.md` und misst die KI-Zeit).
3. **Blatt vorbereiten:** `PLAYTEST_BOBLATT.md` ausdrucken oder als Text
   kopieren. Pro Spieler eine Kopie.
4. **Timer bereit:** zwei Blöcke à 30 Min, plus 10 Min Ausfüllen.

## 3. Ablauf der Sitzung

Typisch: 2× 30 Min Spiel, dazwischen 5 Min Pause, danach 10 Min Blatt.
Bei zwei Spielern parallel: je ein Gerät, getrennte Räume oder getrennte
Calls.

| Zeit      | Was                                                                                                                         | Was der Gastgeber macht                                                                      |
| --------- | --------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| 0–5 Min   | Begrüßung, Ziel erklären: „Ich will, dass du ehrlich aufgibst, wenn du aufgeben willst."                                    | Kein Tutorial, keine Tipps. Blatt zeigen.                                                    |
| 5–15 Min  | Runde 1: Classic 9×9, bis Matt/Patt/Ende oder 15 Min                                                                        | Zuschauen, nicht unterbrechen. Nur bei Blockaden fragen: „Was hältst du gerade für wichtig?" |
| 15–20 Min | Pause                                                                                                                       | Blatt-Abschnitt 1–2 mitschreiben, falls nicht direkt erledigt.                               |
| 20–30 Min | Runde 2: Standard 8×8 (Baseline)                                                                                            | Wie oben.                                                                                    |
| 30–45 Min | Kampagne Akt IV, Kapitel 19–25, max. 15 Min pro Kapitel; danach Daily/Setup, optional 3D/GIF                                | Beobachten, wo gestoppt wird. Nicht retten.                                                  |
| 45–55 Min | Blatt vollständig: vier offene Fragen, KI-Regel-Check, Hunger, Wiederholen                                                  | Erst fragen, dann gemeinsam abarbeiten.                                                      |
| 55–60 Min | Kurzes Gespräch: „Was hast du gespürt?", „Wann wolltest du aufgeben?", „Was hat dich am meisten gestört?", „Was fehlt dir?" | Wörtlich notieren, nicht zusammenfassen.                                                     |

Regeln für die Durchführung:

- **Nicht helfen.** Kein Tipp, keine Erklärung der Figuren, außer der Spieler
  fragt nach einer Regel — dann antworten, aber notieren, dass es war.
- **Keine Erwartungen nennen.** Nicht „Akt IV ist neu", nicht „die KI soll
  stark sein".
- **Abbruch ist Daten.** Wer nach 10 Min aufgibt, wird notiert — das ist kein
  Scheitern des Spielers.
- **Konsolen-Meldungen** sammeln, falls der Spieler sie sieht; eigene
  Beobachtungen mit Zeitstempel.
- **Sterne nicht überspringen lassen:** Nach jeder Partie kurz bewerten
  (das Spielende-Fenster fragt). Am Ende tippt der Spieler auf
  „Rückmeldungen kopieren“ und schickt den Text; er kommt neben das Blatt.
- Nach der Sitzung: echte Fehler sofort als Issue mit `playtest`-Label,
  nicht ins Blatt.

## 4. Auswertung

Pro Spieler eine Zeile in [`PLAYTEST_ERGEBNISSE.md`](../../PLAYTEST_ERGEBNISSE.md),
wie im Blatt vorgegeben, dazu der kopierte Sterne-Text (Durchschnitt je
Modus, Kommentare wörtlich). Erst ab **drei** Blättern Muster bilden:

| Beobachtung                           | Was es bedeutet                  | Nächster Schritt                              |
| ------------------------------------- | -------------------------------- | --------------------------------------------- |
| Störung bei ≥ 2 Spielern              | echter Reiz, kein Einzelfall     | gezielter Merge, bevor neuer Content          |
| Kapitel-Abschluss < 50 % in 2× 30 Min | Akt IV zu schwer oder zu leer    | Schwierigkeit/Tutor prüfen, nicht Kapitel 26  |
| „Zu leicht"/Hunger < 3                | Akt IV hält nicht                | Aufgabenform prüfen (Matt-in-1 vs. Situation) |
| Mal-Warnungen > 2 pro Partie          | Coach meldet zu viel oder falsch | Warndialog kalibrieren (wie #221/#222)        |
| „Wieder spielen" < 4                  | Motivationsproblem, nicht Bug    | Erst Umfrage, keine Feature-Annahme           |

Regel: **Ein Blatt ist Anekdote, drei Blätter sind Daten.** Bis dahin keine
Content-Gerüste und keine Engine-Hebel. Ein echter Fehler bleibt natürlich
sofort drin — der ist kein Playtest-Signal.

## 5. Was das Kit nicht leistet

Es ersetzt keinen Automaten: ein Bot spielt Züge, aber er sagt nichts über
Spaß, Verständnis oder Aufgeben. Der Automate-Baseline-Check dient nur dazu,
vor der Sitzung sicherzustellen, dass die Seite ohne Konsolenfehler lädt.
