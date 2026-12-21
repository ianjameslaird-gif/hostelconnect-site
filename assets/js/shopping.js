/* Hostel Connect: Singapore money-saving shopping guide. Map + searchable directory of Valu$ shops. */
(function(){
const VD=window.VD||[];
const ROOT=document.body.dataset.root||'';
const T=(k,v,d)=>window.HC_T?window.HC_T(k,v,d):d;
const regLabel=r=>{ const m=T('regions',null,null); return (m&&m[r])||r; };
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
const esc=s=>String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const REGIONS=['Central','West','East','North-East','North'];
const st={q:'',region:''};
const norm=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
function matches(o){
  if(st.region && o.region!==st.region) return false;
  if(!st.q) return true;
  const hay=norm([o.name,o.mall,o.unit,o.address,o.postal,o.area,o.region].join(' '));
  return norm(st.q).split(' ').every(t=>hay.includes(t));
}
const filtered=()=>VD.filter(matches);
const gmaps=o=>'https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent([o.mall,o.address,'Singapore '+o.postal].filter(Boolean).join(', '));
const addrLine=o=>[o.unit,o.mall,o.address].filter(Boolean).join(', ');

/* ---------- directory ---------- */
function chips(){
  const host=$('#vd-regions'); if(!host) return;
  const all=[['',T('all',null,'All'),VD.length]].concat(REGIONS.map(r=>[r,regLabel(r),VD.filter(o=>o.region===r).length]));
  host.innerHTML=all.map(([v,l,n])=>`<button class="chip vd-chip" type="button" data-r="${esc(v)}" aria-pressed="${st.region===v}">${esc(l)} (${n})</button>`).join('');
}
function card(o){
  return `<article class="card vd-card" data-id="${esc(o.id)}"><div class="vd-top"><h3>${esc(o.name)}</h3><span class="chip">${esc(regLabel(o.region))}</span></div>
  ${o.mall?`<div class="vd-mall"><b>${esc(o.mall)}</b></div>`:''}
  <div class="vd-addr">${o.unit?esc(o.unit)+', ':''}${esc(o.address)}<br>Singapore ${esc(o.postal)} · ${esc(o.area)}</div>
  ${o.hours?`<div class="vd-hours small">🕒 ${esc(o.hours)}</div>`:''}
  <div class="row vd-actions"><button class="btn sm ghost" type="button" data-show="${esc(o.id)}">${T('showOnMap',null,'Show on map')}</button><a class="btn sm" href="${gmaps(o)}" target="_blank" rel="noopener nofollow">${T('directions',null,'Directions')}</a></div></article>`;
}
function renderList(){
  const list=filtered(); const el=$('#vd-list'); if(!el) return;
  el.innerHTML=list.length?list.map(card).join(''):'<div class="empty card vd-empty"><p style="margin:0"><b>'+T('noBranchesMatch',null,'No Valu$ shops match. Try another mall, street, area or postal code, or choose All.')+'</b></p></div>';
  const c=$('#vd-count'); if(c) c.textContent=T('showingBranches',{n:list.length,total:VD.length},list.length+' of '+VD.length+' shops')+(st.region?' · '+regLabel(st.region):'')+(st.q?' · “'+st.q+'”':'');
  $$('#vd-regions .vd-chip').forEach(b=>b.setAttribute('aria-pressed',String((b.dataset.r||'')===st.region)));
}

/* ---------- map (MapLibre GL + OpenFreeMap bright, clustered, same as the hostel map) ---------- */
const STYLE='https://tiles.openfreemap.org/styles/bright';
let map=null, mapReady=false, popup=null, selId='';
function loadCss(href){ const l=document.createElement('link'); l.rel='stylesheet'; l.href=href; document.head.appendChild(l); }
function loadJs(src){ return new Promise((res,rej)=>{ const s=document.createElement('script'); s.src=src; s.onload=res; s.onerror=rej; document.head.appendChild(s); }); }
function pinImage(fill,size){ const c=document.createElement('canvas'); c.width=size*2; c.height=Math.round(size*2*1.3); const x=c.getContext('2d'); const w=c.width,h=c.height,r=w*.46,cx=w/2,cy=r+4;
  x.beginPath(); x.moveTo(cx,h-3); x.bezierCurveTo(cx-r*1.15,cy+r*.85,cx-r,cy-r*.2,cx-r,cy); x.arc(cx,cy,r,Math.PI,0); x.bezierCurveTo(cx+r,cy-r*.2,cx+r*1.15,cy+r*.85,cx,h-3); x.closePath();
  x.shadowColor='rgba(22,22,58,.35)'; x.shadowBlur=6; x.shadowOffsetY=2; x.fillStyle=fill; x.fill(); x.shadowColor='transparent'; x.lineWidth=6; x.strokeStyle='#16163A'; x.stroke();
  x.beginPath(); x.arc(cx,cy,r*.38,0,Math.PI*2); x.fillStyle='#fff'; x.fill(); return x.getImageData(0,0,w,h); }
const byId=id=>VD.find(o=>o.id===id);
function popupHtml(o){ return `<div class="pp vd-pp"><b>${esc(o.name)}</b>${o.mall?`<div class="pp-a"><b>${esc(o.mall)}</b></div>`:''}<div class="pp-a">${o.unit?esc(o.unit)+', ':''}${esc(o.address)}<br>Singapore ${esc(o.postal)}</div><div class="pp-a">${esc(o.area)} · ${esc(regLabel(o.region))}</div>${o.hours?`<div class="pp-a">🕒 ${esc(o.hours)}</div>`:''}<a class="pp-l" href="${gmaps(o)}" target="_blank" rel="noopener nofollow">${T('openGoogleMaps',null,'Directions on Google Maps →')}</a></div>`; }
function openPopup(o){ if(popup){ popup.remove(); popup=null; } selId=o.id; setPinIcons();
  popup=new maplibregl.Popup({offset:[0,-38],maxWidth:'260px',closeButton:true}).setLngLat(offsetFor(o)).setHTML(popupHtml(o)).addTo(map);
  popup.on('close',()=>{ popup=null; selId=''; setPinIcons(); }); }
function offsetFor(o){ // two Lucky Plaza shops share one spot: nudge the popup anchor slightly so both can be told apart by unit text
  return [o.lng,o.lat]; }
function setPinIcons(){ if(mapReady&&map.getLayer('vd-pins')) map.setLayoutProperty('vd-pins','icon-image',['case',['==',['get','id'],selId],'vd-pin-on','vd-pin']); }
function geojson(list){ return {type:'FeatureCollection',features:list.map(o=>({type:'Feature',geometry:{type:'Point',coordinates:[o.lng,o.lat]},properties:{id:o.id}}))}; }
function fit(list){ if(!list.length) return;
  if(list.length===1){ map.easeTo({center:[list[0].lng,list[0].lat],zoom:15,duration:600}); return; }
  const bb=new maplibregl.LngLatBounds([list[0].lng,list[0].lat],[list[0].lng,list[0].lat]); list.forEach(o=>bb.extend([o.lng,o.lat]));
  map.fitBounds(bb,{padding:50,maxZoom:15,duration:600}); }
function renderMap(refit){ if(!mapReady) return; const list=filtered(); map.getSource('vd').setData(geojson(list)); if(popup && !list.some(o=>o.id===selId)){ popup.remove(); popup=null; selId=''; } if(refit!==false) fit(list); }
async function buildMap(){
  const box=$('#vd-map'); if(!box) return;
  try{
    loadCss(ROOT+'assets/vendor/maplibre/maplibre-gl.css'); await loadJs(ROOT+'assets/vendor/maplibre/maplibre-gl.js');
    box.innerHTML=''; box.classList.add('live');
    map=new maplibregl.Map({container:box,style:STYLE,center:[103.82,1.355],zoom:10.4,minZoom:9,maxBounds:[[103.5,1.1],[104.15,1.55]],attributionControl:false,cooperativeGestures:true,locale:{'CooperativeGesturesHandler.WindowsHelpText':'Use Ctrl + scroll to zoom the map','CooperativeGesturesHandler.MacHelpText':'Use ⌘ + scroll to zoom the map','CooperativeGesturesHandler.MobileHelpText':'Use two fingers to move the map'}});
    map.addControl(new maplibregl.NavigationControl({showCompass:false}),'top-left');
    map.addControl(new maplibregl.AttributionControl({compact:true}));
    await new Promise((res,rej)=>{ map.once('load',res); map.once('error',e=>{ if(!map.loaded()) rej(e.error||e); }); setTimeout(()=>rej(new Error('timeout')),20000); });
    map.addImage('vd-pin',pinImage('#2EE6A6',26),{pixelRatio:2}); map.addImage('vd-pin-on',pinImage('#FFC93C',32),{pixelRatio:2});
    map.addSource('vd',{type:'geojson',data:geojson(filtered()),cluster:true,clusterRadius:46,clusterMaxZoom:16});
    map.addLayer({id:'vd-clusters',type:'circle',source:'vd',filter:['has','point_count'],paint:{'circle-color':['step',['get','point_count'],'#5B4BFF',10,'#FF6B9D',25,'#16163A'],'circle-radius':['step',['get','point_count'],17,10,22,25,28],'circle-stroke-width':3,'circle-stroke-color':'#fff'}});
    map.addLayer({id:'vd-cluster-count',type:'symbol',source:'vd',filter:['has','point_count'],layout:{'text-field':['get','point_count_abbreviated'],'text-font':['Noto Sans Bold'],'text-size':14,'text-allow-overlap':true},paint:{'text-color':'#fff'}});
    map.addLayer({id:'vd-pins',type:'symbol',source:'vd',filter:['!',['has','point_count']],layout:{'icon-image':'vd-pin','icon-anchor':'bottom','icon-allow-overlap':true,'icon-size':1}});
    map.on('click','vd-clusters',e=>{ const f=map.queryRenderedFeatures(e.point,{layers:['vd-clusters']})[0]; map.getSource('vd').getClusterExpansionZoom(f.properties.cluster_id).then(z=>map.easeTo({center:f.geometry.coordinates,zoom:z+.5})); });
    map.on('click','vd-pins',e=>{ const f=e.features[0]; const o=byId(f.properties.id); if(!o) return;
      // shops at the same spot (Lucky Plaza basement and level 6): list both
      const same=filtered().filter(x=>x.lat===o.lat&&x.lng===o.lng);
      if(same.length>1){ openPopup(o); popup.setHTML(same.map(popupHtml).join('<hr class="vd-hr">')); } else openPopup(o); });
    ['vd-clusters','vd-pins'].forEach(l=>{ map.on('mouseenter',l,()=>map.getCanvas().style.cursor='pointer'); map.on('mouseleave',l,()=>map.getCanvas().style.cursor=''); });
    mapReady=true; renderMap(true); setTimeout(()=>map.resize(),200);
  }catch(e){ console.warn('map',e); box.classList.remove('live'); box.innerHTML='<div class="map-msg">The map could not be loaded on this device or connection. The list below still works.</div>'; if(map){ try{map.remove();}catch(x){} map=null; } mapReady=false; }
}
let mapP=null; function ensureMap(){ if(!mapP) mapP=buildMap().then(()=>{ if(!mapReady) mapP=null; }); return mapP; }
async function showOnMap(id){
  const o=byId(id); if(!o) return;
  if(!filtered().some(x=>x.id===id)){ st.q=''; st.region=''; const q=$('#vd-q'); if(q) q.value=''; renderList(); }
  const wrap=$('#vd-map-wrap'); if(wrap) wrap.scrollIntoView({behavior:'smooth',block:'center'});
  await ensureMap(); if(!mapReady) return;
  renderMap(false);
  map.flyTo({center:[o.lng,o.lat],zoom:16.5,duration:1200,essential:true});
  map.once('moveend',()=>openPopup(o));
  setTimeout(()=>{ if(!popup||selId!==id) openPopup(o); },1600);
}

/* ---------- wire up ---------- */
document.addEventListener('DOMContentLoaded',()=>{
  if(document.body.dataset.page!=='shopping') return;
  chips(); renderList();
  const q=$('#vd-q'); let t=null;
  if(q) q.addEventListener('input',()=>{ clearTimeout(t); t=setTimeout(()=>{ st.q=q.value.trim(); renderList(); renderMap(true); },120); });
  const rc=$('#vd-regions'); if(rc) rc.addEventListener('click',e=>{ const b=e.target.closest('.vd-chip'); if(!b) return; st.region=b.dataset.r||''; renderList(); renderMap(true); });
  document.addEventListener('click',e=>{ const b=e.target.closest('[data-show]'); if(b){ e.preventDefault(); showOnMap(b.dataset.show); } });
  const box=$('#vd-map');
  if(box){ if('IntersectionObserver' in window){ const io=new IntersectionObserver(es=>{ if(es.some(x=>x.isIntersecting)){ io.disconnect(); ensureMap(); } },{rootMargin:'300px'}); io.observe(box); } else ensureMap();
    const lm=$('#vd-load-map'); if(lm) lm.onclick=()=>ensureMap(); }
});
window.HCShopping={get state(){ return Object.assign({},st,{shown:filtered().length,total:VD.length}); },get mapReady(){ return mapReady; },get map(){ return map; }};
})();
