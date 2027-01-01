import './interaction.js'
const groups=[
 ['Core',[['desk','Market desk'],['technicals','Charts'],['watch-quotes','Watchlist'],['fundamentals','Companies'],['business','Filings & peers']]],
 ['Research & Scoring',[['conviction','Conviction (0–100)'],['breakout-radar','Breakout & pullback'],['compounders','Compounders (>1Y)'],['strategy-backtest','Strategy backtest'],['journal','Research journal']]],
 ['Markets & Flow',[['market-breadth','Market breadth'],['rotation','Sector rotation'],['money-flow','Money flow'],['exchange-of-hands','Ownership deals'],['derivatives','Derivatives']]]
];
const destinations=new Map([...document.querySelectorAll('#terminal-nav [data-destination]')].map(a=>[a.dataset.destination,a]));
const deskIcon='<svg class="nav-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M3 10h18m-7 0v10"/></svg>';
function navLink(key,name){
 const icon=destinations.get(key)?.querySelector('svg')?.outerHTML||deskIcon;
 return '<a href="#'+key+'" data-destination="'+key+'" title="'+name+'" aria-label="'+name+'">'+icon+'<span>'+name+'</span></a>';
}

function initWorkspaceDirectory(){
 const launcher=document.querySelector('#workspace-launcher');
 const nav=launcher.querySelector('#terminal-nav');
 const search=document.createElement('input');
 search.type='search';
 search.placeholder='Find a workspace';
 search.setAttribute('aria-label','Find a workspace');
 search.className='workspace-directory-search';
 launcher.querySelector('.workbench-sheet-head').after(search);
 const footer=nav.querySelector('.nav-mobile-tools');
 for(const link of nav.querySelectorAll('a[data-destination]')){
  const route=link.dataset.destination;
  if(['business','fundamentals','technicals','conviction','breakout-radar','compounders'].includes(route)){
   link.addEventListener('click',()=>{
    try{
     const current=new URLSearchParams(location.hash.split('?')[1]);
     const symbol=current.get('symbol')||sessionStorage.getItem('samatva:active-symbol');
     link.href=symbol?'#'+route+'?symbol='+encodeURIComponent(symbol):'#'+route;
    }catch{}
   });
  }
 }
 const empty=document.createElement('p');
 empty.className='workspace-no-results';
 empty.textContent='No matching workspaces.';
 empty.hidden=true;
 nav.insertBefore(empty,footer);
 function filter(){
  const owner=document.documentElement.dataset.ownerAccount==='1';
  const words=search.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
  let matches=0;
  for(const group of nav.querySelectorAll('.nav-group')){
   const label=group.querySelector('.nav-group-label')?.textContent||'';
   const links=[...group.querySelectorAll('a')];
   for(const link of links){
    if(link.dataset.destination==='derivatives'&&!owner){link.hidden=true;continue;}
    const term=(label+' '+link.textContent).toLowerCase();
    link.hidden=!words.every(word=>term.includes(word));
   }
   group.hidden=links.every(link=>link.hidden);
   if(!group.hidden)matches++;
  }
  empty.hidden=matches>0;
 }
 search.addEventListener('input',filter);
 launcher.addEventListener('close',()=>{search.value='';filter();});
 window.addEventListener('equora-account-change',ev=>{
  const isOwn=Boolean(ev?.detail?.user?.owner===true);
  document.documentElement.dataset.ownerAccount=isOwn?'1':'0';
  for(const el of document.querySelectorAll('[data-destination="derivatives"]'))el.hidden=!isOwn;
  filter();
 });
 filter();
}

export function initWorkspaceUxShell(){
 initWorkspaceDirectory();
 const rail=document.querySelector('.folio-rail');
 rail.querySelector('nav').innerHTML=groups.map(([title,items])=>'<section><h2>'+title+'</h2>'+items.map(([key,label])=>navLink(key,label)).join('')+'</section>').join('');
 for(const el of rail.querySelectorAll('[data-destination="derivatives"]'))el.hidden=document.documentElement.dataset.ownerAccount!=='1';
 const toggle=rail.querySelector('.rail-toggle');
 function compact(on){
  document.documentElement.classList.toggle('compact-workspace',on);toggle.setAttribute('aria-expanded',String(!on));
  toggle.setAttribute('aria-label',on?'Expand workspace':'Collapse workspace');toggle.title=toggle.getAttribute('aria-label');
  toggle.firstElementChild.textContent=on?'»':'«';
 }
 try{compact(localStorage.getItem('samatva:compact-workspace')==='1');}catch{compact(false);}
 toggle.onclick=()=>{const on=toggle.getAttribute('aria-expanded')==='true';compact(on);try{localStorage.setItem('samatva:compact-workspace',on?'1':'0');}catch{}window.dispatchEvent(new Event('resize'));};
 const finder=document.querySelector('.mobile-find'),form=document.querySelector('#global-search'),field=form.querySelector('input'),mobile=matchMedia('(max-width:899px)');
 function closeSearch(returnFocus=false){form.classList.remove('open-search');finder.setAttribute('aria-expanded','false');if(returnFocus)finder.focus();}
 function openSearch(){form.classList.add('open-search');finder.setAttribute('aria-expanded','true');field.focus();field.select();}
 finder.onclick=()=>form.classList.contains('open-search')?closeSearch(true):openSearch();
 document.addEventListener('pointerdown',e=>{if(!form.contains(e.target)&&!finder.contains(e.target))closeSearch();});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&form.classList.contains('open-search')){e.preventDefault();closeSearch(true);}if(e.key==='/'&&mobile.matches&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.target.closest('input,textarea,select,[contenteditable=true]')){e.preventDefault();openSearch();}},true);
 window.addEventListener('hashchange',()=>closeSearch());mobile.addEventListener('change',()=>closeSearch());
 rail.querySelector('footer').innerHTML=navLink('connections','Data sources');
 const dock=document.querySelector('.terminal-dock');
 const dockItems=groups[0][1].filter(([key])=>key!=='business');
 dock.innerHTML=dockItems.map(([key,name])=>navLink(key,key==='technicals'?'Chart':key==='desk'?'Desk':key==='fundamentals'?'Research':name)).join('')+'<button type="button" data-open-directory aria-haspopup="dialog"><span aria-hidden="true">⋯</span>More</button>';
 dock.querySelector('button').onclick=()=>document.querySelector('#workspace-launcher').showModal();
 dock.hidden=false;
 let touch=null
 dock.addEventListener('touchstart',ev=>{touch=ev.touches.length===1?ev.touches[0]:null},{passive:true})
 dock.addEventListener('touchend',ev=>{
  if(!touch)return
  const point=ev.changedTouches[0],dx=point.clientX-touch.clientX,dy=point.clientY-touch.clientY
  touch=null
  if(Math.abs(dx)<55||Math.abs(dx)<2*Math.abs(dy))return
  const keys=dockItems.map(([k])=>k),i=keys.indexOf(document.body.dataset.route)
  const next=keys[i-Math.sign(dx)]
  if(i>=0&&next){ev.preventDefault();location.hash=next}
 },{passive:false})

}
export function updateWorkspaceShell(route){
 if(route==='business')route='fundamentals';const group=groups.find(([,items])=>items.some(([key])=>key===route));
 const here=group?.[1].find(([key])=>key===route)?.[1]||destinations.get(route)?.innerText||'Samatva';
 document.querySelector('[data-current-section]').textContent=group?.[0]||'Account';
 document.querySelector('[data-current-page]').textContent=here;
 const dock=document.querySelector('.terminal-dock [data-open-directory]');
 if(group!==groups[0])dock.setAttribute('aria-current','location');else dock.removeAttribute('aria-current');
}

