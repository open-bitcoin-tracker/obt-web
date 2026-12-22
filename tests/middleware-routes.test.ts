import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { onRequest, PAGE_PATHS } from '../functions/_middleware.js';

function discoverPageRoutes(dir: string, root = dir): string[] {
  const routes: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === '[lang]') continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      routes.push(...discoverPageRoutes(full, root));
    } else if (entry.name.endsWith('.astro')) {
      const rel = relative(root, full).replace(/\\/g, '/').replace(/\.astro$/, '');
      routes.push(rel === 'index' ? '' : rel.replace(/\/index$/, ''));
    }
  }
  return routes.sort();
}

test('Cloudflare language middleware covers every English page route', () => {
  const pagesDir = fileURLToPath(new URL('../src/pages', import.meta.url));
  const discovered = discoverPageRoutes(pagesDir);
  assert.deepEqual([...PAGE_PATHS].sort(), discovered);
});

test('Cloudflare language middleware redirects newly covered routes for non-English visitors', async () => {
  for (const path of ['/halving-cycles/', '/global-wealth/']) {
    const request = new Request(`https://openbitcointracker.com${path}`, {
      headers: { 'Accept-Language': 'es-ES,es;q=0.9,en;q=0.8' },
    });
    const response = await onRequest({
      request,
      next: async () => new Response('en'),
    });
    assert.equal(response.status, 302);
    assert.equal(response.headers.get('Location'), `https://openbitcointracker.com/es${path}`);
    assert.equal(response.headers.get('Cache-Control'), 'private, no-store');
  }
});
