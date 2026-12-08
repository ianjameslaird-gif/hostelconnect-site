// Static page generator for Hostel Connect prototype. Run: node tools/build.js
const fs=require('fs'),path=require('path');
const HC=require('../assets/js/data.js');
const BASE=HC.base, EMAIL=HC.email, V='2';
const root=path.join(__dirname,'..');
const w=(f,c)=>{const p=path.join(root,f);fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,c)};
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const jld=o=>`<script type="application/ld+json">${JSON.stringify(o)}</script>`;

function head({title,desc,file,rp='',index=true,ld=[],page,extra=''}){
  const url=BASE+file;
  return `<!doctype html>
<html lang="en"><head>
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
<meta property="og:url" content="${url}"><meta property="og:image" content="${BASE}assets/img/og.png">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="Hostel Connect: meet the people in your hostel">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(title)}"><meta name="twitter:description" content="${esc(desc)}"><meta name="twitter:image" content="${BASE}assets/img/og.png">
<link rel="preload" href="${rp}assets/fonts/bricolage.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${rp}assets/css/style.css?v=${V}">
${ld.map(jld).join('\n')}${extra}
</head>
<body ${page?`class="${page.app?'app':''}" data-page="${page.name}"`:''} data-root="${rp}"${page&&page.slug?` data-slug="${page.slug}"`:''}>
<a class="skip" href="#main">Skip to content</a>
<div class="sample-bar"><b>Sample</b>People, ideas and chats marked Sample are fictional examples. Hostel listings and traveller stories are real.</div>
`;}

const nav=(rp,cur)=>{const l=[['explore.html','Explore'],['stories.html','Stories'],['meetups.html','Ideas & meetups'],['messages.html','Messages'],['guidelines.html','Safety']];
return `<header class="hdr"><div class="wrap"><a class="logo" href="${rp}index.html" aria-label="Hostel Connect home"><img src="${rp}assets/img/logo.svg" alt="Hostel Connect" width="170" height="34"></a>
<nav class="nav" aria-label="Main">${l.map(([h,t])=>`<a href="${rp}${h}"${cur===h?' aria-current="page"':''}>${t}</a>`).join('')}</nav>
<div class="authbox" id="auth-area"></div><a class="btn sm sun" href="${rp}join.html">Check in</a></div></header>`};

const tabbar=(rp,cur)=>`<nav class="tabbar" aria-label="App">
<a href="${rp}explore.html"${cur==='explore.html'?' aria-current="page"':''}><span aria-hidden="true">🧭</span>Explore</a>
<a href="${rp}meetups.html"${cur==='meetups.html'?' aria-current="page"':''}><span aria-hidden="true">🎉</span>Ideas</a>
<a href="${rp}messages.html"${cur==='messages.html'?' aria-current="page"':''}><span aria-hidden="true">💬</span>Messages<i class="dot" aria-label="unread"></i></a>
<a href="${rp}account.html"${cur==='account.html'?' aria-current="page"':''}><span aria-hidden="true">🙂</span>Me</a></nav>`;

const foot=(rp,scripts)=>`<footer class="ftr"><div class="wrap"><div class="cols">
<div><img src="${rp}assets/img/logo.svg" alt="Hostel Connect" width="170" height="34"><p>Meet the people in your hostel. Chat, share photos and make plans. Not a booking site.</p></div>
<div><h4>Explore</h4><ul><li><a href="${rp}explore.html">Hostel guide</a></li><li><a href="${rp}stories.html">Traveller stories</a></li><li><a href="${rp}meetups.html">Ideas &amp; meetups</a></li><li><a href="${rp}messages.html">Messages</a></li><li><a href="${rp}join.html">Check in</a></li></ul></div>
<div><h4>Trust</h4><ul><li><a href="${rp}guidelines.html">Community guidelines</a></li><li><a href="${rp}guidelines.html#privacy">Privacy &amp; safety</a></li><li><a href="${rp}guidelines.html#report">Report &amp; block</a></li><li><a href="${rp}privacy.html">Privacy Policy</a></li><li><a href="${rp}terms.html">Terms</a></li></ul></div>
<div><h4>Contact</h4><ul><li><a href="mailto:${EMAIL}">${EMAIL}</a></li><li>18+ only</li></ul></div></div>
<div class="legal">Hostel Connect is a prototype in active development. People, posts and chats marked Sample are fictional, and illustrations are original artwork. Hostel Connect is not a booking platform. <a href="${rp}privacy.html">Privacy</a> · <a href="${rp}terms.html">Terms</a></div><p class="visits" id="visits" aria-live="polite" title="Visits, counted once per browser session"></p></div></footer>
<script src="${rp}assets/js/data.js?v=${V}"></script><script src="${rp}assets/js/app.js?v=${V}"></script><script src="${rp}assets/js/hc-core.js?v=${V}"></script>${(scripts||[]).map(x=>`<script src="${rp}assets/js/${x}?v=${V}"></script>`).join('')}</body></html>`;

const crumbs=(rp,items)=>`<div class="crumbs">${items.map(([h,t],i)=>h?`<a href="${rp}${h}">${t}</a>`:`<span>${t}</span>`).join(' › ')}</div>`;
const bc=(items)=>({'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:items.map(([f,n],i)=>({'@type':'ListItem',position:i+1,name:n,item:BASE+f}))});
const page=(o,body)=>{ const rp=o.rp||''; return head(o)+nav(rp,o.cur||'')+`<main id="main">${body}</main>`+(o.page&&o.page.app?tabbar(rp,o.cur):'')+foot(rp,o.scripts); };

/* ---------- landing ---------- */
const orgLd={'@context':'https://schema.org','@type':'Organization',name:'Hostel Connect',url:BASE,logo:BASE+'assets/img/logo-icon.svg',description:'Hostel Connect is a social network for travellers staying in hostels: chat, share photos and suggest meetups. It is not a booking platform.',email:EMAIL,foundingDate:'2026',areaServed:'Singapore',contactPoint:{'@type':'ContactPoint',contactType:'customer support',email:EMAIL,availableLanguage:'English'}};
const siteLd={'@context':'https://schema.org','@type':'WebSite',name:'Hostel Connect',url:BASE,inLanguage:'en',description:'Meet the people in your hostel. A social network for hostel travellers, launching in Singapore.'};
const faqLd={'@context':'https://schema.org','@type':'FAQPage',mainEntity:HC.faq.map(([q,a])=>({'@type':'Question',name:q,acceptedAnswer:{'@type':'Answer',text:a}}))};

const landing=`
<section class="hero"><div class="wrap"><div>
<div class="notbook">🚫🛏️ Not a booking site. Just people.</div>
<h1>Your hostel, but <em>actually social.</em></h1>
<p class="lead">Chat with the people in your hostel, share photos, and suggest plans: a hawker crawl, a sunrise walk, a quiz night. Book your bed anywhere, then use Hostel Connect to find your crew.</p>
<div class="row"><a class="btn sun" href="join.html">Check in to a hostel</a><a class="btn ghost" href="explore.html">Explore Singapore</a></div>
<p class="small muted" style="margin-top:14px">Launching in Singapore first · Global next · 18+ · Prototype in active development</p></div>
<div class="collage" aria-hidden="true"><div class="ph a"><img src="assets/scenes/hawker.svg" alt=""></div><div class="ph b"><img src="assets/scenes/rooftop.svg" alt=""></div><div class="ph c"><img src="assets/scenes/shophouses.svg" alt=""></div>
<div class="bubble">Hawker crawl tonight, 7:30? 🍜<small>Mia · Lobby · Sample</small></div></div></div></section>

<section><div class="wrap"><span class="eyebrow">How it works</span><h2>Three taps from stranger to crew</h2>
<div class="grid g3 steps" style="margin-top:34px">
<div class="card step"><div class="icon-blob" style="background:var(--sun)">📍</div><h3>Check in</h3><p class="muted">Pick the hostel you are staying at. Only your first name shows and your room stays hidden.</p></div>
<div class="card step"><div class="icon-blob" style="background:var(--mint)">👋</div><h3>See who's here</h3><p class="muted">Browse travellers at your hostel and city, say hi, join the hostel group chat.</p></div>
<div class="card step"><div class="icon-blob" style="background:var(--pink)">🎉</div><h3>Make a plan</h3><p class="muted">Post an idea or join one. Meet in public, bring a friend, have a good time.</p></div></div></div></section>

<section style="padding-top:20px"><div class="wrap"><span class="eyebrow">Features</span><h2>Everything for meeting people. Nothing for booking.</h2>
<div class="grid g3" style="margin-top:28px">
<div class="card"><div class="icon-blob" style="background:#DDF9EE">💬</div><h3>Hostel &amp; city chat</h3><p class="muted">A group chat for every hostel, plus direct messages when you click.</p></div>
<div class="card"><div class="icon-blob" style="background:#FFF1C2">📸</div><h3>Photo wall</h3><p class="muted">Share the good bits of your stay. Every hostel gets a wall.</p></div>
<div class="card"><div class="icon-blob" style="background:#FFD9E6">💡</div><h3>Ideas &amp; meetups</h3><p class="muted">Suggest anything from brunch to bike rides and see who's in.</p></div>
<div class="card"><div class="icon-blob" style="background:#D9F3FC">🧑‍🤝‍🧑</div><h3>Traveller profiles</h3><p class="muted">Interests, places visited and a short bio. No last names, no exact age.</p></div>
<div class="card"><div class="icon-blob" style="background:#E6E2FF">🔒</div><h3>Privacy first</h3><p class="muted">First name only, room hidden, hide yourself any time.</p></div>
<div class="card"><div class="icon-blob" style="background:#FFE2D2">🛡️</div><h3>Report &amp; block</h3><p class="muted">On every profile, photo, idea and message. Reports are read by people.</p></div></div></div></section>

<section class="band"><div class="wrap"><span class="eyebrow" style="color:var(--sun)">Singapore launch</span><h2>We're starting in Singapore 🇸🇬</h2>
<p class="muted" style="max-width:40em">Singapore is compact, well connected and full of travellers. Browse ${HC.hostels.length} hostels with photos, an interactive map and traveller stories in the Ultimate Hostel Guide.</p>
<div class="sg-grid" id="sg-cards" style="margin:24px 0">${HC.hostels.filter(h=>h.photo).slice(0,8).map(h=>`<a class="card hcard" href="h/${h.slug}.html" style="padding:0;overflow:hidden"><img src="${h.photo}" alt="${esc(h.photoAlt)}" width="400" height="240" loading="lazy" style="width:100%;height:auto;aspect-ratio:5/3;object-fit:cover"><div style="padding:14px"><span class="chip">${esc(h.area)}</span><h3 style="margin:8px 0 0">${esc(h.name)}</h3></div></a>`).join('')}</div>
<a class="btn sun" href="explore.html">Open the hostel guide</a>
<h3 style="margin-top:36px;color:#fff">Next up</h3><div class="row">${HC.cities.slice(1).map(c=>`<span class="chip">${c.flag} ${esc(c.name)}</span>`).join('')||'<span class="chip">🌍 More countries soon</span>'}</div></div></section>

<section><div class="wrap grid g2" style="align-items:center;gap:30px"><div><span class="eyebrow">Safety</span><h2>Built to feel safe for solo travellers</h2><p class="muted">Meeting new people should feel easy. Hostel Connect is 18+, shows first names only and never shows your room. Report or block anyone in two taps, and read the full guidelines any time.</p><a class="btn ghost" href="guidelines.html">Community guidelines</a></div>
<div class="card tilt"><ul style="margin:0;padding-left:20px"><li>18+ only</li><li>First name only. No last names.</li><li>Room and bed never shown</li><li>Hide yourself any time</li><li>Report &amp; block everywhere</li><li>Meet in public places</li></ul></div></div></section>

<section id="join" class="band"><div class="wrap" style="max-width:640px"><span class="eyebrow" style="color:var(--sun)">Join</span><h2>Get early access</h2><p class="muted">Tell us where you're heading. Singapore comes first.</p>
<form id="wl" class="card"><div class="field"><label for="wl-email">Email</label><input id="wl-email" type="email" required autocomplete="email" placeholder="you@example.com"></div><div class="field"><label for="wl-city">Where are you heading?</label><select id="wl-city">${HC.cities.map(c=>`<option>${c.name}</option>`).join('')}<option>Somewhere else</option></select></div><label class="check"><input type="checkbox" required>I'm 18 or over.</label><button class="btn" type="submit">Join the waitlist</button><p class="hint">Prototype: nothing is sent or stored outside your browser. Prefer email? <a href="mailto:${EMAIL}?subject=Hostel%20Connect%20waitlist">${EMAIL}</a></p></form></div></section>

<section><div class="wrap" style="max-width:820px"><span class="eyebrow">FAQ</span><h2>Questions, answered</h2>${HC.faq.map(([q,a])=>`<details class="faq"><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</div></section>`;

w('index.html',page({title:'Hostel Connect: meet the people in your hostel (Singapore first)',desc:'Hostel Connect is a social network for hostel travellers. Chat with the people in your hostel, share photos and suggest meetups. Not a booking site. Launching in Singapore.',file:'',ld:[orgLd,siteLd,faqLd],page:{name:'landing',app:false},cur:''},landing));

/* ---------- explore (directory) ---------- */
const sgCount=HC.hostels.length;
const addrParts=a=>{const m=/^(.*?),?\s*Singapore\s*(\d{6})?$/.exec(a||'');return {street:(m&&m[1])||a||'',postal:(m&&m[2])||''};};
const hostelLd=(h,full)=>{const ap=addrParts(h.address);const o={'@type':'Hostel',name:h.name,url:BASE+'h/'+h.slug+'.html'};
  if(h.desc)o.description=h.desc;
  if(h.address)o.address={'@type':'PostalAddress',streetAddress:ap.street,addressLocality:h.city,...(ap.postal?{postalCode:ap.postal}:{}),addressCountry:h.country};
  if(h.lat!==undefined)o.geo={'@type':'GeoCoordinates',latitude:h.lat,longitude:h.lng};
  if(h.photo)o.image=BASE+h.photo;
  if(full){ if(h.website)o.sameAs=[h.website]; }
  return o;};
const itemListLd={'@context':'https://schema.org','@type':'ItemList',name:'Hostels in Singapore',description:'Hostels, backpacker hostels and capsule hostels in Singapore, by area.',numberOfItems:sgCount,itemListElement:HC.hostels.map((h,i)=>({'@type':'ListItem',position:i+1,url:BASE+'h/'+h.slug+'.html',item:hostelLd(h,false)}))};
const exploreTitle='The Ultimate Hostel Guide: Find Hostels by Country, City and Map | Hostel Connect';
const exploreDesc=`Find your next bed, your next crew and your next story, wherever you travel. Browse ${sgCount} Singapore hostels on an interactive map with photos, ratings and traveller stories. More countries coming soon.`;
w('explore.html',page({title:exploreTitle,desc:exploreDesc,file:'explore.html',ld:[bc([['','Hostel Connect'],['explore.html','Hostel guide']]),{'@context':'https://schema.org','@type':'CollectionPage',name:'The Ultimate Hostel Guide',description:exploreDesc,url:BASE+'explore.html',isPartOf:{'@type':'WebSite',name:'Hostel Connect',url:BASE}},itemListLd],page:{name:'directory',app:true},cur:'explore.html',scripts:['directory.js']},`
<div class="wrap"><div class="dir-hero">${crumbs('',[['index.html','Home'],[null,'Hostel guide']])}<h1>The Ultimate Hostel Guide</h1><p class="lead">Find your next bed, your next crew and your next story, wherever you travel.</p></div>
<div class="dir-bar"><div><label class="small" id="cp-label">Country</label><div id="country-picker" aria-labelledby="cp-label"></div></div>
<div id="search-row" style="flex:1;min-width:200px;max-width:420px"><label class="small" for="hq">Search</label><input id="hq" type="search" placeholder="Name, area or MRT station" autocomplete="off"></div><span class="muted small" id="count" aria-live="polite"></span></div>
<div class="filters fl" id="city-chips" role="group" aria-label="Filter by city" hidden></div>
<div class="filters fl" id="area-chips" role="group" aria-label="Filter by area" hidden></div>
<div class="dir-grid" id="dir">
<div id="map-wrap"><div id="map" role="region" aria-label="Map of hostels"><div class="map-msg">🗺️ The map loads as you scroll. <button class="btn sm ghost" id="load-map" type="button">Show map now</button></div></div><p class="small muted" style="margin:6px 2px 0">Map by <a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a> © <a href="https://www.openmaptiles.org/" target="_blank" rel="noopener">OpenMapTiles</a>, data from <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>. Pins are placed from public street addresses.</p></div>
<div><div id="dir-head"></div><div id="hostel-list" aria-live="polite"><noscript><p>Turn on JavaScript to filter the guide and see the map. The full list is below.</p></noscript></div></div></div>
<section class="seo-index" aria-labelledby="idx-h"><h2 id="idx-h" style="font-size:1.4rem">All ${sgCount} Singapore hostels</h2><p class="muted small">Hostels, backpacker hostels and capsule hostels across Chinatown, Clarke Quay, Little India, Jalan Besar, Lavender, Kampong Glam, Bugis, Kallang and more.</p>
${HC.areas.filter(a=>HC.hostels.some(h=>h.area===a)).map(a=>`<h3 style="font-size:1.05rem;margin:14px 0 4px">${esc(a)}</h3><ul>${HC.hostels.filter(h=>h.area===a).map(h=>`<li><a href="h/${h.slug}.html">${esc(h.name)}</a>${h.address?`, ${esc(h.address.replace(/, Singapore \d+$/,''))}`:''}</li>`).join('')}</ul>`).join('')}</section>
<p class="dir-foot">Listings are compiled from public information. Hostels aren't affiliated with Hostel Connect unless marked. Hostel owner? <a href="mailto:${EMAIL}?subject=Update%20or%20remove%20my%20hostel%20listing">Contact us</a> to update or remove your listing.</p></div>`));

/* ---------- hostel pages ---------- */
fs.rmSync(path.join(root,'h'),{recursive:true,force:true});
const osm=h=>`https://www.openstreetmap.org/?mlat=${h.lat}&mlon=${h.lng}#map=18/${h.lat}/${h.lng}`;
const gmaps=h=>`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(h.name+' '+(h.address||''))}`;
HC.hostels.forEach(h=>{
  const file='h/'+h.slug+'.html';
  const cityC=HC.countryName(h.country);
  const dsc=(h.desc?h.desc+' ':'')+`${h.name} in ${h.area}, ${h.city}. Address, nearest MRT, rating, map and traveller stories.`;
  const photo=h.photo?`<div class="hl-photo"><img src="../${h.photo}" alt="${esc(h.photoAlt)}" width="1200" height="800" decoding="async"><div class="credit small muted">Photo: <a href="${esc(h.photoPage||h.photoSource)}" target="_blank" rel="noopener nofollow">${esc(h.photoCredit)}</a></div></div>`:`<div class="hl-photo"><div class="ph-init" style="background:hsl(${Array.from(h.slug).reduce((a,c)=>(a*31+c.charCodeAt(0))%360,7)} 70% 82%)" role="img" aria-label="${esc(h.name)} (no photo yet)"><span>${esc(h.name.replace(/[^A-Za-z0-9 ]/g,'').split(/\s+/).filter(Boolean).slice(0,2).map(x=>x[0]).join('').toUpperCase())}</span></div><div class="credit small muted">No photo yet. Stayed here? Share yours in a traveller story.</div></div>`;
  const facts=[`<li><b>Area</b><span>${[...new Set([h.area,h.city,cityC])].map(esc).join(', ')}</span></li>`];
  if(h.address)facts.push(`<li><b>Address</b><span>${esc(h.address)}</span></li>`);
  if(h.mrt)facts.push(`<li><b>Nearest MRT</b><span>${esc(h.mrt)}</span></li>`);
  if(h.rating)facts.push(`<li><b>Rating</b><span><span class="stars" aria-hidden="true">★</span> <b style="min-width:0">${h.rating.value}</b>/${h.rating.scale} (${h.rating.count} reviews) · <span class="muted small">${esc(h.rating.source)}</span></span></li>`);
  const links=[];
  if(h.website)links.push(`<a class="btn sm" href="${esc(h.website)}" target="_blank" rel="noopener nofollow">View photos / book at the hostel's site</a>`);
  if(h.tripUrl)links.push(`<a class="btn sm ghost" href="${esc(h.tripUrl)}" target="_blank" rel="noopener nofollow">Trip.com</a>`);
  if(h.lat!==undefined){links.push(`<a class="btn sm ghost" href="${osm(h)}" target="_blank" rel="noopener">Open map</a>`);}
  links.push(`<a class="btn sm ghost" href="${gmaps(h)}" target="_blank" rel="noopener nofollow">Directions</a>`);
  w(file,page({rp:'../',title:`${h.name}, ${h.area}, ${h.city}: address, map and traveller stories | Hostel Connect`,desc:dsc.length>158?dsc.slice(0,155).replace(/\s+\S*$/,'')+'…':dsc,file,index:true,ld:[bc([['','Hostel Connect'],['explore.html','Hostel guide'],[file,h.name]]),{'@context':'https://schema.org',...hostelLd(h,true)}],page:{name:'hostel',app:true,slug:h.slug},cur:'explore.html'},`
<div class="wrap"><div class="phead">${crumbs('../',[['index.html','Home'],['explore.html','Hostel guide'],[null,h.name]])}
<span class="chip">${esc(h.area)} · ${esc(h.city)}</span>
<h1 style="margin-top:10px">${esc(h.name)}</h1>
<div class="hl-hero">${photo}<div>${h.desc?`<p style="font-size:1.1rem">${esc(h.desc)}</p>`:''}<ul class="facts">${facts.join('')}</ul>
<p class="small" id="story-stats" style="margin:12px 0 0"></p>
<div class="row" style="gap:8px;margin-top:12px">${links.join('')}</div>
<div class="row" style="margin-top:14px"><a class="btn sun" href="#stories" onclick="document.querySelector('[data-t=stories]').click()">Share your experience</a><button class="btn ghost" id="checkin" type="button">Check in here</button><button class="btn ghost" id="new-idea-top" type="button" onclick="document.querySelector('[data-t=ideas]').click();document.getElementById('new-idea').click()">＋ Suggest an idea</button></div>
<p class="small muted" style="margin:10px 0 0">Listing compiled from public information; not affiliated with the hostel unless marked. Hostel owner? <a href="mailto:${EMAIL}?subject=${encodeURIComponent('Update or remove listing: '+h.name)}">Contact us</a>.</p></div></div></div>
<div class="tabs" role="tablist" aria-label="Hostel sections">
<button class="tab" role="tab" data-t="stories" aria-selected="true">⭐ Traveller stories</button><button class="tab" role="tab" data-t="people" aria-selected="false">👋 Who's here</button><button class="tab" role="tab" data-t="photos" aria-selected="false">📸 Photo wall</button><button class="tab" role="tab" data-t="ideas" aria-selected="false">💡 Ideas &amp; meetups</button><button class="tab" role="tab" data-t="chat" aria-selected="false">💬 Group chat</button></div>
<div class="panel" id="tab-stories"><p class="muted">Real experiences from travellers who stayed at ${esc(h.name)}. Stories appear after a quick check.</p><div id="hc-stories" class="stack"></div><div id="hc-story-form"></div></div>
<div class="panel" id="tab-people" hidden><div class="notice" style="margin-bottom:14px">Sample section: <b id="here-count">0</b> fictional travellers shown to illustrate how Hostel Connect works. 🔒 Real members show a first name only and rooms are always hidden.</div><div class="grid g2" id="people-list"></div></div>
<div class="panel" id="tab-photos" hidden><div class="row" style="margin-bottom:14px"><label class="btn" for="upload" style="margin:0">📷 Add a photo</label><input id="upload" type="file" accept="image/*" style="position:absolute;left:-9999px"><span class="muted small">Sample: the preview stays in your browser. To share real photos, post a traveller story.</span></div><div class="wall" id="wall"></div></div>
<div class="panel" id="tab-ideas" hidden><div class="row" style="margin-bottom:14px"><button class="btn" id="new-idea" type="button">＋ Suggest an idea</button><span class="muted small">Sign in to post. Meet in public or in the common area.</span></div><div class="grid g2" id="ideas-list"></div></div>
<div class="panel" id="tab-chat" hidden><div class="chat"><div class="log" id="log" aria-live="polite" aria-label="Group chat messages"></div><div class="typing" id="typing" aria-live="polite"></div><form id="chat-form"><input id="chat-in" placeholder="Message everyone at ${esc(h.name)}…" maxlength="400" autocomplete="off" aria-label="Message"><button class="btn" type="submit">Send</button></form></div>
<p class="small muted" style="margin-top:10px">Sample chat with fictional travellers. Be kind. Hover or tap ⚑ to report or block. <button class="btn sm ghost" id="clear-chat" type="button">Reset sample chat</button></p></div></div>`));
});

/* ---------- meetups ---------- */
w('meetups.html',page({title:'Ideas & meetups in Singapore | Hostel Connect',desc:'See what travellers in Singapore hostels are planning: food crawls, sunrise walks, quiz nights. Suggest your own on Hostel Connect.',file:'meetups.html',index:false,page:{name:'meetups',app:true},cur:'meetups.html'},`
<div class="wrap"><div class="phead">${crumbs('',[['index.html','Home'],[null,'Ideas & meetups']])}<h1>Ideas &amp; meetups 🎉</h1><p class="muted">What people in Singapore hostels are up to. Ideas from members appear after a quick check; items marked Sample are fictional examples.</p>
<div class="row"><button class="btn" id="new-idea">＋ Suggest an idea</button><div style="min-width:220px"><label class="small" for="scope" style="margin:0">Show</label><select id="scope"></select></div></div>
<div class="filters" id="type-chips" role="group" aria-label="Filter by type"></div></div><div class="grid g2" id="feed" style="padding-bottom:30px"></div></div>`));

/* ---------- messages ---------- */
w('messages.html',page({title:'Messages | Hostel Connect',desc:'Sample direct messages between travellers on Hostel Connect.',file:'messages.html',index:false,page:{name:'messages',app:true},cur:'messages.html'},`
<div class="wrap"><div class="phead">${crumbs('',[['index.html','Home'],[null,'Messages']])}<h1>Messages 💬</h1><p class="muted">Sample conversations with fictional travellers. Report or block from the ⋯ menu.</p></div>
<div class="dm" style="padding-bottom:30px"><div class="dmlist" id="dmlist" aria-label="Conversations"></div><div class="dmpane" id="thread"><div class="empty card">Pick a conversation to start chatting.</div></div></div></div>`));

/* ---------- profile ---------- */
w('profile.html',page({title:'Traveller profile | Hostel Connect',desc:'A Hostel Connect traveller profile (sample): first name only, interests, places and privacy controls.',file:'profile.html',index:false,page:{name:'profile',app:true},cur:'profile.html'},`
<div class="wrap"><div class="phead">${crumbs('',[['index.html','Home'],[null,'Profile']])}</div><div id="profile" style="padding-bottom:30px"></div></div>`));

/* ---------- join ---------- */
w('join.html',page({title:'Check in to your hostel | Hostel Connect',desc:'Sign up and check in to your hostel on Hostel Connect. 18+, first name only, room never shown. Prototype flow.',file:'join.html',ld:[bc([['','Hostel Connect'],['join.html','Check in']])],page:{name:'join',app:false},cur:''},`
<div class="wrap" style="padding:30px 0 20px"><div class="flow"><div class="sample-tag" style="display:inline-block;margin-bottom:10px">Sample sign-up · nothing leaves your browser</div><div id="flow" class="card"></div></div></div>`));

/* ---------- guidelines ---------- */
w('guidelines.html',page({title:'Community guidelines, privacy & safety | Hostel Connect',desc:'Hostel Connect is 18+, first name only and never shows your room. Read our community guidelines, privacy approach and how to report or block.',file:'guidelines.html',ld:[bc([['','Hostel Connect'],['guidelines.html','Community guidelines']])],page:{name:'guidelines',app:false},cur:'guidelines.html'},`
<div class="wrap"><div class="phead">${crumbs('',[['index.html','Home'],[null,'Guidelines']])}<h1>Community guidelines</h1><p class="muted">Short, human and fair. Hostel Connect is 18+ and meant for friendly people.</p></div>
<div class="prose" style="padding-bottom:30px">
<div class="notice">This is a prototype. These guidelines describe how the live version is designed to work.</div>
<h2>The basics</h2><ul><li><b>18+ only.</b> You must be 18 or over to join.</li><li><b>Be kind.</b> No harassment, bullying, hate or discrimination.</li><li><b>Be real.</b> No fake profiles, impersonation or spam.</li><li><b>Keep it legal.</b> No illegal activity, drugs or dangerous content.</li><li><b>Respect consent.</b> No unwanted contact. A "no" or silence means stop. Do not share someone's photo without their ok.</li></ul>
<h2 id="privacy">Privacy by design</h2><ul><li><b>First name only.</b> We do not collect or show last names.</li><li><b>Room hidden.</b> Your room and bed are never shown to anyone.</li><li><b>You control visibility.</b> Hide yourself or leave a hostel at any time.</li><li><b>Age range only.</b> We show an age range, never your birth date.</li><li><b>No location tracking.</b> Check-in is something you choose.</li></ul>
<h2>Meeting up safely</h2><ul><li>Meet in public places or hostel common areas first.</li><li>Tell a friend or the front desk where you are going.</li><li>Trust your instincts and leave if something feels off.</li><li>Never share your room number, passport details or payment info in chat.</li></ul>
<h2 id="report">Report &amp; block</h2><p>Every profile, photo, idea and message has a ⋯ or ⚑ button. Choose <b>Report</b> to flag something for review or <b>Block</b> to stop seeing someone and stop them contacting you. In the live version, a trained person reviews each report, and the person you report is never told who reported them.</p>
<h2>What happens when rules are broken</h2><p>Depending on how serious it is, we may remove content, warn, suspend or permanently remove an account. Serious threats go to the authorities.</p>
<h2>Contact</h2><p>Questions or concerns? <a href="mailto:${EMAIL}">${EMAIL}</a></p></div></div>`));

/* ---------- stories feed ---------- */
w('stories.html',page({title:'Traveller stories: real hostel experiences | Hostel Connect',desc:'Read real stories and ratings from travellers about hostels in Singapore and share your own, with up to 3 photos. Part of the Hostel Connect hostel guide.',file:'stories.html',ld:[bc([['','Hostel Connect'],['stories.html','Traveller stories']]),{'@context':'https://schema.org','@type':'CollectionPage',name:'Traveller stories',url:BASE+'stories.html',description:'Stories and ratings from travellers about the hostels they stayed in.'}],page:{name:'stories',app:true},cur:'stories.html'},`
<div class="wrap"><div class="phead">${crumbs('',[['index.html','Home'],[null,'Traveller stories']])}<h1>Traveller stories ✍️</h1><p class="muted" style="max-width:40em">Real experiences from people who stayed in hostels. Rate a hostel, tell your story and add up to 3 photos. Stories appear after a quick check.</p>
<div class="row"><button class="btn sun" id="share" type="button">Share your story</button><div style="min-width:240px"><label class="small" for="sfilter" style="margin:0">Hostel</label><select id="sfilter"></select></div></div></div>
<div id="feed" class="stack" style="padding-bottom:24px"></div><div id="story-form" style="padding-bottom:40px"></div></div>`));

/* ---------- member / account / admin ---------- */
w('member.html',page({title:'Member profile | Hostel Connect',desc:'A Hostel Connect member profile with approved traveller stories.',file:'member.html',index:false,page:{name:'member',app:true},cur:'stories.html'},`
<div class="wrap" style="padding:20px 0 40px"><div id="member"><p class="muted">Loading…</p></div></div>`));
w('account.html',page({title:'Your account | Hostel Connect',desc:'Manage your Hostel Connect profile and posts.',file:'account.html',index:false,page:{name:'account',app:true},cur:'account.html'},`
<div class="wrap" style="padding:20px 0 40px;max-width:760px"><h1 style="font-size:2.2rem">Your account</h1><div id="account"><p class="muted">Loading…</p></div></div>`));
w('admin.html',page({title:'Admin | Hostel Connect',desc:'Hostel Connect moderation.',file:'admin.html',index:false,page:{name:'admin',app:false},cur:''},`
<div class="wrap" style="padding:24px 0 50px"><h1 style="font-size:2rem">Moderation</h1><div id="admin"><p class="muted">Loading…</p></div></div>`));

/* ---------- privacy + terms ---------- */
const legalDate='8 December 2026';
w('privacy.html',page({title:'Privacy Policy | Hostel Connect',desc:'How Hostel Connect handles your username, profile, stories and photos. No email address is collected and there are no ads or tracking cookies.',file:'privacy.html',ld:[bc([['','Hostel Connect'],['privacy.html','Privacy Policy']])],cur:''},`
<div class="wrap prose" style="max-width:760px;padding:30px 0 50px"><h1>Privacy Policy</h1><p class="muted">Last updated ${legalDate}</p>
<p>Hostel Connect is a social site for hostel travellers. This page explains in plain words what we collect, why, and how to have it removed.</p>
<h2>What we collect</h2><ul><li><b>Account:</b> the username and password you choose. We do not ask for or store an email address. Your password is stored only as a secure hash by our sign-in provider and nobody, including us, can read it.</li>
<li><b>Profile (optional):</b> display name, home country, short bio and profile photo.</li>
<li><b>Your posts:</b> traveller stories, star ratings, ideas for meetups, and any photos you upload.</li>
<li><b>Technical data:</b> to stop spam we check how often an internet address signs up or posts. For sign-ups we keep only a one-way hash of the address, not the address itself. Our hosts may keep standard server logs.</li></ul>
<h2>What is public</h2><p>Approved stories and ideas show your display name, username, home country and any photos you attached. Your profile page shows your display name, username, country, bio, photo and join date. Uploaded photos are stored in a public bucket, so anyone with the photo link can open it. We never show an email address because we never collect one. Please do not put personal details such as your room number, phone number or passport details in a story or photo.</p>
<h2>Who handles the data</h2><ul><li><b>Supabase</b> (Singapore region) stores accounts, posts and photos.</li><li><b>GitHub Pages</b> hosts the website.</li><li><b>OpenStreetMap</b> serves the map tiles. When the map loads, your browser contacts their servers, which see your internet address as with any website.</li></ul>
<p>We do not run ads, we do not sell data and we do not use advertising or analytics cookies. Your sign-in session is kept in your browser's local storage so you stay signed in.</p>
<h2>Moderation and removal</h2><p>New stories and ideas are reviewed before they appear. You can delete your own posts from your account page at any time. To have a post, photo or your whole account removed, or to correct something, email <a href="mailto:${EMAIL}">${EMAIL}</a> and we will act on it promptly. We cannot recover a lost password by email because we hold no email for you; contact us with your username and we will help you regain access.</p>
<h2>Hostel listings</h2><p>Hostel names, addresses, ratings and photos are compiled from public sources, and each photo links back to its source. Hostel owner? Email us to update or remove a listing or photo.</p>
<h2>Age</h2><p>Hostel Connect is for people aged 18 and over.</p>
<h2>Contact</h2><p><a href="mailto:${EMAIL}">${EMAIL}</a></p></div>`));
w('terms.html',page({title:'Terms of Use | Hostel Connect',desc:'The rules for using Hostel Connect: accounts, what you post, photo uploads, moderation and how to ask for content to be removed.',file:'terms.html',ld:[bc([['','Hostel Connect'],['terms.html','Terms of Use']])],cur:''},`
<div class="wrap prose" style="max-width:760px;padding:30px 0 50px"><h1>Terms of Use</h1><p class="muted">Last updated ${legalDate}</p>
<h2>Using Hostel Connect</h2><p>You must be 18 or over. Hostel Connect is a place to read and share hostel experiences and to meet other travellers. It is not a booking platform and we take no payments. By creating an account you agree to these Terms and the <a href="privacy.html">Privacy Policy</a>.</p>
<h2>Your account</h2><p>Choose a username and password and keep your password safe. You are responsible for what happens under your account. Because we hold no email for you, we cannot reset your password automatically: contact us and we will help.</p>
<h2>What you post</h2><p>You own your stories and photos. By posting, you give Hostel Connect a free licence to display them on the site and in links to it. Only post things you wrote or photographed yourself. Do not post anything unlawful, hateful, harassing, sexual, misleading or spammy, anything that exposes other people's private details, or photos of people who have not agreed to appear. Reviews should be honest and based on your own stay.</p>
<h2>Moderation and removal</h2><p>New posts are checked before they appear. We may refuse, edit or remove content, and suspend accounts, that break these rules. You can delete your own posts any time. If you think something should be removed, including content about you or your hostel, email <a href="mailto:${EMAIL}">${EMAIL}</a> and we will remove it on request.</p>
<h2>Hostel listings</h2><p>Listings are compiled from public information. Hostels are not affiliated with Hostel Connect unless marked, and details such as prices, availability and ratings can change, so check with the hostel before you book. Hostel owner? Contact us to update or remove your listing or its photo.</p>
<h2>Staying safe</h2><p>Meet people in public places or common areas and read our <a href="guidelines.html">community guidelines</a>. We are not responsible for what happens when members meet.</p>
<h2>Liability</h2><p>The site is provided as is, without promises that it will always be available or error free. To the extent the law allows, we are not liable for losses from using it.</p>
<h2>Changes</h2><p>We may update these Terms. Continuing to use the site after a change means you accept it.</p>
<h2>Contact</h2><p><a href="mailto:${EMAIL}">${EMAIL}</a></p></div>`));

/* ---------- 404 ---------- */
w('404.html',page({title:'Page not found | Hostel Connect',desc:'Page not found.',file:'404.html',index:false,rp:'/',cur:''},`<div class="wrap center" style="padding:80px 0"><div style="font-size:4rem">🧳</div><h1>Lost your bunk?</h1><p class="muted">That page doesn't exist.</p><a class="btn sun" href="/">Back to home</a></div>`));

/* ---------- seo files ---------- */
const urls=['','explore.html','stories.html','guidelines.html','privacy.html','terms.html'].concat(HC.hostels.map(h=>'h/'+h.slug+'.html'));
const today=new Date().toISOString().slice(0,10);
w('sitemap.xml',`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u=>`<url><loc>${BASE}${u}</loc><lastmod>${today}</lastmod><changefreq>weekly</changefreq><priority>${u===''?'1.0':'0.7'}</priority></url>`).join('\n')}\n</urlset>\n`);
w('robots.txt',`User-agent: *\nAllow: /\n\nSitemap: ${BASE}sitemap.xml\n`);
w('llms.txt',`# Hostel Connect

> Hostel Connect is a social network for travellers staying in hostels. People chat with others at their hostel, share photos, and suggest meetups and activities. It is NOT a booking platform and does not take payments. Launching in Singapore first, with a global vision. The hostel directory and traveller stories are real; people, chats and ideas marked Sample are fictional examples.

## Key facts
- Status: prototype in active development, launching in Singapore first
- Audience: travellers aged 18+ staying in hostels
- Features: hostel and city group chat, direct messages, photo wall, ideas and meetups board, traveller profiles
- Safety: 18+, first name only, room hidden, report and block everywhere
- Not a booking site: book your bed anywhere, then use Hostel Connect to meet people
- Contact: ${EMAIL}
- Hostel directory: ${HC.hostels.length} Singapore hostels with address, nearest MRT, ratings, photos and an interactive map; listings are compiled from public information and hostels are not affiliated unless marked. The country picker covers every country; more countries are coming soon.
- Traveller stories: members rate hostels and share stories and up to 3 photos; posts appear after moderation.

## Pages
- [Home](${BASE}): what Hostel Connect is, how it works, FAQ
- [The Ultimate Hostel Guide](${BASE}explore.html): hostels by country, city and area with a map
- [Traveller stories](${BASE}stories.html): real hostel experiences
- [Privacy Policy](${BASE}privacy.html)
- [Terms of Use](${BASE}terms.html)
- [Check in (sample sign-up)](${BASE}join.html)
- [Community guidelines, privacy and safety](${BASE}guidelines.html)

## FAQ
${HC.faq.map(([q,a])=>`### ${q}\n${a}`).join('\n\n')}
`);
console.log('built', 15+HC.hostels.length, 'pages');
