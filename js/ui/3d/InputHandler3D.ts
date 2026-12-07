/**
 * Input Handler for 3D Battle Chess
 * Handles mouse interactions and raycasting
 */

import * as THREE from 'three';
import type { SceneManager3D } from './SceneManager3D.js';
import type { PieceManager3D } from './PieceManager3D.js';

/** Pointer travel beyond this (px) between down and click counts as an orbit drag, not a board click. */
const CLICK_DRAG_THRESHOLD_PX = 6;

export class InputHandler3D {
  public sceneManager: SceneManager3D;
  public pieceManager: PieceManager3D;
  public raycaster: THREE.Raycaster;
  public mouse: THREE.Vector2;
  public clickHandler: (_event: MouseEvent) => void;
  public pointerDownHandler: (_event: PointerEvent) => void;
  public dblClickHandler: () => void;
  public enabled: boolean;
  private downX = 0;
  private downY = 0;
  private hasDownPos = false;

  constructor(sceneManager: SceneManager3D, pieceManager: PieceManager3D) {
    this.sceneManager = sceneManager;
    this.pieceManager = pieceManager;
    this.raycaster = new THREE.Raycaster();
    this.mouse = new THREE.Vector2();
    this.clickHandler = this.onClick.bind(this);
    this.pointerDownHandler = (e: PointerEvent) => {
      this.downX = e.clientX;
      this.downY = e.clientY;
      this.hasDownPos = true;
    };
    this.dblClickHandler = () => this.sceneManager.resetCamera?.();
    this.enabled = false;
  }

  enable(): void {
    if (this.enabled) return;
    if (this.sceneManager.renderer) {
      this.sceneManager.renderer.domElement.addEventListener('click', this.clickHandler);
      this.sceneManager.renderer.domElement.addEventListener(
        'pointerdown',
        this.pointerDownHandler
      );
      this.sceneManager.renderer.domElement.addEventListener('dblclick', this.dblClickHandler);
    }
    this.enabled = true;
  }

  disable(): void {
    if (!this.enabled) return;
    if (this.sceneManager.renderer) {
      this.sceneManager.renderer.domElement.removeEventListener('click', this.clickHandler);
      this.sceneManager.renderer.domElement.removeEventListener(
        'pointerdown',
        this.pointerDownHandler
      );
      this.sceneManager.renderer.domElement.removeEventListener('dblclick', this.dblClickHandler);
    }
    this.enabled = false;
  }

  onClick(event: MouseEvent): void {
    if (this.pieceManager.animating) return;
    if (!this.sceneManager.renderer || !this.sceneManager.camera) return;

    // A click that ends far from its pointerdown was an orbit drag — the
    // camera moved, the player did not mean to select/move there.
    if (this.hasDownPos) {
      const dx = event.clientX - this.downX;
      const dy = event.clientY - this.downY;
      this.hasDownPos = false;
      if (dx * dx + dy * dy > CLICK_DRAG_THRESHOLD_PX * CLICK_DRAG_THRESHOLD_PX) return;
    }

    const rect = this.sceneManager.renderer.domElement.getBoundingClientRect();
    this.mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.mouse, this.sceneManager.camera);

    // Objects to intersect: Board group children (squares) + Pieces
    const boardObjects = this.sceneManager.boardGroup ? this.sceneManager.boardGroup.children : [];
    const pieceObjects = Object.values(this.pieceManager.pieces);
    const allObjects = [...boardObjects, ...pieceObjects];

    const intersects = this.raycaster.intersectObjects(allObjects, true);

    if (intersects.length > 0) {
      for (const intersect of intersects) {
        const obj = intersect.object;

        let target: THREE.Object3D | null = obj;
        while (target) {
          if (target.userData && target.userData.row !== undefined) {
            const clickEvent = new CustomEvent('board3dclick', {
              detail: {
                row: target.userData.row,
                col: target.userData.col,
                type: target.userData.type,
                color: target.userData.color,
              },
            });
            window.dispatchEvent(clickEvent);
            return; // Handled
          }
          target = target.parent;
          if (target === this.sceneManager.scene) break;
        }
      }
    }
  }

  dispose(): void {
    this.disable();
  }
}
