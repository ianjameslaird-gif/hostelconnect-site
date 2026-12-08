const fs=require('fs');
const out='assets/scenes/';
const svg=(id,title,body,defs='')=>fs.writeFileSync(out+id+'.svg',`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" role="img" aria-label="${title}"><title>${title}</title><defs>${defs}</defs>${body}</svg>`);
const grad=(id,stops,v=true)=>`<linearGradient id="${id}" x1="0" y1="0" x2="${v?0:1}" y2="${v?1:0}">${stops.map(([o,c])=>`<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient>`;
const rnd=(()=>{let s=7;return()=>(s=(s*16807)%2147483647)/2147483647})();
const stars=n=>Array.from({length:n},()=>`<circle cx="${rnd()*800|0}" cy="${rnd()*260|0}" r="${(rnd()*1.6+.4).toFixed(1)}" fill="#fff" opacity="${(rnd()*.6+.3).toFixed(2)}"/>`).join('');
// 1 skyline at dusk
{let b='';const xs=[40,110,170,250,330,560,620,690];xs.forEach((x,i)=>{const h=120+((i*83)%140);b+=`<rect x="${x}" y="${420-h}" width="${50+(i%3)*14}" height="${h}" fill="#2a2a5e"/>`+Array.from({length:6},(_,k)=>`<rect x="${x+8}" y="${420-h+12+k*20}" width="8" height="8" fill="#FFC93C" opacity=".7"/>`).join('')});
 b=`<rect width="800" height="600" fill="url(#g)"/><circle cx="560" cy="200" r="70" fill="#FFC93C" opacity=".9"/>${stars(25)}`+b+
 `<g fill="#1c1c47"><rect x="400" y="260" width="22" height="160"/><rect x="450" y="260" width="22" height="160"/><rect x="500" y="260" width="22" height="160"/><path d="M385 255 h150 l-10 -14 h-130z"/><ellipse cx="460" cy="238" rx="90" ry="6"/></g><rect y="420" width="800" height="180" fill="url(#w)"/>`+
 Array.from({length:14},(_,i)=>`<rect x="${60+i*52}" y="${440+(i%4)*30}" width="${30+(i%3)*14}" height="3" rx="1.5" fill="#FFC93C" opacity=".5"/>`).join('');
 svg('skyline','Illustration of a city skyline at dusk',b,grad('g',[[0,'#3b2f9e'],[.55,'#FF6B9D'],[1,'#FFC93C']])+grad('w',[[0,'#3b2f9e'],[1,'#16163A']]));}
// 2 shophouses
{const cols=['#FF6B9D','#FFC93C','#2EE6A6','#7C6BFF','#4CC9F0'];let b='<rect width="800" height="600" fill="#CFE9FF"/><circle cx="130" cy="110" r="46" fill="#FFF3B0"/>';
 for(let i=0;i<5;i++){const x=20+i*150,c=cols[i];b+=`<rect x="${x}" y="190" width="140" height="330" fill="${c}"/><path d="M${x} 190 q70 -50 140 0z" fill="${c}" opacity=".8"/><rect x="${x+14}" y="220" width="46" height="70" rx="23" fill="#fff" opacity=".9"/><rect x="${x+80}" y="220" width="46" height="70" rx="23" fill="#fff" opacity=".9"/><rect x="${x+14}" y="320" width="46" height="70" rx="23" fill="#16163A" opacity=".75"/><rect x="${x+80}" y="320" width="46" height="70" rx="23" fill="#fff" opacity=".9"/><rect x="${x+30}" y="430" width="80" height="90" rx="40 40 0 0" fill="#16163A" opacity=".8"/>`}
 b+='<rect y="520" width="800" height="80" fill="#8E8EA9"/><path d="M0 560h800" stroke="#fff" stroke-dasharray="40 30" stroke-width="5"/>';svg('shophouses','Illustration of colourful shophouses',b);}
// 3 supertrees garden
{let b='<rect width="800" height="600" fill="url(#g)"/>'+stars(40);[[180,150,1],[420,100,1.25],[640,170,.9]].forEach(([x,y,s])=>{b+=`<g transform="translate(${x} ${y}) scale(${s})"><path d="M-8 440 L0 120 L8 440z" fill="#4a3b8f"/><ellipse cx="0" cy="110" rx="110" ry="42" fill="#2EE6A6"/><ellipse cx="0" cy="104" rx="90" ry="30" fill="#7CF5C8"/>${Array.from({length:7},(_,i)=>`<circle cx="${-75+i*25}" cy="${120+Math.sin(i)*6}" r="5" fill="#FF6B9D"/>`).join('')}</g>`});
 b+='<rect y="500" width="800" height="100" fill="#1b6b5a"/><ellipse cx="400" cy="520" rx="420" ry="30" fill="#2EE6A6" opacity=".5"/>';svg('gardens','Illustration of giant glowing garden trees at night',b,grad('g',[[0,'#16163A'],[1,'#5B4BFF']]));}
// 4 hawker
{let b='<rect width="800" height="600" fill="#FFE8C2"/><rect y="0" width="800" height="150" fill="#FF6B9D"/>'+Array.from({length:12},(_,i)=>`<path d="M${i*70} 150 q35 40 70 0z" fill="${i%2?'#fff':'#FFC93C'}"/>`).join('');
 [[50,'#2EE6A6'],[290,'#7C6BFF'],[530,'#FFC93C']].forEach(([x,c])=>{b+=`<rect x="${x}" y="260" width="220" height="220" rx="10" fill="${c}"/><rect x="${x}" y="260" width="220" height="40" rx="10" fill="#16163A" opacity=".2"/><rect x="${x+20}" y="330" width="180" height="20" fill="#fff" opacity=".85"/><ellipse cx="${x+60}" cy="330" rx="34" ry="10" fill="#fff"/><path d="M${x+30} 330 q30 28 60 0z" fill="#ff8a3d"/><ellipse cx="${x+150}" cy="326" rx="30" ry="9" fill="#fff"/><path d="M${x+122} 326 q28 24 56 0z" fill="#e9564b"/>`});
 b+=Array.from({length:7},(_,i)=>`<g><line x1="${60+i*115}" y1="150" x2="${60+i*115}" y2="190" stroke="#16163A"/><circle cx="${60+i*115}" cy="205" r="16" fill="#e9564b"/><rect x="${52+i*115}" y="190" width="16" height="6" fill="#FFC93C"/></g>`).join('')+'<rect y="480" width="800" height="120" fill="#c9a77a"/><g fill="#16163A" opacity=".18"><rect x="40" y="520" width="200" height="12"/><rect x="320" y="540" width="200" height="12"/><rect x="560" y="520" width="200" height="12"/></g>';svg('hawker','Illustration of hawker food stalls with lanterns',b);}
// 5 rooftop night
{let b='<rect width="800" height="600" fill="url(#g)"/>'+stars(50)+'<circle cx="640" cy="120" r="44" fill="#FFF3B0"/>';
 b+='<path d="M0 500 L0 360 L120 330 L240 370 L330 320 L470 380 L600 340 L800 380 L800 500z" fill="#2a2a5e"/>';
 b+=Array.from({length:14},(_,i)=>`<circle cx="${30+i*55}" cy="${150+Math.sin(i*.9)*22}" r="7" fill="${['#FFC93C','#FF6B9D','#2EE6A6'][i%3]}"/>`).join('')+'<path d="M0 150 Q30 170 60 150 T120 150" fill="none"/>'+
 '<path d="M30 150 Q400 230 770 150" stroke="#fff" stroke-opacity=".5" fill="none" stroke-width="2"/>';
 b+='<rect y="480" width="800" height="120" fill="#16163A"/>'+[[160,'#FF6B9D'],[300,'#2EE6A6'],[440,'#FFC93C'],[580,'#7C6BFF']].map(([x,c])=>`<g><circle cx="${x}" cy="400" r="26" fill="#f2c9a0"/><path d="M${x-26} 396 a26 26 0 0 1 52 0z" fill="#16163A"/><rect x="${x-34}" y="428" width="68" height="70" rx="24" fill="${c}"/></g>`).join('');
 svg('rooftop','Illustration of friends on a rooftop at night under string lights',b,grad('g',[[0,'#16163A'],[1,'#7C6BFF']]));}
// 6 river boats
{let b='<rect width="800" height="600" fill="url(#g)"/><circle cx="400" cy="250" r="90" fill="#FFF3B0" opacity=".9"/><rect y="330" width="800" height="270" fill="#3a8ee8"/>';
 b+=Array.from({length:9},(_,i)=>`<rect x="${20+i*90}" y="${250-(i*47%70)}" width="60" height="${80+(i*47%70)}" fill="#7C6BFF" opacity=".7"/>`).join('')+'<rect y="330" width="800" height="270" fill="#3a8ee8"/>';
 b+=Array.from({length:10},(_,i)=>`<path d="M${i*85} ${360+(i%5)*45} q20 -10 40 0 t40 0" stroke="#fff" stroke-opacity=".5" fill="none" stroke-width="3"/>`).join('');
 b+='<g transform="translate(300 380)"><path d="M0 40 h200 l-24 40 h-152z" fill="#FF6B9D"/><rect x="40" y="0" width="110" height="40" rx="8" fill="#fff"/><rect x="52" y="10" width="20" height="20" fill="#CFE9FF"/><rect x="82" y="10" width="20" height="20" fill="#CFE9FF"/><rect x="112" y="10" width="20" height="20" fill="#CFE9FF"/></g>';
 svg('river','Illustration of a river boat at sunset',b,grad('g',[[0,'#FFC93C'],[1,'#FF6B9D']]));}
// 7 beach
{let b='<rect width="800" height="600" fill="url(#g)"/><circle cx="600" cy="170" r="70" fill="#FFF3B0"/><rect y="330" width="800" height="120" fill="#4CC9F0"/><rect y="440" width="800" height="160" fill="#FFE2A8"/>';
 b+=`<path d="M0 440 q100 -24 200 0 t200 0 t200 0 t200 0 v14 h-800z" fill="#fff" opacity=".8"/>`;
 b+='<g transform="translate(180 470)"><path d="M0 0 q-14 -150 20 -250" stroke="#7a4a21" stroke-width="14" fill="none" stroke-linecap="round"/>'+[-70,-35,0,35,70].map(a=>`<path d="M20 -250 q${a*1.4} -50 ${a*2.4} ${40+Math.abs(a)*.4}" stroke="#14b86a" stroke-width="12" fill="none" stroke-linecap="round"/>`).join('')+'</g>';
 b+='<g transform="translate(520 470)"><rect x="-4" y="-120" width="8" height="120" fill="#16163A"/><path d="M-90 -110 a90 70 0 0 1 180 0z" fill="#FF6B9D"/><path d="M-30 -110 a30 70 0 0 1 60 0z" fill="#fff" opacity=".85"/><ellipse cx="0" cy="14" rx="100" ry="10" fill="#16163A" opacity=".1"/></g>';
 svg('beach','Illustration of a palm tree and beach umbrella',b,grad('g',[[0,'#8ae6ff'],[1,'#FFE8C2']]));}
// 8 common room
{let b='<rect width="800" height="600" fill="#FFF1D6"/><rect y="430" width="800" height="170" fill="#E8B974"/><rect x="60" y="60" width="200" height="140" rx="12" fill="#CFE9FF" stroke="#16163A" stroke-width="6"/><path d="M60 200 l70 -80 50 50 30 -30 50 60z" fill="#2EE6A6"/><circle cx="200" cy="100" r="20" fill="#FFC93C"/>';
 b+='<rect x="300" y="260" width="440" height="40" rx="14" fill="#7C6BFF"/><rect x="330" y="300" width="14" height="130" fill="#16163A"/><rect x="690" y="300" width="14" height="130" fill="#16163A"/>';
 b+=[[360,'#FF6B9D'],[470,'#2EE6A6'],[580,'#FFC93C'],[680,'#4CC9F0']].map(([x,c],i)=>`<g><circle cx="${x}" cy="200" r="30" fill="${['#f2c9a0','#c68642','#8d5524','#f6d5b8'][i]}"/><path d="M${x-30} 195 a30 30 0 0 1 60 0z" fill="#16163A"/><rect x="${x-34}" y="232" width="68" height="40" rx="20" fill="${c}"/></g>`).join('');
 b+='<ellipse cx="520" cy="262" rx="40" ry="8" fill="#fff"/><ellipse cx="640" cy="262" rx="30" ry="7" fill="#e9564b"/>';
 b+='<path d="M80 450 h120 v90 h-120z" fill="#FF6B9D"/><path d="M80 450 q60 -60 120 0z" fill="#FF6B9D"/>';svg('commonroom','Illustration of travellers sharing a meal in a hostel common room',b);}
console.log('scenes ok');
