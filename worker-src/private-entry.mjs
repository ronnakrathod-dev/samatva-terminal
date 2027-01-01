import {paperWindow} from './lib/opportunity-outcome.mjs';
import {serveFilterScoreboard} from './lib/filter-scoreboard.mjs';
import {brokerRequest} from './lib/account-broker.mjs';
import {filingWatch} from './lib/filing-watch.mjs';
import {alignment} from './lib/alignment-route.mjs';
import {routeCloudState} from './lib/cloud-state.mjs';
import {worker,install} from './mobile.mjs';
import app from '../dist/worker.js';
import {signedInUser} from './lib/google-auth.mjs';
import {createHmac} from 'node:crypto';
const login=`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="manifest" href="/manifest.webmanifest"><link rel="apple-touch-icon" href="/icons/samatva-192.png"><meta name="theme-color" content="#0b111b"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Samatva"><title>Sign in · Samatva Terminal</title><style>body{background:#0b111b;color:#edf0f4;display:grid;place-items:center;min-height:100dvh;margin:0;font:15px/1.5 system-ui}main{box-sizing:border-box;width:min(420px,94vw);margin:16px;background:#121c29;border:1px solid #30404e;border-radius:16px;padding:32px}small{color:#74dcd0;letter-spacing:2px}p{color:#b4c1ce}a{color:#74dcd0}button{border:1px solid #69502e;background:#193b3c;color:#74dcd0;font:600 15px system-ui;border-radius:6px;min-height:46px;width:100%}img{display:block;margin-bottom:14px;border-radius:12px}h1{font-size:26px;margin:6px 0}</style><main><img src="/icons/samatva-192.png" width="62" height="62" alt=""><small>SAMATVA TERMINAL · BETA</small><h1>Sign in to continue</h1><p>Open your watchlist, company filings and earnings call briefs with Google. You can connect data providers in your workspace.</p><div id="button"></div><p role="status">Loading secure sign-in…</p><a href="/" hidden>Try again</a><button type="button" data-install>Install Samatva</button></main><script src="/install.js"></script><script src="/signin.js"></script></html>`;
const signScript=`(async()=>{
const status=document.querySelector('[role=status]');
function fail(){status.textContent='Sign-in unavailable or expired. Please retry.';document.querySelector('a').hidden=false}
async function post(path,data){const r=await fetch('/api/v2/auth/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});if(!r.ok)throw Error();return r.json()}
try{
const {clientId,nonce}=await post('challenge',{});
const script=document.createElement('script');script.src='https://accounts.google.com/gsi/client';
await new Promise((ok,bad)=>{script.onload=ok;script.onerror=bad;document.head.append(script)});
google.accounts.id.initialize({client_id:clientId,nonce,auto_select:false,callback:async({credential})=>{try{status.textContent='Verifying…';await post('google',{credential});if(typeof BroadcastChannel==='function')new BroadcastChannel('samatva-account').postMessage('changed');location.reload()}catch{fail()}}});
google.accounts.id.renderButton(document.querySelector('#button'),{theme:'outline',size:'large',text:'signin_with'});status.textContent='';
setTimeout(fail,295000)
}catch{fail()}
})();`;
const broker=/^__Host-(?:samatva-kite|equora-(?:fyers|upstox))/;
const allowed=/^\/(?:|index\.html|desk|startup\.js|scope\.js|upstox-wire\.js|workspace\.bundle\.js|compute-worker\.bundle\.js|market\.bundle\.css|v2\/[\w.-]+\.(?:css|js|html)|(?:terminal-tables|reading|chart-coach|decision-review|company-research|research-lab|samatva-surface|audit|signal)\.css|(?:chunks\/[\w.-]+\.js|fonts\/[\w.-]+\.woff2|history\/[\w.-]+\.json|(?:brand|icons)\/[\w.-]+\.(?:png|svg))|manifest\.webmanifest|favicon\.svg|equora-contours\.svg|robots\.txt|share-config\.json)$/;
const common={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','X-Frame-Options':'SAMEORIGIN','X-Robots-Tag':'noindex, noarchive','Permissions-Policy':'camera=(), microphone=(), geolocation=(), payment=()','Strict-Transport-Security':'max-age=31536000'};
const deny=(code=401)=>Response.json({error:code===401?'Sign in with Google.':'Request unavailable.'},{status:code,headers:common});
export function scopeId(user,env){return createHmac('sha256',env.EQUORA_AUTH_KEY).update('workspace:'+user.sub).digest('hex').slice(0,32)}
function finish(r,scope,html=false){
 if(r.status===101)return r;
 const h=new Headers(r.headers);
 for(const [k,v] of Object.entries(common))h.set(k,v);
 const cookies=r.headers.getSetCookie?.()||r.headers.getAll?.('Set-Cookie')||[];
 if(cookies.length){
  h.delete('set-cookie');
  for(const c of cookies)h.append('Set-Cookie',broker.test(c)?c.replace('=','-'+scope+'='):c);
 }
 if(html&&r.ok&&h.get('content-type')?.includes('text/html')){
  h.delete('content-length');h.delete('content-encoding');h.delete('etag');
  return r.text().then(body=>new Response(body.replace('<head>','<head><meta name="account-scope" content="'+scope+'"><script src="/scope.js"></script>'),{headers:h}));
 }
 return new Response(r.body,{status:r.status,statusText:r.statusText,headers:h});
}
export async function guard(request,env,ctx,backend=app){
 const u=new URL(request.url),p=u.pathname,api=p.startsWith('/api/v2/'),auth=/^\/api\/v2\/auth\/(session|challenge|google|logout)$/.test(p);
 if(p==='/.well-known/assetlinks.json')return Response.json([{relation:['delegate_permission/common.handle_all_urls'],target:{namespace:'android_app',package_name:'in.samatva.terminal',sha256_cert_fingerprints:['DA:AE:DF:47:89:63:C1:46:40:01:CA:66:67:07:DC:B5:2C:5F:00:99:20:1A:6D:A1:E0:0A:AF:CA:12:B8:2B:4B']}}],{headers:{'X-Content-Type-Options':'nosniff'}});
 const android=p==='/android'||p==='/Samatva-beta.apk';
 if(p==='/signin.js')return new Response(signScript,{headers:{...common,'Content-Type':'application/javascript'}});
 if(['/sw.js','/service-worker.js','/install.js'].includes(p))return new Response(p==='/install.js'?install:worker,{headers:{...common,'Content-Type':'application/javascript; charset=utf-8'}});
 if(['/manifest.webmanifest','/icons/samatva-192.png','/icons/samatva-512.png'].includes(p))return finish(await env.ASSETS.fetch(request),'');
 if(!api&&!android&&!allowed.test(p))return deny(404);
 if((!['GET','HEAD'].includes(request.method)||request.headers.get('Upgrade'))&&request.headers.get('Origin')!==u.origin)return deny(403);
 if(auth&&p!=='/api/v2/auth/session')return finish(await backend.fetch(request,env,ctx),'');
 if(auth&&!request.headers.has('X-Samatva-Account'))return finish(await backend.fetch(request,env,ctx),'');
 const user=signedInUser(request,env);
 if(!user?.sub){
  if(request.headers.get('X-Samatva-Account'))return new Response(null,{status:401,headers:{...common,'X-Account-Changed':'1'}});
  if(p!=='/android'&&!['/','/index.html','/desk'].includes(p))return deny();
  return new Response(android?login.replace('<button type="button" data-install>Install Samatva</button>','').replace('Sign in to continue','Sign in to download the Android beta'):login,{headers:{...common,'Content-Type':'text/html; charset=utf-8','Cross-Origin-Opener-Policy':'same-origin-allow-popups','Content-Security-Policy':"default-src 'none'; manifest-src 'self'; worker-src 'self'; script-src 'self' https://accounts.google.com/gsi/; style-src 'unsafe-inline' https://accounts.google.com/gsi/; connect-src 'self' https://accounts.google.com/gsi/; frame-src https://accounts.google.com/gsi/; img-src 'self' data: https://accounts.google.com; base-uri 'none'; frame-ancestors 'none'; form-action 'none'"}});
 }
 if(p==='/android')return new Response(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Samatva Android beta</title><style>body{background:#0b111b;color:#edf0f4;margin:10vh auto;max-width:440px;padding:24px;font:16px/1.55 system-ui}strong,a{color:#ffc454}a[download]{display:block;padding:14px;background:#ffc454;color:#10151b;text-decoration:none;text-align:center;font-weight:700;border-radius:8px}small{display:block;margin:20px 0;overflow-wrap:anywhere;color:#b9c6d5}</style><img width="64" src="/icons/samatva-192.png" alt=""><p><strong>SAMATVA · ANDROID BETA</strong></p><h1>Install Samatva</h1><p>Version 1.0.0-beta.1 · Android 8 or later</p><p>This signed Android app opens your research tools in a secure browser session. Internet access and Google sign-in are required.</p><a download href="/Samatva-beta.apk">Download Android APK</a><p>Open the downloaded file and follow Android’s installation prompt. This beta is distributed outside Google Play. Keep Play Protect enabled.</p><small>APK SHA-256 · F664CD0A1DC4158193BC5FDF104A25C69A5CBFB4C7E63DCFEAB7053780BABC00</small><a href="/">Return to the web app</a></html>`,{headers:{...common,'Content-Type':'text/html; charset=utf-8','Content-Security-Policy':"default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; frame-ancestors 'none'"}});
 if(p==='/Samatva-beta.apk'){
  const apk=await env.ASSETS.fetch(request);
  if(!apk.ok)return deny(404);
  return new Response(apk.body,{status:apk.status,headers:{...common,'Content-Type':'application/vnd.android.package-archive','Content-Disposition':'attachment; filename="Samatva-beta.apk"'}});
 }
 const scope=scopeId(user,env),headers=new Headers(request.headers);
 const supplied=headers.get('X-Samatva-Account');
 if((supplied&&supplied!==scope)||(p==='/api/v2/cloud-state'&&supplied!==scope))return new Response(null,{status:409,headers:{...common,'X-Account-Changed':'1'}});
 if(p==='/api/v2/opportunity-outcome'&&request.method==='GET')return finish(await paperWindow(env,u),scope);
 if(p==='/api/v2/filing-watch'&&request.method==='GET')return finish(await filingWatch(env),scope);
 if(p==='/api/v2/market-alignment'&&request.method==='GET')return finish(Response.json({market:await alignment(env,u.searchParams.get('date'))}),scope);
 if(p==='/api/v2/filter-scoreboard'&&request.method==='GET')return finish(await serveFilterScoreboard(env,u),scope);
 if(p==='/api/v2/cloud-state'&&backend===app)return finish(await routeCloudState(request,env,u),scope);
 const cookies=(headers.get('Cookie')||'').split(';').map(c=>c.trim()).filter(Boolean).flatMap(c=>{
  const name=c.split('=')[0];
  if(!broker.test(name))return [c];
  return name.endsWith('-'+scope)?[c.replace('-'+scope+'=','=')]:[];
 });
 headers.set('Cookie',cookies.join('; '));
 const send=h=>backend.fetch(new Request(request,{headers:h}),env,ctx);
 const r=await brokerRequest({env,user,scope,request,headers,cookies,send});
 return finish(r,scope,!api);
}
export default {...app,async fetch(request,env,ctx){try{return await guard(request,env,ctx)}catch{return deny(500)}}};
