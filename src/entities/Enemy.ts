import * as PIXI from 'pixi.js';
import { EnemyConfig, EnemyType, VISUAL_REGISTRY } from '../VisualRegistry';
import { TextureGenerator } from '../utils/TextureGenerator';
import { PathManager } from '../systems/PathManager';

const BAR_WIDTH = 18;
const FREEZE_IMMUNITY = 120;   // frames of protection after a freeze ends
const FROZEN_DAMAGE = 1.5;     // frozen units take 50% more
const BOSS_FREEZE = 1 / 3;     // bosses shake a freeze off three times faster
const REGEN_DELAY = 60;
let nextUid = 1;

/**
 * ENEMY
 * Pooled: `reset` starts a new life with a new uid. Anything that holds on to an
 * enemy must also keep its uid and check `isTarget`, or it could follow a reused unit.
 */
export class Enemy {
    public readonly container = new PIXI.Container();
    public uid = 0;
    public type: EnemyType = EnemyType.GLIDER;
    public config: EnemyConfig = VISUAL_REGISTRY[EnemyType.GLIDER];
    public hp = 0;
    public maxHp = 0;
    public distance = 0;
    public offset = 0;
    public isDead = false;
    public isFinished = false;
    public isHidden = false;
    public isOffspring = false; // released by another unit, so it pays nothing
    public abilityTimer = 0;    // used by WaveManager for boss abilities
    public quartersLost = 0;

    private segment = 0;
    private age = 0;
    private sinceHit = 0;
    private stunTimer = 0;
    private immuneTimer = 0;
    private frames!: [PIXI.Texture, PIXI.Texture];
    private readonly sprite = new PIXI.Sprite();
    private readonly barBack = new PIXI.Sprite(PIXI.Texture.WHITE);
    private readonly barFill = new PIXI.Sprite(PIXI.Texture.WHITE);

    constructor() {
        this.sprite.anchor.set(0.5);
        for (const bar of [this.barBack, this.barFill]) {
            bar.position.set(-BAR_WIDTH / 2, -17);
            bar.width = BAR_WIDTH;
            bar.height = 2;
        }
        this.barBack.tint = 0x333333;
        this.container.addChild(this.sprite, this.barBack, this.barFill);
    }

    public reset(type: EnemyType, offset: number, path: PathManager, distance = 0, isOffspring = false) {
        this.uid = nextUid++;
        this.type = type;
        this.config = VISUAL_REGISTRY[type];
        this.hp = this.maxHp = this.config.hp;
        this.offset = offset;
        this.distance = distance;
        this.segment = path.segmentAt(distance, 0);
        this.age = 0;
        this.sinceHit = 0;
        this.stunTimer = 0;
        this.immuneTimer = 0;
        this.abilityTimer = 0;
        this.quartersLost = 0;
        this.isDead = this.isFinished = this.isHidden = false;
        this.isOffspring = isOffspring;
        this.frames = TextureGenerator.getInstance().getEnemyTextures(type);
        this.sprite.texture = this.frames[0];
        this.sprite.tint = 0xffffff;
        this.sprite.alpha = 1;
        path.place(this.container, distance, this.segment, offset);
        this.barBack.visible = this.barFill.visible = false;
    }

    /** True while this is still the same living unit. Shots already in the air follow hidden units. */
    public isTarget(uid: number) { return this.uid === uid && !this.isDead && !this.isFinished; }
    public get canBeAimedAt() { return !this.isDead && !this.isFinished && !this.isHidden; }

    public update(dt: number, path: PathManager) {
        if (this.stunTimer > 0) {
            this.stunTimer -= dt;
            if (this.stunTimer > 0) return;
            this.immuneTimer = FREEZE_IMMUNITY;
            this.sprite.tint = 0xffffff;
        } else if (this.immuneTimer > 0) {
            this.immuneTimer -= dt;
        }

        this.age += dt;
        this.sinceHit += dt;
        const { regen, cloak, speed } = this.config;
        if (regen && this.hp < this.maxHp && this.sinceHit > REGEN_DELAY) {
            this.hp = Math.min(this.maxHp, this.hp + regen * dt);
            this.drawBar();
        }
        if (cloak) {
            this.isHidden = this.age % cloak.every > cloak.every - cloak.for;
            this.sprite.alpha = this.isHidden ? 0.2 : 1;
        }

        this.distance += speed * dt;
        if (this.distance >= path.totalLength - 10) {
            this.isFinished = true;
            return;
        }
        this.segment = path.segmentAt(this.distance, this.segment);
        path.place(this.container, this.distance, this.segment, this.offset);
        this.sprite.texture = this.frames[Math.floor(this.age / 16) % 2]; // two-frame arcade shuffle
    }

    public takeDamage(amount: number, piercesArmor = false) {
        if (this.isDead || amount <= 0) return;
        if (this.config.armor && !piercesArmor) amount = Math.max(amount * 0.25, amount - this.config.armor);
        if (this.stunTimer > 0) amount *= FROZEN_DAMAGE;
        this.hp -= amount;
        this.sinceHit = 0;
        if (this.hp <= 0) { this.hp = 0; this.isDead = true; return; }
        this.drawBar();
    }

    private drawBar() {
        if (this.config.boss) return; // bosses have a bar at the top of the screen
        const pct = this.hp / this.maxHp;
        this.barBack.visible = this.barFill.visible = pct < 1;
        this.barFill.width = BAR_WIDTH * pct;
        this.barFill.tint = pct < 0.3 ? 0xff3300 : 0x00ffff;
    }

    public get canFreeze() { return this.stunTimer <= 0 && this.immuneTimer <= 0; }

    public applyStun(duration: number) {
        if (!this.canFreeze || this.isDead) return;
        this.stunTimer = this.config.boss ? duration * BOSS_FREEZE : duration;
        this.sprite.tint = 0x4488ff;
    }
}
