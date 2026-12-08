/* Hostel Connect prototype. Everything runs in the browser; nothing is sent anywhere. */
(function(){
'use strict';
const HC = window.HC;
const KEY = 'hc.demo.v1';
const $ = (s,r=document)=>r.querySelector(s);
const $$ = (s,r=document)=>Array.from(r.querySelectorAll(s));
const esc = s => String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ROOT = document.body.dataset.root || '';
const scene = id => ROOT+'assets/scenes/'+id+'.svg';

/* ---------- store ---------- */
let S;
function load(){ try{ S = JSON.parse(localStorage.getItem(KEY)) || {}; }catch(e){ S = {}; }
  S.me = S.me || null; S.ideas = S.ideas || []; S.joined = S.joined || {}; S.photos = S.photos || {}; S.chat = S.chat || {};
  S.dms = S.dms || {}; S.blocked = S.blocked || []; S.reports = S.reports || []; S.waitlist = S.waitlist || []; S.read = S.read || {}; S.deleted = S.deleted || [];
}
function save(){ try{ localStorage.setItem(KEY, JSON.stringify(S)); return true; }catch(e){ toast('Storage is full in this browser. Try removing a photo.'); return false; } }
load();
const me = () => S.me ? Object.assign({id:'me'}, S.me) : {id:'me', name:'You', flag:'🧳', from:'', age:'', skin:'#f2c9a0', hair:'#16163A', style:1, bg:'#5B4BFF', bio:'', tags:[], trips:[], guest:true};
const person = id => id==='me' ? me() : HC.person(id);
const av = (p,sz=40,cls='avatar') => `<img class="${cls}" src="${HC.avatar(p)}" width="${sz}" height="${sz}" alt="" loading="lazy">`;
const isBlocked = id => S.blocked.includes(id);
const demoTag = '<span class="demo-tag">Demo</span>';

/* ---------- ui helpers ---------- */
let toastT;
function toast(msg){ let t=$('.toast'); if(!t){ t=document.createElement('div'); t.className='toast'; t.setAttribute('role','status'); document.body.appendChild(t);} t.textContent=msg; t.classList.add('show'); clearTimeout(toastT); toastT=setTimeout(()=>t.classList.remove('show'),3200); }
function modal(html, onOpen){
  let m=$('.modal'); if(!m){ m=document.createElement('div'); m.className='modal'; m.innerHTML='<div class="sheet" role="dialog" aria-modal="true"></div>'; document.body.appendChild(m);
    m.addEventListener('click',e=>{ if(e.target===m) closeModal(); }); document.addEventListener('keydown',e=>{ if(e.key==='Escape') closeModal(); }); }
  $('.sheet',m).innerHTML=html; m.classList.add('open'); const f=$('input,textarea,select,button',m); if(f) f.focus(); if(onOpen) onOpen($('.sheet',m));
}
function closeModal(){ const m=$('.modal'); if(m) m.classList.remove('open'); }
window.HCui = {toast,modal,closeModal};

function reportDialog(kind, label, blockId){
  modal(`<h3>Report ${esc(kind)}</h3><p class="muted small">${esc(label)}</p>
  <form id="rpt"><div class="pick" role="radiogroup" aria-label="Reason">
  ${['Harassment or unwanted contact','Fake profile or spam','Inappropriate photo or content','Hate or abuse','Seems under 18','Something else'].map((r,i)=>`<label><input type="radio" name="why" value="${r}" ${i===0?'checked':''}>${r}</label>`).join('')}</div>
  <div class="field" style="margin-top:12px"><label for="rn">Anything else we should know? (optional)</label><textarea id="rn" maxlength="300"></textarea></div>
  ${blockId?`<label class="check"><input type="checkbox" id="rb" checked>Also block this person</label>`:''}
  <div class="row"><button class="btn" type="submit">Send report</button><button class="btn ghost" type="button" data-close>Cancel</button></div>
  <p class="hint">Demo: nothing is sent. In the live version a trained person reviews every report and you will never be named to the person you report.</p></form>`,
  sh=>{ $('[data-close]',sh).onclick=closeModal; $('#rpt',sh).onsubmit=e=>{ e.preventDefault(); S.reports.push({kind,label,why:$('input[name=why]:checked',sh).value,t:Date.now()}); const b=$('#rb',sh); if(blockId&&b&&b.checked&&!isBlocked(blockId)) S.blocked.push(blockId); save(); closeModal(); toast('Thanks. Report noted (demo).'); document.dispatchEvent(new Event('hc:refresh')); }; });
}
function blockDialog(id){
  const p=person(id); modal(`<h3>Block ${esc(p.name)}?</h3><p>You will not see their messages, photos or ideas, and they will not be able to message you. You can unblock from your profile any time.</p><div class="row"><button class="btn danger" id="bk">Block ${esc(p.name)}</button><button class="btn ghost" data-close>Cancel</button></div>`,
  sh=>{ $('[data-close]',sh).onclick=closeModal; $('#bk',sh).onclick=()=>{ if(!isBlocked(id)) S.blocked.push(id); save(); closeModal(); toast(p.name+' blocked.'); document.dispatchEvent(new Event('hc:refresh')); }; });
}
function menuFor(id,label,kind){ // small action sheet for a person's content
  const p=person(id); if(id==='me') return;
  modal(`<h3>${esc(p.name)}</h3><div class="grid"><button class="btn ghost" data-a="rep">⚑ Report ${esc(kind)}</button><button class="btn ghost" data-a="blk">⛔ Block ${esc(p.name)}</button><a class="btn ghost" href="${ROOT}profile.html?u=${id}">View profile</a><button class="btn ghost" data-close>Close</button></div>`,
  sh=>{ $('[data-close]',sh).onclick=closeModal; $('[data-a=rep]',sh).onclick=()=>reportDialog(kind,label,id); $('[data-a=blk]',sh).onclick=()=>blockDialog(id); });
}
document.addEventListener('click',e=>{ const m=e.target.closest('[data-menu]'); if(m){ e.preventDefault(); menuFor(m.dataset.menu,m.dataset.label||'',m.dataset.kind||'content'); } });

/* tab bar unread badge */
function unreadCount(){ return HC.dmSeed.filter(d=>d.msgs.length && !d.msgs[d.msgs.length-1].me && !S.read[d.with] && !isBlocked(d.with)).length; }
function paintBadge(){ const d=$('.tabbar .dot'); if(!d) return; const n=unreadCount(); d.textContent=n; d.style.display=n?'grid':'none'; }

/* ---------- shared renders ---------- */
const cover = h => `background-image:url(${scene(HC.scenes[(HC.hostels.indexOf(h)+3)%HC.scenes.length].id)})`;
function hostelCard(h){
  const here=(HC.here[h.slug]||[]).filter(i=>!isBlocked(i)); const stack=here.slice(0,4).map(i=>`<img src="${HC.avatar(HC.person(i))}" alt="">`).join('');
  return `<a class="card hcard" href="${ROOT}h/${h.slug}.html"><div class="cover" style="${cover(h)}" role="img" aria-label="Decorative illustration"></div><div class="body"><span class="chip">${esc(h.area)}</span><h3 style="margin-top:8px">${esc(h.name)}</h3><div class="row" style="gap:8px"><div class="avstack">${stack}</div><span class="small muted">${here.length} travellers here ${demoTag}</span></div></div></a>`;
}
function allIdeas(){ return S.ideas.concat(HC.ideas.filter(i=>!S.deleted.includes(i.id))); }
function goingList(i){ const g=(i.going||[]).slice(); if(S.joined[i.id] && !g.includes('me')) g.push('me'); return g.filter(x=>x==='me'||!isBlocked(x)); }
function ideaCard(i){
  if(isBlocked(i.by)) return '';
  const p=person(i.by), h=HC.hostel(i.hostel), g=goingList(i), mine=S.joined[i.id], own=i.by==='me';
  return `<article class="card idea" data-id="${i.id}"><div class="top"><div><span class="chip ${({food:'sun',night:'pink',outdoors:'mint',culture:'sky',chill:'',games:'sun'})[i.type]||''}">${HC.typeEmoji[i.type]||''} ${esc(HC.types[i.type]||'Idea')}</span> ${i.custom?'':demoTag}</div>
  ${own?`<button class="kebab" data-del="${i.id}" aria-label="Delete your idea">🗑</button>`:`<button class="kebab" data-menu="${i.by}" data-kind="idea" data-label="${esc(i.title)}" aria-label="More actions">⋯</button>`}</div>
  <h3>${esc(i.title)}</h3><div class="when">${esc(i.when)}</div>
  <p class="muted" style="margin:0">${esc(i.desc||'')}</p>
  <div class="small muted">📍 ${esc(i.where||'')}${h?` · <a href="${ROOT}h/${h.slug}.html#ideas">${esc(h.name)}</a>`:' · Open to the whole city'}</div>
  <div class="foot"><span class="row" style="gap:8px">${av(p,28)}<span class="small"><b>${esc(p.name)}</b> ${p.flag||''}</span></span>
  <span class="row" style="gap:8px"><span class="small muted">${g.length} going</span><button class="btn sm ${mine?'mint':''}" data-join="${i.id}" aria-pressed="${!!mine}">${mine?'✓ You\'re in':'I\'m in'}</button></span></div></article>`;
}
document.addEventListener('click',e=>{
  const j=e.target.closest('[data-join]'); if(j){ const id=j.dataset.join; S.joined[id]=!S.joined[id]; if(!S.joined[id]) delete S.joined[id]; save(); toast(S.joined[id]?'You\'re in (demo). People see your first name only.':'Removed.'); document.dispatchEvent(new Event('hc:refresh')); }
  const d=e.target.closest('[data-del]'); if(d){ const id=d.dataset.del; S.ideas=S.ideas.filter(x=>x.id!==id); save(); document.dispatchEvent(new Event('hc:refresh')); toast('Idea deleted.'); }
});
function ideaForm(defaultHostel, cityWide){
  const m=me(); modal(`<h3>Suggest an idea</h3><form id="nf">
  <div class="field"><label for="nt">What's the plan?</label><input id="nt" required maxlength="70" placeholder="e.g. Sunset walk at the waterfront"></div>
  <div class="field"><label for="ntype">Type</label><select id="ntype">${Object.entries(HC.types).map(([k,v])=>`<option value="${k}">${HC.typeEmoji[k]} ${v}</option>`).join('')}</select></div>
  <div class="field"><label for="nh">Where is it open to?</label><select id="nh">${cityWide?'<option value="">Whole city (all hostels)</option>':''}${HC.hostels.map(h=>`<option value="${h.slug}" ${h.slug===defaultHostel?'selected':''}>${esc(h.name)}</option>`).join('')}${cityWide?'':''}</select></div>
  <div class="field"><label for="nw">When?</label><input id="nw" required maxlength="40" placeholder="e.g. Tomorrow · 6:00 pm"></div>
  <div class="field"><label for="np">Meeting point</label><input id="np" maxlength="60" placeholder="Public place or hostel lobby"><div class="hint">Tip: meet in public or in the common area, never in a private room.</div></div>
  <div class="field"><label for="nd">Details</label><textarea id="nd" maxlength="240" placeholder="What to bring, who it's for, rough cost"></textarea></div>
  <div class="row"><button class="btn" type="submit">Post idea</button><button class="btn ghost" type="button" data-close>Cancel</button></div>
  <p class="hint">Posting as <b>${esc(m.name)}</b>. Demo: your idea is saved only in this browser.</p></form>`,
  sh=>{ $('[data-close]',sh).onclick=closeModal; $('#nf',sh).onsubmit=e=>{ e.preventDefault();
    S.ideas.unshift({id:'u'+Date.now(), custom:true, hostel:$('#nh',sh).value, by:'me', type:$('#ntype',sh).value, title:$('#nt',sh).value.trim(), when:$('#nw',sh).value.trim(), where:$('#np',sh).value.trim()||'To be agreed in chat', desc:$('#nd',sh).value.trim(), going:['me']});
    S.joined['u'+S.ideas[0].id.slice(1)]=true; S.joined[S.ideas[0].id]=true; save(); closeModal(); toast('Idea posted (demo).'); document.dispatchEvent(new Event('hc:refresh')); }; });
}

/* ---------- pages ---------- */
const pages = {};

pages.landing = function(){
  const f=$('#wl'); if(f){ f.onsubmit=e=>{ e.preventDefault(); const em=$('#wl-email').value.trim(), c=$('#wl-city').value; S.waitlist.push({em,c,t:Date.now()}); save();
    f.innerHTML=`<div class="notice"><b>You're on the demo list. 🎉</b><br>This prototype stores nothing outside your browser. To really hear when we launch, email <a href="mailto:${HC.email}?subject=Hostel%20Connect%20waitlist&body=Please%20add%20me%20to%20the%20waitlist.%20I%27m%20heading%20to%3A%20${encodeURIComponent(c)}">${HC.email}</a>.</div>`; }; }
  const g=$('#sg-cards'); if(g) g.innerHTML=HC.hostels.slice(0,8).map(hostelCard).join('');
};

pages.explore = function(){
  const wrap=$('#hostel-list'), chips=$('#area-chips'); let area='All';
  chips.innerHTML=['All'].concat(HC.areas).map(a=>`<button class="chip btnlike" aria-pressed="${a==='All'}" data-a="${a}">${a}</button>`).join('');
  const q=$('#hq');
  function paint(){ const term=q.value.trim().toLowerCase(); const list=HC.hostels.filter(h=>(area==='All'||h.area===area)&&(!term||(h.name+' '+h.area).toLowerCase().includes(term)));
    wrap.innerHTML=list.length?list.map(hostelCard).join(''):'<div class="empty">No hostels match. Try another area.</div>'; $('#count').textContent=list.length+' hostel'+(list.length===1?'':'s'); $('#blurb').textContent=area==='All'?'Singapore is small, so travellers move between areas all day. Pick the hostel you are in, or just browse.':HC.areaBlurb[area]; }
  chips.addEventListener('click',e=>{ const b=e.target.closest('[data-a]'); if(!b) return; area=b.dataset.a; $$('[data-a]',chips).forEach(x=>x.setAttribute('aria-pressed',x===b)); paint(); });
  q.addEventListener('input',paint); paint();
};

pages.hostel = function(){
  const slug=document.body.dataset.slug, h=HC.hostel(slug); let tab=(location.hash||'#people').slice(1);
  const tabs=['people','photos','ideas','chat']; if(!tabs.includes(tab)) tab='people';
  const hereIds=()=>HC.here[slug].filter(i=>!isBlocked(i));
  function setTab(t){ tab=t; $$('.tab').forEach(b=>b.setAttribute('aria-selected',b.dataset.t===t)); $$('.panel').forEach(p=>p.hidden=p.id!=='tab-'+t); history.replaceState(null,'','#'+t); if(t==='chat') scrollChat(); }
  $$('.tab').forEach(b=>b.onclick=()=>setTab(b.dataset.t));
  // check in
  const cib=$('#checkin'); function paintCI(){ const checked=S.me&&S.me.hostel===slug; cib.textContent=checked?'✓ Checked in here':'Check in here'; cib.className='btn '+(checked?'mint':'sun'); }
  cib.onclick=()=>{ if(!S.me){ location.href=ROOT+'join.html?h='+slug; return; } S.me.hostel=(S.me.hostel===slug)?'':slug; save(); paintCI(); renderPeople(); toast(S.me.hostel?'Checked in (demo). Others see your first name only; your room stays hidden.':'You are no longer shown here.'); };
  function renderPeople(){ paintCI(); const ids=hereIds(); const meHere=S.me&&S.me.hostel===slug&&!S.me.hidden;
    $('#here-count').textContent=ids.length+(meHere?1:0);
    $('#people-list').innerHTML=(meHere?`<div class="card person">${av(me(),56)}<div><h3>${esc(S.me.name)} <span class="chip mint">You</span></h3><div class="meta">${S.me.flag||''} Visible to people at this hostel</div></div><div class="acts"><a class="btn sm ghost" href="${ROOT}profile.html">Edit</a></div></div>`:'')+
      ids.map(i=>{ const p=HC.person(i); return `<div class="card person">${av(p,56)}<div><h3>${esc(p.name)} ${p.flag} ${demoTag}</h3><div class="meta">${esc(p.age)} · ${esc(p.from)}</div><div class="meta"><span class="private">🔒 Room hidden</span> ${p.tags.slice(0,2).map(t=>`<span class="chip">${esc(t)}</span>`).join(' ')}</div></div><div class="acts"><a class="btn sm" href="${ROOT}messages.html#${p.id}">Say hi</a><a class="btn sm ghost" href="${ROOT}profile.html?u=${p.id}">Profile</a><button class="kebab" data-menu="${p.id}" data-kind="profile" data-label="${esc(p.name)}'s profile" aria-label="More actions for ${esc(p.name)}">⋯</button></div></div>`; }).join('')||'<div class="empty">Nobody visible right now.</div>'; }
  // photos
  function photoList(){ const base=HC.scenes.map((sc,i)=>({id:'p'+i,src:scene(sc.id),cap:sc.cap,alt:sc.alt,by:HC.here[slug][i%HC.here[slug].length],seed:true})); const base2=base.slice((HC.hostels.indexOf(h))%4).concat(base.slice(0,(HC.hostels.indexOf(h))%4)).slice(0,6); return (S.photos[slug]||[]).concat(base2).filter(p=>!isBlocked(p.by)); }
  function renderPhotos(){ $('#wall').innerHTML=photoList().map(p=>{ const pr=person(p.by); return `<figure><img src="${p.src}" alt="${esc(p.alt||p.cap)}" loading="lazy"><figcaption><span class="who">${av(pr,22,'')}${esc(pr.name)} ${p.seed?demoTag:''}</span>${p.by==='me'?`<button class="kebab" data-delp="${p.id}" aria-label="Delete photo">🗑</button>`:`<button class="kebab" data-menu="${p.by}" data-kind="photo" data-label="Photo: ${esc(p.cap)}" aria-label="More actions">⋯</button>`}</figcaption></figure>`; }).join(''); }
  document.addEventListener('click',e=>{ const d=e.target.closest('[data-delp]'); if(d){ S.photos[slug]=(S.photos[slug]||[]).filter(p=>p.id!==d.dataset.delp); save(); renderPhotos(); toast('Photo deleted.'); }});
  $('#upload').onchange=function(){ const f=this.files[0]; if(!f) return; if(!/^image\//.test(f.type)){ toast('Please choose an image.'); return; }
    const rd=new FileReader(); rd.onload=()=>{ const img=new Image(); img.onload=()=>{ const max=720, r=Math.min(1,max/Math.max(img.width,img.height)); const c=document.createElement('canvas'); c.width=Math.round(img.width*r); c.height=Math.round(img.height*r); c.getContext('2d').drawImage(img,0,0,c.width,c.height); const src=c.toDataURL('image/jpeg',.72);
      modal(`<h3>Share to the photo wall</h3><img src="${src}" alt="Preview of your photo" style="border-radius:14px;border:2px solid var(--ink);margin-bottom:12px;max-height:300px;width:auto"><div class="field"><label for="pc">Caption</label><input id="pc" maxlength="60" placeholder="What's happening?"></div><label class="check"><input type="checkbox" id="pok">This is my photo, and anyone clearly shown is happy for me to share it.</label><div class="row"><button class="btn" id="pp" disabled>Post photo</button><button class="btn ghost" data-close>Cancel</button></div><p class="hint">Demo: this photo stays in your browser only. It is not uploaded anywhere.</p>`,
      sh=>{ $('[data-close]',sh).onclick=closeModal; $('#pok',sh).onchange=e=>$('#pp',sh).disabled=!e.target.checked; $('#pp',sh).onclick=()=>{ (S.photos[slug]=S.photos[slug]||[]).unshift({id:'m'+Date.now(),src,cap:$('#pc',sh).value.trim()||'My photo',alt:'Photo shared by you',by:'me'}); if(save()){ closeModal(); renderPhotos(); toast('Photo posted (demo).'); } else S.photos[slug].shift(); }; }); };
      img.src=rd.result; }; rd.readAsDataURL(f); this.value=''; };
  // ideas
  function renderIdeas(){ const l=allIdeas().filter(i=>i.hostel===slug||(!i.hostel)); $('#ideas-list').innerHTML=l.map(ideaCard).join('')||'<div class="empty">No ideas yet. Be the first. 👇</div>'; }
  $('#new-idea').onclick=()=>ideaForm(slug,false);
  // chat
  const log=$('#log');
  function chatMsgs(){ if(!S.chat[slug]) S.chat[slug]=HC.chatSeed(slug); return S.chat[slug]; }
  function scrollChat(){ setTimeout(()=>{ log.scrollTop=log.scrollHeight; },30); }
  function renderChat(){ log.innerHTML='<div class="sysmsg">Demo chat · fictional travellers · first names only</div>'+chatMsgs().filter(m=>m.by==='me'||!isBlocked(m.by)).map(m=>{ const p=person(m.by); const mine=m.by==='me';
    return `<div class="msg ${mine?'me':''}">${mine?'':av(p,30)}<div><div class="by">${mine?'You':esc(p.name)+' '+p.flag} ${m.demo!==false&&!mine?demoTag:''}</div><div class="bub"><p>${esc(m.text)}</p><div class="t">${esc(m.t)}</div></div></div>${mine?'':`<button class="kebab mk" data-menu="${m.by}" data-kind="message" data-label="Message: ${esc(m.text.slice(0,60))}" aria-label="Report or block">⚑</button>`}</div>`; }).join(''); scrollChat(); }
  const replies=['Sounds good to me!','Count me in 🙌','Nice one, see you downstairs.','Ooh, good idea. What time?','Welcome! First time in the city?','I will bring snacks.','Anyone else keen? The more the merrier.'];
  $('#chat-form').onsubmit=e=>{ e.preventDefault(); const inp=$('#chat-in'); const txt=inp.value.trim(); if(!txt) return; chatMsgs().push({id:'c'+Date.now(),by:'me',text:txt,t:'Just now',demo:false}); inp.value=''; save(); renderChat();
    const pool=hereIds(); if(pool.length){ const who=pool[Math.floor(Math.random()*pool.length)]; $('#typing').textContent=HC.person(who).name+' is typing…';
      setTimeout(()=>{ $('#typing').textContent=''; chatMsgs().push({id:'r'+Date.now(),by:who,text:replies[Math.floor(Math.random()*replies.length)],t:'Just now'}); save(); renderChat(); },1500); } };
  $('#clear-chat').onclick=()=>{ delete S.chat[slug]; save(); renderChat(); toast('Demo chat reset.'); };
  const all=()=>{ renderPeople(); renderPhotos(); renderIdeas(); renderChat(); };
  document.addEventListener('hc:refresh',all); all(); setTab(tab);
};

pages.meetups = function(){
  let type='all', scope='all'; const chips=$('#type-chips');
  chips.innerHTML=[['all','All']].concat(Object.entries(HC.types)).map(([k,v])=>`<button class="chip btnlike" aria-pressed="${k==='all'}" data-t="${k}">${HC.typeEmoji[k]||'✨'} ${v}</button>`).join('');
  chips.addEventListener('click',e=>{ const b=e.target.closest('[data-t]'); if(!b) return; type=b.dataset.t; $$('[data-t]',chips).forEach(x=>x.setAttribute('aria-pressed',x===b)); paint(); });
  const sel=$('#scope'); sel.innerHTML='<option value="all">All Singapore</option>'+(S.me&&S.me.hostel?'<option value="mine">My hostel</option>':'')+HC.hostels.map(h=>`<option value="${h.slug}">${esc(h.name)}</option>`).join(''); sel.onchange=()=>{ scope=sel.value; paint(); };
  function paint(){ let l=allIdeas(); if(type!=='all') l=l.filter(i=>i.type===type); if(scope==='mine') l=l.filter(i=>i.hostel===S.me.hostel||!i.hostel); else if(scope!=='all') l=l.filter(i=>i.hostel===scope);
    $('#feed').innerHTML=l.map(ideaCard).join('')||'<div class="empty">Nothing here yet. Suggest something! ✨</div>'; }
  $('#new-idea').onclick=()=>ideaForm(S.me&&S.me.hostel||'',true);
  document.addEventListener('hc:refresh',paint); paint();
};

pages.messages = function(){
  const dm=$('.dm'), list=$('#dmlist'), pane=$('#thread'); let cur=null;
  function convo(id){ if(!S.dms[id]){ const seed=HC.dmSeed.find(d=>d.with===id); S.dms[id]=seed?seed.msgs.map(m=>Object.assign({},m)):[]; } return S.dms[id]; }
  function ids(){ const set=new Set(HC.dmSeed.map(d=>d.with)); Object.keys(S.dms).forEach(k=>set.add(k)); return Array.from(set).filter(i=>!isBlocked(i)&&HC.person(i)); }
  function paintList(){ list.innerHTML=ids().map(i=>{ const p=HC.person(i), m=convo(i), last=m[m.length-1]; const unread=!S.read[i]&&last&&!last.me&&HC.dmSeed.some(d=>d.with===i); return `<button class="dmitem" data-id="${i}" aria-current="${cur===i}">${av(p,44)}<div><b>${esc(p.name)} ${p.flag} ${unread?'<span class="chip pink">New</span>':''}</b><span>${last?esc((last.me?'You: ':'')+last.text):'Say hi 👋'}</span></div></button>`; }).join('')||'<div class="empty">No conversations. Say hi to someone at your hostel.</div>'; paintBadge(); }
  function open(id){ cur=id; S.read[id]=true; save(); dm.classList.add('thread'); const p=HC.person(id); location.hash=id; paintList();
    pane.innerHTML=`<div class="card" style="padding:0;display:flex;flex-direction:column;height:min(66vh,560px);overflow:hidden"><div class="row" style="padding:12px 14px;border-bottom:2px solid var(--ink)"><button class="btn sm ghost backbtn" id="back">←</button>${av(p,40)}<div><b>${esc(p.name)} ${p.flag}</b> ${demoTag}<div class="small muted">First name only · room hidden</div></div><div style="margin-left:auto" class="row"><a class="btn sm ghost" href="${ROOT}profile.html?u=${id}">Profile</a><button class="kebab" data-menu="${id}" data-kind="conversation" data-label="Conversation with ${esc(p.name)}" aria-label="Report or block">⋯</button></div></div>
    <div class="log" id="dlog" style="flex:1;overflow:auto;padding:14px;display:flex;flex-direction:column;gap:10px"></div><div class="typing" id="dtyping"></div>
    <form id="dform" style="display:flex;gap:8px;padding:10px;border-top:2px solid var(--ink)"><input id="din" placeholder="Message ${esc(p.name)}…" maxlength="400" autocomplete="off" aria-label="Message"><button class="btn" type="submit">Send</button></form></div>`;
    $('#back').onclick=()=>{ dm.classList.remove('thread'); cur=null; history.replaceState(null,'',location.pathname); paintList(); };
    const paintLog=()=>{ const l=$('#dlog'); l.innerHTML='<div class="sysmsg">Demo conversation</div>'+convo(id).map(m=>`<div class="msg ${m.me?'me':''}"><div><div class="bub"><p>${esc(m.text)}</p></div></div></div>`).join(''); l.scrollTop=l.scrollHeight; }; paintLog();
    $('#dform').onsubmit=e=>{ e.preventDefault(); const t=$('#din').value.trim(); if(!t) return; convo(id).push({me:true,text:t}); $('#din').value=''; save(); paintLog(); paintList(); $('#dtyping').textContent=p.name+' is typing…';
      setTimeout(()=>{ if(cur!==id) return; $('#dtyping').textContent=''; convo(id).push({me:false,text:replies[Math.floor(Math.random()*replies.length)]}); save(); paintLog(); paintList(); },1600); }; }
  const replies=['Haha love that. Let\'s do it.','Sounds great, see you in the lobby!','Thanks for the message 😊','Which area are you exploring today?','Yes! I was just about to suggest the same.'];
  list.addEventListener('click',e=>{ const b=e.target.closest('[data-id]'); if(b) open(b.dataset.id); });
  document.addEventListener('hc:refresh',()=>{ if(cur&&isBlocked(cur)){ cur=null; dm.classList.remove('thread'); pane.innerHTML='<div class="empty">Conversation hidden because you blocked this person.</div>'; } paintList(); });
  paintList(); const h=location.hash.slice(1); if(h&&HC.person(h)) open(h);
};

pages.profile = function(){
  const u=new URLSearchParams(location.search).get('u'); const box=$('#profile'); 
  function row(label,val){ return `<div class="switch"><span>${label}</span><b>${val}</b></div>`; }
  function paint(){
    if(u&&u!=='me'&&HC.person(u)){ const p=HC.person(u), bl=isBlocked(u);
      box.innerHTML=`<div class="prof"><div class="card center">${av(p,132,'avatar big')}<h1 style="font-size:2rem;margin-bottom:6px">${esc(p.name)} ${p.flag}</h1><div class="muted">${esc(p.age)} · from ${esc(p.from)}</div><div style="margin:10px 0"><span class="demo-tag">Demo profile</span></div>
      <div class="private">🔒 First name only · room hidden</div><div class="row" style="justify-content:center;margin-top:16px">${bl?`<button class="btn ghost" id="unb">Unblock</button>`:`<a class="btn" href="${ROOT}messages.html#${p.id}">Message</a><button class="btn ghost" data-menu="${p.id}" data-kind="profile" data-label="${esc(p.name)}'s profile">⋯ Report / Block</button>`}</div></div>
      <div class="grid"><div class="card"><h3>About</h3><p>${esc(p.bio)}</p><h3>Into</h3><div class="pill-list">${p.tags.map(t=>`<span class="chip sun">${esc(t)}</span>`).join('')}</div></div><div class="card"><h3>Places</h3><div class="pill-list">${p.trips.map(t=>`<span class="chip">${esc(t)}</span>`).join('')}</div></div>
      <div class="card"><h3>Where they are</h3>${(()=>{const h=HC.hostels.find(h=>HC.here[h.slug].includes(p.id)); return h?`<a href="${ROOT}h/${h.slug}.html">${esc(h.name)}</a> <span class="muted">· ${esc(h.area)}</span>`:'Hidden';})()}</div></div></div>`;
      const ub=$('#unb'); if(ub) ub.onclick=()=>{ S.blocked=S.blocked.filter(x=>x!==u); save(); paint(); toast('Unblocked.'); }; return; }
    const m=me();
    box.innerHTML=`<div class="prof"><div class="card center">${av(m,132,'avatar big')}<h1 style="font-size:2rem;margin-bottom:6px">${esc(m.name)} ${m.flag||''}</h1><div class="muted">${S.me?'Age '+esc(S.me.age)+' · from '+esc(S.me.from):'You haven\'t checked in yet'}</div><div class="private" style="margin-top:10px">🔒 First name only · room hidden</div>${S.me?'':`<p style="margin-top:16px"><a class="btn" href="${ROOT}join.html">Check in to create your profile</a></p>`}</div>
    <div class="grid">${S.me?`<form class="card" id="pf"><h3>Edit profile</h3><div class="field"><label for="pb">About you</label><textarea id="pb" maxlength="200">${esc(S.me.bio||'')}</textarea></div><div class="field"><label for="pt">Interests (comma separated)</label><input id="pt" value="${esc((S.me.tags||[]).join(', '))}" maxlength="80"></div><button class="btn" type="submit">Save</button></form>
    <div class="card"><h3>Privacy</h3><div class="switch"><span>Show my first name only<div class="hint">Always on. Last names are never collected.</div></span><input type="checkbox" checked disabled aria-label="First name only, always on"></div><div class="switch"><span>Hide my exact room<div class="hint">Always on. Rooms and bed numbers are never shown.</div></span><input type="checkbox" checked disabled aria-label="Room hidden, always on"></div><div class="switch"><label for="vis" style="margin:0">Show me in 'Who's here'<div class="hint">Turn off to browse invisibly.</div></label><input id="vis" type="checkbox" ${S.me.hidden?'':'checked'}></div></div>
    <div class="card"><h3>Blocked people</h3>${S.blocked.length?S.blocked.map(id=>{const p=HC.person(id); return `<div class="switch"><span class="row">${av(p,32)}<b>${esc(p.name)}</b></span><button class="btn sm ghost" data-unb="${id}">Unblock</button></div>`}).join(''):'<p class="muted">Nobody blocked.</p>'}</div>
    <div class="card"><h3>Demo controls</h3><p class="muted small">Everything lives in this browser only.</p><button class="btn danger sm" id="reset">Reset demo data</button></div>`:`<div class="card"><h3>Blocked people</h3>${S.blocked.length?S.blocked.map(id=>{const p=HC.person(id); return `<div class="switch"><span class="row">${av(p,32)}<b>${esc(p.name)}</b></span><button class="btn sm ghost" data-unb="${id}">Unblock</button></div>`}).join(''):'<p class="muted">Nobody blocked.</p>'}</div>`}</div></div>`;
    const pf=$('#pf'); if(pf) pf.onsubmit=e=>{ e.preventDefault(); S.me.bio=$('#pb').value.trim(); S.me.tags=$('#pt').value.split(',').map(s=>s.trim()).filter(Boolean).slice(0,6); save(); toast('Profile saved.'); };
    const v=$('#vis'); if(v) v.onchange=()=>{ S.me.hidden=!v.checked; save(); toast(v.checked?'You are visible at your hostel.':'You are hidden.'); };
    $$('[data-unb]').forEach(b=>b.onclick=()=>{ S.blocked=S.blocked.filter(x=>x!==b.dataset.unb); save(); paint(); toast('Unblocked.'); });
    const r=$('#reset'); if(r) r.onclick=()=>{ localStorage.removeItem(KEY); load(); toast('Demo data reset.'); setTimeout(()=>location.reload(),600); };
  }
  document.addEventListener('hc:refresh',paint); paint();
};

pages.join = function(){
  const f=$('#flow'); let step=1; const d={name:'',year:'',country:'',avatar:0,hostel:new URLSearchParams(location.search).get('h')||'',tags:[]};
  const avatars=[{skin:'#f2c9a0',hair:'#6b3e1d',style:0,bg:'#FFC93C'},{skin:'#8d5524',hair:'#16163A',style:1,bg:'#2EE6A6'},{skin:'#c68642',hair:'#2b1a10',style:2,bg:'#FF6B9D'},{skin:'#f6d5b8',hair:'#c4501f',style:3,bg:'#4CC9F0'},{skin:'#a8693a',hair:'#16163A',style:2,bg:'#7C6BFF'},{skin:'#e0ac82',hair:'#3b2314',style:0,bg:'#FFC93C'}];
  const countries=[['🇸🇬','Singapore'],['🇦🇺','Australia'],['🇧🇷','Brazil'],['🇨🇦','Canada'],['🇨🇳','China'],['🇫🇷','France'],['🇩🇪','Germany'],['🇮🇳','India'],['🇮🇩','Indonesia'],['🇮🇪','Ireland'],['🇯🇵','Japan'],['🇲🇾','Malaysia'],['🇳🇿','New Zealand'],['🇵🇭','Philippines'],['🇰🇷','South Korea'],['🇪🇸','Spain'],['🇸🇪','Sweden'],['🇹🇭','Thailand'],['🇬🇧','United Kingdom'],['🇺🇸','United States'],['🌍','Somewhere else']];
  const interests=['Food','Nightlife','Hiking','Photography','Coffee','Board games','Live music','Museums','Yoga','Beach','Karaoke','Street art'];
  const bar=()=>`<div class="progress" aria-label="Step ${step} of 4">${[1,2,3,4].map(i=>`<i class="${i<=step?'on':''}"></i>`).join('')}</div>`;
  function render(){
    if(step===1) f.innerHTML=bar()+`<h2>Hi there 👋</h2><p class="muted">Hostel Connect is for travellers aged 18 and over. We only show your first name.</p>
    <form id="s1"><div class="field"><label for="jn">First name</label><input id="jn" required maxlength="20" autocomplete="given-name" value="${esc(d.name)}"><div class="hint">First name or nickname only. No last names.</div></div>
    <div class="field"><label for="jy">Year of birth</label><select id="jy" required><option value="">Select</option>${Array.from({length:70},(_,i)=>2026-18-i).map(y=>`<option ${String(y)===d.year?'selected':''}>${y}</option>`).join('')}</select><div class="hint">You must be 18 or over. Only your age range is shown to others.</div></div>
    <div class="field"><label for="jc">Where are you from?</label><select id="jc" required><option value="">Select</option>${countries.map(([fl,c])=>`<option value="${c}" ${c===d.country?'selected':''}>${fl} ${c}</option>`).join('')}</select></div>
    <div class="field"><label>Pick an avatar</label><div class="row" id="avs">${avatars.map((a,i)=>`<button type="button" class="avatar-pick" data-i="${i}" aria-label="Avatar ${i+1}" aria-pressed="${i===d.avatar}" style="border:3px solid ${i===d.avatar?'#5B4BFF':'#16163A'};border-radius:50%;padding:0;background:none;cursor:pointer;box-shadow:${i===d.avatar?'0 0 0 3px #FFC93C':'none'}"><img src="${HC.avatar(a)}" width="52" height="52" alt="" style="border-radius:50%"></button>`).join('')}</div></div>
    <label class="check"><input type="checkbox" id="j18" required>I'm 18 or over and I agree to the <a href="${ROOT}guidelines.html" target="_blank" rel="noopener">community guidelines</a>.</label><button class="btn" type="submit">Next</button></form>`;
    if(step===2) f.innerHTML=bar()+`<h2>Where are you staying?</h2><p class="muted">Singapore hostels for now. Pick yours and check in. Your room is never shown.</p><form id="s2"><div class="pick" role="radiogroup" aria-label="Hostel">${HC.hostels.map(h=>`<label><input type="radio" name="h" value="${h.slug}" ${h.slug===d.hostel?'checked':''} required><span><b>${esc(h.name)}</b><br><span class="small muted">${esc(h.area)}</span></span></label>`).join('')}</div><div class="row" style="margin-top:16px"><button class="btn ghost" type="button" id="bk">Back</button><button class="btn" type="submit">Next</button></div><p class="hint">Not here? <a href="mailto:${HC.email}?subject=Hostel%20missing%20from%20Hostel%20Connect">Tell us which hostel to add</a>.</p></form>`;
    if(step===3) f.innerHTML=bar()+`<h2>What are you into?</h2><p class="muted">Pick up to 5. It helps people find a plan that fits.</p><form id="s3"><div class="pill-list" id="ints">${interests.map(t=>`<button type="button" class="chip btnlike" aria-pressed="${d.tags.includes(t)}" data-t="${t}">${t}</button>`).join('')}</div><div class="row" style="margin-top:20px"><button class="btn ghost" type="button" id="bk">Back</button><button class="btn" type="submit">Next</button></div></form>`;
    if(step===4){ const h=HC.hostel(d.hostel); f.innerHTML=bar()+`<h2>Check in 🎉</h2><div class="card"><div class="row nowrap">${av(avatars[d.avatar],64)}<div><h3 style="margin:0">${esc(d.name)}</h3><div class="muted">${esc(h.name)} · ${esc(h.area)}</div></div></div></div>
    <div class="notice" style="margin:16px 0"><b>Your privacy</b><ul style="margin:6px 0 0;padding-left:18px"><li>Only your first name and age range are shown.</li><li>Your room and bed are never shown to anyone.</li><li>You can hide yourself or leave a hostel any time.</li></ul></div>
    <form id="s4"><div class="row"><button class="btn ghost" type="button" id="bk">Back</button><button class="btn sun" type="submit">Check in (demo)</button></div></form>`; }
    if(step===5){ const h=HC.hostel(S.me.hostel); f.innerHTML=`<div class="center"><div style="font-size:3.4rem">🎒</div><h2>You're checked in, ${esc(S.me.name)}!</h2><p class="muted">Demo account saved in this browser. Here's what to do next.</p><div class="grid"><a class="btn" href="${ROOT}h/${h.slug}.html#chat">Say hi in the ${esc(h.name)} chat</a><a class="btn ghost" href="${ROOT}meetups.html">See today's ideas</a><a class="btn ghost" href="${ROOT}h/${h.slug}.html#people">See who's here</a></div></div>`; }
    wire(); window.scrollTo({top:0});
  }
  function wire(){
    const bk=$('#bk'); if(bk) bk.onclick=()=>{ step--; render(); };
    const s1=$('#s1'); if(s1){ $('#avs').onclick=e=>{ const b=e.target.closest('[data-i]'); if(b){ d.avatar=+b.dataset.i; d.name=$('#jn').value; d.year=$('#jy').value; d.country=$('#jc').value; render(); } };
      s1.onsubmit=e=>{ e.preventDefault(); d.name=$('#jn').value.trim().split(/\s+/)[0]; d.year=$('#jy').value; d.country=$('#jc').value; if(2026-(+d.year)<18){ toast('Hostel Connect is 18+ only.'); return; } step=2; render(); }; }
    const s2=$('#s2'); if(s2) s2.onsubmit=e=>{ e.preventDefault(); d.hostel=$('input[name=h]:checked').value; step=3; render(); };
    const s3=$('#s3'); if(s3){ $('#ints').onclick=e=>{ const b=e.target.closest('[data-t]'); if(!b) return; const t=b.dataset.t; if(d.tags.includes(t)) d.tags=d.tags.filter(x=>x!==t); else if(d.tags.length<5) d.tags.push(t); else toast('Up to 5.'); $$('#ints [data-t]').forEach(x=>x.setAttribute('aria-pressed',d.tags.includes(x.dataset.t))); }; s3.onsubmit=e=>{ e.preventDefault(); step=4; render(); }; }
    const s4=$('#s4'); if(s4) s4.onsubmit=e=>{ e.preventDefault(); const a=avatars[d.avatar], c=countries.find(x=>x[1]===d.country)||['🌍',d.country]; const age=2026-(+d.year); const rng=age<25?'20s':age<30?'20s':age<40?'30s':age<50?'40s':'50+';
      S.me=Object.assign({name:d.name,flag:c[0],from:d.country,age:(age<25?'18-24':rng),bio:'',tags:d.tags,trips:['Singapore'],hostel:d.hostel,hidden:false},a); save(); step=5; render(); };
  }
  render();
};

/* ---------- boot ---------- */
document.addEventListener('DOMContentLoaded',()=>{
  paintBadge(); const p=document.body.dataset.page; if(pages[p]) pages[p]();
});
})();
