import {goldStudy,goldRules} from './gold-breakout.js';
import {mountCoach} from './chart-coach.js';
import {sweep} from './chart-review-core.js';
import {canonicalBars,atClose,sourcePacket} from '/auction-source.js';
const importedAuctionTrades=new Map();
function cacheAuctionTrades(symbol,rows){
 if(importedAuctionTrades.has(symbol))importedAuctionTrades.delete(symbol);
 else if(importedAuctionTrades.size>=3)importedAuctionTrades.delete(importedAuctionTrades.keys().next().value);
 importedAuctionTrades.set(symbol,rows);
}
import {profile as sessionProfile,session as auctionSession} from '/session-auction.js';
import {api} from '/data.js';
import {paintHeat} from './chart-auction.js';
import {reportTiming} from '/terminal-workspaces.js';
import {wheelPixels,zoomWindow,panEnd} from '/chart-navigation.js';
import {eventLevels} from '/desk-studies.js';
import {explainLevel} from '/level-insight.js';
import {axisBadgeCenter,drawAnnotations,drawAxisBadge} from '/chart-drawings.js';
import {drawPriceLabels,drawStructureLabels} from '/chart-labels.js';
import {drawingTools,drawingMarkup,drawingPanel} from '/chart-drawing-tools.js';
import {chartContext,openPeriod,swingLevels,beforeDailyClose} from '/chart-intelligence.js';
import {briefHTML} from '/chart-brief.js';
import {enrichIndicators,overlayStudies,paneStudies} from '/indicator-library.js';
import {structureStudies,anchoredVWAP,sessionVWAP,relativeVolume,sessionSlotRVOL,volumeProfile,computeSmartZoneMap} from '/chart-studies.js';
import {drawOverlays} from '/chart-overlays.js';
import {drawBlueprintOverlay} from '/chart-blueprint.js';
import {seriesLabels,seriesPattern} from '/chart-legend.js';
import {createImportantLevelsPanel} from '/important-levels.js';
import{esc,num,time,download}from'/ui.js';

function luminance(hex){
 if(!/^#[\da-f]{6}$/i.test(hex))return null;
 return [1,3,5].reduce((total,index,i)=>{
  const n=parseInt(hex.slice(index,index+2),16)/255;
  return total+[.2126,.7152,.0722][i]*(n<=.04045?n/12.92:((n+.055)/1.055)**2.4);
 },0);
}
function safeCandleColor(color,background){
 if(!/^#[\da-f]{6}$/i.test(color))return color;
 const ink=luminance(color),paper=luminance(background);
 if(ink===null||paper===null)return color.toLowerCase();
 return (Math.max(ink,paper)+.05)/(Math.min(ink,paper)+.05)>=1.18?color.toLowerCase():(paper<.2?'#cbd5e1':'#475569');
}
const FRAME_MS={m1:60000,m3:180000,m5:300000,m10:600000,m15:900000,m30:1800000,h1:3600000,h4:14400000};
import {nicePriceStep,nicePriceTicks} from '/chart-math.js';
export {nicePriceStep,nicePriceTicks};
function arrangeWorkbenchTools(host) {
 if(!host.closest('.desk-chart'))return;
 host.classList.add('workbench-chart');
 const bar=host.querySelector('.chart-commandbar');
 const toolGroup=bar.firstElementChild;
 const appearance=toolGroup.querySelector('[data-open-style]');
 const chartType=toolGroup.querySelector('.chart-mode-seg');
 const styleMenu=document.createElement('details');
 styleMenu.className='chart-tool-menu workbench-style-menu';
 styleMenu.innerHTML='<summary>Style</summary><div><p>Chart type</p></div>';
 styleMenu.lastElementChild.append(chartType,appearance);
 toolGroup.querySelector('.chart-options-menu').before(styleMenu);
 appearance.addEventListener('click',()=>{styleMenu.open=false;});

 const quickDraw=toolGroup.querySelector('.chart-quick-draw');
 const drawMenu=toolGroup.querySelector('.chart-draw-menu');
 const drawRail=document.createElement('div');
 drawRail.className='chart-draw-rail';
 drawRail.setAttribute('aria-label','Drawing rail');
 if(quickDraw){
  const railIcons={
   level:'<svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M2 10h16"/><circle cx="10" cy="10" r="2" fill="currentColor"/></svg>',
   trend:'<svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M4 15L16 5"/><circle cx="4" cy="15" r="1.5" fill="currentColor"/><circle cx="16" cy="5" r="1.5" fill="currentColor"/></svg>',
   zone:'<svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="5" width="14" height="10" rx="1" fill="currentColor" fill-opacity=".18"/></svg>',
   fib:'<svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M3 4h14M3 8.5h14M3 13h14M3 17h14" stroke-dasharray="2 1.5"/></svg>'
  };
  for(const btn of quickDraw.querySelectorAll('[data-drawing-type]')){
   const kind=btn.dataset.drawingType;
   const text=btn.textContent.trim();
   if(railIcons[kind])btn.innerHTML=railIcons[kind]+'<span class="draw-btn-lbl">'+esc(text)+'</span>';
  }
  drawRail.append(quickDraw);
 }
 if(drawMenu){
  const sum=drawMenu.querySelector('summary');
  if(sum)sum.innerHTML='<svg viewBox="0 0 20 20" width="15" height="15" fill="currentColor"><circle cx="4" cy="10" r="1.5"/><circle cx="10" cy="10" r="1.5"/><circle cx="16" cy="10" r="1.5"/></svg><span class="draw-btn-lbl">Draw</span><span data-drawing-count></span>';
  drawRail.append(drawMenu);
 }
 if(drawRail.childElementCount)host.append(drawRail);

 toolGroup.querySelector('[data-open-studies]').textContent='Indicators';
 const fit=toolGroup.querySelector('[data-autofit]');
 fit.textContent='Fit';
 bar.querySelector('.chart-command-actions').prepend(fit);
 bar.setAttribute('role','group');
 bar.setAttribute('aria-label','Chart tools');
 const mobileBar=document.createElement('div');
 mobileBar.className='studio-mobile-tools';
 mobileBar.innerHTML='<button type="button" aria-haspopup="dialog">Tools</button><button type="button" data-mobile-chart-expand aria-label="Expand chart">⤢</button>';
 const sheet=document.createElement('dialog');
 sheet.className='settings-sheet chart-tools-sheet';
 sheet.setAttribute('aria-label','Chart tools');
 sheet.innerHTML='<header><h2>Chart tools</h2><form method="dialog"><button aria-label="Close chart tools">×</button></form></header>';
 bar.before(mobileBar,sheet);
 const toolbarSlot=host.closest('.pro-terminal-page')?.querySelector('.price-chart-toolbar .toolbar-right-slot');
 if(toolbarSlot)toolbarSlot.append(mobileBar);
 mobileBar.firstElementChild.onclick=()=>sheet.showModal();
 mobileBar.lastElementChild.onclick=()=>bar.querySelector('[data-expand-chart]').click();
 sheet.addEventListener('click',event=>{
  if(event.target===sheet||event.target.closest('[data-drawing-type],[data-inspect-level],[data-anchor-chart],[data-measure-chart],[data-open-studies],[data-open-style],[data-autofit],[data-expand-chart],[data-chart-brief],[data-swing-levels],[data-toggle-log]'))sheet.close();
 });
 const viewport=matchMedia('(max-width:767px)');
 function placeTools(){
  if(viewport.matches){
   sheet.append(bar);
   if(drawRail.childElementCount)sheet.append(drawRail);
  }else{
   sheet.close();
   sheet.after(bar);
   if(drawRail.childElementCount)bar.after(drawRail);
  }
 }
 placeTools();
 viewport.addEventListener('change',placeTools);
 return ()=>{viewport.removeEventListener('change',placeTools);mobileBar.remove();};
}

export function mountChart(host,bars,{symbol='Price',benchmark=[],advanced=false,intraday=false,frame='daily',benchmarkName='NIFTY',briefSlot=null,levelSlot=null,chartActions=null,initialView=null,initialBlueprint=null,onInspect=null,linkGroup=null}={}){if(!bars.length)return ()=>{};const mountStart=performance.now();let firstPaint=true;let blueprint=initialBlueprint;
 let pivot=3;
 try{const value=Number(localStorage.getItem('equora:swing-width'));if([2,3,5].includes(value))pivot=value}catch{}
 let coach=null,paneHeight=65,slotWidth=0,lockedChartHeight=0,lockedWinW=0,lastViewportW=window.innerWidth;
 try{const n=+localStorage.getItem("samatva:study-height");if(n>=46&&n<=125)paneHeight=n}catch{}
 let compareFocus=null,showAllAnnotations=false,volumeHeight=48;
 try{const v=Number(localStorage.getItem('equora:volume-height'));if(v>=32&&v<=160)volumeHeight=v}catch{}
 const eventParam=new URLSearchParams(window.location.hash.split('?')[1]||'').get('eventAt');
 const asOf=new URLSearchParams(location.hash.split('?')[1]||'').get('asOf');
 const partial=bars.at(-1).candle?bars.at(-1).candle.finalized!==true:openPeriod(bars.at(-1).t,frame,asOf)||(frame==='daily'&&beforeDailyClose(bars.at(-1).t));
 const rv=intraday?sessionSlotRVOL(bars):relativeVolume(bars),sv=intraday?sessionVWAP(bars):[];
 const enriched=chartContext(enrichIndicators(bars)).map((bar,index)=>({...bar,rvolStudy:rv[index],sessionVWAP:sv[index],deskEvent:null}));
 const gold=goldStudy(enriched.slice(0,partial?-1:undefined),intraday,frame);
 for(let i=0;i<enriched.length;i++){
  enriched[i].goldBreakout=gold.marks[i]||null;
  enriched[i].goldCheck=gold.notes[i]||null;
  enriched[i].goldFailure=gold.failures[i]||null;
 }
 function rebuildStructure(){
  const count=partial?enriched.length-1:enriched.length;
  const completed=structureStudies(enriched.slice(0,count),{pivot});
  if(!partial)return completed;
  const prior=completed.at(-1)?.structure;
  const structure={levels:[],pivots:[],zones:[],blocks:[],...prior,events:[]};
  return [...completed,{...enriched.at(-1),partial:true,context:completed.at(-1)?.context||null,structure}];
 }
 bars=rebuildStructure();const smartZones=computeSmartZoneMap(partial?bars.slice(0,-1):bars);let anchorIndex=0,anchorValues=anchoredVWAP(bars,0);try{const requested=new URLSearchParams(location.hash.split('?')[1]||'').get('anchor');
 const stored=localStorage.getItem('equora:chart-anchor:'+symbol+':'+frame);
 const legacy=localStorage.getItem('aether:chart-anchor:'+symbol);
 if(requested||stored||legacy){const found=bars.findIndex(b=>requested?new Date(b.t).toISOString().slice(0,10)>=requested:stored?b.t===Number(stored):new Date(b.t).toISOString().slice(0,10)>=legacy);if(found>=0){anchorIndex=found;anchorValues=anchoredVWAP(bars,found)}}}catch{}let appearance={mode:'candles',up:'#22c55e',down:'#e8687d',rvol:2,sensitivity:'calm',brief:true,theme:'workspace',paletteVersion:3,candlePalette:'default',customColors:{}};try{const a=JSON.parse(localStorage.getItem('aether:chart-appearance')||'{}');if(['hollow-up','hollow','candles','heikin','ohlc','line'].includes(a.mode))appearance.mode=a.paletteVersion>=3?a.mode:(a.mode==='candles'?'hollow':a.mode);for(const k of['up','down'])if(/^#[0-9a-f]{6}$/i.test(a[k])&&a.customColors?.[k]===true){appearance.customColors[k]=true;appearance[k]=a[k].toLowerCase();}if(a.candlePalette==='bloomberg'&&!a.customColors?.up&&!a.customColors?.down)appearance.candlePalette='bloomberg';if(a.rvol>=1&&a.rvol<=10)appearance.rvol=a.rvol;if(['calm','balanced','responsive'].includes(a.sensitivity))appearance.sensitivity=a.sensitivity;if(typeof a.brief==='boolean')appearance.brief=a.brief;if(['workspace','light','dark','midnight','black'].includes(a.theme))appearance.theme=a.theme}catch{}let expanded=false,inspection=false,disposed=false,measuring=false,anchoring=false,ruler=[],hitTest=null,originalOverflow='';let span=Math.min(initialView?.span||260,bars.length),end=bars.length-1,hover=null,hoverY=null,drag=null,yZoom=1,yOffset=0,lastPlotTop=26,lastPlotPriceH=320;
 const savedEnd=initialView&&!initialView.following?bars.findIndex(row=>row.t>=initialView.endTime):-1;
 if(savedEnd>=0)end=savedEnd;
 const studyKey='aether:chart-template:'+frame;
 let referencePrice=null,saved={},exportBackground=null;
 if(advanced){
  try{saved=JSON.parse(localStorage.getItem(studyKey)||localStorage.getItem('aether:chart-template')||'{}')||{};}catch{}
 }
 const state={eventAnchor:false,auctionLevels:false,volumeHeat:false,autoAvwap:false,elderImpulse:false,ema20:false,ema50:false,ema200:false,bands:false,benchmark:false,log:false,regression:false,donchian:false,squeeze:false,divergence:false,swingLevels:false,volume:advanced,rvol:false,macd:false,structure:false,liquidity:false,levelMap:false,fvg:false,premium:false,orderblocks:false,profile:false,classicpivots:false,sessionvwap:false,customvwap:false,sma50:false,sma200:false,supertrend:false,keltner:false,hma55:false,kama:false,chandelier:false,rangeContext:false,fibonacci:false,smartZoneMap:advanced};
 if(advanced){
  for(const key of Object.keys(state)){
   if(typeof saved[key]==='boolean'&&(key!=='structure'||saved._structureVersion===2))state[key]=saved[key];
  }
 }
 try{if(new URLSearchParams(location.hash.split('?')[1]||'').get('szm')==='1')state.smartZoneMap=true;}catch{}
 let secondarySwingLevels=advanced&&saved._secondarySwingLevels===true;
 const unavailableSelections=new Set();
 const lowerLabels={none:'None',cvd:'Estimated volume delta · 20 bars',obvStrict:'OBV + 20EMA · Window Flow',futuresOi:'Futures open interest',futuresBasis:'Futures Basis · Premium/Discount %',ttmSqueeze:'Squeeze momentum',direction14:'ADX / +DI / −DI 14',trendQuality:'LinReg Slope & R² · Trend Quality',rsi:'RSI 14',stoch:'Stochastic RSI',mfi:'Money Flow Index',cmf:'Chaikin Money Flow',relative:'Relative strength vs '+benchmarkName,
 ...Object.fromEntries(Object.entries(paneStudies).filter(([k])=>!['cvd','obvStrict','ttmSqueeze','direction14','trendQuality'].includes(k)).map(([key,study])=>[key,study.label]))};
 const futuresMeta={loading:false,available:null,loaded:false,note:'',summary:null,promise:null,ctrl:null};
 function ensureFutures(){
  if(intraday||futuresMeta.loaded||futuresMeta.promise)return futuresMeta.promise;
  futuresMeta.loading=true;
  futuresMeta.ctrl=new AbortController();
  futuresMeta.promise=fetch('/api/v2/futures-oi-series?symbol='+encodeURIComponent(symbol),{signal:futuresMeta.ctrl.signal}).then(r=>r.ok?r.json():null).then(res=>{
   futuresMeta.loading=false;
   futuresMeta.loaded=true;
   if(res&&(res.available||res.isFnO)&&Array.isArray(res.rows)&&res.rows.length){
    futuresMeta.available=true;
    futuresMeta.summary=res.summary||null;
    futuresMeta.note=res.note||'';
    const byDate=new Map(res.rows.map(row=>[row.date,row]));
    for(const b of bars){
     const dIst=new Date(b.t+19800000).toISOString().slice(0,10);
     const dUtc=new Date(b.t).toISOString().slice(0,10);
     const f=byDate.get(dIst)||byDate.get(dUtc);
     if(!f)continue;
     b.futOi=f.oi;
     b.futOiDelta=f.oiDelta;
     b.futOiChgPct=f.oiChgPct;
     b.futPriceChgPct=f.priceChgPct;
     b.futRegime=f.regime;
     b.futBasisPct=(Number.isFinite(f.futClose)&&Number.isFinite(b.c)&&b.c>0)?((f.futClose-b.c)/b.c)*100:null;
     b.futBasisPts=(Number.isFinite(f.futClose)&&Number.isFinite(b.c))?(f.futClose-b.c):null;
    }
   }else{
    futuresMeta.available=false;
    futuresMeta.note=res?.note||'No NSE F&O futures contract available for '+symbol;
   }
   if(!disposed)queueDraw();
  }).catch(()=>{futuresMeta.loading=false;futuresMeta.loaded=true;futuresMeta.available=false;futuresMeta.note='Futures OI feed unavailable';if(!disposed)queueDraw();});
  return futuresMeta.promise;
 }
 const dkey=t=>intraday?String(t):new Date(t).toISOString().slice(0,10);
 const bmap=new Map(benchmark.filter(b=>b.c>0).map(b=>[dkey(b.t),b.c]));
 const alignedCount=bars.filter(b=>bmap.has(dkey(b.t))).length;
 const auctionAllowed=['daily','h1','h4','m1','m5','m10','m15','m20','m30'].includes(frame)&&!/(NIFTY|SENSEX|INDEX)/i.test(symbol);
 const auctionKey='equora:auction:'+symbol;
 let auctionSettings={};try{auctionSettings=JSON.parse(localStorage.getItem(auctionKey)||'{}')||{}}catch{}
 const lastClosePrice=bars.at(-1)?.c||100;
 const autoTick=lastClosePrice>=15000?1:lastClosePrice>=5000?0.5:lastClosePrice>=1000?0.1:0.05;
 const recentRangeEst=bars.at(-1)?.atr||lastClosePrice*0.015;
 const autoMultiple=Math.max(2,Math.min(200,Math.round((recentRangeEst/22)/autoTick)));
 let auctionIsManual=auctionSettings.manual===true&&Number(auctionSettings.tick)>0;
 let auctionTick=auctionIsManual?Number(auctionSettings.tick):autoTick;
 let auctionMultiple=auctionIsManual?(Number(auctionSettings.multiple)||autoMultiple):autoMultiple;
 let auctionModel=auctionSettings.model||'triangular-close';
 let canonical=null,loadingAuction=false,auctionStatus="",tradeRows=importedAuctionTrades.get(symbol)||null,auctionInfo=null;
 let profilesReady=false;
 let executionOverlay=null;
 const receiveProfile=e=>{if(e.detail?.symbol===symbol){executionOverlay=e.detail;queueDraw()}};
 window.addEventListener('equora-execution-profile',receiveProfile);
 function prepareProfiles(){
  if(profilesReady)return;
  if(!auctionAllowed)return;
  if(!canonical){
   if(loadingAuction)return;
   loadingAuction=true;auctionStatus='Loading five-minute observations';
   sourcePacket(symbol,()=>api('intraday-history?'+new URLSearchParams({symbol,frame:'m5',range:'30d',benchmark:symbol}))).then(packet=>{
    if(disposed)return;canonical=canonicalBars(packet,symbol);auctionStatus=packet.source+' · history through '+new Date(packet.asOf).toISOString();queueDraw()
   }).catch(()=>{if(!disposed){auctionStatus='Canonical history unavailable';queueDraw()}});return;
  }
  profilesReady=true;const timeline=new Map(),slots=new Map();
  let activeMultiple=auctionMultiple,group=[],date=null,prior=null,naked=[],archive=[],executions=[],cursor=0;
  for(const bar of canonical){
   const day=auctionSession(bar.t);
   if(!day||bar.partial||!Number.isFinite(bar.v)||bar.h<bar.c||bar.l>bar.c||!(bar.l>0))continue;
   if(day!==date){
    if(group.at(-1)?.slot===74&&group.at(-1).auction&&prior){archive.push({date,slots:new Map(group.map(x=>[x.t%86400000,x.auction]))});archive=archive.slice(-Number(auctionSettings.lookback||10));naked.push({date,price:prior.poc})}

    group=[];executions=[];prior=null;date=day;
   }
   naked=naked.filter(x=>bar.l>x.price||bar.h<x.price);
   const history=slots.get(bar.slot)||[];
   const baseline=history.length>=5?history.reduce((a,b)=>a+b,0)/history.length:null;
   const priorEvent=eventLevels(group,group.length);
   if(priorEvent){const anchor=group.find(r=>r.t===priorEvent.anchor);priorEvent.slotRVOL=anchor?.auctionRVOL}
   bar.auctionRVOL=baseline>0?bar.v/baseline:null;slots.set(bar.slot,[...history.slice(-9),bar.v]);
   const point={deskEvent:priorEvent,auction:null};timeline.set(bar.candle.closeAt,point);
   group.push(bar);
   if(!auctionTick||!(state.auctionLevels||state.volumeHeat))continue;
   if(tradeRows){const end=bar.candle.closeAt;const first=executions.length;
    while(cursor<tradeRows.length&&tradeRows[cursor].t<end){const t=tradeRows[cursor++];if(auctionSession(t.t)===day&&t.t>=bar.t)executions.push(t)}
    const bucket=executions.slice(first);if(bucket.some(t=>t.c<bar.l||t.c>bar.h)||Math.abs(bucket.reduce((a,b)=>a+b.v,0)-bar.v)>1e-7)executions.invalid=true;if(executions.invalid)continue;}
   const build=n=>sessionProfile(tradeRows?executions:group,auctionTick*Math.max(1,Math.round((activeMultiple||1)*n)),tradeRows?'tick':'5m',{model:auctionModel,prominence:Number(auctionSettings.prominence??.05)});
   const p=build(1);if(!p)continue;
   const points=[build(.5).poc,p.poc,build(2).poc];p.stability=Math.max(...points)-Math.min(...points);
   p.prior=null;
   if(archive.length)p.prior=[...archive.at(-1).slots.values()].at(-1)?.poc;
   p.layer=auctionSettings.layer;p.naked=naked.slice();p.relative=p.volumes.map((v,j)=>{
    const past=archive.map(s=>s.slots.get(bar.t%86400000)).filter(Boolean);
    const comparable=past.filter(q=>q.step===p.step);
    const mean=comparable.reduce((sum,q)=>sum+(q.volumes[Math.round((p.lo-q.lo)/p.step)+j]||0),0)/comparable.length;
    return mean>0?v/mean:null;
   });
   if(Math.abs(p.total-group.reduce((a,b)=>a+b.v,0))>Math.max(.00001,p.total*1e-10))continue;
   if(tradeRows)p.confidence='Imported executions · coverage checked against bars';
   p.phase=bar.slot===74?'Completed session':'Developing through closed bar';
   bar.auction=p;point.auction=p;prior=p;
  }
  bars.forEach((b,i)=>{const v=atClose(b,timeline)||{auction:null,deskEvent:null};Object.assign(b,v);Object.assign(enriched[i],v)});
 }
 const hasVolume=bars.some(bar=>bar.v>0);
 const lowerKey=key=>paneStudies[key]?.keys[0]||(key==='stoch'?'stochRsiK':key);
 const lowerReason=key=>key==='none'?'':key==='relative'?(alignedCount>=2?'':'Needs two matching benchmark candles'):
  ['futuresOi','futuresBasis'].includes(key)?(intraday?'Available on 1D / 1W / 1M daily charts':(futuresMeta.available===false?'No NSE F&O futures contract':'')):
  (['cvd','barDelta'].includes(key)&&!hasVolume)?'Requires traded volume (available on stocks & futures)':
  bars.some(row=>Number.isFinite(row[lowerKey(key)]))?'':(['mfi','cmf','obvStrict','force13','cvd','barDelta'].includes(key)?'Needs usable volume and enough candles':'Needs more candles');
 for(const key of ['vortex','aroon','ppo','force13','williams','cci','adx','barDelta','stoch','efficiency','roc'])delete lowerLabels[key];
 const lowerOptions=Object.entries(lowerLabels).map(([key,label])=>{
  const reason=lowerReason(key);
  return '<option value="'+key+'" '+(reason?'disabled':'')+'>'+esc(label+(reason?' · '+reason:''))+'</option>';
 }).join('');
 let lower=Array(4).fill('none');
 const mapLegacyLower=key=>key==='flowCVD'?'cvd':key==='observedDelta'?'barDelta':key;
 try{
  const saved=JSON.parse(localStorage.getItem(studyKey)||localStorage.getItem('aether:chart-template')||'{}');
  if(advanced)lower=[saved._oscillator,saved._oscillator2,saved._oscillator3,saved._oscillator4].map(k=>mapLegacyLower(k)).map(key=>Object.hasOwn(lowerLabels,key)&&!lowerReason(key)?key:'none');
 }catch{}
 lower=lower.map((key,index)=>index<2&&lower.indexOf(key)===index?key:'none');
 if(!intraday&&lower.some(k=>k==='futuresOi'||k==='futuresBasis'))ensureFutures();
 if(alignedCount<2)state.benchmark=false;
 const formatDate=t=>intraday?new Date(t).toLocaleString('en-IN',{timeZone:'Asia/Kolkata',day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'}):new Date(t).toLocaleDateString('en-IN',{timeZone:'Asia/Kolkata',day:'2-digit',month:'short',year:'numeric'});let levels=[];if(advanced){try{levels=JSON.parse(localStorage.getItem('aether:levels:'+symbol)||'[]').filter(x=>typeof x==='number'&&Number.isFinite(x)&&x>0).slice(0,12)}catch{}}const studies=[...overlayStudies,['volumeHeat','Session traded-volume heatmap','Auction market','Estimated share of session volume at each fixed-grid price bin.'],['auctionLevels','Session auction POC and value area','Auction market','Developing session POC and 70% paired-bin value area.'],['volume','Volume','Participation','Reported traded volume.'],['rvol','Relative volume','Participation',intraday?'Completed candle volume compared with the same IST interval across up to 10 earlier sessions. At least five observations are required.':'Completed candle volume divided by the mean of the previous 20 candles.'],['sessionvwap','Session VWAP','Participation','Intraday only. Typical-price × volume; resets at each IST date.'],['customvwap','Anchored VWAP','Participation','Typical-price VWAP from your chosen candle; not a measure of each holder’s cost basis.'],['structure','Market structure · HH / HL / LH / LL','Structure','Labels the pivot candle after right-side bars close. A hollow marker shows confirmation. BOS / CHoCH require a candle close.'],
 ['smartZoneMap','Smart Zone Map (R/S Zones)','Structure','Shaded supply/demand zones (SZM 10/14/0.4/0.8/3/1.5/20/1/2.5) with touches, score, Break markers, and Next Resistance/Support HUD.'],
 ['swingLevels','Calculated support & resistance','Structure','Shows the strongest visible support and resistance. Enable secondary levels below for more confirmed swings.'],
 ['eventAnchor','High-volume event levels','Auction market','Rolling 20 prior confirmed five-minute candles in the same session. Marks the high, low and volume-weighted typical price since the largest volume candle. A close beyond an edge leaves that event range.'],
 ['rangeContext','Prior 20-bar range','Structure','Highest high and lowest low of the 20 bars before the viewed candle.'],
 ['fibonacci','Confirmed swing Fibonacci','Structure','Retracements between the two latest opposite confirmed swings, drawn only after both are known.'],['liquidity','Liquidity sweeps','Structure','Closed candles only. Green reclaims a low, red rejects a high, amber sweeps both. Hover for the breached levels. Nearby markers are thinned at low zoom.'],['levelMap','Liquidity level map','Structure','Prior day, week and month extremes plus equal pivots. Optional reference lines.'],['fvg','Fair value gaps','Structure','Three-candle wick gap. Removed when a later wick reaches its far edge; partial fills remain shaded.'],['premium','Premium / discount','Structure','50% midpoint of latest confirmed swing high/low, not intrinsic value.'],['orderblocks','Strict order blocks','Structure','Last opposite candle within 10 bars before a close-confirmed structure break that also creates a same-direction FVG. Invalidated by a close beyond the zone.'],['profile','Estimated volume profile','Context','Visible-window OHLCV proxy: spreads bar volume uniformly over its range; 32 bins, 70% value area. Not trade-at-price data.'],['classicpivots','Classic pivots','Context','Previous complete day: P=(H+L+C)/3, R1=2P−L, S1=2P−H. Daily/intraday only.'],['ema20','EMA 20','Trend','20-bar exponential moving average.'],['ema50','EMA 50','Trend','50-bar exponential moving average.'],['ema200','EMA 200','Trend','200-bar exponential moving average.'],['bands','Bollinger bands','Trend','20 bars, 2 standard deviations.'],['benchmark',benchmarkName+' rebased overlay','Context','Price-relative comparison on common dates; choose Relative strength for a separate ratio pane.'],['macd','MACD · 12/26/9','Momentum','Optional separate momentum pane.'],['divergence','Confirmed RSI divergence','Momentum','Confirmed divergence; not a prediction.'],['donchian','Donchian 20','Trend','Prior range channel.'],['regression','Regression ±2σ','Trend','Trailing 63-bar fit at each closed candle, with ±2 residual standard deviations.'],['squeeze','Compression','Context','Bollinger/Keltner compression context.']];
 const retired=new Set(['elderImpulse','hma55','kama','premium','orderblocks','divergence','regression','squeeze']);
 for(const key of retired)state[key]=false;
 const studyReason=key=>{
  if(['volumeHeat','auctionLevels'].includes(key)){if(!auctionAllowed)return 'Unavailable on index or unsupported interval.';return hasVolume?'':'Requires reported volume.'}
  if(key==='eventAnchor'&&!auctionAllowed)return 'Requires supported NSE stock history.'
  if(key==='sessionvwap'&&!intraday)return 'Available on intraday intervals.';
  if(key==='classicpivots'&&!intraday&&frame!=='daily')return 'Available on daily and intraday intervals.';
  if(key==='benchmark'&&alignedCount<2)return 'Needs two matching benchmark candles.';
  if(['volume','rvol','profile','sessionvwap','customvwap'].includes(key)&&!hasVolume)return 'This feed has no usable volume for the selected instrument.';
  const need={ema20:20,ema50:50,ema200:200,bands:20,regression:63,donchian:21,macd:34,rvol:intraday?null:21,rangeContext:21,swingLevels:pivot*2+1}[key];
  if(need&&bars.length<need)return 'Needs at least '+need+' candles. Extend the history window.';
  if(key==='rvol'&&!bars.some(bar=>Number.isFinite(bar.rvolStudy)))return intraday?'Needs at least five earlier sessions with volume at the same time. Extend history.':'Needs a usable 20-bar volume baseline.';
  if(key==='regression'&&!bars.some(bar=>Number.isFinite(bar.regMid)))return 'Regression data is unavailable for this window.';
  if(overlayStudies.some(([name])=>name===key)){
   const checkKey=key==='keltner'?'keltnerHigh':key==='autoAvwap'?'avwapLow':key==='elderImpulse'?'elderRegime':key;
   if(!bars.some(bar=>Number.isFinite(bar[checkKey])))return 'Needs more candles in the selected window.';
  }
  return '';
 };
 const disabled=key=>Boolean(studyReason(key));
 for(const key of Object.keys(state)){
  if(!state[key]||!disabled(key))continue;
  unavailableSelections.add(key);
  state[key]=false;
 }
 host.classList.add('aether-chart-host');host.dataset.chartSymbol=symbol;host.innerHTML='<div class="chart-commandbar"><div><button data-open-studies>＋ Indicators</button><div class="chart-mode-seg" role="group" aria-label="Candle style"><button type="button" data-quick-mode="hollow-up" aria-pressed="'+(appearance.mode==='hollow-up')+'" title="Rising hollow · Falling solid">Hollow Up</button><button type="button" data-quick-mode="hollow" aria-pressed="'+(appearance.mode==='hollow')+'" title="Both rising &amp; falling hollow">All Hollow</button><button type="button" data-quick-mode="candles" aria-pressed="'+(appearance.mode==='candles')+'">Candles</button><button type="button" data-quick-mode="line" aria-pressed="'+(appearance.mode==='line')+'">Line</button></div>'+(advanced?'<div class="chart-quick-draw" role="group" aria-label="Quick drawing tools"><button type="button" data-drawing-type="level" aria-pressed="false" title="Horizontal price line">─ Line</button><button type="button" data-drawing-type="trend" aria-pressed="false" title="Trend line">╱ Trend</button><button type="button" data-drawing-type="zone" aria-pressed="false" title="Demand / supply zone">▭ Zone</button><button type="button" data-drawing-type="fib" aria-pressed="false" title="Fibonacci retracement">Fib</button></div>'+drawingMarkup:'')+'<details class="chart-tool-menu chart-inspect-menu"><summary>Inspect</summary><div><button data-measure-chart aria-pressed="false">Measure</button><button data-inspect-level aria-pressed="false">Level insight</button><button data-anchor-chart aria-pressed="false">Anchor VWAP</button></div></details><button type="button" data-autofit title="Auto-fit price & history">Auto-Fit</button><button type="button" data-toggle-szm aria-pressed="'+(state.smartZoneMap?'true':'false')+'" title="Toggle Smart Zone Map (R/S zones, touches, score, Break markers &amp; Next R/S HUD)">Smart Zones</button><button type="button" data-open-style>Appearance</button><details class="chart-tool-menu chart-options-menu"><summary>More</summary><div><button data-swing-levels aria-expanded="false">Support / resistance</button>'+(advanced?'<button data-chart-brief aria-expanded="true">Chart context</button>':'')+'<button data-toggle-log aria-pressed="false">Log scale</button><button id="chart-image">Export PNG</button></div></details></div><div class="chart-command-actions"><button data-expand-chart aria-expanded="false" aria-label="Expand chart">Expand ⤢</button><span data-study-count></span></div></div><dialog class="chart-library" aria-label="Indicator library"><div class="chart-library-head"><h2>Indicators</h2><button data-close-studies aria-label="Close indicators">✕</button></div><input class="chart-study-search" aria-label="Search indicators" placeholder="Filter price overlays…"><div class="chart-presets" aria-label="Indicator presets"><button type="button" data-chart-preset="clean">Price + volume</button><button type="button" data-chart-preset="liquidity">Liquidity sweeps</button><button type="button" data-chart-preset="trend">Swing · EMA 20/50 + ADX + RS</button><button type="button" data-chart-preset="breakout">Breakout · 20 bars + RVOL</button><button type="button" data-chart-preset="risk">Risk · ATR %</button><button type="button" data-chart-preset="reversion">Bands + RSI</button></div><div class="chart-toolbar chart-study-list">'+studies.filter(([key])=>!retired.has(key)).map(([key,label,group,description])=>'<label class="chart-study-item" data-study-name="'+esc((label+' '+group).toLowerCase())+'"><input type="checkbox" data-overlay="'+key+'" '+(state[key]?'checked':'')+(disabled(key)?' disabled':'')+'><span><small>'+group+'</small><strong>'+label+'</strong><em>'+description+(disabled(key)?' '+studyReason(key):'')+'</em></span></label>').join('')+'</div><div class="chart-study-controls"><label><input type="checkbox" data-secondary-levels> Show secondary support / resistance</label><label>Swing confirmation<select data-pivot-width aria-label="Swing confirmation"><option value="2">2 bars · faster</option><option value="3">3 bars · balanced</option><option value="5">5 bars · broader</option></select></label>'+lower.map((_,index)=>'<label>Lower pane '+(index+1)+'<select data-oscillator aria-label="Lower study '+(index+1)+'">'+lowerOptions+'</select></label>').join('')+'<p>Volume bars show the candle close relative to its open. High RVOL bars use a distinct color and a cap. Forming volume is dimmed and stays unconfirmed.</p><label>RVOL highlight threshold<input data-rvol-threshold type="number" min="1" max="10" step="0.1" value="'+appearance.rvol+'"></label><label>VWAP anchor date<input type="date" data-anchor-date value="'+new Date(bars[anchorIndex].t).toISOString().slice(0,10)+'"></label><div><button data-anchor-high>Last confirmed swing high</button><button data-anchor-low>Last confirmed swing low</button><button data-clear-studies>Remove all indicators</button></div><p>Choose up to two lower studies. Disabled entries need more history or a different data feed.</p></div></dialog><dialog class="chart-library chart-appearance" aria-label="Chart appearance"><div class="chart-library-head"><h2>Chart appearance</h2><p class="sr-only">Custom candle colors stay faithful to your selection.</p><button data-close-style aria-label="Close appearance">✕</button></div><label>Chart theme<select data-chart-theme aria-label="Chart theme"><option value="workspace">Follow workspace</option><option value="light">Light</option><option value="dark">Dark</option><option value="midnight">Research dark</option><option value="black">Pure black</option></select></label><label>Volume height<input type="range" min="32" max="160" value="'+volumeHeight+'" data-volume-height></label><label><input type="checkbox" data-all-annotations> Dense annotations</label><label>Chart type<select data-candle-style aria-label="Chart type"><option value="hollow-up">Hollow (Rising hollow · Falling solid)</option><option value="hollow">All Hollow (Rising &amp; Falling hollow)</option><option value="candles">Filled candles</option><option value="heikin">Heikin-Ashi</option><option value="ohlc">OHLC bars</option><option value="line">Line</option></select></label><label>Candle color preset<select data-candle-palette><option value="default">Theme default / custom</option><option value="bloomberg">Green / red market colors</option></select></label><label>Rising colour<input type="color" aria-label="Rising candle colour" data-color="up" value="'+appearance.up+'"></label><label>Falling colour<input type="color" aria-label="Falling candle colour" data-color="down" value="'+appearance.down+'"></label><div><button type="button" data-reset-colors>Reset default colors</button></div><label>Navigation sensitivity<select data-chart-sensitivity aria-label="Chart navigation sensitivity"><option value="calm">Calm</option><option value="balanced">Balanced</option><option value="responsive">Responsive</option></select></label><p>Choose <b>Hollow Up</b> for hollow rising candles + solid falling candles, or <b>All Hollow</b> for pixel-snapped hollow bodies on both directions.</p></dialog>' +(advanced?drawingPanel:'')+'<div class="q-chart-caption" id="chart-caption">Move across the chart to inspect OHLCV.</div><div class="chart-series-legend" aria-label="Plotted series" hidden></div><canvas class="quant-canvas" tabindex="0" aria-label="Interactive '+esc(symbol)+' price chart with selected studies" role="img"></canvas><section class="chart-brief" aria-label="Chart intelligence" hidden></section><div class="chart-ruler-output" aria-live="polite" hidden></div><section class="chart-level-insight" aria-live="polite" hidden></section><div class="chart-navigation"><button id="chart-older" title="Pan earlier">←</button><input type="range" id="chart-position" aria-label="History window position" min="0" max="'+Math.max(0,bars.length-1)+'" value="'+Math.max(0,bars.length-1)+'"><button id="chart-newer" title="Pan latest">→</button><button id="chart-reset">Reset</button><label>Bars <select data-zoom-window aria-label="Visible candles"><option value="">Custom</option><option value="40">40</option><option value="80">80</option><option value="140">140</option><option value="260">260</option><option value="fit">Fit all</option></select></label>'+(advanced?'<button type="button" data-toggle-levels>Manual lines</button>':'')+'</div>' ;
if(advanced){
 const settings=document.createElement('details');settings.className='chart-data-status';settings.innerHTML='<summary>Auction settings · '+(auctionAllowed?(auctionIsManual?'Custom manual profile':'Auto-calibrated ('+autoTick+' tick · '+autoMultiple+'× ATR bins)'):'Unsupported on cash index · DISABLED')+'</summary><p class="small muted" style="margin:6px 0 8px">Tick size &amp; ATR value-area bins are automatically calibrated from '+esc(symbol)+' price volatility. Optional manual override below.</p><form><label>Exchange tick size <input name="tick" type="number" min="0.000001" step="any" required></label> <label>Ticks per bin <input name="multiple" type="number" min="1" max="10000" required></label> <label>Volume model <select name="model"><option>triangular-close</option><option>triangular-typical</option><option>uniform</option></select></label> <label>Prior sessions <input name="lookback" type="number" min="1" max="100" required></label> <label>Node prominence fraction <input name="prominence" type="number" step="0.01" min="0.01" max="1" required></label> <label>Intensity <select name="layer"><option value="share">Session share</option><option value="relative">Same time, previous sessions</option></select></label> <button>Apply custom override</button> <button type="button" data-auction-auto>Reset to Auto</button></form><label>Session trade file <input type="file" accept=".json"></label><div role="status"></div>';(host.closest('.desk-grid')?.querySelector('[data-study-evidence]')||host).append(settings);
 const form=settings.querySelector('form');form.elements.tick.value=auctionTick;form.elements.multiple.value=auctionMultiple;form.elements.model.value=auctionModel;
 form.elements.layer.value=auctionSettings.layer||'share';form.elements.lookback.value=auctionSettings.lookback||10;form.elements.prominence.value=auctionSettings.prominence??.05;
 auctionInfo=settings.querySelector('[role=status]');
 settings.querySelector('[data-auction-auto]').onclick=()=>{
  try{localStorage.removeItem(auctionKey);}catch{}
  auctionIsManual=false;auctionTick=autoTick;auctionMultiple=autoMultiple;auctionModel='triangular-close';
  form.elements.tick.value=autoTick;form.elements.multiple.value=autoMultiple;form.elements.model.value='triangular-close';
  settings.querySelector('summary').textContent='Auction settings · Auto-calibrated ('+autoTick+' tick · '+autoMultiple+'× ATR bins)';
  profilesReady=false;for(let i=0;i<bars.length;i++){delete bars[i].auction;delete enriched[i].auction}draw();
 };
 settings.querySelector('[type=file]').onchange=async e=>{
 try{if(!auctionAllowed||!auctionTick)throw Error('Select an eligible instrument and configure tick size first.');
 const f=e.target.files[0];if(!f)return;if(f.size>16000000)throw Error('Trade file exceeds 16 MB.');
 const json=JSON.parse(await f.text());if(json.symbol!==symbol)throw Error('Instrument mismatch.');
 const prints=json.events.filter(x=>x.type==='trade');const ids=new Set();for(const x of prints){if(!/(Z|[+-]\d\d:\d\d)$/.test(x.time))throw Error('Execution timestamps need an explicit time zone.');if(x.id!=null){if(ids.has(x.id))throw Error('Duplicate execution ID.');ids.add(x.id)}}
 const imported=prints.map(x=>({t:Date.parse(x.time),l:x.price,h:x.price,c:x.price,v:x.qty,side:x.side}));
 if(!imported.length||imported.some(x=>!Number.isFinite(x.t)||!(Number.isFinite(x.c)&&x.c>0&&Number.isFinite(x.v)&&x.v>0)))throw Error('Invalid or empty trade file.');
 tradeRows=imported.sort((a,b)=>a.t-b.t);cacheAuctionTrades(symbol,tradeRows);profilesReady=false;for(let i=0;i<bars.length;i++){delete bars[i].auction;delete enriched[i].auction}draw();
 settings.querySelector('summary').textContent='Auction settings · imported executions · unverified source';
 }catch(err){auctionInfo.textContent=err.message}};
 const picker=host.querySelector('[aria-label="Indicator library"]');
 const configure=document.createElement('button');configure.type='button';
 configure.textContent=auctionAllowed?'Configure and apply auction studies':'Auction studies · open 5-minute chart';
 picker.querySelector('.chart-library-head').after(configure);
 const switchFrame=()=>{const params=new URLSearchParams(location.hash.split('?')[1]||'');params.set('symbol',symbol);params.set('frame','m5');params.delete('range');location.hash='technicals?'+params};
 const cashIndex=/(NIFTY|SENSEX|INDEX)/i.test(symbol);
 if(cashIndex){configure.disabled=true;configure.textContent='Auction studies require a traded instrument with volume'}
 configure.onclick=()=>{picker.close();if(!auctionAllowed){switchFrame();return}dock?.dispatchEvent(new CustomEvent('chart-research',{detail:'studies'}));settings.open=true;settings.scrollIntoView({block:'center'});form.elements.tick.focus()};
 form.querySelector('button').textContent=auctionAllowed?'Apply heatmap and POC':'Save and open 5-minute chart';
 form.querySelector('button').disabled=cashIndex;
 form.onsubmit=e=>{
  e.preventDefault();auctionSettings={...Object.fromEntries(new FormData(form)),manual:true};auctionIsManual=true;
  try{localStorage.setItem(auctionKey,JSON.stringify(auctionSettings))}catch{}
  if(!auctionAllowed){switchFrame();return}
  auctionTick=Number(auctionSettings.tick)||autoTick;auctionMultiple=Number(auctionSettings.multiple)||autoMultiple;auctionModel=auctionSettings.model;
  settings.querySelector('summary').textContent='Auction settings · Custom override ('+auctionTick+' tick · '+auctionMultiple+'×)';
  if(!hasVolume){auctionInfo.textContent='This instrument has no reported volume in the selected window.';return}
  profilesReady=false;
  for(const key of ['auctionLevels','volumeHeat']){
   const input=host.querySelector('[data-overlay="'+key+'"]');input.disabled=false;input.checked=true;state[key]=true;
   const description=input.closest('label')?.querySelector('em');if(description)description.textContent=studies.find(row=>row[0]===key)[3];
  }
  persist();draw();
 };
}
if(advanced)host.insertAdjacentHTML('afterbegin','<form hidden class="pro-hline-form chart-toolbar"><label>PRICE LEVEL<input type="number" min="0.01" step="any" aria-label="Horizontal price level" required></label><button>Add line</button><button type="button" data-clear-levels>Clear lines</button><small class="muted">Saved locally per symbol · manual research annotations</small></form>');const canvas=host.querySelector('canvas'),context=canvas.getContext('2d'),slider=host.querySelector('#chart-position'),caption=host.querySelector('#chart-caption');let w=900,h=560,rect,plotWidth=1;
const plotLeft=10;
const priceGutter=()=>w>=620?86:72;
const defaultSpan=()=>Math.min(bars.length,Math.max(24,Math.min(84,Math.floor((w-plotLeft-priceGutter())/10.5))));
let needsDefaultSpan=!initialView?.span;if(chartActions)host.querySelector('.chart-command-actions').prepend(chartActions);
 const disposeWorkspaceTools=arrangeWorkbenchTools(host);
 const menus=[...host.querySelectorAll('.chart-tool-menu')];
 host.addEventListener('pointerdown',event=>menus.forEach(menu=>{if(menu.open&&!menu.contains(event.target))menu.open=false}));
 for(const menu of menus)menu.addEventListener('toggle',()=>{if(menu.open)menus.forEach(other=>{if(other!==menu)other.open=false})});
 const timeIndex=new Map(bars.map((bar,index)=>[bar.t,index]));
 const tools=advanced?drawingTools(host,{symbol,frame,times:timeIndex,formatDate,redraw:draw,beforePick:()=>{
  if(anchoring)stopAnchoring();
  if(measuring)measureButton.click();
  if(inspection)host.querySelector('[data-inspect-level]').click();
 }}):null;
 const priceReferences=document.createElement('details');
 priceReferences.className='chart-reference-list inspector-card';
 priceReferences.open=true;
 priceReferences.innerHTML='<summary>Price levels &amp; liquidity</summary><ul></ul>';
 const levelStrip=document.createElement('div');
 levelStrip.className='chart-level-strip';
 levelStrip.setAttribute('aria-label','Calculated support and resistance');
 levelStrip.hidden=!advanced;
 host.querySelector('canvas').before(levelStrip);
 const studyReadings=document.createElement('details');
 studyReadings.className='chart-reference-list chart-study-readings inspector-card';
 studyReadings.open=true;
 studyReadings.innerHTML='<summary>Current study readings</summary><ul></ul>';
 priceReferences.after(studyReadings);
 studyReadings.hidden=!advanced;
 const battleMount=document.createElement('div');
 battleMount.className='battle-mount-slot';
 if(advanced){
  if(levelSlot)levelSlot.replaceChildren(battleMount);
  else host.querySelector('.q-chart-caption').before(battleMount);
 }
 const importantLevels=advanced?createImportantLevelsPanel(host,symbol,bars,{liveOnly:Boolean(asOf),toolbarMount:battleMount,onUpdate:()=>queueDraw()}):null;
 const dock=host.closest('.desk-grid');
 if(dock&&levelSlot){
  dock.querySelector('[data-chart-level-details]').append(priceReferences,...(importantLevels?[importantLevels.element]:[]));
  dock.querySelector('[data-study-evidence]').prepend(studyReadings);
 }else host.querySelector('.chart-navigation').after(priceReferences,...(importantLevels?[importantLevels.element]:[]),studyReadings);
 const referenceList=priceReferences.querySelector('ul');
 const brief=host.querySelector('.chart-brief');let briefIndex=-1,briefLocation=null;
 const legend=host.querySelector('.chart-series-legend');
 const goldKey=document.createElement('details');
 goldKey.className='chart-data-status';
 goldKey.dataset.breakoutGuide='';
 const goldTitle=document.createElement('summary'),goldHelp=document.createElement('p');
 goldTitle.textContent='Gold candles · Breakout study';
 goldHelp.textContent=goldRules+' Daily bars from 2025 use a statistical filter trained through 2024 on volume, resistance, range, price action and sweeps. Earlier and other intervals use volume flow and sweep rules. Extreme moves are excluded. Prior wins count earlier simple 20-bar breaks on this loaded chart, measured from next open to fifth close after 0.40% costs. This count is context only. Failure means a close below the latest gold level within five bars.'+' Incomplete, missing or zero volume prevents confirmation. This marker describes a completed bar and makes no return forecast.';
 goldKey.append(goldTitle,goldHelp);
 legend.after(goldKey);
 const volumeKey=document.createElement('div');
 volumeKey.className='chart-volume-key';
 volumeKey.setAttribute('aria-label','Relative volume colors');
 volumeKey.hidden=true;
 legend.after(volumeKey);
 const volumeKeyEntries=[['up','Up'],['down','Down'],['highVolumeUp','High RVOL up'],['highVolumeDown','High RVOL down']];
 for(const [token,label] of volumeKeyEntries){
  const entry=document.createElement('span');
  entry.dataset.volumeColor=token;
  entry.textContent=label;
  volumeKey.append(entry);
 }
 const levelToggle=host.querySelector('[data-swing-levels]');
 const levelInput=host.querySelector('[data-overlay="swingLevels"]');
 const studyLabels=Object.fromEntries(studies.map(([key,label])=>[key,label]));
 let focusedSeries=null,legendSignature='',legendValues=[],levelBar=null,levelData=[];
 levelToggle.onclick=()=>{
  priceReferences.open=!priceReferences.open;
  if(priceReferences.open){dock?.dispatchEvent(new CustomEvent('chart-research',{detail:'levels'}));priceReferences.scrollIntoView({block:'nearest'});}
 };
 priceReferences.addEventListener('toggle',()=>levelToggle.setAttribute('aria-expanded',String(priceReferences.open)));
 legend.onclick=event=>{
  const button=event.target.closest('[data-series]');
  if(!button)return;
  if(event.shiftKey&&focusedSeries&&focusedSeries!==button.dataset.series)compareFocus=compareFocus===button.dataset.series?null:button.dataset.series;
  else {focusedSeries=focusedSeries===button.dataset.series?null:button.dataset.series;compareFocus=null;}
  draw();
 };
 function updateLegend(series,index){
  if(!series.some(item=>item.id===focusedSeries))focusedSeries=compareFocus=null;
  const signature=JSON.stringify(series.map(({id,label,color,dash})=>[id,label,color,dash]));
  if(signature!==legendSignature){
   legendSignature=signature;
   legend.innerHTML=series.map(({id,label,color,dash})=>'<button type="button" class="chart-series-chip" data-series="'+esc(id)+'" title="Click to focus; Shift-click to compare · '+esc(label)+'"><i aria-hidden="true" style="--series-color:'+esc(color)+';--series-style:'+(dash.length?'dashed':'solid')+'"></i><span>'+esc(label)+'</span><small></small></button>').join('');
   legendValues=[...legend.querySelectorAll('button')];
  }
  legend.hidden=!series.length;
  series.forEach((item,i)=>{
   const button=legendValues[i],pressed=String(item.id===focusedSeries||item.id===compareFocus);
   if(button.getAttribute('aria-pressed')!==pressed)button.setAttribute('aria-pressed',pressed);
   const value=item.read(index);
   const label=Number.isFinite(value)?num(value):typeof value==='string'?value:'';
   const field=button.lastElementChild;
   if(field.textContent!==label)field.textContent=label;
  });
 }
 const briefButton=host.querySelector('[data-chart-brief]');
 if(briefButton){
  briefButton.setAttribute('aria-expanded',String(appearance.brief));
  briefButton.onclick=()=>{
   appearance.brief=!appearance.brief;briefButton.setAttribute('aria-expanded',String(appearance.brief));persist();draw();
   if(appearance.brief&&brief.parentElement===host)brief.scrollIntoView({block:'nearest',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
  };
  brief.onclick=event=>{
   const link=event.target.closest('[data-chart-jump]');
   if(!link)return;
   end=Number(link.dataset.chartJump);span=Math.min(span,end+1);hover=null;draw();canvas.focus({preventScroll:true});
  };
 }
 const colors={bg:'#ffffff',grid:'#e7edf1',text:'#6b7c88',up:'#43b49f',down:'#e3778b',ema20:'#d49135',ema50:'#3b75cc',ema200:'#9b66b4',bands:'#91a5c2',benchmark:'#79838d'};function windowBars(){span=Math.min(Math.max(Math.min(w<620?12:20,bars.length),span),bars.length);end=Math.max(Math.min(bars.length-1,end),Math.min(span-1,bars.length-1));const count=Math.min(bars.length,Math.round(span)),last=Math.round(end),start=Math.max(0,last-count+1);host.dataset.visibleBars=String(last-start+1);host.dataset.windowEnd=String(last);host.dataset.windowStart=String(start);return{start,data:bars.slice(start,last+1)}}
 const computedAt=performance.now();let profileCache,styleCache=null;
 const invalidateStyleCache=()=>{styleCache=null};
 function readStyleTokens(){
  if(styleCache&&styleCache.theme===appearance.theme&&styleCache.palette===appearance.candlePalette&&styleCache.docTheme===document.documentElement.dataset.theme&&styleCache.cbPalette===document.documentElement.dataset.cbPalette&&styleCache.customUp===(appearance.customColors.up?appearance.up:'')&&styleCache.customDown===(appearance.customColors.down?appearance.down:''))return styleCache;
  const css=getComputedStyle(host);
  const token=(name,fallback)=>css.getPropertyValue(name).trim()||fallback;
  const bg=token('--chart-bg','#ffffff');
  const grid=token('--chart-grid','#e7edf1');
  const text=token('--chart-text','#4f5969');
  const ink=token('--annotation-ink','#9d6e30');
  const cbPalette=document.documentElement.dataset.cbPalette;
  const light=appearance.theme==='light'||(appearance.theme==='workspace'&&['light','paper'].includes(document.documentElement.dataset.theme));
  const up=light?'#15803D':'#22C55E';
  const down=light?'#DC2626':'#EF4444';
  const neutral=light?'#64748b':'#a5b3c5';
  const highVolumeUp=light?'#166534':'#4ADE80';
  const highVolumeDown=light?'#991B1B':'#F87171';
  const bloomberg=appearance.candlePalette==='bloomberg';
  const candleUp=bloomberg?(light?'#15803D':'#22C55E'):appearance.customColors.up?safeCandleColor(appearance.up,bg):up;
  const candleDown=bloomberg?(light?'#DC2626':'#EF4444'):appearance.customColors.down?safeCandleColor(appearance.down,bg):down;
  styleCache={
   theme:appearance.theme,palette:appearance.candlePalette,docTheme:document.documentElement.dataset.theme,cbPalette,light,
   customUp:appearance.customColors.up?appearance.up:'',customDown:appearance.customColors.down?appearance.down:'',
   bg,grid,text,ink,up,down,neutral,highVolumeUp,highVolumeDown,candleUp,candleDown,fontFamily:css.fontFamily||'system-ui,sans-serif',paddingBottom:parseFloat(css.paddingBottom)||0,
   badge:css.getPropertyValue('--chart-price-badge').trim()||(light?'#1E2430':'#D9B76F'),
   badgeInk:css.getPropertyValue('--chart-price-ink').trim()||(light?'#FFFFFF':'#090B0F')
  };
  return styleCache;
 }
 function draw(){if(state.auctionLevels||state.volumeHeat||state.eventAnchor){try{prepareProfiles()}catch(err){profilesReady=true;auctionStatus='Auction unavailable · '+err.message;bars.forEach((b,i)=>{b.auction=enriched[i].auction=null;b.deskEvent=enriched[i].deskEvent=null})}}if(host.dataset.chartTheme!==appearance.theme)host.dataset.chartTheme=appearance.theme;if(host.dataset.candlePalette!==appearance.candlePalette)host.dataset.candlePalette=appearance.candlePalette;const tokens=readStyleTokens();colors.bg=tokens.bg;colors.grid=tokens.grid;colors.text=tokens.text;colors.ink=tokens.ink;colors.up=tokens.up;colors.down=tokens.down;
 const goldColor=tokens.light?'#B77900':'#FFD04A';
 const {candleUp,candleDown,light:lightPlot,bg:plotBackground,grid:plotGrid,text:axisColor}=tokens;colors.badge=tokens.badge;colors.badgeInk=tokens.badgeInk;if(!touchNavigation)host.querySelectorAll('[data-color]').forEach(input=>{if(document.activeElement===input)return;const key=input.dataset.color,v=(appearance.candlePalette==='default'&&appearance.customColors[key]?appearance[key]:key==='up'?candleUp:candleDown).toLowerCase();if(input.value.toLowerCase()!==v)input.value=v});if(expanded&&canvas.style.height)canvas.style.height='';rect=canvas.getBoundingClientRect();w=Math.max(1,rect.width);if(needsDefaultSpan&&rect.width>0){span=defaultSpan();needsDefaultSpan=false;}const activeLower=lower.filter(key=>key!=='none'),lowerHeight=activeLower.length*(paneHeight+25);
 const extraHeight=(state.volume||state.rvol?volumeHeight+25:0)+lowerHeight+(state.macd?95:0);
 const primaryDeskChart=host.id==='pro-canvas'&&host.classList.contains('workbench-chart');
 if(primaryDeskChart&&!expanded&&(!lockedChartHeight||Math.abs(innerWidth-lockedWinW)>24)){
  const bottomBar=window.matchMedia('(max-width: 899px)').matches
   ?document.querySelector('.terminal-dock'):document.querySelector('.terminal-footer');
  const bottomInset=bottomBar?.offsetHeight||0;
  const availableHeight=innerHeight-Math.max(0,rect.top+window.scrollY)-bottomInset-40;
  lockedChartHeight=Math.max(w<500?320:375,Math.min(1000,Math.floor(availableHeight)));
  lockedWinW=innerWidth;
 }
 const chartHeight=primaryDeskChart
  ?(lockedChartHeight||(w<500?360:460))
  :(w<500?418:486);
 h=expanded?Math.max(280,Math.round(rect.height)||Math.max(320+extraHeight,innerHeight-110)):Math.max(300+extraHeight,chartHeight);
 const dpr=Math.min(devicePixelRatio||1,2);const pixelWidth=Math.round(w*dpr),pixelHeight=Math.round(h*dpr);if(canvas.width!==pixelWidth||canvas.height!==pixelHeight){canvas.width=pixelWidth;canvas.height=pixelHeight;const targetHeight=expanded?'':(h+'px');if(canvas.style.height!==targetHeight)canvas.style.height=targetHeight;}context.setTransform(dpr,0,0,dpr,0,0);context.clearRect(0,0,w,h);exportBackground=plotBackground;context.fillStyle=plotBackground;context.fillRect(0,0,w,h);const{data,start}=windowBars();if(data.length<2)return;
 const levelCutoff=Math.max(0,Math.min(bars.length-1,Math.round(end)));
 const chartZones=advanced?[...importantLevels.technical(levelCutoff),...importantLevels.options()]:[];
 const referenceLevels=[];
 const drawnSeries=[],drawingLabels=[],structureLabels=[],lineEndTags=[];
 const shortTag=id=>({ema20:'EMA20',ema50:'EMA50',ema200:'EMA200',sma50:'SMA50',sma200:'SMA200',hma55:'HMA55',kama:'KAMA',supertrendUp:'ST↑',supertrendDown:'ST↓',avwapLow:'AVWAP↑',avwapHigh:'AVWAP↓',customvwap:'AVWAP',sessionVWAP:'VWAP',bbUpper:'BB+',bbLower:'BB-',keltnerHigh:'KC+',keltnerLow:'KC-',regMid:'REG',regUpper:'REG+',regLower:'REG-',donHigh:'DON+',donLow:'DON-',chandelier:'CH+',chandelierShort:'CH-','Auction POC':'POC','Prior session POC':'pPOC','Value area high':'VAH','Value area low':'VAL'}[id]||'');
 const register=(id,color,read=()=>null,dash=[],label=seriesLabels[id]||studyLabels[id]||lowerLabels[id]||id)=>{
  drawnSeries.push({id,label,color,dash,read});
  return focusedSeries===null||focusedSeries===id||compareFocus===id?1:.22;
 };
 const sidebar=briefSlot&&!expanded&&(briefSlot.hasAttribute('data-desk-brief')||(w>=690&&briefSlot.closest('.pro-inspector')?.offsetParent!==null));
 const location=sidebar?briefSlot:host;
 if(briefLocation!==location){if(sidebar)briefSlot.append(brief);else if(expanded)host.querySelector('.chart-navigation').after(brief);else canvas.after(brief);briefLocation=location;}
 brief.hidden=!advanced||!appearance.brief;if(!touchNavigation&&!brief.hidden&&briefIndex!==Math.round(end)){const opened=brief.querySelector('details')?.open;const cursor=Math.round(end),forming=bars[cursor].partial;
 brief.innerHTML=briefHTML(bars,cursor-(forming?1:0),{pivot,formatDate})+
  (forming?'<p class="forming-candle-note">Current '+esc(frame)+' candle is forming. Structure uses closed periods.</p>':'');if(opened&&brief.querySelector('details'))brief.querySelector('details').open=true;briefIndex=Math.round(end)}const right=priceGutter(),labelGutter=right,left=plotLeft,width=Math.max(1,w-left-right);plotWidth=width;const futureCols=blueprint&&end>=bars.length-3?Math.min(20,Math.max(10,Math.round(data.length*.14))):(end>=bars.length-1?Math.max(4,Math.min(10,Math.round(data.length*.06))):0);extraSlots=w<620&& !blueprint?3:futureCols;const totalCols=data.length+extraSlots;
 const offset=Math.round(end)-end;const top=expanded?24:26,priceH=h-(expanded?64:66)-extraHeight;lastPlotTop=top;lastPlotPriceH=priceH;const volY=top+priceH+20,volH=volumeHeight,rsiY=top+priceH+20+((state.volume||state.rvol)?volumeHeight+25:0),rsiH=paneHeight,macdY=rsiY+lowerHeight,macdH=70;const tx=v=>state.log?Math.log(Math.max(v,1e-12)):v;const candleExts=data.flatMap(b=>[b.h,b.l,...(appearance.mode==='heikin'?[b.heikin.h,b.heikin.l]:[])]).filter(v=>typeof v==='number'&&Number.isFinite(v));const cMin=candleExts.length?Math.min(...candleExts):0,cMax=candleExts.length?Math.max(...candleExts):0,cSpan=Math.max(1e-6,cMax-cMin);const rawBp=(blueprint?.levels&&end>=bars.length-10)?[blueprint.levels.stopLoss,blueprint.levels.entryFloor,blueprint.levels.entryCap,blueprint.levels.target1,blueprint.levels.target2,...(blueprint.projectionCone?.points?.slice(-1).flatMap(p=>[p.p10,p.p90])||[])]:[];const bpExt=rawBp.filter(v=>typeof v==='number'&&Number.isFinite(v)&&v>=cMin-cSpan*1.4&&v<=cMax+cSpan*1.4);let ext=data.flatMap(b=>[b.h,b.l,...(appearance.mode==='heikin'?[b.heikin.h,b.heikin.l]:[]),...Object.keys(state).filter(k=>state[k]&&['ema20','ema50','ema200'].includes(k)).map(k=>b[k]),...(state.auctionLevels&&b.auction?[b.auction.vah,b.auction.val]:[]),...(state.bands?[b.bbUpper,b.bbLower]:[]),...(state.regression?[b.regUpper,b.regLower]:[]),...(state.donchian?[b.context?.high,b.context?.low]:[]), ...Object.keys(state).filter(k=>state[k]&&['sma50','sma200','supertrend','hma55','kama','chandelier'].includes(k)).map(k=>b[k]),...(state.keltner?[b.keltnerHigh,b.keltnerLow]:[]),...(state.chandelier?[b.chandelierShort]:[])]).concat(bpExt).filter(v=>typeof v==='number'&&Number.isFinite(v));if(state.benchmark){const first=data.find(b=>bmap.get(dkey(b.t))>0);if(first){const base=bmap.get(dkey(first.t));for(const b of data){const v=bmap.get(dkey(b.t));if(v>0)ext.push(v/base*first.c)}}}let lo=Infinity,hi=-Infinity;for(const point of ext){const scale=tx(point);lo=Math.min(lo,scale);hi=Math.max(hi,scale)}const pad=(hi-lo)*.06||1;lo-=pad;hi+=pad;if(yZoom!==1||yOffset!==0){const spanY=hi-lo,midY=(hi+lo)/2,halfY=spanY/2/Math.max(.35,Math.min(8,yZoom));lo=midY-halfY+yOffset*spanY;hi=midY+halfY+yOffset*spanY;}const x=i=>left+(i+.5+offset)*width/totalCols,y=v=>top+(hi-tx(v))/(hi-lo)*priceH;
 const battleList=advanced?(importantLevels?.battleLevels?.(levelCutoff)||[]):[];
 const latestBar=bars.at(-1),livePrice=referencePrice??latestBar.c,liveFrameMs=intraday?FRAME_MS[frame]:null;
 let liveCountdown='';
 if(liveFrameMs&&!asOf&&Number.isFinite(latestBar?.t)){
  const remMs=latestBar.t+liveFrameMs-Date.now();
  if(remMs>0&&remMs<=liveFrameMs){
   const sec=Math.floor(remMs/1000);
   liveCountdown=String(Math.floor(sec/60)).padStart(2,'0')+':'+String(sec%60).padStart(2,'0');
  }
 }
 const liveBadgeY=axisBadgeCenter(y(livePrice),top,priceH);
 const hoverBadgeY=hover!=null&&hoverY>=top&&hoverY<=top+priceH?axisBadgeCenter(hoverY,top,priceH):null;
 const yTicksToDraw=[];
 context.font=(w<500?'11px ':'12px ')+tokens.fontFamily;context.lineWidth=1;context.strokeStyle=plotGrid;context.beginPath();context.moveTo(w-right+.5,top);context.lineTo(w-right+.5,top+priceH);context.stroke();if(state.log){for(let i=0;i<7;i++){const yy=top+priceH*i/6,v=hi-(hi-lo)*i/6;context.strokeStyle=plotGrid;context.beginPath();context.moveTo(left,yy);context.lineTo(w-right,yy);context.stroke();yTicksToDraw.push([yy,num(Math.exp(v),1)]);}}else{const targetTicks=Math.max(5,Math.min(14,Math.floor(priceH/34))),tickStep=nicePriceStep(lo,hi,targetTicks),ticks=nicePriceTicks(lo,hi,targetTicks),tickDec=tickStep<1?2:1;for(const v of ticks){const yy=y(v);if(yy<top-1||yy>top+priceH+1)continue;context.strokeStyle=plotGrid;context.beginPath();context.moveTo(left,yy);context.lineTo(w-right,yy);context.stroke();yTicksToDraw.push([yy,v.toLocaleString('en-IN',{minimumFractionDigits:tickDec,maximumFractionDigits:tickDec})]);}}context.textAlign='left';hitTest=(px,py)=>{if(px<left||px>w-right||py<top||py>top+priceH)return null;const i=Math.max(0,Math.min(data.length-1,Math.floor((px-left)/width*totalCols-offset))),v=hi-(py-top)/priceH*(hi-lo);let snapPrice=null;
 if(tools?.active()==='trend'){
  const candle=appearance.mode==='heikin'?data[i].heikin:data[i];
  const prices=appearance.mode==='line'?[candle.c]:[candle.h,candle.l,candle.o,candle.c];
  let nearest=8;
  for(const price of prices){
   const distance=Math.abs(y(price)-py);
   if(distance<nearest){nearest=distance;snapPrice=price;}
  }
 }
 return {index:start+i,price:state.log?Math.exp(v):v,snapPrice};};const profileKey=state.profile?bars[start].t+':'+data.at(-1).t+':'+data.at(-1).v:null;if(profileCache?.key!==profileKey)profileCache={key:profileKey,value:profileKey?volumeProfile(data.filter(row=>!row.partial)):null};const profileSnapshot=profileCache.value;const barSpacing=width/totalCols;slotWidth=barSpacing;
 const cw=Math.min(14,Math.max(1/dpr,Math.floor(barSpacing*.74*dpr)/dpr));if(state.squeeze){context.save();context.globalAlpha=register('squeeze','#b49bf0',i=>data[i].squeeze===true?'On':data[i].squeeze===false?'Off':'');context.fillStyle='#b49bf01a';for(let i=0;i<data.length;i++)if(data[i].squeeze)context.fillRect(x(i)-barSpacing/2,top,barSpacing,priceH);context.restore();}if(state.volumeHeat){paintHeat(context,data,x,y,barSpacing,top,priceH);register('volumeHeat','#33c0ad',i=>data[i].auction?'NSE session · '+data[i].auction.resolution+' · '+data[i].auction.confidence+'':null,[],'Est. traded-volume heatmap')}
 if(battleList.length){
  context.save();context.beginPath();context.rect(left,top,width,priceH);context.clip();
  const visBattles=battleList.filter(lvl=>{const yy=y(lvl.price);return Number.isFinite(yy)&&yy>=top&&yy<=top+priceH;}).sort((a,b)=>Math.abs(a.price-latestBar.c)-Math.abs(b.price-latestBar.c));
  const pillYs=[];
  for(const lvl of visBattles){
   const yy=y(lvl.price);
   const tagColor=lvl.side==='support'?(lightPlot?'#C81E3A':'#E11D48'):(lightPlot?'#15803D':'#16A34A');
   context.strokeStyle=tagColor;context.globalAlpha=.78;context.lineWidth=1.1;context.setLineDash([4,4]);
   context.beginPath();context.moveTo(left,yy);context.lineTo(w-right,yy);context.stroke();
   if(w>=768&&pillYs.length<4&&pillYs.every(py=>Math.abs(py-yy)>=18)){
    pillYs.push(yy);
    drawingLabels.push({y:yy,text:lvl.price.toLocaleString('en-IN',{minimumFractionDigits:1,maximumFractionDigits:1}),color:tagColor,solid:true,priority:true});
   }
   referenceLevels.push({value:lvl.price,label:lvl.tag+' · '+(lvl.references?.join(' + ')||'Battle level'),color:tagColor,signature:'battle:'+lvl.tag+':'+lvl.price});
  }
  context.setLineDash([]);context.restore();
  // Subtle on-chart right-axis Call/Put OI wall heat-bars (zero text clutter)
  const oiWalls=importantLevels?.battleSummary?.()?.oiWalls||[];
  if(oiWalls.length){
   const maxWallOi=Math.max(1,...oiWalls.map(o=>o.oi||0));
   context.save();context.beginPath();context.rect(left,top,width,priceH);context.clip();
   for(const ow of oiWalls){
    const wy=y(ow.strike);
    if(!Number.isFinite(wy)||wy<top||wy>top+priceH||!(ow.oi>0))continue;
    const bw=Math.max(6,Math.min(54,(ow.oi/maxWallOi)*54));
    context.fillStyle=ow.side==='support'?(lightPlot?'#15803D':'#22C55E'):(lightPlot?'#DC2626':'#EF4444');
    context.globalAlpha=0.22;
    context.fillRect(w-right-bw,wy-4,bw,8);
   }
   context.restore();
  }
 }else if(advanced&&importantLevels.battleEnabled())for(const zone of chartZones){
  const signature=[zone.side,zone.low,zone.high,zone.kind||zone.references?.[0]].join(':');
  if(referenceLevels.some(item=>item.signature===signature))continue;
  const color=zone.side==='support'?colors.down:colors.up,upper=y(zone.high),lower=y(zone.low);
  if(lower<top||upper>top+priceH)continue;
  context.save();context.beginPath();context.rect(left,top,width,priceH);context.clip();
  const derivatives=Boolean(zone.kind?.includes('OI'));
  context.globalAlpha=derivatives ? .07 : .10;context.fillStyle=color;
  context.fillRect(left,upper,width,Math.max(1,lower-upper));
  context.globalAlpha=derivatives ? .78 : .60;context.strokeStyle=color;
  context.lineWidth=1;context.setLineDash(derivatives?[3,3]:[2,4]);
  context.beginPath();context.moveTo(left,y(zone.price));context.lineTo(w-right,y(zone.price));context.stroke();context.restore();
  referenceLevels.push({value:zone.price,label:zone.kind||zone.references?.join(' + ')||'Important range',color,signature});
 }
drawOverlays(context,{data,start,x,y,left,right:w-right,top,priceH,state,colors,referenceLevels,structureLabels,register,frame:intraday?'intraday':frame,profile:profileSnapshot,smartZoneMap:smartZones});if(blueprint&&end>=bars.length-3)drawBlueprintOverlay(context,blueprint,{data,start,times:timeIndex,x,y,left,right:w-right,width,futureCols,top,priceH,colors,tokens,drawingLabels});if(appearance.mode!=='line')for(let i=0;i<data.length;i++){
 const b=appearance.mode==='heikin'?data[i].heikin:data[i],up=b.c>=b.o;
 const breakout=data[i].goldBreakout;
 const candleColor=breakout?goldColor:up?candleUp:candleDown;
 const bodyW=Math.min(13,Math.max(2,Math.round(barSpacing>=7?barSpacing*.64:barSpacing*.72)));
 const halfW=Math.floor(bodyW/2),bw=halfW*2+1;
 const center=Math.round(x(i))+.5,bx=Math.round(center-.5)-halfW;
 const open=y(b.o),close=y(b.c),hy=Math.round(y(b.h)),ly=Math.round(y(b.l));
 if(appearance.mode==='ohlc'){
  context.strokeStyle=candleColor;context.lineWidth=1;
  context.beginPath();context.moveTo(center,hy);context.lineTo(center,ly);
  context.moveTo(center-halfW,Math.round(open)+.5);context.lineTo(center,Math.round(open)+.5);
  context.moveTo(center,Math.round(close)+.5);context.lineTo(center+halfW,Math.round(close)+.5);context.stroke();
 }else{
  const yTop=Math.round(Math.min(open,close)),yBot=Math.round(Math.max(open,close));
  const wantHollow=appearance.mode==='hollow'||(appearance.mode==='hollow-up'&&up);
  const bh=Math.max(wantHollow?3:2,yBot-yTop);
  const hollow=wantHollow&&bw>=2;
  context.strokeStyle=candleColor;context.lineWidth=1;
  context.beginPath();
  if(hollow){
   if(hy<yTop){context.moveTo(center,hy);context.lineTo(center,yTop);}
   if(ly>yTop+bh){context.moveTo(center,yTop+bh);context.lineTo(center,ly);}
  }else{
   context.moveTo(center,hy);context.lineTo(center,ly);
  }
  context.stroke();
  if(hollow){
   context.fillStyle=plotBackground;
   context.fillRect(bx+1,yTop+1,Math.max(1,bw-2),Math.max(1,bh-2));
   context.strokeStyle=candleColor;
   context.lineWidth=bw>=7?1.25:1;
   context.strokeRect(bx+.5,yTop+.5,bw-1,bh-1);
  }else{
   context.fillStyle=candleColor;
   context.fillRect(bx,yTop,bw,bh);
   if(bw>=4&&bh>=4){
    context.strokeStyle=tokens.light?'rgba(15,23,42,0.22)':'rgba(255,255,255,0.18)';
    context.lineWidth=0.75;
    context.strokeRect(bx+.5,yTop+.5,bw-1,bh-1);
   }
  }
 }
}
 context.lineWidth=1;
function line(key,color,mapper=y,id=key){
 const causalRegression=['regMid','regUpper','regLower'].includes(id);
 const read=index=>causalRegression&&data[index].partial?null:typeof key==='function'?key(data[index],index):data[index][key];
 const dash=seriesPattern[id]||[];
 context.save();
 if(mapper===y){context.beginPath();context.rect(left,top,width,priceH);context.clip();}
 context.globalAlpha=register(id,color,read,dash);
 context.strokeStyle=color;context.lineWidth=focusedSeries===id?2.6:1.25;context.setLineDash(dash);
 context.beginPath();let started=false;
 data.forEach((_,i)=>{
  if(id==='flowCVD'&&i&&data[i].flowChain!==data[i-1].flowChain)started=false;
  const v=read(i);
  if(!Number.isFinite(v)){started=false;return;}
  const yy=mapper(v);
  if(!started){context.moveTo(x(i),yy);started=true;}else context.lineTo(x(i),yy);
 });
 context.stroke();
 if(mapper===y){
  const tag=shortTag(id);
  if(tag){
   let lastI=-1,lastV=null;
   for(let i=data.length-1;i>=0;i--){const v=read(i);if(Number.isFinite(v)){lastI=i;lastV=v;break;}}
   if(lastI>=0){
    const ly=y(lastV);
    if(ly>=top+10&&ly<=top+priceH-10)lineEndTags.push({x:x(lastI),y:ly,text:tag,color});
   }
  }
 }
 context.restore();
}
if(state.eventAnchor){
 for(const [key,color,title] of [['high','#c89fe7','Event high'],['low','#58b9c0','Event low'],['vwap','#e9bb75','Event VWAP']]){
  line(b=>b.deskEvent?.[key],color,y,'eventAnchor'+key);
  const level=data.at(-1)?.deskEvent?.[key];
  if(Number.isFinite(level))referenceLevels.push({value:level,label:title,color});
 }
}
if(advanced){
 let cutoff=Math.round(end);
 if(frame==='daily'&&!bars[cutoff]?.candle&&beforeDailyClose(bars[cutoff]?.t))cutoff--;
 while(bars[cutoff]?.partial)cutoff--;
 const closed=bars[cutoff];
 if(levelBar!==closed){levelBar=closed;levelData=swingLevels(bars,cutoff);}
 const visible=levelData;
 const sides=['support','resistance'].map(side=>
  visible.filter(level=>level.side===side).sort((a,b)=>b.touches-a.touches||
   Math.abs(a.price-closed.c)-Math.abs(b.price-closed.c))
 );
 const ranked=sides.flat();
 const summary=sides.map((rows,i)=>{
  const level=rows[0],label=i===0?'Support':'Resistance';
  return '<span class="'+label.toLowerCase()+'">'+label+' <strong>'+(level?num(level.price,2):'Unavailable')+'</strong></span>';
 }).join('');
 if(levelStrip.dataset.summary!==summary){levelStrip.dataset.summary=summary;levelStrip.innerHTML=summary;}
 const counts={support:0,resistance:0};
 for(const level of ranked){
  const side=level.side==='support'?'Support':'Resistance',key='auto'+side;
  const rank=++counts[level.side],id=key+rank,color=level.side==='support'?colors.up:colors.down;
  const primary=rank===1,dash=primary?[]:[2,5];
  if(!state.swingLevels||(!primary&&!secondarySwingLevels))continue;
  const value=num(level.price)+' · '+level.touches+(level.touches===1?' touch':' touches');
  const emphasis=state.swingLevels?register(id,color,()=>value,dash,side+' '+rank):1;
  referenceLevels.push({value:level.price,label:primary?side:side+' '+rank,color});
  const yy=y(level.price);
  if(yy<top||yy>top+priceH)continue;
  context.save();
  context.strokeStyle=color;
  context.lineWidth=primary?1.35:1;
  context.globalAlpha=emphasis*(primary?.76:.42);
  context.setLineDash(dash);
  context.beginPath();
  context.moveTo(left,yy);
  context.lineTo(w-right,yy);
  context.stroke();
  context.restore();
 }
 if(state.swingLevels&&!ranked.length)register('swingLevels',colors.text,()=>levelData.length?'See Price levels & liquidity':'No confirmed swings in this window');
}
const levelMarkup=referenceLevels.map(({value,label,color})=>'<li><i style="background:'+esc(color)+'"></i><span>'+esc(label)+'</span><strong>'+num(value,2)+'</strong></li>').join('');
 if(!touchNavigation&&referenceList.dataset.markup!==levelMarkup){
  referenceList.dataset.markup=levelMarkup;
  referenceList.innerHTML=levelMarkup||'<li>Enable a level study or load more confirmed candles.</li>';
 }
 if(eventParam&&frame==='daily'){const stamp=Number(eventParam),eventBar=bars.find(b=>b.candle?.finalized&&b.candle.closeAt>=stamp);const k=eventBar?data.findIndex(b=>b.t===eventBar.t):-1;if(k>=0){context.save();context.fillStyle=colors.text;context.fillText('◆ Filing',Math.min(x(k),w-right-45),top+priceH-6);context.restore()}}
 if(auctionInfo&&(state.auctionLevels||state.volumeHeat||state.eventAnchor)){const p=data.at(-1)?.auction;
 auctionInfo.textContent=p?[auctionStatus,p.resolution,p.confidence,p.phase,'POC '+num(p.poc),'sensitivity span '+num(p.stability/p.step)+' bins '+(p.stability>2*p.step?'UNSTABLE':''),'HVN '+p.hvn.map(v=>num(v)).join(', '),'LVN '+p.lvn.map(v=>num(v)).join(', '),'Naked POCs '+p.naked.map(v=>v.date+' '+num(v.price)).join(', ')].join(' · '):auctionStatus+' · Requires continuous five-minute volume from 09:15 IST through the displayed close';}
 if(state.auctionLevels||state.volumeHeat){const p=data.at(-1)?.auction;context.save();context.fillStyle=colors.text;context.fillText(p?(p.resolution==='tick'?'Imported ticks':'Estimated '+p.resolution)+' · '+p.confidence+(p.stability>2*p.step?' · UNSTABLE':''):'Auction unavailable',left+4,top+12);context.restore()}
 host.dataset.flowStart=data[0]?.candle?.openAt??data[0]?.t;host.dataset.flowEnd=data.at(-1)?.candle?.closeAt??data.at(-1)?.t;
 if(executionOverlay?.d){
 const {d,view,display,minutes,up,down}=executionOverlay;
 const startTimes=data.map(b=>b.candle?.openAt??b.t);
 const pos=t=>{let l=0,r=startTimes.length;while(l<r){const m=(l+r)>>1;if(startTimes[m]<=t)l=m+1;else r=m}const i=l-1;return i>=0&&t<data[i].candle?.closeAt?i:-1};
 context.save();context.beginPath();context.rect(left,top,width,priceH);context.clip();context.font='10px monospace';context.textAlign='center';
 for(const b of d.bars){const i=pos(b.start);if(i<0||data[i].candle?.closeAt-data[i].candle?.openAt!==minutes*60000)continue;
 if(view==='Footprint'){const cell=width/data.length;
 for(const [k,r] of b.levelsSorted){const py=y((k+.5)*d.step);context.fillStyle=r.buy>=r.sell?up:down;
 if(cell>=52&&Math.abs(y(k*d.step)-y((k+1)*d.step))>=11)context.fillText(display==='Delta'?String(r.buy-r.sell):display==='Total'?String(r.buy+r.sell):r.sell+' × '+r.buy,x(i),py);
 else context.fillRect(x(i)-Math.min(cell*.28,7),py,Math.min(cell*.56,14),1)}}}
 if(view==='Order Flow Signals'){for(const signal of d.signals){const i=pos(signal.time);if(i<0)continue;context.fillStyle=colors.text;context.fillText(signal.type.includes('exhaustion')?'EXH':signal.type.includes('absorption')?'ABS':signal.type.startsWith('Stacked')?'≡':'✓',x(i),y(signal.low))}}
 context.restore();}
 if(executionOverlay?.p&&data.at(-1)?.candle?.closeAt>=executionOverlay.until){
 const p=executionOverlay.p;context.save();context.beginPath();context.rect(left,top,width,priceH);context.clip();
 p.volumes.forEach((v,i)=>{if(!v)return;const lo=p.lo+i*p.step,py=y(lo+p.step),length=v/p.max*Math.min(width*.15,80);context.fillStyle=lo>=p.val&&lo<p.vah?'#39b9ad88':'#8593a266';context.fillRect(w-right-length,py,length,Math.max(1,y(lo)-py))});
 for(const [v,color] of [[p.poc,'#e2bd76'],[p.vah,'#85baec'],[p.val,'#a996df']]){context.fillStyle=color;context.fillRect(w-right-Math.min(width*.15,80),y(v),Math.min(width*.15,80),1.5)}
 context.restore();}
 if(state.auctionLevels){line(b=>b.auction?.prior,'#a8aec9',y,'Prior session POC');line(b=>b.auction?.poc2,'#cf91da',y,'Secondary POC');line(b=>b.auction?.poc,'#e2bd76',y,'Auction POC');line(b=>b.auction?.vah,'#85baec',y,'Value area high');line(b=>b.auction?.val,'#a996df',y,'Value area low')}
 if(state.autoAvwap){line('avwapLow','#16a34a',y,'avwapLow');line('avwapHigh','#dc2626',y,'avwapHigh');}
 if(state.elderImpulse){
  const impAlpha=register('elderRegime','#16a34a',i=>data[i].elderRegime===1?'Bull Impulse':data[i].elderRegime===-1?'Bear Impulse':'Neutral',[],'Elder Impulse');
  context.save();context.globalAlpha=impAlpha*0.9;
  const barW=Math.max(2,cw*0.85);
  for(let i=0;i<data.length;i++){
   const r=data[i].elderRegime;
   if(r==null)continue;
   context.fillStyle=r===1?(lightPlot?'#16a34a':'#22c55e'):r===-1?(lightPlot?'#dc2626':'#ef4444'):(lightPlot?'#0284c7':'#38bdf8');
   context.fillRect(x(i)-barW/2,top+1,barW,4);
  }
  context.restore();
 }
 if(state.hma55)line('hma55','#a6a6ff');if(state.kama)line('kama','#d6b071');
 if(state.chandelier){line('chandelier',colors.up);line('chandelierShort',colors.down)}
 if(state.sma50)line('sma50','#68b4d9');if(state.sma200)line('sma200','#d4a1e6');if(state.keltner){line('keltnerHigh','#7596ae');line('keltnerLow','#7596ae')}if(state.supertrend){line(b=>b.superUp?b.supertrend:null,colors.up,y,'supertrendUp');line(b=>!b.superUp?b.supertrend:null,colors.down,y,'supertrendDown')}const divergenceAlpha=state.divergence?register('divergence',colors.up,i=>data[i].divergence?.type):1;if(state.divergence){context.save();context.globalAlpha=divergenceAlpha;}if(state.divergence)for(let i=0;i<data.length;i++){const d=data[i].divergence;if(d){context.fillStyle=d.type.startsWith('Bullish')?colors.up:colors.down;context.beginPath();context.arc(x(i),y(data[i].c),4,0,Math.PI*2);context.fill();context.font='10px '+tokens.fontFamily;context.fillText('D',x(i)+5,y(data[i].c)-5)}}if(state.divergence)context.restore();if(appearance.mode==='line')line('c',candleUp);if(state.customvwap)line((b,i)=>anchorValues[start+i],'#55cbd3',y,'customvwap');if(state.sessionvwap&&intraday)line('sessionVWAP','#dbb465');if(state.regression){line('regMid','#daaa62');line('regUpper','#a383b7');line('regLower','#a383b7')}if(state.donchian){line(b=>b.context?.high,'#678fac',y,'donHigh');line(b=>b.context?.low,'#678fac',y,'donLow')}for(const level of levels){context.setLineDash([5,3]);context.strokeStyle='#d6ac5c';context.beginPath();context.moveTo(left,y(level));context.lineTo(w-right,y(level));context.stroke();context.setLineDash([]);drawingLabels.push({y:y(level),text:'Level '+num(level),color:'#d6ac5c'})}for(const k of ['ema20','ema50','ema200'])if(state[k])line(k,colors[k]);if(state.bands){line('bbUpper',colors.bands);line('bbLower',colors.bands)}if(state.benchmark){const first=data.find(b=>bmap.get(dkey(b.t))>0);if(first){const base=bmap.get(dkey(first.t));line(b=>{const v=bmap.get(dkey(b.t));return v>0?v/base*first.c:null},colors.benchmark,y,'benchmark')}}
volumeKey.hidden=!state.rvol;
if(state.rvol)for(const entry of volumeKey.children){
 entry.style.setProperty('--volume-color',tokens[entry.dataset.volumeColor]);
}
if(state.volume||state.rvol){
 context.save();
 const direction=b=>b.c>b.o?'up':b.c<b.o?'down':'flat';
 const forming=b=>b.partial||b.partialVolume||b.awaitingConfirmation;
 const elevated=b=>state.rvol&&!forming(b)&&Number.isFinite(b.rvolStudy)&&b.rvolStudy>=appearance.rvol;
 const volumeColor=b=>{
  const side=direction(b);
  if(side==='flat')return tokens.neutral;
  if(!elevated(b))return tokens[side];
  return side==='up'?tokens.highVolumeUp:tokens.highVolumeDown;
 };
 const cursorIndex=hover==null?data.length-1:Math.max(0,Math.min(data.length-1,Math.floor((hover-left)/barSpacing)));
 const volumeAlpha=register('volume',tokens.neutral,i=>data[i].v);
 const rvolAlpha=state.rvol?register('rvol',volumeColor(data[cursorIndex]),i=>{
  const bar=data[i];
  if(forming(bar))return 'Forming · unconfirmed';
  if(!Number.isFinite(bar.rvolStudy))return 'Baseline unavailable';
  const reading=num(bar.rvolStudy,2)+'×';
  return reading+' · '+(elevated(bar)?'High RVOL':'Below threshold')+' · '+direction(bar)+' candle';
 }):1;
 const nonZeroVols=data.map(bar=>bar.v).filter(v=>Number.isFinite(v)&&v>0).sort((a,b)=>a-b);
 const maxVolume=nonZeroVols.length?nonZeroVols.at(-1):0;
 // Soft 95th-percentile outlier cap keeps one huge spike bar tallest without crushing every other volume bar to 1px
 const p95Vol=nonZeroVols.length>=12?nonZeroVols[Math.min(nonZeroVols.length-1,Math.floor(nonZeroVols.length*0.95))]:maxVolume;
 const volScale=maxVolume>0?Math.min(maxVolume,Math.max(p95Vol*2.2,maxVolume*0.18)):0;
 context.strokeStyle=plotGrid;
 context.beginPath();context.moveTo(left,volY+volH+.5);context.lineTo(w-right,volY+volH+.5);context.stroke();
 if(volScale>0)for(let i=0;i<data.length;i++){
  const bar=data[i];
  if(!(bar.v>0))continue;
  const highlight=elevated(bar),capped=bar.v>volScale;
  const height=Math.min(volH,Math.max(2/dpr,(bar.v/volScale)*volH)),barTop=volY+volH-height;
  context.globalAlpha=(highlight?rvolAlpha:volumeAlpha)*(forming(bar)?0.66:1);
  context.fillStyle=volumeColor(bar);
  context.fillRect(x(i)-cw/2,barTop,cw,height);
  if(highlight||capped){context.fillStyle=capped?(lightPlot?'#b45309':'#fbbf24'):(lightPlot?'#202936':'#e3e9f4');context.fillRect(x(i)-cw/2,barTop,cw,Math.min(2.5,height));}
 }
 context.globalAlpha=1;
 context.fillStyle=axisColor;context.font='12px '+tokens.fontFamily;
 context.fillText(maxVolume===0?'Volume unavailable in this view':state.rvol?
  ('Volume · High RVOL ≥ '+appearance.rvol+'×'):'Volume',left,volY-5,width);
 context.restore();
}
function drawLower(oscillator,rsiY){
const buyGreen=lightPlot?'#16a34a':'#22c55e';
const sellRed=lightPlot?'#dc2626':'#ef4444';
const coverBlue=lightPlot?'#0284c7':'#38bdf8';
const exitAmber=lightPlot?'#d97706':'#f59e0b';
const compactAxis=v=>{
 if(!Number.isFinite(v))return '';
 const abs=Math.abs(v);
 const sign=v<0?'−':'';
 if(abs>=1e7)return sign+(abs/1e7).toFixed(1)+'Cr';
 if(abs>=1e6)return sign+(abs/1e6).toFixed(1)+'M';
 if(abs>=1e3)return sign+(abs/1e3).toFixed(0)+'K';
 return num(v,abs>=10?1:2);
};
if(oscillator==='futuresOi'||oscillator==='futuresBasis'){
 if(!intraday&&!futuresMeta.loaded&&!futuresMeta.loading)ensureFutures();
 const isOi=oscillator==='futuresOi';
 const signedVal=b=>{
  if(!isOi)return b.futBasisPct;
  const raw=b.futOiChgPct;
  if(!Number.isFinite(raw))return null;
  const mag=Math.max(0.15,Math.abs(raw));
  if(b.futRegime==='Long buildup'||b.futRegime==='Short covering')return mag;
  if(b.futRegime==='Short buildup'||b.futRegime==='Long unwinding')return -mag;
  return (b.futPriceChgPct??0)>=0?mag:-mag;
 };
 const vals=data.map(signedVal).filter(Number.isFinite);
 const barW=Math.max(2,cw*.82);
 if(vals.length){
  const sortedAbs=[...vals].map(v=>Math.abs(v)).sort((a,b)=>a-b);
  const p85=sortedAbs[Math.floor(sortedAbs.length*0.85)]||2;
  const maxAbs=isOi?Math.min(Math.max(2.5,p85*2.2),Math.max(2.5,...sortedAbs)):Math.max(0.5,...sortedAbs);
  const min=-maxAbs*1.08,max=maxAbs*1.08,range=max-min;
  const ry=value=>range?rsiY+(max-Math.max(min,Math.min(max,value)))/range*rsiH:rsiY+rsiH/2;
  for(const value of [min,0,max]){
   const yy=ry(value);if(yy<rsiY-2||yy>rsiY+rsiH+2)continue;
   context.strokeStyle=value===0?colors.text:plotGrid;
   context.globalAlpha=value===0?0.45:1;
   context.beginPath();context.moveTo(left,yy);context.lineTo(w-right,yy);context.stroke();
   context.globalAlpha=1;
   context.fillStyle=colors.text;context.textAlign='left';
   context.fillText(isOi?(value===0?'0':(value>0?'↑ ':'↓ ')+num(Math.abs(value),1)+'%'):((value>=0?'+':'')+num(value,2)+'%'),w-right+6,yy+3);
  }
  const regimeColor=b=>{
   if(!isOi)return (b.futBasisPct??0)>=0?buyGreen:sellRed;
   if(b.futRegime==='Long buildup')return buyGreen;
   if(b.futRegime==='Short covering')return coverBlue;
   if(b.futRegime==='Short buildup')return sellRed;
   if(b.futRegime==='Long unwinding')return exitAmber;
   return colors.text;
  };
  const opacity=register(oscillator,isOi?buyGreen:coverBlue,i=>{
   const row=data[i];
   if(!row)return null;
   if(isOi)return Number.isFinite(row.futOiChgPct)?(row.futOiChgPct>=0?'+':'')+num(row.futOiChgPct,2)+'% OI · '+(row.futRegime||''):null;
   return Number.isFinite(row.futBasisPct)?(row.futBasisPct>=0?'+':'')+num(row.futBasisPct,2)+'% ('+(row.futBasisPts>=0?'+':'')+num(row.futBasisPts,1)+'pt)':null;
  },[],lowerLabels[oscillator]);
  const zeroY=ry(0);
  context.save();context.beginPath();context.rect(left,rsiY-2,width,rsiH+4);context.clip();
  context.globalAlpha=opacity*0.95;
  data.forEach((b,i)=>{
   const v=signedVal(b);
   if(!Number.isFinite(v))return;
   const vy=ry(v);
   const y0=Math.min(zeroY,vy),h0=Math.max(2,Math.abs(vy-zeroY));
   context.fillStyle=regimeColor(b);
   context.fillRect(x(i)-barW/2,y0,barW,h0);
  });
  context.restore();
 }
 const latestRow=[...data].reverse().find(b=>Number.isFinite(isOi?b.futOiChgPct:b.futBasisPct));
 const s=futuresMeta.summary;
 const conclusion=isOi&&latestRow?(' · ↑Green:Long / Blue:Cover | ↓Red:Short / Amber:Unwind · Now: '+latestRow.futRegime+(s&&Number.isFinite(s.netOi5dPct)?' (5D OI '+(s.netOi5dPct>=0?'+':'')+num(s.netOi5dPct,1)+'%)':''))
  :!isOi&&latestRow?(' · '+(latestRow.futBasisPct>=0?'Premium +':'Discount ')+num(latestRow.futBasisPct,2)+'% ('+(latestRow.futBasisPts>=0?'+':'')+num(latestRow.futBasisPts,1)+' pts)')
  :intraday?' · Switch to 1D for NSE F&O OI'
  :futuresMeta.loading?' · Loading NSE F&O OI...'
  :futuresMeta.note?' · '+futuresMeta.note:' · No F&O bars in visible window';
 context.fillStyle=colors.text;
 context.fillText((isOi?'Futures OI Buildup':oscillator==='futuresBasis'?'Futures Basis (%)':'Futures')+conclusion,left,rsiY-6);
}else if(paneStudies[oscillator]){
 const study=paneStudies[oscillator],values=data.flatMap(b=>study.keys.map(key=>b[key])).filter(Number.isFinite);
 let latestVal=null,latestDelta=null,extraStatus='';
 const useCompact=['cvd','barDelta','obvStrict','force13'].includes(oscillator);
 if(values.length){
  if(oscillator==='obvStrict'){
   const firstBase=data.find(b=>Number.isFinite(b.obvStrict))?.obvStrict??0;
   const obvRel=b=>Number.isFinite(b.obvStrict)?b.obvStrict-firstBase:null;
   const emaRel=b=>Number.isFinite(b.obvEma20)?b.obvEma20-firstBase:null;
   const relVals=data.flatMap(b=>[obvRel(b),emaRel(b)]).filter(Number.isFinite);
   const min=Math.min(0,...relVals),max=Math.max(0,...relVals),range=max-min||1;
   const ry=v=>rsiY+(max-v)/range*rsiH;
   for(const value of [min,0,max]){
    const yy=ry(value);if(yy<rsiY-2||yy>rsiY+rsiH+2)continue;
    context.strokeStyle=value===0?colors.text:plotGrid;context.globalAlpha=value===0?0.35:1;
    context.beginPath();context.moveTo(left,yy);context.lineTo(w-right,yy);context.stroke();
    context.globalAlpha=1;context.fillStyle=colors.text;context.textAlign='left';
    context.fillText(compactAxis(value),w-right+6,yy+3);
   }
   const validPts=data.map((b,i)=>({i,o:obvRel(b),e:emaRel(b),c:b.c})).filter(p=>p.o!=null);
   if(validPts.length>=2){
    const lastPt=validPts.at(-1),midPt=validPts[Math.floor(validPts.length/2)];
    latestVal=lastPt.o;latestDelta=lastPt.e!=null?lastPt.o-lastPt.e:null;
    const priceUp=lastPt.c>midPt.c,obvUp=lastPt.o>midPt.o;
    if(priceUp&&!obvUp)extraStatus=' · ⚠ Bearish Divergence';
    else if(!priceUp&&obvUp)extraStatus=' · ★ Bullish Divergence';
    else extraStatus=latestDelta>=0?' · Accumulation (>20EMA)':' · Distribution (<20EMA)';
    const op=register('obvStrict',latestDelta>=0?buyGreen:sellRed,i=>{const o=obvRel(data[i]);return o!=null?compactAxis(o):null;},[],'OBV Window Δ');
    register('obvEma20',exitAmber,i=>{const ev=emaRel(data[i]);return ev!=null?compactAxis(ev):null;},[4,3],'OBV 20-EMA');
    context.save();context.beginPath();context.rect(left,rsiY-2,width,rsiH+4);context.clip();
    for(let k=1;k<validPts.length;k++){
     const p0=validPts[k-1],p1=validPts[k];
     if(p0.e==null||p1.e==null)continue;
     context.fillStyle=(p1.o>=p1.e)?'rgba(22,163,74,0.16)':'rgba(220,38,38,0.16)';
     context.beginPath();
     context.moveTo(x(p0.i),ry(p0.o));context.lineTo(x(p1.i),ry(p1.o));
     context.lineTo(x(p1.i),ry(p1.e));context.lineTo(x(p0.i),ry(p0.e));
     context.closePath();context.fill();
    }
    context.globalAlpha=op;context.strokeStyle=latestDelta>=0?buyGreen:sellRed;context.lineWidth=1.8;
    context.beginPath();validPts.forEach((p,k)=>{if(k===0)context.moveTo(x(p.i),ry(p.o));else context.lineTo(x(p.i),ry(p.o));});context.stroke();
    context.strokeStyle=exitAmber;context.lineWidth=1.35;context.setLineDash([4,3]);
    context.beginPath();let s2=false;validPts.forEach(p=>{if(p.e==null)return;if(!s2){context.moveTo(x(p.i),ry(p.e));s2=true;}else context.lineTo(x(p.i),ry(p.e));});context.stroke();context.setLineDash([]);
    context.restore();
   }
  }else if(oscillator==='ttmSqueeze'){
   const maxAbs=Math.max(0.5,...values.map(v=>Math.abs(v)));
   const min=-maxAbs*1.1,max=maxAbs*1.1,range=max-min;
   const ry=v=>rsiY+(max-v)/range*rsiH;
   for(const value of [min,0,max]){
    const yy=ry(value);if(yy<rsiY-2||yy>rsiY+rsiH+2)continue;
    context.strokeStyle=value===0?colors.text:plotGrid;context.globalAlpha=value===0?0.4:1;
    context.beginPath();context.moveTo(left,yy);context.lineTo(w-right,yy);context.stroke();
    context.globalAlpha=1;context.fillStyle=colors.text;context.textAlign='left';
    context.fillText((value>=0?'+':'')+num(value,2)+'%',w-right+6,yy+3);
   }
   const zeroY=ry(0),barW=Math.max(2,cw*0.8);
   const op=register('ttmMom',buyGreen,i=>Number.isFinite(data[i].ttmMom)?num(data[i].ttmMom,2)+'%'+(data[i].ttmSqueezeOn?' [SQZ ON]':' [FREE]'):null,[],'TTM Momentum');
   context.save();context.beginPath();context.rect(left,rsiY-2,width,rsiH+4);context.clip();context.globalAlpha=op*0.95;
   data.forEach((b,i)=>{
    const v=b.ttmMom,prev=data[i-1]?.ttmMom;
    if(!Number.isFinite(v))return;
    latestVal=v;
    const rising=Number.isFinite(prev)?v>=prev:true;
    context.fillStyle=v>=0?(rising?buyGreen:'#0d9488'):(!rising?sellRed:exitAmber);
    context.fillRect(x(i)-barW/2,Math.min(zeroY,ry(v)),barW,Math.max(1.5,Math.abs(ry(v)-zeroY)));
    if(b.ttmSqueezeOn!=null){
     context.fillStyle=b.ttmSqueezeOn?sellRed:buyGreen;
     context.beginPath();context.arc(x(i),zeroY,2.1,0,Math.PI*2);context.fill();
    }
   });
   context.restore();
   const sqz=data.at(-1)?.ttmSqueezeOn;
   extraStatus=sqz===true?' · Red Dots: Coiling Squeeze':sqz===false?' · Green Dots: Squeeze Fired':'';
  }else if(oscillator==='trendQuality'){
   const slopes=data.map(b=>b.linRegSlope).filter(Number.isFinite);
   const maxS=Math.max(5,...slopes.map(v=>Math.abs(v)));
   const rySlope=v=>rsiY+(maxS-v)/(2*maxS)*rsiH;
   const ryR2=v=>rsiY+(100-Math.max(0,Math.min(100,v)))/100*rsiH;
   for(const [val,lbl] of [[100,'100% R²'],[60,'60% R²'],[0,'0%']]){
    const yy=ryR2(val);
    context.strokeStyle=val===60?coverBlue:plotGrid;if(val===60)context.setLineDash([3,3]);
    context.beginPath();context.moveTo(left,yy);context.lineTo(w-right,yy);context.stroke();context.setLineDash([]);
    context.fillStyle=colors.text;context.textAlign='left';context.fillText(lbl,w-right+6,yy+3);
   }
   const zeroY=rySlope(0),barW=Math.max(2,cw*0.7);
   register('linRegSlope',buyGreen,i=>Number.isFinite(data[i].linRegSlope)?num(data[i].linRegSlope,1)+'% Slope':null,[],'LinReg Slope %');
   context.save();context.beginPath();context.rect(left,rsiY-2,width,rsiH+4);context.clip();context.globalAlpha=0.45;
   data.forEach((b,i)=>{const s=b.linRegSlope;if(!Number.isFinite(s))return;context.fillStyle=s>=0?buyGreen:sellRed;context.fillRect(x(i)-barW/2,Math.min(zeroY,rySlope(s)),barW,Math.max(1.5,Math.abs(rySlope(s)-zeroY)));});
   context.restore();
   line('linRegR2',coverBlue,ryR2);
   const lr=data.at(-1)?.linRegR2,ls=data.at(-1)?.linRegSlope;
   if(Number.isFinite(lr))extraStatus=' · R² '+num(lr,0)+'%'+(lr>=60?(ls>=0?' (Clean Uptrend)':' (Clean Downtrend)'):' (Chop / Noisy)');
  }else if(oscillator==='direction14'){
   const ry=v=>rsiY+(100-Math.max(0,Math.min(100,v)))/100*rsiH;
   for(const value of [25,50]){
    const yy=ry(value);context.strokeStyle=value===25?exitAmber:plotGrid;if(value===25)context.setLineDash([3,3]);
    context.beginPath();context.moveTo(left,yy);context.lineTo(w-right,yy);context.stroke();context.setLineDash([]);
    context.fillStyle=colors.text;context.textAlign='left';context.fillText(String(value),w-right+6,yy+3);
   }
   line('diPlus14',buyGreen,ry);line('diMinus14',sellRed,ry);line('adx',exitAmber,ry);
   const bLast=data.at(-1);
   if(Number.isFinite(bLast?.adx))extraStatus=' · ADX '+num(bLast.adx,1)+' '+(bLast.adx>=25?(bLast.diPlus14>=bLast.diMinus14?'(Bull Trend)':'(Bear Trend)'):'(Range/Base)');
  }else{
   const min=study.bounds?.[0]??Math.min(...values,...study.reference),max=study.bounds?.[1]??Math.max(...values,...study.reference),range=max-min;
   const ry=value=>range?rsiY+(max-value)/range*rsiH:rsiY+rsiH/2;
   const refs=oscillator==='cvd'||oscillator==='barDelta'?[min,0,max]:study.reference;
   for(const value of refs){
    const yy=ry(value);if(yy<rsiY-2||yy>rsiY+rsiH+2)continue;
    context.strokeStyle=value===0&&(oscillator==='cvd'||oscillator==='barDelta')?colors.text:plotGrid;
    context.globalAlpha=value===0&&(oscillator==='cvd'||oscillator==='barDelta')?0.45:1;
    context.beginPath();context.moveTo(left,yy);context.lineTo(w-right,yy);context.stroke();
    context.globalAlpha=1;
    context.fillStyle=colors.text;context.textAlign='left';
    context.fillText(useCompact?compactAxis(value):String(value),w-right+6,yy+3);
   }
   if(oscillator==='barDelta'){
    const opacity=register('barDelta',buyGreen,i=>Number.isFinite(data[i].barDelta)?compactAxis(data[i].barDelta):null,[],'Volume Delta · Bar');
    context.save();context.globalAlpha=opacity*0.95;
    data.forEach((b,i)=>{const v=b.barDelta;if(!Number.isFinite(v))return;latestVal=v;context.fillStyle=v>=0?buyGreen:sellRed;context.fillRect(x(i)-cw/2,Math.min(ry(0),ry(v)),cw,Math.max(1.5,Math.abs(ry(v)-ry(0))))});context.restore();
   }else if(oscillator==='cvd'){
    const pts=data.map((b,i)=>({i,v:b.cvd,d:b.barDelta})).filter(p=>Number.isFinite(p.v));
    latestVal=pts.at(-1)?.v??null;
    latestDelta=pts.at(-1)?.d??null;
    const opacity=register('cvd',latestVal>=0?buyGreen:sellRed,i=>Number.isFinite(data[i].cvd)?compactAxis(data[i].cvd)+(Number.isFinite(data[i].barDelta)?' (1D '+(data[i].barDelta>=0?'+':'')+compactAxis(data[i].barDelta)+')':''):null,[],'CVD 20D Net Δ');
    if(pts.length){
     const zeroY=Math.max(rsiY,Math.min(rsiY+rsiH,ry(0)));
     const barW=Math.max(2,cw*0.84);
     context.save();context.beginPath();context.rect(left,rsiY-2,width,rsiH+4);context.clip();
     context.globalAlpha=opacity*0.95;
     pts.forEach(p=>{
      const vy=ry(p.v);
      context.fillStyle=p.v>=0?buyGreen:sellRed;
      context.fillRect(x(p.i)-barW/2,Math.min(zeroY,vy),barW,Math.max(1.5,Math.abs(vy-zeroY)));
     });
     context.restore();
    }
   }else study.keys.forEach((key,index)=>line(key,index?sellRed:study.color,ry));
  }
 }
 context.fillStyle=colors.text;
 const flowSuffix=(oscillator==='cvd'||oscillator==='barDelta')&&Number.isFinite(latestVal)?' · '+compactAxis(latestVal)+(oscillator==='cvd'?(latestVal>=0?' (Positive estimate)':' (Negative estimate)'):'')
  :(oscillator==='obvStrict'&&Number.isFinite(latestVal)?' · Window '+compactAxis(latestVal)+extraStatus:extraStatus);
 context.fillText(study.label+flowSuffix+(oscillator==='sweepDepth'?' · low reclaim (+) / high rejection (−)':'')+(values.length?'':(['cvd','barDelta'].includes(oscillator)?' · requires traded volume':' · unavailable in window')),left,rsiY-6);
}else if(oscillator!=='none'&&oscillator!=='relative'){const minimum=oscillator==='cmf'?-1:0,maximum=oscillator==='cmf'?1:100,ry=v=>rsiY+(maximum-v)/(maximum-minimum)*rsiH;for(const v of (oscillator==='cmf'?[-.2,0,.2]:oscillator==='rsi'?[30,50,70]:[20,50,80])){context.strokeStyle=v===50?colors.grid:'#d8cbb3';context.setLineDash([3,3]);context.beginPath();context.moveTo(left,ry(v));context.lineTo(w-right,ry(v));context.stroke();context.setLineDash([]);context.fillStyle=colors.text;context.textAlign='left';context.fillText(String(v),w-right+8,ry(v)+3)}line(oscillator==='stoch'?'stochRsiK':oscillator,oscillator==='mfi'?'#4fc3b4':'#a894df',ry);if(oscillator==='stoch')line('stochRsiD','#d8ab68',ry);context.fillStyle=colors.text;context.fillText(({rsi:'RSI 14',stoch:'STOCH RSI 14 / 14 / 3 / 3',mfi:'MONEY FLOW INDEX 14',cmf:'CHAIKIN MONEY FLOW 20'}[oscillator]),left,rsiY-6);}
if(oscillator==='relative'){const aligned=data.map(b=>({b,benchmark:bmap.get(dkey(b.t))})).filter(v=>v.benchmark>0),base=aligned.length?aligned[0].b.c/aligned[0].benchmark:null,values=aligned.map(v=>v.b.c/v.benchmark/base*100),min=Math.min(...values),max=Math.max(...values);if(base)line(b=>{const v=bmap.get(dkey(b.t));return v>0?b.c/v/base*100:null},'#8fa8ef',v=>rsiY+(max-v)/(max-min||1)*rsiH,'relative');context.fillStyle=colors.text;context.fillText(base?'RS / '+benchmarkName+' · price ratio rebased 100':benchmarkName+' comparison unavailable',left,rsiY-6);}
}
activeLower.forEach((key,index)=>drawLower(key,rsiY+index*(paneHeight+25)));
if(state.macd){const histogramAlpha=register('macdHist',colors.up,i=>data[i].macdHist);const mv=Math.max(.001,...data.flatMap(b=>[Math.abs(b.macd||0),Math.abs(b.macdSignal||0),Math.abs(b.macdHist||0)])),my=v=>macdY+macdH/2-v/mv*(macdH/2-5);context.strokeStyle=plotGrid;context.beginPath();context.moveTo(left,my(0));context.lineTo(w-right,my(0));context.stroke();context.save();context.globalAlpha=histogramAlpha;for(let i=0;i<data.length;i++){const v=data[i].macdHist;if(v==null)continue;context.fillStyle=v>=0?(lightPlot?'#15803D88':'#22C55E88'):(lightPlot?'#C81E3A88':'#E8687D88');context.fillRect(x(i)-cw/2,Math.min(my(v),my(0)),cw,Math.max(1,Math.abs(my(v)-my(0))))}context.restore();line('macd',colors.ema50,my);line('macdSignal',colors.ema20,my);context.fillStyle=colors.text;context.fillText('MACD 12 / 26 / 9',left,macdY-7);}
if(tools){
 const point=hover==null||!tools.active()?null:drawingPoint(hover,hoverY,freeDraw);
 const startPoint=drag?.drawing&&drag.moved?drag.point:null;
 drawAnnotations(context,tools.items(),{times:timeIndex,x,y,start,left,right:w-right,top,height:priceH,ink:colors.ink,preview:tools.preview(point,startPoint),labels:drawingLabels});
 }
 if(ruler.length===2&&ruler.every(point=>point.index>=start&&point.index<start+data.length)){
 const [a,b]=ruler,ax=x(a.index-start),bx=x(b.index-start),ay=y(a.price),by=y(b.price);
 context.save();context.beginPath();context.rect(left,top,width,priceH);context.clip();
 context.strokeStyle=colors.ema50;context.setLineDash([5,3]);context.beginPath();context.moveTo(ax,ay);context.lineTo(bx,by);context.stroke();context.setLineDash([]);
 context.fillStyle=colors.ema50;for(const [px,py] of [[ax,ay],[bx,by]]){context.beginPath();context.arc(px,py,4,0,2*Math.PI);context.fill()}context.restore();
}
context.fillStyle=colors.text;
 context.font='12px '+tokens.fontFamily;
 context.fillStyle=axisColor;const firstDate=formatDate(data[0].t),lastDate=formatDate(data.at(-1).t);
 if(context.measureText(firstDate).width+context.measureText(lastDate).width+24<=w)context.fillText(firstDate,8,h-5);
 context.fillStyle=axisColor;context.textAlign='right';context.fillText(lastDate,w-8,h-5);context.textAlign='left';const index=hover==null?data.length-1:Math.max(0,Math.min(data.length-1,Math.round((hover-left)/width*totalCols-.5-offset))),b=data[index];const cursorKey=[b.candle?.closeAt,host.dataset.flowStart,host.dataset.flowEnd].join('/');if(!touchNavigation&&cursorKey!==host.dataset.flowCursor){host.dataset.flowCursor=cursorKey;host.dataset.flowCut=b.candle?.closeAt??'';document.querySelectorAll('[data-tape]').forEach(node=>node.dispatchEvent(new Event('equora-cursor')))}if(!touchNavigation)onInspect?.(b);const mark=b.goldBreakout;
 const check=b.goldCheck,history=check?.history;
 const goldText=b.goldFailure?'Failed gold breakout · below '+num(b.goldFailure,2)+' · ':
  check?((mark?'Gold breakout':'Filtered · '+check.reasons.join(', '))+' · high '+num(check.resistance,2)+' · '+num(check.rvol,2)+'× '+(intraday?'slot ':'')+'volume · close '+num(check.closePct,0)+'% · flow '+num(check.cashflow,2)+(check.reclaim?' · low reclaimed':'')+(check.reject?' · high rejected':'')+(history.n?' · prior wins '+history.wins+'/'+history.n:'')+' · '):'';
 if(!touchNavigation){
  const hits=data.reduce((n,row)=>n+Number(!!row.goldBreakout),0);
  const keyText='◆ '+(appearance.mode==='line'?'Breakout study':'Gold candles · Breakout study')+' · '+hits+' visible'+(b.goldFailure?' · Failed below '+num(b.goldFailure,2):'');
  if(goldTitle.textContent!==keyText)goldTitle.textContent=keyText;
  goldTitle.style.color=b.goldFailure?candleDown:goldColor;
  host.dataset.goldCount=String(hits);
 }
 const scrolledTag=hover==null&&Math.round(end)<bars.length-1?'Scrolled · ':'';
 let nextCaption=scrolledTag+goldText+(b.awaitingConfirmation?'Awaiting provider confirmation · ':b.partialRange?'Forming · range since connection · ':b.partial?'Forming candle · ':'')+(appearance.mode==='heikin'?'Heikin-Ashi view · Raw OHLCV · ':'')+formatDate(b.t)+' · O '+num(b.o)+'  H '+num(b.h)+'  L '+num(b.l)+'  C '+num(b.c)+(b.partialVolume?' · Observed vol ':' · Vol ')+num(b.v,0)+(state.rvol?' · RVOL '+num(b.rvolStudy,2)+'×':'')+(state.profile?(profileSnapshot?' · Estimated OHLCV profile':' · Volume profile unavailable: incomplete volume'):'');if(hover!=null){
  const cx=x(index);
  context.strokeStyle=axisColor;context.setLineDash([3,3]);context.beginPath();context.moveTo(cx,top);context.lineTo(cx,h-22);if(hoverY>=top&&hoverY<=top+priceH){context.moveTo(left,hoverY);context.lineTo(w-right,hoverY)}context.stroke();context.setLineDash([]);
  const hoverDate=formatDate(b.t);
  context.save();
  context.font='600 11px '+tokens.fontFamily;
  const badgeW=Math.ceil(context.measureText(hoverDate).width)+12,badgeH=17;
  const badgeX=Math.max(left+2,Math.min(w-right-badgeW-2,Math.round(cx-badgeW/2))),badgeY=h-badgeH-2;
  context.fillStyle=lightPlot?'#0f172a':'#e2e8f0';
  context.beginPath();
  if(context.roundRect)context.roundRect(badgeX,badgeY,badgeW,badgeH,4);
  else context.rect(badgeX,badgeY,badgeW,badgeH);
  context.fill();
  context.fillStyle=lightPlot?'#ffffff':'#0b1020';
  context.textAlign='center';context.textBaseline='middle';
  context.fillText(hoverDate,badgeX+badgeW/2,badgeY+badgeH/2+0.5);
  context.restore();
 }
 // Floating top-left OHLCV pill HUD inside chart (tracks occupied box so structure labels never overlap)
 const hudY=state.elderImpulse?top+8:top+4;
 let hudBox={x:left+6,y:hudY,width:220,height:24};
 {
  const hudUp=b.c>=b.o,hudChg=b.o>0?((b.c-b.o)/b.o)*100:0;
  const hudDate=(mark?'◆ ':'')+formatDate(b.t);
  const hudLead=symbol+' · '+hudDate+'  O '+num(b.o,1)+'  H '+num(b.h,1)+'  L '+num(b.l,1)+'  C ';
  const hudTail=num(b.c,1)+' ('+(hudChg>=0?'+':'')+num(hudChg,2)+'%)';
  context.save();
  context.font='600 '+(w<500?'10.5px ':'11.5px ')+tokens.fontFamily;
  const leadW=context.measureText(hudLead).width,tailW=context.measureText(hudTail).width;
  if(leadW+tailW+18<=width-12){
   const boxW=leadW+tailW+16;
   hudBox={x:left+6,y:hudY,width:boxW,height:22};
   context.fillStyle=lightPlot?'rgba(255,255,255,0.88)':'rgba(13,18,27,0.84)';
   context.fillRect(left+6,hudY,boxW,20);
   context.fillStyle=axisColor;
   context.fillText(hudLead,left+12,hudY+13);
   context.fillStyle=mark?goldColor:hudUp?candleUp:candleDown;
   context.fillText(hudTail,left+12+leadW,hudY+13);
  }else{
   const symText=symbol+' · '+hudDate+'  ',closeText=num(b.c,1)+' ('+(hudChg>=0?'+':'')+num(hudChg,2)+'%)';
   const ohlText='O '+num(b.o,1)+'  H '+num(b.h,1)+'  L '+num(b.l,1);
   const symW=context.measureText(symText).width;
   const row1W=symW+context.measureText(closeText).width;
   const row2W=context.measureText(ohlText).width;
   const boxW=Math.min(width-12,Math.max(row1W,row2W)+14);
   hudBox={x:left+6,y:hudY,width:boxW,height:35};
   context.fillStyle=lightPlot?'rgba(255,255,255,0.9)':'rgba(13,18,27,0.86)';
   context.fillRect(left+6,hudY,boxW,33);
   context.fillStyle=axisColor;
   context.fillText(symText,left+12,hudY+12);
   context.fillStyle=mark?goldColor:hudUp?candleUp:candleDown;
   context.fillText(closeText,left+12+symW,hudY+12,Math.max(24,boxW-symW-14));
   context.font='500 10px '+tokens.fontFamily;
   context.fillStyle=axisColor;
   context.fillText(ohlText,left+12,hudY+26,boxW-14);
  }
  context.restore();
 }
 // Borderless halo end-of-line labels directly on overlay curves (matching Market Structure style)
 if(lineEndTags.length){
  context.save();
  context.beginPath();context.rect(left,top,width,priceH);context.clip();
  context.font='700 10px '+tokens.fontFamily;
  context.textBaseline='middle';
  context.lineWidth=3;context.lineJoin='round';context.strokeStyle=colors.bg;
  const placedTags=[];
  for(const tag of lineEndTags){
   if(placedTags.some(py=>Math.abs(py-tag.y)<13))continue;
   const tw=Math.ceil(context.measureText(tag.text).width)+6;
   const txPos=Math.min(w-right-tw-2,Math.max(left+4,tag.x+5));
   placedTags.push(tag.y);
   context.strokeText(tag.text,txPos,tag.y);
   context.fillStyle=tag.color;
   context.fillText(tag.text,txPos,tag.y);
  }
  context.restore();
 }
 legend.hidden=true;
 if(studyReadings.open){
  const confirmed=data.findLastIndex(row=>!row.partial),reading=studyReadings.querySelector('ul');
  const rendered=confirmed<0?'':drawnSeries.map(item=>{
   const raw=item.read(confirmed);
   const value=Number.isFinite(raw)?num(raw):typeof raw==='string'&&raw?raw:'No numerical reading for this candle';
   return '<li><i style="background:'+esc(item.color)+'"></i><span>'+esc(item.label)+'</span><strong>'+esc(value)+'</strong></li>';
  }).join('');
  const markup=rendered||'<li>Enable a study and load a completed candle.</li>';
  if(reading.dataset.markup!==markup){reading.dataset.markup=markup;reading.innerHTML=markup;}
 }
 const boxes=drawPriceLabels(context,drawingLabels,{
  left,right:w-right,top,height:priceH,bg:colors.bg,ink:colors.text,gutter:labelGutter,
  reserveY:liveCountdown?[liveBadgeY-9,liveBadgeY+9]:liveBadgeY
 });
 drawAxisBadge(context,{left,top,height:priceH,y,color:colors.badge,ink:colors.badgeInk,value:livePrice,right:w-right,width:right-4,line:true,subtext:liveCountdown});
 const liveBand=liveCountdown?18:11;
 const blockedTickY=yy=>{
  if(Math.abs(yy-liveBadgeY)<=liveBand+2)return true;
  if(hoverBadgeY!=null&&Math.abs(yy-hoverBadgeY)<=13)return true;
  return boxes.some(b=>b.x>=w-right-2&&yy+6>=b.y&&yy-6<=b.y+b.height);
 };
 context.save();
 context.font=(w<500?'11px ':'12px ')+tokens.fontFamily;
 context.fillStyle=axisColor;context.textAlign='left';
 for(const [yy,lbl] of yTicksToDraw){
  if(!blockedTickY(yy))context.fillText(lbl,w-right+8,yy+3.5);
 }
 context.restore();
 if(firstPaint){firstPaint=false;reportTiming({symbol,frame,bars:bars.length,compute:computedAt-mountStart,paint:performance.now()-computedAt,at:Date.now()});}
 drawStructureLabels(context,showAllAnnotations?structureLabels:structureLabels.filter((label,index)=>data.length<160||label.priority>=3||index%2===0),[...boxes,hudBox],colors.bg);
slider.value=end;
 const cursor=hover==null?null:hitTest?.(hover,hoverY);
 if(cursor){
  const value=tools?.active()&&!freeDraw?(cursor.snapPrice??cursor.price):cursor.price;
  drawAxisBadge(context,{left,top,height:priceH,y,color:colors.bg,ink:colors.text,value,right:w-right,width:right-4});
 }
 if(host.dataset.linkOutside)nextCaption='Linked date outside visible window';
 if(state.liquidity){
  const sw=sweep(b,intraday?'intraday':frame);
  if(sw)nextCaption+=' · '+sw.title+' '+sw.labels+(sw.level?' @ '+num(sw.level,2):'');
 }
 if(caption.textContent!==nextCaption)caption.textContent=nextCaption;
 coach?.draw(context,y,left,w-right,top,priceH,data,x);
 host.dataset.lastPrice=String(livePrice);}
const fingers=new Map();
let pinch=null,touchNavigation=false,extraSlots=0;
canvas.style.touchAction='none';
function touchPair(){
 const [a,b]=fingers.values();
 return {gap:Math.max(15,Math.hypot(a.x-b.x,a.y-b.y)),mid:(a.x+b.x)/2};
}
function releaseTouch(event){
 if(!fingers.delete(event.pointerId))return;
 if(pinch){
  pinch=null;
  const next=fingers.entries().next().value;
  if(next){const [id,p]=next;drag={id,x:p.x,y:p.y,end,pan:true,moved:true}}
  else drag=null;
 }
 if(!fingers.size){touchNavigation=false;hover=null;}
 queueDraw();
}
let interactionFrame=0,wheelDelta=0,wheelAnchor=.5,freeDraw=false;
const speed=()=>({calm:.55,balanced:.8,responsive:1.15}[appearance.sensitivity]||.55);
function queueDraw(){
 if(interactionFrame)return;
 interactionFrame=requestAnimationFrame(()=>{
  interactionFrame=0;
  if(disposed)return;
  if(wheelDelta){
   const smooth=!matchMedia('(prefers-reduced-motion: reduce)').matches&&Math.abs(wheelDelta)>3
   const remaining=smooth?wheelDelta*.48:0
   const next=zoomWindow(span,end,bars.length,wheelDelta-remaining,wheelAnchor,speed());
   span=next.span;end=next.end;
   wheelDelta=remaining;if(remaining)queueDraw();
  }
  draw();
 });
}
function drawingPoint(px,py,free){
 const point=hitTest?.(px,py);
 if(!point||bars[point.index]?.live)return null;
 const price=free?point.price:(point.snapPrice??point.price);
 return price>0?{time:bars[point.index].t,price}:null;
}
function moveCrosshair(event){
 const rect=canvas.getBoundingClientRect();
 hover=event.clientX-rect.left;hoverY=event.clientY-rect.top;freeDraw=event.shiftKey;
}
canvas.addEventListener('pointermove',event=>{
 if(event.pointerType==='touch'){
  if(!fingers.has(event.pointerId))return;
  fingers.set(event.pointerId,{x:event.clientX,y:event.clientY});
  if(pinch){
   const pair=touchPair(),width=Math.max(1,plotWidth);
   span=Math.min(bars.length,Math.max(12,pinch.span*pinch.gap/pair.gap));
   const fixed=pinch.end-pinch.span+pinch.pivot*(pinch.span+extraSlots);
   end=Math.max(span-1,Math.min(bars.length-1,fixed+span-(pair.mid-pinch.left)/width*(span+extraSlots)));
   hover=null;queueDraw();return;
  }
  if(drag?.pan&&drag.id===event.pointerId){
   const dx=drag.x-event.clientX;
   if(!drag.moved&&Math.hypot(dx,event.clientY-drag.y)<4)return;
   touchNavigation=true;drag.moved=true;hover=null;
   const next=Math.max(span-1,Math.min(bars.length-1,drag.end+dx*(span+extraSlots)/Math.max(1,plotWidth)));
   if(next!==end){end=next;queueDraw()}
   return;
  }
 }
 moveCrosshair(event);
 if(drag?.risk&&drag.id===event.pointerId){coach.move(drag.risk,hitTest?.(hover,hoverY)?.price);queueDraw();return}
 const inAxis=hover>=w-priceGutter()&&hoverY>=lastPlotTop&&hoverY<=lastPlotTop+lastPlotPriceH;
 canvas.style.cursor=inAxis?'ns-resize':'';
 if(drag?.id===event.pointerId){
  drag.moved ||= Math.hypot(event.clientX-drag.x,event.clientY-drag.y)>=6;
  if(drag.yAxis&&drag.moved){
   yZoom=Math.max(.35,Math.min(8,drag.startYZoom*Math.exp((drag.y-event.clientY)*.008)));
  }else if(drag.pan&&drag.moved){
   end=panEnd(drag.end,drag.x-event.clientX,plotWidth,span,bars.length,speed());
  }
 }
 queueDraw();
});
canvas.addEventListener('pointerleave',()=>{canvas.style.cursor='';if(!drag){hover=null;queueDraw();}});
canvas.addEventListener('pointerdown',event=>{
 if(event.pointerType==='touch'){
  if(fingers.size>=2||drag?.drawing||drag?.risk)return;
  fingers.set(event.pointerId,{x:event.clientX,y:event.clientY});
  if(fingers.size===2){
   canvas.setPointerCapture(event.pointerId);
   const pair=touchPair(),left=canvas.getBoundingClientRect().left+plotLeft;
   pinch={...pair,span,end,left,pivot:(pair.mid-left)/Math.max(1,plotWidth)};
   touchNavigation=true;drag=null;hover=null;wheelDelta=0;queueDraw();return;
  }
 }
 if(event.button!==0||drag)return;
 moveCrosshair(event);
 const risk=coach?.pick(hover,hoverY);
 if(risk&&!tools?.active()){drag={risk,id:event.pointerId};canvas.setPointerCapture(event.pointerId);return}
 const inAxis=hover>=w-priceGutter()&&hoverY>=lastPlotTop&&hoverY<=lastPlotTop+lastPlotPriceH;
 if(inAxis){
  drag={id:event.pointerId,x:event.clientX,y:event.clientY,yAxis:true,startYZoom:yZoom,moved:false};
  canvas.setPointerCapture(event.pointerId);
  return;
 }
 const drawing=tools?.active();
 drag={id:event.pointerId,x:event.clientX,y:event.clientY,end,moved:false,drawing,
  point:drawing?drawingPoint(hover,hoverY,freeDraw):null,pan:!drawing&&!anchoring&&!measuring&&!inspection};
 canvas.setPointerCapture(event.pointerId);
 queueDraw();
});
canvas.addEventListener('lostpointercapture',event=>{
 if(fingers.has(event.pointerId)){releaseTouch(event);if(drag?.id===event.pointerId)drag=null}
});
canvas.addEventListener('pointerup',event=>{
 releaseTouch(event);
 if(drag?.id!==event.pointerId)return;
 const gesture=drag;
 drag=null;
 if(gesture.yAxis||gesture.risk)return;
 moveCrosshair(event);
 const moved=gesture.moved||Math.hypot(event.clientX-gesture.x,event.clientY-gesture.y)>=6;
 if(gesture.drawing){
  if(gesture.point&&tools.active()===gesture.drawing){
   const point=drawingPoint(hover,hoverY,freeDraw);
   tools.pick(point,moved?gesture.point:null);
  }
  queueDraw();
  return;
 }
 if(moved)return;
 const point=hitTest?.(hover,hoverY);
 if(!point)return;
 if(anchoring&&!bars[point.index].live){stopAnchoring();setAnchor(point.index);}
 else if(measuring){
  const output=host.querySelector('.chart-ruler-output');
  ruler=ruler.length===2?[point]:[...ruler,point];
  if(ruler.length===1)output.textContent='Start: '+num(point.price)+' · choose the end point.';
  else{const [a,b]=ruler,change=b.price-a.price;output.textContent='Move '+num(change)+' · '+(a.price>0?num(change/a.price*100)+'%':'% unavailable')+' · '+Math.abs(b.index-a.index)+' bars';}
  queueDraw();
 }else if(point&&inspection)showInsight(point.index,point.price);
});
canvas.addEventListener('pointercancel',event=>{
 releaseTouch(event);
 if(drag?.id!==event.pointerId)return;
 drag=null;hover=null;queueDraw();
});
canvas.addEventListener('dblclick',ev=>{
 const r=canvas.getBoundingClientRect();
 const px=ev.clientX-r.left;
 if(px>=w-priceGutter()){yZoom=1;yOffset=0;draw();}
 else resetView();
});
canvas.addEventListener('wheel',ev=>{ev.preventDefault();const r=canvas.getBoundingClientRect();const px=ev.clientX-r.left;if(px>=w-priceGutter()){yZoom=Math.max(.35,Math.min(8,yZoom*Math.exp(-wheelPixels(ev.deltaY,ev.deltaMode,r.height)*.0018)));queueDraw();return;}if(Math.abs(ev.deltaX)>Math.abs(ev.deltaY)&&Math.abs(ev.deltaX)>1){end=panEnd(end,-wheelPixels(ev.deltaX,ev.deltaMode,r.width),plotWidth,span,bars.length,speed());queueDraw();return;}wheelAnchor=Math.max(0,Math.min(1,(px-plotLeft)/plotWidth));wheelDelta+=wheelPixels(ev.deltaY,ev.deltaMode,r.height);queueDraw()},{passive:false});slider.oninput=()=>{end=Number(slider.value);hover=null;draw()};host.querySelectorAll('[data-overlay]').forEach(el=>el.onchange=()=>{state[el.dataset.overlay]=el.checked;profilesReady=false;persist();draw()});host.querySelector('#chart-older').onclick=()=>{end-=Math.round(span/2);draw()};host.querySelector('#chart-newer').onclick=()=>{end+=Math.round(span/2);draw()};host.querySelector('#chart-image').onclick=()=>{const a=document.createElement('a'),image=document.createElement('canvas');image.width=canvas.width;image.height=canvas.height;const output=image.getContext('2d');output.fillStyle=exportBackground||colors.bg;output.fillRect(0,0,image.width,image.height);output.drawImage(canvas,0,0);a.href=image.toDataURL('image/png');a.download=symbol+'-research-chart.png';a.click()};if(advanced){const form=host.querySelector('.pro-hline-form');host.querySelector('[data-toggle-levels]').onclick=()=>{form.hidden=!form.hidden};form.onsubmit=ev=>{ev.preventDefault();const value=Number(form.querySelector('input').value);if(value>0&&Number.isFinite(value)){levels=[...levels,value].slice(-12);localStorage.setItem('aether:levels:'+symbol,JSON.stringify(levels));draw()}};form.querySelector('[data-clear-levels]').onclick=()=>{levels=[];localStorage.removeItem('aether:levels:'+symbol);draw()}}function showInsight(index,price){if(bars[index]?.partial)index--;const d=explainLevel(bars,index,price,{anchorValues,frame:intraday?'intraday':frame});if(!d)return;const box=host.querySelector('.chart-level-insight');box.hidden=false;box.innerHTML='<div class="insight-heading"><div><small>PRICE-LEVEL EVIDENCE</small><h3>'+esc(symbol)+' · '+num(price)+'</h3></div><span>'+esc(formatDate(d.asOf))+'</span></div><p>'+esc(d.summary)+'</p><div class="insight-levels">'+d.nearest.map(l=>'<article><div><strong>'+esc(l.name)+'</strong><b>'+num(l.value)+'</b></div><span>'+num(l.distancePct)+'% from selection · '+l.touches+' range touches</span><p>'+esc(l.why)+'</p></article>').join('')+'</div><p class="small muted">RVOL20: '+num(d.participation)+'×. '+esc(d.method)+'</p>';}
 function resetView(){span=defaultSpan();end=bars.length-1;yZoom=1;yOffset=0;hover=null;draw()}
 const zoomControl=host.querySelector('[data-zoom-window]');
 zoomControl.onchange=()=>{if(!zoomControl.value)return;span=zoomControl.value==='fit'?bars.length:Number(zoomControl.value);end=bars.length-1;yZoom=1;yOffset=0;hover=null;draw()};
 host.querySelector('#chart-reset').onclick=()=>{zoomControl.value='';resetView()};
 host.querySelector('[data-autofit]')?.addEventListener('click',()=>{zoomControl.value='';resetView()});
host.querySelector('[data-toggle-szm]')?.addEventListener('click',e=>{
 state.smartZoneMap=!state.smartZoneMap;
 e.currentTarget.setAttribute('aria-pressed',state.smartZoneMap?'true':'false');
 const cb=host.querySelector('[data-overlay="smartZoneMap"]');
 if(cb)cb.checked=state.smartZoneMap;
 if(advanced)try{const t=JSON.parse(localStorage.getItem(studyKey)||'{}');t.smartZoneMap=state.smartZoneMap;localStorage.setItem(studyKey,JSON.stringify(t));}catch{}
 draw();
});
 host.querySelectorAll('.chart-inspect-menu button').forEach(button=>button.addEventListener('click',()=>{button.closest('details').open=false;draw()}));
 canvas.addEventListener('keydown',event=>{
  if(event.ctrlKey||event.metaKey||event.altKey)return;
  const key=event.key;
  if(!['ArrowLeft','ArrowRight','+','=','-','Home'].includes(key))return;
  event.preventDefault();hover=null;
  if(key==='Home'){resetView();return}
  if(key==='ArrowLeft'||key==='ArrowRight')end+=Math.round(span*.1)*(key==='ArrowLeft'?-1:1);
  else {const next=zoomWindow(span,end,bars.length,key==='-'?150:-150,.5,speed());span=next.span;end=next.end;}
  queueDraw();
 });
 const measureButton=host.querySelector('[data-measure-chart]'),rulerOutput=host.querySelector('.chart-ruler-output');
 measureButton.onclick=()=>{
  if(!measuring)tools?.cancel();if(!measuring&&anchoring)stopAnchoring();if(!measuring&&inspection)host.querySelector('[data-inspect-level]').click();
  measuring=!measuring;ruler=[];rulerOutput.hidden=!measuring;
  rulerOutput.textContent='Click two points on the chart to measure price and time.';
  measureButton.textContent=measuring?'Clear measure':'Measure';
  measureButton.setAttribute('aria-pressed',String(measuring));draw();
 };
 const anchorButton=host.querySelector('[data-anchor-chart]');
 function stopAnchoring(){anchoring=false;anchorButton.setAttribute('aria-pressed','false');anchorButton.textContent='Anchor VWAP'}
 anchorButton.onclick=()=>{
  if(anchoring){stopAnchoring();return}tools?.cancel();
  if(measuring)measureButton.click();
  if(inspection)host.querySelector('[data-inspect-level]').click();
  anchoring=true;anchorButton.setAttribute('aria-pressed','true');anchorButton.textContent='Click candle to anchor';
 };
 const expandedControls=document.createElement('div');
 expandedControls.className='expanded-chart-controls';
 expandedControls.hidden=true;
 expandedControls.innerHTML='<div class="expanded-chart-meta"><span class="expanded-chart-title">'+esc(symbol)+' · '+esc(frame.toUpperCase())+'</span><span class="expanded-chart-hint">Drag to pan · Scroll to zoom · Double-click axis to reset · ESC exits</span></div><div class="expanded-chart-actions"><button type="button" data-expanded-fit title="Reset zoom and fit screen">Fit view</button><button type="button" data-expanded-studies title="Manage overlays and indicators">Indicators</button><button type="button" data-expanded-tools aria-expanded="false">Show toolbar</button><button type="button" class="primary" data-expanded-restore>✕ Exit fullscreen</button></div>';
 host.prepend(expandedControls);
 expandedControls.querySelector('[data-expanded-restore]').onclick=()=>toggleExpand();
 expandedControls.querySelector('[data-expanded-fit]').onclick=()=>resetView();
 expandedControls.querySelector('[data-expanded-studies]').onclick=()=>library.showModal();
 const toolsButton=expandedControls.querySelector('[data-expanded-tools]');
 toolsButton.onclick=()=>{
  const show=host.classList.toggle('expanded-show-tools');
  toolsButton.setAttribute('aria-expanded',String(show));
  toolsButton.textContent=show?'Hide toolbar':'Show toolbar';
  requestAnimationFrame(()=>{invalidateStyleCache();draw();});
 };
 const chartHome=document.createComment('chart position');
 function restoreChart(){chartHome.replaceWith(host);document.body.style.overflow=originalOverflow}
 let expandAnimTimer=0;
 function toggleExpand(){
  expanded=!expanded;
  clearTimeout(expandAnimTimer);
  expandedControls.hidden=!expanded;
  host.classList.toggle('chart-expanded',expanded);
  host.classList.remove('expanded-show-tools');
  toolsButton.setAttribute('aria-expanded','false');
  toolsButton.textContent='Show toolbar';
  const button=host.querySelector('[data-expand-chart]');
  button.textContent=expanded?'Restore chart ⤡':'Expand ⤢';
  button.setAttribute('aria-expanded',String(expanded));
  if(expanded){
   originalOverflow=document.body.style.overflow;
   document.body.style.overflow='hidden';
   host.before(chartHome);
   document.body.append(host);
   host.classList.add('chart-expanding');
   expandAnimTimer=setTimeout(()=>host.classList.remove('chart-expanding'),260);
  }else{
   host.classList.remove('chart-expanding');
   restoreChart();
   if(briefLocation===host)canvas.after(brief);
  }
  draw();
  requestAnimationFrame(()=>{if(!disposed){invalidateStyleCache();draw();}});
  expandAnimTimer=setTimeout(()=>{if(!disposed){invalidateStyleCache();draw();}},270);
  (expanded?expandedControls.querySelector('[data-expanded-restore]'):button).focus({preventScroll:true});
 }
 host.addEventListener('keydown',ev=>{if(ev.key==='Escape'&&focusedSeries&&!expanded&&!host.querySelector('dialog[open]')){focusedSeries=compareFocus=null;draw()}});
 const escapeExpand=ev=>{if(ev.key!=='Escape'||host.querySelector('dialog[open]'))return;if(tools?.cancel())return;if(expanded)toggleExpand()};window.addEventListener('keydown',escapeExpand);host.querySelector('[data-expand-chart]').onclick=toggleExpand;host.querySelector('[data-inspect-level]').onclick=ev=>{if(!inspection)tools?.cancel();if(!inspection&&anchoring)stopAnchoring();if(!inspection&&measuring)measureButton.click();inspection=!inspection;ev.currentTarget.setAttribute('aria-pressed',String(inspection));ev.currentTarget.textContent=inspection?'Click a price to inspect':'Level insight';host.querySelector('.chart-level-insight').hidden=!inspection;if(inspection)showInsight(end,bars[end].c)};
 function updateStudyCount(){
 const count=Object.entries(state).filter(([key,value])=>value&&key!=='log').length+lower.filter(key=>key!=='none').length;
 host.querySelector('[data-study-count]').textContent=count+(count===1?' study':' studies');
 }
 function persist(){try{localStorage.setItem(studyKey,JSON.stringify({...state,...Object.fromEntries([...unavailableSelections].map(key=>[key,true])),_secondarySwingLevels:secondarySwingLevels,_oscillator:lower[0],_oscillator2:lower[1],_oscillator3:lower[2],_oscillator4:lower[3],_structureVersion:2}));localStorage.setItem('aether:chart-appearance',JSON.stringify(appearance))}catch{}updateStudyCount();}
 const secondaryControl=host.querySelector('[data-secondary-levels]');
 secondaryControl.checked=secondarySwingLevels;
 secondaryControl.onchange=()=>{secondarySwingLevels=secondaryControl.checked;persist();draw();};
 const pivotControl=host.querySelector('[data-pivot-width]');
 pivotControl.value=String(pivot);
 pivotControl.onchange=()=>{
  const live=bars.filter(bar=>bar.live),following=end>=bars.length-1;
  pivot=Number(pivotControl.value);bars=rebuildStructure();host.dispatchEvent(new Event('equora-pivot',{bubbles:true}));
  const unavailable=studyReason('swingLevels');
  levelInput.disabled=Boolean(unavailable);
  levelInput.title=unavailable;
  if(unavailable&&state.swingLevels){unavailableSelections.add('swingLevels');state.swingLevels=false;}
  if(!unavailable&&unavailableSelections.delete('swingLevels'))state.swingLevels=true;
  levelInput.checked=state.swingLevels;
  if(live.length){if(following)end=bars.length-1;setPendingBars(live)}
  try{localStorage.setItem('equora:swing-width',String(pivot))}catch{}
  briefIndex=-1;levelBar=null;draw();
 };
 const lowerControls=[...host.querySelectorAll('[data-oscillator]')];
 function syncLower(){lowerControls.forEach((select,index)=>{select.value=lower[index]})}
 lowerControls.forEach((select,index)=>select.onchange=()=>{
  lower[index]=select.value;
  if(lower[index]!=='none')lower=lower.map((key,other)=>other!==index&&key===lower[index]?'none':key);
  if(lower[index]==='futuresOi'||lower[index]==='futuresBasis')ensureFutures();
  syncLower();persist();draw();
 });
 syncLower();
 const presets={
  clean:{on:['volume']},
  liquidity:{on:['liquidity','volume'],lowers:['sweepDepth']},
  trend:{on:['ema20','ema50','volume'],lowers:['direction14','relative']},
  breakout:{on:['rangeContext','volume','rvol']},
  risk:{on:['volume'],lowers:['atrPercent']},
  reversion:{on:['bands','volume'],lowers:['rsi']}
 };
 host.querySelectorAll('[data-chart-preset]').forEach(button=>button.onclick=()=>{
  const preset=presets[button.dataset.chartPreset];
  if(button.dataset.chartPreset==='clean')battleMount.querySelector('[data-toggle-battle].active')?.click();
  for(const b of host.querySelectorAll('[data-chart-preset]'))b.setAttribute('aria-pressed',String(b===button));
  unavailableSelections.clear();
  for(const input of host.querySelectorAll('[data-overlay]')){
   const enabled=preset.on.includes(input.dataset.overlay);
   if(enabled&&input.disabled)unavailableSelections.add(input.dataset.overlay);
   input.checked=!input.disabled&&enabled;state[input.dataset.overlay]=input.checked;
  }
  const picked=(preset.lowers||[preset.lower||'none']).map(k=>lowerReason(k)?'none':k);
  lower=[picked[0]||'none',picked[1]||'none',picked[2]||'none',picked[3]||'none'];
  if(lower.includes('futuresOi')||lower.includes('futuresBasis'))ensureFutures();
  syncLower();
  persist();draw();
 });
 const sensitivityControl=host.querySelector('[data-chart-sensitivity]');sensitivityControl.value=appearance.sensitivity;sensitivityControl.onchange=()=>{appearance.sensitivity=sensitivityControl.value;persist()};
 const library=host.querySelector('[aria-label="Indicator library"]');
 const method=document.createElement('details');method.className='chart-data-status';method.innerHTML='<summary>CVD &amp; volume delta methodology</summary><p>Cumulative Volume Delta (CVD) and single-bar Volume Delta weight each bar’s reported volume by candle close location within its high–low range: closes near the high add net buying delta and closes near the low subtract net selling delta. Available for all traded stocks and futures reporting volume across all timeframes.</p>';library.append(method);
 const lowerPicker=document.createElement('div');lowerPicker.className='lower-picker';
 for(const [i,select] of lowerControls.entries()){
  select.closest('label').hidden=i>=2;
  lowerPicker.append(select.closest('label'));
 }
 const rangeControl=document.querySelector('#chart-range-select');
 const ranges=rangeControl?[...rangeControl.options]:[];
 if(ranges.length&&ranges.at(-1).value!==rangeControl.value){
  const extend=document.createElement('button');extend.type='button';extend.textContent='Extend history';
  extend.onclick=()=>{library.close();rangeControl.value=ranges.at(-1).value;rangeControl.dispatchEvent(new Event('change'))};
  lowerPicker.append(extend);
 }
 library.querySelector('.chart-study-list').before(lowerPicker);
 const settings=document.createElement('details');
 settings.className='study-settings';
 settings.innerHTML='<summary>Anchors, volume and swing settings</summary>';
 const controls=library.querySelector('.chart-study-controls');
 controls.before(settings);settings.append(controls);
 if(!hasVolume){
  for(const control of host.querySelectorAll('[data-anchor-chart],[data-anchor-date],[data-anchor-high],[data-anchor-low]')){
   control.disabled=true;control.title='Volume is unavailable for this symbol and window.';
  }
 }
 host.querySelector('[data-all-annotations]').onchange=event=>{showAllAnnotations=event.target.checked;draw()};
 host.querySelector('[data-volume-height]').oninput=event=>{volumeHeight=Number(event.target.value);try{localStorage.setItem('equora:volume-height',String(volumeHeight))}catch{}draw()};
 const chartTheme=host.querySelector('[data-chart-theme]');
 chartTheme.value=appearance.theme;
 chartTheme.onchange=()=>{appearance.theme=chartTheme.value;persist();draw()};
 const styleDialog=host.querySelector('[aria-label="Chart appearance"]');
 const reset=document.createElement('button');
 reset.textContent='Clean chart';reset.title='Price and volume only · keeps manual drawings';
 reset.onclick=()=>library.querySelector('[data-chart-preset="clean"]').click();
 host.querySelector('[data-open-studies]').after(reset);
 host.querySelector('[data-open-studies]').onclick=()=>library.showModal();host.querySelector('[data-close-studies]').onclick=()=>library.close();host.querySelector('[data-open-style]').onclick=()=>styleDialog.showModal();host.querySelector('[data-close-style]').onclick=()=>styleDialog.close();host.querySelector('.chart-study-search').oninput=ev=>host.querySelectorAll('[data-study-name]').forEach(row=>row.hidden=!row.dataset.studyName.includes(ev.target.value.toLowerCase()));const style=host.querySelector('[data-candle-style]');const quickModes=[...host.querySelectorAll('[data-quick-mode]')];const setChartMode=mode=>{appearance.mode=mode;style.value=mode;quickModes.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.quickMode===mode)));persist();draw()};setChartMode(appearance.mode);style.onchange=()=>setChartMode(style.value);quickModes.forEach(btn=>btn.onclick=()=>setChartMode(btn.dataset.quickMode));const paletteControl=host.querySelector('[data-candle-palette]');paletteControl.value=appearance.candlePalette;paletteControl.onchange=()=>{appearance.candlePalette=paletteControl.value;invalidateStyleCache();persist();draw()};const applyColorPick=el=>{appearance.candlePalette=paletteControl.value='default';appearance[el.dataset.color]=el.value.toLowerCase();appearance.customColors[el.dataset.color]=true;invalidateStyleCache();persist();draw()};host.querySelectorAll('[data-color]').forEach(el=>{el.oninput=()=>applyColorPick(el);el.onchange=()=>applyColorPick(el)});host.querySelector('[data-reset-colors]')?.addEventListener('click',()=>{delete appearance.customColors.up;delete appearance.customColors.down;appearance.candlePalette=paletteControl.value='default';invalidateStyleCache();persist();draw()});const logControl=host.querySelector('[data-toggle-log]');logControl.setAttribute('aria-pressed',String(state.log));logControl.onclick=()=>{state.log=!state.log;logControl.setAttribute('aria-pressed',String(state.log));persist();draw()};host.querySelector('[data-rvol-threshold]').onchange=ev=>{const v=Number(ev.target.value);if(v>=1&&v<=10){appearance.rvol=v;persist();draw()}};
 function setAnchor(i){if(i==null||!bars[i])return;anchorIndex=i;try{localStorage.setItem('equora:chart-anchor:'+symbol+':'+frame,String(bars[i].t))}catch{}anchorValues=anchoredVWAP(bars,i);state.customvwap=true;host.querySelector('[data-overlay="customvwap"]').checked=true;host.querySelector('[data-anchor-date]').value=new Date(bars[i].t).toISOString().slice(0,10);persist();draw()}
 host.querySelector('[data-anchor-date]').onchange=ev=>{const i=bars.findIndex(b=>new Date(b.t).toISOString().slice(0,10)>=ev.target.value);if(i>=0)setAnchor(i)};host.querySelector('[data-anchor-high]').onclick=()=>setAnchor(bars[end]?.structure.high?.index);host.querySelector('[data-anchor-low]').onclick=()=>setAnchor(bars[end]?.structure.low?.index);host.querySelector('[data-clear-studies]').onclick=()=>{battleMount.querySelector('[data-toggle-battle].active')?.click();unavailableSelections.clear();for(const key of Object.keys(state))if(key!=='log')state[key]=false;lower=Array(4).fill('none');host.querySelectorAll('[data-overlay]').forEach(el=>el.checked=false);syncLower();persist();draw()};
 updateStudyCount();
 function setPendingBars(rows){
  const current=bars.at(-1);
  const row=rows.at(-1);
  if(row&&current?.live&&current.t===row.t&&current.o===row.o&&current.h===row.h&&
     current.l===row.l&&current.c===row.c&&current.v===row.v&&current.partialRange===row.partialRange&&
     current.awaitingConfirmation===row.awaitingConfirmation&&host.dataset.pendingBars===String(rows.length))return;
  const following=end>=bars.length-1;
  while(bars.at(-1)?.live)bars.pop();
  for(const pending of rows){
   const previous=bars.at(-1);
   if(pending.t<=previous.t)continue;
   if(intraday&&previous?.t&&pending.t-previous.t>4*86400000&&previous.c>0&&Math.abs(pending.c/previous.c-1)>0.18)continue;
   const open=(previous.heikin.o+previous.heikin.c)/2,close=(pending.o+pending.h+pending.l+pending.c)/4;
   bars.push({...pending,partial:true,live:true,goldBreakout:null,goldCheck:null,goldFailure:null,structure:{...previous.structure,events:[]},context:previous.context,
    heikin:{o:open,c:close,h:Math.max(open,close,pending.h),l:Math.min(open,close,pending.l)}});
  }
  host.dataset.pendingBars=String(rows.length);
  if(following)end=bars.length-1;
  slider.max=String(bars.length-1);
  queueDraw();
 }
 studyReadings.addEventListener('toggle',()=>{if(studyReadings.open)draw()});
 if(advanced&&!linkGroup)coach=mountCoach(host,{anchorAt:t=>{const i=bars.findIndex(b=>b.t===t);if(i>=0&&bars[i].v>0){setAnchor(i);return true}return false},bars:()=>bars,symbol,frame,intraday,asOf,benchmark,volumeHeight,paneHeight,
  redraw(v,p){if(v&&p){volumeHeight=v;paneHeight=p;try{localStorage.setItem('equora:volume-height',v);localStorage.setItem('samatva:study-height',p)}catch{}}queueDraw()},
  saveLayout(name){try{localStorage.setItem('samatva:layout:'+name,JSON.stringify({state,lower}));return name+' saved locally'}catch{return 'Storage unavailable'}},
  loadLayout(name){
   try{
    const preset=JSON.parse(localStorage.getItem('samatva:layout:'+name));
    if(!preset?.state||!Array.isArray(preset.lower))return 'Save this layout first';
    unavailableSelections.clear();let skipped=0;
    for(const input of host.querySelectorAll('[data-overlay]')){
     const k=input.dataset.overlay;
     if(input.disabled&&preset.state[k])skipped++;
     input.checked=state[k]=!input.disabled&&preset.state[k]===true;
    }
    lower=Array.from({length:4},(_,i)=>{const k=preset.lower[i];if(i>=2||!Object.hasOwn(lowerLabels,k))return 'none';if(lowerReason(k)){skipped++;return 'none'}return k});
    if(lower.some(k=>k==='futuresOi'||k==='futuresBasis'))ensureFutures();
    syncLower();persist();draw();return name+' loaded'+(skipped?' · '+skipped+' unavailable':'');
   }catch{return 'Could not load studies'}
  }
 });
 const syncTime=stamp=>{
  if(stamp==null){delete host.dataset.linkOutside;hover=null;queueDraw();return}
  const i=bars.findLastIndex(r=>r.t<=stamp&&!r.partial);
  const start=+host.dataset.windowStart,last=+host.dataset.windowEnd;
  if(i<start||i>last){hover=null;host.dataset.linkOutside='1';queueDraw();return}
  delete host.dataset.linkOutside;
  hover=plotLeft+(i-start+.5)*slotWidth;hoverY=lastPlotTop+lastPlotPriceH/2;queueDraw();
 };
 if(linkGroup){
  linkGroup.add(syncTime);
  canvas.addEventListener('pointermove',()=>{if(!drag){const t=bars[hitTest?.(hover,hoverY)?.index]?.t;for(const fn of linkGroup)if(fn!==syncTime)fn(t)}});
  canvas.addEventListener('pointerleave',()=>{for(const fn of linkGroup)if(fn!==syncTime)fn(null)});
 }
 const onThemeChange=()=>{invalidateStyleCache();queueDraw()};
 // A height-only layout change also changes the available drawing area.
 const observer=new ResizeObserver(() => { invalidateStyleCache(); queueDraw(); });
 observer.observe(host);
 const viewportResize=()=>{if(Math.abs(window.innerWidth-lastViewportW)>1||expanded){lastViewportW=window.innerWidth;lockedChartHeight=0;queueDraw();}};
 window.addEventListener('resize',viewportResize);
 window.addEventListener('aether-theme',onThemeChange);
 draw();
 const liveMs=intraday?FRAME_MS[frame]:0;
 const countdownTimer=liveMs&&!asOf?setInterval(()=>{
  if(disposed||document.hidden||touchNavigation||drag)return;
  const last=bars.at(-1);
  if(!last)return;
  const rem=last.t+liveMs-Date.now();
  if(rem>0&&rem<=liveMs&&Math.floor(rem/1000)%((window.innerWidth<700)?2:1)===0)queueDraw();
 },1000):0;
 if(initialView?.expanded)toggleExpand();
 const dispose=()=>{futuresMeta.ctrl?.abort();coach?.close();linkGroup?.delete(syncTime);disposeWorkspaceTools?.();
  importantLevels?.close();disposed=true;if(countdownTimer)clearInterval(countdownTimer);window.removeEventListener('equora-execution-profile',receiveProfile);window.removeEventListener('keydown',escapeExpand);
  if(expanded){expanded=false;expandedControls.hidden=true;restoreChart();host.classList.remove('chart-expanded');document.body.style.overflow='';}
  cancelAnimationFrame(interactionFrame);observer.disconnect();window.removeEventListener('resize',viewportResize);window.removeEventListener('aether-theme',onThemeChange);
 };
 dispose.setPendingBars=setPendingBars;
 dispose.setBlueprint=bp=>{blueprint=bp||null;queueDraw();};
 dispose.setReferencePrice=price=>{
  const next=Number.isFinite(price)&&price>0?price:null;
  if(referencePrice===next)return;
  referencePrice=next;queueDraw();
 };
 dispose.view=()=>({span,following:end>=bars.length-1,endTime:bars[Math.round(end)]?.t,expanded});
 dispose.jump=time=>{const index=bars.findIndex(row=>row.t===time);if(index<0)return;span=Math.min(span,bars.length);end=Math.min(bars.length-1,index+Math.floor(span/3));draw();const first=Number(host.dataset.windowStart),last=Number(host.dataset.windowEnd);hover=plotLeft+(index-first+.5)*slotWidth;draw();canvas.scrollIntoView({block:'nearest'});canvas.focus({preventScroll:true})};
 return dispose;
}
