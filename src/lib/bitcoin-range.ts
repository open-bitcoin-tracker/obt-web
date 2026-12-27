import { DAY_MS, type HistoryPoint } from './bitcoin-chart.ts';

export const rangeSlots = [
  { unit: 'day', initial: 1, max: 7 },
  { unit: 'week', initial: 1, max: 4 },
  { unit: 'month', initial: 6, max: 12 },
  { unit: 'year', initial: 10, max: 15 },
] as const;

export type RangeUnit = typeof rangeSlots[number]['unit'];
export type BitcoinRange = { unit: RangeUnit; count: number } | { unit: 'all' };

// Match the app's cycling slots, including wrapping at each end.
export function stepRange(unit: RangeUnit, count: number, step: number): number {
  const max = rangeSlots.find((slot) => slot.unit === unit)!.max;
  return ((count - 1 + step) % max + max) % max + 1;
}

export function candleWindow(range: BitcoinRange) {
  if (range.unit === 'day') return { interval: 15, take: range.count * 96 };
  if (range.unit === 'week') return { interval: 60, take: range.count * 168 };
  if (range.unit === 'month' && range.count === 1) return { interval: 60, take: 720 };
  return undefined;
}

export function historyForRange(points: HistoryPoint[], range: BitcoinRange): HistoryPoint[] {
  if (range.unit === 'all' || !points.length) return points;
  const window = candleWindow(range);
  if (window) return points.slice(-window.take);
  const days = range.unit === 'year' ? range.count * 365 : range.count === 12 ? 365 : range.count * 30;
  const cutoff = points.at(-1)!.time - days * DAY_MS;
  return points.filter((point) => point.time >= cutoff);
}

// A month takes every candle Kraken sends, so the line before its start comes from the daily closes of
// the last few days before it. Daily points are stamped at the day's start; each moves to its end, when it closed.
export function withDailyLeadIn(candles: HistoryPoint[], daily: HistoryPoint[]): HistoryPoint[] {
  if (!candles.length) return candles;
  const first = candles[0].time;
  const leadIn = daily
    .filter(({ time }) => time + DAY_MS < first && time + DAY_MS >= first - 3 * DAY_MS)
    .map(({ time, price }) => ({ time: time + DAY_MS, price }));
  // Never bridge missing days with an invented line.
  const joined = leadIn.every((point, i) => (leadIn[i + 1]?.time ?? first) - point.time <= DAY_MS);
  return leadIn.length && joined ? [...leadIn, ...candles] : candles;
}

export function parseCandles(result: Record<string, unknown>): HistoryPoint[] {
  const rows = Object.values(result).find(Array.isArray);
  if (!rows) throw new Error('Missing prices');
  const points = rows.flatMap((row: unknown) => {
    if (!Array.isArray(row)) return [];
    const time = Number(row[0]) * 1000;
    const price = Number(row[4]);
    return Number.isFinite(time) && Number.isFinite(price) && price > 0 ? [{ time, price }] : [];
  }).sort((a, b) => a.time - b.time);
  if (points.length < 2) throw new Error('Insufficient prices');
  return points;
}
