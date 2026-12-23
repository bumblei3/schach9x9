/**
 * Wie oft stand `key` schon auf dem Brett, mit derselben Seite am Zug wie nach dem nächsten Zug?
 * Die Schlüssel nennen die Seite nicht. Sie wechselt aber mit jedem Eintrag.
 */
export function timesSeen(history: readonly string[], key: string): number {
  let count = 0;
  for (let i = history.length - 2; i >= 0; i -= 2) if (history[i] === key) count++;
  return count;
}
