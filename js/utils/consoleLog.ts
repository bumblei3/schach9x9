/**
 * Merkt sich die letzten Warnungen und Fehler der Konsole für „Fehler melden“.
 *
 * Nur im Speicher: Nichts wird gespeichert oder verschickt, beim Neuladen ist
 * alles weg. Die Ausgabe in der Konsole bleibt unverändert.
 */

const LIMIT = 40;
const MAX_LINE_LENGTH = 300;

const lines: string[] = [];
let installed = false;

/** Die letzten Meldungen, älteste zuerst. */
export function recentConsoleLines(count = LIMIT): string[] {
  return lines.slice(-count);
}

export function installConsoleLog(target: Console = console): void {
  if (installed) return;
  installed = true;
  for (const method of ['warn', 'error'] as const) {
    const original = target[method];
    target[method] = (...args: unknown[]) => {
      remember(method === 'warn' ? 'WARN' : 'ERROR', args);
      original.apply(target, args);
    };
  }
  // Der eigene Logger gibt alles über console.log aus: `%c[WARN] 12:00:00.000`,
  // Stil, Meldung. Andere log-Zeilen sind für einen Fehlerbericht nur Rauschen.
  const log = target.log;
  target.log = (...args: unknown[]) => {
    const level = /^%c\[(WARN|ERROR)\]/.exec(String(args[0]))?.[1];
    if (level) remember(level, args.slice(2));
    log.apply(target, args);
  };
}

function remember(level: string, args: unknown[]): void {
  try {
    const time = new Date().toISOString().slice(11, 23);
    const text = args.map(describe).join(' ').replace(/\s+/g, ' ').trim();
    lines.push(`${time} ${level} ${text}`.slice(0, MAX_LINE_LENGTH));
    if (lines.length > LIMIT) lines.shift();
  } catch {
    // Das Mitschreiben darf das Spiel nie stören.
  }
}

function describe(value: unknown): string {
  if (value instanceof Error) {
    return value.stack?.split('\n').slice(0, 3).join(' | ') || value.message;
  }
  if (typeof value !== 'object' || value === null) return String(value);
  try {
    return JSON.stringify(value);
  } catch {
    return Object.prototype.toString.call(value); // z. B. zyklische Objekte
  }
}
