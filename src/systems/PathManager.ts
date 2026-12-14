import * as PIXI from 'pixi.js';
import { MacroCell } from '../core/Level';

export interface GridCoord { x: number; y: number; }

interface Segment {
    start: number;      // distance from the beginning of the path
    length: number;
    angle: number;
    from: PIXI.Point;
    to: PIXI.Point;
    fromN: PIXI.Point;  // sideways direction at each end, mitred at corners
    toN: PIXI.Point;
}

/**
 * PATH MANAGER
 * Turns a level's path into grid cells and a continuous line for units to follow.
 * Lane offsets are mitred at corners, so units turn without jumping sideways.
 */
export class PathManager {
    public pathCells: GridCoord[] = [];
    public startNodePos = new PIXI.Point(0, 0);
    public endNodePos = new PIXI.Point(0, 0);
    public totalLength = 0;

    private readonly TILE_SIZE = 40;
    private segments: Segment[] = [];

    public setPath(path: MacroCell[]) {
        const T = this.TILE_SIZE;
        this.pathCells = [];
        for (const m of path) {
            for (let ix = 0; ix < 2; ix++) {
                for (let iy = 0; iy < 2; iy++) this.pathCells.push({ x: m.mx * 2 + ix, y: m.mr * 2 + 1 + iy });
            }
        }

        const centre = (m: MacroCell) => new PIXI.Point((m.mx * 2 + 1) * T, (m.mr * 2 + 2) * T);
        const raw = path.map(centre);
        raw.unshift(new PIXI.Point(-T, raw[0].y)); // units enter from off-screen
        raw[raw.length - 1].x = Math.min(raw[raw.length - 1].x, 1520);

        // Keep only the corners.
        const points = raw.filter((p, i) => {
            if (i === 0 || i === raw.length - 1) return true;
            const a = raw[i - 1], b = raw[i + 1];
            return !((a.x === p.x && p.x === b.x) || (a.y === p.y && p.y === b.y));
        });

        const normals = points.slice(1).map((p, i) => {
            const dx = p.x - points[i].x, dy = p.y - points[i].y, l = Math.hypot(dx, dy);
            return new PIXI.Point(-dy / l, dx / l);
        });
        const at = (i: number) => {
            const a = normals[i - 1], b = normals[i];
            if (!a) return b;
            if (!b) return a;
            return new PIXI.Point(a.x + b.x, a.y + b.y);
        };

        this.segments = [];
        this.totalLength = 0;
        for (let i = 0; i < points.length - 1; i++) {
            const from = points[i], to = points[i + 1];
            const length = Math.hypot(to.x - from.x, to.y - from.y);
            this.segments.push({
                start: this.totalLength, length, from, to,
                angle: Math.atan2(to.y - from.y, to.x - from.x),
                fromN: at(i), toN: at(i + 1)
            });
            this.totalLength += length;
        }
        this.startNodePos.set(0, points[0].y);
        this.endNodePos.copyFrom(points[points.length - 1]);
    }

    /** Segment containing a distance. Units only move forward, so they pass their last index. */
    public segmentAt(distance: number, from: number): number {
        let i = from;
        while (i < this.segments.length - 1 && distance >= this.segments[i].start + this.segments[i].length) i++;
        return i;
    }

    public place(target: PIXI.Container, distance: number, index: number, offset: number): number {
        const s = this.segments[index];
        const t = Math.max(0, Math.min(1, (distance - s.start) / s.length));
        target.x = s.from.x + (s.to.x - s.from.x) * t + (s.fromN.x + (s.toN.x - s.fromN.x) * t) * offset;
        target.y = s.from.y + (s.to.y - s.from.y) * t + (s.fromN.y + (s.toN.y - s.fromN.y) * t) * offset;
        return s.angle;
    }
}
