export const exits = [
  1488, 1468, 1455, 1439, 1427, 1411, 1397, 1383, 1366, 1343, 1320, 1296, 1269, 1241, 1214, 1188, 1161, 1134,
  1106, 1076, 1044, 1014, 984, 953, 920, 890, 866, 845, 825, 802, 785,
];
export function heightOf(id: string) {
  const m = id.match(/^N-(C|Th|L|S|Co)(\d+)-/);
  if (!m) return undefined;
  const starts: Record<string, number> = { C: 0, Th: 8, L: 20, S: 25, Co: 30 };
  return exits[starts[m[1]] + Number(m[2]) - 1];
}
