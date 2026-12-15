import { BOSS_ORDER, EnemyType, VISUAL_REGISTRY } from '../VisualRegistry';

/**
 * LEVEL GENERATOR
 * Pure rules, no rendering. The same seed, level and mode always give the same
 * map, enemies and credits, so a saved game resumes on the level it left.
 *
 * Design rules:
 *  - Every level has a new random map and a random enemy mix.
 *  - Enemy health and speed never change. Later levels add waves and units.
 *  - Credits are calculated from the level that was generated.
 */
export type GameMode = 'STANDARD' | 'HARDCORE';

/** One rank: one or two enemies side by side. `after` is the frames to wait before the next rank. */
export interface SpawnGroup { type: EnemyType; count: 1 | 2; after: number; }
export interface MacroCell { mx: number; mr: number; }

export interface LevelPlan {
    level: number;
    mode: GameMode;
    path: MacroCell[];
    waves: SpawnGroup[][];
    bosses: EnemyType[];   // empty except on every 10th level
    totalEnemies: number;
    rowInterval: number;   // frames between rows inside a wave
    startCredits: number;  // granted before the level
    killCredits: number;   // paid out across all kills in the level
}

export const WAVE_GAP = 240; // frames between waves (4 seconds)
export const BANK_LIMIT = 0.25; // share of the next grant that can be carried over
export const PERFECT_BONUS = 0.05; // share of the next grant for a level with no damage

const ENEMY_UNLOCK: [EnemyType, number][] = [
    [EnemyType.GLIDER, 1], [EnemyType.STRIDER, 1], [EnemyType.FRACTAL, 3],
    [EnemyType.WORM, 4], [EnemyType.BEHEMOTH, 6], [EnemyType.PHANTOM, 8]
];

/** Extra weight for traits that make a unit harder to kill than its health suggests. */
const TRAIT_WEIGHT: Partial<Record<EnemyType, number>> = {
    [EnemyType.BEHEMOTH]: 1.4, [EnemyType.PHANTOM]: 1.4, [EnemyType.WORM]: 1.2
};

/** Threat of one unit: health it brings, weighted by how little time it spends in range. */
export const threatOf = (t: EnemyType): number => {
    const { hp, speed, splitsInto } = VISUAL_REGISTRY[t];
    const own = hp * speed * (TRAIT_WEIGHT[t] ?? 1);
    return own + (splitsInto ? splitsInto.count * threatOf(splitsInto.type) : 0);
};

export function createRng(seed: number): () => number {
    let a = seed >>> 0;
    return () => {
        a = (a + 0x6D2B79F5) >>> 0;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

export const newSeed = () => Math.floor(Math.random() * 0xFFFFFFFF);

export const waveCount = (level: number) => 2 + Math.floor((level - 1) / 2);
export const rowsPerWave = (level: number, mode: GameMode) =>
    Math.ceil((4 + Math.floor(level / 2)) * (mode === 'HARDCORE' ? 1.25 : 1));
export const rowInterval = (level: number) => Math.max(14, 42 - level);

/** One boss at 10, 20, 30 and 40. From level 50, two at a time. Their health never changes. */
export function bossesFor(level: number): EnemyType[] {
    if (level % 10 !== 0) return [];
    const index = level / 10 - 1;
    const count = index < BOSS_ORDER.length ? 1 : 2;
    return Array.from({ length: count }, (_, i) => BOSS_ORDER[(index + i) % BOSS_ORDER.length]);
}

function generatePath(rng: () => number): MacroCell[] {
    const int = (n: number) => Math.floor(rng() * n);
    let mx = 0;
    let mr = int(6);
    const path: MacroCell[] = [{ mx, mr }];
    while (mx < 19) {
        const run = 2 + int(4);
        for (let i = 0; i < run && mx < 19; i++) path.push({ mx: ++mx, mr });
        if (mx < 19) {
            let next = mr;
            while (Math.abs(next - mr) < 2) next = int(6);
            const step = next > mr ? 1 : -1;
            while (mr !== next) { mr += step; path.push({ mx, mr }); }
        }
    }
    return path;
}

/** Ranks per squad: 3 early on, up to 6 later. */
export const squadSize = (level: number) => Math.min(6, 3 + Math.floor(level / 8));
/** Distance between ranks inside a squad, in stage units (a tile is 40). */
export const RANK_SPACING = 28;
/** Shortest gap between the back of one squad and the front of the next, in frames. */
export const MIN_SQUAD_GAP = 50;
/** Share of an even stream's length that a wave of squads takes. Squads bunch up, which suits
 *  splash weapons, so they come a little faster to keep the same challenge. */
export const SQUAD_PACE = 0.75;

/**
 * Sort a wave's ranks into squads: blocks of one enemy type that move at one speed,
 * so the formation holds all the way down the path. Squad order is random.
 */
function formSquads(ranks: EnemyType[], size: number, rng: () => number): EnemyType[][] {
    const byType = new Map<EnemyType, number>();
    for (const t of ranks) byType.set(t, (byType.get(t) ?? 0) + 1);
    const squads: EnemyType[][] = [];
    for (const [type, n] of byType) {
        const count = Math.max(1, Math.round(n / size));          // squads of this type
        for (let i = 0; i < count; i++) {
            const ranksHere = Math.floor(n / count) + (i < n % count ? 1 : 0);
            squads.push(Array(ranksHere).fill(type));
        }
    }
    for (let i = squads.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        [squads[i], squads[j]] = [squads[j], squads[i]];
    }
    return squads;
}

/**
 * Timing for a wave of squads: ranks close together, then a gap. The gaps share out whatever is
 * left of `budget` frames, so a wave lasts about as long as an even stream of the same enemies.
 */
function march(squads: EnemyType[][], budget: number): SpawnGroup[] {
    const step = (t: EnemyType) => Math.ceil(RANK_SPACING / VISUAL_REGISTRY[t].speed);
    const tight = squads.reduce((s, q) => s + (q.length - 1) * step(q[0]), 0);
    const gap = Math.max(MIN_SQUAD_GAP, Math.round((budget - tight) / squads.length));
    return squads.flatMap(q => q.map((type, i) => ({ type, count: 2 as const, after: i < q.length - 1 ? step(type) : gap })));
}

function generateWaves(level: number, mode: GameMode, rng: () => number): SpawnGroup[][] {
    const pick = <T,>(a: T[]): T => a[Math.floor(rng() * a.length)];
    const unlocked = ENEMY_UNLOCK.filter(([, l]) => level >= l).map(([t]) => t);
    const rows = rowsPerWave(level, mode);

    // Each wave draws from its own random shortlist, so waves feel different.
    const themes: EnemyType[][] = [];
    const waves: EnemyType[][] = [];
    for (let w = 0; w < waveCount(level); w++) {
        const pool = [...unlocked];
        const theme: EnemyType[] = [];
        const size = Math.min(pool.length, 2 + Math.floor(rng() * 2));
        while (theme.length < size) theme.push(pool.splice(Math.floor(rng() * pool.length), 1)[0]);
        themes.push(theme);
        waves.push(Array.from({ length: rows }, () => pick(theme)));
    }

    // Swap units until the total threat matches the level. The mix stays random,
    // but a lucky or unlucky draw cannot make a level easier than the one before.
    const total = rows * waves.length;
    const target = total * Math.min(52 + 7 * (level - 1), 135);
    let sum = waves.reduce((s, w) => s + w.reduce((a, t) => a + threatOf(t), 0), 0);
    for (let i = 0; i < total * 40 && Math.abs(sum - target) > target * 0.02; i++) {
        const w = Math.floor(rng() * waves.length);
        const r = Math.floor(rng() * rows);
        const candidate = pick(i < total * 10 ? themes[w] : unlocked);
        const next = sum - threatOf(waves[w][r]) + threatOf(candidate);
        if (Math.abs(next - target) < Math.abs(sum - target)) { waves[w][r] = candidate; sum = next; }
    }

    const budget = rows * rowInterval(level) * SQUAD_PACE;
    const groups: SpawnGroup[][] = waves.map(w => march(formSquads(w, squadSize(level), rng), budget));
    // Boss levels add one more wave: the boss in front, then an escort squad.
    const bosses = bossesFor(level);
    if (bosses.length > 0) {
        const escort = pick([EnemyType.GLIDER, EnemyType.STRIDER]);
        groups.push([
            ...bosses.map(type => ({ type, count: 1 as const, after: 90 })),
            ...march([Array(4).fill(escort)], 0)
        ]);
    }
    return groups;
}

/**
 * Credits for one level, split between the opening grant and kill rewards.
 * The curve was fitted by running simulated players through the real game code
 * (see docs/DOC_04_GAMEPLAY_LOGIC.md). Re-check it after changing tower or enemy stats.
 */
const GRANTS: [level: number, credits: number][] = [[1, 450], [3, 780], [5, 1120], [10, 1900], [15, 2580], [20, 3100], [30, 3850]];
const GRANT_PER_LEVEL_AFTER = 55;
const BOSS_LEVEL_BONUS = 1.15;

function creditsFor(level: number, mode: GameMode): { start: number, kills: number } {
    const last = GRANTS[GRANTS.length - 1];
    let start = last[1] + (level - last[0]) * GRANT_PER_LEVEL_AFTER;
    const next = GRANTS.findIndex(([l]) => l >= level);
    if (next === 0) start = GRANTS[0][1];
    else if (next > 0) {
        const [l0, c0] = GRANTS[next - 1], [l1, c1] = GRANTS[next];
        start = c0 + (c1 - c0) * (level - l0) / (l1 - l0);
    }
    if (bossesFor(level).length > 0) start *= BOSS_LEVEL_BONUS;
    if (mode === 'HARDCORE') start *= 1.1;
    return { start: Math.round(start / 10) * 10, kills: Math.round(start * 0.4) };
}

export function generateLevel(seed: number, level: number, mode: GameMode): LevelPlan {
    const rng = createRng(seed ^ Math.imul(level, 0x9E3779B1));
    const path = generatePath(rng);
    const waves = generateWaves(level, mode, rng);
    const credits = creditsFor(level, mode);
    return {
        level, mode, path, waves, bosses: bossesFor(level),
        totalEnemies: waves.reduce((s, w) => s + w.reduce((a, g) => a + g.count, 0), 0),
        rowInterval: rowInterval(level),
        startCredits: credits.start,
        killCredits: credits.kills
    };
}
