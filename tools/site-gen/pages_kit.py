# 체험 행사(만들기 키트) 페이지 kit.html 생성
# 머리·꼬리는 public/event-beads.html 을 그대로 빌려 쓰고, 본문(main)과 제목·설명만 바꿉니다.
# 실행: python3 tools/site-gen/pages_kit.py  (저장소 루트에서)
import html, json, os, re

ROOT = os.path.join(os.path.dirname(__file__), '..', '..', 'public')
SRC = os.path.join(ROOT, 'event-beads.html')
OUT = os.path.join(ROOT, 'kit.html')

CATS = [('all', '전체'), ('quick', '5분 초간단 체험'), ('trad', '전통·명절'), ('xmas', '크리스마스'), ('acc', '키링·팔찌'), ('play', '놀이·꾸미기'), ('sci', '과학·교육'), ('season', '계절·기념일')]

# (이미지, 이름, 한 줄 설명, 분류, 어울리는 행사, 두 번째 사진)
KITS = [
    ('dokdo-shaker', '독도 쉐이커 키링', '흔들면 반짝이 물결이 출렁이는 "독도는 우리 땅" 쉐이커 키링이에요. 귀여운 독도 캐릭터 스티커를 붙여 꾸미고, 가방에 달고 다니며 독도를 기억해요.', 'acc season', '독도의 날·광복절·나라사랑 행사', 'dokdo-shaker-2'),
    ('najeon-keycap', '자개 키캡 키링', '내 이름을 자개로 새긴 키링이라 행사가 끝나도 매일 들고 다녀요. 어른 손님도 줄 서는 체험이에요.', 'trad acc', '기업 행사·외국인 행사', 'najeon-keycap-2'),
    ('gat', '전통 갓 만들기', '만들자마자 머리에 쓰고 사진을 찍을 수 있어 아이도 부모도 즐거워해요. 전통문화를 놀이처럼 배워요.', 'trad', '설·추석·전통문화 행사', 'gat-2'),
    ('xmas-moru', '모루 크리스마스 키링', '모루를 감기만 하면 돼서 어린아이도 쉽게 완성해요. 가방에 달고 가는 연말 기념품이 돼요.', 'xmas acc season', '크리스마스·연말 행사', 'xmas-moru-2'),
    ('crown', '부직포 왕관', '꾸민 왕관을 바로 쓰고 행사장을 돌아다녀 분위기가 확 살아나요. 생일 파티 같은 즐거움을 줘요.', 'play', '생일·어린이날·유치원 행사', 'crown-2'),
    ('space-ruler', '우주 투명자 만들기', '우주 그림을 색칠하고 우주인·로켓·구슬을 넣어 완성하는 투명 자예요. 흔들면 구슬이 움직여 재미있고, 학교에서 매일 쓰는 학용품이 돼요.', 'sci play', '과학의 달·과학관·학교 행사', 'space-ruler-2'),
    ('pouch', '전통 복주머니 꾸미기', '붙이고 꾸미기만 해도 예쁜 복주머니가 완성돼요. 명절 덕담과 함께 선물하기 좋아요.', 'trad season', '설날·추석 행사', 'pouch-2'),
    ('taegeuk-windmill', '태극 바람개비 만들기', '태극 문양과 무궁화 스티커로 꾸미는 바람개비예요. 만들자마자 들고 흔들며 나라 사랑의 의미를 즐겁게 새겨요.', 'play season', '삼일절·광복절·현충일 행사', 'taegeuk-windmill-2'),
    ('najeon-chime', '자개 전통 풍경', '반짝이는 자개를 붙이는 손맛이 있어 어른도 몰입해요. 집에 걸어 두면 행사가 오래 기억돼요.', 'trad', '전통문화·박물관 행사', 'najeon-chime-2'),
    ('xmas-bracelet', '크리스마스 팔찌', '비즈를 꿰는 동안 아이들이 금세 집중해요. 손목에 차고 가는 크리스마스 선물이 돼요.', 'xmas acc season', '크리스마스 마켓·연말 행사', 'xmas-bracelet-2'),
    ('dojagi', '도자기 키링', '전통 도자기 무늬를 따라 칠하며 우리 문화를 자연스럽게 익혀요. 외국인 방문객 기념품으로도 좋아요.', 'trad acc', '전통문화·관광 행사', 'dojagi-2'),
    ('windmill', '바람개비 만들기', '만들고 바로 들고 뛰어다니며 노는 체험이라 야외 행사에서 아이들 웃음이 끊이지 않아요.', 'play', '야외 축제·봄 행사', 'windmill-2'),
    ('gungjung', '궁중 예복 주머니', '왕과 왕비 옷을 직접 꾸며 보며 궁중 문화를 재미있게 접해요. 사진에도 예쁘게 나와요.', 'trad', '고궁·전통문화 행사', ''),
    ('xmas-keyring', '크리스마스 키링', '좋아하는 산타·트리 장식을 골라 만들어 아이마다 다른 작품이 나와요. 연말 행사 기념품으로 딱이에요.', 'xmas acc season', '크리스마스·연말 행사', ''),
    ('newyear-pouch', '새해 복주머니', '복(福)을 담는다는 의미를 함께 이야기하며 만들어 새해 행사 분위기를 따뜻하게 만들어요.', 'trad season', '설날·신년 행사', ''),
    ('shaker', '호국보훈 쉐이커 키링', '흔들면 반짝이는 쉐이커로 아이들이 나라 사랑의 의미를 즐겁게 배워요. 기념일 행사에 잘 맞아요.', 'acc season', '호국보훈의 달·광복절', ''),
    ('top', '전통 팽이', '내가 칠한 팽이를 바로 돌려 보며 친구·가족과 시합까지 할 수 있어 체험이 놀이로 이어져요.', 'trad play', '민속놀이·명절 행사', ''),
    ('spring-bracelet', '꽃·나비 봄 팔찌', '큰 우드 비즈라 어린아이도 쉽게 꿰어요. 봄 분위기를 손목에 담아 가는 기념품이 돼요.', 'acc season', '봄 축제·어린이날', ''),
    ('najeon-mirror', '자개 손거울 꾸미기', '반짝이는 자개 조각을 붙여 나만의 손거울을 만들어요. 매듭 장식까지 달면 매일 쓰는 전통 소품이 돼요.', 'trad', '전통문화·관광·외국인 행사', ''),
]

TIME = {'najeon-keycap': '5분 이내', 'gat': '10분 이내', 'xmas-moru': '5~10분', 'crown': '7분 내외', 'pouch': '5분 이내', 'najeon-chime': '7분 이내',
        'xmas-bracelet': '5분 이내', 'space-ruler': '7분 내외', 'dokdo-shaker': '5분 이내', 'taegeuk-windmill': '5분 이내', 'watermelon': '10분 이내', 'dojagi': '5분 이내', 'windmill': '5분 이내', 'gungjung': '7분 이내',
        'xmas-keyring': '7분 이내', 'newyear-pouch': '5분 이내', 'shaker': '7분 이내', 'top': '5분 이내', 'spring-bracelet': '5분 이내', 'najeon-mirror': '5분 이내'}
QUICK = lambda img: TIME[img].startswith('5분')
KITS = [(k[0], k[1], k[2], k[3] + (' quick' if QUICK(k[0]) else ''), k[4], k[5]) for k in KITS]

E = html.escape


def card(i, k):
    img, name, desc, cat, fit, img2 = k
    d = ' d%d' % (i % 4)
    tags = ('<span class="kt %s"><i data-lucide="timer"></i>%s%s</span>' % ('q' if QUICK(img) else 'l', TIME[img], ' · 초간단' if QUICK(img) else '')) + ''.join('<span>%s</span>' % dict(CATS)[c] for c in cat.split() if c != 'quick')
    second = ('<img class="k2" src="images/kit/%s.jpg" alt="" loading="lazy" aria-hidden="true">' % img2) if img2 else ''
    return ('<article class="kcard rv%s" data-cat="%s"><div class="kph%s">'
            '<img src="images/kit/%s.jpg" alt="%s 체험 키트 완성 예시" loading="lazy">%s</div>'
            '<div class="kbd"><div class="ktags">%s</div><h3>%s</h3><p>%s</p>'
            '<p class="kfit"><i data-lucide="party-popper"></i>%s</p></div></article>') % (
        d, cat, ' has2' if img2 else '', img, E(name), second, tags, E(name), E(desc), E(fit))


COMBOS = [
    ('smile', '캐리커처', 'puzzle', '캐리커처 + 체험 행사', '기다리는 시간이 만드는 시간으로',
     ['캐리커처를 기다리는 동안 5~10분 빠른 체험으로 하나 더 완성해요', '그림 한 장, 만든 작품 하나 — 기념품이 두 개', '가족 초청 행사·기업 가족의 날에 인기'], 'kit-caricature', 'event-caricature.html', '캐리커처 보기'),
    ('sparkles', '페이스페인팅', 'puzzle', '페이스페인팅 + 체험 행사', '아이들이 오래 머무는 부스',
     ['얼굴엔 그림, 손엔 직접 만든 작품', '어린이날·유치원·학교 축제에 딱 맞는 조합', '행사 컨셉 색상에 맞춰 도안과 키트를 함께 골라요'], 'kit-facepainting', 'event-facepainting.html', '페이스페인팅 보기'),
    ('wand-sparkles', '요술풍선', 'puzzle', '풍선 삐에로 + 체험 행사', '모으고, 머물게 하는 구성',
     ['풍선 공연으로 아이들을 모으고 체험으로 머물게 해요', '야외 축제·아파트 행사·쇼핑몰 이벤트에 추천', '인원이 많아도 대기 줄이 지루하지 않아요'], 'kit-balloon', 'event-balloon.html', '요술풍선 삐에로 보기'),
]


def combo(i, c):
    ic1, n1, ic2, title, sub, lis, hp, href, lab = c
    return ('<article class="cb-card rv d%d"><h3>%s</h3><p class="cb-c">%s</p><ul>%s</ul>'
            '<div class="cb-act"><a href="quote.html#p-%s" class="btn btn-brand btn-sm">이 조합으로 문의</a><a href="%s" class="btn btn-ghost btn-sm">%s</a></div></article>') % (
        i, E(title), E(sub), ''.join('<li><i data-lucide="check"></i>%s</li>' % E(x) for x in lis), hp, href, E(lab))


FAQ = [
    ('체험 키트 가격은 얼마인가요?', '키트 종류, 참여 인원, 강사 수, 운영 시간에 따라 달라져요. 행사 날짜·장소·예상 인원을 남겨 주시면 구성에 맞춰 맞춤 견적을 보내 드립니다.'),
    ('체험 하나에 시간이 얼마나 걸리나요?', '대부분 1인 5~10분 안에 완성돼요. 바람개비·복주머니·자개 키캡처럼 5분 안에 끝나는 초간단 체험도 있어 방문객이 많은 축제·쇼핑몰 행사에 좋아요.'),
    ('몇 살부터 할 수 있나요?', '대부분 5세 이상이면 강사 도움을 받아 완성할 수 있어요. 더 어린 아이가 많으면 큰 부품 위주의 쉬운 키트로 골라 드려요.'),
    ('여기 없는 체험도 가능한가요?', '네. 여기 소개한 키트는 일부예요. 행사 주제와 대상을 알려 주시면 컨셉에 맞는 체험 제품을 최대한 찾아서 제안해 드립니다.'),
    ('강사가 현장에서 진행하나요?', '네. 체험 강사가 재료를 세팅하고 참가자 옆에서 만드는 방법을 안내해요. 행사 담당자는 테이블·의자만 준비해 주시면 됩니다.'),
    ('다른 프로그램과 함께 할 수 있나요?', '캐리커처·페이스페인팅·요술풍선 등 IUX ART의 다른 프로그램과 한 부스로 묶어 운영할 수 있어요. 원하는 구성을 적어 견적 문의를 주세요.'),
]

TITLE = '어린이 체험 행사 | 만들기 체험 키트 출장 - IUX ART'
DESC = '출장 어린이 체험 행사 IUX ART. 70종이 넘는 만들기 체험 — 전통 갓·복주머니·자개 키캡 키링·크리스마스 팔찌 등 만들기 체험을 강사가 현장에서 진행해요. 캐리커처·페이스페인팅과 함께 구성하고, 행사 컨셉에 맞는 체험 제품도 찾아 드립니다.'

MAIN = '''<main>
<section class="subhero kit-hero">
  <div class="wrap subhero-grid">
    <div class="rv">
      <nav class="crumb" aria-label="현재 위치"><a href="index.html">홈</a><i data-lucide="chevron-right"></i><span>체험 행사</span></nav>
      <span class="eyebrow">어린이 · 가족 체험 행사</span>
      <h1>아이들이 직접 만드는<br><em>체험 행사도 함께해요</em></h1>
      <p class="lead">전통 갓·복주머니부터 키링·팔찌, 크리스마스 소품까지. 체험 강사가 현장에서 재료를 세팅하고 아이들 옆에서 만드는 법을 알려 드려요. 체험 행사만 단독으로 진행해도 되고, 캐리커처·페이스페인팅과 묶어 운영할 수도 있어요.</p>
      <div class="btns"><a href="quote.html#p-kit" class="btn btn-brand">체험 행사 문의</a><a href="#kits" class="btn btn-ghost">체험 키트 둘러보기</a></div>
    </div>
    <div class="rv d1"><div class="kit-collage" aria-hidden="true">%(collage)s</div></div>
  </div>
</section>
<section class="sec-sm"><div class="wrap"><div class="kpis k4"><div class="kpi rv d0"><span>체험 종류</span><b>70<small>종 이상</small></b><p>70종이 넘는 다양한 체험</p></div><div class="kpi rv d1"><span>1인 체험 시간</span><b>5~10<small>분</small></b><p>대부분 10분 안에 완성</p></div><div class="kpi rv d2"><span>참여 대상</span><b>5<small>세 이상</small></b><p>아이부터 어른까지</p></div><div class="kpi rv d3"><span>행사 컨셉 맞춤</span><b>제안<small></small></b><p>주제에 맞는 제품 찾기</p></div></div></div></section>
<section class="sec-sm soft" id="kits"><div class="wrap">
  <div class="sec-head rv"><div><h2 class="sec-title">이런 체험이 가능해요</h2><p>가격 안내가 아닌, IUX ART에서 진행할 수 있는 체험의 예시예요. 대부분 <b>10분 안에 완성</b>되는 체험이라 방문객이 많은 행사에서도 줄이 빨리 줄어요. <b>5분 초간단 체험</b>도 있어요.</p></div></div>
  <div class="toolbar"><div class="tabs" data-filter="#kitGrid" data-hash>%(tabs)s</div><span class="count">지금 소개 <b data-count-of="#kitGrid">%(n)d</b>가지</span></div>
  <div class="kgrid" id="kitGrid">%(cards)s<a class="kmore rv" href="quote.html#p-kit"><span class="km-ic"><i data-lucide="plus"></i></span><h3>찾는 체험이 없나요?</h3><p>시즌·지역 축제·기업 행사처럼 컨셉만 알려 주세요. 어울리는 체험 키트를 찾아서 제안해 드려요.</p><span class="km-btn">우리 행사에 맞는 체험 추천받기 <i data-lucide="arrow-right"></i></span></a></div>
  <p class="note">사진은 완성 예시예요. 재료 구성과 디자인은 시기에 따라 조금씩 달라질 수 있어요.</p>
</div></section>
<section class="sec-sm"><div class="wrap">
  <div class="kit-find rv">
    <div class="kf-l"><span class="eyebrow">Custom pick</span><h2 class="sec-title" style="margin-top:8px">행사 컨셉에 맞는 체험,<br>저희가 찾아 드릴게요</h2>
    <p>여기 없는 체험이 필요하신가요? 크리스마스·설날 같은 시즌 행사부터 환경의 날, 과학의 달, 브랜드 홍보 행사까지. 행사의 주제와 참여 대상, 인원을 알려 주시면 그 분위기에 어울리는 체험 제품을 최대한 찾아서 제안해 드려요.</p>
    <a href="quote.html#p-kit" class="btn btn-brand">행사 컨셉 알려 주기 <i data-lucide="arrow-right"></i></a></div>
    <ol class="kf-steps"><li><b>1</b><div><h3>행사 컨셉 알려 주기</h3><p>주제·날짜·장소, 참여 연령과 인원을 적어 주세요.</p></div></li><li><b>2</b><div><h3>맞춤 체험 제안</h3><p>컨셉에 맞는 체험 2~3가지를 사진과 함께 보내 드려요.</p></div></li><li><b>3</b><div><h3>구성·견적 확정</h3><p>다른 프로그램과의 조합까지 정해 견적을 드립니다.</p></div></li><li><b>4</b><div><h3>현장 진행</h3><p>체험 강사가 재료를 세팅하고 만드는 법을 안내해요.</p></div></li></ol>
  </div>
</div></section>
<section class="sec-sm" id="collab" style="padding-top:0"><div class="wrap">
  <div class="sec-head rv"><div><span class="eyebrow">Combination</span><h2 class="sec-title" style="margin-top:8px">단독으로도, 함께로도<br>원하는 구성으로 진행해요</h2><p>체험 행사만 단독으로 진행할 수 있어요. 캐리커처 + 체험 행사, 페이스페인팅 + 체험 행사처럼 원하는 조합으로 견적 문의를 주시면 운영 방법과 인원까지 자세히 안내해 드려요.</p></div></div>
  <div class="cb-grid">%(combos)s</div>
</div></section>
<section class="sec-sm" style="padding-top:0"><div class="wrap">
  <div class="sec-head rv"><div><h2 class="sec-title">이런 행사에 잘 맞아요</h2></div></div>
  <div class="occ rv d1"><div><span class="ic"><i data-lucide="baby"></i></span>어린이날·유치원 행사</div><div><span class="ic"><i data-lucide="users"></i></span>기업 가족의 날</div><div><span class="ic"><i data-lucide="school"></i></span>학교 축제·방과후</div><div><span class="ic"><i data-lucide="building"></i></span>아파트·지역 축제</div><div><span class="ic"><i data-lucide="shopping-bag"></i></span>쇼핑몰·백화점 이벤트</div><div><span class="ic"><i data-lucide="landmark"></i></span>박물관·전통문화 행사</div></div>
</div></section>
<section class="sec-sm" style="padding-top:0"><div class="wrap">
  <div class="sec-head rv"><div><h2 class="sec-title">자주 묻는 질문</h2></div><a href="faq.html" class="more">전체 FAQ <i data-lucide="arrow-right"></i></a></div>
  <div class="acc rv d1">%(faq)s</div>
</div></section>
<section class="wrap" style="margin-top:40px">
  <div class="cta rv">
    <div class="confetti" aria-hidden="true"></div>
    <span class="eyebrow">Next event</span>
    <h2 style="margin-top:10px">어떤 체험이 어울릴지, 함께 골라 드릴게요</h2>
    <p>행사 날짜·장소·참여 인원과 원하는 구성을 남겨 주시면 24시간 안에 자세히 안내해 드립니다.</p>
    <a href="quote.html#p-kit" class="btn btn-brand">체험 행사 견적 문의 <i data-lucide="arrow-right"></i></a>
  </div>
</section>
</main>'''


def build():
    src = open(SRC, encoding='utf-8').read()
    head, rest = src.split('<main>', 1)
    tail = rest.split('</main>', 1)[1]
    head = re.sub(r'<title>.*?</title>', '<title>%s</title>' % TITLE, head)
    head = re.sub(r'(<meta name="description" content=")[^"]*', r'\g<1>' + DESC, head)
    head = re.sub(r'(<meta property="og:title" content=")[^"]*', r'\g<1>' + TITLE, head)
    head = re.sub(r'(<meta property="og:description" content=")[^"]*', r'\g<1>' + DESC, head)
    head = head.replace('https://art.iux.kr/event-beads.html', 'https://art.iux.kr/kit.html')
    head = head.replace('images/og.jpg', 'images/kit/najeon-keycap.jpg')
    svc = {"@context": "https://schema.org", "@type": "Service", "name": "어린이 체험 행사 (만들기 체험 키트)", "serviceType": "출장 체험 행사",
           "description": DESC, "url": "https://art.iux.kr/kit.html", "areaServed": "대한민국", "provider": {"@id": "https://art.iux.kr/#org"}}
    faq = {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [{"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in FAQ]}
    head = re.sub(r'<script type="application/ld\+json">\{"@context": "https://schema.org", "@type": "Service".*?</script>\n', lambda m: '<script type="application/ld+json">%s</script>\n' % json.dumps(svc, ensure_ascii=False), head, flags=re.S)
    head = re.sub(r'<script type="application/ld\+json">\{"@context": "https://schema.org", "@type": "FAQPage".*?</script>\n', lambda m: '<script type="application/ld+json">%s</script>\n' % json.dumps(faq, ensure_ascii=False), head, flags=re.S)
    head = head.replace('<li class="on"><a href="event.html">출장 이벤트', '<li><a href="event.html">출장 이벤트').replace('<li><a href="kit.html">체험 행사</a></li>', '<li class="on"><a href="kit.html">체험 행사</a></li>', 1)
    head = head.replace('<link rel="stylesheet" href="css/common.css">', '<link rel="stylesheet" href="css/common.css">\n<link rel="stylesheet" href="css/kit.css">')
    collage = ''.join('<img src="images/kit/%s.jpg" alt="" class="c%d">' % (s, i) for i, s in enumerate(['dokdo-shaker', 'gat-2', 'xmas-moru', 'crown-2', 'pouch']))
    main = MAIN % dict(
        n=len(KITS), collage=collage,
        tabs=''.join('<button class="tab%s" data-f="%s">%s</button>' % (' on' if k == 'all' else '', k, v) for k, v in CATS),
        cards='\n'.join(card(i, k) for i, k in enumerate(KITS)),
        combos=''.join(combo(i, c) for i, c in enumerate(COMBOS)),
        faq=''.join('<details><summary><span class="q">Q</span>%s<i data-lucide="plus" class="pl"></i></summary><p class="a">%s</p></details>' % (E(q), E(a)) for q, a in FAQ))
    open(OUT, 'w', encoding='utf-8').write(head + main + tail)
    print('kit.html', len(KITS), 'kits')


if __name__ == '__main__':
    build()
