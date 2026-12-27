import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { LineSimplifier, linePoints } from '../src/lib/bitcoin-chart-line.ts';
import { withDailyLeadIn } from '../src/lib/bitcoin-range.ts';
import { labelRect, placeStartLabel } from '../src/lib/bitcoin-chart-labels.ts';
import { chartPositions, chartViewport, DAY_MS, leadInDuration, lineExtent, parseHistory, PRICE_CHART_INSET, type HistoryPoint } from '../src/lib/bitcoin-chart.ts';

const history = parseHistory(readFileSync(new URL('../public/data/btc-history.csv', import.meta.url), 'utf8'));

test('long ranges draw evenly spaced real prices and keep the ends and peaks', () => {
  const points = Array.from({ length: 6000 }, (_, i) => ({ time: i * 1000, price: 100 + Math.sin(i / 200) * 10 + (i === 3210 ? 60 : 0) }));
  const simplifier = new LineSimplifier();
  const kept = simplifier.indicesFor(points, 'linear', 5_999_000, 400);
  assert.ok(kept.length > 104 && kept.length < 124, String(kept.length));
  assert.equal(kept[0], 0);
  assert.equal(kept.at(-1), 5999);
  assert.ok(kept.includes(3210), 'the spike stands out');
  assert.ok(kept.every((index, i) => i === 0 || index > kept[i - 1]));
  assert.equal(simplifier.indicesFor(points, 'linear', 5_999_000, 400), kept, 'reused while nothing changes');
});

test('ranges with room for every price keep them all', () => {
  const points = Array.from({ length: 96 }, (_, i) => ({ time: i * 1000, price: 100 + i % 7 }));
  assert.equal(new LineSimplifier().indicesFor(points, 'logarithmic', 95_000, 400).length, 96);
});

test('every long range is equally detailed', () => {
  for (const days of [365, 730, 1095, 1460, 1825, 2920, 3650, 5900]) {
    const range = history.slice(-days - 1);
    const { length } = new LineSimplifier().indicesFor(range, 'linear', days * DAY_MS, 400);
    assert.ok(length > 104 && length < 124, `${days} days: ${length}`);
  }
});

test('the line passes through every pinned point and keeps a neighbour past each end', () => {
  const points = Array.from({ length: 20 }, (_, time) => ({ time, price: time + 1 }));
  assert.deepEqual(linePoints(points, [0, 4, 8, 12, 16, 19], [9, 12], 8, 12).map(({ time }) => time), [4, 8, 9, 12, 16]);
});

test('with earlier prices the line reaches the left edge inside the plot for every range length', () => {
  const width = 360;
  const height = 300;
  const at = (point: HistoryPoint[], viewport: ReturnType<typeof chartViewport>, scale: 'linear' | 'logarithmic') => chartPositions(point, width, height, scale, viewport, PRICE_CHART_INSET);
  const gaps: string[] = [];
  for (const scale of ['linear', 'logarithmic'] as const) {
    for (const days of [30, 60, 90, 120, 180, 270, 330, 365, 730, 1095, 1460, 1825, 2190, 2920, 3650, 4380]) {
      for (const ago of [0, 40, 400]) {
        const end = history.length - ago;
        const range = history.slice(end - days - 1, end);
        const start = range[0].time;
        const lead = leadInDuration(range.at(-1)!.time - start, width, PRICE_CHART_INSET);
        const viewport = chartViewport(range, scale, { height, topRoom: 32, bottomRoom: 24, leadIn: lineExtent(history, start - lead, start, scale) });
        const kept = new LineSimplifier().indicesFor(history, scale, range.at(-1)!.time - start, width - 38);
        const line = at(linePoints(history, kept, [], start - lead, range.at(-1)!.time), viewport, scale);
        const shown = line.filter(({ x }) => x >= 0 && x <= PRICE_CHART_INSET.left);
        if (line[0].x > 1e-6 || shown.some(({ y }) => y < 0 || y > height)) gaps.push(`${scale} ${days}d, ${ago}d ago`);
      }
    }
  }
  assert.deepEqual(gaps, []);
  assert.ok(history[1].time - history[0].time === DAY_MS);
});

test('the start label takes the free side, moves off the curve, and is left out without room', () => {
  const bounds = { left: 22, right: 328, height: 300 };
  const size = { width: 50, height: 13, bounds, others: [] };
  const rising = [{ x: 14, y: 150 }, { x: 60, y: 100 }, { x: 200, y: 60 }];
  assert.equal(placeStartLabel({ ...size, positions: rising })?.side, 'below');
  const falling = rising.map(({ x, y }) => ({ x, y: 300 - y }));
  assert.equal(placeStartLabel({ ...size, positions: falling })?.side, 'above');
  // The curve swings both ways right after the start, so the label steps away from its dot.
  const swinging = [{ x: 14, y: 150 }, { x: 30, y: 165 }, { x: 45, y: 135 }, { x: 60, y: 165 }, { x: 200, y: 150 }];
  const moved = placeStartLabel({ ...size, positions: swinging })!;
  assert.ok(moved.gap > 7, String(moved.gap));
  const wild = [{ x: 14, y: 150 }, { x: 30, y: 260 }, { x: 45, y: 20 }, { x: 60, y: 260 }, { x: 200, y: 150 }];
  assert.equal(placeStartLabel({ ...size, positions: wild }), undefined);
  // Level with the low: that label already gives about the same price.
  assert.equal(placeStartLabel({ ...size, positions: [...rising, { x: 300, y: 160 }], extremes: { high: 2, low: 3 } }), undefined);
  assert.equal(placeStartLabel({ ...size, positions: rising, extremes: { high: 2, low: 0 } })?.side, 'below');
  assert.deepEqual(labelRect({ x: 14, y: 150 }, 'above', 50, 13, bounds), { left: 22, top: 130, right: 72, bottom: 143 });
});

test('a month is preceded by the last daily closes, unless days are missing', () => {
  const daily = Array.from({ length: 10 }, (_, day) => ({ time: day * DAY_MS, price: 100 + day }));
  const candles = [{ time: 7.5 * DAY_MS, price: 200 }, { time: 7.6 * DAY_MS, price: 201 }];
  // Each day is stamped at its start but closed at its end.
  assert.deepEqual(withDailyLeadIn(candles, daily).slice(0, -2), [
    { time: 5 * DAY_MS, price: 104 }, { time: 6 * DAY_MS, price: 105 }, { time: 7 * DAY_MS, price: 106 },
  ]);
  assert.equal(withDailyLeadIn(candles, daily.slice(0, 5)), candles);
  assert.equal(withDailyLeadIn(candles, []), candles);
});
