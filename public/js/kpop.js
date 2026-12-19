/* 체험 행사 안내 팝업 — 공개 페이지마다 뜸. '닫기'는 이번만, '오늘 하루 보지 않기'만 하루 동안 숨김 (localStorage kpopHide)
   common.js가 이 파일을 불러옴. 견적 문의·체험 행사·로그인 같은 화면에서는 띄우지 않음 */
(function () {
  var path = location.pathname;
  if (/\/(quote|kit|login|reset|report|edu-apply|edu-qna|product)\.html$/.test(path) || /^\/(admin|artist|eunseo|dalhae|opal|mail|blog-desk)\//.test(path)) return;
  var today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
  var st = function (k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } };
  if (st('kpopHide') === today || document.getElementById('kpop')) return;
  if (!document.querySelector('link[href$="css/kit.css"]')) { var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = '/css/kit.css'; document.head.appendChild(l); }
  var w = document.createElement('div');
  w.innerHTML = "<div class=\"kpop\" id=\"kpop\" role=\"dialog\" aria-modal=\"true\" aria-labelledby=\"kpopT\" hidden>\n  <div class=\"kpop-card\">\n    <button type=\"button\" class=\"kpop-x\" data-kx aria-label=\"닫기\"><i data-lucide=\"x\"></i></button>\n    <div class=\"kpop-vis\"><img src=\"/images/kit/najeon-keycap.jpg\" alt=\"자개 키캡 키링 만들기 체험 완성 예시\"><img src=\"/images/kit/gat-2.jpg\" alt=\"전통 갓을 만들어 쓴 아이\"><img src=\"/images/kit/xmas-moru.jpg\" alt=\"모루 크리스마스 키링\"><span class=\"kpop-tag\">NEW · 체험 행사</span></div>\n    <div class=\"kpop-side\">\n      <div class=\"kpop-bd\">\n        <h2 id=\"kpopT\">아이들이 직접 만드는<br><em>체험 행사</em>도 함께해요</h2>\n        <p>전통 갓·복주머니, 자개 키캡 키링, 크리스마스 팔찌까지 100종이 넘는 만들기 체험. <b>체험 행사만 단독으로도</b>, 다른 프로그램과 함께도 진행 가능합니다.</p>\n        <ul class=\"kpop-mix\"><li class=\"solo\">체험 행사 단독 OK</li><li>캐리커처 <b>+</b> 체험</li><li>페이스페인팅 <b>+</b> 체험</li></ul>\n        <div class=\"kpop-find\"><i data-lucide=\"search-check\"></i><span>원하는 구성과 행사 컨셉을 알려 주시면 운영 방법과 인원, 어울리는 체험 제품까지 <b>최대한 찾아서 제안</b>해 드려요.</span></div>\n      </div>\n      <div class=\"kpop-foot\">\n        <div class=\"kpop-btns\"><a href=\"/kit.html\" class=\"btn btn-ghost\">체험 둘러보기</a><a href=\"/quote.html#p-kit\" class=\"btn btn-brand\">견적 문의하기</a></div>\n        <div class=\"kpop-ft\"><button type=\"button\" data-kday>오늘 하루 보지 않기</button><button type=\"button\" data-kx>닫기</button></div>\n      </div>\n    </div>\n  </div>\n</div>";
  var p = w.firstElementChild; document.body.appendChild(p);
  if (window.lucide) lucide.createIcons();
  var last;
  function key(e) { if (e.key === 'Escape') close(); }
  function close(day) { if (day) st('kpopHide', today); p.classList.remove('on'); setTimeout(function () { p.hidden = true; }, 300); document.removeEventListener('keydown', key); if (last) last.focus(); }
  setTimeout(function () {
    last = document.activeElement; p.hidden = false; requestAnimationFrame(function () { p.classList.add('on'); });
    document.addEventListener('keydown', key);
    var x = p.querySelector('.kpop-x'); if (x) x.focus({ preventScroll: true });
  }, 700);
  p.addEventListener('click', function (e) {
    if (e.target === p || e.target.closest('[data-kx]')) close();
    else if (e.target.closest('[data-kday]')) close(true);
  });
})();
