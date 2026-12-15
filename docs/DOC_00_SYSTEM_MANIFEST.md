# [00] SYSTEM_MANIFEST: TOTAL_PROJECT_RECOVERY
**VERSION:** 1.8.0 (Square Grid, Squads, Techno Soundtrack, Short Intro)
**UPDATED:** 2026-12-14
**STATUS:** STABLE
**ENGINE:** PIXI.js v8.x + React v19.x

## I. ARCHITECTURAL OVERVIEW
Syntax Defense is a high-fidelity, landscape-optimized tactical simulation built on a React/PIXI hybrid stack. This manifest serves as the absolute "Penny-Perfect" restoration script for the system.

## II. RECENT DEPLOYMENTS
### V1.8.0
- **Square grid:** The map keeps square tiles on every screen shape and is scaled evenly to fit. The spare space shows more of the grid, dimmer and not playable. See DOC_03.
- **Techno soundtrack:** The same melodies, now played as dark techno. See DOC_05.
- **Rank and file:** Enemies march in squads of one type, two abreast in tight ranks, with gaps between squads. Late-game credit grants trimmed to keep the challenge. See DOC_04.
- **Intro:** About 14 s instead of about 45 s, with one tap instead of three. Tap anywhere to skip. The new sounds fade in and out, so there are no clicks. See DOC_01.

### V1.7.0
- **Bosses:** Four different bosses at levels 10, 20, 30 and 40, then in pairs.
- **Enemy traits and weapon roles:** Armor, healing, splitting and fading, each with weapons that counter it. See DOC_04.
- **Pixel art:** Viruses are two-frame, low-resolution drawings in `utils/VirusArt.ts`, shared by the game and the menus.
- **Haunting:** `HauntLayer` shows typed messages, boss arrivals and the boss health bar. The grid turns red as integrity falls. `GameOver` is a crash screen with a restart button.
- **Music:** New soundtrack that follows the game. See DOC_05.
- **Fix:** The menu background no longer runs its own Pixi application. Closing it could stop the next game from drawing.

### V1.6.0
- **Level Generator:** `core/Level.ts` builds each level's random map, random enemy waves and credits from one seed.
- **Constant Health:** Enemy health and speed never change. Later levels add waves and units instead.
- **Economy:** Credits were fitted with simulated players. See DOC_04.
- **Smoothness:** Pooled units and projectiles, shared textures, fixed simulation steps, capped canvas resolution.
- **Saving:** One automatic save at the start of each level. Settings are now remembered.

### V1.5.0
- **High-Contrast Path:** MapManager now renders solid black pathways that physically mask the underlying tactical grid.
- **Seamless Auto-Skip:** Returning users bypass the intro and go straight to the Main Menu. First-time players can tap to skip it.
- **Neural Typing Audio:** Multi-layered mechanical typing SFX (Noise-Snap + Low-End Thud).
- **Kinetic CRT Split:** Multi-stage fission reveal for the hardware ignition sequence.

## III. COMPONENT HIERARCHY
1. **BootSequence:** Unified Terminal Stream (Act 1-3).
2. **StudioSplash:** Brand transformation + Journey persistence.
3. **MainMenu:** 2D Compact Hub with Integrated Audio Resumption.
4. **GameCanvas:** Core Tactical Theater.
   - **MapManager:** High-Contrast 40x14 Grid.
   - **TowerManager:** Click-to-place deployment, upgrades, selling and projectiles.
   - **WaveManager:** Runs the waves of the current level.
5. **SystemArchive:** Viral intelligence database.
6. **SystemDiagnostics:** Operator sovereignty control.

## IV. FOUNDATIONAL CONSTANTS
- **TILE_SIZE:** 40px (Physical) / 1.0rem (Logical).
- **GRID_DIMENSIONS:** 40 Columns (X) x 14 Rows (Y), plus 4 rows for the HUD.
- **SCALING_LAW:** Root font size is 16px times the average of width/1600 and height/720.
- **HUD_GEOMETRY:** Bottom 160 of 720 logical px, with a 1-tile buffer on each side.
