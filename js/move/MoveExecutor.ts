import { isMoveRunning, lockMove, unlockMove } from './moveLock.js';
import { isAiTurn, playerColorOf } from '../playerSide.js';
import { logAction, squareName } from '../utils/actionLog.js';
import { PHASES, type Game } from '../gameEngine.js';
import type { Phase } from '../config.js';
import * as UI from '../ui.js';
import { soundManager } from '../sounds.js';
import { puzzleManager } from '../puzzleManager.js';
import { dailyPuzzle } from '../dailyPuzzle.js';
import { syncDailyPuzzleMenu } from '../ui/dailyPuzzleMenu.js';
import { evaluatePosition } from '../aiEngine.js';
import * as MoveValidator from './MoveValidator.js';
import { confettiSystem } from '../effects.js';
import type { Square, Player, Piece, MoveRecord, MoveResult, PieceType } from '../types/core.js';
import type { PieceWithMoved, MoveHistoryEntry } from '../gameEngine.js';
import type { MoveController } from '../moveController.js';
import { notificationUI } from '../ui/NotificationUI.js';
import { campaignManager } from '../campaign/CampaignManager.js';
import { UNIT_TALENT_TREES, type TalentNode } from '../campaign/talents.js';
import { t } from '../i18n.js';
import { pieceAccusative, pieceNominative } from '../utils/pieceGrammar.js';
import { afterDom } from '../domTimer.js';

/** +10% XP talents. effectValue is the percent, applied after flat bonuses. */
const PERCENT_XP_TALENTS = new Set(['n_meister', 'q_omnipraesenz']);

function unlockedTalents(unitType: string) {
  const tree = UNIT_TALENT_TREES[unitType];
  if (!tree) return [];
  return tree.talents.filter(t => campaignManager.isTalentUnlocked(t.id));
}

function goldNotice(talents: TalentNode[]): string {
  return talents
    .map(x => t('xp.goldGain', { talent: x.name, value: x.effectValue ?? 0 }))
    .join(', ');
}

function xpNotice(type: string, xpAmount: number, talents: TalentNode[]): string {
  const parts: string[] = [];
  for (const t of talents) {
    if (
      t.effectType === 'stat_boost' &&
      !PERCENT_XP_TALENTS.has(t.id) &&
      (t.effectValue ?? 0) > 0
    ) {
      parts.push(`${t.name} +${t.effectValue}`);
    }
  }
  for (const t of talents) {
    if (PERCENT_XP_TALENTS.has(t.id) && (t.effectValue ?? 0) > 0) {
      parts.push(`${t.name} +${t.effectValue}%`);
    }
  }
  const bonus = parts.length > 0 ? ` (${parts.join(', ')})` : '';
  return t('xp.forPiece', { amount: xpAmount, piece: pieceAccusative(type), bonus });
}

/**
 * Executes a move on the board
 * @param {Game} game - The game instance
 * @param {MoveController} moveController - The move controller instance
 * @param {Square} from - Source square {r, c}
 * @param {Square} to - Destination square {r, c}
 * @param {boolean} isUndoRedo - Whether this move is from an undo/redo operation
 */
export async function executeMove(
  game: Game,
  moveController: MoveController,
  from: Square,
  to: Square,
  isUndoRedo: boolean = false,
  promotionType?: string
): Promise<void> {
  if (isMoveRunning(game)) return;
  const { moveHistory } = game;
  lockMove(game);
  try {
    await runMove(game, moveController, from, to, isUndoRedo, promotionType);
  } catch (error) {
    if (game.moveHistory === moveHistory) unlockMove(game);
    throw error;
  }
}

async function runMove(
  game: Game,
  moveController: MoveController,
  from: Square,
  to: Square,
  isUndoRedo: boolean = false,
  promotionType?: string
): Promise<void> {
  const moveStartTime = Date.now();
  moveController.undoRequested = false;
  // Clear redo stack if this is a new move
  if (!isUndoRedo) {
    moveController.redoStack = [];
    moveController.updateUndoRedoButtons();
  }

  // Clear tutor arrows / better-move highlights and stale hints when making a move
  if (game.arrowRenderer) {
    game.arrowRenderer.clearArrows();
  }
  document
    .querySelectorAll?.('.cell.better-move-from, .cell.better-move-to')
    .forEach(el => el.classList.remove('better-move-from', 'better-move-to'));
  // Wer die Tipps gesehen hat, rät nicht mehr.
  game.movedAfterTip = (game.bestMoves?.length ?? 0) > 0;
  game.bestMoves = [];

  const piece = game.board[from.r][from.c] as PieceWithMoved;
  if (!piece) {
    unlockMove(game);
    return;
  }

  logAction(
    'move',
    `${piece.color} ${squareName(from, game.boardSize)}–${squareName(to, game.boardSize)}${isUndoRedo ? ' (Redo)' : ''}`
  );

  const targetPiece = game.board[to.r][to.c];

  // Für den Tutor. Die Figuren kopieren, weil der Zug sie selbst verändert.
  game.beforeMove = {
    board: game.board.map(row => row.map(p => p && { ...p })),
    lastMove: game.lastMove,
  };

  // Rechnet sofort auf dem Brett vor dem Zug, fertig ist es vor der Animation.
  game.evalBeforeMove = undefined;
  void Promise.resolve(evaluatePosition(game.board, 'white')).then(
    score => (game.evalBeforeMove = score)
  );

  // Record move in history (snapshot current state)
  const moveRecord: MoveHistoryEntry = {
    from: { r: from.r, c: from.c },
    to: { r: to.r, c: to.c },
    piece: { type: piece.type, color: piece.color, hasMoved: piece.hasMoved },
    captured: targetPiece
      ? { type: targetPiece.type, color: targetPiece.color, hasMoved: targetPiece.hasMoved }
      : null,
    halfMoveClock: game.halfMoveClock,
    positionHistoryLength: game.positionHistory?.length ?? 0,
    previousLastMove: game.lastMove && { ...game.lastMove, piece: { ...game.lastMove.piece } },
  };

  // Handle Castling
  if (piece.type === 'k' && Math.abs(to.c - from.c) === 2) {
    const isKingside = to.c > from.c;
    const rookCol = isKingside ? game.boardSize - 1 : 0;
    const rookTargetCol = isKingside ? to.c - 1 : to.c + 1;
    const rook = game.board[from.r][rookCol] as PieceWithMoved;

    moveRecord.specialMove = {
      type: 'castling',
      isKingside,
      rookFrom: { r: from.r, c: rookCol },
      rookTo: { r: from.r, c: rookTargetCol },
      rookHadMoved: rook.hasMoved,
      rookType: rook.type,
    };

    moveRecord.isCastling = true;

    // Move Rook
    game.board[from.r][rookTargetCol] = rook;
    game.board[from.r][rookCol] = null;
    rook.hasMoved = true;
    game.log(
      t('log.castling', {
        color: piece.color === 'white' ? t('piece.colorWhite') : t('piece.colorBlack'),
      })
    );
  }

  // Handle En Passant
  if (piece.type === 'p' && to.c !== from.c && !targetPiece) {
    const capturedPawnRow = from.r;
    const capturedPawn = game.board[capturedPawnRow][to.c] as PieceWithMoved;

    moveRecord.specialMove = {
      type: 'enPassant',
      capturedPawnPos: { r: capturedPawnRow, c: to.c },
      capturedPawn: { type: capturedPawn.type, color: capturedPawn.color },
    } as typeof moveRecord.specialMove;

    moveRecord.isEnPassant = true;

    game.board[capturedPawnRow][to.c] = null;
    game.log(t('log.enPassantCaptured'));
  }

  // Update 50-move rule clock
  if (piece.type === 'p' || targetPiece) {
    game.halfMoveClock = 0;
  } else {
    game.halfMoveClock++;
  }

  // Animate move BEFORE updating board state
  if (game.phase === PHASES.PLAY) {
    const { board, moveHistory } = game;
    await UI.animateMove(game, from, to, piece);
    // Während der Animation wurde eine andere Partie geladen oder begonnen.
    if (game.board !== board || game.moveHistory !== moveHistory) {
      if (game.moveHistory === moveHistory) unlockMove(game);
      return;
    }
  }

  // Move the piece
  game.board[to.r][to.c] = piece;
  game.board[from.r][from.c] = null;
  piece.hasMoved = true;

  // Vor dem Zeichnen setzen, sonst bleibt der vorige Zug markiert.
  game.lastMoveHighlight = {
    from: { r: from.r, c: from.c },
    to: { r: to.r, c: to.c },
  };

  UI.renderBoard(game);

  // Sound effects
  if (targetPiece || moveRecord.isEnPassant) {
    soundManager.playCapture(to.c);
    game.stats.captures++;
  } else {
    soundManager.playMove(from.c, to.c);
  }

  // Update captured pieces
  if (targetPiece) {
    const capturerColor = piece.color;
    game.capturedPieces[capturerColor].push(targetPiece);
    UI.updateCapturedUI(game);
  } else if (moveRecord.specialMove && moveRecord.specialMove.type === 'enPassant') {
    const capturerColor = piece.color;
    game.capturedPieces[capturerColor].push(moveRecord.specialMove!.capturedPawn as Piece);
    UI.updateCapturedUI(game);
  }

  // Award XP in Campaign Mode
  if (
    game.campaignMode &&
    piece.color === game.playerColor &&
    (targetPiece || moveRecord.isEnPassant)
  ) {
    const talents = unlockedTalents(piece.type);
    const goldTalents = talents.filter(
      t => t.effectType === 'passive_gold' && (t.effectValue ?? 0) > 0
    );
    const gold = goldTalents.reduce((sum, t) => sum + (t.effectValue ?? 0), 0);
    if (gold > 0) {
      campaignManager.addGold(gold);
      notificationUI.show(goldNotice(goldTalents), 'success', 'Talent');
    }

    let xpAmount = 10;
    for (const t of talents) {
      if (t.effectType === 'stat_boost' && !PERCENT_XP_TALENTS.has(t.id)) {
        xpAmount += t.effectValue ?? 0;
      }
    }
    for (const t of talents) {
      if (PERCENT_XP_TALENTS.has(t.id)) {
        xpAmount = Math.round(xpAmount * (1 + (t.effectValue ?? 0) / 100));
      }
    }

    const oldLevel = campaignManager.getUnitXp(piece.type).level;
    campaignManager.addUnitXp(piece.type, xpAmount);
    const newLevel = campaignManager.getUnitXp(piece.type).level;

    notificationUI.show(xpNotice(piece.type, xpAmount, talents), 'success', t('xp.title'));
    if (newLevel > oldLevel) {
      notificationUI.show(
        t('xp.levelUp', { piece: pieceNominative(piece.type), level: newLevel }),
        'success',
        t('xp.levelUpTitle'),
        5000
      );
    }
  }

  // Track last move for En Passant
  game.lastMove = {
    from: { r: from.r, c: from.c },
    to: { r: to.r, c: to.c },
    piece: piece,
    isDoublePawnPush: piece.type === 'p' && Math.abs(to.r - from.r) === 2,
  };

  // Promotion check
  if (piece.type === 'p') {
    const promotionRow = piece.color === 'white' ? 0 : game.boardSize - 1;
    if (to.r === promotionRow) {
      if (promotionType) {
        // Use provided promotion type (AI, Undo/Redo, or after selection)
        piece.type = promotionType as Piece['type'];
        game.stats.promotions++;
        moveRecord.specialMove = { type: 'promotion', promotedTo: promotionType };
        moveRecord.promotion = promotionType;
        game.log(
          t('log.promotion', {
            color: piece.color === 'white' ? t('piece.colorWhite') : t('piece.colorBlack'),
            piece: t(`piece.${promotionType}` as Parameters<typeof t>[0]),
          })
        );
        soundManager.playMove(from.c, to.c);
      } else {
        const isHuman = !game.isAI || piece.color === playerColorOf(game);

        if (isHuman) {
          // Pause and show promotion UI
          UI.showPromotionUI(game, to.r, to.c, piece.color, moveRecord, () => {
            // Update moveRecord validation
            const actualType = game.board[to.r][to.c]?.type || 'q'; // Fallback
            if (actualType !== 'p') {
              moveRecord.specialMove = { type: 'promotion', promotedTo: actualType };
              moveRecord.promotion = actualType;
              game.stats.promotions++;
              game.log(
                t('log.promotion', {
                  color: piece.color === 'white' ? t('piece.colorWhite') : t('piece.colorBlack'),
                  piece: t(`piece.${actualType}` as Parameters<typeof t>[0]),
                })
              );
              // Award XP for promotion in Campaign
              if (game.campaignMode && piece.color === game.playerColor) {
                campaignManager.addUnitXp('p', 50);
                notificationUI.show(t('xp.promotionBonus'), 'success', t('xp.promotionBonusTitle'));
              }
            }
            void completeMoveExecution(game, moveController, moveRecord).then(() =>
              runRequested(game, moveController)
            );
          });
          return;
        } else {
          // Default for AI if no type was passed (should not happen with updated AI)
          piece.type = 'e';
          game.stats.promotions++;
          moveRecord.specialMove = { type: 'promotion', promotedTo: 'e' };
          moveRecord.promotion = 'e';
          game.log(
            t('log.promotionAngel', {
              color: piece.color === 'white' ? t('piece.colorWhite') : t('piece.colorBlack'),
            })
          );
          soundManager.playMove(from.c, to.c);
        }
      }
    }
  }

  // Gezeichnet wurde oben noch der Bauer.
  if (moveRecord.promotion) UI.renderBoard(game);

  // Record how long this move took to execute (AI thinking time / player
  // execution time). Stored on the history entry for the move-time chart.
  moveRecord.timeUsed = Date.now() - moveStartTime;

  await completeMoveExecution(game, moveController, moveRecord);
  runRequested(game, moveController);
}

/** Holt nach, was der Spieler während des Zugs gedrückt hat. */
function runRequested(game: Game, moveController: MoveController): void {
  moveController.runRequestedUndo?.();
  game.gameController?.runRequestedSave?.();
}

/**
 * Completes the move execution (evaluation, history, status, turn switch)
 */
async function completeMoveExecution(
  game: Game,
  moveController: MoveController,
  moveRecord: MoveHistoryEntry
): Promise<void> {
  // Calculate evaluation score
  const { moveHistory } = game;
  const evalScore = await evaluatePosition(game.board, 'white');
  // Inzwischen geladen oder die Analyse verlassen: Der Zug gehört nicht mehr dazu.
  if (game.moveHistory !== moveHistory) return;
  moveRecord.evalScore = evalScore;

  // Update evaluation bar if available
  if (game.evaluationBar) {
    game.evaluationBar.update(evalScore);
  }

  // Add move to history
  game.moveHistory.push(moveRecord);
  UI.updateMoveHistoryUI(game);
  UI.updateStatus(game);

  // Tutor: move quality + explanation (needs full piece with color + capture)
  if (game.tutorController?.checkBlunder && moveRecord.piece) {
    const moveRecordForTutor: MoveRecord = {
      from: moveRecord.from,
      to: moveRecord.to,
      piece: moveRecord.piece as Piece,
      evalScore: moveRecord.evalScore,
      captured: (moveRecord.captured as Piece | null | undefined) ?? null,
      promotion: moveRecord.promotion as string | undefined,
    };
    // Der Tutor sucht kurz, und bis dahin ist noch derselbe Spieler am Zug.
    // Ohne Sperre könnte er in dieser Zeit noch einmal ziehen.
    game.isAnimating = true;
    try {
      await game.tutorController.checkBlunder(moveRecordForTutor);
    } finally {
      game.isAnimating = false;
    }
    if (game.moveHistory !== moveHistory) return;
  }

  // Ab hier läuft alles ohne Unterbrechung bis zum Seitenwechsel.
  unlockMove(game);

  // Puzzle Logic Check
  const solver = game.puzzleState?.solver;
  if (isPuzzleMode(game) && (!solver || moveRecord.piece?.color === solver)) {
    const moveRecordForPuzzle: MoveResult = {
      from: moveRecord.from,
      to: moveRecord.to,
      piece: (moveRecord.piece?.type as PieceType) ?? 'p',
      promotion: moveRecord.promotion ?? undefined,
      score: moveRecord.evalScore,
    };
    const result = puzzleManager.checkMove(game, moveRecordForPuzzle);
    if (result === 'wrong') {
      const state = game.puzzleState;
      afterDom(() => {
        if (game.puzzleState !== state) return;
        moveController.undoMove();
        UI.updatePuzzleStatus('error', t('puzzle.wrongMove'));
        soundManager.playError();
      }, 500);
    } else if (result === 'solved') {
      soundManager.playSuccess();
      if (game.mode === 'daily-puzzle') {
        dailyPuzzle.markSolvedToday();
        syncDailyPuzzleMenu();
        const streakLabel = dailyPuzzle.formatStreakLabel();
        UI.updatePuzzleStatus(
          'success',
          streakLabel ? t('puzzle.solvedStreak', { streak: streakLabel }) : t('puzzle.solved'),
          false
        );
      } else {
        UI.updatePuzzleStatus('success', t('puzzle.solved'));
      }
    } else if (result === 'continue') {
      UI.updatePuzzleStatus('neutral', t('puzzle.correctContinue'));

      // Der Gegner antwortet, außer es wurde inzwischen ein anderes Puzzle geladen.
      const state = game.puzzleState;
      afterDom(() => {
        if (game.phase !== PHASES.PLAY || game.puzzleState !== state) return;
        const reply = puzzleManager.opponentReply(game);
        if (reply) moveController.executeMove(reply.from, reply.to);
      }, 600);
    }
  }

  if (isPuzzleMode(game)) {
    finishPuzzleMove(game);
    return;
  }

  // Check for insufficient material
  if (MoveValidator.isInsufficientMaterial(game)) {
    game.phase = PHASES.GAME_OVER as Phase;
    game.winner = 'draw';
    UI.renderBoard(game);
    UI.updateStatus(game);

    game.log(t('log.drawInsufficientMaterial'));
    const overlay = document.getElementById('game-over-overlay');
    const winnerText = document.getElementById('winner-text');
    if (winnerText) winnerText.textContent = t('game.endDrawInsufficient');
    if (overlay) overlay.classList.remove('hidden');

    if (game.gameController) {
      game.gameController.handleGameEnd('draw', null);
    }
    return;
  }

  finishMove(game, moveRecord.to);
}

function isPuzzleMode(game: Game): boolean {
  return game.mode === 'puzzle' || game.mode === 'daily-puzzle';
}

/**
 * Zugende in einer Aufgabe: nur der Seitenwechsel. Ein Matt löst die Aufgabe, ist
 * aber keine gewonnene Partie, und die KI antwortet nicht auf eigene Faust.
 */
function finishPuzzleMove(game: Game): void {
  game.selectedSquare = null;
  game.validMoves = null;
  game.stats.totalMoves++;
  game.turn = game.turn === 'white' ? 'black' : 'white';
  game.positionHistory.push(MoveValidator.getBoardHash(game));
  if (window.battleChess3D?.enabled) window.battleChess3D.updateFromGameState(game);
  UI.renderBoard(game);
  UI.updateStatus(game);
}

/**
 * Finalizes the move, switches turns, and checks for game over
 * @param {Square} to - Optional destination square of the last move
 */
export function finishMove(game: Game, lastTo?: Square): void {
  game.selectedSquare = null;
  game.validMoves = null;

  game.stats.totalMoves++;
  if (game.turn === playerColorOf(game)) game.stats.playerMoves++;

  // Check if a king was captured – optimized: in chess, a king can only be
  // captured by moving to its square, so we only need to check the destination.
  // However, since executeMove already placed the moving piece at lastTo, we
  // scan the board. For 9x9 this is only 81 cells – trivial cost.
  let whiteKingExists = false;
  let blackKingExists = false;
  for (let r = 0; r < game.boardSize; r++) {
    for (let c = 0; c < game.boardSize; c++) {
      const piece = game.board[r][c];
      if (piece && piece.type === 'k') {
        if (piece.color === 'white') whiteKingExists = true;
        if (piece.color === 'black') blackKingExists = true;
      }
    }
  }

  if (!whiteKingExists || !blackKingExists) {
    game.phase = PHASES.GAME_OVER as Phase;
    game.winner = !whiteKingExists ? 'black' : 'white';
    const winner = t(!whiteKingExists ? 'game.sideBlack' : 'game.sideWhite');
    game.log(t('log.kingCaptured', { winner }));

    // Triple Flash Effect on capture (+ screen shake already in animateMove)
    if (UI.flashSquare && lastTo) {
      UI.flashSquare(lastTo.r, lastTo.c, 'mate');
    }

    const overlay = document.getElementById('game-over-overlay');
    const winnerText = document.getElementById('winner-text');
    if (winnerText) winnerText.textContent = t('game.endKingCaptured', { side: winner });
    if (overlay) overlay.classList.remove('hidden');

    const isPlayerWin = !game.isAI || game.winner === playerColorOf(game);
    soundManager.playGameOver(isPlayerWin);
    if (isPlayerWin) confettiSystem.spawn();

    UI.renderBoard(game);
    UI.updateStatus(game);

    if (game.gameController) {
      const winnerColor: Player = !whiteKingExists ? 'black' : 'white';
      game.gameController.handleGameEnd('win', winnerColor);
    }
    return;
  }

  // Switch turns
  game.turn = game.turn === 'white' ? 'black' : 'white';

  UI.updateStatistics(game);

  if (game.clockEnabled) {
    const previousPlayer = game.turn === 'white' ? 'black' : 'white';
    if (previousPlayer === 'white') {
      game.whiteTime += game.timeControl.increment;
    } else {
      game.blackTime += game.timeControl.increment;
    }
    UI.updateClockDisplay(game);
    UI.updateClockUI(game);
  }

  // Add position to repetition history
  const currentHash = MoveValidator.getBoardHash(game);
  game.positionHistory.push(currentHash);

  // Update 3D board if active
  if (window.battleChess3D && window.battleChess3D.enabled && game.moveHistory.length > 0) {
    const lastMove = game.moveHistory[game.moveHistory.length - 1];
    const piece = lastMove.piece!;
    const from = lastMove.from;
    const to = lastMove.to;
    const targetPiece = lastMove.captured;

    const captured =
      targetPiece || (lastMove.specialMove && lastMove.specialMove.type === 'enPassant');
    if (captured) {
      const attackerData = {
        type: piece.type,
        color: piece.color,
        hasMoved: piece.hasMoved,
      } as Piece;
      // defenderData may be a partial Piece (e.g. capturedPawn only has color);
      // the 3D battle animation is best-effort and guarded by `if (captured)`.
      const defenderData = (targetPiece || lastMove.specialMove?.capturedPawn || null) as Piece;
      window.battleChess3D.playBattleSequence(attackerData, defenderData, from, to).then(() => {
        window.battleChess3D!.removePiece(to.r, to.c);
        // En passant: the captured pawn stands beside the landing square.
        if (lastMove.specialMove?.type === 'enPassant') {
          const epSquare = lastMove.specialMove.capturedPawnPos;
          if (epSquare) {
            window.battleChess3D!.removePiece(epSquare.r, epSquare.c);
          }
        }
        window.battleChess3D!.animateMove(from.r, from.c, to.r, to.c);
      });
    } else {
      window.battleChess3D.animateMove(from.r, from.c, to.r, to.c);
    }
  }

  const opponentColor = game.turn;
  if (game.isCheckmate(opponentColor)) {
    game.phase = PHASES.GAME_OVER as Phase;
    game.winner = opponentColor === 'white' ? 'black' : 'white';
    UI.renderBoard(game);
    UI.updateStatus(game);
    const winner = t(opponentColor === 'white' ? 'game.sideBlack' : 'game.sideWhite');
    game.log(t('log.checkmateWin', { side: winner }));

    UI.animateCheckmate(game, opponentColor);

    const overlay = document.getElementById('game-over-overlay');
    const winnerText = document.getElementById('winner-text');
    if (winnerText) winnerText.textContent = t('game.endWinner', { side: winner });
    if (overlay) overlay.classList.remove('hidden');

    const isPlayerWin = !game.isAI || game.winner === playerColorOf(game);
    soundManager.playGameOver(isPlayerWin);
    if (isPlayerWin) confettiSystem.spawn();

    if (game.gameController) {
      const winningColor: Player = opponentColor === 'white' ? 'black' : 'white';
      game.gameController.handleGameEnd('win', winningColor);
    }
    return;
  } else if (game.isStalemate(opponentColor)) {
    game.phase = PHASES.GAME_OVER as Phase;
    game.winner = 'draw';
    UI.renderBoard(game);
    UI.updateStatus(game);
    game.log(t('log.stalemate'));
    const overlay = document.getElementById('game-over-overlay');
    const winnerText = document.getElementById('winner-text');
    if (winnerText) winnerText.textContent = t('game.endDrawStalemate');
    if (overlay) overlay.classList.remove('hidden');

    if (game.gameController) {
      game.gameController.handleGameEnd('draw', null);
    }
    return;
  } else if (MoveValidator.checkDraw(game)) {
    return;
  } else if (game.isInCheck(opponentColor)) {
    game.log(
      t('log.check', {
        color: opponentColor === 'white' ? t('piece.colorWhite') : t('piece.colorBlack'),
      })
    );
    soundManager.playCheck();
    UI.animateCheck(game, opponentColor);
  }

  UI.updateStatus(game);
  UI.renderEvalGraph(game);

  // Auto-save every 5 moves
  if (game.moveHistory.length > 0 && game.moveHistory.length % 5 === 0) {
    try {
      if (game.gameController && game.gameController.saveGame) {
        game.gameController.saveGame(true);
      }
    } catch (e) {
      console.warn('Auto-save failed:', e);
    }
  }

  game.log(
    t('log.toMove', {
      color: game.turn === 'white' ? t('piece.colorWhite') : t('piece.colorBlack'),
    })
  );

  // Beim Wiederholen folgt die alte Antwort der KI, sie rechnet dann nicht neu.
  if (isAiTurn(game) && game.phase === PHASES.PLAY && !game.replayingReply) {
    const lastPly = game.moveHistory.at(-1);
    afterDom(() => {
      // Inzwischen zurückgenommen oder aufgegeben: Dann zieht der Computer nicht mehr.
      if (game.phase !== PHASES.PLAY || !isAiTurn(game) || game.moveHistory.at(-1) !== lastPly)
        return;
      // Use prototype method directly to bypass any own property override
      const proto = Object.getPrototypeOf(game);
      if (typeof proto.aiMove === 'function') {
        proto.aiMove.call(game);
      }
    }, 1000);
  } else {
    afterDom(() => {
      // Use prototype method directly to bypass any own property override
      const proto2 = Object.getPrototypeOf(game);
      if (typeof proto2.updateBestMoves === 'function') {
        proto2.updateBestMoves.call(game);
      }

      // Trigger analysis update if in analysis mode OR live engine analysis is active
      if (
        game.gameController &&
        (game.analysisMode ||
          (game.aiController && (game.aiController as { analysisActive?: boolean }).analysisActive))
      ) {
        game.gameController.requestPositionAnalysis();
      }

      if (game.analysisManager) {
        game.analysisManager.updateArrows();
      }
    }, 10);
  }
}
