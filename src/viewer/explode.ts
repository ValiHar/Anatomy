import { Box3, Vector3, type Mesh, type Quaternion } from 'three';

// Lay out the components at their original scale. Fit rows to the actual
// dimensions, keeping upper structures above lower ones and left/right order
// within a row. Interpolate from the shared anatomical origin, not mesh pivots.
export function spread(
  children: { id: string | number }[],
  meshes: Record<string, Mesh>,
  aspect = 1.3,
  orientation?: Quaternion,
) {
  const inverse = orientation?.clone().invert();
  const box = new Box3();
  const items = children
    .map((p) => {
      const original = meshes[p.id].geometry.boundingBox!;
      const b = inverse
        ? new Box3().setFromPoints(
            Array.from({ length: 8 }, (_, i) =>
              new Vector3(
                i & 1 ? original.min.x : original.max.x,
                i & 2 ? original.min.y : original.max.y,
                i & 4 ? original.min.z : original.max.z,
              ).applyQuaternion(inverse),
            ),
          )
        : original;
      box.union(b);
      const size = b.getSize(new Vector3());
      return { p, center: b.getCenter(new Vector3()), w: size.x, h: size.y };
    })
    .sort((a, b) => b.center.y - a.center.y);
  const mid = box.getCenter(new Vector3());
  const gap = (box.getSize(new Vector3()).length() * 0.13) / Math.sqrt(items.length);
  type Row = { items: typeof items; w: number; h: number };
  let best = Infinity,
    rows: Row[] = [],
    height = 0;
  // Try every plausible number of columns. Penalize both dead space
  // and a shape too tall or too wide to fit in the viewport.
  for (let cols = 1; cols <= items.length; cols++) {
    const draft: Row[] = [];
    for (let i = 0; i < items.length; i += cols) {
      const row = items.slice(i, i + cols).sort((a, b) => a.center.x - b.center.x);
      draft.push({
        items: row,
        w: row.reduce((n, a) => n + a.w + gap, -gap),
        h: Math.max(...row.map((a) => a.h)),
      });
    }
    const w = Math.max(...draft.map((r) => r.w)),
      h = draft.reduce((n, r) => n + r.h + gap, -gap);
    const cost = Math.max(w / aspect, h) + 0.12 * (w + h);
    if (cost < best) {
      best = cost;
      rows = draft;
      height = h;
    }
  }
  const offsets: Record<string, Vector3> = {};
  let y = mid.y + height / 2;
  for (const row of rows) {
    let x = mid.x - row.w / 2;
    for (const { p, center, w } of row.items) {
      offsets[p.id] = new Vector3(x + w / 2 - center.x, y - row.h / 2 - center.y, (center.z - mid.z) * 0.7);
      if (orientation) offsets[p.id].applyQuaternion(orientation);
      x += w + gap;
    }
    y -= row.h + gap;
  }
  return offsets;
}
