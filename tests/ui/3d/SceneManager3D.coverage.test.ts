import { describe, test, expect, beforeEach, afterEach, vi } from 'vitest';
import * as THREE from 'three';
import { SceneManager3D } from '../../../js/ui/3d/SceneManager3D.js';

// Real THREE for scene/board objects; only the GL renderer (no WebGL in
// jsdom) and OrbitControls (listener plumbing) are replaced.
vi.mock('three', async importOriginal => {
  const orig = await importOriginal<any>();
  return {
    ...orig,
    WebGLRenderer: vi.fn().mockImplementation(function () {
      return {
        domElement: document.createElement('canvas'),
        setSize: vi.fn(),
        setPixelRatio: vi.fn(),
        shadowMap: { enabled: false, type: 0 },
        setClearColor: vi.fn(),
        render: vi.fn(),
        dispose: vi.fn(),
      };
    }),
  };
});

vi.mock('three/examples/jsm/controls/OrbitControls.js', () => ({
  OrbitControls: vi.fn().mockImplementation(function () {
    return {
      enableDamping: false,
      dampingFactor: 0,
      maxPolarAngle: 0,
      minDistance: 0,
      maxDistance: 0,
      enablePan: true,
      target: { set: vi.fn() },
      update: vi.fn(),
      dispose: vi.fn(),
    };
  }),
}));

vi.mock('../../../js/logger.js', () => ({
  logger: { debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn() },
}));

const origGetContext = HTMLCanvasElement.prototype.getContext;

function stub2dContext(): any {
  return {
    fillStyle: '',
    fillRect: vi.fn(),
    font: '',
    textAlign: '',
    textBaseline: '',
    strokeStyle: '',
    lineWidth: 0,
    strokeText: vi.fn(),
    fillText: vi.fn(),
  };
}

function stubGlContext(mode: 'ok' | 'null' | 'throw'): void {
  (HTMLCanvasElement.prototype as any).getContext = vi.fn((type: string) => {
    if (type === '2d') return stub2dContext();
    if (mode === 'throw') throw new Error('WebGL blocked');
    return mode === 'ok' ? {} : null;
  });
}

function sizedContainer(): HTMLElement {
  const container = document.createElement('div');
  Object.defineProperty(container, 'clientWidth', { value: 800, writable: true });
  Object.defineProperty(container, 'clientHeight', { value: 600, writable: true });
  return container;
}

function squareMeshes(sm: SceneManager3D): THREE.Mesh[] {
  return (sm.boardGroup?.children ?? []).filter(
    child => (child as THREE.Mesh).userData?.type === 'square'
  ) as THREE.Mesh[];
}

beforeEach(() => {
  document.body.innerHTML = '';
});

afterEach(() => {
  (HTMLCanvasElement.prototype as any).getContext = origGetContext;
  vi.clearAllMocks();
  document.body.innerHTML = '';
});

describe('SceneManager3D.init — failure fallbacks', () => {
  test('returns false when the container is null', async () => {
    const sm = new SceneManager3D(null as any);
    await expect(sm.init()).resolves.toBe(false);
    expect(sm.enabled).toBe(false);
  });

  test('returns false when reading container dimensions throws', async () => {
    const container = document.createElement('div');
    Object.defineProperty(container, 'clientWidth', {
      get() {
        throw new Error('layout gone');
      },
    });
    const sm = new SceneManager3D(container);

    await expect(sm.init()).resolves.toBe(false);
    expect(sm.enabled).toBe(false);
  });

  test('falls back to false when WebGL context creation throws', async () => {
    stubGlContext('throw');
    const sm = new SceneManager3D(sizedContainer());

    await expect(sm.init()).resolves.toBe(false);
    expect(sm.renderer).toBeNull();
  });

  test('falls back to false when no WebGL context is available', async () => {
    stubGlContext('null');
    const sm = new SceneManager3D(sizedContainer());

    await expect(sm.init()).resolves.toBe(false);
    expect(sm.renderer).toBeNull();
  });

  test('successful init clears pre-existing container children', async () => {
    stubGlContext('ok');
    const container = sizedContainer();
    const stale = document.createElement('span');
    container.appendChild(stale);
    const sm = new SceneManager3D(container);
    try {
      await expect(sm.init()).resolves.toBe(true);
      expect(container.contains(stale)).toBe(false);
      expect(container.contains(sm.renderer!.domElement)).toBe(true);
      expect(sm.enabled).toBe(true);
    } finally {
      sm.dispose();
    }
  });
});

describe('SceneManager3D — no-scene guards', () => {
  test('setupLighting/ensureBoard/createBoard/addCoordinateLabels/animate no-op without a scene', () => {
    const sm = new SceneManager3D(sizedContainer());

    expect(() => sm.setupLighting()).not.toThrow();
    expect(() => sm.ensureBoard(9)).not.toThrow();
    expect(sm.boardGroup).toBeNull();
    expect(() => sm.createBoard()).not.toThrow();
    expect(sm.boardGroup).toBeNull();
    expect(sm.scene).toBeNull();
    expect(() => sm.addCoordinateLabels()).not.toThrow();
    expect(() => sm.animate()).not.toThrow();
  });
});

describe('SceneManager3D — disposal with material arrays', () => {
  test('disposeBoard disposes meshes whose material is an array', () => {
    const sm = new SceneManager3D(sizedContainer());
    sm.scene = new THREE.Scene();
    sm.createBoard(9);
    const m1 = new THREE.MeshStandardMaterial();
    const m2 = new THREE.MeshStandardMaterial();
    const d1 = vi.spyOn(m1, 'dispose');
    const d2 = vi.spyOn(m2, 'dispose');
    const arrayMesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), [m1, m2] as any);
    sm.boardGroup!.add(arrayMesh);

    sm.createBoard(8);

    expect(d1).toHaveBeenCalled();
    expect(d2).toHaveBeenCalled();
    expect(squareMeshes(sm)).toHaveLength(64);
  });

  test('dispose walks array materials in the scene', () => {
    const sm = new SceneManager3D(sizedContainer());
    sm.scene = new THREE.Scene();
    const m1 = new THREE.MeshStandardMaterial();
    const m2 = new THREE.MeshStandardMaterial();
    const d1 = vi.spyOn(m1, 'dispose');
    const d2 = vi.spyOn(m2, 'dispose');
    sm.scene.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), [m1, m2] as any));

    sm.dispose();

    expect(d1).toHaveBeenCalled();
    expect(d2).toHaveBeenCalled();
    expect(sm.enabled).toBe(false);
  });
});
