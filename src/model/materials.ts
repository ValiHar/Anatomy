// Display colours under white studio light. A second swatch for adjacent
// tissues keeps fine boundaries readable without drawing black edges.
export const materials = {
  bone: 0xf3dbba,
  enamel: 0xfff2d9,
  cartilage: 0xa2c7ca,
  muscle: 0xc3463b,
  muscleLight: 0xdc6350,
  muscleDeep: 0xa6393f,
  tendon: 0xe9caba,
  brain: 0xf19c83,
  cerebellum: 0xde826e,
  stem: 0xf6be87,
  heart: 0xc33741,
  artery: 0xf14639,
  vein: 0x507eca,
  coronary: 0xffad59,
  lung: 0xed8d8a,
  lowerLung: 0xd77478,
  airway: 0xb8dbd9,
  diaphragm: 0xbb525b,
  liver: 0x9d4246,
  bile: 0x80b653,
  stomach: 0xe67b65,
  pancreas: 0xf1ae52,
  spleen: 0x984f83,
  intestine: 0xf3ac87,
  colon: 0xbf7169,
  kidney: 0xb34a4e,
  urinary: 0xefbd7a,
  nerve: 0xffd05b,
  spinal: 0xffe6a3,
  autonomic: 0xf39a42,
  irisBlue: 0x658add,
  lagoon: 0x53bfb5,
  pupil: 0x172b37,
};
export type Finish = keyof typeof materials;

// Use the same colours in the catalogue and in both mesh resolutions.
export function tissue(id: string | number, fallback: Finish): Finish {
  const n = parseInt(String(id), 10);
  if ([4706, 4707, 4713, 71567, 76751].includes(n)) return 'vein';
  if ([3802, 3818, 4685, 3840, 3862, 3895, 76994, 71669, 71670].includes(n)) return 'coronary';
  if ([7234, 7235, 7246].includes(n)) return 'tendon';
  if ([7260, 7261, 7262, 7266, 9352].includes(n)) return 'muscleLight';
  if (n === 7337 || n === 7371) return 'lowerLung';
  if (n === 78449 || n === 78450 || n === 78454) return 'cartilage';
  if ([61822, 61844, 86464, 72924, 72925, 61970, 61961, 12513].includes(n)) return 'enamel';
  if ([72713, 72714, 72826, 72827, 72832, 72833, 13889].includes(n)) return 'cerebellum';
  if ([72828, 72829, 72830, 72831].includes(n)) return 'stem';
  return fallback;
}
