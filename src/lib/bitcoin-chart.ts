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

/** A price's height on the chart, before it is fitted to the plot. */
export const scaledPrice = (price: number, scale: ChartScale) => scale === 'logarithmic' ? Math.log10(price) : price;

/** Pixels to keep free around the curve in a plot `height` pixels tall. */
export interface ChartFit {
  height: number;
  topRoom: number;
  bottomRoom: number;
  /** The heights reached by the line before the range starts; they only have to stay inside the plot. */
  leadIn?: { low: number; high: number };
}

// Pixels kept between the plot's top and bottom and the line left of the range's start,
// which would otherwise leave the plot before the screen's edge.
const LEAD_IN_ROOM = 3;

// Like the app, a range keeps 5% vertical padding, or more where a fit asks for it.
// SVG keeps the line sharp at every viewport size without a chart library.
export function chartViewport(points: HistoryPoint[], scale: ChartScale, fit?: ChartFit): ChartViewport {
  let low = Infinity;
  let high = -Infinity;
  for (const point of points) {
    const value = scaledPrice(point.price, scale);
    low = Math.min(low, value);
    high = Math.max(high, value);
  }
  const range = Math.max(high - low, 1e-6);
  let bottom = low - range * 0.05;
  let top = low + range * 1.05;
  if (fit && fit.height > (fit.topRoom + fit.bottomRoom) * 2) {
    // What 5% of the range comes to in pixels, with as much on either side.
    const least = fit.height * 0.05 / 1.1;
    const highs = [{ value: low + range, room: Math.max(least, fit.topRoom) }];
    const lows = [{ value: low, room: Math.max(least, fit.bottomRoom) }];
    if (fit.leadIn) {
      highs.push({ value: fit.leadIn.high, room: LEAD_IN_ROOM });
      lows.push({ value: fit.leadIn.low, room: LEAD_IN_ROOM });
    }
    // Each high and low must keep its pixels free; whichever pair needs the most value
    // per pixel sets the fit, and the others then have room to spare.
    let most = 0;
    for (const above of highs) {
      for (const below of lows) {
        const valuePerPixel = (above.value - below.value) / (fit.height - above.room - below.room);
        if (valuePerPixel <= most) continue;
        most = valuePerPixel;
        bottom = below.value - below.room * valuePerPixel;
        top = above.value + above.room * valuePerPixel;
      }
    }
  }
  return { start: points[0].time, end: points.at(-1)!.time, bottom, top };
}

/** The lowest and highest the line gets between two times, both ends included even between two points. */
export function lineExtent(points: HistoryPoint[], from: number, to: number, scale: ChartScale): { low: number; high: number } | undefined {
  let low = Infinity;
  let high = -Infinity;
  for (let i = 0; i < points.length && points[i].time <= to; i++) {
    const point = points[i];
    const next = points[i + 1];
    let value = scaledPrice(point.price, scale);
    if (point.time < from) {
      if (!next || next.time <= from) continue;
      value += (scaledPrice(next.price, scale) - value) * (from - point.time) / (next.time - point.time);
    }
    low = Math.min(low, value);
    high = Math.max(high, value);
  }
  return low <= high ? { low, high } : undefined;
}

// A live price must not rescale the curve on every tick. Frame the history, then let the live point
// sit inside that frame; only when it leaves the frame does the frame grow, with headroom past the
// live price so the next ticks fit, and it never shrinks back while the same history is shown.
export function liveViewport(history: HistoryPoint[], live: HistoryPoint | undefined, scale: ChartScale, previous?: ChartViewport, fit?: ChartFit): ChartViewport {
  const base = chartViewport(history, scale, fit);
  if (!live) return base;
  const value = scaledPrice(live.price, scale);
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

// The price page keeps the range clear of both edges, so the start dot and the resting live dot show whole.
// The line runs on through the left one when there are earlier prices.
export const PRICE_CHART_INSET: ChartInset = { left: 14, right: 24 };
/** Pixels kept over the highest price, so its label stays clear of the range's change above the plot. */
export const PRICE_CHART_TOP_ROOM = 32;
/** Pixels kept under the lowest price for its label. */
export const PRICE_CHART_BOTTOM_ROOM = 24;

/** How long before its start a range's line still shows, in the inset left of the plot. */
export function leadInDuration(span: number, width: number, inset: ChartInset): number {
  return span * inset.left / Math.max(width - inset.left - inset.right, 1);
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
    const value = scaledPrice(point.price, scale);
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
