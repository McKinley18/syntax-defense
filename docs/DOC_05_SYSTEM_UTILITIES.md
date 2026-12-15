# [05] SYSTEM_UTILITIES: OPERATOR_INTERFACE

## I. SEAMLESS_SKIP_PROTOCOL
- **Logic:** System checks `skipCinematics` in `localStorage:syndef_prefs`.
- **Behavior:**
  - **First Run:** CRT ignition -> Terminal Boot -> Studio Splash, about 14 s; tap to skip.
  - **Subsequent:** Straight to `AppState.MAIN_MENU` after the link button.
- **Interaction Gate:** Shown to everyone, because browsers only allow audio after a click.

## II. INTEGRATED_AUDIO_SYNC
- **Context Management:** `AudioContext` is resumed on the very first operator interaction within the Main Menu.
- **Mechanical Typing:** Filtered noise click plus a low thock for user prompts (see DOC_01).
- **Technical Chatter:** High-pitched sine blips for computer responses.
- **Fatigue Mitigation:** Global 2500Hz low-pass filter + 0.1s decay on all technical SFX.

## III. PERSISTENCE & DIAGNOSTICS
- **Automatic Save:** Written once at the start of each level to `syndef_save_v2`: seed, mode, level, credits, integrity and totals. Resuming restarts that level on the same map.
- **Validation:** Damaged or out-of-range save data is ignored. Saves from before V1.6.0 are not compatible.
- **Preferences:** Volumes, intro skip and tutorial status are stored in `syndef_prefs`.
- **Pause Settings:** Opening settings from the pause menu keeps the current level running.
- **Map Tool:** F9 opens the map sandbox, in development builds only.
- **Operator Overrides:** Manual toggles in System Diagnostics for Intro and Tutorial bypass.

## IV. MUSIC
- **Songs:** Written as note patterns in `systems/Songs.ts`: five level tracks, a menu theme and a boss theme. There are no audio files.
- **Sound:** Dark techno, all synthesised: four-on-the-floor sine kick that pumps (ducks) the synths, claps, closed and open hats, resonant acid bass with an 8-bar filter sweep, filtered saw plucks through an echo, and a bit-crushed lead of two detuned saws. Some songs add a low drone. Tempos 100 (menu) to 145 (boss).
- **Reacts to the game:** thin while building, full in battle, its own theme from the moment a boss arrives, muffled while paused, a heartbeat at 30% integrity or less, and silence on the crash screen.
- **Rotation:** A level track changes after four passes. Tracks can be turned off or previewed in System Diagnostics.
