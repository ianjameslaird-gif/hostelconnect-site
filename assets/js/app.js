/* Hostel Connect: shared UI (toast, modal) and the ideas board (approved member ideas from Supabase). */
(function(){
'use strict';
const HC = window.HC;
const $ = (s,r=document)=>r.querySelector(s);
const $$ = (s,r=document)=>Array.from(r.querySelectorAll(s));
const esc = s => String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ROOT = document.body.dataset.root || '';
const T = (k,v,d) => window.HC_T ? window.HC_T(k,v,d) : d;

let toastT;
function toast(msg){ let t=$('.toast'); if(!t){ t=document.createElement('div'); t.className='toast'; t.setAttribute('role','status'); document.body.appendChild(t);} t.textContent=msg; t.classList.add('show'); clearTimeout(toastT); toastT=setTimeout(()=>t.classList.remove('show'),3200); }
function modal(html, onOpen){
  let m=$('.modal'); if(!m){ m=document.createElement('div'); m.className='modal'; m.innerHTML='<div class="sheet" role="dialog" aria-modal="true"></div>'; document.body.appendChild(m);
    m.addEventListener('click',e=>{ if(e.target===m) closeModal(); }); document.addEventListener('keydown',e=>{ if(e.key==='Escape') closeModal(); }); }
  $('.sheet',m).innerHTML=html; m.classList.add('open'); const f=$('input,textarea,select,button',m); if(f) f.focus(); if(onOpen) onOpen($('.sheet',m));
}
function closeModal(){ const m=$('.modal'); if(m) m.classList.remove('open'); }
window.HCui = {toast,modal,closeModal};

/* ---------- ideas board: approved ideas posted by members ---------- */
let IDEAS=null, LOAD_ERR=false;
const R=()=>window.HCreal;
function ideaEmpty(where,slug){
  const h=where?T('noIdeasAt',{where:esc(where)},'No ideas yet. Be the first to suggest a plan at '+esc(where)+'.'):T('noIdeasYet',null,'No ideas yet. Be the first to suggest a plan.');
  return `<div class="card empty-cta"><div class="big" aria-hidden="true">💡</div><h3>${h}</h3>
  <p class="muted">${T('noIdeasSub',null,'Share a hawker crawl, a sunrise walk or a quiz night. Ideas appear here after a quick check.')}</p>
  <div class="row" style="justify-content:center"><button class="btn sun" type="button" data-suggest${slug?` data-hostel="${esc(slug)}"`:''}>${T('suggestIdea',null,'＋ Suggest an idea')}</button></div></div>`;
}
document.addEventListener('click',e=>{ const b=e.target.closest('[data-suggest]'); if(!b) return; const h=b.dataset.hostel||''; if(R()) R().ideaForm(h,!h); });
async function loadIdeas(hostel){ try{ IDEAS=await R().realIdeas(hostel); }catch(e){ IDEAS=[]; LOAD_ERR=true; } document.dispatchEvent(new Event('hc:refresh')); }

const pages = {};
pages.hostel = function(){
  const slug=document.body.dataset.slug; let tab=(location.hash||'#stories').slice(1);
  const tabs=['stories','ideas']; if(!tabs.includes(tab)) tab='stories';
  function setTab(t){ tab=t; $$('.tab[data-t]').forEach(b=>b.setAttribute('aria-selected',b.dataset.t===t)); $$('.panel').forEach(p=>p.hidden=p.id!=='tab-'+t); history.replaceState(null,'','#'+t); }
  $$('.tab[data-t]').forEach(b=>b.onclick=()=>setTab(b.dataset.t));
  const box=$('#ideas-list');
  function paint(){ if(!box||IDEAS===null) return; if(box) box.innerHTML=IDEAS.length?IDEAS.map(i=>R().realIdeaCard(i)).join(''):(LOAD_ERR?'<div class="empty card">'+T('noIdeasErr',null,'Ideas could not be loaded right now. Please try again later.')+'</div>':ideaEmpty(HC.hostel(slug).name,slug)); }
  document.addEventListener('hc:refresh',paint); setTab(tab);
  const start=()=>{ if(R()) loadIdeas(slug); else setTimeout(start,100); }; start();
};

pages.meetups = function(){
  let type='all', scope='all'; const chips=$('#type-chips'), feed=$('#feed');
  const tMap=T('types',null,HC.types); chips.innerHTML=[['all',T('all',null,'All')]].concat(Object.entries(HC.types)).map(([k,v])=>`<button class="chip btnlike" aria-pressed="${k==='all'}" data-t="${k}">${HC.typeEmoji[k]||'✨'} ${(tMap&&tMap[k])||v}</button>`).join('');
  chips.addEventListener('click',e=>{ const b=e.target.closest('[data-t]'); if(!b) return; type=b.dataset.t; $$('[data-t]',chips).forEach(x=>x.setAttribute('aria-pressed',x===b)); paint(); });
  const sel=$('#scope'); sel.innerHTML='<option value="all">'+T('allSg',null,'All Singapore')+'</option>'+HC.hostels.map(h=>`<option value="${h.slug}">${esc(h.name)}</option>`).join(''); sel.onchange=()=>{ scope=sel.value; paint(); };
  function paint(){ if(IDEAS===null) return; let l=IDEAS; if(type!=='all') l=l.filter(i=>i.type===type); if(scope!=='all') l=l.filter(i=>i.hostel===scope||!i.hostel);
    feed.innerHTML=l.length?l.map(i=>R().realIdeaCard(i)).join(''):(LOAD_ERR?'<div class="empty card">'+T('noIdeasErr',null,'Ideas could not be loaded right now. Please try again later.')+'</div>':(IDEAS.length?'<div class="empty card">'+T('noIdeasFilter',null,'No ideas match these filters.')+'</div>':ideaEmpty(''))); }
  const nb=$('#new-idea'); if(nb) nb.onclick=()=>{ if(R()) R().ideaForm('',true); };
  document.addEventListener('hc:refresh',paint);
  const start=()=>{ if(R()) loadIdeas(null); else setTimeout(start,100); }; start();
};

document.addEventListener('click',e=>{ $$('.lang-sw[open]').forEach(d=>{ if(!d.contains(e.target)) d.removeAttribute('open'); }); });
document.addEventListener('DOMContentLoaded',()=>{ const p=document.body.dataset.page; if(pages[p]) pages[p](); });
})();
