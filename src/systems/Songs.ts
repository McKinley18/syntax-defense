/**
 * SONGS
 * Written out like a tracker: 16 steps to a bar. Played as upbeat techno by MusicManager.
 * Lead steps: a note ("A4"), "-" holds it, "." is silence.
 * Drum steps: k kick, K kick and clap, s clap, h closed hat, o open hat, t low thud, "." nothing.
 */
export interface Song {
    name: string;
    bpm: number;
    chords: string[];        // one per bar: "Am", "F", "Bdim"
    lead: string[];          // one per bar
    bass: string;            // acid bass, per step: r root, o octave up, f fifth, x tritone, "." nothing
    arp: number;             // steps between arpeggio notes, 0 for none
    drums: string[];         // cycled, one per bar
    duty: number;            // lead brightness: 0.5 dark, 0.25 bright, 0.125 harsh
    drone?: boolean;         // low rumble under the whole song
    heavy?: boolean;         // extra-heavy bass: louder rolling sub and a detuned reese under each bar
}

export const SONGS: Song[] = [
    {   // Bright drive into the core
        name: "CORE_LOGIC", bpm: 128, duty: 0.25, arp: 2,
        chords: ["C", "G", "Am", "F", "C", "G", "F", "G"],
        lead: [
            "C5 . E5 . G5 . E5 . C6 - . G5 - . E5 .",
            "D5 . G5 . B5 . G5 . D6 - . B5 - . G5 .",
            "E5 . A5 . C6 . A5 . E5 - . C5 - . A4 .",
            "F5 - . A5 - . C6 . A5 - G5 - F5 - . .",
            "C5 . E5 . G5 . E5 . C6 - . D6 - . E6 .",
            "D6 - . B5 - . G5 . B5 - . D6 - . . .",
            "C6 . A5 . F5 . A5 . C6 - . A5 - . G5 .",
            "G5 - . B5 - . D6 - - - - - . . . ."
        ],
        bass: "..r...r...r..or.",
        drums: ["khohKhohkhohKhoh", "khohKhohkhohKsKs"]
    },
    {   // Full speed through the firewall
        name: "NEON_BREACH", heavy: true, bpm: 140, duty: 0.25, arp: 1,
        chords: ["A", "E", "F#m", "D", "A", "E", "D", "E"],
        lead: [
            "A5 . C#6 . E6 . C#6 . A5 . E5 . A5 . C#6 .",
            "B5 . G#5 . E5 . G#5 . B5 - . E6 - . . .",
            "A5 . F#5 . C#5 . F#5 . A5 . C#6 . A5 . F#5 .",
            "F#5 - . A5 - . D6 . C#6 - B5 - A5 - . .",
            "E6 . C#6 . A5 . C#6 . E6 - . A6 - . . .",
            "G#6 - . E6 - . B5 . E6 - . G#6 - . . .",
            "F#6 . D6 . A5 . D6 . F#6 - . E6 - . D6 .",
            "E6 - . D6 - . C#6 . B5 - - - - . . ."
        ],
        bass: "rrorrrorrrorrror",
        drums: ["khohKhohkhohKhoh", "khohKhohkhohKsss"]
    },
    {   // Warm current of data
        name: "LIQUID_DATA", bpm: 124, duty: 0.5, arp: 2,
        chords: ["F", "C", "Dm", "Bb", "F", "C", "Bb", "C"],
        lead: [
            "A5 - - . G5 - . F5 - - . C5 - . . .",
            "E5 - - . G5 - . C6 - - . G5 - . . .",
            "F5 - - . A5 - . D6 - - . C6 - A5 - .",
            "A#5 - - . A5 - . F5 - - - - - . . .",
            "C6 - - . A5 - . F5 - - . A5 - . C6 .",
            "E6 - - . D6 - . C6 - - . G5 - . . .",
            "D6 - - . C6 - . A#5 - - . A5 - G5 - .",
            "G5 - - - - - . . E5 - - . G5 - . ."
        ],
        bass: "..r...r...r...ro",
        drums: ["k.ohk.ohk.ohk.oh", "k.ohK.ohk.ohK.oh"]
    },
    {   // Signal found: arpeggios climbing out of the noise
        name: "VOID_SIGNAL", heavy: true, bpm: 126, duty: 0.25, arp: 2,
        chords: ["G", "D", "Em", "C", "G", "D", "C", "D"],
        lead: [
            "B5 . D6 . G6 . D6 . B5 . G5 . B5 . D6 .",
            "A5 . D6 . F#6 . D6 . A5 - . F#5 - . . .",
            "G5 . B5 . E6 . B5 . G5 . E5 . G5 . B5 .",
            "C6 - . E6 - . G6 - - - E6 - C6 - . .",
            "D6 . B5 . G5 . B5 . D6 - . G6 - . . .",
            "F#6 - . D6 - . A5 . D6 - . F#6 - . A6 .",
            "G6 . E6 . C6 . E6 . G6 - . E6 - . C6 .",
            "D6 - . C6 - . B5 . A5 - - - - . . ."
        ],
        bass: "..rr..rr..rr..ro",
        drums: ["khohKhohkhohKhoh", "khohKhohkhohKhss"]
    },
    {   // Night drive, windows down
        name: "GRID_RUNNER", heavy: true, bpm: 132, duty: 0.25, arp: 1,
        chords: ["D", "A", "Bm", "G", "D", "A", "G", "A"],
        lead: [
            "F#5 . A5 . D6 - . F#5 . A5 . D6 - . E6 .",
            "C#6 . A5 . E5 - . C#6 . A5 . E6 - . . .",
            "D6 . B5 . F#5 - . D6 . B5 . F#6 - . E6 .",
            "D6 - . B5 - . G5 . A5 - B5 - D6 - . .",
            "A6 . F#6 . D6 - . A5 . D6 . F#6 - . A6 .",
            "E6 . C#6 . A5 - . E6 . C#6 . A6 - . . .",
            "G6 . D6 . B5 - . G6 . F#6 . E6 - . D6 .",
            "E6 - . F#6 - . E6 . C#6 - - - - . . ."
        ],
        bass: ".rro.rro.rro.rro",
        drums: ["khohKhohkhohKhoh", "khohKhohkhohKsKs"]
    }
];

/** Title screen: a bright, easy loop while the player looks around. */
export const MENU_SONG: Song = {
    name: "IDLE_PROCESS", bpm: 112, duty: 0.5, arp: 2,
    chords: ["C", "Am", "F", "G", "C", "Am", "F", "G"],
    lead: [
        "E5 - - . G5 - - . C6 - - - . . . .",
        "C6 - - . B5 - - . A5 - - - . . . .",
        "A5 - - . C6 - - . F6 - - - E6 - . .",
        "D6 - - - - - . . B5 - - - . . . .",
        "E6 - - . D6 - - . C6 - - . G5 - . .",
        "A5 - - . C6 - - . E6 - - - . . . .",
        "F6 - - . E6 - - . C6 - - . A5 - . .",
        "B5 - - - D6 - - - G6 - - - - - . ."
    ],
    bass: "..r...r...r...r.",
    drums: ["k.o.k.o.k.o.k.oh", "k.o.K.o.k.o.K.oh"]
};

export const BOSS_SONG: Song = {
    name: "BOSS_PROCESS", heavy: true, bpm: 150, duty: 0.25, arp: 1, drone: true,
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
    bass: "rrxrrrxrrrxrrxro",
    drums: ["kkohKhokkhohKhok", "khohKhohkkKkKsss"]
};
