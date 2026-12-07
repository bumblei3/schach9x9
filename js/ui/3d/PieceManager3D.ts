/**
 * Piece Manager for 3D Battle Chess
 * Handles 3D piece creation, movement, and battle animations
 */

import * as THREE from 'three';
import { createPiece3D } from '../../pieces3D.js';
import { BattleAnimator } from '../../battleAnimations.js';
import { triggerVibration, shakeScreen } from '../../effects.js';
import { BOARD_SIZE, PHASES } from '../../config.js';
import { logger } from '../../logger.js';
import type { SceneManager3D } from './SceneManager3D.js';
import type { Game } from '../../gameEngine.js';
import type { Square, Piece } from '../../types/core.js';
import { frameDom } from '../../domTimer.js';

/** Meshes face +z, toward white and the camera. These types have a front. */
const FACING_PIECES = new Set(['n', 'b', 'a', 'c', 'e', 'j']);

export class PieceManager3D {
  public sceneManager: SceneManager3D;
  public pieces: Record<string, THREE.Group>;
  public highlights: THREE.Mesh[] = [];
  public lastMoveHighlights: THREE.Mesh[] = [];
  public selectedMarker: THREE.Mesh | null = null;
  public battleAnimator: BattleAnimator | null;
  public animating: boolean;
  public currentSkin: string;

  constructor(sceneManager: SceneManager3D) {
    this.sceneManager = sceneManager;
    this.pieces = {}; // map of "r,c" to 3D piece
    this.highlights = [];
    this.battleAnimator = null;
    this.animating = false;
    this.currentSkin = localStorage.getItem('chess_skin') || 'classic';
  }

  init(): void {
    if (this.sceneManager.scene && this.sceneManager.camera) {
      this.battleAnimator = new BattleAnimator(this.sceneManager.scene, this.sceneManager.camera);
    }
  }

  updateFromGameState(game: Game): void {
    if (!this.sceneManager.scene) return;
    logger.debug('[PieceManager3D] updateFromGameState started');

    // Clear existing pieces
    Object.values(this.pieces).forEach(piece => {
      if (this.sceneManager.scene) this.sceneManager.scene.remove(piece);
      this.disposeObject(piece);
    });
    this.pieces = {};
    logger.debug('[PieceManager3D] Existing pieces cleared');

    // Add pieces from game board
    let count = 0;
    const start = performance.now();
    const size = game.boardSize || BOARD_SIZE;
    for (let row = 0; row < size; row++) {
      for (let col = 0; col < size; col++) {
        const piece = game.board[row][col];
        if (piece) {
          this.addPiece(piece.type, piece.color, row, col);
          count++;
        }
      }
    }
    logger.info(
      `[PieceManager3D] Created ${count} pieces in ${(performance.now() - start).toFixed(2)}ms`
    );
    this.updateSetupHighlights(game);
    this.highlightLastMove(game);
    this.syncSelectionFromGame(game);
  }

  /**
   * Show the last move as a two-square highlight (from + to) so the player
   * can follow the game without watching every animation (M4.4).
   */
  highlightLastMove(game: Game): void {
    if (!this.sceneManager.scene) return;

    // Remove previous last-move markers
    this.lastMoveHighlights.forEach(h => {
      if (this.sceneManager.scene) this.sceneManager.scene.remove(h);
      this.disposeObject(h);
    });
    this.lastMoveHighlights = [];

    const history = game.moveHistory;
    if (!history || history.length === 0) return;
    const last = history[history.length - 1];
    if (!last?.from || !last?.to) return;

    const geometry = new THREE.PlaneGeometry(0.9, 0.9);
    const material = new THREE.MeshBasicMaterial({
      color: 0xfacc15, // yellow/gold — distinct from green move hints
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.35,
    });

    for (const sq of [last.from, last.to]) {
      const marker = new THREE.Mesh(geometry, material);
      const pos = this.sceneManager.boardToWorld(sq.r, sq.c);
      marker.position.set(pos.x, 0.02, pos.z);
      marker.rotation.x = -Math.PI / 2;
      marker.userData = { type: 'last-move', row: sq.r, col: sq.c };
      this.sceneManager.scene.add(marker);
      this.lastMoveHighlights.push(marker);
    }
  }

  updateSetupHighlights(game: Game): void {
    if (!game) return;

    // Setup Corridors
    const zones: Square[] = [];
    const isHumanSetup =
      game.phase === PHASES.SETUP_WHITE_KING ||
      (game.phase === PHASES.SETUP_BLACK_KING && !game.isAI);

    if (isHumanSetup) {
      const rowStart = game.phase === PHASES.SETUP_WHITE_KING ? 6 : 0;
      // 3 rows x 9 cols
      for (let r = rowStart; r < rowStart + 3; r++) {
        for (let c = 0; c < BOARD_SIZE; c++) {
          zones.push({ r, c });
        }
      }
      this.highlightZones(zones, 0x6366f1); // Indigo color matching 2D
      return;
    }

    // whiteCorridor / blackCorridor are optional setup-phase properties on Game.
    if (game.phase === PHASES.SETUP_WHITE_PIECES && typeof game.whiteCorridor === 'number') {
      const colStart = game.whiteCorridor;
      const rowStart = 6;
      for (let r = rowStart; r < rowStart + 3; r++) {
        for (let c = colStart; c < colStart + 3; c++) {
          zones.push({ r, c });
        }
      }
      this.highlightZones(zones, 0x6366f1);
      return;
    }

    if (game.phase === PHASES.SETUP_BLACK_PIECES && typeof game.blackCorridor === 'number') {
      const colStart = game.blackCorridor;
      const rowStart = 0;
      for (let r = rowStart; r < rowStart + 3; r++) {
        for (let c = colStart; c < colStart + 3; c++) {
          zones.push({ r, c });
        }
      }
      this.highlightZones(zones, 0xef4444); // Red for black (though usually we allow same color highlight)
      return;
    }
  }

  highlightZones(zones: Square[], colorHex: number): void {
    this.clearHighlights();

    const geometry = new THREE.PlaneGeometry(0.9, 0.9);
    const material = new THREE.MeshBasicMaterial({
      color: colorHex,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.3,
    });

    zones.forEach(zone => {
      const marker = new THREE.Mesh(geometry, material);
      const pos = this.sceneManager.boardToWorld(zone.r, zone.c);
      marker.position.set(pos.x, 0.02, pos.z); // Slightly above board
      marker.rotation.x = -Math.PI / 2;
      marker.userData = { type: 'highlight', row: zone.r, col: zone.c };

      if (this.sceneManager.scene) this.sceneManager.scene.add(marker);
      this.highlights.push(marker);
    });
  }

  addPiece(type: string, color: string, row: number, col: number): void {
    const piece3D = createPiece3D(type, color, this.currentSkin);
    if (!piece3D) return;

    const pos = this.sceneManager.boardToWorld(row, col);
    piece3D.position.set(pos.x, 0, pos.z);
    if (color === 'white' && FACING_PIECES.has(type.toLowerCase())) {
      piece3D.rotation.y = Math.PI;
    }
    piece3D.userData = { type, color, row, col };

    if (this.sceneManager.scene) this.sceneManager.scene.add(piece3D);
    this.pieces[`${row},${col}`] = piece3D;
  }

  removePiece(row: number, col: number): void {
    const key = `${row},${col}`;
    const piece = this.pieces[key];
    if (piece) {
      if (this.sceneManager.scene) this.sceneManager.scene.remove(piece);
      this.disposeObject(piece);
      delete this.pieces[key];
    }
  }

  highlightMoves(moves: Square[]): void {
    this.clearHighlights();

    const geometry = new THREE.RingGeometry(0.3, 0.45, 32);
    const material = new THREE.MeshBasicMaterial({
      color: 0x00ff00,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.6,
    });

    moves.forEach(move => {
      const marker = new THREE.Mesh(geometry, material);
      const pos = this.sceneManager.boardToWorld(move.r, move.c);
      marker.position.set(pos.x, 0.05, pos.z);
      marker.rotation.x = -Math.PI / 2;
      marker.userData = { type: 'highlight', row: move.r, col: move.c };

      if (this.sceneManager.scene) this.sceneManager.scene.add(marker);
      this.highlights.push(marker);
    });
  }

  clearHighlights(): void {
    this.highlights.forEach(h => {
      if (this.sceneManager.scene) this.sceneManager.scene.remove(h);
      this.disposeObject(h);
    });
    this.highlights = [];
  }

  /** Dispose geometries/materials of a detached subtree (per-piece instances). */
  private disposeObject(object: THREE.Object3D): void {
    const geometries = new Set<THREE.BufferGeometry>();
    const materials = new Set<THREE.Material>();
    const visit = (child: THREE.Object3D) => {
      const mesh = child as THREE.Mesh;
      if (mesh.geometry) geometries.add(mesh.geometry);
      if (Array.isArray(mesh.material)) mesh.material.forEach(m => materials.add(m));
      else if (mesh.material) materials.add(mesh.material);
    };
    if (typeof object.traverse === 'function') {
      object.traverse(visit);
    } else {
      // Fallback for partial Object3D doubles (tests): walk children manually.
      const walk = (node: THREE.Object3D) => {
        visit(node);
        node.children?.forEach(walk);
      };
      walk(object);
    }
    geometries.forEach(g => g.dispose?.());
    materials.forEach(m => {
      (m as THREE.Material & { map?: THREE.Texture | null }).map?.dispose();
      m.dispose?.();
    });
  }

  /** Persistent marker for the selected piece (one mesh, repositioned). */
  highlightSelected(square: Square | null): void {
    if (!square) {
      if (this.selectedMarker) this.selectedMarker.visible = false;
      return;
    }
    if (!this.selectedMarker) {
      const geometry = new THREE.RingGeometry(0.42, 0.5, 32);
      const material = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.9,
      });
      this.selectedMarker = new THREE.Mesh(geometry, material);
      this.selectedMarker.rotation.x = -Math.PI / 2;
      if (this.sceneManager.scene) this.sceneManager.scene.add(this.selectedMarker);
    }
    const pos = this.sceneManager.boardToWorld(square.r, square.c);
    this.selectedMarker.position.set(pos.x, 0.06, pos.z);
    this.selectedMarker.userData = { type: 'selected', row: square.r, col: square.c };
    this.selectedMarker.visible = true;
  }

  /**
   * Mirror the 2D selection (selected square + legal-move hints) into 3D.
   * Called on every full sync and on selection changes from GameController.
   * Setup phases own the zone highlights, so they are left untouched here.
   */
  syncSelectionFromGame(game: Game): void {
    if (game.phase !== PHASES.PLAY && game.phase !== PHASES.ANALYSIS) {
      this.highlightSelected(null);
      return;
    }
    const selected = game.selectedSquare ?? null;
    if (selected) {
      this.highlightMoves(game.validMoves ?? []);
      this.highlightSelected(selected);
    } else {
      this.clearHighlights();
      this.highlightSelected(null);
    }
  }

  async animateMove(
    fromRow: number,
    fromCol: number,
    toRow: number,
    toCol: number,
    captured: boolean = false
  ): Promise<void> {
    const key = `${fromRow},${fromCol}`;
    const piece = this.pieces[key];
    if (!piece) return;

    this.animating = true;

    const fromPos = this.sceneManager.boardToWorld(fromRow, fromCol);
    const toPos = this.sceneManager.boardToWorld(toRow, toCol);

    const duration = 500;
    const start = Date.now();

    return new Promise(resolve => {
      const moveAnimation = () => {
        const elapsed = Date.now() - start;
        const progress = Math.min(elapsed / duration, 1);
        const eased =
          progress < 0.5 ? 2 * progress * progress : 1 - Math.pow(-2 * progress + 2, 2) / 2;

        piece.position.x = fromPos.x + (toPos.x - fromPos.x) * eased;
        piece.position.z = fromPos.z + (toPos.z - fromPos.z) * eased;
        piece.position.y = Math.sin(progress * Math.PI) * 0.5;

        if (progress < 1) {
          frameDom(moveAnimation);
        } else {
          piece.position.y = 0;
          piece.userData.row = toRow;
          piece.userData.col = toCol;

          delete this.pieces[key];
          this.pieces[`${toRow},${toCol}`] = piece;

          // Capture-Juice: spawn particles on capture
          if (captured) {
            this.spawnCaptureParticles(toPos);
          }

          this.animating = false;
          resolve();
        }
      };

      moveAnimation();
    });
  }

  /**
   * Spawn particle burst at capture position (Capture-Juice).
   * Small spheres that rise and fade out over ~600ms.
   */
  private spawnCaptureParticles(pos: { x: number; z: number }): void {
    if (!this.sceneManager.scene) return;

    const particleCount = 12;
    const particles: THREE.Mesh[] = [];
    const startTime = Date.now();
    const duration = 600;

    for (let i = 0; i < particleCount; i++) {
      const geometry = new THREE.SphereGeometry(0.06, 8, 8);
      const material = new THREE.MeshBasicMaterial({
        color: 0xff6b6b,
        transparent: true,
        opacity: 1,
      });
      const particle = new THREE.Mesh(geometry, material);

      const angle = (i / particleCount) * Math.PI * 2;
      const speed = 1.5 + Math.random() * 1.5;
      particle.position.set(pos.x, 0.1, pos.z);
      particle.userData = {
        vx: Math.cos(angle) * speed,
        vy: 2 + Math.random() * 2,
        vz: Math.sin(angle) * speed,
      };

      if (this.sceneManager.scene) this.sceneManager.scene.add(particle);
      particles.push(particle);
    }

    const animateParticles = () => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);

      particles.forEach(p => {
        const { vx, vy, vz } = p.userData;
        p.position.x += vx * 0.016;
        p.position.y += vy * 0.016;
        p.position.z += vz * 0.016;
        (p.material as THREE.MeshBasicMaterial).opacity = 1 - progress;
      });

      if (progress < 1) {
        frameDom(animateParticles);
      } else {
        particles.forEach(p => {
          if (this.sceneManager.scene) this.sceneManager.scene.remove(p);
          p.geometry.dispose();
          (p.material as THREE.Material).dispose();
        });
      }
    };

    animateParticles();
  }

  async playBattleSequence(
    attacker: Piece,
    defender: Piece,
    attackerPos: Square,
    defenderPos: Square
  ): Promise<void> {
    logger.info('Playing battle sequence:', attacker.type, 'vs', defender.type);

    if (!this.battleAnimator) return;

    this.animating = true;

    let startPos = { x: 0, z: 0 };
    let endPos = { x: 0, z: 0 };

    if (attackerPos.r !== undefined && attackerPos.c !== undefined) {
      startPos = this.sceneManager.boardToWorld(attackerPos.r, attackerPos.c);
    }
    if (defenderPos.r !== undefined && defenderPos.c !== undefined) {
      endPos = this.sceneManager.boardToWorld(defenderPos.r, defenderPos.c);
    }

    try {
      await this.battleAnimator.playBattle(attacker, defender, startPos, endPos);

      if (['q', 'a', 'c', 'e'].includes(attacker.type)) {
        triggerVibration('heavy');
        shakeScreen(8, 400);
      } else {
        triggerVibration('medium');
        shakeScreen(3, 200);
      }
    } catch (error) {
      logger.error('Battle animation failed:', error);
    }

    this.animating = false;
  }

  setSkin(skinName: string): void {
    if (!this.sceneManager.scene) return;

    this.currentSkin = skinName;
    localStorage.setItem('chess_skin', skinName);

    const piecesToRecreate: { type: string; color: string; row: number; col: number }[] = [];
    Object.entries(this.pieces).forEach(([_key, piece]) => {
      const { type, color, row, col } = piece.userData;
      piecesToRecreate.push({ type, color, row, col });
    });

    piecesToRecreate.forEach(({ type, color, row, col }) => {
      this.removePiece(row, col);
      this.addPiece(type, color, row, col);
    });

    logger.info(`3D skin changed to: ${skinName}`);
  }
}
