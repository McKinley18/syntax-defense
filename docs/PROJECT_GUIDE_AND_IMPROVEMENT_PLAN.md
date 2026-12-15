# Syntax Defense: Project Guide and Improvement Plan

Written 2026-12-14, updated the same day for V1.6.0, V1.7.0 and V1.8.0.

How findings are labelled:

- **[Run]**: reproduced by running the game, its modules, the type-checker or the build in a separate scratch copy.
- **[Code]**: read directly in the source, not executed.
- **[Design]**: a recommendation, not a defect.

---

## 1. Status after the 2026-12-14 update

The working files were an older, broken copy. They were backed up to `backups/pre_restore_2026-12-14/`, the April 19 version (`c17fa4f`) was restored in the same folder, and the work below was done on top of it. Nothing has been committed.

| Area | Status |
|---|---|
| Bugs B1-B15 (section 4) | Fixed |
| Performance P1-P5, P8, P9 (section 5) | Fixed |
| P6, P7 | Improved. The HUD still polls ten times a second, but only re-renders when a value changes |
| P10 (loading the game separately from the menu) | Not done |
| Balance (section 6, items 1, 2 and 4) | Done. See `DOC_04_GAMEPLAY_LOGIC.md` |
| Crash when selling a tower from the bottom bar | Found and fixed. The duplicate upgrade pop-up was removed |
| Section 6 item 3 (enemy and boss abilities, weapon roles) | Done in V1.7.0 |
| Section 7 combat feedback (kill effects and sounds) | Done in V1.7.0 |
| Drawing failure after returning to the menu and starting again | Found and fixed in V1.7.0. The menu background had its own Pixi application |
| Section 6 items 5, 6 and 7, the rest of section 7, all of section 8 except the documents | Not started |

**Sections 2 to 8 describe the April 19 version, before this update.** They are kept as the record of what was found. Current rules, stats and numbers are in `DOC_04_GAMEPLAY_LOGIC.md`.

Measured after the update, with 25 towers at level 30: game logic averages 0.004 ms per frame, out of the 16.7 ms available at 60 frames per second. Drawing speed on a real phone has not been measured.

---

## 2. What the game is

A landscape, browser-based tower defense with a cyberpunk terminal theme. The player protects a Kernel (20 integrity) from waves of "viruses" that travel along a randomly generated path from left to right.

| Area | Technology |
|---|---|
| Rendering | PixiJS 8 |
| Menus and HUD | React 19 |
| Language and build | TypeScript 5.9 (strict), Vite 8 |
| Audio | Web Audio API, fully synthesised, no audio files |
| Art | Generated in code, no image files |
| Saving | Browser `localStorage`; no server |

Production build: 560 kB main script, 161 kB gzipped. [Run]

### Running it

```
npm install
npm run dev       # http://localhost:5173
npm run build     # type-check, then build to dist/
npm run preview
```

There are no tests, linter or CI.

### Game flow

```
ORIENTATION_LOCK -> TERMINAL_BOOT -> STUDIO_SPLASH -> MAIN_MENU
MAIN_MENU -> GAME_PREP -> GAME_WAVE -> WAVE_COMPLETED -> WAVE_PREP -> GAME_WAVE ...
                              \-> GAME_OVER -> MAIN_MENU
MAIN_MENU -> ARCHIVE | DIAGNOSTICS
```

### Core loop

1. Start with 600 credits (Hardcore: 450) and a 10-second prep clock.
2. Click a tower card, then click a free tile. Right-click or Esc cancels.
3. Enemies march in squads of 3 to 6 ranks, two abreast. Each one that reaches the Kernel costs 1 integrity.
4. After a wave: kill rewards, a completion grant, and 5% interest if no damage was taken.
5. **All towers are removed, a new path is generated, and the player rebuilds.** This is the game's most distinctive rule.

Hardcore has a 25% larger enemy budget, lower bonuses, 1% interest and no prep phase between waves.

---

## 3. Code map

| File | Responsibility |
|---|---|
| `src/App.tsx` | Chooses the screen for the current state; UI scaling; orientation barrier |
| `src/core/StateManager.ts` | Singleton: game state, credits, integrity, save/load, event subscriptions |
| `src/core/Engine.ts` | Singleton: Pixi application, canvas attachment, scaling |
| `src/components/GameCanvas.tsx` | Builds the game systems and runs the main loop |
| `src/systems/WaveManager.ts` | Wave composition, spawning, movement, rewards, wave end |
| `src/systems/TowerManager.ts` | Placement, selection, upgrades, selling, projectiles |
| `src/systems/PathManager.ts` | Random path and position-along-path calculation |
| `src/systems/MapManager.ts` | Draws grid and path |
| `src/systems/NeuralBrain.ts` | Tracks which tiles are buildable |
| `src/systems/InputManager.ts` | Canvas and keyboard input |
| `src/systems/AudioManager.ts`, `MusicManager.ts` | Sound effects; five generated music tracks |
| `src/entities/` | `Tower`, `Enemy`, `Projectile`, `Kernel` |
| `src/VisualRegistry.ts` | Enemy stats |
| `src/utils/TextureGenerator.ts` | Generates tower and enemy textures |
| `src/components/` | HUD, menus, tutorial, archive, pause, upgrade panel |
| `src/intro/` | Boot terminal and studio splash |

**Frame order:** `WaveManager.update` -> `TowerManager.update` -> `Kernel.update`.
**Draw order, back to front:** map, enemies, Kernel, projectiles, towers.

**Unused code:** `GameStateManager.ts` (252 lines, an older duplicate state manager), `ParticleManager.ts`, `HitMarker.ts`, `TacticalLogo.tsx`, `gameConfig.ts`. `NeuralBrain.initializeSession()` is never called, so session themes do nothing.

### Towers

| Tower | Cost | Damage | Range (tiles) | Cooldown (frames) | Unlock wave | DPS per target | DPS per 100c |
|---|---|---|---|---|---|---|---|
| Pulse Node | 150 | 14 | 3.5 | 35 | 0 | 24.0 | 16.0 |
| Rocket Battery | 350 | 45 | 4.8 | 110 | 2 | 24.5 (up to 6 targets) | 7.0 (up to 42) |
| Stasis Field | 400 | 0 | 3.5 | 85 | 5 | 0 (3 s freeze) | 0 |
| Prism Beam | 700 | 60 | 5.2 | 20 | 10 | 180.0 | 25.7 |
| Rail Cannon | 1300 | 220 | 9.5 | 160 | 15 | 82.5 | 6.3 |
| Void Projector | 2800 | 650 | 4.5 | 130 | 20 | 300.0 | 10.7 |

Tiers multiply damage by 1x, 2x and 4x. Each upgrade costs 60% of the base price. Selling returns 75% of the total invested.

### Enemies

| Enemy | HP | Configured speed | Reward | First eligible wave |
|---|---|---|---|---|
| Glider | 24 | 1.8 | 12 | 1 |
| Strider | 55 | 1.3 | 25 | 2 |
| Behemoth | 280 | 0.6 | 80 | 5 |
| Fractal | 90 | 1.5 | 40 | 8 |
| Phantom | 45 | 2.4 | 60 | 12 |
| Worm | 140 | 1.0 | 50 | 12 |
| Boss (Kernel Crusher) | 3500 | 0.4 | 1500 | Every 10th |

---

## 4. Bugs in the last commit

### High priority

| # | Problem | Evidence | Fix |
|---|---|---|---|
| B1 | **2X speed moves enemies at 4X.** Towers only run at 2X, so fast-forward makes the game much harder. | [Run] 100 frames: 150 px at 1X, 600 px at 2X. Applied in `GameCanvas.tsx:135` and again in `WaveManager.ts:138,169`. | Apply the multiplier once, in `GameCanvas` |
| B2 | **Every enemy moves at the same speed.** Phantom, Behemoth and Boss are identical. | [Run] All 7 types moved 150 px. `WaveManager.ts:169` uses a fixed 1.5. | Use the configured speed, then rebalance |
| B3 | **The player survives a fatal final hit.** If the last enemies of a wave take integrity to 0, the wave counts as won. | [Run] Integrity 0, state `WAVE_COMPLETED`, wave advanced. | Stop the update once the state is `GAME_OVER` |
| B4 | **Difficulty collapses at wave 12.** Waves 12-19 and 21-29 are 50 Phantoms each. Worm never appears in waves 1-30. | [Run] Total enemy HP falls from 28,927 (wave 11) to 6,300 (wave 12). The generator always takes the first affordable type. | Weighted random selection with per-type limits |
| B5 | **Pausing mid-wave stacks the remaining enemies.** Spawn timing uses the real clock, which keeps running. | [Run] After a 20 s pause, 8 waiting rows all spawned in one frame at the same spot. | Use a game clock that advances with the loop |
| B6 | **The tutorial never appears.** It needs wave 0, but new games start at wave 1. | [Run] Not shown to a brand-new player. | Trigger on "not seen" and wave 1; rewrite its steps to match current controls |
| B7 | **Resuming a save can put towers on the path.** The path is random and not saved, and loaded tiles are not marked occupied. | [Run] For towers beside the path, 34% landed on the new path (300 trials). | Save a path seed; mark loaded tiles occupied |

### Medium priority

| # | Problem | Evidence | Fix |
|---|---|---|---|
| B8 | **Pressing `D` during a game ends the session view** and opens a developer map tool. | [Run] State became `MAP_DEBUG`. `App.tsx:41`. | Development builds only |
| B9 | **Settings are not remembered.** UI scale and skip-intro reset on reload, so the intro replays every visit. | [Run] Nothing writes the `syndef_prefs` key that startup reads. Volume is also not saved [Code]. | One saved preferences object |
| B10 | **Opening settings from pause abandons the run in progress.** Exit goes to the main menu without saving. | [Code] `PauseMenu.tsx`, `SystemDiagnostics.tsx`. | Open settings as an overlay, or save first |
| B11 | **Frozen enemies teleport.** Unless both units in a pair are frozen, the pair keeps moving and the frozen unit jumps to catch up. | [Run] Jump of 164 px; a normal step is 1.5 px. | Track distance per enemy |
| B12 | **Sold tiles stay blocked** until the next wave. | [Run] Rebuild on the same tile refused. | Free the tile in `removeTower` |
| B13 | **A save with 0 credits loads with 600.** | [Run] `data.credits \|\| 600`. | Use `??` |
| B14 | **Corrupt save data would crash loading.** `JSON.parse` is unguarded. | [Code] | Validate, version and fall back |
| B15 | **Save and resume can be exploited.** Mid-wave saves keep earned credits and restart the wave. Saves made at wave end also keep towers that continuous play removes. | [Code] | Save only at a wave boundary, in one defined state |

---

## 5. Performance

Frame rate was not measured: the test browser used software rendering, so its numbers would not represent a real device. Profile on a mid-range phone before and after this work.

| # | Issue | Evidence | Fix |
|---|---|---|---|
| P1 | Projectiles are removed but never destroyed or reused. Each shot creates a container and a graphics object. | [Run] 18 fired, 17 removed, 0 destroyed | Object pool with shared textures |
| P2 | Dead enemies are also removed without being destroyed. | [Code] | Pool or destroy |
| P3 | Input listeners accumulate with every game started. | [Run] 1, 2, 3, 4, 5 over five sessions | Call a working `InputManager.destroy()` on exit |
| P4 | All textures are regenerated per game and the old ones are not freed. | [Code] | Generate once |
| P5 | Canvas resolution follows the device pixel ratio without a limit. A 3x phone draws 9 times the pixels of 1x. | [Code] | Cap at 2, with a quality setting |
| P6 | The HUD polls every 100 ms and sets about ten state values, on top of the event system. | [Code] | Use events; poll only wave progress |
| P7 | The `enemies` getter builds a new array on each access, and towers compute square roots for range scoring. | [Code] | Maintain one list; compare squared distances |
| P8 | Health bars redraw their geometry on every hit. | [Code] | Scale a fixed bar sprite |
| P9 | Music creates new noise buffers for every percussion hit. | [Code] | Generate once and reuse |
| P10 | Game code and Pixi load before the menu. | [Run] Build warns about the 560 kB chunk | Lazy-load `GameCanvas`, Archive and Diagnostics |

P1 and P3 matter most, because they get worse the longer someone plays.

---

## 6. Gameplay and balance [Design]

1. **Rebalance after B1, B2 and B4.** Current numbers were tuned around those bugs.
2. **Fix tower value.** Prism Beam gives four times the DPS per credit of Rail Cannon, which unlocks later and costs more. Make Rail pierce a line, give Void area damage or a pull, and make Prism ramp up on one target.
3. **Give enemies distinct behaviour.** Examples: Phantom briefly untargetable, Behemoth armoured, Worm splits on death, Fractal spawns Gliders, Boss disables nearby towers.
4. **Smooth the boss curve.** Boss waves jump to about 220,000 HP at wave 20 and 1.37 million at wave 30, against 28,000 and 178,000 for the waves just before. [Run]
5. **Make the rebuild rule rewarding.** Options: carry one tower forward, refund part of unspent upgrades, or choose one of three perks between waves. Explain the rule in the tutorial, since losing all towers looks like a bug.
6. **Use the session themes.** `NeuralBrain` already defines Overclocked, Shielded and Volatile. Connecting them adds replay variety cheaply.
7. **Add long-term goals.** High scores, a run summary, unlocks and a daily seeded challenge. The game-over screen currently shows only a title and a button.

---

## 7. Feel, interface and accessibility

- **Combat feedback.** Hit numbers, particles and a kill sound already exist but are not connected (`HitMarker`, `ParticleManager`, `playPurge`). This is the best visual improvement for the effort. [Code]
- **Stretched picture (fixed in 1.8.0: uniform scale, grid fills the spare space).** Width and height scale separately, so tiles are not square. At 1366 x 768 a tile is 34 x 43 px and range circles become ovals. Use uniform scaling with a decorative border. [Run: screenshot]
- **Keyboard shortcuts.** 1-6 to pick towers, Space to start or pause, U to upgrade, S to sell.
- **Placement feedback.** The preview looks the same on valid and invalid tiles. Tint it green or red. [Code]
- **Duplicate controls.** Selecting a tower shows upgrade and sell in both the HUD and a pop-up that covers the map. Keep one. [Code]
- **Readability.** Some labels are 0.5rem in dark grey on near-black. Raise size and contrast.
- **Reduced motion.** Add an option to disable flicker, shake and glitch effects. The 0.05 s flicker may be a photosensitivity risk and should be reviewed.
- **Mobile.** Test touch placement, where there is no hover preview. The app icon is SVG only, so add PNG icons.

---

## 8. Repository and engineering health

| # | Issue | Evidence | Fix |
|---|---|---|---|
| R1 | `node_modules` is committed: 4,364 files, 168 MB. There is no `.gitignore`. | [Run] | Add `.gitignore`; untrack `node_modules`, `dist`, `.DS_Store`, `*.tsbuildinfo` |
| R2 | The project sits in an iCloud-synced Desktop. `git status` did not finish in over 2 minutes during this review, and `.git` contains a stray `index 2` file. | [Run] iCloud as the cause is likely, not proven | Move it to a non-synced folder such as `~/Developer` |
| R3 | No automated tests. | [Run] | Add Vitest for waves, path, economy and saving. B1-B5, B7 and B11-B13 can all be caught this way |
| R4 | No CI, so a broken build can go unnoticed. | [Code] | Type-check, test and build on every push |
| R5 | Documents contradict each other and the code. Grid is 14 or 18 rows; version is 1.0.0, 1.1.0, 1.5.0, v48 or v99. | [Code] | One version number; stats generated from or linked to code |
| R6 | Game rules depend on singletons, the clock and `Math.random()`. | [Code] | Separate simulation from rendering; fixed time step; seeded random numbers |
| R7 | `backups/` duplicates source that git already stores. | [Code] | Remove it after confirming nothing unique is in it |

R6 is the most valuable structural change. It makes B1, B5 and B7 hard to reintroduce and enables replays and daily challenges.

---

## 9. Recommended order

| Phase | Work | Size |
|---|---|---|
| **0. Recover (done)** | Back up the disk version, restore `c17fa4f`, confirm it builds and runs | Small |
| **1. Clean the repository** | R1, R2, then R4 | Small |
| **2. Fix the rules (done, without automated tests)** | B1-B7 with tests, then B8-B15 | Medium |
| **3. Rebalance (done)** | Section 6, items 1, 2 and 4 | Medium |
| **4. Performance (mostly done)** | P1, P3, P4 and P5 first; profile; then the rest | Medium |
| **5. Feel and access** | Combat feedback, uniform scaling, shortcuts, tutorial | Medium |
| **6. Depth (enemy abilities done)** | Themes, perks, scores, daily seed | Large |

Next: phase 1, then profile on a real phone.
