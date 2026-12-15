import { EnemyType } from '../VisualRegistry';
import { BANK_LIMIT, GameMode, PERFECT_BONUS, generateLevel, newSeed } from './Level';

export type { GameMode } from './Level';

export enum AppState {
    ORIENTATION_LOCK,
    TERMINAL_BOOT,
    MAIN_MENU,
    GAME_PREP,
    WAVE_PREP,
    GAME_WAVE,
    WAVE_COMPLETED, // the whole level is cleared
    GAME_OVER,
    ARCHIVE,
    DIAGNOSTICS,
    MAP_DEBUG
}

export interface Preferences {
    uiScale: number;
    skipCinematics: boolean;
    hasSeenTutorial: boolean;
    sfxVolume: number;
    musicVolume: number;
}

interface SaveData {
    version: 2;
    seed: number;
    gameMode: GameMode;
    level: number;
    credits: number;
    integrity: number;
    totalPurged: number;
    perfectLevels: number;
}

const PREFS_KEY = 'syndef_prefs';
const SAVE_KEY = 'syndef_save_v2';
const ARCHIVE_KEY = 'syndef_archive_v2';
const PROGRESS_KEY = 'syndef_progress_v1';

/** Reads stored JSON. Damaged or blocked storage gives null instead of a crash. */
function readStored(key: string): any {
    try { return JSON.parse(localStorage.getItem(key) ?? 'null'); } catch { return null; }
}

function writeStored(key: string, value: unknown) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage full or blocked */ }
}

const inRange = (v: unknown, min: number, max: number) => Number.isFinite(v) && (v as number) >= min && (v as number) <= max;

export class StateManager {
    private static _instance: StateManager;
    public currentState: AppState = AppState.ORIENTATION_LOCK;
    public previousState: AppState = AppState.ORIENTATION_LOCK;
    public gameMode: GameMode = 'STANDARD';

    public seed = 0;
    public credits = 0;
    public integrity = 20;
    public readonly maxIntegrity = 20;
    public currentLevel = 1;
    public totalPurged = 0;
    public perfectLevels = 0;

    // Report for the level just played
    public waveDamageTaken = 0;
    public waveCreditsEarned = 0;
    public wavePurgedCount = 0;
    public lastGrant = 0;
    public lastBanked = 0;
    public lastPerfectBonus = 0;

    private _isPaused = false;
    public gameSpeed = 1;
    public nearKernelAlert = false;
    public isTutorialActive = false;

    public readonly prefs: Preferences = {
        uiScale: 1, skipCinematics: false, hasSeenTutorial: false, sfxVolume: 0.5, musicVolume: 0.35
    };

    private discovered: Set<EnemyType>;
    private listeners: Map<string, ((value: any) => void)[]> = new Map();

    private constructor() {
        const p = readStored(PREFS_KEY);
        if (p && typeof p === 'object') {
            if (inRange(p.uiScale, 0.5, 2)) this.prefs.uiScale = p.uiScale;
            if (inRange(p.sfxVolume, 0, 1)) this.prefs.sfxVolume = p.sfxVolume;
            if (inRange(p.musicVolume, 0, 1)) this.prefs.musicVolume = p.musicVolume;
            this.prefs.skipCinematics = p.skipCinematics === true;
            this.prefs.hasSeenTutorial = p.hasSeenTutorial === true;
        }
        const seen = readStored(ARCHIVE_KEY);
        this.discovered = new Set(Array.isArray(seen) ? seen : []);
        const progress = readStored(PROGRESS_KEY);
        this.highestLevel = inRange(progress?.highestLevel, 1, 9999) ? progress.highestLevel : 1;
    }

    /** Highest level ever reached on this device. The archive unlocks turret files up to it. */
    public highestLevel = 1;
    private reachLevel(level: number) {
        if (level <= this.highestLevel) return;
        this.highestLevel = level;
        writeStored(PROGRESS_KEY, { highestLevel: level });
    }

    public static get instance(): StateManager {
        if (!StateManager._instance) StateManager._instance = new StateManager();
        return StateManager._instance;
    }

    // --- EVENTS ---
    public subscribe(key: string, fn: (value: any) => void) {
        if (!this.listeners.has(key)) this.listeners.set(key, []);
        this.listeners.get(key)!.push(fn);
        return () => { this.listeners.set(key, this.listeners.get(key)!.filter(f => f !== fn)); };
    }

    public notify(key: string, value: any) {
        this.listeners.get(key)?.forEach(fn => fn(value));
    }

    private notifyAll() {
        this.notify('credits', this.credits);
        this.notify('integrity', this.integrity);
        this.notify('gameMode', this.gameMode);
        this.notify('level', this.currentLevel);
    }

    public get isPaused(): boolean { return this._isPaused; }
    public set isPaused(val: boolean) {
        if (this._isPaused === val) return;
        this._isPaused = val;
        this.notify('isPaused', val);
    }

    public transitionTo(newState: AppState) {
        if (this.currentState === newState) return;
        this.previousState = this.currentState;
        this.currentState = newState;
        this.notify('state', newState);
    }

    // --- PREFERENCES ---
    public setPrefs(change: Partial<Preferences>) {
        Object.assign(this.prefs, change);
        writeStored(PREFS_KEY, this.prefs);
        if (change.uiScale !== undefined) this.notify('uiScale', change.uiScale);
    }

    // --- ARCHIVE ---
    public isDiscovered(type: EnemyType): boolean { return this.discovered.has(type); }
    public discoverEnemy(type: EnemyType) {
        if (this.discovered.has(type)) return;
        this.discovered.add(type);
        writeStored(ARCHIVE_KEY, [...this.discovered]);
    }

    // --- ECONOMY AND INTEGRITY ---
    public addCredits(amount: number) {
        this.credits += amount;
        this.notify('credits', this.credits);
    }

    public getRepairCost(): number { return 250 + this.currentLevel * 50; }

    public attemptRepair(): boolean {
        const cost = this.getRepairCost();
        if (this.credits < cost || this.integrity >= this.maxIntegrity) return false;
        this.credits -= cost;
        this.integrity = Math.min(this.maxIntegrity, this.integrity + 5);
        this.notify('credits', this.credits);
        this.notify('integrity', this.integrity);
        return true;
    }

    public takeDamage(amount: number) {
        this.integrity = Math.max(0, this.integrity - amount);
        this.waveDamageTaken += amount;
        this.notify('integrity', this.integrity);
        if (this.integrity === 0) {
            this.clearSave();
            this.transitionTo(AppState.GAME_OVER);
        }
    }

    // --- SESSION ---
    public resetSession(mode: GameMode = 'STANDARD') {
        this.gameMode = mode;
        this.seed = newSeed();
        this.currentLevel = 1;
        this.credits = generateLevel(this.seed, 1, mode).startCredits;
        this.integrity = this.maxIntegrity;
        this.totalPurged = 0;
        this.perfectLevels = 0;
        this.resetLevelReport();
        this.saveGame();
        this.notifyAll();
    }

    private resetLevelReport() {
        this.waveDamageTaken = 0;
        this.waveCreditsEarned = 0;
        this.wavePurgedCount = 0;
        this.lastGrant = this.lastBanked = this.lastPerfectBonus = 0;
        this.nearKernelAlert = false;
        this.isTutorialActive = false;
        this.isPaused = false;
        this.gameSpeed = 1;
    }

    /**
     * Pays for the next level. The grant alone is enough to win it. Savings are
     * capped so early success cannot remove the challenge later on.
     */
    public advanceLevel() {
        this.currentLevel++;
        this.reachLevel(this.currentLevel);
        const grant = generateLevel(this.seed, this.currentLevel, this.gameMode).startCredits;
        const perfect = this.waveDamageTaken === 0;
        if (perfect) this.perfectLevels++;
        this.lastGrant = grant;
        this.lastBanked = Math.min(this.credits, Math.round(grant * BANK_LIMIT));
        this.lastPerfectBonus = perfect ? Math.round(grant * PERFECT_BONUS) : 0;
        this.credits = this.lastGrant + this.lastBanked + this.lastPerfectBonus;
        this.saveGame();
        this.notifyAll();
    }

    /** Saves are only written at the start of a level, so resuming restarts that level. */
    private saveGame() {
        const data: SaveData = {
            version: 2, seed: this.seed, gameMode: this.gameMode, level: this.currentLevel,
            credits: this.credits, integrity: this.integrity,
            totalPurged: this.totalPurged, perfectLevels: this.perfectLevels
        };
        writeStored(SAVE_KEY, data);
    }

    private readSave(): SaveData | null {
        const d = readStored(SAVE_KEY);
        const valid = d && d.version === 2
            && inRange(d.seed, 0, 0xFFFFFFFF)
            && Number.isInteger(d.level) && inRange(d.level, 1, 10000)
            && inRange(d.credits, 0, 1e9)
            && inRange(d.integrity, 1, 20)
            && (d.gameMode === 'STANDARD' || d.gameMode === 'HARDCORE');
        return valid ? d : null;
    }

    public hasSaveData(): boolean { return this.readSave() !== null; }

    public loadGame(): boolean {
        const d = this.readSave();
        if (!d) return false;
        this.seed = d.seed;
        this.gameMode = d.gameMode;
        this.currentLevel = d.level;
        this.reachLevel(d.level);
        this.credits = d.credits;
        this.integrity = d.integrity;
        this.totalPurged = d.totalPurged || 0;
        this.perfectLevels = d.perfectLevels || 0;
        this.resetLevelReport();
        this.notifyAll();
        return true;
    }

    private clearSave() { try { localStorage.removeItem(SAVE_KEY); } catch { /* storage blocked */ } }

    public abortSession() {
        this.clearSave();
        this.transitionTo(AppState.MAIN_MENU);
    }
}
