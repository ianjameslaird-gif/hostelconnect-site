#!/usr/bin/env node
/**
 * Hostel Connect Multilingual Static Site Generator (tools/build-i18n.js)
 * Generates /zh/, /ko/, /id/, /vi/, /th/ mirrors of all 69 public pages,
 * generates assets/js/i18n.js, injects hreflang + language switchers into
 * English pages (without touching English SEO titles/descriptions or robots.txt),
 * and regenerates sitemap.xml + llms.txt.
 */
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const SITE = path.resolve(__dirname, '..');
const DOMAIN = 'https://hostelconnect.org';
const GA_ID = 'G-PBX6S2HT82';
const VER = '11';
const TODAY = new Date().toISOString().slice(0, 10);

const LANGS = [
  { code: 'en', prefix: '',   lang: 'en',      hreflang: 'en',      ogLocale: 'en_US', label: 'English',          short: 'EN' },
  { code: 'zh', prefix: 'zh', lang: 'zh-Hans', hreflang: 'zh-Hans', ogLocale: 'zh_CN', label: '简体中文',          short: '中文' },
  { code: 'ko', prefix: 'ko', lang: 'ko',      hreflang: 'ko',      ogLocale: 'ko_KR', label: '한국어',            short: '한국어' },
  { code: 'id', prefix: 'id', lang: 'id',      hreflang: 'id',      ogLocale: 'id_ID', label: 'Bahasa Indonesia', short: 'ID' },
  { code: 'vi', prefix: 'vi', lang: 'vi',      hreflang: 'vi',      ogLocale: 'vi_VN', label: 'Tiếng Việt',       short: 'VI' },
  { code: 'th', prefix: 'th', lang: 'th',      hreflang: 'th',      ogLocale: 'th_TH', label: 'ไทย',              short: 'ไทย' },
];

// Load window.HC from assets/js/data.js
const sandbox = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(SITE, 'assets/js/data.js'), 'utf8'), sandbox);
const HC = sandbox.window.HC;
const { landingFiles } = require('./landings.js');
const LANDING_PAGES = landingFiles(HC);
if (!HC || !Array.isArray(HC.hostels) || !HC.hostels.length) {
  throw new Error('Failed to load HC.hostels from assets/js/data.js');
}

// Load all 5 translation JSON files
const I18N = {};
for (const L of LANGS) {
  if (L.code === 'en') continue;
  const p = path.join(__dirname, 'i18n', `${L.code}.json`);
  I18N[L.code] = JSON.parse(fs.readFileSync(p, 'utf8'));
}

// Helpers
const esc = s => String(s == null ? '' : s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const fmt = (tpl, vars = {}) => String(tpl || '').replace(/\{(\w+)\}/g, (_, k) => (vars[k] !== undefined ? String(vars[k]) : ''));
const jsonLd = obj => `<script type="application/ld+json">${JSON.stringify(obj).replace(/</g, '\\u003c')}</script>`;

function hrefFor(code, rel) {
  const L = LANGS.find(x => x.code === code);
  const clean = rel === 'index.html' ? '' : rel;
  if (!L.prefix) return '/' + clean;
  return '/' + L.prefix + '/' + clean;
}
function urlFor(code, rel) {
  return DOMAIN + hrefFor(code, rel);
}

function hreflangBlock(rel) {
  const lines = ['<!-- hc:hreflang -->'];
  for (const L of LANGS) {
    lines.push(`<link rel="alternate" hreflang="${L.hreflang}" href="${urlFor(L.code, rel)}">`);
  }
  lines.push(`<link rel="alternate" hreflang="x-default" href="${urlFor('en', rel)}">`);
  lines.push('<!-- /hc:hreflang -->');
  return lines.join('\n');
}

function langSwitcherHtml(curCode, rel) {
  const cur = LANGS.find(x => x.code === curCode);
  const items = LANGS.map(L =>
    `<a href="${hrefFor(L.code, rel)}" lang="${L.lang}" hreflang="${L.hreflang}"${L.code === curCode ? ' class="active" aria-current="true"' : ''}><span>${esc(L.label)}</span><span>${esc(L.short)}</span></a>`
  ).join('');
  return `<!-- hc:lang-sw --><details class="lang-sw"><summary aria-label="Language">🌐 ${esc(cur.short)}</summary><div class="lang-menu" role="menu">${items}</div></details><!-- /hc:lang-sw -->`;
}

function footerLangBarHtml(curCode, rel) {
  const items = LANGS.map(L =>
    `<a href="${hrefFor(L.code, rel)}" lang="${L.lang}" hreflang="${L.hreflang}"${L.code === curCode ? ' class="active" aria-current="true"' : ''}>${esc(L.label)}</a>`
  ).join('');
  return `<!-- hc:foot-langs --><div class="foot-langs" aria-label="Languages">🌐 ${items}</div><!-- /hc:foot-langs -->`;
}

const GA_TAG = `<script async src="https://www.googletagmanager.com/gtag/js?id=${GA_ID}"></script>
<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${GA_ID}');</script>`;
const DRIVE_TAG = `<script nowprocket data-noptimize="1" data-cfasync="false" data-wpfc-render="false" seraph-accel-crit="1" data-no-defer="1" data-cmp-ab="2">
  (function () {
      var script = document.createElement("script");
      script.async = 1;
      script.setAttribute("data-cmp-ab","2");
      script.src = 'https://tp-em.com/NjIyMzQy.js?t=622342';
      document.head.appendChild(script);
  })();
</script>`;

function buildShell(L, tr, opts) {
  const {
    rel, page, title, desc, ogImage = `${DOMAIN}/assets/img/og.png`,
    noindex = false, isHostel = false, slug = '',
    active = '', ld = [], extraScripts = [], bodyHtml = ''
  } = opts;
  const aroot = isHostel ? '../../' : '../';
  const lroot = isHostel ? '../' : '';
  const canonical = urlFor(L.code, rel);
  const nav = tr.nav;
  const navLinks = [
    ['explore', `${lroot}explore.html`, nav.explore],
    ['shopping', `${lroot}shopping-guide.html`, nav.shopping],
    ['stories', `${lroot}stories.html`, nav.stories],
    ['meetups', `${lroot}meetups.html`, nav.meetups],
    ['guidelines', `${lroot}guidelines.html`, nav.guidelines],
  ].map(([k, href, label]) => `<a href="${href}"${active === k ? ' aria-current="page"' : ''}>${esc(label)}</a>`).join('');

  const altLocales = LANGS.filter(x => x.code !== L.code)
    .map(x => `<meta property="og:locale:alternate" content="${x.ogLocale}">`).join('\n');

  const scripts = [
    `<script src="${aroot}assets/js/i18n.js?v=${VER}" defer></script>`,
    `<script src="${aroot}assets/js/data.js?v=${VER}" defer></script>`,
    `<script src="${aroot}assets/js/hc-core.js?v=${VER}" defer></script>`,
    ...extraScripts.map(s => `<script src="${aroot}${s}?v=${VER}" defer></script>`),
    `<script src="${aroot}assets/js/app.js?v=${VER}" defer></script>`,
  ].join('\n');

  return `<!DOCTYPE html>
<html lang="${L.lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
${GA_TAG}
${DRIVE_TAG}
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
${noindex ? '<meta name="robots" content="noindex,follow">\n' : ''}<link rel="canonical" href="${canonical}">
${hreflangBlock(rel)}
<meta property="og:type" content="${isHostel ? 'place' : 'website'}">
<meta property="og:site_name" content="Hostel Connect">
<meta property="og:locale" content="${L.ogLocale}">
${altLocales}
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${canonical}">
<meta property="og:image" content="${ogImage}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(desc)}">
<meta name="twitter:image" content="${ogImage}">
<link rel="icon" href="${aroot}assets/img/logo.svg" type="image/svg+xml">
<link rel="stylesheet" href="${aroot}assets/css/style.css?v=${VER}">
${ld.map(jsonLd).join('\n')}
</head>
<body data-page="${esc(page)}" data-root="${aroot}" data-base="${lroot}"${slug ? ` data-slug="${esc(slug)}"` : ''}>
<a class="skip" href="#main">${esc(nav.skip)}</a>
<header class="site-head"><div class="wrap nav">
  <a class="brand" href="${lroot}index.html" aria-label="Hostel Connect"><img src="${aroot}assets/img/logo.svg" width="32" height="32" alt=""><span>Hostel Connect</span></a>
  <nav class="links" aria-label="Primary">${navLinks}</nav>
  <div class="row" style="gap:6px;align-items:center">${langSwitcherHtml(L.code, rel)}<div id="auth-area" class="auth-area"></div></div>
</div></header>
<main id="main">
${bodyHtml}
</main>
<footer class="site-foot"><div class="wrap">
  <div class="foot-row">
    <div><a class="brand" href="${lroot}index.html"><img src="${aroot}assets/img/logo.svg" width="26" height="26" alt=""><span>Hostel Connect</span></a>
      <p class="muted small" style="margin:.45rem 0 0">${esc(nav.footTag)}</p></div>
    <nav class="foot-links" aria-label="Footer">
      <a href="${lroot}explore.html">${esc(nav.explore)}</a>
      <a href="${lroot}shopping-guide.html">${esc(nav.shopping)}</a>
      <a href="${lroot}stories.html">${esc(nav.stories)}</a>
      <a href="${lroot}meetups.html">${esc(nav.meetups)}</a>
      <a href="${lroot}guidelines.html">${esc(nav.guidelines)}</a>
      <a href="${lroot}privacy.html">${esc(nav.privacy)}</a>
      <a href="${lroot}terms.html">${esc(nav.terms)}</a>
    </nav>
  </div>
  ${footerLangBarHtml(L.code, rel)}
  <div class="foot-meta small muted"><span>© ${new Date().getFullYear()} Hostel Connect</span><span id="hc-counter" aria-live="polite"></span></div>
</div></footer>
${scripts}
</body>
</html>
`;
}

// ---------- Page Builders ----------

function buildIndex(L, tr) {
  const t = tr.index;
  const featuredSlugs = ['coller-chinatown', 'the-pod-boutique-capsule', 'cube-social-boat-quay', 'dream-lodge', 'atelier', 'kinlay-kampong-glam'];
  const featured = featuredSlugs.map(s => HC.hostels.find(h => h.slug === s)).filter(Boolean);
  const picks = featured.length >= 6 ? featured : HC.hostels.slice(0, 6);

  const cards = picks.map(h => {
    const img = h.photo
      ? `<img src="../${h.photo}" alt="${esc(h.photoAlt || h.name)}" loading="lazy" decoding="async" width="400" height="240">`
      : `<div class="ph-init" style="background:hsl(200 65% 84%)"><span>${esc(h.name.slice(0, 2).toUpperCase())}</span></div>`;
    const rate = h.rating ? `<div class="small"><span class="stars">★</span> <b>${h.rating.value}</b>/${h.rating.scale}</div>` : '';
    return `<article class="card hostel-card"><a class="hc-img" href="h/${h.slug}.html" tabindex="-1" aria-hidden="true">${img}</a>
      <div class="hc-body"><span class="chip">${esc(h.area)}</span><h3><a href="h/${h.slug}.html">${esc(h.name)}</a></h3>${rate}<div class="small muted">${esc(h.address || '')}</div>
      <div class="row" style="margin-top:10px"><a class="btn sm" href="h/${h.slug}.html">${esc(tr.ui.viewListing)}</a></div></div></article>`;
  }).join('\n');

  const faqs = [
    [t.faq1Q, t.faq1A],
    [t.faq2Q, t.faq2A],
    [t.faq3Q, t.faq3A],
    [t.faq4Q, t.faq4A],
  ];

  const ld = [
    {
      '@context': 'https://schema.org', '@type': 'WebSite',
      name: 'Hostel Connect', url: urlFor(L.code, 'index.html'), inLanguage: L.lang,
      description: t.desc,
    },
    {
      '@context': 'https://schema.org', '@type': 'FAQPage', inLanguage: L.lang,
      mainEntity: faqs.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
    },
  ];

  const bodyHtml = `
<section class="hero"><div class="wrap">
  <span class="pill">${esc(t.heroBadge)}</span>
  <h1>${esc(t.heroH1)}</h1>
  <p class="lead">${esc(t.heroLead)}</p>
  <div class="row cta-row">
    <a class="btn lg" href="explore.html">${esc(t.ctaExplore)}</a>
    <a class="btn lg sun" href="stories.html">${esc(t.ctaStories)}</a>
  </div>
</div></section>

<section class="sec"><div class="wrap">
  <div class="sec-h"><h2>${esc(t.howH2)}</h2></div>
  <div class="grid3">
    <article class="card"><h3>1. ${esc(t.step1H)}</h3><p class="muted">${esc(t.step1P)}</p></article>
    <article class="card"><h3>2. ${esc(t.step2H)}</h3><p class="muted">${esc(t.step2P)}</p></article>
    <article class="card"><h3>3. ${esc(t.step3H)}</h3><p class="muted">${esc(t.step3P)}</p></article>
  </div>
</div></section>

<section class="sec"><div class="wrap">
  <div class="sec-h"><h2>${esc(t.featH2)}</h2><p class="muted">${esc(t.featSub)}</p></div>
  <div class="hgrid">${cards}</div>
  <div class="center" style="margin-top:22px"><a class="btn" href="explore.html">${esc(t.seeAllBtn)}</a></div>
</div></section>

<section class="sec"><div class="wrap">
  <div class="card" style="display:flex;flex-wrap:wrap;gap:16px;align-items:center;justify-content:space-between">
    <div style="max-width:640px"><span class="pill">${esc(t.shopBadge)}</span><h2 style="margin:.5rem 0 .35rem">${esc(t.shopH2)}</h2><p class="muted" style="margin:0">${esc(t.shopP)}</p></div>
    <a class="btn sun" href="shopping-guide.html">${esc(t.shopBtn)}</a>
  </div>
</div></section>

<section class="sec"><div class="wrap">
  <div class="sec-h"><h2>${esc(t.faqH2)}</h2></div>
  <div class="stack">${faqs.map(([q, a]) => `<details class="card faq"><summary><b>${esc(q)}</b></summary><p class="muted" style="margin:.6rem 0 0">${esc(a)}</p></details>`).join('')}</div>
</div></section>`;

  return buildShell(L, tr, {
    rel: 'index.html', page: 'home', title: t.title, desc: t.desc, ld, bodyHtml,
  });
}

function buildExplore(L, tr) {
  const t = tr.explore;
  const ld = [
    {
      '@context': 'https://schema.org', '@type': 'CollectionPage',
      name: t.title, description: t.desc, url: urlFor(L.code, 'explore.html'), inLanguage: L.lang,
    },
    {
      '@context': 'https://schema.org', '@type': 'BreadcrumbList', inLanguage: L.lang,
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: tr.hostel.crumbHome, item: urlFor(L.code, 'index.html') },
        { '@type': 'ListItem', position: 2, name: tr.nav.explore, item: urlFor(L.code, 'explore.html') },
      ],
    },
  ];
  const bodyHtml = `
<section class="page-head"><div class="wrap">
  <span class="pill">${esc(t.pill)}</span>
  <h1>${esc(t.h1)}</h1>
  <p class="lead">${esc(t.lead)}</p>
</div></section>

<section class="sec" style="padding-top:0"><div class="wrap">
  <div class="card dir-bar">
    <div id="country-picker"></div>
    <div id="city-chips" class="chips" hidden></div>
    <div id="area-chips" class="chips" hidden></div>
    <div id="search-row" class="search-row"><label class="sr-only" for="hq">${esc(t.searchLabel)}</label><input id="hq" type="search" placeholder="${esc(t.searchPh)}" autocomplete="off"><span id="count" class="muted small"></span></div>
  </div>
  <div id="map-wrap" class="map-wrap"><div id="map" class="map-box"><button class="btn ghost" type="button" id="load-map">${esc(t.loadMap)}</button></div></div>
  <div id="dir" style="margin-top:24px"><div id="dir-head"></div><div id="hostel-list"></div></div>
</div></section>`;

  return buildShell(L, tr, {
    rel: 'explore.html', page: 'explore', active: 'explore',
    title: t.title, desc: t.desc, ld,
    extraScripts: ['assets/js/directory.js'], bodyHtml,
  });
}

function buildShopping(L, tr) {
  const t = tr.shopping;
  const priceItems = [
    [t.p1T, t.p1V, t.p1N], [t.p2T, t.p2V, t.p2N], [t.p3T, t.p3V, t.p3N],
    [t.p4T, t.p4V, t.p4N], [t.p5T, t.p5V, t.p5N], [t.p6T, t.p6V, t.p6N],
  ];
  const tips = [
    [t.tip1H, t.tip1P], [t.tip2H, t.tip2P], [t.tip3H, t.tip3P],
    [t.tip4H, t.tip4P], [t.tip5H, t.tip5P], [t.tip6H, t.tip6P],
  ];
  const faqs = [
    [t.faq1Q, t.faq1A], [t.faq2Q, t.faq2A], [t.faq3Q, t.faq3A],
    [t.faq4Q, t.faq4A], [t.faq5Q, t.faq5A], [t.faq6Q, t.faq6A],
  ];
  const ld = [
    {
      '@context': 'https://schema.org', '@type': 'Article',
      headline: t.h1, description: t.desc, inLanguage: L.lang,
      mainEntityOfPage: urlFor(L.code, 'shopping-guide.html'),
      author: { '@type': 'Organization', name: 'Hostel Connect' },
      publisher: { '@type': 'Organization', name: 'Hostel Connect' },
      dateModified: TODAY,
    },
    {
      '@context': 'https://schema.org', '@type': 'FAQPage', inLanguage: L.lang,
      mainEntity: faqs.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
    },
    {
      '@context': 'https://schema.org', '@type': 'BreadcrumbList', inLanguage: L.lang,
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: tr.hostel.crumbHome, item: urlFor(L.code, 'index.html') },
        { '@type': 'ListItem', position: 2, name: tr.nav.shopping, item: urlFor(L.code, 'shopping-guide.html') },
      ],
    },
  ];
  const bodyHtml = `
<section class="page-head"><div class="wrap">
  <span class="pill">${esc(t.pill)}</span>
  <h1>${esc(t.h1)}</h1>
  <p class="lead">${esc(t.lead)}</p>
</div></section>

<section class="sec" style="padding-top:0"><div class="wrap">
  <div class="card"><h2 style="margin-top:0">${esc(t.whatH2)}</h2><p>${esc(t.whatP1)}</p><p class="muted" style="margin-bottom:0">${esc(t.whatP2)}</p></div>
</div></section>

<section class="sec"><div class="wrap">
  <div class="sec-h"><h2>${esc(t.pricesH2)}</h2><p class="muted">${esc(t.pricesSub)}</p></div>
  <div class="grid3">${priceItems.map(([ti, v, n]) => `<article class="card"><h3 style="margin:0 0 6px">${esc(ti)}</h3><div style="font-size:1.25rem;font-weight:800;color:var(--brand);margin-bottom:6px">${esc(v)}</div><p class="muted small" style="margin:0">${esc(n)}</p></article>`).join('')}</div>
</div></section>

<section class="sec"><div class="wrap">
  <div class="sec-h"><h2>${esc(t.mapH2)}</h2><p class="muted">${esc(t.mapSub)}</p></div>
  <div class="card dir-bar">
    <div class="search-row"><label class="sr-only" for="vd-q">${esc(t.searchPh)}</label><input id="vd-q" type="search" placeholder="${esc(t.searchPh)}" autocomplete="off"><span id="vd-count" class="muted small"></span></div>
    <div id="vd-regions" class="chips" style="margin-top:10px"></div>
  </div>
  <div id="vd-map-wrap" class="map-wrap"><div id="vd-map" class="map-box"><button class="btn ghost" type="button" id="vd-load-map">${esc(t.loadMap)}</button></div></div>
  <div id="vd-list" class="hgrid" style="margin-top:20px"></div>
</div></section>

<section class="sec"><div class="wrap">
  <div class="sec-h"><h2>${esc(t.tipsH2)}</h2></div>
  <div class="grid3">${tips.map(([h, p]) => `<article class="card"><h3>${esc(h)}</h3><p class="muted" style="margin:0">${esc(p)}</p></article>`).join('')}</div>
</div></section>

<section class="sec"><div class="wrap">
  <div class="sec-h"><h2>${esc(t.faqH2)}</h2></div>
  <div class="stack">${faqs.map(([q, a]) => `<details class="card faq"><summary><b>${esc(q)}</b></summary><p class="muted" style="margin:.6rem 0 0">${esc(a)}</p></details>`).join('')}</div>
</div></section>`;

  return buildShell(L, tr, {
    rel: 'shopping-guide.html', page: 'shopping', active: 'shopping',
    title: t.title, desc: t.desc, ld,
    extraScripts: ['assets/js/valudollar-data.js', 'assets/js/shopping.js'], bodyHtml,
  });
}

function buildStories(L, tr) {
  const t = tr.stories;
  const opts = HC.hostels.map(h => `<option value="${esc(h.slug)}">${esc(h.name)} (${esc(h.area)})</option>`).join('');
  const bodyHtml = `
<section class="page-head"><div class="wrap">
  <span class="pill">${esc(t.pill)}</span>
  <h1>${esc(t.h1)}</h1>
  <p class="lead">${esc(t.lead)}</p>
  <div class="row" style="margin-top:14px"><button class="btn sun" type="button" id="share">${esc(t.shareBtn)}</button></div>
</div></section>
<section class="sec" style="padding-top:0"><div class="wrap">
  <div class="card" style="margin-bottom:18px"><label class="small muted" for="fhostel">${esc(t.filterLabel)}</label><select id="fhostel" style="margin-top:6px"><option value="">${esc(t.allHostels)}</option>${opts}</select></div>
  <div id="feed" class="stack"></div>
  <div id="story-form" style="margin-top:28px"></div>
</div></section>`;
  return buildShell(L, tr, { rel: 'stories.html', page: 'stories', active: 'stories', title: t.title, desc: t.desc, bodyHtml });
}

function buildMeetups(L, tr) {
  const t = tr.meetups;
  const bodyHtml = `
<section class="page-head"><div class="wrap">
  <span class="pill">${esc(t.pill)}</span>
  <h1>${esc(t.h1)}</h1>
  <p class="lead">${esc(t.lead)}</p>
  <div class="row" style="margin-top:14px"><button class="btn sun" type="button" data-suggest>${esc(t.suggestBtn)}</button></div>
</div></section>
<section class="sec" style="padding-top:0"><div class="wrap">
  <div class="card dir-bar">
    <div id="mchips" class="chips"></div>
    <div style="margin-top:10px"><select id="mhostel"></select></div>
  </div>
  <div id="mfeed" class="stack" style="margin-top:18px"></div>
</div></section>`;
  return buildShell(L, tr, { rel: 'meetups.html', page: 'meetups', active: 'meetups', noindex: true, title: t.title, desc: t.desc, bodyHtml });
}

function buildGuidelines(L, tr) {
  const t = tr.guidelines;
  const rules = [
    [t.r1H, t.r1P], [t.r2H, t.r2P], [t.r3H, t.r3P], [t.r4H, t.r4P], [t.r5H, t.r5P],
  ];
  const bodyHtml = `
<section class="page-head"><div class="wrap">
  <span class="pill">${esc(t.pill)}</span>
  <h1>${esc(t.h1)}</h1>
  <p class="lead">${esc(t.lead)}</p>
</div></section>
<section class="sec" style="padding-top:0"><div class="wrap">
  <div class="stack">${rules.map(([h, p], i) => `<article class="card"><h2>${i + 1}. ${esc(h)}</h2><p class="muted" style="margin:0">${esc(p)}</p></article>`).join('')}</div>
</div></section>`;
  return buildShell(L, tr, { rel: 'guidelines.html', page: 'guidelines', active: 'guidelines', title: t.title, desc: t.desc, bodyHtml });
}

function buildAccount(L, tr) {
  const t = tr.account;
  const bodyHtml = `
<section class="page-head"><div class="wrap"><h1>${esc(t.h1)}</h1><p class="lead">${esc(t.lead)}</p></div></section>
<section class="sec" style="padding-top:0"><div class="wrap"><div id="account"></div></div></section>`;
  return buildShell(L, tr, { rel: 'account.html', page: 'account', noindex: true, title: t.title, desc: t.desc, bodyHtml });
}

function buildMember(L, tr) {
  const t = tr.member;
  const bodyHtml = `<section class="sec"><div class="wrap"><div id="member"></div></div></section>`;
  return buildShell(L, tr, { rel: 'member.html', page: 'member', noindex: true, title: t.title, desc: t.desc, bodyHtml });
}

function buildPrivacy(L, tr) {
  const t = tr.privacy;
  const secs = [[t.s1H, t.s1P], [t.s2H, t.s2P], [t.s3H, t.s3P], [t.s4H, t.s4P], [t.s5H, t.s5P]];
  const bodyHtml = `
<section class="page-head"><div class="wrap"><h1>${esc(t.h1)}</h1><p class="lead">${esc(t.lead)}</p></div></section>
<section class="sec" style="padding-top:0"><div class="wrap"><div class="stack">${secs.map(([h, p]) => `<article class="card"><h2>${esc(h)}</h2><p class="muted" style="margin:0">${esc(p)}</p></article>`).join('')}</div></div></section>`;
  return buildShell(L, tr, { rel: 'privacy.html', page: 'privacy', title: t.title, desc: t.desc, bodyHtml });
}

function buildTerms(L, tr) {
  const t = tr.terms;
  const secs = [[t.s1H, t.s1P], [t.s2H, t.s2P], [t.s3H, t.s3P], [t.s4H, t.s4P]];
  const bodyHtml = `
<section class="page-head"><div class="wrap"><h1>${esc(t.h1)}</h1><p class="lead">${esc(t.lead)}</p></div></section>
<section class="sec" style="padding-top:0"><div class="wrap"><div class="stack">${secs.map(([h, p]) => `<article class="card"><h2>${esc(h)}</h2><p class="muted" style="margin:0">${esc(p)}</p></article>`).join('')}</div></div></section>`;
  return buildShell(L, tr, { rel: 'terms.html', page: 'terms', title: t.title, desc: t.desc, bodyHtml });
}

function buildHostel(L, tr, h) {
  const t = tr.hostel;
  const rel = `h/${h.slug}.html`;
  const vars = { name: h.name, area: h.area, city: h.city || 'Singapore' };
  const title = fmt(t.titleTpl, vars);
  const desc = fmt(t.descTpl, vars);
  const ogImage = h.photo ? `${DOMAIN}/${h.photo}` : `${DOMAIN}/assets/img/og.png`;
  const gmapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(h.name + ' ' + (h.address || 'Singapore'))}`;

  const nearby = HC.hostels.filter(x => x.slug !== h.slug && x.area === h.area).slice(0, 4);
  const nearbyHtml = nearby.length ? `
<section class="sec"><div class="wrap">
  <h2>${esc(fmt(t.nearbyH2, vars))}</h2>
  <div class="hgrid">${nearby.map(x => `<article class="card hostel-card"><div class="hc-body"><span class="chip">${esc(x.area)}</span><h3><a href="${x.slug}.html">${esc(x.name)}</a></h3><div class="small muted">${esc(x.address || '')}</div><div class="row" style="margin-top:8px"><a class="btn sm" href="${x.slug}.html">${esc(tr.ui.viewListing)}</a></div></div></article>`).join('')}</div>
</div></section>` : '';

  const ld = [
    {
      '@context': 'https://schema.org', '@type': 'Hostel',
      name: h.name, description: desc, url: urlFor(L.code, rel), inLanguage: L.lang,
      image: ogImage,
      address: { '@type': 'PostalAddress', streetAddress: h.address || '', addressLocality: h.area || 'Singapore', addressCountry: 'SG' },
      ...(h.lat !== undefined ? { geo: { '@type': 'GeoCoordinates', latitude: h.lat, longitude: h.lng } } : {}),
      ...(h.website ? { sameAs: h.website } : {}),
    },
    {
      '@context': 'https://schema.org', '@type': 'BreadcrumbList', inLanguage: L.lang,
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: t.crumbHome, item: urlFor(L.code, 'index.html') },
        { '@type': 'ListItem', position: 2, name: t.crumbExplore, item: urlFor(L.code, 'explore.html') },
        { '@type': 'ListItem', position: 3, name: h.name, item: urlFor(L.code, rel) },
      ],
    },
  ];

  const cover = h.photo
    ? `<figure class="h-cover"><img src="../../${h.photo}" alt="${esc(h.photoAlt || h.name)}" width="900" height="540" decoding="async">${h.photoCredit ? `<figcaption class="small muted">Photo: ${esc(h.photoCredit)}</figcaption>` : ''}</figure>`
    : '';

  const bodyHtml = `
<section class="page-head"><div class="wrap">
  <nav class="crumbs small muted" aria-label="Breadcrumb"><a href="../index.html">${esc(t.crumbHome)}</a> / <a href="../explore.html">${esc(t.crumbExplore)}</a> / <span>${esc(h.name)}</span></nav>
  <div class="row" style="gap:8px;margin:.6rem 0"><span class="chip">${esc(h.area)}</span><span class="chip">${esc(h.city || 'Singapore')}</span></div>
  <h1>${esc(h.name)}</h1>
  <div id="rating-summary" class="rating-summary"></div>
  <div class="row" style="gap:8px;margin-top:12px">
    <a class="btn sm" href="#reviews" data-goto-review>${esc(t.writeReview)}</a>
    ${h.website ? `<a class="btn sm ghost" href="${esc(h.website)}" target="_blank" rel="noopener nofollow">${esc(t.websiteBtn)} ↗</a>` : ''}
    <a class="btn sm ghost" href="${gmapsUrl}" target="_blank" rel="noopener nofollow">${esc(t.mapsBtn)} ↗</a>
    <a class="btn sm ghost" href="../explore.html#${h.slug}">${esc(t.backExplore)}</a>
  </div>
</div></section>

<section class="sec" style="padding-top:0"><div class="wrap">
  ${cover}
  <div class="card" style="margin-top:16px">
    <h2 style="margin-top:0">${esc(t.aboutH2)}</h2>
    ${h.desc ? `<p>${esc(h.desc)}</p>` : ''}
    <dl class="facts">
      ${h.address ? `<div><dt>${esc(t.addressLbl)}</dt><dd>${esc(h.address)}</dd></div>` : ''}
      ${h.mrt ? `<div><dt>${esc(t.mrtLbl)}</dt><dd>🚇 ${esc(h.mrt)}</dd></div>` : ''}
      ${h.rating ? `<div><dt>${esc(t.ratingLbl)}</dt><dd>★ <b>${h.rating.value}</b>/${h.rating.scale} (${h.rating.count})</dd></div>` : ''}
    </dl>
  </div>
</div></section>

<section class="sec"><div class="wrap">
  <div class="row" style="justify-content:space-between;align-items:baseline"><h2>${esc(t.photosH2)}</h2><span id="tp-count" class="muted small"></span></div>
  <div id="tp-grid" class="tp-grid"></div>
</div></section>

<section class="sec" id="reviews"><div class="wrap">
  <div class="tabs" role="tablist">
    <button class="tab" type="button" role="tab" aria-selected="true" data-t="stories">${esc(t.tabReviews)}</button>
    <button class="tab" type="button" role="tab" aria-selected="false" data-t="ideas">${esc(t.tabIdeas)}</button>
  </div>
  <div data-p="stories">
    <div id="hc-story-form" style="margin-bottom:18px"></div>
    <div id="hc-stories" class="stack"></div>
  </div>
  <div data-p="ideas" hidden>
    <div id="hideas" class="stack"></div>
  </div>
</div></section>
${nearbyHtml}`;

  return buildShell(L, tr, {
    rel, page: 'hostel', isHostel: true, slug: h.slug,
    title, desc, ogImage, ld, bodyHtml,
  });
}

// ---------- 1. Generate assets/js/i18n.js ----------
function generateClientI18n() {
  const dicts = {};
  for (const L of LANGS) {
    if (L.code === 'en') continue;
    dicts[L.lang] = I18N[L.code].ui;
  }
  const code = `/* Generated by tools/build-i18n.js — runtime UI strings for Hostel Connect */
(function(){
  'use strict';
  const LANG = (document.documentElement.lang || 'en').trim();
  const DICTS = ${JSON.stringify(dicts)};
  const D = DICTS[LANG] || null;
  window.HC_LANG = LANG;
  window.HC_T = function(key, vars, fallback) {
    const raw = (D && Object.prototype.hasOwnProperty.call(D, key)) ? D[key] : fallback;
    if (typeof raw !== 'string') return raw !== undefined ? raw : fallback;
    if (!vars) return raw;
    return raw.replace(/\\{(\\w+)\\}/g, function(_, k){ return vars[k] !== undefined ? String(vars[k]) : ''; });
  };
})();
`;
  fs.writeFileSync(path.join(SITE, 'assets/js/i18n.js'), code, 'utf8');
  console.log('Generated assets/js/i18n.js');
}

// ---------- 2. Generate all 5 localized directories ----------
function writePage(absPath, html) {
  fs.mkdirSync(path.dirname(absPath), { recursive: true });
  fs.writeFileSync(absPath, html, 'utf8');
}

function generateLocalizedSites() {
  for (const L of LANGS) {
    if (L.code === 'en') continue;
    const tr = I18N[L.code];
    const dir = path.join(SITE, L.prefix);
    writePage(path.join(dir, 'index.html'), buildIndex(L, tr));
    writePage(path.join(dir, 'explore.html'), buildExplore(L, tr));
    writePage(path.join(dir, 'shopping-guide.html'), buildShopping(L, tr));
    writePage(path.join(dir, 'stories.html'), buildStories(L, tr));
    writePage(path.join(dir, 'meetups.html'), buildMeetups(L, tr));
    writePage(path.join(dir, 'guidelines.html'), buildGuidelines(L, tr));
    writePage(path.join(dir, 'account.html'), buildAccount(L, tr));
    writePage(path.join(dir, 'member.html'), buildMember(L, tr));
    writePage(path.join(dir, 'privacy.html'), buildPrivacy(L, tr));
    writePage(path.join(dir, 'terms.html'), buildTerms(L, tr));
    for (const h of HC.hostels) {
      writePage(path.join(dir, 'h', `${h.slug}.html`), buildHostel(L, tr, h));
    }
    console.log(`Generated /${L.prefix}/ (${10 + HC.hostels.length} pages)`);
  }
}

// ---------- 3. Surgically update English public pages (idempotent, preserves English SEO!) ----------
function updateEnglishPages() {
  const rootPages = [
    'index.html', 'explore.html', 'shopping-guide.html', 'stories.html', 'meetups.html',
    'guidelines.html', 'account.html', 'member.html', 'privacy.html', 'terms.html',
  ].concat(LANDING_PAGES);
  const allRel = rootPages.concat(HC.hostels.map(h => `h/${h.slug}.html`));
  let updated = 0;

  for (const rel of allRel) {
    const abs = path.join(SITE, rel);
    if (!fs.existsSync(abs)) throw new Error(`Missing English page: ${rel}`);
    let html = fs.readFileSync(abs, 'utf8');
    const aroot = rel.startsWith('h/') ? '../' : '';

    // Keep the Travelpayouts Drive snippet on English pages across i18n rebuilds.
    html = html.replace(/<script\b[^>]*\bnowprocket\b[^>]*>[\s\S]*?tp-em\.com\/NjIyMzQy\.js\?t=622342[\s\S]*?<\/script>\n?/gi, '');
    if (!html.includes(DRIVE_TAG)) {
      const gaEnd = "gtag('config','G-PBX6S2HT82');</script>";
      if (html.includes(gaEnd)) html = html.replace(gaEnd, gaEnd + '\n' + DRIVE_TAG);
      else html = html.replace(/<head[^>]*>/i, m => m + '\n' + DRIVE_TAG);
    }

    // Strip previous injected blocks for idempotency
    html = html.replace(/<!-- hc:hreflang -->[\s\S]*?<!-- \/hc:hreflang -->\n?/g, '');
    html = html.replace(/<!-- hc:lang-sw -->[\s\S]*?<!-- \/hc:lang-sw -->/g, '');
    html = html.replace(/<div class="wrap"><!-- hc:foot-langs -->[\s\S]*?<!-- \/hc:foot-langs --><\/div>/g, '');
    html = html.replace(/<!-- hc:foot-langs -->[\s\S]*?<!-- \/hc:foot-langs -->\n?/g, '');
    html = html.replace(/<meta property="og:locale(?::alternate)?"[^>]*>\n?/g, '');
    html = html.replace(/<script src="(?:\.\.\/)?assets\/js\/i18n\.js\?v=\d+"(?: defer)?><\/script>\n?/g, '');

    // Bump asset version query ?v=6 -> ?v=7 on CSS/JS
    html = html.replace(/(assets\/(?:css\/style\.css|js\/[a-z0-9_-]+\.js))\?v=\d+/g, `$1?v=${VER}`);

    // Inject hreflang right after <link rel="canonical" ...>
    const hl = hreflangBlock(rel);
    if (!/<link rel="canonical"[^>]*>/.test(html)) {
      throw new Error(`No canonical link in English page: ${rel}`);
    }
    html = html.replace(/(<link rel="canonical"[^>]*>)/, `$1\n${hl}`);

    // Inject og:locale right after og:site_name or og:type
    const altLoc = LANGS.filter(x => x.code !== 'en').map(x => `<meta property="og:locale:alternate" content="${x.ogLocale}">`).join('\n');
    const ogLocBlock = `<meta property="og:locale" content="en_US">\n${altLoc}`;
    if (/<meta property="og:site_name"[^>]*>/.test(html)) {
      html = html.replace(/(<meta property="og:site_name"[^>]*>)/, `$1\n${ogLocBlock}`);
    } else if (/<meta property="og:type"[^>]*>/.test(html)) {
      html = html.replace(/(<meta property="og:type"[^>]*>)/, `$1\n${ogLocBlock}`);
    }

    // Inject i18n.js right before data.js
    const i18nScript = `<script src="${aroot}assets/js/i18n.js?v=${VER}" defer></script>`;
    if (html.includes(`assets/js/data.js?v=${VER}`)) {
      html = html.replace(/(<script src="(?:\.\.\/)?assets\/js\/data\.js\?v=\d+"(?: defer)?><\/script>)/, `${i18nScript}$1`);
    } else {
      html = html.replace('</body>', `${i18nScript}\n</body>`);
    }

    // Inject header language switcher right before #auth-area (or inside header nav)
    const sw = langSwitcherHtml('en', rel);
    if (/<div[^>]+id="auth-area"/.test(html)) {
      html = html.replace(/(<div[^>]+id="auth-area")/, `${sw}$1`);
    } else if (/<span[^>]+id="auth-area"/.test(html)) {
      html = html.replace(/(<span[^>]+id="auth-area")/, `${sw}$1`);
    } else if (html.includes('</header>')) {
      html = html.replace('</header>', `${sw}</header>`);
    }

    // Inject footer language bar before closing </footer>
    const fl = footerLangBarHtml('en', rel);
    if (/<div class="foot-meta/.test(html)) {
      html = html.replace(/(<div class="foot-meta)/, `${fl}\n$1`);
    } else if (html.includes('</footer>')) {
      html = html.replace('</footer>', `<div class="wrap">${fl}</div></footer>`);
    }

    fs.writeFileSync(abs, html, 'utf8');
    updated++;
  }
  console.log(`Updated ${updated} English pages with hreflang, og:locale, and language switchers`);
}

// ---------- 4. Generate multilingual sitemap.xml with xhtml:link alternates ----------
function generateSitemap() {
  const indexable = [
    { rel: 'index.html', prio: '1.0', freq: 'weekly' },
    { rel: 'explore.html', prio: '0.9', freq: 'weekly' },
    { rel: 'shopping-guide.html', prio: '0.9', freq: 'monthly' },
    { rel: 'stories.html', prio: '0.8', freq: 'daily' },
    { rel: 'guidelines.html', prio: '0.5', freq: 'monthly' },
    { rel: 'privacy.html', prio: '0.3', freq: 'yearly' },
    { rel: 'terms.html', prio: '0.3', freq: 'yearly' },
    ...LANDING_PAGES.map(rel => ({ rel, prio: '0.8', freq: 'weekly' })),
    ...HC.hostels.map(h => ({ rel: `h/${h.slug}.html`, prio: '0.8', freq: 'weekly' })),
  ];

  const lines = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
  ];

  for (const item of indexable) {
    const alts = LANGS.map(L =>
      `    <xhtml:link rel="alternate" hreflang="${L.hreflang}" href="${urlFor(L.code, item.rel)}"/>`
    ).concat([
      `    <xhtml:link rel="alternate" hreflang="x-default" href="${urlFor('en', item.rel)}"/>`,
    ]).join('\n');

    for (const L of LANGS) {
      lines.push('  <url>');
      lines.push(`    <loc>${urlFor(L.code, item.rel)}</loc>`);
      lines.push(`    <lastmod>${TODAY}</lastmod>`);
      lines.push(`    <changefreq>${item.freq}</changefreq>`);
      lines.push(`    <priority>${item.prio}</priority>`);
      lines.push(alts);
      lines.push('  </url>');
    }
  }
  lines.push('</urlset>\n');
  fs.writeFileSync(path.join(SITE, 'sitemap.xml'), lines.join('\n'), 'utf8');
  console.log(`Generated sitemap.xml (${indexable.length * LANGS.length} URLs across ${LANGS.length} languages)`);
}

// ---------- 5. Update llms.txt with all 6 language editions ----------
function updateLlmsTxt() {
  const p = path.join(SITE, 'llms.txt');
  let txt = fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : '# Hostel Connect\n';
  const markerStart = '## Language Editions';
  const idx = txt.indexOf(markerStart);
  if (idx !== -1) txt = txt.slice(0, idx).trimEnd() + '\n';
  const block = `
## Language Editions

Hostel Connect is available in 6 languages, with full localized directories, all 59 Singapore hostel pages, neighbourhood and concert-venue landing pages, and the Singapore Money-Saving Shopping Guide (Valu$ / ValuDollar):

- English (default): ${DOMAIN}/ | ${DOMAIN}/explore.html | ${DOMAIN}/singapore-hostel-areas.html | ${DOMAIN}/hostels-near-concert-venues.html | ${DOMAIN}/capsule-hostels-singapore.html | ${DOMAIN}/shopping-guide.html
- Simplified Chinese (简体中文, zh-Hans): ${DOMAIN}/zh/ | ${DOMAIN}/zh/explore.html | ${DOMAIN}/zh/singapore-hostel-areas.html | ${DOMAIN}/zh/hostels-near-concert-venues.html | ${DOMAIN}/zh/capsule-hostels-singapore.html | ${DOMAIN}/zh/shopping-guide.html
- Korean (한국어, ko): ${DOMAIN}/ko/ | ${DOMAIN}/ko/explore.html | ${DOMAIN}/ko/singapore-hostel-areas.html | ${DOMAIN}/ko/hostels-near-concert-venues.html | ${DOMAIN}/ko/capsule-hostels-singapore.html | ${DOMAIN}/ko/shopping-guide.html
- Indonesian (Bahasa Indonesia, id): ${DOMAIN}/id/ | ${DOMAIN}/id/explore.html | ${DOMAIN}/id/singapore-hostel-areas.html | ${DOMAIN}/id/hostels-near-concert-venues.html | ${DOMAIN}/id/capsule-hostels-singapore.html | ${DOMAIN}/id/shopping-guide.html
- Vietnamese (Tiếng Việt, vi): ${DOMAIN}/vi/ | ${DOMAIN}/vi/explore.html | ${DOMAIN}/vi/singapore-hostel-areas.html | ${DOMAIN}/vi/hostels-near-concert-venues.html | ${DOMAIN}/vi/capsule-hostels-singapore.html | ${DOMAIN}/vi/shopping-guide.html
- Thai (ไทย, th): ${DOMAIN}/th/ | ${DOMAIN}/th/explore.html | ${DOMAIN}/th/singapore-hostel-areas.html | ${DOMAIN}/th/hostels-near-concert-venues.html | ${DOMAIN}/th/capsule-hostels-singapore.html | ${DOMAIN}/th/shopping-guide.html
`;
  fs.writeFileSync(p, txt.trimEnd() + '\n' + block, 'utf8');
  console.log('Updated llms.txt with all 6 language editions');
}

// Run all steps
generateClientI18n();
// Localized pages are produced by translating the CURRENT English pages in place
// (tools/localize_pages.py), preserving the original layout. The old layout-rebuilding
// generateLocalizedSites() is intentionally no longer called (it left blank text).

updateEnglishPages();
require('child_process').execFileSync('python3', [path.join(__dirname, 'localize_pages.py')], { stdio: 'inherit' });
generateSitemap();
updateLlmsTxt();
console.log('DONE!');
