import * as PIXI from 'pixi.js';
import { Enemy } from './Enemy';
import { AudioManager } from '../systems/AudioManager';
import { TextureGenerator } from '../utils/TextureGenerator';

export enum TowerType {
    PULSE_NODE,      
    ROCKET_BATTERY,  
    STASIS_FIELD,    
    PRISM_BEAM,      
    RAIL_CANNON,     
    VOID_PROJECTOR   
}

export enum TargetMode {
    CLOSEST,
    FIRST,
    WEAKEST,
    STRONGEST
}

const HEAT_SHOTS = 9;

export interface TowerConfig {
    name: string;
    cost: number;
    damage: number;
    range: number; 
    cooldown: number; 
    color: number;
    unlockLevel: number;
    effect: string;
}

export const TOWER_CONFIGS: Record<TowerType, TowerConfig> = {
    [TowerType.PULSE_NODE]: { name: "PULSE_NODE", cost: 150, damage: 14, range: 3.5, cooldown: 35, color: 0x00ffff, unlockLevel: 1, effect: 'Cheap and steady. Struggles against armor.' },
    [TowerType.ROCKET_BATTERY]: { name: "ROCKET_BATTERY", cost: 350, damage: 20, range: 4.2, cooldown: 110, color: 0xffaa00, unlockLevel: 2, effect: 'Six rockets with small blasts.' },
    [TowerType.STASIS_FIELD]: { name: "STASIS_FIELD", cost: 400, damage: 0, range: 3.5, cooldown: 85, color: 0x0066ff, unlockLevel: 5, effect: 'Freezes a group. Frozen units take 50% more damage.' },
    [TowerType.PRISM_BEAM]: { name: "PRISM_BEAM", cost: 700, damage: 60, range: 5.2, cooldown: 20, color: 0xff00ff, unlockLevel: 10, effect: 'Beam that gets hotter the longer it holds one target.' },
    [TowerType.RAIL_CANNON]: { name: "RAIL_CANNON", cost: 1000, damage: 220, range: 9.5, cooldown: 80, color: 0xff3300, unlockLevel: 15, effect: 'Shot passes through everything in line and ignores armor.' },
    [TowerType.VOID_PROJECTOR]: { name: "VOID_PROJECTOR", cost: 1800, damage: 500, range: 5, cooldown: 80, color: 0xffffff, unlockLevel: 20, effect: 'Huge blast. Hits hidden units too.' }
};

/**
 * TOWER v90.0: Tactical Balance Authority
 * THE REBUILD: Implements the Exponential Upgrade Law (+300% at T3).
 */
export class Tower {
    public container: PIXI.Container;
    public type: TowerType;
    public config: TowerConfig;
    public tier: number = 1;
    public targetMode: TargetMode = TargetMode.CLOSEST;
    public killCount: number = 0;
    
    private target: Enemy | null = null;
    private targetUid: number = 0;
    private readonly rangeSq: number;
    private cooldownTimer: number = 0;
    private heat: number = 0;       // Prism Beam: shots in a row on the same target
    private lockTimer: number = 0;  // frames left locked by Ransomware
    private rangeGraphic: PIXI.Graphics;
    private selectionGraphic: PIXI.Graphics;
    private chassis: PIXI.Sprite;

    constructor(type: TowerType, gridX: number, gridY: number) {
        this.type = type;
        this.config = TOWER_CONFIGS[type];
        this.rangeSq = Math.pow(this.config.range * 40, 2);
        this.container = new PIXI.Container();
        this.container.position.set((gridX + 0.5) * 40, (gridY + 0.5) * 40);

        const tg = TextureGenerator.getInstance();
        const base = new PIXI.Sprite(tg.getTowerBaseTexture());
        base.anchor.set(0.5);
        base.width = 34; base.height = 34;

        this.chassis = new PIXI.Sprite(tg.getTowerChassisTexture(type));
        this.chassis.anchor.set(0.5, 0.5);
        this.chassis.width = 28; this.chassis.height = 28;

        this.rangeGraphic = new PIXI.Graphics();
        this.rangeGraphic.visible = false;
        this.selectionGraphic = new PIXI.Graphics();
        this.selectionGraphic.visible = false;

        this.container.addChild(this.rangeGraphic);
        this.container.addChild(base);
        this.container.addChild(this.chassis);
        this.container.addChild(this.selectionGraphic);

        this.drawSelection();
        this.drawRange();
    }

    public update(dt: number, enemies: Enemy[], fire: (source: Tower, target: Enemy) => void) {
        if (this.lockTimer > 0) {
            this.lockTimer -= dt;
            if (this.lockTimer > 0) return;
            this.chassis.tint = 0xffffff;
        }
        if (this.cooldownTimer > 0) this.cooldownTimer -= dt;
        const ready = this.cooldownTimer <= 0;

        if (this.type === TowerType.ROCKET_BATTERY) {
            if (!ready) return;
            const targets = this.findLeaders(enemies, 6);
            if (targets.length === 0) return;
            this.aimAt(targets[0]);
            for (const t of targets) fire(this, t);
            this.onFired();
            return;
        }

        // Stasis looks for a new target each shot, because a frozen unit cannot be refrozen.
        if (this.type === TowerType.STASIS_FIELD) {
            if (!ready) return;
            this.target = this.findBestTarget(enemies, true);
        } else if (!this.target || !this.target.isTarget(this.targetUid) || this.target.isHidden || !this.isInRange(this.target)) {
            this.target = this.findBestTarget(enemies, false);
            this.heat = 0;
        }
        if (!this.target) return;

        this.targetUid = this.target.uid;
        this.aimAt(this.target);
        if (ready) {
            fire(this, this.target);
            this.heat = Math.min(HEAT_SHOTS, this.heat + 1);
            this.onFired();
        }
    }

    private onFired() {
        this.cooldownTimer = this.config.cooldown;
        AudioManager.getInstance().playFireSfx(this.type);
    }

    private aimAt(e: Enemy) {
        this.chassis.rotation = Math.atan2(e.container.y - this.container.y, e.container.x - this.container.x) + Math.PI / 2;
    }

    private findBestTarget(enemies: Enemy[], freezableOnly: boolean): Enemy | null {
        let best: Enemy | null = null;
        let bestScore = -Infinity;
        for (const e of enemies) {
            if (!e.canBeAimedAt || (freezableOnly && !e.canFreeze)) continue;
            const distSq = this.distanceSq(e);
            if (distSq > this.rangeSq) continue;
            let score = 0;
            switch (this.targetMode) {
                case TargetMode.CLOSEST: score = -distSq; break;
                case TargetMode.FIRST: score = e.distance; break;
                case TargetMode.WEAKEST: score = -e.hp; break;
                case TargetMode.STRONGEST: score = e.hp; break;
            }
            if (score > bestScore) { bestScore = score; best = e; }
        }
        return best;
    }

    /** The units in range that are furthest along the path. */
    private findLeaders(enemies: Enemy[], count: number): Enemy[] {
        return enemies
            .filter(e => e.canBeAimedAt && this.isInRange(e))
            .sort((a, b) => b.distance - a.distance)
            .slice(0, count);
    }

    private distanceSq(e: Enemy) {
        const dx = e.container.x - this.container.x;
        const dy = e.container.y - this.container.y;
        return dx * dx + dy * dy;
    }

    private isInRange(e: Enemy) { return this.distanceSq(e) <= this.rangeSq; }

    public cycleTargetMode() {
        this.targetMode = (this.targetMode + 1) % 4;
        AudioManager.getInstance().playUiClick();
    }

    // EXPONENTIAL UPGRADE LAW
    public getEffectiveDamage() { 
        const multipliers = [1.0, 2.0, 4.0];
        return this.config.damage * multipliers[this.tier - 1]; 
    }
    /** Prism Beam climbs from half damage to double damage over about 3 seconds. */
    public getBeamDamage() { return this.getEffectiveDamage() * (0.5 + 1.5 * this.heat / HEAT_SHOTS); }
    public get isLocked() { return this.lockTimer > 0; }
    public lock(frames: number) {
        this.lockTimer = frames;
        this.heat = 0;
        this.chassis.tint = 0xff2200;
    }
    public getEffectiveRange() { return this.config.range; }
    public getUpgradeCost() { return Math.round(this.config.cost * 0.6); }
    public getRefundValue() { 
        const totalInvested = this.config.cost + (this.tier - 1) * this.getUpgradeCost();
        return Math.round(totalInvested * 0.75); 
    }

    public upgrade() {
        if (this.tier < 3) {
            this.tier++;
            this.drawRange();
            return true;
        }
        return false;
    }

    public recordPurge() { this.killCount++; }
    public showRange(val: boolean) { this.rangeGraphic.visible = val; this.selectionGraphic.visible = val; }

    private drawRange() {
        this.rangeGraphic.clear();
        this.rangeGraphic.circle(0, 0, this.config.range * 40).fill({ color: this.config.color, alpha: 0.05 }).stroke({ color: this.config.color, width: 1, alpha: 0.2 });
    }

    private drawSelection() {
        this.selectionGraphic.clear();
        const s = 22; const l = 6;
        this.selectionGraphic.moveTo(-s, -s+l).lineTo(-s, -s).lineTo(-s+l, -s);
        this.selectionGraphic.moveTo(s-l, -s).lineTo(s, -s).lineTo(s, -s+l);
        this.selectionGraphic.moveTo(s, s-l).lineTo(s, s).lineTo(s-l, s);
        this.selectionGraphic.moveTo(-s+l, s).lineTo(-s, s).lineTo(-s, s-l);
        this.selectionGraphic.stroke({ color: 0x00ffff, width: 2 });
    }

    public destroy() { this.container.destroy({ children: true }); }
}
