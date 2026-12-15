# [04] GAMEPLAY_LOGIC: CORE_ENGINE

Rules live in `src/core/Level.ts`, enemy stats in `src/VisualRegistry.ts`, tower stats in `src/entities/Tower.ts`. If this page and the code disagree, the code is right.

## I. CORE RULES
1. Every level has a **new random map** and a **random mix of enemies**.
2. Difficulty rises through **more waves and more units**. Enemy health and speed **never change**.
3. The credits granted for a level are meant to be **enough to win it, with some challenge**.

## II. LEVEL STRUCTURE
| Level | Waves | Units | Starting credits | Kill credits |
|---|---|---|---|---|
| 1 | 2 | 16 | 450 | 180 |
| 2 | 2 | 20 | 620 | 246 |
| 3 | 3 | 30 | 780 | 312 |
| 5 | 4 | 48 | 1120 | 448 |
| 8 | 5 | 80 | 1590 | 635 |
| 10 (boss) | 7 | 117 | 2190 | 874 |
| 15 | 9 | 198 | 2580 | 1032 |
| 20 (boss) | 12 | 317 | 3560 | 1426 |
| 30 (boss) | 17 | 617 | 4430 | 1771 |
| 40 (boss) | 22 | 1017 | 5060 | 2024 |
| 50 (2 bosses) | 27 | 1518 | 5690 | 2277 |

- Waves per level: `2 + floor((level - 1) / 2)`. Ranks per wave: `4 + floor(level / 2)`. A rank is two enemies side by side.
- Waves follow each other automatically after a 4 second gap. There is no limit on the number of levels.
- **Rank and file:** each wave is split into squads, blocks of one enemy type marching two abreast, 28 stage units (0.7 tile) between ranks. Squads have 3 ranks early on, rising to 6 by level 24 (`squadSize`). One type moves at one speed, so a squad keeps its shape all the way to the Kernel. Squad order is random.
- Gaps between squads share out 75% of the time an even stream of the same enemies would take (`SQUAD_PACE`), at least 50 frames. That stream gets denser as levels rise, so gaps shrink.
- Boss waves: the boss or bosses first, then an escort squad of 4 ranks.
- Each wave picks 2 or 3 enemy types from those unlocked. The mix is then adjusted so a lucky draw cannot make a level easier than intended.
- Every 10th level is a boss level. See section IV.
- Standard mode gives 20 seconds to build. Hardcore gives none, with 25% more units and 10% more credits.

## III. ECONOMY
- **Level grant:** paid before each level.
- **Kill credits:** 40% of the grant, shared across all kills by enemy type.
- **Savings:** unspent credits carry over, up to 25% of the next grant.
- **No-damage bonus:** 5% of the next grant.
- **Repair:** `250 + 50 x level` credits for 5 integrity (25%). Integrity carries over between levels.
- **Selling:** returns 75% of everything spent on the tower.

### Balance check (2026-12-14, V1.8.0)
Simulated players ran through the real game code, 150 games each per mode. They react instantly and ignore enemy traits, so treat the results as a guide and adjust after watching real players.

| Simulated player | Median last level, Standard | Median last level, Hardcore |
|---|---|---|
| Single-minded (best damage per credit, few weapon types) | 21 | 22 |
| Mixed (random towers, decent spots) | 30 | 32 |
| Careless (random towers, poor spots) | 9 | 7 |

Squads bunch enemies together, which favors splash weapons. With unchanged credits the mixed player's median rose from 27 to 40, so the grants from level 15 on were trimmed (15: 2580, 20: 3100, 30: 3850, then +55 a level). Mixing weapons beats repeating the best one. Starting fresh on a level, all three won levels 1, 3, 5, 8 and 10 in at least 79 of 80 tries. To make the game easier or harder, edit the `GRANTS` table in `src/core/Level.ts`.

## IV. ENEMIES (CONSTANT)
| Enemy | Health | Speed | Reward weight | First level | Trait |
|---|---|---|---|---|---|
| GLIDER | 24 | 1.8 | 12 | 1 | None |
| STRIDER | 55 | 1.3 | 25 | 1 | None |
| FRACTAL | 90 | 1.5 | 40 | 3 | Splits into 2 Gliders when killed |
| WORM | 140 | 1.0 | 50 | 4 | Heals 24 health per second after 1 s without a hit |
| BEHEMOTH | 280 | 0.6 | 80 | 6 | Armor: each hit loses 8 damage (never more than 75% of the hit) |
| PHANTOM | 45 | 2.4 | 60 | 8 | Cannot be aimed at for 0.75 s of every 2.5 s |

Units released by another unit pay no credits, but still cost integrity if they get through.

### Bosses
Every 10th level adds one more wave: the boss with a small escort. The level's credits are 15% higher. A boss that reaches the Kernel costs 10 integrity instead of 1. Freezes last a third as long on bosses.

| Boss | Level | Health | Speed | Ability |
|---|---|---|---|---|
| KERNEL_CRUSHER | 10 | 3500 | 0.4 | Calls 2 Striders each time it loses a quarter of its health |
| ROOTKIT | 20 | 6000 | 0.45 | Cannot be aimed at for 1.7 s of every 6 s. Blasts and rail shots still hit it |
| FORK_BOMB | 30 | 8000 | 0.4 | Bursts into 4 Behemoths when killed |
| RANSOMWARE | 40 | 10000 | 0.4 | Armor 8. Locks the nearest tower for 4 s, every 5 s |

From level 50, two bosses arrive together: Crusher and Rootkit, then Rootkit and Fork Bomb, and so on.

## V. TOWERS
| Tower | Cost | Damage | Range (tiles) | Cooldown (frames) | Unlock level | Role |
|---|---|---|---|---|---|---|
| PULSE_NODE | 150 | 14 | 3.5 | 35 | 1 | Cheap single target. Weak against armor |
| ROCKET_BATTERY | 350 | 20 | 4.2 | 110 | 2 | 6 rockets. Units beside a target take 35%. Good against swarms |
| STASIS_FIELD | 400 | 0 | 3.5 | 85 | 5 | Freezes a group for 3 s, then 2 s of immunity. Frozen units take 50% more damage |
| PRISM_BEAM | 700 | 60 | 5.2 | 20 | 10 | Beam. Climbs from half to double damage over 3 s on one target |
| RAIL_CANNON | 1000 | 220 | 9.5 | 80 | 15 | Passes through everything in line, ignores armor, hits hidden units |
| VOID_PROJECTOR | 1800 | 500 | 5 | 80 | 20 | 2-tile blast at full damage, hits hidden units |

- Three tiers: damage x1, x2, x4. Each upgrade costs 60% of the base price.
- Targeting modes: closest, furthest along, weakest, strongest.

## VI. SIMULATION
- All timing runs on game frames, so pausing and 2X speed do not change the outcome of a wave.
- Long frames are split into steps of at most 2 frames.
- The game ends as soon as integrity reaches 0.


## ENEMY ROSTER (V1.9.1)
Every type has its own fixed speed and health. They never change; later levels only add units and waves.

| Type | Health | Speed | First level | Notes |
|---|---|---|---|---|
| Phantom | 45 | 2.6 | 17 | Fades out; towers cannot aim at it while faded |
| Glider | 20 | 2.0 | 1 | Fragile swarm |
| Fractal | 90 | 1.5 | 7 | Splits into 2 Gliders |
| Strider | 60 | 1.2 | 4 | Plain walker |
| Worm | 150 | 0.9 | 11 | Heals when left alone |
| Behemoth | 300 | 0.6 | 14 | Armor 8 |
| Rootkit (boss) | 6000 | 0.55 | 20 | |
| Fork Bomb (boss) | 8000 | 0.45 | 30 | |
| Kernel Crusher (boss) | 3500 | 0.4 | 10 | |
| Ransomware (boss) | 10000 | 0.3 | 40 | Armor 8 |

- **Rollout:** one new type every three levels (`ENEMY_UNLOCK` in `core/Level.ts`). For its first three levels the new type fills half of every wave; the rest is drawn from types already met.
- **Growth:** units per wave `ceil((4 + floor(L/2)) × 1.25 in Hardcore)`, waves `2 + floor((L-1)/2)`. The old threat-matching swap was removed, so the mix no longer shifts toward tougher types.
- **Credits:** the grant curve (levels 1/3/5/10 now 400/650/940/1750) is scaled by the drawn mix's threat against an even mix, clamped to 0.85–1.25.
- **Simulated campaigns (80 runs each, Standard):** median last level reached — average player 31, greedy player 22, weak player 12. Single levels 14–24 from a fresh grant: 24–30 of 30 won.
