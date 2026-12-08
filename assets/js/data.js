/* Hostel Connect – DEMO data. Every person, post, photo and message below is fictional. */
(function(root){
const HC = {};
HC.base = 'https://ianjameslaird-gif.github.io/hostelconnect-site/';
HC.email = 'hello@lightboxasia.com';

/* Singapore hostels: name + area only, from public information. Not affiliated, no ratings, no prices. */
HC.hostels = [
 {slug:'beary-best-chinatown', name:'Beary Best! Hostel Chinatown', area:'Chinatown'},
 {slug:'the-bohemian', name:'The Bohemian', area:'Chinatown'},
 {slug:'backpackers-inn-chinatown', name:"Backpackers' Inn Chinatown", area:'Chinatown'},
 {slug:'rucksack-inn-temple-street', name:'Rucksack Inn Temple Street', area:'Chinatown'},
 {slug:'7-wonders-hostel-upper-dickson', name:'7 Wonders Hostel @ Upper Dickson', area:'Little India'},
 {slug:'g4-station-backpackers', name:'G4 Station Backpackers Hostel', area:'Little India'},
 {slug:'potato-boutique-hostel', name:'POTATO Boutique Hostel', area:'Little India'},
 {slug:'beary-best-kampong-glam', name:'Beary Best! Kampong Glam', area:'Kampong Glam'},
 {slug:'the-pod-beach-road', name:'The Pod @ Beach Road', area:'Kampong Glam'},
 {slug:'cube-boutique-capsule', name:'Cube Boutique Capsule Hotel', area:'Kampong Glam'},
 {slug:'bluewaters-pods-bugis', name:'Bluewaters Pods @ Bugis', area:'Bugis'},
 {slug:'vintage-inn', name:'Vintage Inn', area:'Clarke Quay'},
 {slug:'river-city-inn', name:'River City Inn', area:'Clarke Quay'},
 {slug:'betel-box-hostel', name:'Betel Box Backpacker Hostel', area:'Joo Chiat'},
 {slug:'rucksack-inn-lavender', name:'Rucksack Inn Lavender', area:'Lavender'},
 {slug:'capsulepod-aljunied', name:'CapsulePod @ Aljunied', area:'Geylang'}
];
HC.areas = ['Chinatown','Little India','Kampong Glam','Bugis','Clarke Quay','Joo Chiat','Lavender','Geylang'];
HC.areaBlurb = {
 'Chinatown':'Heritage streets, temples, hawker lunches and rooftop bars.',
 'Little India':'Colour, curry and 24-hour food courts, easy MRT access.',
 'Kampong Glam':'Street art, cafés and Arab Street shopping.',
 'Bugis':'Central, with malls, night markets and the MRT hub.',
 'Clarke Quay':'Riverside nightlife and walks to Marina Bay.',
 'Joo Chiat':'Peranakan shophouses, kaya toast and the east-coast breeze.',
 'Lavender':'Quiet, well connected and close to the city.',
 'Geylang':'Late-night food and a short ride to the centre.'
};
HC.cities = [
 {slug:'singapore', name:'Singapore', country:'Singapore', flag:'🇸🇬', status:'Launching first'},
 {slug:'bangkok', name:'Bangkok', country:'Thailand', flag:'🇹🇭', status:'Coming soon'},
 {slug:'kuala-lumpur', name:'Kuala Lumpur', country:'Malaysia', flag:'🇲🇾', status:'Coming soon'},
 {slug:'bali', name:'Bali', country:'Indonesia', flag:'🇮🇩', status:'Coming soon'},
 {slug:'hanoi', name:'Hanoi', country:'Vietnam', flag:'🇻🇳', status:'Coming soon'},
 {slug:'lisbon', name:'Lisbon', country:'Portugal', flag:'🇵🇹', status:'Coming soon'},
 {slug:'mexico-city', name:'Mexico City', country:'Mexico', flag:'🇲🇽', status:'Coming soon'},
 {slug:'sydney', name:'Sydney', country:'Australia', flag:'🇦🇺', status:'Coming soon'}
];

/* Fictional travellers. First names only. */
HC.people = [
 {id:'mia',  name:'Mia',   flag:'🇩🇪', from:'Germany',     age:'20s', skin:'#f2c9a0', hair:'#6b3e1d', style:0, bg:'#FFC93C', bio:'Gap year, first time in Asia. Will trade a good hawker tip for a board-game partner.', tags:['Food','Board games','Walks'], trips:['Thailand','Malaysia','Singapore']},
 {id:'kofi', name:'Kofi',  flag:'🇬🇭', from:'Ghana',       age:'20s', skin:'#8d5524', hair:'#16163A', style:1, bg:'#2EE6A6', bio:'Photographer on a long layover that became a week. Always up for sunrise walks.', tags:['Photography','Sunrise','Coffee'], trips:['Ghana','UAE','Singapore']},
 {id:'ana',  name:'Ana',   flag:'🇧🇷', from:'Brazil',      age:'30s', skin:'#c68642', hair:'#2b1a10', style:2, bg:'#FF6B9D', bio:'Remote designer. Running a small Sunday brunch crew. All welcome.', tags:['Brunch','Design','Yoga'], trips:['Brazil','Portugal','Singapore']},
 {id:'liam', name:'Liam',  flag:'🇮🇪', from:'Ireland',     age:'20s', skin:'#f6d5b8', hair:'#c4501f', style:3, bg:'#4CC9F0', bio:'Cyclist and quiz-night regular. Looking for a team of four.', tags:['Quiz','Cycling','Live music'], trips:['Vietnam','Cambodia','Singapore']},
 {id:'yuki', name:'Yuki',  flag:'🇯🇵', from:'Japan',       age:'20s', skin:'#f6d5b8', hair:'#16163A', style:2, bg:'#7C6BFF', bio:'Studying English and collecting café stamps. Happy to swap language tips.', tags:['Cafés','Languages','Anime'], trips:['Japan','Singapore']},
 {id:'omar', name:'Omar',  flag:'🇪🇬', from:'Egypt',       age:'30s', skin:'#c68642', hair:'#16163A', style:1, bg:'#FFC93C', bio:'Engineer between jobs, exploring on a budget. Cooks a mean shakshuka.', tags:['Cooking','History','Football'], trips:['Egypt','Indonesia','Singapore']},
 {id:'sofia',name:'Sofia', flag:'🇦🇷', from:'Argentina',   age:'20s', skin:'#e0ac82', hair:'#3b2314', style:0, bg:'#2EE6A6', bio:'Backpacking north to Japan. Sunset person, tango beginner.', tags:['Dancing','Sunsets','Street art'], trips:['Argentina','Thailand','Singapore']},
 {id:'jack', name:'Jack',  flag:'🇦🇺', from:'Australia',   age:'20s', skin:'#f2c9a0', hair:'#d9b46a', style:3, bg:'#FF6B9D', bio:'Surf kid out of water. Will join any plan that includes food.', tags:['Surfing','Food','Beach'], trips:['Australia','Bali','Singapore']},
 {id:'priya',name:'Priya', flag:'🇮🇳', from:'India',       age:'20s', skin:'#a8693a', hair:'#16163A', style:2, bg:'#4CC9F0', bio:'Solo travelling for the first time. Looking for safe, friendly plans.', tags:['Temples','Markets','Chai'], trips:['India','Singapore']},
 {id:'lars', name:'Lars',  flag:'🇸🇪', from:'Sweden',      age:'30s', skin:'#f6d5b8', hair:'#e8cf8c', style:1, bg:'#7C6BFF', bio:'Teacher on sabbatical. Keen hiker, terrible at karaoke (so, of course, keen).', tags:['Hiking','Karaoke','Museums'], trips:['Sweden','Nepal','Singapore']},
 {id:'chloe',name:'Chloe', flag:'🇨🇦', from:'Canada',      age:'20s', skin:'#f2c9a0', hair:'#8a4b2a', style:0, bg:'#FFC93C', bio:'Starting a travel zine. Collecting stories from people I meet.', tags:['Writing','Zines','Coffee'], trips:['Canada','Japan','Singapore']},
 {id:'tariq',name:'Tariq', flag:'🇬🇧', from:'UK',          age:'20s', skin:'#a8693a', hair:'#16163A', style:3, bg:'#2EE6A6', bio:'Foodie. Currently ranking every laksa in the city.', tags:['Laksa','Running','Photography'], trips:['UK','Malaysia','Singapore']}
];
HC.person = id => HC.people.find(p=>p.id===id);
HC.hostel = slug => HC.hostels.find(h=>h.slug===slug);

/* Which demo travellers are "here" at each hostel (deterministic, fictional) */
HC.here = {};
HC.hostels.forEach((h,i)=>{
  const n = 5 + (i % 4);
  HC.here[h.slug] = Array.from({length:n},(_,k)=>HC.people[(i*3 + k*2) % HC.people.length].id)
    .filter((v,j,a)=>a.indexOf(v)===j);
});

HC.scenes = [
 {id:'skyline', alt:'Illustration: skyline at dusk', cap:'Dusk over the bay'},
 {id:'shophouses', alt:'Illustration: colourful shophouses', cap:'Shophouse colours'},
 {id:'gardens', alt:'Illustration: glowing garden trees', cap:'Garden lights'},
 {id:'hawker', alt:'Illustration: hawker stalls', cap:'Hawker night'},
 {id:'rooftop', alt:'Illustration: friends on a rooftop', cap:'Rooftop crew'},
 {id:'river', alt:'Illustration: river boat at sunset', cap:'River sunset'},
 {id:'beach', alt:'Illustration: palm tree and umbrella', cap:'Beach day'},
 {id:'commonroom', alt:'Illustration: shared dinner', cap:'Common-room dinner'}
];

HC.types = {food:'Food', night:'Nightlife', outdoors:'Outdoors', culture:'Culture', chill:'Chill', games:'Games'};
HC.typeEmoji = {food:'🍜', night:'🎤', outdoors:'🚶', culture:'🏮', chill:'☕', games:'🎲'};

/* Seeded ideas / meetups (demo). 'when' is a relative label so the demo never looks stale. */
HC.ideas = [
 {id:'i1', hostel:'beary-best-chinatown', by:'mia',  type:'food',     title:'Chinatown hawker crawl', when:'Tonight · 7:30 pm', where:'Meet in the lobby', desc:'Three stalls, small plates, split the bill. Veggie friendly.', going:['mia','kofi','yuki']},
 {id:'i2', hostel:'beary-best-chinatown', by:'liam', type:'games',    title:'Team quiz night', when:'Tomorrow · 8:00 pm', where:'Common room', desc:'Need two more for a team of four. No Googling.', going:['liam','tariq']},
 {id:'i3', hostel:'g4-station-backpackers', by:'ana', type:'chill',   title:'Sunday brunch crew', when:'Sun · 10:30 am', where:'Café around the corner', desc:'Slow brunch, laptops banned for an hour.', going:['ana','chloe','priya','omar']},
 {id:'i4', hostel:'the-pod-beach-road', by:'kofi', type:'outdoors', title:'Sunrise walk and photos', when:'Tomorrow · 6:00 am', where:'Front desk', desc:'Bring a camera or a phone. All levels. Coffee after.', going:['kofi','sofia']},
 {id:'i5', hostel:'betel-box-hostel', by:'tariq', type:'food',     title:'Laksa ranking, round 3', when:'Wed · 1:00 pm', where:'Meet outside', desc:'We taste, we score, we argue. Join the panel.', going:['tariq','jack','lars']},
 {id:'i6', hostel:'vintage-inn', by:'lars', type:'night',          title:'Karaoke (bad singers welcome)', when:'Fri · 9:00 pm', where:'Walk from the hostel', desc:'Group booking. Pay for your own drinks.', going:['lars','sofia','jack']},
 {id:'i7', hostel:'the-bohemian', by:'yuki', type:'culture',      title:'Temple and tea afternoon', when:'Thu · 3:00 pm', where:'Lobby', desc:'Short walk, quiet conversation, tea tasting.', going:['yuki','priya']},
 {id:'i8', hostel:'rucksack-inn-lavender', by:'omar', type:'food', title:'Cook-along: shakshuka night', when:'Sat · 6:30 pm', where:'Hostel kitchen (if allowed)', desc:'Bring a vegetable. Ask reception about kitchen rules first.', going:['omar','mia']},
 {id:'i9', hostel:'7-wonders-hostel-upper-dickson', by:'chloe', type:'chill', title:'Zine swap and story circle', when:'Tomorrow · 5:00 pm', where:'Common room', desc:'Share a travel story in 2 minutes. Pens provided.', going:['chloe','ana']},
 {id:'i10',hostel:'bluewaters-pods-bugis', by:'jack', type:'outdoors', title:'Bike the park connector', when:'Sat · 7:00 am', where:'Meet at the entrance', desc:'Easy pace. Bring water, rent bikes on the day.', going:['jack','liam']},
 {id:'i11',hostel:'cube-boutique-capsule', by:'sofia', type:'culture', title:'Street art walk in Kampong Glam', when:'Sun · 4:00 pm', where:'Outside', desc:'I have a map of murals. Beginners welcome.', going:['sofia','kofi','chloe']},
 {id:'i12',hostel:'river-city-inn', by:'priya', type:'games', title:'Board game hour', when:'Tonight · 8:30 pm', where:'Lounge', desc:'Bring a game or just show up and learn one.', going:['priya','mia','omar']}
];

/* Seeded group chats (demo) */
HC.chatSeed = hostel => {
  const here = HC.here[hostel] || HC.people.slice(0,5).map(p=>p.id);
  const lines = [
    ['Hi everyone, just checked in. Anyone eating nearby tonight?'],
    ['Yes! There is a good hawker centre five minutes away. Meet at the lobby at 7:30?'],
    ['I am in. Can someone share a vegetarian option?'],
    ['Stall number one has a great veggie plate. I will show you.'],
    ['Count me in too. First time here, so happy to follow someone who knows the way.'],
    ['Perfect. Lobby at 7:30, bring small change.']
  ];
  return lines.map((l,i)=>({id:'s'+i, by: here[i % here.length], text:l[0], t:'Demo · '+(5+i*3)+' min ago'}));
};

HC.dmSeed = [
 {with:'mia',  msgs:[{me:false,text:'Hi! Saw you are at the same hostel. Are you joining the hawker crawl tonight?'},{me:true,text:'Yes, I am in. See you in the lobby at 7:30.'},{me:false,text:'Great, I will save you a seat.'}]},
 {with:'kofi', msgs:[{me:false,text:'Fancy a sunrise walk tomorrow? I know a quiet spot for photos.'}]},
 {with:'ana',  msgs:[{me:false,text:'Welcome to the brunch crew. Sunday at 10:30, details on the board.'},{me:true,text:'Thanks, I will be there.'}]}
];

HC.faq = [
 ['Is Hostel Connect a booking site?','No. Hostel Connect is not a booking platform and does not take payments. It is a social network for people staying in hostels. You book your bed wherever you like, then use Hostel Connect to meet the people around you.'],
 ['Who can use it?','Travellers aged 18 and over who are staying in, or about to stay in, a hostel. You use your first name only and your exact room is never shown.'],
 ['Is it live?','Not yet. This is a clickable prototype with fictional demo people, posts and photos. We are launching in Singapore first, then building out city by city.'],
 ['How do I check in to a hostel?','You pick the hostel you are staying at and confirm your stay. Check-in is yours to control. You can hide yourself at any time, and nobody sees your room number.'],
 ['How is my safety protected?','Everyone is 18+, only first names are shown, rooms are hidden and every profile, photo and message has Report and Block. Our community guidelines set out what is not allowed, and reports are reviewed by people.'],
 ['Which hostels are on it?','Hostels listed in the prototype are real Singapore hostels shown by name and area only, from public information, so we can show how city pages will work. They are not partners and have not endorsed Hostel Connect.'],
 ['Does it cost anything?','The prototype is free. We have not set pricing for the live version and we will always say clearly what is free.'],
 ['Is Hostel Connect available outside Singapore?','Not yet. The plan is global. Singapore comes first, followed by other major backpacker cities. Join the waitlist and tell us where you are heading.']
];

/* Avatar: small illustrated face as an SVG data URI */
HC.avatar = (p, size) => {
  if (!p) return '';
  const hairs = [
    `<path d="M20 52 Q18 18 50 16 Q82 18 80 52 Q70 34 50 34 Q30 34 20 52Z" fill="${p.hair}"/><path d="M20 50 q-4 24 6 34 q2 -16 8 -30z M80 50 q4 24 -6 34 q-2 -16 -8 -30z" fill="${p.hair}"/>`,
    `<path d="M22 46 Q20 16 50 15 Q80 16 78 46 Q68 30 50 30 Q32 30 22 46Z" fill="${p.hair}"/>`,
    `<path d="M20 56 Q14 14 50 14 Q86 14 80 56 Q76 30 50 32 Q24 30 20 56Z" fill="${p.hair}"/><circle cx="50" cy="12" r="10" fill="${p.hair}"/>`,
    `<path d="M22 44 Q24 14 50 16 Q76 14 78 44 Q62 22 22 44Z" fill="${p.hair}"/>`
  ];
  const s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="${p.bg}"/><path d="M12 104 Q14 70 50 68 Q86 70 88 104Z" fill="#16163A" opacity=".85"/><rect x="43" y="56" width="14" height="14" fill="${p.skin}"/><ellipse cx="50" cy="44" rx="22" ry="25" fill="${p.skin}"/>${hairs[p.style%4]}<circle cx="42" cy="46" r="2.6" fill="#16163A"/><circle cx="58" cy="46" r="2.6" fill="#16163A"/><path d="M42 56 Q50 63 58 56" stroke="#16163A" stroke-width="2.6" fill="none" stroke-linecap="round"/></svg>`;
  return 'data:image/svg+xml;utf8,' + encodeURIComponent(s);
};

if (typeof module !== 'undefined' && module.exports) module.exports = HC; else root.HC = HC;
})(typeof window !== 'undefined' ? window : globalThis);
