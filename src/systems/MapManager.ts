import * as PIXI from 'pixi.js';
import { GridCoord } from './PathManager';
import { NeuralBrain } from './NeuralBrain';

export const TILE_SIZE = 40;
export const GRID_COLS = 40;
export const GRID_ROWS = 14;

/**
 * MAP MANAGER v14.0: Definitive Authority Void
 * Layering: GRID (Bottom) -> OPAQUE BLACK PATH (Middle) -> SIDE BORDERS (Top).
 */
export class MapManager {
    private container: PIXI.Container;
    private backdropGraphics: PIXI.Graphics;
    private gridGraphics: PIXI.Graphics;
    private pathGraphics: PIXI.Graphics;
    private borderGraphics: PIXI.Graphics;
    private corruption = -1;
    /** Stage units per screen pixel, so lines never get thinner than about one pixel. */
    private pixel = 1;
    private lastPath: GridCoord[] = [];
    private lastBackdrop: [number, number, number, number] | null = null;
    
    constructor() {
        this.container = new PIXI.Container();
        this.backdropGraphics = new PIXI.Graphics();
        this.gridGraphics = new PIXI.Graphics();
        this.pathGraphics = new PIXI.Graphics();
        this.borderGraphics = new PIXI.Graphics();
        
        // TRIPLE-LOCK STACK
        this.container.addChild(this.backdropGraphics);
        this.container.addChild(this.gridGraphics);
        this.container.addChild(this.pathGraphics);
        this.container.addChild(this.borderGraphics);
        
        this.drawGrid();
        this.setCorruption(0);
    }

    public getContainer() { return this.container; }

    /** Called when the screen changes size, with the map's scale. */
    public setScreenScale(scale: number) {
        const pixel = 1 / Math.max(0.01, scale);
        if (Math.abs(pixel - this.pixel) < 0.001) return;
        this.pixel = pixel;
        this.drawGrid();
        if (this.lastPath.length) this.setPathFromCells(this.lastPath);
        if (this.lastBackdrop) this.drawBackdrop(...this.lastBackdrop);
    }

    private lineWidth(base: number) { return Math.max(base, 1.1 * this.pixel); }

    public setPathFromCells(pathCells: GridCoord[]) {
        this.lastPath = pathCells;
        NeuralBrain.getInstance().mapGridAvailability(GRID_COLS, GRID_ROWS, pathCells);

        this.pathGraphics.clear();
        this.borderGraphics.clear();
        
        // 1. THE BLACK VOID (Masks all grid lines)
        this.pathGraphics.beginPath();
        for (const cell of pathCells) {
            this.pathGraphics.rect(cell.x * TILE_SIZE, cell.y * TILE_SIZE, TILE_SIZE, TILE_SIZE);
        }
        this.pathGraphics.fill({ color: 0x000000, alpha: 1.0 });

        // 2. THE SIDE BORDERS (Exterior definition)
        const pathSet = new Set(pathCells.map(c => `${c.x},${c.y}`));
        for (const cell of pathCells) {
            const { x, y } = cell;
            const px = x * TILE_SIZE;
            const py = y * TILE_SIZE;

            if (!pathSet.has(`${x},${y - 1}`)) this.borderGraphics.moveTo(px, py).lineTo(px + TILE_SIZE, py);
            if (!pathSet.has(`${x},${y + 1}`)) this.borderGraphics.moveTo(px, py + TILE_SIZE).lineTo(px + TILE_SIZE, py + TILE_SIZE);
            if (!pathSet.has(`${x - 1},${y}`)) this.borderGraphics.moveTo(px, py).lineTo(px, py + TILE_SIZE);
            if (!pathSet.has(`${x + 1},${y}`)) this.borderGraphics.moveTo(px + TILE_SIZE, py).lineTo(px + TILE_SIZE, py + TILE_SIZE);
        }
        this.borderGraphics.stroke({ color: 0xffffff, width: this.lineWidth(2), alpha: 0.85 });
    }

    /** The grid turns from cyan to red as the Kernel loses integrity. */
    public setCorruption(amount: number) {
        if (amount === this.corruption) return;
        this.corruption = amount;
        const red = Math.round(255 * amount);
        const rest = 255 - red;
        this.backdropGraphics.tint = this.gridGraphics.tint = this.borderGraphics.tint = (red << 16) | (rest << 8) | rest;
    }

    /**
     * Fill the screen around the map with the same lit square grid, so any screen shape shows
     * whole squares instead of stretched ones. Towers cannot be placed there; a brighter frame
     * marks the edge of the map.
     * `left`, `top`, `right`, `bottom` are the visible area in stage units.
     */
    public drawBackdrop(left: number, top: number, right: number, bottom: number) {
        this.lastBackdrop = [left, top, right, bottom];
        const g = this.backdropGraphics;
        g.clear();
        const x0 = Math.floor(left / TILE_SIZE) * TILE_SIZE, x1 = Math.ceil(right / TILE_SIZE) * TILE_SIZE;
        const y0 = Math.floor(top / TILE_SIZE) * TILE_SIZE, y1 = Math.ceil(bottom / TILE_SIZE) * TILE_SIZE;
        const mapW = GRID_COLS * TILE_SIZE, mapH = GRID_ROWS * TILE_SIZE;
        for (let x = x0; x <= x1; x += TILE_SIZE) {
            if (x >= 0 && x <= mapW) {   // inside the map's columns: only above and below the map
                if (y0 < 0) g.moveTo(x, y0).lineTo(x, 0);
                if (y1 > mapH) g.moveTo(x, mapH).lineTo(x, y1);
            } else g.moveTo(x, y0).lineTo(x, y1);
        }
        for (let y = y0; y <= y1; y += TILE_SIZE) {
            if (y >= 0 && y <= mapH) {
                if (x0 < 0) g.moveTo(x0, y).lineTo(0, y);
                if (x1 > mapW) g.moveTo(mapW, y).lineTo(x1, y);
            } else g.moveTo(x0, y).lineTo(x1, y);
        }
        g.stroke({ color: 0xffffff, width: this.lineWidth(1.5), alpha: 0.7 });
        // Frame around the playable map.
        g.rect(0, 0, mapW, mapH).stroke({ color: 0xffffff, width: this.lineWidth(2.5), alpha: 0.9 });
    }

    private drawGrid() {
        this.gridGraphics.clear();
        
        // HIGH-INTENSITY UNIFORM GRID
        for (let x = 0; x <= GRID_COLS; x++) {
            this.gridGraphics.moveTo(x * TILE_SIZE, 0).lineTo(x * TILE_SIZE, GRID_ROWS * TILE_SIZE);
        }
        for (let y = 0; y <= GRID_ROWS; y++) {
            this.gridGraphics.moveTo(0, y * TILE_SIZE).lineTo(GRID_COLS * TILE_SIZE, y * TILE_SIZE);
        }
        this.gridGraphics.stroke({ color: 0xffffff, width: this.lineWidth(1.5), alpha: 0.7 });

        // Tactical Node Markers
        for (let x = 0; x < GRID_COLS; x += 5) {
            for (let y = 0; y < GRID_ROWS; y += 3) {
                this.gridGraphics.rect(x * TILE_SIZE - 2, y * TILE_SIZE - 2, 4, 4);
            }
        }
        this.gridGraphics.fill({ color: 0xffffff, alpha: 0.8 });
    }
}
