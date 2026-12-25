/**
 * Modul für das Rendern des Schachbretts.
 * @module BoardRenderer
 */
import { isAiTurn, isBoardFlipped } from '../playerSide.js';
import { BOARD_SIZE, PHASES, PIECE_VALUES, isBlockedCell } from '../config.js';
import { debounce } from '../utils.js';
import { particleSystem, floatingTextManager, shakeScreen } from '../effects.js';
import { updateLastMoveArrow, clearArrows } from './ArrowRenderer.js';
import type { Piece, Player, PieceType, Square, GameLike } from '../types/core.js';
import { campaignManager } from '../campaign/CampaignManager.js';
import { learnedTalentNames } from '../campaign/learnedTalents.js';
import { PIECE_SVGS } from '../assets/pieces/index.js';
import { DRAG_IMAGE_HIDDEN_OFFSET } from '../constants.js';
import { t } from '../i18n.js';
import { afterDom, everyDom } from '../domTimer.js';
import { updatePieceHint } from './PieceHint.js';

function spokenPiece(type: string, color: string): string {
  const piece = t(`piece.${type}` as Parameters<typeof t>[0]);
  const feminine = type === 'q';
  const key =
    color === 'white'
      ? feminine
        ? 'board.spokenWhiteFem'
        : 'board.spokenWhiteMasc'
      : feminine
        ? 'board.spokenBlackFem'
        : 'board.spokenBlackMasc';
  return t(key, { piece });
}

function pieceAriaLabel(
  c: number,
  r: number,
  size: number,
  type: string,
  color: string,
  talents: string[] = []
): string {
  const file = String.fromCharCode(97 + c);
  const rank = size - r;
  const talentSuffix = talents.length ? `, ${talents.join(', ')}` : '';
  return `${file}${rank}: ${spokenPiece(type, color)}${talentSuffix}`;
}

// Touch-Drag state (module-level for cross-cell touch handling)
let touchDragElement: HTMLElement | null = null;
let touchDragOrigin: { r: number; c: number; cellSize: number } | null = null;
let touchDragValidMoves: Square[] = [];

/**
 * Visual feedback for illegal drop/click targets (no import from ui.ts — avoids cycles).
 */
function showInvalidDropFeedback(toR: number, toC: number, fromR: number, fromC: number): void {
  const toCell = document.querySelector(`.cell[data-r="${toR}"][data-c="${toC}"]`);
  if (toCell) {
    toCell.classList.remove('invalid-move');
    void (toCell as HTMLElement).offsetWidth;
    toCell.classList.add('invalid-move');
    afterDom(() => toCell.classList.remove('invalid-move'), 550);
  }
  const fromCell = document.querySelector(`.cell[data-r="${fromR}"][data-c="${fromC}"]`);
  if (fromCell) {
    fromCell.classList.remove('piece-shake');
    void (fromCell as HTMLElement).offsetWidth;
    fromCell.classList.add('piece-shake');
    afterDom(() => fromCell.classList.remove('piece-shake'), 450);
  }
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(30);
    } catch {
      /* ignore */
    }
  }
}

/**
 * Public illegal-move feedback (click path from MoveController / ui.ts).
 */
export function showInvalidMoveFeedback(
  to: { r: number; c: number },
  from?: { r: number; c: number } | null
): void {
  showInvalidDropFeedback(to.r, to.c, from?.r ?? to.r, from?.c ?? to.c);
}

/**
 * Get effective board size (from game instance or fallback to BOARD_SIZE)
 */
function getBoardSize(game: GameLike): number {
  return game && game.boardSize ? game.boardSize : BOARD_SIZE;
}

const svgCache: Record<string, string> = {};

/**
 * Gibt das SVG-Symbol für eine Figur zurück.
 * @param piece - Die Figur
 * @returns HTML-String des SVGs
 */
export function getPieceSymbol(piece: Piece | null): string {
  if (!piece) return '';
  const key = piece.color + piece.type;
  if (!svgCache[key]) {
    const wrapper = document.createElement('div');
    wrapper.className = 'piece-svg';
    wrapper.innerHTML = PIECE_SVGS[piece.color][piece.type];
    svgCache[key] = wrapper.outerHTML;
  }
  return svgCache[key];
}

/**
 * Clears the piece SVG cache.
 */
export function clearPieceCache(): void {
  Object.keys(svgCache).forEach(k => delete svgCache[k]);
}

/**
 * Gibt das Text-Symbol (Unicode) für eine Figur zurück.
 * @param piece - Die Figur
 * @returns Text-Symbol
 */
export function getPieceText(piece: Piece | null): string {
  if (!piece) return '';
  const symbols: Record<Player, Record<Exclude<PieceType, null>, string>> = {
    white: {
      p: '♙',
      n: '♘',
      b: '♗',
      r: '♖',
      q: '♕',
      k: '♔',
      a: 'A',
      c: 'C',
      e: 'E',
      j: 'J',
    },
    black: {
      p: '♟',
      n: '♞',
      b: '♝',
      r: '♜',
      q: '♛',
      k: '♚',
      a: 'A',
      c: 'C',
      e: 'E',
      j: 'J',
    },
  };
  return symbols[piece.color][piece.type];
}

/**
 * Initialisiert das Schachbrett im DOM und fügt Event-Listener hinzu.
 * @param game - Die Game-Instanz
 */
export function initBoardUI(game: GameLike): void {
  const boardEl = document.getElementById('board');
  if (!boardEl) return;
  boardEl.innerHTML = '';
  // Gedreht wird nur die Reihenfolge im DOM. Felder behalten ihr data-r/data-c.
  const flipped = isBoardFlipped(game);
  boardEl.classList.toggle('flipped', flipped);
  document.getElementById('board-container')?.classList.toggle('board-flipped', flipped);

  const size = getBoardSize(game);

  // Add CSS class for board size
  boardEl.classList.remove('board-8x8', 'board-9x9');
  boardEl.classList.add(size === 8 ? 'board-8x8' : 'board-9x9');

  // Set CSS grid template
  // minmax(0, 1fr) statt 1fr: die Zeilen bekommen sonst einen Min-Inhalt aus
  // den Figuren-SVGs und werden auf kleinen Viewports höher als breit — die
  // Zellen wären 24x26 statt 24x24. Die Obergrenze 0 hält alle Zeilen gleich.
  boardEl.style.gridTemplateColumns = `repeat(${size}, minmax(0, 1fr))`;
  boardEl.style.gridTemplateRows = `repeat(${size}, minmax(0, 1fr))`;

  const order = Array.from({ length: size }, (_, i) => (flipped ? size - 1 - i : i));
  for (const [row, r] of order.entries()) {
    // Reihen-Wrapper tragen role="row", damit die gridcells einer Reihe
    // zugeordnet sind (axe: aria-required-parent / aria-required-children).
    // display:contents lässt das CSS-Grid des Bretts unverändert — die Zellen
    // bleiben auf denselben Grid-Achsen.
    const rowEl = document.createElement('div');
    rowEl.className = 'board-row';
    rowEl.setAttribute('role', 'row');
    boardEl.appendChild(rowEl);
    for (const [col, c] of order.entries()) {
      const cell = document.createElement('div');
      cell.className = `cell ${(r + c) % 2 === 0 ? 'light' : 'dark'}`;
      // Only show corridor borders for 9x9 mode
      if (size === 9) {
        if (col === 2 || col === 5) cell.classList.add('border-right');
        if (row === 2 || row === 5) cell.classList.add('border-bottom');
      }
      cell.dataset.r = r.toString();
      cell.dataset.c = c.toString();
      cell.setAttribute('role', 'gridcell');
      cell.setAttribute('tabindex', '-1');
      const file = String.fromCharCode(97 + c); // a-i
      const rank = size - r; // 1-9
      cell.setAttribute('aria-label', `${file}${rank}`);

      // Mark blocked squares for cross-shaped board
      if (game.boardShape && isBlockedCell(r, c, game.boardShape)) {
        cell.classList.add('blocked-square');
        cell.style.pointerEvents = 'none';
      }

      cell.addEventListener('click', () => {
        if (game.boardShape && isBlockedCell(r, c, game.boardShape)) return;
        game.handleCellClick?.(r, c);
      });

      // Drag & Drop
      cell.draggable = true;
      cell.addEventListener('dragstart', e => {
        if (game.phase !== PHASES.PLAY || game.replayMode || game.isAnimating) {
          e.preventDefault();
          return;
        }
        const piece = game.board[r][c];
        if (!piece || isAiTurn(game) || piece.color !== game.turn) {
          e.preventDefault();
          return;
        }
        if (e.dataTransfer) {
          e.dataTransfer.setData('text/plain', `${r},${c}`);
          e.dataTransfer.effectAllowed = 'move';

          cell.classList.add('dragging');
          const dragImage = cell.cloneNode(true) as HTMLElement;
          dragImage.style.opacity = '0.8';
          dragImage.style.transform = 'rotate(5deg)';
          document.body.appendChild(dragImage);
          dragImage.style.position = 'absolute';
          dragImage.style.top = `${DRAG_IMAGE_HIDDEN_OFFSET}px`;
          e.dataTransfer.setDragImage(dragImage, cell.offsetWidth / 2, cell.offsetHeight / 2);
          afterDom(() => {
            if (document.body.contains(dragImage)) {
              document.body.removeChild(dragImage);
            }
          }, 0);
        }

        const validMoves = game.getValidMoves(r, c, piece);
        validMoves.forEach((move: Square) => {
          const targetCell = document.querySelector(
            `.cell[data-r="${move.r}"][data-c="${move.c}"]`
          );
          if (targetCell) targetCell.classList.add('drag-target');
        });
      });

      cell.addEventListener('dragend', () => {
        cell.classList.remove('dragging');
        document
          .querySelectorAll('.cell.drag-target')
          .forEach(c => c.classList.remove('drag-target'));
        document.querySelectorAll('.cell.drag-over').forEach(c => c.classList.remove('drag-over'));
      });

      cell.addEventListener('dragover', e => {
        e.preventDefault();
        if (e.dataTransfer) {
          e.dataTransfer.dropEffect = 'move';
          const data = e.dataTransfer.getData('text/plain');
          if (!data) return;
          const [fromR, fromC] = data.split(',').map(Number);
          const piece = game.board[fromR][fromC];
          if (!piece) return;
          const validMoves = game.getValidMoves(fromR, fromC, piece);
          if (validMoves.some((move: Square) => move.r === r && move.c === c)) {
            cell.classList.add('drag-over');
          }
        }
      });

      cell.addEventListener('dragleave', () => cell.classList.remove('drag-over'));

      cell.addEventListener('drop', e => {
        e.preventDefault();
        cell.classList.remove('drag-over');
        if (e.dataTransfer) {
          const data = e.dataTransfer.getData('text/plain');
          if (!data) return;
          const [fromR, fromC] = data.split(',').map(Number);
          const piece = game.board[fromR][fromC];
          if (!piece || piece.color !== game.turn) return;
          const validMoves = game.getValidMoves(fromR, fromC, piece);
          if (validMoves.some((move: Square) => move.r === r && move.c === c)) {
            game.selectedSquare = { r: fromR, c: fromC };
            game.validMoves = validMoves;
            game.handleCellClick?.(r, c);
          } else {
            // Illegal drop target — shake origin + mark destination
            showInvalidDropFeedback(r, c, fromR, fromC);
          }
        }
      });

      // --- TOUCH SUPPORT (Mobile) ---
      // Touch state is stored in module-level variables: touchDragElement, touchDragOrigin, touchDragValidMoves

      cell.addEventListener(
        'touchstart',
        e => {
          if (game.phase !== PHASES.PLAY || game.replayMode || game.isAnimating) return;
          const touch = e.touches[0];
          const piece = game.board[r][c];

          if (!piece || isAiTurn(game) || piece.color !== game.turn) {
            return;
          }

          e.preventDefault(); // Prevent scrolling
          cell.classList.add('dragging');

          // Create visual drag element
          const pieceSvg = cell.querySelector('.piece-svg');
          if (pieceSvg) {
            touchDragElement = pieceSvg.cloneNode(true) as HTMLElement;
            touchDragElement.style.position = 'fixed';
            touchDragElement.style.zIndex = '1000';
            touchDragElement.style.width = cell.offsetWidth + 'px';
            touchDragElement.style.height = cell.offsetHeight + 'px';
            touchDragElement.style.pointerEvents = 'none';
            touchDragElement.style.opacity = '0.8';
            touchDragElement.style.left = touch.clientX - cell.offsetWidth / 2 + 'px';
            touchDragElement.style.top = touch.clientY - cell.offsetHeight / 2 + 'px';
            touchDragElement.style.transform = 'rotate(5deg)';
            document.body.appendChild(touchDragElement);
          }

          // Store origin and valid moves for touchend
          touchDragOrigin = {
            r,
            c,
            cellSize: cell.offsetWidth,
          };
          touchDragValidMoves = game.getValidMoves(r, c, piece);
          touchDragValidMoves.forEach((move: Square) => {
            const target = document.querySelector(`.cell[data-r="${move.r}"][data-c="${move.c}"]`);
            if (target) target.classList.add('drag-target');
          });
        },
        { passive: false }
      );

      cell.addEventListener(
        'touchmove',
        e => {
          if (!touchDragElement || !touchDragOrigin) return;
          e.preventDefault();
          const touch = e.touches[0];

          // Use origin cell dimensions for centering (stored in touchDragOrigin.cellSize)
          const cellSize = touchDragOrigin.cellSize || 64;
          touchDragElement.style.left = touch.clientX - cellSize / 2 + 'px';
          touchDragElement.style.top = touch.clientY - cellSize / 2 + 'px';

          // Visual feedback for drop target
          const target = document.elementFromPoint(touch.clientX, touch.clientY);
          const targetCell = target ? target.closest('.cell') : null;

          document
            .querySelectorAll('.cell.drag-over')
            .forEach(c => c.classList.remove('drag-over'));
          if (targetCell && targetCell.classList.contains('drag-target')) {
            targetCell.classList.add('drag-over');
          }
        },
        { passive: false }
      );

      cell.addEventListener('touchend', e => {
        if (!touchDragElement || !touchDragOrigin) return;

        // Clean up visual elements (touchDragElement is non-null after the guard)
        if (document.body.contains(touchDragElement)) {
          document.body.removeChild(touchDragElement);
        }
        touchDragElement = null;

        const fromR = touchDragOrigin.r;
        const fromC = touchDragOrigin.c;
        touchDragOrigin = null;

        document
          .querySelectorAll('.cell.drag-target')
          .forEach(c => c.classList.remove('drag-target'));
        document.querySelectorAll('.cell.drag-over').forEach(c => c.classList.remove('drag-over'));
        document.querySelectorAll('.cell.dragging').forEach(c => c.classList.remove('dragging'));

        // Handle drop
        const touch = e.changedTouches[0];
        const target = document.elementFromPoint(touch.clientX, touch.clientY);
        const targetCell = target ? (target.closest('.cell') as HTMLElement) : null;

        if (targetCell) {
          const targetR = parseInt(targetCell.dataset.r || '0');
          const targetC = parseInt(targetCell.dataset.c || '0');

          if (targetR === fromR && targetC === fromC) {
            // Antippen ohne Ziehen: auswählen. touchstart hat den Klick per
            // preventDefault unterdrückt, also hier selbst weiterreichen.
            game.handleCellClick?.(fromR, fromC);
          } else if (touchDragValidMoves.some((m: Square) => m.r === targetR && m.c === targetC)) {
            game.selectedSquare = { r: fromR, c: fromC };
            game.validMoves = touchDragValidMoves;
            game.handleCellClick?.(targetR, targetC);
          } else {
            showInvalidDropFeedback(targetR, targetC, fromR, fromC);
          }
        }
        touchDragValidMoves = [];
      });

      cell.addEventListener(
        'mouseenter',
        debounce(() => {
          if (game.phase === PHASES.PLAY && !game.replayMode) {
            const piece = game.board[r][c];
            if (piece) {
              game.getValidMoves(r, c, piece).forEach((move: Square) => {
                const targetCell = document.querySelector(
                  `.cell[data-r="${move.r}"][data-c="${move.c}"]`
                ) as HTMLElement | null;
                if (targetCell) targetCell.classList.add('hover-move');
              });
              cell.classList.add('hover-piece');
            }
          }
        }, 50)
      );

      cell.addEventListener('mouseleave', () => {
        document
          .querySelectorAll('.cell.hover-move')
          .forEach(c => c.classList.remove('hover-move'));
        document
          .querySelectorAll('.cell.hover-piece')
          .forEach(c => c.classList.remove('hover-piece'));
      });

      rowEl.appendChild(cell);
    }
  }

  // Koordinaten-Labels
  const boardWrapper = document.getElementById('board-wrapper');
  if (boardWrapper) {
    boardWrapper.querySelectorAll('.col-labels, .row-labels').forEach(el => el.remove());
    const colLabels = document.createElement('div');
    colLabels.className = 'col-labels';
    colLabels.style.gridTemplateColumns = `repeat(${size}, 1fr)`;
    for (const c of order) {
      const label = document.createElement('span');
      label.textContent = String.fromCharCode(97 + c);
      label.className = 'coord-label';
      colLabels.appendChild(label);
    }
    const rowLabels = document.createElement('div');
    rowLabels.className = 'row-labels';
    rowLabels.style.gridTemplateRows = `repeat(${size}, 1fr)`;
    for (const r of order) {
      const label = document.createElement('span');
      label.textContent = (size - r).toString();
      label.className = 'coord-label';
      rowLabels.appendChild(label);
    }
    boardWrapper.appendChild(colLabels);
    boardWrapper.appendChild(rowLabels);
  }
}

/**
 * Rendert das Schachbrett und die Figuren im DOM.
 * @param game - Die Game-Instanz
 */
export function renderBoard(game: GameLike): void {
  // Ein Klick aus der vorigen Partie kommt erst nach dem Wechsel zurück.
  if (game.retired) return;
  const size = getBoardSize(game);

  // Apply skin class
  const boardEl = document.getElementById('board');
  if (boardEl) {
    const currentSkin = localStorage.getItem('chess_skin');
    if (currentSkin === 'infernale') {
      boardEl.classList.add('skin-infernale');
      boardEl.classList.remove('skin-frost');
    } else if (currentSkin === 'frost') {
      boardEl.classList.add('skin-frost');
      boardEl.classList.remove('skin-infernale', 'skin-neon');
    } else if (currentSkin === 'neon') {
      boardEl.classList.add('skin-neon');
      boardEl.classList.remove('skin-infernale', 'skin-frost');
    } else {
      boardEl.classList.remove('skin-infernale', 'skin-frost', 'skin-neon');
    }
  }

  // Ein geladener Spielstand oder eine Aufgabe kann die Farbe wechseln.
  if (
    boardEl?.childElementCount &&
    boardEl.classList.contains('flipped') !== isBoardFlipped(game)
  ) {
    initBoardUI(game);
    game._forceFullRender = true;
  }

  if (!game._previousBoardState) {
    game._previousBoardState = Array(size)
      .fill(null)
      .map(() => Array(size).fill(null));
    game._forceFullRender = true;
  }

  document
    .querySelectorAll('.cell.selectable-corridor')
    .forEach(cell => cell.classList.remove('selectable-corridor'));

  const cellsToRender: Square[] = [];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      // Defensive check: ensure board row exists
      if (!game.board || !game.board[r]) continue;
      const currentPiece = game.board[r][c];
      const prev = game._previousBoardState[r] ? game._previousBoardState[r][c] : null;
      const changed =
        (!currentPiece && prev) ||
        (currentPiece && !prev) ||
        (currentPiece &&
          prev &&
          (currentPiece.type !== prev.type || currentPiece.color !== prev.color));
      if (game._forceFullRender || changed) {
        cellsToRender.push({ r, c });
        if (!game._previousBoardState[r]) game._previousBoardState[r] = [];
        game._previousBoardState[r][c] = currentPiece
          ? { type: currentPiece.type, color: currentPiece.color }
          : null;
      }
    }
  }

  game._forceFullRender = false;

  for (const { r, c } of cellsToRender) {
    const cell = document.querySelector(`.cell[data-r="${r}"][data-c="${c}"]`) as HTMLElement;
    if (!cell) continue;
    const piece = game.board[r][c];
    const symbol = getPieceSymbol(piece);
    if (cell.innerHTML !== symbol) cell.innerHTML = symbol;

    if (piece) {
      cell.dataset.piece = piece.type;
      cell.dataset.color = piece.color;
      cell.setAttribute('aria-label', pieceAriaLabel(c, r, size, piece.type, piece.color));
    } else {
      delete cell.dataset.piece;
      delete cell.dataset.color;
      const file = String.fromCharCode(97 + c);
      const rank = size - r;
      cell.setAttribute('aria-label', `${file}${rank}`);
    }
    cell.classList.remove(
      'highlight',
      'corridor',
      'valid-move',
      'last-move',
      'last-move-from',
      'last-move-to',
      'tutor-move',
      'threatened',
      'selectable-corridor',
      'upgradable-piece',
      'piece-veteran',
      'piece-elite',
      'piece-champion',
      'piece-talented'
    );
  }

  // Rendere Highlights (immer für alle Zellen relevanten Zustände prüfen)
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const cell = document.querySelector(`.cell[data-r="${r}"][data-c="${c}"]`) as HTMLElement;
      if (!cell) continue;

      // Korridore
      const isHumanSetup =
        game.phase === PHASES.SETUP_WHITE_KING ||
        (game.phase === PHASES.SETUP_BLACK_KING && !game.isAI);
      const boardSize = game.boardSize || size;
      if (isHumanSetup) {
        const rowStart = game.phase === PHASES.SETUP_WHITE_KING ? boardSize - 3 : 0;
        if (
          r >= rowStart &&
          r < rowStart + 3 &&
          ((c >= 0 && c <= 2) || (c >= 3 && c <= 5) || (c >= 6 && c <= 8)) &&
          // Kreuz-Form: blockierte Ecken nicht als wählbar anbieten.
          (!game.boardShape || !isBlockedCell(r, c, game.boardShape))
        ) {
          cell.classList.add('selectable-corridor');
        }
      }
      if (
        typeof game.whiteCorridor === 'number' &&
        (game.phase === PHASES.SETUP_WHITE_PIECES || game.phase === PHASES.SETUP_BLACK_KING)
      ) {
        if (
          r >= boardSize - 3 &&
          r < boardSize &&
          c >= game.whiteCorridor &&
          c < game.whiteCorridor + 3 &&
          (!game.boardShape || !isBlockedCell(r, c, game.boardShape))
        ) {
          cell.classList.add('selectable-corridor');
        }
      }
      if (typeof game.blackCorridor === 'number' && game.phase === PHASES.SETUP_BLACK_PIECES) {
        if (
          r >= 0 &&
          r < 3 &&
          c >= game.blackCorridor &&
          c < game.blackCorridor + 3 &&
          (!game.boardShape || !isBlockedCell(r, c, game.boardShape))
        ) {
          cell.classList.add('selectable-corridor');
        }
      }

      // Andere Highlights
      cell.classList.remove(
        'highlight',
        'valid-move',
        'tutor-move',
        'last-move',
        'last-move-from',
        'last-move-to',
        'threatened',
        'upgradable-piece'
      );

      const p = game.board[r][c];

      // Upgrade mode highlighting
      const isUpgradePhase =
        game.phase === PHASES.SETUP_WHITE_UPGRADES || game.phase === PHASES.SETUP_BLACK_UPGRADES;
      if (isUpgradePhase && p && p.type !== 'k') {
        const turnColor = game.phase === PHASES.SETUP_WHITE_UPGRADES ? 'white' : 'black';
        if (p.color === turnColor) {
          cell.classList.add('upgradable-piece');
        }
      }

      if (game.selectedSquare && game.selectedSquare.r === r && game.selectedSquare.c === c)
        cell.classList.add('highlight');
      if (game.validMoves) {
        const move = game.validMoves.find((m: Square) => m.r === r && m.c === c);
        if (move) {
          cell.classList.add('valid-move');
          if (
            game.isTutorMove &&
            game.selectedSquare &&
            game.isTutorMove(game.selectedSquare, { r, c })
          )
            cell.classList.add('tutor-move');
        }
      }

      // Last move highlight (origin softer, destination stronger)
      if (game.lastMoveHighlight) {
        if (game.lastMoveHighlight.from.r === r && game.lastMoveHighlight.from.c === c) {
          cell.classList.add('last-move', 'last-move-from');
        } else if (game.lastMoveHighlight.to.r === r && game.lastMoveHighlight.to.c === c) {
          cell.classList.add('last-move', 'last-move-to');
        }
      }

      // Check highlight (cell + persistent king pulse while in check)
      cell.classList.toggle(
        'in-check',
        game.phase === PHASES.PLAY && p?.type === 'k' && !!game.isInCheck?.(p.color)
      );

      if (game.phase === PHASES.PLAY && p) {
        const opponent = p.color === 'white' ? 'black' : 'white';
        if (game.isSquareUnderAttack && game.isSquareUnderAttack(r, c, opponent))
          cell.classList.add('threatened');

        // RPG Highlights: Veteran / Elite / Champion / learned talents
        if (game.mode === 'campaign' && p.color === game.playerColor) {
          const xp = campaignManager.getUnitXp(p.type);
          const state = campaignManager.getState();

          if (xp.level >= 2) cell.classList.add('piece-veteran');
          if (xp.level >= 3) cell.classList.add('piece-elite');
          if (state.championType === p.type) cell.classList.add('piece-champion');

          cell.classList.remove('piece-talented');
          delete cell.dataset.talents;
          const names = learnedTalentNames(p.type);
          cell.setAttribute('aria-label', pieceAriaLabel(c, r, size, p.type, p.color, names));
          if (names.length) {
            cell.classList.add('piece-talented');
            cell.dataset.talents = names.join(' · ');
            cell.title = names.join(' · ');
          } else {
            cell.removeAttribute('title');
          }
        }
      }
    }
  }

  updatePieceHint(game);

  // Draw last move arrow (after all cells rendered)
  const boardContainer = document.getElementById('board-container') as HTMLElement | null;
  if (game.lastMoveHighlight) {
    const isPlayerMove = game.lastMoveHighlight.piece?.color === game.playerColor;
    updateLastMoveArrow(boardContainer, game.lastMoveHighlight, isPlayerMove);
  } else {
    clearArrows(boardContainer);
  }
}

/**
 * Animiert einen Zug.
 * @param game - Die Game-Instanz
 * @param from - Startposition {r, c}
 * @param to - Zielposition {r, c}
 * @param piece - Die bewegte Figur
 */
export async function animateMove(
  game: GameLike,
  from: Square,
  to: Square,
  piece: Piece
): Promise<void> {
  if (localStorage.getItem('disable_animations') === 'true') {
    return Promise.resolve();
  }
  game.isAnimating = true;
  return new Promise(resolve => {
    const fromCell = document.querySelector(`.cell[data-r="${from.r}"][data-c="${from.c}"]`);
    const toCell = document.querySelector(`.cell[data-r="${to.r}"][data-c="${to.c}"]`);
    if (!fromCell || !toCell) {
      game.isAnimating = false;
      resolve();
      return;
    }
    let pieceElement = fromCell.querySelector('.piece-svg') as HTMLElement | null;
    if (!pieceElement) {
      const wrapper = document.createElement('div');
      wrapper.className = 'piece-svg';
      wrapper.innerHTML = getPieceSymbol(piece);
      pieceElement = wrapper;
      fromCell.appendChild(wrapper);
    }
    const clone = pieceElement.cloneNode(true) as HTMLElement;
    clone.className = 'animating-piece';
    clone.style.position = 'fixed';
    clone.style.zIndex = '10000';
    clone.style.pointerEvents = 'none';
    clone.style.transition = 'none';
    const fromRect = fromCell.getBoundingClientRect();
    clone.style.left = fromRect.left + 'px';
    clone.style.top = fromRect.top + 'px';
    clone.style.width = fromRect.width + 'px';
    clone.style.height = fromRect.height + 'px';
    clone.style.display = 'flex';
    clone.style.justifyContent = 'center';
    clone.style.alignItems = 'center';
    document.body.appendChild(clone);

    const originalOpacity = pieceElement.style.opacity;
    pieceElement.style.opacity = '0';
    void clone.offsetHeight; // Force reflow
    clone.style.transition = 'transform 0.25s cubic-bezier(0.2, 0.8, 0.2, 1)';
    const toRect = toCell.getBoundingClientRect();
    const deltaX = toRect.left - fromRect.left;
    const deltaY = toRect.top - fromRect.top;
    clone.style.transform = `translate(${deltaX}px, ${deltaY}px)`;
    const targetPiece = game.board[to.r][to.c];
    const isCapture = targetPiece && targetPiece.color !== piece.color;

    // Animation Loop for Move Trail
    let frames = 0;
    const trailInterval = everyDom(() => {
      const rect = clone.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;

      // Special trail for elite pieces
      const isElite = ['j', 'a', 'c', 'e', 'q'].includes(piece.type);

      // RPG Hero Trail
      const xp = game.mode === 'campaign' ? campaignManager.getUnitXp(piece.type) : { level: 1 };
      const isChampion =
        game.mode === 'campaign' && campaignManager.getState().championType === piece.type;

      let color = isElite
        ? piece.color === 'white'
          ? '#60a5fa'
          : '#2563eb' // Blue for elite
        : piece.color === 'white'
          ? '#e2e8f0'
          : '#475569'; // Default gray

      if (isChampion)
        color = '#f59e0b'; // Golden trail for Champion
      else if (xp.level >= 3)
        color = '#8b5cf6'; // Purple for Elite
      else if (xp.level >= 2) color = '#10b981'; // Green for Veteran

      if (isElite || isChampion || xp.level >= 2) {
        particleSystem.spawnTrail(centerX, centerY, color);
      } else {
        particleSystem.spawn(centerX, centerY, 'TRAIL', color);
      }

      // Premium Ghost Trail (Silhouettes)
      frames++;
      if (frames % 4 === 0) {
        drawGhostTrail(rect, clone.innerHTML);
      }
    }, 20); // Faster interval for smoother trails

    afterDom(() => {
      clearInterval(trailInterval);
      if (document.body.contains(clone)) document.body.removeChild(clone);
      if (pieceElement) pieceElement.style.opacity = originalOpacity;

      const centerX = toRect.left + toRect.width / 2;
      const centerY = toRect.top + toRect.height / 2;

      if (isCapture) {
        const color = targetPiece.color === 'white' ? '#e2e8f0' : '#1e293b';
        particleSystem.spawn(centerX, centerY, 'CAPTURE', color);

        // Shake screen on heavy captures
        const heavyPieces: PieceType[] = ['q', 'a', 'c', 'k', 'r'];
        if (heavyPieces.includes(targetPiece.type)) {
          shakeScreen(8, 250); // Stronger shake
        } else {
          shakeScreen(4, 150); // Light shake
        }

        // Show floating score
        const scoreVal = PIECE_VALUES[targetPiece.type as Exclude<PieceType, null>] || 0;
        if (scoreVal > 0) {
          floatingTextManager.show(centerX, centerY, `+${scoreVal}`, 'score');
        }
      } else {
        // Subtle particles for normal moves (impact at destination)
        const color = piece.color === 'white' ? '#f8fafc' : '#334155';
        particleSystem.spawn(centerX, centerY, 'MOVE', color);
      }
      game.isAnimating = false;
      resolve();
    }, 250);
  });
}

/**
 * Visualizes move quality on the board
 * @param game - The game instance
 * @param move - {from, to}
 * @param category - 'brilliant', 'best', 'excellent', 'good', 'inaccuracy', 'mistake', 'blunder'
 */
export function showMoveQuality(
  _game: GameLike,
  move: { from: Square; to: Square },
  category: string
): void {
  // Clear existing quality highlights
  document
    .querySelectorAll(
      '.cell.quality-best, .cell.quality-brilliant, .cell.quality-excellent, .cell.quality-good, .cell.quality-inaccuracy, .cell.quality-mistake, .cell.quality-blunder'
    )
    .forEach(cell =>
      cell.classList.remove(
        'quality-best',
        'quality-brilliant',
        'quality-excellent',
        'quality-good',
        'quality-inaccuracy',
        'quality-mistake',
        'quality-blunder'
      )
    );

  if (!category || category === 'normal') return;

  const toCell = document.querySelector(`.cell[data-r="${move.to.r}"][data-c="${move.to.c}"]`);
  if (toCell) {
    toCell.classList.add(`quality-${category}`);

    // Show floating text
    const rect = toCell.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top;

    const labels: Record<string, string> = {
      brilliant: t('review.label.brilliant'),
      best: t('review.label.best'),
      excellent: t('review.label.excellent'),
      good: t('review.label.good'),
      inaccuracy: t('review.label.inaccuracy'),
      mistake: t('review.label.mistake'),
      blunder: t('review.label.blunder'),
    };

    if (labels[category]) {
      floatingTextManager.show(x, y, labels[category], category);
    }

    // Special effects for blunders
    if (category === 'blunder') {
      shakeScreen(8, 400);
    }
  }
}

/**
 * Draws a ghost trail silhouette
 */
export function drawGhostTrail(rect: DOMRect, pieceSymbol: string): void {
  const ghost = document.createElement('div');
  ghost.className = 'ghost-piece';
  ghost.innerHTML = pieceSymbol;
  ghost.style.left = rect.left + 'px';
  ghost.style.top = rect.top + 'px';
  ghost.style.width = rect.width + 'px';
  ghost.style.height = rect.height + 'px';
  ghost.style.display = 'flex';
  ghost.style.justifyContent = 'center';
  ghost.style.alignItems = 'center';
  document.body.appendChild(ghost);

  // Animate removal
  afterDom(() => {
    ghost.classList.add('fade-out');
    afterDom(() => {
      if (document.body.contains(ghost)) {
        document.body.removeChild(ghost);
      }
    }, 500);
  }, 50);
}

/**
 * Flashes a square (e.g. for King check)
 * @param r - Row
 * @param c - Column
 * @param type - Effect type
 */
export function flashSquare(r: number, c: number, type: 'check' | 'mate' | 'capture'): void {
  const cell = document.querySelector(`.cell[data-r="${r}"][data-c="${c}"]`);
  if (!cell) return;

  const className = type === 'mate' ? 'king-mate-flash' : 'king-check-flash';
  cell.classList.add(className);

  if (type !== 'mate') {
    afterDom(() => {
      cell.classList.remove(className);
    }, 1000);
  }
}

/**
 * Draws an engine arrow for visualization
 * @param from - Start square
 * @param to - End square
 */
export function drawEngineArrow(from: Square, to: Square): void {
  const fromCell = document.querySelector(`.cell[data-r="${from.r}"][data-c="${from.c}"]`);
  const toCell = document.querySelector(`.cell[data-r="${to.r}"][data-c="${to.c}"]`);
  if (!fromCell || !toCell) return;

  const fromRect = fromCell.getBoundingClientRect();
  const toRect = toCell.getBoundingClientRect();

  const startX = fromRect.left + fromRect.width / 2;
  const startY = fromRect.top + fromRect.height / 2;
  const endX = toRect.left + toRect.width / 2;
  const endY = toRect.top + toRect.height / 2;

  const dx = endX - startX;
  const dy = endY - startY;
  const length = Math.sqrt(dx * dx + dy * dy);
  const angle = (Math.atan2(dy, dx) * 180) / Math.PI;

  const arrow = document.createElement('div');
  arrow.className = 'ai-arrow';
  arrow.style.left = startX + 'px';
  arrow.style.top = startY + 'px';
  arrow.style.width = length + 'px';
  arrow.style.transform = `rotate(${angle}deg)`;

  document.body.appendChild(arrow);

  afterDom(() => {
    arrow.style.opacity = '0';
    afterDom(() => arrow.remove(), 500);
  }, 2000);
}
