import * as PIXI from 'pixi.js';
import { Enemy } from './Enemy';
import { TowerType, Tower } from './Tower';
import { Effects } from '../systems/Effects';
import { TextureGenerator } from '../utils/TextureGenerator';

const SPEED: Record<TowerType, number> = {
    [TowerType.PULSE_NODE]: 8,
    [TowerType.ROCKET_BATTERY]: 4,
    [TowerType.STASIS_FIELD]: 6,
    [TowerType.PRISM_BEAM]: 10,
    [TowerType.RAIL_CANNON]: 15,
    [TowerType.VOID_PROJECTOR]: 8
};
const HIT_RADIUS = 10;
const SPLASH_RADIUS: Partial<Record<TowerType, number>> = {
    [TowerType.STASIS_FIELD]: 45,
    [TowerType.ROCKET_BATTERY]: 32,
    [TowerType.VOID_PROJECTOR]: 80
};
/** Part of the damage dealt to units beside the target. Six full-strength blasts on one crowd beat everything. */
const BLAST_SHARE: Partial<Record<TowerType, number>> = { [TowerType.ROCKET_BATTERY]: 0.35 };
const FREEZE_FRAMES = 180;

/** PROJECTILE: pooled sprite that follows its target and applies the tower's effect. */
export class Projectile {
    public readonly sprite = new PIXI.Sprite();
    public isDead = false;
    private type: TowerType = TowerType.PULSE_NODE;
    private damage = 0;
    private target!: Enemy;
    private targetUid = 0;
    private source!: Tower;

    constructor() { this.sprite.anchor.set(0.5); }

    public reset(source: Tower, target: Enemy) {
        this.type = source.type;
        this.source = source;
        this.target = target;
        this.targetUid = target.uid;
        this.damage = source.getEffectiveDamage();
        this.isDead = false;
        this.sprite.texture = TextureGenerator.getInstance().getProjectileTexture(source.type);
        this.sprite.position.copyFrom(source.container.position);
        this.sprite.rotation = 0;
    }

    public update(dt: number, enemies: Enemy[], effects: Effects) {
        if (!this.target.isTarget(this.targetUid)) { this.isDead = true; return; }

        const goal = this.target.container.position;
        const dx = goal.x - this.sprite.x;
        const dy = goal.y - this.sprite.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const step = SPEED[this.type] * dt;

        // Counting the step means fast shots cannot skip past their target.
        if (dist <= HIT_RADIUS + step) {
            this.impact(enemies, effects);
            this.isDead = true;
            return;
        }
        this.sprite.x += (dx / dist) * step;
        this.sprite.y += (dy / dist) * step;
        this.sprite.rotation = Math.atan2(dy, dx);
    }

    private impact(enemies: Enemy[], effects: Effects) {
        const splash = SPLASH_RADIUS[this.type];
        if (splash) {
            const { x, y } = this.target.container.position;
            for (const e of enemies) {
                const ex = e.container.x - x, ey = e.container.y - y;
                if (ex * ex + ey * ey > splash * splash) continue;
                if (this.type === TowerType.STASIS_FIELD) e.applyStun(FREEZE_FRAMES);
                else this.hit(e, e === this.target ? 1 : BLAST_SHARE[this.type] ?? 1);
            }
            effects.blast(x, y, splash * 1.4, this.source.config.color);
            return;
        }
        this.hit(this.target);
    }

    private hit(e: Enemy, share = 1) {
        if (e.isDead || e.isFinished) return;
        e.takeDamage(this.damage * share);
        if (e.isDead) this.source.recordPurge();
    }
}
