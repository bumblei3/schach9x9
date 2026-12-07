import { describe, test, expect, beforeEach, afterEach, vi } from 'vitest';
import * as THREE from 'three';
import { PieceManager3D } from '../../../js/ui/3d/PieceManager3D.js';

// Mock pieces3D
vi.mock('../../../js/pieces3D.js', () => ({
  createPiece3D: vi.fn().mockReturnValue(new THREE.Group()),
}));

// Mock BattleAnimator
vi.mock('../../../js/battleAnimations.js', () => ({
  BattleAnimator: vi.fn().mockImplementation(function () {
    return {
      playBattle: vi.fn().mockResolvedValue(undefined),
    };
  }),
}));

// Mock effects
vi.mock('../../../js/effects.js', () => ({
  triggerVibration: vi.fn(),
  shakeScreen: vi.fn(),
}));

// Mock logger
vi.mock('../../../js/logger.js', () => ({
  logger: {
    debug: vi.fn(),
    info: vi.fn(),
    error: vi.fn(),
  },
}));

describe('PieceManager3D', () => {
  let pieceManager: PieceManager3D;
  let mockSceneManager: any;

  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();

    // Mock SceneManager3D
    mockSceneManager = {
      scene: new THREE.Scene(),
      camera: new THREE.PerspectiveCamera(),
      boardToWorld: vi.fn().mockReturnValue({ x: 10, z: 20 }),
    };

    pieceManager = new PieceManager3D(mockSceneManager);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  test('constructor should initialize correctly', () => {
    expect(pieceManager.pieces).toEqual({});
    expect(pieceManager.highlights).toEqual([]);
    expect(pieceManager.animating).toBe(false);
  });

  test('init should create battleAnimator', async () => {
    const { BattleAnimator } = await import('../../../js/battleAnimations.js');
    pieceManager.init();
    expect(pieceManager.battleAnimator).toBeDefined();
    expect(BattleAnimator).toHaveBeenCalled();
  });

  test('addPiece should add piece to scene and pieces map', () => {
    const spy = vi.spyOn(mockSceneManager.scene, 'add');
    pieceManager.addPiece('p', 'white', 6, 4);

    expect(spy).toHaveBeenCalled();
    expect(Object.keys(pieceManager.pieces)).toContain('6,4');
    expect(pieceManager.pieces['6,4'].userData).toMatchObject({
      type: 'p',
      color: 'white',
      row: 6,
      col: 4,
    });
  });

  test('white facing pieces turn toward black, black already faces white', async () => {
    const { createPiece3D } = await import('../../../js/pieces3D.js');
    vi.mocked(createPiece3D).mockImplementation(() => new THREE.Group());

    pieceManager.addPiece('n', 'white', 8, 4);
    pieceManager.addPiece('n', 'black', 0, 4);
    pieceManager.addPiece('q', 'white', 8, 3);
    pieceManager.addPiece('r', 'black', 0, 3);

    expect(pieceManager.pieces['8,4'].rotation.y).toBe(Math.PI);
    expect(pieceManager.pieces['0,4'].rotation.y).toBe(0);
    expect(pieceManager.pieces['8,3'].rotation.y).toBe(0);
    expect(pieceManager.pieces['0,3'].rotation.y).toBe(0);
    vi.mocked(createPiece3D).mockReturnValue(new THREE.Group());
  });

  test('removePiece should remove piece from scene and map', () => {
    pieceManager.addPiece('p', 'white', 6, 4);
    const spy = vi.spyOn(mockSceneManager.scene, 'remove');

    pieceManager.removePiece(6, 4);

    expect(spy).toHaveBeenCalled();
    expect(pieceManager.pieces['6,4']).toBeUndefined();
  });

  test('updateFromGameState should populate pieces from board', () => {
    const mockGame = {
      board: Array(9)
        .fill(null)
        .map(() => Array(9).fill(null)),
    };
    mockGame.board[6][4] = { type: 'p', color: 'white' };
    mockGame.board[0][4] = { type: 'k', color: 'black' };

    pieceManager.updateFromGameState(mockGame as any);

    expect(Object.keys(pieceManager.pieces).length).toBe(2);
    expect(pieceManager.pieces['6,4']).toBeDefined();
    expect(pieceManager.pieces['0,4']).toBeDefined();
  });

  test('highlightMoves should add highlight markers to scene', () => {
    const spy = vi.spyOn(mockSceneManager.scene, 'add');
    const moves = [
      { r: 4, c: 4 },
      { r: 5, c: 4 },
    ];

    pieceManager.highlightMoves(moves);

    expect(spy).toHaveBeenCalledTimes(2);
    expect(pieceManager.highlights.length).toBe(2);
  });

  test('clearHighlights should remove markers from scene', () => {
    pieceManager.highlightMoves([{ r: 4, c: 4 }]);
    const spy = vi.spyOn(mockSceneManager.scene, 'remove');

    pieceManager.clearHighlights();

    expect(spy).toHaveBeenCalled();
    expect(pieceManager.highlights.length).toBe(0);
  });

  test('updateSetupHighlights should add zones to scene', () => {
    const spy = vi.spyOn(mockSceneManager.scene, 'add');
    const mockGame = {
      phase: 'SETUP_WHITE_PIECES',
      whiteCorridor: 3,
    };

    pieceManager.updateSetupHighlights(mockGame as any);

    expect(spy).toHaveBeenCalled();
    expect(pieceManager.highlights.length).toBe(9);
  });

  test('updateSetupHighlights should handle black corridor', () => {
    const spy = vi.spyOn(mockSceneManager.scene, 'add');
    const mockGame = {
      phase: 'SETUP_BLACK_PIECES',
      blackCorridor: 3,
    };

    pieceManager.updateSetupHighlights(mockGame as any);

    expect(spy).toHaveBeenCalled();
    expect(pieceManager.highlights.length).toBe(9);
  });

  test('setSkin should recreate all pieces with new skin', () => {
    pieceManager.addPiece('p', 'white', 6, 4);
    const removeSpy = vi.spyOn(pieceManager, 'removePiece');
    const addSpy = vi.spyOn(pieceManager, 'addPiece');

    pieceManager.setSkin('neon');

    expect(pieceManager.currentSkin).toBe('neon');
    expect(removeSpy).toHaveBeenCalledWith(6, 4);
    expect(addSpy).toHaveBeenCalledWith('p', 'white', 6, 4);
  });

  test('animateMove should update piece position', async () => {
    const raSpy = vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb: any) => {
      setTimeout(cb, 0);
      return 0;
    });

    pieceManager.addPiece('p', 'white', 6, 4);
    const initialPiece = pieceManager.pieces['6,4'];

    const promise = pieceManager.animateMove(6, 4, 4, 4);

    for (let i = 0; i < 6; i++) {
      vi.advanceTimersByTime(100);
    }

    await promise;

    expect(initialPiece.userData.row).toBe(4);
    expect(initialPiece.userData.col).toBe(4);
    expect(pieceManager.pieces['4,4']).toBeDefined();
    raSpy.mockRestore();
  });

  test('playBattleSequence should invoke battleAnimator', async () => {
    pieceManager.init();
    const spy = vi.spyOn(pieceManager.battleAnimator!, 'playBattle');

    const attacker = { type: 'q', color: 'white' };
    const defender = { type: 'p', color: 'black' };

    await pieceManager.playBattleSequence(
      attacker as any,
      defender as any,
      { r: 6, c: 4 } as any,
      { r: 4, c: 4 } as any
    );

    expect(spy).toHaveBeenCalled();
    expect(pieceManager.animating).toBe(false);
  });

  test('playBattleSequence should handle heavy and medium effects', async () => {
    const { triggerVibration, shakeScreen } = await import('../../../js/effects.js');
    pieceManager.init();

    await pieceManager.playBattleSequence(
      { type: 'q', color: 'white' } as any,
      { type: 'p' } as any,
      { r: 6, c: 4 },
      { r: 4, c: 4 }
    );
    expect(triggerVibration).toHaveBeenCalledWith('heavy');
    expect(shakeScreen).toHaveBeenCalledWith(8, 400);

    await pieceManager.playBattleSequence(
      { type: 'p', color: 'white' } as any,
      { type: 'p' } as any,
      { r: 6, c: 4 },
      { r: 4, c: 4 }
    );
    expect(triggerVibration).toHaveBeenCalledWith('medium');
    expect(shakeScreen).toHaveBeenCalledWith(3, 200);
  });

  test('updateFromGameState should remove previously placed pieces', () => {
    pieceManager.addPiece('p', 'white', 6, 4);
    const oldPiece = pieceManager.pieces['6,4'];
    const spy = vi.spyOn(mockSceneManager.scene, 'remove');

    const mockGame = {
      board: Array(9)
        .fill(null)
        .map(() => Array(9).fill(null)),
    };
    mockGame.board[0][0] = { type: 'r', color: 'black' };

    pieceManager.updateFromGameState(mockGame as any);

    expect(spy).toHaveBeenCalledWith(oldPiece);
    expect(Object.keys(pieceManager.pieces)).toEqual(['0,0']);
  });

  test('highlightLastMove should mark from and to squares and replace old markers', () => {
    const addSpy = vi.spyOn(mockSceneManager.scene, 'add');
    const removeSpy = vi.spyOn(mockSceneManager.scene, 'remove');
    const game = {
      moveHistory: [{ from: { r: 6, c: 4 }, to: { r: 4, c: 4 } }],
    };

    pieceManager.highlightLastMove(game as any);

    expect(pieceManager.lastMoveHighlights).toHaveLength(2);
    expect(pieceManager.lastMoveHighlights[0].userData).toMatchObject({
      type: 'last-move',
      row: 6,
      col: 4,
    });
    expect(pieceManager.lastMoveHighlights[1].userData).toMatchObject({
      type: 'last-move',
      row: 4,
      col: 4,
    });
    const firstMarkers = [...pieceManager.lastMoveHighlights];

    // Zweiter Aufruf ersetzt die Marker statt sie zu stapeln.
    pieceManager.highlightLastMove(game as any);
    expect(removeSpy).toHaveBeenCalledWith(firstMarkers[0]);
    expect(removeSpy).toHaveBeenCalledWith(firstMarkers[1]);
    expect(pieceManager.lastMoveHighlights).toHaveLength(2);
    expect(addSpy).toHaveBeenCalledTimes(4);

    // Ohne Zugverlauf: alte Marker abräumen und nichts Neues setzen.
    pieceManager.highlightLastMove({ moveHistory: [] } as any);
    expect(pieceManager.lastMoveHighlights).toHaveLength(0);
  });

  test('syncSelectionFromGame shows move rings + selected marker, clears both without selection', () => {
    pieceManager.syncSelectionFromGame({
      phase: 'PLAY',
      selectedSquare: { r: 6, c: 4 },
      validMoves: [
        { r: 5, c: 4 },
        { r: 4, c: 4 },
      ],
    } as any);
    expect(pieceManager.highlights).toHaveLength(2);
    expect(pieceManager.selectedMarker).not.toBeNull();
    expect(pieceManager.selectedMarker!.visible).toBe(true);
    expect(pieceManager.selectedMarker!.userData).toMatchObject({
      type: 'selected',
      row: 6,
      col: 4,
    });

    pieceManager.syncSelectionFromGame({
      phase: 'PLAY',
      selectedSquare: null,
      validMoves: null,
    } as any);
    expect(pieceManager.highlights).toHaveLength(0);
    expect(pieceManager.selectedMarker!.visible).toBe(false);

    // Setup phases keep their zone highlights untouched.
    pieceManager.highlightZones([{ r: 0, c: 0 }], 0x6366f1);
    pieceManager.syncSelectionFromGame({ phase: 'SETUP_WHITE_KING' } as any);
    expect(pieceManager.highlights).toHaveLength(1);
  });

  test('removePiece disposes the detached piece geometries and materials', () => {
    const geometry = new THREE.BoxGeometry(1, 1, 1);
    const material = new THREE.MeshStandardMaterial();
    const group = new THREE.Group();
    group.add(new THREE.Mesh(geometry, material));
    const geoSpy = vi.spyOn(geometry, 'dispose');
    const matSpy = vi.spyOn(material, 'dispose');
    pieceManager.pieces['0,0'] = group;
    mockSceneManager.scene.add(group);

    pieceManager.removePiece(0, 0);

    expect(geoSpy).toHaveBeenCalledTimes(1);
    expect(matSpy).toHaveBeenCalledTimes(1);
    expect(pieceManager.pieces['0,0']).toBeUndefined();
    expect(mockSceneManager.scene.children).not.toContain(group);
  });

  test('updateFromGameState disposes cleared pieces; clearHighlights disposes ring resources', () => {
    const geometry = new THREE.BoxGeometry(1, 1, 1);
    const material = new THREE.MeshStandardMaterial();
    const group = new THREE.Group();
    group.add(new THREE.Mesh(geometry, material));
    const geoSpy = vi.spyOn(geometry, 'dispose');
    pieceManager.pieces['0,0'] = group;
    mockSceneManager.scene.add(group);

    pieceManager.updateFromGameState({
      board: Array(9)
        .fill(null)
        .map(() => Array(9).fill(null)),
      boardSize: 9,
      phase: 'PLAY',
      moveHistory: [],
      selectedSquare: null,
      validMoves: null,
    } as any);
    expect(geoSpy).toHaveBeenCalledTimes(1);

    pieceManager.highlightMoves([{ r: 1, c: 1 }]);
    const marker = pieceManager.highlights[0];
    const ringGeoSpy = vi.spyOn(marker.geometry, 'dispose');
    const ringMatSpy = vi.spyOn(marker.material as THREE.Material, 'dispose');
    pieceManager.clearHighlights();
    expect(ringGeoSpy).toHaveBeenCalledTimes(1);
    expect(ringMatSpy).toHaveBeenCalledTimes(1);
    expect(pieceManager.highlights).toHaveLength(0);
  });

  test('updateSetupHighlights should add the white king corridor zone', () => {
    const spy = vi.spyOn(mockSceneManager.scene, 'add');
    const mockGame = {
      phase: 'SETUP_WHITE_KING',
    };

    pieceManager.updateSetupHighlights(mockGame as any);

    expect(spy).toHaveBeenCalled();
    // 3 Reihen × 9 Spalten an der weißen Grundseite.
    expect(pieceManager.highlights.length).toBe(27);
  });

  test('animateMove with capture should spawn and clean up burst particles', async () => {
    const raSpy = vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb: any) => {
      setTimeout(cb, 0);
      return 0;
    });
    pieceManager.addPiece('p', 'white', 6, 4);
    pieceManager.addPiece('p', 'black', 4, 4);
    const addSpy = vi.spyOn(mockSceneManager.scene, 'add');
    const removeSpy = vi.spyOn(mockSceneManager.scene, 'remove');

    const promise = pieceManager.animateMove(6, 4, 4, 4, true);
    for (let i = 0; i < 14; i++) {
      vi.advanceTimersByTime(100);
    }
    await promise;

    const particles = addSpy.mock.calls
      .map(c => c[0])
      .filter(
        (o: any) => o instanceof THREE.Mesh && o.geometry instanceof THREE.SphereGeometry
      );
    expect(particles).toHaveLength(12);
    // Nach Ablauf der 600-ms-Animation sind die Partikel wieder aus der Szene.
    for (const p of particles) {
      expect(removeSpy).toHaveBeenCalledWith(p);
    }
    raSpy.mockRestore();
  });

  test('playBattleSequence should log error on failure', async () => {
    const { logger } = await import('../../../js/logger.js');
    pieceManager.init();
    vi.spyOn(pieceManager.battleAnimator!, 'playBattle').mockRejectedValue(new Error('Mock Error'));

    await pieceManager.playBattleSequence(
      { type: 'p' } as any,
      { type: 'p' } as any,
      { r: 6, c: 4 },
      { r: 4, c: 4 }
    );

    expect(logger.error).toHaveBeenCalled();
    expect(pieceManager.animating).toBe(false);
  });
});
