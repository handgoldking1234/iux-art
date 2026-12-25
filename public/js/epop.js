/* 2027 사전 예약 이벤트 팝업 — 메인(첫 화면)에서만 뜸. '닫기'는 이번만, '오늘 하루 보지 않기'만 하루 동안 숨김 (localStorage epopHide)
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
  var w = document.createElement('div');
  w.innerHTML = '<div class="epop" id="epop" role="dialog" aria-modal="true" aria-labelledby="epopT" hidden><div class="epop-card">' +
    '<button type="button" class="epop-x" data-ex aria-label="닫기"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg></button>' +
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
    '<div class="epop-ft"><button type="button" data-eday>오늘 하루 보지 않기</button><button type="button" data-ex>닫기</button></div></div>' +
    '</div></div>';
  var p = w.firstElementChild; document.body.appendChild(p);
  if (window.lucide) lucide.createIcons();
  var last;
  function key(e) { if (e.key === 'Escape') close(); }
  function close(day) { if (day) st('epopHide', today); p.classList.remove('on'); setTimeout(function () { p.hidden = true; }, 300); document.removeEventListener('keydown', key); if (last) last.focus(); }
  setTimeout(function () {
    last = document.activeElement; p.hidden = false; requestAnimationFrame(function () { p.classList.add('on'); });
    document.addEventListener('keydown', key);
    var x = p.querySelector('.epop-x'); if (x) x.focus({ preventScroll: true });
  }, 700);
  p.addEventListener('click', function (e) {
    if (e.target === p || e.target.closest('[data-ex]')) close();
    else if (e.target.closest('[data-eday]')) close(true);
  });
})();
