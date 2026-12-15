# 🌌 SYNTAX DEFENSE: Authoritative Technical Blueprint (v48.1)

> Updated 2026-12-14. Game rules and balance are in `docs/DOC_04_GAMEPLAY_LOGIC.md`.

This document is the definitive master record of the "Syntax Defense" tactical simulation. It contains the hard-locked architectural laws, behavioral scripts, and visual mandates required to reconstruct the simulation with 100% fidelity.

---

## 🏗️ 1. ARCHITECTURAL TOPOLOGY
- **Grid Resolution:** 40 Columns x 14 Rows logical; 40px native tile size.
- **Playable Zone:** Logical Rows 1-12 (User Rows 2-13). 
- **Forbidden Buffers:** Row 0 and Row 13 are strictly prohibited for tactical deployment or pathing.
- **Scaling Law:** Root font size is 16px times the average of width/1600 and height/720. The map is never stretched: Square tiles on every screen. The 40 x 14 map (1600 x 560 stage units) is scaled the same on X and Y to fit the space above the HUD bar (bottom 22% of the screen) and centred. Spare space is filled with the same lit grid (towers cannot go there; a brighter frame marks the map edge), so any screen shape shows whole squares.
- **HUD Geometry:** 4 tiles high (160px); anchored below Row 0. Symmetrical 1-tile outer gutters.

---

## 🛤️ 2. TRAVERSAL & PATHING ENGINE (PathManager v47.0)
- **Path Protocol:** Exactly 2 boxes wide (80px); 100% orthogonal (Zero Diagonals).
- **Random Maps:** `core/Level.ts` generates a new path for every level from a seed. `PathManager` turns it into a continuous line.
- **Abreast formation:** Units travel 20px either side of the centre line. Offsets are mitred at corners.
- **Turn Enforcement:** Connections are strictly tile-to-tile, forcing sharp 90-degree shifts.

---

## 👾 3. UNIT BEHAVIOR & VISUALS (Enemy v48.0)
- **Traversal Logic:** Each unit tracks its own distance along the path and moves at its own type's constant speed. Health never changes between levels.
- **Formation Law:** Rank and file. Each wave is a series of squads: 3 to 6 ranks of one type, two abreast, ranks 0.7 tile apart, with a gap between squads. Each level has several waves, 4 seconds apart. Gaps shrink at higher levels.
- **Intel Sync:** 1:1 Manifestation. If Intel reports 16 enemies, exactly 8 ranks of two abreast are enqueued and rendered.
- **Visual Profile:** Two-frame pixel art from `utils/VirusArt.ts`, about 26px wide. Bosses are 72px. Always drawn upright.
- **Traits and Bosses:** Each type has its own trait, and every 10th level has a boss. See DOC_04, section IV.
- **Visibility:** Scale-locked to prevent pulsing animations from overwriting tactical dimensions.

---

## ⚔️ 4. COMBAT & DEPLOYMENT (TowerManager v48.0)
- **Interaction Law:** **Select-and-Commit Build Protocol**. Tap a turret icon in the HUD to arm, tap a grid node to manifest. 
- **Mapping Precision:** Utilizes PIXI's native `stage.toLocal(e.global)` mapping. 100% accuracy regardless of viewport scaling or centering.
- **Ballistics Engine:** Projectiles are tracked every frame. Prism Beam and Rail Cannon hit instantly along a line.
- **Lethality:** Projectiles use high-intensity graphics on Layer 3. Impact detection at `dist < 10px` with 100% weapon-to-target resolution.

---

## 🎭 5. ATMOSPHERIC PROTOCOL (MainMenu v48.0)
- **3D Title:** Tilted 35deg back with `perspective(1000px)`, `rotateX(35deg)`, and `translateZ(50px)`.
- **Hardware Heartbeat:** Stochastic technical flickers (6s-18s intervals) synchronized across the Title, Background Grid, and Global Illumination.
- **Background Grid:** Drawn in CSS. Only `Engine` may create a Pixi application.
- **Anomalies:** Rare red symbol-rotation glitches (8% chance per 9s).
- **Navigation:** Conditional initialization. Instant restoration from system tabs; cinematic entry only from Studio Splash.

---

## 🛠️ RECONSTRUCTION COMMANDS
1. **Initialize Root:** `npm install pixi.js react react-dom`
2. **Setup Engine:** Verify `Engine.ts` fits the 1600x560 map with one uniform scale (square tiles).
3. **Mount Hierarchy:** 
   - Layer 0: MapManager (Grid/Path)
   - Layer 1: WaveManager (Enemies)
   - Layer 2: Kernel (Objective)
   - Layer 3: Ballistics (Projectiles)
   - Layer 4: TowerManager (Turret Entities/Ghost)
   - Layer 5: Effects (Beams and debris)
4. **Deploy Authority:** Run `npm run dev` in this folder.

**藍図 (BLUEPRINT) STATUS: [AUTHORITATIVE / LOCKED]**
