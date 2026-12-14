import * as PIXI from 'pixi.js';
import { TILE_SIZE } from './MapManager';
import { TowerManager } from './TowerManager';
import { StateManager, AppState } from '../core/StateManager';

/**
 * INPUT MANAGER
 * Grid clicks, right-click and Escape. Must be destroyed with its game session.
 */
export class InputManager {
    constructor(private readonly app: PIXI.Application, private readonly towerManager: TowerManager) {
        app.stage.eventMode = 'static';
        app.stage.on('pointerdown', this.onStageDown);
        window.addEventListener('keydown', this.onKeyDown);
        window.addEventListener('contextmenu', this.onContextMenu);
    }

    private readonly onStageDown = (e: PIXI.FederatedPointerEvent) => {
        if (e.button === 2) return; // handled by the context menu event
        const state = StateManager.instance.currentState;
        if (state !== AppState.GAME_PREP && state !== AppState.GAME_WAVE && state !== AppState.WAVE_PREP) return;

        const local = this.app.stage.toLocal(e.global);
        const gridX = Math.floor(local.x / TILE_SIZE);
        const gridY = Math.floor(local.y / TILE_SIZE);
        if (this.towerManager.handleStageClick(gridX, gridY)) return;

        const found = this.towerManager.towers.find(t =>
            Math.floor(t.container.x / TILE_SIZE) === gridX && Math.floor(t.container.y / TILE_SIZE) === gridY);
        this.clear();
        if (found) this.towerManager.selectTower(found);
    };

    private readonly onKeyDown = (e: KeyboardEvent) => { if (e.key === 'Escape') this.clear(); };
    private readonly onContextMenu = (e: MouseEvent) => { e.preventDefault(); this.clear(); };

    private clear() {
        this.towerManager.deselectTower();
        this.towerManager.cancelPlacement();
    }

    public destroy() {
        this.app.stage.off('pointerdown', this.onStageDown);
        window.removeEventListener('keydown', this.onKeyDown);
        window.removeEventListener('contextmenu', this.onContextMenu);
    }
}
