/* Hostel Connect: members, traveller stories, ideas board, account, admin.
   Backend: Supabase (anon key only; Row Level Security enforces access). */
(function(){
'use strict';
const HC = window.HC;
const CFG = {
  url:'https://kilwaieocbvikzxqyavk.supabase.co',
  key:'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtpbHdhaWVvY2J2aWt6eHF5YXZrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQ3NDMxOTUsImV4cCI6MjExMDMxOTE5NX0._p0-eKGhqpf1hzBd3JGcl0L4Shm-bvsVh-faFhxm0pA',
  bucket:'hostelconnect-photos', domain:'members.hostelconnect.org'
};
const ROOT = document.body.dataset.root || '';
const LROOT = document.body.dataset.base !== undefined ? document.body.dataset.base : ROOT;
const T = (k,v,d) => window.HC_T ? window.HC_T(k,v,d) : d;
const $ = (s,r=document)=>r.querySelector(s);
const $$ = (s,r=document)=>Array.from(r.querySelectorAll(s));
const esc = s => String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ui = () => window.HCui;
const toast = m => ui() && ui().toast(m);
const photoUrl = p => /^assets\//.test(p) ? ROOT+p.split('/').map(encodeURIComponent).join('/') : CFG.url+'/storage/v1/object/public/'+CFG.bucket+'/'+p.split('/').map(encodeURIComponent).join('/');
const fmtDate = d => new Date(d).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});
const hostelBySlug = s => HC.hostels.find(h=>h.slug===s);
/* hostels A–Z by name (case-insensitive), used by every hostel dropdown */
const hostelsAZ = () => HC.hostels.slice().sort((a,b)=>String(a.name).localeCompare(String(b.name),'en',{sensitivity:'base',numeric:true}) || String(a.name).localeCompare(String(b.name),'en'));
const norm = s => String(s==null?'':s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const stars = n => '★'.repeat(n)+'☆'.repeat(5-n);
const errText = e => { const m=(e&&e.message)||''; if(/cooldown/i.test(m)) return 'Please wait a minute before posting again.'; if(/rate_limit/i.test(m)) return 'You have posted a lot recently. Please try again later.'; if(/sign in/i.test(m)) return 'Please sign in first.'; if(/admin only/i.test(m)) return 'Admins only.'; if(/violates|check constraint/i.test(m)) return 'Please check the length of your text and your choices.'; return 'Something went wrong. Please try again.'; };

/* ---------- Supabase (lazy loaded) ---------- */
let sbP=null;
function loadScript(src){ return new Promise((res,rej)=>{ const s=document.createElement('script'); s.src=src; s.onload=res; s.onerror=()=>rej(new Error('load '+src)); document.head.appendChild(s); }); }
function sb(){ if(!sbP) sbP = loadScript(ROOT+'assets/vendor/supabase/supabase.js?v=2').then(()=>window.supabase.createClient(CFG.url,CFG.key,{auth:{storageKey:'hc-auth',persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}})); return sbP; }
async function rpc(name,args){ const c=await sb(); const {data,error}=await c.rpc(name,args||{}); if(error) throw error; return data; }
async function fn(name,body,withAuth){
  const c=await sb(); let token=CFG.key;
  if(withAuth){ const {data}=await c.auth.getSession(); if(data.session) token=data.session.access_token; }
  const r=await fetch(CFG.url+'/functions/v1/'+name,{method:'POST',headers:{'Content-Type':'application/json',apikey:CFG.key,Authorization:'Bearer '+token},body:JSON.stringify(body)});
  let j={}; try{ j=await r.json(); }catch(e){}
  if(!r.ok) throw new Error(j.error||'Request failed'); return j;
}

/* ---------- auth state ---------- */
const A = {user:null, profile:null, ready:false, cbs:[]};
const memberEmail = u => u.toLowerCase()+'@'+CFG.domain;
const USER_RE = /^[A-Za-z0-9_.]{3,20}$/;
function onAuth(cb){ A.cbs.push(cb); if(A.ready) cb(A); }
function emit(){ A.cbs.forEach(cb=>{ try{cb(A);}catch(e){console.error(e);} }); }
async function loadProfile(){ try{ A.profile = await rpc('hc_my_profile'); }catch(e){ A.profile=null; } try{ if(A.profile) localStorage.setItem('hc-me',JSON.stringify({u:A.profile.username})); else localStorage.removeItem('hc-me'); }catch(e){} }
async function initAuth(){
  paintAuth();
  const back = /(^|[#&?])(access_token|error_description|error_code)=/.test(location.hash+location.search);
  A.callbackError = back ? callbackError() : '';
  if(localStorage.getItem('hc-auth') || back){
    try{ const c=await sb(); const {data}=await c.auth.getSession(); if(data.session){ A.user=data.session.user; await loadProfile(); } }catch(e){}
    try{ (await sb()).auth.onAuthStateChange((ev,sess)=>{ if(ev==='SIGNED_OUT'){ A.user=null; A.profile=null; paintAuth(); emit(); } else if(sess&&sess.user&&(!A.user||A.user.id!==sess.user.id)){ A.user=sess.user; loadProfile().then(()=>{ paintAuth(); emit(); maybeOnboard(); }); } }); }catch(e){}
  }
  A.ready=true; paintAuth(); emit();
  if(A.callbackError){ cleanUrl(); setTimeout(()=>{ toast(A.callbackError); },400); }
  maybeOnboard();
}
async function signInUser(username,password){
  if(!USER_RE.test(username)) throw new Error('Wrong username or password.');
  const c=await sb(); const {data,error}=await c.auth.signInWithPassword({email:memberEmail(username),password});
  if(error||!data.user) throw new Error('Wrong username or password.');
  A.user=data.user; await loadProfile();
  if(!A.profile){ await c.auth.signOut(); A.user=null; throw new Error('Wrong username or password.'); }
  paintAuth(); emit(); return A.profile;
}
async function signInEmail(email,password){
  const c=await sb(); const {data,error}=await c.auth.signInWithPassword({email,password});
  if(error||!data.user) throw new Error('Wrong email or password.');
  A.user=data.user; await loadProfile(); paintAuth(); emit(); return data.user;
}
async function signOut(){ try{ const c=await sb(); await c.auth.signOut(); }catch(e){} A.user=null; A.profile=null; try{localStorage.removeItem('hc-me');}catch(e){} paintAuth(); emit(); }
/* ---------- Google and email sign-in ---------- */
const SITE_HOSTS=['hostelconnect.org','www.hostelconnect.org'];
function returnUrl(){ // the page the person was on, on hostelconnect.org (hash dropped: tabs use it)
  const host=SITE_HOSTS.includes(location.hostname)?location.hostname:'hostelconnect.org';
  return 'https://'+host+location.pathname+location.search;
}
function callbackError(){
  const q=new URLSearchParams((location.hash||'').replace(/^#/,'')+'&'+(location.search||'').replace(/^\?/,''));
  const code=q.get('error_code')||'', desc=(q.get('error_description')||'').replace(/\+/g,' '), err=q.get('error')||'';
  if(!err && !code && !desc) return '';
  if(/expired|otp_expired/i.test(code+' '+desc)) return 'That sign-in link has expired or was already used. Please ask for a new one.';
  if(/access_denied/i.test(err)) return 'Sign-in was cancelled.';
  return 'Sign-in did not finish. Please try again.';
}
function cleanUrl(){ try{ history.replaceState(null,'',location.pathname+location.search); }catch(e){} }
function friendlyAuthError(e,kind){
  const m=((e&&(e.message||e.error_description))||'')+' '+((e&&e.code)||''); const st=e&&e.status;
  if(/provider is not enabled|unsupported provider|provider.*disabled/i.test(m)) return kind==='google'?'Google sign-in is not switched on yet. Please use email for now, or try again later.':'This sign-in method is not available yet.';
  if(/redirect/i.test(m) && /not allowed|invalid/i.test(m)) return 'Sign-in is not allowed from this address yet. Please try again from hostelconnect.org.';
  if(/rate limit|too many|over_email_send_rate_limit|429/i.test(m) || st===429) return 'Too many attempts. Please wait a few minutes and try again.';
  if(/invalid.*email|email.*invalid|unable to validate email/i.test(m)) return 'Please enter a valid email address.';
  if(/signups not allowed|signup_disabled/i.test(m)) return 'New sign-ups are paused right now. Please try again later.';
  if(/failed to fetch|networkerror|load failed/i.test(m)) return 'Could not reach the sign-in service. Check your connection and try again.';
  if(/smtp|error sending|email.*send/i.test(m)) return 'We could not send the email right now. Please try again in a few minutes.';
  return 'Something went wrong. Please try again.';
}
const EMAIL_RE=/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
async function googleSignIn(){
  const c=await sb();
  const {data,error}=await c.auth.signInWithOAuth({provider:'google',options:{redirectTo:returnUrl(),skipBrowserRedirect:true,queryParams:{prompt:'select_account'}}});
  if(error) throw error;
  if(!data||!data.url) throw new Error('no url');
  // make sure the provider is really available before leaving the page, so a disabled provider shows a friendly message
  try{ const r=await fetch(data.url,{method:'GET',redirect:'manual'}); if(r.type!=='opaque' && r.status>=400){ let j={}; try{ j=await r.json(); }catch(x){} const er=new Error(j.msg||j.error_description||j.message||('HTTP '+r.status)); er.status=r.status; throw er; } }catch(e){ if(e && e.status) throw e; }
  location.assign(data.url);
}
async function emailLinkSignIn(email){
  const c=await sb();
  const {error}=await c.auth.signInWithOtp({email,options:{emailRedirectTo:returnUrl(),shouldCreateUser:true}});
  if(error) throw error;
}

/* ---------- onboarding for first-time Google / email users ---------- */
const OWNER_EMAIL='ianjameslaird@gmail.com';
function needsOnboarding(){ return !!(A.user && !A.profile && !/@members\.hostelconnect\.org$/i.test(A.user.email||'') && (A.user.email||'').toLowerCase()!==OWNER_EMAIL); }
function googleName(){ const m=(A.user&&A.user.user_metadata)||{}; let n=m.full_name||m.name||[m.given_name,m.family_name].filter(Boolean).join(' ')||''; n=String(n).trim().slice(0,40); return n; }
let onboardingShown=false;
function maybeOnboard(){ if(!A.ready||!needsOnboarding()||onboardingShown) return; if(document.body.dataset.page==='admin') return; onboardingShown=true; onboardingModal(); }
function onboardingModal(){
  const html=`<h3>Welcome! Finish setting up</h3><p class="muted small">Choose how you appear on Hostel Connect. Your email address is never shown.</p>
  <form id="obf" novalidate>
   <div class="field"><label for="ou">Username</label><input id="ou" autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="20" required placeholder="3 to 20 letters, numbers, _ or ."><div class="hint" id="ou-h"></div></div>
   <div class="field"><label for="od">Display name <span class="muted small">(shown on your posts)</span></label><input id="od" maxlength="40" autocomplete="nickname" value="${esc(googleName())}"></div>
   <div class="field"><label>Home country <span class="muted small">(optional)</span></label><div id="oc"></div></div>
   <label class="check"><input type="checkbox" id="oa" required>I agree to the <a href="${LROOT}terms.html" target="_blank" rel="noopener">Terms</a> and <a href="${LROOT}privacy.html" target="_blank" rel="noopener">Privacy Policy</a> and I am 18 or over.</label>
   <div class="err" id="oe" role="alert"></div>
   <div class="row"><button class="btn" type="submit" id="osub">Create my profile</button><button class="btn ghost" type="button" id="ocancel">Cancel and sign out</button></div>
  </form>`;
  ui().modal(html,sh=>{
    const cp=countryPicker($('#oc',sh),{placeholder:'Select a country'}); const ou=$('#ou',sh); ou.focus();
    ou.onblur=async()=>{ const v=ou.value.trim(); const h=$('#ou-h',sh); if(!v){h.textContent='';return;} if(!USER_RE.test(v)){ h.textContent='3 to 20 characters: letters, numbers, underscore or dot.'; h.className='hint bad'; return; } try{ const ok=await rpc('hc_username_available',{p_username:v}); h.textContent=ok?'\u2713 Available':'That username is taken.'; h.className='hint '+(ok?'good':'bad'); }catch(e){} };
    $('#ocancel',sh).onclick=async()=>{ ui().closeModal(); onboardingShown=false; await signOut(); toast('Signed out. You can finish setting up next time you sign in.'); };
    $('#obf',sh).onsubmit=async e=>{ e.preventDefault(); const err=$('#oe',sh); err.textContent=''; const u=ou.value.trim(); const btn=$('#osub',sh);
      if(!USER_RE.test(u)){ err.textContent='Username must be 3 to 20 characters: letters, numbers, underscore or dot.'; return; }
      if(!$('#oa',sh).checked){ err.textContent='Please tick the box to agree to the Terms and Privacy Policy.'; return; }
      btn.disabled=true; btn.textContent='One moment\u2026';
      try{ await rpc('hc_complete_signup',{p_username:u,p_display:$('#od',sh).value.trim(),p_country:cp.get()||'',p_agree:true});
        await loadProfile(); if(!A.profile) throw new Error('profile missing');
        paintAuth(); ui().closeModal(); onboardingShown=false; toast('Welcome to Hostel Connect, '+A.profile.username+'!'); emit();
        if(/account/.test(document.body.dataset.page)) location.reload();
      }catch(ex){ const m=(ex&&ex.message)||''; err.textContent=/username taken/i.test(m)?'That username is taken. Please choose another.':/username reserved/i.test(m)?'That username is reserved. Please choose another.':/username format/i.test(m)?'Username must be 3 to 20 characters: letters, numbers, underscore or dot.':/too many/i.test(m)?'Too many sign-ups right now. Please try again later.':/not available for this account/i.test(m)?'This account cannot create a member profile here.':'Could not create your profile. Please try again.'; btn.disabled=false; btn.textContent='Create my profile'; }
    };
  });
}

function paintAuth(){
  const el=$('#auth-area'); if(!el) return;
  let name=A.profile&&A.profile.username; if(!name&&!A.ready){ try{ const m=JSON.parse(localStorage.getItem('hc-me')||'null'); if(m) name=m.u; }catch(e){} }
  el.innerHTML = name ? `<a class="btn sm ghost" href="${LROOT}account.html" aria-label="Your account">🙂 ${esc(name)}</a>`
    : (A.user && needsOnboarding()) ? `<button class="btn sm" type="button" data-onboard>Finish setup</button>`
    : `<button class="btn sm ghost" type="button" data-auth="in">${T('signIn',null,'Sign in')}</button><button class="btn sm" type="button" data-auth="up">${T('join',null,'Join')}</button>`;
}
document.addEventListener('click',e=>{ const ob=e.target.closest('[data-onboard]'); if(ob){ e.preventDefault(); onboardingShown=true; onboardingModal(); return; } const b=e.target.closest('[data-auth]'); if(b){ e.preventDefault(); authModal(b.dataset.auth==='up'?'up':'in'); } const so=e.target.closest('[data-signout]'); if(so){ e.preventDefault(); signOut().then(()=>{ toast('Signed out.'); if(/account|admin/.test(document.body.dataset.page)) location.reload(); }); } });

/* ---------- country picker (searchable, all 249 countries with flags) ---------- */
function countryPicker(host,o){
  o=o||{}; let value=o.value||''; const counts=o.counts||{};
  host.classList.add('cpick');
  host.innerHTML=`<button type="button" class="cpick-btn" aria-haspopup="listbox" aria-expanded="false"><span class="cpick-val"></span><span aria-hidden="true">▾</span></button>
  <div class="cpick-panel" hidden><input type="search" class="cpick-q" placeholder="Search countries" aria-label="Search countries" autocomplete="off"><ul class="cpick-list" role="listbox" tabindex="-1"></ul></div>`;
  const btn=$('.cpick-btn',host), panel=$('.cpick-panel',host), q=$('.cpick-q',host), list=$('.cpick-list',host), val=$('.cpick-val',host);
  const label=()=> value? `${HC.countryFlag(value)} ${esc(HC.countryName(value))}` : esc(o.allLabel||o.placeholder||'Select a country');
  function paintVal(){ val.innerHTML=label()+(value&&counts[value]?` <span class="cpick-n">${counts[value]}</span>`:''); }
  let active=-1;
  function items(){ const t=q.value.trim().toLowerCase(); let l=HC.countries.filter(c=>!t||c[1].toLowerCase().includes(t)||c[0].toLowerCase()===t);
    const pre=[]; if(o.allLabel && !t) pre.push(['','🌍', o.allLabel]); return pre.concat(l.map(c=>[c[0],c[2],c[1]])); }
  function paintList(){ const its=items(); active=its.findIndex(i=>i[0]===value); if(active<0) active=0;
    list.innerHTML=its.map((i,k)=>`<li role="option" id="cp-${k}" data-code="${i[0]}" aria-selected="${i[0]===value}" class="${k===active?'on':''}"><span>${i[1]} ${esc(i[2])}</span>${counts[i[0]]?`<span class="cpick-n">${counts[i[0]]}</span>`:''}</li>`).join('')||'<li class="cpick-none">No match</li>'; }
  function open(){ panel.hidden=false; btn.setAttribute('aria-expanded','true'); q.value=''; paintList(); q.focus(); const on=$('.on',list); if(on) list.scrollTop=on.offsetTop-60; }
  function close(){ panel.hidden=true; btn.setAttribute('aria-expanded','false'); }
  function pick(code){ value=code; paintVal(); close(); btn.focus(); if(o.onChange) o.onChange(code); }
  btn.onclick=()=>panel.hidden?open():close();
  q.oninput=paintList;
  q.onkeydown=e=>{ const lis=$$('li[data-code]',list); if(e.key==='ArrowDown'||e.key==='ArrowUp'){ e.preventDefault(); active=Math.max(0,Math.min(lis.length-1,active+(e.key==='ArrowDown'?1:-1))); lis.forEach((l,k)=>l.classList.toggle('on',k===active)); if(lis[active]) lis[active].scrollIntoView({block:'nearest'}); }
    else if(e.key==='Enter'){ e.preventDefault(); if(lis[active]) pick(lis[active].dataset.code); } else if(e.key==='Escape'){ e.stopPropagation(); close(); btn.focus(); } };
  list.onclick=e=>{ const li=e.target.closest('li[data-code]'); if(li) pick(li.dataset.code); };
  document.addEventListener('click',e=>{ if(!host.contains(e.target)) close(); });
  paintVal();
  return { get:()=>value, set:v=>{ value=v||''; paintVal(); }, setCounts:c=>{ Object.assign(counts,c); paintVal(); } };
}

/* ---------- photos: resize in the browser, upload to the public bucket ---------- */
async function shrink(file){
  if(!/^image\/(jpeg|png|webp)$/.test(file.type)) throw new Error('Photos must be JPG, PNG or WebP.');
  const url=URL.createObjectURL(file); const img=await new Promise((res,rej)=>{ const i=new Image(); i.onload=()=>res(i); i.onerror=()=>rej(new Error('Could not read that photo.')); i.src=url; });
  const max=1600, sc=Math.min(1,max/Math.max(img.width,img.height)); const cv=document.createElement('canvas'); cv.width=Math.round(img.width*sc); cv.height=Math.round(img.height*sc);
  cv.getContext('2d').drawImage(img,0,0,cv.width,cv.height); URL.revokeObjectURL(url);
  for(const q of [.85,.7,.55]){ const b=await new Promise(r=>cv.toBlob(r,'image/webp',q)); if(b&&b.size<=5*1024*1024) return b; }
  throw new Error('That photo is too large. Try a smaller one (5 MB max).');
}
async function uploadBlob(blob){ const c=await sb(); const path=A.user.id+'/'+(crypto.randomUUID?crypto.randomUUID():String(Date.now())+Math.random().toString(16).slice(2))+'.webp'; const {error}=await c.storage.from(CFG.bucket).upload(path,blob,{contentType:'image/webp',upsert:false}); if(error) throw new Error('Photo upload failed. Please try again.'); return path; }
function photoPicker(host,max){
  const files=[]; host.innerHTML=`<label class="btn sm ghost" for="${host.id}-in">📷 Add photos (up to ${max})</label><input type="file" id="${host.id}-in" accept="image/jpeg,image/png,image/webp" multiple class="vh"><div class="thumbs" aria-live="polite"></div><div class="hint">JPG, PNG or WebP, resized in your browser, 5 MB max each.</div>`;
  const inp=$('input',host), th=$('.thumbs',host);
  function paint(){ th.innerHTML=files.map((f,i)=>`<div class="th"><img src="${f.prev}" alt="Selected photo ${i+1}"><button type="button" data-x="${i}" aria-label="Remove photo ${i+1}">✕</button></div>`).join(''); }
  inp.onchange=async()=>{ for(const f of Array.from(inp.files)){ if(files.length>=max){ toast('Up to '+max+' photos.'); break; } try{ const b=await shrink(f); files.push({blob:b,prev:URL.createObjectURL(b)}); }catch(e){ toast(e.message); } } inp.value=''; paint(); };
  th.onclick=e=>{ const x=e.target.closest('[data-x]'); if(x){ files.splice(+x.dataset.x,1); paint(); } };
  return { blobs:()=>files.map(f=>f.blob), count:()=>files.length };
}
let lbList=[], lbIdx=0;
function lightbox(src,alt,list,idx){
  lbList=list&&list.length?list:[{src,alt}]; lbIdx=idx||0;
  const multi=lbList.length>1;
  ui().modal(`<div class="lbwrap"><img src="${esc(lbList[lbIdx].src)}" alt="${esc(lbList[lbIdx].alt||'')}" class="lbimg" id="lbimg"><p class="lbcap small" id="lbcap"></p>
  <div class="row" style="margin-top:10px;justify-content:center">${multi?'<button class="btn sm ghost" id="lbprev" type="button" aria-label="Previous photo">‹ Previous</button><span class="small muted" id="lbpos" aria-live="polite"></span><button class="btn sm ghost" id="lbnext" type="button" aria-label="Next photo">Next ›</button>':''}<button class="btn sm ghost" data-close type="button">Close</button></div></div>`,sh=>{
    $('[data-close]',sh).onclick=ui().closeModal;
    const show=i=>{ lbIdx=(i+lbList.length)%lbList.length; const it=lbList[lbIdx]; const im=$('#lbimg',sh); im.src=it.src; im.alt=it.alt||''; $('#lbcap',sh).textContent=it.alt||''; const pos=$('#lbpos',sh); if(pos) pos.textContent=(lbIdx+1)+' / '+lbList.length; };
    if(multi){ $('#lbprev',sh).onclick=()=>show(lbIdx-1); $('#lbnext',sh).onclick=()=>show(lbIdx+1);
      sh.addEventListener('keydown',e=>{ if(e.key==='ArrowLeft') show(lbIdx-1); if(e.key==='ArrowRight') show(lbIdx+1); }); }
    show(lbIdx);
  });
}
function galleryOf(a){ // all lightbox links in the same gallery group
  const g=a.closest('[data-lbg]'); if(!g) return {list:null,idx:0};
  const as=Array.from(g.querySelectorAll('[data-lb]'));
  return {list:as.map(x=>({src:x.dataset.lb,alt:x.dataset.alt||''})),idx:Math.max(0,as.indexOf(a))};
}
document.addEventListener('click',e=>{ const a=e.target.closest('[data-lb]'); if(a){ e.preventDefault(); const g=galleryOf(a); lightbox(a.dataset.lb,a.dataset.alt,g.list,g.idx); } });

/* ---------- avatars ---------- */
const COLORS=['#5B4BFF','#2EE6A6','#FF6B9D','#4CC9F0','#FFC93C'];
function avatarHtml(m,sz){ sz=sz||36; if(m.avatar_path) return `<img class="mav" src="${photoUrl(m.avatar_path)}" width="${sz}" height="${sz}" alt="" loading="lazy">`;
  const n=(m.display_name||m.username||'?').trim(); let h=0; for(const ch of (m.username||n)) h=(h*31+ch.charCodeAt(0))%997; return `<span class="mav ini" style="width:${sz}px;height:${sz}px;background:${COLORS[h%COLORS.length]};font-size:${Math.round(sz*.45)}px" aria-hidden="true">${esc(n[0].toUpperCase())}</span>`; }
const flagOf = c => c? `<span title="${esc(HC.countryName(c))}">${HC.countryFlag(c)}</span>`:'';

/* ---------- sign-in panel (Google, email link, username) used by the modal and account page ---------- */
const G_ICON='<svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.2C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.7 6c4.5-4.2 6.9-10.3 6.9-17.7z"/><path fill="#FBBC05" d="M10.5 28.6A14.5 14.5 0 0 1 9.7 24c0-1.6.3-3.1.8-4.6l-7.9-6.2A24 24 0 0 0 0 24c0 3.9.9 7.5 2.6 10.8l7.9-6.2z"/><path fill="#34A853" d="M24 48c6.3 0 11.6-2.1 15.5-5.8l-7.7-6c-2.1 1.4-4.8 2.3-7.8 2.3-6.3 0-11.6-4.1-13.5-9.9l-7.9 6.2C6.5 42.6 14.6 48 24 48z"/></svg>';
function signinPanel(host,o){
  o=o||{}; let view='main', sentTo='';
  const done=()=>{ if(o.onDone) o.onDone(); };
  function main(){
    host.innerHTML=`<div class="signin-panel">
    ${o.title===false?'':`<h2 class="sp-title">${esc(o.title||'Sign in or join')}</h2>`}
    <p class="muted small">Use Google or your email. New here? You will pick a username next. Your email is never shown publicly.</p>
    <button class="btn google-btn" type="button" id="gbtn">${G_ICON}<span>Continue with Google</span></button>
    <div class="sp-or"><span>or</span></div>
    <form id="emf" novalidate>
      <div class="field"><label for="emem">Email address</label><input id="emem" type="email" autocomplete="email" inputmode="email" placeholder="you@example.com" required></div>
      <button class="btn sun sp-full" type="submit" id="embtn">Continue with email</button>
      <p class="hint">We email you a sign-in link. No password needed.</p>
    </form>
    <div class="err" id="sperr" role="alert"></div>
    <details class="sp-user"><summary>Sign in with username</summary>
      <form id="unf" novalidate>
        <div class="field"><label for="au">Username</label><input id="au" autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="20" required></div>
        <div class="field"><label for="ap">Password</label><input id="ap" type="password" autocomplete="current-password" maxlength="72" required></div>
        <div class="err" id="unerr" role="alert"></div>
        <button class="btn ghost sm" type="submit" id="unbtn">Sign in</button>
        <p class="hint">For members who joined with a username and password.</p>
      </form>
    </details>
    <p class="hint">By continuing you agree to the <a href="${LROOT}terms.html" target="_blank" rel="noopener">Terms</a> and <a href="${LROOT}privacy.html" target="_blank" rel="noopener">Privacy Policy</a>. Hostel Connect is 18+.</p>
    ${o.modal?'<div class="row" style="margin-top:6px"><button class="btn ghost sm" type="button" data-close>Cancel</button></div>':''}</div>`;
    if(o.modal) $('[data-close]',host).onclick=ui().closeModal;
    const err=$('#sperr',host);
    $('#gbtn',host).onclick=async()=>{ err.textContent=''; const b=$('#gbtn',host); b.disabled=true; b.querySelector('span').textContent='Connecting to Google…';
      try{ await googleSignIn(); }catch(ex){ err.textContent=friendlyAuthError(ex,'google'); b.disabled=false; b.querySelector('span').textContent='Continue with Google'; } };
    $('#emf',host).onsubmit=async e=>{ e.preventDefault(); err.textContent=''; const em=$('#emem',host).value.trim();
      if(!EMAIL_RE.test(em) || em.length>254){ err.textContent='Please enter a valid email address.'; return; }
      const b=$('#embtn',host); b.disabled=true; b.textContent='Sending…';
      try{ await emailLinkSignIn(em); sentTo=em; sent(); }
      catch(ex){ err.textContent=friendlyAuthError(ex,'email'); b.disabled=false; b.textContent='Continue with email'; } };
    $('#unf',host).onsubmit=async e=>{ e.preventDefault(); const ue=$('#unerr',host); ue.textContent=''; const u=$('#au',host).value.trim(), p=$('#ap',host).value; const b=$('#unbtn',host);
      if(!USER_RE.test(u) || !p){ ue.textContent='Wrong username or password.'; return; }
      b.disabled=true; b.textContent='One moment…';
      try{ await signInUser(u,p); toast('Signed in. Welcome back!'); if(o.modal) ui().closeModal(); done(); }
      catch(ex){ ue.textContent=ex.message||'Wrong username or password.'; b.disabled=false; b.textContent='Sign in'; } };
  }
  function sent(){
    host.innerHTML=`<div class="signin-panel sp-sent"><div class="big" aria-hidden="true">📬</div><h2 class="sp-title">Check your inbox</h2>
      <p>We sent a sign-in link to <b>${esc(sentTo)}</b>. Open it on this device to finish signing in. The link can take a minute to arrive, so check your spam folder too.</p>
      <div class="err" id="rserr" role="alert"></div>
      <div class="row" style="justify-content:center"><button class="btn ghost sm" type="button" id="resend">Send again</button><button class="btn ghost sm" type="button" id="other">Use a different email</button></div></div>`;
    $('#other',host).onclick=()=>main();
    $('#resend',host).onclick=async()=>{ const b=$('#resend',host), er=$('#rserr',host); er.textContent=''; b.disabled=true; b.textContent='Sending…';
      try{ await emailLinkSignIn(sentTo); b.textContent='Sent'; toast('Sign-in link sent again.'); setTimeout(()=>{ b.disabled=false; b.textContent='Send again'; },20000); }
      catch(ex){ er.textContent=friendlyAuthError(ex,'email'); b.disabled=false; b.textContent='Send again'; } };
  }
  main();
}
function authModal(mode,done){
  if(A.user && needsOnboarding()){ onboardingShown=true; onboardingModal(); return; }
  ui().modal('<div id="authwrap"></div>',sh=>{ signinPanel($('#authwrap',sh),{modal:true,onDone:()=>{ if(done) done(); }}); });
}
function requireAuth(done,msg){ if(A.profile) return done(); authModal('in',()=>done()); if(msg) setTimeout(()=>toast(msg),50); }

/* ---------- stories ---------- */
function storyCard(s,o){ o=o||{}; const h=hostelBySlug(s.hostel_slug);
  return `<article class="card story"><header class="row" style="gap:10px;align-items:center">${avatarHtml(s,40)}<div style="min-width:0"><b><a href="${LROOT}member.html?u=${encodeURIComponent(s.username)}">${esc(s.display_name)}</a></b> ${flagOf(s.home_country)} <span class="muted small">@${esc(s.username)}</span><div class="small muted">${fmtDate(s.created_at)}${!o.noHostel&&h?` · <a href="${LROOT}h/${h.slug}.html#stories">${esc(h.name)}</a>`:''}</div></div><span class="stars" role="img" aria-label="${s.rating} out of 5 stars">${stars(s.rating)}</span></header>
  <p class="sbody">${esc(s.body).replace(/\n/g,'<br>')}</p>
  ${(s.photos&&s.photos.length)?`<div class="sphotos" data-lbg>${s.photos.map((p,i)=>`<a href="${photoUrl(p)}" data-lb="${photoUrl(p)}" data-alt="Photo ${i+1} from ${esc(s.display_name)}'s story${h?' about '+esc(h.name):''}"><img src="${photoUrl(p)}" alt="Traveller photo ${i+1}" loading="lazy" width="160" height="120"></a>`).join('')}</div>`:''}
  <section class="scomments" data-comments="${esc(s.id)}" data-story-user="${esc(s.username)}" aria-label="${esc(T('commentsAria',null,'Questions & comments'))}"><p class="small muted" style="margin:0">${esc(T('commentsLoading',null,'Loading comments…'))}</p></section></article>`; }

/* ---------- questions & comments under stories ---------- */
const CM = {byStory:{}, loaded:new Set(), failed:false};
function cmTitle(n){ return T('commentsTitle',{n},'Questions & comments ({n})'); }
function cmItem(c, storyUser){
  const me=A.profile; const canDel=!!me && (me.role==='admin' || me.username===c.username || me.username===storyUser);
  return `<li class="scm" data-cid="${esc(c.id)}">${avatarHtml(c,28)}<div class="scm-body"><div class="scm-head"><b><a href="${LROOT}member.html?u=${encodeURIComponent(c.username)}">${esc(c.display_name)}</a></b> ${flagOf(c.home_country)}${c.is_admin?` <span class="chip sun scm-admin">${esc(T('adminBadge',null,'Admin'))}</span>`:''} <span class="small muted">· ${esc(fmtDate(c.created_at))}</span>${canDel?` <button type="button" class="scm-del small" data-del-comment="${esc(c.id)}">${esc(T('commentDelete',null,'Delete'))}</button>`:''}</div><p class="scm-text">${esc(c.body).replace(/\n/g,'<br>')}</p></div></li>`;
}
function cmForm(storyId){
  if(!A.ready) return '';
  if(!A.profile) return `<p class="small scm-signin"><a href="${LROOT}account.html" data-comment-signin>${esc(T('commentSignIn',null,'Sign in to ask a question'))}</a></p>`;
  return `<form class="scm-form" data-comment-form="${esc(storyId)}" novalidate><label class="vh" for="cm-${esc(storyId)}">${esc(T('commentPh',null,'Ask a question or leave a comment…'))}</label><textarea id="cm-${esc(storyId)}" rows="2" maxlength="1000" placeholder="${esc(T('commentPh',null,'Ask a question or leave a comment…'))}" required></textarea>
  <div class="vh" aria-hidden="true"><input tabindex="-1" autocomplete="off" data-hp></div>
  <div class="row" style="gap:8px;align-items:center;margin-top:6px"><button class="btn sm" type="submit">${esc(T('commentPost',null,'Post comment'))}</button><span class="err small" role="alert" data-cm-err></span></div></form>`;
}
function paintCommentBox(box){
  const id=box.dataset.comments, storyUser=box.dataset.storyUser;
  if(!CM.loaded.has(id)){ return; }
  const list=CM.byStory[id]||[];
  const draft=($('textarea',box)||{}).value||'';
  box.innerHTML=`<h4 class="scm-title">${esc(cmTitle(list.length))}</h4>`+(CM.failed?`<p class="small muted">${esc(T('commentsErr',null,'Comments could not be loaded right now.'))}</p>`:'')+(list.length?`<ul class="scm-list">${list.map(c=>cmItem(c,storyUser)).join('')}</ul>`:(CM.failed?'':`<p class="small muted scm-none">${esc(T('commentsNone',null,'No questions or comments yet. Be the first to ask.'))}</p>`))+cmForm(id);
  const ta=$('textarea',box); if(ta&&draft) ta.value=draft;
}
function paintAllComments(){ $$('[data-comments]').forEach(paintCommentBox); }
async function loadComments(scope){
  const boxes=$$('[data-comments]',scope||document).filter(b=>!CM.loaded.has(b.dataset.comments));
  if(!boxes.length){ paintAllComments(); return; }
  const ids=[...new Set(boxes.map(b=>b.dataset.comments))];
  try{ const rows=await rpc('hc_list_story_comments',{p_story_ids:ids}); ids.forEach(id=>{ CM.byStory[id]=[]; CM.loaded.add(id); });
    (rows||[]).forEach(c=>{ (CM.byStory[c.story_id]=CM.byStory[c.story_id]||[]).push(c); }); CM.failed=false; }
  catch(e){ ids.forEach(id=>{ CM.byStory[id]=[]; CM.loaded.add(id); }); CM.failed=true; }
  boxes.forEach(paintCommentBox);
}
async function reloadComments(id){
  try{ const rows=await rpc('hc_list_story_comments',{p_story_ids:[id]}); CM.byStory[id]=rows||[]; CM.loaded.add(id); CM.failed=false; }catch(e){}
  $$('[data-comments]').filter(b=>b.dataset.comments===id).forEach(paintCommentBox);
}
document.addEventListener('submit',async e=>{
  const f=e.target.closest('[data-comment-form]'); if(!f) return; e.preventDefault();
  const id=f.dataset.commentForm, ta=$('textarea',f), err=$('[data-cm-err]',f), btn=$('button[type=submit]',f); const body=ta.value.trim(); err.textContent='';
  if(!body){ err.textContent=T('commentEmpty',null,'Please write a question or comment.'); return; }
  if(!A.profile){ requireAuth(()=>{}); return; }
  btn.disabled=true; btn.textContent=T('posting',null,'Posting…');
  try{ await rpc('hc_post_story_comment',{p_story:id,p_body:body,p_hp:($('[data-hp]',f)||{}).value||''}); ta.value=''; await reloadComments(id); toast(T('commentPosted',null,'Thanks! Your comment is posted.')); }
  catch(ex){ err.textContent=errText(ex); btn.disabled=false; btn.textContent=T('commentPost',null,'Post comment'); }
});
document.addEventListener('click',async e=>{
  const d=e.target.closest('[data-del-comment]'); if(!d) return; e.preventDefault();
  if(!confirm(T('commentDeleteConfirm',null,'Delete this comment?'))) return;
  const box=d.closest('[data-comments]'); d.disabled=true;
  try{ await rpc('hc_delete_story_comment',{p_id:d.dataset.delComment}); await reloadComments(box.dataset.comments); }catch(ex){ d.disabled=false; toast(errText(ex)); }
});
onAuth(()=>paintAllComments());

async function listStories(el,o){ o=o||{}; el.innerHTML='<p class="muted">Loading stories…</p>'; let off=0; const lim=o.limit||10;
  async function more(first){ try{ const rows=await rpc('hc_list_stories',{p_hostel:o.hostel||null,p_member:o.member||null,p_limit:lim,p_offset:off}); off+=rows.length;
      if(first) el.innerHTML=''; el.insertAdjacentHTML('beforeend',rows.map(s=>storyCard(s,o)).join('')); loadComments(el); const old=$('.morebtn',el); if(old) old.remove();
      if(rows.length===lim) el.insertAdjacentHTML('beforeend','<div class="center"><button class="btn ghost morebtn" type="button">'+T('loadMore',null,'Load more')+'</button></div>');
      if(first&&!rows.length) el.innerHTML=`<div class="empty card">${o.empty||'No stories yet. Be the first to share one!'}</div>`;
      const mb=$('.morebtn',el); if(mb) mb.onclick=()=>more(false);
    }catch(e){ el.innerHTML='<div class="empty card">Stories could not be loaded right now. Please try again later.</div>'; } }
  await more(true); }
/* stories page: load every approved story once, then filter client-side (hostel filter + search) */
let allStoriesP=null;
function allStories(){ if(!allStoriesP) allStoriesP=(async()=>{ const rows=[]; let off=0;
  for(let i=0;i<40;i++){ const r=await rpc('hc_list_stories',{p_hostel:null,p_member:null,p_limit:50,p_offset:off}); rows.push(...r); if(r.length<50) break; off+=r.length; }
  return rows; })().catch(e=>{ allStoriesP=null; throw e; }); return allStoriesP; }
function storyMatches(s,q){ if(!q) return true; const h=hostelBySlug(s.hostel_slug)||{};
  const hay=norm([h.name,h.area,h.city,s.hostel_slug,s.display_name,s.username&&('@'+s.username),s.body].join(' \n '));
  return q.split(/\s+/).every(w=>hay.includes(w)); }
/* inline filter box above a long hostel <select>: typing narrows the options A–Z list */
function hostelSelectFilter(inp,sel,keep){ if(!inp||!sel) return; const all=Array.from(sel.options).map(o=>({v:o.value,t:o.textContent,sel:o.defaultSelected}));
  const apply=()=>{ const q=norm(inp.value), cur=sel.value; const opts=all.filter(o=>!o.v||o.v===cur||!q||norm(o.t).includes(q));
    sel.innerHTML=opts.map(o=>`<option value="${esc(o.v)}">${esc(o.t)}</option>`).join('')+(q&&opts.length<=1&&!keep?`<option value="" disabled>${esc(T('hostelNoMatch',null,'No hostel matches'))}</option>`:'');
    sel.value=cur; if(sel.selectedIndex<0) sel.selectedIndex=0; };
  inp.oninput=apply; inp.onsearch=apply; }

function starInput(host,name){ host.innerHTML=`<fieldset class="starfs"><legend>Your rating</legend>${[1,2,3,4,5].map(i=>`<input type="radio" name="${name}" id="${name}${i}" value="${i}" ${i===5?'':''}><label for="${name}${i}" title="${i} star${i>1?'s':''}"><span class="vh">${i} star${i>1?'s':''}</span><span aria-hidden="true">★</span></label>`).join('')}</fieldset>`; }
function storyForm(host,o){ o=o||{};
  function paint(){
    if(!A.profile){ host.innerHTML=`<div class="card signin-cta"><h3>${T('writeReviewTitle',null,'Write a review or upload photos')}</h3><p class="muted">${T('writeReviewSub',null,'Sign in with Google or email to post a review, give a star rating and upload your photos. Reviews appear after a quick check.')}</p><div class="row"><button class="btn" data-auth="in" type="button">${T('signInReviewBtn',null,'Sign in to post a review or upload photos')}</button><button class="btn ghost" data-auth="up" type="button">${T('joinFree',null,'Join free')}</button></div></div>`; return; }
    host.innerHTML=`<form class="card" id="sf" novalidate><h3>Write a review</h3>
    <div class="field"><label for="sh">Hostel</label>${o.hostel?'':`<input type="search" id="shfind" class="hfind" placeholder="${esc(T('hostelFindPh',null,'Type to find a hostel (A–Z)'))}" aria-label="${esc(T('hostelFindPh',null,'Type to find a hostel (A–Z)'))}" autocomplete="off" style="margin-bottom:8px">`}<select id="sh" required ${o.hostel?'disabled':''}>${o.hostel?'':`<option value="">${esc(T('chooseHostel',null,'Choose a hostel'))}</option>`}${hostelsAZ().map(h=>`<option value="${h.slug}" ${h.slug===o.hostel?'selected':''}>${esc(h.name)} (${esc(h.area)})</option>`).join('')}</select></div>
    <div id="sstars"></div>
    <div class="field"><label for="sb">Your review <span class="muted small" id="sc">0/2000</span></label><textarea id="sb" rows="5" minlength="20" maxlength="2000" required placeholder="What was it like? Check-in, the beds, cleanliness, facilities, the location. (20 characters minimum)"></textarea></div>
    <div id="sph" class="field"></div>
    <div class="vh" aria-hidden="true"><label>Leave this empty<input id="shp" tabindex="-1" autocomplete="off"></label></div>
    <div class="err" id="se" role="alert"></div>
    <div class="row"><button class="btn" type="submit" id="ssub">${T('postReview',null,'Post review')}</button><span class="muted small">Posting as <b>${esc(A.profile.display_name)}</b> (@${esc(A.profile.username)}). ${A.profile.role==='admin'?'As an admin, your review is published straight away.':'Reviews are checked before they appear.'}</span></div></form>`;
    hostelSelectFilter($('#shfind',host),$('#sh',host));
    starInput($('#sstars',host),'sr'); const isAdmin=A.profile.role==='admin'; const maxP=isAdmin?20:3; const pp=photoPicker($('#sph',host),maxP); const ta=$('#sb',host); ta.oninput=()=>{ $('#sc',host).textContent=ta.value.length+'/2000'; };
    $('#sf',host).onsubmit=async e=>{ e.preventDefault(); const err=$('#se',host); err.textContent='';
      const slug=o.hostel||$('#sh',host).value, r=$('input[name=sr]:checked',host), body=ta.value.trim();
      if(!slug){ err.textContent='Please choose a hostel.'; return; } if(!r){ err.textContent='Please choose a star rating.'; return; } if(body.length<20){ err.textContent='Please write at least 20 characters.'; return; }
      const btn=$('#ssub',host); btn.disabled=true; btn.textContent='Posting…';
      try{ const paths=[]; for(const b of pp.blobs()) paths.push(await uploadBlob(b));
        const res=await rpc('hc_post_story',{p_hostel:slug,p_rating:+r.value,p_body:body,p_photos:paths,p_hp:$('#shp',host).value});
        if(res&&res.status==='approved'){ toast('Your review is published.'); if(document.body.dataset.page==='hostel'){ P.hostelStories(); } else { host.innerHTML=`<div class="card ok"><h3>Your review is published 🎉</h3><button class="btn ghost" type="button" id="again">Write another</button></div>`; $('#again',host).onclick=paint; } return; }
        host.innerHTML=`<div class="card ok"><h3>Thanks, your review is in! 🎉</h3><p>It will appear here after it has been approved. You can see its status in <a href="${LROOT}account.html">your account</a>.</p><button class="btn ghost" type="button" id="again">Write another</button></div>`; $('#again',host).onclick=paint; }
      catch(ex){ err.textContent=(ex.message&&!/^(\w+:|Something)/.test(ex.message)&&/Photo|photo/.test(ex.message))?ex.message:errText(ex); btn.disabled=false; btn.textContent='Post review'; } };
  }
  onAuth(paint); if(A.ready) paint(); }
let statsP=null; function hostelStats(){ if(!statsP) statsP=rpc('hc_hostel_stats').catch(()=>({})); return statsP; }

/* ---------- ideas board (approved forum posts) ---------- */
async function realIdeas(hostel){ try{ const rows=await rpc('hc_list_forum',{p_hostel:hostel||null,p_limit:40}); return rows.map(f=>({id:'r'+f.id,real:true,hostel:f.hostel_slug||'',type:f.kind,title:f.title,when:f.when_text||'',where:f.place_text||'',desc:f.body||'',by:f.username,display:f.display_name,country:f.home_country,avatar:f.avatar_path,created:f.created_at})); }catch(e){ return []; } }
function realIdeaCard(i){ const h=hostelBySlug(i.hostel);
  return `<article class="card idea" data-id="${esc(i.id)}"><div class="top"><div><span class="chip ${({food:'sun',night:'pink',outdoors:'mint',culture:'sky',chill:'',games:'sun'})[i.type]||''}">${HC.typeEmoji[i.type]||''} ${esc(HC.types[i.type]||'Idea')}</span></div></div>
  <h3>${esc(i.title)}</h3>${i.when?`<div class="when">${esc(i.when)}</div>`:''}${i.desc?`<p class="muted" style="margin:0">${esc(i.desc)}</p>`:''}
  <div class="small muted">${i.where?'📍 '+esc(i.where)+' · ':''}${h?`<a href="${LROOT}h/${h.slug}.html#ideas">${esc(h.name)}</a>`:'Open to the whole city'}</div>
  <div class="foot"><span class="row" style="gap:8px">${avatarHtml({username:i.by,display_name:i.display,avatar_path:i.avatar},28)}<span class="small"><a href="${LROOT}member.html?u=${encodeURIComponent(i.by)}"><b>${esc(i.display)}</b></a> ${flagOf(i.country)}</span></span><span class="small muted">${fmtDate(i.created)}</span></div></article>`; }
function ideaForm(defaultHostel,cityWide){
  requireAuth(()=>{
    ui().modal(`<h3>Suggest an idea</h3><form id="nf" novalidate>
    <div class="field"><label for="nt">What's the plan?</label><input id="nt" required minlength="3" maxlength="70" placeholder="e.g. Sunset walk at the waterfront"></div>
    <div class="field"><label for="ntype">Type</label><select id="ntype">${Object.entries(HC.types).map(([k,v])=>`<option value="${k}">${HC.typeEmoji[k]} ${v}</option>`).join('')}</select></div>
    <div class="field"><label for="nh">Which hostel is it for?</label><select id="nh">${cityWide?'<option value="">Whole city (all hostels)</option>':''}${HC.hostels.map(h=>`<option value="${h.slug}" ${h.slug===defaultHostel?'selected':''}>${esc(h.name)}</option>`).join('')}</select></div>
    <div class="field"><label for="nw">When?</label><input id="nw" required maxlength="40" placeholder="e.g. Tomorrow · 6:00 pm"></div>
    <div class="field"><label for="np">Meeting point</label><input id="np" maxlength="60" placeholder="Public place or hostel lobby"><div class="hint">Tip: meet in public or in the common area, never in a private room.</div></div>
    <div class="field"><label for="nd">Details</label><textarea id="nd" maxlength="240" placeholder="What to bring, who it's for, rough cost"></textarea></div>
    <div class="vh" aria-hidden="true"><label>Leave this empty<input id="nhp" tabindex="-1" autocomplete="off"></label></div>
    <div class="err" id="ne" role="alert"></div>
    <div class="row"><button class="btn" type="submit" id="nsub">Post idea</button><button class="btn ghost" type="button" data-close>Cancel</button></div>
    <p class="hint">Posting as <b>${esc(A.profile.display_name)}</b>. Ideas are reviewed before they appear on the board.</p></form>`,
    sh=>{ $('[data-close]',sh).onclick=ui().closeModal; $('#nf',sh).onsubmit=async e=>{ e.preventDefault(); const err=$('#ne',sh); err.textContent=''; const t=$('#nt',sh).value.trim(); if(t.length<3){ err.textContent='Please add a short title.'; return; } const b=$('#nsub',sh); b.disabled=true; b.textContent='Posting…';
      try{ await rpc('hc_post_forum',{p_hostel:$('#nh',sh).value,p_kind:$('#ntype',sh).value,p_title:t,p_when:$('#nw',sh).value,p_place:$('#np',sh).value,p_body:$('#nd',sh).value,p_hp:$('#nhp',sh).value}); ui().closeModal(); toast('Thanks! Your idea will appear after it is approved.'); }
      catch(ex){ err.textContent=errText(ex); b.disabled=false; b.textContent='Post idea'; } }; });
  });
}

/* ---------- pages ---------- */
const P={};
P.stories=async function(){
  const sel=$('#sfilter'); sel.innerHTML=`<option value="">${esc(T('allHostels',null,'All hostels'))}</option>`+hostelsAZ().map(h=>`<option value="${h.slug}">${esc(h.name)} (${esc(h.area)})</option>`).join('');
  const pre=new URLSearchParams(location.search).get('h'); if(pre&&hostelBySlug(pre)) sel.value=pre;
  const q=$('#ssearch'), status=$('#ssearch-status');
  const feed=$('#feed'); let rows=null, failed=false, shown=0; const STEP=10;
  const emptyAll='<div class="big" aria-hidden="true">✍️</div><h3>No stories yet. Be the first to share your stay.</h3><p class="muted">Rate a hostel, tell your story and add up to 3 photos. Stories appear after a quick check.</p>'+'<div class="row cta-row"><a class="btn sun" href="#story-form">✍️ Share your stay</a>'+(A.profile?'':'<button class="btn ghost" type="button" data-auth="in">Sign in</button><button class="btn" type="button" data-auth="up">Join free</button>')+'</div>';
  function filtered(){ const nq=norm(q?q.value:''); return rows.filter(r=>(!sel.value||r.hostel_slug===sel.value)&&storyMatches(r,nq)); }
  function draw(reset){ if(reset) shown=0; const list=filtered(); const more=list.slice(shown,shown+STEP); shown+=more.length;
    if(reset) feed.innerHTML=''; feed.insertAdjacentHTML('beforeend',more.map(s=>storyCard(s)).join('')); loadComments(feed); const old=$('.morebtn',feed); if(old) old.remove();
    if(shown<list.length){ feed.insertAdjacentHTML('beforeend','<div class="center"><button class="btn ghost morebtn" type="button">'+T('loadMore',null,'Load more')+'</button></div>'); $('.morebtn',feed).onclick=()=>draw(false); }
    const nq=q?q.value.trim():'';
    if(!list.length){ feed.innerHTML=(nq||sel.value)?`<div class="empty card"><div class="big" aria-hidden="true">🔍</div><h3>${esc(T('storiesNoMatch',null,'No stories match your search.'))}</h3><p class="muted">${esc(T('storiesNoMatchSub',null,'Try another hostel, neighbourhood, reviewer name or keyword.'))}</p></div>`:`<div class="empty card">${emptyAll}</div>`; }
    if(status){ const show=!!((nq||sel.value)&&rows.length); status.textContent=show?T('storiesShown',{n:list.length,total:rows.length},`Showing ${list.length} of ${rows.length} stories`):''; status.hidden=!show; }
  }
  feed.innerHTML='<p class="muted">'+esc(T('loadingStories',null,'Loading stories…'))+'</p>';
  try{ rows=await allStories(); }catch(e){ failed=true; }
  if(failed){ feed.innerHTML='<div class="empty card">Stories could not be loaded right now. Please try again later.</div>'; }
  else draw(true);
  sel.onchange=()=>{ if(rows) draw(true); };
  if(q){ q.oninput=()=>{ if(rows) draw(true); }; q.onsearch=()=>{ if(rows) draw(true); }; }
  storyForm($('#story-form'),{});
  $('#share').onclick=()=>$('#story-form').scrollIntoView({behavior:'smooth'});
};
/* ---------- hostel page: star rating summary + Traveller Photos gallery ---------- */
function starBar(avg){ const pct=Math.max(0,Math.min(100,avg/5*100)); return `<span class="starbar" role="img" aria-label="${avg.toFixed(1)} out of 5 stars"><span class="starbar-bg" aria-hidden="true">★★★★★</span><span class="starbar-fg" aria-hidden="true" style="width:${pct}%">★★★★★</span></span>`; }
async function hostelReviews(slug){
  const rows=[]; let off=0;
  for(let i=0;i<10;i++){ const r=await rpc('hc_list_stories',{p_hostel:slug,p_limit:50,p_offset:off}); rows.push(...r); if(r.length<50) break; off+=r.length; }
  return rows;
}
function paintRating(slug,rows,failed){
  const el=$('#rating-summary'); if(!el) return;
  if(failed){ el.innerHTML='<span class="muted small">Ratings could not be loaded right now.</span>'; return; }
  if(!rows.length){ el.innerHTML=`<span class="starbar" role="img" aria-label="No ratings yet"><span class="starbar-bg" aria-hidden="true">★★★★★</span></span><span class="rs-none">${T('noRatingsYet',null,'No ratings yet')}</span><a class="small" href="#reviews" data-goto-review>${T('firstReview',null,'Be the first to review')}</a>`; }
  else{ const avg=rows.reduce((a,r)=>a+Number(r.rating||0),0)/rows.length;
    el.innerHTML=`${starBar(avg)}<span class="rs-avg">${avg.toFixed(1)} / 5</span><span class="rs-count">· ${T('reviewsN',{n:rows.length},rows.length+' review'+(rows.length===1?'':'s'))}</span><a class="small" href="#reviews" data-goto-review>${T('readReviews',null,'Read reviews')}</a>`; }
  const g=el.querySelector('[data-goto-review]'); if(g) g.onclick=()=>{ const t=document.querySelector('[data-t=stories]'); if(t) t.click(); };
}
function paintTravellerPhotos(slug,rows){
  const grid=$('#tp-grid'); if(!grid) return;
  const h=hostelBySlug(slug)||{}; const items=[]; const seen=new Set();
  (h.travellerPhotos||[]).forEach(p=>{ if(!seen.has(p.src)){ seen.add(p.src); items.push({src:ROOT+p.src,alt:p.alt||('Traveller photo of '+h.name),by:'Admin James',user:'admin_james'}); } });
  rows.forEach(r=>(r.photos||[]).forEach((p,i)=>{ const u=photoUrl(p); const key=p; if(seen.has(key)||seen.has(u)) return; seen.add(key); seen.add(u); items.push({src:u,alt:`Photo ${i+1} by ${r.display_name} at ${h.name||'this hostel'}`,by:r.display_name,user:r.username}); }));
  const cnt=$('#tp-count'); if(cnt) cnt.textContent=items.length?T('photosN',{n:items.length},items.length+' photo'+(items.length===1?'':'s')):'';
  if(!items.length){ grid.innerHTML='<div class="empty card tp-empty"><p style="margin:0"><b>'+T('noPhotosYet',null,'No traveller photos yet.')+'</b> <a href="#reviews" data-goto-review>'+T('uploadPhotosCta',null,'Sign in and upload your photos with a review')+'</a></p></div>';
    const g=grid.querySelector('[data-goto-review]'); g.onclick=()=>{ const t=document.querySelector('[data-t=stories]'); if(t) t.click(); const f=$('#hc-story-form'); if(f) setTimeout(()=>f.scrollIntoView({behavior:'smooth',block:'center'}),50); }; return; }
  grid.setAttribute('data-lbg','');
  grid.innerHTML=items.map((it,i)=>`<figure class="tp-item"><a href="${esc(it.src)}" data-lb="${esc(it.src)}" data-alt="${esc(it.alt)}" aria-label="Open photo ${i+1} of ${items.length}: ${esc(it.alt)}"><img src="${esc(it.src)}" alt="${esc(it.alt)}" loading="lazy" decoding="async" width="400" height="300"></a><figcaption class="small muted">📷 <a href="${LROOT}member.html?u=${encodeURIComponent(it.user)}">${esc(it.by)}</a></figcaption></figure>`).join('');
}
P.hostelStories=async function(){
  const slug=document.body.dataset.slug; const feed=$('#hc-stories'); if(!feed) return;
  storyForm($('#hc-story-form'),{hostel:slug});
  let rows=[], failed=false; try{ rows=await hostelReviews(slug); }catch(e){ failed=true; }
  paintRating(slug,rows,failed); paintTravellerPhotos(slug,rows);
  if(failed){ feed.innerHTML='<div class="empty card">Reviews could not be loaded right now. Please try again later.</div>'; return; }
  const lim=10; let shown=0;
  const draw=first=>{ const more=rows.slice(shown,shown+lim); shown+=more.length;
    if(first) feed.innerHTML=''; feed.insertAdjacentHTML('beforeend',more.map(s=>storyCard(s,{noHostel:true})).join('')); loadComments(feed); const old=$('.morebtn',feed); if(old) old.remove();
    if(shown<rows.length) feed.insertAdjacentHTML('beforeend','<div class="center"><button class="btn ghost morebtn" type="button">'+T('loadMore',null,'Load more')+'</button></div>');
    if(first&&!rows.length) feed.innerHTML='<div class="empty card"><div class="big" aria-hidden="true">✍️</div><h3>'+T('noReviewsYet',null,'No reviews yet. Be the first to review this hostel.')+'</h3><p class="muted">'+T('noReviewsSub',null,'Stayed here? Give it a star rating, write a review and add your photos.')+'</p></div>';
    const mb=$('.morebtn',feed); if(mb) mb.onclick=()=>draw(false); };
  draw(true);
};
P.member=async function(){
  const u=new URLSearchParams(location.search).get('u')||''; const host=$('#member');
  if(!USER_RE.test(u)){ host.innerHTML='<div class="empty card">No member specified.</div>'; return; }
  try{ const m=await rpc('hc_member',{p_username:u});
    if(!m){ host.innerHTML='<div class="empty card">We could not find that member.</div>'; return; }
    document.title=`${m.display_name} (@${m.username}) | Hostel Connect`;
    host.innerHTML=`<div class="card mprof"><div class="row" style="gap:16px;align-items:center">${avatarHtml(m,80)}<div><h1 style="font-size:2rem;margin:0">${esc(m.display_name)} ${flagOf(m.home_country)}</h1><div class="muted">@${esc(m.username)}${m.home_country?` · ${esc(HC.countryName(m.home_country))}`:''} · Joined ${fmtDate(m.created_at)}</div></div></div>${m.bio?`<p style="margin:14px 0 0">${esc(m.bio).replace(/\n/g,'<br>')}</p>`:''}<p class="muted small" style="margin:12px 0 0">${m.story_count} approved ${m.story_count==1?'story':'stories'}</p></div><h2 style="font-size:1.4rem;margin:26px 0 12px">Stories</h2><div id="mstories" class="stack"></div>`;
    listStories($('#mstories'),{member:m.username,limit:10,empty:(o&&o.member?'':'')+'No approved stories yet.'});
  }catch(e){ host.innerHTML='<div class="empty card">Could not load this profile right now.</div>'; }
};
P.account=function(){
  const host=$('#account');
  function paint(){
    if(!A.profile && A.user && needsOnboarding()){ host.innerHTML=`<div class="card signin-cta"><h2 style="font-size:1.6rem">Almost there</h2><p class="muted">Finish setting up your profile to continue.</p><button class="btn" type="button" data-onboard>Finish setup</button> <button class="btn ghost" type="button" data-signout>Sign out</button></div>`; return; }
    if(!A.profile && A.user){ host.innerHTML=`<div class="card signin-cta"><h2 style="font-size:1.6rem">Your account</h2><p class="muted">This sign-in has no Hostel Connect profile.</p><button class="btn ghost" type="button" data-signout>Sign out</button></div>`; return; }
    if(!A.profile){ host.innerHTML=`<div class="card signin-cta" id="acct-signin"></div>`; signinPanel($('#acct-signin',host),{title:'Your account',onDone:()=>{}}); return; }
    const p=A.profile;
    host.innerHTML=`<div class="card"><div class="row" style="gap:16px;align-items:center;justify-content:space-between"><div class="row" style="gap:14px;align-items:center">${avatarHtml(p,64)}<div><h2 style="margin:0;font-size:1.6rem">${esc(p.display_name)}</h2><div class="muted">@${esc(p.username)} · Joined ${fmtDate(p.created_at)}</div></div></div>
    <div class="row"><a class="btn sm ghost" href="${LROOT}member.html?u=${encodeURIComponent(p.username)}">View public profile</a>${p.role==='admin'?`<a class="btn sm sun" href="${ROOT}admin.html">Admin</a>`:''}<button class="btn sm danger" type="button" data-signout>Sign out</button></div></div></div>
    <form class="card" id="pf" novalidate style="margin-top:18px"><h3>Edit profile</h3>
     <div class="field"><label for="pd">Display name</label><input id="pd" maxlength="40" value="${esc(p.display_name)}"></div>
     <div class="field"><label>Home country</label><div id="pc"></div></div>
     <div class="field"><label for="pb">Bio <span class="muted small" id="pbc"></span></label><textarea id="pb" maxlength="300" rows="3" placeholder="A line or two about you">${esc(p.bio||'')}</textarea></div>
     <div class="field"><label>Profile photo</label><div class="row" style="gap:12px"><span id="pav">${avatarHtml(p,48)}</span><div id="pap"></div></div></div>
     <div class="err" id="pe" role="alert"></div><div class="row"><button class="btn" type="submit">Save profile</button></div></form>
    <h3 style="margin:26px 0 10px">Your stories</h3><div id="mys" class="stack"></div><h3 style="margin:26px 0 10px">Your ideas</h3><div id="myf" class="stack"></div>
    <p class="muted small" style="margin-top:22px">Your username is private to your sign-in and public on your posts. We never show an email because we never ask for one. See our <a href="${LROOT}privacy.html">Privacy Policy</a>.</p>`;
    const cp=countryPicker($('#pc'),{value:p.home_country||'',placeholder:'Select a country',allLabel:'Not shown'});
    const pbEl=$('#pb'); const cnt=()=>$('#pbc').textContent=pbEl.value.length+'/300'; pbEl.oninput=cnt; cnt();
    let newAvatar=null; const ap=photoPicker($('#pap'),1);
    $('#pf').onsubmit=async e=>{ e.preventDefault(); const err=$('#pe'); err.textContent=''; const btn=$('#pf button[type=submit]'); btn.disabled=true;
      try{ let av=p.avatar_path||''; const bl=ap.blobs(); if(bl.length) av=await uploadBlob(bl[0]);
        await rpc('hc_update_profile',{p_display:$('#pd').value.trim()||p.username,p_country:cp.get(),p_bio:pbEl.value,p_avatar:av}); await loadProfile(); paintAuth(); toast('Profile saved.'); paint(); }
      catch(ex){ err.textContent=errText(ex); btn.disabled=false; } };
    loadMine();
  }
  async function loadMine(){
    const badge=s=>`<span class="chip ${s==='approved'?'mint':s==='rejected'?'pink':'sun'}">${s==='approved'?'Approved':s==='rejected'?'Not approved':'Waiting for approval'}</span>`;
    try{ const st=await rpc('hc_my_stories'); $('#mys').innerHTML=st.length?st.map(s=>{ const h=hostelBySlug(s.hostel_slug); return `<article class="card story"><div class="row" style="justify-content:space-between"><b>${h?esc(h.name):esc(s.hostel_slug)}</b>${badge(s.status)}</div><div class="stars" role="img" aria-label="${s.rating} stars">${stars(s.rating)}</div><p class="sbody">${esc(s.body).replace(/\n/g,'<br>')}</p>${s.photos&&s.photos.length?`<div class="sphotos">${s.photos.map(x=>`<img src="${photoUrl(x)}" alt="Your photo" loading="lazy" width="120" height="90">`).join('')}</div>`:''}<button class="btn sm danger" data-ds="${s.id}" type="button">Delete</button></article>`; }).join(''):'<div class="empty card">You have not posted a story yet. <a href="'+LROOT+'stories.html">Share one</a>.</div>'; }catch(e){}
    try{ const f=await rpc('hc_my_forum'); $('#myf').innerHTML=f.length?f.map(i=>`<article class="card idea"><div class="row" style="justify-content:space-between"><b>${esc(i.title)}</b>${badge(i.status)}</div><div class="small muted">${esc(i.when_text||'')} ${i.place_text?'· 📍 '+esc(i.place_text):''}</div><button class="btn sm danger" data-df="${i.id}" type="button">Delete</button></article>`).join(''):'<div class="empty card">You have not suggested an idea yet.</div>'; }catch(e){}
  }
  host.addEventListener('click',async e=>{ const s=e.target.closest('[data-ds]'), f=e.target.closest('[data-df]'); if(!s&&!f) return; if(!confirm('Delete this post? This cannot be undone.')) return;
    try{ if(s){ const paths=$$('img',s.closest('article')).map(i=>{ const m=(i.getAttribute('src')||'').split('/'+CFG.bucket+'/')[1]; return m?decodeURIComponent(m):''; }).filter(Boolean); await rpc('hc_delete_story',{p_id:s.dataset.ds}); if(paths.length){ try{ await (await sb()).storage.from(CFG.bucket).remove(paths); }catch(e){} } } else await rpc('hc_delete_forum',{p_id:f.dataset.df}); toast('Deleted.'); loadMine(); }catch(ex){ toast(errText(ex)); } });
  onAuth(paint);
};
P.admin=function(){
  const host=$('#admin'); const ADMIN_EMAIL='ianjameslaird@gmail.com';
  async function paint(){
    if(!A.user){ host.innerHTML=`<form class="card" id="alf" novalidate style="max-width:460px"><h2 style="font-size:1.5rem">Admin sign in</h2><div class="field"><label for="ae1">Username or email</label><input id="ae1" type="text" autocomplete="username" autocapitalize="none" spellcheck="false" required></div><div class="field"><label for="ap1">Password</label><input id="ap1" type="password" autocomplete="current-password" required></div><div class="err" id="aerr" role="alert"></div><button class="btn" type="submit">Sign in</button></form>`;
      $('#alf').onsubmit=async e=>{ e.preventDefault(); const b=$('#alf button'); b.disabled=true; const id=$("#ae1").value.trim(); try{ if(id.includes('@')) await signInEmail(id,$("#ap1").value); else await signInUser(id,$("#ap1").value); }catch(ex){ $('#aerr').textContent=id.includes('@')?ex.message:'Wrong username or password.'; b.disabled=false; } }; return; }
    if(A.profile&&A.profile.role==='admin') return dash();
    const email=(A.user.email||'').toLowerCase(); let claimed=true; try{ claimed=(await fn('hc-admin',{action:'status'},true)).claimed; }catch(e){}
    if(email===ADMIN_EMAIL && !claimed){
      host.innerHTML=`<form class="card" id="clf" novalidate style="max-width:520px"><h2 style="font-size:1.5rem">Activate admin</h2><p class="muted">You are signed in as the site owner. Enter the one-time setup code to turn on moderation for this account.</p><div class="field"><label for="cc">Setup code</label><input id="cc" autocomplete="off" autocapitalize="characters" spellcheck="false" required placeholder="XXXXX-XXXXX-XXXXX-XXXXX"></div><div class="err" id="cerr" role="alert"></div><div class="row"><button class="btn" type="submit">Activate</button><button class="btn ghost" type="button" data-signout>Sign out</button></div></form>`;
      $('#clf').onsubmit=async e=>{ e.preventDefault(); const b=$('#clf button'); b.disabled=true; try{ await fn('hc-admin',{action:'claim',code:$('#cc').value},true); await loadProfile(); toast('Admin activated.'); paint(); }catch(ex){ $('#cerr').textContent=ex.message; b.disabled=false; } };
    } else host.innerHTML=`<div class="card" style="max-width:520px"><h2 style="font-size:1.5rem">Not an admin account</h2><p class="muted">This account does not have moderation access.</p><button class="btn ghost" type="button" data-signout>Sign out</button></div>`;
  }
  async function dash(){
    host.innerHTML=`<div class="row" style="justify-content:space-between;margin-bottom:12px"><div class="tabs2" role="tablist" id="astat"><button class="tab" data-s="pending" aria-selected="true" type="button">Pending</button><button class="tab" data-s="approved" aria-selected="false" type="button">Approved</button><button class="tab" data-s="rejected" aria-selected="false" type="button">Rejected</button><button class="tab" data-s="members" aria-selected="false" type="button">Members</button></div><button class="btn sm danger" data-signout type="button">Sign out</button></div><div id="aq"></div>`;
    let cur='pending'; $('#astat').onclick=e=>{ const b=e.target.closest('[data-s]'); if(!b) return; cur=b.dataset.s; $$('#astat .tab').forEach(x=>x.setAttribute('aria-selected',x===b)); load(); };
    async function load(){ const q=$('#aq'); q.innerHTML='<p class="muted">Loading…</p>';
      try{ if(cur==='members'){ const ms=await rpc('hc_admin_members');
          q.innerHTML=`<form class="card" id="rpw" novalidate style="margin-bottom:16px"><h3>Reset a member's password</h3><p class="muted small">Members have no email, so this is how you help them get back in. Tell them the new password privately, and ask them to change it.</p><div class="row"><div class="field" style="flex:1;min-width:150px"><label for="ru">Username</label><input id="ru" required maxlength="20" autocomplete="off"></div><div class="field" style="flex:1;min-width:150px"><label for="rp">New password</label><input id="rp" type="text" minlength="8" maxlength="72" required autocomplete="off"></div><button class="btn" type="submit">Reset</button></div><div class="err" id="rerr" role="alert"></div></form>
          <div class="card" style="overflow:auto"><table class="tbl"><thead><tr><th>Username</th><th>Name</th><th>Country</th><th>Role</th><th>Stories</th><th>Ideas</th><th>Joined</th></tr></thead><tbody>${ms.map(m=>`<tr><td><a href="${LROOT}member.html?u=${encodeURIComponent(m.username)}">@${esc(m.username)}</a></td><td>${esc(m.display_name)}</td><td>${m.home_country?HC.countryFlag(m.home_country)+' '+esc(HC.countryName(m.home_country)):''}</td><td>${esc(m.role)}</td><td>${m.stories}</td><td>${m.posts}</td><td>${fmtDate(m.created_at)}</td></tr>`).join('')}</tbody></table></div>`;
          $('#rpw').onsubmit=async e=>{ e.preventDefault(); const er=$('#rerr'); er.textContent=''; try{ await fn('hc-admin',{action:'reset_password',username:$('#ru').value.trim(),password:$('#rp').value},true); $('#ru').value=''; $('#rp').value=''; toast('Password reset.'); }catch(ex){ er.textContent=ex.message; } }; return; }
        const d=await rpc('hc_admin_queue',{p_status:cur});
        const btns=id=>kind=>`<div class="row">${cur!=='approved'?`<button class="btn sm mint" data-a="approved" data-k="${kind}" data-id="${id}" type="button">Approve</button>`:''}${cur!=='rejected'?`<button class="btn sm danger" data-a="rejected" data-k="${kind}" data-id="${id}" type="button">Reject</button>`:''}</div>`;
        const sH=d.stories.map(s=>{ const h=hostelBySlug(s.hostel_slug); return `<article class="card story"><div class="row" style="justify-content:space-between"><b>Story · ${h?esc(h.name):esc(s.hostel_slug)}</b><span class="muted small">${esc(s.display_name)} (@${esc(s.username)}) · ${fmtDate(s.created_at)}</span></div><div class="stars">${stars(s.rating)}</div><p class="sbody">${esc(s.body).replace(/\n/g,'<br>')}</p>${s.photos&&s.photos.length?`<div class="sphotos">${s.photos.map(x=>`<a href="${photoUrl(x)}" data-lb="${photoUrl(x)}"><img src="${photoUrl(x)}" alt="Photo" width="120" height="90"></a>`).join('')}</div>`:''}${btns(s.id)('story')}</article>`; }).join('');
        const fH=d.forum.map(f=>{ const h=hostelBySlug(f.hostel_slug); return `<article class="card idea"><div class="row" style="justify-content:space-between"><b>Idea · ${esc(f.title)}</b><span class="muted small">${esc(f.display_name)} (@${esc(f.username)}) · ${fmtDate(f.created_at)}</span></div><div class="small muted">${esc(HC.types[f.kind]||f.kind)} · ${esc(f.when_text||'')} ${f.place_text?'· 📍 '+esc(f.place_text):''} · ${h?esc(h.name):'Whole city'}</div>${f.body?`<p>${esc(f.body)}</p>`:''}${btns(f.id)('forum')}</article>`; }).join('');
        q.innerHTML=(sH||fH)?`<div class="stack">${sH}${fH}</div>`:`<div class="empty card">Nothing ${cur}.</div>`;
      }catch(ex){ q.innerHTML='<div class="empty card">Could not load. '+esc(errText(ex))+'</div>'; } }
    host.onclick=async e=>{ const b=e.target.closest('[data-a]'); if(!b) return; b.disabled=true; try{ await rpc('hc_admin_set_status',{p_kind:b.dataset.k,p_id:b.dataset.id,p_status:b.dataset.a}); toast(b.dataset.a==='approved'?'Approved.':'Rejected.'); load(); }catch(ex){ toast(errText(ex)); b.disabled=false; } };
    load();
  }
  onAuth(paint);
};

/* ---------- API for other scripts ---------- */
window.HCreal = {CFG,sb,rpc,fn,A,onAuth,authModal,requireAuth,countryPicker,photoUrl,storyForm,listStories,realIdeas,realIdeaCard,ideaForm,hostelStats,avatarHtml,flagOf,stars,esc,signOut};

/* ---------- visitor counter (counts once per browser session, skips bots) ---------- */
function hitCounter(){
  const el=$('#visits'); if(!el) return;
  const bot=/bot|crawl|spider|slurp|bing|yandex|baidu|duckduck|facebookexternalhit|embedly|preview|headless|lighthouse|pagespeed|gtmetrix|curl|wget|python|node-fetch|axios|monitor|uptime/i.test(navigator.userAgent||'')||navigator.webdriver===true;
  let seen=false; try{ seen=!!sessionStorage.getItem('hc-hit'); }catch(e){}
  const count=!bot&&!seen;
  fetch(CFG.url+'/rest/v1/rpc/hc_hit',{method:'POST',headers:{'Content-Type':'application/json',apikey:CFG.key,Authorization:'Bearer '+CFG.key},body:JSON.stringify({p_count:count})})
    .then(r=>r.ok?r.json():Promise.reject()).then(n=>{ if(count){ try{ sessionStorage.setItem('hc-hit','1'); }catch(e){} } el.innerHTML='<span class="visits-badge"><span aria-hidden="true">👀</span> '+esc(Number(n).toLocaleString('en-US'))+'</span><span class="visits-label">'+(window.HC_T?window.HC_T(Number(n)===1?'visit':'visits',null,Number(n)===1?'visit':'visits'):(Number(n)===1?'visit':'visits'))+'</span>'; }).catch(()=>{});
}
document.addEventListener('DOMContentLoaded',()=>{
  initAuth(); (window.requestIdleCallback||(f=>setTimeout(f,300)))(hitCounter);
  const pg=document.body.dataset.page;
  if(P[pg]) P[pg](); if(pg==='hostel') P.hostelStories();
});
})();
