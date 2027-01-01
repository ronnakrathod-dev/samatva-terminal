import './table-focus.js';
import {mountSurface} from './samatva-surface.js';
import {workspaceMenu,diagnostics} from '/terminal-workspaces.js';
import {marketTicker} from '/market-ticker.js';
import {marketDesk} from '/market-desk.js';
import * as U from '/ui.js';
import * as D from '/data.js';
import {googleSession,mountGoogleAccount,trySilentGoogleSignIn,isOwnerAccount} from '/google-account.js';
import {initWorkspaceUxShell,updateWorkspaceShell} from './desk-navigation.js';

import {chartQueue} from '/screener-queue.js';
import {symbolSearch} from '/shell.js';
import {initCloudSync,syncCloudWithGoogleUser} from '/cloud-sync.js';

const root=document.querySelector('#main'),symbolField=document.querySelector('#global-symbol');
const lazyRoute=(load,pick)=>async ctx=>{const m=await load();if(ctx.valid())return m[pick](ctx)};
const routes={
 journal:lazyRoute(()=>import('/reliability.js'),'journal'),
 desk:marketDesk,
 conviction:lazyRoute(()=>import('/compounders-workspace.js'),'compoundersWorkspace'),
 'breakout-radar':lazyRoute(()=>import('/breakout-workspace.js'),'breakoutLab'),
 compounders:lazyRoute(()=>import('/compounders-workspace.js'),'compoundersWorkspace'),
 derivatives:lazyRoute(()=>import('/derivatives-desk.js'),'derivativesDesk'),
 'strategy-backtest':lazyRoute(()=>import('/strategy-backtest.js'),'strategyBacktest'),
 'exchange-of-hands':lazyRoute(()=>import('/research-lab.js'),'exchange'),
 business:lazyRoute(()=>import('/research-lab.js'),'business'),
 fundamentals:lazyRoute(()=>import('/company-profile.js'),'companyWorkspace'),
 'watch-quotes':async ctx=>{const m=await import('/quote-desk.js');if(ctx.valid())return m.quoteDesk(ctx,false)},
 'market-breadth':lazyRoute(()=>import('/market-breadth.js'),'marketBreadth'),
 'legal':legalDesk,
 technicals,
 rotation:lazyRoute(()=>import('/rotation.js'),'desk'),
 connections,
 'money-flow':lazyRoute(()=>import('/money-flow.js'),'moneyFlow')
};
const titles={journal:'Research journal',conviction:'Conviction Engine','breakout-radar':'Breakout & pullback',compounders:'Multibagger & Compounders',derivatives:'Derivatives Desk','strategy-backtest':'Strategy backtest',business:'Filings & peers','exchange-of-hands':'Ownership changes',fundamentals:'Company research',desk:'Market desk','watch-quotes':'Watchlist','market-breadth':'Market breadth',legal:'Terms & privacy',technicals:'Charts',rotation:'Sector rotation',connections:'Data sources','money-flow':'Money flow'}
const aliases={pulse:'desk',portfolio:'watch-quotes','client-deals':'exchange-of-hands','conviction-engine':'conviction',emerging:'market-breadth',horizons:'fundamentals',breakouts:'breakout-radar',pullback:'breakout-radar',options:'derivatives','option-chain':'derivatives',greeks:'derivatives',fo:'derivatives',multibagger:'compounders','long-term':'compounders','bullish-confirmation':'technicals',terms:'legal',privacy:'legal',disclaimer:'legal',benchmark:'market-breadth','smart-money':'exchange-of-hands',insider:'exchange-of-hands',internals:'money-flow',settings:'connections',data:'connections'}

function legalDesk(ctx){
 ctx.root.innerHTML=U.head('Terms, Privacy & Research Disclaimer','Important regulatory, execution, and browser-storage disclosures for Samatva Terminal.','<a class="button" href="#technicals">Back to Charts</a>','Legal & Provenance')+
  '<div class="info-grid">'+
  U.card('1. Educational & Quantitative Research Only (Non-Advisory)',
   '<div class="pad"><p><strong>Samatva Terminal is not registered with SEBI as a Research Analyst (RA), Investment Adviser (IA), Portfolio Manager (PMS), or Stock Broker.</strong></p>'+
   '<p>All charts, breakout probabilities, Monte Carlo simulations, statistical entry/SL/target levels, institutional flow classifications, and paper simulators are mathematical outputs generated strictly from historical &amp; public exchange data for <strong>research and educational use only</strong>.</p>'+
   '<p>Nothing shown in this application constitutes a recommendation, tip, target guarantee, or solicitation to buy or sell any security. Markets involve substantial risk of loss; always validate levels independently before trading.</p></div>')+
  U.card('2. Zerodha Kite Trade Execution & Holdings Custody',
   '<div class="pad"><p>Order tickets launched from Samatva route directly to <strong>Zerodha Kite</strong> (<code>kite.zerodha.com</code>) via official Kite Publisher checkout where you authenticate and confirm every order manually inside Zerodha.</p>'+
   '<p>Samatva charges <strong>₹0 execution commission</strong> and never pools funds or custody. Executed shares, cash balances, margin obligations, statutory taxes (STT, GST, Stamp Duty, Exchange &amp; SEBI fees), and DEMAT holdings remain strictly in your own Zerodha &amp; CDSL accounts.</p>'+
   '<p>When you opt to sync live Holdings/Positions via Personal Kite API, your temporary access token is sealed inside an encrypted <code>HttpOnly; Secure</code> cookie on your own browser and auto-expires daily around 06:00 AM IST.</p></div>')+
  U.card('3. Privacy Policy & Browser Data Storage',
   '<div class="pad"><p>Watchlists, chart drawings, screener notes, saved workspaces, and optional Kite Publisher API key preferences are saved locally in your own browser (<code>localStorage</code> / <code>IndexedDB</code>). They are not sold or published to third parties.</p>'+
   '<p>Account-linked Upstox sessions are encrypted on the server for access across your devices. Disconnect in Data Sources to remove the stored link. Google Sign-In verifies your identity session via cryptographic cookie verification on Cloudflare Edge without exposing private broker secrets to client JavaScript.</p></div>')+
  '</div>';
}
const read=key=>{try{return localStorage.getItem(key)}catch{return null}};
const save=(key,value)=>{try{localStorage.setItem(key,value)}catch{}};
const themes=['black','dark','aurora','light','paper'];

function syncThemeButtons(){
 const cur=document.documentElement.dataset.theme;
 for(const btn of document.querySelectorAll('[data-ab-theme]')){
  btn.setAttribute('aria-pressed',String(btn.dataset.abTheme===cur));
 }
 const sel=document.querySelector('#equora-theme');
 if(sel)sel.value=cur;
}

function applyTheme(theme){
 document.documentElement.dataset.theme=themes.includes(theme)?theme:'dark';
 const color={black:'#000000',dark:'#070d10',aurora:'#060A14',light:'#F4F2EC',paper:'#EFECE4'}[document.documentElement.dataset.theme];
 const meta=document.querySelector('meta[name="theme-color"]');
 if(meta)meta.content=color;
 save('aether:theme',document.documentElement.dataset.theme);
 syncThemeButtons();
 window.dispatchEvent(new Event('aether-theme'));
}
applyTheme(read('aether:theme')||'dark');
function applyCbPalette(mode){
 const next=mode==='cb'?'cb':'standard';
 document.documentElement.dataset.cbPalette=next;
 save('equora:cb-palette',next);
 for(const btn of document.querySelectorAll('[data-cb-choice]')){
  btn.setAttribute('aria-pressed',String(btn.dataset.cbChoice===next));
 }
 window.dispatchEvent(new Event('aether-theme'));
}
if(read('samatva:palette-reset-v2')!=='1'){save('equora:cb-palette','standard');save('samatva:palette-reset-v2','1');}
applyCbPalette(read('equora:cb-palette')==='cb'?'cb':'standard');
function applyMotion(mode){
 const sysReduced=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 const next=mode==='reduced'||(!mode&&sysReduced)?'reduced':'normal';
 document.documentElement.dataset.motion=next;
 if(mode)save('equora:motion',next);
 for(const btn of document.querySelectorAll('[data-motion-choice]')){
  btn.setAttribute('aria-pressed',String(btn.dataset.motionChoice===next));
 }
}
applyMotion(read('equora:motion'));

const savedFont=read('aether:font');
function applyFont(font){
 const next=['inter','plex','system'].includes(font)?font:'inter';
 document.documentElement.dataset.font=next;
 save('aether:font',next);
 for(const btn of document.querySelectorAll('[data-ab-font]')){
  btn.setAttribute('aria-pressed',String(btn.dataset.abFont===next));
 }
 const sel=document.querySelector('#equora-font');
 if(sel)sel.value=next;
}
applyFont(savedFont);

function applyDensity(mode){
 const next=mode==='compact'?'compact':'comfortable';
 document.documentElement.dataset.density=next;
 save('equora:density',next);
 for(const btn of document.querySelectorAll('[data-density-choice]')){
  btn.setAttribute('aria-pressed',String(btn.dataset.densityChoice===next));
 }
}
applyDensity(read('equora:density')||'comfortable');

for(const btn of document.querySelectorAll('[data-ab-theme]')){
 btn.addEventListener('click',()=>applyTheme(btn.dataset.abTheme));
}
for(const btn of document.querySelectorAll('[data-density-choice]')){
 btn.addEventListener('click',()=>applyDensity(btn.dataset.densityChoice));
}
for(const btn of document.querySelectorAll('[data-ab-font]')){
 btn.addEventListener('click',()=>{applyFont(btn.dataset.abFont);window.dispatchEvent(new Event('resize'));});
}
for(const btn of document.querySelectorAll('[data-cb-choice]')){
 btn.addEventListener('click',()=>applyCbPalette(btn.dataset.cbChoice));
}
for(const btn of document.querySelectorAll('[data-motion-choice]')){
 btn.addEventListener('click',()=>applyMotion(btn.dataset.motionChoice));
}

symbolSearch(D.api);

async function technicals(ctx){
 const params=new URLSearchParams(location.hash.split('?')[1]||'');
 const requested=params.get('symbol')||ctx.params.get('symbol')||D.symbolValue();
 let symbol=requested;
 if(!/^[A-Z0-9&.\-^_:=]{1,60}$/.test(requested)||requested.includes(':')){
  ctx.root.innerHTML=U.loading('Resolving stock symbol…');
  symbol=await D.resolveSymbol(requested);
  if(!ctx.valid())return;
 }
 if(!params.has('symbol')||params.get('symbol')!==symbol){
  params.set('symbol',symbol);
  history.replaceState(history.state,'','#technicals?'+params);
 }
 save('aetherV8Symbol',symbol);symbolField.value=symbol;
 ctx.root.innerHTML='<header class="chart-workspace-head"><div class="chart-heading"><h1>'+U.esc(symbol)+'</h1><span class="chart-exch-badge">NSE</span></div><div class="chart-header-actions"><a class="button" href="#conviction?view=confirm&symbol='+encodeURIComponent(symbol)+'">Confirm ↗</a><button type="button" id="chart-head-watch" class="chart-watch-pill" aria-pressed="false">☆ Watch</button><details class="instrument-actions"><summary aria-label="Symbol actions" title="Symbol actions">⋯</summary><div class="instrument-action-popover"><a class="rx-link" href="#business?symbol='+encodeURIComponent(symbol)+'">Filings &amp; peers</a><div id="chart-queue"></div><div data-saved-chart-menu></div></div></details></div></header><div id="technical-terminal">'+U.loading('Opening chart…')+'</div>';
 chartQueue(ctx.root.querySelector('#chart-queue'),symbol);
 const headWatch=ctx.root.querySelector('#chart-head-watch');
 const syncHeadWatch=()=>{
  const saved=D.workspace?.watchlist?.includes(symbol);
  if(headWatch){
   headWatch.textContent=saved?'★ Watching':'☆ Watch';
   headWatch.setAttribute('aria-pressed',String(Boolean(saved)));
  }
 };
 syncHeadWatch();
 if(headWatch){
  headWatch.onclick=async()=>{
   headWatch.disabled=true;
   try{await D.refreshWorkspace();await D.pin(symbol);syncHeadWatch();const qPin=ctx.root.querySelector('#chart-pin');if(qPin){qPin.textContent=headWatch.textContent;qPin.setAttribute('aria-pressed',headWatch.getAttribute('aria-pressed'));}}
   catch(err){U.toast(err.message)}finally{headWatch.disabled=false}
  };
 }
 window.addEventListener('equora-watchlist',syncHeadWatch);
 ctx.cleanup(()=>window.removeEventListener('equora-watchlist',syncHeadWatch));
 ctx.cleanup(workspaceMenu(ctx.root.querySelector('[data-saved-chart-menu]'),symbol));
 const {terminal}=await import('/pro.js');
 if(ctx.valid())await terminal({
  ...ctx,
  root:ctx.root.querySelector('#technical-terminal'),
  chartHeading:ctx.root.querySelector('.chart-workspace-head')
 });
}

 async function connections(ctx){
 ctx.root.innerHTML=U.head('Data Sources & BYOK Keys','Bring your own API keys — every Google account runs in an isolated, AES-256-GCM encrypted workspace.','<a class="button" href="#technicals">Charts</a>')+
  U.card('BYOK · Bring Your Own Keys (Multi-User Isolated)','<div class="pad"><p><strong>Public research works with zero keys.</strong> To unlock live intraday feeds, Order Book / Dynamic OFI, holdings sync, or PDF transcript extraction, connect <strong>your own</strong> keys below:</p><ul style="margin:6px 0 0 18px;font-size:13px;line-height:1.6"><li><strong>Upstox Analytics Token</strong> — Live intraday candles, quotes &amp; Dynamic OFI Order Book (synced across your devices, never shared).</li><li><strong>Gemini API Key (Optional)</strong> — Free Google AI Studio key for verbatim Concall &amp; Annual Report PDF extraction.</li><li><strong>FYERS / Zerodha Kite (Optional)</strong> — Secondary intraday backup and personal holdings sync.</li></ul></div>')+
  '<div id="service-status" class="section">'+U.loading('Verifying live market data providers…')+'</div>'+
  '<div class="section" id="verified-market-data"></div><div class="section" id="hosted-upstox">'+U.loading('Checking Upstox…')+'</div><div class="section" id="byok-gemini">'+U.loading('Checking Gemini key…')+'</div><div class="section" id="hosted-fyers">'+U.loading('Checking FYERS…')+'</div><div class="section" id="hosted-kite"></div>'+
  '<div class="info-grid settings-grid section">'+U.card('Appearance','<div class="pad actions"><label>Theme<select id="equora-theme"><option value="dark">Dusk (Obsidian)</option><option value="black">Monolith (OLED Black)</option><option value="aurora">Aurora (Midnight Science)</option><option value="light">Canvas (Atlas Light)</option><option value="paper">Paper (Warm Archival)</option></select></label>'+
   '<label>Font<select id="equora-font"><option value="inter">Inter Variable</option><option value="plex">IBM Plex Sans</option><option value="system">System UI</option></select></label></div>')+
  U.card('Browser workspace','<div class="pad"><p>Export your saved workspace as a JSON file.</p><button id="workspace-export">Export saved workspace</button></div>')+'</div>';
 const diagnosticsSlot=document.createElement('div');ctx.root.append(diagnosticsSlot);diagnostics(diagnosticsSlot);
 const theme=ctx.root.querySelector('#equora-theme'),font=ctx.root.querySelector('#equora-font');
 theme.value=document.documentElement.dataset.theme;font.value=document.documentElement.dataset.font;
 theme.onchange=()=>applyTheme(theme.value);
 font.onchange=()=>{applyFont(font.value);window.dispatchEvent(new Event('resize'))};
 ctx.root.querySelector('#workspace-export').onclick=async()=>{
  try{const snapshot=await D.api('backup');U.download('samatva-workspace.json',snapshot)}catch(err){U.toast(err.message)}
 };
 const [{hub,renderFyers},{renderVerification},{renderUpstox},{renderByokGemini}]=await Promise.all([
  import('/sources.js'),
  import('/verified-market.js'),
  import('/upstox-connection.js'),
  import('/byok-gemini.js')
 ]);
 if(!ctx.valid())return;
 await Promise.all([hub(ctx),renderVerification(ctx),renderFyers(ctx,D),renderUpstox(ctx),renderByokGemini(ctx)]);
}

let generation=0,cleanups=[];
async function navigate(){
 for(const dispose of cleanups.splice(0)){try{dispose()}catch{}}
 D.resetRequests();
 const revision=++generation,[key,query='']=location.hash.slice(1).split('?');
 const route=Object.hasOwn(routes,key)?key:Object.hasOwn(aliases,key)?aliases[key]:'desk';
 if(key!==route){
  const params=new URLSearchParams(query);
  if(route==='technicals'){
   for(const name of [...params.keys()])if(!['symbol','frame','interval','range','benchmark','asOf','anchor','panel','blueprint'].includes(name))params.delete(name);
  }
  history.replaceState(history.state,'','#'+route+(params.size?'?'+params:''));
 }
 document.body.dataset.route=route;
 document.title='Samatva Terminal · '+titles[route];
 updateWorkspaceShell(route);
 for(const link of document.querySelectorAll('[data-destination]')){
  if(link.dataset.destination===(route==='business'?'fundamentals':route))link.setAttribute('aria-current','page');
  else link.removeAttribute('aria-current');
 }
 window.scrollTo({top:0,behavior:'instant'});
 const selected=new URLSearchParams(query)
 const NON_EQUITY=new Set(['NIFTY','BANKNIFTY','SENSEX','INDIA_VIX','NIFTY500','FINNIFTY','MIDCPNIFTY']);
 const STOCK_ROUTES=new Set(['technicals','fundamentals','business','conviction','breakout-radar','compounders','derivatives','strategy-backtest','exchange-of-hands']);
 if(STOCK_ROUTES.has(route)){
  const savedSym=sessionStorage.getItem('samatva:active-symbol')||sessionStorage.getItem('research-company')||read('aetherV8Symbol');
  if(!selected.has('symbol')&&savedSym)selected.set('symbol',savedSym);
  const sym=selected.get('symbol');
  if(sym){
   symbolField.value=sym;
   if(!NON_EQUITY.has(sym)){
    sessionStorage.setItem('samatva:active-symbol',sym);
    sessionStorage.setItem('research-company',sym);
    save('aetherV8Symbol',sym);
   }
  }
 }
 const ctx={root,params:selected,valid:()=>revision===generation,cleanup:fn=>cleanups.push(fn)};
 root.innerHTML=U.loading();
 try{
  const pending=routes[route](ctx)
  if(ctx.valid())mountSurface(ctx,route)
  if(document.documentElement.dataset.motion!=='reduced'&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
   root.animate([{opacity:.58,translate:'0 5px'},{opacity:1,translate:'0 0'}],{duration:195,easing:'ease-out'})
  }
  await pending;
 }
 catch(err){
  if(/ChunkLoadError|Failed to fetch dynamically imported module|Importing a module script failed/i.test(err?.message||'')&&sessionStorage.getItem('samatva:chunk-reload')!=='1'){
   sessionStorage.setItem('samatva:chunk-reload','1');
   location.reload();
   return;
  }
  if(ctx.valid()&&!D.cancelled(err))root.innerHTML=U.head('Could not open '+titles[route],'Try refreshing this view.')+U.error(err);
 }
}

document.querySelector('#global-search').onsubmit=async event=>{
 event.preventDefault();
 const button=event.currentTarget.querySelector('button');
 button.disabled=true;
 try{
  const symbol=await D.resolveSymbol(symbolField.value);
  const cur=document.body.dataset.route;
  const stayRoutes=new Set(['technicals','fundamentals','business','conviction','breakout-radar','compounders','derivatives','strategy-backtest','exchange-of-hands']);
  const target=stayRoutes.has(cur)?cur:'fundamentals';
  location.hash=target+'?'+new URLSearchParams({symbol});
 }
 catch(err){if(!D.cancelled(err))U.toast(err.message)}
 finally{button.disabled=false}
};

/* Global Command Palette (Ctrl/Cmd+K) */
const cmdkDlg=document.querySelector('#ab-cmdk'),cmdkInput=document.querySelector('#ab-cmdk-input'),cmdkList=document.querySelector('#ab-cmdk-list');
let cmdkIdx=0;
const cmdActions=[
 {id:'r-leading',label:'Leading Edge · P7, Risk First, VCP and Logistic',run:()=>location.hash='#conviction?view=leading'},
 {id:'r-conv',label:'Conviction Engine',run:()=>location.hash='#conviction'},
 {id:'r-bo',label:'Breakout & pullback · S2P R25 · L10',run:()=>location.hash='#breakout-radar'},
 {id:'r-comp',label:'Multibagger & High-Growth Compounders (>1Y)',run:()=>location.hash='#compounders'},
 {id:'r-deriv',label:'Derivatives Desk · Strike Chain, Greeks & Party OI',run:()=>location.hash='#derivatives'},
 {id:'r-test',label:'Strategy backtest',run:()=>location.hash='#strategy-backtest'},
 {id:'r-fund',label:'Company fundamentals',run:()=>location.hash='#fundamentals'},
 {id:'r-desk',label:'Market desk',run:()=>location.hash='#desk'},
 {id:'r-tech',label:'Workspace: Charts Studio',hint:'1',run:()=>location.hash='#technicals'},
 {id:'r-watch',label:'Workspace: Watchlist Quotes',hint:'2',run:()=>location.hash='#watch-quotes'},
 {id:'r-breadth',label:'Workspace: Market Breadth',hint:'3',run:()=>location.hash='#market-breadth'},
 {id:'r-changes',label:'Ownership changes and exchange disclosures',run:()=>location.hash='#exchange-of-hands'},
 {id:'r-business',label:'Filings and peer comparison',hint:'4',run:()=>location.hash='#business'},
 {id:'r-flow',label:'Intelligence: Money Flow & FII/DII',hint:'5',run:()=>location.hash='#money-flow'},
 {id:'r-rot',label:'Intelligence: Sector Rotation',hint:'6',run:()=>location.hash='#rotation'},
 {id:'r-legal',label:'Legal: Terms, Privacy & Disclaimer',hint:'L',run:()=>location.hash='#legal'},
 {id:'r-data',label:'Provenance: Data Sources & Verification',hint:'8',run:()=>location.hash='#connections'},
 {id:'s-rel',label:'Symbol: RELIANCE',hint:'NSE',run:()=>D.go('technicals','RELIANCE')},
 {id:'s-tcs',label:'Symbol: TCS',hint:'NSE',run:()=>D.go('technicals','TCS')},
 {id:'s-hdfc',label:'Symbol: HDFCBANK',hint:'NSE',run:()=>D.go('technicals','HDFCBANK')},
 {id:'s-infy',label:'Symbol: INFY',hint:'NSE',run:()=>D.go('technicals','INFY')},
 {id:'t-dark',label:'Theme: Dusk (Obsidian)',hint:'Theme',run:()=>applyTheme('dark')},
 {id:'t-black',label:'Theme: Monolith OLED Black',hint:'Theme',run:()=>applyTheme('black')},
 {id:'t-aurora',label:'Theme: Aurora Midnight Science',hint:'Theme',run:()=>applyTheme('aurora')},
 {id:'t-light',label:'Theme: Canvas (Atlas Light)',hint:'Theme',run:()=>applyTheme('light')},
 {id:'t-paper',label:'Theme: Paper Warm Archival',hint:'Theme',run:()=>applyTheme('paper')},
 {id:'u-workspaces',label:'Open all workspaces',hint:'[',run:()=>openWorkspaces()},
 {id:'u-den',label:'Table: Toggle Compact / Comfort Density',hint:'Density',run:()=>applyDensity(document.documentElement.dataset.density==='compact'?'comfortable':'compact')}
];

function renderCmdk(){
 if(!cmdkList)return;
 const q=(cmdkInput?.value||'').trim().toLowerCase();
 let items=cmdActions.filter(a=>(a.id!=='r-deriv'||isOwnerAccount())&&(!q||a.label.toLowerCase().includes(q)||a.hint?.toLowerCase().includes(q)));
 if(q&&/^[a-z0-9&.\-]{2,15}$/i.test(q)){
  const sym=q.toUpperCase();
  if(!items.some(i=>i.label==='Symbol: '+sym)){
   items=[{id:'open-sym',label:'Open Chart: '+sym,hint:'Resolve NSE',run:()=>D.go('technicals',sym)},...items];
  }
 }
 if(!items.length)items=[{id:'none',label:'No matching commands or symbols',hint:'',run:()=>{}}];
 cmdkIdx=Math.max(0,Math.min(cmdkIdx,items.length-1));
 cmdkList.innerHTML=items.map((it,i)=>'<button type="button" class="cmdk-item" role="option" aria-selected="'+(i===cmdkIdx)+'" data-cmd-idx="'+i+'"><span>'+U.esc(it.label)+'</span><small>'+U.esc(it.hint)+'</small></button>').join('');
 for(const el of cmdkList.querySelectorAll('[data-cmd-idx]')){
  el.onclick=()=>{const it=items[Number(el.dataset.cmdIdx)];cmdkDlg?.close();it?.run()};
 }
 cmdkList._items=items;
}
function openCmdk(){
 if(!cmdkDlg)return;
 if(cmdkDlg.open){cmdkDlg.close();return;}
 if(cmdkInput)cmdkInput.value='';
 cmdkIdx=0;
 renderCmdk();
 cmdkDlg.showModal();
 cmdkInput?.focus();
}
document.querySelector('#ab-cmdk-trigger')?.addEventListener('click',openCmdk);
document.querySelector('#ab-cmdk-close')?.addEventListener('click',()=>cmdkDlg?.close());
cmdkInput?.addEventListener('input',()=>{cmdkIdx=0;renderCmdk()});
cmdkInput?.addEventListener('keydown',e=>{
 const items=cmdkList?._items||[];
 if(e.key==='ArrowDown'){e.preventDefault();cmdkIdx=(cmdkIdx+1)%Math.max(1,items.length);renderCmdk()}
 else if(e.key==='ArrowUp'){e.preventDefault();cmdkIdx=(cmdkIdx-1+Math.max(1,items.length))%Math.max(1,items.length);renderCmdk()}
 else if(e.key==='Enter'){e.preventDefault();const it=items[cmdkIdx];cmdkDlg?.close();it?.run()}
});

document.addEventListener('keydown',event=>{
 if(document.querySelector('dialog[open]'))return;
 if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='k'){
  event.preventDefault();openCmdk();return;
 }
 if(event.target.closest?.('input,textarea,select,[contenteditable],dialog'))return;
 if(event.key==='/'&&!event.ctrlKey&&!event.metaKey&&!event.altKey){
  event.preventDefault();symbolField.focus();return;
 }
 if(event.key==='['&&!event.ctrlKey&&!event.metaKey&&!event.altKey){
  event.preventDefault();openWorkspaces();return;
 }
 if(document.body.dataset.route==='technicals'&&!event.ctrlKey&&!event.metaKey&&!event.altKey){
  const k=event.key.toLowerCase();
  const curSym=(new URLSearchParams(location.hash.split('?')[1]||'').get('symbol')||symbolField.value||'').toUpperCase();
  if(k==='j'||k==='k'){
   let list=[];
   try{list=JSON.parse(sessionStorage.getItem('samatva:shortlist:v1')||'[]');}catch{}
   if(!list.length)list=(D.workspace?.watchlist||[]).slice();
   if(list.length){
    const idx=list.indexOf(curSym);
    const nextIdx=k==='j'?(idx+1)%list.length:(idx-1+list.length)%list.length;
    location.hash='technicals?'+new URLSearchParams({symbol:list[nextIdx]});
    event.preventDefault();return;
   }
  }else if(k==='w'){
   document.querySelector('#chart-head-watch')?.click();event.preventDefault();return;
  }else if(k==='e'&&curSym){
   location.hash='fundamentals?'+new URLSearchParams({panel:'evidence',symbol:curSym});event.preventDefault();return;
  }else if(k==='n'&&curSym){
   let box=document.querySelector('#samatva-quick-note');
   if(!box){
    box=document.createElement('dialog');
    box.id='samatva-quick-note';
    box.className='modal';
    box.innerHTML='<form method="dialog" class="modal-pad"><h2>Research note · <span></span></h2><textarea rows="4" style="width:100%;margin:8px 0" placeholder="Key thesis, trigger, or invalidation…"></textarea><div class="modal-actions"><button value="cancel">Cancel</button><button value="save" class="primary">Save note</button></div></form>';
    document.body.append(box);
   }
   const key='samatva:notes:'+curSym;
   box.querySelector('h2 span').textContent=curSym;
   const ta=box.querySelector('textarea');
   ta.value=read(key)||'';
   box.onclose=()=>{if(box.returnValue==='save'){save(key,ta.value);U.toast('Note saved for '+curSym);}};
   box.showModal();ta.focus();event.preventDefault();return;
  }
 }
 if('12345678l'.includes(event.key.toLowerCase())){
  if(!event.ctrlKey&&!event.metaKey&&!event.altKey){
   const map={'1':'#technicals','2':'#watch-quotes','3':'#market-breadth','4':'#business','5':'#money-flow','6':'#rotation','7':'#fundamentals','8':'#connections','l':'#legal'};
   location.hash=map[event.key.toLowerCase()];
  }
 }
});

document.querySelector('.skip').onclick=event=>{event.preventDefault();root.focus()};
const guide=document.querySelector('#equora-guide-dialog');
const launcher=document.querySelector('#workspace-launcher');
function openWorkspaces(){
 if(!launcher.open)launcher.showModal();
}
document.querySelector('#ab-mobile-menu').addEventListener('click',openWorkspaces);
launcher.addEventListener('click',event=>{
 if(event.target===launcher)launcher.close();
 if(event.target.closest('a[href^="#"]')){
  launcher.close();
  root.focus({preventScroll:true});
 }
});
document.querySelector('#mobile-drawer-cmdk').addEventListener('click',()=>{
 launcher.close();
 openCmdk();
});
document.querySelector('#mobile-drawer-guide').addEventListener('click',()=>{
 launcher.close();
 guide.showModal();
});
window.addEventListener('hashchange',()=>{if(launcher.open)launcher.close();});
document.querySelector('#equora-guide').onclick=()=>guide.showModal();
guide.addEventListener('click',event=>{
 if(event.target.closest('a[href^="#"]'))guide.close();
});
for(const trigger of document.querySelectorAll('[data-research-drawer]'))trigger.onclick=async()=>{
 const {drawer}=await import('/research-lab.js');drawer()
}
const appearance=document.querySelector('#appearance-dialog');
document.querySelector('#appearance-open').onclick=()=>appearance.showModal();
document.querySelector('#mobile-appearance-open').onclick=()=>{launcher.close();appearance.showModal();};
appearance.addEventListener('click',event=>{if(event.target===appearance)appearance.close();});
async function start(){
 try{
  marketTicker(document.querySelector('[data-market-ticker]'));
  initCloudSync();
  window.addEventListener('equora-account-change',ev=>{
   syncCloudWithGoogleUser(ev?.detail?.user||null);
   if(!ev.detail?.initial&&['connections','derivatives'].includes(document.body.dataset.route))navigate();
  });
  await D.boot();
  mountGoogleAccount();
  try{
   if(!location.hash)history.replaceState(history.state,'','#desk');
  }catch{}
  document.documentElement.dataset.equoraReady='true';
  window.addEventListener('hashchange',navigate);
  await navigate();
 }catch(err){root.innerHTML=U.head('Workspace could not open','Reload to try again.')+U.error(err)}
}
if(window.samatvaScope){initWorkspaceUxShell();start();}
else document.body.textContent='Private storage could not open. Enable browser storage and reload.';
