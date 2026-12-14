import { MusicManager } from './MusicManager';
import { TowerType } from '../entities/Tower';
import { StateManager } from '../core/StateManager';

export class AudioManager {
    private static instance: AudioManager;
    private ctx: AudioContext | null = null;
    private masterGain: GainNode | null = null;
    private musicManager: MusicManager;
    private isInitialized: boolean = false;
    private lastPlayed: Record<string, number> = {};
    private crunch: AudioBuffer | null = null;

    private constructor() {
        this.musicManager = MusicManager.getInstance();
    }

    public static getInstance(): AudioManager {
        if (!AudioManager.instance) AudioManager.instance = new AudioManager();
        return AudioManager.instance;
    }


    public async resume() {
        if (!this.ctx) {
            this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
            this.masterGain = this.ctx.createGain();
            this.masterGain.connect(this.ctx.destination);
            this.masterGain.gain.value = 1.0; 
            this.musicManager.init(this.ctx, this.masterGain);
            this.isInitialized = true;
        }
        if (this.ctx.state === 'suspended') await this.ctx.resume();
    }

    public triggerTonedBlip(freq: number, duration: number, volume: number, decay: number, type: OscillatorType = 'sine') {
        if (!this.isInitialized || !this.ctx || !this.masterGain) return;
        
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        
        osc.type = type;
        osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.1, this.ctx.currentTime + duration/1000);
        
        const finalVol = volume * StateManager.instance.prefs.sfxVolume;
        if (finalVol <= 0) return;
        g.gain.setValueAtTime(finalVol, this.ctx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + decay);
        
        osc.connect(g);
        g.connect(this.masterGain);
        
        osc.start();
        osc.stop(this.ctx.currentTime + duration/1000);
    }

    public startMusic() { this.musicManager.start(); }
    public stopMusic() { this.musicManager.stop(); }
    public playUiClick() { this.triggerTonedBlip(1200, 40, 0.2, 0.05, 'sine'); }
    
    public playTerminalCommand() {
        this.triggerTonedBlip(400, 100, 0.3, 0.1, 'square');
    }

    public playTypeClick() {
        this.triggerTonedBlip(800 + Math.random() * 200, 20, 0.1, 0.01, 'sine');
    }

    public playDataChatter() {
        this.triggerTonedBlip(2000, 10, 0.05, 0.01, 'sine');
    }

    /** Pitch slide with an optional noise layer: the two ingredients of most arcade sounds. */
    private zap(from: number, to: number, seconds: number, volume: number, type: OscillatorType, noise = 0) {
        if (!this.ctx || !this.masterGain) return;
        const level = volume * StateManager.instance.prefs.sfxVolume;
        if (level <= 0) return;
        const t = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const env = this.ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(from, t);
        osc.frequency.exponentialRampToValueAtTime(to, t + seconds);
        env.gain.setValueAtTime(level, t);
        env.gain.exponentialRampToValueAtTime(0.001, t + seconds);
        osc.connect(env).connect(this.masterGain);
        osc.start(t);
        osc.stop(t + seconds);
        if (noise > 0) this.crackle(seconds, level * noise);
    }

    /** Coarse noise, held for several samples at a time like an old sound chip. */
    private crackle(seconds: number, level: number) {
        if (!this.ctx || !this.masterGain) return;
        if (!this.crunch) {
            this.crunch = this.ctx.createBuffer(1, this.ctx.sampleRate, this.ctx.sampleRate);
            const data = this.crunch.getChannelData(0);
            for (let i = 0, v = 0; i < data.length; i++) { if (i % 8 === 0) v = Math.random() * 2 - 1; data[i] = v; }
        }
        const t = this.ctx.currentTime;
        const src = this.ctx.createBufferSource();
        src.buffer = this.crunch;
        src.loop = true;
        const env = this.ctx.createGain();
        env.gain.setValueAtTime(level, t);
        env.gain.exponentialRampToValueAtTime(0.001, t + seconds);
        src.connect(env).connect(this.masterGain);
        src.start(t);
        src.stop(t + seconds);
    }

    /** Many units can act in the same frame. Returns false if this sound played too recently. */
    private ready(key: string, gap: number) {
        const now = performance.now();
        if (now - (this.lastPlayed[key] ?? -Infinity) < gap) return false;
        this.lastPlayed[key] = now;
        return true;
    }

    public playFireSfx(type: TowerType) {
        if (!this.ready(`fire${type}`, 70)) return;
        switch (type) {
            case TowerType.PULSE_NODE: this.zap(880, 220, 0.06, 0.07, 'square'); break;
            case TowerType.ROCKET_BATTERY: this.zap(180, 60, 0.25, 0.14, 'sawtooth', 0.6); break;
            case TowerType.STASIS_FIELD: this.zap(300, 1400, 0.22, 0.1, 'triangle'); break;
            case TowerType.PRISM_BEAM: this.zap(1300, 1100, 0.07, 0.04, 'sawtooth'); break;
            case TowerType.RAIL_CANNON: this.zap(1600, 50, 0.3, 0.16, 'sawtooth', 0.5); break;
            case TowerType.VOID_PROJECTOR: this.zap(90, 28, 0.6, 0.35, 'triangle', 0.3); break;
        }
    }

    public playPurge() { if (this.ready('purge', 60)) this.zap(500, 70, 0.12, 0.08, 'square', 0.8); }
    public playBreach() { if (this.ready('breach', 120)) this.zap(220, 40, 0.4, 0.35, 'sawtooth', 0.5); }
    public playLock() { this.zap(160, 155, 0.35, 0.25, 'square', 0.2); }

    public playWaveAlarm() {
        this.zap(440, 430, 0.18, 0.12, 'square');
        setTimeout(() => this.zap(311, 305, 0.3, 0.12, 'square'), 200); // a tritone down
    }

    public playBossRoar() {
        this.zap(95, 30, 1.8, 0.4, 'sawtooth', 0.6);
        this.zap(101, 33, 1.8, 0.4, 'sawtooth');
    }

    public playBossDeath() {
        this.zap(700, 25, 1.6, 0.3, 'square', 1);
        this.zap(90, 20, 1.6, 0.4, 'triangle');
    }

    public playGameOver() {
        this.zap(330, 20, 2.5, 0.3, 'sawtooth', 0.4);
    }
}
