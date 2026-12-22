const KRAKEN_API = 'https://api.kraken.com/0/public';

export interface KrakenFetchOptions {
  signal?: AbortSignal;
  timeoutMs?: number;
}

/** Fetch a Kraken public endpoint and validate its `{ error, result }` envelope. */
export async function fetchKrakenResult(path: string, { signal, timeoutMs = 12_000 }: KrakenFetchOptions = {}): Promise<Record<string, unknown>> {
  const timeout = AbortSignal.timeout(timeoutMs);
  const response = await fetch(`${KRAKEN_API}/${path}`, {
    signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    cache: 'no-store',
  });
  if (!response.ok) throw new Error(`Price API: ${response.status}`);
  const body = await response.json();
  if (!Array.isArray(body.error) || body.error.length || !body.result || typeof body.result !== 'object') {
    throw new Error('Invalid price response');
  }
  return body.result as Record<string, unknown>;
}

/** Fetch the latest trade price for a Kraken pair (e.g. `XBTUSD`, `PAXGUSD`). */
export async function fetchKrakenTickerPrice(pair: string, options?: KrakenFetchOptions): Promise<number> {
  const result = await fetchKrakenResult(`Ticker?pair=${encodeURIComponent(pair)}`, options);
  const entry = Object.values(result)[0] as { c?: string[] } | undefined;
  const price = Number(entry?.c?.[0]);
  if (!Number.isFinite(price) || price <= 0) throw new Error('Missing ticker price');
  return price;
}

/** Fetch Kraken OHLC candle data for a pair and minute interval. */
export function fetchKrakenOhlc(pair: string, interval: number, since?: number, options?: KrakenFetchOptions): Promise<Record<string, unknown>> {
  const query = `OHLC?pair=${encodeURIComponent(pair)}&interval=${interval}${since !== undefined ? `&since=${since}` : ''}`;
  return fetchKrakenResult(query, options);
}
