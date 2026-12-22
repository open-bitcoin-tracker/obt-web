import assert from 'node:assert/strict';
import { test } from 'node:test';
import { browserModule } from './support/browser-module.ts';

test('Kraken helpers validate responses, extract ticker prices, and build OHLC URLs', async () => {
  const calls: { url: string; cache?: string }[] = [];
  let nextResponse: { ok: boolean; status?: number; body?: unknown } = { ok: true, body: { error: [], result: { XXBTZUSD: { c: ['91234.5', '0.1'] } } } };
  const kraken = browserModule('lib/kraken', {
    AbortSignal,
    fetch: async (url: string, init: { cache?: string }) => {
      calls.push({ url, cache: init.cache });
      return { ok: nextResponse.ok, status: nextResponse.status ?? 200, json: async () => nextResponse.body };
    },
  });

  assert.equal(await kraken.fetchKrakenTickerPrice('XBTUSD'), 91234.5);
  assert.equal(calls[0].url, 'https://api.kraken.com/0/public/Ticker?pair=XBTUSD');
  assert.equal(calls[0].cache, 'no-store');

  nextResponse = { ok: true, body: { error: [], result: { XXBTZUSD: [[1, '100']] } } };
  const ohlc = await kraken.fetchKrakenOhlc('XBTUSD', 1440, 1700000000);
  assert.deepEqual(ohlc, { XXBTZUSD: [[1, '100']] });
  assert.equal(calls[1].url, 'https://api.kraken.com/0/public/OHLC?pair=XBTUSD&interval=1440&since=1700000000');

  nextResponse = { ok: false, status: 503 };
  await assert.rejects(() => kraken.fetchKrakenTickerPrice('XBTUSD'), /Price API: 503/);

  nextResponse = { ok: true, body: { error: ['EGeneral:Temporary lockout'], result: {} } };
  await assert.rejects(() => kraken.fetchKrakenTickerPrice('XBTUSD'), /Invalid price response/);

  nextResponse = { ok: true, body: { error: [], result: { XXBTZUSD: { c: ['0'] } } } };
  await assert.rejects(() => kraken.fetchKrakenTickerPrice('XBTUSD'), /Missing ticker price/);
});
