export enum EnemyType {
    GLIDER, STRIDER, BEHEMOTH, FRACTAL, PHANTOM, WORM,
    BOSS_CRUSHER, BOSS_ROOTKIT, BOSS_FORKBOMB, BOSS_RANSOMWARE
}

export interface EnemyConfig {
    hp: number;
    speed: number;
    color: number;
    name: string;
    reward: number; // relative share of the level's kill credits
    trait: string;  // one line shown to the player
    armor?: number; // taken off every hit, except from weapons that pierce armour
    regen?: number; // health per frame, once it has not been hit for a second
    cloak?: { every: number; for: number }; // frames: cannot be targeted for part of each cycle
    splitsInto?: { type: EnemyType; count: number };
    boss?: { taunt: string };
}

/**
 * ENEMY STATS
 * These never change during a game. Difficulty comes from more waves and units.
 */
export const VISUAL_REGISTRY: Record<EnemyType, EnemyConfig> = {
    [EnemyType.GLIDER]: {
        hp: 20, speed: 2.0, color: 0x00ffff, name: "GLIDER", reward: 10,
        trait: "Fast and fragile. Comes in swarms."
    },
    [EnemyType.STRIDER]: {
        hp: 60, speed: 1.2, color: 0x00ff66, name: "STRIDER", reward: 25,
        trait: "No tricks. It just keeps walking."
    },
    [EnemyType.BEHEMOTH]: {
        hp: 300, speed: 0.6, color: 0xff00ff, name: "BEHEMOTH", reward: 80, armor: 8,
        trait: "Armored. Weak hits barely scratch it."
    },
    [EnemyType.FRACTAL]: {
        hp: 90, speed: 1.5, color: 0xffff00, name: "FRACTAL", reward: 40,
        splitsInto: { type: EnemyType.GLIDER, count: 2 },
        trait: "Splits into 2 Gliders when killed."
    },
    [EnemyType.PHANTOM]: {
        hp: 45, speed: 2.6, color: 0xbbccff, name: "PHANTOM", reward: 60, cloak: { every: 150, for: 45 },
        trait: "Fades out. Towers cannot aim at it while faded."
    },
    [EnemyType.WORM]: {
        hp: 150, speed: 0.9, color: 0xff8855, name: "WORM", reward: 50, regen: 0.4,
        trait: "Heals itself when it is left alone."
    },
    [EnemyType.BOSS_CRUSHER]: {
        hp: 3500, speed: 0.4, color: 0xff3300, name: "KERNEL_CRUSHER", reward: 400,
        trait: "Calls 2 Striders each time it loses a quarter of its health.",
        boss: { taunt: "I CAN HEAR YOUR FAN SPINNING." }
    },
    [EnemyType.BOSS_ROOTKIT]: {
        hp: 6000, speed: 0.55, color: 0x8844ff, name: "ROOTKIT", reward: 400, cloak: { every: 360, for: 100 },
        trait: "Vanishes again and again. Blasts and rail shots still hit it.",
        boss: { taunt: "I WAS HERE BEFORE YOU LOGGED IN." }
    },
    [EnemyType.BOSS_FORKBOMB]: {
        hp: 8000, speed: 0.45, color: 0x66dd00, name: "FORK_BOMB", reward: 400,
        splitsInto: { type: EnemyType.BEHEMOTH, count: 4 },
        trait: "Bursts into 4 Behemoths when killed.",
        boss: { taunt: "THERE IS ONLY ONE OF ME. FOR NOW." }
    },
    [EnemyType.BOSS_RANSOMWARE]: {
        hp: 10000, speed: 0.3, color: 0xffbb00, name: "RANSOMWARE", reward: 400, armor: 8,
        trait: "Armored. Locks the nearest tower every few seconds.",
        boss: { taunt: "YOUR TOWERS BELONG TO ME NOW." }
    }
};

/** The order bosses appear in: level 10, 20, 30, 40, then repeating in pairs. */
export const BOSS_ORDER = [EnemyType.BOSS_CRUSHER, EnemyType.BOSS_ROOTKIT, EnemyType.BOSS_FORKBOMB, EnemyType.BOSS_RANSOMWARE];
