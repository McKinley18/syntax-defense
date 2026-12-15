# [03] TACTICAL_ENVIRONMENT: MASTER_LAYOUT_BLUEPRINT

## I. PHYSICAL TOPOGRAPHY (V1.7.0)
- **Grid Resolution:** 40 Columns x 14 Rows.
- **Node Matrix:** 560 logical nodes.
- **Scaling Law:** Square tiles on every screen. The 40 x 14 map (1600 x 560 stage units) is scaled the same on X and Y to fit the space above the HUD bar (bottom 22% of the screen) and centred. Spare space is filled with the same lit grid (towers cannot go there; a brighter frame marks the map edge), so any screen shape shows whole squares.
- **Logical Dimension:** 1600px x 560px (Simulation) within a 720px Engine Frame.

## II. ZONAL DEFINITIONS
- **ROW 0:** Top Forbidden Buffer. No Pathing. No Placement.
- **ROWS 1-12:** Playable Tactical Zone. Authorized for Pathing and Deployment.
- **ROW 13:** Bottom Forbidden Buffer. Primary HUD interface. No Pathing. No Placement.
- **HUD ZONE:** Rows 14-17 (Engine Space). Hard-affixed UI layer.

## III. PATH ARCHITECTURE (AUTHORITY VOID)
- **Width:** Exactly 2 grid boxes wide (80px logical).
- **Flow:** Continuous left-to-right (Col 0 to Col 40).
- **Parallel Separation:** Minimum 1-grid square empty buffer between parallel segments.
- **Visuals:** Solid black mask erasing internal grid lines with sharp cyan side-borders.

- **Randomization:** A new path is generated for every level from the game seed and level number.
- **Rebuild Rule:** All towers are cleared when a new level is laid out.

## IV. UNIT TRAVERSAL
- **Formation:** Pairs of the same type. Each unit then moves at its own type's speed. Bosses travel alone.
- **Alignment:** Perpendicular offsets (+/- 20px), mitred at corners so units turn without jumping.
- **Scale:** Reduced 14px virus profile for spacious combat feel.
