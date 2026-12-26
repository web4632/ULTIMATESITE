import tools from '/tools.js';
import * as acc from '/auth.js';
import * as vip from '/vip.js';
import * as hub from '/hub.js';
let ready;
const el=document.getElementById('view');
const pages={privacy:['Privacy policy (draft)','Files and text you put into tools are processed in your browser and are not uploaded. Submissions become public once approved. If you create an account, Google Firebase stores your email, profile, favourites and any payment references you send. Fonts and libraries load from third-party networks, which see your IP address.'],terms:['Terms of service (draft)','Tools are provided as is, without warranty. Check important results and keep copies of your files. Do not use the service unlawfully or process files you have no right to use.']};
function home(){
  el.innerHTML='<h1>Discover. Create. Connect. Compete.</h1><p>Free tools that work in your browser. Your files stay on your device.</p><input type="search" placeholder="Search tools" aria-label="Search tools"><div class="grid"></div>';
  const q=el.querySelector('input'),g=el.querySelector('.grid');
  const draw=()=>{const s=q.value.toLowerCase(),r=tools.filter(t=>(t[1]+t[2]).toLowerCase().includes(s));g.innerHTML=r.map(t=>`<a href="/tools/${t[0]}">${t[1]}<small>${t[2]}</small></a>`).join('')||'<p>No tool matches. Try a shorter word.</p>'};
  q.oninput=draw;draw();
  ready.then(hub.all).then(items=>{const tools_=draw;q.oninput=()=>{tools_();const s=q.value.toLowerCase(),r=items.filter(i=>s&&i.text.toLowerCase().includes(s));if(r.length){if(!g.querySelector('a'))g.innerHTML='';g.insertAdjacentHTML('beforeend',r.map(i=>i.html).join(''))}};q.oninput()}).catch(()=>{});
}
function tool([slug,name,cat,fields,fn]){
  el.innerHTML=`<h1>${name}</h1><p>${cat} tool</p><form>${fields}<button>Run</button><button type="button" id="fav">Save to favourites</button></form><pre role="status"></pre>`;
  const f=el.querySelector('form'),o=el.querySelector('pre');
  f.onsubmit=async e=>{e.preventDefault();o.textContent='Working…';try{const r=await fn(Object.fromEntries(new FormData(f)),f.querySelector('[type=file]')?.files,o);if(r!==null)o.textContent=r}catch(x){o.textContent='Could not finish: '+x.message}};
  el.querySelector('#fav').onclick=async()=>{if(!acc.user){o.textContent='Log in to save favourites.';return}
    try{const r=acc.D.ref(acc.db,`users/${acc.user.uid}/favorites/${slug}`),had=(await acc.D.get(r)).exists();await acc.D.set(r,had?null:true);o.textContent=had?'Removed from favourites.':'Added to favourites.'}catch(x){o.textContent=x.message}};
}
function route(){
  const p=location.pathname.slice(1),t=tools.find(t=>p==='tools/'+t[0]);
  const title=t?t[1]:p==='account'?'Your account':hub.sections[p]||pages[p]?.[0];
  document.title=title?title+' | UltimateWeb':'UltimateWeb: Discover. Create. Connect. Compete.';
  document.querySelector('[rel=canonical]').href=location.origin+location.pathname;
  if(t)tool(t);else if(p==='account')acc.accountPage(el).catch(x=>el.textContent=x.message);
  else if(hub.sections[p.split('/')[0]]||p==='admin'){const [s,id]=p.split('/');el.innerHTML='<p>Loading…</p>';ready.then(()=>{if(!acc.db)throw Error('Add your Firebase settings to use this page.');return p==='admin'?hub.admin(el):id?hub.item(el,s,id):hub.list(el,s)}).catch(x=>el.textContent=x.message)}
  else if(p==='vip'||p==='vip-admin'){document.title='VIP membership | UltimateWeb';el.innerHTML='<p>Loading…</p>';ready.then(()=>{if(!acc.db)throw Error('Add your Firebase settings to use this page.');return p==='vip'?vip.join(el):vip.manage(el)}).catch(x=>el.textContent=x.message)}
  else if(pages[p])el.innerHTML=`<h1>${pages[p][0]}</h1><p>${pages[p][1]}</p>`;else home();
}
document.addEventListener('click',e=>{const a=e.target.closest('a[href^="/"]');if(!a||e.ctrlKey||e.metaKey)return;e.preventDefault();history.pushState(null,'',a.getAttribute('href'));route()});
onpopstate=route;
ready=acc.init(()=>{document.getElementById('acct').textContent=acc.user?'Account':'Log in';if(['/account','/admin','/vip','/vip-admin'].includes(location.pathname))route()}).catch(()=>{document.getElementById('acct').textContent='Accounts unavailable'});
route();
