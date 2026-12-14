import { EnemyType } from '../VisualRegistry';

/**
 * VIRUS ART
 * Low-resolution pixel drawings, two frames each, used by both the canvas and the menus.
 * '#' body colour, 'w' white, 'r' red, 'o' black, '.' empty.
 */
const blink = (f: string[]) => f.map(row => row.replace(/r/g, 'o'));

const SKULL = [
    "..########..",
    ".##########.",
    "##ooo##ooo##",
    "##oro##oro##",
    "##ooo##ooo##",
    ".####oo####."
];
const GHOST = [
    "...######...",
    "..########..",
    ".##oo##oo##.",
    ".##ro##ro##.",
    ".##########.",
    ".####oo####.",
    ".###oooo###.",
    ".##########."
];
const HORNED = [
    "#..............#",
    "##............##",
    "###.########.###",
    ".##############.",
    ".##############.",
    ".##oooo##oooo##.",
    ".##orro##orro##.",
    ".##oooo##oooo##.",
    ".######oo######.",
    "..####oooo####..",
    "..############.."
];
const EYEBALL = [
    "....########....",
    "..############..",
    ".####wwwwww####.",
    "###wwwwwwwwww###",
    "##wwwwrrrrwwww##",
    "##wwwrroorrwww##",
    "##wwwrroorrwww##",
    "##wwwwrrrrwwww##",
    "###wwwwwwwwww###",
    ".####wwwwww####.",
    "..############.."
];
const MASS = [
    "..####....####..",
    ".##rr##..##rr##.",
    ".##rr######rr##.",
    "..############..",
    "####rr####rr####",
    "####rr####rr####",
    "################",
    "..###rr##rr###..",
    "..###rr##rr###..",
    ".##############."
];
const PADLOCK = [
    ".....######.....",
    "...###....###...",
    "...##......##...",
    "...##......##...",
    ".##############.",
    "################",
    "###ooo####ooo###",
    "###oro####oro###",
    "###ooo####ooo###",
    "################"
];

export const VIRUS_ART: Record<EnemyType, [string[], string[]]> = {
    [EnemyType.GLIDER]: [[
        "#..........#",
        ".#..####..#.",
        "..########..",
        ".##rr##rr##.",
        "#.########.#",
        "..##.##.##..",
        ".#..#..#..#."
    ], [
        "............",
        "##..####..##",
        "..########..",
        "###rr##rr###",
        "..########..",
        ".#.##..##.#.",
        "#...#..#...#"
    ]],
    [EnemyType.STRIDER]: [
        [...SKULL, "..########..", "..w#w##w#w..", "............"],
        [...SKULL, "..########..", "..oooooooo..", "..w#w##w#w.."]
    ],
    [EnemyType.BEHEMOTH]: [[
        "############",
        "#oooooooooo#",
        "#orroooorro#",
        "#oorroorroo#",
        "#oooooooooo#",
        "#owowwwwowo#",
        "#oowowwowoo#",
        "############",
        "....####....",
        "..########.."
    ], [
        "############",
        "#oooooooooo#",
        "#oorroorroo#",
        "#orroooorro#",
        "#oooooooooo#",
        "#oowowwowoo#",
        "#owowwwwowo#",
        "############",
        "....####....",
        "..########.."
    ]],
    [EnemyType.FRACTAL]: [[
        "#....##....#",
        ".#..####..#.",
        "..########..",
        ".###wwww###.",
        "###wwrrww###",
        "###wwrrww###",
        ".###wwww###.",
        "..########..",
        ".#..####..#.",
        "#....##....#"
    ], [
        ".....##.....",
        "##..####..##",
        "..########..",
        ".##########.",
        "###wwwwww###",
        "####wrrw####",
        ".##########.",
        "..########..",
        "##..####..##",
        ".....##....."
    ]],
    [EnemyType.PHANTOM]: [[...GHOST, ".#.##..##.#."], [...GHOST, "..##.##.##.."]],
    [EnemyType.WORM]: [[
        "..########..",
        ".##########.",
        "###wowwow###",
        "##woooooow##",
        "##ooorrooo##",
        "##woooooow##",
        "###wowwow###",
        ".##########.",
        "..########.."
    ], [
        "..########..",
        ".##########.",
        "############",
        "###wowwow###",
        "##woorroow##",
        "###wowwow###",
        "############",
        ".##########.",
        "..########.."
    ]],
    [EnemyType.BOSS_CRUSHER]: [
        [...HORNED, "..w#w#w##w#w#w..", "..w#w#w##w#w#w..", "...##########...", "................"],
        [...HORNED, "..w#w#w##w#w#w..", "..oooooooooooo..", "..w#w#w##w#w#w..", "...##########..."]
    ],
    [EnemyType.BOSS_ROOTKIT]: [
        [...EYEBALL, ".##.##.##.##.##.", "##..#..##..#..##", "#..##..##..##..#"],
        [...blink(EYEBALL), "..##.##..##.##..", ".##..#.##.#..##.", "##..##....##..##"]
    ],
    [EnemyType.BOSS_FORKBOMB]: [
        [...MASS, "##..##.##.##..##", "#....#.##.#....#"],
        [...blink(MASS), ".##.##.##.##.##.", "##...#.##.#...##"]
    ],
    [EnemyType.BOSS_RANSOMWARE]: [
        [...PADLOCK, "####w#w##w#w####", "####w#w##w#w####", ".##############.", "................"],
        [...PADLOCK, "####w#w##w#w####", "####oooooooo####", "####w#w##w#w####", ".##############."]
    ]
};

/** Calls `paint` once per horizontal run of one colour. */
export function drawVirus(type: EnemyType, frame: 0 | 1, body: number, paint: (x: number, y: number, w: number, colour: number) => void) {
    const palette: Record<string, number> = { '#': body, w: 0xffffff, r: 0xff2200, o: 0x000000 };
    VIRUS_ART[type][frame].forEach((row, y) => {
        for (let x = 0; x < row.length;) {
            let end = x + 1;
            while (end < row.length && row[end] === row[x]) end++;
            if (row[x] !== '.') paint(x, y, end - x, palette[row[x]]);
            x = end;
        }
    });
}
