import { CatmullRomCurve3, Vector3 } from 'three';
import type { Vector } from '../src/model/catalog.ts';
import { levels } from '../src/model/nerves.ts';

// Schematic centre lines in the atlas's millimetre space. Positive X is
// the subject's left. Bilateral routes share control points. Calibres
// are exaggerated so that a branch remains visible at whole-body scale.
type Path = { radius: number; points: Vector[]; end: number };
export const paths = new Map<string, Path[]>();
function line(key: string, radius: number, points: Vector[], end = 0.76) {
  if (!paths.has(key)) paths.set(key, []);
  paths.get(key)!.push({ radius, points, end });
}
function bulb(key: string, [x, y, z]: Vector, r: number) {
  line(
    key,
    r,
    [
      [x, y - r, z],
      [x, y, z],
      [x, y + r, z],
    ],
    1,
  );
}
const spine: Vector[] = [
  [0, 1486, -30],
  [0, 1460, -26],
  [0, 1450, -27],
  [0, 1420, -25],
  [0, 1410, -27],
  [0, 1400, -33],
  [0, 1390, -37],
  [0, 1350, -55],
  [0, 1310, -65],
  [0, 1260, -71],
  [0, 1210, -67],
  [0, 1160, -62],
  [0, 1110, -49],
  [0, 1070, -39],
  [0, 1020, -30],
  [0, 980, -22],
  [0, 940, -34],
  [0, 904, -52],
  [0, 862, -68],
  [0, 816, -72],
  [0, 783, -62],
];
export function canal(y: number) {
  const i = spine.findIndex((p) => p[1] <= y);
  if (i < 1) return spine[i < 0 ? spine.length - 1 : 0][2];
  const a = spine[i - 1],
    b = spine[i];
  return a[2] + ((b[2] - a[2]) * (y - a[1])) / (b[1] - a[1]);
}
line(
  'rueckenmark',
  6.6,
  spine.filter((p) => p[1] >= 1070),
  0.84,
);
line(
  'rueckenmark',
  5.55,
  [
    [0, 1070, -39],
    [0, 1059, canal(1059)],
    [0, 1049, canal(1049)],
  ],
  0.2,
);

// Superoinferior levels follow the atlas vertebrae. Lower roots travel
// together below the spinal cord before reaching their respective exits.
import { exits } from '../src/model/levels.ts';
export const roots: Record<string, Vector> = {};
let levelIndex = 0;
for (const [prefix, count] of levels) {
  for (let n = 1; n <= count; n++) {
    const name = prefix + n;
    const i = levelIndex++,
      y = exits[i];
    const start = i < 19 ? Math.min(1485, y + 5 + i * 2.7) : 1141 - (i - 19) * 8.1;
    const x = i < 8 ? 19 : i < 25 ? 23 : i < 29 ? 18 : 11;
    // Paired exit landmarks in the atlas. Spinal level is explicit, never
    // inferred from the nearest vertebral centroid.
    const offsets: Record<string, [number, number]> = {
      C1: [16, -30],
      C2: [20, -27],
      C3: [18, -14],
      C4: [20, -13],
      C5: [20, -30],
      C6: [18, -16],
      C7: [18, -21],
      C8: [20, -26],
      Th1: [24, -38],
      L5: [22, -24],
      S1: [22, -35],
      S2: [17, -55],
      S3: [15, -58],
      S4: [13, -64],
    };
    const [ex, ez] = offsets[name] ?? [x, canal(y) + 6];
    const exit: Vector = [ex, y, ez];
    roots[name] = exit;
    for (const dir of [-1, 1]) {
      const root: Vector[] = [[4.1, start, canal(start) + dir * 3.1]];
      const steps = Math.max(1, Math.ceil((start - y) / 23));
      for (let j = 1; j <= steps; j++) {
        const t = j / steps,
          yy = start + (y + 2 - start) * t;
        root.push([5 + 4 * t + (i >= 20 ? (30 - i) * 0.43 : 1), yy, canal(yy) + dir * 2.1]);
      }
      line(name, 1.35, [...root, exit], 1);
    }

    line(
      name,
      1.6,
      [exit, [x + 7, y - 3, canal(y) - 5], [x + 10, y - 9, canal(y) - 16], [x + 6, y - 16, canal(y) - 22]],
      0.48,
    );
    if (prefix === 'Th') {
      const lateral = [67, 94, 107, 119, 124, 132, 133, 130, 126, 124, 111, 82][n - 1];
      const front = [33, 62, 73, 87, 97, 96, 81, 62, 36, 21, 0, -24][n - 1];
      const z = canal(y),
        low = [1325, 1285, 1251, 1219, 1183, 1149, 1115, 1081, 1050, 1019, 1007, 1001][n - 1];
      const flank: Vector = [lateral, (y + low) / 2 + 4, z + 31];
      const rib: Vector = [lateral * 0.79, low + 12, front * 0.68];
      line(name, 1.95, [
        exit,
        [lateral * 0.65, y + 3, z - 16],
        [lateral * 0.91, y - 4, z - 4],
        flank,
        rib,
        [n > 7 ? lateral * 0.76 : lateral * 0.52, low, front],
        [n > 7 ? 51 : 20, low - (n > 6 ? 44 : 7), Math.min(107, front + 23)],
      ]);
      line(
        name,
        1.3,
        [flank, [lateral + 3, flank[1] - 11, z + 45], [lateral - 3, flank[1] - 30, z + 57]],
        0.5,
      );
    }
  }
}

line('olfactorius', 2.4, [
  [9, 1530, 42],
  [10, 1523, 55],
  [9, 1511, 56],
]);
for (let i = -1; i <= 1; i++)
  line('olfactorius', 1, [
    [9, 1512, 56],
    [8 + i * 2, 1506, 56 + i * 5],
    [8 + i * 2, 1497, 56 + i * 7],
  ]);
line('oculomotorius', 1.8, [
  [4, 1539, 3],
  [13, 1532, 18],
  [22, 1528, 38],
  [27, 1535, 53],
]);
line('oculomotorius', 1.3, [
  [22, 1528, 38],
  [23, 1520, 52],
  [30, 1517, 61],
]);
line('trochlearis', 1.1, [
  [4, 1546, -24],
  [17, 1540, -12],
  [21, 1536, 23],
  [21, 1540, 51],
]);
line('abducens', 1.3, [
  [5, 1515, -5],
  [13, 1524, 16],
  [32, 1527, 40],
  [43, 1531, 58],
]);
line('trigeminus', 3.3, [
  [13, 1523, -2],
  [23, 1525, 6],
  [27, 1523, 19],
]);
bulb('trigeminus', [27, 1523, 19], 4.3);
line('trigeminus', 2.3, [
  [27, 1523, 19],
  [21, 1532, 33],
  [27, 1543, 55],
  [25, 1550, 77],
  [29, 1574, 77],
  [24, 1590, 70],
]);
line('trigeminus', 2.3, [
  [27, 1523, 19],
  [33, 1512, 35],
  [29, 1506, 62],
  [25, 1500, 79],
  [14, 1483, 86],
]);
line('trigeminus', 2.4, [
  [27, 1523, 19],
  [33, 1502, 18],
  [42, 1488, 27],
  [40, 1466, 39],
  [25, 1452, 66],
  [15, 1451, 76],
]);
line('facialis', 2.1, [
  [13, 1515, -14],
  [37, 1516, -21],
  [51, 1492, -7],
  [54, 1488, 15],
]);
for (const [x, y, z] of [
  [48, 1555, 51],
  [37, 1524, 73],
  [27, 1483, 83],
  [18, 1449, 76],
  [34, 1413, 46],
]) {
  line(
    'facialis',
    1.55,
    [
      [54, 1488, 15],
      [58, (1488 + y) / 2, 34],
      [x, y, z],
    ],
    0.52,
  );
}
line('vestibularis', 2.3, [
  [12, 1515, -15],
  [29, 1518, -23],
  [43, 1516, -18],
]);
line('glossopharyngeus', 1.8, [
  [11, 1506, -22],
  [31, 1494, -13],
  [32, 1470, 10],
  [21, 1468, 39],
]);
line('hypoglossus', 2, [
  [7, 1498, -11],
  [20, 1480, -4],
  [28, 1442, 19],
  [18, 1452, 49],
  [7, 1456, 61],
]);
line('accessorius', 2.1, [
  [6, 1495, -26],
  [31, 1483, -21],
  [43, 1458, -12],
  [47, 1416, -23],
  [73, 1387, -52],
  [112, 1341, -77],
]);
line(
  'vagus',
  2.4,
  [
    [10, 1504, -19],
    [26, 1483, -7],
    [26, 1437, 1],
    [25, 1372, 5],
    [29, 1324, -30],
    [31, 1286, -45],
    [24, 1240, -43],
    [12, 1182, 3],
    [13, 1114, 26],
    [26, 1082, 48],
  ],
  0.65,
);
line('vagus', 1.45, [
  [29, 1324, -30],
  [22, 1302, 24],
  [12, 1279, 32],
]);
line('vagus', 1.35, [
  [31, 1286, -45],
  [46, 1280, -37],
  [78, 1262, -21],
]);
for (const i of [1, 2, 3])
  line('halsplexus', 2, [roots['C' + i], [32, 1470 - (i - 1) * 15, -15], roots['C' + (i + 1)]]);
line('halsplexus', 1.6, [
  [32, 1455, -15],
  [44, 1447, -21],
  [58, 1409, -26],
  [89, 1367, -8],
]);
for (const i of [3, 4, 5]) line('phrenicus', 1.5, [roots['C' + i], [26, 1422, -9], [29, 1394, 3]]);
line('phrenicus', 2.1, [
  [29, 1394, 3],
  [34, 1355, 23],
  [48, 1317, 46],
  [59, 1271, 58],
  [67, 1215, 60],
  [76, 1150, 38],
]);
const chain: Vector[] = [];
for (const i of [1, 4, 7, ...Array.from({ length: 22 }, (_, j) => 8 + j)]) {
  const y = exits[i] - 5;
  const at: Vector = [i < 25 ? 23 : 14, y, canal(y) + 24];
  chain.push(at);
  bulb('grenzstrang', at, 3.3);
  line('grenzstrang', 1.1, [[i < 8 ? 19 : i < 25 ? 23 : 18, exits[i], canal(exits[i]) + 6], at]);
}
line('grenzstrang', 1.9, [...chain, [3, 790, -40]]);
for (let i = 12; i <= 16; i++)
  line('splanchnicus', 1.4, [
    [23, exits[i] - 5, canal(exits[i]) + 24],
    [29, exits[i] - 25, canal(exits[i]) + 36],
    [31, 1121, 14],
    [24, 1083, 35],
  ]);

const axilla: Vector = [112, 1322, -5];
for (const [i, name] of ['C5', 'C6', 'C7', 'C8', 'Th1'].entries()) {
  const shoulder: Vector = [66, 1382 - i * 9, 2 - i * 3];
  line(
    'armplexus',
    2.35,
    [roots[name], [43, roots[name][1] - 14, -10 - i * 2], shoulder, [93, 1354 - i * 5, 4 - i * 4], axilla],
    1,
  );
  line('armplexus', 1.8, [shoulder, [87, 1350 - i * 4, -16], [114, 1324, 2 + i * 2]]);
}
line('thoracicus', 1.8, [
  roots.C6,
  [68, 1363, -27],
  [110, 1320, -36],
  [130, 1258, -15],
  [135, 1188, 12],
  [122, 1122, 33],
]);
line('axillaris', 2.7, [axilla, [148, 1305, -14], [158, 1272, -48], [194, 1273, -61], [208, 1245, -33]]);
line('axillaris', 1.6, [
  [194, 1273, -61],
  [208, 1290, -51],
  [218, 1305, -32],
]);
line(
  'musculocutaneus',
  2.6,
  [
    axilla,
    [151, 1281, -8],
    [176, 1220, -9],
    [198, 1138, 0],
    [229, 1062, -13],
    [240, 1022, -3],
    [267, 938, 4],
    [279, 853, 9],
  ],
  0.42,
);
line(
  'radialis',
  3.3,
  [
    axilla,
    [146, 1281, -33],
    [166, 1212, -59],
    [198, 1170, -63],
    [215, 1136, -38],
    [228, 1068, -20],
    [235, 1032, -14],
    [261, 917, 7],
    [276, 835, 14],
    [282, 790, 16],
  ],
  0.57,
);
line('radialis', 2.1, [
  [235, 1032, -14],
  [254, 1000, -27],
  [251, 970, -40],
  [254, 900, -35],
  [254, 828, -4],
]);
for (const [i, x] of [310, 299, 274].entries())
  line(
    'radialis',
    1.45,
    [
      [282, 790, 16],
      [x - 4, 753, 26],
      [x, 719 + i * 4, 50],
    ],
    0.5,
  );
line('medianus', 3.2, [
  axilla,
  [142, 1290, 0],
  [161, 1230, -8],
  [183, 1165, -12],
  [203, 1075, -8],
  [214, 1039, -3],
  [237, 941, 8],
  [252, 823, 35],
  [258, 774, 49],
]);
line('medianus', 2, [
  [214, 1039, -3],
  [227, 1005, -13],
  [237, 929, -16],
  [249, 849, 8],
]);
line('ulnaris', 3, [
  axilla,
  [147, 1270, -23],
  [162, 1204, -35],
  [184, 1120, -45],
  [191, 1053, -48],
  [206, 1017, -22],
  [221, 955, 0],
  [237, 822, 37],
  [241, 771, 46],
]);
line('ulnaris', 1.8, [
  [241, 771, 46],
  [253, 764, 40],
  [273, 768, 38],
  [291, 763, 50],
]);
for (const [i, [x, y, z]] of [
  [317, 738, 69],
  [305, 674, 80],
  [275, 668, 89],
  [248, 678, 89],
  [223, 692, 77],
].entries()) {
  const outer = i > 2;
  for (const d of [-1, 1]) {
    const base: Vector = outer ? [241, 771, 46] : [258, 774, 49];
    const xm = x - (2 - i) * 6;
    line(
      outer ? 'ulnaris' : 'medianus',
      1.35,
      [
        base,
        [(base[0] + xm) / 2, i === 0 ? 779 : 756, 54],
        [xm + d * 5, i === 0 ? 758 : 727, 55],
        [x + d * 4, y + 13, z - 8],
        [x + d * 3, y, z],
      ],
      0.6,
    );
  }
}

for (const level of ['L1', 'L2', 'L3', 'L4']) {
  const p = roots[level];
  line('lumbalplexus', 2.6, [p, [34, p[1] - 17, p[2] + 15], [37, 944, 3], [45, 901, 16]]);
}
for (const level of ['L4', 'L5', 'S1', 'S2', 'S3', 'S4']) {
  const p = roots[level];
  line('sakralplexus', 2.8, [p, [p[0] + 10, p[1] - 7, p[2] + 20], [45, 869, -25], [61, 825, -50]]);
}
line('lumbalplexus', 2.1, [roots.L2, [63, 953, 6], [99, 898, 37], [112, 835, 33], [124, 699, 16]]);
line('sakralplexus', 2.3, [
  [45, 869, -25],
  [67, 862, -60],
  [99, 864, -81],
  [123, 849, -65],
]);
line('obturatorius', 2.5, [
  roots.L3,
  [27, 942, -1],
  [25, 888, 13],
  [25, 822, 29],
  [32, 799, 15],
  [49, 705, 3],
  [43, 633, -5],
]);
line(
  'femoralis',
  3.8,
  [
    [45, 901, 16],
    [66, 858, 41],
    [70, 812, 38],
    [81, 767, 22],
    [94, 682, 26],
    [93, 565, 18],
  ],
  0.54,
);
for (let j = 0; j < 4; j++)
  line(
    'femoralis',
    1.85,
    [
      [81, 767, 22],
      [64 + 15 * j, 725, 28],
      [53 + 24 * j, 655, 22],
      [54 + j * 20, 566 - j * 19, 15],
    ],
    0.52,
  );
line(
  'saphenus',
  1.95,
  [
    [70, 812, 38],
    [56, 723, 28],
    [48, 556, 10],
    [38, 439, -18],
    [34, 395, -39],
    [42, 305, -32],
    [50, 179, -32],
    [57, 72, -26],
    [58, 32, 1],
  ],
  0.62,
);
line(
  'ischias',
  5.8,
  [
    [61, 825, -50],
    [76, 789, -79],
    [81, 744, -74],
    [75, 651, -61],
    [70, 542, -68],
    [78, 464, -66],
  ],
  0.81,
);
line('ischias', 2.2, [
  [81, 744, -74],
  [104, 688, -58],
  [115, 614, -59],
  [110, 525, -55],
]);
line('ischias', 2, [
  [75, 651, -61],
  [57, 622, -48],
  [49, 574, -51],
]);
line(
  'tibialis',
  3.7,
  [
    [78, 464, -66],
    [76, 420, -71],
    [79, 353, -74],
    [79, 280, -66],
    [74, 158, -50],
    [66, 72, -51],
    [62, 38, -39],
    [76, 19, 1],
  ],
  0.68,
);
line('tibialis', 1.9, [
  [79, 353, -74],
  [61, 319, -87],
  [64, 253, -86],
  [75, 214, -75],
]);
line('fibularisnerv', 3.2, [
  [78, 464, -66],
  [103, 426, -64],
  [118, 393, -57],
  [125, 369, -43],
  [119, 348, -23],
]);
line('fibularishaut', 2.2, [
  [119, 348, -23],
  [123, 310, -27],
  [113, 195, -27],
  [102, 108, -22],
  [101, 55, -4],
  [107, 45, 19],
]);
line(
  'fibularistief',
  2.25,
  [
    [119, 348, -23],
    [100, 326, -13],
    [94, 248, -9],
    [89, 124, -13],
    [84, 58, 1],
    [85, 32, 53],
    [88, 15, 99],
  ],
  0.55,
);
line(
  'suralis',
  1.85,
  [
    [76, 420, -71],
    [84, 345, -90],
    [89, 284, -103],
    [91, 202, -91],
    [104, 82, -66],
    [117, 42, -40],
    [133, 26, 34],
    [141, 10, 75],
  ],
  0.55,
);
for (const [i, [x, z]] of [
  [76, 126],
  [99, 117],
  [115, 112],
  [128, 95],
  [140, 74],
].entries()) {
  const base: Vector = i < 2 ? [76, 19, 1] : [111, 13, 16];
  line('tibialis', 1.35, [base, [x - 8, 8, 45], [x - 2, 4, z - 26], [x, 3, z]], 0.62);
  if (i >= 1)
    line(
      'fibularishaut',
      1.1,
      [
        [107, 45, 19],
        [x - 4, 28, 55],
        [x, 14, z - 7],
      ],
      0.6,
    );
}
line('tibialis', 2.1, [
  [76, 19, 1],
  [94, 10, 5],
  [111, 13, 16],
]);

// Separate schematic segments span gaps at the boundary between the two
// source releases. The upper branches are mirrored, the inlets are offset.
line(
  'halsschlagader',
  3.5,
  [
    [18, 1384, 10],
    [21, 1400, 6],
    [24, 1427, 6],
    [34, 1440, 10.4],
    [34.55, 1448, 10.25],
  ],
  0.56,
);
line('wirbelarterie', 1.95, [
  [39, 1361, 0],
  [24, 1373, -8],
  [15.4, 1400, -16.3],
  [15, 1411.5, -16.4],
]);
line(
  'carotisexterna',
  3.3,
  [
    [24, 1427, 6],
    [29, 1444, 20],
    [44, 1481, 21],
    [59, 1510, 7],
    [66, 1545, 19],
    [58, 1582, 35],
  ],
  0.53,
);
line(
  'carotisexterna',
  1.8,
  [
    [44, 1481, 21],
    [38, 1470, 40],
    [33, 1458, 64],
    [34, 1474, 70],
    [25, 1492, 77],
    [19, 1517, 75],
  ],
  0.48,
);
line(
  'carotisexterna',
  1.7,
  [
    [66, 1545, 19],
    [60, 1565, 42],
    [40, 1586, 65],
    [24, 1607, 54],
  ],
  0.5,
);
line(
  'jugularis',
  3.8,
  [
    [26, 1391, 16.8],
    [31, 1419, 8],
    [39, 1462, -1],
    [35, 1491, -19],
    [46, 1512, -35],
  ],
  0.78,
);
// An unverified lateral tributary is omitted from the jugular trunk.

// Build indexed, capped tubes along parallel-transport frames. Rings are
// shared between adjacent spans. Both resolutions use the same paths.
export function pathGeometry(source: string, detail: boolean) {
  const key = source.slice(2).replace(/-[rl]$/, '');
  const list = paths.get(key);
  if (!list) throw Error('Missing nerve path ' + source);
  const position: number[] = [],
    normal: number[] = [],
    index: number[] = [];
  const sides = detail ? 16 : 7;
  for (const path of list) {
    const curve = new CatmullRomCurve3(
      path.points.map(([x, y, z]) => new Vector3(source.endsWith('-r') ? -x : x, y, z)),
    );
    const segments = Math.max(
      (path.points.length - 1) * (detail ? 5 : 2),
      Math.ceil(curve.getLength() / (detail ? 2.8 : 8)),
    );
    const frames = curve.computeFrenetFrames(segments, false);
    const first = position.length / 3;
    for (let i = 0; i <= segments; i++) {
      const fraction = i / segments,
        center = curve.getPointAt(fraction);
      const radius = path.radius * (1 + (path.end - 1) * fraction);
      for (let j = 0; j < sides; j++) {
        const angle = (j * Math.PI * 2) / sides;
        const outward = frames.normals[i]
          .clone()
          .multiplyScalar(Math.cos(angle))
          .addScaledVector(frames.binormals[i], Math.sin(angle));
        position.push(...center.clone().addScaledVector(outward, radius).toArray());
        normal.push(...outward.toArray());
        if (i === segments) continue;
        const a = first + i * sides + j,
          b = first + i * sides + ((j + 1) % sides);
        index.push(a, b, a + sides, b, b + sides, a + sides);
      }
    }
    const last = first + segments * sides;
    for (let j = 1; j < sides - 1; j++) {
      index.push(first, first + j + 1, first + j, last, last + j, last + j + 1);
    }
  }
  return {
    positions: new Float32Array(position),
    normals: new Float32Array(normal),
    k: new Uint32Array(index),
  };
}
