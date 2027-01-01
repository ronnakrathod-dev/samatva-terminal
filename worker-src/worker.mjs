import {weeklyRotation} from './weekly-rotation.mjs';
import {ledger} from './nse-ledger.mjs';
import {disclosures} from './disclosures.mjs';
import {serveEmerging,emerging} from './conviction/emerging.mjs';
import {publishedCashFlow} from './lib/published-flows.mjs';
import {companyProfile} from './lib/company-profile.mjs';
import {companyDeep} from './lib/company-deep.mjs';
import {getFuturesOiSeries} from './lib/futures-oi-series.mjs';
import {getFpiSectorFlows} from './lib/fpi-sector-flows.mjs';
import {analystReview} from './conviction/conviction-analyst.mjs';
import {routeConvictionScan,routeConvictionDossier,routeConvictionRawBatch,MARKET_SNAPSHOT_MODEL} from './conviction/conviction-service.mjs';
import Lazy from './cloud/lazy-engines.cjs';
import {authEnabled,googleAuth,isOwner,signedInUser} from './lib/google-auth.mjs';
import {routeFyers,sessionFor,fyersQuotes,fyersHistory,verifyFyersSession} from './lib/hosted-fyers.mjs';
import Intraday from './lib/intraday.cjs';
import MarketData from './lib/market-data.cjs';
import Q from './cloud/quant.cjs';
import {routeUpstox,upstoxSession,upstoxKey,upstoxHistory,upstoxDailyHistory,upstoxCashQuotes,verifyUpstoxSession} from './lib/hosted-upstox.mjs';
import {routeKite,kiteConnectionSummary} from './lib/hosted-kite.mjs';
import {routeCloudState} from './lib/cloud-state.mjs';
import {routePortfolioBenchmarks} from './lib/portfolio-benchmarks.mjs';
import {routeDerivativesLevels} from './lib/derivatives-levels.mjs';
import {routeDerivativesDesk} from './lib/derivatives-desk.mjs';
import {routeCompounders} from './lib/compounder-screener.mjs';
import Monitor from './lib/market-monitor.cjs';
import API from './cloud/api.cjs';
import P from './cloud/providers.cjs';
import Public from './cloud/public-data.cjs';
import Symbols from './cloud/symbols.cjs';
import Policy from './lib/quote-policy.cjs';

let _Advanced,_Automatic,_Original,_Governance,_Disclosures,_rotation,_holdings;
const getAdvanced=()=>Lazy.advanced();
const getAutomatic=()=>_Automatic||(_Automatic=Lazy.automatic().create(P));
const getOriginal=()=>_Original||(_Original=Lazy.original().create(P));
const getGovernance=()=>_Governance||(_Governance=Lazy.governance().create(P,Symbols));
const getDisclosures=()=>_Disclosures||(_Disclosures=Lazy.disclosures().create(P));
const monitor=Monitor.create(P);
const getRotation=()=>_rotation||(_rotation=Lazy.rotation().create(P,Public,Symbols,monitor.indexSnapshot));
const getHoldings=()=>_holdings||(_holdings=Lazy.holdings().create(P));
import { fetchLeaderboardFromDb, fetchExcursionDatasetFromDb, fetchValidationReportFromDb } from './research/research-store.mjs';
import { runDailyResearchIngestion } from './research/daily-cron.mjs';
const reads=new Set(['index-ticker','stock-futures-snapshot','futures-oi-series','sector-snapshot','money-flow','insiders','ownership-index','price-extremes','smart-money','company-lens','market-breadth','participation-watch','sector-performance','action-review','assurance','rotation','session','resolve','symbols','connections','quotes','history','intraday-history','company','analytics','filings','radar','pro','peers','research-meta','quant','automatic-research','original-financials','financial-peers','governance','disclosures','data-health','sources','derivatives-levels','derivatives-desk','compounders','research-forward']);
const computes=new Set(['backtest','strategy-scan','strategy-validation','dcf','rule-study','rank-validation','reverse-dcf','scan','breakout-engine','portfolio-benchmarks']),budgets=new Map(),staleQuotes=new Map(),postJsonCache=new Map();
const headers={'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'};
const response=(data,status=200)=>new Response(JSON.stringify(data),{status,headers});
const settled=async fn=>{try{return{ok:true,data:await fn()}}catch(e){return{ok:false,error:e.message,code:e.code}}};
function described(q){return {...q,...Policy.describe(q),fetchedAt:q._fetchedAt||new Date().toISOString()};}
async function quote(symbol,session){
 const rows=await fyersQuotes([symbol],session),q=rows.get(symbol);
 return described(q||{...await Public.quote(symbol),...(session?{fallbackReason:'FYERS quote unavailable for this request'}:{})});
}
async function research(symbol,session){const [d,actions]=await Promise.all([getAutomatic().research(symbol,sym=>quote(sym,session)),settled(()=>Public.corporateActions(symbol))]);return Lazy.automatic().guardValuation(d,actions);}
async function actionReview(sym){
   const sourceURL='https://www.nseindia.com/api/corporates-corporateActions?index=equities&symbol='+encodeURIComponent(sym);
   const [exchange,provider]=await Promise.all([settled(()=>P.cached('exchange-actions:'+sym,()=>P.fetchJson(sourceURL,{timeout:10000}),900000)),settled(()=>Public.corporateActions(sym))]);
   const available=exchange.ok&&Array.isArray(exchange.data);
   return {symbol:sym,sourceURL,exchangeAvailable:available,providerAvailable:provider.ok,
     events:available?Lazy.actions().reconcile(sym,exchange.data,provider.data):[]};
 }
async function ownershipIndex(sym){
 const source='https://www.nseindia.com/api/corporate-share-holdings-master?index=equities&symbol='+encodeURIComponent(sym);
 return P.cached('ownership-index:'+sym,async()=>Lazy.governance().ownership(await P.fetchJson(source,{timeout:10000}),sym),900000);
}
const noCacheHeaders={'Cache-Control':'no-cache, no-store, must-revalidate','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'};
const freshnessLabel=(ms,nowMs)=>{if(!Number.isFinite(ms))return 'Timestamp unavailable';const age=Math.max(0,Math.round((nowMs-ms)/1000));if(age<90)return `${age}s ago · Live`;if(age<3600)return `${Math.round(age/60)}m ago · Delayed`;if(age<86400)return `${Math.round(age/3600)}h ago · Recent session`;return `${Math.round(age/86400)}d ago · Prior close`;};
async function timedProbe(fn){const started=Date.now();try{const data=await fn();return {ok:true,data,latencyMs:Date.now()-started};}catch(e){return {ok:false,error:e?.message||'Unavailable',httpStatus:e?.httpStatus||e?.status||null,latencyMs:Date.now()-started};}}
const swCleanupScript=`self.addEventListener('install',()=>self.skipWaiting());self.addEventListener('activate',e=>{e.waitUntil((async()=>{try{const keys=await caches.keys();await Promise.all(keys.map(k=>caches.delete(k)));}catch{}try{await self.registration.unregister();}catch{}try{const cls=await self.clients.matchAll({type:'window'});for(const c of cls)c.navigate(c.url);}catch{}})());});`;

export default {async fetch(request,env){const url=new URL(request.url);if(url.pathname==='/share-config.json')return response({url:url.origin,websiteURL:url.origin});if(url.pathname==='/desk')return Response.redirect(url.origin+'/',302);if(url.pathname==='/sw.js'||url.pathname==='/service-worker.js')return new Response(swCleanupScript,{status:200,headers:{'Content-Type':'application/javascript; charset=utf-8',...noCacheHeaders}});if(!url.pathname.startsWith('/api/')){const asset=await env.ASSETS.fetch(request);const result=new Response(asset.body,asset);result.headers.set('X-Content-Type-Options','nosniff');result.headers.set('Referrer-Policy','no-referrer');if(['/','/index.html','/startup.js','/manifest.webmanifest'].includes(url.pathname))result.headers.set('Cache-Control','no-cache, no-store, must-revalidate');const google=authEnabled(env)?' https://accounts.google.com/gsi/':'';result.headers.set('Content-Security-Policy',"default-src 'self'; script-src 'self'"+google+"; worker-src 'self' blob:; style-src 'self' 'unsafe-inline'"+google+"; img-src 'self' data:; connect-src 'self' wss://equora-research.equora-public.workers.dev wss://*.upstox.com"+google+"; frame-src 'self'"+google+"; form-action 'self' https://kite.zerodha.com; font-src 'self'; base-uri 'none'; frame-ancestors 'self'");if(google)result.headers.set('Cross-Origin-Opener-Policy','same-origin-allow-popups');return result;}
 const reqStart=performance.now();
 const finish=(res,name)=>{
  const ms=performance.now()-reqStart;
  if(ms>=8||res.status>=500){
   try{console.log(JSON.stringify({msg:'api_perf',route:name||url.pathname,method:request.method,status:res.status,durMs:Number(ms.toFixed(2))}));}catch{}
  }
  return res;
 };
 try{if(!url.pathname.startsWith('/api/v2/'))return response({error:'Unknown endpoint'},404);const name=url.pathname.slice(8),now=Date.now(),ip=request.headers.get('CF-Connecting-IP')||'preview';let rate=budgets.get(ip);if(!rate||rate.until<now){rate={count:0,until:now+60000};if(budgets.size>2000)budgets.delete(budgets.keys().next().value);budgets.set(ip,rate)}if(++rate.count>90)return response({error:'Please wait a minute before requesting more data.'},429);
 if(name==='published-cash-flow')return await publishedCashFlow(request);
 if(name==='company-profile')return await companyProfile(request);
 if(name==='company-deep')return finish(await companyDeep(request),name);
 if(name==='derivatives-desk'){
   const u=signedInUser(request,env);
   if(!u)return Response.json({error:'Sign in with Google to use this research tool.'},{status:401,headers:{'Cache-Control':'no-store'}});
   return finish(await routeDerivativesDesk(request,env,url,{P,monitor,Symbols,upstoxSession}),name);
 }
 if(name==='compounders')return finish(await routeCompounders(request,env,url,{P,monitor}),name);
 if(name==='fpi-sector-flows')return finish(response(await getFpiSectorFlows()),name);
 if(name==='client-deals')return ledger(request,env);
 if(name==='pit-equity')return disclosures(request,env);
 if(name==='emerging')return serveEmerging(request,env);
 if(name==='conviction-analyst'){
   const payload=await env.SAMATVA_DB.prepare('SELECT payload FROM conviction_nse_snapshot WHERE model_key=?').bind(MARKET_SNAPSHOT_MODEL).first('payload');
   if(!payload)return response({status:'Waiting for a published NSE scan'},503);
   return Response.json(await analystReview(env.SAMATVA_DB,P,Public,JSON.parse(payload)),{headers:noCacheHeaders});
 }
 if(name==='conviction-scan')return finish(await routeConvictionScan(request,env,url,{P,Public,monitor,Symbols}),name);
 if(name==='conviction-dossier')return finish(await routeConvictionDossier(request,env,url,{P,Public,monitor,Symbols}),name);
 if(name==='conviction-raw-batch'&&request.method==='POST')return finish(await routeConvictionRawBatch(request,env,url,{P,Public,monitor,Symbols}),name);
 if(name.startsWith('auth/'))return await googleAuth(request,env,url);
 if(['strategy-scan','strategy-validation','derivatives-levels'].includes(name)&&!signedInUser(request,env)){
   return Response.json({error:'Sign in with Google to use this research tool.'},{status:401,headers:{'Cache-Control':'no-store'}});
 }
 if(['strategy-validation','derivatives-levels'].includes(name)&&!isOwner(signedInUser(request,env),env)){
   return Response.json({error:'This research tool is in owner preview.'},{status:403,headers:{'Cache-Control':'no-store'}});
 }
 if(name.startsWith('fyers/'))return await routeFyers(request,env,url);
 if(name.startsWith('upstox/'))return await routeUpstox(request,env,url,Symbols);
 if(name.startsWith('kite/'))return await routeKite(request,env,url,async rows=>
   upstoxCashQuotes(rows,await upstoxSession(request,env,url),Symbols));
 if(name==='cloud-state')return await routeCloudState(request,env,url);
 if(name==='research-forward'){
   const view=(url.searchParams.get('view')||'summary').toLowerCase();
   const refConvention=(url.searchParams.get('refConvention')||'SIGNAL_CLOSE').toUpperCase()==='NEXT_OPEN_EXEC'?'NEXT_OPEN_EXEC':'SIGNAL_CLOSE';
   const reqH=Number(url.searchParams.get('horizon')||7);
   const horizon=[1,3,5,7,10,20].includes(reqH)?reqH:7;
   const instrumentType=['EQUITY','ETF'].includes((url.searchParams.get('instrumentType')||'').toUpperCase())?(url.searchParams.get('instrumentType')||'').toUpperCase():'ALL';
   const regime=(url.searchParams.get('regime')||'ALL').toUpperCase();
   const limit=Math.max(20,Math.min(1500,Number(url.searchParams.get('limit'))||(view==='excursions'?800:160)));
   if(!env?.SAMATVA_DB){
     return response({
       available:false,
       primaryHorizon:7,
       supportedHorizons:[1,3,5,7,10,20],
       refConvention,
       error:'SAMATVA_DB database binding is not available in this runtime.',
       fetchedAt:new Date(now).toISOString(),
     },200);
   }
   const cacheKey=`edge-research-fwd-v2:${view}:${refConvention}:${horizon}:${instrumentType}:${regime}:${limit}`;
   return finish(await P.cachedJsonResponse(cacheKey,async()=>{
     const db=env.SAMATVA_DB;
     if(view==='excursions'){
       const [excData,lbData]=await Promise.all([
         fetchExcursionDatasetFromDb(db,{horizon,refConvention,limit}),
         fetchLeaderboardFromDb(db,{refConvention,instrumentType,regime,limit:250}),
       ]);
       return {
         available:Boolean(excData.available),
         view,
         primaryHorizon:7,
         supportedHorizons:[1,3,5,7,10,20],
         refConvention,
         horizon,
         rows:excData.rows||[],
         snapshots:lbData.snapshots||[],
         forwardRows:lbData.forwardRows||[],
         disclosures:{pricePathGranularity:'DAILY_OHLC',provenance:'NSE_BHAVCOPY_ARCHIVED_PLUS_LIVE_CRON',nonAdjustedCorporateFallback:'RAW_OR_YAHOO_EVENTS'},
         fetchedAt:new Date(now).toISOString(),
         serverTime:new Date(now).toISOString(),
       };
     }
     if(view==='validation'){
       const repData=await fetchValidationReportFromDb(db,{refConvention,primaryHorizon:7});
       return {
         available:Boolean(repData.available),
         exists:Boolean(repData.exists),
         view,
         primaryHorizon:7,
         supportedHorizons:[1,3,5,7,10,20],
         refConvention,
         reportId:repData.reportId||null,
         createdAt:repData.createdAt||null,
         report:repData.report||null,
         disclosures:{pricePathGranularity:'DAILY_OHLC',provenance:'NSE_BHAVCOPY_ARCHIVED_PLUS_LIVE_CRON'},
         fetchedAt:new Date(now).toISOString(),
         serverTime:new Date(now).toISOString(),
       };
     }
     if(view==='leaderboard'){
       const lbData=await fetchLeaderboardFromDb(db,{refConvention,instrumentType,regime,limit:Math.min(limit,250)});
       return {
         available:Boolean(lbData.available),
         view,
         primaryHorizon:7,
         supportedHorizons:[1,3,5,7,10,20],
         refConvention,
         instrumentType,
         regime,
         snapshots:lbData.snapshots||[],
         forwardRows:lbData.forwardRows||[],
         excursions:lbData.excursions||[],
         disclosures:{pricePathGranularity:'DAILY_OHLC',provenance:'NSE_BHAVCOPY_ARCHIVED_PLUS_LIVE_CRON'},
         fetchedAt:new Date(now).toISOString(),
         serverTime:new Date(now).toISOString(),
       };
     }
     const [lbData,excData,repData]=await Promise.all([
       fetchLeaderboardFromDb(db,{refConvention,instrumentType,regime,limit:Math.min(limit,180)}),
       fetchExcursionDatasetFromDb(db,{horizon,refConvention,limit:Math.min(limit*5,800)}),
       fetchValidationReportFromDb(db,{refConvention,primaryHorizon:7}),
     ]);
     return {
       available:Boolean(lbData.available),
       view:'summary',
       primaryHorizon:7,
       supportedHorizons:[1,3,5,7,10,20],
       refConvention,
       horizon,
       instrumentType,
       regime,
       snapshots:lbData.snapshots||[],
       forwardRows:lbData.forwardRows||[],
       excursions:excData.rows?.length?excData.rows:(lbData.excursions||[]),
       validation:repData.exists?{reportId:repData.reportId,createdAt:repData.createdAt,report:repData.report}:null,
       disclosures:{pricePathGranularity:'DAILY_OHLC',provenance:'NSE_BHAVCOPY_ARCHIVED_PLUS_LIVE_CRON'},
       fetchedAt:new Date(now).toISOString(),
       serverTime:new Date(now).toISOString(),
     };
   },120000),'research-forward');
 }
 if(!(request.method==='GET'?reads.has(name):request.method==='POST'&&computes.has(name)))return response({error:'This website provides public research data. Broker sessions and private laptop services are not exposed.'},403);
 let args={};if(request.method==='POST'){const origin=request.headers.get('Origin');if(origin&&origin!==url.origin)return response({error:'Same-origin requests required.'},403);const text=await request.text();if(text.length>32768)return response({error:'Research request is too large.'},413);args=JSON.parse(text||'{}');if(name==='scan'&&args.symbols?.length>20)return response({error:'Choose up to 20 symbols per public scan.'},400);}
 const symbol=()=>Symbols.resolve(url.searchParams.get('symbol')||'RELIANCE');
 let fyersSession;
 if(['quotes','company-lens','automatic-research'].includes(name))fyersSession=await sessionFor(request,env,url);
 if(name==='quotes'&&fyersSession){
   const names=[...new Set((url.searchParams.get('symbols')||'').split(',').filter(Boolean).map(value=>Symbols.resolve(value)))];
   if(names.length>50)return response({error:'At most 50 symbols per batch.'},400);
   const brokerRows=await fyersQuotes(names,fyersSession);
   const missing=names.filter(name=>!brokerRows.has(name)),results={};
   if(missing.length){
    const fallbackURL=new URL(url);fallbackURL.searchParams.set('symbols',missing.join(','));
    const fallback=await API.route({method:'GET',args:{}},fallbackURL);
    for(const [symbol,result] of Object.entries(fallback.results||{})){
     results[symbol]=result.ok?{...result,data:{...result.data,fallbackReason:'FYERS quote unavailable for this request'}}:result;
    }
   }
   for(const [symbol,row] of brokerRows)results[symbol]={ok:true,data:described(row)};
   return response({results,fetchedAt:new Date().toISOString(),serverTime:new Date().toISOString(),observedAt:Date.now(),mode:'read-only-research'});
 }
 if(name==='intraday-history'){
   const sym=symbol(),frame=url.searchParams.get('frame'),range=url.searchParams.get('range')||'10d',rawOnly=url.searchParams.get('raw')==='1';
   Intraday.intradayRequest(frame,range);
   const session=await sessionFor(request,env,url);
   const benchmarkSymbol=url.searchParams.has('benchmark')?Symbols.resolve(url.searchParams.get('benchmark')):'NIFTY';
   const upstox=await upstoxSession(request,env,url);
   if(!session&&!upstox){
    return finish(await P.cachedJsonResponse(`edge-intra:${sym}:${frame}:${range}:${benchmarkSymbol}:${rawOnly?'r':'f'}`,async()=>{
     const publicResults=await Promise.allSettled([Public.intraday(sym,frame,range),sym===benchmarkSymbol?[]:Public.intraday(benchmarkSymbol,frame,range)]);
     if(publicResults[0].status!=='fulfilled')throw Object.assign(new Error('Intraday candles are unavailable for this symbol or window. Try another window or connect FYERS in Data.'),{status:502});
     const {bars,forming}=publicResults[0].value;
     let benchmark=publicResults[1].value?.bars||[];
     const aligned=new Set(benchmark.map(bar=>bar.t));
     if(bars.filter(bar=>aligned.has(bar.t)).length<2)benchmark=[];
     const options={symbol:sym,frame,source:'Yahoo Finance public intraday',retrievedAt:new Date(now).toISOString(),now,providerFinalized:true};
     const validated=MarketData.validate(bars,options);
     if(validated.bars.length<2)throw Object.assign(new Error('Fewer than two intraday candles passed data checks.'),{status:502});
     const validForming=forming?MarketData.validate([{...forming,partial:true}],options).bars[0]||null:null;
     if(rawOnly){
      return {mode:'raw',symbol:sym,frame,range,provider:'public',source:'Yahoo Finance public intraday',forming:validForming,brokerStatus:'disconnected',upstoxStatus:'disconnected',benchmarkSymbol,benchmarkChart:benchmark,rawBars:validated.bars,quality:validated.quality,asOf:validated.bars.at(-1).t};
     }
     return {symbol:sym,frame,range,provider:'public',source:'Yahoo Finance public intraday',forming:validForming,brokerStatus:'disconnected',upstoxStatus:'disconnected',benchmarkSymbol,benchmarkChart:benchmark,chart:getAdvanced().decorate(validated.bars).chart,quality:validated.quality,asOf:validated.bars.at(-1).t};
    },45000),name);
   }
   let bars,benchmark,source,provider,forming=null,brokerStatus=session?'available':'disconnected';
   let upstoxStatus=upstox?'unavailable':'disconnected';
   if(upstox){
    const key=upstoxKey(sym,Symbols),benchmarkKey=sym===benchmarkSymbol?null:upstoxKey(benchmarkSymbol,Symbols);
    const results=await Promise.allSettled([upstoxHistory(key,frame,range,upstox.token),upstoxHistory(benchmarkKey,frame,range,upstox.token)]);
    if(results[0].status==='fulfilled'&&results[0].value.bars.length>=2){
     ({bars,forming}=results[0].value);
     benchmark=results[1].value?.bars||[];source='Upstox intraday history';provider='upstox';upstoxStatus='available';
    }else if(results[0].reason?.status===401)upstoxStatus='rejected';
   }
   if(!bars&&session){
    const broker=await Promise.allSettled([fyersHistory(sym,frame,range,session),sym===benchmarkSymbol?[]:fyersHistory(benchmarkSymbol,frame,range,session)]);
    if(broker[0].status==='fulfilled'&&broker[0].value.length>=2){
     bars=broker[0].value;benchmark=broker[1].value||[];source='FYERS intraday history';provider='fyers';
    }else brokerStatus=broker[0].reason?.status===401?'expired':'unavailable';
   }
   if(!bars){
    const publicResults=await Promise.allSettled([Public.intraday(sym,frame,range),sym===benchmarkSymbol?[]:Public.intraday(benchmarkSymbol,frame,range)]);
    if(publicResults[0].status!=='fulfilled')return response({error:brokerStatus==='expired'?
     'Your FYERS session expired and public intraday is unavailable for this stock. Reconnect FYERS in Data.':
     'Intraday candles are unavailable for this symbol or window. Try another window or connect FYERS in Data.'},502);
    ({bars,forming}=publicResults[0].value);
    benchmark=publicResults[1].value?.bars||[];source='Yahoo Finance public intraday';provider='public';
   }
   const aligned=new Set(benchmark.map(bar=>bar.t));
   if(bars.filter(bar=>aligned.has(bar.t)).length<2)benchmark=[];
   const options={symbol:sym,frame,source,retrievedAt:new Date(now).toISOString(),now,providerFinalized:true};
   const validated=MarketData.validate(bars,options);
   if(validated.bars.length<2)return response({error:'Fewer than two intraday candles passed data checks.',quality:validated.quality},502);
   if(forming)forming=MarketData.validate([{...forming,partial:true}],options).bars[0]||null;
   if(rawOnly)return finish(response({mode:'raw',symbol:sym,frame,range,provider,source,forming,brokerStatus,upstoxStatus,benchmarkSymbol,benchmarkChart:benchmark,rawBars:validated.bars,quality:validated.quality,asOf:validated.bars.at(-1).t}),name);
   return finish(response({symbol:sym,frame,range,provider,source,forming,brokerStatus,upstoxStatus,benchmarkSymbol,benchmarkChart:benchmark,chart:getAdvanced().decorate(validated.bars).chart,quality:validated.quality,asOf:validated.bars.at(-1).t}),name);
 }
 if(name==='price-extremes'){
   const sym=symbol(),h=await Public.history(sym,'max'),bars=h.bars.filter(bar=>new Date(bar.t+19800000).toISOString().slice(0,10)<new Date(Date.now()+19800000).toISOString().slice(0,10));
   const last=bars.at(-1),recent=bars.filter(bar=>last&&bar.t>=last.t-365*86400000);
   const high=rows=>rows.reduce((best,row)=>!best||row.h>best.h?row:best,null);
   const low=rows=>rows.reduce((best,row)=>!best||row.l<best.l?row:best,null);
   return response({symbol:sym,source:h.source,first:bars[0]?.t,last,high:high(bars),yearHigh:high(recent),yearLow:low(recent)});
 }
 if(name==='stock-futures-snapshot'){
   const sym=symbol();
   const {at,rows}=await monitor.activeFutures();
   return response({at,quote:rows.filter(row=>row.symbol===sym).sort((a,b)=>a.expiry.localeCompare(b.expiry))[0]||null});
 }
 if(name==='futures-oi-series'){
   const sym=symbol();
   return finish(await P.cachedJsonResponse('edge-fo-oi:'+sym,()=>getFuturesOiSeries(sym,monitor),600000),name);
 }
 if(name==='money-flow'){
   if(url.searchParams.get('view')==='intraday')return response(await monitor.intradayMovers());
   const view=url.searchParams.get('view');
   if(view==='fii-dii')return finish(await P.cachedJsonResponse('edge-fii-dii',()=>monitor.fiiDiiSnapshot(),120000),name);
   if(view==='scan')return finish(await P.cachedJsonResponse('edge-moneyflow:scan:'+monitor.expectedEquityDate(),()=>monitor.flowScan(),600000),name);
   if(view==='deals')return response(await monitor.bulkBlockDeals(url.searchParams.get('symbol')||null));
   if(view==='events')return response(await monitor.eventCalendar(url.searchParams.get('symbol')||null));
   const symbols=[...new Set((url.searchParams.get('symbols')||'').split(',').filter(Boolean).map(value=>Symbols.resolve(value)))].sort();
   if(!symbols.length)return response({fiiDii:await monitor.fiiDiiSnapshot()});
   if(symbols.length>12)return response({error:'Choose up to 12 symbols.'},400);
   return finish(await P.cachedJsonResponse('edge-flowstudy:'+symbols.join(','),()=>monitor.flowStudy(symbols),90000),name);
 }
 if(name==='ownership-index')return response({symbol:symbol(),rows:await ownershipIndex(symbol())});
 if(name==='insiders')return response(await getGovernance().insiderReport(symbol()));
 if(name==='smart-money'){
   const sym=symbol();
   const [governance,actions]=await Promise.all([getGovernance().get(sym),settled(()=>actionReview(sym))]);
   if(!governance.sections?.ownership?.data?.length){
     const fallback=await settled(()=>ownershipIndex(sym));
     if(fallback.ok)governance.sections.ownership={ok:true,data:fallback.data};
   }
   return response(await getHoldings()(sym,governance,actions.data,url.searchParams.get('history')==='1'));
 }
 if(name==='company-lens'){
   const sym=symbol(),prices=url.searchParams.get('prices')==='1',checkShareBasis=url.searchParams.get('checkShareBasis')==='1';
   const [original,filings,history,q,shareBasis]=await Promise.all([settled(()=>getOriginal().get(sym,{detailedSegments:!prices})),prices?null:settled(()=>getDisclosures().get(sym)),prices?settled(()=>Public.history(sym,'1y')):null,prices?settled(()=>quote(sym,fyersSession)):null,checkShareBasis?settled(()=>actionReview(sym)):null]);
   const bars=(history?.data?.bars||[]).filter(bar=>new Date(bar.t+19800000).toISOString().slice(0,10)<new Date(Date.now()+19800000).toISOString().slice(0,10));
   const last=bars.at(-1),prev=bars.at(-64),base=bars.slice(-21,-1).map(b=>b.v).filter(v=>Number.isFinite(v)&&v>0),average=base.length===20?base.reduce((sum,v)=>sum+v,0)/20:null;
   const company=Symbols.findBySymbol?Symbols.findBySymbol(sym):Symbols.list().find(item=>item.symbol===sym);
   const raw=original.data;
   return response({symbol:sym,company,original:raw?{rows:raw.rows,segments:raw.segments,reports:raw.reports,failures:raw.failures,coverage:raw.coverage}:null,
     filings:filings?.data?.items||null,shareBasis:shareBasis?.data||null,quote:q?.data||null,priceContext:last?{date:new Date(last.t+19800000).toISOString().slice(0,10),volumeMultiple:average&&last.v>0?last.v/average:null,return3m:prev?(last.c/prev.c-1)*100:null,yearHigh:Math.max(...bars.map(b=>b.h)),yearLow:Math.min(...bars.map(b=>b.l)),observations:bars.length,lastClose:last.c}:null});
 }
 if(name==='participation-watch'){
   const raw=(url.searchParams.get('symbols')||'').split(',').filter(Boolean);
   if(!raw.length||raw.length>20)return response({error:'Choose 1–20 watchlist symbols.'},400);
   const symbols=[...new Set(raw.map(value=>Symbols.resolve(value)))];
   return response(await monitor.participation(symbols));
 }
 if(name==='index-ticker'){
   const {at,quotes}=await P.cached('nse:index-snapshot',()=>monitor.indexSnapshot(),20000);
   return response({at,quotes,source:'NSE index snapshot'});
 }
 if(name==='market-breadth'){
  const view=url.searchParams.get('view');
  if(view==='statistics')return finish(await P.cachedJsonResponse('edge-breadth:stats',()=>monitor.breadthStatistics(),600000),name);
  if(view==='indices'){
   return finish(await P.cachedJsonResponse('edge-breadth:indices',async()=>{const {at,indices}=await P.cached('nse:index-snapshot',()=>monitor.indexSnapshot(),20000);return {at,rows:indices};},20000),name);
  }
  const kind=['activity','universe'].includes(view)?view:'full';
  return finish(await P.cachedJsonResponse('edge-breadth:'+kind,()=>monitor.breadth(kind),600000),name);
 }
 if(name==='sector-performance'){
  const rMode=url.searchParams.get('view')==='ranking',p1D=url.searchParams.get('period')==='1D';
  return finish(await P.cachedJsonResponse(`edge-secperf:${rMode?'rank':p1D?'1D':'multi'}`,()=>(rMode?monitor.sectorRanks():monitor.sectorPerformance(p1D)),300000),name);
 }
 if(name==='sector-snapshot'){
  return finish(await P.cachedJsonResponse('edge-sector-snapshot',async()=>{const {at,rows}=await P.cached('nse:index-snapshot',()=>monitor.indexSnapshot(),20000);return {at,rows};},20000),name);
 }
 if(name==='rotation'&&url.searchParams.get('mode')==='public-weekly')return weeklyRotation(request);
 if(name==='rotation')return finish(await P.cachedJsonResponse('edge-rot-v2:'+url.searchParams.toString(),()=>getRotation().run(url.searchParams),300000),name);
 if(name==='connections'){
  const callerUser=signedInUser(request,env);
  const callerIsOwner=isOwner(callerUser,env);
  const authIsEnabled=authEnabled(env);
  const runPublicProbes=()=>Promise.all([
   timedProbe(()=>Public.quote('RELIANCE')),
   timedProbe(()=>Public.history('NIFTY','1mo')),
   timedProbe(()=>P.cached('nse:index-snapshot',()=>monitor.indexSnapshot(),20000))
  ]);
  const fresh=url.searchParams.get('fresh')==='1';
  const [[yq,yh,nse],upstox,fyers,kite]=await Promise.all([
   fresh?runPublicProbes():P.cached('edge-connections:public',runPublicProbes,25000),
   verifyUpstoxSession(request,env,url),
   verifyFyersSession(request,env,url),
   kiteConnectionSummary(request,env,url,{verify:true})
  ]);
  const checkNow=Date.now();
  const yqTime=yq.ok?Date.parse(yq.data?.timestamp):NaN;
  const yhTime=yh.ok?Date.parse(yh.data?.bars?.at(-1)?.t?new Date(yh.data.bars.at(-1).t).toISOString():''):NaN;
  const nseTime=nse.ok&&Number.isFinite(nse.data?.at)?nse.data.at:NaN;
  const providers=[
   {
    id:'yahoo-quotes',
    name:'Yahoo Finance (Public Quotes)',
    scope:'Public / Shared',
    connected:Boolean(yq.ok&&yq.data?.price>0),
    verified:Boolean(yq.ok&&yq.data?.price>0),
    status:yq.ok?'connected':'error',
    lastUpdated:Number.isFinite(yqTime)?new Date(yqTime).toISOString():null,
    ageSeconds:Number.isFinite(yqTime)?Math.max(0,Math.round((checkNow-yqTime)/1000)):null,
    freshnessLabel:yq.ok?freshnessLabel(yqTime,checkNow):'Unavailable',
    apiStatus:yq.ok?`HTTP 200 · ${yq.latencyMs} ms`:(yq.httpStatus?`HTTP ${yq.httpStatus} · ${yq.latencyMs} ms`:`Failed · ${yq.latencyMs} ms`),
    latencyMs:yq.latencyMs,
    error:yq.ok?null:yq.error
   },
   {
    id:'yahoo-history',
    name:'Yahoo Finance (Daily & Intraday History)',
    scope:'Public / Shared',
    connected:Boolean(yh.ok&&yh.data?.bars?.length>=2),
    verified:Boolean(yh.ok&&yh.data?.bars?.length>=2),
    status:yh.ok?'connected':'error',
    lastUpdated:Number.isFinite(yhTime)?new Date(yhTime).toISOString():null,
    ageSeconds:Number.isFinite(yhTime)?Math.max(0,Math.round((checkNow-yhTime)/1000)):null,
    freshnessLabel:yh.ok?`${yh.data.bars.length} daily bars · ${freshnessLabel(yhTime,checkNow)}`:'Unavailable',
    apiStatus:yh.ok?`HTTP 200 · ${yh.latencyMs} ms`:(yh.httpStatus?`HTTP ${yh.httpStatus} · ${yh.latencyMs} ms`:`Failed · ${yh.latencyMs} ms`),
    latencyMs:yh.latencyMs,
    error:yh.ok?null:yh.error
   },
   {
    id:'nse-index',
    name:'NSE Official Index & Breadth API',
    scope:'Public / Shared',
    connected:Boolean(nse.ok&&nse.data?.quotes?.length>0),
    verified:Boolean(nse.ok&&nse.data?.quotes?.length>0),
    status:nse.ok&&nse.data?.quotes?.length>0?'connected':'error',
    lastUpdated:Number.isFinite(nseTime)?new Date(nseTime).toISOString():null,
    ageSeconds:Number.isFinite(nseTime)?Math.max(0,Math.round((checkNow-nseTime)/1000)):null,
    freshnessLabel:nse.ok?`${nse.data.quotes.length} indices · ${freshnessLabel(nseTime,checkNow)}`:'Unavailable',
    apiStatus:nse.ok?`HTTP 200 · ${nse.latencyMs} ms`:(nse.httpStatus?`HTTP ${nse.httpStatus} · ${nse.latencyMs} ms`:`Failed · ${nse.latencyMs} ms`),
    latencyMs:nse.latencyMs,
    error:nse.ok?null:nse.error
   },
   {
    id:'upstox',
    name:'Upstox Live Quotes & Stream',
    scope:'Per-browser private cookie',
    connected:Boolean(upstox.connected&&upstox.verified),
    verified:Boolean(upstox.verified),
    status:upstox.connected&&upstox.verified?'connected':upstox.expired?'auth-error':upstox.error&&upstox.enabled?'error':'disconnected',
    lastUpdated:upstox.lastUpdated||null,
    ageSeconds:upstox.verified?0:null,
    freshnessLabel:upstox.verified?'Live token verified':upstox.expired?'Token rejected / expired':'Not connected on this browser',
    apiStatus:upstox.apiStatus||'Unknown',
    latencyMs:upstox.latencyMs??null,
    error:upstox.error||null
   },
   {
    id:'fyers',
    name:'FYERS Broker Feed (v3 OAuth)',
    scope:'Per-browser private cookie',
    connected:Boolean(fyers.connected&&fyers.verified),
    verified:Boolean(fyers.verified),
    status:fyers.connected&&fyers.verified?'connected':fyers.expired?'auth-error':!fyers.enabled?'not-configured':fyers.error?'error':'disconnected',
    lastUpdated:fyers.lastUpdated||null,
    ageSeconds:fyers.verified?0:null,
    freshnessLabel:fyers.verified?'Live token verified':fyers.expired?'Session expired':!fyers.enabled?'Server OAuth not configured':'Not connected on this browser',
    apiStatus:fyers.apiStatus||'Unknown',
    latencyMs:fyers.latencyMs??null,
    error:fyers.error||null
   },
   {
    id:'kite',
    name:'Zerodha Kite Portfolio & Orders',
    scope:'Per-browser private cookie',
    connected:Boolean(kite.connected&&kite.verified),
    verified:Boolean(kite.verified),
    status:kite.connected&&kite.verified?'connected':kite.expired?'auth-error':!kite.personalEnabled?'not-configured':kite.error?'error':'disconnected',
    lastUpdated:kite.lastUpdated||null,
    ageSeconds:kite.verified?0:null,
    freshnessLabel:kite.verified?`Verified · ${kite.userId||'Zerodha'}`:kite.expired?'Session expired':!kite.personalEnabled?'Session sealing unavailable':'Not connected on this browser',
    apiStatus:kite.apiStatus||'Unknown',
    latencyMs:kite.latencyMs??null,
    error:kite.error||null
   },
   {
    id:'cloud-sync',
    name:'Google Sign-In & Cloud Profile Sync (D1)',
    scope:'Per-Google-account isolated',
    connected:Boolean(callerUser&&env?.SAMATVA_DB),
    verified:Boolean(authIsEnabled&&env?.SAMATVA_DB),
    status:callerUser&&env?.SAMATVA_DB?'connected':!authIsEnabled||!env?.SAMATVA_DB?'not-configured':'disconnected',
    lastUpdated:callerUser?new Date(checkNow).toISOString():null,
    ageSeconds:callerUser?0:null,
    freshnessLabel:callerUser?'Signed in · Isolated cloud sync active':'Guest mode · Local browser storage',
    apiStatus:authIsEnabled?(env?.SAMATVA_DB?'Auth + D1 configured':'D1 binding missing'):'Google OAuth disabled',
    latencyMs:0,
    error:!authIsEnabled?'Google OAuth keys not configured on worker.':!env?.SAMATVA_DB?'Cloudflare D1 binding SAMATVA_DB is unavailable.':null
   }
  ];
  return response({
   mode:'read-only-research',
   brokerRequired:false,
   isOwner:callerIsOwner,
   caller:{signedIn:Boolean(callerUser),authEnabled:authIsEnabled,cloudSyncReady:Boolean(env?.SAMATVA_DB)},
   quotes:yq.ok?{ok:true,source:yq.data.source,status:yq.data.status||'delayed-snapshot',quoteAt:yq.data.timestamp,latencyMs:yq.latencyMs}:{ok:false,error:yq.error},
   history:yh.ok?{ok:true,source:yh.data.source,bars:yh.data.bars.length,lastDate:yh.data.lastDate,latencyMs:yh.latencyMs}:{ok:false,error:yh.error},
   nseIndex:nse.ok?{ok:true,indices:nse.data.quotes.length,at:new Date(nse.data.at).toISOString(),latencyMs:nse.latencyMs}:{ok:false,error:nse.error},
   providers,
   symbols:Symbols.info(),
   datasets:Public.datasets(),
   checkedAt:new Date(checkNow).toISOString()
  });
 }
 if(name==='sources'){
  const [upstox,fyers,kite]=await Promise.all([verifyUpstoxSession(request,env,url),verifyFyersSession(request,env,url),kiteConnectionSummary(request,env,url,{verify:false})]);
  return response({providers:[{id:'upstox',enabled:upstox.enabled,connected:upstox.connected,verified:upstox.verified,error:upstox.error},{id:'fyers',enabled:fyers.enabled,connected:fyers.connected,verified:fyers.verified,error:fyers.error},{id:'kite',enabled:kite.personalEnabled,connected:kite.connected,verified:kite.verified,error:kite.error}],preferences:{quoteProvider:'public',historyProvider:'public'},mode:'public-research',checkedAt:new Date().toISOString()});
 }
 if(name==='automatic-research'){
   const sym=symbol();
   if(url.searchParams.get('reconcileActions')!=='1')return response(await research(sym,fyersSession));
   const [data,actions]=await Promise.all([research(sym,fyersSession),actionReview(sym)]);
   if(data.valuation?.available){
     if(!actions.exchangeAvailable||!actions.providerAvailable)data.valuation={available:false,reason:'Exchange and provider corporate-action coverage is required for per-share scenarios.'};
     else if(actions.events.some(event=>event.date>data.valuation.period))data.valuation={available:false,reason:'A capital action occurred after the earnings period. Reconcile current share basis with reported EPS before using per-share scenarios.'};
   }
   return response({...data,actionReconciliation:actions});
 }

 if(name==='original-financials'){const sym=symbol(),[original,secondary]=await Promise.all([getOriginal().get(sym),settled(()=>getAutomatic().statements(sym,'annual'))]);return response({...original,reconciliation:Lazy.original().reconcile(original,secondary.data)});}
 if(name==='financial-peers'){const names=[...new Set((url.searchParams.get('symbols')||'TCS,INFY').split(',').filter(Boolean).map(s=>Symbols.resolve(s)))];if(names.length<2||names.length>3)return response({error:'Choose 2–3 companies per public financial comparison.'},400);const scope=url.searchParams.get('scope')||'consolidated',datasets=[];for(const sym of names){const d=await settled(()=>getOriginal().get(sym));datasets.push({...d.data,symbol:sym,sectorType:'unclassified',error:d.ok?null:d.error});}return response({...Lazy.intel().alignedPeers(datasets,{scope}),errors:datasets.filter(d=>d.error).map(d=>({symbol:d.symbol,error:d.error})),fetchedAt:new Date().toISOString()});}
 if(name==='governance')return response(await getGovernance().get(symbol()));
 if(name==='disclosures')return response(await getDisclosures().get(symbol()));
 if(name==='action-review')return response(await actionReview(symbol()));
 if(name==='assurance'){
   const sym=symbol();
   const [h,q,o]=await Promise.all([settled(()=>Public.history(sym,'1y')),settled(()=>quote(sym)),settled(()=>getOriginal().get(sym))]);
   return response(Lazy.assurance().assess({symbol:sym,history:h.data,historyError:h.code,quote:q.data,original:o.data}));
 }
 if(name==='data-health'){const sym=symbol(),[automatic,history,governance,actions]=await Promise.all([settled(()=>research(sym)),settled(()=>Public.history(sym,'5y')),settled(()=>getGovernance().get(sym)),settled(()=>Public.corporateActions(sym))]);return response(Lazy.health().build({symbol:sym,automatic,history,governance,actions}));}
 if(name==='breakout-engine'){
   const action=String(args.action||'analyze').trim();
   const boHash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(args)))),b=>b.toString(16).padStart(2,'0')).join('').slice(0,24);
   const cacheKey='edge-post:bo:'+boHash;
   return finish(await P.cachedJsonResponse(cacheKey,async()=>{
    const bo=Lazy.breakout();
    if(action==='analyze'){
     const targetSym=Symbols.resolve(String(args.symbol||'RELIANCE').trim());
     const [res,evRes]=await Promise.all([
       bo.runBreakoutEngineRequest(args),
       (!targetSym.endsWith('.US')
         ? Promise.race([monitor.eventCalendar(targetSym).catch(()=>null),new Promise(r=>setTimeout(()=>r(null),1200))])
         : Promise.resolve(null)),
     ]);
     const upcomingEvents=(evRes?.events||[]).filter(ev=>ev.daysUntil>=-1&&ev.daysUntil<=14);
     if(res?.status==='OK'&&upcomingEvents.length){
       const eventWarnings=upcomingEvents.slice(0,2).map(ev=>`Event Hazard (${ev.hazardLevel}): ${ev.purpose||'Board Meeting'} on ${ev.displayDate||ev.date} (${ev.daysUntil<=0?'Today/Recent':'in '+ev.daysUntil+'d'}) — elevated overnight gap risk`);
       return {...res,upcomingEvents,cautions:[...eventWarnings,...(res.cautions||[])]};
     }
     return {...res,upcomingEvents};
    }
    return bo.runBreakoutEngineRequest(args);
   },action==='baskets'||action==='universe'?300000:120000),name);
 }
 if(name==='portfolio-benchmarks')return finish(response(await routePortfolioBenchmarks(args,Public,P)),name);
 if(name==='derivatives-levels')return finish(await P.cachedJsonResponse('edge-deriv:'+(url.searchParams.get('symbol')||'NIFTY').trim().toUpperCase(),()=>routeDerivativesLevels(url.searchParams.get('symbol')||'NIFTY',monitor,P),45000),name);
 if(name==='pro'&&request.method==='GET'){
   const upstox=await upstoxSession(request,env,url);
   if(upstox){
    const sym=symbol(),range=url.searchParams.get('range')||'5y',frame=url.searchParams.get('frame')||'daily',asOf=url.searchParams.get('asOf')||'',anchor=url.searchParams.get('anchor')||'';
    const benchmarkSymbol=Symbols.resolve(url.searchParams.get('benchmark')||'NIFTY');
    const key=upstoxKey(sym,Symbols);
    if(key&&['daily','weekly','monthly','semiannual'].includes(frame)&&Public.ranges[range]){
     try{
      const Pro=getAdvanced();
      const preview=!asOf&&url.searchParams.get('preview')==='1',rawOnly=url.searchParams.get('raw')==='1';
      const today=MarketData.date(now);
      const validTime=t=>Number.isFinite(t)&&Number.isFinite(new Date(t+19800000).getTime())&&t<=now+60000;
      const bKey=sym===benchmarkSymbol?null:upstoxKey(benchmarkSymbol,Symbols);
      const [hRes,bRes]=await Promise.allSettled([
       upstoxDailyHistory(key,range,upstox.token,now),
       sym===benchmarkSymbol?Promise.resolve(null):bKey?upstoxDailyHistory(bKey,range,upstox.token,now):Public.history(benchmarkSymbol,range,{forChart:true})
      ]);
      const h=hRes.status==='fulfilled'&&hRes.value?.bars?.length>=2?{...hRes.value,symbol:sym}:null;
      if(h){
       const bData=bRes.status==='fulfilled'&&bRes.value?.bars?.length>=2?bRes.value:null;
       const metadata=(data,s2,f2)=>({symbol:s2,frame:f2,source:data.source,adjustment:data.adjustment,retrievedAt:data.fetchedAt,cutoff:asOf,now,providerFinalized:f2==='daily'});
       const completed=(data,s2)=>Pro.cutoff(data.bars,asOf).filter(row=>!validTime(row.t)||(preview?MarketData.dailyCompleted(row.t,s2,now,data.fetchedAt):MarketData.date(row.t)<today));
       const primary=MarketData.validate(completed(h,sym),metadata(h,sym,'daily'));
       const bars=primary.bars;
       const bench=sym===benchmarkSymbol?bars:bData?MarketData.validate(completed(bData,benchmarkSymbol),metadata(bData,benchmarkSymbol,'daily')).bars:[];
       if(bars.length>=2&&(!asOf||bars.length>=30)&&Q.aggregate(bars,frame).length>=2){
        let forming=null;
        if(preview&&bars.at(-1).candle.sessionDate!==today&&MarketData.session(today,MarketData.exchangeFor(sym)).type!=='closed'){
         const candidates=h.bars.filter(row=>validTime(row.t)&&MarketData.date(row.t)===today).map(row=>({...row,partial:true}));
         const current=MarketData.validate(candidates,metadata(h,sym,'daily')).bars.at(-1);
         if(current){
          const updated=Q.aggregate([...bars,current],frame),latest=updated.at(-1);
          forming={t:latest.t,o:latest.o,h:latest.h,l:latest.l,c:latest.c,v:latest.v,replacesLast:updated.length===Q.aggregate(bars,frame).length,candle:{...current.candle,timeframe:frame}};
         }
        }
        const freshness=preview?{expectedSession:MarketData.expectedDaily(sym,now),confirmedSession:bars.at(-1).candle.sessionDate}:null;
        const resolvedAnchor=anchor||MarketData.date(bars[0].t);
        const calendar=bars.map(x=>MarketData.date(x.t));
        if(rawOnly){
         return finish(response({mode:'raw',symbol:sym,provider:'upstox',upstoxStatus:'available',source:h.source,benchmarkSymbol,benchmarkSource:sym===benchmarkSymbol?h.source:bData?.source||null,forming,freshness,range,frame,anchor:resolvedAnchor,replay:!!asOf,calendar,rawBars:bars,benchmarkRawBars:bench,quality:primary.quality,basis:Pro.priceSeries(bars).basis,adjustment:h.adjustment,corporateActions:null}),name);
        }
        const built=Pro.build(bars,bench,{frame,anchor:anchor||undefined});
        const decorated=frame==='daily'?{bars:built.chart,quality:primary.quality}:MarketData.validate(built.chart,metadata(h,sym,frame));
        const quality=frame==='daily'?primary.quality:{...decorated.quality,input:primary.quality};
        return finish(response({symbol:sym,provider:'upstox',upstoxStatus:'available',source:h.source,benchmarkSymbol,benchmarkSource:sym===benchmarkSymbol?h.source:bData?.source||null,forming,freshness,range,frame,anchor:resolvedAnchor,replay:!!asOf,calendar,...built,chart:decorated.bars,quality,benchmarkChart:Q.aggregate(bench,frame).map(x=>({t:x.t,c:x.c})),adjustment:h.adjustment,corporateActions:null}),name);
       }
      }
     }catch{}
    }
   }
   return finish(await P.cachedJsonResponse('edge-pro:'+url.search,()=>API.route({method:'GET',args:{}},url),url.searchParams.get('preview')==='1'?45000:300000),name);
 }
 if(name==='history'&&request.method==='GET'){
   const upstox=await upstoxSession(request,env,url);
   if(upstox){
    const sym=symbol(),range=url.searchParams.get('range')||'1y',key=upstoxKey(sym,Symbols);
    if(key&&Public.ranges[range]){
     try{
      const h=await upstoxDailyHistory(key,range,upstox.token,now);
      const todayIST=new Date(now+19800000).toISOString().slice(0,10);
      const bars=(h?.bars||[]).filter(b=>Number.isFinite(b.c)&&b.c>0&&new Date(b.t+19800000).toISOString().slice(0,10)<todayIST);
      if(bars.length>=2){
       return finish(response({...h,symbol:sym,bars,servedAt:new Date(now).toISOString(),firstDate:new Date(bars[0].t).toISOString(),lastDate:new Date(bars.at(-1).t).toISOString(),interval:'1d',completion:'Current IST date excluded to avoid partial daily candles'}),name);
      }
     }catch{}
    }
   }
   return finish(await P.cachedJsonResponse('edge-hist:'+url.search,()=>API.route({method:'GET',args:{}},url),600000),name);
 }
 if(name==='quotes'&&!fyersSession&&request.method==='GET'){
  const rawSyms=(url.searchParams.get('symbols')||'').split(',').filter(Boolean).map(v=>Symbols.resolve(v)).sort();
  if(rawSyms.length&&rawSyms.length<=50){
   const key='edge-quotes:'+rawSyms.join(',');
   try{
    const resp=await P.cachedJsonResponse(key,async()=>{
     const out=await API.route({method:'GET',args:{}},url);
     const results={...(out?.results||{})};
     const indexAliases={NIFTY:'NIFTY 50',BANKNIFTY:'NIFTY BANK',INDIA_VIX:'INDIA VIX'};
     const missingIdx=Object.keys(results).filter(s=>!results[s]?.ok&&indexAliases[s]);
     if(missingIdx.length){
      const snap=await P.cached('nse:index-snapshot',()=>monitor.indexSnapshot(),20000).catch(()=>null);
      const qMap=new Map((snap?.quotes||[]).map(q=>[q.name,q]));
      for(const s of missingIdx){
       const q=qMap.get(indexAliases[s]);
       if(q?.price>0){
        results[s]={ok:true,data:{symbol:s,price:q.price,pct:q.pct??null,timestamp:snap?.at?new Date(snap.at).toISOString():new Date().toISOString(),source:'NSE index snapshot',currency:'INR',status:'recent-snapshot',mode:'snapshot'}};
       }
      }
     }
     for(const [s,r] of Object.entries(results)){
      if(r?.ok&&r.data?.price>0){
       if(staleQuotes.size>=300)staleQuotes.delete(staleQuotes.keys().next().value);
       staleQuotes.set(s,{data:r.data,at:now});
      }else{
       const old=staleQuotes.get(s);
       if(old&&now-old.at<=900000)results[s]={ok:true,data:{...old.data,status:'cached',stale:true,ageSeconds:Math.round((now-old.at)/1000)}};
      }
     }
     const nextOut={...out,results,fetchedAt:new Date().toISOString(),serverTime:new Date().toISOString(),observedAt:Date.now()};
     if(!Object.values(results).some(r=>r?.ok))throw Object.assign(new Error('All quotes failed'),{transient:true,fallback:nextOut});
     return nextOut;
    },15000);
    return resp;
   }catch(e){
    if(e?.fallback)return response(e.fallback);
    throw e;
   }
  }
 }
 return response(await API.route({method:request.method,args},url));
 }catch(error){return response({error:error.message||'Public research data is temporarily unavailable.'},error.status||502);}
},
async scheduled(event,env,ctx){
 const work=runDailyResearchIngestion(env,{nowMs:event?.scheduledTime||Date.now()}).then(res=>{
   try{console.log(JSON.stringify({msg:'research_daily_cron',...res}));}catch{}
   return res;
 }).catch(err=>{
   try{console.error(JSON.stringify({msg:'research_daily_cron_error',error:err?.message||String(err)}));}catch{}
 });
 const scanUrl=new URL('https://equora-research.equora-public.workers.dev/api/v2/conviction-scan');
 const capture=routeConvictionScan(new Request(scanUrl),env,scanUrl,{P,Public,monitor,Symbols});
 const prices=capture.then(async response=>{
   if(!response.ok || !env.SAMATVA_DB)return;
   const packet=await response.json();
   if(!packet.date)return;
   for(let attempt=0;attempt<7;attempt++){
     const review=await analystReview(env.SAMATVA_DB,P,Public,packet);
     if(review.reviews || !Number.isFinite(review.count))break;
     await new Promise(resolve=>setTimeout(resolve,2300));
   }
 });
 const jobs=Promise.all([work,prices,Promise.allSettled(['NSE','BSE'].map(x=>emerging(env,x)))]);
 if(ctx?.waitUntil)ctx.waitUntil(jobs);else await jobs;
}};
