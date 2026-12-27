// Lay out one column in surface order. Each label can use any of the free
// pixels left after stacking all the labels and their minimum gaps. The
// amount used must never decrease, so adjacent boxes cannot overlap.
interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
  tx: number;
  ty: number;
}

export function placeColumn(items: Box[], top: number, bottom: number, gap: number) {
  if (!items.length) return true;
  const free = Math.floor(bottom - top) - items.reduce((sum, item) => sum + item.h + gap, -gap);
  if (free < 0) return false;
  const ordered = [...items].sort((a, b) => a.y - b.y);
  const cost = new Float64Array(free + 1);
  const choices: Int32Array[] = [];
  let start = top;
  for (const { tx, w, h, x, y } of ordered) {
    // When zoomed in, a label may lie over the model. Reserve clear
    // space for every marker beneath this label's horizontal extent.
    const penalty = new Float64Array(free + 1);
    for (const dot of items) {
      if (dot.x >= tx - 9 && dot.x <= tx + w + 9) {
        penalty.fill(
          Infinity,
          Math.max(0, Math.floor(dot.y - start - h - 9)),
          Math.max(0, Math.ceil(dot.y - start + 9)),
        );
      } else if (dot.x > Math.min(x, tx + w) && dot.x < Math.max(x, tx)) {
        // Prefer a small vertical detour over running the horizontal
        // section of a leader through someone else's marker.
        const row = Math.round(dot.y - start - h / 2);
        for (let d = Math.max(0, row - 9); d <= Math.min(free, row + 9); d++) penalty[d] += 40 ** 2;
      }
    }
    // Store the best placement up to each offset. Prefix minima keep
    // this linear in the available height even for a crowded view.
    const choice = new Int32Array(free + 1);
    let best = Infinity,
      at = -1;
    for (let d = 0; d <= free; d++) {
      const total = cost[d] + (start + d + h / 2 - y) ** 2 + penalty[d];
      if (total < best) {
        best = total;
        at = d;
      }
      cost[d] = best;
      choice[d] = at;
    }
    if (at < 0) return false;
    choices.push(choice);
    start += h + gap;
  }
  let offset = free;
  for (let i = ordered.length - 1; i >= 0; i--) {
    const item = ordered[i];
    offset = choices[i][offset];
    start -= item.h + gap;
    item.ty = start + offset;
  }
  return true;
}
