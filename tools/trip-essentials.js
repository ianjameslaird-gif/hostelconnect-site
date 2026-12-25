// "Plan your Singapore trip" partner-links section (Travelpayouts, project 622342, marker 827318).
// Affiliate links only: Hostel Connect does not take bookings and shows no prices here.
'use strict';

const REL = 'sponsored nofollow noopener noreferrer';

const LINKS = [
  { brand: 'Klook', label: 'Singapore tours &amp; attractions', icon: '🎟️', bg: '#FFE2D2', href: 'https://klook.tpo.lu/D4iNl7gL' },
  { brand: 'Kiwi.com', label: 'Flights to Singapore', icon: '✈️', bg: '#D9F3FC', href: 'https://tp.media/click?shmarker=827318&amp;promo_id=3673&amp;source_type=link&amp;type=click&amp;campaign_id=111' },
  { brand: 'Welcome Pickups', label: 'Changi Airport pickup', icon: '🚖', bg: '#DDF9EE', href: 'https://tpo.lu/agEEln6H' },
  { brand: 'Kiwitaxi', label: 'Airport &amp; city transfers', icon: '🚐', bg: '#FFF1C2', href: 'https://kiwitaxi.tpo.lu/GwOYACpm' },
];

function tripEssentials() {
  const cards = LINKS.map(l => `<a class="card trip-card" href="${l.href}" target="_blank" rel="${REL}"><span class="icon-blob" style="background:${l.bg}" aria-hidden="true">${l.icon}</span><span class="trip-txt"><b>${l.brand}</b><span class="muted small">${l.label}</span></span><span class="trip-arrow" aria-hidden="true">↗</span></a>`).join('\n');
  return `
<section class="trip-ess" aria-labelledby="trip-ess-h"><div class="wrap">
<span class="eyebrow">Trip essentials</span><h2 id="trip-ess-h">Plan your Singapore trip</h2>
<p class="muted" style="max-width:42em">Tours, flights and airport transfers from our partners. Hostel Connect does not take bookings.</p>
<div class="trip-grid">
${cards}
</div>
<p class="small muted trip-disc">Partner links: we may earn a small commission at no extra cost to you.</p>
</div></section>`;
}

module.exports = { tripEssentials, LINKS };
