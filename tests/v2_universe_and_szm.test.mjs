import assert from 'node:assert/strict';
import test from 'node:test';
import { computeSmartZoneMap } from '../hosted-assets/chart-studies.js';
import { buildFullNseUniverse } from '../worker-src/lib/nse-universe.mjs';

test('Smart Zone Map detects active R/S zones, scores, and Next R/S without NaNs', () => {
  // Synthetic oscillating series creating clear swing highs (~840) and lows (~780)
  const bars = [];
  for (let i = 0; i < 120; i++) {
    const wave = Math.sin(i * 0.28) * 30;
    const base = 810 + wave;
    bars.push({
      t: 1700000000000 + i * 900000,
      o: base - 2,
      h: base + 6,
      l: base - 6,
      c: base + (i % 2 === 0 ? 2 : -1),
      v: 10000 + (i % 7) * 2500,
    });
  }
  const szm = computeSmartZoneMap(bars);
  assert.ok(Array.isArray(szm.zones) && szm.zones.length >= 2, 'should detect at least 2 zones');
  for (const z of szm.zones) {
    assert.ok(z.side === 'R' || z.side === 'S');
    assert.ok(Number.isFinite(z.low) && Number.isFinite(z.high) && z.high > z.low);
    assert.ok(Number.isFinite(z.score) && z.score >= 0 && z.score <= 3);
    assert.ok(z.touches >= 1);
  }
  assert.ok(szm.nextResistance === null || Number.isFinite(szm.nextResistance.pct));
  assert.ok(szm.nextSupport === null || Number.isFinite(szm.nextSupport.pct));
});

test('Smart Zone Map handles young IPO short histories safely', () => {
  const shortBars = Array.from({ length: 18 }, (_, i) => ({
    t: 1700000000000 + i * 86400000,
    o: 100 + i,
    h: 104 + i,
    l: 98 + i,
    c: 102 + i,
    v: 5000,
  }));
  const res = computeSmartZoneMap(shortBars);
  assert.ok(Array.isArray(res.zones));
  assert.ok(res.params.pivotLen >= 2 && res.params.pivotLen <= 3);
  assert.deepEqual(computeSmartZoneMap([]).zones, []);
});

test('Full NSE universe merges 2,357+ EQ equities and flags young IPOs', async () => {
  const fs = await import('node:fs');
  const raw = fs.readFileSync(new URL('../hosted-assets/v2/nse-universe.json', import.meta.url), 'utf8');
  const env = { ASSETS: { fetch: async () => new Response(raw, { status: 200 }) } };
  const u = await buildFullNseUniverse(env, 'https://equora-research.equora-public.workers.dev/');
  assert.ok(u.total >= 2357, `expected >=2357 symbols, got ${u.total}`);
  assert.ok(u.youngIpoCount > 0, `expected >0 young IPOs listed <1Y, got ${u.youngIpoCount}`);
  const seen = new Set();
  for (const s of u.symbols) {
    assert.ok(!seen.has(s.symbol), `duplicate symbol: ${s.symbol}`);
    seen.add(s.symbol);
  }
  const dp = u.symbols.find((s) => s.symbol === 'DATAPATTNS');
  assert.ok(dp, 'DATAPATTNS should be present');
  assert.ok(dp.listedDate, 'DATAPATTNS should have official listing date');
});
