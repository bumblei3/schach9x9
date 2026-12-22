/**
 * Scene Manager for 3D Battle Chess
 * Handles THREE.js scene setup, camera, lighting, and board rendering
 */

import type { Player } from '../../types/core.js';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { BOARD_SIZE, isBlockedCell, type BoardShape } from '../../config.js';
import { logger } from '../../logger.js';
import { frameDom } from '../../domTimer.js';

/**
 * Shadow map type for the WebGL renderer.
 *
 * three.js removed `PCFSoftShadowMap` in r186: assigning it logs
 * "PCFSoftShadowMap has been removed. Using PCFShadowMap instead." on every
 * page load (the renderer is built eagerly) and then silently falls back
 * anyway. Name the type we actually get.
 */
export const SHADOW_MAP_TYPE = THREE.PCFShadowMap;

export class SceneManager3D {
  public container: HTMLElement;
  public scene: THREE.Scene | null;
  public camera: THREE.PerspectiveCamera | null;
  private playerSide: Player = 'white';
  public renderer: THREE.WebGLRenderer | null;
  public controls: OrbitControls | null;
  public boardGroup: THREE.Group | null;
  /** Squares along one edge of the board currently in the scene. */
  public boardEdge: number | null;
  public boardShape: BoardShape;
  public squareSize: number;
  public currentTheme: string;
  public boundAnimate: () => void;
  public boundResize: () => void;
  public enabled: boolean;

  constructor(containerElement: HTMLElement) {
    this.container = containerElement;
    this.scene = null;
    this.camera = null;
    this.renderer = null;
    this.controls = null;
    this.boardGroup = null;
    this.boardEdge = null;
    this.boardShape = 'standard';
    this.squareSize = 1;

    // Default settings
    this.currentTheme = 'classic';
    this.boundAnimate = this.animate.bind(this);
    this.boundResize = this.onWindowResize.bind(this);
    this.enabled = false;
  }

  /**
   * Initialize the 3D scene
   /** Initialize the 3D scene */
  async init(): Promise<boolean> {
    try {
      logger.info('Setting up 3D scene...');

      if (!this.container) {
        logger.error('3D container is null!');
        return false;
      }

      // Wait for container to have dimensions (with retries)
      let width = this.container.clientWidth;
      let height = this.container.clientHeight;
      let retries = 10;

      while ((width === 0 || height === 0) && retries > 0) {
        logger.warn(`Container has zero dimensions, waiting... (${retries} retries left)`);
        await new Promise(r => setTimeout(r, 100));
        width = this.container.clientWidth;
        height = this.container.clientHeight;
        retries--;
      }

      if (width === 0 || height === 0) {
        logger.error('Container has zero dimensions after retries!');
        return false;
      }

      // Scene
      this.scene = new THREE.Scene();

      // Camera
      const aspect = width / height;
      this.camera = new THREE.PerspectiveCamera(45, aspect, 0.1, 1000);
      this.camera.position.set(0, 12, this.playerSide === 'black' ? -12 : 12);
      this.camera.lookAt(0, 0, 0);

      // Renderer - with headless CI fallback
      const canvas = document.createElement('canvas');
      let gl: WebGLRenderingContext | WebGL2RenderingContext | null = null;

      try {
        gl =
          canvas.getContext('webgl2', {
            antialias: true,
            alpha: true,
            preserveDrawingBuffer: true,
            failIfMajorPerformanceCaveat: false,
          }) ||
          canvas.getContext('webgl', {
            antialias: true,
            alpha: true,
            preserveDrawingBuffer: true,
            failIfMajorPerformanceCaveat: false,
          });
      } catch (e) {
        logger.warn('WebGL context creation failed:', e);
      }

      if (!gl) {
        logger.error('WebGL context could not be created - falling back to software renderer');
        return false;
      }

      this.renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: true,
        preserveDrawingBuffer: true,
      });
      this.renderer.setSize(width, height);
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = SHADOW_MAP_TYPE;
      this.renderer.setClearColor(0x000000, 0); // Transparent clear color

      // Clear container
      while (this.container.firstChild) {
        this.container.removeChild(this.container.firstChild);
      }

      this.container.appendChild(this.renderer.domElement);

      // Controls
      this.controls = new OrbitControls(this.camera, this.renderer.domElement);
      this.controls.enableDamping = true;
      this.controls.dampingFactor = 0.05;
      this.controls.maxPolarAngle = Math.PI / 2.2;
      this.controls.minDistance = 8;
      this.controls.maxDistance = 30;
      this.controls.target.set(0, 0, 0);
      // Panning would move the target off the board center; the battle
      // camera restore also assumes an origin target. Double-click resets.
      this.controls.enablePan = false;

      // Lighting
      this.setupLighting();

      // Create board
      this.createBoard();

      // Handle window resize
      window.addEventListener('resize', this.boundResize);

      // Start loop
      this.enabled = true;
      this.animate();

      // Force initial resize and render
      this.onWindowResize();
      this.renderer.render(this.scene, this.camera);

      return true;
    } catch (error) {
      logger.error('Failed to initialize 3D scene:', error);
      return false;
    }
  }

  setupLighting(): void {
    if (!this.scene) return;

    const hemiLight = new THREE.HemisphereLight(0xffffff, 0x444444, 0.6);
    hemiLight.position.set(0, 20, 0);
    this.scene.add(hemiLight);

    const mainLight = new THREE.DirectionalLight(0xffffff, 1.2);
    mainLight.position.set(5, 15, 8);
    mainLight.castShadow = true;

    mainLight.shadow.mapSize.width = 2048;
    mainLight.shadow.mapSize.height = 2048;
    mainLight.shadow.camera.near = 0.5;
    mainLight.shadow.camera.far = 50;
    mainLight.shadow.camera.left = -15;
    mainLight.shadow.camera.right = 15;
    mainLight.shadow.camera.top = 15;
    mainLight.shadow.camera.bottom = -15;
    mainLight.shadow.bias = -0.001;

    this.scene.add(mainLight);

    const rimLight = new THREE.DirectionalLight(0x4466ff, 0.5);
    rimLight.position.set(-5, 5, -10);
    this.scene.add(rimLight);
  }

  getThemeColors(theme: string): { light: number; dark: number } {
    const themes: Record<string, { light: number; dark: number }> = {
      classic: { light: 0xe8dcc0, dark: 0x6b5d4f },
      blue: { light: 0x87ceeb, dark: 0x4682b4 },
      green: { light: 0x90ee90, dark: 0x228b22 },
      wood: { light: 0xdeb887, dark: 0x8b4513 },
      dark: { light: 0x4a4a4a, dark: 0x2a2a2a },
    };
    return themes[theme] || themes.classic;
  }

  /** Rebuild when the edge length or the Kreuz corners change. */
  ensureBoard(size: number, shape: BoardShape = 'standard'): void {
    if (!this.scene) return;
    if (this.boardGroup && this.boardEdge === size && this.boardShape === shape) return;
    this.createBoard(size, shape);
  }

  createBoard(size: number = BOARD_SIZE, shape: BoardShape = 'standard'): void {
    if (!this.scene) return;

    this.disposeBoard();
    this.boardEdge = size;
    this.boardShape = shape;
    this.boardGroup = new THREE.Group();
    this.currentTheme = localStorage.getItem('chess_theme') || 'classic';

    const squareGeometry = new THREE.BoxGeometry(this.squareSize, 0.1, this.squareSize);
    const colors = this.getThemeColors(this.currentTheme);

    for (let row = 0; row < size; row++) {
      for (let col = 0; col < size; col++) {
        if (isBlockedCell(row, col, shape)) continue;
        const isLight = (row + col) % 2 === 0;
        const material = new THREE.MeshStandardMaterial({
          color: isLight ? colors.light : colors.dark,
          roughness: 0.7,
          metalness: 0.1,
        });

        const square = new THREE.Mesh(squareGeometry, material);
        const pos = this.boardToWorld(row, col);
        square.position.set(pos.x, -0.05, pos.z);
        square.receiveShadow = true;
        square.userData = { row, col, type: 'square', isLight };

        this.boardGroup.add(square);
      }
    }

    this.addCoordinateLabels();
    this.scene.add(this.boardGroup);
  }

  addCoordinateLabels(): void {
    if (!this.boardGroup) return;

    const edge = this.boardEdge ?? BOARD_SIZE;
    const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i'].slice(0, edge);
    const ranks = ['1', '2', '3', '4', '5', '6', '7', '8', '9'].slice(0, edge);

    const offset = (edge * this.squareSize) / 2;

    files.forEach((file, index) => {
      const sprite = this.createTextSprite(file);
      const pos = this.boardToWorld(0, index);
      sprite.position.set(pos.x, 0.05, offset);
      this.boardGroup!.add(sprite);

      const spriteTop = this.createTextSprite(file);
      spriteTop.position.set(pos.x, 0.05, -offset);
      this.boardGroup!.add(spriteTop);
    });

    ranks.forEach((rank, index) => {
      const sprite = this.createTextSprite(rank);
      const pos = this.boardToWorld(edge - 1 - index, 0); // Reihe 1 liegt bei Weiß
      sprite.position.set(-offset, 0.05, pos.z);
      this.boardGroup!.add(sprite);

      const spriteRight = this.createTextSprite(rank);
      spriteRight.position.set(offset, 0.05, pos.z);
      this.boardGroup!.add(spriteRight);
    });
  }

  createTextSprite(text: string): THREE.Sprite {
    const canvas = document.createElement('canvas');
    const size = 128;
    canvas.width = size;
    canvas.height = size;

    const context = canvas.getContext('2d');
    if (context) {
      context.fillStyle = 'rgba(0,0,0,0)';
      context.fillRect(0, 0, size, size);

      context.font = 'bold 80px "Outfit", Arial, sans-serif';
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.strokeStyle = 'rgba(0, 0, 0, 0.8)';
      context.lineWidth = 4;
      context.strokeText(text.toUpperCase(), size / 2, size / 2);

      context.fillStyle = '#ffffff';
      context.fillText(text.toUpperCase(), size / 2, size / 2);
    }

    const texture = new THREE.CanvasTexture(canvas);
    const material = new THREE.SpriteMaterial({ map: texture });
    const sprite = new THREE.Sprite(material);
    sprite.scale.set(0.6, 0.6, 1);

    return sprite;
  }

  boardToWorld(row: number, col: number): { x: number; z: number } {
    const offset = ((this.boardEdge ?? BOARD_SIZE) - 1) / 2;
    const x = (col - offset) * this.squareSize;
    const z = (row - offset) * this.squareSize;
    return { x, z };
  }

  /** Setzt die Kamera hinter die Seite des Spielers, sobald die Farbe wechselt. */
  setPlayerSide(color: Player): void {
    if (this.playerSide === color) return;
    this.playerSide = color;
    this.resetCamera();
  }

  /** Restore the default camera view behind the player's side (target origin). */
  resetCamera(): void {
    if (!this.camera) return;
    this.camera.position.set(0, 12, this.playerSide === 'black' ? -12 : 12);
    this.camera.lookAt(0, 0, 0);
    if (this.controls) {
      this.controls.target.set(0, 0, 0);
      this.controls.update();
    }
  }

  onWindowResize(): void {
    if (!this.camera || !this.renderer || !this.container) return;

    const width = this.container.clientWidth;
    const height = this.container.clientHeight;

    if (width === 0 || height === 0) return;

    const aspect = width / height;
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();

    this.renderer.setSize(width, height);
  }

  animate(): void {
    if (!this.enabled) return;

    frameDom(this.boundAnimate);

    if (this.controls) this.controls.update();
    if (this.renderer && this.scene && this.camera) {
      this.renderer.render(this.scene, this.camera);
    }
  }

  setTheme(themeName: string): void {
    if (!this.boardGroup || !this.scene) return;
    this.currentTheme = themeName;
    const colors = this.getThemeColors(themeName);

    this.boardGroup.children.forEach(child => {
      const square = child as THREE.Mesh;
      if (square.userData && square.userData.type === 'square') {
        const isLight = square.userData.isLight;
        const mat = square.material as THREE.MeshStandardMaterial;
        mat.color.setHex(isLight ? colors.light : colors.dark);
      }
    });
  }

  private disposeBoard(): void {
    if (!this.boardGroup) return;
    this.scene?.remove(this.boardGroup);

    const geometries = new Set<THREE.BufferGeometry>();
    const materials = new Set<THREE.Material>();
    this.boardGroup.traverse(object => {
      const mesh = object as THREE.Mesh;
      if (mesh.geometry) geometries.add(mesh.geometry);
      if (Array.isArray(mesh.material)) mesh.material.forEach(material => materials.add(material));
      else if (mesh.material) materials.add(mesh.material);
    });
    geometries.forEach(geometry => geometry.dispose());
    materials.forEach(material => {
      const textured = material as THREE.Material & { map?: THREE.Texture | null };
      textured.map?.dispose();
      material.dispose();
    });
    this.boardGroup = null;
  }

  dispose(): void {
    this.enabled = false;
    window.removeEventListener('resize', this.boundResize);
    this.controls?.dispose();
    this.renderer?.dispose();

    if (this.scene) {
      this.scene.traverse(object => {
        const mesh = object as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();

        if (mesh.material) {
          if (Array.isArray(mesh.material)) {
            mesh.material.forEach(m => m.dispose());
          } else {
            (mesh.material as THREE.Material).dispose();
          }
        }
      });
    }

    if (this.renderer?.domElement && this.renderer.domElement.parentNode) {
      this.renderer.domElement.parentNode.removeChild(this.renderer.domElement);
    }
  }
}
