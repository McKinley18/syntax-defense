import * as PIXI from 'pixi.js';
import { StateManager, AppState } from '../core/StateManager';
import { generateLevel, LevelPlan, WAVE_GAP } from '../core/Level';
import { PathManager } from './PathManager';
import { MapManager } from './MapManager';
import { TowerManager } from './TowerManager';
import { AudioManager } from './AudioManager';
import { Enemy } from '../entities/Enemy';
import { Effects } from './Effects';
import { WAVE_MESSAGES } from '../core/Messages';
import { Kernel } from '../entities/Kernel';
import { EnemyType, VISUAL_REGISTRY } from '../VisualRegistry';

interface Spawn { type: EnemyType; count: 1 | 2; time: number; wave: number; }

const BOSS_DAMAGE = 10;  // integrity lost when a boss reaches the Kernel
const LOCK_EVERY = 300;  // Ransomware ability, in frames
const LOCK_FRAMES = 240;
const LOCK_REACH = 260;

/**
 * WAVE MANAGER
 * Runs one level: preparation, its waves in sequence, then the hand-off to the next level.
 * All timing uses simulation frames, so pausing and 2X speed cannot disturb spawns.
 */
export class WaveManager {
    public plan!: LevelPlan;
    public enemies: Enemy[] = [];
    public prepTimer = 0;
    public activeWave = 0;

    private readonly container = new PIXI.Container();
    private readonly pool: Enemy[] = [];
    private readonly born: Enemy[] = [];
    private spawns: Spawn[] = [];
    private nextSpawn = 0;
    private clock = 0;
    private creditsPerReward = 0;
    private creditRemainder = 0;

    private readonly PREP_SECONDS = 20;
    private readonly LANE_OFFSET = 20;

    constructor(
        private readonly mapManager: MapManager,
        private readonly towerManager: TowerManager,
        private readonly pathManager: PathManager,
        private readonly kernel: Kernel,
        private readonly effects: Effects
    ) {
        this.container.eventMode = 'none';
        this.loadPlan();
        this.buildMap();
    }

    public getContainer() { return this.container; }

    private loadPlan() {
        const s = StateManager.instance;
        this.plan = generateLevel(s.seed, s.currentLevel, s.gameMode);
    }

    /** Lays out the current level: new map, empty grid, fresh prep clock. */
    private buildMap() {
        this.towerManager.clearAllTowers();
        this.pathManager.setPath(this.plan.path);
        this.mapManager.setPathFromCells(this.pathManager.pathCells);
        this.kernel.setPosition(this.pathManager.endNodePos.x, this.pathManager.endNodePos.y);
        this.kernel.update(0);
        this.prepTimer = this.PREP_SECONDS;
        this.activeWave = 0;
        this.spawns = [];
        this.nextSpawn = 0;
    }

    public confirmIntel() {
        const s = StateManager.instance;
        if (s.currentState !== AppState.WAVE_COMPLETED) return;
        this.buildMap();
        if (s.gameMode === 'HARDCORE') this.startLevel();
        else s.transitionTo(AppState.WAVE_PREP);
    }

    public startLevel() {
        const s = StateManager.instance;
        s.waveCreditsEarned = 0;
        s.wavePurgedCount = 0;
        s.waveDamageTaken = 0;

        this.spawns = [];
        let time = 0;
        let rewardTotal = 0;
        this.plan.waves.forEach((wave, index) => {
            for (const group of wave) {
                this.spawns.push({ ...group, time, wave: index + 1 });
                rewardTotal += VISUAL_REGISTRY[group.type].reward * group.count;
                time += this.plan.rowInterval;
            }
            time += WAVE_GAP;
        });
        this.creditsPerReward = this.plan.killCredits / rewardTotal;
        this.creditRemainder = 0;
        this.nextSpawn = 0;
        this.clock = 0;
        s.transitionTo(AppState.GAME_WAVE);
    }

    public update(dt: number) {
        const s = StateManager.instance;
        if (s.currentState === AppState.WAVE_PREP || s.currentState === AppState.GAME_PREP) {
            if (s.isTutorialActive) return;
            this.prepTimer = Math.max(0, this.prepTimer - dt / 60);
            if (this.prepTimer === 0) this.startLevel();
            return;
        }
        if (s.currentState !== AppState.GAME_WAVE) return;

        this.clock += dt;
        while (this.nextSpawn < this.spawns.length && this.clock >= this.spawns[this.nextSpawn].time) {
            this.spawn(this.spawns[this.nextSpawn++]);
        }

        let nearKernel = false;
        let kept = 0;
        let damage = 0;
        for (const e of this.enemies) {
            if (!e.isDead) e.update(dt, this.pathManager);
            if (e.isDead) {
                this.onKilled(e);
                this.recycle(e);
            } else if (e.isFinished) {
                damage += e.config.boss ? BOSS_DAMAGE : 1;
                this.recycle(e);
            } else {
                if (e.config.boss) this.useAbility(e, dt);
                if (e.container.x > 1440) nearKernel = true;
                this.enemies[kept++] = e;
            }
        }
        this.enemies.length = kept;
        if (this.born.length > 0) {
            this.enemies.push(...this.born);
            this.born.length = 0;
        }
        s.nearKernelAlert = nearKernel;

        if (damage > 0) {
            AudioManager.getInstance().playBreach();
            window.dispatchEvent(new CustomEvent('syndef-shake', { detail: 4 + damage }));
            s.takeDamage(damage);
        }
        if (s.integrity <= 0) return; // the run is over, so the level cannot also be won

        if (this.nextSpawn === this.spawns.length && this.enemies.length === 0) this.completeLevel();
    }

    private spawn(group: Spawn) {
        if (group.wave !== this.activeWave) {
            this.activeWave = group.wave;
            const isBossWave = this.plan.bosses.length > 0 && group.wave === this.plan.waves.length;
            if (isBossWave) {
                AudioManager.getInstance().playBossRoar();
                StateManager.instance.notify('boss', this.plan.bosses);
            } else {
                AudioManager.getInstance().playWaveAlarm();
                StateManager.instance.notify('log', WAVE_MESSAGES[(this.plan.level * 5 + group.wave) % WAVE_MESSAGES.length]);
            }
            window.dispatchEvent(new CustomEvent('syndef-shake', { detail: isBossWave ? 14 : 6 }));
        }
        for (let i = 0; i < group.count; i++) {
            const offset = group.count === 1 ? 0 : (i === 0 ? -this.LANE_OFFSET : this.LANE_OFFSET);
            this.enemies.push(this.release(group.type, offset, 0, false));
        }
        StateManager.instance.discoverEnemy(group.type);
    }

    private release(type: EnemyType, offset: number, distance: number, isOffspring: boolean) {
        const enemy = this.pool.pop() ?? this.createEnemy();
        enemy.reset(type, offset, this.pathManager, distance, isOffspring);
        enemy.container.visible = true;
        return enemy;
    }

    /** Units released by another unit. They join the level after the current update. */
    private releaseFrom(parent: Enemy, type: EnemyType, count: number) {
        for (let i = 0; i < count; i++) {
            const offset = i % 2 === 0 ? -this.LANE_OFFSET : this.LANE_OFFSET;
            this.born.push(this.release(type, offset, Math.max(0, parent.distance - Math.floor(i / 2) * 30), true));
        }
        StateManager.instance.discoverEnemy(type);
    }

    private onKilled(e: Enemy) {
        this.effects.shatter(e.container.x, e.container.y, e.config.color, e.config.boss ? 60 : 7);
        if (e.config.boss) {
            AudioManager.getInstance().playBossDeath();
            window.dispatchEvent(new CustomEvent('syndef-shake', { detail: 18 }));
        } else {
            AudioManager.getInstance().playPurge();
        }
        const split = e.config.splitsInto;
        if (split) this.releaseFrom(e, split.type, split.count);
        this.reward(e);
    }

    private useAbility(e: Enemy, dt: number) {
        if (e.type === EnemyType.BOSS_CRUSHER) {
            const lost = Math.floor((1 - e.hp / e.maxHp) * 4);
            while (e.quartersLost < lost) {
                e.quartersLost++;
                this.releaseFrom(e, EnemyType.STRIDER, 2);
            }
        } else if (e.type === EnemyType.BOSS_RANSOMWARE) {
            e.abilityTimer += dt;
            if (e.abilityTimer < LOCK_EVERY) return;
            e.abilityTimer = 0;
            const tower = this.towerManager.lockNearest(e.container.x, e.container.y, LOCK_REACH, LOCK_FRAMES);
            if (!tower) return;
            this.effects.beam(e.container.x, e.container.y, tower.container.x, tower.container.y, 0xff2200, 3, 25);
            AudioManager.getInstance().playLock();
        }
    }

    /** Combined health of the bosses on the map, for the bar at the top of the screen. */
    public getBossHealth(): number | null {
        let hp = 0, max = 0;
        for (const e of this.enemies) if (e.config.boss) { hp += e.hp; max += e.maxHp; }
        return max === 0 ? null : hp / max;
    }

    private createEnemy() {
        const enemy = new Enemy();
        this.container.addChild(enemy.container);
        return enemy;
    }

    private recycle(e: Enemy) {
        e.container.visible = false;
        this.pool.push(e);
    }

    private reward(e: Enemy) {
        const s = StateManager.instance;
        s.totalPurged++;
        s.wavePurgedCount++;
        if (e.isOffspring) return;
        // Carry the fraction so the level pays out exactly its planned amount.
        this.creditRemainder += e.config.reward * this.creditsPerReward;
        const whole = Math.floor(this.creditRemainder + 1e-6);
        this.creditRemainder -= whole;
        if (whole > 0) {
            s.waveCreditsEarned += whole;
            s.addCredits(whole);
        }
    }

    private completeLevel() {
        const s = StateManager.instance;
        s.advanceLevel();
        this.loadPlan();
        s.transitionTo(AppState.WAVE_COMPLETED);
    }

    /** Share of the level's units that have been dealt with, from 0 to 1. */
    public getProgress(): number {
        let waiting = this.enemies.filter(e => !e.isOffspring).length;
        for (let i = this.nextSpawn; i < this.spawns.length; i++) waiting += this.spawns[i].count;
        return this.spawns.length === 0 ? 0 : 1 - waiting / this.plan.totalEnemies;
    }

    public destroy() {
        this.container.destroy({ children: true });
        this.enemies = [];
        this.pool.length = 0;
    }
}
