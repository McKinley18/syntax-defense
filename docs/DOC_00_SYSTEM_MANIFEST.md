# [00] SYSTEM_MANIFEST: TOTAL_PROJECT_RECOVERY
**VERSION:** 1.9.2 (Bass-Heavy Techno, Digital Glitch Sound)
**UPDATED:** 2026-12-14
**STATUS:** STABLE
**ENGINE:** PIXI.js v8.x + React v19.x

## I. ARCHITECTURAL OVERVIEW
Syntax Defense is a high-fidelity, landscape-optimized tactical simulation built on a React/PIXI hybrid stack. This manifest serves as the absolute "Penny-Perfect" restoration script for the system.

## II. RECENT DEPLOYMENTS
### V1.9.2
- **Music:** deeper saturated kick, rolling sub bassline in every song, reese bass on four heavy tracks, crisper hats; levels rebalanced so nothing clips.
- **Glitch sound:** rebuilt as a run of bit-crushed, stuttering digital fragments (intro and menu).

### V1.9.1
- **Enemies:** every type has a distinct speed and health that never change. One new type every three levels, leading every wave for its first three. Difficulty grows only through units and waves. See DOC_04.
- **Music:** lower and warmer: melody, arps and stabs moved down, bit-crusher removed, 9 kHz master low-pass, phone-audible kick punch.
- **Intro:** mechanical keyboard typing, Enter presses, backspaces, disk seeks, fan hum and a self-test beep. See DOC_01.
- **Turret panel:** turret-coloured frame with a notch pointing at the turret, stat tiles, tier as x/3, shows how many credits an upgrade still needs, Escape closes.
- **Menu:** removed the `ARCHITECT @ SYNTAX_CORE` text from the top-left corner. The title now behaves like ageing neon: steady with a faint shimmer, and every 12 to 30 seconds a blink, a stutter, or a drop-out that re-strikes and warms up; its glow blooms with brightness. Every 45 to 110 seconds a glitch flashes it red for two or three frames, corrupts one or two letters into look-alikes (S→5, N→И, E→Ξ), splits the colours, shakes it sideways and tints the room red. A faint CRT roll bar drifts down the screen (off with reduced motion).
- **Archive unlocks in order:** threats are listed in the order they first appear (Glider, Strider, Fractal, Kernel Crusher, Worm, Behemoth, Phantom, then bosses) and decrypt on first encounter. Turret files stay encrypted until the player first reaches their level, tracked as the highest level reached (`syndef_progress_v1`).

### V1.9.0
- **Installable app:** Web app manifest with PNG icons (`public/icon-*.png`, `apple-touch-icon.png`), iPhone home-screen tags in `index.html`, and an offline service worker (`public/sw.js`: pages network first, `/assets/` cache first). The menu's INSTALL APP button opens the browser's install dialog, or shows Share > Add to Home Screen steps on iPhone. It hides once installed. Code: `core/Install.ts`, `components/InstallButton.tsx`.
- **Turret panel:** Tapping a turret opens `components/TowerPanel.tsx` beside it: tier, damage now and after upgrade, range, kills, effect, target mode, UPGRADE and RECYCLE. The HUD's centre always shows the weapon deck.
- **Upbeat soundtrack:** Five new level tracks and a new menu track in major keys, 124 to 140 BPM, with offbeat chord stabs and brighter arpeggios. Same techno engine. The boss track stays dark, now 150 BPM.
- **Grid:** The whole screen's grid is lit the same as the map; a brighter frame marks the playable edge. Lines never draw thinner than about one screen pixel.
- **Polish:** Pause when the app is hidden mid-wave, crash screen with REBOOT instead of a blank page, no text selection, callouts or pull-to-refresh on phones, React in its own cached file, `STUDIO_SPLASH` state removed.

### V1.8.1
- **iPhone fit:** The game uses the visible screen height (`--app-h`, set from `visualViewport`) instead of `100vh`, which on iPhone Safari includes the area behind the toolbars and pushed the HUD off the bottom. It also keeps clear of the notch and home bar. HUD widths are relative to the bar itself (`cqw`).
- **Branding:** The game is a NextGen Safety LLC product (`core/Brand.ts`). The Monolith studio splash is gone.
- **Intro:** Restored to about 30 s, ending with the kernel failure, then straight into the menu. Tap still skips it.
- **Menu:** The background is darker and lit by the title, a failing neon tube: the grid and a cyan glow brighten and dim with its flicker.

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
2. **Main Menu:** The boot ends straight in the menu (the studio splash was removed in 1.8.1). Publisher: NextGen Safety LLC, set in `core/Brand.ts`.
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
