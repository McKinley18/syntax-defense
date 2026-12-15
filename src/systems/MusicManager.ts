import { StateManager, AppState } from '../core/StateManager';
import { BOSS_SONG, MENU_SONG, SONGS, Song } from './Songs';

type Scene = 'MENU' | 'PREP' | 'BATTLE' | 'BOSS' | 'SILENT';

const TRACKS_KEY = 'syntax_enabled_tracks';
const STEPS = 16;
const LOOKAHEAD = 0.2;
/** The songs are written an octave high; the lead plays them this many semitones lower. */
const LEAD_DROP = 12;
const SEMITONES: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

const midiToHz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

function noteToMidi(note: string): number {
    const sharp = note[1] === '#' ? 1 : 0;
    return SEMITONES[note[0]] + sharp + (Number(note[1 + sharp]) + 1) * 12;
}

interface ParsedSong extends Song {
    notes: { midi: number, steps: number }[][]; // [bar][step], steps = 0 when nothing starts there
    roots: number[];
    tones: number[][];
}

function parse(song: Song): ParsedSong {
    const notes = song.lead.map(bar => {
        const steps = bar.split(' ');
        return steps.map((s, i) => {
            if (s === '.' || s === '-') return { midi: 0, steps: 0 };
            let length = 1;
            while (steps[i + length] === '-') length++;
            return { midi: noteToMidi(s), steps: length };
        });
    });
    const roots: number[] = [], tones: number[][] = [];
    for (const chord of song.chords) {
        const accidental = chord[1] === '#' ? 1 : chord[1] === 'b' ? -1 : 0;
        const quality = chord.slice(accidental === 0 ? 1 : 2);
        const root = SEMITONES[chord[0]] + accidental;
        roots.push(root);
        tones.push([0, quality === '' ? 4 : 3, quality === 'dim' ? 6 : 7, 12].map(n => root + n));
    }
    return { ...song, notes, roots, tones };
}

const LEVEL_SONGS = SONGS.map(parse);
const MENU = parse(MENU_SONG);
const BOSS = parse(BOSS_SONG);

/**
 * MUSIC MANAGER
 * Plays tracker-style songs as upbeat techno (kick, clap, hats, acid bass, offbeat stabs, plucks,
 * warm saw lead), kept in the middle register so it sounds full on phone speakers,
 * and changes with the game:
 * sparse while building, full in battle, its own theme for bosses, and a heartbeat when
 * the Kernel is close to failing.
 */
export class MusicManager {
    private static instance: MusicManager;
    private ctx: BaseAudioContext | null = null;
    private input!: GainNode;       // all voices
    private synths!: GainNode;      // everything but drums: ducked by each kick
    private drive!: GainNode;       // kick and sub bass: saturated for weight
    private bassBus!: GainNode;     // sub bass, ducked by each kick into the drive
    private echo!: GainNode;        // send to the echo
    private filter!: BiquadFilterNode;
    private output!: GainNode;      // volume
    private noise!: AudioBuffer;
    private timer: number | null = null;

    private nextTime = 0;
    private step = 0;
    private scene: Scene = 'MENU';
    private song: ParsedSong = MENU;
    private bossActive = false;
    private previewBars = 0;
    private lastLevelSong = -1;
    public enabledTracks: boolean[] = SONGS.map(() => true);
    public static readonly trackNames = SONGS.map(s => s.name);

    private constructor() {
        try {
            const saved = JSON.parse(localStorage.getItem(TRACKS_KEY) ?? 'null');
            if (Array.isArray(saved)) this.enabledTracks = this.enabledTracks.map((_, i) => saved[i] !== false);
        } catch { /* keep every track on */ }

        const s = StateManager.instance;
        s.subscribe('state', () => {
            if (s.currentState !== AppState.GAME_WAVE) this.bossActive = false;
            this.updateScene();
        });
        s.subscribe('boss', () => { this.bossActive = true; this.updateScene(); });
        s.subscribe('isPaused', () => this.updateFilter());
    }

    public static getInstance(): MusicManager {
        if (!MusicManager.instance) MusicManager.instance = new MusicManager();
        return MusicManager.instance;
    }

    public init(ctx: BaseAudioContext, destination: AudioNode) {
        this.ctx = ctx;
        this.input = ctx.createGain();
        this.input.gain.value = 0.55; // headroom, so full volume does not distort
        this.filter = ctx.createBiquadFilter();
        this.filter.type = 'lowpass';
        this.filter.frequency.value = 9000; // takes the fizz off the top; lowered further while paused
        const limiter = ctx.createDynamicsCompressor();
        limiter.threshold.value = -12;
        limiter.ratio.value = 6;
        this.output = ctx.createGain();
        this.output.gain.value = this.volume;
        this.input.connect(this.filter).connect(limiter).connect(this.output).connect(destination);

        this.echo = ctx.createGain();
        const delay = ctx.createDelay(1);
        delay.delayTime.value = 0.36;
        const feedback = ctx.createGain();
        feedback.gain.value = 0.38;
        const dull = ctx.createBiquadFilter();
        dull.type = 'lowpass';
        dull.frequency.value = 1800;
        this.echo.connect(delay);
        delay.connect(dull).connect(feedback).connect(delay);
        dull.connect(this.input);

        this.synths = ctx.createGain();
        this.synths.connect(this.input);

        // Soft saturation on the low end adds harmonics, so the bass is felt even on small speakers.
        const shaper = ctx.createWaveShaper();
        const curve = new Float32Array(1024);
        for (let i = 0; i < curve.length; i++) { const x = i / 511.5 - 1; curve[i] = Math.tanh(2.2 * x) / Math.tanh(2.2); }
        shaper.curve = curve;
        this.drive = ctx.createGain();
        this.drive.gain.value = 0.5;
        this.drive.connect(shaper).connect(this.input);
        this.bassBus = ctx.createGain();
        this.bassBus.connect(this.drive);

        this.noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
        const data = this.noise.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }

    private get volume() { return StateManager.instance.prefs.musicVolume; }

    public refreshVolume() {
        if (this.ctx) this.output.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.05);
    }

    public start() {
        if (this.timer !== null || !this.ctx || this.ctx.state !== 'running') return;
        this.nextTime = this.ctx.currentTime + 0.05;
        this.updateScene();
        this.timer = window.setInterval(() => this.tick(), 50);
    }

    public stop() {
        if (this.timer !== null) window.clearInterval(this.timer);
        this.timer = null;
    }

    private tick() {
        if (!this.ctx || document.hidden) return;
        // After the tab was hidden, carry on from now instead of playing the missed notes.
        if (this.nextTime < this.ctx.currentTime) this.nextTime = this.ctx.currentTime + 0.02;
        this.scheduleUntil(this.ctx.currentTime + LOOKAHEAD);
    }

    public scheduleUntil(time: number) {
        while (this.nextTime < time) {
            this.playStep(this.nextTime);
            this.nextTime += 60 / this.song.bpm / 4;
            this.advance();
        }
    }

    // --- WHAT TO PLAY ---
    private updateScene() {
        const state = StateManager.instance.currentState;
        let scene: Scene = 'MENU';
        if (state === AppState.GAME_WAVE) scene = this.bossActive ? 'BOSS' : 'BATTLE';
        else if (state === AppState.GAME_PREP || state === AppState.WAVE_PREP || state === AppState.WAVE_COMPLETED) scene = 'PREP';
        else if (state === AppState.GAME_OVER) scene = 'SILENT';
        this.setScene(scene);
    }

    public setScene(scene: Scene) {
        const wasInLevel = this.scene === 'PREP' || this.scene === 'BATTLE';
        const isInLevel = scene === 'PREP' || scene === 'BATTLE';
        const changed = scene !== this.scene;
        this.scene = scene;
        this.updateFilter();
        if (!changed || this.previewBars > 0) return;
        // Building and fighting share a song, so the battle drops in on top of the same tune.
        if (isInLevel && wasInLevel) return;
        this.chooseSong();
    }

    private chooseSong() {
        this.step = 0;
        if (this.scene === 'BOSS') { this.song = BOSS; return; }
        if (this.scene === 'MENU') { this.song = MENU; return; }
        const on = this.enabledTracks.flatMap((e, i) => e ? [i] : []);
        const fresh = on.filter(i => i !== this.lastLevelSong);
        const choices = fresh.length > 0 ? fresh : on;
        if (choices.length === 0) return;
        this.lastLevelSong = choices[Math.floor(Math.random() * choices.length)];
        this.song = LEVEL_SONGS[this.lastLevelSong];
    }

    private advance() {
        this.step++;
        if (this.step % STEPS !== 0) return;
        if (this.previewBars > 0 && --this.previewBars === 0) { this.chooseSong(); return; }
        const inLevel = this.scene === 'PREP' || this.scene === 'BATTLE';
        if (this.previewBars === 0 && inLevel && this.step >= STEPS * this.song.chords.length * 4) this.chooseSong();
    }

    public toggleTrack(id: number) {
        this.enabledTracks[id] = !this.enabledTracks[id];
        try { localStorage.setItem(TRACKS_KEY, JSON.stringify(this.enabledTracks)); } catch { /* storage blocked */ }
    }

    /** Plays eight bars of a track, then returns to what was playing. */
    public previewTrack(id: number) {
        this.song = LEVEL_SONGS[id];
        this.step = 0;
        this.previewBars = 8;
        this.updateFilter();
    }

    /** Muffled while paused, as if heard through the case. */
    private updateFilter() {
        if (!this.ctx) return;
        const muffled = StateManager.instance.isPaused && this.previewBars === 0;
        this.filter.frequency.setTargetAtTime(muffled ? 450 : 9000, this.ctx.currentTime, 0.15);
    }

    // --- ONE SIXTEENTH NOTE ---
    private playStep(t: number) {
        const preview = this.previewBars > 0;
        const s = StateManager.instance;
        const inLevel = this.scene === 'PREP' || this.scene === 'BATTLE';
        if (!preview && (this.scene === 'SILENT' || (inLevel && !this.enabledTracks.some(Boolean)))) return;

        const song = this.song;
        const pos = this.step % STEPS;
        const bar = Math.floor(this.step / STEPS) % song.chords.length;
        const repeat = Math.floor(this.step / STEPS / song.chords.length);
        const stepTime = 60 / song.bpm / 4;
        const full = preview || this.scene !== 'PREP';
        const tones = song.tones[bar];

        // Acid bass: a resonant filter that opens and closes over 8 bars
        const b = song.bass[pos];
        if (b !== '.' && (full || pos % 4 === 2)) {
            const interval = { r: 0, o: 12, f: 7, x: 6 }[b] ?? 0;
            const sweep = 0.5 - 0.5 * Math.cos((this.step % (STEPS * 8)) / (STEPS * 8) * Math.PI * 2);
            const accent = pos % 4 === 2 ? 1 : 0.7;
            this.acid(t, midiToHz(36 + song.roots[bar] + interval), stepTime * 0.9, 300 + sweep * 2200, 0.32 * accent);
        }

        // Rolling techno bass: a sub note on each of the three sixteenths between kicks, pumped by
        // the sidechain. Heavy songs push it harder and lay a detuned reese under every bar.
        const root = 36 + song.roots[bar];
        if (pos % 4 !== 0) {
            const vol = (song.heavy ? 0.36 : 0.2) * (pos % 4 === 2 ? 1 : 0.75) * (full ? 1 : 0.6);
            this.sub(t, midiToHz(root - 12 + (song.heavy && pos === 14 ? 12 : 0)), stepTime * 0.85, vol);
        }
        if (song.heavy && full && pos === 0) this.reese(t, midiToHz(root), stepTime * STEPS);

        // Arpeggio: short filtered saw plucks bouncing through the echo, in the middle register
        if (song.arp > 0 && pos % song.arp === 0) {
            const order = [0, 1, 2, 3, 2, 1];
            const tone = tones[order[Math.floor(this.step / song.arp) % order.length]];
            this.pluck(t, midiToHz(60 + tone), stepTime * song.arp * 0.8, full ? 0.05 : 0.065, 0.4, 1800);
        }

        // Offbeat chord stabs: the lift of house and techno, on the "and" of every beat
        if (full && pos % 4 === 2) {
            for (let i = 0; i < 3; i++) this.pluck(t, midiToHz(48 + tones[i]), stepTime * 1.2, 0.045, 0.2, 1300);
        }

        // Lead: warm detuned saws an octave below the written notes, where phone speakers sound
        // best and nothing whistles. Rests on every other pass while building.
        const note = song.notes[bar][pos];
        if (note.steps > 0 && (full || repeat % 2 === 1)) {
            const midi = note.midi - LEAD_DROP;
            const warmth = 700 + (1 - song.duty) * 1100;
            this.lead(t, midiToHz(midi), stepTime * note.steps, full ? 0.085 : 0.07, warmth);
            // Second time round a quieter voice shadows it a tritone below
            if (full && repeat % 4 === 3 && note.steps >= 3) this.pluck(t, midiToHz(midi - 6), stepTime * note.steps, 0.03, 0.5, 1000);
        }

        if (full) this.drum(song.drums[bar % song.drums.length][pos], t);

        if (song.drone && this.step % (STEPS * 2) === 0) {
            this.drone(t, midiToHz(24 + song.roots[bar]), stepTime * STEPS * 2);
        }

        // Heartbeat when the Kernel is nearly gone
        if (s.currentState === AppState.GAME_WAVE && s.integrity <= 6 && (pos === 0 || pos === 3)) this.kick(t, 70, 32, 0.22, 0.9);
    }

    // --- VOICES ---
    /** Two low saws, barely apart, so they beat against each other. */
    private drone(t: number, hz: number, length: number) {
        const ctx = this.ctx!;
        const dark = ctx.createBiquadFilter();
        dark.type = 'lowpass';
        dark.frequency.setValueAtTime(90, t);
        dark.frequency.linearRampToValueAtTime(260, t + length / 2);
        dark.frequency.linearRampToValueAtTime(90, t + length);
        const env = ctx.createGain();
        env.gain.setValueAtTime(0, t);
        env.gain.linearRampToValueAtTime(0.22, t + length * 0.2);
        env.gain.setValueAtTime(0.22, t + length * 0.8);
        env.gain.linearRampToValueAtTime(0, t + length);
        dark.connect(env).connect(this.synths);
        for (const detune of [-9, 9]) {
            const osc = ctx.createOscillator();
            osc.type = 'sawtooth';
            osc.frequency.value = hz * 2;
            osc.detune.value = detune;
            osc.connect(dark);
            osc.start(t);
            osc.stop(t + length);
        }
    }

    private drum(hit: string, t: number) {
        if (hit === 'k' || hit === 'K') this.kick(t, 170, 42, 0.42, 0.9, true);
        if (hit === 'K' || hit === 's') this.clap(t);
        else if (hit === 't') this.kick(t, 60, 28, 0.5, 0.6);
        else if (hit === 'h') this.hiss(t, 0.05, 0.025, 7000);
        else if (hit === 'o') this.hiss(t, 0.04, 0.12, 6000);
    }

    /** Sine kick with a fast pitch drop. `duck` pumps the synths out of its way. */
    private kick(t: number, from: number, to: number, length: number, volume: number, duck = false) {
        const ctx = this.ctx!;
        const osc = ctx.createOscillator();
        const env = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(from, t);
        osc.frequency.exponentialRampToValueAtTime(to, t + 0.11);
        env.gain.setValueAtTime(0.0001, t);
        env.gain.exponentialRampToValueAtTime(volume, t + 0.003);
        env.gain.setTargetAtTime(volume * 0.6, t + 0.02, 0.06);
        env.gain.exponentialRampToValueAtTime(0.001, t + length);
        osc.connect(env).connect(this.drive);
        osc.start(t);
        osc.stop(t + length + 0.02);
        if (duck) {
            // Phone speakers cannot play the low thump, so add a short punch they can.
            const body = ctx.createOscillator();
            const benv = ctx.createGain();
            body.type = 'triangle';
            body.frequency.setValueAtTime(260, t);
            body.frequency.exponentialRampToValueAtTime(120, t + 0.05);
            benv.gain.setValueAtTime(0.0001, t);
            benv.gain.exponentialRampToValueAtTime(volume * 0.35, t + 0.002);
            benv.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
            body.connect(benv).connect(this.input);
            body.start(t);
            body.stop(t + 0.08);
        }
        if (duck) {
            for (const g of [this.synths.gain, this.bassBus.gain]) {
                g.cancelScheduledValues(t);
                g.setValueAtTime(0.3, t);
                g.setTargetAtTime(1, t + 0.02, 0.07);
            }
        }
    }

    /** Low sub note: a square through a tight low-pass, so it is round but has a little bite. */
    private sub(t: number, hz: number, length: number, volume: number) {
        const ctx = this.ctx!;
        const osc = ctx.createOscillator();
        osc.type = 'square';
        osc.frequency.value = hz;
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 240;
        filter.Q.value = 2;
        const env = ctx.createGain();
        env.gain.setValueAtTime(0.0001, t);
        env.gain.exponentialRampToValueAtTime(volume, t + 0.005);
        env.gain.setTargetAtTime(0, t + length * 0.7, 0.02);
        osc.connect(filter).connect(env).connect(this.bassBus);
        osc.start(t);
        osc.stop(t + length + 0.1);
    }

    /** Reese bass: two saws a little out of tune, under a slowly breathing low-pass. One bar long. */
    private reese(t: number, hz: number, length: number) {
        const ctx = this.ctx!;
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.Q.value = 4;
        filter.frequency.setValueAtTime(220, t);
        filter.frequency.linearRampToValueAtTime(620, t + length * 0.5);
        filter.frequency.linearRampToValueAtTime(260, t + length);
        const env = ctx.createGain();
        env.gain.setValueAtTime(0.0001, t);
        env.gain.exponentialRampToValueAtTime(0.13, t + 0.03);
        env.gain.setValueAtTime(0.13, t + length * 0.9);
        env.gain.linearRampToValueAtTime(0.0001, t + length);
        filter.connect(env).connect(this.synths);
        for (const detune of [-14, 14]) {
            const osc = ctx.createOscillator();
            osc.type = 'sawtooth';
            osc.frequency.value = hz;
            osc.detune.value = detune;
            osc.connect(filter);
            osc.start(t);
            osc.stop(t + length + 0.02);
        }
    }

    /** Three quick noise bursts, like hands clapping slightly apart. */
    private clap(t: number) {
        for (const [d, v] of [[0, 0.12], [0.011, 0.1], [0.022, 0.16]] as const) this.band(t + d, v, d === 0.022 ? 0.14 : 0.012, 1300);
    }

    private band(t: number, volume: number, length: number, centre: number) {
        const ctx = this.ctx!;
        const src = ctx.createBufferSource();
        src.buffer = this.noise;
        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = centre;
        filter.Q.value = 1.2;
        const env = ctx.createGain();
        env.gain.setValueAtTime(volume, t);
        env.gain.exponentialRampToValueAtTime(0.001, t + length);
        src.connect(filter).connect(env).connect(this.input);
        src.start(t, Math.random() * 0.5, length + 0.01);
    }

    /** Sawtooth through a resonant low-pass whose cutoff snaps shut on every note. */
    private acid(t: number, hz: number, length: number, cutoff: number, volume: number) {
        const ctx = this.ctx!;
        const osc = ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.value = hz;
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.Q.value = 11;
        filter.frequency.setValueAtTime(cutoff * 1.8, t);
        filter.frequency.exponentialRampToValueAtTime(Math.max(120, cutoff * 0.25), t + length);
        const env = ctx.createGain();
        env.gain.setValueAtTime(0.0001, t);
        env.gain.exponentialRampToValueAtTime(volume, t + 0.004);
        env.gain.setTargetAtTime(0, t + length * 0.8, 0.02);
        osc.connect(filter).connect(env).connect(this.synths);
        osc.start(t);
        osc.stop(t + length + 0.12);
    }

    /** A short saw note whose filter closes quickly. */
    private pluck(t: number, hz: number, length: number, volume: number, echo: number, cutoff: number) {
        const ctx = this.ctx!;
        const osc = ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.value = hz;
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.Q.value = 4;
        filter.frequency.setValueAtTime(cutoff, t);
        filter.frequency.exponentialRampToValueAtTime(300, t + Math.max(0.05, length));
        const env = ctx.createGain();
        env.gain.setValueAtTime(0.0001, t);
        env.gain.exponentialRampToValueAtTime(volume, t + 0.003);
        env.gain.setTargetAtTime(0, t + length * 0.7, 0.03);
        osc.connect(filter).connect(env).connect(this.synths);
        if (echo > 0) {
            const send = ctx.createGain();
            send.gain.value = echo;
            env.connect(send).connect(this.echo);
        }
        osc.start(t);
        osc.stop(t + length + 0.2);
    }

    /** Two saws a little out of tune with each other through a soft low-pass. */
    private lead(t: number, hz: number, length: number, volume: number, cutoff: number) {
        const ctx = this.ctx!;
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.Q.value = 1.5;
        filter.frequency.setValueAtTime(cutoff * 1.5, t);
        filter.frequency.setTargetAtTime(cutoff, t, 0.06);
        const env = ctx.createGain();
        env.gain.setValueAtTime(0.0001, t);
        env.gain.exponentialRampToValueAtTime(volume, t + 0.005);
        env.gain.setTargetAtTime(volume * 0.6, t + 0.005, 0.1);
        env.gain.setTargetAtTime(0, t + length * 0.85, 0.025);
        filter.connect(env);
        env.connect(this.synths);
        const send = ctx.createGain();
        send.gain.value = 0.4;
        env.connect(send).connect(this.echo);
        for (const detune of [-10, 10]) {
            const osc = ctx.createOscillator();
            osc.type = 'sawtooth';
            osc.frequency.value = hz;
            osc.detune.value = detune + (Math.random() - 0.5) * 8;
            osc.connect(filter);
            osc.start(t);
            osc.stop(t + length + 0.15);
        }
    }

    private hiss(t: number, volume: number, length: number, above: number) {
        const ctx = this.ctx!;
        const src = ctx.createBufferSource();
        src.buffer = this.noise;
        const filter = ctx.createBiquadFilter();
        filter.type = 'highpass';
        filter.frequency.value = above;
        const env = ctx.createGain();
        env.gain.setValueAtTime(volume, t);
        env.gain.exponentialRampToValueAtTime(0.001, t + length);
        src.connect(filter).connect(env).connect(this.input);
        src.start(t, Math.random() * 0.5, length);
    }
}
