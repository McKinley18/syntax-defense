/**
 * SONGS
 * Written out like an old sound-chip tracker: 16 steps to a bar, four voices.
 * Lead steps: a note ("A4"), "-" holds it, "." is silence.
 * Drum steps: k kick, s snare, h hat, t low thud, "." nothing.
 */
export interface Song {
    name: string;
    bpm: number;
    chords: string[];        // one per bar: "Am", "F", "Bdim"
    lead: string[];          // one per bar
    bass: string;            // per step: r root, o octave up, f fifth, x tritone, "." nothing
    arp: number;             // steps between arpeggio notes, 0 for none
    drums: string[];         // cycled, one per bar
    duty: number;            // lead pulse width: 0.5 hollow, 0.25 bright, 0.125 thin
    drone?: boolean;         // low rumble under the whole song
}

export const SONGS: Song[] = [
    {   // Steady march of something large
        name: "CORE_LOGIC", bpm: 112, duty: 0.25, arp: 2,
        chords: ["Am", "Am", "F", "Dm", "Am", "Am", "Bb", "E"],
        lead: [
            "A4 - . C5 - . B4 . A4 - - . E4 - . .",
            "A4 - . C5 - . D5 . D#5 - - - D5 . C5 .",
            "C5 - . A4 - . F4 . . . A4 . C5 - . .",
            "D5 - . C5 - . A4 . G#4 - - - - - . .",
            "A4 - . C5 - . B4 . A4 - - . E5 - . .",
            "D#5 - . E5 - . D#5 . C5 - - - A4 . . .",
            "A#4 - . D5 - . F5 . E5 - D5 - A#4 - . .",
            "G#4 - . B4 - . D5 . E5 - - - - - - ."
        ],
        bass: "r..r..r.r...f.x.",
        drums: ["k..hs..hk.khs..h", "k..hs..hk.khs.ss"]
    },
    {   // Panic: it is already past the firewall
        name: "NEON_BREACH", bpm: 138, duty: 0.125, arp: 1,
        chords: ["Em", "F", "Em", "Dm", "Em", "F", "G", "F"],
        lead: [
            "E5 . E5 . G5 . F5 . E5 - . B4 - . . .",
            "F5 . F5 . A5 . G5 . F5 - . C5 - . . .",
            "E5 . D5 . B4 . D5 . E5 - . G5 - . F5 .",
            "D5 - . F5 - . E5 . D5 - - . A4 - . .",
            "B5 - . G5 - . E5 . B5 - A#5 - B5 - . .",
            "C6 - . A5 - . F5 . C6 - B5 - A5 - . .",
            "B5 - . A5 - . G5 . D5 - - . G5 - . .",
            "F5 - E5 - F5 - A5 - G#5 - - - - - . ."
        ],
        bass: "r.rrr.rrr.rro.xr",
        drums: ["k.hks.hkk.hks.hk", "k.hks.hkk.hks.ss"]
    },
    {   // Slow drowning in warm data
        name: "LIQUID_DATA", bpm: 84, duty: 0.5, arp: 2, drone: true,
        chords: ["Dm", "Bb", "Gm", "A", "Dm", "Bb", "Eb", "A"],
        lead: [
            "D5 - - - - . A4 - - . F4 - - . E4 .",
            "F4 - - - - - - . . . D4 . F4 . A#4 .",
            "A#4 - - - A4 - - - G4 - - - D4 - - .",
            "C#5 - - - - - - - - - . . . . . .",
            "D5 - - - - . F5 - - . E5 - - . D5 .",
            "A#4 - - - - - - . . . D5 . C5 . A#4 .",
            "G4 - - - A#4 - - - D#5 - - - D5 - - .",
            "C#5 - - - E5 - - - A4 - - - - - - ."
        ],
        bass: "r.......r..r..x.",
        drums: ["k.....h.s.....h.", "k.....h.s..k..h."]
    },
    {   // A music box in an empty server room
        name: "VOID_SIGNAL", bpm: 72, duty: 0.125, arp: 0, drone: true,
        chords: ["Cm", "Cm", "Ab", "G", "Cm", "Fm", "Db", "G"],
        lead: [
            "G5 . D#5 . C5 . D#5 . G5 - - . G5 . . .",
            "F5 . D5 . B4 . D5 . F5 - - . . . . .",
            "D#5 . C5 . G#4 . C5 . D#5 . F5 . D#5 . . .",
            "D5 - - . B4 - - . G4 - - - - . . .",
            "G5 . D#5 . C5 . D#5 . G5 - - . C6 . . .",
            "G#5 . F5 . C5 . F5 . G#5 - - . . . . .",
            "F5 . C#5 . G#4 . C#5 . F5 . F#5 . F5 . . .",
            "B4 - - - - - . . F#5 - - - - - - ."
        ],
        bass: "r...............",
        drums: ["t...............", "t.........t....."]
    },
    {   // Night drive on a road that loops
        name: "GRID_RUNNER", bpm: 126, duty: 0.25, arp: 1,
        chords: ["F#m", "D", "E", "C#", "F#m", "D", "G", "C#"],
        lead: [
            "F#4 . A4 . C#5 - - . B4 . A4 . B4 - . .",
            "A4 - - - F#4 - - - D4 - - - . . . .",
            "E4 . G#4 . B4 - - . C#5 . B4 . G#4 - . .",
            "F4 - - - G#4 - - - C#5 - - - . . . .",
            "F#5 - - E5 - - C#5 . A4 . B4 . C#5 - . .",
            "D5 - - C#5 - - A4 . F#4 - - - . . . .",
            "G4 . B4 . D5 - - . F5 - . D5 - . B4 .",
            "C#5 - - - F5 - - - G#5 - - - - - . ."
        ],
        bass: "r.ror.ror.ror.xo",
        drums: ["k.h.s.h.k.h.s.hh", "k.h.s.hkk.h.s.ss"]
    }
];

/** Title screen: the tune the machine hums when nobody is using it. */
export const MENU_SONG: Song = {
    name: "IDLE_PROCESS", bpm: 66, duty: 0.5, arp: 4, drone: true,
    chords: ["Am", "F", "Bdim", "E", "Am", "F", "Bb", "E"],
    lead: [
        "E5 - - - C5 - - - A4 - - - . . . .",
        "F5 - - - E5 - C5 - A4 - - - . . . .",
        "D5 - - - B4 - - - F5 - - - . . . .",
        "E5 - - - - - D#5 - E5 - - - . . . .",
        "E5 - - - C5 - - - A5 - - - . . . .",
        "G5 - - - F5 - - - C5 - - - . . . .",
        "D5 - F5 - E5 - D5 - A#4 - - - . . . .",
        "G#4 - - - - - - - . . . . . . . ."
    ],
    bass: "r.......f.......",
    drums: ["t..............."]
};

export const BOSS_SONG: Song = {
    name: "BOSS_PROCESS", bpm: 150, duty: 0.25, arp: 1, drone: true,
    chords: ["Em", "Em", "F", "Bb", "Em", "Em", "C", "B"],
    lead: [
        "E5 - . E5 . D#5 . E5 - . A#4 - - . . .",
        "E5 - . E5 . D#5 . E5 - . G5 - F#5 - F5 -",
        "F5 - . F5 . E5 . F5 - . C5 - - . . .",
        "A#5 - A5 - G#5 - G5 - F#5 - F5 - E5 - D#5 -",
        "B5 - . B5 . A#5 . B5 - . E5 - - . . .",
        "B5 - . B5 . A#5 . B5 - . D6 - C6 - A#5 -",
        "C6 - - - G5 - - - E5 - - - C5 - - -",
        "B4 - D#5 - F#5 - A5 - B5 - - - - - - ."
    ],
    bass: "r.rrxr.rr.rrxrxr",
    drums: ["k.kks.hkk.kks.hk", "k.kks.hkk.sssksk"]
};
