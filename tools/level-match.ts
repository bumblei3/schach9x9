/**
 * level-match.ts — Spielstufen gegeneinander, oder alte gegen neue Engine.
 *
 *   npm run match:levels -- medium:hard
 *   npm run match:levels -- easy:medium medium:hard --openings=20 --minutes=5
 *   npm run match:levels -- hard:hard --old=../schach9x9-alt
 *
 * `A:B` lässt Stufe A gegen Stufe B spielen, `random` zieht zufällig. Mit `--old`
 * kommt A aus dem anderen Projektordner (z. B. `git worktree add ../schach9x9-alt main`).
 *
 * Jede Seite rechnet in einem eigenen Worker mit eigenem Suchspeicher und demselben
 * Weg wie im Spiel (`getBestMoveDetailed`, absichtliche Fehler, Stellungen der
 * Partie). Jede Eröffnung wird zweimal gespielt, mit getauschten Farben.
 */

import { availableParallelism } from 'node:os';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';
import type { IntBoard } from '../js/evaluate.js';
import type { Move, RuleState } from '../js/ai/MoveGenerator.js';

type Side = 'white' | 'black';
type Ending = 'matt' | 'patt' | 'wiederholung' | 'zuglimit' | 'kein Zug';

interface Turn {
  board: Int8Array;
  side: Side;
  moveNumber: number;
  history: string[];
}
interface Reply {
  move: Pick<Move, 'from' | 'to' | 'promotion'> | null;
  ms: number;
}
interface GameRecord {
  /** Punkte der zweiten Stufe: 1, 0,5 oder 0. */
  score: number;
  /** Materialvorsprung der zweiten Stufe am Ende, in Bauern. */
  lead: number;
  ending: Ending;
  ms: [number, number];
  moves: [number, number];
  slowest: [number, number];
}

const ROOT = resolve(import.meta.dirname, '..');
const NO_CASTLING: RuleState = { castling: 0, ep: -1 };
const MAX_PLIES = 200;
const OPENING_PLIES = 6;
/** Ab diesem Vorsprung sollte eine Seite gewinnen. */
const CLEAR_LEAD = 4;

const load = <T>(root: string, file: string): Promise<T> =>
  import(pathToFileURL(resolve(root, file)).href) as Promise<T>;

// --- Eine Seite -------------------------------------------------------------

async function runSide(root: string, level: string): Promise<void> {
  const quiet = (): void => {};
  Object.assign(console, { info: quiet, debug: quiet, warn: quiet });
  const engine = await load<typeof import('../js/aiEngine.js')>(root, 'js/aiEngine.ts');
  const config = await load<typeof import('../js/config.js')>(root, 'js/config.ts');
  const gen = await load<typeof import('../js/ai/MoveGenerator.js')>(
    root,
    'js/ai/MoveGenerator.ts'
  );
  config.setBoardVariant(config.BOARD_VARIANTS.SCHACH9X9);

  const depths: Record<string, number> = config.AI_DEPTH_CONFIG;
  const depth = depths[level];
  // Ältere Stände kennen AI_MISTAKES noch nicht.
  const mistakes: Record<string, { chance: number; maxLoss: number }> = config.AI_MISTAKES ?? {};
  const mistake = mistakes[level];
  if (level !== 'random' && !depth) throw new Error(`Unbekannte Stufe: ${level}`);

  parentPort!.on('message', async ({ board, side, moveNumber, history }: Turn) => {
    const start = performance.now();
    gen.setRules(NO_CASTLING);
    const legal = gen.getAllLegalMoves(board, side);
    let move: Reply['move'] = null;
    if (level === 'random') {
      move = legal[Math.floor(Math.random() * legal.length)];
    } else {
      const slip = mistake && Math.random() < mistake.chance;
      const result =
        (slip &&
          (await engine.getPlausibleMistake(board as never, side, mistake.maxLoss, NO_CASTLING))) ||
        (await engine.getBestMoveDetailed(
          board as never,
          side,
          depth,
          { personality: 'BALANCED', maxDepth: depth },
          moveNumber,
          NO_CASTLING,
          history
        ));
      if (result?.move) {
        const { from, to } = result.move;
        // Die Umwandlung in eine Dame steht in der Zugliste zuerst.
        move = legal.find(m => m.from === from.r * 9 + from.c && m.to === to.r * 9 + to.c) ?? null;
      }
    }
    parentPort!.postMessage({ move, ms: performance.now() - start } satisfies Reply);
  });
}

// --- Partien ----------------------------------------------------------------

function ask(worker: Worker, turn: Turn): Promise<Reply> {
  return new Promise((done, fail) => {
    worker.once('error', fail);
    worker.once('message', (reply: Reply) => {
      worker.off('error', fail);
      done(reply);
    });
    worker.postMessage(turn);
  });
}

function seededRandom(seed: number): () => number {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const option = (name: string, fallback: string): string =>
    args.find(a => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
  const pairs = args.filter(a => !a.startsWith('--')).map(a => a.split(':'));
  if (pairs.length === 0 || pairs.some(p => p.length !== 2)) {
    console.error('Aufruf: npm run match:levels -- STUFE:STUFE … [--openings=10] [--minutes=5]');
    console.error('        [--jobs=N] [--seed=1] [--old=ORDNER]');
    process.exit(2);
  }
  const openings = Number(option('openings', '10'));
  const deadline = Date.now() + Number(option('minutes', '5')) * 60_000;
  // Pro Partie rechnet immer nur eine Seite. Ein Viertel der Kerne bleibt frei,
  // damit die Zugzeiten stimmen.
  const jobs = Number(
    option('jobs', String(Math.max(1, Math.floor(availableParallelism() * 0.75))))
  );
  const seed = Number(option('seed', '1'));
  const old = option('old', '');

  const { positionKey } = await import('../js/aiEngine.js');
  const { BOARD_VARIANTS, setBoardVariant } = await import('../js/config.js');
  const { getAllLegalMoves, isInCheck, makeMove, setRules } =
    await import('../js/ai/MoveGenerator.js');
  const def = await import('../js/ai/BoardDefinitions.js');
  setBoardVariant(BOARD_VARIANTS.SCHACH9X9);

  const color = { white: def.COLOR_WHITE, black: def.COLOR_BLACK };
  const other = (side: Side): Side => (side === 'white' ? 'black' : 'white');
  const values: Record<number, number> = {
    [def.PIECE_PAWN]: 1,
    [def.PIECE_KNIGHT]: 3,
    [def.PIECE_BISHOP]: 3,
    [def.PIECE_ROOK]: 5,
    [def.PIECE_QUEEN]: 9,
    [def.PIECE_ARCHBISHOP]: 7,
  };
  const material = (board: IntBoard): number =>
    board.reduce((sum, p) => {
      const value = values[p & def.TYPE_MASK] ?? 0;
      return sum + ((p & def.COLOR_MASK) === def.COLOR_WHITE ? value : -value);
    }, 0);

  /** Grundstellung nach ein paar zufälligen Zügen ohne Schlagen. */
  function openingBoard(number: number): Int8Array {
    const random = seededRandom(seed * 1000 + number);
    const back = [
      def.PIECE_ROOK,
      def.PIECE_KNIGHT,
      def.PIECE_BISHOP,
      def.PIECE_QUEEN,
      def.PIECE_KING,
      def.PIECE_BISHOP,
      def.PIECE_KNIGHT,
      def.PIECE_ROOK,
      def.PIECE_ARCHBISHOP,
    ];
    retry: for (;;) {
      const board = new Int8Array(81);
      back.forEach((piece, col) => {
        board[col] = def.COLOR_BLACK | piece;
        board[9 + col] = def.COLOR_BLACK | def.PIECE_PAWN;
        board[63 + col] = def.COLOR_WHITE | def.PIECE_PAWN;
        board[72 + col] = def.COLOR_WHITE | piece;
      });
      let side: Side = 'white';
      for (let i = 0; i < OPENING_PLIES; i++) {
        setRules(NO_CASTLING);
        const quietMoves = getAllLegalMoves(board, side).filter(m => !board[m.to]);
        // Schon matt oder nur Schlagzüge: neue Eröffnung.
        if (quietMoves.length === 0) continue retry;
        makeMove(board, quietMoves[Math.floor(random() * quietMoves.length)]);
        side = other(side);
      }
      if (!isInCheck(board, def.COLOR_WHITE)) return board;
    }
  }

  async function playGame(
    levels: string[],
    opening: number,
    swapped: boolean
  ): Promise<GameRecord | null> {
    const workers = levels.map(
      (level, i) =>
        new Worker(new URL(import.meta.url), {
          execArgv: ['--import', 'tsx', '--no-warnings'],
          workerData: { root: i === 0 && old ? resolve(old) : ROOT, level },
        })
    );
    const board = openingBoard(opening);
    const history: string[] = [];
    const seen = new Map<string, number>();
    const record: GameRecord = {
      score: 0.5,
      lead: 0,
      ending: 'zuglimit',
      ms: [0, 0],
      moves: [0, 0],
      slowest: [0, 0],
    };
    let side: Side = 'white';
    try {
      for (let ply = 0; ply < MAX_PLIES; ply++) {
        if (Date.now() > deadline) return null;
        const player = (side === 'white') === swapped ? 1 : 0;
        setRules(NO_CASTLING);
        const legal = getAllLegalMoves(board, side);
        if (legal.length === 0) {
          const mate = isInCheck(board, color[side]);
          record.ending = mate ? 'matt' : 'patt';
          if (mate) record.score = player === 0 ? 1 : 0;
          break;
        }
        const key = positionKey(board);
        const count = (seen.get(side + key) ?? 0) + 1;
        seen.set(side + key, count);
        history.push(key);
        if (count >= 3) {
          record.ending = 'wiederholung';
          break;
        }
        const reply = await ask(workers[player], {
          board,
          side,
          history,
          moveNumber: (OPENING_PLIES + ply) >> 1,
        });
        record.ms[player] += reply.ms;
        record.moves[player]++;
        record.slowest[player] = Math.max(record.slowest[player], reply.ms);
        const { move } = reply;
        const played = move && legal.find(m => m.from === move.from && m.to === move.to);
        if (!played) {
          record.ending = 'kein Zug';
          break;
        }
        setRules(NO_CASTLING);
        makeMove(board, played);
        side = other(side);
      }
      record.lead = material(board) * (swapped ? 1 : -1);
      return record;
    } finally {
      await Promise.all(workers.map(w => w.terminate()));
    }
  }

  const queue = pairs.flatMap((levels, pair) =>
    Array.from({ length: openings * 2 }, (_, i) => ({
      levels,
      pair,
      opening: i >> 1,
      swapped: i % 2 === 1,
    }))
  );
  // Reihum aus allen Paarungen, damit bei knapper Zeit keine leer ausgeht.
  queue.sort((a, b) => a.opening - b.opening || a.pair - b.pair);
  const results: GameRecord[][] = pairs.map(() => []);
  await Promise.all(
    Array.from({ length: Math.min(jobs, queue.length) }, async () => {
      for (let job = queue.shift(); job && Date.now() < deadline; job = queue.shift()) {
        const record = await playGame(job.levels, job.opening, job.swapped);
        if (record) results[job.pair].push(record);
      }
    })
  );
  pairs.forEach(([a, b], i) => report(old ? `${a} (alt)` : a, b, results[i], openings * 2));
}

function report(a: string, b: string, games: GameRecord[], planned: number): void {
  console.log(`\n${a} gegen ${b}: ${games.length} von ${planned} Partien fertig`);
  if (games.length === 0) return;
  const n = games.length;
  const share = (count: number, of: number): string => `${Math.round((100 * count) / of)} %`;
  const mean = games.reduce((sum, g) => sum + g.score, 0) / n;
  const error = Math.sqrt(games.reduce((sum, g) => sum + (g.score - mean) ** 2, 0)) / n;
  const count = (score: number): number => games.filter(g => g.score === score).length;
  const clear = games.filter(g => g.score !== 0.5 || Math.abs(g.lead) >= CLEAR_LEAD);
  const endings = new Map<string, number>();
  for (const g of games) endings.set(g.ending, (endings.get(g.ending) ?? 0) + 1);
  console.log(`  ${b}: ${count(1)} Siege, ${count(0.5)} Remis, ${count(0)} Niederlagen`);
  console.log(`  Punkte ${b}: ${share(mean, 1)} ± ${Math.round(196 * error)}`);
  if (clear.length > 0) {
    const won = clear.filter(g => g.score !== 0.5).length;
    console.log(
      `  Klarer Vorsprung gewonnen: ${won} von ${clear.length} (${share(won, clear.length)})`
    );
  }
  console.log(`  Ende: ${[...endings].map(([ending, c]) => `${ending} ${c}`).join(', ')}`);
  for (const [i, name] of [a, b].entries()) {
    const ms = games.reduce((sum, g) => sum + g.ms[i], 0);
    const moves = games.reduce((sum, g) => sum + g.moves[i], 0);
    const slowest = Math.max(...games.map(g => g.slowest[i]));
    console.log(
      `  Zeit ${name}: Ø ${(ms / moves / 1000).toFixed(2)} s, längster Zug ${(slowest / 1000).toFixed(1)} s`
    );
  }
  if (n < planned) console.log('  Hinweis: Lange Partien fehlen, das Ergebnis kann verzerrt sein.');
}

if (isMainThread) await main();
else await runSide(workerData.root, workerData.level);
