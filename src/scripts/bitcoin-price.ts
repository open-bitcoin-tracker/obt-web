import { DAY_MS, PRICE_CHART_BOTTOM_ROOM, PRICE_CHART_CLIP_LEFT, PRICE_CHART_INSET, PRICE_CHART_TOP_ROOM, chartPaths, chartPositions, extremeIndices, liveViewport, mergeHistory, nearestHistoryIndex, parseHistory, snapToExtreme, type ChartScale, type ChartViewport, type HistoryPoint } from '../lib/bitcoin-chart';
import { ChartMotion, type ChartScene } from '../lib/bitcoin-chart-motion';
import { LineMorph, LineSimplifier, linePoints, visibleLine } from '../lib/bitcoin-chart-line';
import { LABEL_GAP, labelRect, placeStartLabel, type LabelBounds, type LabelSide } from '../lib/bitcoin-chart-labels';
import { createPercentFormatter, createPriceChangeFormatter } from '../lib/bitcoin-price-change';
import type { TrackerCopy } from '../i18n/tracker';
import type { RangeCopy } from '../i18n/ranges';
import { candleWindow, historyForRange, parseCandles, stepRange, type BitcoinRange } from '../lib/bitcoin-range';
import { createRangePill } from './bitcoin-range-pill';
import { createRangeMenu } from './bitcoin-range-menu';
import { readRangePreferences, saveRangePreferences } from '../lib/bitcoin-range-preferences';
import { CurrencyRates, type Currency } from '../lib/bitcoin-currency';
import { bindCurrencySelect, readDisplayPreferences, saveDisplayPreferences } from '../lib/bitcoin-display-preferences';
import type { ChartSettingsCopy } from '../i18n/chart-settings';
import { subscribeBitcoinPrice, type PriceFeedState } from '../lib/bitcoin-live-price';
import { createCurrencyPicker } from '../lib/currency-picker';
import { placePriceCurrencyMenu } from '../lib/price-currency-menu';
import { createPriceTabTitle } from '../lib/price-tab-title';
import { createChartFullscreenControls } from '../lib/chart-fullscreen-controls';
import { createRollingNumber, type RollingNumber } from '../lib/rolling-number';
import { fetchKrakenOhlc } from '../lib/kraken';

const root = document.querySelector<HTMLElement>('[data-bitcoin-tracker]');
if (root) startTracker(root);

function startTracker(root: HTMLElement) {
  const t: TrackerCopy = JSON.parse(root.dataset.copy!);
  const r: RangeCopy = JSON.parse(root.dataset.rangeCopy!);
  const settingsCopy: ChartSettingsCopy = JSON.parse(root.dataset.settingsCopy!);
  const locale = root.dataset.locale || 'en';
  const priceEl = root.querySelector<HTMLElement>('[data-price]')!;
  const priceChangeEl = root.querySelector<HTMLElement>('[data-price-change]')!;
  // The price button sizes both the price and the currency code beside it from the character count.
  const priceSizer = root.querySelector<HTMLElement>('[data-price-currency-picker] [data-currency-trigger]') ?? priceEl;
  // Rolling digits draw over the real price text, which stays for layout, screen readers, and the tab title.
  const priceRoll = createRollingNumber(root.querySelector<HTMLElement>('[data-price-roll]'));
  if (priceRoll) priceSizer.setAttribute('data-price-rolling', '');
  let lastLive: { value: number; currency: Currency } | undefined;
  let showingLive = false;
  let rollDirection = 1;
  const display = readDisplayPreferences();
  let currency: Currency = display.currency;
  const formatPercent = createPercentFormatter(locale);
  let formatPriceChange = createPriceChangeFormatter(locale, currency);
  const chart = root.querySelector<SVGSVGElement>('[data-chart]')!;
  const line = root.querySelector<SVGPathElement>('[data-chart-line]')!;
  const revealRect = root.querySelector<SVGRectElement>('[data-chart-reveal]')!;
  const extremesEl = root.querySelector<HTMLElement>('[data-chart-extremes]')!;
  const extremeEls = { high: root.querySelector<HTMLElement>('[data-chart-extreme="high"]')!, low: root.querySelector<HTMLElement>('[data-chart-extreme="low"]')! };
  const startEl = root.querySelector<HTMLElement>('[data-chart-start]')!;
  const startMark = startEl.querySelector<HTMLElement>('.chart-extreme')!;
  const startValue = startEl.querySelector<HTMLElement>('[data-chart-extreme-value]')!;
  const plotClip = root.querySelector<SVGRectElement>('[data-chart-plot-clip]')!;
  const highLowToggle = root.querySelector<HTMLButtonElement>('[data-high-low-toggle]')!;
  const marker = root.querySelector<SVGGElement>('[data-chart-marker]')!;
  const lineBefore = root.querySelector<SVGPathElement>('[data-chart-line-before]')!;
  const markerLine = root.querySelector<SVGLineElement>('[data-chart-marker-line]')!;
  const latestDot = root.querySelector<SVGCircleElement>('[data-chart-latest-dot]')!;
  const markerPoint = root.querySelector<SVGGElement>('[data-chart-marker-point]')!;
  const markerWaves = root.querySelector<HTMLElement>('[data-chart-marker-waves]')!;
  const markerGradient = root.querySelector<SVGLinearGradientElement>('[data-chart-marker-gradient]')!;
  const historyStatus = root.querySelector<HTMLElement>('[data-history-status]')!;
  const chartLoading = root.querySelector<HTMLElement>('[data-chart-loading]')!;
  const loadingDescription = root.querySelector<HTMLElement>('[data-loading-description]')!;
  const moneyFormat = (code: Currency) => new Intl.NumberFormat(locale, { style: 'currency', currency: code, currencyDisplay: 'narrowSymbol', useGrouping: true, minimumFractionDigits: 0, maximumFractionDigits: 0 });
  let money = moneyFormat(currency);
  // Early history trades below one unit, where whole-unit rounding would show "$0"; keep two significant digits there.
  const historicMoney = (price: number) => price >= 1 ? money.format(price)
    : new Intl.NumberFormat(locale, { style: 'currency', currency, currencyDisplay: 'narrowSymbol', minimumSignificantDigits: 2, maximumSignificantDigits: 2 }).format(price);
  const date = new Intl.DateTimeFormat(locale, { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' });
  const dateTime = new Intl.DateTimeFormat(locale, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'UTC' });
  const rangeBar = root.querySelector<HTMLElement>('[data-range-bar]')!;
  const chartControls = root.querySelector<HTMLElement>('[data-chart-controls]')!;
  const settingsMenu = root.querySelector<HTMLDetailsElement>('[data-chart-settings]')!;
  const settingsTrigger = root.querySelector<HTMLElement>('[data-settings-trigger]')!;
  const currencySelect = root.querySelector<HTMLSelectElement>('[data-currency]')!;
  const currencyStatus = root.querySelector<HTMLElement>('[data-currency-status]')!;
  const scaleOptions = [...root.querySelectorAll<HTMLInputElement>('[data-scale-option]')];
  const preferences = readRangePreferences();
  const counts = preferences.counts;
  let selected: BitcoinRange = preferences.selected === 'all'
    ? { unit: 'all' }
    : { unit: preferences.selected, count: counts[preferences.selected] };
  let scale: ChartScale = display.chartScale;
  let highLow = display.showHighLow;
  const exchangeRates = new CurrencyRates();
  const historyStart = Number(root.dataset.historyStart);
  let currencyLoading = false;
  let currencyError: 'rates' | 'history' | undefined;
  const candles = new Map<number, { points: HistoryPoint[]; updated: number }>();
  const candleRequests = new Map<number, Promise<void>>();
  const candleErrors = new Set<number>();
  let historyError = false;

  let history: HistoryPoint[] = [];
  let livePoint: HistoryPoint | undefined;
  let priceFeedState: PriceFeedState = 'connecting';
  let plottedPoints: HistoryPoint[] = [];
  let plottedPositions: { x: number; y: number }[] = [];
  let selectionRatio: number | undefined;
  let activePointer: number | undefined;
  let stopped = false;
  let historyLoading = false;
  let paintFrame = 0;
  let motionFrame = 0;
  let plottedRangeKey = '';
  let liveFrame: { key: string; viewport: ChartViewport } | undefined;
  // The settled or moving curve last painted, and the inspected point its line passes through.
  let painted: { scene: ChartScene; width: number; height: number } | undefined;
  let paintedSelection = -1;
  const simplifier = new LineSimplifier();
  const morph = new LineMorph();
  const motion = new ChartMotion();
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const priceTabTitle = createPriceTabTitle(root);
  if (currency !== 'USD') clearLine();

  function clearLine() {
    painted = undefined;
    line.setAttribute('d', '');
    lineBefore.setAttribute('d', '');
  }

  // Long ranges leave prices out, but never those that carry a dot. A zoom glides to the line it ends on.
  function paintLine() {
    if (!painted) return;
    const { scene, width, height } = painted;
    const plotWidth = width - PRICE_CHART_INSET.left - PRICE_CHART_INSET.right;
    paintedSelection = selectionIndex();
    const moving = morph.next(motion, ({ points, viewport, scale }) => {
      const first = nearestHistoryIndex(points, viewport.start);
      const pinned = [first];
      // The plotted range is the tail of the curve.
      const offset = points.length - plottedPoints.length;
      if (plottedPoints.length && points[offset] === plottedPoints[0]) {
        const extremes = highLow ? extremeIndices(plottedPoints) : undefined;
        if (extremes) pinned.push(offset + extremes.high, offset + extremes.low);
        if (paintedSelection >= 0) pinned.push(offset + paintedSelection);
      }
      const kept = simplifier.indicesFor(points, scale, viewport.end - viewport.start, plotWidth);
      // The line starts at the range's first price, never at the ones before it.
      return linePoints(points, kept.filter(index => index > first), pinned);
    });
    // While zooming in, the rest can lie millions of pixels away.
    const drawn = visibleLine(moving, scene.viewport.start, scene.viewport.end);
    const path = (points: HistoryPoint[]) => chartPaths(points, width, height, scene.scale, scene.viewport, PRICE_CHART_INSET).line;
    // The line is faded up to the inspected point, leaving the stretch its change describes. That point is pinned above.
    const split = paintedSelection < 0 ? 0 : Math.max(drawn.indexOf(plottedPoints[paintedSelection]), 0);
    lineBefore.setAttribute('d', split ? path(drawn.slice(0, split + 1)) : '');
    line.setAttribute('d', path(drawn.slice(split)));
  }

  function rangeKey() {
    return selected.unit === 'all' ? 'all' : `${selected.unit}:${selected.count}`;
  }

  function paintMotion(now: number) {
    const scene = motion.sample(now);
    if (!scene) return;
    const { width, height } = chart.getBoundingClientRect();
    if (!width || !height) return;
    chart.setAttribute('viewBox', `0 0 ${width} ${height}`);
    plotClip.setAttribute('width', String(Math.max(width - PRICE_CHART_INSET.right - PRICE_CHART_CLIP_LEFT, 0)));
    if (!motion.animating) plottedPositions = chartPositions(plottedPoints, width, height, scene.scale, scene.viewport, PRICE_CHART_INSET);
    painted = { scene, width, height };
    paintLine();
    // A new line wipes in from the left.
    if (motion.revealed < 1) {
      revealRect.setAttribute('y', String(-height));
      revealRect.setAttribute('width', String(width * motion.revealed));
      revealRect.setAttribute('height', String(height * 3));
      line.setAttribute('clip-path', 'url(#price-reveal)');
    } else line.removeAttribute('clip-path');
    line.style.opacity = String(motion.opacity);
    chart.removeAttribute('data-chart-pending');
    markerLine.setAttribute('y2', String(height));
    markerGradient.setAttribute('y2', String(height));
    if (!motion.animating) {
      updatePriceDisplay();
    } else {
      // The resting dot would trail behind a moving curve, so it waits for the curve to settle.
      marker.setAttribute('visibility', 'hidden');
      markerWaves.hidden = true;
    }
    updateExtremes();
    if (motion.animating && !motionFrame && !document.hidden && !stopped) {
      motionFrame = requestAnimationFrame((time) => { motionFrame = 0; paintMotion(time); });
    }
  }

  function draw() {
    paintFrame = 0;
    const window = candleWindow(selected);
    const usdSource = window ? candles.get(window.interval)?.points ?? [] : history;
    const source = exchangeRates.convert(usdSource, currency) ?? [];
    const rate = exchangeRates.current(currency);
    const convertedLive = livePoint && rate ? { time: livePoint.time, price: livePoint.price * rate.rate } : undefined;
    const rangePoints = historyForRange(source, selected);
    const lastTime = rangePoints.at(-1)?.time;
    const maxGap = window ? window.interval * 60_000 * 2 : 2 * DAY_MS;
    const points = lastTime !== undefined && convertedLive && convertedLive.time >= lastTime && convertedLive.time - lastTime < maxGap ? [...rangePoints, convertedLive] : rangePoints;
    const currencyPending = currencyLoading && (!source.length || !rate);
    const loading = (window ? candleRequests.has(window.interval) && !usdSource.length : !history.length && !historyError) || currencyPending;
    const unavailable = window ? candleErrors.has(window.interval) : historyError;
    chart.setAttribute('aria-busy', String(loading));
    chartLoading.hidden = !loading;
    const loadingMessage = currencyPending ? settingsCopy.fxLoading : r.loading;
    if (loadingDescription.textContent !== loadingMessage) loadingDescription.textContent = loadingMessage;
    historyStatus.hidden = loading || !unavailable;
    historyStatus.textContent = window ? r.unavailable : t.history;
    const label = rangeLabel(selected);
    const formatter = window ? dateTime : date;
    const period = points.length ? `${formatter.format(points[0].time)} — ${formatter.format(points.at(-1)!.time)}` : loading ? r.loading : r.unavailable;
    const scaleLabel = scale === 'logarithmic' ? t.scale : t.linearScale;
    chart.setAttribute('aria-label', `${t.price} (${currency}) — ${scaleLabel}`);
    const extremes = highLow ? extremeIndices(points) : undefined;
    const extremesText = extremes ? ` ${settingsCopy.high}: ${historicMoney(points[extremes.high].price)}. ${settingsCopy.low}: ${historicMoney(points[extremes.low].price)}.` : '';
    root.querySelector<SVGDescElement>('[data-chart-description]')!.textContent = `${label}: ${period}. ${scaleLabel}. ${currency}.${extremesText}`;
    updateCurrencyStatus();
    // Keep the outgoing curve while a new candle interval is loading.
    if (loading && points.length < 2) return;
    plottedPoints = points;
    plottedRangeKey = rangeKey();
    if (points.length < 2) {
      motion.clear();
      clearLine();
      plottedPositions = [];
      updateExtremes();
    } else {
      // Long ranges share the full curve; only the camera window changes.
      const renderPoints = points.at(-1) === convertedLive ? [...source, convertedLive!] : source;
      const now = performance.now();
      // Frame the history, not the live tick, so the curve holds still as the live price moves.
      const live = points.at(-1) === convertedLive ? convertedLive : undefined;
      const { width, height } = chart.getBoundingClientRect();
      const frameKey = `${plottedRangeKey}|${currency}|${scale}|${window?.interval ?? 'daily'}|${rangePoints[0].time}|${rangePoints.at(-1)!.time}|${rangePoints.length}|${width}x${height}`;
      const fit = { height, topRoom: PRICE_CHART_TOP_ROOM, bottomRoom: PRICE_CHART_BOTTOM_ROOM };
      const viewport = live && rangePoints.length >= 2
        ? liveViewport(rangePoints, live, scale, liveFrame?.key === frameKey ? liveFrame.viewport : undefined, fit)
        : liveViewport(points, undefined, scale, undefined, fit);
      liveFrame = { key: frameKey, viewport };
      motion.update({ points: renderPoints, viewport, scale, rangeKey: plottedRangeKey }, now, reduceMotion.matches || document.hidden);
      paintMotion(now);
    }
    updatePriceDisplay();
  }

  // Label the visible range's high and low once the curve has settled; hide them while it moves or draws in.
  function curveSettled() {
    return !motion.animating && plottedRangeKey === rangeKey() && plottedPoints.length >= 2 && plottedPositions.length === plottedPoints.length;
  }

  // Place a price over or under its point, and return the box it takes.
  function placeLabel(mark: HTMLElement, value: HTMLElement, position: { x: number; y: number }, side: LabelSide, bounds: LabelBounds, gap = LABEL_GAP) {
    mark.style.transform = `translate(${position.x}px, ${position.y}px)`;
    mark.dataset.side = side;
    const rect = labelRect(position, side, value.offsetWidth || 0, value.offsetHeight || 0, bounds, gap);
    value.style.left = `${rect.left - position.x}px`;
    value.style.setProperty('--label-gap', `${gap}px`);
    return rect;
  }

  function setLabelText(value: HTMLElement, text: string) {
    if (value.textContent !== text) value.textContent = text;
  }

  // The marker's dot takes the place of a labelled point's own.
  let markedIndex = -1;
  function hideMarkedDot() {
    for (const mark of [startMark, extremeEls.high, extremeEls.low]) mark.dataset.marked = String(mark.dataset.index === String(markedIndex));
  }

  function updateExtremes() {
    const { width, height } = curveSettled() && painted ? painted : { width: 0, height: 0 };
    const extremes = highLow && width ? extremeIndices(plottedPoints) : undefined;
    extremesEl.dataset.visible = String(Boolean(extremes));
    startEl.dataset.visible = String(Boolean(width));
    if (!width) return;
    const bounds = { left: PRICE_CHART_INSET.left + 8, right: width - PRICE_CHART_INSET.right - 8, height };
    const others = [];
    if (extremes) {
      for (const kind of ['high', 'low'] as const) {
        const index = extremes[kind];
        const value = extremeEls[kind].querySelector<HTMLElement>('[data-chart-extreme-value]')!;
        setLabelText(value, historicMoney(plottedPoints[index].price));
        const rect = placeLabel(extremeEls[kind], value, plottedPositions[index], kind === 'high' ? 'above' : 'below', bounds);
        // When the range opens at its high or low, the start already shows that price and dot.
        extremeEls[kind].dataset.covered = String(index === 0);
        extremeEls[kind].dataset.index = String(index);
        if (index !== 0) others.push(rect);
      }
    }
    setLabelText(startValue, historicMoney(plottedPoints[0].price));
    const spot = placeStartLabel({ positions: plottedPositions, extremes, others, width: startValue.offsetWidth || 0, height: startValue.offsetHeight || 0, bounds });
    // A start whose price finds no room shows no dot either.
    startMark.dataset.covered = String(!spot);
    placeLabel(startMark, startValue, plottedPositions[0], spot?.side ?? 'above', bounds, spot?.gap);
    startMark.dataset.index = '0';
    hideMarkedDot();
  }

  function selectionIndex() {
    if (selectionRatio === undefined || plottedPoints.length < 2 || motion.animating || plottedRangeKey !== rangeKey()) return -1;
    const start = plottedPoints[0].time;
    const end = plottedPoints.at(-1)!.time;
    return nearestHistoryIndex(plottedPoints, start + selectionRatio * (end - start));
  }

  function showMarker(index: number, inspecting: boolean) {
    const position = plottedPositions[index];
    markedIndex = index;
    hideMarkedDot();
    markerLine.setAttribute('x1', String(position.x));
    markerLine.setAttribute('x2', String(position.x));
    // At rest the dot alone marks the latest price; the guide line belongs to inspection.
    markerLine.setAttribute('visibility', inspecting ? 'inherit' : 'hidden');
    // Meanwhile a small dot keeps the latest price marked.
    const latest = plottedPositions.at(-1)!;
    latestDot.setAttribute('cx', String(latest.x));
    latestDot.setAttribute('cy', String(latest.y));
    latestDot.setAttribute('visibility', inspecting ? 'inherit' : 'hidden');
    markerPoint.setAttribute('transform', `translate(${position.x} ${position.y})`);
    markerWaves.style.transform = `translate3d(${position.x}px, ${position.y}px, 0)`;
    // Reduced motion keeps the resting dot still; the waves only answer inspection.
    markerWaves.hidden = document.hidden || (!inspecting && reduceMotion.matches);
    marker.setAttribute('visibility', 'visible');
  }

  function livePrice() {
    const rate = exchangeRates.current(currency);
    return livePoint && rate ? livePoint.price * rate.rate : undefined;
  }

  function updatePriceDisplay() {
    const index = selectionIndex();
    const point = plottedPoints[index];
    if (index !== paintedSelection) paintLine();
    if (point && plottedPositions[index]) {
      showMarker(index, true);
      setPriceText(historicMoney(point.price));
      showingLive = false;
      priceEl.removeAttribute('aria-label');
      const formatter = candleWindow(selected) ? dateTime : date;
      const time = `${formatter.format(point.time)}${candleWindow(selected) ? ' UTC' : ''}`;
      const now = livePrice();
      // As in the app; without a live price, or with the same one, there is no change to show.
      priceChangeEl.textContent = now === undefined || point.price <= 0 || now === point.price ? time
        : `${time} · ${t.changeSince.replace('{change}', formatPercent((now / point.price - 1) * 100))}`;
      return;
    }
    // Without inspection, the dot rests on the latest point, the one the headline price belongs to.
    if (curveSettled()) showMarker(plottedPositions.length - 1, false);
    else {
      marker.setAttribute('visibility', 'hidden');
      markerWaves.hidden = true;
    }
    const live = livePrice();
    // Like the app, live ticks roll in the price's direction; the first price, a currency change,
    // and returning from chart inspection snap instead.
    const rolls = live !== undefined && lastLive !== undefined && lastLive.currency === currency && showingLive && !reduceMotion.matches;
    if (live !== undefined && lastLive !== undefined && live !== lastLive.value) rollDirection = live > lastLive.value ? 1 : -1;
    lastLive = live === undefined ? undefined : { value: live, currency };
    showingLive = true;
    const liveText = live !== undefined ? money.format(live) : '—';
    setPriceText(liveText, { direction: rollDirection, animate: rolls });
    priceSizer.style.setProperty('--price-live-chars', String([...liveText].length));
    if (live !== undefined) priceEl.removeAttribute('aria-label');
    else priceEl.setAttribute('aria-label', t.unavailable);
    // All starts near zero, so its change would just repeat the current price.
    priceChangeEl.textContent = selected.unit === 'all' ? '' : formatPriceChange(plottedPoints);
  }

  function updatePageTitle(immediate = false) {
    const rate = exchangeRates.current(currency);
    // Historical selections and unavailable/stale feeds must not become a live tab price.
    priceTabTitle.update(!stopped && priceFeedState === 'live' && livePoint && rate
      ? money.format(livePoint.price * rate.rate)
      : undefined, immediate);
  }

  function clearSelection() {
    selectionRatio = undefined;
    updatePriceDisplay();
  }

  function setPriceText(value: string, roll: Parameters<RollingNumber['set']>[1] = { animate: false }) {
    priceEl.textContent = value;
    priceRoll?.set(value, roll);
    priceSizer.style.setProperty('--price-chars', String([...value].length));
    // Currencies without a symbol (CHF) already show their code in the price, so the label keeps only its chevron.
    priceSizer.dataset.codeInPrice = String(value.includes(currency));
  }

  function selectAtPointer(event: PointerEvent) {
    if (motion.animating || plottedRangeKey !== rangeKey()) return;
    const bounds = chart.getBoundingClientRect();
    if (!bounds.width) return;
    const plotWidth = Math.max(bounds.width - PRICE_CHART_INSET.left - PRICE_CHART_INSET.right, 1);
    const x = event.clientX - bounds.left;
    const extremes = highLow ? extremeIndices(plottedPoints) : undefined;
    const snapped = extremes && snapToExtreme(x, plottedPositions, extremes);
    selectionRatio = Math.max(0, Math.min(1, ((snapped === undefined ? x : plottedPositions[snapped].x) - PRICE_CHART_INSET.left) / plotWidth));
    updatePriceDisplay();
  }

  chart.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    activePointer = event.pointerId;
    chart.setPointerCapture(event.pointerId);
    selectAtPointer(event);
  });
  // Mice and pens inspect on hover; touch inspects only while pressed so page gestures stay free.
  const hovers = (event: PointerEvent) => event.pointerType === 'mouse' || event.pointerType === 'pen';
  chart.addEventListener('pointermove', (event) => {
    if (event.pointerId === activePointer || (activePointer === undefined && event.isPrimary && hovers(event))) selectAtPointer(event);
  });
  chart.addEventListener('pointerleave', () => {
    if (activePointer === undefined) clearSelection();
  });
  chart.addEventListener('pointerup', (event) => {
    if (event.pointerId !== activePointer) return;
    activePointer = undefined;
    chart.releasePointerCapture(event.pointerId);
    // A hovering pointer is still over the chart, so keep showing the point beneath it.
    if (!hovers(event)) clearSelection();
  });
  chart.addEventListener('lostpointercapture', () => {
    if (activePointer !== undefined) { activePointer = undefined; clearSelection(); }
  });
  chart.addEventListener('pointercancel', () => { activePointer = undefined; clearSelection(); });
  chart.addEventListener('blur', clearSelection);
  chart.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') { clearSelection(); return; }
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key) || plottedPoints.length < 2 || motion.animating || plottedRangeKey !== rangeKey()) return;
    event.preventDefault();
    const current = selectionIndex();
    const index = event.key === 'Home' ? 0 : event.key === 'End' ? plottedPoints.length - 1
      : current < 0 ? (event.key === 'ArrowLeft' ? plottedPoints.length - 1 : 0)
      : Math.max(0, Math.min(plottedPoints.length - 1, current + (event.key === 'ArrowLeft' ? -1 : 1)));
    const start = plottedPoints[0].time;
    selectionRatio = (plottedPoints[index].time - start) / Math.max(plottedPoints.at(-1)!.time - start, 1);
    updatePriceDisplay();
  });

  function rangeLabel(range: BitcoinRange) {
    if (range.unit === 'all') return t.all;
    return new Intl.NumberFormat(locale, { style: 'unit', unit: range.unit, unitDisplay: 'long' }).format(range.count);
  }

  function updateRangeBar() {
    for (const slot of rangeBar.querySelectorAll<HTMLElement>('[data-range-slot]')) {
      const unit = slot.dataset.rangeSlot as BitcoinRange['unit'];
      const active = selected.unit === unit;
      slot.dataset.selected = String(active);
      const button = slot.querySelector<HTMLButtonElement>('[data-range-select]')!;
      button.setAttribute('aria-pressed', String(active));
      button.setAttribute('aria-label', rangeLabel(unit === 'all' ? { unit } : { unit, count: counts[unit] }));
      if (unit === 'all') continue;
      // The selected slot opens its length menu, as in the app.
      if (active) {
        button.setAttribute('aria-haspopup', 'listbox');
        button.setAttribute('aria-controls', 'range-menu');
        button.setAttribute('aria-expanded', String(rangeMenu.isOpen));
      } else {
        button.removeAttribute('aria-haspopup');
        button.removeAttribute('aria-controls');
        button.removeAttribute('aria-expanded');
      }
      button.querySelector<HTMLElement>('[data-range-label]')!.textContent = `${counts[unit]}${r.suffixes[unit]}`;
      for (const stepButton of slot.querySelectorAll<HTMLButtonElement>('[data-range-step]')) {
        const step = Number(stepButton.dataset.rangeStep);
        const next = rangeLabel({ unit, count: stepRange(unit, counts[unit], step) });
        stepButton.setAttribute('aria-label', `${step > 0 ? r.increase : r.decrease}: ${next}`);
        stepButton.tabIndex = active ? 0 : -1;
        stepButton.setAttribute('aria-hidden', String(!active));
      }
    }
    rangePill.select(selected.unit);
  }

  function selectRange(unit: BitcoinRange['unit']) {
    rangeMenu.close();
    clearSelection();
    selected = unit === 'all' ? { unit } : { unit, count: counts[unit] };
    saveRangePreferences({ counts, selected: unit });
    updateRangeBar();
    void refreshCandles();
    scheduleDraw();
  }

  const rangeMenu = createRangeMenu(chartControls, (unit, count) => {
    counts[unit] = count;
    selectRange(unit);
  });
  const rangePill = createRangePill(rangeBar, selectRange, (unit, step) => {
    counts[unit] = stepRange(unit, counts[unit], step);
    selectRange(unit);
  }, (unit, button) => rangeMenu.open(button, unit, counts[unit]));
  rangeBar.addEventListener('click', (event) => {
    const button = (event.target as Element).closest<HTMLButtonElement>('button');
    if (!button) return;
    const unit = button.closest<HTMLElement>('[data-range-slot]')!.dataset.rangeSlot as BitcoinRange['unit'];
    if (button.dataset.rangeStep && unit !== 'all') {
      counts[unit] = stepRange(unit, counts[unit], Number(button.dataset.rangeStep));
    } else if (unit !== 'all' && selected.unit === unit) {
      rangeMenu.toggle(button, unit, counts[unit]);
      return;
    }
    selectRange(unit);
  });
  rangeBar.addEventListener('keydown', (event) => {
    const button = (event.target as Element).closest<HTMLButtonElement>('[data-range-select]');
    const unit = button?.dataset.rangeSelect as BitcoinRange['unit'] | undefined;
    if (!unit || unit === 'all' || selected.unit !== unit || !['ArrowUp', 'ArrowDown'].includes(event.key)) return;
    event.preventDefault();
    counts[unit] = stepRange(unit, counts[unit], event.key === 'ArrowUp' ? 1 : -1);
    selectRange(unit);
  });
  updateRangeBar();
  chartControls.hidden = false;
  void refreshCandles();

  function closeSettings() {
    settingsMenu.open = false;
    settingsTrigger.focus({ preventScroll: true });
  }
  for (const option of scaleOptions) {
    option.checked = option.value === scale;
    option.addEventListener('change', () => {
      if (!option.checked || (option.value !== 'logarithmic' && option.value !== 'linear')) return;
      clearSelection();
      scale = option.value;
      saveDisplayPreferences({ chartScale: scale, currency, showHighLow: highLow });
      scheduleDraw();
    });
  }
  highLowToggle.setAttribute('aria-checked', String(highLow));
  highLowToggle.addEventListener('click', () => {
    highLow = !highLow;
    highLowToggle.setAttribute('aria-checked', String(highLow));
    saveDisplayPreferences({ chartScale: scale, currency, showHighLow: highLow });
    updateExtremes();
    scheduleDraw();
  });
  const stopCurrency = bindCurrencySelect(currencySelect, (next) => {
    clearSelection();
    currency = next;
    money = moneyFormat(next);
    formatPriceChange = createPriceChangeFormatter(locale, currency);
    currencyError = undefined;
    currencyLoading = false;
    // Discard the old currency's scene immediately, including under reduced motion.
    motion.clear();
    plottedPoints = [];
    plottedPositions = [];
    clearLine();
    updateExtremes();
    void refreshCurrency();
    updatePriceDisplay();
    updatePageTitle(true);
    updateCurrencyStatus();
    scheduleDraw();
  }, currency);
  const priceCurrency = root.querySelector<HTMLElement>('[data-price-currency-picker]')!;
  const priceCurrencyPicker = createCurrencyPicker(priceCurrency, currencySelect, { wrapper: priceCurrency });
  // Open the currency menu from its chevron rather than the far edge of the price.
  const priceCurrencyMenu = priceCurrency.querySelector<HTMLElement>('[data-currency-list]')!;
  function placePriceMenu() {
    if (priceCurrencyMenu.hidden) return;
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    const picker = priceCurrency.getBoundingClientRect();
    const code = priceCurrency.querySelector<HTMLElement>('.currency-code')!.getBoundingClientRect();
    const placement = placePriceCurrencyMenu({
      pickerLeft: picker.left,
      pickerTop: picker.top,
      priceRight: priceEl.getBoundingClientRect().right,
      codeLeft: code.left,
      codeBottom: code.bottom,
      triggerBottom: priceSizer.getBoundingClientRect().bottom,
      menuWidth: priceCurrencyMenu.offsetWidth,
      viewportWidth: document.documentElement.clientWidth,
      viewportHeight: window.innerHeight,
      gutter: parseFloat(getComputedStyle(priceCurrency.closest('.price-header')!).paddingLeft) || rem,
      gap: .5 * rem,
      bottomRoom: 5 * rem,
      maxHeight: 30 * rem,
    });
    priceCurrencyMenu.style.left = `${placement.left}px`;
    priceCurrencyMenu.style.top = `${placement.top}px`;
    priceCurrencyMenu.style.maxHeight = `${placement.maxHeight}px`;
  }
  priceCurrency.addEventListener('currencytoggle', placePriceMenu);
  window.addEventListener('resize', placePriceMenu);
  settingsMenu.addEventListener('keydown', (event) => {
    if (!event.defaultPrevented && event.key === 'Escape' && settingsMenu.open) {
      event.preventDefault();
      closeSettings();
    }
  });
  document.addEventListener('click', (event) => {
    if (settingsMenu.open && !settingsMenu.contains(event.target as Node)) settingsMenu.open = false;
  });
  document.addEventListener('focusin', (event) => {
    if (settingsMenu.open && !settingsMenu.contains(event.target as Node)) settingsMenu.open = false;
  });

  // Price-only view: just the live price, centred and large. It uses browser fullscreen where available,
  // and leaving fullscreen (or pressing Escape, or the exit button) returns to the chart.
  const priceOnlyEnter = root.querySelector<HTMLButtonElement>('[data-price-only-enter]')!;
  const priceOnlyExit = root.querySelector<HTMLButtonElement>('[data-price-only-exit]')!;
  let priceOnly = false;
  let priceOnlyFullscreen = false;
  const fullscreenControls = createChartFullscreenControls(root, { isActive: () => priceOnly });
  // Like the app's full-screen price, the view keeps the screen awake. Browsers drop the lock when
  // the page is hidden, so it is requested again on return; unsupported or refused requests are ignored.
  let wakeLock: WakeLockSentinel | undefined;
  let wakeLockPending = false;
  async function holdWakeLock() {
    if (!priceOnly || document.hidden || wakeLock || wakeLockPending || !navigator.wakeLock) return;
    wakeLockPending = true;
    try {
      const lock = await navigator.wakeLock.request('screen');
      if (!priceOnly || stopped) { void lock.release().catch(() => {}); return; }
      wakeLock = lock;
      lock.addEventListener('release', () => { if (wakeLock === lock) wakeLock = undefined; });
    } catch { /* The view still works; the screen may simply dim. */ }
    finally { wakeLockPending = false; }
  }
  function releaseWakeLock() {
    const lock = wakeLock;
    wakeLock = undefined;
    void lock?.release().catch(() => {});
  }
  function onPriceOnlyVisibility() {
    if (!document.hidden) void holdWakeLock();
  }
  function setPriceOnly(next: boolean) {
    if (next === priceOnly) return;
    priceOnly = next;
    if (next) {
      settingsMenu.open = false;
      rangeMenu.close();
      clearSelection();
      root.setAttribute('data-price-only', '');
    } else root.removeAttribute('data-price-only');
    priceOnlyExit.hidden = !next;
    // The price is display-only here; keep its currency menu out of reach.
    priceSizer.tabIndex = next ? -1 : 0;
    fullscreenControls.refresh();
    if (next) {
      priceOnlyExit.focus({ preventScroll: true });
      void holdWakeLock();
      if (document.fullscreenEnabled && !document.fullscreenElement) {
        document.documentElement.requestFullscreen()
          .then(() => {
            if (!priceOnly) { void document.exitFullscreen(); return; }
            priceOnlyFullscreen = true;
            // Phones and tablets that allow it stay in landscape; others get the sideways layout in portrait.
            void (window.screen?.orientation as (ScreenOrientation & { lock?: (orientation: string) => Promise<void> }) | undefined)?.lock?.('landscape').catch(() => {});
          })
          .catch(() => { /* The in-page view works without fullscreen. */ });
      }
    } else {
      releaseWakeLock();
      window.screen?.orientation?.unlock?.();
      if (priceOnlyFullscreen && document.fullscreenElement) void document.exitFullscreen().catch(() => {});
      priceOnlyFullscreen = false;
      settingsTrigger.focus({ preventScroll: true });
      scheduleDraw();
    }
  }
  function onPriceOnlyFullscreenChange() {
    if (priceOnlyFullscreen && !document.fullscreenElement) { priceOnlyFullscreen = false; setPriceOnly(false); }
  }
  function onPriceOnlyKeyDown(event: KeyboardEvent) {
    if (priceOnly && event.key === 'Escape') { event.preventDefault(); setPriceOnly(false); }
  }
  function onPriceOnlyPointerDown(event: PointerEvent) {
    // Touch never hovers, so a tap brings back the exit button.
    if (priceOnly && event.pointerType === 'touch') fullscreenControls.reveal();
  }
  priceOnlyEnter.addEventListener('click', () => setPriceOnly(true));
  priceOnlyExit.addEventListener('click', () => setPriceOnly(false));
  document.addEventListener('fullscreenchange', onPriceOnlyFullscreenChange);
  document.addEventListener('keydown', onPriceOnlyKeyDown);
  document.addEventListener('visibilitychange', onPriceOnlyVisibility);
  window.addEventListener('pointerdown', onPriceOnlyPointerDown);

  function updateCurrencyStatus() {
    const rate = exchangeRates.current(currency);
    const window = candleWindow(selected);
    const source = window ? candles.get(window.interval)?.points ?? [] : history;
    const missingHistory = source.length > 0 && !exchangeRates.convert(source, currency);
    const unavailable = currency !== 'USD' && (!rate || currencyError || missingHistory);
    currencyStatus.hidden = currency === 'USD' || currencyLoading || !unavailable;
    currencyStatus.textContent = !rate || currencyError === 'rates' ? settingsCopy.fxUnavailable : settingsCopy.fxHistoryUnavailable;
  }

  async function refreshCurrency() {
    if (stopped || document.hidden || !exchangeRates.needsRefresh(currency)) return;
    const target = currency;
    currencyLoading = true;
    currencyError = undefined;
    updateCurrencyStatus();
    const requests = [
      exchangeRates.refreshLatest().finally(() => { if (!stopped && target === currency) { updatePageTitle(); updatePriceDisplay(); scheduleDraw(); } }),
      exchangeRates.refreshHistory(target, historyStart),
    ];
    const results = await Promise.allSettled(requests);
    if (stopped || target !== currency) return;
    currencyLoading = false;
    currencyError = results[0].status === 'rejected' ? 'rates' : results[1].status === 'rejected' ? 'history' : undefined;
    updateCurrencyStatus();
    scheduleDraw();
  }

  function scheduleDraw() {
    if (!paintFrame && !stopped && !document.hidden) paintFrame = requestAnimationFrame(draw);
  }

  function onMotionPreferenceChange() {
    if (reduceMotion.matches) {
      motion.finish();
      cancelAnimationFrame(motionFrame);
      motionFrame = 0;
      paintMotion(performance.now());
    }
  }
  reduceMotion.addEventListener('change', onMotionPreferenceChange);

  async function refreshCandles(force = false) {
    const window = candleWindow(selected);
    if (!window || stopped || document.hidden) return;
    const { interval } = window;
    const cached = candles.get(interval);
    if (!force && cached && Date.now() - cached.updated < 60_000) return;
    if (candleRequests.has(interval)) return candleRequests.get(interval);
    const request = (async () => {
      try {
        const result = await fetchKrakenOhlc('XBTUSD', interval);
        candles.set(interval, { points: parseCandles(result), updated: Date.now() });
        candleErrors.delete(interval);
      } catch {
        candleErrors.add(interval);
      } finally {
        candleRequests.delete(interval);
        scheduleDraw();
      }
    })();
    candleRequests.set(interval, request);
    scheduleDraw();
    return request;
  }

  async function refreshHistory() {
    if (historyLoading || stopped || document.hidden) return;
    historyLoading = true;
    try {
      const result = await fetchKrakenOhlc('XBTUSD', 1440);
      const recent = parseCandles(result);
      // Never draw an invented straight connector if the bundled CSV is too old.
      const hasGap = recent[0].time > history.at(-1)!.time + DAY_MS;
      if (hasGap) throw new Error('Historical data needs updating');
      history = mergeHistory(history, recent);
      historyError = false;
    } catch {
      historyError = true;
    } finally {
      historyLoading = false;
      scheduleDraw();
    }
  }

  const resizeObserver = new ResizeObserver(scheduleDraw);
  resizeObserver.observe(chart);
  // Bundled data is also rendered at build time, so the chart works before JS.
  void (async () => {
    try {
      const response = await fetch('/data/btc-history.csv');
      if (!response.ok) throw new Error('History unavailable');
      history = parseHistory(await response.text());
      scheduleDraw();
      await refreshHistory();
    } catch { historyError = true; scheduleDraw(); }
  })();

  const stopPriceFeed = subscribeBitcoinPrice({
    keepAliveWhenHidden: () => priceTabTitle.enabled,
    onPrice(point) {
      livePoint = point;
      updatePageTitle();
      if (!document.hidden) { updatePriceDisplay(); scheduleDraw(); }
    },
    onState(state) { priceFeedState = state; if (state !== 'live') updatePageTitle(); },
  });
  void refreshCurrency();
  let timers: ReturnType<typeof setInterval>[] = [];
  function stopTimers() {
    timers.forEach(clearInterval);
    timers = [];
  }
  function startTimers() {
    if (timers.length || stopped || document.hidden) return;
    timers = [
      setInterval(() => { if (history.length) void refreshHistory(); }, 900_000),
      setInterval(() => { void refreshCandles(); void refreshCurrency(); }, 60_000),
    ];
  }
  startTimers();

  window.addEventListener('online', () => { if (history.length) void refreshHistory(); void refreshCandles(); void refreshCurrency(); });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      stopTimers();
      cancelAnimationFrame(paintFrame);
      paintFrame = 0;
      markerWaves.hidden = true;
      motion.finish();
      cancelAnimationFrame(motionFrame);
      motionFrame = 0;
    } else if (!stopped) { startTimers(); scheduleDraw(); if (history.length) void refreshHistory(); void refreshCandles(true); void refreshCurrency(); }
  });
  window.addEventListener('pagehide', () => {
    stopped = true;
    stopCurrency();
    priceTabTitle.destroy();
    resizeObserver.disconnect();
    cancelAnimationFrame(paintFrame);
    cancelAnimationFrame(motionFrame);
    reduceMotion.removeEventListener('change', onMotionPreferenceChange);
    rangePill.destroy();
    rangeMenu.destroy();
    priceCurrencyPicker.destroy();
    window.removeEventListener('resize', placePriceMenu);
    document.removeEventListener('fullscreenchange', onPriceOnlyFullscreenChange);
    document.removeEventListener('keydown', onPriceOnlyKeyDown);
    document.removeEventListener('visibilitychange', onPriceOnlyVisibility);
    releaseWakeLock();
    window.removeEventListener('pointerdown', onPriceOnlyPointerDown);
    fullscreenControls.destroy();
    stopTimers();
    stopPriceFeed();
  });
  window.addEventListener('pageshow', (event) => { if (event.persisted) window.location.reload(); });
}
