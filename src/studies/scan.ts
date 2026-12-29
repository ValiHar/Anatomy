import type { Piece, Scan } from './model.ts';
import { el, button, toggle, tooltip } from './ui.ts';

async function unpack(url: string, signal: AbortSignal, s: Scan) {
  const response = await fetch(url, { signal });
  if (!response.ok) throw Error(url);
  const image = await createImageBitmap(await response.blob(), { colorSpaceConversion: 'none' });
  try {
    if (image.width !== s.width || image.height !== s.height) throw Error(url);
    const buffer = document.createElement('canvas');
    buffer.width = s.width;
    buffer.height = s.height;
    const context = buffer.getContext('2d', { willReadFrequently: true })!;
    context.drawImage(image, 0, 0);
    return context.getImageData(0, 0, s.width, s.height).data;
  } finally {
    image.close();
  }
}

// Keep the current frame and one neighbour on each side, even on a fast scrub.
function frames(path: string, s: Scan, signal: AbortSignal) {
  const cache = new Map<number, { data: ReturnType<typeof unpack>; job: AbortController }>();
  signal.addEventListener(
    'abort',
    () => {
      for (const entry of cache.values()) entry.job.abort();
      cache.clear();
    },
    { once: true },
  );
  function get(i: number) {
    const found = cache.get(i);
    if (found) return found.data;
    const job = new AbortController();
    const data = unpack(path + '/slices/' + i + '.png', job.signal, s);
    cache.set(i, { data, job });
    data.catch(() => {
      if (cache.get(i)?.job === job) cache.delete(i);
    });
    return data;
  }
  return {
    get(i: number) {
      for (const [index, entry] of cache)
        if (Math.abs(index - i) > 1) {
          cache.delete(index);
          entry.job.abort();
        }
      return get(i);
    },
    prefetch(i: number) {
      if (i > 0) void get(i - 1);
      if (i + 1 < s.count) void get(i + 1);
    },
  };
}

export function slices(
  key: string,
  signal: AbortSignal,
  s: Scan,
  parts: Piece[],
  select: (part?: Piece) => void,
  plane: (image: HTMLCanvasElement | null, index: number, pixel?: number) => void,
) {
  const canvas = el<HTMLCanvasElement>('slice');
  const slider = el<HTMLInputElement>('scanSlider');
  const notice = el('notice');
  const { width: w, height: h } = s;
  canvas.width = w;
  canvas.height = h;
  const context = canvas.getContext('2d')!;
  const output = context.createImageData(w, h);
  const byId = new Map(parts.map((p) => [p.id, p]));
  const colors = parts.reduce<number[][]>((result, p) => {
    const c = parseInt(p.color.slice(1), 16);
    result[p.id] = [c >> 16, (c >> 8) & 255, c & 255];
    return result;
  }, []);
  const cache = frames('studies/' + key, s, signal);
  let current = -1,
    requested = s.initial,
    selected: Piece | undefined,
    marks = true,
    found = false;
  let frame: Uint8ClampedArray | undefined;
  el('scan').hidden = false;
  el('scanTitle').dataset.modality = s.modality;
  el('scanTitle').textContent = s.modality + ' · ' + s.plane.toLowerCase();
  slider.max = String(s.count);
  el('image')
    .querySelectorAll('small')
    .forEach((label, i) => (label.textContent = s.labels[i]));

  function paint() {
    if (!frame || current !== requested) return;
    const raw = frame,
      out = output.data;
    let n = 0,
      sx = 0,
      sy = 0;
    for (let i = 0; i < raw.length; i += 4) {
      const y = raw[i],
        id = raw[i + 1];
      const focus = selected?.id === id;
      if (focus) {
        n++;
        sx += (i / 4) % w;
        sy += Math.floor(i / (4 * w));
      }
      let color = marks && (!selected || focus) ? colors[id] : undefined;
      if (!color) {
        out[i] = out[i + 1] = out[i + 2] = y;
      } else {
        const edge =
          raw[i - 3] !== id || raw[i + 5] !== id || raw[i + 1 - 4 * w] !== id || raw[i + 1 + 4 * w] !== id;
        const amount = focus ? (edge ? 1 : 0.6) : edge ? 0.8 : 0.26;
        if (focus) color = highlight;
        for (let d = 0; d < 3; d++) out[i + d] = y * (1 - amount) + color[d] * amount;
      }
      out[i + 3] = 255;
    }
    context.putImageData(output, 0, 0);
    found = n > 0;
    button('locate').hidden = !selected || found;
    // On the physical slice, snap the leader to a labelled pixel. The mean
    // alone may lie in the gap between the horns of a meniscus.
    let pixel: number | undefined;
    if (n && selected) {
      let best = Infinity;
      for (let i = 0; i < raw.length; i += 4)
        if (raw[i + 1] === selected.id) {
          const distance = (((i / 4) % w) - sx / n) ** 2 + (Math.floor(i / (4 * w)) - sy / n) ** 2;
          if (distance < best) {
            best = distance;
            pixel = i / 4;
          }
        }
    }
    plane(canvas, current, pixel);
  }
  const highlight = [117, 255, 209];
  async function go(index: number) {
    tooltip();
    requested = Math.min(s.count - 1, Math.max(index, 0));
    const target = requested;
    slider.value = String(target + 1);
    el('number').textContent = target + 1 + ' / ' + s.count;
    button('prev').disabled = target === 0;
    button('next').disabled = target === s.count - 1;
    button('locate').hidden = true;
    notice.textContent = 'Lade Schicht …';
    canvas.style.visibility = 'hidden';
    plane(null, target);
    try {
      const data = await cache.get(target);
      if (signal.aborted || target !== requested) return;
      current = target;
      frame = data;
      notice.textContent = '';
      canvas.style.visibility = 'visible';
      paint();
      cache.prefetch(target);
    } catch {
      if (!signal.aborted && target === requested) notice.textContent = 'Schicht nicht verfügbar';
    }
  }
  function step(delta: number) {
    void go(requested + delta);
  }
  slider.oninput = () => void go(slider.valueAsNumber - 1);
  button('prev').onclick = () => step(-1);
  button('next').onclick = () => step(1);
  button('locate').onclick = () => {
    if (selected?.slice !== undefined) void go(selected.slice);
  };
  toggle('mask', (on) => {
    marks = on;
    paint();
  });
  canvas.onkeydown = (e) => {
    if (!['ArrowUp', 'ArrowDown', 'ArrowRight', 'ArrowLeft'].includes(e.key)) return;
    e.preventDefault();
    e.stopPropagation();
    step(['ArrowRight', 'ArrowDown'].includes(e.key) ? 1 : -1);
  };
  let delta = 0;
  el('image').addEventListener(
    'wheel',
    (e) => {
      if (e.ctrlKey) return;
      e.preventDefault();
      delta += e.deltaY * (e.deltaMode === 0 ? 1 : 24);
      if (Math.abs(delta) > 30) {
        step(Math.sign(delta));
        delta = 0;
      }
    },
    { passive: false },
  );
  function hit(e: PointerEvent) {
    const r = canvas.getBoundingClientRect();
    const x = Math.floor(((e.clientX - r.left) * w) / r.width),
      y = Math.floor(((e.clientY - r.top) * h) / r.height);
    if (!frame || current !== requested || x < 0 || x >= w || y < 0 || y >= h) return;
    return byId.get(frame[4 * (y * w + x) + 1]);
  }
  let scale = 1,
    tx = 0,
    ty = 0;
  function transform() {
    const limit = (canvas.offsetWidth * (scale - 1)) / 2;
    tx = Math.max(-limit, Math.min(tx, limit));
    ty = Math.max(-limit, Math.min(ty, limit));
    canvas.style.transform = 'translate(' + tx + 'px,' + ty + 'px) scale(' + scale + ')';
    canvas.style.cursor = scale === 1 ? 'crosshair' : 'move';
  }
  button('magnify').onclick = () => {
    scale = scale === 3 ? 1 : scale + 1;
    button('magnify').textContent = scale + '×';
    transform();
  };
  const observer = new ResizeObserver(transform);
  observer.observe(canvas);
  signal.addEventListener('abort', () => observer.disconnect(), { once: true });
  let start: { x: number; y: number; index: number; tx: number; ty: number } | undefined;
  // Capture on the persistent container, so dragging survives a pending image.
  const image = el('image');
  image.onpointerdown = (e) => {
    if (e.button !== 0) return;
    start = { x: e.clientX, y: e.clientY, index: requested, tx, ty };
    image.setPointerCapture(e.pointerId);
  };
  image.onpointermove = (e) => {
    if (!start) {
      if (e.pointerType === 'mouse') tooltip(e, hit(e));
      return;
    }
    if (scale > 1) {
      tx = start.tx + e.clientX - start.x;
      ty = start.ty + e.clientY - start.y;
      transform();
      return;
    }
    const index = start.index + Math.round((e.clientY - start.y) / 9);
    if (index !== requested) void go(index);
  };
  image.onpointerup = (e) => {
    if (start && Math.hypot(start.y - e.clientY, start.x - e.clientX) < 5 && requested === current)
      select(hit(e));
    start = undefined;
  };
  image.onpointercancel = () => {
    start = undefined;
  };
  image.onpointerleave = () => tooltip();
  return (item?: Piece, jump = false) => {
    selected = item;
    if (jump && item?.slice !== undefined) void go(item.slice);
    else if (current === -1) void go(s.initial);
    else paint();
  };
}
