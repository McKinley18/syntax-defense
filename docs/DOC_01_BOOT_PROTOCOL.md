# [01] BOOT_PROTOCOL: UNIFIED_TERMINAL_STREAM

First run only, about 30 seconds from the start button to the menu: CRT ignition about 1.3 s, then the terminal, then a glitch straight into the menu (no studio splash). Tapping anywhere skips straight to the main menu. Either way, `skipCinematics` is saved so the intro does not replay. Turn it back on in System Diagnostics.

## I. ANALOG CRT_IGNITION
- **Optics:** Chromatic aberration fringes (Cyan/Red) + High-frequency stabilization flicker.
- **Behavior:** Physical "unfolding" from center-dot to full-frame interface.
- **Sound:** `playCrtOn`: tube thump, a burst of static and a faint high whine.

## II. NEURAL_TERMINAL ENGINE
- **Logic:** Rolling buffer with a 6-row sliding window.
- **Fluidity:** 1-in-1-out line displacement (Sequential chaining).
- **Start:** The script runs as soon as the screen opens. The `[ ESTABLISH SYSTEM LINK ]` tap already unlocked audio, so there is no second button.
- **Orientation:** Portrait is covered by the app-wide rotate screen, so the terminal has no orientation loop.

## III. TACTICAL_BREACH
- **Script:** Publisher line (`core/Brand.ts`), core start, BIOS checks, `auth` with biometric scan, welcome, `mount` with progress bar, `scan`, malicious data, containment prompt answered `Y`, `[FAILED]`, errors, manual defense required. A 9-row window.
- **Red_Mode:** Overload activates global red-shift (all visible rows flip to `#ff3300`), with a glitch and an alarm.
- **Exit:** 1.2 s after the last line the screen glitches and drops into the main menu. No button.

## IV. AUDIO_SIGNATURES
Every intro sound fades in and out over a few milliseconds, so none of them click or pop.
- **playTypeClick:** Mechanical key: filtered noise click plus a soft low thock, varied each press (user commands).
- **playTerminalCommand:** Enter key: a heavier click and thock.
- **playDataChatter:** Quiet chip blips for computer output, limited to about 20 a second.
- **playGlitch / playErrorAlarm:** Crackle over a low buzz; a two-note alarm on `[FAILED]`.


## SOUND
- Under the whole boot: a low fan rush and mains hum, with one self-test beep at the start.
- The operator's lines: a mechanical key per character (click, thock, release), a deeper space bar, a backspace after typos, and a heavy Enter at the end of each command.
- The machine's lines: the same keys, quieter and faster, as the terminal echoes output; the hard drive seeks under BIOS and loading lines.
- Glitches: a third to most of a second of broken digital fragments over a low thump: bit-crushed noise at random grain, square blips at random pitches, a stuck fragment repeating like a skipping buffer, and pitch dives. Same sound on the menu title glitch.
- Code: `AudioManager.playGlitch`, `playKeystroke`, `playTerminalCommand`, `playDiskSeek`, `playPostBeep`, `startBootAmbience`/`stopBootAmbience`.
