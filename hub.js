import * as acc from '/auth.js';
export const sections={games:'Games',trending:'Trending',freelancers:'Freelancers',jobs:'Jobs'};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const read=async p=>(await acc.D.get(acc.D.ref(acc.db,p))).val()||{};
const write=u=>acc.D.update(acc.D.ref(acc.db),u);
const newId=()=>acc.D.push(acc.D.ref(acc.db,'reports')).key;
const card=(t,id,x)=>`<a href="/${t}/${esc(id)}">${esc(x.title)}<small>${esc(x.category)}</small></a>`;
export async function all(){if(!acc.db)return[];const d=await read('public');return Object.entries(d).flatMap(([t,items])=>Object.entries(items).map(([id,x])=>({text:x.title+' '+x.category+' '+x.body,html:card(t,id,x)})))}

export async function list(el,t){
  const items=Object.entries(await read('public/'+t)).reverse();
  el.innerHTML=`<h1>${sections[t]}</h1><div class="grid">${items.map(([id,x])=>card(t,id,x)).join('')||'<p>Nothing published yet. Be the first to submit.</p>'}</div><h2>Submit for review</h2><form><input name="title" required maxlength="100" placeholder="Title or name" aria-label="Title"><input name="category" required maxlength="40" placeholder="Category (e.g. Android, PC, Design)" aria-label="Category"><textarea name="body" required maxlength="3000" placeholder="Original description" aria-label="Description"></textarea><input name="link" type="url" pattern="https://.*" maxlength="500" placeholder="Official or portfolio link (https)" aria-label="Link"><button>Submit</button></form><output></output>`;
  const f=el.querySelector('form'),m=el.querySelector('output');
  f.onsubmit=async e=>{e.preventDefault();if(!acc.user){m.textContent='Log in to submit.';return}
    try{const uid=acc.user.uid,now=acc.D.serverTimestamp();await write({[`pending/${t}/${newId()}`]:{...Object.fromEntries(new FormData(f)),owner:uid,created:now},['lastPost/'+uid]:now});f.reset();m.textContent='Sent. It appears after an administrator approves it.'}
    catch{m.textContent='Not sent. Wait one minute between submissions and check each field.'}};
}

export async function item(el,t,id){
  const x=await read(`public/${t}/${id}`);
  if(!x.title){el.innerHTML='<h1>Not found</h1><p>This item was removed or never published.</p>';return}
  document.title=x.title+' | UltimateWeb';
  el.innerHTML=`<h1>${esc(x.title)}</h1><p>${esc(x.category)}, ${new Date(x.created).toLocaleDateString()}</p><pre>${esc(x.body)}</pre>${x.link?`<p><a href="${esc(x.link)}" target="_blank" rel="noopener nofollow ugc">Visit link</a></p>`:''}<button id="share">Copy link</button><button id="report">Report</button><output></output>`;
  const m=el.querySelector('output');
  el.querySelector('#share').onclick=()=>navigator.clipboard.writeText(location.href).then(()=>m.textContent='Link copied.',()=>m.textContent='Copy the address from your browser.');
  el.querySelector('#report').onclick=async()=>{if(!acc.user){m.textContent='Log in to report.';return}try{await write({['reports/'+newId()]:{path:`${t}/${id}`,by:acc.user.uid}});m.textContent='Report sent.'}catch{m.textContent='Report not sent. Try again.'}};
}

export async function admin(el){
  const ok=acc.user&&(await acc.D.get(acc.D.ref(acc.db,'admins/'+acc.user.uid))).val()===true;
  if(!ok){el.innerHTML='<h1>Administrators only</h1><p>Log in with an administrator account.</p>';return}
  const [pending,pub,reports,users]=await Promise.all(['pending','public','reports','users'].map(read));
  const size=o=>Object.keys(o||{}).length;
  const row=(label,a,b,path,x)=>`<pre>${esc(label)}${x?'\n'+esc(x.body)+'\n'+esc(x.link):''}</pre><button data-a="${a[0]}" data-p="${esc(path)}">${a[1]}</button>${b?`<button data-a="${b[0]}" data-p="${esc(path)}">${b[1]}</button>`:''}`;
  el.innerHTML=`<h1>Admin</h1><p>Users with data: ${size(users)}. ${Object.entries(sections).map(([k,v])=>`${v}: ${size(pub[k])}`).join(', ')}.</p><h2>Waiting for approval</h2>${Object.entries(pending).flatMap(([t,o])=>Object.entries(o).map(([id,x])=>row(`${sections[t]}: ${x.title} (by ${x.owner})`,['ok','Approve'],['no','Reject'],t+'/'+id,x))).join('')||'<p>Nothing waiting.</p>'}<h2>Reports</h2>${Object.entries(reports).map(([id,r])=>`<p><a href="/${esc(r.path)}">${esc(r.path)}</a></p>`+row('Reported item',['remove','Remove item'],['dismiss','Dismiss'],id+'|'+r.path)).join('')||'<p>No reports.</p>'}<h2>Accounts</h2><input id="uid" placeholder="User ID" aria-label="User ID"><button data-a="suspend">Suspend</button><button data-a="restore">Restore</button><output></output>`;
  el.querySelectorAll('button[data-a]').forEach(b=>b.onclick=async()=>{const {a,p}=b.dataset;
    try{
      if(a==='ok'){const [t,id]=p.split('/');await write({['public/'+p]:pending[t][id],['pending/'+p]:null})}
      else if(a==='no')await write({['pending/'+p]:null});
      else if(a==='remove'){const [r,path]=p.split('|');await write({['public/'+path]:null,['reports/'+r]:null})}
      else if(a==='dismiss')await write({['reports/'+p.split('|')[0]]:null});
      else{const id=el.querySelector('#uid').value.trim();if(!/^[A-Za-z0-9]{10,}$/.test(id))throw Error('Enter a valid user ID.');await write({[`users/${id}/account/suspended`]:a==='suspend'})}
      await admin(el);
    }catch(x){el.querySelector('output').textContent=x.message}});
}
