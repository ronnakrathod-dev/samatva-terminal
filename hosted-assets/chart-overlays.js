import {sweep} from './chart-review-core.js';
import {fibonacciLevels} from '/chart-intelligence.js';

export function drawOverlays(ctx,{data,start,x,y,left,right,top,priceH,state,colors,profile,referenceLevels,structureLabels,register=()=>1,frame='daily',smartZoneMap=null}){
 const last=data.at(-1)?.structure;if(!last)return;const screenRight=right;
 const drawnLevels=[];
 const horizontal=(value,label,color,dash=[3,5],from=left,plot=true)=>{
  if(!Number.isFinite(value))return;
  referenceLevels.push({value,label,color});
  const yy=y(value);
  if(!plot||yy<top||yy>top+priceH||drawnLevels.some(row=>Math.abs(row-yy)<3))return;
  drawnLevels.push(yy);
  ctx.save();
  ctx.globalAlpha*=.55;
  ctx.strokeStyle=color;
  ctx.lineWidth=1;
  ctx.setLineDash(dash);
  ctx.beginPath();
  ctx.moveTo(from,yy);
  ctx.lineTo(screenRight,yy);
  ctx.stroke();
  ctx.restore();
 };
 const box=(zone,color)=>{const a=Math.max(top,y(zone.high)),b=Math.min(top+priceH,y(zone.low));if(b<=a)return;const xx=x(Math.max(0,zone.start-start));ctx.fillStyle=color;ctx.fillRect(xx,a,Math.max(0,screenRight-xx),b-a)};
 ctx.save();ctx.beginPath();ctx.rect(left,top,screenRight-left,priceH);ctx.clip();ctx.font='600 11px system-ui,sans-serif';ctx.textAlign='left';
 if(state.premium)ctx.globalAlpha=register('premium',colors.text,()=>last.equilibrium,[4,4]);
 if(state.premium&&last.equilibrium!=null){const eq=y(last.equilibrium),hy=y(last.high.value),ly=y(last.low.value);ctx.fillStyle='#f28b8210';ctx.fillRect(left,hy,screenRight-left,eq-hy);ctx.fillStyle='#55cfb010';ctx.fillRect(left,eq,screenRight-left,ly-eq);horizontal(last.equilibrium,'50% equilibrium',colors.text)}
 if(state.fvg)ctx.globalAlpha=register('fvg','#44cfa8',()=>last.zones.length+' open');
 if(state.fvg)for(const z of last.zones)box(z,z.direction===1?'#44cfa819':'#f4879c19');
 if(state.orderblocks)ctx.globalAlpha=register('orderblocks','#6b9eff',()=>last.blocks.length+' open');
 if(state.orderblocks)for(const z of last.blocks)box(z,z.direction===1?'#6b9eff35':'#ba8bfa35');
 if(state.smartZoneMap&&smartZoneMap&&Array.isArray(smartZoneMap.zones)){
  ctx.globalAlpha=register('smartZoneMap','#dc2626',()=>smartZoneMap.zones.length+' zones');
  ctx.save();
  ctx.font='600 10.5px system-ui,sans-serif';
  ctx.textBaseline='middle';
  for(const z of smartZoneMap.zones){
   const a=Math.max(top,y(z.high)),b=Math.min(top+priceH,y(z.low));
   if(b<top||a>top+priceH)continue;
   const h=Math.max(10,b-a);
   const xx=Math.max(left,x(Math.max(0,z.start-start)));
   const ww=Math.max(0,screenRight-xx);
   if(ww<4)continue;
   const isR=z.side==='R';
   ctx.fillStyle=isR?'rgba(220,38,38,0.13)':'rgba(22,163,74,0.12)';
   ctx.strokeStyle=isR?'#dc2626':'#16a34a';
   ctx.lineWidth=z.strong?1.4:1;
   ctx.fillRect(xx,a,ww,h);
   ctx.strokeRect(xx,a,ww,h);
   const lbl=`${z.side} | touches ${z.touches} | score ${z.score}`;
   const lw=ctx.measureText(lbl).width;
   if(ww>lw+14){
    ctx.fillStyle=isR?'#dc2626':'#16a34a';
    ctx.textAlign='center';
    ctx.fillText(lbl,xx+ww/2,a+h/2);
   }
  }
  ctx.textAlign='center';
  for(const br of smartZoneMap.breaks||[]){
   const idx=br.index-start;
   if(idx<0||idx>=data.length)continue;
   const px=x(idx),py=y(br.price);
   if(py<top+8||py>top+priceH-8)continue;
   const isUp=br.dir===1;
   ctx.fillStyle=isUp?'#16a34a':'#dc2626';
   ctx.beginPath();
   if(isUp){ctx.moveTo(px,py+5);ctx.lineTo(px-4,py+12);ctx.lineTo(px+4,py+12);}
   else{ctx.moveTo(px,py-5);ctx.lineTo(px-4,py-12);ctx.lineTo(px+4,py-12);}
   ctx.closePath();ctx.fill();
   ctx.font='700 9.5px system-ui,sans-serif';
   ctx.fillText(br.label||'Break',px,isUp?py+20:py-20);
  }
  // Compact top-right HUD table matching Smart Zone Map spec
  const hudW=186,rowH=18,hudX=screenRight-hudW-8,hudY=top+8;
  if(screenRight-left>hudW+60&&priceH>rowH*4){
   const fmtP=v=>Number.isFinite(v)?v.toFixed(2):'—';
   const fmtPct=v=>Number.isFinite(v)?`${v>=0?'+':''}${v.toFixed(2)}%`:'';
   ctx.textBaseline='middle';
   ctx.fillStyle='#4c3fc4';
   ctx.fillRect(hudX,hudY,hudW,rowH);
   ctx.fillStyle='#ffffff';
   ctx.font='700 10.5px system-ui,sans-serif';
   ctx.textAlign='left';ctx.fillText('Smart Zone Map',hudX+7,hudY+rowH/2);
   ctx.textAlign='right';ctx.fillText(`${smartZoneMap.zones.length} zones`,hudX+hudW-7,hudY+rowH/2);

   ctx.fillStyle='#d64550';
   ctx.fillRect(hudX,hudY+rowH,hudW,rowH);
   ctx.fillStyle='#ffffff';
   ctx.font='600 10px system-ui,sans-serif';
   ctx.textAlign='left';ctx.fillText('Next resistance',hudX+7,hudY+rowH*1.5);
   ctx.textAlign='right';ctx.fillText(smartZoneMap.nextResistance?`${fmtP(smartZoneMap.nextResistance.price)} (${fmtPct(smartZoneMap.nextResistance.pct)})`:'—',hudX+hudW-7,hudY+rowH*1.5);

   ctx.fillStyle='#2e9d5b';
   ctx.fillRect(hudX,hudY+rowH*2,hudW,rowH);
   ctx.fillStyle='#ffffff';
   ctx.textAlign='left';ctx.fillText('Next support',hudX+7,hudY+rowH*2.5);
   ctx.textAlign='right';ctx.fillText(smartZoneMap.nextSupport?`${fmtP(smartZoneMap.nextSupport.price)} (${fmtPct(smartZoneMap.nextSupport.pct)})`:'—',hudX+hudW-7,hudY+rowH*2.5);
  }
  ctx.restore();
 }
 if(state.levelMap)ctx.globalAlpha=register('levelMap',colors.text,undefined,[4,4]);
 if(state.levelMap){
  for(const level of last.levels){
   if(frame==='daily'||frame==='intraday'||level.label.startsWith('EQ'))horizontal(level.value,level.label,colors.text);
  }
 }
 if(state.classicpivots)ctx.globalAlpha=register('classicpivots',colors.text,undefined,[2,7]);
 if(state.classicpivots&&(frame==='daily'||frame==='intraday'))for(const l of last.pivots)horizontal(l.value,l.label,colors.text,[2,7]);
 const setup=data.at(-1).context;
 if(state.rangeContext&&setup){
  ctx.globalAlpha=register('rangeContext','#829eff',()=>null,[3,5]);
  const from=x(Math.max(0,data.length-21));
  horizontal(setup.high,'20-bar high','#829eff',[3,5],from);
  horizontal(setup.low,'20-bar low','#ba99ed',[3,5],from);
 }
 if(state.fibonacci){
  const levels=fibonacciLevels(last);
  ctx.globalAlpha=register('fibonacci','#8ea5d6',()=>levels.length?'':'Needs opposite swings',[2,6]);
  for(const {ratio,value} of levels)horizontal(value,'Fib '+(ratio*100).toFixed(1)+'%','#8ea5d6',[2,6],x(Math.max(0,Math.max(last.high.known,last.low.known)-start)));
 }
 if(state.profile)ctx.globalAlpha=register('profile','#d8b36c',()=>profile?'':'Needs complete volume in view',[4,4]);
 if(state.profile&&profile){const max=Math.max(...profile.volumes);profile.volumes.forEach((v,i)=>{const yy=y(profile.lo+(i+1)*profile.step),bottom=y(profile.lo+i*profile.step),ww=v/max*65;ctx.fillStyle='#7b95b42b';ctx.fillRect(screenRight-ww,yy,ww,Math.max(1,bottom-yy))});horizontal(profile.poc,'~POC','#d8b36c');horizontal(profile.vah,'~VAH',colors.text);horizontal(profile.val,'~VAL',colors.text)}
 const structureAlpha=state.structure?register('structure',colors.text):1;
 const all=data.flatMap((bar,i)=>bar.structure.events.map(event=>({event,i}))).reverse();
 const isSweep=event=>event.type.startsWith('Sweep');
 const breaks=all.filter(({event})=>state.structure&&/^(BOS|CHoCH)/.test(event.type));
 const swings=all.filter(({event})=>state.structure&&!isSweep(event)&&!/^(BOS|CHoCH)/.test(event.type));
 const sweeps=all.filter(({event})=>isSweep(event)&&(frame==='daily'||frame==='intraday'||event.type.includes('EQ')));
 // Default to the most recent higher-timeframe sweep on each side.
 const majorSweeps=['H','L'].map(side=>sweeps.find(({event})=>
  /^Sweep P[WM][HL]$/.test(event.type)&&event.type.endsWith(side))).filter(Boolean);
 const displayedSweeps=state.liquidity?sweeps:state.structure?majorSweeps:[];
 for(const {event} of displayedSweeps.slice(0,4))horizontal(event.price,event.type,'#d8b36c',[],left,false);
 if(state.liquidity){
  const alpha=register('liquidity',colors.text);
  let lastX=Infinity;
  for(let i=data.length-1;i>=0;i--){
   const bar=data[i],ev=sweep(bar,frame);if(!ev)continue;
   const px=x(i),dir=ev.side||1;
   if(lastX-px<10)continue;
   const py=y(dir===1?bar.l:bar.h)+dir*5;
   if(py<top||py>top+priceH)continue;
   const color=ev.side===1?colors.up:ev.side===-1?colors.down:'#f1b856';
   ctx.save();ctx.globalAlpha=alpha;ctx.fillStyle=color;ctx.beginPath();
   ctx.moveTo(px,py);ctx.lineTo(px-4,py+dir*7);ctx.lineTo(px+4,py+dir*7);ctx.closePath();ctx.fill();ctx.restore();
   lastX=px;
  }
 }
 const candidates=[...breaks.slice(0,42),...swings.slice(0,42)],placed=[];
 for(const {event,i} of candidates){
  const pivot=event.pivot!=null;
  ctx.globalAlpha=structureAlpha;
  const index=pivot?event.pivot-start:i;
  if(index<0)continue;
  const px=x(index),py=y(event.price),high=['HH','LH','SH','EQH'].includes(event.type);
  const yy=Math.max(top+11,Math.min(top+priceH-5,py+(pivot?(high?-9:15):-8)));
  const width=ctx.measureText(event.type).width,xx=Math.max(left+3,Math.min(screenRight-width-4,px-width/2));
  if(width+8>screenRight-left)continue;
  if(placed.some(p=>Math.abs(p.x-xx)<width+18&&Math.abs(p.y-yy)<15))continue;
  ctx.fillStyle=/^(HH|HL)$|↑/.test(event.type)?colors.up:/^(LH|LL)$|↓/.test(event.type)?colors.down:colors.text;
  structureLabels.push({text:event.type,x:xx,y:yy,width,color:ctx.fillStyle,alpha:ctx.globalAlpha,priority:/^(BOS|CHoCH)/.test(event.type)?3:1});
  if(pivot){
   ctx.beginPath();ctx.arc(px,py,2.25,0,2*Math.PI);ctx.fill();
   ctx.strokeStyle=ctx.fillStyle;ctx.globalAlpha*=.55;ctx.beginPath();ctx.arc(x(i),py,2.35,0,2*Math.PI);ctx.stroke();
  }
  placed.push({x:xx,y:yy});
 }

 ctx.restore();
}
