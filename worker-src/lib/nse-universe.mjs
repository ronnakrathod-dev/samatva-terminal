/**
 * Builds the FULL NSE equity universe (micro-cap -> large-cap + young IPOs)
 * reading the pre-merged static asset `/v2/nse-universe.json` (zero Worker bundle bloat!)
 * and optionally enriching with any newer symbols seen in daily bhavcopy (`conviction_nse_snapshot`).
 */
export async function buildFullNseUniverse(env, requestUrl = 'https://equora-research.equora-public.workers.dev/', nowMs = Date.now()) {
  let base = { source: 'NSE EQUITY_L + official listing dates', total: 0, eqCount: 0, youngIpoCount: 0, symbols: [] };
  try {
    const assetRes = await env?.ASSETS?.fetch(new Request(new URL('/v2/nse-universe.json', requestUrl)));
    if (assetRes?.ok) {
      base = await assetRes.json();
    }
  } catch {}
  const bySym = new Map((base.symbols || []).map((s) => [s.symbol, s]));
  let d1Day = null;
  let d1Added = 0;
  try {
    const row = await env?.SAMATVA_DB?.prepare('SELECT payload FROM conviction_nse_snapshot LIMIT 1').first();
    if (row?.payload) {
      const parsed = JSON.parse(row.payload);
      d1Day = parsed?.tradeDate || parsed?.day || parsed?.date || null;
      const entries = Array.isArray(parsed?.rows) ? parsed.rows : Object.values(parsed?.bySymbol || {});
      for (const item of entries) {
        const symbol = String(item?.symbol || item?.SYMBOL || '').trim().toUpperCase();
        if (!symbol) continue;
        const series = String(item?.series || item?.SERIES || 'EQ').trim().toUpperCase();
        if (!bySym.has(symbol) && ['EQ', 'BE', 'RR', 'SM', 'ST', 'BZ'].includes(series)) {
          bySym.set(symbol, {
            symbol,
            name: String(item?.name || item?.company || symbol).trim(),
            isin: item?.isin || null,
            series,
            listedDate: d1Day || null,
            ageDays: 0,
            isYoungIpo: true,
            exchange: 'NSE',
          });
          d1Added += 1;
        }
      }
    }
  } catch {}
  const symbols = d1Added ? [...bySym.values()].sort((a, b) => a.symbol.localeCompare(b.symbol)) : (base.symbols || []);
  return {
    source: base.source + (d1Added ? ' + latest bhavcopy' : ''),
    sourceURL: base.sourceURL || 'https://nsearchives.nseindia.com/content/equities/EQUITY_L.csv',
    total: symbols.length,
    eqCount: base.eqCount || 0,
    youngIpoCount: symbols.filter((s) => s.isYoungIpo).length,
    d1Day,
    d1Added,
    symbols,
  };
}
