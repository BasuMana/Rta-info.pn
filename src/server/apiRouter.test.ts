import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createStandaloneApiApp } from './apiRouter.ts';

async function withTestServer(
  fn: (baseUrl: string) => Promise<void>
): Promise<void> {
  const app = createStandaloneApiApp();
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  if (!address || typeof address === 'string') {
    server.close();
    throw new Error('Failed to bind ephemeral port');
  }
  const baseUrl = `http://127.0.0.1:${address.port}`;
  try {
    await fn(baseUrl);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
}

test('Netlify standalone Express app serves /api/health, /.netlify/functions/api/health, and /health', async () => {
  await withTestServer(async (baseUrl) => {
    for (const route of ['/api/health', '/.netlify/functions/api/health', '/health']) {
      const res = await fetch(`${baseUrl}${route}`);
      assert.equal(res.status, 200);
      const body = (await res.json()) as { status: string; service: string };
      assert.equal(body.status, 'ok');
      assert.equal(body.service, 'rta-wealth-platform');
    }
  });
});

test('Netlify standalone Express app enforces auth/validation guards on protected endpoints', async () => {
  await withTestServer(async (baseUrl) => {
    const enqPatch = await fetch(`${baseUrl}/api/data/enquiries/enq-1`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'Reviewed' }),
    });
    assert.equal(enqPatch.status, 403);

    const badEnqPost = await fetch(`${baseUrl}/api/data/enquiries`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: 'enq-bad', fullName: 'A', email: 'invalid', message: 'hi' }),
    });
    assert.equal(badEnqPost.status, 400);

    const marketRes = await fetch(`${baseUrl}/api/market/nepse-summary`);
    assert.equal(marketRes.status, 200);
    const market = (await marketRes.json()) as { isDemo: boolean; indexValue: number };
    assert.equal(market.isDemo, true);
    assert.ok(market.indexValue > 0);
  });
});
