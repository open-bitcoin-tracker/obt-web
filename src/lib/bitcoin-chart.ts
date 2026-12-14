export interface HistoryPoint {
  time: number;
  price: number;
}

export type ChartScale = 'logarithmic' | 'linear';

export interface ChartViewport {
  start: number;
  end: number;
  bottom: number;
  top: number;
}

export const DAY_MS = 86_400_000;

export function parseHistory(csv: string): HistoryPoint[] {
  return csv.split('\n').flatMap((line) => {
    const [date, value] = line.trim().split(',');
    const time = Date.parse(`${date}T00:00:00Z`);
    const price = Number(value);
    return Number.isFinite(time) && Number.isFinite(price) && price > 0 ? [{ time, price }] : [];
  });
}

// Match the app: recent closes replace bundled prices by UTC day.
export function mergeHistory(base: HistoryPoint[], recent: HistoryPoint[]): HistoryPoint[] {
  const days = new Map<number, HistoryPoint>();
  for (const point of [...base, ...recent]) {
    if (!Number.isFinite(point.time) || !Number.isFinite(point.price) || point.price <= 0) continue;
    const time = Math.floor(point.time / DAY_MS) * DAY_MS;
    days.set(time, { time, price: point.price });
  }
  return [...days.values()].sort((a, b) => a.time - b.time);
}

// The app defaults to log10, a straight 1.5px line, and 5% vertical padding.
// SVG keeps those details sharp at every viewport size without a chart library.
export function chartViewport(points: HistoryPoint[], scale: ChartScale): ChartViewport {
  let low = Infinity;
  let high = -Infinity;
  for (const point of points) {
    const value = scale === 'logarithmic' ? Math.log10(point.price) : point.price;
    low = Math.min(low, value);
    high = Math.max(high, value);
  }
  const range = Math.max(high - low, 1e-6);
  return { start: points[0].time, end: points.at(-1)!.time, bottom: low - range * 0.05, top: low + range * 1.05 };
}

// A live price must not rescale the curve on every tick. Frame the history, then let the live point
// sit inside that frame; only when it leaves the frame does the frame grow, with headroom past the
// live price so the next ticks fit, and it never shrinks back while the same history is shown.
export function liveViewport(history: HistoryPoint[], live: HistoryPoint | undefined, scale: ChartScale, previous?: ChartViewport): ChartViewport {
  const base = chartViewport(history, scale);
  if (!live) return base;
  const value = scale === 'logarithmic' ? Math.log10(live.price) : live.price;
  // `previous` is the frame last used for this same history; the caller drops it when the history changes.
  const frame = previous ?? base;
  const headroom = (base.top - base.bottom) * 0.2;
  const bottom = value < frame.bottom ? value - headroom : frame.bottom;
  const top = value > frame.top ? value + headroom : frame.top;
  return { start: base.start, end: Math.max(base.end, live.time), bottom, top };
}

/** Indices of the highest and lowest prices, preferring the earliest of equal values; undefined without a range. */
export function extremeIndices(points: HistoryPoint[]): { high: number; low: number } | undefined {
  if (points.length < 2) return undefined;
  let high = 0;
  let low = 0;
  points.forEach((point, index) => {
    if (point.price > points[high].price) high = index;
    if (point.price < points[low].price) low = index;
  });
  return high === low ? undefined : { high, low };
}

/** Horizontal room, in pixels, kept free on each side of the plotted range. */
export interface ChartInset { left: number; right: number }

// The price page keeps the curve clear of both edges, so the start dot and the resting live dot show whole.
export const PRICE_CHART_INSET: ChartInset = { left: 14, right: 24 };
/** How far, in pixels along the bottom, the price page's fill fades in from each plot edge. */
export const PRICE_CHART_FILL_FADE = 72;

export interface FadeVector { x1: number; y1: number; x2: number; y2: number }

/** The curve's height at `x`, interpolated between positions in time order. */
export function curveYAt(positions: { x: number; y: number }[], x: number): number | undefined {
  if (!positions.length) return undefined;
  if (x <= positions[0].x) return positions[0].y;
  for (let i = 1; i < positions.length; i++) {
    const b = positions[i];
    if (b.x < x) continue;
    const a = positions[i - 1];
    return b.x === a.x ? b.y : a.y + (b.y - a.y) * (x - a.x) / (b.x - a.x);
  }
  return positions.at(-1)!.y;
}

// Soften the fill's bottom corners along a diagonal: each runs from the curve at the plot's edge
// down to `fade` pixels inside it along the bottom. The fill stays whole right under the curve and
// fades only towards the corner. Each vector runs from the corner (fully faded) to that diagonal (clear).
export function fillCornerFades(positions: { x: number; y: number }[], width: number, height: number, inset: ChartInset, fade: number): { left: FadeVector; right: FadeVector } {
  const corner = (edge: number, inward: number): FadeVector => {
    const top = Math.min(curveYAt(positions, edge) ?? height, height);
    const depth = height - top;
    // Project the corner onto the line from the curve at the edge (edge, top) to (edge + inward * fade, height).
    const t = depth * depth / Math.max(fade * fade + depth * depth, 1e-9);
    return { x1: edge, y1: height, x2: edge + inward * fade * t, y2: top + depth * t };
  };
  return { left: corner(inset.left, 1), right: corner(width - inset.right, -1) };
}

export function chartPositions(points: HistoryPoint[], width: number, height: number, scale: ChartScale = 'logarithmic', viewport?: ChartViewport, inset?: ChartInset) {
  if (points.length < 2) return [];
  const { start, end, bottom, top } = viewport ?? chartViewport(points, scale);
  const span = Math.max(end - start, 1);
  const extent = top - bottom;
  const left = inset?.left ?? 0;
  const plotWidth = Math.max(width - left - (inset?.right ?? 0), 1);
  return points.map((point) => {
    const x = left + (point.time - start) / span * plotWidth;
    const value = scale === 'logarithmic' ? Math.log10(point.price) : point.price;
    const y = height - (value - bottom) / extent * height;
    return { x, y };
  });
}

// Keep the low and high samples in each CSS-pixel column, in time order,
// plus both endpoints. Inspection keeps every sample from the original data.
export function compactPositions(positions: { x: number; y: number }[]) {
  const compact: typeof positions = [];
  let start = 0;
  while (start < positions.length) {
    const column = Math.floor(positions[start].x);
    let end = start + 1;
    let low = start;
    let high = start;
    while (end < positions.length && Math.floor(positions[end].x) === column) {
      if (positions[end].y < positions[low].y) low = end;
      if (positions[end].y > positions[high].y) high = end;
      end++;
    }
    const indices = [low, high];
    if (start === 0) indices.push(0);
    if (end === positions.length) indices.push(end - 1);
    indices.sort((a, b) => a - b);
    for (let i = 0; i < indices.length; i++) {
      if (i === 0 || indices[i] !== indices[i - 1]) compact.push(positions[indices[i]]);
    }
    start = end;
  }
  return compact;
}

export function chartPaths(points: HistoryPoint[], width: number, height: number, scale: ChartScale = 'logarithmic', viewport?: ChartViewport, inset?: ChartInset) {
  const positions = chartPositions(points, width, height, scale, viewport, inset);
  if (!positions.length) return { line: '', area: '', positions };
  const painted = points.length > width * 2 ? compactPositions(positions) : positions;
  const coords = painted.map(({ x, y }) => `${x.toFixed(2)},${y.toFixed(2)}`);
  const line = `M${coords.join(' L')}`;
  return { line, area: `${line} L${positions.at(-1)!.x.toFixed(2)},${height} L${positions[0].x.toFixed(2)},${height} Z`, positions };
}

// Keep the two boundary neighbours so clipping never cuts a line segment short.
export function visibleHistory(points: HistoryPoint[], viewport: ChartViewport): HistoryPoint[] {
  const first = Math.max(0, nearestHistoryIndex(points, viewport.start) - 1);
  const last = nearestHistoryIndex(points, viewport.end) + 2;
  return points.slice(first, last);
}

// Select a real sample by time, regardless of the pointer's vertical position.
export function nearestHistoryIndex(points: HistoryPoint[], time: number): number {
  if (!points.length) return -1;
  let low = 0;
  let high = points.length - 1;
  while (low < high) {
    const middle = (low + high) >> 1;
    if (points[middle].time < time) low = middle + 1;
    else high = middle;
  }
  return low > 0 && time - points[low - 1].time < points[low].time - time ? low - 1 : low;
}
