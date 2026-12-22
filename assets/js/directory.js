/* Hostel Connect directory: country > city > area, with an interactive map (Leaflet + OpenStreetMap). */
(function(){
'use strict';
const HC=window.HC, R=()=>window.HCreal;
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>Array.from(r.querySelectorAll(s));
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ROOT=document.body.dataset.root||'';
const LROOT=document.body.dataset.base!==undefined?document.body.dataset.base:ROOT;
const T=(k,v,d)=>window.HC_T?window.HC_T(k,v,d):d;
const counts={}; HC.hostels.forEach(h=>counts[h.country]=(counts[h.country]||0)+1);
const st={country:'SG',city:'',area:'',q:'',sel:''};
let stats={}, map=null, mapReady=false;

/* ---------- url state ---------- */
(function(){ const p=new URLSearchParams(location.search); const c=(p.get('country')||p.get('c')||'').toUpperCase();
  if(c==='ALL') st.country=''; else if(c&&HC.country(c)) st.country=c; st.city=p.get('city')||''; st.area=p.get('area')||''; })();
function pushUrl(){ const p=new URLSearchParams(); p.set('country',st.country||'ALL'); if(st.city) p.set('city',st.city); if(st.area) p.set('area',st.area); history.replaceState(null,'','?'+p.toString()+(st.sel?'#'+st.sel:'')); }

/* ---------- helpers ---------- */
const inCountry=()=>HC.hostels.filter(h=>!st.country||h.country===st.country);
const cityList=()=>Array.from(new Set(inCountry().map(h=>h.city)));
function filtered(){ const t=st.q.trim().toLowerCase();
  return inCountry().filter(h=>(!st.city||h.city===st.city)&&(!st.area||h.area===st.area)&&(!t||(h.name+' '+h.area+' '+(h.mrt||'')+' '+(h.address||'')).toLowerCase().includes(t))); }
function ratingHtml(h){ const bits=[]; if(h.rating) bits.push(`<span class="rate" title="${esc(h.rating.source)}"><span class="stars" aria-hidden="true">★</span> <b>${h.rating.value}</b>/${h.rating.scale} <span class="muted small">(${h.rating.count} ${/Google/.test(h.rating.source)?'Google ':''}${T('reviewsWord',null,'reviews')})</span></span>`);
  const s=stats[h.slug]; if(s) bits.push(`<span class="rate trav"><span class="stars" aria-hidden="true">★</span> <b>${s.avg}</b> <span class="muted small">(${s.count} ${T('reviewsWord',null,'traveller '+(s.count==1?'story':'stories'))})</span></span>`); return bits.join(' · '); }
function cover(h,w){ if(h.photo) return `<img src="${ROOT}${h.photo}" alt="${esc(h.photoAlt||h.name)}" loading="lazy" decoding="async" width="${w||400}" height="${Math.round((w||400)*.6)}">`;
  const hue=Array.from(h.slug).reduce((a,c)=>(a*31+c.charCodeAt(0))%360,7); const ini=h.name.replace(/[^A-Za-z0-9 ]/g,'').split(/\s+/).filter(Boolean).slice(0,2).map(x=>x[0]).join('').toUpperCase();
  return `<div class="ph-init" style="background:hsl(${hue} 70% 82%)" role="img" aria-label="${esc(h.name)} (no photo yet)"><span>${esc(ini)}</span></div>`; }
function card(h){ const links=[`<a class="btn sm" href="${LROOT}h/${h.slug}.html">${T('viewListing',null,'View listing')}</a>`]; if(h.lat) links.push(`<button type="button" class="btn sm ghost" data-pin="${h.slug}">${T('mapBtn',null,'📍 Map')}</button>`);
  if(h.website) links.push(`<a class="btn sm ghost" href="${esc(h.website)}" target="_blank" rel="noopener nofollow">${T('website',null,'Website')}</a>`);
  return `<article class="card hostel-card${st.sel===h.slug?' sel':''}" id="c-${h.slug}" data-slug="${h.slug}"><a class="hc-img" href="${LROOT}h/${h.slug}.html" tabindex="-1" aria-hidden="true">${cover(h)}</a>
  <div class="hc-body"><div class="row" style="gap:6px"><span class="chip">${esc(h.area)}</span></div><h3><a href="${LROOT}h/${h.slug}.html">${esc(h.name)}</a></h3>
  <p class="muted small" style="margin:0 0 6px">${esc(h.desc||'')}</p>
  <div class="small">${ratingHtml(h)}</div>${h.mrt?`<div class="small muted">🚇 ${esc(h.mrt)}</div>`:''}<div class="small muted">${esc(h.address||'')}</div>
  ${h.photo?`<div class="credit small muted">Photo: <a href="${esc(h.photoPage||h.photoSource)}" target="_blank" rel="noopener nofollow">${esc(h.photoCredit)}</a></div>`:''}
  <div class="row" style="gap:8px;margin-top:10px">${links.join('')}</div></div></article>`; }

/* ---------- render ---------- */
function renderControls(){
  const cities=cityList(); const cEl=$('#city-chips'), aEl=$('#area-chips');
  if(st.country && cities.length){ cEl.hidden=false; cEl.innerHTML='<span class="small muted lbl">'+T('cityLbl',null,'City')+'</span>'+(cities.length>1?[['',T('allCities',null,'All cities')]].concat(cities.map(c=>[c,c])):cities.map(c=>[c,c])).map(([v,t])=>`<button class="chip btnlike" aria-pressed="${(st.city||(cities.length===1?cities[0]:''))===v}" data-city="${esc(v)}">${esc(t)}</button>`).join(''); } else { cEl.hidden=true; cEl.innerHTML=''; }
  const base=inCountry().filter(h=>!st.city||h.city===st.city); const areas=HC.areas.filter(a=>base.some(h=>h.area===a));
  if(st.country && areas.length){ aEl.hidden=false; aEl.innerHTML='<span class="small muted lbl">'+T('areaLbl',null,'Area')+'</span>'+['All areas'].concat(areas).map(a=>`<button class="chip btnlike" aria-pressed="${(a==='All areas'&&!st.area)||a===st.area}" data-area="${a==='All areas'?'':esc(a)}">${esc(a==='All areas'?T('allAreas',null,'All areas'):a)} <span class="n">${a==='All areas'?base.length:base.filter(h=>h.area===a).length}</span></button>`).join(''); } else { aEl.hidden=true; aEl.innerHTML=''; }
  $('#search-row').hidden=!(st.country&&inCountry().length);
}
function renderList(){
  const L=$('#hostel-list'), cnt=$('#count'), hd=$('#dir-head');
  if(!st.country){ // world view: countries that have hostels
    const codes=Object.keys(counts).sort((a,b)=>HC.countryName(a).localeCompare(HC.countryName(b)));
    hd.innerHTML='<h2 class="dir-h">Every country with hostels</h2><p class="muted">Pick a country to see its hostels. More countries are on the way.</p>';
    L.className='cgrid'; L.innerHTML=codes.map(c=>`<button type="button" class="card ccard" data-country="${c}"><span class="flag" aria-hidden="true">${HC.countryFlag(c)}</span><span><b>${esc(HC.countryName(c))}</b><br><span class="muted small">${counts[c]} hostel${counts[c]==1?'':'s'}</span></span></button>`).join('');
    cnt.textContent=codes.length+' countr'+(codes.length==1?'y':'ies')+' with hostels'; return; }
  const name=HC.countryName(st.country), flag=HC.countryFlag(st.country);
  if(!counts[st.country]){
    hd.innerHTML=`<h2 class="dir-h">${flag} ${esc(name)}</h2>`; L.className='';
    L.innerHTML=`<div class="card soon"><div class="big" aria-hidden="true">🧳</div><h3>No hostels listed yet. Coming soon.</h3><p class="muted">We are launching in Singapore first and adding more countries soon.</p><button class="btn sun" type="button" data-country="SG">Browse Singapore hostels</button></div>`;
    cnt.textContent=''; return; }
  const list=filtered(); const cities=Array.from(new Set(list.map(h=>h.city)));
  hd.innerHTML=`<h2 class="dir-h">${flag} ${esc(name)}${st.city?' · '+esc(st.city):''}${st.area?' · '+esc(st.area):''}</h2>${st.area&&HC.areaBlurb[st.area]?`<p class="muted">${esc(HC.areaBlurb[st.area])}</p>`:''}`;
  L.className=''; L.innerHTML=list.length? cities.map(c=>`<section class="city-group" aria-label="${esc(c)}">${cities.length>1?`<h3 class="city-h">${esc(c)} <span class="muted small">${list.filter(h=>h.city===c).length} hostels</span></h3>`:''}<div class="hgrid">${list.filter(h=>h.city===c).map(card).join('')}</div></section>`).join('') : '<div class="empty card">'+T('noHostelsMatch',null,'No hostels match. Try another area or clear the search.')+'</div>';
  cnt.textContent=T('hostelsN',{n:list.length},list.length+' hostel'+(list.length===1?'':'s'));
}
function render(refit){ renderControls(); renderList(); pushUrl(); if(mapReady) renderMap(refit!==false); }

/* ---------- map (MapLibre GL + OpenFreeMap vector tiles; no API key) ---------- */
const STYLE='https://tiles.openfreemap.org/styles/bright';
const hostelBy=slug=>HC.hostels.find(h=>h.slug===slug);
const pinned=slug=>{ const h=hostelBy(slug); return !!(h&&h.lat!==undefined&&mapReady&&visibleSlugs.has(slug)); };
let visibleSlugs=new Set(), worldMarkers=[], popup=null, popupSlug='';
function loadCss(href){ const l=document.createElement('link'); l.rel='stylesheet'; l.href=href; document.head.appendChild(l); }
function loadJs(src){ return new Promise((res,rej)=>{ const s=document.createElement('script'); s.src=src; s.onload=res; s.onerror=rej; document.head.appendChild(s); }); }
let mapP=null; function ensureMap(){ if(!mapP) mapP=buildMap().then(()=>{ if(!mapReady) mapP=null; }); return mapP; }
function pinImage(fill,size){ const c=document.createElement('canvas'); c.width=size*2; c.height=Math.round(size*2*1.3); const x=c.getContext('2d'); const w=c.width,h=c.height,r=w*.46,cx=w/2,cy=r+4;
  x.beginPath(); x.moveTo(cx,h-3); x.bezierCurveTo(cx-r*1.15,cy+r*.85,cx-r,cy-r*.2,cx-r,cy); x.arc(cx,cy,r,Math.PI,0); x.bezierCurveTo(cx+r,cy-r*.2,cx+r*1.15,cy+r*.85,cx,h-3); x.closePath();
  x.shadowColor='rgba(22,22,58,.35)'; x.shadowBlur=6; x.shadowOffsetY=2; x.fillStyle=fill; x.fill(); x.shadowColor='transparent'; x.lineWidth=6; x.strokeStyle='#16163A'; x.stroke();
  x.beginPath(); x.arc(cx,cy,r*.38,0,Math.PI*2); x.fillStyle='#fff'; x.fill(); return x.getImageData(0,0,w,h); }
async function buildMap(){
  const box=$('#map');
  try{
    loadCss(ROOT+'assets/vendor/maplibre/maplibre-gl.css'); await loadJs(ROOT+'assets/vendor/maplibre/maplibre-gl.js');
    box.innerHTML=''; box.classList.add('live');
    map=new maplibregl.Map({container:box,style:STYLE,center:[10,20],zoom:1.4,minZoom:1,attributionControl:false,cooperativeGestures:true,locale:{'CooperativeGesturesHandler.WindowsHelpText':'Use Ctrl + scroll to zoom the map','CooperativeGesturesHandler.MacHelpText':'Use ⌘ + scroll to zoom the map','CooperativeGesturesHandler.MobileHelpText':'Use two fingers to move the map'}});
    map.addControl(new maplibregl.NavigationControl({showCompass:false}),'top-left');
    map.addControl(new maplibregl.AttributionControl({compact:true}));
    await new Promise((res,rej)=>{ map.once('load',res); map.once('error',e=>{ if(!map.loaded()) rej(e.error||e); }); setTimeout(()=>rej(new Error('timeout')),20000); });
    map.addImage('pin',pinImage('#5B4BFF',26),{pixelRatio:2}); map.addImage('pin-on',pinImage('#FFC93C',32),{pixelRatio:2});
    map.addSource('hostels',{type:'geojson',data:{type:'FeatureCollection',features:[]},cluster:true,clusterRadius:48,clusterMaxZoom:14});
    map.addLayer({id:'clusters',type:'circle',source:'hostels',filter:['has','point_count'],paint:{'circle-color':['step',['get','point_count'],'#5B4BFF',10,'#FF6B9D',25,'#16163A'],'circle-radius':['step',['get','point_count'],17,10,22,25,28],'circle-stroke-width':3,'circle-stroke-color':'#fff'}});
    map.addLayer({id:'cluster-count',type:'symbol',source:'hostels',filter:['has','point_count'],layout:{'text-field':['get','point_count_abbreviated'],'text-font':['Noto Sans Bold'],'text-size':14,'text-allow-overlap':true},paint:{'text-color':'#fff'}});
    map.addLayer({id:'pins',type:'symbol',source:'hostels',filter:['!',['has','point_count']],layout:{'icon-image':['case',['==',['get','slug'],st.sel||''],'pin-on','pin'],'icon-anchor':'bottom','icon-allow-overlap':true,'icon-size':1}});
    map.on('click','clusters',e=>{ const f=map.queryRenderedFeatures(e.point,{layers:['clusters']})[0]; map.getSource('hostels').getClusterExpansionZoom(f.properties.cluster_id).then(z=>map.easeTo({center:f.geometry.coordinates,zoom:z+.5})); });
    map.on('click','pins',e=>{ const f=e.features[0]; highlight(f.properties.slug,false,true); });
    ['clusters','pins'].forEach(l=>{ map.on('mouseenter',l,()=>map.getCanvas().style.cursor='pointer'); map.on('mouseleave',l,()=>map.getCanvas().style.cursor=''); });
    mapReady=true; renderMap(true); setTimeout(()=>map.resize(),200);
  }catch(e){ console.warn('map',e); box.classList.remove('live'); box.innerHTML='<div class="map-msg">The map could not be loaded on this device or connection. The list below still works.</div>'; if(map){ try{map.remove();}catch(x){} map=null; } mapReady=false; }
}
function popupHtml(h){ const r=h.rating?`<div class="pp-r">★ ${h.rating.value}/${h.rating.scale}</div>`:''; return `<div class="pp">${h.photo?`<img src="${ROOT}${h.photo}" alt="${esc(h.photoAlt||h.name)}" width="220" height="132" loading="lazy">`:''}<b>${esc(h.name)}</b><div class="pp-a">${esc(h.area)}, ${esc(h.city)}</div>${r}<a class="pp-l" href="${LROOT}h/${h.slug}.html">${T('viewListing',null,'View listing')} →</a></div>`; }
function closePopup(){ if(popup){ const p=popup; popup=null; p.off('close',onPopupClose); p.remove(); } popupSlug=''; }
function onPopupClose(){ popup=null; popupSlug=''; unhighlight(); }
function openPopup(h){ closePopup(); popupSlug=h.slug; popup=new maplibregl.Popup({offset:[0,-38],maxWidth:'240px',closeButton:true}).setLngLat([h.lng,h.lat]).setHTML(popupHtml(h)).addTo(map); popup.on('close',onPopupClose); }
function setPinIcons(){ if(mapReady&&map.getLayer('pins')) map.setLayoutProperty('pins','icon-image',['case',['==',['get','slug'],st.sel||''],'pin-on','pin']); }
function renderMap(refit){
  if(!mapReady) return; closePopup(); worldMarkers.forEach(m=>m.remove()); worldMarkers=[]; visibleSlugs=new Set();
  const src=map.getSource('hostels');
  if(!st.country){ // world view: one bubble per country that has hostels
    src.setData({type:'FeatureCollection',features:[]});
    const by={}; HC.hostels.filter(h=>h.lat!==undefined).forEach(h=>{ (by[h.country]=by[h.country]||[]).push(h); }); const pts=[];
    Object.keys(by).forEach(c=>{ const l=by[c], la=l.reduce((a,h)=>a+h.lat,0)/l.length, ln=l.reduce((a,h)=>a+h.lng,0)/l.length; pts.push([ln,la]);
      const el=document.createElement('button'); el.type='button'; el.className='hc-cb'; el.setAttribute('aria-label',HC.countryName(c)+', '+counts[c]+' hostels. Show hostels.'); el.innerHTML=`<span>${HC.countryFlag(c)}<b>${counts[c]}</b></span>`;
      el.onclick=()=>{ st.country=c; st.city=''; st.area=''; window.__cp&&window.__cp.set(c); render(true); }; worldMarkers.push(new maplibregl.Marker({element:el}).setLngLat([ln,la]).addTo(map)); });
    if(refit){ if(pts.length>1){ const bb=new maplibregl.LngLatBounds(pts[0],pts[0]); pts.forEach(p=>bb.extend(p)); map.fitBounds(bb,{padding:60,maxZoom:4,duration:700}); } else if(pts.length) map.easeTo({center:pts[0],zoom:3.2,duration:700}); else map.easeTo({center:[10,20],zoom:1.4}); } return; }
  const list=filtered().filter(h=>h.lat!==undefined); list.forEach(h=>visibleSlugs.add(h.slug));
  src.setData({type:'FeatureCollection',features:list.map(h=>({type:'Feature',geometry:{type:'Point',coordinates:[h.lng,h.lat]},properties:{slug:h.slug,name:h.name,area:h.area}}))});
  setPinIcons();
  if(refit){ if(list.length>1){ const bb=new maplibregl.LngLatBounds([list[0].lng,list[0].lat],[list[0].lng,list[0].lat]); list.forEach(h=>bb.extend([h.lng,h.lat])); map.fitBounds(bb,{padding:{top:50,bottom:50,left:40,right:40},maxZoom:15,duration:700}); }
    else if(list.length) map.easeTo({center:[list[0].lng,list[0].lat],zoom:15,duration:700});
    else { const b=HC.bbox&&HC.bbox[st.country]; if(b) map.fitBounds([[b[1],b[0]],[b[3],b[2]]],{padding:20,maxZoom:7,duration:900}); else map.easeTo({center:[10,20],zoom:1.4}); } }
}
function unhighlight(){ const o=st.sel; st.sel=''; if(o){ const c=$('#c-'+o); if(c) c.classList.remove('sel'); } setPinIcons(); }
function highlight(slug,fly,fromMap){
  const old=st.sel; if(old&&old!==slug){ const c=$('#c-'+old); if(c) c.classList.remove('sel'); }
  st.sel=slug; const c=$('#c-'+slug); if(c){ c.classList.add('sel'); if(fromMap) c.scrollIntoView({block:'nearest',behavior:'smooth'}); }
  setPinIcons(); const h=hostelBy(slug); if(!h||h.lat===undefined||!mapReady) return;
  if(fly) map.easeTo({center:[h.lng,h.lat],zoom:Math.max(map.getZoom(),15.5),duration:700});
  openPopup(h);
}

/* ---------- events ---------- */
function bind(){
  const picker=R().countryPicker($('#country-picker'),{value:st.country,counts,allLabel:T('allCountries',null,'All countries (world view)'),placeholder:T('chooseCountry',null,'Choose a country'),onChange:c=>{ st.country=c; st.city=''; st.area=''; st.q=''; $('#hq').value=''; st.sel=''; render(true); }});
  window.__cp=picker;
  document.addEventListener('click',e=>{
    const ct=e.target.closest('[data-country]'); if(ct&&!ct.closest('.cpick')){ st.country=ct.dataset.country; st.city=''; st.area=''; picker.set(st.country); render(true); window.scrollTo({top:$('#dir').offsetTop-70,behavior:'smooth'}); return; }
    const cy=e.target.closest('[data-city]'); if(cy){ st.city=cy.dataset.city; st.area=''; render(true); return; }
    const ar=e.target.closest('[data-area]'); if(ar){ st.area=ar.dataset.area; render(true); return; }
    const pn=e.target.closest('[data-pin]'); if(pn){ const go=()=>{ highlight(pn.dataset.pin,true); if(window.innerWidth<960) $('#map-wrap').scrollIntoView({behavior:'smooth',block:'start'}); }; if(mapReady) go(); else { st.sel=pn.dataset.pin; ensureMap().then(()=>setTimeout(go,300)); } return; }
    const cd=e.target.closest('.hostel-card'); if(cd && !e.target.closest('a,button')){ const s=cd.dataset.slug; if(pinned(s)) highlight(s,true); else { $$('.hostel-card.sel').forEach(x=>x.classList.remove('sel')); st.sel=s; cd.classList.add('sel'); } }
  });
  $('#hq').addEventListener('input',e=>{ st.q=e.target.value; renderList(); if(mapReady) renderMap(true); });
  $('#load-map').addEventListener('click',()=>ensureMap());
  // lazy-load the map when it scrolls near the viewport on larger screens.
  // On phones the map sits above the list, so wait for "Show map now" or a Map button.
  const deferMapOnMobile=window.matchMedia&&window.matchMedia('(max-width:959px)').matches;
  if(!deferMapOnMobile){
    if('IntersectionObserver' in window){ const io=new IntersectionObserver(es=>{ if(es.some(x=>x.isIntersecting)){ io.disconnect(); ensureMap(); } },{rootMargin:'300px'}); io.observe($('#map-wrap')); } else setTimeout(ensureMap,1500);
  }
}

document.addEventListener('DOMContentLoaded',()=>{
  if(!R()) return;
  if(location.hash&&HC.hostels.some(h=>h.slug===location.hash.slice(1))) st.sel=location.hash.slice(1);
  bind(); render(false);
  // traveller ratings (loaded after the page is interactive)
  const later=window.requestIdleCallback||(f=>setTimeout(f,1200));
  later(()=>{ R().hostelStats().then(s=>{ stats=s||{}; if(Object.keys(stats).length) renderList(); }); });
});
})();
