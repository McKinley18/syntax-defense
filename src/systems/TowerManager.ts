import * as PIXI from 'pixi.js';
import { TILE_SIZE } from './MapManager';
import { Tower, TowerType, TOWER_CONFIGS } from '../entities/Tower';
import { Projectile } from '../entities/Projectile';
import { Effects } from './Effects';
import { Enemy } from '../entities/Enemy';
import { StateManager } from '../core/StateManager';
import { NeuralBrain } from './NeuralBrain';
import { Engine } from '../core/Engine';

const RAIL_WIDTH = 16;

/**
 * TOWER MANAGER
 * Placement, selection, upgrades, selling and projectiles.
 */
export class TowerManager {
    public towers: Tower[] = [];
    public selectedTower: Tower | null = null;

    private readonly container = new PIXI.Container();
    private readonly projectileContainer = new PIXI.Container();
    private projectiles: Projectile[] = [];
    private pool: Projectile[] = [];
    private enemies: Enemy[] = [];

    // Placement preview
    private pendingTurretType: TowerType | null = null;
    private readonly ghostTower = new PIXI.Sprite(PIXI.Texture.WHITE);
    private readonly ghostRange = new PIXI.Graphics();

    constructor(private readonly effects: Effects) {
        this.ghostTower.anchor.set(0.5);
        this.ghostTower.width = this.ghostTower.height = 30;
        this.ghostTower.alpha = 0.5;
        this.ghostTower.visible = this.ghostRange.visible = false;
        this.container.addChild(this.ghostRange, this.ghostTower);
        this.container.eventMode = 'none';
        this.projectileContainer.eventMode = 'none';
    }

    public initiatePlacement(type: TowerType) {
        if (StateManager.instance.credits < TOWER_CONFIGS[type].cost) return;
        this.pendingTurretType = type;
        this.ghostRange.clear().circle(0, 0, TOWER_CONFIGS[type].range * TILE_SIZE).fill({ color: 0xffffff, alpha: 0.1 });
    }

    /** Runs once per frame, however many simulation steps the frame needs. */
    public updatePreview() {
        const type = this.pendingTurretType;
        this.ghostTower.visible = this.ghostRange.visible = type !== null;
        if (type === null) return;
        const local = this.container.toLocal(Engine.instance.app.renderer.events.pointer.global);
        const gx = Math.floor(local.x / TILE_SIZE);
        const gy = Math.floor(local.y / TILE_SIZE);
        this.ghostTower.position.set((gx + 0.5) * TILE_SIZE, (gy + 0.5) * TILE_SIZE);
        this.ghostRange.position.copyFrom(this.ghostTower.position);
        this.ghostTower.tint = NeuralBrain.getInstance().isNodeAvailable(gx, gy) ? TOWER_CONFIGS[type].color : 0xff3300;
    }

    private readonly fire = (source: Tower, target: Enemy) => {
        if (source.type === TowerType.PRISM_BEAM) return this.fireBeam(source, target);
        if (source.type === TowerType.RAIL_CANNON) return this.fireRail(source, target);
        const p = this.pool.pop() ?? this.createProjectile();
        p.reset(source, target);
        p.sprite.visible = true;
        this.projectiles.push(p);
    };

    private hit(source: Tower, target: Enemy, damage: number, piercesArmor: boolean) {
        target.takeDamage(damage, piercesArmor);
        if (target.isDead) source.recordPurge();
    }

    private fireBeam(source: Tower, target: Enemy) {
        const a = source.container.position, b = target.container.position;
        this.effects.beam(a.x, a.y, b.x, b.y, source.config.color, 3, 10);
        this.hit(source, target, source.getBeamDamage(), false);
    }

    /** Hits everything along a straight line, out to the edge of the tower's range. */
    private fireRail(source: Tower, target: Enemy) {
        const a = source.container.position, b = target.container.position;
        const length = source.config.range * TILE_SIZE;
        const dist = Math.hypot(b.x - a.x, b.y - a.y) || 1;
        const dx = (b.x - a.x) / dist, dy = (b.y - a.y) / dist;
        this.effects.beam(a.x, a.y, a.x + dx * length, a.y + dy * length, source.config.color, 4, 14);
        for (const e of this.enemies) {
            if (e.isDead || e.isFinished) continue;
            const ex = e.container.x - a.x, ey = e.container.y - a.y;
            const along = ex * dx + ey * dy;
            const across = Math.abs(ex * dy - ey * dx);
            if (along >= 0 && along <= length && across <= RAIL_WIDTH) this.hit(source, e, source.getEffectiveDamage(), true);
        }
    }

    /** Ransomware ability. Returns the tower it locked, if any was close enough. */
    public lockNearest(x: number, y: number, reach: number, frames: number): Tower | null {
        let best: Tower | null = null, bestDist = reach * reach;
        for (const t of this.towers) {
            const d = (t.container.x - x) ** 2 + (t.container.y - y) ** 2;
            if (!t.isLocked && d <= bestDist) { best = t; bestDist = d; }
        }
        best?.lock(frames);
        return best;
    }

    private createProjectile() {
        const p = new Projectile();
        this.projectileContainer.addChild(p.sprite);
        return p;
    }

    private recycle(p: Projectile) {
        p.sprite.visible = false;
        this.pool.push(p);
    }

    public update(dt: number, enemies: Enemy[]) {
        this.enemies = enemies;
        for (const tower of this.towers) tower.update(dt, enemies, this.fire);

        let kept = 0;
        for (const p of this.projectiles) {
            p.update(dt, enemies, this.effects);
            if (p.isDead) this.recycle(p);
            else this.projectiles[kept++] = p;
        }
        this.projectiles.length = kept;
    }

    public handleStageClick(gridX: number, gridY: number): boolean {
        const type = this.pendingTurretType;
        if (type === null) return false;
        const cost = TOWER_CONFIGS[type].cost;
        const grid = NeuralBrain.getInstance();
        if (StateManager.instance.credits < cost || !grid.isNodeAvailable(gridX, gridY)) return false;

        const tower = new Tower(type, gridX, gridY);
        this.towers.push(tower);
        this.container.addChild(tower.container);
        grid.occupyNode(gridX, gridY);
        StateManager.instance.addCredits(-cost);
        this.cancelPlacement();
        return true;
    }

    public cancelPlacement() {
        this.pendingTurretType = null;
        this.ghostTower.visible = this.ghostRange.visible = false;
    }

    public getPendingTurretType() { return this.pendingTurretType; }
    public getContainer() { return this.container; }
    public getProjectileContainer() { return this.projectileContainer; }

    public selectTower(t: Tower) {
        this.deselectTower();
        this.selectedTower = t;
        t.showRange(true);
    }

    public deselectTower() {
        this.selectedTower?.showRange(false);
        this.selectedTower = null;
    }

    public upgradeSelectedTower() {
        const t = this.selectedTower;
        if (!t || StateManager.instance.credits < t.getUpgradeCost()) return;
        const cost = t.getUpgradeCost();
        if (t.upgrade()) StateManager.instance.addCredits(-cost);
    }

    public cycleSelectedTarget() {
        this.selectedTower?.cycleTargetMode();
        StateManager.instance.notify('tower', this.selectedTower);
    }

    public sellSelectedTower() {
        const t = this.selectedTower;
        if (!t) return;
        this.deselectTower();
        StateManager.instance.addCredits(t.getRefundValue());
        this.towers = this.towers.filter(tw => tw !== t);
        NeuralBrain.getInstance().releaseNode(Math.floor(t.container.x / TILE_SIZE), Math.floor(t.container.y / TILE_SIZE));
        t.destroy();
    }

    public clearAllTowers() {
        this.deselectTower();
        this.cancelPlacement();
        this.towers.forEach(t => t.destroy());
        this.towers = [];
        this.projectiles.forEach(p => this.recycle(p));
        this.projectiles = [];
    }

    public destroy() {
        this.clearAllTowers();
        this.pool = [];
        this.container.destroy({ children: true });
        this.projectileContainer.destroy({ children: true });
    }
}
