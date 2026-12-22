// @vitest-environment node
/**
 * Tag-Balancestatik fuer index.html.
 *
 * Der Browser repariert ueberzaehlige schliessende Tags still (er ignoriert
 * ein `</div>` ohne offenen Wrapper), also sah das gerenderte DOM immer
 * korrekt aus und kein Snapshot/Axe/E2E-Test merkte etwas. Nur der
 * Prettier-HTML-Parser meldete den Fehler an der Quelle:
 * `SyntaxError: Unexpected closing tag "div"` — und die README tat das als
 * „Parser-Differenz" ab. Tatsaechlich standen am Dateiende zwei verwaiste
 * `</div>` (nach den Zugabe-Compat-Divs und nach dem Modul-Skript), fuer die
 * es keine Oeffnungen mehr gab; Stack-Rechnung ueber die Quelle findet sie,
 * das gerenderte DOM nicht.
 *
 * Dieser Test sperrt die Balance an der Quelle: kein Stray-Close, kein
 * Mismatch, leerer Stack am Dateiende. Inhalt von Kommentaren und
 * script/style-Bloecken wird ersetzt (Zeilenzahl bleibt erhalten), damit
 * Tag-Text darin nicht als Markup zaehlt.
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const lies = (p: string) => readFileSync(resolve(root, p), 'utf8');

// HTML-Void-Elemente brauchen kein schliessendes Tag.
const VOID = new Set([
  'area',
  'base',
  'br',
  'col',
  'embed',
  'hr',
  'img',
  'input',
  'link',
  'meta',
  'param',
  'source',
  'track',
  'wbr',
]);

interface TagEvent {
  /** Zeile in der Originaldatei (1-basiert). */
  line: number;
  closing: boolean;
  tag: string;
  selfClosing: boolean;
}

function tagEvents(html: string): TagEvent[] {
  const bereinigt = html
    .replace(/<!--[\s\S]*?-->/g, m => '\n'.repeat(m.split('\n').length - 1))
    .replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, m => '\n'.repeat(m.split('\n').length - 1));
  const events: TagEvent[] = [];
  const re = /<(\/?)([a-zA-Z][\w-]*)((?:[^>"']|"[^"]*"|'[^']*')*)(\/?)>/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(bereinigt)) !== null) {
    const [, slash, rawTag, attrs, selfSlash] = m;
    events.push({
      line: bereinigt.slice(0, m.index).split('\n').length,
      closing: slash === '/',
      tag: rawTag.toLowerCase(),
      selfClosing: selfSlash === '/' || attrs.trimEnd().endsWith('/'),
    });
  }
  return events;
}

describe('index.html Tag-Balance', () => {
  it('keine verwaisten oder falsch geschachtelten schliessenden Tags', () => {
    const fehler: string[] = [];
    const stack: { tag: string; line: number }[] = [];
    for (const ev of tagEvents(lies('index.html'))) {
      if (VOID.has(ev.tag)) continue;
      if (ev.closing) {
        const top = stack[stack.length - 1];
        if (!top) {
          fehler.push(`Zeile ${ev.line}: </${ev.tag}> ohne offene Oeffnung (stray close)`);
        } else if (top.tag === ev.tag) {
          stack.pop();
        } else {
          fehler.push(
            `Zeile ${ev.line}: </${ev.tag}> schliesst <${top.tag}> aus Zeile ${top.line}`
          );
          // Aufraeumen, damit Folgefehler nicht kausale Folgefehler verdecken.
          while (stack.length && stack[stack.length - 1].tag !== ev.tag) stack.pop();
          stack.pop();
        }
      } else if (!ev.selfClosing) {
        stack.push({ tag: ev.tag, line: ev.line });
      }
    }
    for (const rest of stack) {
      fehler.push(`<${rest.tag}> aus Zeile ${rest.line} nie geschlossen`);
    }
    expect(fehler, fehler.join('\n')).toEqual([]);
  });
});
