import * as acc from '/auth.js';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const read=async p=>(await acc.D.get(acc.D.ref(acc.db,p))).val();
const write=u=>acc.D.update(acc.D.ref(acc.db),u);
const names={plus:'Nova Plus',pro:'Nova Pro'};

export async function join(el){
  const s=await read('settings')||{},plans=Object.entries(s.plans||{});
  if(!plans.length||!s.pay){el.innerHTML='<h1>VIP membership</h1><p>Membership is not open yet.</p>';return}
  el.innerHTML=`<h1>VIP membership</h1>${plans.map(([k,p])=>`<h2>${names[k]}: ${esc(p.currency)} ${p.price} for ${p.days} days</h2><p>${esc(p.benefits)}</p>`).join('')}<h2>How to pay</h2><pre>${esc(s.pay)}</pre><p>Never share your PIN or card details. After paying, enter the transaction ID from your receipt.</p><form><select name="plan" aria-label="Plan">${plans.map(([k])=>`<option value="${k}">${names[k]}</option>`).join('')}</select><input name="ref" required pattern="[A-Za-z0-9]{6,30}" placeholder="Transaction ID (letters and numbers)" aria-label="Transaction ID"><button>Send for checking</button></form><output></output>`;
  const f=el.querySelector('form'),m=el.querySelector('output');
  f.onsubmit=async e=>{e.preventDefault();if(!acc.user){m.textContent='Log in first.';return}
    const k=f.elements.plan.value,p=s.plans[k],ref=f.elements.ref.value.toUpperCase(),uid=acc.user.uid,now=acc.D.serverTimestamp();
    try{await write({['payments/'+ref]:{uid,plan:k,amount:p.price,currency:p.currency,days:p.days,status:'pending',created:now},['lastPost/'+uid]:now});f.reset();m.textContent='Sent. Your membership starts after the payment is confirmed.'}
    catch{m.textContent='Not sent. That transaction ID may already be used, or wait one minute and try again.'}};
}

export async function manage(el){
  if(!acc.user||await read('admins/'+acc.user.uid)!==true){el.innerHTML='<h1>Administrators only</h1>';return}
  const s=await read('settings')||{},all=Object.entries(await read('payments')||{});
  const total={};for(const [,p] of all)if(p.status==='approved')total[p.currency]=(total[p.currency]||0)+p.amount;
  const field=(k,n,type,v)=>`<input name="${k}_${n}" type="${type}" step="any" min="0" value="${esc(v)}" placeholder="${names[k]} ${n}" aria-label="${names[k]} ${n}">`;
  el.innerHTML=`<h1>Memberships</h1><p>Confirmed revenue: ${esc(Object.entries(total).map(([c,v])=>c+' '+v.toFixed(2)).join(', ')||'none yet')}</p><h2>Payments to check</h2>${all.filter(([,p])=>p.status==='pending').map(([r,p])=>`<pre>${esc(r)}: ${names[p.plan]}, ${esc(p.currency)} ${p.amount}\nUser ${esc(p.uid)}</pre><button data-r="${esc(r)}" data-ok="1">Money received</button><button data-r="${esc(r)}">Reject</button>`).join('')||'<p>Nothing waiting.</p>'}<h2>Prices and payment details</h2><form><textarea name="pay" required placeholder="Mobile money network, number and account name" aria-label="Payment instructions">${esc(s.pay)}</textarea>${Object.keys(names).map(k=>{const p=s.plans?.[k]||{currency:'GHS',days:30};return `<h3>${names[k]}</h3>${field(k,'price','number',p.price)}${field(k,'currency','text',p.currency)}${field(k,'days','number',p.days)}${field(k,'benefits','text',p.benefits)}`}).join('')}<button>Save</button></form><output></output>`;
  const m=el.querySelector('output'),f=el.querySelector('form');
  f.onsubmit=async e=>{e.preventDefault();const v=Object.fromEntries(new FormData(f)),plans={};
    for(const k in names)if(+v[k+'_price']>0)plans[k]={price:+v[k+'_price'],currency:v[k+'_currency'].toUpperCase(),days:+v[k+'_days'],benefits:v[k+'_benefits']};
    try{await write({'settings/pay':v.pay,'settings/plans':plans});m.textContent='Saved.'}catch(x){m.textContent=x.message}};
  el.querySelectorAll('[data-r]').forEach(b=>b.onclick=async()=>{const r=b.dataset.r;
    try{const p=await read('payments/'+r);if(p.status!=='pending')return manage(el);
      const up={[`payments/${r}/status`]:b.dataset.ok?'approved':'rejected'};
      if(b.dataset.ok){const a=await read(`users/${p.uid}/account`)||{},from=a.membership===names[p.plan]?Math.max(a.expires||0,Date.now()):Date.now();up[`users/${p.uid}/account/membership`]=names[p.plan];up[`users/${p.uid}/account/expires`]=from+p.days*864e5}
      await write(up);await manage(el)}catch(x){m.textContent=x.message}});
}
