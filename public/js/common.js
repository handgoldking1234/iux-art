/* IUX ART — 공통 스크립트 (퍼블리싱용 간단 스크립트) */
(function () {
  var d = document;
  var $ = function (s, c) { return (c || d).querySelector(s); };
  var $$ = function (s, c) { return [].slice.call((c || d).querySelectorAll(s)); };
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (window.lucide) lucide.createIcons();
  d.documentElement.classList.add('js');

  /* ---------- 토스트 ---------- */
  var toastEl = $('#toast');
  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastEl._t);
    toastEl._t = setTimeout(function () { toastEl.classList.remove('show'); }, 2600);
  }

  /* ---------- 헤더 / 모바일 메뉴 ---------- */
  var hd = $('#hd'), menuBtn = $('#menuBtn');
  function setMenu(open) {
    hd.classList.toggle('open', open);
    d.body.classList.toggle('menu-open', open);
    menuBtn.setAttribute('aria-expanded', open);
    menuBtn.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
  }
  if (menuBtn) {
    menuBtn.addEventListener('click', function () { setMenu(!hd.classList.contains('open')); });
    $$('#nav a').forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
    addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });
    addEventListener('resize', function () { if (innerWidth > 1024) setMenu(false); });
  }

  /* ---------- 스크롤 등장 + 숫자 카운트 ---------- */
  function countUp(el) {
    var to = +el.dataset.count;
    if (reduce || !to) return;
    var t0 = null, dur = 1600;
    function step(t) {
      if (!t0) t0 = t;
      var p = Math.min(1, (t - t0) / dur);
      p = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(to * p).toLocaleString('ko-KR');
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      e.target.classList.add('in');
      $$('[data-count]', e.target).forEach(countUp);
      if (e.target.matches('[data-count]')) countUp(e.target);
      io.unobserve(e.target);
    });
  }, { threshold: .15 });
  $$('.rv, .scrib').forEach(function (el) { io.observe(el); });
  setTimeout(function () { $$('.rv').forEach(function (el) { el.classList.add('in'); }); }, 3500);

  /* ---------- 히어로 확장 + 콜라주 패럴랙스 (메인) ---------- */
  var hm = $('#heroMedia'), collage = $('.collage'), cols = $$('[data-speed]');
  function onScroll() {
    var y = scrollY;
    if (hd) hd.classList.toggle('scrolled', y > 8);
    if (hm) {
      var vw = d.documentElement.clientWidth, base = Math.min(1140, vw - 40);
      var p = reduce ? 0 : Math.min(1, Math.max(0, y / 420));
      hm.style.width = (base + (vw - base) * p) + 'px';
      hm.style.borderRadius = (28 * (1 - p)) + 'px';
    }
    if (collage && (reduce || innerWidth < 721)) cols.forEach(function (c) { c.style.transform = ''; });
    else if (collage) {
      var r = collage.getBoundingClientRect(), mid = r.top + r.height / 2 - innerHeight / 2;
      cols.forEach(function (c) { c.style.transform = 'translateY(' + (mid * +c.dataset.speed) + 'px)'; });
    }
  }
  var ticking = false;
  addEventListener('scroll', function () {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () { onScroll(); ticking = false; });
  }, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();

  /* ---------- 서비스 캐러셀 (메인) ---------- */
  var car = $('#svc');
  if (car) {
    var track = $('.track', car), items = [].slice.call(track.children), pager = $('#svcPager'), idx = 1, timer;
    items.forEach(function () { pager.appendChild(d.createElement('i')); });
    var dots = [].slice.call(pager.children);
    var go = function (n) {
      idx = (n + items.length) % items.length;
      items.forEach(function (el, k) { el.classList.toggle('on', k === idx); });
      dots.forEach(function (el, k) { el.classList.toggle('on', k === idx); });
      var el = items[idx];
      track.style.transform = 'translateX(' + (-(el.offsetLeft + el.offsetWidth / 2 - car.clientWidth / 2)) + 'px)';
    };
    var auto = function () { clearInterval(timer); if (!reduce) timer = setInterval(function () { go(idx + 1); }, 4500); };
    $('#svcPrev').onclick = function () { go(idx - 1); auto(); };
    $('#svcNext').onclick = function () { go(idx + 1); auto(); };
    car.addEventListener('mouseenter', function () { clearInterval(timer); });
    car.addEventListener('mouseleave', auto);
    var sx = null;
    car.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; }, { passive: true });
    car.addEventListener('touchend', function (e) {
      if (sx === null) return;
      var dx = e.changedTouches[0].clientX - sx;
      if (Math.abs(dx) > 40) { go(idx + (dx < 0 ? 1 : -1)); auto(); }
      sx = null;
    });
    addEventListener('resize', function () { go(idx); });
    go(idx); auto();
  }

  /* ---------- 가로 스크롤 목록 (후기) ---------- */
  var ts = $('#tscroll');
  if (ts) {
    var stepW = function () { var c = $('.tcard', ts); return c ? c.offsetWidth + 20 : 300; };
    $('#tPrev').onclick = function () { ts.scrollBy({ left: -stepW(), behavior: 'smooth' }); };
    $('#tNext').onclick = function () { ts.scrollBy({ left: stepW(), behavior: 'smooth' }); };
  }

  /* ---------- CTA 컨페티 ---------- */
  if (!reduce) $$('.confetti').forEach(function (cf) {
    var colors = ['#FFC800', '#FFE680', '#FF8A1F', '#FF3D7F', '#FFFFFF'];
    for (var i = 0; i < 28; i++) {
      var c = d.createElement('i');
      c.style.left = Math.random() * 100 + '%';
      c.style.background = colors[i % colors.length];
      c.style.animationDuration = (5 + Math.random() * 5) + 's';
      c.style.animationDelay = (-Math.random() * 10) + 's';
      cf.appendChild(c);
    }
  });

  /* ---------- 하단 프로모 배너 ---------- */
  var promoX = $('#promoX');
  if (promoX) promoX.onclick = function () { $('#promo').classList.add('hide'); };

  /* ---------- 카테고리 필터 (주문제작·작가·후기·FAQ·교육) ---------- */
  $$('[data-filter]').forEach(function (group) {
    var tabs = $$('.tab', group), target = $(group.dataset.filter);
    if (!target) return;
    var items = $$('[data-cat]', target), countEl = $('[data-count-of="' + group.dataset.filter + '"]');
    function apply(f) {
      var n = 0;
      tabs.forEach(function (t) { t.classList.toggle('on', t.dataset.f === f); t.setAttribute('aria-pressed', t.dataset.f === f); });
      items.forEach(function (it) {
        var show = f === 'all' || it.dataset.cat.split(' ').indexOf(f) > -1;
        it.hidden = !show;
        if (show) n++;
      });
      if (countEl) countEl.textContent = n;
      /* data-lead="분류" 가 붙은 항목은 그 분류를 골랐을 때 맨 앞에 보이게 (다른 분류에서는 원래 순서) */
      if (hasLead) {
        var lead = items.filter(function (it) { return it.dataset.lead === f; }), rest = items.filter(function (it) { return it.dataset.lead !== f; });
        var order = lead.concat(rest), same = order.every(function (it, i) { return target.children[i] === it; });
        if (!same && items.every(function (it) { return it.parentNode === target; })) order.forEach(function (it) { target.appendChild(it); });
      }
    }
    var hasLead = items.some(function (it) { return it.dataset.lead; });
    var useHash = group.hasAttribute('data-hash');
    function fromHash() {
      var h = location.hash.slice(1);
      apply(tabs.some(function (t) { return t.dataset.f === h; }) ? h : 'all');
    }
    tabs.forEach(function (t) {
      t.addEventListener('click', function () {
        apply(t.dataset.f);
        if (useHash) {
          if (t.dataset.f === 'all') { if (location.hash) location.hash = 'all'; }
          else location.hash = t.dataset.f;
        }
      });
    });
    if (useHash) { fromHash(); addEventListener('hashchange', fromHash); } else apply('all');
  });

  /* ---------- 탭 전환 (로그인/회원가입) ---------- */
  $$('[data-tabs]').forEach(function (g) {
    var btns = $$('[data-tab]', g), wrap = g.closest('[data-tabwrap]') || d;
    btns.forEach(function (b) {
      b.addEventListener('click', function () {
        btns.forEach(function (x) { x.classList.toggle('on', x === b); x.setAttribute('aria-selected', x === b); });
        $$('[data-pane]', wrap).forEach(function (p) { p.hidden = p.dataset.pane !== b.dataset.tab; });
      });
    });
  });

  /* ---------- 데모 폼 (실제 전송은 개발 단계에서 연결) ---------- */
  $$('form[data-demo]').forEach(function (f) {
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!f.checkValidity()) { f.reportValidity(); return; }
      /* 문의 내용 보내기: studio 문의함(IUX Cloud) + IUX ART 서버(있을 때) */
      try {
        var data = {};
        [].forEach.call(f.elements, function (el) {
          var k = el.name || el.id;
          if (!k || el.disabled || el.type === 'file' || el.type === 'submit' || el.type === 'button') return;
          if ((el.type === 'checkbox' || el.type === 'radio') && !el.checked) return;
          var v = el.type === 'checkbox' && el.value === 'on' ? true : el.value;
          if (data[k] === undefined) data[k] = v; else data[k] = [].concat(data[k], v);
        });
        var page = location.pathname.split('/').pop() || 'index.html';
        /* studio.iux.kr 문의함으로 (방문 통계와 연결) → 결과와 함께 IUX ART 서버에도 기록 */
        var cloud = window.IUXArtSend ? window.IUXArtSend(page, data).then(function () { return true; }, function () { return false; }) : Promise.resolve(false);
        cloud.then(function (ok) {
          if (window.fetch) fetch('/api/inquiry', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ page: page, form: f.id || '', data: data, cloud: ok }) }).catch(function () {});
        });
      } catch (err) {}
      var ok = f.dataset.success && $(f.dataset.success);
      if (ok) {
        f.hidden = true;
        ok.hidden = false;
        ok.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
      } else {
        toast(f.dataset.msg || '접수되었습니다.');
        if (f.dataset.reset !== 'no') f.reset();
      }
    });
  });
  $$('[data-toast]').forEach(function (b) {
    b.addEventListener('click', function (e) { e.preventDefault(); toast(b.dataset.toast); });
  });


  /* ---------- 기간 달력 (YYYY-MM-DD ~ YYYY-MM-DD) ---------- */
  var pad = function (n) { return (n < 10 ? '0' : '') + n; };
  var ymd = function (dt) { return dt.getFullYear() + '-' + pad(dt.getMonth() + 1) + '-' + pad(dt.getDate()); };
  var parse = function (v) { var p = v.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); };
  var todayStr = ymd(new Date());
  $$('.daterange').forEach(function (wrap) {
    var input = $('.dr-input', wrap), hs = $('[data-start]', wrap), he = $('[data-end]', wrap);
    var pop = d.createElement('div');
    pop.className = 'dr-pop'; pop.hidden = true;
    pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', '기간 선택');
    wrap.appendChild(pop);
    var start = '', end = '', hover = '';
    var view = new Date(); view.setDate(1);
    var two = function () { return innerWidth > 720; };

    function monthHTML(base) {
      var y = base.getFullYear(), m = base.getMonth();
      var first = new Date(y, m, 1).getDay(), last = new Date(y, m + 1, 0).getDate();
      var h = '<div class="dr-month"><p class="dr-title">' + y + '년 ' + (m + 1) + '월</p><div class="dr-grid">';
      '일월화수목금토'.split('').forEach(function (w, i) { h += '<span class="dr-w' + (i === 0 ? ' sun' : i === 6 ? ' sat' : '') + '">' + w + '</span>'; });
      for (var i = 0; i < first; i++) h += '<span></span>';
      var to = end || (start && hover && hover > start ? hover : '');
      for (var dd = 1; dd <= last; dd++) {
        var v = y + '-' + pad(m + 1) + '-' + pad(dd), dow = (first + dd - 1) % 7;
        var c = 'dr-d' + (dow === 0 ? ' sun' : dow === 6 ? ' sat' : '');
        if (v < todayStr) c += ' past';
        if (v === todayStr) c += ' today';
        if (v === start) c += ' s';
        if (v === (end || '')) c += ' e';
        if (start && to && v > start && v < to) c += ' in';
        if (start && to && v === start) c += ' has-e';
        h += '<button type="button" class="' + c + '" data-v="' + v + '"' + (v < todayStr ? ' disabled' : '') + '>' + dd + '</button>';
      }
      return h + '</div></div>';
    }
    function label() {
      if (!start) return '시작일을 눌러 주세요';
      if (!end) return start + ' ~ 종료일을 눌러 주세요';
      var days = Math.round((parse(end) - parse(start)) / 864e5) + 1;
      return (start === end ? start : start + ' ~ ' + end) + ' · ' + days + '일';
    }
    function render() {
      var next = new Date(view.getFullYear(), view.getMonth() + 1, 1);
      pop.innerHTML = '<div class="dr-head"><button type="button" class="dr-nav" data-nav="-1" aria-label="이전 달">‹</button><button type="button" class="dr-nav" data-nav="1" aria-label="다음 달">›</button></div>'
        + '<div class="dr-months">' + monthHTML(view) + (two() ? monthHTML(next) : '') + '</div>'
        + '<div class="dr-foot"><span class="dr-sel">' + label() + '</span><button type="button" class="dr-btn ghost" data-act="reset">초기화</button><button type="button" class="dr-btn" data-act="ok"' + (start ? '' : ' disabled') + '>적용</button></div>';
    }
    function commit() {
      var e = end || start;
      hs.value = start; he.value = start ? e : '';
      input.value = !start ? '' : (e === start ? start : start + ' ~ ' + e);
      input.setCustomValidity('');
      input.dispatchEvent(new Event('input', { bubbles: true }));
    }
    function open() {
      start = hs.value; end = he.value || '';
      if (start) { view = parse(start); view.setDate(1); }
      render(); pop.hidden = false; wrap.classList.add('open');
    }
    function close() { pop.hidden = true; wrap.classList.remove('open'); }

    input.addEventListener('click', open);
    input.addEventListener('focus', open);
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Tab') { close(); return; }
      if (e.key === 'Escape') { close(); return; }
      if (e.key === 'Backspace' || e.key === 'Delete') { start = end = ''; commit(); render(); }
      e.preventDefault();
    });
    pop.addEventListener('mousedown', function (e) { e.preventDefault(); });
    pop.addEventListener('mouseover', function (e) {
      var b = e.target.closest('.dr-d');
      if (b && start && !end && b.dataset.v !== hover) { hover = b.dataset.v; render(); }
    });
    pop.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.nav) { view.setMonth(view.getMonth() + (+b.dataset.nav)); render(); return; }
      if (b.dataset.act === 'reset') { start = end = hover = ''; commit(); render(); return; }
      if (b.dataset.act === 'ok') { if (start && !end) end = start; commit(); close(); return; }
      var v = b.dataset.v;
      if (!v) return;
      if (!start || end) { start = v; end = ''; hover = ''; }
      else if (v < start) { end = start; start = v; }
      else end = v;
      render();
      if (start && end) { commit(); setTimeout(close, 180); }
    });
    d.addEventListener('mousedown', function (e) { if (!wrap.contains(e.target)) close(); });
    d.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
    addEventListener('resize', function () { if (!pop.hidden) render(); });
  });

  /* ---------- 행사 견적 단계 폼 ---------- */
  var q = $('#quoteForm');
  if (q) {
    var panes = $$('.qpane', q), marks = $$('.stepper span'), cur = 0;
    var show = function (i, scroll) {
      cur = i;
      panes.forEach(function (p, k) { p.hidden = k !== i; });
      marks.forEach(function (m, k) { m.classList.toggle('on', k === i); m.classList.toggle('done', k < i); });
      if (scroll) scrollTo({ top: q.getBoundingClientRect().top + scrollY - 110, behavior: reduce ? 'auto' : 'smooth' });
    };
    $$('[data-next]', q).forEach(function (b) {
      b.addEventListener('click', function () {
        if (cur === 0 && !$$('input[name="prog"]:checked', q).length) { toast('프로그램을 1개 이상 선택해 주세요.'); return; }
        var bad = $$('input,select,textarea', panes[cur]).filter(function (el) { return !el.checkValidity(); })[0];
        if (bad) { bad.reportValidity(); return; }
        show(cur + 1, true);
      });
    });
    $$('[data-prev]', q).forEach(function (b) { b.addEventListener('click', function () { show(cur - 1, true); }); });
    var sum = function () {
      var progs = $$('input[name="prog"]:checked', q).map(function (i) { return i.value; });
      $('#sumProg').textContent = progs.length ? progs.join(', ') : '선택 전';
      ['date', 'time', 'place', 'people', 'evtype'].forEach(function (k) {
        var el = q.querySelector('[name="' + k + '"]'), out = $('#sum_' + k);
        if (el && out) out.textContent = el.value ? el.value + (k === 'people' ? '명' : '') : '-';
      });
      /* 행사 기간: YYYY-MM-DD ~ YYYY-MM-DD (일수 표시) */
      var ds = q.querySelector('[name="date"]'), de = q.querySelector('[name="date_end"]');
      if (ds && de) {
        var txt = '-';
        if (ds.value) {
          var end = de.value || ds.value;
          var days = Math.round((new Date(end) - new Date(ds.value)) / 864e5) + 1;
          txt = (end === ds.value ? ds.value : ds.value + ' ~ ' + end) + ' (' + days + '일)';
        }
        $('#sum_date').textContent = txt;
      }
      var ppl = +(q.querySelector('[name="people"]').value || 0);
      /* 작가 1명이 4시간에 100명 이상 */
      $('#sumArtist').textContent = ppl ? '4시간 약 ' + (ppl * 100).toLocaleString('ko-KR') + '명 이상' : '-';
    };
    /* 작품 갤러리에서 '이 작가로 견적 문의' → #a-c07 */
    var am = location.hash.match(/^#a-([a-z])-?(\d+)$/i);
    if (am) {
      var code = am[1].toUpperCase() + '-' + am[2];
      var msg = q.querySelector('[name="msg"]');
      if (msg && msg.value.indexOf(code) < 0) msg.value = '희망 작가: IUX 작가 ' + code + (msg.value ? '\n' + msg.value : '');
      var want = { C: '컬러 캐리커처', F: '페이스페인팅', K: '캘리그라피' }[code[0]];
      if (want) $$('input[name="prog"]', q).forEach(function (c) { if (c.value === want) c.checked = true; });
      setTimeout(function () { toast('희망 작가 ' + code + '를 요청 사항에 넣었어요.'); }, 400);
    }
    /* 행사 후기 현장 스케치에서 '이 프로그램 견적 문의' → #p-caricature */
    var pm = location.hash.match(/^#p-([a-z-]+)$/);
    var PN = { kit: '체험 키트 행사', pepero: '빼빼로 만들기', caricature: '컬러 캐리커처', facepainting: '페이스페인팅', calligraphy: '캘리그라피', tarot: '타로카드', balloon: '요술풍선 삐에로', henna: '헤나', hyukpil: '혁필화', handcare: '손마사지 & 네일아트', custompaint: '커스텀 페인팅', beads: '비즈공예' };
    if (pm) pm[1].split('-').forEach(function (k) { if (PN[k]) $$('input[name="prog"]', q).forEach(function (c) { if (c.value === PN[k]) c.checked = true; }); });
    /* 체험 키트 행사 함께 고르기 권유: 캐리커처·페이스페인팅·풍선을 골랐는데 체험이 없으면 보여 줌 */
    var kn = $('#kitNudge'), kitBox = q.querySelector('input[name="prog"][value="체험 키트 행사"]');
    var nudge = function () {
      if (!kn || !kitBox) return;
      var picked = $$('input[name="prog"]:checked', q).map(function (i) { return i.value; });
      kn.hidden = kitBox.checked || !picked.some(function (v) { return /캐리커처|페이스페인팅|요술풍선/.test(v); });
    };
    if (kn) { q.addEventListener('change', nudge); $('#kitAdd').onclick = function () { kitBox.checked = true; kitBox.dispatchEvent(new Event('change', { bubbles: true })); toast('체험 키트 행사를 함께 골랐어요.'); }; nudge(); }
    q.addEventListener('input', sum);
    q.addEventListener('change', sum);
    sum(); show(0, false);
  }

  /* ---------- 상품 상세: 썸네일 · 옵션 금액 ---------- */
  var pd = $('#pdForm');
  if (pd) {
    var main = $('#pdMain');
    $$('.pd-thumbs button').forEach(function (b) {
      b.addEventListener('click', function () {
        $$('.pd-thumbs button').forEach(function (x) { x.classList.toggle('on', x === b); });
        var im = new Image();
        im.src = b.dataset.src;
        im.alt = b.dataset.alt || '';
        main.innerHTML = '';
        main.appendChild(im);
      });
    });
    var qty = $('#qty');
    var calc = function () {
      var add = $$('select', pd).reduce(function (s, el) { return s + (+(el.selectedOptions[0].dataset.add || 0)); }, 0);
      var n = Math.max(1, +qty.value || 1);
      $('#total').textContent = ((+pd.dataset.base + add) * n).toLocaleString('ko-KR') + '원';
    };
    $$('[data-qty]', pd).forEach(function (b) {
      b.addEventListener('click', function () { qty.value = Math.max(1, (+qty.value || 1) + (+b.dataset.qty)); calc(); });
    });
    pd.addEventListener('change', calc);
    pd.addEventListener('input', calc);
    calc();
  }

  /* ---------- 게시판 검색 (데모) ---------- */
  $$('form.searchbar').forEach(function (f) {
    f.addEventListener('submit', function (e) { e.preventDefault(); toast('검색 기능은 개발 단계에서 연결됩니다.'); });
  });
})();

/* ---------- 메인 비주얼: 이벤트 롤링 ---------- */
(function () {
  var hs = document.getElementById('heroSlider'); if (!hs) return;
  var slides = [].slice.call(hs.querySelectorAll('.hs-slide')), tabs = [].slice.call(hs.querySelectorAll('.hs-tab'));
  var cur = 0, DUR = 5000, t = null, start = 0, left = DUR, stopped = matchMedia('(prefers-reduced-motion: reduce)').matches;
  hs.style.setProperty('--hs-dur', DUR / 1000 + 's');
  function go(n) {
    cur = (n + slides.length) % slides.length;
    slides.forEach(function (s, i) { var on = i === cur; s.classList.toggle('on', on); s.setAttribute('aria-hidden', !on); var a = s.querySelector('.easel'); if (a) a.tabIndex = on ? 0 : -1; });
    tabs.forEach(function (b, i) { var on = i === cur; b.classList.remove('on'); void b.offsetWidth; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
    var tb = tabs[cur], bar = tb.parentNode; bar.scrollTo({ left: tb.offsetLeft - bar.clientWidth / 2 + tb.clientWidth / 2, behavior: 'smooth' });
    document.getElementById('hsName').textContent = tb.textContent;
    left = DUR; schedule();
  }
  function schedule() { clearTimeout(t); if (stopped || hs.classList.contains('paused')) return; start = Date.now(); t = setTimeout(function () { go(cur + 1); }, left); }
  function pause() { if (stopped) return; hs.classList.add('paused'); clearTimeout(t); left = Math.max(300, left - (Date.now() - start)); }
  function resume() { if (!hs.classList.contains('paused')) return; hs.classList.remove('paused'); schedule(); }
  tabs.forEach(function (b, i) { b.addEventListener('click', function () { go(i); }); });
  hs.querySelector('.prev').addEventListener('click', function () { go(cur - 1); });
  hs.querySelector('.next').addEventListener('click', function () { go(cur + 1); });
  var play = hs.querySelector('.hs-play');
  function setStop(v) { stopped = v; hs.classList.toggle('stopped', v); play.setAttribute('aria-label', v ? '자동 넘김 시작' : '자동 넘김 멈춤'); if (v) clearTimeout(t); else { left = DUR; go(cur); } }
  play.addEventListener('click', function () { setStop(!stopped); });
  hs.addEventListener('mouseenter', pause); hs.addEventListener('mouseleave', resume);
  hs.addEventListener('focusin', pause); hs.addEventListener('focusout', function (e) { if (!hs.contains(e.relatedTarget)) resume(); });
  var x0 = null;
  hs.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
  hs.addEventListener('touchend', function (e) { if (x0 === null) return; var dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 40) go(cur + (dx < 0 ? 1 : -1)); x0 = null; });
  hs.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft') go(cur - 1); if (e.key === 'ArrowRight') go(cur + 1); });
  document.addEventListener('visibilitychange', function () { if (document.hidden) pause(); else resume(); });
  if (stopped) hs.classList.add('stopped');
  schedule();
})();

/* 대표 전화번호: 관리자 > 설정에서 바꾼 번호로 화면의 번호를 바꿔 끼움 */
(function () {
  var BASE = '010-6601-6143', KEY = 'iux-phone', shown = BASE;
  var ok = function (p) { return typeof p === 'string' && /^[0-9+][0-9\- ]{6,18}[0-9]$/.test(p); };
  var digits = function (p) { return p.replace(/[^0-9+]/g, ''); };
  function apply(p) {
    if (!ok(p) || p === shown) return;
    var from = shown, w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null), n, list = [];
    while ((n = w.nextNode())) if (n.nodeValue.indexOf(from) > -1 && !/^(SCRIPT|STYLE|TEXTAREA)$/.test(n.parentNode.nodeName)) list.push(n);
    list.forEach(function (x) { x.nodeValue = x.nodeValue.split(from).join(p); });
    [].forEach.call(document.querySelectorAll('a[href^="tel:"]'), function (a) { if (digits(a.getAttribute('href').slice(4)) === digits(from)) a.setAttribute('href', 'tel:' + digits(p)); });
    shown = p;
  }
  try { var c = localStorage.getItem(KEY); if (c) apply(c); } catch (e) {}
  if (!window.fetch || location.protocol === 'file:') return;
  fetch('/api/site').then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
    if (!j || !ok(j.phone)) return;
    apply(j.phone); try { localStorage.setItem(KEY, j.phone); } catch (e) {}
  }).catch(function () {});
})();

/* 체험 행사 안내 팝업 불러오기 */
/* 2027 사전 예약 이벤트 팝업 (예전 체험 행사 팝업: /js/kpop.js) */
(function () { var k = document.createElement('script'); k.src = '/js/epop.js'; k.defer = true; document.body.appendChild(k); })();
