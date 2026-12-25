// Static page generator for Hostel Connect. Run: node tools/build.js
const fs=require('fs'),path=require('path');
const HC=require('../assets/js/data.js');
const {buildLandings, AREA_FILE, HUB_AREAS, HUB_VENUES, CAPSULE_FILE}=require('./landings.js');
const {tripEssentials}=require('./trip-essentials.js');
const BASE=HC.base, V='11';
const root=path.join(__dirname,'..');
const w=(f,c)=>{const p=path.join(root,f);fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,c)};
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const jld=o=>`<script type="application/ld+json">${JSON.stringify(o)}</script>`;
const STORIES=(()=>{try{return JSON.parse(fs.readFileSync(path.join(root,'assets/data/approved-stories.json'),'utf8'));}catch(e){return [];}})();
const storiesFor=slug=>STORIES.filter(s=>!slug||s.hostel_slug===slug);
const hostelBySlug=slug=>HC.hostels.find(h=>h.slug===slug);
const fmtDate=d=>new Date(d).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});
const stars=n=>'★'.repeat(n)+'☆'.repeat(5-n);
const flagOf=c=>{const x=c&&HC.country(c);return x?`<span title="${esc(x[1])}">${x[2]}</span>`:'';};
function storyPhotoUrl(p,rp){ return /^assets\//.test(p)? rp+p : p; }
function storyCardHtml(s,rp,o){ o=o||{}; const h=hostelBySlug(s.hostel_slug);
  const photos=(s.photos||[]).map((p,i)=>`<a href="${esc(storyPhotoUrl(p,rp))}" data-lb="${esc(storyPhotoUrl(p,rp))}" data-alt="Photo ${i+1} from ${esc(s.display_name)}'s story${h?' about '+esc(h.name):''}"><img src="${esc(storyPhotoUrl(p,rp))}" alt="Traveller photo ${i+1}" loading="lazy" width="160" height="120"></a>`).join('');
  return `<article class="card story"><header class="row" style="gap:10px;align-items:center"><div style="min-width:0"><b><a href="${rp}member.html?u=${encodeURIComponent(s.username)}">${esc(s.display_name)}</a></b> ${flagOf(s.home_country)} <span class="muted small">@${esc(s.username)}</span><div class="small muted">${esc(fmtDate(s.created_at))}${!o.noHostel&&h?` · <a href="${rp}h/${h.slug}.html#stories">${esc(h.name)}</a>`:''}</div></div><span class="stars" role="img" aria-label="${s.rating} out of 5 stars">${stars(s.rating)}</span></header>
  <p class="sbody">${esc(s.body).replace(/\n/g,'<br>')}</p>
  ${photos?`<div class="sphotos" data-lbg>${photos}</div>`:''}</article>`;
}
function hostelImage(h){
  if(h.photo) return BASE+h.photo;
  if(h.travellerPhotos&&h.travellerPhotos[0]) return BASE+h.travellerPhotos[0].src;
  const story=storiesFor(h.slug).find(s=>s.photos&&s.photos[0]);
  if(story) return BASE+story.photos[0];
  return '';
}
function nameHasArea(h){ return String(h.name).toLowerCase().includes(String(h.area).toLowerCase()); }
function hostelTitle(h){
  const withArea=`${h.name}, ${h.area} | Hostel Connect`;
  if(nameHasArea(h) || withArea.length>60) return `${h.name} | Hostel Connect`;
  return withArea;
}
function clipSentence(s,max){
  s=String(s||'').replace(/\s+/g,' ').trim();
  if(s.length<=max) return s;
  const cut=s.slice(0,max);
  const at=Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('; '), cut.lastIndexOf(', '));
  const out=(at>40?cut.slice(0,at):cut.replace(/\s+\S*$/,'')).replace(/[.,;:]+$/,'').trim();
  return out+( /[.!?]$/.test(out)?'':'.');
}
function hostelMetaDesc(h){
  const lead=(h.desc||'').trim();
  const loc=nameHasArea(h)?`${h.name} in Singapore.`:`${h.name} in ${h.area}, Singapore.`;
  const bits=[];
  if(lead) bits.push(/[.!?]$/.test(lead)?lead:lead+'.');
  const candidates=[
    bits.concat([loc,'Address, map and traveller stories.']).join(' '),
    bits.concat([loc]).join(' '),
    bits.join(' '),
    loc+' Address, nearest MRT, map and traveller stories.',
    loc
  ];
  for(const c of candidates){ if(c && c.length<=155 && !c.includes('…')) return c; }
  return clipSentence(candidates.find(Boolean)||loc,155);
}

function head({title,desc,file,rp='',index=true,ld=[],page,extra='',ogImage=''}){
  const url=BASE+file;
  const img=ogImage||BASE+'assets/img/og.png';
  return `<!doctype html>
<html lang="en"><head>
<script async src="https://www.googletagmanager.com/gtag/js?id=G-PBX6S2HT82"></script><script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','G-PBX6S2HT82');</script>
<script nowprocket data-noptimize="1" data-cfasync="false" data-wpfc-render="false" seraph-accel-crit="1" data-no-defer="1" data-cmp-ab="2">
  (function () {
      var script = document.createElement("script");
      script.async = 1;
      script.setAttribute("data-cmp-ab","2");
      script.src = 'https://tp-em.com/NjIyMzQy.js?t=622342';
      document.head.appendChild(script);
  })();
</script>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="robots" content="${index?'index,follow,max-image-preview:large':'noindex,follow'}">
<meta name="theme-color" content="#5B4BFF">
<link rel="canonical" href="${url}">
<link rel="icon" href="${rp}favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="${rp}assets/img/apple-touch-icon.png">
<meta property="og:type" content="website"><meta property="og:site_name" content="Hostel Connect">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${url}"><meta property="og:image" content="${img}">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="Hostel Connect: meet the people in your hostel">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(title)}"><meta name="twitter:description" content="${esc(desc)}"><meta name="twitter:image" content="${img}">
<link rel="preload" href="${rp}assets/fonts/bricolage.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${rp}assets/css/style.css?v=${V}">
${ld.map(jld).join('\n')}${extra}
</head>
<body ${page?`class="${page.app?'app':''}" data-page="${page.name}"`:''} data-root="${rp}"${page&&page.slug?` data-slug="${page.slug}"`:''}>
<a class="skip" href="#main">Skip to content</a>
`;}

const nav=(rp,cur)=>{const l=[['explore.html','Explore'],['shopping-guide.html','Save Money'],['stories.html','Stories'],['meetups.html','Ideas & meetups'],['guidelines.html','Safety']];
return `<header class="hdr"><div class="wrap"><a class="logo" href="/" aria-label="Hostel Connect home"><img src="${rp}assets/img/logo.svg" alt="Hostel Connect" width="170" height="34"></a>
<nav class="nav" aria-label="Main">${l.map(([h,t])=>`<a href="${rp}${h}"${cur===h?' aria-current="page"':''}>${t}</a>`).join('')}</nav>
<div class="authbox" id="auth-area"></div></div></header>`};

const tabbar=(rp,cur)=>`<nav class="tabbar" aria-label="App">
<a href="${rp}explore.html"${cur==='explore.html'?' aria-current="page"':''}><span aria-hidden="true">🧭</span>Explore</a>
<a href="${rp}meetups.html"${cur==='meetups.html'?' aria-current="page"':''}><span aria-hidden="true">🎉</span>Ideas</a>
<a href="${rp}stories.html"${cur==='stories.html'?' aria-current="page"':''}><span aria-hidden="true">✍️</span>Stories</a>
<a href="${rp}account.html"${cur==='account.html'?' aria-current="page"':''}><span aria-hidden="true">🙂</span>Me</a></nav>`;

const foot=(rp,scripts)=>`<footer class="ftr"><div class="wrap"><div class="cols">
<div><img src="${rp}assets/img/logo.svg" alt="Hostel Connect" width="170" height="34"><p>Find hostels, read real traveller stories and suggest meetups. Not a booking site.</p></div>
<div><h4>Explore</h4><ul><li><a href="${rp}explore.html">Hostel guide</a></li><li><a href="${rp}${HUB_AREAS}">Hostels by area</a></li><li><a href="${rp}${HUB_VENUES}">Hostels near concert venues</a></li><li><a href="${rp}${CAPSULE_FILE}">Capsule hostels</a></li><li><a href="${rp}shopping-guide.html">Save money: shopping guide</a></li><li><a href="${rp}stories.html">Traveller stories</a></li><li><a href="${rp}meetups.html">Ideas &amp; meetups</a></li></ul></div>
<div><h4>Trust</h4><ul><li><a href="${rp}guidelines.html">Community guidelines</a></li><li><a href="${rp}guidelines.html#privacy">Privacy &amp; safety</a></li><li><a href="${rp}guidelines.html#report">Report content</a></li><li><a href="${rp}privacy.html">Privacy Policy</a></li><li><a href="${rp}terms.html">Terms</a></li></ul></div>
<div><h4>Good to know</h4><ul><li>18+ only</li></ul></div></div>
<div class="legal">Illustrations are original artwork. Hostel Connect is not a booking platform. <a href="${rp}privacy.html">Privacy</a> · <a href="${rp}terms.html">Terms</a></div><p class="visits" id="visits" aria-live="polite" title="Visits, counted once per browser session"></p></div></footer>
<script src="${rp}assets/js/data.js?v=${V}"></script><script src="${rp}assets/js/app.js?v=${V}"></script><script src="${rp}assets/js/hc-core.js?v=${V}"></script>${(scripts||[]).map(x=>`<script src="${rp}assets/js/${x}?v=${V}"></script>`).join('')}</body></html>`;

const crumbs=(rp,items)=>`<div class="crumbs">${items.map(([h,t])=>h?`<a href="${(h==='/'||h.startsWith('/'))?h:rp+h}">${t}</a>`:`<span>${t}</span>`).join(' › ')}</div>`;
const bc=(items)=>({'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:items.map(([f,n],i)=>({'@type':'ListItem',position:i+1,name:n,item:BASE+f}))});
const page=(o,body)=>{ const rp=o.rp||''; return head(o)+nav(rp,o.cur||'')+`<main id="main">${body}</main>`+(o.page&&o.page.app?tabbar(rp,o.cur):'')+foot(rp,o.scripts); };

/* ---------- landing ---------- */
const orgLd={'@context':'https://schema.org','@type':'Organization',name:'Hostel Connect',url:BASE,logo:BASE+'assets/img/logo-icon.svg',description:'Hostel Connect is a hostel guide and community for travellers: browse hostels on a map, read and share traveller stories and suggest meetups. It is not a booking platform.',foundingDate:'2026',areaServed:'Singapore'};
const siteLd={'@context':'https://schema.org','@type':'WebSite',name:'Hostel Connect',url:BASE,inLanguage:'en',description:'Meet the people in your hostel. A social network for hostel travellers, launching in Singapore.'};
const faqLd={'@context':'https://schema.org','@type':'FAQPage',mainEntity:HC.faq.map(([q,a])=>({'@type':'Question',name:q,acceptedAnswer:{'@type':'Answer',text:a}}))};

const landing=`
<section class="hero"><div class="wrap"><div>
<div class="notbook">🚫🛏️ Not a booking site. Just people.</div>
<h1>Your hostel, but <em>actually social.</em></h1>
<p class="lead">Find hostels on a map, read real traveller stories, and suggest plans: a hawker crawl, a sunrise walk, a quiz night. Book your bed anywhere, then use Hostel Connect to find your next story.</p>
<div class="row"><a class="btn sun" href="explore.html">Open the hostel guide</a><a class="btn ghost" href="stories.html">Read traveller stories</a></div>
<p class="small muted" style="margin-top:14px">Launching in Singapore first · Global next · 18+</p></div>
<div class="collage" aria-hidden="true"><div class="ph a"><img src="assets/scenes/hawker.svg" alt=""></div><div class="ph b"><img src="assets/scenes/rooftop.svg" alt=""></div><div class="ph c"><img src="assets/scenes/shophouses.svg" alt=""></div>
</div></div></section>

<section><div class="wrap"><span class="eyebrow">How it works</span><h2>Three steps to your next story</h2>
<div class="grid g3 steps" style="margin-top:34px">
<div class="card step"><div class="icon-blob" style="background:var(--sun)">🧭</div><h3>Find a hostel</h3><p class="muted">Browse hostels by country, city and area, or on the interactive map.</p></div>
<div class="card step"><div class="icon-blob" style="background:var(--mint)">✍️</div><h3>Read real stories</h3><p class="muted">See what travellers say about each hostel, with their ratings and photos.</p></div>
<div class="card step"><div class="icon-blob" style="background:var(--pink)">🎉</div><h3>Share and suggest</h3><p class="muted">Join with a username, post your own story, and suggest an idea for a meetup.</p></div></div></div></section>

<section style="padding-top:20px"><div class="wrap"><span class="eyebrow">Features</span><h2>Everything for meeting people. Nothing for booking.</h2>
<div class="grid g3" style="margin-top:28px">
<div class="card"><div class="icon-blob" style="background:#DDF9EE">🗺️</div><h3>Hostel guide and map</h3><p class="muted">Hostels in Singapore with address, nearest MRT, ratings and photos, on an interactive map.</p></div>
<div class="card"><div class="icon-blob" style="background:#FFF1C2">⭐</div><h3>Traveller stories</h3><p class="muted">Rate a hostel, tell your story and add up to 3 photos of your stay.</p></div>
<div class="card"><div class="icon-blob" style="background:#FFD9E6">💡</div><h3>Ideas &amp; meetups</h3><p class="muted">Suggest anything from brunch to bike rides for other travellers to see.</p></div>
<div class="card"><div class="icon-blob" style="background:#D9F3FC">🧑‍🤝‍🧑</div><h3>Member profiles</h3><p class="muted">A display name, home country and short bio, plus your approved stories. Username and password only.</p></div>
<div class="card"><div class="icon-blob" style="background:#E6E2FF">🔒</div><h3>Privacy first</h3><p class="muted">Your email is never shown publicly. We never show room numbers.</p></div>
<div class="card"><div class="icon-blob" style="background:#FFE2D2">🛡️</div><h3>Reviewed before publishing</h3><p class="muted">New stories and ideas are checked before they appear.</p></div></div></div></section>

<section class="band"><div class="wrap"><span class="eyebrow" style="color:var(--sun)">Singapore launch</span><h2>We're starting in Singapore 🇸🇬</h2>
<p class="muted" style="max-width:40em">Singapore is compact, well connected and full of travellers. Browse ${HC.hostels.length} hostels with photos, an interactive map and traveller stories in the Ultimate Hostel Guide.</p>
<div class="sg-grid" id="sg-cards" style="margin:24px 0">${HC.hostels.filter(h=>h.photo).slice(0,8).map(h=>`<a class="card hcard" href="h/${h.slug}.html" style="padding:0;overflow:hidden"><img src="${h.photo}" alt="${esc(h.photoAlt)}" width="400" height="240" loading="lazy" style="width:100%;height:auto;aspect-ratio:5/3;object-fit:cover"><div style="padding:14px"><span class="chip">${esc(h.area)}</span><h3 style="margin:8px 0 0">${esc(h.name)}</h3></div></a>`).join('')}</div>
<a class="btn sun" href="explore.html">Open the hostel guide</a>
<p class="muted" style="max-width:40em;margin-top:22px">Browse hostels by area, capsule stays, or venues used by concert travellers.</p>
<div class="row"><a class="btn ghost" href="${HUB_AREAS}">Hostels by area</a><a class="btn ghost" href="${CAPSULE_FILE}">Capsule hostels</a><a class="btn ghost" href="${HUB_VENUES}">Hostels near concert venues</a></div>
<h3 style="margin-top:36px;color:#fff">Next up</h3><div class="row">${HC.cities.slice(1).map(c=>`<span class="chip">${c.flag} ${esc(c.name)}</span>`).join('')||'<span class="chip">🌍 More countries soon</span>'}</div></div></section>

<section class="shop-callout-wrap"><div class="wrap"><a class="card shop-callout" href="shopping-guide.html"><div class="icon-blob" style="background:var(--mint)" aria-hidden="true">🛍️</div><div><h2 style="font-size:1.35rem;margin:0 0 4px">Save money in Singapore</h2><p class="muted" style="margin:0">7-Eleven and Cheers are handy but pricey for everyday basics. See where to shop instead, with a map of all 108 Valu$ shops.</p></div><span class="btn sm sun" aria-hidden="true">Shopping guide →</span></a></div></section>
<section><div class="wrap grid g2" style="align-items:center;gap:30px"><div><span class="eyebrow">Safety</span><h2>Built to feel safe for solo travellers</h2><p class="muted">Meeting new people should feel easy. Hostel Connect is 18+, never shows your email address and never shows your room. New posts are reviewed before they appear, and you can ask us to remove content at any time.</p><a class="btn ghost" href="guidelines.html">Community guidelines</a></div>
<div class="card tilt"><ul style="margin:0;padding-left:20px"><li>18+ only</li><li>Your email is never shown publicly</li><li>Room and bed never shown</li><li>Posts reviewed before they appear</li><li>Delete your own posts any time</li><li>Meet in public places</li></ul></div></div></section>

<section id="join" class="band"><div class="wrap" style="max-width:640px;text-align:center"><span class="eyebrow" style="color:var(--sun)">Join</span><h2>Join the crew</h2><p class="muted">Create a free account with Google or your email, then pick a username. share your hostel story or suggest an idea.</p>
<div class="row" style="justify-content:center"><button class="btn sun" type="button" data-auth="up">Join free</button><button class="btn ghost" type="button" data-auth="in">Sign in</button></div></div></section>

<section><div class="wrap" style="max-width:820px"><span class="eyebrow">FAQ</span><h2>Questions, answered</h2>${HC.faq.map(([q,a])=>`<details class="faq"><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</div></section>${tripEssentials()}`;

w('index.html',page({title:'Hostel Connect: Meet People in Your Hostel (Singapore)',desc:'A hostel guide and community for travellers. Find Singapore hostels on a map, read traveller stories and suggest meetups. Not a booking site.',file:'',ld:[orgLd,siteLd,faqLd],page:{name:'landing',app:false},cur:''},landing));

/* ---------- explore (directory) ---------- */
const sgCount=HC.hostels.length;
const addrParts=a=>{const m=/^(.*?),?\s*Singapore\s*(\d{6})?$/.exec(a||'');return {street:(m&&m[1])||a||'',postal:(m&&m[2])||''};};
const hostelLd=(h,full)=>{const ap=addrParts(h.address);const o={'@type':'Hostel',name:h.name,url:BASE+'h/'+h.slug+'.html'};
  if(h.desc)o.description=h.desc;
  if(h.address)o.address={'@type':'PostalAddress',streetAddress:ap.street,addressLocality:h.city,...(ap.postal?{postalCode:ap.postal}:{}),addressCountry:h.country};
  if(h.lat!==undefined)o.geo={'@type':'GeoCoordinates',latitude:h.lat,longitude:h.lng};
  const img=hostelImage(h); if(img)o.image=img;
  if(full){ if(h.website)o.sameAs=[h.website]; }
  return o;};
const itemListLd={'@context':'https://schema.org','@type':'ItemList',name:'Hostels in Singapore',description:'Hostels, backpacker hostels and capsule hostels in Singapore, by area.',numberOfItems:sgCount,itemListElement:HC.hostels.map((h,i)=>({'@type':'ListItem',position:i+1,url:BASE+'h/'+h.slug+'.html',item:hostelLd(h,false)}))};
const exploreTitle='Singapore Hostel Guide: 59 Hostels and Map | Hostel Connect';
const exploreDesc=`Browse ${sgCount} Singapore hostels on an interactive map with address, nearest MRT, photos and ratings. Hostel guide and traveller stories. More countries soon.`;
w('explore.html',page({title:exploreTitle,desc:exploreDesc,file:'explore.html',ld:[bc([['','Hostel Connect'],['explore.html','Hostel guide']]),{'@context':'https://schema.org','@type':'CollectionPage',name:'The Ultimate Hostel Guide',description:exploreDesc,url:BASE+'explore.html',isPartOf:{'@type':'WebSite',name:'Hostel Connect',url:BASE}},itemListLd],page:{name:'directory',app:true},cur:'explore.html',scripts:['directory.js']},`
<div class="wrap"><div class="dir-hero">${crumbs('',[['/', 'Home'],[null,'Hostel guide']])}<h1>The Ultimate Hostel Guide</h1><p class="lead">Find your next bed, your next crew and your next story, wherever you travel.</p><p class="small"><a href="${HUB_AREAS}">Hostels by area</a> · <a href="${CAPSULE_FILE}">Capsule hostels</a> · <a href="${HUB_VENUES}">Hostels near concert venues</a></p></div>
<a class="card shop-callout shop-callout-sm" href="shopping-guide.html"><div class="icon-blob" style="background:var(--mint)" aria-hidden="true">🛍️</div><div><b>Save money in Singapore</b><p class="muted small" style="margin:2px 0 0">Where to shop instead of convenience stores, plus a map of all 108 Valu$ shops. Shopping guide →</p></div></a>
<div class="dir-bar"><div><label class="small" id="cp-label">Country</label><div id="country-picker" aria-labelledby="cp-label"></div></div>
<div id="search-row" style="flex:1;min-width:200px;max-width:420px"><label class="small" for="hq">Search</label><input id="hq" type="search" placeholder="Name, area or MRT station" autocomplete="off"></div><span class="muted small" id="count" aria-live="polite"></span></div>
<div class="filters fl" id="city-chips" role="group" aria-label="Filter by city" hidden></div>
<div class="filters fl" id="area-chips" role="group" aria-label="Filter by area" hidden></div>
<div class="dir-grid" id="dir">
<div id="map-wrap"><div id="map" role="region" aria-label="Map of hostels"><div class="map-msg">🗺️ The map loads as you scroll. <button class="btn sm ghost" id="load-map" type="button">Show map now</button></div></div><p class="small muted" style="margin:6px 2px 0">Map by <a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a> © <a href="https://www.openmaptiles.org/" target="_blank" rel="noopener">OpenMapTiles</a>, data from <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>. Pins are placed from public street addresses.</p></div>
<div><div id="dir-head"></div><div id="hostel-list" aria-live="polite"><noscript><p>Turn on JavaScript to filter the guide and see the map. The full list is below.</p></noscript></div></div></div>
<section class="seo-index" aria-labelledby="idx-h"><h2 id="idx-h" style="font-size:1.4rem">All ${sgCount} Singapore hostels</h2><p class="muted small">Hostels, backpacker hostels and capsule hostels across Chinatown, Clarke Quay, Little India, Jalan Besar, Lavender, Kampong Glam, Bugis, Kallang and more.</p>
<p class="small"><a href="${HUB_AREAS}">Hostels by area</a> · <a href="${CAPSULE_FILE}">Capsule hostels</a> · <a href="${HUB_VENUES}">Hostels near concert venues</a></p>
${HC.areas.filter(a=>HC.hostels.some(h=>h.area===a)).map(a=>`<h3 style="font-size:1.05rem;margin:14px 0 4px"><a href="${AREA_FILE(a)}">${esc(a)}</a></h3><ul>${HC.hostels.filter(h=>h.area===a).map(h=>`<li><a href="h/${h.slug}.html">${esc(h.name)}</a>${h.address?`, ${esc(h.address.replace(/, Singapore \d+$/,''))}`:''}</li>`).join('')}</ul>`).join('')}</section>
<p class="dir-foot">Listings are compiled from public information. Hostels aren't affiliated with Hostel Connect unless marked.</p></div>`));

/* ---------- hostel pages ---------- */
fs.rmSync(path.join(root,'h'),{recursive:true,force:true});
const osm=h=>`https://www.openstreetmap.org/?mlat=${h.lat}&mlon=${h.lng}#map=18/${h.lat}/${h.lng}`;
const gmaps=h=>`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(h.name+' '+(h.address||''))}`;
HC.hostels.forEach(h=>{
  const file='h/'+h.slug+'.html';
  const cityC=HC.countryName(h.country);
  const dsc=hostelMetaDesc(h);
  const photo=h.photo?`<div class="hl-photo"><img src="../${h.photo}" alt="${esc(h.photoAlt)}" width="1200" height="800" decoding="async"><div class="credit small muted">Photo: <a href="${esc(h.photoPage||h.photoSource)}" target="_blank" rel="noopener nofollow">${esc(h.photoCredit)}</a></div></div>`:`<div class="hl-photo"><div class="ph-init" style="background:hsl(${Array.from(h.slug).reduce((a,c)=>(a*31+c.charCodeAt(0))%360,7)} 70% 82%)" role="img" aria-label="${esc(h.name)} (no photo yet)"><span>${esc(h.name.replace(/[^A-Za-z0-9 ]/g,'').split(/\s+/).filter(Boolean).slice(0,2).map(x=>x[0]).join('').toUpperCase())}</span></div><div class="credit small muted">No photo yet. Stayed here? Share yours in a traveller story.</div></div>`;
  const hostelStories=storiesFor(h.slug);
  const nearby=HC.hostels.filter(x=>x.slug!==h.slug&&x.area===h.area);
  const nearbyHtml=`<section class="seo-index more-hostels" aria-labelledby="more-h"><h2 id="more-h" style="font-size:1.25rem">${nearby.length?`More hostels in ${esc(h.area)}`:`Hostels in ${esc(h.area)}`}</h2>${nearby.length?`<ul>${nearby.map(x=>`<li><a href="${x.slug}.html">${esc(x.name)}</a></li>`).join('')}</ul>`:''}<p><a href="../${AREA_FILE(h.area)}">Hostels in ${esc(h.area)}</a></p><p><a href="../explore.html">See the hostel guide</a></p></section>`;
  const staticStories=hostelStories.length?hostelStories.map(s=>storyCardHtml(s,'../',{noHostel:true})).join(''):'';
  const staticPhotos=(h.travellerPhotos||[]).length?`<div class="tp-grid" id="tp-grid" data-lbg>${h.travellerPhotos.map((p,i)=>`<figure class="tp-item"><a href="../${esc(p.src)}" data-lb="../${esc(p.src)}" data-alt="${esc(p.alt||('Traveller photo of '+h.name))}" aria-label="Open photo ${i+1} of ${h.travellerPhotos.length}: ${esc(p.alt||h.name)}"><img src="../${esc(p.src)}" alt="${esc(p.alt||('Traveller photo of '+h.name))}" loading="lazy" decoding="async" width="400" height="300"></a></figure>`).join('')}</div>`:`<div class="tp-grid" id="tp-grid"><p class="muted small">Loading photos…</p></div>`;
  const ldHostel={'@context':'https://schema.org',...hostelLd(h,true)};
  if(hostelStories.length){
    ldHostel.review=hostelStories.map(s=>({'@type':'Review',author:{'@type':'Person',name:s.display_name},datePublished:String(s.created_at).slice(0,10),reviewRating:{'@type':'Rating',ratingValue:s.rating,bestRating:5},reviewBody:s.body}));
    ldHostel.aggregateRating={'@type':'AggregateRating',ratingValue:(hostelStories.reduce((a,s)=>a+Number(s.rating||0),0)/hostelStories.length).toFixed(1),reviewCount:hostelStories.length,bestRating:5};
  }
  const facts=[`<li><b>Area</b><span>${[...new Set([h.area,h.city,cityC])].map(esc).join(', ')}</span></li>`];
  if(h.address)facts.push(`<li><b>Address</b><span>${esc(h.address)}</span></li>`);
  if(h.mrt)facts.push(`<li><b>Nearest MRT</b><span>${esc(h.mrt)}</span></li>`);
  if(h.rating)facts.push(`<li><b>Rating</b><span><span class="stars" aria-hidden="true">★</span> <b style="min-width:0">${h.rating.value}</b>/${h.rating.scale} (${h.rating.count} reviews) · <span class="muted small">${esc(h.rating.source)}</span></span></li>`);
  const links=[];
  if(h.website)links.push(`<a class="btn sm" href="${esc(h.website)}" target="_blank" rel="noopener nofollow">View photos / book at the hostel's site</a>`);
  if(h.tripUrl)links.push(`<a class="btn sm ghost" href="${esc(h.tripUrl)}" target="_blank" rel="noopener nofollow">Trip.com</a>`);
  if(h.lat!==undefined){links.push(`<a class="btn sm ghost" href="${osm(h)}" target="_blank" rel="noopener">Open map</a>`);}
  links.push(`<a class="btn sm ghost" href="${gmaps(h)}" target="_blank" rel="noopener nofollow">Directions</a>`);
  w(file,page({rp:'../',title:hostelTitle(h),desc:dsc,file,index:true,ogImage:hostelImage(h)||'',ld:[bc([['','Hostel Connect'],['explore.html','Hostel guide'],[file,h.name]]),ldHostel],page:{name:'hostel',app:true,slug:h.slug},cur:'explore.html'},`
<div class="wrap"><div class="phead">${crumbs('../',[['/', 'Home'],['explore.html','Hostel guide'],[null,h.name]])}
<span class="chip">${esc(h.area)} · ${esc(h.city)}</span>
<h1 style="margin-top:10px">${esc(h.name)}</h1>
<div class="hl-hero"><div class="photo-sec official"><h2 class="photo-h">Official Photos</h2>${photo}</div><div>${h.desc?`<p style="font-size:1.1rem">${esc(h.desc)}</p>`:''}<ul class="facts">${facts.join('')}</ul>
<div class="rating-summary" id="rating-summary" aria-live="polite"><span class="muted small">Loading rating…</span></div>
<div class="row" style="gap:8px;margin-top:12px">${links.join('')}</div>
<div class="row" style="margin-top:14px"><a class="btn sun" href="#stories" onclick="document.querySelector('[data-t=stories]').click()">Write a review</a><button class="btn ghost" id="new-idea-top" type="button" onclick="document.querySelector('[data-t=ideas]').click();document.getElementById('new-idea').click()">＋ Suggest an idea</button></div>
<p class="small muted" style="margin:10px 0 0">Listing compiled from public information; not affiliated with the hostel unless marked.</p></div></div>
<section class="photo-sec traveller" id="traveller-photos" aria-labelledby="tp-h"><div class="row" style="justify-content:space-between;align-items:baseline"><h2 class="photo-h" id="tp-h">Traveller Photos</h2><span class="muted small" id="tp-count"></span></div><p class="muted small" style="margin:0 0 10px">Real guest photos: what ${esc(h.name)} actually looks like, shared by people who stayed here.</p>${staticPhotos}</section></div>
<div class="tabs" role="tablist" aria-label="Hostel sections">
<button class="tab" role="tab" data-t="stories" aria-selected="true">⭐ Reviews</button><button class="tab" role="tab" data-t="ideas" aria-selected="false">💡 Ideas &amp; meetups</button></div>
<div class="panel" id="tab-stories"><h2 class="photo-h" id="reviews">Reviews &amp; Photo Uploads</h2><p class="muted">Real reviews from travellers who stayed at ${esc(h.name)}. Reviews appear after a quick check, and approved review photos are added to Traveller Photos above.</p><div id="hc-stories" class="stack">${staticStories}</div><div id="hc-story-form" style="margin-top:16px"></div></div>
<div class="panel" id="tab-ideas" hidden><div class="grid g2" id="ideas-list"><p class="muted">Loading ideas…</p></div></div>
${nearbyHtml}
</div>${tripEssentials()}`));
});

/* ---------- meetups ---------- */
w('meetups.html',page({title:'Ideas & meetups in Singapore | Hostel Connect',desc:'See what travellers in Singapore hostels are planning: food crawls, sunrise walks, quiz nights. Suggest your own on Hostel Connect.',file:'meetups.html',index:false,page:{name:'meetups',app:true},cur:'meetups.html'},`
<div class="wrap"><div class="phead">${crumbs('',[['/', 'Home'],[null,'Ideas & meetups']])}<h1>Ideas &amp; meetups 🎉</h1><p class="muted">What people in Singapore hostels are up to. Ideas posted by members appear after a quick check.</p>
<div class="row"><button class="btn" id="new-idea">＋ Suggest an idea</button><div style="min-width:220px"><label class="small" for="scope" style="margin:0">Show</label><select id="scope"></select></div></div>
<div class="filters" id="type-chips" role="group" aria-label="Filter by type"></div></div><div class="grid g2" id="feed" style="padding-bottom:30px"></div></div>`));

/* ---------- guidelines ---------- */
w('guidelines.html',page({title:'Community guidelines, privacy & safety | Hostel Connect',desc:'Hostel Connect is 18+ and never shows your room. Read our community guidelines, privacy approach and how to get content removed.',file:'guidelines.html',ld:[bc([['','Hostel Connect'],['guidelines.html','Community guidelines']])],page:{name:'guidelines',app:false},cur:'guidelines.html'},`
<div class="wrap"><div class="phead">${crumbs('',[['/', 'Home'],[null,'Guidelines']])}<h1>Community guidelines</h1><p class="muted">Short, human and fair. Hostel Connect is 18+ and meant for friendly people.</p></div>
<div class="prose" style="padding-bottom:30px">
<h2>The basics</h2><ul><li><b>18+ only.</b> You must be 18 or over to join.</li><li><b>Be kind.</b> No harassment, bullying, hate or discrimination.</li><li><b>Be real.</b> No fake profiles, impersonation or spam.</li><li><b>Keep it legal.</b> No illegal activity, drugs or dangerous content.</li><li><b>Respect consent.</b> No unwanted contact. A "no" or silence means stop. Do not share someone's photo without their ok.</li></ul>
<h2 id="privacy">Privacy by design</h2><ul><li><b>Email stays private.</b> You can join with Google or email. Your email address is never shown to other people.</li><li><b>Room hidden.</b> Your room and bed are never shown to anyone.</li><li><b>You control your posts.</b> Delete your own stories and ideas from your account page at any time.</li><li><b>No location tracking.</b> We do not track where you are.</li></ul>
<h2>Meeting up safely</h2><ul><li>Meet in public places or hostel common areas first.</li><li>Tell a friend or the front desk where you are going.</li><li>Trust your instincts and leave if something feels off.</li><li>Never share your room number, passport details or payment info in posts.</li></ul>
<h2 id="report">Reporting content</h2><p>New stories and ideas are reviewed before they appear. Content that breaks these guidelines is removed.</p>
<h2>What happens when rules are broken</h2><p>Depending on how serious it is, we may remove content, warn, suspend or permanently remove an account. Serious threats go to the authorities.</p>
</div></div>`));

/* ---------- stories feed ---------- */
w('stories.html',page({title:'Traveller stories: real hostel experiences | Hostel Connect',desc:'Read real stories and ratings from travellers about hostels in Singapore and share your own, with up to 3 photos. Part of the Hostel Connect hostel guide.',file:'stories.html',ld:[bc([['','Hostel Connect'],['stories.html','Traveller stories']]),{'@context':'https://schema.org','@type':'CollectionPage',name:'Traveller stories',url:BASE+'stories.html',description:'Stories and ratings from travellers about the hostels they stayed in.'}],page:{name:'stories',app:true},cur:'stories.html'},`
<div class="wrap"><div class="phead">${crumbs('',[['/', 'Home'],[null,'Traveller stories']])}<h1>Traveller stories ✍️</h1><p class="muted" style="max-width:40em">Real experiences from people who stayed in hostels. Rate a hostel, tell your story and add up to 3 photos. Stories appear after a quick check.</p>
<div class="row"><button class="btn sun" id="share" type="button">Share your story</button><div style="min-width:240px"><label class="small" for="sfilter" style="margin:0">Hostel</label><select id="sfilter"></select></div></div></div>
<div class="stories-search" style="margin:6px 0 18px"><label class="small" for="ssearch" style="display:block;margin:0 0 4px">Search stories</label><input type="search" id="ssearch" placeholder="Search by hostel, neighbourhood, reviewer or keyword" autocomplete="off" enterkeyhint="search"><p class="small muted" id="ssearch-status" role="status" aria-live="polite" style="margin:6px 0 0" hidden></p></div>
<div id="feed" class="stack" style="padding-bottom:24px">${STORIES.map(s=>storyCardHtml(s,'')).join('')}</div><div id="story-form" style="padding-bottom:40px"></div></div>`));

/* ---------- member / account / admin ---------- */
w('member.html',page({title:'Member profile | Hostel Connect',desc:'A Hostel Connect member profile with approved traveller stories.',file:'member.html',index:false,page:{name:'member',app:true},cur:'stories.html'},`
<div class="wrap" style="padding:20px 0 40px"><div id="member"><p class="muted">Loading…</p></div></div>`));
w('account.html',page({title:'Your account | Hostel Connect',desc:'Manage your Hostel Connect profile and posts.',file:'account.html',index:false,page:{name:'account',app:true},cur:'account.html'},`
<div class="wrap" style="padding:20px 0 40px;max-width:760px"><h1 style="font-size:2.2rem">Your account</h1><div id="account"><p class="muted">Loading…</p></div></div>`));
w('admin.html',page({title:'Admin | Hostel Connect',desc:'Hostel Connect moderation.',file:'admin.html',index:false,page:{name:'admin',app:false},cur:''},`
<div class="wrap" style="padding:24px 0 50px"><h1 style="font-size:2rem">Moderation</h1><div id="admin"><p class="muted">Loading…</p></div></div>`));

/* ---------- privacy + terms ---------- */
const legalDate='8 December 2026';
w('privacy.html',page({title:'Privacy Policy | Hostel Connect',desc:'How Hostel Connect handles your username, profile, stories and photos. Email addresses are never shown publicly and there are no ads or tracking cookies.',file:'privacy.html',ld:[bc([['','Hostel Connect'],['privacy.html','Privacy Policy']])],cur:''},`
<div class="wrap prose" style="max-width:760px;padding:30px 0 50px"><h1>Privacy Policy</h1><p class="muted">Last updated 14 December 2026</p>
<p>Hostel Connect is a social site for hostel travellers. This page explains in plain words what we collect, why, and how to have it removed.</p>
<h2>What we collect</h2><ul><li><b>Account:</b> you can join with Google, with your email address, or (for members who joined earlier) with a username and password.</li>
<li><b>Google sign-in:</b> if you choose Continue with Google, Google shares your name, email address and profile picture with us through our sign-in provider. We use your name only to suggest a display name, and we do not show your Google picture unless you upload a profile photo yourself. We do not get your Google password.</li>
<li><b>Email sign-in:</b> if you choose Continue with email, we send a sign-in link to the email address you enter. We store that address with your sign-in so you can come back, and we use it only to sign you in.</li>
<li><b>Username and password accounts:</b> members who joined with a username and password gave no email address. Their password is stored only as a secure hash by our sign-in provider and nobody, including us, can read it.</li>
<li><b>Profile (optional):</b> display name, home country, short bio and profile photo.</li>
<li><b>Your posts:</b> traveller stories, star ratings, ideas for meetups, and any photos you upload.</li>
<li><b>Technical data:</b> to stop spam we check how often an internet address signs up or posts. For sign-ups we keep only a one-way hash of the address, not the address itself. Our hosts may keep standard server logs.</li></ul>
<h2>What is public</h2><p>Approved stories and ideas show your display name, username, home country and any photos you attached. Your profile page shows your display name, username, country, bio, photo and join date. Uploaded photos are stored in a public bucket, so anyone with the photo link can open it. We never show anyone's email address publicly. Please do not put personal details such as your room number, phone number or passport details in a story or photo.</p>
<h2>Google Analytics</h2><p>This site uses Google Analytics to collect anonymous usage statistics, such as your approximate location (country and city), the pages you view, your device and browser, and the site that referred you. Google Analytics uses cookies. We do not store your IP address ourselves, and we do not use Google Analytics to identify you. Google explains how it handles data in the <a href="https://policies.google.com/privacy" target="_blank" rel="noopener">Google Privacy Policy</a>. You can opt out of Google Analytics with the <a href="https://tools.google.com/dlpage/gaoptout" target="_blank" rel="noopener">Google Analytics opt-out browser add-on</a>, or by blocking cookies in your browser.</p>
<h2>Who handles the data</h2><ul><li><b>Supabase</b> (Singapore region) stores accounts, posts and photos.</li><li><b>GitHub Pages</b> hosts the website.</li><li><b>OpenStreetMap</b> serves the map tiles. When the map loads, your browser contacts their servers, which see your internet address as with any website.</li></ul>
<p>We do not run ads and we do not sell data. Your sign-in session is kept in your browser's local storage so you stay signed in.</p>
<h2>Moderation and removal</h2><p>New stories and ideas are reviewed before they appear. You can delete your own posts from your account page at any time. Deleting a story also removes the photos attached to it, and you can correct your profile details there too. Members who joined with a username and password cannot reset a lost password by email, because those accounts have no email address.</p>
<h2>Hostel listings</h2><p>Hostel names, addresses, ratings and photos are compiled from public sources, and each photo links back to its source.</p>
<h2>Age</h2><p>Hostel Connect is for people aged 18 and over.</p>
</div>`));
w('terms.html',page({title:'Terms of Use | Hostel Connect',desc:'The rules for using Hostel Connect: accounts, what you post, photo uploads, moderation and how to ask for content to be removed.',file:'terms.html',ld:[bc([['','Hostel Connect'],['terms.html','Terms of Use']])],cur:''},`
<div class="wrap prose" style="max-width:760px;padding:30px 0 50px"><h1>Terms of Use</h1><p class="muted">Last updated ${legalDate}</p>
<h2>Using Hostel Connect</h2><p>You must be 18 or over. Hostel Connect is a place to read and share hostel experiences and to meet other travellers. It is not a booking platform and we take no payments. By creating an account you agree to these Terms and the <a href="privacy.html">Privacy Policy</a>.</p>
<h2>Your account</h2><p>You can sign in with Google or with a link sent to your email, and you choose a username when you join. Members who joined earlier can still use their username and password. Keep access to your Google account or email safe. You are responsible for what happens under your account.</p>
<h2>What you post</h2><p>You own your stories and photos. By posting, you give Hostel Connect a free licence to display them on the site and in links to it. Only post things you wrote or photographed yourself. Do not post anything unlawful, hateful, harassing, sexual, misleading or spammy, anything that exposes other people's private details, or photos of people who have not agreed to appear. Reviews should be honest and based on your own stay.</p>
<h2>Moderation and removal</h2><p>New posts are checked before they appear. We may refuse, edit or remove content, and suspend accounts, that break these rules. You can delete your own posts any time.</p>
<h2>Hostel listings</h2><p>Listings are compiled from public information. Hostels are not affiliated with Hostel Connect unless marked, and details such as prices, availability and ratings can change, so check with the hostel before you book.</p>
<h2>Staying safe</h2><p>Meet people in public places or common areas and read our <a href="guidelines.html">community guidelines</a>. We are not responsible for what happens when members meet.</p>
<h2>Liability</h2><p>The site is provided as is, without promises that it will always be available or error free. To the extent the law allows, we are not liable for losses from using it.</p>
<h2>Changes</h2><p>We may update these Terms. Continuing to use the site after a change means you accept it.</p>
</div>`));


/* ---------- shopping guide ---------- */
w('shopping-guide.html',page({title:'Singapore Budget Shopping Guide: 108 ValuDollar Shops',desc:"Save money in Singapore: why convenience stores cost more for basics, where to shop instead, and a map of all 108 Valu$ shops.",file:'shopping-guide.html',ld:[bc([['','Hostel Connect'],['shopping-guide.html','Shopping guide']]),{"@context": "https://schema.org", "@type": "Article", "headline": "Singapore Budget Shopping Guide: 108 ValuDollar Shops", "description": "How travellers can save money on everyday basics in Singapore, with a map and directory of all 108 ValuDollar (Valu$) shops.", "mainEntityOfPage": "https://hostelconnect.org/shopping-guide.html", "inLanguage": "en", "author": {"@type": "Organization", "name": "Hostel Connect", "url": "https://hostelconnect.org/"}, "publisher": {"@type": "Organization", "name": "Hostel Connect", "url": "https://hostelconnect.org/"}},{"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [{"@type": "Question", "name": "Why is 7-Eleven expensive for travellers in Singapore?", "acceptedAnswer": {"@type": "Answer", "text": "Convenience stores such as 7-Eleven and Cheers charge for convenience: they are on almost every corner and open long hours. For everyday basics like bottled water, drinks, snacks, toiletries, chargers and umbrellas, discount shops and supermarkets usually charge noticeably less, so buying there instead of at a convenience store saves money over a trip."}}, {"@type": "Question", "name": "What is ValuDollar (Valu$)?", "acceptedAnswer": {"@type": "Answer", "text": "Valu$ is a Singapore discount chain selling snacks, bottled drinks, instant noodles, toiletries, laundry detergent and travel basics, often for much less than convenience stores. This guide maps all 108 Valu$ shops in Singapore."}}, {"@type": "Question", "name": "Where else can I shop cheaply in Singapore?", "acceptedAnswer": {"@type": "Answer", "text": "Local supermarkets such as FairPrice, Sheng Siong and Giant are good for groceries, fruit, bread, drinks and multipacks. Mustafa Centre in Little India is open 24 hours and sells toiletries, adapters, luggage, snacks and souvenirs. Daiso and Don Don Donki are useful for travel-sized essentials, ponchos and adapters, and Don Don Donki often discounts bentos late in the evening."}}, {"@type": "Question", "name": "How can I eat cheaply in Singapore?", "acceptedAnswer": {"@type": "Answer", "text": "Hawker centres serve filling local meals for a few dollars, which is usually much cheaper than restaurants or convenience-store food."}}, {"@type": "Question", "name": "Is tap water safe to drink in Singapore?", "acceptedAnswer": {"@type": "Answer", "text": "Yes. Singapore's tap water is safe to drink straight from the tap, so you can refill a bottle instead of buying bottled water."}}]}],page:{name:'shopping',app:true},scripts:['valudollar-data.js','shopping.js'],cur:'shopping-guide.html'},`<div class="wrap"><div class="phead">${crumbs('',[['/', 'Home'],[null,'Shopping guide']])}
<span class="chip">🇸🇬 Singapore · money-saving guide</span>
<h1 style="margin-top:10px">Singapore Money-Saving Shopping Guide</h1>
<p class="lead">How to save money on everyday basics in Singapore. Convenience stores like 7-Eleven and Cheers are handy, but they charge for that convenience. Here is where to shop instead, plus a map of all 108 Valu$ shops.</p>
<div class="row" style="gap:8px"><a class="btn sun" href="#vd-map-section">Map of Valu$ shops</a><a class="btn ghost" href="#vd-directory">Shop directory</a></div></div>

<section class="sg-guide" aria-labelledby="why-h"><h2 id="why-h">Why 7-Eleven and Cheers drain a travel budget</h2>
<p>Convenience stores sit on almost every corner and stay open long hours, which is great at midnight. The trade-off is price. Everyday basics such as bottled water, soft drinks, snacks, toiletries, phone chargers and umbrellas usually cost noticeably more there than in discount shops and supermarkets. Buying one drink is no big deal, but a few purchases a day, every day of a trip, adds up quickly.</p>
<p class="muted">Prices change and vary by shop, so this guide does not quote exact prices. Compare shelf labels when you shop.</p></section>

<section class="sg-guide" aria-labelledby="where-h"><h2 id="where-h">Where to shop instead</h2>
<div class="grid g2 vd-where">
<div class="card"><h3>🏷️ ValuDollar (Valu$)</h3><p class="muted">Best for snacks, bottled drinks, instant noodles, toiletries, laundry detergent and travel basics, often at a fraction of convenience-store prices. There are 108 shops across Singapore, listed on the map below.</p></div>
<div class="card"><h3>🛒 Local supermarkets</h3><p class="muted">FairPrice, Sheng Siong and Giant are good for everyday groceries, fruit, bread, drinks and multipacks. Many are inside neighbourhood malls and HDB estates.</p></div>
<div class="card"><h3>🌙 Mustafa Centre (Little India)</h3><p class="muted">Open 24 hours, so it is a late-night one-stop shop for toiletries, adapters, luggage, snacks and souvenirs at low prices.</p></div>
<div class="card"><h3>🍱 Daiso &amp; Don Don Donki</h3><p class="muted">Handy for travel-sized essentials, ponchos and adapters. Don Don Donki often marks down bentos and fresh food late in the evening.</p></div>
<div class="card"><h3>🍜 Hawker centres &amp; tap water</h3><p class="muted">Eat well for a few dollars at hawker centres, and refill your bottle instead of buying water: Singapore's tap water is safe to drink straight from the tap.</p></div>
<div class="card"><h3>💡 Quick tips</h3><ul class="muted" style="margin:0;padding-left:18px"><li>Buy drinks and snacks in multipacks at a supermarket.</li><li>Bring a refillable bottle.</li><li>Check Valu$ and supermarket shelves before paying convenience-store prices.</li></ul></div>
</div></section>

<section id="vd-map-section" aria-labelledby="map-h"><h2 id="map-h">Map of all 108 Valu$ shops in Singapore</h2>
<p class="muted">Tap a cluster to zoom in, or tap a pin to see the shop details and get directions.</p>
<div id="vd-map-wrap"><div id="vd-map" role="region" aria-label="Map of ValuDollar shops in Singapore"><div class="map-msg">🗺️ The map loads as you scroll. <button class="btn sm ghost" id="vd-load-map" type="button">Show map now</button></div></div>
<p class="small muted" style="margin:6px 2px 0">Map by <a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a> © <a href="https://www.openmaptiles.org/" target="_blank" rel="noopener">OpenMapTiles</a>, data from <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>. Pins are placed from shop addresses and postal codes.</p></div></section>

<section id="vd-directory" aria-labelledby="dir-h" style="padding-bottom:20px"><h2 id="dir-h">Valu$ shop directory</h2>
<div class="vd-controls"><div class="vd-search"><label class="small" for="vd-q">Search shops</label><input id="vd-q" type="search" placeholder="Mall, street, area or postal code" autocomplete="off"></div></div>
<div class="filters fl vd-regions" id="vd-regions" role="group" aria-label="Filter by region"></div>
<p class="muted small" id="vd-count" aria-live="polite"></p>
<noscript><p>Turn on JavaScript to search and filter the directory.</p></noscript>
<div class="grid g3 vd-list" id="vd-list"></div>
<p class="dir-foot">Compiled from the official Valu$ / Radha Exports store list and local directories. Opening hours are shown where verified. Heartland units can occasionally move, so check before a long trip.</p></section>

<section aria-labelledby="faq-h" style="max-width:820px;padding-bottom:40px"><h2 id="faq-h">Shopping in Singapore: FAQ</h2><details class="faq"><summary>Why is 7-Eleven expensive for travellers in Singapore?</summary><p>Convenience stores such as 7-Eleven and Cheers charge for convenience: they are on almost every corner and open long hours. For everyday basics like bottled water, drinks, snacks, toiletries, chargers and umbrellas, discount shops and supermarkets usually charge noticeably less, so buying there instead of at a convenience store saves money over a trip.</p></details><details class="faq"><summary>What is ValuDollar (Valu$)?</summary><p>Valu$ is a Singapore discount chain selling snacks, bottled drinks, instant noodles, toiletries, laundry detergent and travel basics, often for much less than convenience stores. This guide maps all 108 Valu$ shops in Singapore.</p></details><details class="faq"><summary>Where else can I shop cheaply in Singapore?</summary><p>Local supermarkets such as FairPrice, Sheng Siong and Giant are good for groceries, fruit, bread, drinks and multipacks. Mustafa Centre in Little India is open 24 hours and sells toiletries, adapters, luggage, snacks and souvenirs. Daiso and Don Don Donki are useful for travel-sized essentials, ponchos and adapters, and Don Don Donki often discounts bentos late in the evening.</p></details><details class="faq"><summary>How can I eat cheaply in Singapore?</summary><p>Hawker centres serve filling local meals for a few dollars, which is usually much cheaper than restaurants or convenience-store food.</p></details><details class="faq"><summary>Is tap water safe to drink in Singapore?</summary><p>Yes. Singapore's tap water is safe to drink straight from the tap, so you can refill a bottle instead of buying bottled water.</p></details></section>
</div>`));

/* ---------- area, venue and capsule landing pages ---------- */
const LANDINGS=buildLandings({HC,w,page,esc,bc,BASE,crumbs});

/* ---------- 404 ---------- */
w('404.html',page({title:'Page not found | Hostel Connect',desc:'Page not found.',file:'404.html',index:false,rp:'/',cur:''},`<div class="wrap center" style="padding:80px 0"><div style="font-size:4rem">🧳</div><h1>Lost your bunk?</h1><p class="muted">That page doesn't exist.</p><a class="btn sun" href="/">Back to home</a></div>`));

/* ---------- seo files ---------- */
const urls=['','explore.html','shopping-guide.html','stories.html','guidelines.html','privacy.html','terms.html'].concat(LANDINGS.files).concat(HC.hostels.map(h=>'h/'+h.slug+'.html'));
const today=new Date().toISOString().slice(0,10);
w('sitemap.xml',`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u=>`<url><loc>${BASE}${u}</loc><lastmod>${today}</lastmod><changefreq>weekly</changefreq><priority>${u===''?'1.0':'0.7'}</priority></url>`).join('\n')}\n</urlset>\n`);
w('robots.txt',`# Hostel Connect: all search and AI crawlers are welcome on public pages.
User-agent: *
Allow: /

User-agent: Googlebot
Allow: /

User-agent: Bingbot
Allow: /

User-agent: GPTBot
Allow: /

User-agent: OAI-SearchBot
Allow: /

User-agent: ChatGPT-User
Allow: /

User-agent: PerplexityBot
Allow: /

User-agent: ClaudeBot
Allow: /

User-agent: Google-Extended
Allow: /

Sitemap: ${BASE}sitemap.xml
`);
w('llms.txt',`# Hostel Connect

> Hostel Connect is a social network for travellers staying in hostels. Travellers browse hostels on an interactive map, read and share traveller stories, and suggest meetup ideas. It is NOT a booking platform and does not take payments. Launching in Singapore first, with a global vision.

## Key facts
- Status: live in Singapore first, more countries coming soon
- Audience: travellers aged 18+ staying in hostels
- Features: hostel guide with an interactive map, traveller stories with ratings and photos, ideas and meetups board, member accounts (sign in with Google or email; username and password still works for earlier members)
- Safety: 18+, email never shown publicly, room never shown, posts reviewed before they appear
- Not a booking site: book your bed anywhere, then use Hostel Connect to meet people
- Hostel directory: ${HC.hostels.length} Singapore hostels with address, nearest MRT, ratings, photos and an interactive map; listings are compiled from public information and hostels are not affiliated unless marked. The country picker covers every country; more countries are coming soon.
- Traveller stories: members rate hostels and share stories and up to 3 photos; posts appear after moderation.

## Pages
- [Home](${BASE}): what Hostel Connect is, how it works, FAQ
- [The Ultimate Hostel Guide](${BASE}explore.html): hostels by country, city and area with a map
- [Hostels by area in Singapore](${BASE}${HUB_AREAS}): neighbourhood pages for every area used in the guide
${HC.areas.filter(a=>HC.hostels.some(h=>h.area===a)).map(a=>`- [Hostels in ${a}](${BASE}${AREA_FILE(a)}): ${HC.hostels.filter(h=>h.area===a).length} listings, area note and MRT stations named on those listings`).join('\n')}
- [Hostels near Singapore concert venues](${BASE}${HUB_VENUES}): evergreen pages for staying near major concert venues
- [Hostels near National Stadium](${BASE}hostels-near-national-stadium.html): closest listed hostels and MRT access to The Kallang
- [Hostels near Singapore Indoor Stadium](${BASE}hostels-near-singapore-indoor-stadium.html): closest listed hostels and MRT access
- [Hostels near Esplanade](${BASE}hostels-near-esplanade.html): closest listed hostels and MRT access
- [Hostels near Star Theatre](${BASE}hostels-near-star-theatre.html): closest listed hostels and MRT access
- [Hostels near Singapore EXPO](${BASE}hostels-near-singapore-expo.html): closest listed hostels and MRT access
- [Capsule hostels in Singapore](${BASE}${CAPSULE_FILE}): capsule and pod listings from the guide, grouped by area
- [Singapore Money-Saving Shopping Guide](${BASE}shopping-guide.html): how to save money on everyday basics in Singapore, where to shop instead of convenience stores, and a map and directory of all 108 ValuDollar (Valu$) shops
- [Traveller stories](${BASE}stories.html): real hostel experiences
- [Privacy Policy](${BASE}privacy.html)
- [Terms of Use](${BASE}terms.html)
- [Community guidelines, privacy and safety](${BASE}guidelines.html)

## FAQ
${HC.faq.map(([q,a])=>`### ${q}\n${a}`).join('\n\n')}
`);
console.log('built', 12+HC.hostels.length+LANDINGS.files.length, 'pages');
