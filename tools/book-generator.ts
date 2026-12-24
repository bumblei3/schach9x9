import fs from 'fs';
import { PGNParser } from '../js/utils/PGNParser.js';
import { OpeningBook } from '../js/ai/OpeningBook.js';
import { Game, type GameMode } from '../js/gameEngine.js';

/**
 * Opening Book Generator
 * Usage: npx tsx tools/book-generator.ts [pgnFile] [outputFile]
 */

interface BookPosition {
  moves: Array<{
    from: { r: number; c: number };
    to: { r: number; c: number };
    weight: number;
    games: number;
  }>;
  seenCount: number;
}

interface BookData {
  positions: Record<string, BookPosition>;
  metadata: { version: string; generatedAt: string; mode: string };
}

const pgnFile = process.argv[2] || 'data/openings.pgn';
const outputFile = process.argv[3] || 'opening-book.json';
const mode = process.argv[4] || 'classic';

async function generateBook(): Promise<void> {
  console.log(`Reading PGN from ${pgnFile}...`);
  console.log(`Using mode: ${mode}`);

  if (!fs.existsSync(pgnFile)) {
    console.error(`File not found: ${pgnFile}`);
    return;
  }

  const pgnContent = fs.readFileSync(pgnFile, 'utf8');
  const parser = new PGNParser();
  const games = parser.parse(pgnContent) as unknown[];

  console.log(`Found ${games.length} games.`);

  let bookData: BookData = {
    positions: {},
    metadata: { version: '2.0', generatedAt: new Date().toISOString(), mode: mode },
  };

  // Atomic-ish read of existing book: try open/read once (no existsSync → read
  // TOCTOU). Missing file is fine (ENOENT → start fresh).
  try {
    const existing = fs.readFileSync(outputFile, 'utf8');
    bookData = JSON.parse(existing) as BookData;
    if (bookData.metadata && bookData.metadata.mode && bookData.metadata.mode !== mode) {
      console.warn(
        `Warning: Existing book has mode ${bookData.metadata.mode}, but we are generating for ${mode}. overwriting.`
      );
      bookData = {
        positions: {},
        metadata: { version: '2.0', generatedAt: new Date().toISOString(), mode: mode },
      };
    }
    console.log(`Loaded existing book with ${Object.keys(bookData.positions).length} positions.`);
  } catch (err) {
    const code = (err as NodeJS.ErrnoException)?.code;
    if (code !== 'ENOENT') {
      console.warn('Could not parse existing book, starting fresh.');
    }
  }

  const book = new OpeningBook(bookData);

  for (const gameData of games) {
    const gameEngine = new Game(15, mode as GameMode);

    const history = parser.replayGame((gameData as { moves: string[] }).moves, gameEngine);

    for (const item of history) {
      if (item.hash) {
        addMoveDirectly(
          book,
          item.hash,
          item.move as { from: { r: number; c: number }; to: { r: number; c: number } }
        );
      }
    }
  }

  recalcWeights(book);

  // Write via exclusive temp + rename to avoid partial/racy overwrite of the
  // live book path (mitigates file-system race / TOCTOU on output).
  const tmpOut = `${outputFile}.${process.pid}.${Date.now()}.tmp`;
  const payload = JSON.stringify((book as unknown as { data: BookData }).data, null, 2);
  fs.writeFileSync(tmpOut, payload, { encoding: 'utf8', flag: 'wx' });
  fs.renameSync(tmpOut, outputFile);
  console.log(
    `Book saved to ${outputFile}. Total positions: ${Object.keys((book as unknown as { data: BookData }).data.positions).length}`
  );
}

function addMoveDirectly(
  book: OpeningBook,
  hash: string,
  move: { from: { r: number; c: number }; to: { r: number; c: number } }
): void {
  const data = (book as unknown as { data: BookData }).data;
  if (!data.positions[hash]) {
    data.positions[hash] = { moves: [], seenCount: 0 };
  }
  const pos = data.positions[hash];
  pos.seenCount++;

  const existing = pos.moves.find(
    m =>
      m.from.r === move.from.r &&
      m.from.c === move.from.c &&
      m.to.r === move.to.r &&
      m.to.c === move.to.c
  );
  if (existing) {
    existing.games++;
  } else {
    pos.moves.push({ from: move.from, to: move.to, weight: 1, games: 1 });
  }
}

function recalcWeights(book: OpeningBook): void {
  const data = (book as unknown as { data: BookData }).data;
  for (const hash in data.positions) {
    const pos = data.positions[hash];
    const totalGames = pos.moves.reduce((sum: number, m) => sum + m.games, 0);
    pos.moves.forEach(m => {
      m.weight = Math.round((m.games / totalGames) * 100);
    });
    pos.moves.sort((a, b) => b.weight - a.weight);
  }
}

generateBook().catch(console.error);
