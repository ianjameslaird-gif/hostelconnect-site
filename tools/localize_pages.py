#!/usr/bin/env python3
"""Generate /zh /ko /id /vi /th mirrors by translating the CURRENT English pages
in place (same DOM, same classes, same components), so layout/CSS stay identical.
Called by tools/build-i18n.js. Never modifies English pages."""
import json, os, re, sys, copy
from bs4 import BeautifulSoup, NavigableString, Comment

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.dirname(HERE)
sys.path.insert(0, os.path.join(HERE, 'i18n'))
from keymap import K  # noqa
from landings_i18n import S as LANDING_S, AREA_BLURB, PAGE_META, VENUE_TITLES

DOMAIN = 'https://hostelconnect.org'
# Exact Travelpayouts Drive snippet. BeautifulSoup rewrites attributes, so restore
# this verbatim after serialization.
DRIVE_SNIPPET = '''<script nowprocket data-noptimize="1" data-cfasync="false" data-wpfc-render="false" seraph-accel-crit="1" data-no-defer="1" data-cmp-ab="2">
  (function () {
      var script = document.createElement("script");
      script.async = 1;
      script.setAttribute("data-cmp-ab","2");
      script.src = 'https://tp-em.com/NjIyMzQy.js?t=622342';
      document.head.appendChild(script);
  })();
</script>'''
DRIVE_SNIPPET_RE = re.compile(
    r'<script\b[^>]*\bnowprocket\b[^>]*>[\s\S]*?tp-em\.com/NjIyMzQy\.js\?t=622342[\s\S]*?</script>\n?',
    re.I,
)
LANGS = [
  dict(code='zh', lang='zh-Hans', hreflang='zh-Hans', og='zh_CN', short='中文'),
  dict(code='ko', lang='ko', hreflang='ko', og='ko_KR', short='한국어'),
  dict(code='id', lang='id', hreflang='id', og='id_ID', short='ID'),
  dict(code='vi', lang='vi', hreflang='vi', og='vi_VN', short='VI'),
  dict(code='th', lang='th', hreflang='th', og='th_TH', short='ไทย'),
]
ALL = [dict(code='en', prefix='', lang='en', hreflang='en', og='en_US', label='English', short='EN')] + \
      [dict(L, prefix=L['code'], label=json.load(open(os.path.join(HERE,'i18n',L['code']+'.json'),encoding='utf-8'))['meta']['label']) for L in LANGS]

ROOT_PAGES = ['index.html','explore.html','shopping-guide.html','stories.html','meetups.html',
              'guidelines.html','account.html','member.html','privacy.html','terms.html']
HOSTELS = sorted('h/'+f for f in os.listdir(os.path.join(SITE,'h')) if f.endswith('.html'))
LANDING_PAGES = sorted(
    f for f in os.listdir(SITE)
    if f.endswith('.html') and (
        f.startswith('hostels-in-') or f.startswith('hostels-near-')
        or f in ('singapore-hostel-areas.html', 'capsule-hostels-singapore.html')
    )
)
PAGES = ROOT_PAGES + LANDING_PAGES + HOSTELS

norm = lambda s: re.sub(r'\s+', ' ', s).strip()

def get(d, path):
    cur = d
    for p in path.split('.'):
        if isinstance(cur, list): cur = cur[int(p)]
        else: cur = cur[p]
    return cur

SG = {'zh':'新加坡','ko':'싱가포르','id':'Singapura','vi':'Singapore','th':'สิงคโปร์'}
ABOUT_M = {'zh':'约 {n} 米','ko':'약 {n}m','id':'sekitar {n} m','vi':'cách khoảng {n} m','th':'ประมาณ {n} ม.'}
ABOUT_WALK = {'zh':'步行约 5 分钟','ko':'도보 약 5분','id':'sekitar 5 menit jalan kaki','vi':'đi bộ khoảng 5 phút','th':'เดินประมาณ 5 นาที'}
REVIEWS = {'zh':'{n} 条评价','ko':'리뷰 {n}개','id':'{n} ulasan','vi':'{n} đánh giá','th':'{n} รีวิว'}
NOPHOTO = {'zh':'{name}（暂无照片）','ko':'{name}(사진 없음)','id':'{name} (belum ada foto)','vi':'{name} (chưa có ảnh)','th':'{name} (ยังไม่มีรูป)'}

def area_label(area, tr, lang):
    return (tr.get('areas') or {}).get(area, area)

def venue_label(name, lang):
    return (VENUE_TITLES.get(name) or {}).get(lang, name)

def landing_translate(text, tr, lang):
    if text in LANDING_S:
        return LANDING_S[text][lang]
    EN_BLURB = {
        'Heritage streets, temples, hawker lunches and rooftop bars.': 'Chinatown',
        'Riverside nightlife and walks to Marina Bay, including Boat Quay.': 'Clarke Quay',
        'Colour, curry and 24-hour food courts, easy MRT access.': 'Little India',
        'Cafés, old shophouses and late-night food near Farrer Park.': 'Jalan Besar',
        'Quiet, well connected and close to the city, around Tyrwhitt Road and Bendemeer.': 'Lavender',
        'Street art, cafés and Arab Street shopping.': 'Kampong Glam',
        'Central, with malls, night markets and the MRT hub.': 'Bugis',
        'Riverside neighbourhood a short hop from the city centre.': 'Kallang',
        'Late-night food and a short ride to the centre.': 'Geylang',
        'Peranakan shophouses, kaya toast and the east-coast breeze.': 'Joo Chiat',
        "Shopping belt with Somerset's cafés and nightlife.": 'Orchard',
        'Art-deco estate, indie cafés and a famous market.': 'Tiong Bahru',
    }
    if text in EN_BLURB:
        return AREA_BLURB[EN_BLURB[text]][lang]
    areas = tr.get('areas') or {}
    if text in areas:
        return areas[text]
    m = re.fullmatch(r'(\d+) hostels?', text)
    if m:
        n = m.group(1)
        return {
            'zh': f'{n} 家青旅', 'ko': f'호스텔 {n}곳', 'id': f'{n} hostel',
            'vi': f'{n} hostel', 'th': f'โฮสเทล {n} แห่ง',
        }[lang]
    m = re.fullmatch(r'Hostels in (.+), Singapore', text)
    if m:
        area = area_label(m.group(1), tr, lang)
        return {
            'zh': f'新加坡{area}的青旅', 'ko': f'싱가포르 {area} 호스텔', 'id': f'Hostel di {area}, Singapura',
            'vi': f'Hostel tại {area}, Singapore', 'th': f'โฮสเทลย่าน{area} สิงคโปร์',
        }[lang]
    m = re.fullmatch(r'Hostels in (.+)', text)
    if m:
        area = area_label(m.group(1), tr, lang)
        return {
            'zh': f'{area}的青旅', 'ko': f'{area} 호스텔', 'id': f'Hostel di {area}',
            'vi': f'Hostel tại {area}', 'th': f'โฮสเทลในย่าน{area}',
        }[lang]
    m = re.fullmatch(r'Hostels near (.+)', text)
    if m and m.group(1) != 'concert venues':
        venue = venue_label(m.group(1), lang)
        return {
            'zh': f'{venue}附近的青旅', 'ko': f'{venue} 근처 호스텔', 'id': f'Hostel dekat {venue}',
            'vi': f'Hostel gần {venue}', 'th': f'โฮสเทลใกล้{venue}',
        }[lang]
    m = re.fullmatch(r'(.+) · Singapore', text)
    if m and m.group(1) in areas:
        return f"{area_label(m.group(1), tr, lang)} · {SG[lang]}"
    m = re.fullmatch(r'(\d+) hostels? in the guide (?:is|are) grouped in (.+)\. Nearest MRT stations named on these listings: (.+)\.', text)
    if m:
        n, area, stations = m.group(1), area_label(m.group(2), tr, lang), m.group(3)
        return {
            'zh': f'指南中有 {n} 家青旅归在{area}。这些列表写明的最近地铁站：{stations}。',
            'ko': f'가이드에서 호스텔 {n}곳이 {area}로 묶여 있습니다. 이 목록에 적힌 가까운 MRT: {stations}.',
            'id': f'{n} hostel di panduan dikelompokkan di {area}. Stasiun MRT terdekat yang disebut pada listing ini: {stations}.',
            'vi': f'{n} hostel trong cẩm nang được nhóm tại {area}. Ga MRT gần nhất được nêu trên các listing này: {stations}.',
            'th': f'มีโฮสเทล {n} แห่งในคู่มือที่จัดอยู่ในย่าน{area} สถานี MRT ที่ใกล้ที่สุดตามรายการเหล่านี้: {stations}',
        }[lang]
    m = re.fullmatch(r'MRT named on listings: (.+)', text)
    if m:
        return {
            'zh': f'列表写明的地铁：{m.group(1)}', 'ko': f'목록에 적힌 MRT: {m.group(1)}',
            'id': f'MRT yang disebut pada listing: {m.group(1)}', 'vi': f'MRT được nêu trên listing: {m.group(1)}',
            'th': f'MRT ที่ระบุในรายการ: {m.group(1)}',
        }[lang]
    m = re.fullmatch(r'About ([\d.]+) km in a straight line from the venue, using this listing\'s map coordinates\.', text)
    if m:
        n = m.group(1)
        return {
            'zh': f'按该列表的地图坐标，距场馆直线约 {n} 公里。',
            'ko': f'이 목록의 지도 좌표 기준, 공연장까지 직선 약 {n}km.',
            'id': f'Sekitar {n} km garis lurus dari venue, memakai koordinat peta listing ini.',
            'vi': f'Khoảng {n} km đường thẳng từ địa điểm, theo tọa độ bản đồ của listing này.',
            'th': f'ประมาณ {n} กม. เส้นตรงจากสถานที่ ตามพิกัดแผนที่ของรายการนี้',
        }[lang]
    m = re.fullmatch(r'(.+) is at (.+)\.', text)
    if m and m.group(1) in VENUE_TITLES:
        venue = venue_label(m.group(1), lang)
        return {
            'zh': f'{venue}位于 {m.group(2)}。',
            'ko': f'{venue} 주소는 {m.group(2)}입니다.',
            'id': f'{venue} berada di {m.group(2)}.',
            'vi': f'{venue} ở {m.group(2)}.',
            'th': f'{venue} ตั้งอยู่ที่ {m.group(2)}',
        }[lang]
    if text in VENUE_TITLES:
        return venue_label(text, lang)
    m = re.fullmatch(r'(\d+) hostels? in (.+), Singapore\. (.+) Not a booking site\.', text)
    if m:
        area_en = m.group(2)
        area = area_label(area_en, tr, lang)
        blurb = AREA_BLURB.get(area_en, {}).get(lang, m.group(3).strip())
        return {
            'zh': f'新加坡{area}的青旅列表。{blurb}非订房网站。',
            'ko': f'싱가포르 {area} 호스텔 목록. {blurb} 예약 사이트 아님.',
            'id': f'Hostel di {area}, Singapura. {blurb} Bukan situs pemesanan.',
            'vi': f'Hostel tại {area}, Singapore. {blurb} Không phải trang đặt phòng.',
            'th': f'โฮสเทลย่าน{area} สิงคโปร์ {blurb} ไม่ใช่เว็บจอง',
        }[lang]
    m = re.fullmatch(r'Closest Hostel Connect listings to (.+), with MRT directions and hostel page links\. Not a booking site\.', text)
    if m:
        venue = venue_label(m.group(1), lang)
        return {
            'zh': f'最接近{venue}的 Hostel Connect 列表，含地铁路线和青旅页面链接。非订房网站。',
            'ko': f'{venue}에 가장 가까운 Hostel Connect 목록, MRT 안내와 호스텔 페이지 링크. 예약 사이트 아님.',
            'id': f'Listing Hostel Connect terdekat ke {venue}, dengan petunjuk MRT dan tautan halaman hostel. Bukan situs pemesanan.',
            'vi': f'Listing Hostel Connect gần {venue} nhất, kèm hướng dẫn MRT và liên kết trang hostel. Không phải trang đặt phòng.',
            'th': f'รายการ Hostel Connect ที่ใกล้{venue} ที่สุด พร้อมเส้นทาง MRT และลิงก์หน้าโฮสเทล ไม่ใช่เว็บจอง',
        }[lang]
    return None

def landing_meta(rel, tr, lang):
    if rel in PAGE_META:
        title, desc = PAGE_META[rel][lang]
        return title, desc
    m = re.fullmatch(r'hostels-in-(.+)\.html', rel)
    if m:
        area_en = m.group(1).replace('-', ' ')
        # restore official area names with spaces already hyphenated from AREA_FILE
        area_en = next((a for a in (tr.get('areas') or {}) if a.lower().replace(' ', '-') == m.group(1)), area_en.title())
        area = area_label(area_en, tr, lang)
        n = None
        title = {
            'zh': f'{area}青旅，新加坡 | Hostel Connect',
            'ko': f'{area} 호스텔, 싱가포르 | Hostel Connect',
            'id': f'Hostel di {area}, Singapura | Hostel Connect',
            'vi': f'Hostel tại {area}, Singapore | Hostel Connect',
            'th': f'โฮสเทลย่าน{area} สิงคโปร์ | Hostel Connect',
        }[lang]
        blurb = AREA_BLURB.get(area_en, {}).get(lang, '')
        desc = {
            'zh': f'新加坡{area}的青旅列表。{blurb}非订房网站。',
            'ko': f'싱가포르 {area} 호스텔 목록. {blurb} 예약 사이트 아님.',
            'id': f'Hostel di {area}, Singapura. {blurb} Bukan situs pemesanan.',
            'vi': f'Hostel tại {area}, Singapore. {blurb} Không phải trang đặt phòng.',
            'th': f'โฮสเทลย่าน{area} สิงคโปร์ {blurb} ไม่ใช่เว็บจอง',
        }[lang]
        return title, desc
    m = re.fullmatch(r'hostels-near-(.+)\.html', rel)
    if m:
        venue_en = {
            'national-stadium': 'National Stadium',
            'singapore-indoor-stadium': 'Singapore Indoor Stadium',
            'esplanade': 'Esplanade – Theatres on the Bay',
            'star-theatre': 'Star Theatre',
            'singapore-expo': 'Singapore EXPO',
            'concert-venues': None,
        }.get(m.group(1))
        if venue_en:
            venue = venue_label(venue_en, lang)
            title = {
                'zh': f'{venue}附近的青旅 | Hostel Connect',
                'ko': f'{venue} 근처 호스텔 | Hostel Connect',
                'id': f'Hostel dekat {venue} | Hostel Connect',
                'vi': f'Hostel gần {venue} | Hostel Connect',
                'th': f'โฮสเทลใกล้{venue} | Hostel Connect',
            }[lang]
            desc = {
                'zh': f'最接近{venue}的 Hostel Connect 列表，含地铁路线和青旅页面链接。非订房网站。',
                'ko': f'{venue}에 가장 가까운 Hostel Connect 목록, MRT 안내와 호스텔 페이지 링크. 예약 사이트 아님.',
                'id': f'Listing Hostel Connect terdekat ke {venue}, dengan petunjuk MRT dan tautan halaman hostel. Bukan situs pemesanan.',
                'vi': f'Listing Hostel Connect gần {venue} nhất, kèm hướng dẫn MRT và liên kết trang hostel. Không phải trang đặt phòng.',
                'th': f'รายการ Hostel Connect ที่ใกล้{venue} ที่สุด พร้อมเส้นทาง MRT และลิงก์หน้าโฮสเทล ไม่ใช่เว็บจอง',
            }[lang]
            return title, desc
    return None, None

def translate(text, tr, lang, page):
    """Return translated string for a normalised English text, or None."""
    if page in LANDING_PAGES:
        out = landing_translate(text, tr, lang)
        if out is not None:
            return out
    if text in K:
        v = K[text]
        if isinstance(v, dict): return v[lang]
        return get(tr, v)
    c = lang
    m = re.fullmatch(r'(.+?) · Singapore', text)
    if m: return f"{m.group(1)} · {SG[c]}"
    m = re.fullmatch(r'(.+?), Singapore', text)
    if m and page.startswith('h/'): return f"{m.group(1)}, {SG[c]}"
    m = re.fullmatch(r'(.+?) \(about (\d+) m\)', text)
    if m: return f"{m.group(1)} ({ABOUT_M[c].format(n=m.group(2))})"
    m = re.fullmatch(r'(.+?) \(about 5 min walk\)', text)
    if m: return f"{m.group(1)} ({ABOUT_WALK[c]})"
    m = re.fullmatch(r'/(\d+) \((\d+) reviews?\) ·', text)
    if m: return f"/{m.group(1)} ({REVIEWS[c].format(n=m.group(2))}) ·"
    m = re.fullmatch(r'(.+) \(no photo yet\)', text)
    if m: return NOPHOTO[c].format(name=m.group(1))
    m = re.fullmatch(r'Real guest photos: what (.+) actually looks like, shared by people who stayed here\.', text)
    if m: return tr['hostel']['travellerSub'].format(name=m.group(1))
    m = re.fullmatch(r'Real reviews from travellers who stayed at (.+?)\. Reviews appear after a quick check, and approved review photos are added to Traveller Photos above\.', text)
    if m: return tr['hostel']['reviewsSub'].format(name=m.group(1))
    m = re.fullmatch(r'More hostels in (.+)', text)
    if m: return tr['hostel']['moreInArea'].format(area=area_label(m.group(1), tr, lang))
    m = re.fullmatch(r'Hostels in (.+)', text)
    if m: return tr['hostel']['hostelsInArea'].format(area=area_label(m.group(1), tr, lang))
    m = re.fullmatch(r'Traveller photo (\d+)', text)
    if m: return tr['hostel']['travellerPhotoN'].format(n=m.group(1))
    m = re.fullmatch(r'(\d+) out of 5 stars', text)
    if m: return tr['hostel']['starsN'].format(n=m.group(1))
    return None

def in_switcher(node):
    for p in node.parents:
        cls = p.get('class') or [] if hasattr(p, 'get') else []
        if 'lang-sw' in cls or 'foot-langs' in cls: return True
    return False

def href_for(code, rel):
    clean = '' if rel == 'index.html' else rel
    return f"/{code}/{clean}" if code != 'en' else '/' + clean

def switcher(code, rel, footer=False):
    cur = next(L for L in ALL if L['code'] == code)
    if footer:
        items = ''.join(f'<a href="{href_for(L["code"], rel)}" lang="{L["lang"]}" hreflang="{L["hreflang"]}"' + (' class="active" aria-current="true"' if L['code']==code else '') + f'>{L["label"]}</a>' for L in ALL)
        return f'<!-- hc:foot-langs --><div class="foot-langs" aria-label="Languages">🌐 {items}</div><!-- /hc:foot-langs -->'
    items = ''.join(f'<a href="{href_for(L["code"], rel)}" lang="{L["lang"]}" hreflang="{L["hreflang"]}"' + (' class="active" aria-current="true"' if L['code']==code else '') + f'><span>{L["label"]}</span><span>{L["short"]}</span></a>' for L in ALL)
    return f'<!-- hc:lang-sw --><details class="lang-sw"><summary aria-label="Language">🌐 {cur["short"]}</summary><div class="lang-menu" role="menu">{items}</div></details><!-- /hc:lang-sw -->'

def localize(rel, L, tr, untranslated):
    code = L['code']; lang = L['code']
    src = open(os.path.join(SITE, rel), encoding='utf-8').read()
    s = BeautifulSoup(src, 'html.parser')
    is_hostel = rel.startswith('h/')
    page_key = 'hostel' if is_hostel else rel[:-5]
    if page_key == 'shopping-guide': page_key = 'shopping'

    s.html['lang'] = L['lang']

    # ---- text nodes ----
    for node in list(s.find_all(string=True)):
        if isinstance(node, Comment): continue
        if node.parent.name in ('script', 'style'): continue
        if in_switcher(node): continue
        if node.find_parent('article', class_='story'): continue
        raw = str(node); t = norm(raw)
        if not t or not re.search(r'[A-Za-z]', t): continue
        # h1 split across <em>
        if t == 'Your hostel, but':
            h1 = tr['index']['h1']
            m = re.match(r'(.*?)<em>(.*?)</em>(.*)', h1)
            lead_ws = raw[:len(raw)-len(raw.lstrip())]; trail = raw[len(raw.rstrip()):]
            node.replace_with(NavigableString(lead_ws + (m.group(1) if m else h1) + trail))
            continue
        if t == 'actually social.':
            h1 = tr['index']['h1']; m = re.match(r'(.*?)<em>(.*?)</em>(.*)', h1)
            node.replace_with(NavigableString(m.group(2) if m else ''))
            continue
        # context: footer columns use footer* keys
        out = None
        if node.find_parent('footer'):
            fkey = {'Explore':'nav.footerExplore','Traveller stories':'nav.footerStories','Ideas & meetups':'nav.footerMeetups','Community guidelines':'nav.footerGuidelines'}.get(t)
            if fkey: out = get(tr, fkey)
        if out is None and t in ('Traveller stories','Ideas & meetups','Community guidelines') and node.find_parent('main') and rel == 'index.html':
            ikey = {'Traveller stories':'index.f2H','Ideas & meetups':'index.f3H','Community guidelines':'index.safeBtn'}[t]
            out = get(tr, ikey)
        if out is None and t == 'Community guidelines' and rel == 'guidelines.html':
            out = tr['guidelines']['h1']
        if out is None:
            out = translate(t, tr, lang, rel)
        if out is None:
            if not skip_ok(t, rel): untranslated.add((rel, t))
            continue
        lead_ws = raw[:len(raw)-len(raw.lstrip())]; trail = raw[len(raw.rstrip()):]
        node.replace_with(NavigableString(lead_ws + out + trail))

    # ---- attributes ----
    for el in s.find_all(True):
        for a in ('alt', 'placeholder', 'aria-label', 'title'):
            if a in el.attrs and isinstance(el[a], str):
                t = norm(el[a])
                if not t or not re.search('[A-Za-z]', t) or in_switcher(el): continue
                if el.find_parent('article', class_='story'): continue
                out = translate(t, tr, lang, rel)
                if out is None and t.endswith(', Singapore') and ', ' in t:
                    out = t[:-len('Singapore')] + SG[lang]
                if out is None:
                    if not skip_ok(t, rel): untranslated.add((rel, '@'+a+' '+t))
                    continue
                el[a] = out

    # ---- head: title / description / OG / twitter / canonical / og:url / locale ----
    title = desc = None
    if is_hostel:
        h1 = s.find('h1'); name = norm(h1.get_text())
        chip = s.select_one('main .chip'); area_en = ''
        slug = rel.split('/')[-1][:-5]
        h = HOSTEL_BY_SLUG.get(slug) or {}
        area_en = h.get('area') or (norm(chip.get_text()).split(' · ')[0] if chip else '')
        area = area_label(area_en, tr, lang)
        addr = h.get('address') or ''
        name_has_area = area_en and area_en.lower() in name.lower()
        if name_has_area:
            title = f"{name} | Hostel Connect"
        else:
            title = tr['hostel']['titleTpl'].format(name=name, area=area)
            if len(title) > 65:
                title = f"{name} | Hostel Connect"
        desc = tr['hostel']['descTpl'].format(name=name, area=area, address=addr)
        if len(desc) > 155:
            desc = tr['hostel'].get('descTplShort', tr['hostel']['descTpl']).format(name=name, area=area, address=addr)
        if len(desc) > 155:
            desc = f"{name} · {area}"
    elif rel in LANDING_PAGES:
        title, desc = landing_meta(rel, tr, lang)
        if not title:
            title = s.title.get_text() if s.title else ''
            desc = ''
            md = s.find('meta', attrs={'name': 'description'})
            if md: desc = md.get('content') or ''
    else:
        title = tr[page_key]['title']; desc = tr[page_key]['desc']
    if s.title: s.title.string = title
    for m in s.find_all('meta'):
        key = m.get('name') or m.get('property') or ''
        if key in ('description', 'og:description', 'twitter:description'): m['content'] = desc
        elif key in ('og:title', 'twitter:title'): m['content'] = title
        elif key == 'og:locale': m['content'] = L['og']
        elif key == 'og:url': m['content'] = DOMAIN + href_for(code, rel)
    can = s.find('link', rel='canonical')
    if can: can['href'] = DOMAIN + href_for(code, rel)

    # ---- JSON-LD ----
    for sc in s.find_all('script', type='application/ld+json'):
        try: data = json.loads(sc.string)
        except Exception: continue
        sc.string.replace_with(json.dumps(localize_ld(data, tr, L, rel, title, desc), ensure_ascii=False, separators=(',', ':')))

    # ---- legal bodies (privacy / terms) ----
    if rel in ('privacy.html', 'terms.html'):
        prose = s.select_one('main .prose')
        kids = [k for k in prose.find_all(recursive=False)]
        # keep h1 + updated line, replace the rest with the translated body
        for k in kids[2:]: k.decompose()
        body = BeautifulSoup(tr[rel[:-5]]['body'], 'html.parser')
        for k in list(body.contents): prose.append(k)
        for a in prose.find_all('a'):
            h = a.get('href', '')
            if h.startswith('/') and not h.startswith('//'):
                pass

    # ---- guidelines lists ----
    if rel == 'guidelines.html':
        g = tr['guidelines']
        lists = s.select('main ul')
        for ul, key in zip(lists, ('ul_1', 'ul_2', 'ul_3')):
            lis = ul.find_all('li', recursive=False)
            vals = g[key]
            if len(lis) == len(vals):
                for li, v in zip(lis, vals):
                    li.clear(); [li.append(x) for x in list(BeautifulSoup(v, 'html.parser').contents)]

    # ---- FAQ (index / shopping) positional ----
    if rel in ('index.html', 'shopping-guide.html'):
        faq = tr['index' if rel == 'index.html' else 'shopping']['faq']
        dets = s.select('main details.faq')
        if len(dets) == len(faq):
            for d, (q, a) in zip(dets, faq):
                sm = d.find('summary'); p = d.find('p')
                sm.clear(); sm.append(NavigableString(q))
                if p: p.clear(); p.append(NavigableString(a))

    # ---- shopping guide body sections (positional) ----
    if rel == 'shopping-guide.html':
        sh = tr['shopping']
        why = s.select_one('main section.sg-guide[aria-labelledby="why-h"]')
        if why:
            ps = [p for p in why.find_all('p', recursive=False)]
            for p, key in zip(ps, ('whyP1', 'whyP2')):
                p.clear(); p.append(NavigableString(sh[key]))
        cards = s.select('main .vd-where .card')
        if len(cards) == len(sh['cards']):
            for card, (h, body) in zip(cards, sh['cards']):
                h3 = card.find('h3')
                if h3: h3.clear(); h3.append(NavigableString(h))
                if body.strip().startswith('<'):
                    for old in card.find_all(['p', 'ul'], recursive=False): old.decompose()
                    for x in list(BeautifulSoup(body, 'html.parser').contents):
                        if getattr(x, 'name', None) == 'ul':
                            x['class'] = ['muted']; x['style'] = 'margin:0;padding-left:18px'
                        card.append(x)
                else:
                    p = card.find('p')
                    if p: p.clear(); p.append(NavigableString(body))

    # ---- asset paths: one level deeper ----
    html = str(s)
    html = re.sub(r'\b(href|src|srcset|poster|data-lb)="(\.\./)?(assets/|favicon)', lambda m: f'{m.group(1)}="../{m.group(2) or ""}{m.group(3)}', html)
    # body attributes
    def body_fix(m):
        tag = m.group(0)
        root = '../../' if is_hostel else '../'
        base = '../' if is_hostel else ''
        tag = re.sub(r'data-root="[^"]*"', f'data-root="{root}"', tag)
        if 'data-root=' not in tag: tag = tag[:-1] + f' data-root="{root}">'
        if 'data-base=' not in tag: tag = tag[:-1] + f' data-base="{base}">'
        return tag
    html = re.sub(r'<body[^>]*>', body_fix, html, count=1)

    # ---- switchers for this language ----
    s2 = html
    s2 = re.sub(r'<!-- hc:lang-sw -->.*?<!-- /hc:lang-sw -->', lambda m: switcher(code, rel), s2, flags=re.S)
    s2 = re.sub(r'<!-- hc:foot-langs -->.*?<!-- /hc:foot-langs -->', lambda m: switcher(code, rel, True), s2, flags=re.S)
    s2 = s2.replace('{count}', str(len(HOSTELS)))
    # Prefer language roots over index.html. Leave language-switcher links alone.
    home = f'/{code}/'
    def _logo_home(m):
        return re.sub(r'href="[^"]*"', f'href="{home}"', m.group(0), count=1)
    s2 = re.sub(r'<a\b[^>]*\bclass="logo"[^>]*>', _logo_home, s2)
    s2 = re.sub(r'(<div class="crumbs"><a\b[^>]*\bhref=")[^"]+(")', rf'\1{home}\2', s2)
    s2 = s2.replace('href="index.html"', f'href="{home}"')
    s2 = s2.replace('href="../index.html"', f'href="{home}"')
    s2 = ensure_drive_snippet(s2)
    return s2

def ensure_drive_snippet(html):
    """Keep the Travelpayouts Drive snippet exact inside <head> after BeautifulSoup."""
    html = DRIVE_SNIPPET_RE.sub('', html)
    if DRIVE_SNIPPET in html:
        return html
    m = re.search(r'<head[^>]*>', html, flags=re.I)
    if not m:
        raise RuntimeError('No <head> to insert Travelpayouts Drive snippet')
    insert_at = m.end()
    # Prefer placing it immediately after the existing Google Analytics tags.
    ga = re.search(
        r"gtag\('config','G-PBX6S2HT82'\);</script>",
        html[insert_at:insert_at + 800],
    )
    if ga:
        insert_at = insert_at + ga.end()
    prefix = '' if html[insert_at:insert_at + 1] == '\n' else '\n'
    return html[:insert_at] + prefix + DRIVE_SNIPPET + '\n' + html[insert_at:].lstrip('\n')

def skip_ok(t, rel):
    """Strings that legitimately stay as they are (proper nouns, codes, numbers)."""
    if t in ('Hostel Connect', 'English', 'Bahasa Indonesia', 'Tiếng Việt', 'Trip.com', 'OpenFreeMap', 'OpenMapTiles', 'OpenStreetMap',
             'Klook', 'Kiwi.com', 'Welcome Pickups', 'Kiwitaxi', 'Supabase', 'GitHub Pages', 'Google Analytics', 'summary_large_image', 'EN', 'ID', 'VI'):
        return True
    if re.fullmatch(r'[\d\W_]+', t): return True
    if t.startswith('http') or t.startswith('#') or re.fullmatch(r'[\d.]+', t): return True
    if re.fullmatch(r'(en_US|zh_CN|ko_KR|id_ID|vi_VN|th_TH|website|index,follow.*|noindex.*|\d+)', t): return True
    if t.startswith(', '): return True  # explore list addresses
    if re.search(r'\b(Road|Street|Avenue|Lane|Quay|Gate|Terrace)\b', t) and re.search(r'\d', t): return True
    if re.fullmatch(r'[a-z0-9.-]+\.(com|sg|org|net)', t): return True
    if t.startswith('Google (via') or t in ('Hostelworld',): return True
    if t.startswith('Open photo ') or t.startswith('Photo ') and ' story' in t: return True
    if re.fullmatch(r'[A-Z0-9]{1,4}', t): return True  # initials
    # hostel names and neighbourhood names
    if t in HOSTEL_NAMES or t in AREAS: return True
    if t in ('The Kallang', 'The Star', 'Esplanade', 'National Stadium', 'Singapore Indoor Stadium', 'Singapore EXPO', 'Star Theatre', 'Esplanade – Theatres on the Bay'): return True
    if is_desc(t): return True
    return False

def localize_ld(o, tr, L, rel, title, desc):
    if isinstance(o, list): return [localize_ld(x, tr, L, rel, title, desc) for x in o]
    if not isinstance(o, dict): return o
    o = dict(o)
    if 'inLanguage' in o: o['inLanguage'] = L['lang']
    typ = o.get('@type')
    if isinstance(o.get('url'), str) and o['url'].startswith(DOMAIN + '/') and typ in ('WebSite', 'WebPage', 'CollectionPage', 'Hostel', 'LodgingBusiness', 'Article'):
        pass
    for k, v in list(o.items()):
        if k in ('name', 'headline', 'description', 'text') and isinstance(v, str):
            t = norm(v)
            out = translate(t, tr, L['code'], rel)
            if out is None and k == 'description' and is_desc(t): out = None
            if out is not None: o[k] = out
        elif k == 'acceptedAnswer':
            o[k] = localize_ld(v, tr, L, rel, title, desc)
        elif isinstance(v, (dict, list)) and k not in ('address', 'geo'):
            o[k] = localize_ld(v, tr, L, rel, title, desc)
    # FAQ in LD: align by position with translated FAQ
    if typ == 'FAQPage' and rel in ('index.html', 'shopping-guide.html'):
        faq = tr['index' if rel == 'index.html' else 'shopping']['faq']
        me = o.get('mainEntity', [])
        if len(me) == len(faq):
            for q, (tq, ta) in zip(me, faq):
                q['name'] = tq
                if isinstance(q.get('acceptedAnswer'), dict): q['acceptedAnswer']['text'] = ta
    if typ in ('WebSite', 'CollectionPage', 'Article', 'WebPage') and 'url' in o and isinstance(o['url'], str):
        o['url'] = o['url'].replace(DOMAIN + '/', DOMAIN + href_for(L['code'], 'index.html'), 1) if False else o['url']
    return o

# hostel names / areas / descriptions: kept in original form
_data = open(os.path.join(SITE, 'assets/js/data.js'), encoding='utf-8').read()
HOSTEL_NAMES = set(re.findall(r'"?name"?\s*:\s*"([^"]+)"', _data))
AREAS = set(re.findall(r'"?area"?\s*:\s*"([^"]+)"', _data))
DESCS = set(norm(x) for x in re.findall(r'"?desc"?\s*:\s*"([^"]+)"', _data))
_hm = re.search(r'HC\.hostels = (\[.*?\]);\nHC\.areas', _data, re.S)
HOSTEL_LIST = json.loads(_hm.group(1)) if _hm else []
HOSTEL_BY_SLUG = {h['slug']: h for h in HOSTEL_LIST}
def is_desc(t):
    return t in DESCS or any(t.rstrip('…').rstrip('.') and d.startswith(t.rstrip('…').rstrip('.')[:60]) for d in DESCS if len(t) > 25)

def main():
    untranslated = set()
    for L in LANGS:
        tr = json.load(open(os.path.join(HERE, 'i18n', L['code'] + '.json'), encoding='utf-8'))
        for rel in PAGES:
            out = localize(rel, L, tr, untranslated)
            dst = os.path.join(SITE, L['code'], rel)
            os.makedirs(os.path.dirname(dst), exist_ok=True)
            open(dst, 'w', encoding='utf-8').write(out)
        print(f"localized /{L['code']}/ ({len(PAGES)} pages)")
    if untranslated:
        print('UNTRANSLATED', len(untranslated))
        for r, t in sorted(untranslated): print('  ', r, '|', t[:140])

if __name__ == '__main__':
    main()
