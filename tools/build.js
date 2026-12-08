// Static page generator for Hostel Connect prototype. Run: node tools/build.js
const fs=require('fs'),path=require('path');
const HC=require('../assets/js/data.js');
const BASE=HC.base, EMAIL=HC.email, V='1';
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
<div class="demo-bar"><b>Demo</b>Prototype. All people, posts, photos and messages are fictional.</div>
`;}

const nav=(rp,cur)=>{const l=[['explore.html','Explore'],['meetups.html','Ideas & meetups'],['messages.html','Messages'],['guidelines.html','Safety']];
return `<header class="hdr"><div class="wrap"><a class="logo" href="${rp}index.html" aria-label="Hostel Connect home"><img src="${rp}assets/img/logo.svg" alt="Hostel Connect" width="170" height="34"></a>
<nav class="nav" aria-label="Main">${l.map(([h,t])=>`<a href="${rp}${h}"${cur===h?' aria-current="page"':''}>${t}</a>`).join('')}</nav>
<a class="btn sm sun" href="${rp}join.html">Check in</a></div></header>`};

const tabbar=(rp,cur)=>`<nav class="tabbar" aria-label="App">
<a href="${rp}explore.html"${cur==='explore.html'?' aria-current="page"':''}><span aria-hidden="true">🧭</span>Explore</a>
<a href="${rp}meetups.html"${cur==='meetups.html'?' aria-current="page"':''}><span aria-hidden="true">🎉</span>Ideas</a>
<a href="${rp}messages.html"${cur==='messages.html'?' aria-current="page"':''}><span aria-hidden="true">💬</span>Messages<i class="dot" aria-label="unread"></i></a>
<a href="${rp}profile.html"${cur==='profile.html'?' aria-current="page"':''}><span aria-hidden="true">🙂</span>Me</a></nav>`;

const foot=(rp)=>`<footer class="ftr"><div class="wrap"><div class="cols">
<div><img src="${rp}assets/img/logo.svg" alt="Hostel Connect" width="170" height="34"><p>Meet the people in your hostel. Chat, share photos and make plans. Not a booking site.</p></div>
<div><h4>Explore</h4><ul><li><a href="${rp}explore.html">Singapore hostels</a></li><li><a href="${rp}meetups.html">Ideas &amp; meetups</a></li><li><a href="${rp}messages.html">Messages</a></li><li><a href="${rp}join.html">Check in</a></li></ul></div>
<div><h4>Trust</h4><ul><li><a href="${rp}guidelines.html">Community guidelines</a></li><li><a href="${rp}guidelines.html#privacy">Privacy &amp; safety</a></li><li><a href="${rp}guidelines.html#report">Report &amp; block</a></li></ul></div>
<div><h4>Contact</h4><ul><li><a href="mailto:${EMAIL}">${EMAIL}</a></li><li>18+ only</li></ul></div></div>
<div class="legal">Hostel Connect is a prototype. People, posts, photos and messages are fictional demo content, and illustrations are original artwork. Hostels are listed by name and area only, from public information; they are not partners and have not endorsed Hostel Connect. Hostel Connect is not a booking platform.</div></div></footer>
<script src="${rp}assets/js/data.js?v=${V}"></script><script src="${rp}assets/js/app.js?v=${V}"></script></body></html>`;

const crumbs=(rp,items)=>`<div class="crumbs">${items.map(([h,t],i)=>h?`<a href="${rp}${h}">${t}</a>`:`<span>${t}</span>`).join(' › ')}</div>`;
const bc=(items)=>({'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:items.map(([f,n],i)=>({'@type':'ListItem',position:i+1,name:n,item:BASE+f}))});
const page=(o,body)=>{ const rp=o.rp||''; return head(o)+nav(rp,o.cur||'')+`<main id="main">${body}</main>`+(o.page&&o.page.app?tabbar(rp,o.cur):'')+foot(rp); };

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
<p class="small muted" style="margin-top:14px">Launching in Singapore first · Global next · 18+ · This is a clickable demo</p></div>
<div class="collage" aria-hidden="true"><div class="ph a"><img src="assets/scenes/hawker.svg" alt=""></div><div class="ph b"><img src="assets/scenes/rooftop.svg" alt=""></div><div class="ph c"><img src="assets/scenes/shophouses.svg" alt=""></div>
<div class="bubble">Hawker crawl tonight, 7:30? 🍜<small>Mia · Lobby · Demo</small></div></div></div></section>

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
<p class="muted" style="max-width:40em">Singapore is compact, well connected and full of travellers. Here are some of the hostels shown in the demo, by name and area only. They are not partners and the people inside are fictional.</p>
<div class="sg-grid" id="sg-cards" style="margin:24px 0">${HC.hostels.slice(0,8).map(h=>`<a class="card hcard" href="h/${h.slug}.html" style="padding:16px"><span class="chip">${esc(h.area)}</span><h3 style="margin:8px 0 0">${esc(h.name)}</h3></a>`).join('')}</div>
<a class="btn sun" href="explore.html">See all Singapore hostels</a>
<h3 style="margin-top:36px;color:#fff">Next up</h3><div class="row">${HC.cities.slice(1).map(c=>`<span class="chip">${c.flag} ${esc(c.name)}</span>`).join('')}</div></div></section>

<section><div class="wrap grid g2" style="align-items:center;gap:30px"><div><span class="eyebrow">Safety</span><h2>Built to feel safe for solo travellers</h2><p class="muted">Meeting new people should feel easy. Hostel Connect is 18+, shows first names only and never shows your room. Report or block anyone in two taps, and read the full guidelines any time.</p><a class="btn ghost" href="guidelines.html">Community guidelines</a></div>
<div class="card tilt"><ul style="margin:0;padding-left:20px"><li>18+ only</li><li>First name only. No last names.</li><li>Room and bed never shown</li><li>Hide yourself any time</li><li>Report &amp; block everywhere</li><li>Meet in public places</li></ul></div></div></section>

<section id="join" class="band"><div class="wrap" style="max-width:640px"><span class="eyebrow" style="color:var(--sun)">Join</span><h2>Get early access</h2><p class="muted">Tell us where you're heading. Singapore comes first.</p>
<form id="wl" class="card"><div class="field"><label for="wl-email">Email</label><input id="wl-email" type="email" required autocomplete="email" placeholder="you@example.com"></div><div class="field"><label for="wl-city">Where are you heading?</label><select id="wl-city">${HC.cities.map(c=>`<option>${c.name}</option>`).join('')}<option>Somewhere else</option></select></div><label class="check"><input type="checkbox" required>I'm 18 or over.</label><button class="btn" type="submit">Join the waitlist</button><p class="hint">Prototype: nothing is sent or stored outside your browser. Prefer email? <a href="mailto:${EMAIL}?subject=Hostel%20Connect%20waitlist">${EMAIL}</a></p></form></div></section>

<section><div class="wrap" style="max-width:820px"><span class="eyebrow">FAQ</span><h2>Questions, answered</h2>${HC.faq.map(([q,a])=>`<details class="faq"><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</div></section>`;

w('index.html',page({title:'Hostel Connect: meet the people in your hostel (Singapore first)',desc:'Hostel Connect is a social network for hostel travellers. Chat with the people in your hostel, share photos and suggest meetups. Not a booking site. Launching in Singapore.',file:'',ld:[orgLd,siteLd,faqLd],page:{name:'landing',app:false},cur:''},landing));

/* ---------- explore ---------- */
w('explore.html',page({title:'Singapore hostels: see who is staying | Hostel Connect',desc:'Browse Singapore hostels by area on Hostel Connect, the social network for hostel travellers. Names and areas only, no bookings.',file:'explore.html',ld:[bc([['','Hostel Connect'],['explore.html','Explore']])],page:{name:'explore',app:true},cur:'explore.html'},`
<div class="wrap"><div class="phead">${crumbs('',[['index.html','Home'],[null,'Explore']])}<h1>Explore Singapore 🇸🇬</h1><p class="muted" id="blurb" style="max-width:40em"></p>
<div class="notice">Demo: hostels are listed by name and area only, from public information. No ratings, no prices and no booking. They are not partners.</div>
<h2 style="font-size:1.4rem;margin-top:28px">Cities</h2>
<div class="row" style="margin-bottom:6px">${HC.cities.map(c=>c.slug==='singapore'?`<span class="chip sun">${c.flag} ${c.name} · ${c.status}</span>`:`<span class="chip" title="Coming soon">${c.flag} ${c.name} · soon</span>`).join('')}</div>
<div class="filters" role="group" aria-label="Filter by area" id="area-chips"></div>
<div class="row" style="margin-bottom:16px"><div style="flex:1;min-width:200px"><label class="small" for="hq">Search hostels</label><input id="hq" type="search" placeholder="Search by name or area"></div><span class="muted small" id="count" aria-live="polite"></span></div>
<div class="sg-grid" id="hostel-list" style="padding-bottom:30px"></div></div></div>`));

/* ---------- hostel pages ---------- */
HC.hostels.forEach(h=>{
  const file='h/'+h.slug+'.html';
  w(file,page({rp:'../',title:`${h.name} (${h.area}, Singapore): demo community | Hostel Connect`,desc:`Prototype page for ${h.name} in ${h.area}, Singapore, showing how Hostel Connect works: who's here, photo wall, ideas and group chat. All people are fictional demo content.`,file,index:false,ld:[bc([['','Hostel Connect'],['explore.html','Explore'],[file,h.name]])],page:{name:'hostel',app:true,slug:h.slug},cur:'explore.html'},`
<div class="wrap"><div class="phead">${crumbs('../',[['index.html','Home'],['explore.html','Explore'],[null,h.name]])}
<span class="chip">${esc(h.area)} · Singapore</span> <span class="demo-tag">Demo community</span>
<h1 style="margin-top:10px">${esc(h.name)}</h1>
<p class="muted"><b id="here-count">0</b> travellers visible tonight (demo) · Hostel shown from public information, not a partner.</p>
<div class="row"><button class="btn sun" id="checkin">Check in here</button><button class="btn ghost" id="new-idea-top" onclick="document.querySelector('[data-t=ideas]').click();document.getElementById('new-idea').click()">＋ Suggest an idea</button></div></div>
<div class="tabs" role="tablist" aria-label="Hostel sections">
<button class="tab" role="tab" data-t="people" aria-selected="true">👋 Who's here</button><button class="tab" role="tab" data-t="photos" aria-selected="false">📸 Photo wall</button><button class="tab" role="tab" data-t="ideas" aria-selected="false">💡 Ideas &amp; meetups</button><button class="tab" role="tab" data-t="chat" aria-selected="false">💬 Group chat</button></div>
<div class="panel" id="tab-people"><div class="notice" style="margin-bottom:14px">🔒 Everyone shows a first name only. Rooms are always hidden. Fictional demo travellers.</div><div class="grid g2" id="people-list"></div></div>
<div class="panel" id="tab-photos" hidden><div class="row" style="margin-bottom:14px"><label class="btn" for="upload" style="margin:0">📷 Add a photo</label><input id="upload" type="file" accept="image/*" style="position:absolute;left:-9999px"><span class="muted small">Preview stays in your browser (demo). Illustrations by Hostel Connect.</span></div><div class="wall" id="wall"></div></div>
<div class="panel" id="tab-ideas" hidden><div class="row" style="margin-bottom:14px"><button class="btn" id="new-idea">＋ Suggest an idea</button><span class="muted small">Meet in public or in the common area.</span></div><div class="grid g2" id="ideas-list"></div></div>
<div class="panel" id="tab-chat" hidden><div class="chat"><div class="log" id="log" aria-live="polite" aria-label="Group chat messages"></div><div class="typing" id="typing" aria-live="polite"></div><form id="chat-form"><input id="chat-in" placeholder="Message everyone at ${esc(h.name)}…" maxlength="400" autocomplete="off" aria-label="Message"><button class="btn" type="submit">Send</button></form></div>
<p class="small muted" style="margin-top:10px">Be kind. Hover or tap ⚑ to report or block. <button class="btn sm ghost" id="clear-chat" type="button">Reset demo chat</button></p></div></div>`));
});

/* ---------- meetups ---------- */
w('meetups.html',page({title:'Ideas & meetups in Singapore | Hostel Connect',desc:'See what travellers in Singapore hostels are planning: food crawls, sunrise walks, quiz nights. Suggest your own on Hostel Connect.',file:'meetups.html',index:false,page:{name:'meetups',app:true},cur:'meetups.html'},`
<div class="wrap"><div class="phead">${crumbs('',[['index.html','Home'],[null,'Ideas & meetups']])}<h1>Ideas &amp; meetups 🎉</h1><p class="muted">What people in Singapore hostels are up to. All demo content.</p>
<div class="row"><button class="btn" id="new-idea">＋ Suggest an idea</button><div style="min-width:220px"><label class="small" for="scope" style="margin:0">Show</label><select id="scope"></select></div></div>
<div class="filters" id="type-chips" role="group" aria-label="Filter by type"></div></div><div class="grid g2" id="feed" style="padding-bottom:30px"></div></div>`));

/* ---------- messages ---------- */
w('messages.html',page({title:'Messages | Hostel Connect',desc:'Direct messages between travellers on Hostel Connect (demo).',file:'messages.html',index:false,page:{name:'messages',app:true},cur:'messages.html'},`
<div class="wrap"><div class="phead">${crumbs('',[['index.html','Home'],[null,'Messages']])}<h1>Messages 💬</h1><p class="muted">Demo conversations with fictional travellers. Report or block from the ⋯ menu.</p></div>
<div class="dm" style="padding-bottom:30px"><div class="dmlist" id="dmlist" aria-label="Conversations"></div><div class="dmpane" id="thread"><div class="empty card">Pick a conversation to start chatting.</div></div></div></div>`));

/* ---------- profile ---------- */
w('profile.html',page({title:'Traveller profile | Hostel Connect',desc:'A Hostel Connect traveller profile (demo): first name only, interests, places and privacy controls.',file:'profile.html',index:false,page:{name:'profile',app:true},cur:'profile.html'},`
<div class="wrap"><div class="phead">${crumbs('',[['index.html','Home'],[null,'Profile']])}</div><div id="profile" style="padding-bottom:30px"></div></div>`));

/* ---------- join ---------- */
w('join.html',page({title:'Check in to your hostel | Hostel Connect',desc:'Sign up and check in to your hostel on Hostel Connect. 18+, first name only, room never shown. Prototype flow.',file:'join.html',ld:[bc([['','Hostel Connect'],['join.html','Check in']])],page:{name:'join',app:false},cur:''},`
<div class="wrap" style="padding:30px 0 20px"><div class="flow"><div class="demo-tag" style="display:inline-block;margin-bottom:10px">Demo sign-up · nothing leaves your browser</div><div id="flow" class="card"></div></div></div>`));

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

/* ---------- 404 ---------- */
w('404.html',page({title:'Page not found | Hostel Connect',desc:'Page not found.',file:'404.html',index:false,rp:'/hostelconnect-site/',cur:''},`<div class="wrap center" style="padding:80px 0"><div style="font-size:4rem">🧳</div><h1>Lost your bunk?</h1><p class="muted">That page doesn't exist.</p><a class="btn sun" href="/hostelconnect-site/">Back to home</a></div>`));

/* ---------- seo files ---------- */
const urls=['','explore.html','join.html','guidelines.html'];
const today=new Date().toISOString().slice(0,10);
w('sitemap.xml',`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u=>`<url><loc>${BASE}${u}</loc><lastmod>${today}</lastmod><changefreq>weekly</changefreq><priority>${u===''?'1.0':'0.7'}</priority></url>`).join('\n')}\n</urlset>\n`);
w('robots.txt',`User-agent: *\nAllow: /\n\nSitemap: ${BASE}sitemap.xml\n`);
w('llms.txt',`# Hostel Connect

> Hostel Connect is a social network for travellers staying in hostels. People chat with others at their hostel, share photos, and suggest meetups and activities. It is NOT a booking platform and does not take payments. Launching in Singapore first, with a global vision. This site is a clickable prototype and all people, posts, photos and messages shown are fictional demo content.

## Key facts
- Status: prototype (demo), launching in Singapore first
- Audience: travellers aged 18+ staying in hostels
- Features: hostel and city group chat, direct messages, photo wall, ideas and meetups board, traveller profiles
- Safety: 18+, first name only, room hidden, report and block everywhere
- Not a booking site: book your bed anywhere, then use Hostel Connect to meet people
- Contact: ${EMAIL}
- Hostels in Singapore are listed by name and area only from public information; they are not partners.

## Pages
- [Home](${BASE}): what Hostel Connect is, how it works, FAQ
- [Explore Singapore hostels](${BASE}explore.html): hostels by area
- [Check in (demo sign-up)](${BASE}join.html)
- [Community guidelines, privacy and safety](${BASE}guidelines.html)

## FAQ
${HC.faq.map(([q,a])=>`### ${q}\n${a}`).join('\n\n')}
`);
console.log('built', 9+HC.hostels.length, 'pages');
