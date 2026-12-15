# [05] SYSTEM_UTILITIES: OPERATOR_INTERFACE

## I. SEAMLESS_SKIP_PROTOCOL
- **Logic:** System checks `skipCinematics` in `localStorage:syndef_prefs`.
- **Behavior:**
  - **First Run:** CRT ignition -> Terminal Boot -> Main Menu, about 30 s; tap to skip.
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
- **Sound:** Upbeat, bass-heavy techno, all synthesised: a deep saturated four-on-the-floor kick (170 to 42 Hz) that pumps the synths and bass, a rolling sub bassline on the three sixteenths between kicks, claps, hats, offbeat chord stabs, resonant acid bass with an 8-bar filter sweep, mid-range saw arpeggios through an echo, and a warm lead of two detuned saws an octave below the written notes. Heavy tracks (NEON_BREACH, VOID_SIGNAL, GRID_RUNNER, boss) push the sub harder and add a detuned reese bass under every bar. A soft saturator on the low end lets phone speakers carry the bass; a 9 kHz master low-pass takes off any fizz. Level songs are in major keys, 124 to 140 BPM; the menu is 112 BPM; the boss song stays dark at 150 BPM.
- **Reacts to the game:** thin while building, full in battle, its own theme from the moment a boss arrives, muffled while paused, a heartbeat at 30% integrity or less, and silence on the crash screen.
- **Rotation:** A level track changes after four passes. Tracks can be turned off or previewed in System Diagnostics.


## INSTALLING AS AN APP
- **iPhone / iPad:** open the site in Safari, tap Share, then Add to Home Screen. It opens full screen.
- **Android / Chrome / Edge:** tap INSTALL APP on the main menu, or use the browser menu's Install app.
- Once installed it loads from the device and works offline. Updates arrive the next time it opens with a connection.
- App Store and Google Play listings would need a native wrapper (for example Capacitor) and developer accounts. Not set up.
