import { nearestHistoryIndex, scaledPrice, type ChartScale, type HistoryPoint } from './bitcoin-chart.ts';

/**
 * Horizontal pixels that share one drawn price. Wider than the line itself, so sharp swings don't run
 * together, and about what a day's candles take on a phone, so every range looks equally detailed.
 */
const PIXELS_PER_POINT = 3.5;

/**
 * Picks the prices the line is drawn through when a range holds more of them than the screen can
 * show apart, so long ranges read as a line instead of fuzz. It only leaves prices out: every one
 * it keeps is real. Matches the Android app's ChartSimplifier.
 *
 * Prices are grouped by time, and each group keeps the one that stands out most from its neighbours
 * (largest-triangle-three-buckets). Ranges with room for every price keep them all.
 */
export class LineSimplifier {
  private points?: HistoryPoint[];
  private scale?: ChartScale;
  private bucket = 0;
  private kept: number[] = [];

  /** Indices into `points` to draw when `span` milliseconds cover `width` pixels. */
  indicesFor(points: HistoryPoint[], scale: ChartScale, span: number, width: number): number[] {
    if (!points.length || span <= 0 || width <= 0) return [];
    // Rounded to eighths of a power of two: small changes of span reuse the line, and no range ends
    // up more than 5% off the spacing.
    const bucket = 2 ** (Math.round(Math.log2(span / width * PIXELS_PER_POINT) * 8) / 8);
    if (points === this.points && scale === this.scale && bucket === this.bucket) return this.kept;
    this.points = points;
    this.scale = scale;
    this.bucket = bucket;
    return this.kept = simplify(points, scale, bucket);
  }
}

function simplify(points: HistoryPoint[], scale: ChartScale, bucket: number): number[] {
  const last = points.length - 1;
  if (last < 2) return points.map((_, index) => index);
  const values = points.map(point => scaledPrice(point.price, scale));
  // Where each group of the prices between the first and last starts. Groups sit at fixed times,
  // so they hold still while the window moves.
  const starts: number[] = [];
  let group = NaN;
  for (let i = 1; i < last; i++) {
    const own = Math.floor(points[i].time / bucket);
    if (own !== group) starts.push(i);
    group = own;
  }
  starts.push(last);
  const kept = [0];
  for (let g = 0; g < starts.length - 1; g++) {
    const from = starts[g];
    const to = starts[g + 1];
    // Compare with the last kept price and the next group's average.
    const nextEnd = starts[g + 2] ?? last + 1;
    const a = kept.at(-1)!;
    let nextTime = 0;
    let nextValue = 0;
    for (let i = to; i < nextEnd; i++) {
      nextTime += (points[i].time - points[a].time) / (nextEnd - to);
      nextValue += (values[i] - values[a]) / (nextEnd - to);
    }
    let best = from;
    let bestArea = -1;
    for (let i = from; i < to; i++) {
      const area = Math.abs(nextTime * (values[i] - values[a]) - (points[i].time - points[a].time) * nextValue);
      if (area > bestArea) { bestArea = area; best = i; }
    }
    kept.push(best);
  }
  kept.push(last);
  return kept;
}

/**
 * The points the line runs through between two times, plus one neighbour on each side so clipping
 * never cuts a segment short. `pinned` points carry a dot, so the line must pass through them.
 */
export function linePoints(points: HistoryPoint[], kept: number[], pinned: number[], from: number, to: number): HistoryPoint[] {
  const line = [...new Set([...kept, ...pinned])].sort((a, b) => a - b).map(index => points[index]);
  if (!line.length) return line;
  return line.slice(Math.max(0, nearestHistoryIndex(line, from) - 1), nearestHistoryIndex(line, to) + 2);
}
