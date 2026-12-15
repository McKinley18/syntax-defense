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
    private noise: AudioBuffer | null = null;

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
        // Fade in and out instead of switching on and off: an instant change is heard as a click.
        const t = this.ctx.currentTime;
        const end = t + Math.max(duration / 1000, decay);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(finalVol, t + 0.004);
        g.gain.exponentialRampToValueAtTime(0.0001, end);

        osc.connect(g);
        g.connect(this.masterGain);

        osc.start(t);
        osc.stop(end + 0.02);
    }

    public startMusic() { this.musicManager.start(); }
    public stopMusic() { this.musicManager.stop(); }
    public playUiClick() { this.triggerTonedBlip(1200, 40, 0.2, 0.05, 'sine'); }

    // --- Terminal and intro sounds ---

    /** A tone that fades in and out, so it never clicks. `delay` is in seconds. */
    private tone(freq: number, to: number, seconds: number, volume: number, type: OscillatorType = 'square', attack = 0.004, delay = 0) {
        if (!this.ctx || !this.masterGain) return;
        const level = volume * StateManager.instance.prefs.sfxVolume;
        if (level <= 0) return;
        const t = this.ctx.currentTime + delay;
        const osc = this.ctx.createOscillator();
        const env = this.ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, t);
        if (to !== freq) osc.frequency.exponentialRampToValueAtTime(to, t + seconds);
        env.gain.setValueAtTime(0.0001, t);
        env.gain.exponentialRampToValueAtTime(level, t + attack);
        env.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
        osc.connect(env).connect(this.masterGain);
        osc.start(t);
        osc.stop(t + seconds + 0.02);
    }

    /** A burst of filtered white noise around `band` Hz: key clicks, static, relay snaps. */
    private hiss(seconds: number, volume: number, band: number, q = 1, delay = 0) {
        if (!this.ctx || !this.masterGain) return;
        const level = volume * StateManager.instance.prefs.sfxVolume;
        if (level <= 0) return;
        if (!this.noise) {
            this.noise = this.ctx.createBuffer(1, this.ctx.sampleRate, this.ctx.sampleRate);
            const data = this.noise.getChannelData(0);
            for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
        }
        const t = this.ctx.currentTime + delay;
        const src = this.ctx.createBufferSource();
        src.buffer = this.noise;
        src.loop = true;
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = band;
        filter.Q.value = q;
        const env = this.ctx.createGain();
        env.gain.setValueAtTime(0.0001, t);
        env.gain.exponentialRampToValueAtTime(level, t + 0.002);
        env.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
        src.connect(filter).connect(env).connect(this.masterGain);
        src.start(t, Math.random() * 0.9);
        src.stop(t + seconds + 0.02);
    }

    /** Enter key: a heavy bottom-out, the stabiliser rattle, then the key coming back up. */
    public playTerminalCommand() {
        const r = Math.random();
        this.hiss(0.01, 0.3, 4200, 1.5);
        this.hiss(0.06, 0.55, 950 + r * 200, 1.3, 0.004);
        this.tone(120, 65, 0.09, 0.22, 'triangle', 0.002, 0.004);
        this.hiss(0.03, 0.18, 2600, 2, 0.02);
        this.hiss(0.02, 0.12, 3200, 1.5, 0.11 + r * 0.03);
    }

    /**
     * One key on a mechanical keyboard: the switch click, the bottom-out thock, then a softer click
     * as it springs back. The space bar is deeper. Every press is slightly different.
     * `soft` is for the computer echoing its own output: quieter, and at most about 18 a second.
     */
    public playKeystroke(char = 'a', soft = false) {
        if (!this.ready(soft ? 'echo' : 'key', soft ? 55 : 22)) return;
        const r = Math.random;
        const v = (soft ? 0.4 : 1) * (0.8 + r() * 0.4);
        if (char === ' ') {
            this.hiss(0.05, 0.4 * v, 800 + r() * 200, 1.2);
            this.tone(105 + r() * 20, 70, 0.06, 0.16 * v, 'triangle', 0.002);
            this.hiss(0.02, 0.12 * v, 2400, 2, 0.012);
        } else {
            this.hiss(0.008, 0.22 * v, 4200 + r() * 1500, 1.5);
            this.hiss(0.035, 0.32 * v, 1000 + r() * 500, 1.8, 0.004);
            this.tone(180 + r() * 60, 110, 0.035, 0.1 * v, 'triangle', 0.002, 0.004);
        }
        this.hiss(0.015, 0.09 * v, 2800 + r() * 900, 1.5, 0.06 + r() * 0.04);
    }

    /** Kept for older callers: a normal key press. */
    public playTypeClick() { this.playKeystroke('a'); }

    /** Hard drive head seeking: a short run of dry ticks. */
    public playDiskSeek() {
        if (!this.ready('disk', 120)) return;
        const n = 3 + Math.floor(Math.random() * 4);
        let d = 0;
        for (let i = 0; i < n; i++) {
            this.hiss(0.006, 0.22, 1800 + Math.random() * 900, 3, d);
            d += 0.025 + Math.random() * 0.05;
        }
    }

    /** The single short beep an old PC gives when its self-test passes. */
    public playPostBeep() { this.tone(700, 700, 0.16, 0.06, 'sine', 0.005); }

    private ambience: { stop: () => void } | null = null;

    /** Fan rush and mains hum under the boot screen, until stopBootAmbience. */
    public startBootAmbience() {
        if (this.ambience || !this.ctx || !this.masterGain) return;
        const level = StateManager.instance.prefs.sfxVolume;
        if (level <= 0) return;
        const ctx = this.ctx, t = ctx.currentTime;
        if (!this.noise) this.hiss(0.01, 0, 1000); // builds the noise buffer
        const out = ctx.createGain();
        out.gain.setValueAtTime(0.0001, t);
        out.gain.exponentialRampToValueAtTime(level, t + 0.8);
        out.connect(this.masterGain);
        const fan = ctx.createBufferSource();
        fan.buffer = this.noise;
        fan.loop = true;
        const dull = ctx.createBiquadFilter();
        dull.type = 'lowpass';
        dull.frequency.value = 420;
        const fanGain = ctx.createGain();
        fanGain.gain.value = 0.09;
        fan.connect(dull).connect(fanGain).connect(out);
        const hum = ctx.createOscillator();
        hum.frequency.value = 120;
        const humGain = ctx.createGain();
        humGain.gain.value = 0.02;
        hum.connect(humGain).connect(out);
        fan.start(t);
        hum.start(t);
        this.ambience = {
            stop: () => {
                const now = ctx.currentTime;
                out.gain.cancelScheduledValues(now);
                out.gain.setValueAtTime(out.gain.value, now);
                out.gain.exponentialRampToValueAtTime(0.0001, now + 0.6);
                fan.stop(now + 0.65);
                hum.stop(now + 0.65);
            }
        };
    }

    public stopBootAmbience() {
        this.ambience?.stop();
        this.ambience = null;
    }

    /** The computer printing text: quiet chip blips, at most about 20 a second. */
    public playDataChatter() {
        if (!this.ready('chatter', 50)) return;
        const notes = [880, 1320, 1760, 2640];
        const f = notes[Math.floor(Math.random() * notes.length)];
        this.tone(f, f, 0.025, 0.04, 'square', 0.002);
    }

    /** Old picture tube switching on: a thump, a burst of static and the high whine. */
    public playCrtOn() {
        this.tone(60, 40, 0.35, 0.4, 'triangle', 0.003);
        this.hiss(0.45, 0.25, 4500, 0.6);
        this.tone(7800, 8100, 1.2, 0.02, 'sine', 0.25, 0.05);
    }

    /** Screen corruption: crackle over a low electrical buzz. */
    /**
     * Digital corruption: a fast, uneven run of broken fragments about a third of a second long.
     * Bit-crushed noise chunks at random sample rates, square blips at random pitches, a stuck
     * fragment repeating like a skipping buffer, and a pitch dive, over a low mains thump.
     */
    public playGlitch() {
        if (!this.ready('glitch', 150)) return;
        const r = Math.random;
        this.tone(55, 40, 0.25, 0.14, 'sawtooth', 0.002);
        let d = 0;
        const n = 7 + Math.floor(r() * 6);
        for (let i = 0; i < n; i++) {
            const len = 0.012 + r() * 0.035;
            const kind = r();
            if (kind < 0.35) {
                this.crunchBurst(len, 0.16, d, 0.25 + r() * 2.5);
            } else if (kind < 0.65) {
                this.tone(150 + r() * 2600, 150 + r() * 2600, len, 0.06, 'square', 0.001, d);
            } else if (kind < 0.85) {
                // stuck buffer: one tiny fragment repeated
                const hz = 300 + r() * 1500;
                for (let k = 0; k < 3 + Math.floor(r() * 3); k++) this.tone(hz, hz, 0.012, 0.055, 'square', 0.001, d + k * 0.018);
                d += 0.06;
            } else {
                this.tone(1800 + r() * 1200, 60, 0.07, 0.07, 'sawtooth', 0.001, d);
            }
            d += len + (r() < 0.3 ? 0.02 + r() * 0.04 : 0.003);
        }
    }

    /** Bit-crushed noise for `seconds`; `rate` changes its grain from coarse buzz to fine hiss. */
    private crunchBurst(seconds: number, volume: number, delay: number, rate: number) {
        if (!this.ctx || !this.masterGain) return;
        const level = volume * StateManager.instance.prefs.sfxVolume;
        if (level <= 0) return;
        this.crackle(0, 0); // builds the crushed buffer
        const t = this.ctx.currentTime + delay;
        const src = this.ctx.createBufferSource();
        src.buffer = this.crunch;
        src.loop = true;
        src.playbackRate.value = rate;
        const env = this.ctx.createGain();
        env.gain.setValueAtTime(0.0001, t);
        env.gain.linearRampToValueAtTime(level, t + 0.002);
        env.gain.setValueAtTime(level, t + seconds * 0.8);
        env.gain.linearRampToValueAtTime(0.0001, t + seconds);
        src.connect(env).connect(this.masterGain);
        src.start(t, Math.random() * 0.9);
        src.stop(t + seconds + 0.01);
    }

    /** System failure: a two-note alarm, a tritone apart. */
    public playErrorAlarm() {
        this.tone(740, 740, 0.16, 0.1, 'square');
        this.tone(523, 523, 0.3, 0.1, 'square', 0.004, 0.18);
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
            for (let i = 0, v = 0; i < data.length; i++) { if (i % 8 === 0) v = Math.round((Math.random() * 2 - 1) * 4) / 4; data[i] = v; }
        }
        if (seconds <= 0) return;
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
