/**
 * Samatva Terminal v2 — Paper Ledger (Light) + Carbon Studio (Dark)
 * Isolated ?v2=1 preview powered by live Samatva Worker APIs.
 * - Full NSE universe (2,357+ EQ + BE/SM/ST + Young IPOs) via /api/v2/nse-universe
 * - Existing chart preserved 100% (quant-chart.js) + Smart Zone Map (szm=1)
 * - Leading Edge strictly read-only & owner-isolated via /api/v2/leading-edge-audit
 * - Zero fake data, zero fabricated quotes, zero paid server AI.
 */

const ICONS = {
  home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg>',
  discover: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M15.8 8.2l-2 5.6-5.6 2 2-5.6z"/></svg>',
  edge: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M3 17l6-6 4 4 8-9M15 6h6v6"/></svg>',
  research: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 19h16M7 16V9m5 7V5m5 11v-6"/></svg>',
  monitor: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M6 3h12v18l-6-4-6 4z"/></svg>',
};

const NAV = [
  ['home', 'Home', 'Home'],
  ['discover', 'Discover', 'Discover'],
  ['edge', 'Leading Edge', 'Edge'],
  ['research', 'Research', 'Research'],
  ['monitor', 'Monitor', 'Monitor'],
];

const SECTOR_FRAMEWORKS = {
  'General Business': [
    'How does the company actually make money and keep customers?',
    'Is reported profit converting into operating cash flow (CFO / PAT)?',
    'What could permanently break the thesis — pricing, leverage, or governance?',
  ],
  'Defence Electronics': [
    'Order book to sales ratio & multi-year execution schedule',
    'Indigenous content % and proprietary IP vs pass-through assembly',
    'Government customer concentration & receivable collection cycle',
  ],
  'AI Infrastructure & Computing': [
    'Gross margin stability vs GPU/hardware pass-through dependency',
    'Customer concentration, inventory obsolescence & working capital',
    'Technology partnerships & real domestic value addition',
  ],
  'Precision Engineering': [
    'Capacity utilisation, commissioning milestones & operating leverage',
    'End-industry diversification (auto/aero/semi) & order conversion',
    'Export competitiveness & ROCE on incremental capex',
  ],
  'Pharmaceuticals': [
    'USFDA / regulatory compliance history & plant warning letters',
    'Product pipeline, patent cliff & ANDA pricing pressure',
    'API backward integration & R&D productivity',
  ],
  'Gold-Backed NBFC': [
    'Loan-to-value (LTV) discipline & gold tonnage growth vs price-only AUM',
    'Net interest margin (NIM), borrowing cost & capital adequacy',
    'Auction recovery history & regulatory concentration (skip EV/EBITDA!)',
  ],
  'Broking & Capital Markets': [
    'Active client share, ARPU & customer retention through slow markets',
    'F&O regulatory revenue dependency vs wealth/distribution mix',
    'Normalized mid-cycle earnings (avoid extrapolating peak bull volume)',
  ],
};

const KEYS = {
  theme: 'samatva:v2:theme',
  watchlist: 'samatva:v2:watchlist',
  promises: 'samatva:mgmt-claims:v1',
  calls: 'samatva:v2:call-insights',
  theses: 'samatva:v2:theses',
  catalysts: 'samatva:v2:catalysts',
  notes: 'samatva:v2:notes',
};

const $ = (s) => document.querySelector(s);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtNum = (v, d = 2) => (v != null && v !== '' && Number.isFinite(Number(v)) ? Number(v).toLocaleString('en-IN', { maximumFractionDigits: d }) : '—');
const fmtPct = (v, d = 2) => (v != null && v !== '' && Number.isFinite(Number(v)) ? `${Number(v) > 0 ? '+' : ''}${Number(v).toFixed(d)}%` : '—');
const fmtInr = (v) => (v != null && Number.isFinite(Number(v)) ? '₹' + Number(v).toLocaleString('en-IN', { maximumFractionDigits: 2 }) : '—');

function readJson(k, fallback) {
  try {
    const raw = localStorage.getItem(k);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}
function writeJson(k, val) {
  try {
    localStorage.setItem(k, JSON.stringify(val));
    return true;
  } catch {
    toast('Browser storage full — change kept in this tab only.');
    return false;
  }
}
let toastTimer = null;
function toast(msg) {
  const el = $('#v2-toast');
  if (!el) return;
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 2600);
}

async function apiGet(url) {
  try {
    const r = await fetch(url, { headers: { Accept: 'application/json' }, credentials: 'same-origin' });
    if (!r.ok) return { ok: false, status: r.status, data: null };
    const data = await r.json();
    return { ok: true, status: r.status, data };
  } catch {
    return { ok: false, status: 0, data: null };
  }
}

const state = {
  route: 'home',
  symbol: sessionStorage.getItem('samatva:active-symbol') || 'DATAPATTNS',
  researchTab: 'story',
  discoverLens: 'quality',
  universe: [],
  universeMeta: null,
  universeMap: new Map(),
  compounders: null,
  edgeAudit: null,
  breadth: null,
  watchlist: readJson(KEYS.watchlist, ['DATAPATTNS', 'NETWEB', 'JYOTICNC', 'ANGELONE', 'TCS']),
  promises: readJson(KEYS.promises, []),
  calls: readJson(KEYS.calls, {}),
  theses: readJson(KEYS.theses, {}),
  catalysts: readJson(KEYS.catalysts, []),
  notes: readJson(KEYS.notes, {}),
  stockCache: new Map(),
  byokConfigured: null,
  framework: 'General Business',
  valInputs: { price: '', eps: '', growth: 18, years: 5 },
};

/* ---- THEME TOGGLE (Paper Ledger Light ↔ Carbon Studio Dark) ---- */
function applyTheme(theme) {
  const next = theme === 'carbon' ? 'carbon' : 'paper';
  document.documentElement.dataset.theme = next;
  writeJson(KEYS.theme, next);
  const label = next === 'paper'
    ? '☾ <span class="v2-theme-label">Carbon Dark</span>'
    : '☀ <span class="v2-theme-label">Paper Light</span>';
  for (const id of ['#v2-theme-btn-top', '#v2-theme-btn-rail']) {
    const btn = $(id);
    if (btn) btn.innerHTML = label;
  }
}
function toggleTheme() {
  const cur = document.documentElement.dataset.theme || 'paper';
  applyTheme(cur === 'paper' ? 'carbon' : 'paper');
}

/* ---- NAV & ROUTING ---- */
function buildNav() {
  const htmlDesktop = NAV.map(([k, label]) => `<a class="v2-nav-item" href="#${k}" data-nav="${k}">${ICONS[k]}<span>${label}</span></a>`).join('');
  $('#v2-top-nav').innerHTML = htmlDesktop;
  $('#v2-rail-nav').innerHTML = htmlDesktop;
  $('#v2-dock').innerHTML = NAV.map(([k, , short]) => `<a href="#${k}" data-nav="${k}">${ICONS[k]}<span>${short}</span></a>`).join('');
}
function setActiveNav(route) {
  document.querySelectorAll('[data-nav]').forEach((a) => a.classList.toggle('active', a.dataset.nav === route));
}
function go(route, params = {}) {
  const qs = new URLSearchParams(params).toString();
  location.hash = '#' + route + (qs ? '?' + qs : '');
}
function parseHash() {
  const raw = location.hash.replace(/^#/, '') || 'home';
  const [path, qs] = raw.split('?');
  const p = new URLSearchParams(qs || '');
  const valid = ['home', 'discover', 'edge', 'research', 'monitor'];
  const route = valid.includes(path) ? path : 'home';
  const sym = (p.get('symbol') || '').trim().toUpperCase();
  const tab = p.get('tab') || '';
  return { route, sym, tab };
}

/* ---- FULL NSE UNIVERSE + GLOBAL SEARCH ---- */
async function ensureUniverse() {
  if (state.universe.length) return state.universe;
  const res = await apiGet('/api/v2/nse-universe');
  if (res.ok && Array.isArray(res.data?.symbols)) {
    state.universe = res.data.symbols;
    state.universeMeta = res.data;
    state.universeMap = new Map(res.data.symbols.map((s) => [s.symbol, s]));
    const badge = $('#v2-universe-badge');
    if (badge) {
      badge.textContent = `${res.data.total.toLocaleString('en-IN')} NSE stocks (${res.data.youngIpoCount} young IPOs <1Y)`;
    }
  } else {
    const badge = $('#v2-universe-badge');
    if (badge) badge.textContent = 'Universe feed unavailable — retry shortly';
  }
  return state.universe;
}

function renderSearchResults(qRaw) {
  const q = String(qRaw || '').trim().toUpperCase();
  const meta = $('#v2-search-meta');
  const box = $('#v2-search-results');
  if (!state.universe.length) {
    meta.textContent = 'Loading full NSE equity directory…';
    box.innerHTML = '<div class="v2-empty">Fetching 2,357+ NSE stocks &amp; young IPOs…</div>';
    return;
  }
  let hits = state.universe;
  if (q) {
    hits = hits.filter((s) => s.symbol.includes(q) || s.name.toUpperCase().includes(q));
    hits.sort((a, b) => {
      const aExact = a.symbol === q ? 0 : a.symbol.startsWith(q) ? 1 : a.name.toUpperCase().startsWith(q) ? 2 : 3;
      const bExact = b.symbol === q ? 0 : b.symbol.startsWith(q) ? 1 : b.name.toUpperCase().startsWith(q) ? 2 : 3;
      return aExact - bExact || a.symbol.localeCompare(b.symbol);
    });
  } else {
    hits = [
      ...state.watchlist.map((s) => state.universeMap.get(s)).filter(Boolean),
      ...hits.filter((s) => s.isYoungIpo).slice(0, 8),
      ...hits.slice(0, 12),
    ].filter((v, i, arr) => arr.findIndex((x) => x.symbol === v.symbol) === i);
  }
  meta.textContent = q
    ? `${hits.length.toLocaleString('en-IN')} matches across ${state.universe.length.toLocaleString('en-IN')} NSE stocks (micro → large + young IPOs)`
    : `Quick access · Searching all ${state.universe.length.toLocaleString('en-IN')} NSE stocks (${state.universeMeta?.youngIpoCount || 0} young IPOs <1Y)`;
  box.innerHTML = hits.slice(0, 35).map((s) => `
    <div class="v2-search-hit" data-pick-sym="${esc(s.symbol)}">
      <div style="min-width:0">
        <div class="v2-row-title">${esc(s.name)}</div>
        <div class="v2-row-sub">${esc(s.symbol)} · ${esc(s.series || 'EQ')}${s.listedDate ? ' · Listed ' + esc(s.listedDate) : ''}</div>
      </div>
      <div class="v2-chips" style="flex:0 0 auto">
        ${s.isYoungIpo ? `<span class="v2-tag warn">IPO · ${s.ageDays ?? '?'}d</span>` : ''}
        <span class="v2-tag">Open</span>
      </div>
    </div>
  `).join('') || '<div class="v2-empty">No matching NSE symbol or company name found.</div>';
  box.querySelectorAll('[data-pick-sym]').forEach((el) => {
    el.addEventListener('click', () => {
      const sym = el.dataset.pickSym;
      $('#v2-search-dialog').close();
      state.symbol = sym;
      sessionStorage.setItem('samatva:active-symbol', sym);
      go('research', { symbol: sym, tab: state.researchTab });
    });
  });
}

function openSearch() {
  const dlg = $('#v2-search-dialog');
  const inp = $('#v2-search-input');
  dlg.showModal();
  inp.value = '';
  renderSearchResults('');
  inp.focus();
  ensureUniverse().then(() => renderSearchResults(inp.value));
}

/* ---- HELPERS: WATCHLIST / COMPANY INFO ---- */
function toggleWatch(sym) {
  sym = sym.toUpperCase();
  const has = state.watchlist.includes(sym);
  state.watchlist = has ? state.watchlist.filter((s) => s !== sym) : [sym, ...state.watchlist].slice(0, 50);
  writeJson(KEYS.watchlist, state.watchlist);
  toast(has ? `Removed ${sym} from Watchlist` : `Added ${sym} to Watchlist`);
  render();
}
function guessFramework(name = '', sector = '') {
  const t = (name + ' ' + sector).toUpperCase();
  if (/DATAPATT|PARAS|HAL|BEL|MTAR|DEFEN|AERO|MAZDOCK|COCHIN/.test(t)) return 'Defence Electronics';
  if (/NETWEB|TECHNO|SERVER|DATA CENT|OPTIC|SEMICON/.test(t)) return 'AI Infrastructure & Computing';
  if (/JYOTICNC|SANSERA|CRAFTSMAN|UNIPARTS|PRECISION|FORG/.test(t)) return 'Precision Engineering';
  if (/MUTHOOT|MANAPPURAM|IIFLFIN|GOLD/.test(t)) return 'Gold-Backed NBFC';
  if (/PHARMA|LAB|BIO|DRREDDY|SUNPHARMA|CIPLA|DIVI|TORNTPHARM|LUPIN|API/.test(t)) return 'Pharmaceuticals';
  if (/ANGELONE|MOTILAL|ISEC|5PAISA|GEOJIT|BROK|CDSL|BSE|MCX/.test(t)) return 'Broking & Capital Markets';
  return 'General Business';
}

/* ---- VIEW 1: HOME (Quiet Research Desk) ---- */
async function renderHome(view) {
  const youngIpos = state.universe.filter((s) => s.isYoungIpo).sort((a, b) => (a.ageDays ?? 9999) - (b.ageDays ?? 9999)).slice(0, 6);
  const dueCats = state.catalysts.filter((c) => c.targetDate && c.targetDate >= new Date().toISOString().slice(0, 10)).slice(0, 5);
  view.innerHTML = `
    <div class="v2-page-head">
      <div>
        <div class="v2-eyebrow">Home · Quiet Research Desk</div>
        <h1 class="v2-h1">Patience over noise.</h1>
        <p class="v2-lead">Material developments only across your watchlist, all ${state.universe.length ? state.universe.length.toLocaleString('en-IN') : '2,357+'} NSE stocks, and young IPOs.</p>
      </div>
      <div class="v2-chips">
        <button class="v2-btn v2-btn-primary" id="home-open-search">Search any NSE stock</button>
        <a class="v2-btn" href="#edge">Leading Edge</a>
      </div>
    </div>

    <div class="v2-callout">
      <strong>No urgent action forced.</strong> Exceptional businesses are rare — waiting months without buying is part of your process. Use <strong>Discover</strong> to study new industries or <strong>Research</strong> to challenge an existing conviction.
    </div>

    <div class="v2-grid-4" id="home-breadth-strip">
      <div class="v2-kpi"><span>NSE Universe</span><strong>${state.universe.length ? state.universe.length.toLocaleString('en-IN') : '…'}</strong><em>Micro → Large + Young IPOs</em></div>
      <div class="v2-kpi"><span>Young IPOs (&lt;1Y)</span><strong>${state.universeMeta?.youngIpoCount ?? '…'}</strong><em>Adaptive chart &amp; DRHP note</em></div>
      <div class="v2-kpi"><span>Your Watchlist</span><strong>${state.watchlist.length}</strong><em>Core focus: max 6–7 holdings</em></div>
      <div class="v2-kpi"><span>Saved Promises</span><strong>${state.promises.length}</strong><em>Guidance vs reality tracker</em></div>
    </div>

    <div class="v2-split">
      <section class="v2-panel">
        <div class="v2-panel-head">
          <h2 class="v2-panel-title">Your Research Watchlist</h2>
          <a class="small muted" href="#monitor">Manage Monitor →</a>
        </div>
        <div class="v2-rows">
          ${state.watchlist.length ? state.watchlist.map((sym) => {
            const info = state.universeMap.get(sym);
            const th = state.theses[sym];
            const promCount = state.promises.filter((p) => p.symbol === sym).length;
            return `<div class="v2-row v2-row-link" data-open-sym="${esc(sym)}">
              <div>
                <div class="v2-row-title">${esc(info?.name || sym)} <span class="v2-tag">${esc(sym)}</span> ${info?.isYoungIpo ? `<span class="v2-tag warn">IPO · ${info.ageDays}d</span>` : ''}</div>
                <div class="v2-row-sub">${th?.status ? `Thesis: <strong>${esc(th.status)}</strong> · ` : ''}${promCount} tracked promise${promCount === 1 ? '' : 's'} · Open chart, calls &amp; bear case</div>
              </div>
              <div class="v2-row-val small muted">Research →</div>
            </div>`;
          }).join('') : '<div class="v2-empty">No stocks saved yet. Search any NSE company to start researching.</div>'}
        </div>
      </section>

      <div style="display:grid;gap:20px">
        <section class="v2-panel">
          <div class="v2-panel-head">
            <h2 class="v2-panel-title">Early Listing · Young IPO Watch</h2>
            <a class="small muted" href="#discover">See all →</a>
          </div>
          <div class="v2-rows">
            ${youngIpos.length ? youngIpos.map((s) => `
              <div class="v2-row v2-row-link" data-open-sym="${esc(s.symbol)}">
                <div>
                  <div class="v2-row-title">${esc(s.name)}</div>
                  <div class="v2-row-sub">${esc(s.symbol)} · Listed ${esc(s.listedDate || 'recent')}</div>
                </div>
                <span class="v2-tag warn">${s.ageDays ?? '?'}d</span>
              </div>
            `).join('') : '<div class="v2-empty">Loading official listing dates…</div>'}
          </div>
        </section>

        <section class="v2-panel">
          <div class="v2-panel-head">
            <h2 class="v2-panel-title">Upcoming Catalysts</h2>
            <a class="small muted" href="#monitor">Add catalyst →</a>
          </div>
          <div class="v2-rows">
            ${dueCats.length ? dueCats.map((c) => `
              <div class="v2-row">
                <div><div class="v2-row-title">${esc(c.symbol)} · ${esc(c.title)}</div><div class="v2-row-sub">${esc(c.note || '')}</div></div>
                <span class="v2-tag accent">${esc(c.targetDate)}</span>
              </div>
            `).join('') : '<div class="small muted">No upcoming dated catalysts tracked yet.</div>'}
          </div>
        </section>
      </div>
    </div>
  `;
  $('#home-open-search')?.addEventListener('click', openSearch);
  view.querySelectorAll('[data-open-sym]').forEach((el) => {
    el.addEventListener('click', () => go('research', { symbol: el.dataset.openSym }));
  });
}

/* ---- VIEW 2: DISCOVER (4 Long-Term Lenses + Young IPOs + Sector Context) ---- */
async function renderDiscover(view) {
  view.innerHTML = `
    <div class="v2-page-head">
      <div>
        <div class="v2-eyebrow">Discover · Full NSE Universe</div>
        <h1 class="v2-h1">Four ways to find durable businesses.</h1>
        <p class="v2-lead">Uses your live NSE cash/capex/growth scanner (2,200+ stocks) plus our official young IPO directory. Different businesses deserve different frameworks.</p>
      </div>
      <button class="v2-btn" id="disc-refresh">Refresh live scan</button>
    </div>

    <div class="v2-chips" id="disc-lenses">
      <button class="v2-chip" data-lens="quality" aria-pressed="${state.discoverLens === 'quality'}">Quality Compounders</button>
      <button class="v2-chip" data-lens="emerging" aria-pressed="${state.discoverLens === 'emerging'}">Emerging Leaders</button>
      <button class="v2-chip" data-lens="turnaround" aria-pressed="${state.discoverLens === 'turnaround'}">Fundamental Turnarounds</button>
      <button class="v2-chip" data-lens="structural" aria-pressed="${state.discoverLens === 'structural'}">Structural Growth</button>
      <button class="v2-chip" data-lens="ipo" aria-pressed="${state.discoverLens === 'ipo'}">Young IPOs (&lt;1Y)</button>
    </div>

    <div id="disc-content"><div class="v2-empty">Loading live NSE scanner…</div></div>
  `;

  view.querySelectorAll('[data-lens]').forEach((b) => {
    b.addEventListener('click', () => {
      state.discoverLens = b.dataset.lens;
      renderDiscover(view);
    });
  });
  $('#disc-refresh')?.addEventListener('click', async () => {
    state.compounders = null;
    await renderDiscover(view);
  });

  const host = $('#disc-content');
  if (state.discoverLens === 'ipo') {
    await ensureUniverse();
    const ipos = state.universe.filter((s) => s.isYoungIpo).sort((a, b) => (a.ageDays ?? 9999) - (b.ageDays ?? 9999));
    host.innerHTML = `
      <div class="v2-callout warn">
        <strong>Early Listing / Young IPO Rule:</strong> These stocks have less than 1 year of NSE trading history. Do <em>not</em> force 5-year ratios or 200-EMA rules on them. Click any company to open its Chart (adaptive Smart Zone Map), Disclosures, and DRHP checklist.
      </div>
      <section class="v2-panel">
        <div class="v2-panel-head"><h2 class="v2-panel-title">${ipos.length} Young IPOs listed in the past 365 days</h2></div>
        <div class="v2-table-wrap">
          <table class="v2-table">
            <thead><tr><th>Company</th><th>Symbol</th><th>Listed Date</th><th class="num">Days Listed</th><th>Series</th></tr></thead>
            <tbody>
              ${ipos.slice(0, 120).map((s) => `<tr class="clickable" data-open-sym="${esc(s.symbol)}"><td><strong>${esc(s.name)}</strong></td><td>${esc(s.symbol)}</td><td>${esc(s.listedDate || '—')}</td><td class="num">${s.ageDays ?? '—'}</td><td><span class="v2-tag warn">${esc(s.series)}</span></td></tr>`).join('')}
            </tbody>
          </table>
        </div>
      </section>
    `;
    host.querySelectorAll('[data-open-sym]').forEach((tr) => tr.addEventListener('click', () => go('research', { symbol: tr.dataset.openSym })));
    return;
  }

  if (!state.compounders) {
    const res = await apiGet('/api/v2/compounders');
    if (res.ok && res.data) state.compounders = res.data;
  }
  const raw = state.compounders?.rows || state.compounders?.candidates || state.compounders?.items || [];
  if (!raw.length) {
    host.innerHTML = `<div class="v2-empty">Live scanner feed is temporarily unavailable or requires sign-in. You can still search all ${state.universe.length || '2,357+'} NSE stocks via <strong>Search (/)</strong>.</div>`;
    return;
  }
  const lensDesc = {
    quality: 'Cash-backed profitability, high return on capital, and clean balance sheets. Always check valuation expectations before acting.',
    emerging: 'Expanding asset bases, accelerating revenue/profits, and runway to gain market share. Verify capex returns (Incremental ROIC) and receivables.',
    turnaround: 'Beaten-down or recovering businesses showing improving margins or cash conversion. Survival probability and debt paydown come first.',
    structural: 'Mid/small/large companies benefiting from multi-year industry tailwinds and rising institutional participation.',
  };
  let filtered = raw.slice();
  if (state.discoverLens === 'quality') filtered = filtered.filter((r) => (r.roe ?? 0) >= 15 && (r.salesGrowth ?? r.revGrowth ?? 0) >= 10);
  else if (state.discoverLens === 'emerging') filtered = filtered.filter((r) => (r.salesGrowth ?? r.revGrowth ?? 0) >= 18);
  else if (state.discoverLens === 'turnaround') filtered = filtered.filter((r) => (r.opm ?? 0) >= 0 && ((r.patGrowth ?? 0) >= 25 || r.stage === 'turnaround' || r.lens === 'turnaround'));
  else if (state.discoverLens === 'structural') filtered = filtered.filter((r) => (r.cwipRatio ?? 0) > 5 || (r.assetGrowth3y ?? 0) > 15 || (r.salesGrowth ?? 0) >= 15);
  if (!filtered.length) filtered = raw.slice(0, 40);

  host.innerHTML = `
    <div class="v2-callout">${esc(lensDesc[state.discoverLens])} <span class="muted">(${filtered.length} shown from ${raw.length} scanned live NSE companies)</span></div>
    <section class="v2-panel">
      <div class="v2-table-wrap">
        <table class="v2-table">
          <thead><tr><th>Company</th><th>Sector</th><th class="num">Price ₹</th><th class="num">ROE %</th><th class="num">OPM %</th><th class="num">Sales Gr %</th><th class="num">P/E</th></tr></thead>
          <tbody>
            ${filtered.slice(0, 80).map((r) => {
              const sym = r.symbol || r.ticker || '';
              return `<tr class="clickable" data-open-sym="${esc(sym)}">
                <td><strong>${esc(r.name || r.company || sym)}</strong><br/><span class="small muted">${esc(sym)}</span></td>
                <td>${esc(r.sector || r.industry || '—')}</td>
                <td class="num">${fmtNum(r.price ?? r.close, 2)}</td>
                <td class="num">${fmtNum(r.roe, 1)}</td>
                <td class="num">${fmtNum(r.opm, 1)}</td>
                <td class="num">${fmtPct(r.salesGrowth ?? r.revGrowth, 1)}</td>
                <td class="num">${fmtNum(r.pe, 1)}</td>
              </tr>`;
            }).join('')}
          </tbody>
        </table>
      </div>
    </section>
  `;
  host.querySelectorAll('[data-open-sym]').forEach((tr) => tr.addEventListener('click', () => go('research', { symbol: tr.dataset.openSym })));
}

/* ---- VIEW 3: LEADING EDGE (Read-Only Audited Monitor) ---- */
async function renderEdge(view) {
  view.innerHTML = `<div class="v2-empty">Loading audited Leading Edge data (owner-isolated)…</div>`;
  if (!state.edgeAudit) {
    const res = await apiGet('/api/v2/leading-edge-audit');
    if (res.ok && res.data) state.edgeAudit = res.data;
    else {
      view.innerHTML = `<div class="v2-callout warn"><strong>Leading Edge is owner-only.</strong> Sign in with the owner account to view the proprietary <code>N8_MIX75_TH22</code> audit and candidate monitor. Public users cannot access your strategy logic.</div>`;
      return;
    }
  }
  const d = state.edgeAudit;
  const r = d.r10y || {};
  view.innerHTML = `
    <div class="v2-page-head">
      <div>
        <div class="v2-eyebrow">Leading Edge · Independent Systematic Strategy (Read-Only)</div>
        <h1 class="v2-h1">${esc(d.strategyId)}</h1>
        <p class="v2-lead">Strategy rules, ranking, and exits are strictly frozen and kept separate from discretionary research. As of ${esc(d.asOf)}.</p>
      </div>
      <span class="v2-tag warn">${d.auditFlags?.length || 0} verified audit flags</span>
    </div>

    <div class="v2-callout warn">
      <strong>Audit Transparency:</strong>
      <ul style="margin:6px 0 0 18px;padding:0;display:grid;gap:4px">
        ${(d.auditFlags || []).map((f) => `<li>${esc(f)}</li>`).join('')}
      </ul>
    </div>

    <div class="v2-grid-4">
      <div class="v2-kpi"><span>10Y CAGR (40 bps)</span><strong class="up">${fmtNum(r.cagr_pct, 2)}%</strong><em>₹10L → ₹${fmtNum((r.end_eq_rs || 0) / 100000, 2)}L</em></div>
      <div class="v2-kpi"><span>Worst Drawdown</span><strong class="dn">${fmtNum(r.max_drawdown_pct, 2)}%</strong><em>Sharpe ${fmtNum(r.sharpe, 2)} · Sortino ${fmtNum(r.sortino, 2)}</em></div>
      <div class="v2-kpi"><span>Profit Factor</span><strong>${fmtNum(r.profit_factor, 2)}</strong><em>${r.trades} trades · ${fmtNum(r.win_rate_pct, 1)}% win</em></div>
      <div class="v2-kpi"><span>PIT Sensitivity Check</span><strong>${fmtNum(d.pitSensitivity?.cagrPct, 2)}%</strong><em>${fmtNum(d.pitSensitivity?.maxDrawdownPct, 2)}% MDD (survivorship test)</em></div>
    </div>

    <div class="v2-split">
      <section class="v2-panel">
        <div class="v2-panel-head">
          <h2 class="v2-panel-title">Qualifying Candidates (${d.candidateCount}) vs Active Basket (${d.inTopBasketCount})</h2>
          <span class="v2-tag warn">None flagged in_top_basket</span>
        </div>
        <div class="v2-table-wrap">
          <table class="v2-table">
            <thead><tr><th>#</th><th>Company</th><th>Industry</th><th>RRG</th><th class="num">Close ₹</th><th class="num">Score</th><th>Basket?</th></tr></thead>
            <tbody>
              ${(d.candidates || []).map((c) => `
                <tr class="clickable" data-open-sym="${esc(c.symbol)}">
                  <td>${c.rank ?? '—'}</td>
                  <td><strong>${esc(c.symbol)}</strong><br/><span class="small muted">${esc(c.company)}</span></td>
                  <td>${esc(c.industry || '—')}</td>
                  <td><span class="v2-tag ${c.rrgQuad === 'LEADING' ? 'up' : ''}">${esc(c.rrgQuad || '—')}</span></td>
                  <td class="num">${fmtNum(c.close, 2)}</td>
                  <td class="num">${fmtNum(c.score, 2)}</td>
                  <td>${c.inTopBasket ? '<span class="v2-tag up">Active</span>' : '<span class="v2-tag">Candidate</span>'}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </section>

      <section class="v2-panel">
        <div class="v2-panel-head"><h2 class="v2-panel-title">Year-by-Year Simulation</h2></div>
        <div class="v2-table-wrap">
          <table class="v2-table">
            <thead><tr><th>Year</th><th class="num">Strategy</th><th class="num">Nifty 500 TRI</th><th class="num">Worst Fall</th></tr></thead>
            <tbody>
              ${(d.yearly || []).map((y) => `
                <tr>
                  <td><strong>${y.Year}</strong></td>
                  <td class="num ${y.N8_MIX75_TH22_Return >= 0 ? 'up' : 'dn'}">${fmtPct(y.N8_MIX75_TH22_Return * 100, 1)}</td>
                  <td class="num">${y.Year === 2026 && y.Nifty500_TRI === 0 ? '<span class="v2-tag warn">0.0 (BUG)</span>' : fmtPct(y.Nifty500_TRI * 100, 1)}</td>
                  <td class="num dn">${fmtPct(y.Worst_Fall_In_Year * 100, 1)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
        <div class="small muted" style="margin-top:10px;line-height:1.45">
          Cost sensitivity: <strong>80 bps</strong> ${fmtNum(d.r80?.cagr_pct, 2)}% CAGR · <strong>120 bps</strong> ${fmtNum(d.r120?.cagr_pct, 2)}% CAGR.<br/>
          Split vs continuous OOS (2022–2026): fresh start <strong>${fmtNum(d.rOos?.cagr_pct, 2)}%</strong> vs continuous curve ~24.11%.
        </div>
      </section>
    </div>
  `;
  view.querySelectorAll('[data-open-sym]').forEach((tr) => tr.addEventListener('click', () => go('research', { symbol: tr.dataset.openSym })));
}

/* ---- VIEW 4: RESEARCH (Every NSE Stock + Preserved Chart w/ Smart Zone Map!) ---- */
async function loadStockBundle(sym) {
  if (state.stockCache.has(sym)) return state.stockCache.get(sym);
  const [prof, disc, ins] = await Promise.all([
    apiGet(`/api/v2/company-profile?symbol=${encodeURIComponent(sym)}`),
    apiGet(`/api/v2/disclosures?symbol=${encodeURIComponent(sym)}`),
    apiGet(`/api/v2/insiders?symbol=${encodeURIComponent(sym)}`),
  ]);
  const bundle = { prof: prof.data, disc: disc.data, ins: ins.data, profOk: prof.ok, discOk: disc.ok };
  state.stockCache.set(sym, bundle);
  return bundle;
}

async function renderResearch(view) {
  await ensureUniverse();
  const sym = (state.symbol || 'DATAPATTNS').toUpperCase();
  const info = state.universeMap.get(sym) || { symbol: sym, name: sym, series: 'NSE', isYoungIpo: false };
  const watched = state.watchlist.includes(sym);
  state.framework = guessFramework(info.name, '');

  const tabs = [
    ['story', 'Story & Bear Case'],
    ['chart', 'Chart · Smart Zone Map'],
    ['calls', 'Calls (Distilled)'],
    ['promises', 'Management Promises'],
    ['financials', 'Financials & Forensics'],
    ['valuation', 'Valuation Lab'],
    ['ownership', 'Ownership & F&O'],
  ];

  view.innerHTML = `
    <div class="v2-page-head">
      <div>
        <div class="v2-eyebrow">Research · Every NSE Stock (Micro → Large + IPOs)</div>
        <h1 class="v2-h1">${esc(info.name)} <span class="v2-tag accent">${esc(sym)}</span></h1>
        <div class="v2-chips" style="margin-top:8px">
          <span class="v2-tag">${esc(info.exchange || 'NSE')} · ${esc(info.series || 'EQ')}</span>
          ${info.listedDate ? `<span class="v2-tag">Listed ${esc(info.listedDate)}</span>` : ''}
          ${info.isYoungIpo ? `<span class="v2-tag warn">Young IPO · ${info.ageDays}d traded (&lt;1Y history)</span>` : ''}
          <span class="v2-tag">${esc(state.framework)}</span>
        </div>
      </div>
      <div class="v2-chips">
        <button class="v2-btn ${watched ? 'v2-btn-primary' : ''}" id="res-watch-btn">${watched ? 'Saved in Watchlist' : '+ Save to Watchlist'}</button>
        <button class="v2-btn" id="res-switch-stock">Switch stock</button>
      </div>
    </div>

    <div class="v2-subtabs" role="tablist">
      ${tabs.map(([k, lbl]) => `<button class="v2-subtab ${state.researchTab === k ? 'active' : ''}" data-rtab="${k}">${lbl}</button>`).join('')}
    </div>

    <div id="res-body"><div class="v2-empty">Loading live filings &amp; company profile for ${esc(sym)}…</div></div>
  `;

  $('#res-watch-btn')?.addEventListener('click', () => toggleWatch(sym));
  $('#res-switch-stock')?.addEventListener('click', openSearch);
  view.querySelectorAll('[data-rtab]').forEach((b) => {
    b.addEventListener('click', () => {
      state.researchTab = b.dataset.rtab;
      go('research', { symbol: sym, tab: state.researchTab });
    });
  });

  const body = $('#res-body');

  // CHART TAB: Preserves existing quant-chart.js 100% intact + auto-enables Smart Zone Map (szm=1)!
  if (state.researchTab === 'chart') {
    const chartUrl = `/?classic=1#technicals?symbol=${encodeURIComponent(sym)}&szm=1`;
    body.innerHTML = `
      <div class="v2-chart-frame-wrap">
        <div class="v2-chart-frame-head">
          <div>
            <strong>Preserved Samatva Chart</strong> · <span class="v2-tag up">Smart Zone Map ON</span>
            <span class="small muted"> (R/S boxes · touches &amp; score · Break markers · Next R/S HUD)</span>
          </div>
          <a class="v2-btn" href="${chartUrl}" target="_blank" rel="noopener">Open fullscreen tab ↗</a>
        </div>
        <iframe class="v2-chart-iframe" src="${chartUrl}" title="Interactive ${esc(sym)} chart with Smart Zone Map"></iframe>
      </div>
      <div class="small muted">
        Smart Zone Map uses your requested open-formula OHLCV+ATR parameters (<code>SZM 10 14 0.4 0.8 3 1.5 20 1 2.5</code>) — toggleable anytime inside <strong>＋ Indicators</strong>. Young IPOs automatically adapt pivot length so short histories render cleanly.
      </div>
    `;
    return;
  }

  const bundle = await loadStockBundle(sym);

  if (state.researchTab === 'story') {
    const fItems = SECTOR_FRAMEWORKS[state.framework] || SECTOR_FRAMEWORKS['General Business'];
    const filings = (bundle.disc?.items || []).slice(0, 6);
    const th = state.theses[sym] || {};
    body.innerHTML = `
      <div class="v2-split">
        <div style="display:grid;gap:20px">
          <section class="v2-panel">
            <div class="v2-panel-head">
              <h2 class="v2-panel-title">Business-Specific Research Checklist (${esc(state.framework)})</h2>
              <select id="fw-pick" class="v2-chip" aria-label="Choose sector framework">
                ${Object.keys(SECTOR_FRAMEWORKS).map((k) => `<option ${k === state.framework ? 'selected' : ''}>${esc(k)}</option>`).join('')}
              </select>
            </div>
            <div class="v2-rows" id="fw-list">
              ${fItems.map((q, i) => `<div class="v2-row"><div><div class="v2-row-title">${i + 1}. ${esc(q)}</div><div class="v2-row-sub">Verify from annual report, concalls, and exchange filings — never rely on rumours or unverified target prices.</div></div></div>`).join('')}
            </div>
          </section>

          <section class="v2-panel">
            <div class="v2-panel-head"><h2 class="v2-panel-title">Investment Thesis &amp; Bear-Case Journal</h2></div>
            <form class="v2-form" id="thesis-form">
              <div class="v2-form-row">
                <label class="v2-field">Thesis status
                  <select name="status">
                    ${['Investigating', 'Thesis intact', 'Thesis strengthened', 'Requires investigation', 'Thesis weakened', 'Potentially invalidated'].map((s) => `<option ${th.status === s ? 'selected' : ''}>${s}</option>`).join('')}
                  </select>
                </label>
              </div>
              <label class="v2-field">Why I believe in this business (core thesis)
                <textarea name="bull" rows="2" placeholder="Structural driver, moat, management evidence…">${esc(th.bull || '')}</textarea>
              </label>
              <label class="v2-field">What would prove me wrong? (disconfirming evidence / thesis breakers)
                <textarea name="bear" rows="2" placeholder="Receivables jump, margin collapse, promoter pledge, regulatory risk…">${esc(th.bear || '')}</textarea>
              </label>
              <div><button class="v2-btn v2-btn-primary" type="submit">Save thesis</button></div>
            </form>
          </section>
        </div>

        <section class="v2-panel">
          <div class="v2-panel-head"><h2 class="v2-panel-title">Recent Exchange Filings</h2><span class="v2-tag">${bundle.discOk ? 'Live NSE' : 'Unavailable'}</span></div>
          <div class="v2-rows">
            ${filings.length ? filings.map((f) => `
              <div class="v2-row">
                <div>
                  <div class="v2-row-title">${esc(f.subject || f.desc || f.headline || 'Filing')}</div>
                  <div class="v2-row-sub">${esc(f.date || f.publishedAt || '')}${f.url || f.attchmntFile ? ` · <a href="${esc(f.url || f.attchmntFile)}" target="_blank" rel="noopener" style="color:var(--accent);text-decoration:underline">Source PDF ↗</a>` : ''}</div>
                </div>
              </div>
            `).join('') : `<div class="v2-empty">${bundle.discOk ? 'No filings returned for this symbol.' : 'NSE filing feed temporarily unavailable (never assumed clean).'}</div>`}
          </div>
        </section>
      </div>
    `;
    $('#fw-pick')?.addEventListener('change', (ev) => {
      state.framework = ev.target.value;
      const list = SECTOR_FRAMEWORKS[state.framework] || [];
      $('#fw-list').innerHTML = list.map((q, i) => `<div class="v2-row"><div><div class="v2-row-title">${i + 1}. ${esc(q)}</div><div class="v2-row-sub">Verify from primary disclosures.</div></div></div>`).join('');
    });
    $('#thesis-form')?.addEventListener('submit', (ev) => {
      ev.preventDefault();
      const fd = new FormData(ev.target);
      state.theses[sym] = {
        status: fd.get('status'),
        bull: fd.get('bull'),
        bear: fd.get('bear'),
        updatedAt: new Date().toISOString().slice(0, 10),
      };
      writeJson(KEYS.theses, state.theses);
      toast(`Saved thesis for ${sym}`);
    });
    return;
  }

  if (state.researchTab === 'calls') {
    const list = state.calls[sym] || [];
    body.innerHTML = `
      <div class="v2-callout">
        <strong>Distilled Concall Messenger (NO raw transcript dumps).</strong> Capture single-point material insights only — guidance, working capital, capex delays, contradictions, or evasive answers. Operator intros &amp; pleasantries never belong here.
      </div>
      <div class="v2-split">
        <section class="v2-panel">
          <div class="v2-panel-head"><h2 class="v2-panel-title">${list.length} Distilled Insight${list.length === 1 ? '' : 's'} · ${esc(sym)}</h2></div>
          <div class="v2-msg-list">
            ${list.length ? list.map((m, idx) => `
              <div class="v2-msg ${m.tone === 'warn' ? 'warn' : m.tone === 'dn' ? 'dn' : ''}">
                <div class="v2-msg-top"><span>${esc(m.topic)} · ${esc(m.quarter || 'Call')}</span><span>${esc(m.sourceRef || 'Source needed')}</span></div>
                <strong>${esc(m.headline)}</strong>
                <div>${esc(m.why || '')}</div>
                <div class="v2-msg-meta"><span>Tag: ${esc(m.kind || 'Management Statement')}</span><button class="v2-btn v2-btn-ghost small" data-del-call="${idx}">Delete</button></div>
              </div>
            `).join('') : `<div class="v2-empty">No distilled call insights logged for ${esc(sym)} yet. Add your first material takeaway on the right (or upload PDFs in Classic Concalls / BYOK Gemini).</div>`}
          </div>
        </section>

        <section class="v2-panel">
          <div class="v2-panel-head"><h2 class="v2-panel-title">Add Material Insight</h2></div>
          <form class="v2-form" id="call-add-form">
            <div class="v2-form-row">
              <label class="v2-field">Topic
                <select name="topic"><option>Management Guidance</option><option>Working Capital</option><option>Capacity / Capex</option><option>Order Book</option><option>Pricing / Margins</option><option>Risk / Contradiction</option></select>
              </label>
              <label class="v2-field">Quarter<input name="quarter" placeholder="e.g. Q3 FY27" required /></label>
            </div>
            <label class="v2-field">Single material takeaway<input name="headline" placeholder="One concrete fact or commitment" required /></label>
            <label class="v2-field">Why it matters / what to monitor<textarea name="why" rows="2"></textarea></label>
            <div class="v2-form-row">
              <label class="v2-field">Page / source reference<input name="sourceRef" placeholder="e.g. Call PDF p. 7" /></label>
              <label class="v2-field">Type
                <select name="kind"><option>Management Statement</option><option>Samatva Interpretation</option><option>Verified Contradiction</option></select>
              </label>
            </div>
            <div class="v2-chips">
              <button class="v2-btn v2-btn-primary" type="submit">Add insight card</button>
              <a class="v2-btn" href="/?classic=1#business?symbol=${encodeURIComponent(sym)}" target="_blank" rel="noopener">Open PDF Call Reader ↗</a>
            </div>
          </form>
        </section>
      </div>
    `;
    $('#call-add-form')?.addEventListener('submit', (ev) => {
      ev.preventDefault();
      const fd = new FormData(ev.target);
      const topic = String(fd.get('topic'));
      state.calls[sym] = [{
        topic,
        quarter: String(fd.get('quarter')).trim(),
        headline: String(fd.get('headline')).trim(),
        why: String(fd.get('why')).trim(),
        sourceRef: String(fd.get('sourceRef')).trim(),
        kind: String(fd.get('kind')),
        tone: /Risk|Contradiction/i.test(topic) ? 'dn' : /Working|Capex/i.test(topic) ? 'warn' : 'ok',
        at: new Date().toISOString().slice(0, 10),
      }, ...(state.calls[sym] || [])];
      writeJson(KEYS.calls, state.calls);
      renderResearch(view);
    });
    body.querySelectorAll('[data-del-call]').forEach((btn) => btn.addEventListener('click', () => {
      state.calls[sym].splice(Number(btn.dataset.delCall), 1);
      writeJson(KEYS.calls, state.calls);
      renderResearch(view);
    }));
    return;
  }

  if (state.researchTab === 'promises') {
    const items = state.promises.filter((p) => (p.symbol || '').toUpperCase() === sym);
    const insiders = (bundle.ins?.rows || bundle.ins?.items || []).slice(0, 8);
    body.innerHTML = `
      <div class="v2-split">
        <section class="v2-panel">
          <div class="v2-panel-head"><h2 class="v2-panel-title">Management Promise Tracker · ${esc(sym)} (${items.length})</h2></div>
          <div class="v2-rows">
            ${items.length ? items.map((p, i) => `
              <div class="v2-row">
                <div>
                  <div class="v2-row-title">${esc(p.metric || p.claim || p.text || 'Commitment')}</div>
                  <div class="v2-row-sub">Target: ${esc(p.target || '—')} · Due: ${esc(p.deadline || '—')} · Speaker: ${esc(p.speaker || 'Management')}${p.source ? ` · ${esc(p.source)}` : ''}</div>
                </div>
                <span class="v2-tag ${/Deliver|Exceed/.test(p.status) ? 'up' : /Miss|Delay/.test(p.status) ? 'dn' : 'warn'}">${esc(p.status || 'Pending')}</span>
              </div>
            `).join('') : `<div class="v2-empty">No commitments logged for ${esc(sym)} yet. Every promise you log here stays locked so revisions stay visible forever.</div>`}
          </div>
          <form class="v2-form" id="promise-form" style="margin-top:14px;padding-top:12px;border-top:1px solid var(--line)">
            <div class="v2-form-row">
              <label class="v2-field">Metric / commitment<input name="metric" placeholder="e.g. New plant commissioning" required /></label>
              <label class="v2-field">Original target<input name="target" placeholder="e.g. Sep 2027 / 25% growth" required /></label>
            </div>
            <div class="v2-form-row">
              <label class="v2-field">Expected date<input name="deadline" placeholder="e.g. Q3 FY27" /></label>
              <label class="v2-field">Status
                <select name="status">${['Pending', 'Delivered', 'Exceeded', 'Partially delivered', 'Delayed', 'Revised', 'Missed', 'Unverifiable'].map((s) => `<option>${s}</option>`).join('')}</select>
              </label>
              <label class="v2-field">Source<input name="source" placeholder="Concall p. 4 / Filing" /></label>
            </div>
            <div><button class="v2-btn v2-btn-primary" type="submit">Log promise</button></div>
          </form>
        </section>

        <section class="v2-panel">
          <div class="v2-panel-head"><h2 class="v2-panel-title">Insider / PIT Disclosures</h2><span class="v2-tag">Confirmed Disclosure</span></div>
          <div class="v2-rows">
            ${insiders.length ? insiders.map((x) => `
              <div class="v2-row">
                <div><div class="v2-row-title">${esc(x.person || x.name || x.acquirer || 'Insider')}</div><div class="v2-row-sub">${esc(x.type || x.mode || '')} · ${esc(x.date || '')}</div></div>
                <span class="v2-tag">${esc(x.qty || x.shares || '—')}</span>
              </div>
            `).join('') : '<div class="small muted">No recent PIT insider disclosures returned for this symbol.</div>'}
          </div>
        </section>
      </div>
    `;
    $('#promise-form')?.addEventListener('submit', (ev) => {
      ev.preventDefault();
      const fd = new FormData(ev.target);
      state.promises.unshift({
        symbol: sym,
        metric: String(fd.get('metric')).trim(),
        target: String(fd.get('target')).trim(),
        deadline: String(fd.get('deadline')).trim(),
        status: String(fd.get('status')),
        source: String(fd.get('source')).trim(),
        loggedAt: new Date().toISOString().slice(0, 10),
      });
      writeJson(KEYS.promises, state.promises);
      renderResearch(view);
    });
    return;
  }

  if (state.researchTab === 'financials') {
    const p = bundle.prof || {};
    const m = p.multibaggerSignals || p.signals || {};
    const rows = [
      ['How much profit turns into real cash?', 'CFO / PAT (3Y) measures whether accounting profits actually enter the bank account.', m.cfoToPat3Y != null ? `${fmtNum(m.cfoToPat3Y, 2)}×` : 'Check filings'],
      ['Is growth earning strong returns on new capital?', 'Incremental ROIC 3Y = ΔEBIT ÷ ΔInvested Capital (exempt for banks/NBFCs).', m.incrementalRoic3Y != null ? `${fmtNum(m.incrementalRoic3Y, 1)}%` : 'Insufficient history'],
      ['Is asset/capex expansion disciplined?', 'Cooper, Gulen & Schill (2008): rapid capex without strong ROIC/CFO often drags returns.', m.assetBaseGrowth3Y != null ? `${fmtPct(m.assetBaseGrowth3Y, 1)}` : '—'],
      ['How stable are operating margins?', '5Y OPM range shows pricing power vs cyclical swings.', m.opmRange5Y != null ? `${fmtNum(m.opmRange5Y, 1)} pp` : '—'],
      ['Promoter pledge risk', 'High or rising pledges increase forced-selling risk during 40% drawdowns.', p.pledgedPct != null ? `${fmtNum(p.pledgedPct, 1)}%` : '—'],
    ];
    body.innerHTML = `
      <section class="v2-panel">
        <div class="v2-panel-head">
          <h2 class="v2-panel-title">Plain-English Financials &amp; Forensics · ${esc(sym)}</h2>
          <span class="v2-tag ${bundle.profOk ? 'up' : 'warn'}">${bundle.profOk ? 'Live profile loaded' : 'Profile unavailable'}</span>
        </div>
        ${info.isYoungIpo ? `<div class="v2-callout warn" style="margin-bottom:12px">Young IPO (${info.ageDays}d listed) — 3Y/5Y trend metrics will honestly display as insufficient history until more audited periods are filed.</div>` : ''}
        <div class="v2-rows">
          ${rows.map(([q, d, v]) => `
            <div class="v2-row">
              <div><div class="v2-row-title">${esc(q)}</div><div class="v2-row-sub">${esc(d)}</div></div>
              <div class="v2-row-val">${esc(v)}</div>
            </div>
          `).join('')}
        </div>
        <div style="margin-top:12px"><a class="v2-btn" href="/?classic=1#fundamentals?symbol=${encodeURIComponent(sym)}" target="_blank" rel="noopener">Open full quarterly &amp; annual tables ↗</a></div>
      </section>
    `;
    return;
  }

  if (state.researchTab === 'valuation') {
    const v = state.valInputs;
    const price = Number(v.price) || 1800;
    const eps = Number(v.eps) || 40;
    const growth = Number(v.growth) || 18;
    const years = Math.max(1, Math.min(15, Number(v.years) || 5));
    const curPe = eps > 0 ? price / eps : null;
    const exitEps = eps * Math.pow(1 + growth / 100, years);
    const multiples = [15, 20, 25, 30, 35, 40, 45, 50];
    body.innerHTML = `
      <div class="v2-callout">
        <strong>Expectations Lab (User Assumptions — NOT Price Targets):</strong> Test how much an exit P/E compression changes your annual return even if the business executes well.
      </div>
      <section class="v2-panel">
        <form class="v2-form-row" id="val-form" style="margin-bottom:14px">
          <label class="v2-field">Share price (₹)<input name="price" type="number" step="any" value="${price}" /></label>
          <label class="v2-field">Current EPS (₹)<input name="eps" type="number" step="any" value="${eps}" /></label>
          <label class="v2-field">Assumed EPS CAGR (%)<input name="growth" type="number" step="0.5" value="${growth}" /></label>
          <label class="v2-field">Holding period (years)<input name="years" type="number" min="1" max="15" value="${years}" /></label>
        </form>
        <div class="small muted" style="margin-bottom:12px">
          Current implied P/E: <strong>${curPe ? curPe.toFixed(1) + '×' : '—'}</strong> · Projected EPS in ${years}Y at ${growth}%: <strong>₹${exitEps.toFixed(2)}</strong>
        </div>
        <div class="v2-table-wrap">
          <table class="v2-table">
            <thead><tr><th>Exit P/E in ${years}Y</th><th class="num">Implied Value ₹</th><th class="num">Total Multiple</th><th class="num">Annualized Return</th></tr></thead>
            <tbody>
              ${multiples.map((m) => {
                const fv = exitEps * m;
                const mult = fv / price;
                const cagr = (Math.pow(mult, 1 / years) - 1) * 100;
                return `<tr><td><strong>${m}×</strong></td><td class="num">₹${fmtNum(fv, 0)}</td><td class="num">${mult.toFixed(2)}×</td><td class="num ${cagr >= 12 ? 'up' : cagr < 0 ? 'dn' : ''}">${fmtPct(cagr, 1)}</td></tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>
      </section>
    `;
    $('#val-form')?.addEventListener('input', (ev) => {
      const fd = new FormData(ev.currentTarget);
      state.valInputs = { price: fd.get('price'), eps: fd.get('eps'), growth: fd.get('growth'), years: fd.get('years') };
      renderResearch(view);
    });
    return;
  }

  if (state.researchTab === 'ownership') {
    body.innerHTML = `
      <div class="v2-grid-2">
        <section class="v2-panel">
          <div class="v2-panel-head"><h2 class="v2-panel-title">4-Bucket Evidence Standard</h2></div>
          <div class="v2-rows">
            <div class="v2-row"><div><div class="v2-row-title">1. Confirmed Disclosure</div><div class="v2-row-sub">Quarterly shareholding, PIT insider filings, bulk/block deals.</div></div><span class="v2-tag up">Verified</span></div>
            <div class="v2-row"><div><div class="v2-row-title">2. Observable Market Data</div><div class="v2-row-sub">Volume, delivery %, price range, F&amp;O OI &amp; rollover %.</div></div><span class="v2-tag accent">Market</span></div>
            <div class="v2-row"><div><div class="v2-row-title">3. Analytical Inference</div><div class="v2-row-sub">Accumulation/distribution estimates — never names specific institutions.</div></div><span class="v2-tag warn">Inferred</span></div>
            <div class="v2-row"><div><div class="v2-row-title">4. Unavailable</div><div class="v2-row-sub">Anonymous intraday order-flow identity cannot be known from public or TBT feeds.</div></div><span class="v2-tag">Honest</span></div>
          </div>
        </section>
        <section class="v2-panel">
          <div class="v2-panel-head"><h2 class="v2-panel-title">Live Derivatives &amp; Ownership Tools</h2></div>
          <p class="small muted" style="line-height:1.5;margin-top:0">Your full F&amp;O desk (option chain, 3-expiry rollover, carry, FII/DII positioning) and ownership tape are preserved intact and open directly for signed-in users.</p>
          <div class="v2-chips" style="margin-top:12px">
            <a class="v2-btn v2-btn-primary" href="/?classic=1#derivatives?symbol=${encodeURIComponent(sym)}" target="_blank" rel="noopener">Open Derivatives Desk ↗</a>
            <a class="v2-btn" href="/?classic=1#exchange-of-hands?symbol=${encodeURIComponent(sym)}" target="_blank" rel="noopener">Open Ownership Tape ↗</a>
          </div>
        </section>
      </div>
    `;
  }
}

/* ---- VIEW 5: MONITOR (Watchlist + Theses + Catalyst Radar) ---- */
function renderMonitor(view) {
  const today = new Date().toISOString().slice(0, 10);
  view.innerHTML = `
    <div class="v2-page-head">
      <div>
        <div class="v2-eyebrow">Monitor · Watchlist, Theses &amp; Catalyst Radar</div>
        <h1 class="v2-h1">Track what actually matters.</h1>
        <p class="v2-lead">Keep a calm shortlist (6–7 core holdings max) and auto-flag expired catalysts so stale narratives never linger.</p>
      </div>
    </div>

    <div class="v2-grid-2">
      <section class="v2-panel">
        <div class="v2-panel-head"><h2 class="v2-panel-title">Watchlist (${state.watchlist.length})</h2><button class="v2-btn" id="mon-add-btn">+ Add NSE stock</button></div>
        <div class="v2-rows">
          ${state.watchlist.map((sym) => {
            const th = state.theses[sym];
            return `<div class="v2-row">
              <div class="v2-row-link" data-open-sym="${esc(sym)}">
                <div class="v2-row-title">${esc(sym)} <span class="small muted">${esc(state.universeMap.get(sym)?.name || '')}</span></div>
                <div class="v2-row-sub">${th?.status ? esc(th.status) : 'No thesis logged yet'}</div>
              </div>
              <button class="v2-btn v2-btn-ghost small" data-rm-sym="${esc(sym)}">Remove</button>
            </div>`;
          }).join('') || '<div class="v2-empty">Your watchlist is empty.</div>'}
        </div>
      </section>

      <section class="v2-panel">
        <div class="v2-panel-head"><h2 class="v2-panel-title">Catalyst Radar (${state.catalysts.length})</h2></div>
        <div class="v2-rows">
          ${state.catalysts.map((c, idx) => {
            const past = c.targetDate && c.targetDate < today;
            return `<div class="v2-row">
              <div>
                <div class="v2-row-title">${esc(c.symbol)} · ${esc(c.title)}</div>
                <div class="v2-row-sub">Expected: ${esc(c.targetDate || 'TBD')} · ${esc(c.note || '')}</div>
              </div>
              <div class="v2-chips">
                <span class="v2-tag ${past ? 'warn' : 'accent'}">${past ? 'Past / Check outcome' : 'Upcoming'}</span>
                <button class="v2-btn v2-btn-ghost small" data-del-cat="${idx}">×</button>
              </div>
            </div>`;
          }).join('') || '<div class="small muted">No catalysts added yet.</div>'}
        </div>
        <form class="v2-form" id="cat-form" style="margin-top:14px;padding-top:12px;border-top:1px solid var(--line)">
          <div class="v2-form-row">
            <label class="v2-field">Symbol<input name="symbol" placeholder="e.g. DATAPATTNS" required /></label>
            <label class="v2-field">Expected date<input name="targetDate" type="date" /></label>
          </div>
          <label class="v2-field">Event description<input name="title" placeholder="e.g. New radar plant commissioning" required /></label>
          <label class="v2-field">Source / what to verify<input name="note" placeholder="Annual report / Reg-30 filing" /></label>
          <div><button class="v2-btn v2-btn-primary" type="submit">Add catalyst</button></div>
        </form>
      </section>
    </div>
  `;
  $('#mon-add-btn')?.addEventListener('click', openSearch);
  view.querySelectorAll('[data-open-sym]').forEach((el) => el.addEventListener('click', () => go('research', { symbol: el.dataset.openSym })));
  view.querySelectorAll('[data-rm-sym]').forEach((el) => el.addEventListener('click', () => toggleWatch(el.dataset.rmSym)));
  view.querySelectorAll('[data-del-cat]').forEach((el) => el.addEventListener('click', () => {
    state.catalysts.splice(Number(el.dataset.delCat), 1);
    writeJson(KEYS.catalysts, state.catalysts);
    renderMonitor(view);
  }));
  $('#cat-form')?.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const fd = new FormData(ev.target);
    state.catalysts.unshift({
      symbol: String(fd.get('symbol')).trim().toUpperCase(),
      targetDate: String(fd.get('targetDate') || ''),
      title: String(fd.get('title')).trim(),
      note: String(fd.get('note')).trim(),
    });
    writeJson(KEYS.catalysts, state.catalysts);
    renderMonitor(view);
  });
}

/* ---- MAIN RENDER ---- */
async function render() {
  const { route, sym, tab } = parseHash();
  state.route = route;
  if (sym) { state.symbol = sym; sessionStorage.setItem('samatva:active-symbol', sym); }
  if (tab) state.researchTab = tab;
  setActiveNav(route);
  const view = $('#v2-view');
  if (route === 'home') await renderHome(view);
  else if (route === 'discover') await renderDiscover(view);
  else if (route === 'edge') await renderEdge(view);
  else if (route === 'research') await renderResearch(view);
  else if (route === 'monitor') renderMonitor(view);
}

/* ---- BOOT ---- */
buildNav();
applyTheme(readJson(KEYS.theme, 'paper'));
$('#v2-theme-btn-top')?.addEventListener('click', toggleTheme);
$('#v2-theme-btn-rail')?.addEventListener('click', toggleTheme);
$('#v2-search-trigger')?.addEventListener('click', openSearch);
$('#v2-search-input')?.addEventListener('input', (ev) => renderSearchResults(ev.target.value));
$('#v2-search-input')?.addEventListener('keydown', (ev) => {
  if (ev.key === 'Enter') {
    ev.preventDefault();
    $('#v2-search-results .v2-search-hit')?.click();
  }
});
$('#v2-data-notes-btn')?.addEventListener('click', () => {
  $('#v2-notes-body').innerHTML = `
    <p><strong>Full NSE Universe:</strong> Merges official NSE <code>EQUITY_L.csv</code> (2,357 EQ stocks), official NSE listing dates (2,444+), and latest bhavcopy series (<code>EQ/BE/RR/SM/ST</code>) so micro-caps and young IPOs work on Day 1.</p>
    <p><strong>Chart Preservation:</strong> Your existing <code>quant-chart.js</code> canvas chart runs intact inside Research → Chart with <strong>Smart Zone Map</strong> (<code>SZM 10/14/0.4/0.8/3/1.5/20/1/2.5</code>) enabled automatically.</p>
    <p><strong>Leading Edge Isolation:</strong> Proprietary strategy <code>N8_MIX75_TH22</code> stays strictly read-only &amp; owner-isolated. Audit discrepancies (<code>in_top_basket: 0/36</code>, <code>2026 TRI = 0.0</code>, PIT sensitivity <code>13.68%</code>) are always shown honestly.</p>
    <p><strong>Evidence Integrity:</strong> Missing or unavailable upstream feeds are labeled unavailable — never zero or false-green.</p>
  `;
  $('#v2-notes-dialog').showModal();
});
document.addEventListener('keydown', (ev) => {
  if (ev.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '')) {
    ev.preventDefault();
    openSearch();
  }
});
window.addEventListener('hashchange', render);
ensureUniverse().then(() => { if (state.route === 'home' || state.route === 'research') render(); });
render();
