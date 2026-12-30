/* 메인 팝업 (자동 슬라이드: 1장 혁필화 · 2장 2027 사전 예약) — 메인(첫 화면)에서만 뜸. '닫기'는 이번만, '오늘 하루 보지 않기'만 하루 동안 숨김 (localStorage epopHide)
   common.js가 이 파일을 불러옴. 예전 체험 행사 팝업(kpop.js)은 꺼 둔 상태 — common.js에서 다시 바꾸면 켜짐 */
(function () {
  if (!/^\/(index(\.html)?)?$/.test(location.pathname)) return;
  var today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
  var st = function (k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } };
  if (st('epopHide') === today || document.getElementById('epop')) return;
  if (!document.querySelector('link[href$="css/epop.css"]')) { var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = '/css/epop.css'; document.head.appendChild(l); }
  var row = function (n, href, t, sub, price, extra, was) {
    return '<a class="epop-row' + (extra ? ' best' : '') + '" href="' + href + '"><span class="epop-no">' + n + '</span><span class="epop-tx">' + (/\(2h\)/.test(t) ? '<span class="epop-top">총 4시간</span>' : '') + '<span class="epop-t">' + t + '</span><span class="epop-s" style="display:block">' + sub + '</span></span><span class="epop-p">' + (extra || (was ? '<s><i>정상가 </i>' + was + '만원</s>' : '')) + price + '<span>만원</span><em>+ 체험키트비 별도</em><small class="epop-kit">1인 1,500원~</small></span></a>';
  };
  /* 1장: 혁필화 단독 홍보 (금액은 event-hyukpil.html 요금표와 같게 유지) */
  var pt = function (t, d) { return '<li><b>' + t + '</b><span>' + d + '</span></li>'; };
  var pr = function (t, n, d) { return '<div><small>' + t + '</small><b>' + n + '<i>만원~</i></b><small>' + d + '</small></div>'; };
  var hyukpil = '<section class="epop-slide" role="group" aria-roledescription="슬라이드" aria-label="1 / 2 전통 혁필화">' +
    '<div class="epop-vis hp"><div class="epop-c1"><img src="/images/event2027/w/hyukpil-main-880.webp" alt="새와 나비, 해로 이름을 그린 혁필화 작품"></div>' +
    '<img src="/images/event2027/w/hyukpil-kid-480.webp" alt="완성된 혁필화를 들고 있는 어린이" style="object-position:70% 50%">' +
    '<img src="/images/event2027/w/hyukpil-name-480.webp" alt="세로로 이름을 그린 혁필화">' +
    '<span class="epop-tag">출장 혁필화</span></div>' +
    '<div class="epop-side"><div class="epop-bd"><h2>이름이 그림이 되는 <em>전통 혁필화</em></h2>' +
    '<p class="epop-dl"><b>외국인 손님·어르신</b>께 특히 인기예요</p>' +
    '<p class="epop-lead">가죽 붓에 여러 색을 묻혀, 이름을 새와 꽃, 해와 물결로 그려 드려요.</p>' +
    '<ul class="epop-pt">' + pt('한글도 영문도 가능', '외국인 손님 이름도 그 자리에서 그려 드려요') + pt('이름에 덕담까지', '건강·행복·합격 등 원하는 덕담을 함께 담아요') + pt('받아서 바로 선물로', '현장에서 완성하고 포장해 드려요') + '</ul>' +
    '<p class="epop-for"><b>추천 행사</b><span>기업 VIP 행사</span><span>백화점</span><span>관공서</span><span>외국인 초청</span><span>설·명절</span><span>전통 축제</span></p>' +
    '<div class="epop-pr">' + pr('4시간', 50, '작가 1명') + pr('6시간', 75, '작가 1명') + pr('2개 묶음 4시간', 70, '작가 2명') + '</div>' +
    '<p class="epop-base"><b>서울 기준</b> · 재료비 포함 · VAT 별도<small>경기·인천 및 지방은 일정에 따라 별도 견적이에요</small></p>' +
    '</div><div class="epop-btns"><a class="epop-b1" href="/event-hyukpil.html">혁필화 자세히 보기</a><a class="epop-b2" href="/quote.html#p-hyukpil">혁필화 견적 문의</a></div></div></section>';
  var w = document.createElement('div');
  w.innerHTML = '<div class="epop" id="epop" role="dialog" aria-modal="true" aria-label="IUX ART 이벤트 안내" hidden><div class="epop-card">' +
    '<button type="button" class="epop-x" data-ex aria-label="닫기"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg></button>' +
    '<div class="epop-track" aria-live="off">' + hyukpil +
    '<section class="epop-slide" role="group" aria-roledescription="슬라이드" aria-label="2 / 2 2027 사전 예약 이벤트">' +
    '<div class="epop-vis"><div class="epop-c1"><img src="/images/event2027/w/keycap-deco-880.webp" alt="고양이·발바닥·하트 키캡 꾸미기" style="object-position:50% 100%"><span class="epop-lab" style="color:#222;text-shadow:0 0 6px #fff"><b class="epop-hot">인기</b>DIY 키캡 꾸미기</span></div>' +
    '<img src="/images/event2027/w/caricature-480.webp" alt="캐리커처 완성작을 든 참가자" style="object-position:50% 62%">' +
    '<img src="/images/event2027/w/facepainting-480.webp" alt="크리스마스 트리 페이스페인팅">' +
    '<span class="epop-tag">2027 사전 예약</span></div>' +
    '<div class="epop-side"><div class="epop-bd"><h2 id="epopT">2027년 <em>사전 예약 이벤트</em></h2>' +
    '<p class="epop-dl"><b>2.28까지 예약 확정 시</b> 이 가격 · 선착순 마감</p>' +
    '<p class="epop-base"><b>서울 4시간 기준</b> · 체험키트비 · VAT 별도<small>경기·인천 및 지방은 일정에 따라 별도 견적이에요</small></p>' +
    row(1, '/quote.html#p-kit', '체험 행사 단독 <small>4시간</small>', '전담 매니저 2인 · <span style="white-space:nowrap">키트 기획·제작부터 현장 운영까지</span>', 42, '', 50) +
    row(2, '/quote.html#p-caricature-kit', '캐리커처<small class="h">(2h)</small> + 체험 행사<small class="h">(2h)</small>', '작가 2인 투입 · 2시간씩 순차 진행', 54, '', 60) +
    row(3, '/quote.html#p-facepainting-kit', '페이스페인팅<small class="h">(2h)</small> + 체험 행사<small class="h">(2h)</small>', '작가 2인 투입 · 2시간씩 순차 진행', 54, '', 60) +
    row(4, '/quote.html#p-caricature-kit', '4시간 동안 동시 진행 패키지', '총 4인 투입 · 4시간 동안 동시 운영 (작가 2인 + 전담 매니저 2인)', 80, '<s>정상가 100만원</s><b class="sale">할인!</b>') +
    '<a class="epop-more" href="/quote.html#p-kit"><b>찾는 체험이 없나요?</b> 행사 컨셉 상담 후 딱 맞는 키트를 찾아 드려요<i>›</i></a>' +
    '</div><div class="epop-btns"><a class="epop-b1" href="/kit.html">체험 둘러보기</a><a class="epop-b2" href="/quote.html#p-kit">2027 사전 예약 문의</a></div>' +
    '</div></section></div>' +
    '<div class="epop-ft"><button type="button" data-eday>오늘 하루 보지 않기</button><div class="epop-nav"><button type="button" data-ego="-1" aria-label="이전 팝업">‹</button><button type="button" class="epop-dot" data-eto="0" aria-label="혁필화 보기"></button><button type="button" class="epop-dot" data-eto="1" aria-label="2027 사전 예약 보기"></button><button type="button" data-ego="1" aria-label="다음 팝업">›</button><button type="button" class="epop-play" data-eplay></button></div><button type="button" data-ex>닫기</button></div>' +
    '</div></div>';
  var p = w.firstElementChild; document.body.appendChild(p);
  if (window.lucide) lucide.createIcons();
  /* 자동 슬라이드: 6초마다. 금액·버튼 링크에 마우스를 올리면 잠시 멈추고, 직접 넘기거나 일시정지를 누르면 자동 넘김을 끈다 */
  var S = [].slice.call(p.querySelectorAll('.epop-slide')), D = [].slice.call(p.querySelectorAll('.epop-dot')), pb = p.querySelector('.epop-play');
  var cur = 0, over = false, tm, auto = !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  function show(n) {
    cur = (n + S.length) % S.length;
    S.forEach(function (x, i) { x.classList.toggle('on', i === cur); x.classList.toggle('before', i < cur); x.inert = i !== cur; });
    D.forEach(function (x, i) { x.classList.toggle('on', i === cur); if (i === cur) x.setAttribute('aria-current', 'true'); else x.removeAttribute('aria-current'); });
  }
  function play(v) {
    auto = v; clearInterval(tm);
    pb.innerHTML = v ? '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/></svg>' : '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>';
    pb.setAttribute('aria-label', v ? '자동 넘김 멈추기' : '자동 넘김 켜기');
    if (v) tm = setInterval(function () { if (!over && !document.hidden) show(cur + 1); }, 6000);
  }
  show(0);
  var tr = p.querySelector('.epop-track'), sx = null, sy = 0;
  tr.addEventListener('pointerover', function (e) { over = e.pointerType === 'mouse' && !!e.target.closest('a'); });
  tr.addEventListener('pointerleave', function () { over = false; });
  tr.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
  tr.addEventListener('touchend', function (e) {
    if (sx === null) return; var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; sx = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) { play(false); show(cur + (dx < 0 ? 1 : -1)); }
  }, { passive: true });
  var last;
  function key(e) { if (e.key === 'Escape') close(); }
  function close(day) { clearInterval(tm); if (day) st('epopHide', today); p.classList.remove('on'); setTimeout(function () { p.hidden = true; }, 300); document.removeEventListener('keydown', key); if (last) last.focus(); }
  setTimeout(function () {
    last = document.activeElement; p.hidden = false; requestAnimationFrame(function () { p.classList.add('on'); });
    document.addEventListener('keydown', key); play(auto);
    var x = p.querySelector('.epop-x'); if (x) x.focus({ preventScroll: true });
  }, 700);
  p.addEventListener('click', function (e) {
    if (e.target === p || e.target.closest('[data-ex]')) close();
    else if (e.target.closest('[data-eday]')) close(true);
    else if (e.target.closest('[data-eplay]')) play(!auto);
    else { var g = e.target.closest('[data-ego]'), t = e.target.closest('[data-eto]'); if (g || t) { play(false); show(g ? cur + (+g.dataset.ego) : +t.dataset.eto); } }
  });
})();
