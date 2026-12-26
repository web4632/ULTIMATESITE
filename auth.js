import config from '/firebase-config.js';
const V='https://www.gstatic.com/firebasejs/10.12.2/firebase-';
export let user=null, A, D, auth, db;
export async function init(onChange){
  if(!config.apiKey)return;
  const [app,a,d]=await Promise.all(['app','auth','database'].map(m=>import(V+m+'.js')));
  const fb=app.initializeApp(config);A=a;D=d;auth=a.getAuth(fb);db=d.getDatabase(fb);
  a.onAuthStateChanged(auth,u=>{user=u;onChange()});
}
const codes='GH US GB CA IN NG KE ZA DE FR ES IT NL SE PL IE PT BE AT CH DK NO FI BR AU AE'.split(' ');
export async function accountPage(el){
  if(!auth){el.innerHTML='<h1>Accounts are not set up yet</h1><p>Add your Firebase settings to firebase-config.js. The tools work without them.</p>';return}
  const run=(form,fn)=>form.onsubmit=async e=>{e.preventDefault();const m=el.querySelector('output');m.textContent='Working…';try{m.textContent=await fn(Object.fromEntries(new FormData(form)),e.submitter?.value)}catch(x){m.textContent=x.message}};
  if(!user){
    el.innerHTML='<h1>Your account</h1><form><input name="email" type="email" required placeholder="Email" aria-label="Email"><input name="password" type="password" minlength="8" placeholder="Password (8+ characters)" aria-label="Password"><button value="in">Log in</button><button value="up">Create account</button><button value="reset">Reset password</button></form><output></output>';
    run(el.querySelector('form'),async(v,act)=>{
      if(act==='reset'){await A.sendPasswordResetEmail(auth,v.email);return 'If that email has an account, a reset link is on its way.'}
      if(!v.password)throw Error('Enter your password.');
      if(act==='up'){const c=await A.createUserWithEmailAndPassword(auth,v.email,v.password);await A.sendEmailVerification(c.user);return 'Account created. Check your email to verify it.'}
      await A.signInWithEmailAndPassword(auth,v.email,v.password);return 'Logged in.'});
    return;
  }
  const uid=user.uid,snap=await D.get(D.ref(db,'users/'+uid)),data=snap.val()||{},p=data.profile||{},names=new Intl.DisplayNames(['en'],{type:'region'});
  el.innerHTML=`<h1>Your profile</h1><p id="plan"></p><form><input name="displayName" maxlength="60" placeholder="Display name" aria-label="Display name"><input name="username" pattern="[a-z0-9_]{3,20}" placeholder="Username (a-z, 0-9, _)" aria-label="Username"><select name="country" aria-label="Country"><option value="">Country</option>${codes.map(c=>`<option value="${c}">${names.of(c)}</option>`).join('')}<option value="OTHER">Other</option></select><input name="photoURL" type="url" placeholder="Profile picture link (https)" aria-label="Profile picture link"><button>Save profile</button></form><output></output><p><button id="bye">Log out</button></p>`;
  el.querySelector('#plan').textContent=`${user.email}. Membership: ${data.account?.expires>Date.now()?data.account.membership+' until '+new Date(data.account.expires).toLocaleDateString():'Free'}`;
  const f=el.querySelector('form');for(const k of ['displayName','username','country','photoURL'])f.elements[k].value=p[k]||'';
  let old=p.username||'';
  run(f,async v=>{const up={['users/'+uid+'/profile']:v};if(v.username!==old){if(v.username)up['usernames/'+v.username]=uid;if(old)up['usernames/'+old]=null}
    try{await D.update(D.ref(db),up)}catch{throw Error('Not saved. That username may be taken, or a field is invalid.')}old=v.username;return 'Profile saved.'});
  el.querySelector('#bye').onclick=()=>A.signOut(auth);
}
