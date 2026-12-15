# [01] BOOT_PROTOCOL: UNIFIED_TERMINAL_STREAM

First run only, about 14 seconds from the start button to the menu: CRT ignition about 1.3 s, terminal about 10 s, studio splash about 3 s. Tapping anywhere during the boot or the splash skips straight to the main menu. Either way, `skipCinematics` is saved so the intro does not replay. Turn it back on in System Diagnostics.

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
- **Script:** BIOS line, `auth` command, welcome, `scan` command, quick progress bar, malicious data, containment `[FAILED]`, kernel overload.
- **Red_Mode:** Overload activates global red-shift (all visible rows flip to `#ff3300`), with a glitch and an alarm.
- **Exit:** Moves to the studio splash 1.1 s after the last line. No button.

## IV. AUDIO_SIGNATURES
Every intro sound fades in and out over a few milliseconds, so none of them click or pop.
- **playTypeClick:** Mechanical key: filtered noise click plus a soft low thock, varied each press (user commands).
- **playTerminalCommand:** Enter key: a heavier click and thock.
- **playDataChatter:** Quiet chip blips for computer output, limited to about 20 a second.
- **playGlitch / playErrorAlarm:** Crackle over a low buzz; a two-note alarm on `[FAILED]`.
- **playSplash:** Dark A-minor synth chord that swells open, with a bell on PRESENTS.
