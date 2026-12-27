import { nearestHistoryIndex, scaledPrice, type ChartScale, type HistoryPoint } from './bitcoin-chart.ts';
import type { ChartMotion, ChartScene } from './bitcoin-chart-motion.ts';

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

/** The points the line runs through. `pinned` ones carry a dot, so the line must pass through them. */
export function linePoints(points: HistoryPoint[], kept: number[], pinned: number[]): HistoryPoint[] {
  return [...new Set([...kept, ...pinned])].sort((a, b) => a - b).map(index => points[index]);
}

/** The line between two times, plus one neighbour on each side so clipping never cuts a segment short. */
export function visibleLine(line: HistoryPoint[], from: number, to: number): HistoryPoint[] {
  if (!line.length) return line;
  return line.slice(Math.max(0, nearestHistoryIndex(line, from) - 1), nearestHistoryIndex(line, to) + 2);
}

/**
 * Turns the line on screen into the next range's line while the camera zooms. Matches the Android
 * app's LineMorph.
 *
 * Each range draws its own selection of prices. Choosing again on every frame would make the line
 * shake, so a zoom chooses once: both lines keep their points throughout, and only the heights
 * glide from one to the other.
 */
export class LineMorph {
  private shown: HistoryPoint[] = [];
  private from: HistoryPoint[] = [];
  private to: HistoryPoint[] = [];
  private destination?: ChartScene;
  private zoom?: object;

  /**
   * The line to draw on this frame. `settle` gives the visible part of the one it ends up as at
   * the destination; a zoom asks again only when that changes.
   */
  next(motion: Pick<ChartMotion, 'fadingOut' | 'zooming' | 'destination'>, settle: (destination: ChartScene) => HistoryPoint[]): HistoryPoint[] {
    const { zooming: zoom, destination } = motion;
    // A line that is leaving stays as it is, even halfway through a zoom.
    if (motion.fadingOut || !destination) return this.shown;
    // A zoom that interrupts another starts from the line as it stands.
    if (zoom && zoom.id !== this.zoom) this.from = this.shown;
    if (!zoom || destination !== this.destination) this.to = settle(destination);
    this.zoom = zoom?.id;
    this.destination = destination;
    return this.shown = zoom ? blendLines(this.from, this.to, destination.scale, zoom.progress) : this.to;
  }
}

/**
 * The line `t` of the way between two, with a point at every time of either. Where only one of them
 * has prices, it is followed as it is.
 */
export function blendLines(from: HistoryPoint[], to: HistoryPoint[], scale: ChartScale, t: number): HistoryPoint[] {
  if (!from.length || t >= 1) return to;
  const line: HistoryPoint[] = [];
  let i = 0;
  let j = 0;
  while (i < from.length || j < to.length) {
    const time = Math.min(from[i]?.time ?? Infinity, to[j]?.time ?? Infinity);
    const a = priceAt(from, i, time, scale);
    const b = priceAt(to, j, time, scale);
    line.push({ time, price: a === undefined ? b! : b === undefined ? a : between(a, b, t, scale) });
    while (from[i]?.time <= time) i++;
    while (to[j]?.time <= time) j++;
  }
  return line;
}

// The line's price at a time, where `next` is its first point not before it.
function priceAt(line: HistoryPoint[], next: number, time: number, scale: ChartScale) {
  const b = line[next];
  if (b?.time === time) return b.price;
  const a = line[next - 1];
  return a && b && between(a.price, b.price, (time - a.time) / (b.time - a.time), scale);
}

// Part of the way between two prices as the scale draws them, so points added to a straight stretch stay on it.
function between(a: number, b: number, t: number, scale: ChartScale) {
  return scale === 'logarithmic' ? a * (b / a) ** t : a + (b - a) * t;
}
