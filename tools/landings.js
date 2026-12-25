// Crawlable area, concert-venue and capsule landing pages for Hostel Connect.
'use strict';

const { tripEssentials } = require('./trip-essentials.js');

const AREA_FILE = area => 'hostels-in-' + String(area).toLowerCase().replace(/\s+/g, '-') + '.html';
const HUB_AREAS = 'singapore-hostel-areas.html';
const HUB_VENUES = 'hostels-near-concert-venues.html';
const CAPSULE_FILE = 'capsule-hostels-singapore.html';

const VENUES = [
  {
    slug: 'national-stadium',
    file: 'hostels-near-national-stadium.html',
    name: 'National Stadium',
    aka: 'The Kallang, formerly Singapore Sports Hub',
    address: '1 Stadium Drive, Singapore 397629',
    lat: 1.3031916,
    lng: 103.8743936,
    source: 'https://www.thekallang.com.sg/en/plan-your-visit/get-to-the-kallang.html',
    sourceName: 'The Kallang',
    mrt: [
      'Stadium MRT (CC6) on the Circle Line is the nearest station, with direct access to The Kallang.',
      'Kallang MRT (EW10) on the East–West Line is about a 13-minute sheltered walk (600 m).',
      'Tanjong Rhu MRT (TE23) on the Thomson–East Coast Line is about a 9-minute walk (350 m) to The Kallang.',
      'Mountbatten MRT (CC7) on the Circle Line is about a 13-minute walk (600 m) to The Kallang.',
    ],
    note: 'The National Stadium is part of The Kallang precinct. This page does not list concert dates, ticket prices or event line-ups.',
  },
  {
    slug: 'singapore-indoor-stadium',
    file: 'hostels-near-singapore-indoor-stadium.html',
    name: 'Singapore Indoor Stadium',
    aka: 'The Kallang precinct',
    address: '2 Stadium Walk, Singapore 397691',
    lat: 1.3007573,
    lng: 103.8743604,
    source: 'https://www.thekallang.com.sg/en/plan-your-visit/get-to-the-kallang/singapore-indoor-stadium.html',
    sourceName: 'The Kallang',
    mrt: [
      'Stadium MRT (CC6) Exit A: walk straight into OCBC Square, then turn left to Singapore Indoor Stadium.',
      'Tanjong Rhu MRT (TE23) Exit 2 is about a 5-minute or 350-metre walk.',
      'Mountbatten MRT (CC7) Exit A is about a 20-minute or 1.3-kilometre walk.',
      'Kallang MRT (EW10) is listed by The Kallang as about a 13-minute sheltered walk (600 m) to the precinct.',
    ],
    note: 'Singapore Indoor Stadium sits in the same Kallang precinct as the National Stadium. This page does not list concert dates, ticket prices or event line-ups.',
  },
  {
    slug: 'esplanade',
    file: 'hostels-near-esplanade.html',
    name: 'Esplanade – Theatres on the Bay',
    aka: 'Esplanade Concert Hall and Theatre',
    address: '1 Esplanade Drive, Singapore 038981',
    lat: 1.2902050,
    lng: 103.8555667,
    source: 'https://www.esplanade.com/visit/visitor-guide/getting-here-and-around',
    sourceName: 'Esplanade',
    mrt: [
      'Esplanade MRT (CC3) on the Circle Line is one of the nearest stations.',
      'City Hall MRT (NS25/EW13) on the North-South and East-West lines is the other nearest station.',
      'Esplanade describes both stations as about a 12-minute walk, with sheltered routes through CityLink Mall and the Esplanade Tunnel.',
    ],
    note: 'Esplanade is a performing-arts centre on the bay, with a Concert Hall and a Theatre. This page does not list concert dates, ticket prices or event line-ups.',
  },
  {
    slug: 'star-theatre',
    file: 'hostels-near-star-theatre.html',
    name: 'Star Theatre',
    aka: 'The Star Performing Arts Centre',
    address: '1 Vista Exchange Green, Singapore 138617',
    lat: 1.3068150,
    lng: 103.7884627,
    source: 'https://www.thestar.sg/visit',
    sourceName: 'The Star',
    mrt: [
      'Buona Vista MRT (EW21/CC22) is the nearest station. The Star is directly connected to Buona Vista on the East-West and Circle lines.',
    ],
    note: 'Star Theatre is a large concert and musical-theatre venue in one-north / Buona Vista. Hostel Connect currently lists no hostels in that neighbourhood, so the closest guide listings are farther east. This page does not list concert dates, ticket prices or event line-ups.',
  },
  {
    slug: 'singapore-expo',
    file: 'hostels-near-singapore-expo.html',
    name: 'Singapore EXPO',
    aka: 'Apex @ EXPO and Arena @ EXPO',
    address: '1 Expo Drive, Singapore 486150',
    lat: 1.3332336,
    lng: 103.9588886,
    source: 'https://www.singaporeexpo.com.sg/venue-spaces/concert-venues/',
    sourceName: 'Singapore EXPO',
    mrt: [
      'Expo MRT is directly connected to Singapore EXPO, with East-West Line and Downtown Line services.',
    ],
    note: 'Singapore EXPO hosts large concerts in halls such as Apex @ EXPO and Arena @ EXPO. Hostel Connect currently lists no hostels at Expo itself. This page does not list concert dates, ticket prices or event line-ups.',
  },
];

function landingFiles(HC) {
  return [HUB_AREAS, HUB_VENUES, CAPSULE_FILE]
    .concat(HC.areas.filter(a => HC.hostels.some(h => h.area === a)).map(AREA_FILE))
    .concat(VENUES.map(v => v.file));
}

function stationName(mrt) {
  return String(mrt || '').replace(/\s*\(.*\)$/, '').trim();
}

function uniqueStations(hostels) {
  return [...new Set(hostels.map(h => stationName(h.mrt)).filter(Boolean))];
}

function isCapsule(h) {
  return /capsule|\bpods?\b/i.test(`${h.name} ${h.desc || ''}`);
}

function haversineKm(lat1, lng1, lat2, lng2) {
  const R = 6371, toR = x => x * Math.PI / 180;
  const dLat = toR(lat2 - lat1), dLng = toR(lng2 - lng1);
  const s = Math.sin(dLat / 2) ** 2 + Math.cos(toR(lat1)) * Math.cos(toR(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}

function hostelCard(h, esc, extra) {
  const bits = [];
  if (h.address) bits.push(esc(h.address.replace(/, Singapore \d+$/, '')));
  if (h.mrt) bits.push(esc(h.mrt));
  return `<article class="card"><span class="chip">${esc(h.area)}</span><h3 style="margin:10px 0 6px"><a href="h/${h.slug}.html">${esc(h.name)}</a></h3>${h.desc ? `<p class="muted">${esc(h.desc)}</p>` : ''}${bits.length ? `<p class="small muted" style="margin:0">${bits.join(' · ')}</p>` : ''}${extra || ''}<p style="margin:12px 0 0"><a class="btn sm" href="h/${h.slug}.html">View listing</a></p></article>`;
}

function areaLinks(HC, esc, current) {
  return HC.areas.filter(a => HC.hostels.some(h => h.area === a) && a !== current)
    .map(a => `<a class="chip" href="${AREA_FILE(a)}">${esc(a)}</a>`).join('');
}

function notBooking() {
  return `<p class="small muted">Hostel Connect is not a booking site. Book your bed anywhere, then use this guide to compare hostels and meet other travellers. Listings are compiled from public information.</p>`;
}

function buildLandings(ctx) {
  const { HC, w, page, esc, bc, BASE, crumbs } = ctx;
  const areas = HC.areas.filter(a => HC.hostels.some(h => h.area === a));
  const files = [];

  const hubAreaCards = areas.map(a => {
    const hs = HC.hostels.filter(h => h.area === a);
    const stations = uniqueStations(hs);
    return `<article class="card"><span class="chip">${hs.length} hostel${hs.length === 1 ? '' : 's'}</span><h3 style="margin:10px 0 6px"><a href="${AREA_FILE(a)}">Hostels in ${esc(a)}</a></h3><p class="muted">${esc(HC.areaBlurb[a] || '')}</p>${stations.length ? `<p class="small muted" style="margin:0">MRT named on listings: ${esc(stations.join(', '))}</p>` : ''}</article>`;
  }).join('');

  w(HUB_AREAS, page({
    title: 'Hostels by Area in Singapore | Hostel Connect',
    desc: 'Browse Singapore hostels by neighbourhood, including Chinatown, Kampong Glam, Bugis, Little India, Lavender, Clarke Quay and Jalan Besar.',
    file: HUB_AREAS,
    ld: [
      bc([['', 'Hostel Connect'], ['explore.html', 'Hostel guide'], [HUB_AREAS, 'Hostels by area']]),
      { '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'Hostels by area in Singapore', description: 'Neighbourhood pages for hostels in the Hostel Connect Singapore guide.', url: BASE + HUB_AREAS },
    ],
    page: { name: 'landing-areas', app: true },
    cur: 'explore.html',
  }, `
<div class="wrap"><div class="phead">${crumbs('', [['/', 'Home'], ['explore.html', 'Hostel guide'], [null, 'Hostels by area']])}
<span class="chip">Singapore hostel neighbourhoods</span>
<h1 style="margin-top:10px">Hostels by area in Singapore</h1>
<p class="lead">The Hostel Connect guide groups ${HC.hostels.length} Singapore hostels by neighbourhood. Open an area page for the listings, the area note already used on this site, and the MRT stations named on those listings.</p>
<div class="row" style="gap:8px"><a class="btn sun" href="explore.html">Open the hostel guide</a><a class="btn ghost" href="${CAPSULE_FILE}">Capsule hostels</a><a class="btn ghost" href="${HUB_VENUES}">Concert venues</a></div></div>
<section class="sg-guide"><div class="grid g2">${hubAreaCards}</div>
${notBooking()}
<p class="dir-foot"><a href="${HUB_VENUES}">Hostels near concert venues</a> · <a href="${CAPSULE_FILE}">Capsule hostels</a></p></section></div>${tripEssentials()}`));
  files.push(HUB_AREAS);

  areas.forEach(area => {
    const hs = HC.hostels.filter(h => h.area === area);
    const file = AREA_FILE(area);
    const stations = uniqueStations(hs);
    const blurb = HC.areaBlurb[area] || '';
    const title = `Hostels in ${area}, Singapore | Hostel Connect`;
    const desc = `${hs.length} hostel${hs.length === 1 ? '' : 's'} in ${area}, Singapore. ${blurb} Not a booking site.`;
    const mrtLine = stations.length
      ? `Nearest MRT stations named on these listings: ${stations.join(', ')}.`
      : 'These listings do not currently name a nearest MRT station.';
    const cards = hs.map(h => hostelCard(h, esc)).join('');
    w(file, page({
      title, desc, file,
      ld: [
        bc([['', 'Hostel Connect'], ['explore.html', 'Hostel guide'], [HUB_AREAS, 'Hostels by area'], [file, area]]),
        { '@context': 'https://schema.org', '@type': 'CollectionPage', name: `Hostels in ${area}, Singapore`, description: desc, url: BASE + file },
        { '@context': 'https://schema.org', '@type': 'ItemList', name: `Hostels in ${area}`, numberOfItems: hs.length, itemListElement: hs.map((h, i) => ({ '@type': 'ListItem', position: i + 1, url: BASE + 'h/' + h.slug + '.html', name: h.name })) },
      ],
      page: { name: 'landing-area', app: true },
      cur: 'explore.html',
    }, `
<div class="wrap"><div class="phead">${crumbs('', [['/', 'Home'], ['explore.html', 'Hostel guide'], [HUB_AREAS, 'Hostels by area'], [null, area]])}
<span class="chip">${esc(area)} · Singapore</span>
<h1 style="margin-top:10px">Hostels in ${esc(area)}</h1>
<p class="lead">${esc(blurb)}</p>
<p>${hs.length} hostel${hs.length === 1 ? '' : 's'} in the guide ${hs.length === 1 ? 'is' : 'are'} grouped in ${esc(area)}. ${esc(mrtLine)}</p>
<div class="row" style="gap:8px"><a class="btn sun" href="explore.html">Open the hostel guide</a><a class="btn ghost" href="${HUB_AREAS}">All areas</a></div></div>
<section class="sg-guide" aria-labelledby="area-list-h"><h2 id="area-list-h">Hostels in ${esc(area)}</h2>
<div class="grid g2">${cards}</div>
${notBooking()}
<h2>Other areas</h2><div class="row" style="gap:8px">${areaLinks(HC, esc, area)}</div>
<p class="dir-foot"><a href="${HUB_VENUES}">Hostels near concert venues</a> · <a href="${CAPSULE_FILE}">Capsule hostels</a></p></section></div>${tripEssentials()}`));
    files.push(file);
  });

  const venueCards = VENUES.map(v => `<article class="card"><span class="chip">${esc(v.aka)}</span><h3 style="margin:10px 0 6px"><a href="${v.file}">Hostels near ${esc(v.name)}</a></h3><p class="muted">${esc(v.address)}</p><p class="small muted" style="margin:0">${esc(v.mrt[0])}</p></article>`).join('');
  w(HUB_VENUES, page({
    title: 'Hostels near Singapore Concert Venues | Hostel Connect',
    desc: 'Where to stay for concerts in Singapore: hostels near the National Stadium, Singapore Indoor Stadium, Esplanade, Star Theatre and Singapore EXPO.',
    file: HUB_VENUES,
    ld: [
      bc([['', 'Hostel Connect'], ['explore.html', 'Hostel guide'], [HUB_VENUES, 'Concert venues']]),
      { '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'Hostels near Singapore concert venues', description: 'Evergreen guides to hostels near major Singapore concert venues.', url: BASE + HUB_VENUES },
    ],
    page: { name: 'landing-venues', app: true },
    cur: 'explore.html',
  }, `
<div class="wrap"><div class="phead">${crumbs('', [['/', 'Home'], ['explore.html', 'Hostel guide'], [null, 'Concert venues']])}
<span class="chip">Concert travellers</span>
<h1 style="margin-top:10px">Hostels near Singapore concert venues</h1>
<p class="lead">These evergreen pages help backpackers and concert travellers compare Hostel Connect listings near major Singapore venues. They use hostel locations and MRT notes from this guide, plus venue and station names from official venue pages.</p>
<p>No concert dates, ticket prices, artist names or reviews are listed here. Check the venue for the event you are attending.</p>
<div class="row" style="gap:8px"><a class="btn sun" href="explore.html">Open the hostel guide</a><a class="btn ghost" href="${HUB_AREAS}">Hostels by area</a></div></div>
<section class="sg-guide"><div class="grid g2">${venueCards}</div>
${notBooking()}</section></div>${tripEssentials()}`));
  files.push(HUB_VENUES);

  VENUES.forEach(v => {
    const ranked = HC.hostels.filter(h => h.lat != null && h.lng != null)
      .map(h => ({ h, km: haversineKm(v.lat, v.lng, h.lat, h.lng) }))
      .sort((a, b) => a.km - b.km);
    const closest = ranked.slice(0, 8);
    const unmapped = HC.hostels.filter(h => h.lat == null);
    const nearbyUnmapped = unmapped.filter(h => {
      if (v.slug === 'national-stadium' || v.slug === 'singapore-indoor-stadium') return h.area === 'Kallang' || /Kallang MRT/.test(h.mrt || '');
      if (v.slug === 'esplanade') return /Clarke Quay|Bugis|City Hall|Esplanade/.test((h.area || '') + ' ' + (h.mrt || ''));
      return false;
    });
    const cards = closest.map(({ h, km }) => hostelCard(h, esc, `<p class="small" style="margin:8px 0 0">About ${km.toFixed(1)} km in a straight line from the venue, using this listing's map coordinates.</p>`)).join('');
    const unmappedHtml = nearbyUnmapped.length
      ? `<h2>Listings without map coordinates</h2><p class="muted">These guide listings have no latitude and longitude on Hostel Connect, so they are not ranked by straight-line distance. They are included because their area or nearest MRT is relevant to this venue.</p><div class="grid g2">${nearbyUnmapped.map(h => hostelCard(h, esc)).join('')}</div>`
      : '';
    const title = `Hostels near ${v.name} | Hostel Connect`;
    const desc = `Closest Hostel Connect listings to ${v.name}, with MRT directions and hostel page links. Not a booking site.`;
    w(v.file, page({
      title, desc, file: v.file,
      ld: [
        bc([['', 'Hostel Connect'], ['explore.html', 'Hostel guide'], [HUB_VENUES, 'Concert venues'], [v.file, v.name]]),
        { '@context': 'https://schema.org', '@type': 'CollectionPage', name: `Hostels near ${v.name}`, description: desc, url: BASE + v.file },
        { '@context': 'https://schema.org', '@type': 'Place', name: v.name, address: v.address, geo: { '@type': 'GeoCoordinates', latitude: v.lat, longitude: v.lng } },
        { '@context': 'https://schema.org', '@type': 'ItemList', name: `Hostels near ${v.name}`, numberOfItems: closest.length, itemListElement: closest.map((x, i) => ({ '@type': 'ListItem', position: i + 1, url: BASE + 'h/' + x.h.slug + '.html', name: x.h.name })) },
      ],
      page: { name: 'landing-venue', app: true },
      cur: 'explore.html',
    }, `
<div class="wrap"><div class="phead">${crumbs('', [['/', 'Home'], ['explore.html', 'Hostel guide'], [HUB_VENUES, 'Concert venues'], [null, v.name]])}
<span class="chip">${esc(v.aka)}</span>
<h1 style="margin-top:10px">Hostels near ${esc(v.name)}</h1>
<p class="lead">${esc(v.note)}</p>
<p>${esc(v.name)} is at ${esc(v.address)}.</p>
<p>Venue and MRT details on this page come from the official venue site: <a href="${esc(v.source)}" target="_blank" rel="noopener">${esc(v.sourceName)}</a>.</p>
<div class="row" style="gap:8px"><a class="btn sun" href="#closest">Closest listed hostels</a><a class="btn ghost" href="${HUB_VENUES}">All concert venues</a></div></div>
<section class="sg-guide" aria-labelledby="mrt-h"><h2 id="mrt-h">How to get there by MRT</h2>
<ul>${v.mrt.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
<p class="muted">On event days, stations around a venue can be busier than usual. Arrive with time to spare.</p></section>
<section class="sg-guide" id="closest" aria-labelledby="near-h"><h2 id="near-h">Closest listed hostels</h2>
<p class="muted">Distances are straight-line kilometres from the venue coordinates published by OneMap to the listing coordinates in the Hostel Connect guide. They are not walking routes. Only listings with map coordinates are ranked.</p>
<div class="grid g2">${cards}</div>
${unmappedHtml}
${notBooking()}
<p class="dir-foot"><a href="${HUB_AREAS}">Hostels by area</a> · <a href="explore.html">Hostel guide</a></p></section></div>${tripEssentials()}`));
    files.push(v.file);
  });

  const capsules = HC.hostels.filter(isCapsule);
  const capsuleByArea = areas.map(a => {
    const hs = capsules.filter(h => h.area === a);
    if (!hs.length) return '';
    return `<h3 style="margin-top:22px"><a href="${AREA_FILE(a)}">${esc(a)}</a></h3><div class="grid g2">${hs.map(h => hostelCard(h, esc)).join('')}</div>`;
  }).join('');
  w(CAPSULE_FILE, page({
    title: 'Capsule Hostels in Singapore | Hostel Connect',
    desc: `Capsule, pod and capsule-hotel listings in the Hostel Connect Singapore guide, grouped by area. ${capsules.length} listings. Not a booking site.`,
    file: CAPSULE_FILE,
    ld: [
      bc([['', 'Hostel Connect'], ['explore.html', 'Hostel guide'], [CAPSULE_FILE, 'Capsule hostels']]),
      { '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'Capsule hostels in Singapore', description: 'Capsule and pod listings from the Hostel Connect Singapore guide.', url: BASE + CAPSULE_FILE },
      { '@context': 'https://schema.org', '@type': 'ItemList', name: 'Capsule and pod hostels in Singapore', numberOfItems: capsules.length, itemListElement: capsules.map((h, i) => ({ '@type': 'ListItem', position: i + 1, url: BASE + 'h/' + h.slug + '.html', name: h.name })) },
    ],
    page: { name: 'landing-capsule', app: true },
    cur: 'explore.html',
  }, `
<div class="wrap"><div class="phead">${crumbs('', [['/', 'Home'], ['explore.html', 'Hostel guide'], [null, 'Capsule hostels']])}
<span class="chip">Capsule and pod stays</span>
<h1 style="margin-top:10px">Capsule hostels in Singapore</h1>
<p class="lead">This page lists Hostel Connect guide entries whose name or short description mentions a capsule, pod or pods. It is a reading list for backpackers comparing compact stays, not a booking page.</p>
<p>${capsules.length} of ${HC.hostels.length} Singapore listings match that wording. Some mix pods with dorms or private rooms. Check each hostel page for the listing details already published on this site.</p>
<div class="row" style="gap:8px"><a class="btn sun" href="explore.html">Open the hostel guide</a><a class="btn ghost" href="${HUB_AREAS}">Hostels by area</a></div></div>
<section class="sg-guide">${capsuleByArea}
${notBooking()}</section></div>${tripEssentials()}`));
  files.push(CAPSULE_FILE);

  return { files, venues: VENUES, AREA_FILE, HUB_AREAS, HUB_VENUES, CAPSULE_FILE };
}

module.exports = { buildLandings, landingFiles, AREA_FILE, HUB_AREAS, HUB_VENUES, CAPSULE_FILE, VENUES };
