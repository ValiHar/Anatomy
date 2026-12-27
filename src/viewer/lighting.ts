import { materials } from '../model/materials.ts';
export const side = 192,
  nmat = Object.keys(materials).length;
const power = (value: number, n: number) => Math.pow(Math.max(0, value), n);

// A broad warm key and a cool rim. The WebGL and CPU renderers sample
// the same lookup table with view-space normals.
export function studio() {
  const pixels = new Uint8ClampedArray(side * side * nmat * 4);
  for (let j = 0; j < side; j++) {
    for (let i = 0; i < side; i++) {
      const x = (2 * (i + 0.5)) / side - 1,
        y = (2 * (j + 0.5)) / side - 1;
      const z = Math.sqrt(Math.max(0, 1 - x * x - y * y));
      const key = Math.max(0, -0.52 * x + 0.67 * y + 0.54 * z);
      const fill = Math.max(0, 0.84 * x + 0.45 * y + 0.28 * z);
      const sky = 0.35 + 0.55 * key + 0.25 * fill + 0.15 * z + 0.11 * y;
      const gloss = power(-0.35 * x + 0.44 * y + 0.82 * z, 31);
      const edge = power(1 - z, 2.4);
      const rim = power(0.89 * x + 0.42 * y + 0.08 * z, 5);
      let k = 4 * (j * side + i);
      for (const [name, c] of Object.entries(materials)) {
        const tissue = !['bone', 'enamel', 'cartilage', 'tendon'].includes(name);
        const sheen = (tissue ? 39 : 19) * gloss;
        pixels[k] = (c >>> 16) * sky + sheen + edge * 55 + rim * 37 + 9 * key;
        pixels[k + 1] = ((c >>> 8) & 255) * sky + sheen + edge * 61 + rim * 50 + 4 * key;
        pixels[k + 2] = (c & 255) * sky + sheen + edge * 68 + rim * 62 + 8 * fill;
        pixels[k + 3] = 255;
        k += side * side * 4;
      }
    }
  }
  return new Uint8Array(pixels.buffer);
}
