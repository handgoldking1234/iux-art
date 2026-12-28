/* IUX ART 관리자 — 페이지별 화면 (시안용 간단 스크립트) */

/* 관리자 화면을 연 브라우저는 홈페이지 방문 집계(유입 분석)에서 뺌 */
try { localStorage.setItem('iuxNoTrack', '1'); } catch (e) {}
(function () {
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return [].slice.call((c || document).querySelectorAll(s)); };
  var I = IUX, db = function () { return I.db; }, E = I.esc;
  var page = document.body.dataset.page;

  /* ---------- 모바일 메뉴 ---------- */
  (function () {
    var side = $('#side'), btn = $('#sideBtn'); if (!btn) return;
    function set(o) { side.classList.toggle('open', o); btn.setAttribute('aria-expanded', o); btn.setAttribute('aria-label', o ? '메뉴 닫기' : '메뉴 열기'); }
    btn.addEventListener('click', function () { set(!side.classList.contains('open')); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') set(false); });
    matchMedia('(min-width:901px)').addEventListener('change', function (e) { if (e.matches) set(false); });
  })();

  /* ---------- 사이드바 숫자·초기화 ---------- */
  function sideCounts() {
    var d = db();
    var c = {
      jobs: d.jobs.filter(function (j) { return j.status === 'review' || (!j.hidden && (j.apps || []).some(function (p) { return p.s === 'selected' && p.cancelReq; })); }).length + d.quotes.length,
      artists: d.artists.filter(function (a) { return a.status === 'pending'; }).length,
      photos: (d.posts || []).filter(function (p) { return p.state === 'pending'; }).length,
      reports: reportsReady().length,
      schedule: d.jobs.filter(function (j) { return !j.hidden && (j.status === 'confirmed' || j.status === 'done') && j.start <= I.today && I.today <= j.end; }).length,
      settle: I.settlements().filter(function (r) { return r.state === 'due' || r.state === 'needinfo' || r.state === 'needpay'; }).length
    };
    Object.keys(c).forEach(function (k) {
      var el = $('[data-cnt="' + k + '"]');
      if (el) { el.textContent = c[k]; el.hidden = !c[k]; }
    });
  }
  var rb = $('#resetDemo');
  if (rb && window.__IUX_MODE) rb.hidden = true;
  if (rb) rb.addEventListener('click', function () {
    I.modal('<div class="mh"><h3>예시 데이터 초기화</h3><button class="x" data-close aria-label="닫기"><i data-lucide="x"></i></button></div><p class="muted">이 브라우저에서 바꾼 공고·작가·정산 내용을 처음 상태로 되돌립니다.</p><div class="mf"><button class="btn btn-o" data-close>취소</button><button class="btn btn-k" id="doReset">초기화</button></div>',
      function (m, close) { I.icons(); $('#doReset', m).onclick = function () { I.reset(); close(); location.reload(); }; });
  });

  /* ---------- 공통 조각 ---------- */
  function appState(p, j) {
    if (p.s === 'selected' && p.cancelReq) return '<span class="badge st-bad">취소 요청</span>' + (p.cancelReq.why ? '<br><small class="muted">' + E(p.cancelReq.why) + '</small>' : '') + '<br><span style="display:inline-flex;gap:4px;margin-top:4px"><button class="btn btn-y btn-s" data-cr-ok="' + E(p.a) + '">승인</button><button class="btn btn-o btn-s" data-cr-no="' + E(p.a) + '">반려</button></span>';
    if (p.s === 'selected') return '<span class="badge st-ok">선정</span>';
    if (p.s === 'rejected') return '<span class="badge st-done">미선정</span>';
    if (p.s === 'rest') return '<span class="badge st-rest">휴식 제외</span>';
    if (p.s === 'dropped') return '<span class="badge st-bad">확정 취소</span>' + (p.why ? '<br><small class="muted">' + E(p.why) + '</small>' : '') + (j && (j.status === 'open' || j.status === 'review') ? '<br><button class="btn btn-o btn-s" data-undrop="' + E(p.a) + '" style="margin-top:4px">신청으로 되돌리기</button>' : '');
    return '<span class="badge st-open">신청</span>';
  }
  function revCell(j, a) {
    var r = I.reviewOf(j.id, a.id);
    return r ? ' <button class="rv-chip" data-rev="' + j.id + ':' + a.id + '" title="평가 수정">' + I.stars(I.revAvg(r)) + '</button>'
             : ' <button class="btn btn-y btn-s" data-rev="' + j.id + ':' + a.id + '"><i data-lucide="star"></i>평가하기</button>';
  }
  /* 작가 평가 입력 (운영자 내부용) */
  function reviewModal(jid, aid, after) {
    var j = I.job(jid), a = I.artist(aid), r = I.reviewOf(jid, aid);
    var TAGS = ['손이 빠름', '작품 퀄리티 높음', '고객 반응 좋음', '아이들 응대 좋음', '준비물 완벽', '지각', '복장·용모 미흡', '자리 이탈', '고객 불만'];
    var starRow = function (c) {
      var v = r ? r.s[c[0]] : 0, h = '';
      for (var i = 5; i >= 1; i--) h += '<input type="radio" id="rv_' + c[0] + i + '" name="rv_' + c[0] + '" value="' + i + '"' + (v === i ? ' checked' : '') + ' required><label for="rv_' + c[0] + i + '" title="' + i + '점">★</label>';
      return '<div class="rv-row"><span>' + c[1] + '</span><div class="rate" role="radiogroup" aria-label="' + c[1] + '">' + h + '</div></div>';
    };
    I.modal('<div class="mh"><div class="prof">' + I.avatar(a) + '<div><h3>' + E(a.name) + ' 작가 평가</h3><p class="muted">' + E(j.title) + ' · ' + I.period(j) + '</p></div></div><button class="x" data-close aria-label="닫기"><i data-lucide="x"></i></button></div>' +
      '<form class="form" id="rvF">' + I.CRIT.map(starRow).join('') +
      '<div class="fld"><span class="lb">재섭외</span><div class="togs">' + Object.keys(I.REHIRE).map(function (k) { return '<label class="tog"><input type="radio" name="rv_re" value="' + k + '"' + ((r ? r.rehire : 'yes') === k ? ' checked' : '') + '><span>' + I.REHIRE[k][0] + '</span></label>'; }).join('') + '</div></div>' +
      '<div class="fld"><span class="lb">현장 메모 태그</span><div class="togs">' + TAGS.map(function (t) { return '<label class="tog"><input type="checkbox" name="rv_tag" value="' + t + '"' + (r && r.tags.indexOf(t) > -1 ? ' checked' : '') + '><span>' + t + '</span></label>'; }).join('') + '</div></div>' +
      '<div class="fld"><label for="rv_note">내부 메모</label><textarea class="inp" id="rv_note" rows="3" placeholder="고객사 피드백, 다음 섭외 때 참고할 점">' + (r ? E(r.note) : '') + '</textarea><p class="help">평가와 메모는 운영자만 봅니다. 작가에게는 공개되지 않아요.</p></div>' +
      '<div class="mf">' + (r ? '<button type="button" class="btn btn-o" id="rvDel">평가 삭제</button>' : '') + '<button type="button" class="btn btn-o" data-close>취소</button><button class="btn btn-y" type="submit"><i data-lucide="check"></i>' + (r ? '평가 수정' : '평가 저장') + '</button></div></form>',
      function (m, close) {
        m.querySelector('.modal-card').classList.add('wide'); I.icons();
        var done = function (msg) { I.save(); close(); I.toast(msg); sideCounts(); document.dispatchEvent(new Event('iux-review')); if (after) after(); };
        $('#rvF', m).onsubmit = function (e) {
          e.preventDefault();
          if (!e.target.checkValidity()) { I.toast('네 항목 모두 별점을 골라 주세요.'); return; }
          var s = {}; I.CRIT.forEach(function (c) { s[c[0]] = +$('input[name=rv_' + c[0] + ']:checked', m).value; });
          var row = { job: jid, a: aid, at: I.stamp(), s: s, rehire: $('input[name=rv_re]:checked', m).value, tags: $$('input[name=rv_tag]:checked', m).map(function (x) { return x.value; }), note: $('#rv_note', m).value.trim() };
          db().reviews = (db().reviews || []).filter(function (x) { return !(x.job === jid && x.a === aid); }); db().reviews.push(row);
          done(a.name + ' 작가 평가를 저장했어요. 평점 ★ ' + I.rating(a));
        };
        var del = $('#rvDel', m);
        if (del) del.onclick = function () { db().reviews = db().reviews.filter(function (x) { return !(x.job === jid && x.a === aid); }); done('평가를 지웠어요.'); };
      });
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('#jobDetail [data-rev]'); if (!b) return;
    var k = b.dataset.rev.split(':'); reviewModal(k[0], k[1]);
  });
  function jobMeta(j) {
    return I.period(j) + ' · ' + j.time + ' · ' + j.region;
  }
  function chTag(ch) { return ch === 'kakao' ? '<span class="ch-k">알림톡</span>' : '<span class="ch-e">메일</span>'; }

  /* =========================================================
     대시보드
     ========================================================= */
  function dashboard() {
    var d = db(), S = I.settlements();
    var open = d.jobs.filter(function (j) { return j.status === 'open'; });
    var review = d.jobs.filter(function (j) { return j.status === 'review'; });
    var month = I.today.slice(0, 7);
    var monthJobs = d.jobs.filter(function (j) { return !j.hidden && j.start.slice(0, 7) === month && (j.status === 'confirmed' || j.status === 'done'); });
    var active = d.artists.filter(function (a) { return a.status === 'active'; });
    var rest = active.filter(function (a) { return I.isRest(a.id); });
    var pend = d.artists.filter(function (a) { return a.status === 'pending'; });
    var due = S.filter(function (r) { return r.state === 'due'; });
    var dueSum = due.reduce(function (s, r) { return s + r.net; }, 0);
    var apps = open.reduce(function (s, j) { return s + j.apps.length; }, 0);

    $('#kpis').innerHTML =
      '<a class="card kpi kpi-link" href="jobs.html#open"><p class="k"><i data-lucide="megaphone"></i>모집 중 공고<i data-lucide="chevron-right" class="kl-go"></i></p><p class="v">' + open.length + '<small>건</small></p><p class="s">신청 ' + apps + '명 · 선정 대기 ' + review.length + '건</p></a>' +
      '<a class="card kpi kpi-link" href="' + 'schedule.html#' + month + '"><p class="k"><i data-lucide="calendar-check"></i>이번 달 확정 행사<i data-lucide="chevron-right" class="kl-go"></i></p><p class="v">' + monthJobs.length + '<small>건</small></p><p class="s">' + month.replace('-', '년 ') + '월</p></a>' +
      '<div class="card kpi"><p class="k"><i data-lucide="users"></i>활동 작가</p><p class="v">' + active.length + '<small>명</small></p><p class="s">휴식 대상 ' + rest.length + ' · 승인 대기 ' + pend.length + '</p></div>' +
      '<div class="card kpi hl"><p class="k"><i data-lucide="wallet"></i>지급 대기 정산</p><p class="v">' + I.man(dueSum) + '<small>원</small></p><p class="s">' + due.length + '건 · 실지급액 기준</p></div>';

    /* 처리할 일 */
    var todo = [];
    d.jobs.forEach(function (j) { if (j.hidden) return; (j.apps || []).forEach(function (p) { if (p.s === 'selected' && p.cancelReq) { var ar = I.artist(p.a); todo.push(['r', 'calendar-x', '작가 확정 취소 요청', (ar ? ar.name : '') + ' · ' + j.title + ' · ' + I.period(j), 'jobs.html#' + j.id]); } }); });
    d.quotes.forEach(function (q) { todo.push(['y', 'inbox', '견적 문의 → 공고 전환', q.client + ' · ' + I.skill(q.skill).n + ' ' + q.need + '명', 'jobs.html#new-' + q.id]); });
    d.jobs.filter(function (j) { return j.status === 'hold' && j.end >= I.today; }).sort(function (a, b) { return a.start < b.start ? -1 : 1; }).forEach(function (j) { var l = (j.hist || []).slice(-1)[0]; todo.push(['y', 'hourglass', '대기', j.title + ' · ' + I.period(j) + (l ? ' · 최근 연락 ' + l.at.slice(5, 10) : ''), 'schedule.html#' + j.id]); });
    review.forEach(function (j) { todo.push(['y', 'user-check', '작가 선정 필요', j.title + ' · 신청 ' + j.apps.length + '명 / 모집 ' + j.need + '명', 'jobs.html#' + j.id]); });
    I.needReview().forEach(function (x) { todo.push(['b', 'star', '작가 평가', x.a.name + ' · ' + x.j.title, 'jobs.html#' + x.j.id]); });
    pend.forEach(function (a) { todo.push(['b', 'user-plus', '작가 등록 승인', a.name + ' · ' + a.skills.map(function (s) { return I.skill(s.k).n; }).join(', '), 'artists.html#' + a.id]); });
    if (due.length) todo.push(['g', 'wallet', '정산 지급', due.length + '건 · ' + I.won(dueSum), 'settlement.html']);
    I.needInfo().forEach(function (a) { todo.push(['r', 'id-card', '정산 정보 미등록', a.name + ' · ' + (a.tax === 'business' ? '사업자등록번호' : '주민등록번호') + ' 등록 전이라 지급 보류', 'artists.html#' + a.id]); });
    rest.forEach(function (a) { todo.push(['r', 'coffee', '휴식 대상 작가', a.name + ' · 연속 ' + I.streak(a.id) + '회 확정, 다음 공고 1회 제외', 'artists.html#' + a.id]); });
    $('#todo').innerHTML = todo.length ? todo.map(function (t) {
      return '<a class="li" href="' + t[4] + '"><span class="ic ' + t[0] + '"><i data-lucide="' + t[1] + '"></i></span><span class="t"><b>' + t[2] + '</b><small>' + E(t[3]) + '</small></span><i data-lucide="chevron-right" class="muted"></i></a>';
    }).join('') : '<div class="empty-s"><i data-lucide="check-circle-2"></i>처리할 일이 없어요.</div>';

    /* 월별 차트 (최근 6개월) */
    var months = [];
    var base = I.toDate(I.today); base.setDate(1);
    for (var i = 5; i >= 0; i--) { var m = new Date(base.getFullYear(), base.getMonth() - i, 1); months.push(m.getFullYear() + '-' + (m.getMonth() < 9 ? '0' : '') + (m.getMonth() + 1)); }
    var rev = months.map(function (m) { return d.jobs.filter(function (j) { return j.start.slice(0, 7) === m && (j.status === 'confirmed' || j.status === 'done'); }).reduce(function (s, j) { return s + j.fee; }, 0); });
    var pay = months.map(function (m) { return S.filter(function (r) { return r.job.start.slice(0, 7) === m; }).reduce(function (s, r) { return s + r.gross; }, 0); });
    var max = Math.max.apply(null, rev.concat(pay).concat([1]));
    $('#chart').innerHTML = '<div class="bars">' + months.map(function (m, k) {
      return '<div class="col"><span class="val">' + (rev[k] ? I.man(rev[k]) : '') + '</span><div class="stack" style="flex-direction:row;align-items:flex-end;gap:3px">' +
        '<div class="bar" style="height:' + (rev[k] / max * 100) + '%" title="매출 ' + I.won(rev[k]) + '"></div>' +
        '<div class="bar k" style="height:' + (pay[k] / max * 100) + '%" title="작가 지급 ' + I.won(pay[k]) + '"></div></div></div>';
    }).join('') + '</div><div class="bars-x">' + months.map(function (m) { return '<span>' + (+m.slice(5)) + '월</span>'; }).join('') + '</div>' +
      '<p class="legend"><span><i></i>업체 견적 매출</span><span><i class="k"></i>작가 지급액</span></p>';

    /* 최근 전송 */
    $('#logs').innerHTML = d.logs.slice(0, 6).map(function (l) {
      return '<div class="li"><span class="t"><b>' + E(l.type) + ' <small class="muted">· ' + E(l.note) + '</small></b><small>' + l.at + ' · ' + l.to.length + '명</small></span>' + chTag(l.ch) + '</div>';
    }).join('');

    /* 다가오는 행사 */
    var up = d.jobs.filter(function (j) { return j.status === 'confirmed'; }).sort(function (a, b) { return a.start < b.start ? -1 : 1; });
    $('#upcoming').innerHTML = up.length ? up.map(function (j) {
      var sel = j.apps.filter(function (p) { return p.s === 'selected'; }).map(function (p) { return I.artist(p.a).name; }).join(', ');
      return '<a class="li" href="jobs.html#' + j.id + '"><span class="ic b"><i data-lucide="calendar"></i></span><span class="t"><b>' + E(j.title) + '</b><small>' + I.period(j) + ' · ' + E(sel) + '</small></span>' + I.badge(I.JOB_STATE, j.status) + '</a>';
    }).join('') : '<div class="empty-s">예정된 행사가 없어요.</div>';
  }

  /* =========================================================
     공고·섭외
     ========================================================= */
  /* 잘못 확정했을 때: 확정 전 단계로. 공고로 뽑은 행사는 공고(선정 대기/모집 중)로, 공고 없이 바로 확정한 일정은 대기로 */
  function backToHold(j, done) {
    var toJob = !(j.mode === 'direct' && j.src === 'schedule');
    var nm = toJob ? '공고 모집 중' : '대기', ro = toJob ? '으로' : '로';
    I.modal('<div class="mh"><h3>확정을 취소할까요?</h3><button class="x" data-close aria-label="닫기"><i data-lucide="x"></i></button></div>' +
      '<p><b>' + E(j.title) + '</b><br><span class="muted">' + I.period(j) + ' · ' + E(j.time) + '</span></p>' +
      '<p class="note" style="margin-top:10px">확정을 풀고 <b>' + nm + '</b>' + ro + ' 되돌려요. ' + (toJob ? '공고·섭외의 <b>모집 중</b>에 다시 나오고, 신청했던 작가는 그대로 남아 다시 고를 수 있어요.' : '작가 포털에서 이 일정이 빠져요.') + '</p>' +
      '<div class="mf"><button type="button" class="btn btn-o" data-close>그대로 두기</button><button type="button" class="btn btn-y" id="bhYes"><i data-lucide="undo-2"></i>' + nm + ro + ' 되돌리기</button></div>', function (m, close) {
      I.icons();
      $('#bhYes', m).onclick = function () {
        (j.apps || []).forEach(function (p) { if (p.s === 'selected') { p.s = 'applied'; delete p.cancelReq; } });
        j.status = toJob ? 'open' : 'hold';
        I.hist(j, 'state', '확정 취소 → ' + nm + ro + ' 되돌림');
        I.save(); close(); sideCounts(); if (done) done(j); I.toast(nm + ro + ' 되돌렸어요.');
      };
    });
  }
  /* 대기(또는 모집 중) → 확정: 등록 작가 고르기 + 명단에 없는 작가(이름·연락처) 직접 넣기 */
  function directConfirm(j, done, pre) {
    var ks = I.jobSkills(j), past = j.end < I.today;
    var sel = (pre && pre.length ? pre : I.selOf(j));
    var appl = (j.apps || []).filter(function (p) { return p.s !== 'dropped'; }).map(function (p) { return p.a; });
    var pool = db().artists.filter(function (a) { return a.status === 'active' && (appl.indexOf(a.id) > -1 || sel.indexOf(a.id) > -1 || a.skills.some(function (x) { return ks.indexOf(x.k) > -1; })); })
      .sort(function (a, b) { return (appl.indexOf(b.id) > -1) - (appl.indexOf(a.id) > -1) || (a.name < b.name ? -1 : 1); });
    var busy = function (a) { return db().jobs.some(function (k) { return k !== j && (k.status === 'confirmed' || k.status === 'done') && j.start <= k.end && k.start <= j.end && I.selOf(k).indexOf(a.id) > -1; }) ? ' <small class="warn-t">다른 행사</small>' : ''; };
    var ex = (j.extra || []).map(function (x) { return { name: x.name, tel: x.tel || '' }; });
    String(j.artistNames || '').split(/[,，、\n]/).map(function (x) { return x.trim(); }).filter(Boolean).forEach(function (nm) {
      if (!ex.some(function (x) { return x.name === nm; }) && !pool.some(function (a) { return a.name === nm && sel.indexOf(a.id) > -1; })) ex.push({ name: nm, tel: '' });
    });
    if (!ex.length) ex.push({ name: '', tel: '' });
    var xrow = function (x) { return '<div class="f2 dc-x" style="margin-bottom:6px"><input class="inp" data-xn placeholder="이름" value="' + E(x.name) + '"><div style="display:flex;gap:6px"><input class="inp" data-xt type="tel" placeholder="연락처 010-0000-0000" value="' + E(x.tel) + '"><button type="button" class="btn btn-o btn-s" data-xrm aria-label="이 줄 지우기" style="flex:none">×</button></div></div>'; };
    I.modal('<div class="mh"><div><h3>확정하기 · 작가 넣기</h3><p class="muted">' + E(j.title) + ' · ' + I.period(j) + ' · ' + E(j.time) + ' · 필요 ' + j.need + '명</p></div><button class="x" data-close aria-label="닫기"><i data-lucide="x"></i></button></div>' +
      '<form class="form" id="dcF">' +
      '<div class="fld"><span class="lb">등록 작가 <small class="muted">신청한 작가가 앞에 나와요</small></span><div class="togs">' + (pool.length ? pool.map(function (a) { return '<label class="tog"><input type="checkbox" name="dc_a" value="' + a.id + '"' + (sel.indexOf(a.id) > -1 ? ' checked' : '') + '><span>' + E(a.name) + (appl.indexOf(a.id) > -1 ? ' <small class="muted">신청</small>' : '') + busy(a) + '</span></label>'; }).join('') : '<p class="muted">이 프로그램을 하는 활동 작가가 없어요.</p>') + '</div></div>' +
      '<div class="fld"><span class="lb">명단에 없는 작가 <small class="muted">이름·연락처 · 운영팀만 봐요</small></span><div id="dcX">' + ex.map(xrow).join('') + '</div><button type="button" class="btn btn-o btn-s" id="dcAdd"><i data-lucide="plus"></i>한 명 더</button></div>' +
      '<p class="sum" id="dcN" style="margin:4px 0 0"></p>' +
      '<div class="fld"><label for="dcT">컨펌 내용 <small class="muted">진행 기록에 남아요 · 선택</small></label><input class="inp" id="dcT" maxlength="300" placeholder="예) 담당자 전화로 최종 컨펌"></div>' +
      (past ? '' : '<label class="ck"><input type="checkbox" id="dcS" checked>새로 넣은 등록 작가에게 확정 알림 보내기 (알림톡 · 지금은 테스트라 기록만 남아요)</label>') +
      '<p class="note">작가를 아직 다 못 정했어도 확정할 수 있어요. 나중에 <b>작가 변경</b>으로 더 넣으면 돼요.</p>' +
      '<div class="mf"><button type="button" class="btn btn-o" data-close>닫기</button><button class="btn btn-y" type="submit"><i data-lucide="calendar-check"></i>확정</button></div></form>',
      function (m, close) {
        m.querySelector('.modal-card').classList.add('wide'); I.icons();
        var cnt = function () {
          var n = $$('input[name=dc_a]:checked', m).length + $$('[data-xn]', m).filter(function (i) { return i.value.trim(); }).length;
          $('#dcN', m).innerHTML = '넣은 작가 <b>' + n + '</b> / ' + j.need + '명' + (n < j.need ? ' <small class="muted">· ' + (j.need - n) + '명 더 필요</small>' : n > j.need ? ' <small class="warn-t">· ' + (n - j.need) + '명 많아요</small>' : '');
        };
        m.addEventListener('change', cnt); m.addEventListener('input', cnt); cnt();
        $('#dcAdd', m).onclick = function () { $('#dcX', m).insertAdjacentHTML('beforeend', xrow({ name: '', tel: '' })); var l = $$('[data-xn]', m); l[l.length - 1].focus(); };
        $('#dcX', m).addEventListener('click', function (e) { var b = e.target.closest('[data-xrm]'); if (!b) return; var r = b.closest('.dc-x'); if ($$('.dc-x', m).length > 1) r.remove(); else $$('input', r).forEach(function (i) { i.value = ''; }); cnt(); });
        $('#dcF', m).onsubmit = function (e) {
          e.preventDefault();
          var pick = $$('input[name=dc_a]:checked', m).map(function (c) { return c.value; });
          var xs = $$('.dc-x', m).map(function (r) { return { name: $('[data-xn]', r).value.trim(), tel: $('[data-xt]', r).value.trim() }; });
          var bad = xs.filter(function (x) { return !x.name && x.tel; })[0];
          if (bad) { I.toast('연락처만 적힌 줄이 있어요. 이름을 적어 주세요.'); return; }
          xs = xs.filter(function (x) { return x.name; });
          var before = I.selOf(j), wasOpen = j.status === 'open' || j.status === 'review';
          j.apps = j.apps || [];
          j.apps.forEach(function (p) {
            if (pick.indexOf(p.a) > -1) p.s = 'selected';
            else if (p.s === 'selected' || (wasOpen && p.s === 'applied')) p.s = wasOpen ? (I.isRest(p.a) ? 'rest' : 'rejected') : 'applied';
          });
          pick.forEach(function (a) { if (!j.apps.some(function (p) { return p.a === a; })) j.apps.push({ a: a, at: I.stamp(), s: 'selected', by: 'admin' }); });
          var old = (j.extra || []);
          j.extra = xs.map(function (x) { var o = old.filter(function (y) { return y.name === x.name; })[0]; return { name: x.name, tel: x.tel, at: o && o.at ? o.at : I.stamp() }; });
          delete j.artistNames;
          if (!j.mode || j.status === 'hold') j.mode = j.mode || 'direct';
          j.status = past ? 'done' : 'confirmed';
          var who = pick.map(function (a) { var x = I.artist(a); return x ? x.name : a; }).concat(xs.map(function (x) { return x.name + '(명단 외)'; }));
          var t = $('#dcT', m).value.trim();
          I.hist(j, 'state', '확정' + (who.length ? ' · 작가: ' + who.join(', ') : ' · 작가 미정') + (t ? ' · ' + t : ''));
          var newIds = pick.filter(function (a) { return before.indexOf(a) < 0; }), n = 0;
          if (!past && newIds.length && $('#dcS', m) && $('#dcS', m).checked) n = I.send('선정 안내', j.id, newIds, db().settings.channels, j.title + ' · ' + I.period(j) + ' ' + j.time).reduce(function (s2, r) { return s2 + r.to.length; }, 0);
          I.save(); close(); sideCounts(); if (done) done(j);
          I.toast('확정했어요. 스케줄 달력 ' + I.md(j.start) + '에 확정으로 표시돼요.' + (n ? ' 알림 ' + n + '건 기록.' : ''));
        };
      });
  }

  /* 대기 → 작가 모집 공고 */
  function recruitJob(j, done) {
    var dl = new Date(); dl.setDate(dl.getDate() + 7);
    var dls = dl.getFullYear() + '-' + ('0' + (dl.getMonth() + 1)).slice(-2) + '-' + ('0' + dl.getDate()).slice(-2);
    if (dls >= j.start) dls = j.start;
    I.modal('<div class="mh"><div><h3>고객 확정 · 작가 모집</h3><p class="muted">' + E(j.title) + ' · ' + I.period(j) + ' · ' + E(j.time) + '</p></div><button class="x" data-close aria-label="닫기"><i data-lucide="x"></i></button></div>' +
      '<form class="form" id="rcF"><p>고객이 확정했나요? 공고·섭외에 <b>작가 모집 공고</b>로 올라가요.</p>' +
      '<div class="f2"><div class="fld"><label for="rcDl">모집 마감일</label><input class="inp" id="rcDl" type="date" value="' + dls + '"></div>' +
      '<div class="fld"><span class="lb">선정 방식</span><div class="togs"><label class="tog"><input type="radio" name="rcM" value="fcfs"' + (db().settings.defaultMode === 'fcfs' ? ' checked' : '') + '><span>선착순</span></label><label class="tog"><input type="radio" name="rcM" value="pick"' + (db().settings.defaultMode !== 'fcfs' ? ' checked' : '') + '><span>직접 선택</span></label></div></div></div>' +
      '<label class="ck"><input type="checkbox" id="rcN" checked>기술·지역이 맞는 작가에게 공고 알림 보내기 (알림톡)</label>' +
      '<div class="mf"><button type="button" class="btn btn-o" data-close>아직 아니에요</button><button class="btn btn-y" type="submit"><i data-lucide="megaphone"></i>공고로 올리기</button></div></form>', function (m, close) {
      I.icons();
      $('#rcF', m).onsubmit = function (e) {
        e.preventDefault();
        j.status = 'open'; j.mode = $('input[name=rcM]:checked', m).value; j.deadline = ($('#rcDl', m).value || dls) + ' 18:00'; j.posted = I.stamp(); j.apps = j.apps || [];
        I.hist(j, 'state', '고객 확정 · 작가 모집 공고 올림');
        var n = 0; if ($('#rcN', m).checked) n = I.send('공고 알림', j.id, I.targets(j), db().settings.channels, I.skillsText(j) + ' · ' + j.region).reduce(function (s2, x) { return s2 + x.to.length; }, 0);
        I.save(); close(); sideCounts();
        I.toast('작가 모집 공고로 올렸어요.' + (n ? ' 작가 알림 ' + n + '건.' : ''));
        if (done) done(j);
      };
    });
  }
  function paidSum(j) { var p = j.pays || {}, k = Object.keys(p).filter(function (x) { return p[x] !== '' && p[x] != null; }); return k.length ? k.reduce(function (s, x) { return s + (+p[x] || 0); }, 0) : null; }
  function jobs() {
    var filter = 'all', cur = null;
    var FL = [['all', '전체'], ['hold', '대기'], ['open', '모집 중'], ['confirmed', '확정'], ['end', '완료']];
    /* 탭 묶음: 대기(고객 답 기다림) · 모집 중(선정 대기 포함) · 확정(행사 전·당일) · 완료(행사 끝남). 전체는 끝난 행사를 빼고 보여 줌 */
    var grp = function (j) { return j.status === 'hold' ? 'hold' : (j.status === 'open' || j.status === 'review') ? 'open' : (j.status === 'done' || j.end < I.today) ? 'end' : 'confirmed'; };

    function renderTabs() {
      var d = db();
      $('#jobTabs').innerHTML = FL.map(function (f) {
        var vis = d.jobs.filter(function (j) { return !j.hidden && j.status !== 'cancel'; });
        var n = f[0] === 'all' ? vis.filter(function (j) { return grp(j) !== 'end'; }).length : vis.filter(function (j) { return grp(j) === f[0]; }).length;
        return '<button class="tab' + (filter === f[0] ? ' on' : '') + '" data-f="' + f[0] + '">' + f[1] + '<span class="n">' + n + '</span></button>';
      }).join('');
    }
    function renderList() {
      var d = db();
      var order = { hold: 0, open: 1, confirmed: 2, end: 3 };
      var list = d.jobs.filter(function (j) { return !j.hidden && j.status !== 'cancel' && (filter === 'all' ? grp(j) !== 'end' : grp(j) === filter); })
        .sort(function (a, b) { return order[grp(a)] - order[grp(b)] || (grp(a) === 'end' ? (a.start < b.start ? 1 : -1) : (a.start < b.start ? -1 : 1)); });
      $('#jobList').innerHTML = (d.quotes.length && (filter === 'all' || filter === 'hold') ? d.quotes.map(function (q) {
        return '<button class="jc" data-q="' + q.id + '" style="border-style:dashed">' + '<span class="jc-x" role="button" tabindex="0" aria-label="삭제" title="삭제" data-del="q:' + q.id + '">&times;</span>' + '<span class="row"><span class="badge st-review">견적 문의</span><small>' + q.at.slice(5) + '</small></span><b>' + E(q.client) + '</b><small>' + I.skill(q.skill).n + ' · ' + (q.start === q.end ? q.start : q.start + ' ~ ' + q.end) + ' · ' + q.need + '명</small></button>';
      }).join('') : '') + list.map(function (j) {
        var n = j.apps.length, sel = j.apps.filter(function (p) { return p.s === 'selected'; }).length;
        var pct = Math.min(100, (j.status === 'open' || j.status === 'review' ? n : sel) / j.need * 100);
        return '<button class="jc' + (cur === j.id ? ' on' : '') + '" data-j="' + j.id + '">' + '<span class="jc-x" role="button" tabindex="0" aria-label="삭제" title="삭제" data-del="j:' + j.id + '">&times;</span>' + '<span class="row">' + I.badge(I.JOB_STATE, j.status) + ((j.apps || []).some(function (p) { return p.s === 'selected' && p.cancelReq; }) ? ' <span class="badge st-bad">취소 요청</span>' : '') + '<small>' + I.skillsText(j) + '</small></span><b>' + E(j.title) + '</b><small>' + jobMeta(j) + '</small>' +
          '<span class="meter"><i style="width:' + pct + '%"></i></span><small>' + (j.status === 'open' || j.status === 'review' ? '신청 ' + n + '명 / 모집 ' + j.need + '명' : '선정 ' + sel + '명') + '</small></button>';
      }).join('');
    }

    document.addEventListener('iux-review', function () { renderDetail(); });
    function renderDetail() {
      var j = I.job(cur), box = $('#jobDetail');
      if (!j) { box.innerHTML = '<div class="card empty-s"><i data-lucide="mouse-pointer-click"></i>왼쪽에서 공고를 고르세요.</div>'; I.icons(); return; }
      var editable = j.status === 'open' || j.status === 'review';
      var apps = j.apps.slice().sort(function (a, b) { return a.at < b.at ? -1 : 1; });
      var dd = I.days(j.start, j.end), per = I.artistPay(j);
      var rows = apps.map(function (p, i) {
        var a = I.artist(p.a); if (!a) return '';
        var sk = a.skills.filter(function (s) { return I.jobSkills(j).indexOf(s.k) > -1; })[0];
        var rest = editable && I.isRest(a.id);
        return '<tr class="' + (rest ? 'rest' : '') + '">' +
          '<td class="c">' + (editable && p.s !== 'dropped' ? '<input type="checkbox" class="pk" value="' + a.id + '"' + (p.s === 'selected' ? ' checked' : '') + ' aria-label="' + E(a.name) + ' 선택">' : '') + '</td>' +
          '<td class="c"><span class="rank">' + (i + 1) + '</span></td>' +
          '<td><div class="who">' + I.avatar(a) + '<div><b>' + E(a.name) + '</b><small>만 ' + I.age(a.birth) + '세 · ★ ' + (I.rating(a) || '-') + '</small></div></div></td>' +
          '<td>' + (sk ? '<span class="chip">' + I.skill(sk.k).n + ' <b>' + I.years(sk.since) + '년차</b></span>' : '-') + '</td>' +
          '<td>' + a.regions.join(', ') + '</td>' +
          '<td>' + (rest ? '<span class="badge st-rest">휴식 대상</span>' : appState(p, j)) + (j.status === 'done' && p.s === 'selected' ? revCell(j, a) : '') + '</td>' +

          '<td class="r">' + I.count(a.id) + '회</td>' +
          '<td class="r">' + (I.streak(a.id) ? '<span class="' + (rest ? 'warn-t' : '') + '">' + I.streak(a.id) + '회</span>' : '-') + '</td>' +
          '<td class="num">' + p.at.slice(5) + '</td>' + '</tr>';
      }).join('');
      box.innerHTML = '<div class="card jd">' +
        '<div class="head"><div><p>' + I.badge(I.JOB_STATE, j.status) + ' <span class="chip">' + I.skillsText(j) + '</span> ' + (j.photoOk ? '<span class="badge st-ok">사진 홍보 동의</span>' : '<span class="badge st-done">사진 홍보 미동의</span>') + (I.postsOf(j.id).length ? ' <a class="chip" href="photos.html#' + j.id + '">현장 후기 ' + I.postsOf(j.id).length + '건</a>' : '') + (j.status === 'done' && I.postsOf(j.id).length ? ' <a class="chip" href="reports.html#' + j.id + '">결과 리포트 · ' + I.REPORT_STATE[I.reportOf(j.id).state === 'sent' ? 'sent' : 'draft'][0] + '</a>' : '') + '</p><h2 style="margin-top:8px">' + E(j.title) + '</h2><p class="muted" style="margin-top:2px">' + E(j.client) + ' · 공고 ' + j.posted + '</p></div>' +
        (editable ? '<div class="mode" role="group" aria-label="선정 방식"><button data-mode="fcfs" class="' + (j.mode === 'fcfs' ? 'on' : '') + '">선착순</button><button data-mode="pick" class="' + (j.mode === 'pick' ? 'on' : '') + '">직접 선택</button></div>' : '<span class="chip">' + (j.mode === 'fcfs' ? '선착순' : '직접 선택') + '</span>') + '</div>' +
        '<dl class="dl"><div><dt>행사 기간</dt><dd class="num">' + I.period(j) + ' (' + dd + '일)</dd></div><div><dt>진행 시간</dt><dd>' + j.time + ' · ' + j.hours + '시간</dd></div><div><dt>장소</dt><dd>' + E(j.place) + '</dd></div><div><dt>모집 마감</dt><dd class="num">' + j.deadline + '</dd></div>' +
        '<div><dt>모집 항목</dt><dd>' + I.jobSkills(j).map(function (k) { return '<span class="chip" style="font-size:13px;margin:0 4px 4px 0">' + I.skill(k).n + (k === 'caricature' ? (j.color ? ' 컬러' : ' 흑백') : '') + (j.needs && j.needs[k] ? ' <b>' + j.needs[k] + '명</b>' : '') + '</span>'; }).join('') + '<br>총 ' + j.need + '명</dd></div><div><dt>작가 지급 합계</dt><dd class="num">' + (paidSum(j) == null ? '<small class="muted">행사 후 정산에서 입력</small>' : I.won(paidSum(j))) + '</dd></div><div style="grid-column:span 2"><dt>업체 견적</dt><dd class="num">' + (j.fee ? I.won(j.fee) + ' <small class="muted">부가세 별도</small>' : '<small class="muted">공고 수정에서 입력</small>') + '</dd></div></dl>' +
        (j.status === 'hold' ? '<div class="sc-holdbar" style="margin-bottom:12px"><i data-lucide="hourglass"></i><span><b>대기 · 고객 답변 기다리는 중</b> · 작가에게는 아직 안 보여요. 고객이 확정하면 아래 버튼 중 하나를 눌러 주세요.</span></div><div class="chg-bar"><button class="btn btn-y btn-s" id="hDirect"><i data-lucide="calendar-check"></i>작가 정해서 바로 확정</button><button class="btn btn-o btn-s" id="hRecruit"><i data-lucide="megaphone"></i>고객 확정 · 작가 모집</button><button class="btn btn-o btn-s" id="editJob2"><i data-lucide="pencil"></i>내용 수정</button><a class="btn btn-o btn-s" href="schedule.html#' + j.id + '"><i data-lucide="calendar"></i>스케줄에서 보기</a></div>' : '') +
        (j.status === 'confirmed' || j.status === 'done' ? '<div class="chg-bar">' + (j.status === 'confirmed' ? '<button class="btn btn-o btn-s" id="backHold"><i data-lucide="undo-2"></i>' + (j.mode === 'direct' && j.src === 'schedule' ? '대기로 되돌리기' : '모집 중으로 되돌리기') + '</button>' : '') + '<button class="btn btn-o btn-s" id="editJob2"><i data-lucide="pencil"></i>공고 수정</button>' + (j.status === 'confirmed' ? (I.selOf(j).length ? '<button class="btn btn-o btn-s" id="chgCrew"><i data-lucide="user-round-pen"></i>작가 변경</button>' : '<button class="btn btn-y btn-s" id="chgCrew"><i data-lucide="user-plus"></i>등록 작가 선택</button>') : '') + '</div>' : '') +
        (editable ? '<div class="pickbar"><p class="sum">선택 <b id="pkN">0</b> / ' + j.need + '명</p><div style="display:flex;gap:8px;flex-wrap:wrap">' +
          (j.mode === 'fcfs' ? '<button class="btn btn-o btn-s" id="autoPick"><i data-lucide="zap"></i>선착순 자동 선정</button>' : '') +
          '<button class="btn btn-o btn-s" id="editJob"><i data-lucide="pencil"></i>공고 수정</button>' +
          '<button class="btn btn-o btn-s" id="toWait" title="고객이 아직 확정하지 않았으면 대기로"><i data-lucide="hourglass"></i>대기로 돌리기</button>' +
          '<button class="btn btn-o btn-s" id="noticeAgain"><i data-lucide="megaphone"></i>공고 다시 알리기</button>' +
          '<button class="btn btn-o btn-s" id="directPick" title="명단에 없는 작가도 넣어서 확정"><i data-lucide="user-plus"></i>명단 외 작가 넣어 확정</button>' +
          '<button class="btn btn-y btn-s" id="confirmPick"><i data-lucide="send"></i>확정하고 알림 보내기</button></div></div>' : '<div class="pickbar"><p class="sum">신청·선정 작가</p>' + (j.status === 'confirmed' || j.status === 'done' ? '<a class="btn btn-o btn-s" href="schedule.html#' + j.id + '"><i data-lucide="calendar"></i>스케줄 달력에서 보기</a>' : '') + '</div>') +
        (apps.length ? '<div class="tbl-wrap"><table class="tbl"><thead><tr><th class="c" style="width:40px"></th><th class="c">순번</th><th>작가</th><th>기술·연차</th><th>지역</th><th>상태</th><th class="r">총 참여</th><th class="r">연속</th><th>신청 시각</th></tr></thead><tbody>' + rows + '</tbody></table></div>'
          : '<div class="empty-s card" style="border-style:dashed"><i data-lucide="inbox"></i>아직 신청한 작가가 없어요.</div>') +
        ((j.extra || []).length ? '<p class="sec-t">명단에 없는 작가 (운영팀만 봐요)</p><div class="list">' + j.extra.map(function (x) { return '<div class="li"><span class="t"><b>' + E(x.name) + '</b><small>' + E(x.tel || '연락처 없음') + (x.at ? ' · ' + E(x.at) + ' 추가' : '') + '</small></span>' + (x.tel ? '<a class="btn btn-o btn-s" href="tel:' + E(String(x.tel).replace(/[^0-9+]/g, '')) + '"><i data-lucide="phone"></i>전화</a>' : '') + '</div>'; }).join('') + '</div>' : '') +
        (editable ? '<p class="note">· 순번은 신청 시각 순서입니다. 선착순은 순번대로 모집 인원만큼 자동 선택합니다.<br>· 최근 ' + db().settings.restWindow + '일 안에 연속 ' + db().settings.restCount + '회 이상 확정된 작가는 <b>휴식 대상</b>으로 표시되고 자동 선정에서 빠집니다. 직접 체크하면 확인 후 선정할 수 있어요.</p>' : '') +
        '</div>';
      I.icons();
      if ($('#chgCrew')) $('#chgCrew').onclick = function () { crewModal(j); };
      $$('[data-undrop]', box).forEach(function (bt) {
        bt.onclick = function (ev) {
          ev.stopPropagation();
          var p = j.apps.filter(function (x) { return x.a === bt.dataset.undrop; })[0], ar = I.artist(bt.dataset.undrop); if (!p) return;
          p.s = 'applied'; delete p.why; delete p.at2;
          I.hist(j, 'state', '확정 취소 되돌림: ' + (ar ? ar.name : p.a) + ' → 신청');
          I.save(); renderList(); renderDetail(); I.toast((ar ? ar.name + ' 작가를 ' : '') + '신청 상태로 되돌렸어요.');
        };
      });
      $$('[data-cr-ok],[data-cr-no]', box).forEach(function (bt) {
        bt.onclick = function (ev) {
          ev.stopPropagation();
          var aid = bt.dataset.crOk || bt.dataset.crNo, p = j.apps.filter(function (x) { return x.a === aid; })[0], ar = I.artist(aid); if (!p || !p.cancelReq) return;
          var why = p.cancelReq.why || '';
          if (bt.dataset.crOk) {
            p.s = 'dropped'; p.why = why; p.at2 = I.stamp(); delete p.cancelReq;
            (j.hist = j.hist || []).push({ at: I.stamp(), ch: 'memo', t: '확정 취소 승인: ' + (ar ? ar.name : aid) + (why ? ' (' + why + ')' : '') });
            I.send('배정 취소 안내', j.id, [aid], db().settings.channels, j.title + ' · 취소 요청 승인');
            I.save(); sideCounts(); renderList(); renderDetail();
            I.toast('취소를 승인했어요. 대신할 작가를 골라 주세요.');
            crewModal(j);
          } else {
            delete p.cancelReq;
            (j.hist = j.hist || []).push({ at: I.stamp(), ch: 'memo', t: '확정 취소 요청 반려: ' + (ar ? ar.name : aid) });
            I.send('취소 요청 반려', j.id, [aid], db().settings.channels, j.title + ' · 일정대로 진행');
            I.save(); sideCounts(); renderList(); renderDetail(); I.toast('취소 요청을 반려했어요. 작가에게 알렸어요.');
          }
        };
      });
      if ($('#editJob2')) $('#editJob2').onclick = function () { newJob(null, j); };
      var after = function () { renderTabs(); renderList(); renderDetail(); };
      if ($('#hDirect')) $('#hDirect').onclick = function () { directConfirm(j, function () { filter = 'all'; after(); }); };
      if ($('#hRecruit')) $('#hRecruit').onclick = function () { recruitJob(j, function () { filter = 'all'; after(); }); };
      if ($('#toWait')) $('#toWait').onclick = function () {
        I.modal('<div class="mh"><h3>대기로 돌릴까요?</h3><button class="x" data-close aria-label="닫기"><i data-lucide="x"></i></button></div>' +
          '<p><b>' + E(j.title) + '</b><br><span class="muted">' + I.period(j) + ' · ' + E(j.time) + '</span></p>' +
          '<p class="note" style="margin-top:10px">고객이 아직 확정하지 않은 건이면 <b>대기</b>로 돌려요. 작가 포털의 모집 공고에서 빠지고, 스케줄 달력에 <b>대기</b>로 남아요.' + ((j.apps || []).length ? ' 이미 신청한 작가 ' + j.apps.length + '명의 신청은 지우지 않고 남겨 둬요.' : '') + '</p>' +
          '<div class="mf"><button type="button" class="btn btn-o" data-close>그대로 두기</button><button type="button" class="btn btn-y" id="twYes"><i data-lucide="hourglass"></i>대기로 돌리기</button></div>', function (m, close) {
          I.icons();
          $('#twYes', m).onclick = function () {
            j.status = 'hold'; I.hist(j, 'state', '모집 중 → 대기 (고객 답변 기다림)');
            I.save(); close(); sideCounts(); renderTabs(); renderList(); renderDetail();
            I.toast('대기로 돌렸어요. 스케줄 달력에서 볼 수 있어요.');
          };
        });
      };
      if ($('#directPick')) $('#directPick').onclick = function () { directConfirm(j, after, $$('.pk:checked', box).map(function (c) { return c.value; })); };
      if ($('#backHold')) $('#backHold').onclick = function () { backToHold(j, function (x) { filter = 'all'; renderTabs(); renderList(); renderDetail(); }); };
      if (!editable) return;

      var upd = function () { $('#pkN').textContent = $$('.pk:checked', box).length; };
      $$('.pk', box).forEach(function (c) {
        c.addEventListener('change', function () {
          if (c.checked && I.isRest(c.value)) I.toast(I.artist(c.value).name + ' 작가는 휴식 대상이에요. 선정하면 연속 횟수가 이어집니다.');
          upd();
        });
      });
      upd();
      $$('[data-mode]', box).forEach(function (b) { b.onclick = function () { j.mode = b.dataset.mode; I.save(); renderDetail(); }; });
      if ($('#autoPick')) $('#autoPick').onclick = function () {
        var ok = apps.filter(function (p) { return !I.isRest(p.a); });
        if (j.mode === 'pick') ok.sort(function (a, b) { return (I.rating(I.artist(b.a)) - I.rating(I.artist(a.a))) || (I.count(a.a) - I.count(b.a)); });
        var pick = ok.slice(0, j.need).map(function (p) { return p.a; });
        $$('.pk', box).forEach(function (c) { c.checked = pick.indexOf(c.value) > -1; });
        upd();
        I.toast(j.mode === 'fcfs' ? '신청 순서대로 ' + pick.length + '명을 선택했어요. (휴식 대상 제외)' : '평점이 높고 참여가 적은 순으로 ' + pick.length + '명을 선택했어요.');
      };
      $('#editJob').onclick = function () { newJob(null, j); };
      $('#noticeAgain').onclick = function () {
        var to = I.targets(j).filter(function (id) { return !j.apps.some(function (p) { return p.a === id; }); });
        if (!to.length) { I.toast('추가로 알릴 작가가 없어요. (기술·지역 일치 작가 모두 신청함)'); return; }
        I.send('공고 알림', j.id, to, db().settings.channels, I.skillsText(j) + ' · ' + j.region);
        I.save(); I.toast('아직 신청하지 않은 ' + to.length + '명에게 공고를 다시 보냈어요.');
      };
      $('#confirmPick').onclick = function () {
        var picked = $$('.pk:checked', box).map(function (c) { return c.value; });
        if (!picked.length) { I.toast('선정할 작가를 먼저 선택해 주세요.'); return; }
        confirmModal(j, picked);
      };
    }

    /* 확정 뒤 작가 변경: 빠지는 작가 → 다른 등록 작가 또는 명단에 없는 작가(이름·연락처) */
    function crewModal(j) {
      var cur = I.selOf(j), ks = I.jobSkills(j);
      var fits = function (a) { return (a.skills || []).some(function (s) { return ks.indexOf(s.k) > -1; }); };
      /* 신청하지 않았어도 등록된 작가 누구나 넣을 수 있게: 분야가 맞는 작가를 먼저, 나머지는 '다른 분야'로 표시 */
      var cand = db().artists.filter(function (a) { return a.status === 'active' && cur.indexOf(a.id) < 0; }).sort(function (a, b) { return (fits(b) ? 1 : 0) - (fits(a) ? 1 : 0) || (a.name < b.name ? -1 : 1); });
      var busy = function (a) { return I.offIn(a.id, j.start, j.end).length ? ' <small class="warn-t">못 하는 날</small>' : db().jobs.some(function (k) { return k !== j && (k.status === 'confirmed' || k.status === 'done') && j.start <= k.end && k.start <= j.end && I.selOf(k).indexOf(a.id) > -1; }) ? ' <small class="warn-t">다른 행사</small>' : ''; };
      I.modal('<div class="mh"><h3>' + (cur.length || (j.extra || []).length ? '작가 변경' : '작가 넣기') + '</h3><button class="x" data-close aria-label="닫기"><i data-lucide="x"></i></button></div>' +
        '<p><b>' + E(j.title) + '</b> <span class="muted">' + I.period(j) + ' ' + E(j.time) + '</span></p>' +
        '<form class="form" id="cg" style="margin-top:12px">' +
        (cur.length || (j.extra || []).length ? (
        '<div class="fld"><span class="lb">빠지는 작가</span><div class="togs">' + (cur.length ? cur.map(function (id) { var a = I.artist(id); return '<label class="tog"><input type="checkbox" name="cg_out" value="' + id + '"><span>' + E(a ? a.name : id) + '</span></label>'; }).join('') : '<p class="muted">선정된 작가가 없어요.</p>') +
          ((j.extra || []).map(function (x, i) { return '<label class="tog"><input type="checkbox" name="cg_xout" value="' + i + '"><span>' + E(x.name) + ' <small class="muted">명단 외</small></span></label>'; }).join('')) + '</div></div>' +
        '<div class="fld"><label for="cg_why">사유 <small class="muted">선택</small></label><input class="inp" id="cg_why" placeholder="예) 개인 사정으로 불참"></div>'
        ) : '') +
        '<div class="fld"><span class="lb">' + (cur.length ? '대신할' : '넣을') + ' 작가 (등록 작가 · 신청 안 해도 돼요)</span><div class="togs">' + (cand.length ? cand.map(function (a) { return '<label class="tog"><input type="checkbox" name="cg_in" value="' + a.id + '"><span>' + E(a.name) + ' <small class="muted">' + E((a.regions || [])[0] || '') + (fits(a) ? '' : ' · 다른 분야') + '</small>' + busy(a) + '</span></label>'; }).join('') : '<p class="muted">이 프로그램을 하는 다른 활동 작가가 없어요.</p>') + '</div></div>' +
        '<div class="fld"><span class="lb">명단에 없는 작가</span><div class="f2"><input class="inp" id="cg_xn" placeholder="이름"><input class="inp" id="cg_xt" type="tel" placeholder="연락처 010-0000-0000"></div><p class="help">등록하지 않은 작가는 이름과 연락처만 남겨요. 운영팀만 보고, 작가 포털·정산에는 나오지 않아요.</p></div>' +
        '<label class="ck"><input type="checkbox" id="cg_n" checked>빠지는 작가와 새 작가에게 알림 보내기 (등록 작가만 · 알림톡)</label>' +
        '<div class="mf"><button type="button" class="btn btn-o" data-close>취소</button><button class="btn btn-y" type="submit"><i data-lucide="check"></i>변경 저장</button></div></form>',
        function (m, close) {
          I.icons();
          $('#cg', m).onsubmit = function (e) {
            e.preventDefault();
            var out = $$('input[name=cg_out]:checked', m).map(function (c) { return c.value; }), xo = $$('input[name=cg_xout]:checked', m).map(function (c) { return +c.value; });
            var inn = $$('input[name=cg_in]:checked', m).map(function (c) { return c.value; }), xn = $('#cg_xn', m).value.trim(), xt = $('#cg_xt', m).value.trim(), why = ($('#cg_why', m) || { value: '' }).value.trim();
            if (!out.length && !xo.length && !inn.length && !xn) { I.toast('빠지는 작가나 대신할 작가를 골라 주세요.'); return; }
            if (xt && !xn) { $('#cg_xn', m).focus(); I.toast('명단에 없는 작가의 이름을 적어 주세요.'); return; }
            j.apps.forEach(function (p) { if (out.indexOf(p.a) > -1 && p.s === 'selected') { p.s = 'dropped'; p.why = why; p.at2 = I.stamp(); } });
            inn.forEach(function (a) { var p = j.apps.filter(function (x) { return x.a === a; })[0]; if (p) p.s = 'selected'; else j.apps.push({ a: a, at: I.stamp(), s: 'selected', by: 'admin' }); });
            j.extra = (j.extra || []).filter(function (x, i) { return xo.indexOf(i) < 0; });
            if (xn) j.extra.push({ name: xn, tel: xt, at: I.stamp() });
            var sent = 0;
            if ($('#cg_n', m).checked) {
              if (out.length) sent += I.send('배정 취소 안내', j.id, out, db().settings.channels, j.title + (why ? ' · ' + why : '')).reduce(function (n, r) { return n + r.to.length; }, 0);
              if (inn.length) sent += I.send('선정 안내', j.id, inn, db().settings.channels, j.title).reduce(function (n, r) { return n + r.to.length; }, 0);
            }
            (j.hist = j.hist || []).push({ at: I.stamp(), ch: 'memo', t: '작가 변경: ' + [out.map(function (id) { var a = I.artist(id); return a ? a.name : id; }).concat(xo.map(function () { return '명단 외 작가'; })).join(', ') || '-', '→', inn.map(function (id) { return I.artist(id).name; }).concat(xn ? [xn] : []).join(', ') || '-'].join(' ') + (why ? ' (' + why + ')' : '') });
            I.save(); close(); sideCounts(); renderList(); renderDetail();
            I.toast('작가를 바꿨어요.' + (sent ? ' 알림 ' + sent + '건을 보냈습니다.' : ''));
          };
        });
    }

    function confirmModal(j, picked) {
      var others = j.apps.filter(function (p) { return picked.indexOf(p.a) < 0; }).map(function (p) { return p.a; });
      var a0 = I.artist(picked[0]);
      var per = I.artistPay(j);
      var msg = '[IUX ART] 행사 선정 안내\n\n' + a0.name + ' 작가님, 신청하신 행사에 선정되었습니다.\n\n■ 행사: ' + j.title + '\n■ 일정: ' + I.period(j) + ' ' + j.time + '\n■ 장소: ' + j.place + '\n\n행사 시작 30분 전까지 도착 부탁드립니다.';
      var over = picked.length > j.need ? '<p class="demo" style="margin-top:12px"><i data-lucide="alert-triangle"></i>모집 인원(' + j.need + '명)보다 ' + (picked.length - j.need) + '명 많이 선택했어요.</p>' : '';
      var restSel = picked.filter(function (id) { return I.isRest(id); });
      var restW = restSel.length ? '<p class="demo" style="margin-top:12px"><i data-lucide="coffee"></i>휴식 대상 작가가 포함되어 있어요: ' + restSel.map(function (id) { return I.artist(id).name; }).join(', ') + '</p>' : '';
      I.modal('<div class="mh"><h3>선정 확정 · 알림 전송</h3><button class="x" data-close aria-label="닫기"><i data-lucide="x"></i></button></div>' +
        '<p><b>' + E(j.title) + '</b></p><p class="muted">선정 ' + picked.length + '명: ' + picked.map(function (id) { return I.artist(id).name; }).join(', ') + (others.length ? ' · 미선정 ' + others.length + '명' : '') + '</p>' + over + restW +
        '<div class="grid g2" style="margin-top:16px"><div><p class="sec-t" style="margin-top:0">카카오 알림톡 미리보기</p><div class="kakao"><p class="from">IUX ART</p><div class="bub"><p class="bt">알림톡 도착</p><p class="bb">' + E(msg) + '</p><span class="bl">일정 확인하기</span></div></div></div>' +
        '<div><p class="sec-t" style="margin-top:0">보낼 알림</p><div class="form">' +
        '<label class="ck"><input type="checkbox" id="cK" checked>카카오 알림톡</label><input type="checkbox" id="cE" hidden>' +
        '<label class="ck"><input type="checkbox" id="cR" ' + (others.length ? 'checked' : 'disabled') + '>미선정 작가에게도 결과 안내</label>' +
        '<label class="ck"><input type="checkbox" id="cD" checked>행사 전날 리마인드 예약</label></div>' +
        '<p class="note">확정하면 공고가 <b>확정</b> 상태로 바뀌고, 선정 작가의 정산이 <b>행사 후 정산</b>으로 자동 생성됩니다.' + (picked.some(function (id) { return !I.hasTaxInfo(I.artist(id)); }) ? '<br>정산 정보를 아직 등록하지 않은 작가(' + picked.filter(function (id) { return !I.hasTaxInfo(I.artist(id)); }).map(function (id) { return I.artist(id).name; }).join(', ') + ')에게는 <b>정산 정보 요청</b>도 함께 보냅니다.' : '') + '</p></div></div>' +
        '<div class="mf"><button class="btn btn-o" data-close>취소</button><button class="btn btn-y" id="doConfirm"><i data-lucide="send"></i>확정하고 보내기</button></div>',
        function (m, close) {
          m.querySelector('.modal-card').classList.add('wide'); I.icons();
          $('#doConfirm', m).onclick = function () {
            var ch = { kakao: $('#cK', m).checked, email: $('#cE', m).checked };
            j.apps.forEach(function (p) {
              if (picked.indexOf(p.a) > -1) p.s = 'selected';
              else p.s = I.isRest(p.a) ? 'rest' : 'rejected';
            });
            j.status = 'confirmed';
            var sent = I.send('선정 안내', j.id, picked, ch, j.title).reduce(function (s, r) { return s + r.to.length; }, 0);
            if ($('#cR', m).checked && others.length) sent += I.send('미선정 안내', j.id, others, ch, j.title).reduce(function (s, r) { return s + r.to.length; }, 0);
            var noInfo = picked.filter(function (id) { return !I.hasTaxInfo(I.artist(id)); });
            if (noInfo.length) sent += I.send('정산 정보 요청', j.id, noInfo, ch, '첫 정산 전 정산 정보 등록 안내').reduce(function (s, r) { return s + r.to.length; }, 0);
            if ($('#cD', m).checked) db().logs.unshift({ at: I.stamp(), ch: 'kakao', type: '리마인드 예약', jid: j.id, to: picked, note: '행사 전날 10:00 발송 예정' });
            I.save(); close(); sideCounts(); renderTabs(); renderList(); renderDetail();
            I.toast('확정했어요. 스케줄 달력 ' + I.md(j.start) + '에 확정으로 표시됐어요. 알림 ' + sent + '건을 보냈습니다.');
          };
        });
    }

    /* 새 공고 (견적 문의 → 공고) */
    function newJob(qid, ej) {
      var d = db(), q = qid ? d.quotes.filter(function (x) { return x.id === qid; })[0] : null;
      if (ej) q = { client: ej.client, skill: ej.skill, skills: I.jobSkills(ej), needs: ej.needs, region: ej.region, need: ej.need, start: ej.start, end: ej.end, time: ej.time, place: ej.place, photoOk: ej.photoOk, name: ej.clientName, tel: ej.clientTel, email: ej.clientEmail, memo: ej.memo };
      var opt = function (arr, v, key, lab) { return arr.map(function (o) { var k = key ? o[key] : o, l = lab ? o[lab] : o; return '<option value="' + E(k) + '"' + (k === v ? ' selected' : '') + '>' + E(l) + '</option>'; }).join(''); };
      var dl = new Date(); dl.setDate(dl.getDate() + 7);
      var dls = dl.getFullYear() + '-' + ('0' + (dl.getMonth() + 1)).slice(-2) + '-' + ('0' + dl.getDate()).slice(-2);
      if (ej) dls = String(ej.deadline || '').slice(0, 10);
      I.modal('<div class="mh"><h3>' + (ej ? '공고 수정' : q ? '견적 문의 → 공고 등록' : '새 공고 등록') + '</h3><button class="x" data-close aria-label="닫기"><i data-lucide="x"></i></button></div>' +
        (ej ? '<p class="demo"><i data-lucide="pencil"></i><span>' + (ej.status === 'open' || ej.status === 'review' ? '작가 수·시간·장소 등 바뀐 내용을 고쳐 주세요. 이미 신청한 작가 ' + ej.apps.length + '명은 그대로 남아요.' : '확정된 행사예요. 업체 견적·시간·장소 등 빠지거나 바뀐 내용을 고쳐 주세요. 선정된 작가는 그대로예요. 작가를 바꾸려면 [작가 변경]을 써 주세요.') + '</span></p>' : q ? '<p class="demo"><i data-lucide="inbox"></i>' + E(q.client) + ' 견적 문의 (' + q.at + ') · ' + E(q.memo) + (q.name || q.tel || q.email ? '<br>담당 ' + E([q.name, q.tel, q.email].filter(Boolean).join(' · ')) : '') + '</p>' : '') +
        '<form class="form" id="nj">' +
        '<div class="f2"><div class="fld"><label for="nj_t">행사명<i>*</i></label><input class="inp" id="nj_t" required value="' + (ej ? E(ej.title) : q ? E(q.client.split(' ')[0] + ' ' + I.skill(q.skill).n + ' 행사') : '') + '"></div>' +
        '<div class="fld"><label for="nj_c">업체<i>*</i></label><input class="inp" id="nj_c" required value="' + (q ? E(q.client) : '') + '"></div></div>' +
        '<div class="fld"><span class="lb">고객이 원하는 프로그램<i>*</i> <small class="muted">여러 개 고를 수 있어요</small></span><input type="hidden" id="nj_s" value=""><div class="togs" id="nj_sks">' +
          d.skills.map(function (k) { var on = q ? (q.skills || [q.skill]).indexOf(k.k) > -1 : k.k === 'caricature'; return '<label class="tog"><input type="checkbox" name="nj_sk" value="' + E(k.k) + '"' + (on ? ' checked' : '') + '><span>' + E(k.n) + '</span></label>'; }).join('') + '</div>' +
          '<div class="nj-needs" id="nj_needs"></div></div>' +
        '<div class="f2"><div class="fld"><label for="nj_r">지역<i>*</i></label><select class="sel" id="nj_r">' + opt(d.regions, q ? q.region : '서울') + '</select></div>' +
        '<div class="fld"><label for="nj_n">섭외 작가 수 <small class="muted">위 인원을 자동으로 더해요</small></label><input class="inp" id="nj_n" type="number" min="1" readonly value="' + (q ? q.need : 1) + '"></div></div>' +
        '<div class="f3"><div class="fld"><label for="nj_d1">시작일<i>*</i></label><input class="inp" id="nj_d1" type="date" required value="' + (q ? q.start : '') + '"></div>' +
        '<div class="fld"><label for="nj_d2">종료일</label><input class="inp" id="nj_d2" type="date" value="' + (q ? q.end : '') + '"></div>' +
        '<div class="fld"><label for="nj_tm">진행 시간<i>*</i></label><input class="inp" id="nj_tm" required placeholder="14:00~17:00" value="' + (q ? q.time : '') + '"></div></div>' +
        '<div class="fld"><label for="nj_p">장소<i>*</i></label><input class="inp" id="nj_p" required value="' + (q ? E(q.place) : '') + '"></div>' +
        '<div class="f3"><div class="fld"><label for="nj_f">업체 견적 금액 <small class="muted">부가세 별도 · 관리자만 봐요</small></label><input class="inp" id="nj_f" type="number" min="0" step="10000" placeholder="원" value="' + (ej && ej.fee ? ej.fee : '') + '"></div>' +
        '<div class="fld"><label for="nj_dl">모집 마감일<i>*</i></label><input class="inp" id="nj_dl" type="date" required value="' + dls + '"></div>' +
        '<div class="fld"><span class="lb">선정 방식</span><div class="togs"><label class="tog"><input type="radio" name="nj_m" value="fcfs"' + ((ej ? ej.mode : d.settings.defaultMode) === 'fcfs' ? ' checked' : '') + '><span>선착순</span></label><label class="tog"><input type="radio" name="nj_m" value="pick"' + ((ej ? ej.mode : d.settings.defaultMode) === 'pick' ? ' checked' : '') + '><span>직접 선택</span></label></div></div></div>' +
        '<div class="fld" id="nj_cw"><span class="lb">캐리커처 종류</span><div class="togs"><label class="tog"><input type="radio" name="nj_c" value="0"' + (ej && ej.color ? '' : ' checked') + '><span>포인트(흑백)</span></label><label class="tog"><input type="radio" name="nj_c" value="1"' + (ej && ej.color ? ' checked' : '') + '><span>컬러</span></label></div><p class="help">A5·A4 사이즈는 같은 가격이에요.</p></div>' +
        '<label class="ck"><input type="checkbox" id="nj_ph"' + (q && q.photoOk ? ' checked' : '') + '>고객이 현장 사진 홈페이지·SNS 홍보 활용에 동의함' + (q && !ej ? ' <small class="muted">(견적 문의 때 ' + (q.photoOk ? '동의' : '미동의') + ')</small>' : '') + '</label>' +
        (ej ? '<label class="ck"><input type="checkbox" id="nj_a"' + (!ej.apps.length ? ' disabled' : ej.status === 'open' || ej.status === 'review' ? ' checked' : '') + '>' + (ej.status === 'open' || ej.status === 'review' ? '신청한' : '선정된') + ' 작가에게 변경 내용 알리기 (알림톡)</label>'
          : '<label class="ck"><input type="checkbox" id="nj_a" ' + (d.settings.autoNotice ? 'checked' : '') + '>등록하면 기술·지역이 맞는 작가에게 공고 알림 보내기 (알림톡)</label>') +
        '<div class="mf" style="margin-top:6px"><button type="button" class="btn btn-o" data-close>취소</button><button class="btn btn-y" type="submit"><i data-lucide="' + (ej ? 'check' : 'megaphone') + '"></i>' + (ej ? '수정 저장' : '공고 등록') + '</button></div></form>',
        function (m, close) {
          m.querySelector('.modal-card').classList.add('wide'); I.icons();
          var nd0 = q ? (q.needs || (function () { var o = {}; o[q.skill] = q.need; return o; })()) : { caricature: 1 };
          var syncSk = function () {
            var ks = $$('input[name=nj_sk]:checked', m).map(function (c) { return c.value; }), box = $('#nj_needs', m);
            var cur = {}; $$('.nj-nd', box).forEach(function (x) { cur[x.dataset.k] = +x.value || 1; });
            $('#nj_s', m).value = ks[0] || '';
            box.innerHTML = ks.length > 1 || (ks.length === 1) ? ks.map(function (k) { var v = cur[k] || nd0[k] || 1; return '<label class="nd"><span>' + E(I.skill(k).n) + '</span><input class="inp nj-nd" type="number" min="1" max="50" data-k="' + E(k) + '" value="' + v + '"><small>명</small></label>'; }).join('') : '<p class="muted">프로그램을 하나 이상 골라 주세요.</p>';
            var tot = 0; $$('.nj-nd', box).forEach(function (x) { tot += Math.max(1, +x.value || 1); });
            $('#nj_n', m).value = tot || 1;
          };
          $('#nj_sks', m).addEventListener('change', syncSk);
          $('#nj_needs', m).addEventListener('input', function () { var tot = 0; $$('.nj-nd', m).forEach(function (x) { tot += Math.max(1, +x.value || 1); }); $('#nj_n', m).value = tot || 1; });
          syncSk();
          var pickSk = function () { var ks = $$('input[name=nj_sk]:checked', m).map(function (c) { return c.value; }), nd = {}; $$('.nj-nd', m).forEach(function (x) { nd[x.dataset.k] = Math.max(1, +x.value || 1); }); return { ks: ks, nd: nd, n: ks.reduce(function (s, k) { return s + (nd[k] || 1); }, 0) || 1 }; };
          var info = function () {
            var sk = $$('input[name=nj_sk]:checked', m).some(function (c) { return c.value === 'caricature'; }) ? 'caricature' : '', d1 = $('#nj_d1', m).value;
            var tm = ($('#nj_tm', m).value.match(/(\d+):(\d+)\s*[~\-–—〜～]\s*(\d+):(\d+)/) || []);
            var h = tm.length ? ((+tm[3] * 60 + +tm[4]) - (+tm[1] * 60 + +tm[2])) / 60 : 3;
            $('#nj_cw', m).hidden = sk !== 'caricature';
            return { h: h, per: 0 };
          };
          $$('input,select', m).forEach(function (el) { el.addEventListener('input', info); el.addEventListener('change', info); });
          info();
          $('#nj', m).onsubmit = function (e) {
            e.preventDefault();
            var r = info(), id = 'j' + (Date.now() % 1e6);
            var d1 = $('#nj_d1', m).value, d2 = $('#nj_d2', m).value || d1;
            if (d2 < d1) { I.toast('종료일이 시작일보다 빠릅니다.'); return; }
            var P = pickSk(); if (!P.ks.length) { I.toast('고객이 원하는 프로그램을 하나 이상 골라 주세요.'); return; }
            var hasC = P.ks.indexOf('caricature') > -1;
            if (ej) {
              var sk = P.ks[0], col = hasC && $('input[name=nj_c]:checked', m).value === '1', nn = P.n;
              ej.title = $('#nj_t', m).value.trim(); ej.client = $('#nj_c', m).value.trim(); ej.skill = sk; ej.skills = P.ks; ej.needs = P.nd; ej.start = d1; ej.end = d2; ej.time = $('#nj_tm', m).value.replace(/\s/g, '').replace(/[\-–—〜～]/g, '~'); ej.hours = Math.max(1, Math.round(r.h * 10) / 10);
              ej.place = $('#nj_p', m).value.trim(); ej.region = $('#nj_r', m).value; ej.need = nn; ej.mode = $('input[name=nj_m]:checked', m).value; ej.deadline = $('#nj_dl', m).value + ' 18:00';
              ej.color = col; ej.photoOk = $('#nj_ph', m).checked; ej.fee = Math.max(0, +$('#nj_f', m).value || 0);
              var told = 0, to = ej.apps.filter(function (p) { return ej.status === 'open' || ej.status === 'review' ? true : p.s === 'selected'; }).map(function (p) { return p.a; });
              if ($('#nj_a', m).checked && to.length) told = I.send('공고 변경 안내', ej.id, to, db().settings.channels, ej.title + ' · ' + I.period(ej) + ' ' + ej.time).reduce(function (s, x) { return s + x.to.length; }, 0);
              I.save(); close(); sideCounts(); renderTabs(); renderList(); renderDetail();
              I.toast('공고를 수정했어요.' + (told ? ' 신청 작가 ' + told + '건에 변경 알림을 보냈습니다.' : ''));
              return;
            }
            var j = { id: id, title: $('#nj_t', m).value, client: $('#nj_c', m).value, skill: P.ks[0], skills: P.ks, needs: P.nd, start: d1, end: d2, time: $('#nj_tm', m).value.replace(/\s/g, '').replace(/[\-–—〜～]/g, '~'), hours: Math.max(1, Math.round(r.h * 10) / 10),
              place: $('#nj_p', m).value, region: $('#nj_r', m).value, need: P.n, mode: $('input[name=nj_m]:checked', m).value, status: 'open', posted: I.stamp(), deadline: $('#nj_dl', m).value + ' 18:00',
              color: hasC && $('input[name=nj_c]:checked', m).value === '1', photoOk: $('#nj_ph', m).checked, clientName: q ? q.name || '' : '', clientTel: q ? q.tel || '' : '', clientEmail: q ? q.email || '' : '', memo: q ? q.memo || '' : '', fee: Math.max(0, +$('#nj_f', m).value || 0), apps: [] };
            db().jobs.push(j);
            if (q) db().quotes = db().quotes.filter(function (x) { return x.id !== q.id; });
            var n = 0;
            if ($('#nj_a', m).checked) n = I.send('공고 알림', j.id, I.targets(j), db().settings.channels, I.skillsText(j) + ' · ' + j.region).reduce(function (s, x) { return s + x.to.length; }, 0);
            I.save(); close(); cur = id; filter = 'all'; location.hash = id; sideCounts(); renderTabs(); renderList(); renderDetail();
            I.toast('공고를 등록했어요.' + (n ? ' 작가 알림 ' + n + '건을 보냈습니다.' : ''));
          };
        });
    }

    function route() {
      var h = location.hash.slice(1);
      if (/^new-/.test(h)) { history.replaceState(null, '', location.pathname); newJob(h.slice(4)); return; }
      if (/^(hold|open|review|confirmed|done|end)$/.test(h)) { filter = h === 'review' ? 'open' : h === 'done' ? 'end' : h; history.replaceState(null, '', location.pathname); renderTabs(); cur = null; var fj = db().jobs.filter(function (j) { return !j.hidden && j.status !== 'cancel' && grp(j) === filter; })[0]; cur = fj && fj.id; renderList(); renderDetail(); return; }
      if (h && I.job(h)) cur = h;
      if (!cur) { var r = db().jobs.filter(function (j) { return j.status === 'review'; })[0] || db().jobs.filter(function (j) { return j.status === 'open'; })[0]; cur = r && r.id; }
      renderList(); renderDetail();
    }
    $('#jobTabs').addEventListener('click', function (e) { var b = e.target.closest('[data-f]'); if (!b) return; filter = b.dataset.f; renderTabs(); renderList(); });
    /* 필요 없는 공고·견적 문의 삭제 */
    function delItem(key) {
      var t = key.slice(0, 1), id = key.slice(2), d = db();
      if (t === 'q') {
        var q = d.quotes.filter(function (x) { return x.id === id; })[0]; if (!q) return;
        I.modal('<div class="mh"><h3>견적 문의 삭제</h3><button class="x" data-close aria-label="닫기"><i data-lucide="x"></i></button></div><p><b>' + E(q.client) + '</b> 견적 문의를 지울까요? 지우면 되돌릴 수 없어요.</p><div class="mf"><button class="btn btn-o" data-close>취소</button><button class="btn btn-k" id="doDel"><i data-lucide="trash-2"></i>삭제</button></div>', function (m, close) {
          I.icons(); $('#doDel', m).onclick = function () { db().quotes = db().quotes.filter(function (x) { return x.id !== id; }); I.save(); close(); sideCounts(); renderTabs(); renderList(); I.toast('견적 문의를 지웠어요.'); };
        });
        return;
      }
      var j = I.job(id); if (!j) return;
      var keep = j.status === 'confirmed' || j.status === 'done';
      I.modal('<div class="mh"><h3>공고 삭제</h3><button class="x" data-close aria-label="닫기"><i data-lucide="x"></i></button></div><p><b>' + E(j.title) + '</b> 공고를 지울까요?</p>' +
        (keep ? '<p class="note">확정·완료된 행사라 정산 기록은 남겨 두고 목록·달력에서만 숨겨요.</p>' : j.apps.length ? '<p class="note">신청한 작가 ' + j.apps.length + '명의 신청도 함께 사라져요. 지우면 되돌릴 수 없어요.</p>' : '<p class="note">지우면 되돌릴 수 없어요.</p>') +
        '<div class="mf"><button class="btn btn-o" data-close>취소</button><button class="btn btn-k" id="doDel"><i data-lucide="trash-2"></i>삭제</button></div>', function (m, close) {
        I.icons(); $('#doDel', m).onclick = function () {
          if (keep) { j.hidden = true; j.deleted = I.stamp(); } else db().jobs = db().jobs.filter(function (x) { return x.id !== id; });
          if (cur === id) { cur = null; history.replaceState(null, '', location.pathname); }
          I.save(); close(); sideCounts(); renderTabs(); renderList(); renderDetail(); I.toast('공고를 지웠어요.');
        };
      });
    }
    $('#jobList').addEventListener('keydown', function (e) { var x = e.target.closest('[data-del]'); if (x && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); e.stopPropagation(); delItem(x.dataset.del); } });
    $('#jobList').addEventListener('click', function (e) {
      var x = e.target.closest('[data-del]'); if (x) { e.preventDefault(); e.stopPropagation(); delItem(x.dataset.del); return; }
      var b = e.target.closest('[data-j]'), q = e.target.closest('[data-q]');
      if (q) { newJob(q.dataset.q); return; }
      if (!b) return; cur = b.dataset.j; history.replaceState(null, '', '#' + cur); renderList(); renderDetail();
      if (innerWidth < 900) $('#jobDetail').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    $('#newJob').onclick = function () { newJob(null); };
    addEventListener('hashchange', route);
    renderTabs(); route();
  }

  /* =========================================================
     작가 관리
     ========================================================= */
  function artists() {
    var d = db(), st = { q: '', skill: '', region: '', status: '' };
    $('#fSkill').innerHTML = '<option value="">기술 전체</option>' + d.skills.map(function (s) { return '<option value="' + s.k + '">' + s.n + '</option>'; }).join('');
    $('#fRegion').innerHTML = '<option value="">지역 전체</option>' + d.regions.map(function (r) { return '<option>' + r + '</option>'; }).join('');

    document.addEventListener('iux-review', function () { render(); });
    function render() {
      var list = db().artists.filter(function (a) {
        if (st.q && (a.name + a.phone + a.email).indexOf(st.q) < 0) return false;
        if (st.skill && !a.skills.some(function (s) { return s.k === st.skill; })) return false;
        if (st.region && a.regions.indexOf(st.region) < 0) return false;
        if (st.status === 'rest') return a.status === 'active' && I.isRest(a.id);
        if (st.status && a.status !== st.status) return false;
        return true;
      }).sort(function (a, b) { return (a.status === 'pending' ? -1 : 0) - (b.status === 'pending' ? -1 : 0) || I.count(b.id) - I.count(a.id); });
      $('#artCount').textContent = list.length;
      $('#artBody').innerHTML = list.length ? list.map(function (a) {
        var rest = a.status === 'active' && I.isRest(a.id);
        var earn = I.settlements().filter(function (r) { return r.artist.id === a.id; }).reduce(function (s, r) { return s + r.gross; }, 0);
        return '<tr class="click ' + (a.status === 'pending' ? 'pend' : rest ? 'rest' : '') + '" data-a="' + a.id + '" tabindex="0">' +
          '<td><div class="who">' + I.avatar(a) + '<div><b>' + E(a.name) + '</b><small>' + E(a.phone) + '</small></div></div></td>' +
          '<td class="num">만 ' + I.age(a.birth) + '세</td>' +
          '<td><div class="chips">' + I.skillChips(a) + '</div></td>' +
          '<td>' + a.regions.map(E).join(', ') + '</td>' +
          '<td class="r">' + I.count(a.id) + '회</td>' +
          '<td class="r">' + (I.streak(a.id) ? '<span class="' + (rest ? 'warn-t' : '') + '">' + I.streak(a.id) + '회</span>' : '-') + '</td>' +
          '<td class="r">' + (earn ? I.won(earn) : '-') + '</td>' +
          '<td class="c">' + (function () { var n = db().jobs.filter(function (j) { return (j.apps || []).some(function (p) { return p.a === a.id && p.s === 'dropped'; }); }).length; return n ? '<span class="badge st-bad">' + n + '회</span>' : '-'; })() + '</td>' +
          '<td>' + (rest ? '<span class="badge st-rest">휴식 대상</span>' : I.badge(I.ART_STATE, a.status)) + '</td></tr>';
      }).join('') : '<tr><td colspan="9"><div class="empty-s">조건에 맞는 작가가 없어요.</div></td></tr>';
      var pend = db().artists.filter(function (a) { return a.status === 'pending'; }).length;
      $('#pendNote').hidden = !pend;
      $('#pendN').textContent = pend;
    }

    function revBlock(a) {
      var R = I.reviewsOf(a.id), wait = I.needReview().filter(function (x) { return x.a.id === a.id; });
      var avg = function (k) { return R.length ? Math.round(R.reduce(function (s, r) { return s + r.s[k]; }, 0) / R.length * 10) / 10 : 0; };
      var re = { yes: 0, ok: 0, no: 0 }; R.forEach(function (r) { re[r.rehire]++; });
      return '<p class="sec-t"><i data-lucide="star"></i>운영자 평가 <small class="muted" style="font-weight:500">작가에게 공개되지 않아요</small></p>' +
        (R.length ? '<div class="rv-sum"><div class="big"><b>' + I.rating(a) + '</b>' + I.stars(I.rating(a)) + '<small>평가 ' + R.length + '건 · 재섭외 추천 ' + re.yes + ' · 보류 ' + re.no + '</small></div>' +
          '<div class="rv-bars">' + I.CRIT.map(function (c) { var v = avg(c[0]); return '<div class="hb"><span>' + c[1] + '</span><span class="tr"><i style="width:' + v / 5 * 100 + '%"></i></span><b>' + v + '</b></div>'; }).join('') + '</div></div>' +
          '<div class="list" style="margin-top:8px">' + R.map(function (r) { var j = I.job(r.job); return '<div class="li rv-li"><span class="t"><b>' + E(j ? j.title : '-') + '</b><small>' + (j ? I.period(j) : '') + ' · ' + I.stars(I.revAvg(r)) + ' ' + I.badge(I.REHIRE, r.rehire) + '</small>' + (r.tags.length ? '<small>' + r.tags.map(E).join(' · ') + '</small>' : '') + (r.note ? '<small class="memo">' + E(r.note) + '</small>' : '') + '</span><button class="btn btn-o btn-s" data-revp="' + r.job + '">수정</button></div>'; }).join('') + '</div>'
        : '<p class="muted">아직 평가가 없어요.</p>') +
        (wait.length ? '<div class="list" style="margin-top:8px">' + wait.map(function (x) { return '<div class="li"><span class="t"><b>' + E(x.j.title) + '</b><small>' + I.period(x.j) + ' · 평가 대기</small></span><button class="btn btn-y btn-s" data-revp="' + x.j.id + '"><i data-lucide="star"></i>평가하기</button></div>'; }).join('') + '</div>' : '');
    }
    function profile(id) {
      var a = I.artist(id); if (!a) return;
      var hist = I.history(a.id), S = I.settlements().filter(function (r) { return r.artist.id === a.id; });
      var paid = S.filter(function (r) { return r.state === 'paid'; }).reduce(function (s, r) { return s + r.net; }, 0);
      var due = S.filter(function (r) { return r.state !== 'paid'; }).reduce(function (s, r) { return s + r.net; }, 0);
      var rest = a.status === 'active' && I.isRest(a.id);
      I.modal('<div class="mh"><div class="prof">' + I.avatar(a, 'lg') + '<div><h3>' + E(a.name) + ' ' + (rest ? '<span class="badge st-rest">휴식 대상</span>' : I.badge(I.ART_STATE, a.status)) + '</h3><p class="muted">만 ' + I.age(a.birth) + '세 (' + a.birth.slice(0, 4) + '년생) · 가입 ' + a.joined + '</p></div></div><button class="x" data-close aria-label="닫기"><i data-lucide="x"></i></button></div>' +
        '<div class="grid g4" style="gap:8px"><div class="card kpi" style="padding:12px"><p class="k">총 참여</p><p class="v" style="font-size:22px">' + I.count(a.id) + '<small>회</small></p></div><div class="card kpi" style="padding:12px"><p class="k">현재 연속</p><p class="v" style="font-size:22px">' + I.streak(a.id) + '<small>회</small></p></div><div class="card kpi" style="padding:12px"><p class="k">지급 완료</p><p class="v" style="font-size:18px">' + I.won(paid) + '</p></div><div class="card kpi" style="padding:12px"><p class="k">지급 예정</p><p class="v" style="font-size:18px">' + I.won(due) + '</p></div></div>' +
        '<p class="sec-t"><i data-lucide="sparkles"></i>기술·경력 <small class="muted" style="font-weight:500">시작 연도 기준, 해가 바뀌면 연차가 자동으로 올라가요</small></p><div class="chips">' + a.skills.map(function (s) { return '<span class="chip">' + I.skill(s.k).n + ' <b>' + I.years(s.since) + '년차</b> <span class="muted">(' + s.since + '~)</span></span>'; }).join('') + '</div>' +
        '<div class="grid g2" style="gap:8px;margin-top:6px"><div><p class="sec-t"><i data-lucide="map-pin"></i>활동 지역</p><p>' + a.regions.join(', ') + '</p></div><div><p class="sec-t"><i data-lucide="phone"></i>연락처</p><p class="num">' + E(a.phone) + ' · ' + E(a.email) + '</p><p class="muted" style="font-size:12px">알림톡 ' + (a.kakao ? '수신' : '거부') + ' · 메일 ' + (a.mail ? '수신' : '거부') + '</p></div></div>' +
        '<p class="sec-t"><i data-lucide="image"></i>포트폴리오</p><div class="port">' + (a.portfolio.length ? a.portfolio.map(function (p) { return '<img src="' + (/^(data:|https?:|\/)/.test(p) ? p : '../images/' + p + '.jpg') + '" alt="' + E(a.name) + ' 포트폴리오">'; }).join('') : '<p class="empty">등록된 포트폴리오가 없어요.</p>') + '</div>' +
        '<p class="sec-t"><i data-lucide="quote"></i>소개</p><p>' + E(a.bio) + '</p>' +
        '<p class="sec-t"><i data-lucide="landmark"></i>정산 정보</p><p>' + (a.tax === 'freelancer' ? '프리랜서 (사업소득 ' + db().settings.taxRate + '% 원천징수)' : '개인사업자 (세금계산서 발행)') + ' · ' + E(a.bank) + ' ' + E(a.account) + '</p>' +
        (I.hasTaxInfo(a) ? '<p class="num" style="margin-top:4px">' + (a.taxInfo.kind === 'rrn' ? '주민등록번호 <b>' + E(a.taxInfo.masked) + '</b>' + (a.taxInfo.foreign ? ' (외국인 · ' + E(a.taxInfo.visa || '') + ')' : '') : '사업자등록번호 <b>' + E(a.taxInfo.bizNo) + '</b> · ' + E(a.taxInfo.bizName) + ' · 계산서 ' + E(a.taxInfo.invoiceMail)) + ' <span class="muted">· 등록 ' + a.taxInfo.at + '</span></p><p class="note" style="margin-top:4px"><i data-lucide="lock" style="width:12px;height:12px;vertical-align:-1px"></i> 암호화 저장 · 전체 번호는 정산 담당 권한만 열람(열람 기록 남김)' + (window.__IUX_MODE ? ' <button type="button" class="btn btn-o btn-s" data-secret="' + a.id + '">전체 번호 보기</button>' : '') + '</p>'
          : '<p class="demo" style="margin:8px 0 0;background:var(--bad-bg);color:var(--bad)"><i data-lucide="id-card"></i>' + (a.tax === 'business' ? '사업자등록번호' : '주민등록번호') + ' 미등록 · 등록 전까지 지급이 보류됩니다. <button class="btn btn-o btn-s" data-act="askinfo" style="margin-left:auto">등록 요청 보내기</button></p>') +
        revBlock(a) +
        '<p class="sec-t"><i data-lucide="history"></i>참여 이력</p>' + (hist.length ? '<div class="list">' + hist.map(function (j) { var p = j.apps.filter(function (x) { return x.a === a.id; })[0]; return '<div class="li"><span class="t"><b>' + E(j.title) + '</b><small>' + I.period(j) + ' · ' + I.skillsText(j) + '</small></span>' + appState(p, j) + '</div>'; }).join('') + '</div>' : '<p class="muted">아직 신청 이력이 없어요.</p>') +
        '<div class="mf">' + (a.status === 'pending' ? '<button class="btn btn-o" data-act="reject">반려</button><button class="btn btn-y" data-act="approve"><i data-lucide="check"></i>승인하고 알림 보내기</button>'
          : a.status === 'active' ? '<button class="btn btn-o" data-act="pause">활동 중지</button>' + (rest ? '<button class="btn btn-k" data-act="unrest">휴식 해제</button>' : '') + '<button class="btn btn-y" data-close>닫기</button>'
          : '<button class="btn btn-y" data-act="resume">활동 재개</button>') + '</div>',
        function (m, close) {
          m.querySelector('.modal-card').classList.add('wide'); I.icons();
          $$('[data-revp]', m).forEach(function (b) { b.onclick = function () { close(); reviewModal(b.dataset.revp, id, function () { profile(id); }); }; });
          $$('[data-act]', m).forEach(function (b) {
            b.onclick = function () {
              var act = b.dataset.act;
              if (act === 'approve') { a.status = 'active'; I.send('작가 승인', '', [a.id], db().settings.channels, '작가 등록 승인 · 공고 알림 수신 시작'); I.toast(a.name + ' 작가를 승인하고 안내를 보냈어요.'); }
              if (act === 'reject') { db().artists = db().artists.filter(function (x) { return x.id !== a.id; }); I.toast('등록 신청을 반려했어요.'); }
              if (act === 'pause') { a.status = 'paused'; I.toast('활동을 중지했어요. 공고 알림이 가지 않습니다.'); }
              if (act === 'resume') { a.status = 'active'; I.toast('활동을 재개했어요.'); }
              if (act === 'askinfo') { I.send('정산 정보 요청', '', [a.id], db().settings.channels, '정산 정보 등록 안내'); I.toast(a.name + ' 작가에게 정산 정보 등록 요청을 보냈어요.'); }
              if (act === 'unrest') {
                /* 가장 최근 확정 1건을 끊어 연속을 초기화 (운영자 재량) */
                db().jobs.push({ id: 'r' + Date.now() % 1e6, title: '휴식 해제(운영자)', client: '-', skill: a.skills[0].k, start: I.today, end: I.today, time: '-', hours: 0, place: '-', region: a.regions[0], need: 0, mode: 'pick', status: 'done', posted: I.stamp(), deadline: I.stamp(), fee: 0, hidden: true, apps: [{ a: a.id, at: I.stamp(), s: 'rest' }] });
                I.toast(a.name + ' 작가의 연속 횟수를 초기화했어요.');
              }
              I.save(); close(); sideCounts(); render();
            };
          });
        });
    }

    $('#q').addEventListener('input', function (e) { st.q = e.target.value.trim(); render(); });
    $('#fSkill').onchange = function (e) { st.skill = e.target.value; render(); };
    $('#fRegion').onchange = function (e) { st.region = e.target.value; render(); };
    $('#fStatus').onchange = function (e) { st.status = e.target.value; render(); };
    $('#artBody').addEventListener('click', function (e) { var r = e.target.closest('[data-a]'); if (r) profile(r.dataset.a); });
    $('#artBody').addEventListener('keydown', function (e) { var r = e.target.closest('[data-a]'); if (r && e.key === 'Enter') profile(r.dataset.a); });
    $('#pendNote').onclick = function () { $('#fStatus').value = 'pending'; st.status = 'pending'; render(); };
    render();
    var h = location.hash.slice(1); if (h && I.artist(h)) profile(h);
  }

  /* =========================================================
     알림 전송
     ========================================================= */
  var TPL = [
    { k: '공고 알림', icon: 'megaphone', body: '[IUX ART] 새 공고 안내\n\n#{작가명} 작가님, 참여 가능한 행사가 올라왔어요.\n\n■ 행사: #{행사명}\n■ 일정: #{기간} #{시간}\n■ 지역: #{지역}\n■ 모집: #{인원}명 (#{선정방식})\n\n마감: #{마감일}', btn: '공고 보고 신청하기' },
    { k: '선정 안내', icon: 'party-popper', body: '[IUX ART] 행사 선정 안내\n\n#{작가명} 작가님, 신청하신 행사에 선정되었습니다.\n\n■ 행사: #{행사명}\n■ 일정: #{기간} #{시간}\n■ 장소: #{장소}\n\n행사 시작 30분 전까지 도착 부탁드립니다.', btn: '일정 확인하기' },
    { k: '미선정 안내', icon: 'mail-x', body: '[IUX ART] 선정 결과 안내\n\n#{작가명} 작가님, 신청해 주셔서 감사합니다.\n이번 #{행사명}은 모집 인원이 마감되었습니다.\n다음 공고에서 꼭 함께해요.', btn: '다른 공고 보기' },
    { k: '행사 리마인드', icon: 'alarm-clock', body: '[IUX ART] 내일 행사 안내\n\n#{작가명} 작가님, 내일 행사가 있어요.\n\n■ #{행사명}\n■ #{시간} · #{장소}\n\n준비물과 도착 시간을 한 번 더 확인해 주세요.', btn: '행사 정보 보기' },
    { k: '정산 완료', icon: 'wallet', body: '[IUX ART] 정산 완료 안내\n\n#{작가명} 작가님, 정산금이 입금되었습니다.\n\n■ 행사: #{행사명}\n■ 지급액: #{지급액}\n■ 원천징수: #{세액}\n■ 실지급액: #{실지급액}\n\n수고하셨습니다.', btn: '정산 내역 보기' },
    { k: '정산 정보 요청', icon: 'id-card', body: '[IUX ART] 정산 정보 등록 안내\n\n#{작가명} 작가님, 선정을 축하드립니다.\n정산금을 지급하려면 정산 정보 등록이 필요해요.\n\n■ 프리랜서: 주민등록번호 (3.3% 원천징수·지급명세서 제출용)\n■ 개인사업자: 사업자등록번호\n\n입력하신 정보는 암호화해 보관하며, 세무 신고 외에는 쓰지 않습니다.', btn: '정산 정보 등록하기' },
    { k: '작가 승인', icon: 'user-check', body: '[IUX ART] 작가 등록 승인\n\n#{작가명} 작가님, 등록이 승인되었습니다.\n이제 기술·지역에 맞는 공고 알림을 받아 보실 수 있어요.', btn: '작가 포털 열기' }
  ];
  function notify() {
    var d = db(), tpl = 0, chf = '';
    function sample(s) {
      var j = d.jobs.filter(function (x) { return x.status === 'open'; })[0] || d.jobs[0], a = I.artist(j.apps[0] ? j.apps[0].a : 'a1') || d.artists[0];
      var per = I.artistPay(j), tax = I.wht(per).tax;
      var v = { '작가명': a.name, '행사명': j.title, '기간': I.period(j), '시간': j.time, '지역': j.region, '장소': j.place, '인원': j.need, '선정방식': j.mode === 'fcfs' ? '선착순' : '운영자 선정', '지급액': I.won(per), '세액': I.won(tax), '실지급액': I.won(per - tax), '마감일': j.deadline };
      return s.replace(/#\{(.+?)\}/g, function (_, k) { return v[k] != null ? v[k] : _; });
    }
    function renderTpl() {
      $('#tplList').innerHTML = TPL.map(function (t, i) { return '<button class="tab' + (i === tpl ? ' on' : '') + '" data-t="' + i + '"><i data-lucide="' + t.icon + '" style="width:14px;height:14px;vertical-align:-2px;margin-right:4px"></i>' + t.k + '</button>'; }).join('');
      var t = TPL[tpl], body = sample(t.body);
      $('#tplPrev').innerHTML = '<div class="grid g2"><div><p class="sec-t" style="margin-top:0"><span class="ch-k">알림톡</span> 미리보기</p><div class="kakao"><p class="from">IUX ART</p><div class="bub"><p class="bt">알림톡 도착</p><p class="bb">' + E(body) + '</p><span class="bl">' + t.btn + '</span></div></div></div>' +
        '<div><p class="sec-t" style="margin-top:0"><span class="ch-e">메일</span> 미리보기</p><div class="mail"><p class="mt"><b>보낸 사람</b> IUX ART &lt;noreply@iux.kr&gt;<br><b>제목</b> ' + E(body.split('\n')[0]) + '</p><p class="mb">' + E(body.split('\n').slice(2).join('\n')) + '</p></div>' +
        '<p class="sec-t">템플릿 원문 <small class="muted" style="font-weight:500">#{변수}는 보낼 때 자동으로 바뀝니다</small></p><div class="fld"><textarea readonly aria-label="템플릿 원문" style="height:150px">' + E(t.body) + '</textarea></div></div></div>';
      I.icons();
    }
    function renderLog() {
      var rows = db().logs.filter(function (l) { return !chf || l.ch === chf; });
      $('#logBody').innerHTML = rows.map(function (l) {
        var names = l.to.map(function (id) { var a = I.artist(id); return a ? a.name : id; });
        return '<tr><td class="num">' + l.at + '</td><td>' + chTag(l.ch) + '</td><td><b>' + E(l.type) + '</b></td><td>' + E(l.note) + '</td><td>' + E(names.slice(0, 4).join(', ')) + (names.length > 4 ? ' 외 ' + (names.length - 4) + '명' : '') + '</td><td class="r">' + l.to.length + '명</td><td><span class="badge ' + (/예약/.test(l.type) ? 'st-open">예약' : l.test || (l.test == null && l.ch === 'kakao') ? 'st-done">' + (l.test ? '테스트 · 안 보냄' : '기록만 · 안 보냄') : 'st-ok">발송 완료') + '</span></td></tr>';
      }).join('');
      var k = db().logs.filter(function (l) { return l.ch === 'kakao'; }).reduce(function (s, l) { return s + l.to.length; }, 0);
      var e = db().logs.filter(function (l) { return l.ch === 'email'; }).reduce(function (s, l) { return s + l.to.length; }, 0);
      $('#logKpi').innerHTML = '<div class="card kpi"><p class="k"><span class="ch-k">알림톡</span></p><p class="v">' + k + '<small>건</small></p><p class="s">누적 발송</p></div><div class="card kpi"><p class="k"><span class="ch-e">메일</span></p><p class="v">' + e + '<small>건</small></p><p class="s">누적 발송</p></div>' +
        '<div class="card kpi"><p class="k">알림톡 수신 작가</p><p class="v">' + db().artists.filter(function (a) { return a.kakao && a.status === 'active'; }).length + '<small>명</small></p></div><div class="card kpi"><p class="k">메일 수신 작가</p><p class="v">' + db().artists.filter(function (a) { return a.mail && a.status === 'active'; }).length + '<small>명</small></p></div>';
    }
    $('#tplList').addEventListener('click', function (e) { var b = e.target.closest('[data-t]'); if (b) { tpl = +b.dataset.t; renderTpl(); } });
    $('#logTabs').addEventListener('click', function (e) { var b = e.target.closest('[data-c]'); if (!b) return; chf = b.dataset.c; $$('[data-c]').forEach(function (x) { x.classList.toggle('on', x === b); }); renderLog(); });
    $('#manualSend').onclick = function () {
      I.modal('<div class="mh"><h3>직접 보내기</h3><button class="x" data-close aria-label="닫기"><i data-lucide="x"></i></button></div><form class="form" id="ms">' +
        '<div class="fld"><label for="ms_t">템플릿</label><select class="sel" id="ms_t">' + TPL.map(function (t, i) { return '<option value="' + i + '">' + t.k + '</option>'; }).join('') + '</select></div>' +
        '<div class="fld"><label for="ms_s">받는 작가</label><select class="sel" id="ms_s"><option value="">활동 중인 작가 전체</option>' + d.skills.map(function (s) { return '<option value="' + s.k + '">' + s.n + ' 작가</option>'; }).join('') + '</select></div>' +
        '<div class="togs"><label class="tog"><input type="checkbox" id="ms_k" checked><span>알림톡</span></label><label class="tog"><input type="checkbox" id="ms_e" checked><span>메일</span></label></div>' +
        '<p class="note" id="ms_n"></p><div class="mf"><button type="button" class="btn btn-o" data-close>취소</button><button class="btn btn-y"><i data-lucide="send"></i>보내기</button></div></form>',
        function (m, close) {
          I.icons();
          var tgt = function () { var s = $('#ms_s', m).value; return db().artists.filter(function (a) { return a.status === 'active' && (!s || a.skills.some(function (x) { return x.k === s; })); }).map(function (a) { return a.id; }); };
          var n = function () { $('#ms_n', m).textContent = '대상 ' + tgt().length + '명 · 수신 거부한 채널은 자동으로 빠집니다.'; };
          $('#ms_s', m).onchange = n; n();
          $('#ms', m).onsubmit = function (e) {
            e.preventDefault();
            var r = I.send(TPL[+$('#ms_t', m).value].k, '', tgt(), { kakao: $('#ms_k', m).checked, email: $('#ms_e', m).checked }, '운영자 직접 발송');
            I.save(); close(); renderLog(); I.toast('알림 ' + r.reduce(function (s, x) { return s + x.to.length; }, 0) + '건을 보냈어요. (시안)');
          };
        });
    };
    renderTpl(); renderLog();
  }

  /* =========================================================
     정산
     ========================================================= */
  function settlement() {
    var month = '', state = '', group = false;
    var all = function () { return I.settlements(); };
    function months() {
      var s = {}; all().forEach(function (r) { s[r.job.start.slice(0, 7)] = 1; });
      return Object.keys(s).sort().reverse();
    }
    $('#fMonth').innerHTML = '<option value="">전체 기간</option>' + months().map(function (m) { return '<option value="' + m + '">' + m.replace('-', '년 ') + '월</option>'; }).join('');
    function rows() { return all().filter(function (r) { return (!month || r.job.start.slice(0, 7) === month) && (!state || r.state === state); }); }
    function render() {
      var R = rows(), A = all().filter(function (r) { return !month || r.job.start.slice(0, 7) === month; });
      var sum = function (arr, k) { return arr.reduce(function (s, r) { return s + r[k]; }, 0); };
      $('#setKpi').innerHTML =
        '<div class="card kpi"><p class="k"><i data-lucide="banknote"></i>지급 총액(세전)</p><p class="v">' + I.man(sum(A, 'gross')) + '<small>원</small></p><p class="s">' + A.length + '건</p></div>' +
        '<div class="card kpi"><p class="k"><i data-lucide="receipt"></i>원천징수 합계</p><p class="v">' + I.man(sum(A, 'tax')) + '<small>원</small></p><p class="s">소득세 + 지방소득세(소득세의 10%) · 각각 10원 미만 버림 · 2027년 1월 지급분부터 2.2%</p></div>' +
        '<div class="card kpi"><p class="k"><i data-lucide="check-circle-2"></i>지급 완료</p><p class="v">' + I.man(sum(A.filter(function (r) { return r.state === 'paid'; }), 'net')) + '<small>원</small></p><p class="s">실지급액</p></div>' +
        '<div class="card kpi hl"><p class="k"><i data-lucide="hourglass"></i>지급 대기</p><p class="v">' + I.man(sum(A.filter(function (r) { return r.state === 'due'; }), 'net')) + '<small>원</small></p><p class="s">미지급' + (A.some(function (r) { return r.state === 'needinfo'; }) ? ' · 정보 미등록 ' + A.filter(function (r) { return r.state === 'needinfo'; }).length + '건 보류' : '') + (A.some(function (r) { return r.state === 'needpay'; }) ? ' · 금액 입력 전 ' + A.filter(function (r) { return r.state === 'needpay'; }).length + '건' : '') + '</p></div>';
      if (group) {
        var g = {};
        R.forEach(function (r) { var k = r.artist.id; g[k] = g[k] || { a: r.artist, n: 0, gross: 0, tax: 0, net: 0, due: 0 }; g[k].n++; g[k].gross += r.gross; g[k].tax += r.tax; g[k].net += r.net; if (r.state === 'due') g[k].due += r.net; });
        var G = Object.keys(g).map(function (k) { return g[k]; }).sort(function (a, b) { return b.gross - a.gross; });
        $('#setHead').innerHTML = '<tr><th>작가</th><th>소득 유형</th><th>지급 계좌</th><th class="r">건수</th><th class="r">지급 총액</th><th class="r">원천징수</th><th class="r">실지급액</th><th class="r">지급 대기</th></tr>';
        $('#setBody').innerHTML = G.map(function (x) { return '<tr><td><div class="who">' + I.avatar(x.a) + '<b>' + E(x.a.name) + '</b></div></td><td>' + (x.a.tax === 'freelancer' ? '프리랜서 (원천징수)' : '사업자(세금계산서)') + '</td><td class="num">' + E(x.a.bank + ' ' + x.a.account) + '</td><td class="r">' + x.n + '</td><td class="r">' + I.won(x.gross) + '</td><td class="r">' + I.won(x.tax) + '</td><td class="r"><b>' + I.won(x.net) + '</b></td><td class="r">' + (x.due ? '<span class="warn-t">' + I.won(x.due) + '</span>' : '-') + '</td></tr>'; }).join('');
        $('#setFoot').innerHTML = '<tr><td colspan="4">합계</td><td class="r">' + I.won(sum(G, 'gross')) + '</td><td class="r">' + I.won(sum(G, 'tax')) + '</td><td class="r">' + I.won(sum(G, 'net')) + '</td><td class="r">' + I.won(sum(G, 'due')) + '</td></tr>';
      } else {
        $('#setHead').innerHTML = '<tr><th class="c" style="width:40px"><input type="checkbox" id="chkAll" aria-label="지급 대기 전체 선택"></th><th>행사</th><th>작가</th><th class="r">근무</th><th class="c">정산 상태</th><th class="r" style="min-width:150px">지급액 (세전·교통비 포함)</th><th class="r">원천징수</th><th class="r">실지급액</th><th>상태</th></tr>';
        $('#setBody').innerHTML = R.length ? R.map(function (r) {
          return '<tr><td class="c">' + (r.state === 'due' ? '<input type="checkbox" class="sp" value="' + r.key + '" aria-label="지급 선택">' : r.state === 'needinfo' ? '<button class="x" data-ask="' + r.artist.id + '" title="정산 정보 등록 요청" aria-label="정산 정보 등록 요청"><i data-lucide="send"></i></button>' : '') + '</td>' +
            '<td><b>' + E(r.job.title) + '</b><br><small class="muted num">' + I.period(r.job) + ' · ' + I.skill(r.job.skill).n + '</small></td>' +
            '<td><div class="who">' + I.avatar(r.artist) + '<div><b>' + E(r.artist.name) + '</b><small>' + (r.artist.tax === 'freelancer' ? '프리랜서' : '사업자') + '</small></div></div></td>' +
            '<td class="r">' + r.days + '일 × ' + r.hours + 'h</td>' +
            '<td class="c">' + (r.state === 'paid' ? '<span class="badge st-ok">완료</span>' : '<span class="badge st-review">미정산</span>') + '</td>' +
            '<td class="r">' + (r.state === 'paid' ? I.won(r.gross) : '<input class="inp pay-in" type="number" min="0" step="1000" data-pay="' + r.key + '" value="' + (r.set ? r.pay : '') + '" placeholder="금액 입력" aria-label="' + E(r.artist.name) + ' 지급액" style="width:130px;text-align:right;height:36px">') + '</td><td class="r">' + (r.tax ? '-' + I.won(r.tax) + '<br><small class="muted num" title="' + r.taxRate + '% · 지급일 기준">소득세 ' + r.incTax.toLocaleString() + ' · 지방 ' + r.locTax.toLocaleString() + '</small>' : r.artist.tax === 'freelancer' ? (r.set && r.gross ? '<small class="muted">0원 (소액부징수)</small>' : '-') : '<small class="muted">계산서</small>') + '</td><td class="r"><b>' + (r.set ? I.won(r.net) : '-') + '</b></td>' +
            '<td>' + I.badge(I.PAY_STATE, r.state) + (r.paidAt ? '<br><small class="muted num">' + r.paidAt + '</small>' : '') + '</td></tr>';
        }).join('') : '<tr><td colspan="9"><div class="empty-s">정산 내역이 없어요.</div></td></tr>';
        $('#setFoot').innerHTML = R.length ? '<tr><td colspan="5">합계 (' + R.length + '건)</td><td class="r">' + I.won(sum(R, 'gross')) + '</td><td class="r">-' + I.won(sum(R, 'tax')) + '</td><td class="r">' + I.won(sum(R, 'net')) + '</td><td></td></tr>' : '';
        var ca = $('#chkAll');
        if (ca) ca.onchange = function () { $$('.sp').forEach(function (c) { c.checked = ca.checked; }); selN(); };
        $$('.sp').forEach(function (c) { c.onchange = selN; });
      }
      selN(); I.icons();
    }
    function selN() {
      var sel = $$('.sp:checked').map(function (c) { return c.value; });
      var amt = all().filter(function (r) { return sel.indexOf(r.key) > -1; }).reduce(function (s, r) { return s + r.net; }, 0);
      $('#paySel').disabled = !sel.length;
      $('#paySel').innerHTML = '<i data-lucide="check"></i>' + (sel.length ? sel.length + '건 지급 완료 처리 · ' + I.won(amt) : '선택한 정산 지급 완료');
      I.icons();
    }
    $('#setBody').addEventListener('change', function (e) {
      var inp = e.target.closest('[data-pay]'); if (!inp) return;
      var k = inp.dataset.pay.split(':'), j = I.job(k[0]); if (!j) return;
      j.pays = j.pays || {};
      if (inp.value === '') delete j.pays[k[1]]; else j.pays[k[1]] = Math.max(0, Math.round(+inp.value || 0));
      I.save(); sideCounts(); render(); I.toast(inp.value === '' ? '지급액을 지웠어요.' : '지급액을 저장했어요. 작가 포털에 이 금액이 보여요.');
    });
    $('#setBody').addEventListener('click', function (e) {
      var b = e.target.closest('[data-ask]'); if (!b) return;
      var a = I.artist(b.dataset.ask);
      I.send('정산 정보 요청', '', [a.id], db().settings.channels, '정산 정보 등록 안내'); I.save();
      I.toast(a.name + ' 작가에게 정산 정보 등록 요청을 보냈어요.');
    });
    $('#fMonth').onchange = function (e) { month = e.target.value; render(); };
    $('#fState').onchange = function (e) { state = e.target.value; render(); };
    $('#grp').addEventListener('click', function (e) { var b = e.target.closest('[data-g]'); if (!b) return; group = b.dataset.g === '1'; $$('[data-g]').forEach(function (x) { x.classList.toggle('on', x === b); }); render(); });
    $('#paySel').onclick = function () {
      var sel = $$('.sp:checked').map(function (c) { return c.value; });
      if (!sel.length) return;
      var R = all().filter(function (r) { return sel.indexOf(r.key) > -1; });
      I.modal('<div class="mh"><h3>지급 완료 처리</h3><button class="x" data-close aria-label="닫기"><i data-lucide="x"></i></button></div>' +
        '<p>' + R.length + '건 · 실지급액 <b>' + I.won(R.reduce(function (s, r) { return s + r.net; }, 0)) + '</b>을 지급 완료로 바꿉니다.</p>' +
        '<div class="list" style="margin-top:10px">' + R.map(function (r) { return '<div class="li"><span class="t"><b>' + E(r.artist.name) + ' · ' + E(r.job.title) + '</b><small>' + E(r.artist.bank + ' ' + r.artist.account) + '</small></span><b class="num">' + I.won(r.net) + '</b></div>'; }).join('') + '</div>' +
        '<label class="ck" style="margin-top:14px"><input type="checkbox" id="pn" checked>작가에게 정산 완료 알림 보내기 (알림톡)</label>' +
        '<p class="note">실제 이체는 은행 대량이체(CMS) 또는 펌뱅킹 연동으로 처리하고, 원천징수 내역은 다음 달 10일까지 신고합니다.</p>' +
        '<div class="mf"><button class="btn btn-o" data-close>취소</button><button class="btn btn-y" id="doPay"><i data-lucide="check"></i>지급 완료</button></div>',
        function (m, close) {
          I.icons();
          $('#doPay', m).onclick = function () {
            R.forEach(function (r) { db().paid[r.key] = I.today; });
            if ($('#pn', m).checked) {
              var by = {}; R.forEach(function (r) { by[r.artist.id] = 1; });
              I.send('정산 완료', '', Object.keys(by), db().settings.channels, R.length + '건 정산 입금');
            }
            I.save(); close(); sideCounts(); render(); I.toast(R.length + '건을 지급 완료로 처리했어요.');
          };
        });
    };
    $('#exportBtn').onclick = function () { I.toast('엑셀 내보내기는 개발 단계에서 연결됩니다.'); };
    render();
  }

  /* =========================================================
     통계
     ========================================================= */
  function stats() {
    var d = db(), S = I.settlements();
    var done = d.jobs.filter(function (j) { return (j.status === 'confirmed' || j.status === 'done') && !j.hidden; });
    var fee = done.reduce(function (s, j) { return s + j.fee; }, 0), pay = S.reduce(function (s, r) { return s + r.gross; }, 0);
    var appsAll = d.jobs.reduce(function (s, j) { return s + (j.hidden ? 0 : j.apps.length); }, 0);
    var sel = d.jobs.reduce(function (s, j) { return s + j.apps.filter(function (p) { return p.s === 'selected'; }).length; }, 0);
    $('#stKpi').innerHTML =
      '<div class="card kpi"><p class="k"><i data-lucide="calendar-check"></i>확정·완료 행사</p><p class="v">' + done.length + '<small>건</small></p></div>' +
      '<div class="card kpi"><p class="k"><i data-lucide="trending-up"></i>업체 견적 매출</p><p class="v">' + I.man(fee) + '<small>원</small></p></div>' +
      '<div class="card kpi"><p class="k"><i data-lucide="piggy-bank"></i>마진</p><p class="v">' + I.man(fee - pay) + '<small>원</small></p><p class="s">마진율 ' + (fee ? Math.round((fee - pay) / fee * 100) : 0) + '%</p></div>' +
      '<div class="card kpi"><p class="k"><i data-lucide="percent"></i>신청 대비 선정률</p><p class="v">' + (appsAll ? Math.round(sel / appsAll * 100) : 0) + '<small>%</small></p><p class="s">신청 ' + appsAll + ' · 선정 ' + sel + '</p></div>';

    var hb = function (data, fmt) {
      var max = Math.max.apply(null, data.map(function (x) { return x[1]; }).concat([1]));
      return data.map(function (x) { return '<div class="hbar"><span>' + E(x[0]) + '</span><span class="tr"><i style="width:' + (x[1] / max * 100) + '%"></i></span><span class="r">' + (fmt ? fmt(x[1]) : x[1]) + '</span></div>'; }).join('');
    };
    var bySkill = d.skills.map(function (s) { return [s.n, done.filter(function (j) { return I.jobSkills(j).indexOf(s.k) > -1; }).length]; }).filter(function (x) { return x[1]; }).sort(function (a, b) { return b[1] - a[1]; });
    $('#bySkill').innerHTML = hb(bySkill, function (v) { return v + '건'; });
    var byRegion = d.regions.map(function (r) { return [r, done.filter(function (j) { return j.region === r; }).length]; }).filter(function (x) { return x[1]; }).sort(function (a, b) { return b[1] - a[1]; });
    $('#byRegion').innerHTML = hb(byRegion, function (v) { return v + '건'; });
    var supply = d.skills.map(function (s) { return [s.n, d.artists.filter(function (a) { return a.status === 'active' && a.skills.some(function (x) { return x.k === s.k; }); }).length]; });
    $('#supply').innerHTML = hb(supply, function (v) { return v + '명'; });

    var rank = d.artists.map(function (a) {
      var r = S.filter(function (x) { return x.artist.id === a.id; });
      var ap = d.jobs.filter(function (j) { return !j.hidden && j.apps.some(function (p) { return p.a === a.id; }); }).length;
      return { a: a, n: I.count(a.id), ap: ap, gross: r.reduce(function (s, x) { return s + x.gross; }, 0), st: I.streak(a.id) };
    }).filter(function (x) { return x.ap; }).sort(function (x, y) { return y.n - x.n || y.gross - x.gross; });
    $('#rankBody').innerHTML = rank.map(function (x, i) {
      return '<tr><td class="c"><span class="rank">' + (i + 1) + '</span></td><td><div class="who">' + I.avatar(x.a) + '<b>' + E(x.a.name) + '</b></div></td><td><div class="chips">' + I.skillChips(x.a) + '</div></td><td class="r">' + x.ap + '회</td><td class="r"><b>' + x.n + '회</b></td><td class="r">' + (x.ap ? Math.round(x.n / x.ap * 100) : 0) + '%</td><td class="r">' + (x.st ? x.st + '회' : '-') + '</td><td class="r">' + I.won(x.gross) + '</td></tr>';
    }).join('');

    var ms = {}; done.forEach(function (j) { var m = j.start.slice(0, 7); ms[m] = ms[m] || { n: 0, fee: 0, pay: 0 }; ms[m].n++; ms[m].fee += j.fee; });
    S.forEach(function (r) { var m = r.job.start.slice(0, 7); if (ms[m]) ms[m].pay += r.gross; });
    $('#monthBody').innerHTML = Object.keys(ms).sort().reverse().map(function (m) { var x = ms[m]; return '<tr><td>' + m.replace('-', '년 ') + '월</td><td class="r">' + x.n + '건</td><td class="r">' + I.won(x.fee) + '</td><td class="r">' + I.won(x.pay) + '</td><td class="r"><b>' + I.won(x.fee - x.pay) + '</b></td><td class="r">' + (x.fee ? Math.round((x.fee - x.pay) / x.fee * 100) : 0) + '%</td></tr>'; }).join('');
  }

  /* =========================================================
     운영 설정
     ========================================================= */
  function settings() {
    var s = db().settings;
    $('#s_rc').value = s.restCount; $('#s_rw').value = s.restWindow; $('#s_tax').value = s.taxRate; $('#s_tax27').value = s.taxRate2027 != null ? s.taxRate2027 : 2.2; $('#s_tr').value = s.transportOutside;
    $('input[name=s_mode][value=' + s.defaultMode + ']').checked = true;
    $('#s_k').checked = s.channels.kakao; $('#s_e').checked = s.channels.email; $('#s_auto').checked = s.autoNotice; if ($('#s_live')) $('#s_live').checked = s.sendLive === true;
    $('#s_sh').value = s.share || 70;
    if ($('#s_phone')) $('#s_phone').value = s.phone || I.PHONE;
    if ($('#s_mails')) $('#s_mails').value = (s.notifyEmails || []).join(', ');
    $('#rateBody').innerHTML = db().skills.map(function (k, i) {
      var cnt = db().artists.filter(function (a) { return a.status === 'active' && a.skills.some(function (x) { return x.k === k.k; }); }).length;
      var inp = function (f) { return '<input class="inp num" style="width:110px;text-align:right" type="number" step="5000" min="0" data-p="' + i + ':' + f + '" value="' + k[f] + '" aria-label="' + k.n + ' ' + (f === 'p4' ? '4시간' : '6시간') + ' 단가">'; };
      var row = '<tr><td><b>' + k.n + (k.pc4 ? ' <small class="muted">포인트(흑백)</small>' : '') + '</b></td><td class="r">' + inp('p4') + '</td><td class="r">' + inp('p6') + '</td><td class="r muted">' + I.won(Math.round(k.p4 * (s.share || 70) / 100)) + '</td><td class="r">' + cnt + '명</td></tr>';
      if (k.pc4) row += '<tr><td><b>' + k.n + ' <small class="muted">컬러 · A5·A4 동일</small></b></td><td class="r">' + inp('pc4') + '</td><td class="r">' + inp('pc6') + '</td><td class="r muted">' + I.won(Math.round(k.pc4 * (s.share || 70) / 100)) + '</td><td class="r">-</td></tr>';
      return row;
    }).join('');
    var prev = function () {
      $('#restPrev').textContent = '최근 ' + ($('#s_rw').value || 30) + '일 안에 연속 ' + ($('#s_rc').value || 3) + '회 이상 확정된 작가는 다음 공고 1회에서 자동으로 빠집니다.';
    };
    $$('#s_rc,#s_rw').forEach(function (el) { el.addEventListener('input', prev); }); prev();
    $('#setForm').onsubmit = function (e) {
      e.preventDefault();
      s.restCount = Math.max(1, +$('#s_rc').value || 3); s.restWindow = Math.max(1, +$('#s_rw').value || 30);
      s.taxRate = +$('#s_tax').value || 0; s.taxRate2027 = +$('#s_tax27').value || 0; s.transportOutside = +$('#s_tr').value || 0;
      s.defaultMode = $('input[name=s_mode]:checked').value; s.channels = { kakao: $('#s_k').checked, email: $('#s_e').checked }; s.autoNotice = $('#s_auto').checked; if ($('#s_live')) s.sendLive = $('#s_live').checked;
      s.share = Math.min(100, Math.max(0, +$('#s_sh').value || 70));
      if ($('#s_phone')) { var ph = $('#s_phone').value.trim(); if (ph && !/^[0-9+][0-9\- ]{6,18}[0-9]$/.test(ph)) { I.toast('전화번호는 숫자와 - 만 넣어 주세요. 예: 010-1234-5678'); $('#s_phone').focus(); return; } s.phone = ph || I.PHONE; }
      if ($('#s_mails')) { var ms = $('#s_mails').value.split(/[,;\s]+/).map(function (x) { return x.trim().toLowerCase(); }).filter(Boolean), badM = ms.filter(function (x) { return !/^[^\s@,;<>"']+@[^\s@,;<>"']+\.[a-z]{2,}$/i.test(x); }); if (badM.length || ms.length > 5) { I.toast(badM.length ? '메일 주소를 확인해 주세요: ' + badM[0] : '메일은 5개까지 넣을 수 있어요.'); $('#s_mails').focus(); return; } s.notifyEmails = ms.filter(function (x, i) { return ms.indexOf(x) === i; }); }
      $$('[data-p]').forEach(function (inp) { var q = inp.dataset.p.split(':'); db().skills[+q[0]][q[1]] = +inp.value || 0; });
      I.save(); sideCounts(); settings(); I.toast('운영 설정을 저장했어요.');
    };
  }

  /* ---------- 알림 드롭다운 ---------- */
  function notiMenu() {
    var nt = $('#nt'); if (!nt) return;
    var btn = $('#ntBtn'), menu = $('#ntMenu'), tab = 'todo', KEY = 'iuxart-nt-read', read = {};
    try { read = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {}
    function todo() {
      var d = db(), L = [];
      d.quotes.forEach(function (q) { L.push({ k: 'q' + q.id, ic: 'inbox', c: 'y', t: '새 견적 문의', s: q.client + ' · ' + I.skill(q.skill).n + ' ' + q.need + '명', at: q.at, href: 'jobs.html#new-' + q.id }); });
      d.jobs.filter(function (j) { return j.status === 'review'; }).forEach(function (j) { L.push({ k: 'r' + j.id, ic: 'user-check', c: 'y', t: '작가 선정 필요', s: j.title + ' · 신청 ' + j.apps.length + '명', at: j.deadline, href: 'jobs.html#' + j.id }); });
      d.artists.filter(function (a) { return a.status === 'pending'; }).forEach(function (a) { L.push({ k: 'a' + a.id, ic: 'user-plus', c: 'b', t: '작가 등록 승인 대기', s: a.name + ' · ' + a.skills.map(function (x) { return I.skill(x.k).n; }).join(', '), at: a.joined + ' 00:00', href: 'artists.html#' + a.id }); });
      (d.posts || []).filter(function (p) { return p.state === 'pending'; }).forEach(function (p) { var a = I.artist(p.a); L.push({ k: 'p' + p.id, ic: 'image', c: 'g', t: '현장 후기 검수', s: (a ? a.name + ' · ' : '') + p.title, at: p.at, href: 'photos.html' }); });
      I.needInfo().forEach(function (a) { var js = I.selectedJobs(a.id).map(function (j) { return j.posted; }).sort(); L.push({ k: 'i' + a.id, ic: 'id-card', c: 'r', t: '정산 정보 미등록', s: a.name + ' · 지급 보류 중', at: js[js.length - 1] || I.stamp(), href: 'settlement.html' }); });
      reportsReady().forEach(function (x) { L.push({ k: 'rp' + x.job.id, ic: 'file-text', c: 'g', t: '결과 리포트 발송', s: x.job.client + ' · ' + x.job.title, at: x.posts.map(function (p) { return p.at; }).sort().pop(), href: 'reports.html#' + x.job.id }); });
      I.needReview().forEach(function (x) { L.push({ k: 'v' + x.j.id + x.a.id, ic: 'star', c: 'b', t: '작가 평가', s: x.a.name + ' · ' + x.j.title, at: x.j.end + ' 22:00', href: 'jobs.html#' + x.j.id }); });
      return L.sort(function (a, b) { return a.at < b.at ? 1 : -1; });
    }
    function act() {
      var d = db(), L = [];
      d.jobs.forEach(function (j) { j.apps.forEach(function (p) { var a = I.artist(p.a); if (a && !j.hidden) L.push({ ic: 'hand', c: 'b', t: a.name + ' 작가가 공고에 신청', s: j.title, at: p.at, href: 'jobs.html#' + j.id }); }); });
      (d.posts || []).forEach(function (p) { var a = I.artist(p.a); L.push({ ic: 'camera', c: 'g', t: (a ? a.name : '작가') + ' 작가가 현장 후기 등록', s: p.title, at: p.at, href: 'photos.html' }); });
      d.logs.slice(0, 20).forEach(function (l) { L.push({ ic: l.ch === 'kakao' ? 'message-circle' : 'mail', c: 'n', t: l.type + ' ' + l.to.length + '건 전송', s: (l.ch === 'kakao' ? '알림톡' : '메일') + (l.note ? ' · ' + l.note : ''), at: l.at, href: 'notify.html' }); });
      return L.filter(function (x) { return x.at <= I.stamp(); }).sort(function (a, b) { return a.at < b.at ? 1 : -1; }).slice(0, 15);
    }
    function ago(at) {
      var m = Math.round((new Date() - new Date(at.replace(' ', 'T'))) / 6e4);
      if (isNaN(m)) return at.slice(5, 10);
      if (m < 0) return '마감 ' + at.slice(5, 10).replace('-', '/');
      if (m < 60) return Math.max(1, m) + '분 전'; if (m < 1440) return Math.round(m / 60) + '시간 전';
      if (m < 10080) return Math.round(m / 1440) + '일 전'; return at.slice(5, 10).replace('-', '/');
    }
    function badge() {
      var n = todo().filter(function (x) { return !read[x.k]; }).length, el = $('#hdrDot');
      el.hidden = !n; el.textContent = n > 9 ? '9+' : n;
      btn.setAttribute('aria-label', '알림' + (n ? ' ' + n + '건 안 읽음' : ''));
      $('#ntTodoN').textContent = todo().length;
    }
    function draw() {
      var L = tab === 'todo' ? todo() : act();
      $$('.nt-tabs [data-nt]', menu).forEach(function (b) { b.classList.toggle('on', b.dataset.nt === tab); b.setAttribute('aria-selected', b.dataset.nt === tab); });
      $('#ntRead').hidden = tab !== 'todo';
      $('#ntList').innerHTML = L.length ? L.map(function (x) {
        var un = tab === 'todo' && !read[x.k];
        return '<a class="nt-i' + (un ? ' un' : '') + '" href="' + x.href + '"' + (x.k ? ' data-k="' + x.k + '"' : '') + '><span class="nt-ic c-' + x.c + '"><i data-lucide="' + x.ic + '"></i></span><span class="nt-t"><b>' + E(x.t) + '</b><small>' + E(x.s) + '</small></span><time>' + ago(x.at) + '</time></a>';
      }).join('') : '<p class="nt-empty"><i data-lucide="check-circle-2"></i>' + (tab === 'todo' ? '처리할 일이 없어요.' : '최근 활동이 없어요.') + '</p>';
      I.icons();
    }
    function save() { try { localStorage.setItem(KEY, JSON.stringify(read)); } catch (e) {} }
    function open(v) { menu.hidden = !v; nt.classList.toggle('open', v); btn.setAttribute('aria-expanded', v); if (v) draw(); }
    btn.addEventListener('click', function (e) { e.stopPropagation(); open(menu.hidden); var um = $('#umMenu'); if (um && !um.hidden) $('#umBtn').click(); });
    document.addEventListener('click', function (e) { if (!nt.contains(e.target)) open(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !menu.hidden) { open(false); btn.focus(); } });
    menu.addEventListener('click', function (e) {
      var t = e.target.closest('[data-nt]'); if (t) { tab = t.dataset.nt; draw(); return; }
      var i = e.target.closest('.nt-i[data-k]'); if (i) { read[i.dataset.k] = 1; save(); }
    });
    $('#ntRead').onclick = function () { todo().forEach(function (x) { read[x.k] = 1; }); save(); badge(); draw(); I.toast('알림을 모두 읽음으로 표시했어요.'); };
    badge();
    window.addEventListener('focus', badge);
  }

  /* ---------- 상단 헤더 · 사용자 메뉴 ---------- */
  (function header() {
    var w = ['일', '월', '화', '수', '목', '금', '토'], d = new Date();
    var hd = $('#hdrDate'); if (hd) hd.textContent = I.today.replace(/-/g, '.') + ' (' + w[d.getDay()] + ')';
    var ul = $('#umLast'); if (ul) ul.textContent = I.today.slice(5).replace('-', '/') + ' 09:12';
    notiMenu();
    var um = $('#um'), btn = $('#umBtn'), menu = $('#umMenu');
    if (!um) return;
    var items = function () { return $$('[role=menuitem]', menu); };
    function open(v, focus) {
      menu.hidden = !v; um.classList.toggle('open', v); btn.setAttribute('aria-expanded', v);
      if (v && focus) items()[0].focus();
    }
    btn.addEventListener('click', function () { open(menu.hidden, false); });
    btn.addEventListener('keydown', function (e) { if (e.key === 'ArrowDown') { e.preventDefault(); open(true, true); } });
    document.addEventListener('click', function (e) { if (!um.contains(e.target)) open(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !menu.hidden) { open(false); btn.focus(); } });
    menu.addEventListener('keydown', function (e) {
      var list = items(), i = list.indexOf(document.activeElement);
      if (e.key === 'ArrowDown') { e.preventDefault(); list[(i + 1) % list.length].focus(); }
      if (e.key === 'ArrowUp') { e.preventDefault(); list[(i - 1 + list.length) % list.length].focus(); }
    });
    menu.addEventListener('click', function (e) {
      var a = e.target.closest('[data-um]'); if (!a) return;
      e.preventDefault(); open(false);
      var k = a.dataset.um;
      if (k === 'profile') I.modal('<div class="mh"><h3>내 정보</h3><button class="x" data-close aria-label="닫기"><i data-lucide="x"></i></button></div><form class="form" id="mf"><div class="f2"><div class="fld"><label for="mf_n">이름</label><input class="inp" id="mf_n" value="홍길동"></div><div class="fld"><label for="mf_r">권한</label><input class="inp" id="mf_r" value="최고 관리자" disabled></div></div><div class="f2"><div class="fld"><label for="mf_e">이메일</label><input class="inp" id="mf_e" type="email" value="art@iux.kr"></div><div class="fld"><label for="mf_p">휴대폰</label><input class="inp" id="mf_p" value="010-6601-6143"></div></div><div class="mf"><button type="button" class="btn btn-o" data-close>취소</button><button class="btn btn-y">저장</button></div></form>', function (m, close) { I.icons(); $('#mf', m).onsubmit = function (ev) { ev.preventDefault(); close(); I.toast('내 정보를 저장했어요.'); }; });
      if (k === 'password') I.modal('<div class="mh"><h3>비밀번호 변경</h3><button class="x" data-close aria-label="닫기"><i data-lucide="x"></i></button></div><form class="form" id="pw"><div class="fld"><label for="pw0">현재 비밀번호</label><input class="inp" id="pw0" type="password" required autocomplete="current-password"></div><div class="fld"><label for="pw1">새 비밀번호</label><input class="inp" id="pw1" type="password" required minlength="10" autocomplete="new-password"><p class="help">영문·숫자·특수문자를 섞어 10자 이상</p></div><div class="fld"><label for="pw2">새 비밀번호 확인</label><input class="inp" id="pw2" type="password" required autocomplete="new-password"></div><div class="mf"><button type="button" class="btn btn-o" data-close>취소</button><button class="btn btn-y">변경</button></div></form>', function (m, close) { I.icons(); $('#pw', m).onsubmit = function (ev) { ev.preventDefault(); if (!ev.target.checkValidity()) { ev.target.reportValidity(); return; } if ($('#pw1', m).value !== $('#pw2', m).value) { I.toast('새 비밀번호가 서로 달라요.'); return; } close(); I.toast('비밀번호를 바꿨어요. (시안)'); }; });
      if (k === 'alarm') I.modal('<div class="mh"><h3>알림 받기 설정</h3><button class="x" data-close aria-label="닫기"><i data-lucide="x"></i></button></div><div class="form"><label class="ck"><input type="checkbox" checked>새 견적 문의가 들어오면</label><label class="ck"><input type="checkbox" checked>공고 모집이 마감되면 (선정 필요)</label><label class="ck"><input type="checkbox" checked>새 작가 등록 신청</label><label class="ck"><input type="checkbox">작가가 공고에 신청할 때마다</label><label class="ck"><input type="checkbox" checked>정산 정보가 등록되면</label><p class="note">알림은 운영자 카카오 알림톡과 메일로 받습니다.</p></div><div class="mf"><button class="btn btn-y" data-close>저장</button></div>', function () { I.icons(); });
      if (k === 'logout') I.modal('<div class="mh"><h3>로그아웃</h3><button class="x" data-close aria-label="닫기"><i data-lucide="x"></i></button></div><p class="muted">관리자 화면에서 로그아웃할까요?</p><div class="mf"><button class="btn btn-o" data-close>취소</button><button class="btn btn-k" id="lo">로그아웃</button></div>', function (m, close) { I.icons(); $('#lo', m).onclick = function () { close(); I.toast('로그아웃은 개발 단계에서 로그인과 함께 연결됩니다.'); }; });
    });
  })();

  /* ---------- 현장 후기 (작가 등록 → 검수 → 홈페이지 행사 후기) ---------- */
  function photos() {
    var jf = location.hash.slice(1), f = jf ? 'all' : 'pending';
    var TABS = [['all', '전체'], ['pending', '검수 대기'], ['published', '후기 게시'], ['hidden', '게시 안 함'], ['private', '내부 보관']];
    function list() { return (db().posts || []).slice().sort(function (a, b) { return a.at < b.at ? 1 : -1; }); }
    function find(id) { return db().posts.filter(function (p) { return p.id === id; })[0]; }
    function acts(p, j) {
      if (!j || !j.photoOk) return '<p class="lock"><i data-lucide="lock"></i>고객 미동의 · 게시 불가</p>';
      return '<div class="act">' + (p.state !== 'published' ? '<button class="btn btn-y btn-s" data-pub="' + p.id + '"><i data-lucide="globe"></i>후기 게시</button>' : '') + (p.state !== 'hidden' ? '<button class="btn btn-o btn-s" data-hide="' + p.id + '">' + (p.state === 'published' ? '게시 내리기' : '게시 안 함') + '</button>' : '') + '</div>';
    }
    function render() {
      var P = list(), cnt = function (s) { return P.filter(function (p) { return p.state === s; }).length; };
      var shots = P.reduce(function (s, p) { return s + p.photos.length; }, 0);
      $('#phKpi').innerHTML = [['file-image', '전체 후기', P.length, '사진 ' + shots + '장'], ['hourglass', '검수 대기', cnt('pending'), '게시 여부를 정해 주세요'], ['globe', '후기 게시', cnt('published'), '홈페이지 행사 후기'], ['lock', '내부 보관', cnt('private'), '고객 홍보 미동의']].map(function (k, i) {
        return '<div class="card kpi' + (i === 1 && k[2] ? ' hl' : '') + '"><p class="k"><i data-lucide="' + k[0] + '"></i>' + k[1] + '</p><p class="v">' + k[2] + '<small>건</small></p><p class="s">' + k[3] + '</p></div>';
      }).join('');
      $('#phTabs').innerHTML = TABS.map(function (t) { var n = t[0] === 'all' ? P.length : cnt(t[0]); return '<button class="tab' + (f === t[0] ? ' on' : '') + '" data-f="' + t[0] + '">' + t[1] + ' <span class="n">' + n + '</span></button>'; }).join('');
      var jobsW = db().jobs.filter(function (j) { return P.some(function (p) { return p.job === j.id; }); });
      $('#phJob').innerHTML = '<option value="">행사 전체</option>' + jobsW.map(function (j) { return '<option value="' + j.id + '"' + (jf === j.id ? ' selected' : '') + '>' + E(j.title) + '</option>'; }).join('');
      var V = P.filter(function (p) { return (f === 'all' || p.state === f) && (!jf || p.job === jf); });
      $('#phGrid').innerHTML = V.length ? V.map(function (p) {
        var j = I.job(p.job), a = I.artist(p.a), ok = j && j.photoOk;
        return '<article class="phc"><button class="im" data-view="' + p.id + '" aria-label="후기 자세히 보기"><img src="' + I.src(p.photos[0]) + '" alt="" loading="lazy"><span class="tag">' + I.badge(I.POST_STATE, p.state) + '</span>' + (p.photos.length > 1 ? '<span class="cnt-b"><i data-lucide="images"></i>' + p.photos.length + '</span>' : '') + '</button>' +
          '<div class="b"><b>' + E(p.title) + '</b><small>' + (a ? E(a.name) : '-') + ' · ' + (j ? E(j.title) : '-') + ' · ' + p.at.slice(5, 10) + '</small><p class="ex">' + E(p.mood) + '</p>' +
          '<p class="cs">' + (ok ? '<span class="ok"><i data-lucide="check"></i>고객 홍보 동의</span>' : '<span class="no"><i data-lucide="x"></i>고객 홍보 미동의</span>') + (p.subj ? '<span class="ok"><i data-lucide="check"></i>손님 동의</span>' : '') + '</p>' + acts(p, j) + '</div></article>';
      }).join('') : '<div class="card empty-s" style="grid-column:1/-1"><i data-lucide="image"></i>해당하는 현장 후기가 없어요.</div>';
      sideCounts(); I.icons();
    }
    function setState(id, st) {
      var p = find(id), was = p.state; p.state = st; I.save(); render();
      I.toast(st === 'published' ? '홈페이지 행사 후기에 게시했어요.' : was === 'published' ? '게시를 내렸어요.' : '게시하지 않기로 했어요.');
    }
    function view(id) {
      var p = find(id), j = I.job(p.job), a = I.artist(p.a);
      I.modal('<div class="mh"><div><h3>' + E(p.title) + '</h3><p class="muted">' + (a.staff ? '운영팀 현장 기록' : E(a.name) + ' 작가') + ' · ' + E(j.title) + ' · ' + I.period(j) + ' · ' + E(j.place) + '</p></div><button class="x" data-close aria-label="닫기"><i data-lucide="x"></i></button></div>' +
        '<div class="pv-shots">' + p.photos.map(function (s) { return '<img src="' + I.src(s) + '" alt="">'; }).join('') + '</div>' +
        '<p style="margin-top:14px;line-height:1.7">' + E(p.mood) + '</p>' +
        '<p class="muted" style="margin-top:8px">' + p.tags.map(function (t) { return '#' + E(t); }).join(' ') + ' · 손님 ' + E(p.guests) + ' · 등록 ' + p.at + '</p>' +
        '<p class="note">홈페이지에는 업체명·정확한 장소·작가 실명 없이 <b>' + I.skillsText(j) + ' · ' + E(j.region) + ' · ' + j.start.slice(0, 7).replace('-', '.') + '</b>로 표시됩니다.</p>' +
        '<div class="mf">' + (j.photoOk ? (p.state !== 'hidden' ? '<button class="btn btn-o" data-st="hidden">' + (p.state === 'published' ? '게시 내리기' : '게시 안 함') + '</button>' : '') + (p.state !== 'published' ? '<button class="btn btn-y" data-st="published"><i data-lucide="globe"></i>후기 게시</button>' : '') : '<p class="lock"><i data-lucide="lock"></i>고객 미동의 · 내부 보관</p>') + '</div>',
        function (m, close) { m.querySelector('.modal-card').classList.add('wide'); I.icons(); $$('[data-st]', m).forEach(function (b) { b.onclick = function () { close(); setState(id, b.dataset.st); }; }); });
    }
    $('#phTabs').addEventListener('click', function (e) { var b = e.target.closest('[data-f]'); if (b) { f = b.dataset.f; render(); } });
    $('#phJob').onchange = function () { jf = this.value; history.replaceState(null, '', jf ? '#' + jf : location.pathname); render(); };
    $('#phGrid').addEventListener('click', function (e) {
      var pb = e.target.closest('[data-pub]'), hd = e.target.closest('[data-hide]'), vw = e.target.closest('[data-view]');
      if (pb) setState(pb.dataset.pub, 'published');
      if (hd) setState(hd.dataset.hide, 'hidden');
      if (vw) view(vw.dataset.view);
    });
    render();
  }

  /* ---------- 결과 리포트 ---------- */
  function reportsReady() { return I.reportJobs().map(function (j) { return I.reportOf(j.id); }).filter(function (x) { return x.state !== 'sent' && !x.missing.length; }); }
  function seasonNext() {
    var m = +I.today.slice(5, 7);
    return m >= 10 ? '연말 송년회 시즌에는 캐리커처와 타로카드를 함께 운영하는 부스가 가장 인기가 많아요. 12월은 일정이 빨리 마감되니 미리 날짜를 잡아 두시면 좋아요.'
      : m <= 1 ? '설 명절·신년회에는 이름에 덕담을 담는 혁필화와 캘리그라피가 잘 어울려요.'
      : m <= 4 ? '5월 가정의 달 행사에는 페이스페인팅과 요술풍선 삐에로가 아이들에게 반응이 좋아요.'
      : m <= 7 ? '여름 축제에는 헤나와 페이스페인팅이 시원한 분위기를 더해 줍니다.'
      : '추석·가을 축제에는 혁필화와 가족 캐리커처를 추천드려요.';
  }
  function reportEditor(jid, after) {
    var x = I.reportOf(jid), j = x.job, d = db();
    d.reports = d.reports || {};
    var r = d.reports[jid] || { state: 'draft', token: I.newToken(), to: j.client + ' 담당자님', intro: j.title + ' 운영 결과를 정리해 보내드립니다. 함께해 주셔서 감사합니다.', next: '', skip: [] };
    r.next = r.next || seasonNext(); r.skip = r.skip || [];
    I.modal('<div class="mh"><div><h3>결과 리포트 ' + (x.state === 'sent' ? '보기' : '만들기') + '</h3><p class="muted">' + E(j.title) + ' · ' + I.period(j) + ' · ' + E(j.client) + '</p></div><button class="x" data-close aria-label="닫기"><i data-lucide="x"></i></button></div>' +
      (x.missing.length ? '<p class="demo"><i data-lucide="hourglass"></i><span>아직 현장 후기를 올리지 않은 작가가 있어요: <b>' + x.missing.map(function (a) { return E(a.name); }).join(', ') + '</b> · 기다리거나 지금 있는 내용으로 보낼 수 있어요.</span><button type="button" class="btn btn-o btn-s" id="rpAsk" style="margin-left:auto">후기 요청 보내기</button></p>' : '') +
      '<div class="rp-sum"><div><span>참여 인원</span><b>' + x.total.toLocaleString() + '명</b></div><div><span>운영 시간</span><b>' + x.hours + '시간</b></div><div><span>투입 작가</span><b>' + x.crew + '명</b></div><div><span>현장 사진</span><b>' + x.photos.length + '장</b></div></div>' +
      '<form class="form" id="rpF"><div class="f2"><div class="fld"><label for="rp_to">받는 사람</label><input class="inp" id="rp_to" value="' + E(r.to) + '"></div><div class="fld"><label for="rp_em">받는 메일</label><input class="inp" id="rp_em" type="email" placeholder="담당자 메일 주소" value="' + E(r.email || j.clientEmail || '') + '"></div></div><div class="f2"><div class="fld"><span class="lb">보내는 방법</span><div class="togs"><label class="tog"><input type="checkbox" id="rp_k" checked><span>알림톡</span></label><label class="tog"><input type="checkbox" id="rp_e" checked><span>메일</span></label></div></div></div>' +
      '<div class="fld"><label for="rp_in">인사말</label><textarea class="inp" id="rp_in" rows="3">' + E(r.intro) + '</textarea></div>' +
      '<div class="fld"><span class="lb">넣을 사진 <small class="muted">눌러서 빼거나 다시 넣어요</small></span><div class="rp-shots">' + x.photos.map(function (s) { return '<label class="rp-shot"><input type="checkbox" value="' + E(s) + '"' + (r.skip.indexOf(s) > -1 ? '' : ' checked') + '><img src="' + I.src(s) + '" alt=""><i data-lucide="check"></i></label>'; }).join('') + '</div></div>' +
      '<div class="fld"><label for="rp_nx">다음 행사 제안</label><textarea class="inp" id="rp_nx" rows="2">' + E(r.next) + '</textarea></div>' +
      (r.rating ? '<p class="demo" style="background:var(--ok-bg);color:var(--ok)"><i data-lucide="star"></i><span>담당자 만족도 <b>' + I.stars(r.rating) + '</b> · “' + E(r.review || '') + '”</span></p>' : '') +
      '<div class="mf"><button type="button" class="btn btn-o" id="rpPv"><i data-lucide="external-link"></i>미리보기 (새 창)</button><button class="btn btn-y" type="submit"><i data-lucide="send"></i>' + (x.state === 'sent' ? '다시 보내기' : '담당자에게 보내기') + '</button></div></form>',
      function (m, close) {
        m.querySelector('.modal-card').classList.add('wide'); I.icons();
        var keep = function () {
          r.to = $('#rp_to', m).value.trim(); r.email = $('#rp_em', m).value.trim(); r.intro = $('#rp_in', m).value.trim(); r.next = $('#rp_nx', m).value.trim();
          r.skip = $$('.rp-shot input', m).filter(function (c) { return !c.checked; }).map(function (c) { return c.value; });
          d.reports[jid] = r; I.save();
        };
        $('#rpPv', m).onclick = function () { keep(); window.open('../report.html?r=' + r.token + '&pv=1', '_blank', 'noopener'); };
        var ask = $('#rpAsk', m);
        if (ask) ask.onclick = function () { var n = I.send('현장 후기 요청', jid, x.missing.map(function (a) { return a.id; }), d.settings.channels, j.title).reduce(function (s, l) { return s + l.to.length; }, 0); I.save(); I.toast('현장 후기 요청 ' + n + '건을 보냈어요.'); };
        $('#rpF', m).onsubmit = function (e) {
          e.preventDefault(); keep();
          var ch = []; if ($('#rp_k', m).checked) ch.push('kakao'); if ($('#rp_e', m).checked) ch.push('email');
          if (!ch.length) { I.toast('보내는 방법을 하나 이상 골라 주세요.'); return; }
          if (ch.indexOf('email') > -1 && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(r.email || '')) { $('#rp_em', m).focus(); I.toast('메일로 보내려면 담당자 메일 주소를 적어 주세요.'); return; }
          r.state = 'sent'; r.sentAt = I.stamp(); r.openedAt = '';
          ch.forEach(function (c) { d.logs.unshift({ at: I.stamp(), ch: c, type: '결과 리포트', jid: jid, to: [r.to || '담당자'], note: j.client + ' · ' + j.title }); });
          I.save(); close(); sideCounts(); if (after) after();
          I.toast(j.client + '에 결과 리포트를 보냈어요.');
        };
      });
  }
  function reports() {
    var f = location.hash.slice(1) && location.hash.slice(1).charAt(0) === 'j' ? 'all' : 'todo';
    var TABS = [['todo', '보낼 리포트'], ['wait', '후기 대기'], ['sent', '발송 완료'], ['all', '전체']];
    function render() {
      var X = I.reportJobs().map(function (j) { return I.reportOf(j.id); }).sort(function (a, b) { return a.job.start < b.job.start ? 1 : -1; });
      var todo = X.filter(function (x) { return x.state !== 'sent' && !x.missing.length; });
      var wait = X.filter(function (x) { return x.state !== 'sent' && x.missing.length; });
      var sent = X.filter(function (x) { return x.state === 'sent'; });
      var rated = sent.filter(function (x) { return x.rep.rating; });
      var avg = rated.length ? Math.round(rated.reduce(function (s, x) { return s + x.rep.rating; }, 0) / rated.length * 10) / 10 : 0;
      $('#rpKpi').innerHTML = [['send', '보낼 리포트', todo.length, '건', '후기가 모두 모인 행사'], ['hourglass', '후기 대기', wait.length, '건', '작가 후기를 기다리는 중'], ['mail-check', '발송 완료', sent.length, '건', '열람 ' + sent.filter(function (x) { return x.rep.openedAt; }).length + '건'], ['star', '담당자 만족도', avg || '-', avg ? '점' : '', '응답 ' + rated.length + '건']].map(function (k, i) {
        return '<div class="card kpi' + (i === 0 && k[2] ? ' hl' : '') + '"><p class="k"><i data-lucide="' + k[0] + '"></i>' + k[1] + '</p><p class="v">' + k[2] + '<small>' + k[3] + '</small></p><p class="s">' + k[4] + '</p></div>';
      }).join('');
      var C = { todo: todo, wait: wait, sent: sent, all: X };
      $('#rpTabs').innerHTML = TABS.map(function (t) { return '<button class="tab' + (f === t[0] ? ' on' : '') + '" data-f="' + t[0] + '">' + t[1] + ' <span class="n">' + C[t[0]].length + '</span></button>'; }).join('');
      var V = C[f];
      $('#rpBody').innerHTML = V.length ? V.map(function (x) {
        var j = x.job, st = x.state === 'sent' ? 'sent' : x.missing.length ? 'wait' : 'draft';
        var act = x.state === 'sent' ? '<button class="btn btn-o btn-s" data-rp="' + j.id + '">보기</button>' : '<button class="btn btn-' + (x.missing.length ? 'o' : 'y') + ' btn-s" data-rp="' + j.id + '"><i data-lucide="file-text"></i>' + (x.missing.length ? '미리 만들기' : '리포트 보내기') + '</button>';
        return '<tr' + (location.hash === '#' + j.id ? ' class="hl-row"' : '') + '><td><b>' + E(j.title) + '</b><br><small class="muted">' + E(j.client) + ' · ' + I.skillsText(j) + '</small></td><td class="num">' + I.period(j) + '</td>' +
          '<td class="c">' + (I.postOf(j.id, 'staff') ? '<span class="badge st-ok">운영팀 기록</span>' : (x.artists.length - x.missing.length) + ' / ' + x.artists.length) + '</td><td class="r">' + (x.total ? x.total.toLocaleString() + '명' : '-') + '</td><td class="r">' + x.photos.length + '장</td>' +
          '<td>' + I.badge(I.REPORT_STATE, st) + (x.state === 'sent' ? '<br><small class="muted">' + x.rep.sentAt.slice(5, 16) + (x.rep.openedAt ? ' · 열람' : ' · 미열람') + '</small>' : '') + '</td>' +
          '<td class="c">' + (x.rep && x.rep.rating ? I.stars(x.rep.rating) : '-') + '</td><td class="r">' + act + '</td></tr>';
      }).join('') : '<tr><td colspan="8"><div class="empty-s">해당하는 리포트가 없어요.</div></td></tr>';
      I.icons();
    }
    $('#rpTabs').addEventListener('click', function (e) { var b = e.target.closest('[data-f]'); if (b) { f = b.dataset.f; render(); } });
    $('#rpBody').addEventListener('click', function (e) { var b = e.target.closest('[data-rp]'); if (b) reportEditor(b.dataset.rp, render); });
    render();
    var h = location.hash.slice(1); if (h && I.job(h)) reportEditor(h, render);
  }

  /* ---------- 스케줄 ----------
     운영자가 확정된 행사를 바로 등록(공고 없이)하고, 행사 당일 현장 기록(사진·참여 인원·분위기·담당자 한마디)을 남깁니다.
     현장 기록은 작성자 'staff'인 현장 후기로 저장되어 결과 리포트에 그대로 들어가요. */
  function schedule() {
    var view = 'cal', ym = /^#\d{4}-\d{2}$/.test(location.hash) ? location.hash.slice(1) : I.today.slice(0, 7), MAXP = 12, F = { sk: '', ar: '', st: '' };
    var MOODS = ['기업행사', '지역축제', '대학축제', '웨딩', '가족', '어린이', '송년회', '파티', '실내', '야외'];
    var REC = { ok: ['기록 완료', 'st-ok'], need: ['기록 필요', 'st-review'], later: ['예정', 'st-done'], none: ['-', ''] };
    var pad = function (n) { return (n < 10 ? '0' : '') + n; };
    var addDays = function (s, n) { var t = I.toDate(s); t.setDate(t.getDate() + n); return t.getFullYear() + '-' + pad(t.getMonth() + 1) + '-' + pad(t.getDate()); };
    var hoursOf = function (tm) { var m = String(tm || '').match(/(\d+):(\d+)\s*[~\-–—〜～]\s*(\d+):(\d+)/); return m ? Math.max(0.5, ((+m[3] * 60 + +m[4]) - (+m[1] * 60 + +m[2])) / 60) : 0; };
    var dow = function (s) { return '일월화수목금토'[I.toDate(s).getDay()]; };
    function pass(j) {
      if (F.st === 'cancel') { if (j.status !== 'cancel') return false; } else if (j.status === 'cancel') return false;
      if (F.st === 'hold' && j.status !== 'hold') return false;
      if (F.sk && j.skill !== F.sk) return false;
      if (F.ar && I.selOf(j).indexOf(F.ar) < 0 && !(j.status === 'open' && (j.apps || []).some(function (p) { return p.a === F.ar; }))) return false;
      if (F.st === 'live' && !live(j)) return false;
      if (F.st === 'open' && j.status !== 'open' && j.status !== 'review') return false;
      if (F.st === 'need' && rec(j) !== 'need') return false;
      if (F.st === 'clash' && !I.clashes(j).length) return false;
      return true;
    }
    function list() { return db().jobs.filter(function (j) { return !j.hidden && pass(j); }).sort(function (a, b) { return a.start < b.start ? -1 : a.start > b.start ? 1 : (a.time < b.time ? -1 : 1); }); }
    var live = function (j) { return j.status === 'confirmed' || j.status === 'done'; };
    var isHold = function (j) { return j.status === 'hold'; };
    var holds = function () { return db().jobs.filter(function (j) { return !j.hidden && isHold(j) && j.end >= I.today; }).sort(function (a, b) { return a.start < b.start ? -1 : 1; }); };
    var names = function (j) { return I.selOf(j).map(function (a) { var x = I.artist(a); return x ? x.name : ''; }).filter(Boolean).concat(nameList(j.artistNames)).concat((j.extra || []).map(function (x) { return x.name; })); };
    /* 확정된 행사를 배정 작가에게 알림 (명단에 있는 작가만 · 카톡/메일 설정 따름) */
    function share(j, ids, type) {
      if (!ids.length) return 0;
      return I.send(type || '행사 배정 안내', j.id, ids, db().settings.channels, j.title + ' · ' + I.period(j) + ' ' + j.time).reduce(function (n, r) { return n + r.to.length; }, 0);
    }
    var lastH = function (j) { return (j.hist || []).slice(-1)[0]; };
    /* 현장 기록 상태: 지난 30일 안에 끝난 행사까지만 '기록 필요'로 셈 (오래된 행사는 알림에서 뺌) */
    function rec(j) { if (!live(j)) return 'none'; if (I.postsOf(j.id).length) return 'ok'; if (j.start > I.today) return 'later'; return j.end >= addDays(I.today, -30) ? 'need' : 'none'; }
    function nameList(t) { return String(t || '').split(/[,，、\n]/).map(function (x) { return x.trim(); }).filter(Boolean); }
    function crew(j) {
      var sel = j.apps.filter(function (p) { return p.s === 'selected'; }).map(function (p) { return I.artist(p.a); }).filter(Boolean).map(function (a) { return a.name; }).concat(nameList(j.artistNames)).concat((j.extra || []).map(function (x) { return x.name; }));
      return sel.length ? sel.map(function (a) { return E(a); }).join(', ') + (sel.length < j.need ? ' <small class="muted">+' + (j.need - sel.length) + '명 미정</small>' : '') : '<span class="muted">작가 ' + j.need + '명 · 미정</span>';
    }

    function kpi() {
      var L = list().filter(live), wk = addDays(I.today, 6);
      var today = L.filter(function (j) { return j.start <= I.today && I.today <= j.end; });
      var soon = L.filter(function (j) { return j.start > I.today && j.start <= wk; });
      var need = L.filter(function (j) { return rec(j) === 'need'; });
      var month = L.filter(function (j) { return j.start.slice(0, 7) <= ym && ym <= j.end.slice(0, 7); });
      var clash = L.filter(function (j) { return j.end >= I.today && I.clashes(j).length; });
      var H = holds(), Q = db().quotes || [];
      var cards = [
        ['calendar-check', '오늘 행사', today.length, today.length ? today.map(function (j) { return E(j.title); }).join(', ') : '오늘은 일정이 없어요', '', today.length],
        ['hourglass', '대기', H.length, H.length ? '가장 가까운 날 ' + I.md(H[0].start) + ' · 눌러서 모아 보기' : Q.length ? '새 견적 문의 ' + Q.length + '건이 있어요' : '대기 중인 일정이 없어요', H.length ? 'hold' : '', H.length],
        ['camera', '현장 기록 필요', need.length, '사진·후기를 올려 주세요', '', need.length],
        clash.length ? ['triangle-alert', '작가 일정 겹침', clash.length, '같은 작가가 겹치는 날 두 행사에 확정', 'clash', 1] : ['calendar-clock', '7일 안 행사', soon.length, '다가오는 확정 일정', '', 0]
      ];
      $('#scKpi').innerHTML = cards.map(function (k) {
        return '<div class="card kpi' + (k[5] ? ' hl' : '') + '"' + (k[4] ? ' data-kf="' + k[4] + '" role="button" tabindex="0" style="cursor:pointer"' : '') + '><p class="k"><i data-lucide="' + k[0] + '"></i>' + k[1] + '</p><p class="v">' + k[2] + '<small>건</small></p><p class="s">' + k[3] + '</p></div>';
      }).join('');
      /* 다가오는 확정 일정: 달을 넘기지 않아도 바로 보이게 (공고·섭외에서 확정한 행사 포함) */
      var up = db().jobs.filter(function (j) { return !j.hidden && j.status === 'confirmed' && j.end >= I.today; }).sort(function (a, b) { return a.start < b.start ? -1 : 1; });
      $('#scUp').innerHTML = up.length ? '<div class="sc-up"><p class="sc-up-t"><i data-lucide="calendar-check"></i><b>다가오는 확정 일정 ' + up.length + '건</b><span class="muted">누르면 그 날짜 달력으로 가서 자세히 보여 줘요</span></p><div class="sc-up-l">' + up.slice(0, 8).map(function (j) {
        return '<button type="button" class="sc-up-i" data-up="' + j.id + '"><b>' + I.md(j.start) + ' (' + dow(j.start) + ')</b><span>' + E(j.time) + '</span><span class="c">' + E(j.client || j.title) + '</span><small>' + I.skillsText(j) + '</small></button>';
      }).join('') + '</div></div>' : '';
      /* 홈페이지 견적 문의 → 연락 후 대기 일정으로 */
      $('#scLead').innerHTML = Q.length ? '<div class="sc-lead"><p class="sc-lead-t"><i data-lucide="inbox"></i><b>홈페이지 견적 문의 ' + Q.length + '건</b><span class="muted">업체에 연락한 뒤 대기 일정으로 잡아 두면 달력에 날짜가 표시돼요.</span></p>' + Q.map(function (q) {
        return '<div class="sc-q"><span><b>' + E(q.client) + '</b> · ' + I.skill(q.skill).n + ' ' + q.need + '명 · ' + I.md(q.start) + (q.end !== q.start ? '~' + I.md(q.end) : '') + ' ' + E(q.time) + ' · ' + E(q.place) + ' <small class="muted">문의 ' + E(q.at) + '</small></span><button type="button" class="btn btn-o btn-s" data-q="' + q.id + '"><i data-lucide="calendar-plus"></i>대기로 잡기</button></div>';
      }).join('') + '</div>' : '';
    }

    function cal() {
      var y = +ym.slice(0, 4), mo = +ym.slice(5, 7), first = new Date(y, mo - 1, 1).getDay(), dim = new Date(y, mo, 0).getDate(), L = list();
      var c = ['일', '월', '화', '수', '목', '금', '토'].map(function (w, i) { return '<div class="sc-w' + (i === 0 ? ' sun' : i === 6 ? ' sat' : '') + '">' + w + '</div>'; });
      for (var i = 0; i < first; i++) c.push('<div class="sc-d out" aria-hidden="true"></div>');
      for (var d = 1; d <= dim; d++) {
        var ds = ym + '-' + pad(d), ev = L.filter(function (j) { return j.start <= ds && ds <= j.end; });
        var off = [];
        c.push('<div class="sc-d' + (ds === I.today ? ' today' : '') + (ds < I.today ? ' past' : '') + (F.ar && off.length ? ' off' : '') + '" data-day="' + ds + '" title="빈 곳을 누르면 이 날짜로 일정 추가"><span class="n">' + d + '</span>' +
          (off.length ? '<span class="sc-off" title="못 하는 날: ' + E(off.map(function (a) { return a.name; }).join(', ')) + '">' + (F.ar ? '불가' : '불가 ' + off.length) + '</span>' : '') + ev.map(function (j) {
          var r = rec(j), cl = I.clashes(j).length;
          var cls = live(j) ? 'is-' + j.status : isHold(j) ? 'is-hold' : j.status === 'cancel' ? 'is-cancel' : 'is-open';
          return '<button type="button" class="sc-ev ' + cls + (r === 'need' ? ' need' : '') + (cl ? ' clash' : '') + '" data-j="' + j.id + '" aria-label="' + E((isHold(j) ? '[대기] ' : j.status === 'cancel' ? '[취소] ' : '') + (j.client || '') + ' ' + j.time + ' ' + j.title) + '">' + (cl ? '<i data-lucide="triangle-alert"></i>' : r === 'ok' ? '<i data-lucide="camera"></i>' : '') + (isHold(j) ? '<em>대기</em>' : j.status === 'cancel' ? '<em>취소</em>' : '') + '<span class="ev-tx"><b>' + ((j.apps || []).some(function (p) { return p.s === 'selected' && p.cancelReq; }) ? '<i class="ev-st cr">취소요청</i>' : '') + (j.status === 'confirmed' ? '<i class="ev-st">확정</i>' : j.status === 'done' ? '<i class="ev-st dn">완료</i>' : '') + E(j.time || '') + '</b><span>' + E(j.client || j.title) + '</span></span></button>';
        }).join('') + '</div>');
      }
      while (c.length % 7) c.push('<div class="sc-d out" aria-hidden="true"></div>');
      return '<div class="sc-cal">' + c.join('') + '</div>' +
        '<div class="sc-legend"><span><i class="sw is-hold"></i>대기 (고객 답변 기다림)</span><span><i class="sw is-confirmed"></i>확정</span><span><i class="sw is-done"></i>행사 완료</span><span><i class="sw is-open"></i>모집 중 공고</span><span><i class="sw need"></i>현장 기록 필요</span><span><i class="sw clash"></i>작가 일정 겹침</span></div>';
    }

    function table() {
      var L = list().filter(function (j) { return j.start.slice(0, 7) <= ym && ym <= j.end.slice(0, 7); });
      return '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>일정</th><th>행사</th><th>프로그램 · 작가</th><th>장소</th><th>상태</th><th>현장 기록</th><th></th></tr></thead><tbody>' +
        (L.length ? L.map(function (j) {
          var r = rec(j);
          return '<tr' + (j.start <= I.today && I.today <= j.end ? ' class="hl-row"' : '') + '><td class="num"><b>' + I.md(j.start) + ' (' + dow(j.start) + ')</b>' + (j.end !== j.start ? ' ~ ' + I.md(j.end) : '') + '<br><small class="muted">' + E(j.time) + '</small></td>' +
            '<td><button type="button" class="lnk" data-j="' + j.id + '"><b>' + E(j.title) + '</b></button><br><small class="muted">' + E(j.client) + '</small>' + (lastH(j) ? '<br><small class="sc-last"><i data-lucide="' + I.HIST[lastH(j).k][1] + '"></i>' + E(lastH(j).at.slice(5)) + ' · ' + E(lastH(j).t.length > 34 ? lastH(j).t.slice(0, 34) + '…' : lastH(j).t) + '</small>' : '') + '</td>' +
            '<td>' + I.skillsText(j) + '<br><small>' + crew(j) + '</small>' + (I.clashes(j).length ? '<br><span class="badge st-review"><i data-lucide="triangle-alert"></i> 작가 일정 겹침</span>' : '') + '</td><td>' + E(j.place) + '</td><td>' + I.badge(I.JOB_STATE, j.status) + '</td><td>' + I.badge(REC, r) + '</td>' +
            '<td class="r">' + (live(j) && j.start <= addDays(I.today, 1) ? '<button class="btn btn-' + (r === 'need' ? 'y' : 'o') + ' btn-s" data-rec="' + j.id + '"><i data-lucide="camera"></i>' + (r === 'ok' ? '기록 보기' : '현장 기록') + '</button>' : '<button class="btn btn-o btn-s" data-j="' + j.id + '">보기</button>') + '</td></tr>';
        }).join('') : '<tr><td colspan="7"><div class="empty-s">이 달에는 일정이 없어요.</div></td></tr>') + '</tbody></table></div>';
    }

    function render() {
      kpi();
      $('#scMonth').textContent = ym.slice(0, 4) + '년 ' + (+ym.slice(5)) + '월';
      $$('#scView [data-v]').forEach(function (b) { b.classList.toggle('on', b.dataset.v === view); });
      $('#scBody').innerHTML = view === 'cal' ? cal() : table();
      sideCounts(); I.icons();
    }

    /* 스케줄 등록·수정 */
    function form(id, q) {
      var d = db(), j = id ? I.job(id) : null;
      if (q && !q.title) q = Object.assign({}, q, { title: q.client.replace(/\s*(총무|인사|마케팅|판촉)?팀$/, '') + ' ' + I.skill(q.skill).n, memo: '', qmemo: q.memo, clientName: q.name, clientTel: q.tel, clientEmail: q.email });
      var S0 = j || q || {};
      var v = function (k, def) { return E(S0[k] == null ? (def || '') : S0[k]); };
      var opt = function (arr, cur, key, lab) { return arr.map(function (o) { var k = key ? o[key] : o, l = lab ? o[lab] : o; return '<option value="' + E(k) + '"' + (k === cur ? ' selected' : '') + '>' + E(l) + '</option>'; }).join(''); };
      var chosen = j ? j.apps.filter(function (p) { return p.s === 'selected'; }).map(function (p) { return p.a; }) : [];
      I.modal('<div class="mh"><h3>' + (j ? '스케줄 수정' : '스케줄 등록') + '</h3><button class="x" data-close aria-label="닫기"><i data-lucide="x"></i></button></div>' +
        (j ? '' : '<p class="demo"><i data-lucide="calendar-plus"></i><span>업체 행사를 공고 없이 바로 등록해요. 작가를 공개 모집하려면 <a href="jobs.html#new-" style="text-decoration:underline">공고·섭외</a>에서 등록해 주세요.</span></p>') +
        '<form class="form" id="scF">' +
        (j ? '' : '<div class="fld"><span class="lb">진행 상태<i>*</i></span><div class="sc-stpick">' +
          '<label><input type="radio" name="sc_st" value="hold" checked><span><b><i data-lucide="hourglass"></i>대기</b><small>연락이 와서 컨펌을 기다리는 중. 날짜만 잡아 두고 작가에게는 아직 안 보여요</small></span></label>' +
          '<label><input type="radio" name="sc_st" value="confirmed"><span><b><i data-lucide="calendar-check"></i>확정</b><small>업체가 컨펌했어요. 배정한 작가에게 바로 알림이 가요</small></span></label></div></div>' +
          '<div class="f3 sc-first"><div class="fld"><label for="sc_hk">연락 경로</label><select class="sel" id="sc_hk">' + ['call', 'msg', 'mail', 'web', 'meet', 'memo'].map(function (k) { return '<option value="' + k + '"' + ((q ? 'web' : 'call') === k ? ' selected' : '') + '>' + I.HIST[k][0] + '</option>'; }).join('') + '</select></div>' +
          '<div class="fld sp2"><label for="sc_ht">받은 내용 <small class="muted">진행 기록 첫 줄로 남아요</small></label><input class="inp" id="sc_ht" maxlength="300" value="' + E(q ? q.qmemo || '' : '') + '" placeholder="예) 담당자 전화. 12/18 로비 운영 문의, 견적서 메일로 보내기로 함"></div></div>') +
        '<div class="f2"><div class="fld"><label for="sc_t">행사명<i>*</i></label><input class="inp" id="sc_t" required value="' + v('title') + '" placeholder="예) 송년회 페이스페인팅 부스"></div>' +
        '<div class="fld"><label for="sc_c">고객사<i>*</i></label><input class="inp" id="sc_c" required value="' + v('client') + '" placeholder="예) 주식회사 OO"></div></div>' +
        '<div class="f3"><div class="fld"><label for="sc_cn">담당자</label><input class="inp" id="sc_cn" value="' + v('clientName') + '" placeholder="이름·직함"></div>' +
        '<div class="fld"><label for="sc_ct">연락처</label><input class="inp" id="sc_ct" type="tel" value="' + v('clientTel') + '" placeholder="010-0000-0000"></div>' +
        '<div class="fld"><label for="sc_ce">이메일</label><input class="inp" id="sc_ce" type="email" value="' + v('clientEmail') + '" placeholder="리포트 받을 메일"></div></div>' +
        '<div class="f3"><div class="fld"><label for="sc_s">프로그램<i>*</i></label><select class="sel" id="sc_s">' + opt(d.skills, S0.skill || 'caricature', 'k', 'n') + '</select></div>' +
        '<div class="fld"><label for="sc_r">지역<i>*</i></label><select class="sel" id="sc_r">' + opt(d.regions, S0.region || '서울') + '</select></div>' +
        '<div class="fld"><label for="sc_n">작가 수<i>*</i></label><input class="inp" id="sc_n" type="number" min="1" max="50" required value="' + (S0.need || 1) + '"></div></div>' +
        '<div class="f3"><div class="fld"><label for="sc_d1">시작일<i>*</i></label><input class="inp" id="sc_d1" type="date" required value="' + v('start') + '"></div>' +
        '<div class="fld"><label for="sc_d2">종료일</label><input class="inp" id="sc_d2" type="date" value="' + v('end') + '"></div>' +
        '<div class="fld"><label for="sc_tm">운영 시간<i>*</i></label><input class="inp" id="sc_tm" required placeholder="15:00~20:00" value="' + v('time') + '"></div></div>' +
        '<div class="f2"><div class="fld"><label for="sc_p">장소<i>*</i></label><input class="inp" id="sc_p" required value="' + v('place') + '" placeholder="예) 울진 후포항 왕돌초광장"></div>' +
        '<div class="fld"><label for="sc_f">업체 견적 금액 (부가세 별도)</label><input class="inp" id="sc_f" type="number" min="0" step="10000" value="' + (j && j.fee ? j.fee : '') + '"></div></div>' +
        '<div class="fld"><span class="lb">배정 작가 <small class="muted" id="sc_ah">아직 안 정했으면 비워 두세요</small></span><div class="togs" id="sc_a"></div>' +
        '<input class="inp" id="sc_an" style="margin-top:8px" value="' + v('artistNames') + '" placeholder="명단에 없는 작가는 이름을 직접 적어 주세요 (예: 김OO, 이OO)" aria-label="배정 작가 이름 직접 입력"></div>' +
        '<div class="fld"><label for="sc_m">메모</label><textarea class="inp" id="sc_m" rows="2" placeholder="스탠바이 시간, 현장 담당자, 준비물 등">' + v('memo') + '</textarea></div>' +
        '<label class="ck"><input type="checkbox" id="sc_ph"' + (S0.photoOk ? ' checked' : '') + '>고객이 현장 사진 홈페이지·SNS 홍보 활용에 동의함</label>' +
        '<p class="note" id="sc_info"></p>' +
        '<div class="mf" style="margin-top:6px"><button type="button" class="btn btn-o" data-close>취소</button><button class="btn btn-y" type="submit" id="sc_ok"><i data-lucide="calendar-check"></i>' + (j ? '저장' : '스케줄 등록') + '</button></div></form>',
        function (m, close) {
          m.querySelector('.modal-card').classList.add('wide'); I.icons();
          var stH = function () { var r = $('input[name=sc_st]:checked', m); $('#sc_ah', m).textContent = r.value === 'hold' ? '미리 정해 둘 수 있어요 · 확정할 때 알림이 가요' : '고른 작가에게 확정 알림이 가요 · 아직 안 정했으면 비워 두세요'; $('#sc_ok', m).innerHTML = '<i data-lucide="' + (r.value === 'hold' ? 'hourglass' : 'calendar-check') + '"></i>' + (r.value === 'hold' ? '대기로 등록' : '확정으로 등록'); I.icons(); };
          var arts = function () {
            var sk = $('#sc_s', m).value, keep = $$('#sc_a input:checked', m).map(function (c) { return c.value; });
            if (!$('#sc_a', m).dataset.init) { keep = chosen; $('#sc_a', m).dataset.init = 1; }
            var A = d.artists.filter(function (a) { return keep.indexOf(a.id) > -1 || (a.status === 'active' && a.skills.some(function (s) { return s.k === sk; })); });
            var d1 = $('#sc_d1', m).value, d2 = $('#sc_d2', m).value || d1, probe = { start: d1, end: d2 };
            var why = function (a) {
              if (!d1) return '';
              if (I.offIn(a.id, d1, d2).length) return ' <small class="warn-t">못 하는 날</small>';
              var busy = db().jobs.filter(function (k) { return k !== j && live(k) && d1 <= k.end && k.start <= d2 && I.selOf(k).indexOf(a.id) > -1; });
              return busy.length ? ' <small class="warn-t" title="' + E(busy.map(function (k) { return k.title; }).join(', ')) + '">다른 행사</small>' : '';
            };
            $('#sc_a', m).innerHTML = A.length ? A.map(function (a) { return '<label class="tog"><input type="checkbox" value="' + a.id + '"' + (keep.indexOf(a.id) > -1 ? ' checked' : '') + '><span>' + E(a.name) + ' <small class="muted">' + E(a.regions[0] || '') + '</small>' + why(a) + '</span></label>'; }).join('') : '';
          };
          var info = function () {
            var sk = $('#sc_s', m).value, n = +$('#sc_n', m).value || 1, d1 = $('#sc_d1', m).value, d2 = $('#sc_d2', m).value || d1, h = hoursOf($('#sc_tm', m).value) || 4;
            var dd = d1 && d2 >= d1 ? I.days(d1, d2) : 1, auto = I.quoteFee(sk, h, n, dd);
            $('#sc_f', m).placeholder = '원 (입력하지 않으면 비워 둬요)';
            var fee = +$('#sc_f', m).value || auto, picked = $$('#sc_a input:checked', m).length + nameList($('#sc_an', m).value).length;
            $('#sc_info', m).innerHTML = '하루 ' + h + '시간 × ' + dd + '일 · 작가 ' + n + '명' + (picked ? ' (배정 ' + picked + '명)' : '') + (+$('#sc_f', m).value ? ' · 업체 견적 <b>' + I.won(fee) + '</b>' : '');
          };
          arts(); info();
          $$('input[name=sc_st]', m).forEach(function (r) { r.addEventListener('change', stH); });
          if ($('input[name=sc_st]', m)) stH();
          $('#sc_s', m).addEventListener('change', function () { arts(); info(); });
          ['#sc_d1', '#sc_d2'].forEach(function (s) { $(s, m).addEventListener('change', arts); });
          $$('input,select', m).forEach(function (el) { el.addEventListener('input', info); el.addEventListener('change', info); });
          $('#sc_a', m).addEventListener('change', info);
          $('#scF', m).onsubmit = function (e) {
            e.preventDefault();
            var d1 = $('#sc_d1', m).value, d2 = $('#sc_d2', m).value || d1, tm = $('#sc_tm', m).value.replace(/\s/g, '').replace(/[\-–—〜～]/g, '~'), h = hoursOf(tm);
            if (d2 < d1) { I.toast('종료일이 시작일보다 빠릅니다.'); return; }
            if (!h) { $('#sc_tm', m).focus(); I.toast('운영 시간을 15:00~20:00처럼 적어 주세요.'); return; }
            var pick = $$('#sc_a input:checked', m).map(function (c) { return c.value; }), names = nameList($('#sc_an', m).value), n = Math.max(+$('#sc_n', m).value || 1, pick.length + names.length);
            var t = j || { id: 'j' + (Date.now() % 1e6), mode: 'direct', posted: I.stamp(), deadline: '', apps: [], src: 'schedule' };
            var before = j ? I.selOf(j) : [], old = j ? { d: I.period(j), tm: j.time, p: j.place, n: j.need, f: j.fee } : null;
            t.title = $('#sc_t', m).value.trim(); t.client = $('#sc_c', m).value.trim(); t.clientName = $('#sc_cn', m).value.trim(); t.clientTel = $('#sc_ct', m).value.trim(); t.clientEmail = $('#sc_ce', m).value.trim();
            t.skill = $('#sc_s', m).value;
            if (!(t.skills && t.skills.length > 1 && t.skills.indexOf(t.skill) > -1)) { t.skills = [t.skill]; t.needs = {}; t.needs[t.skill] = n; }
            t.region = $('#sc_r', m).value; t.need = n; t.start = d1; t.end = d2; t.time = tm; t.hours = Math.round(h * 10) / 10;
            t.artistNames = names.join(', '); t.place = $('#sc_p', m).value.trim(); t.memo = $('#sc_m', m).value.trim(); t.photoOk = $('#sc_ph', m).checked;
            t.fee = Math.max(0, +$('#sc_f', m).value || 0);
            /* 배정: 고른 작가는 확정, 빠진 작가는 직접 등록이면 지우고 공고였으면 미선정으로 */
            t.apps = t.apps.filter(function (p) { return pick.indexOf(p.a) > -1 || p.s !== 'selected' || t.mode !== 'direct'; }).map(function (p) { if (p.s === 'selected' && pick.indexOf(p.a) < 0) p.s = 'rejected'; return p; });
            pick.forEach(function (a) { var p = t.apps.filter(function (x) { return x.a === a; })[0]; if (p) p.s = 'selected'; else t.apps.push({ a: a, at: I.stamp(), s: 'selected' }); });
            var sent = 0, added = pick.filter(function (a) { return before.indexOf(a) < 0; });
            if (!j) {
              var want = ($('input[name=sc_st]:checked', m) || {}).value || 'confirmed';
              t.status = want === 'hold' ? 'hold' : d2 < I.today ? 'done' : 'confirmed';
              t.hist = [];
              if (q) I.hist(t, 'web', '홈페이지 견적 문의 접수 (' + q.at + ')' + (q.qmemo ? ' · ' + q.qmemo : ''));
              var ht = $('#sc_ht', m).value.trim(); if (ht && !(q && ht === q.qmemo)) I.hist(t, $('#sc_hk', m).value, ht);
              I.hist(t, 'state', t.status === 'hold' ? '대기로 등록' : '확정으로 등록');
              db().jobs.push(t);
              if (q) db().quotes = db().quotes.filter(function (x) { return x.id !== q.id; });
            } else {
              if (t.status === 'open' || t.status === 'review') { if (pick.length) t.status = 'confirmed'; }
              var ch = [];
              if (old.d !== I.period(t)) ch.push('날짜 ' + old.d + ' → ' + I.period(t));
              if (old.tm !== t.time) ch.push('시간 ' + old.tm + ' → ' + t.time);
              if (old.p !== t.place) ch.push('장소 ' + t.place);
              if (old.n !== t.need) ch.push('작가 ' + old.n + '명 → ' + t.need + '명');
              if (old.f !== t.fee) ch.push('견적 ' + I.won(t.fee));
              if (ch.length) I.hist(t, 'memo', '일정 정보 수정: ' + ch.join(', '));
            }
            if (live(t) && t.status !== 'done' && added.length) {
              sent = share(t, added);
              I.hist(t, 'state', '작가 배정 알림: ' + added.map(function (a) { var x = I.artist(a); return x ? x.name : a; }).join(', '));
            }
            I.save(); close(); ym = d1.slice(0, 7); render();
            I.toast(j ? '스케줄을 고쳤어요.' + (sent ? ' 새로 배정한 작가에게 알림 ' + sent + '건을 보냈어요.' : '') : t.status === 'hold' ? '대기로 등록했어요. 업체가 컨펌하면 일정을 눌러 확정해 주세요.' : '확정으로 등록했어요.' + (sent ? ' 작가에게 알림 ' + sent + '건을 보냈어요.' : ' 행사 당일 현장 기록을 올려 주세요.'));
          };
        });
    }

    /* 진행 기록: 최근이 위로 */
    function histHtml(j) {
      var H = (j.hist || []).slice().reverse();
      if (!H.length) return '<li class="empty-h">아직 남긴 기록이 없어요. 업체와 연락한 내용을 남겨 두면 나중에 흐름을 한눈에 볼 수 있어요.</li>';
      return H.map(function (h) { var k = I.HIST[h.k] || I.HIST.memo; return '<li class="k-' + h.k + '"><span class="ic"><i data-lucide="' + k[1] + '"></i></span><div><small>' + E(h.at) + ' · ' + k[0] + '</small><p>' + E(h.t) + '</p></div></li>'; }).join('');
    }

    /* 대기 → 확정: 업체 컨펌 내용을 기록하고, 배정 작가에게 알림 */
    /* 대기 → 고객 확정: 작가 모집 공고로 올림 */
    function recruit(id) { recruitJob(I.job(id), function (j) { render(); location.href = 'jobs.html#' + j.id; }); }

    function confirmHold(id) {
      var j = I.job(id), sel = I.selOf(j), nm = names(j), past = j.end < I.today;
      I.modal('<div class="mh"><div><h3>확정하기</h3><p class="muted">' + E(j.title) + ' · ' + I.period(j) + ' · ' + E(j.time) + '</p></div><button class="x" data-close aria-label="닫기"><i data-lucide="x"></i></button></div>' +
        '<form class="form" id="cfF"><div class="fld"><label for="cfT">컨펌 내용 <small class="muted">진행 기록에 남아요</small></label><input class="inp" id="cfT" maxlength="300" placeholder="예) 담당자 메일로 최종 컨펌, 계약서 회신 받음"></div>' +
        '<div class="fld"><span class="lb">작가에게 공유</span>' + (sel.length ? '<label class="ck"><input type="checkbox" id="cfS" checked>배정 작가 ' + sel.length + '명(' + E(sel.map(function (a) { var x = I.artist(a); return x ? x.name : a; }).join(', ')) + ')에게 확정 알림 보내기 <small class="muted">카톡·메일 설정 따름</small></label>' : '<p class="note" style="margin:0">아직 명단에서 고른 작가가 없어요.' + (nm.length ? ' (직접 적은 작가: ' + E(nm.join(', ')) + ' · 직접 연락해 주세요)' : '') + ' 확정한 뒤 <b>수정</b>에서 작가를 고르면 그때 알림이 가요.</p>') + '</div>' +
        '<p class="note">확정하면 작가 포털 달력에 이 행사가 보이고, 정산·현장 기록 대상이 돼요.</p>' +
        '<div class="mf"><button type="button" class="btn btn-o" data-close>취소</button><button class="btn btn-y" type="submit"><i data-lucide="calendar-check"></i>확정</button></div></form>',
        function (m, close) {
          I.icons();
          $('#cfF', m).onsubmit = function (e) {
            e.preventDefault();
            j.status = past ? 'done' : 'confirmed';
            var t = $('#cfT', m).value.trim(), n = 0;
            I.hist(j, 'state', '확정 (업체 컨펌)' + (t ? ' · ' + t : ''));
            if (sel.length && $('#cfS', m).checked && !past) { n = share(j, sel); I.hist(j, 'state', '작가 배정 알림: ' + sel.map(function (a) { var x = I.artist(a); return x ? x.name : a; }).join(', ')); }
            I.save(); close(); render(); detail(id);
            I.toast('확정했어요.' + (n ? ' 작가에게 알림 ' + n + '건을 보냈어요.' : ''));
          };
        });
    }

    /* 취소 처리: 지우지 않고 사유와 함께 남김. 확정 행사면 배정 작가에게 취소 알림 */
    function cancelJob(id, sure) {
      var j0 = I.job(id);
      if (!sure) {
        var n0 = j0.status === 'confirmed' ? I.selOf(j0).length : 0;
        I.modal('<div class="mh"><h3>정말 취소하실 건가요?</h3><button class="x" data-close aria-label="닫기"><i data-lucide="x"></i></button></div>' +
          '<p><b>' + E(j0.title) + '</b><br><span class="muted">' + I.period(j0) + ' · ' + E(j0.time) + '</span></p>' +
          '<p class="note" style="margin-top:10px">취소하면 이 행사가 확정 일정에서 빠져요.' + (n0 ? ' 배정된 작가 ' + n0 + '명의 일정도 함께 취소돼요.' : '') + '</p>' +
          '<div class="mf"><button type="button" class="btn btn-y" data-close>아니요, 돌아가기</button><button type="button" class="btn btn-o" id="cnYes" style="color:#d33;border-color:#e8b4b4">네, 취소할게요</button></div>', function (m, close) {
          I.icons(); var no = m.querySelector('[data-close].btn'); if (no) no.focus();
          $('#cnYes', m).onclick = function () { close(); cancelJob(id, true); };
        });
        return;
      }
      var j = j0, sel = j.status === 'confirmed' ? I.selOf(j) : [];
      var WHY = ['업체 사정으로 취소', '예산이 맞지 않음', '행사 일정 변경·연기', '다른 업체 선택', '연락 끊김', '기타'];
      I.modal('<div class="mh"><div><h3>취소 처리</h3><p class="muted">' + E(j.title) + ' · ' + I.period(j) + '</p></div><button class="x" data-close aria-label="닫기"><i data-lucide="x"></i></button></div>' +
        '<form class="form" id="cnF"><div class="fld"><span class="lb">사유<i>*</i></span><div class="togs">' + WHY.map(function (w, i) { return '<label class="tog"><input type="radio" name="cnW" value="' + w + '"><span>' + w + '</span></label>'; }).join('') + '</div></div>' +
        '<div class="fld"><label for="cnT">덧붙일 말</label><input class="inp" id="cnT" maxlength="300" placeholder="예) 내년 봄 행사 때 다시 연락 주기로 함"></div>' +
        (sel.length ? '<label class="ck"><input type="checkbox" id="cnS" checked>배정 작가 ' + sel.length + '명에게 취소 알림 보내기</label>' : '') +
        '<p class="note">일정은 지워지지 않고 상태 필터 <b>취소된 일정</b>에서 다시 볼 수 있어요.</p>' +
        '<div class="mf"><button type="button" class="btn btn-y" data-close>취소하지 않고 닫기</button><button class="btn btn-o" type="submit" id="cnGo" disabled style="color:#d33;border-color:#e8b4b4"><i data-lucide="circle-x"></i>행사 취소 확정</button></div></form>',
        function (m, close) {
          I.icons();
          var chk = function () { $('#cnGo', m).disabled = !$('input[name=cnW]:checked', m); };
          $('#cnF', m).addEventListener('change', chk);
          $('#cnF', m).onsubmit = function (e) {
            e.preventDefault();
            if (!$('input[name=cnW]:checked', m)) { I.toast('취소 사유를 골라 주세요.'); return; }
            var w = $('input[name=cnW]:checked', m).value, t = $('#cnT', m).value.trim(), n = 0;
            if (sel.length && $('#cnS', m).checked) n = share(j, sel, '행사 취소 안내');
            j.status = 'cancel'; j.cancelWhy = w;
            I.hist(j, 'state', '취소 · ' + w + (t ? ' · ' + t : '') + (n ? ' (작가 취소 알림)' : ''));
            I.save(); close(); render();
            I.toast('취소 처리했어요.' + (n ? ' 작가에게 알림 ' + n + '건을 보냈어요.' : ''));
          };
        });
    }

    /* 스케줄 자세히 */
    function detail(id) {
      var j = I.job(id); if (!j) return;
      var P = I.postsOf(id), x = I.reportOf(id), r = (db().reports || {})[id], shots = x.photos;
      var row = function (k, val) { return val ? '<dt>' + k + '</dt><dd>' + val + '</dd>' : ''; };
      var canRec = live(j) && j.start <= addDays(I.today, 1);
      I.modal('<div class="mh"><div><h3>' + E(j.title) + '</h3><p class="muted">' + I.period(j) + ' (' + dow(j.start) + ') · ' + E(j.time) + ' · ' + E(j.place) + '</p></div><button class="x" data-close aria-label="닫기"><i data-lucide="x"></i></button></div>' +
        (function () {
          var w = I.clashes(j).map(function (c) { return '<li><b>' + E(c.a ? c.a.name : '-') + '</b> 작가가 같은 날 <b>' + E(c.job.title) + '</b>(' + I.period(c.job) + ')에도 확정돼 있어요.</li>'; });
          I.selOf(j).forEach(function (aid) { var o = I.offIn(aid, j.start, j.end), a = I.artist(aid); if (o.length && a) w.push('<li><b>' + E(a.name) + '</b> 작가가 ' + o.map(I.md).join(', ') + '을(를) 못 하는 날로 표시했어요.</li>'); });
          return w.length ? '<div class="sc-warn"><i data-lucide="triangle-alert"></i><ul>' + w.join('') + '</ul></div>' : '';
        })() +
        (isHold(j) ? '<div class="sc-holdbar"><i data-lucide="hourglass"></i><span><b>고객 확정 전</b> · 날짜만 잡아 둔 일정이라 작가에게는 아직 보이지 않아요. 고객이 확정하면 <b>고객 확정 · 작가 모집</b>(작가를 이미 정했으면 <b>작가 정해서 바로 확정</b>)을 눌러 주세요.</span></div>' : '') +
        (j.status === 'cancel' ? '<div class="sc-holdbar bad"><i data-lucide="circle-x"></i><span><b>취소된 일정</b> · 달력에서는 빠지고 진행 기록과 함께 남아 있어요.</span></div>' : '') +
        '<p style="margin-bottom:12px">' + I.badge(I.JOB_STATE, j.status) + (rec(j) !== 'none' ? ' ' + I.badge(REC, rec(j)) : '') + (r ? ' ' + I.badge(I.REPORT_STATE, r.state) : '') + '</p>' +
        '<dl class="sc-dl">' + row('고객사', E(j.client)) + row('담당자', E([j.clientName, j.clientTel, j.clientEmail].filter(Boolean).join(' · '))) + row('프로그램', I.skillsText(j) + ' · 하루 ' + j.hours + '시간' + (I.days(j.start, j.end) > 1 ? ' × ' + I.days(j.start, j.end) + '일' : '')) +
        row('작가', crew(j)) + row('업체 견적', j.fee ? I.won(j.fee) + ' <small class="muted">부가세 별도</small>' : '') + row('홍보 동의', j.photoOk ? '동의' : '미동의 (리포트에만 사용)') + row('메모', E(j.memo || '').replace(/\n/g, '<br>')) + '</dl>' +
        '<h4 class="sc-h">진행 기록 <small class="muted">운영팀만 봐요</small></h4>' +
        '<div class="sc-hadd"><select class="sel" id="hK" aria-label="연락 경로">' + ['call', 'msg', 'mail', 'meet', 'memo'].map(function (k) { return '<option value="' + k + '">' + I.HIST[k][0] + '</option>'; }).join('') + '</select><input class="inp" id="hT" maxlength="500" placeholder="오간 내용 (예: 담당자 통화, 예산 확인 중 · 금요일까지 답 주기로 함)" aria-label="진행 기록 내용"><button type="button" class="btn btn-k btn-s" id="hAdd"><i data-lucide="plus"></i>기록</button></div>' +
        '<ol class="sc-hist" id="hList">' + histHtml(j) + '</ol>' +
        (j.status === 'cancel' || isHold(j) ? '' : '<h4 class="sc-h">현장 기록</h4>') +
        (j.status === 'cancel' || isHold(j) ? '' : P.length ? '<div class="sc-rec">' + P.map(function (p) { var a = I.artist(p.a); return '<div><b>' + (a && a.staff ? '운영팀' : E(a ? a.name : '-') + ' 작가') + '</b> · 참여 ' + (+p.count || 0).toLocaleString() + '명 · 사진 ' + p.photos.length + '장<p class="muted">' + E(p.mood) + '</p>' + (p.voice ? '<p class="sc-voice">“' + E(p.voice) + '”' + (p.voiceRating ? ' ' + I.stars(p.voiceRating) : '') + '</p>' : '') + '</div>'; }).join('') + '</div>' +
          (shots.length ? '<div class="pv-shots" style="margin-top:10px">' + shots.slice(0, 8).map(function (s) { return '<img src="' + I.src(s) + '" alt="">'; }).join('') + '</div>' : '')
          : '<p class="muted">' + (canRec ? '아직 현장 기록이 없어요. 행사 중이나 끝난 뒤 사진과 후기를 올려 주세요.' : live(j) ? '행사 전날부터 현장 기록을 올릴 수 있어요.' : '작가 모집이 끝나 확정되면 현장 기록을 올릴 수 있어요.') + '</p>') +
        '<div class="mf">' + (!P.length && j.mode === 'direct' ? '<button type="button" class="btn btn-o" id="scDel">삭제</button>' : '') +
        '<button type="button" class="btn btn-o" id="scEdit"><i data-lucide="pencil"></i>내용 수정</button>' + (j.mode === 'direct' ? '' : '<a class="btn btn-o" href="jobs.html#' + j.id + '"><i data-lucide="megaphone"></i>공고 보기</a>') +
        (isHold(j) || j.status === 'confirmed' ? '<button type="button" class="btn btn-o" id="scCancel" style="margin-right:auto;color:#d33;border-color:#e8b4b4"><i data-lucide="circle-x"></i>행사 취소</button>' : '') +
        (j.status === 'cancel' ? '<button type="button" class="btn btn-o" id="scReopen"><i data-lucide="rotate-ccw"></i>다시 대기로</button>' : '') +
        (isHold(j) ? '<button type="button" class="btn btn-y" id="scRecruit"><i data-lucide="megaphone"></i>고객 확정 · 작가 모집</button><button type="button" class="btn btn-o" id="scConfirm" title="작가를 이미 정했으면 바로 확정"><i data-lucide="calendar-check"></i>작가 정해서 바로 확정</button>' : '') +
        (j.status === 'confirmed' ? '<button type="button" class="btn btn-o" id="scBack"><i data-lucide="undo-2"></i>' + (j.mode === 'direct' && j.src === 'schedule' ? '대기로 되돌리기' : '모집 중으로 되돌리기') + '</button>' : '') +
        (live(j) && j.status !== 'done' && j.start <= I.today ? '<button type="button" class="btn btn-o" id="scDone"><i data-lucide="flag"></i>행사 완료</button>' : '') +
        (canRec ? '<button type="button" class="btn btn-' + (P.length ? 'o' : 'y') + '" id="scRec"><i data-lucide="camera"></i>' + (I.postOf(id, 'staff') ? '현장 기록 수정' : '현장 기록 올리기') + '</button>' : '') +
        (j.status === 'done' && P.length ? '<a class="btn btn-y" href="reports.html#' + j.id + '"><i data-lucide="file-text"></i>' + (r && r.state === 'sent' ? '리포트 보기' : '결과 리포트 만들기') + '</a>' : '') + '</div>',
        function (m, close) {
          m.querySelector('.modal-card').classList.add('wide'); I.icons();
          var b = function (sel, fn) { var el = $(sel, m); if (el) el.onclick = function () { close(); fn(); }; };
          b('#scEdit', function () { form(id); });
          b('#scRec', function () { record(id); });
          b('#scDone', function () { j.status = 'done'; I.hist(j, 'state', '행사 완료'); I.save(); render(); I.toast('행사 완료로 바꿨어요.'); });
          b('#scConfirm', function () { directConfirm(I.job(id), function () { render(); detail(id); }); });
          b('#scRecruit', function () { recruit(id); });
          b('#scBack', function () { backToHold(j, function () { render(); detail(id); }); });
          b('#scCancel', function () { cancelJob(id); });
          b('#scReopen', function () { j.status = 'hold'; I.hist(j, 'state', '다시 대기로'); I.save(); render(); detail(id); I.toast('다시 대기로 바꿨어요.'); });
          $('#hAdd', m).onclick = function () {
            var t = $('#hT', m).value.trim();
            if (!t) { $('#hT', m).focus(); I.toast('남길 내용을 적어 주세요.'); return; }
            I.hist(j, $('#hK', m).value, t); I.save(); $('#hT', m).value = '';
            $('#hList', m).innerHTML = histHtml(j); I.icons(); render(); I.toast('진행 기록을 남겼어요.');
          };
          $('#hT', m).addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); $('#hAdd', m).click(); } });
          b('#scDel', function () {
            I.modal('<div class="mh"><h3>스케줄 삭제</h3><button class="x" data-close aria-label="닫기"><i data-lucide="x"></i></button></div><p>' + E(j.title) + ' (' + I.period(j) + ') 일정을 지울까요?</p><div class="mf"><button class="btn btn-o" data-close>취소</button><button class="btn btn-k" id="scDelOk">삭제</button></div>',
              function (m2, c2) { $('#scDelOk', m2).onclick = function () { db().jobs = db().jobs.filter(function (x) { return x.id !== id; }); if (db().reports) delete db().reports[id]; I.save(); c2(); render(); I.toast('스케줄을 지웠어요.'); }; });
          });
        });
    }

    /* 현장 기록: 운영자가 올리는 사진·참여 인원·분위기·담당자 한마디 → 결과 리포트 */
    function record(id) {
      var j = I.job(id), d = db(), po = I.postOf(id, 'staff');
      var shots = po ? po.photos.slice() : [], busy = 0;
      var GUESTS = function (n) { return n <= 50 ? '50명 이하' : n <= 100 ? '50~100명' : n <= 200 ? '100~200명' : '200명 이상'; };
      I.modal('<div class="mh"><div><h3>' + (po ? '현장 기록 수정' : '현장 기록 올리기') + '</h3><p class="muted">' + E(j.title) + ' · ' + I.period(j) + ' · ' + E(j.time) + '</p></div><button class="x" data-close aria-label="닫기"><i data-lucide="x"></i></button></div>' +
        '<p class="demo"><i data-lucide="file-text"></i><span>여기 올린 사진과 글은 <b>' + E(j.client) + '</b>에 보내는 결과 리포트에 들어가요.' + (j.photoOk ? ' 고객이 홍보에 동의한 행사라 <b>현장 후기</b>에서 확인 후 홈페이지에도 실을 수 있어요.' : ' 홍보 미동의 행사라 홈페이지에는 실리지 않아요.') + '</span></p>' +
        '<form class="form" id="rcF" novalidate>' +
        '<div class="fld"><span class="lb">현장 사진 <small class="muted" id="rcCnt"></small></span><div class="ups up-edit" id="rcList"></div>' +
        '<label class="drop"><input type="file" id="rcFile" accept="image/*" multiple><i data-lucide="image-plus"></i><b>사진 추가</b><small>끌어다 놓거나 눌러서 올려요 · 최대 ' + MAXP + '장 · 휴대폰 사진도 자동으로 줄여서 저장해요</small></label></div>' +
        '<div class="f2"><div class="fld"><label for="rcN">참여 인원 <i>*</i></label><div class="n-in"><input class="inp" id="rcN" type="number" min="1" max="20000" inputmode="numeric" required value="' + (po && po.count ? po.count : '') + '" placeholder="예) 240"><span>명</span></div><p class="help">작가 전체가 그려 드린 손님 수 합계</p></div>' +
        '<div class="fld"><label for="rcT">제목</label><input class="inp" id="rcT" maxlength="40" value="' + E(po ? po.title : j.title) + '"></div></div>' +
        '<div class="fld"><label for="rcM">현장 분위기 <i>*</i></label><textarea class="inp" id="rcM" rows="4" maxlength="500" required placeholder="부스 위치, 손님 반응, 인기 도안, 기억에 남는 순간을 2~4문장으로 적어 주세요.">' + (po ? E(po.mood) : '') + '</textarea></div>' +
        '<div class="fld"><span class="lb">분위기 태그 <small class="muted">최대 4개</small></span><div class="togs">' + MOODS.map(function (t) { return '<label class="tog"><input type="checkbox" name="rcTag" value="' + t + '"' + (po && po.tags.indexOf(t) > -1 ? ' checked' : '') + '><span>#' + t + '</span></label>'; }).join('') + '</div></div>' +
        '<div class="fld"><label for="rcV">고객 담당자 한마디</label><textarea class="inp" id="rcV" rows="2" maxlength="200" placeholder="현장에서 들은 담당자 후기 (예: 아이들이 너무 좋아했어요. 내년에도 부탁드려요)">' + (po && po.voice ? E(po.voice) : '') + '</textarea></div>' +
        '<div class="fld"><span class="lb">현장 만족도 <small class="muted">담당자 반응 기준 · 선택</small></span><div class="togs">' + [5, 4, 3, 2, 1].map(function (n) { return '<label class="tog"><input type="radio" name="rcR" value="' + n + '"' + (po && po.voiceRating === n ? ' checked' : '') + '><span>' + '★★★★★'.slice(0, n) + '</span></label>'; }).join('') + '</div></div>' +
        '<p class="note">' + (I.today >= j.end ? '저장하면 <b>행사 완료</b>로 바뀌고, 결과 리포트 메뉴에서 바로 보낼 수 있어요.' : '행사가 끝나는 날(' + I.md(j.end) + ') 이후에 다시 저장하면 행사 완료로 바뀌어요. 행사 중에도 사진을 먼저 올려 둘 수 있어요.') + '</p>' +
        '<div class="mf">' + (po ? '<button type="button" class="btn btn-o" id="rcDel">기록 삭제</button>' : '') + '<button type="button" class="btn btn-o" data-close>취소</button><button class="btn btn-y" type="submit"><i data-lucide="save"></i>저장</button></div></form>',
        function (m, close) {
          m.querySelector('.modal-card').classList.add('wide'); I.icons();
          var draw = function () {
            $('#rcList', m).innerHTML = shots.map(function (s, i) { return '<figure class="up"><img src="' + I.src(s) + '" alt="현장 사진 ' + (i + 1) + '">' + (i === 0 ? '<span class="cover-b">대표</span>' : '') + '<button type="button" class="del" data-i="' + i + '" aria-label="사진 ' + (i + 1) + ' 빼기">×</button></figure>'; }).join('');
            $('#rcCnt', m).textContent = shots.length + ' / ' + MAXP + '장' + (busy ? ' · 줄이는 중…' : '');
          };
          var shrink = function (file) {
            return new Promise(function (res) {
              var r = new FileReader();
              r.onload = function () { var im = new Image(); im.onload = function () { var k = Math.min(1, 1280 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); res(c.toDataURL('image/jpeg', .74)); }; im.onerror = function () { res(null); }; im.src = r.result; };
              r.onerror = function () { res(null); }; r.readAsDataURL(file);
            });
          };
          draw();
          var addShots = function (F) {
            var room = MAXP - shots.length;
            if (!F.length) return;
            if (F.length > room) I.toast('사진은 ' + MAXP + '장까지예요. 앞의 ' + Math.max(0, room) + '장만 넣었어요.');
            F = F.slice(0, Math.max(0, room)); busy += F.length; draw();
            F.forEach(function (f) { shrink(f).then(function (u) { busy--; if (u && shots.length < MAXP) shots.push(u); draw(); }); });
          };
          $('#rcFile', m).onchange = function () { var F = [].slice.call(this.files || []).filter(function (f) { return /^image\//.test(f.type); }); this.value = ''; addShots(F); };
          I.dropzone($('#rcList', m).parentNode, addShots);
          $('#rcList', m).addEventListener('click', function (e) { var b = e.target.closest('.del'); if (b) { shots.splice(+b.dataset.i, 1); draw(); } });
          $$('input[name=rcTag]', m).forEach(function (c) { c.addEventListener('change', function () { if ($$('input[name=rcTag]:checked', m).length > 4) { c.checked = false; I.toast('태그는 4개까지 고를 수 있어요.'); } }); });
          var del = $('#rcDel', m);
          if (del) del.onclick = function () { d.posts = d.posts.filter(function (p) { return p !== po; }); I.save(); close(); render(); I.toast('현장 기록을 지웠어요.'); };
          $('#rcF', m).onsubmit = function (e) {
            e.preventDefault();
            if (busy) { I.toast('사진을 줄이는 중이에요. 잠시 뒤 다시 눌러 주세요.'); return; }
            var n = +$('#rcN', m).value, mood = $('#rcM', m).value.trim();
            if (!(n > 0)) { $('#rcN', m).focus(); I.toast('참여 인원을 적어 주세요.'); return; }
            if (!mood) { $('#rcM', m).focus(); I.toast('현장 분위기를 적어 주세요.'); return; }
            var rt = $('input[name=rcR]:checked', m);
            var p = po || { id: 'st' + (Date.now() % 1e6), job: id, a: 'staff', subj: true };
            p.at = I.stamp(); p.count = n; p.guests = GUESTS(n); p.title = $('#rcT', m).value.trim() || j.title; p.mood = mood;
            p.tags = $$('input[name=rcTag]:checked', m).map(function (c) { return c.value; }); p.photos = shots.slice();
            p.voice = $('#rcV', m).value.trim(); p.voiceRating = rt ? +rt.value : 0;
            p.state = !j.photoOk ? 'private' : (po && po.state === 'hidden' ? 'hidden' : 'pending');
            if (!po) (d.posts = d.posts || []).push(p);
            var fin = I.today >= j.end && j.status !== 'done'; if (fin) j.status = 'done';
            I.save(); close(); render();
            I.toast('현장 기록을 저장했어요.' + (j.status === 'done' ? ' 결과 리포트 메뉴에서 보낼 수 있어요.' : ''));
          };
        });
    }

    $('#scPrev').onclick = function () { var t = I.toDate(ym + '-01'); t.setMonth(t.getMonth() - 1); ym = t.getFullYear() + '-' + pad(t.getMonth() + 1); render(); };
    $('#scNext').onclick = function () { var t = I.toDate(ym + '-01'); t.setMonth(t.getMonth() + 1); ym = t.getFullYear() + '-' + pad(t.getMonth() + 1); render(); };
    $('#scToday').onclick = function () { ym = I.today.slice(0, 7); render(); };
    $('#scView').addEventListener('click', function (e) { var b = e.target.closest('[data-v]'); if (b) { view = b.dataset.v; render(); } });
    /* 전화 문의 등 직접 입력: 위 [스케줄 등록]·필터 옆 [일정 추가]·달력의 빈 날짜 누르기 */
    var addOn = function (ds) { form(null); setTimeout(function () { var d1 = document.getElementById('sc_d1'); if (d1 && ds) { d1.value = ds; d1.dispatchEvent(new Event('change', { bubbles: true })); } var t = document.getElementById('sc_t'); if (t) t.focus(); }, 30); };
    $('#scNew').onclick = function () { addOn(''); };
    if ($('#scAdd')) $('#scAdd').onclick = function () { addOn(''); };
    $('#scBody').addEventListener('click', function (e) { if (e.target.closest('.sc-ev,button,a')) return; var d = e.target.closest('[data-day]'); if (d) addOn(d.dataset.day); });
    $('#scSk').innerHTML += db().skills.map(function (s) { return '<option value="' + s.k + '">' + E(s.n) + '</option>'; }).join('');
    $('#scAr').innerHTML += db().artists.filter(function (a) { return a.status === 'active'; }).map(function (a) { return '<option value="' + a.id + '">' + E(a.name) + '</option>'; }).join('');
    [['#scSk', 'sk'], ['#scAr', 'ar'], ['#scSt', 'st']].forEach(function (x) { $(x[0]).onchange = function () { F[x[1]] = this.value; render(); }; });
    $('#scKpi').addEventListener('click', function (e) { var k = e.target.closest('[data-kf]'); if (k) { F.st = k.dataset.kf; $('#scSt').value = F.st; view = 'list'; if (F.st === 'hold' && holds().length) ym = holds()[0].start.slice(0, 7); render(); } });
    $('#scLead').addEventListener('click', function (e) { var b = e.target.closest('[data-q]'); if (b) form(null, (db().quotes || []).filter(function (x) { return x.id === b.dataset.q; })[0]); });
    $('#scTerms .sc-terms-t').onclick = function () { var o = $('#scTerms').classList.toggle('open'); this.setAttribute('aria-expanded', o); };
    if ($('#scIcs')) $('#scIcs').onclick = function () {
      var L = db().jobs.filter(function (j) { return (live(j) || isHold(j)) && pass(j); });
      if (!L.length) { I.toast('내보낼 일정이 없어요.'); return; }
      I.ics(L.map(function (j) {
        var names = I.selOf(j).map(function (a) { var x = I.artist(a); return x ? x.name : ''; }).filter(Boolean).join(', ');
        return { uid: 'job-' + j.id, title: (isHold(j) ? '[대기] ' : '[IUX ART] ') + j.title, start: j.start, end: j.end, time: j.time, place: j.place, desc: [j.client, I.skillsText(j) + ' · 작가 ' + j.need + '명' + (names ? ' (' + names + ')' : ''), j.clientName, j.clientTel, j.memo].filter(Boolean).join('\n') };
      }), 'iuxart-schedule.ics', 'IUX ART 행사 일정');
      I.toast('캘린더 파일을 받았어요. 구글 캘린더 → 설정 → 가져오기, 또는 아이폰에서 파일을 눌러 추가하세요.');
    };
    /* 달력 일정에 마우스를 올리면 행사 정보 미리보기 (클릭하면 자세히 창) */
    var pop = document.createElement('div'); pop.className = 'sc-pop'; pop.hidden = true; document.body.appendChild(pop);
    var popRow = function (k, v) { return v ? '<dt>' + k + '</dt><dd>' + v + '</dd>' : ''; };
    $('#scUp').addEventListener('click', function (e) { var b = e.target.closest('[data-up]'); if (!b) return; var j = I.job(b.dataset.up); if (!j) return; ym = j.start.slice(0, 7); view = 'cal'; render(); $('#scBody').scrollIntoView({ behavior: 'smooth', block: 'start' }); detail(j.id); });
    $('#scBody').addEventListener('mouseover', function (e) {
      var b = e.target.closest('.sc-ev'); if (!b || !matchMedia('(hover:hover)').matches) return;
      var j = I.job(b.dataset.j); if (!j) return;
      pop.innerHTML = '<p class="sp-st">' + I.badge(I.JOB_STATE, j.status) + ' <span class="chip">' + I.skillsText(j) + '</span></p><b class="sp-t">' + E(j.title) + '</b>' +
        '<dl>' + popRow('업체', E(j.client)) + popRow('일정', I.period(j) + ' (' + dow(j.start) + ')') + popRow('시간', E(j.time) + (j.hours ? ' · ' + j.hours + '시간' : '')) + popRow('장소', E(j.place)) +
        popRow('작가', crew(j)) + popRow('담당자', E([j.clientName, j.clientTel].filter(Boolean).join(' · '))) + popRow('메모', E(j.memo || '').replace(/\n/g, '<br>')) + '</dl><p class="sp-h">클릭하면 자세히 볼 수 있어요</p>';
      pop.hidden = false;
      var r = b.getBoundingClientRect(), w = pop.offsetWidth, h = pop.offsetHeight;
      var x = Math.min(innerWidth - w - 12, Math.max(12, r.left)), y = r.bottom + 6 + h > innerHeight ? r.top - h - 6 : r.bottom + 6;
      pop.style.left = x + 'px'; pop.style.top = Math.max(12, y) + 'px';
    });
    $('#scBody').addEventListener('mouseout', function (e) { var b = e.target.closest('.sc-ev'); if (b && !b.contains(e.relatedTarget)) pop.hidden = true; });
    addEventListener('scroll', function () { pop.hidden = true; }, true);
    $('#scBody').addEventListener('click', function (e) {
      pop.hidden = true;
      var rc = e.target.closest('[data-rec]'), jb = e.target.closest('[data-j]');
      if (rc) record(rc.dataset.rec); else if (jb) detail(jb.dataset.j);
    });
    if (matchMedia('(max-width:720px)').matches) view = 'list';
    render();
    var h = location.hash.slice(1); if (h && I.job(h)) { ym = I.job(h).start.slice(0, 7); render(); detail(h); }
  }

  /* =========================================================
     견적 문의함
     ========================================================= */
  function inquiries() {
    var ST = { new: ['새 문의', 'st-review'], talk: ['상담 중', 'st-open'], won: ['고객 확정', 'st-ok'], lost: ['무산', 'st-done'] };
    var items = [], filter = 'all';
    var server = window.__IUX_MODE === 'admin';
    function load() {
      if (server) {
        return fetch('/api/admin/inquiries', { cache: 'no-store', credentials: 'same-origin' }).then(function (r) { return r.json(); }).then(function (o) { items = o.items || []; });
      }
      var st = db().inqState || {};
      items = (db().quotes || []).map(function (q) { return { id: q.id, at: q.at, kind: '행사 견적 문의', data: { org: q.client, name: q.name, tel: q.tel, mail: q.email, date: q.start, date_end: q.end, time: q.time, place: q.place, people: q.need, prog: q.progs || [I.skill(q.skill).n], msg: q.memo }, state: st[q.id] || 'new' }; });
      return Promise.resolve();
    }
    function jobOf(d) { return db().jobs.filter(function (j) { return !j.hidden && (j.client || '') === (d.org || d.name || '') && j.start === d.date; })[0]; }
    function quoteOf(d) { return (db().quotes || []).filter(function (q) { return q.client === (d.org || d.name) && q.start === d.date; })[0]; }
    function render() {
      var cnt = { all: items.length }; Object.keys(ST).forEach(function (k) { cnt[k] = items.filter(function (x) { return x.state === k; }).length; });
      $('#iqTabs').innerHTML = [['all', '전체']].concat(Object.keys(ST).map(function (k) { return [k, ST[k][0]]; })).map(function (t) { return '<button class="tab' + (filter === t[0] ? ' on' : '') + '" data-f="' + t[0] + '">' + t[1] + '<span class="n">' + (cnt[t[0]] || 0) + '</span></button>'; }).join('');
      var L = items.filter(function (x) { return filter === 'all' || x.state === filter; });
      $('#iqList').innerHTML = L.length ? L.map(function (x) {
        var d = x.data || {}, j = jobOf(d), q = quoteOf(d), at = String(x.at || '').replace('T', ' ').slice(0, 16);
        if (server && /Z$|\+/.test(String(x.at))) { var t = new Date(x.at); at = t.getFullYear() + '-' + ('0' + (t.getMonth() + 1)).slice(-2) + '-' + ('0' + t.getDate()).slice(-2) + ' ' + ('0' + t.getHours()).slice(-2) + ':' + ('0' + t.getMinutes()).slice(-2); }
        var progs = [].concat(d.prog || []).join(', ');
        var row = function (k, v) { return v ? '<dt>' + k + '</dt><dd>' + v + '</dd>' : ''; };
        return '<div class="card iq"><div class="iq-h"><div><span class="badge ' + ST[x.state][1] + '">' + ST[x.state][0] + '</span> <b>' + E(d.org || d.name || '이름 없음') + '</b><small class="muted"> · ' + E(x.kind) + ' · 접수 ' + E(at) + '</small></div>' +
          '<select class="sel" data-st="' + E(x.id) + '" style="width:auto;height:34px">' + Object.keys(ST).map(function (k) { return '<option value="' + k + '"' + (x.state === k ? ' selected' : '') + '>' + ST[k][0] + '</option>'; }).join('') + '</select></div>' +
          '<dl class="sc-dl">' + row('프로그램', E(progs)) + row('행사일', E((d.date || '') + (d.date_end && d.date_end !== d.date ? ' ~ ' + d.date_end : '') + (d.time ? ' · ' + d.time : ''))) + row('장소', E(d.place || '')) + row('인원', d.people ? E(d.people) + '명' : '') +
          row('담당자', E([d.name, d.tel, d.mail].filter(Boolean).join(' · '))) + row('행사 종류', E(d.evtype || '')) + row('내용', E(d.msg || '').replace(/\n/g, '<br>')) + '</dl>' +
          '<div class="iq-f">' + (j ? '<a class="btn btn-o btn-s" href="jobs.html#' + j.id + '"><i data-lucide="megaphone"></i>올린 공고 보기 · ' + I.badge(I.JOB_STATE, j.status) + '</a>' : q ? '<a class="btn btn-y btn-s" href="jobs.html#new-' + q.id + '"><i data-lucide="megaphone"></i>공고로 올리기</a>' : '<span class="muted" style="font-size:13px">공고로 올리지 않았어요</span>') + '</div></div>';
      }).join('') : '<div class="card empty-s"><i data-lucide="inbox"></i>문의가 없어요.</div>';
      I.icons();
      var nb = $('[data-cnt="inq"]'); if (nb) { nb.textContent = cnt.new || 0; nb.hidden = !cnt.new; }
    }
    $('#iqTabs').addEventListener('click', function (e) { var b = e.target.closest('[data-f]'); if (b) { filter = b.dataset.f; render(); } });
    $('#iqList').addEventListener('change', function (e) {
      var s = e.target.closest('[data-st]'); if (!s) return;
      var id = s.dataset.st, v = s.value, x = items.filter(function (y) { return y.id === id; })[0]; if (!x) return;
      x.state = v;
      if (server) fetch('/api/admin/inquiries', { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify({ id: id, state: v }) }).then(function (r) { if (!r.ok) I.toast('상태를 저장하지 못했어요.'); });
      else { db().inqState = db().inqState || {}; db().inqState[id] = v; I.save(); }
      render(); I.toast('상태를 ' + ST[v][0] + '(으)로 바꿨어요.');
    });
    $('#iqList').innerHTML = '<div class="card empty-s">불러오는 중…</div>';
    load().then(render).catch(function () { $('#iqList').innerHTML = '<div class="card empty-s">문의를 불러오지 못했어요. 새로고침해 주세요.</div>'; });
  }

  /* =========================================================
     견적서 보관함
     ========================================================= */
  var EST_SEED = [
    { id: 'e-sup1218', no: 'IUX-20261201-01', at: '2026-12-01', to: '주식회사 숲플랜컴퍼니', ref: '여인호 예술감독님', tel: '', mail: '', title: '페이스페인팅 출장 이벤트',
      start: '2026-12-18', end: '2026-12-18', time: '15:00 스탠바이 (작가 14:00 도착) · 15:00~20:00', place: '연회장 앞 로비', vat: 'sep',
      items: [{ n: '페이스페인팅 출장 운영', d: '작가 2명 · 5시간 운영 · 재료·도구 포함', q: 2, u: '명', p: 225000 }],
      notes: '15:00 체크인부터 참석자가 몰릴 것을 고려해 스탠바이 시간에 맞춰 바로 운영\n대상: 행사 참석자 (주로 어린이) · 예상 참여 약 240명 이상 · 어린이용 순한 물감\n행사 전체 시간이 확정되면 다시 견적 (시간 연장: 작가 1명·1시간당 +75,000원)\n추가 옵션(부가세 별도): 글리터 타투 +120,000원 / 응원 도안 +50,000원 / 헤나 타투 +200,000원\n수도권 기준 금액, 지방 출장 시 교통비 추가\n현장 준비: 테이블 2개(또는 긴 테이블 1개), 의자 4개, 조명 어두우면 콘센트 1구\n견적일로부터 14일간 유효' },
    { id: 'e-nul0226', no: 'IUX-20261208-01', at: '2026-12-08', to: '늘봄기획대행사', ref: '임서정 님', tel: '', mail: '', title: '울진 후포항 지역 축제 캐리커처·페이스페인팅',
      start: '2027-02-26', end: '2027-03-01', time: '매일 11:00~20:00 (4일간)', place: '울진 후포항 왕돌초광장', vat: 'sep',
      items: [{ n: '포인트 캐리커처 (타로카드 서비스)', d: '작가 2명 × 4일 · 재료·도구 포함', q: 8, u: '명·일', p: 400000 }, { n: '페이스페인팅', d: '작가 2명 × 4일 · 재료·도구 포함', q: 8, u: '명·일', p: 400000 }],
      notes: '작가 1인 일당 400,000원 기준 (1인 × 4일 = 1,600,000원)\n포인트 캐리커처 2명(타로카드 서비스 포함) / 페이스페인팅 2명 — 총 4명 운영\n지방 출장(울진) 일정으로 작가 교통비·숙박비는 별도 협의\n현장에 부스별 테이블·의자, 전원(콘센트) 준비, 야외 운영 시 천막 필요\n행사 일정·운영 시간이 바뀌면 다시 견적\n견적일로부터 14일간 유효' }
  ];
  function estimates() {
    var d = db();
    if (!d.estimates) d.estimates = [];
    if (!d.settings.estSeeded) { EST_SEED.forEach(function (e) { if (!d.estimates.some(function (x) { return x.id === e.id; })) d.estimates.push(JSON.parse(JSON.stringify(e))); }); d.settings.estSeeded = true; I.save(); }
    var sumOf = function (e) { return (e.items || []).reduce(function (s, it) { return s + (+it.q || 0) * (+it.p || 0); }, 0); };
    var period = function (e) { return e.start === e.end || !e.end ? e.start : e.start + ' ~ ' + e.end; };
    var jobOf = function (e) { return db().jobs.filter(function (j) { return !j.hidden && j.client === e.to && j.start === e.start; })[0]; };
    var vw = 'list'; try { vw = localStorage.getItem('iux-es-view') || 'list'; } catch (err) {}
    function rowOf(e) {
      var j = jobOf(e), t = e.tel || (j && j.clientTel) || '', amt = e.choice ? (e.items || []).map(function (it) { return I.won(it.q * it.p); }).join(' / ') : I.won(sumOf(e));
      return '<tr><td class="es-co"><b>' + E(e.to) + '</b><small class="muted">' + E(e.no || '') + '</small></td><td class="es-ti">' + E(e.title || '') + '</td><td class="num">' + E(e.start || '') + '</td><td>' + E(e.ref || (j && j.clientName) || '') + '</td><td class="num">' + (t ? '<a href="tel:' + E(t.replace(/[^0-9+]/g, '')) + '">' + E(t) + '</a>' : '<span class="muted">-</span>') + '</td>' +
        '<td class="r num"><b>' + amt + '</b>' + (e.choice ? ' <small class="muted">택1</small>' : '') + '</td><td>' + (j ? I.badge(I.JOB_STATE, j.status) : '<span class="muted">-</span>') + '</td>' +
        '<td class="es-ac"><button class="ib" data-ev="' + e.id + '" aria-label="견적서 보기·인쇄" title="보기·인쇄"><i data-lucide="eye"></i></button><button class="ib" data-ee="' + e.id + '" aria-label="수정" title="수정"><i data-lucide="pencil"></i></button>' + (j ? '' : '<button class="ib" data-es2="' + e.id + '" aria-label="스케줄에 넣기" title="스케줄에 넣기"><i data-lucide="calendar-plus"></i></button>') + '<button class="ib del" data-ed="' + e.id + '" aria-label="삭제" title="삭제"><i data-lucide="trash-2"></i></button></td></tr>';
    }
    function render() {
      var all = db().estimates.slice().sort(function (a, b) { return a.at < b.at ? 1 : -1; });
      /* 검색: 업체명·담당자·연락처·메일·견적번호·행사명·장소 (연락처는 숫자만 비교해서 - 없이 쳐도 찾음) */
      var qv = (($('#esQ') || {}).value || '').trim().toLowerCase(), qd = qv.replace(/\D/g, '');
      var hay = function (e) { var j = jobOf(e) || {}; return [e.to, e.ref, e.tel, e.mail, e.no, e.title, e.place, j.clientName, j.clientTel, j.clientEmail].join(' ').toLowerCase(); };
      var L = qv ? all.filter(function (e) { var h = hay(e); return h.indexOf(qv) > -1 || (qd.length >= 3 && h.replace(/\D/g, '').indexOf(qd) > -1); }) : all;
      if ($('#esN')) $('#esN').textContent = qv ? '찾은 견적서 ' + L.length + '건 / 전체 ' + all.length + '건' : '전체 ' + all.length + '건';
      $('#esList').classList.toggle('grid', vw === 'grid');
      if (vw === 'list' && L.length) { $('#esList').innerHTML = '<div class="card es-tbl"><table><thead><tr><th>고객사</th><th>행사</th><th>행사일</th><th>담당자</th><th>연락처</th><th class="r">금액 (부가세 별도)</th><th>상태</th><th></th></tr></thead><tbody>' + L.map(rowOf).join('') + '</tbody></table></div>'; I.icons(); return; }
      $('#esList').innerHTML = L.length ? L.map(function (e) {
        var sum = sumOf(e), j = jobOf(e), amt = e.choice ? (e.items || []).map(function (it) { return I.won(it.q * it.p); }).join(' / ') + ' <small class="muted" style="font-size:12px">택1</small>' : I.won(sum);
        return '<div class="card iq"><div class="iq-h"><div><b>' + E(e.to) + '</b><small class="muted"> · ' + E(e.no || '') + ' · 견적일 ' + E(e.at) + '</small></div><b class="num" style="font-size:18px">' + amt + ' <small class="muted" style="font-size:12px">' + (e.vat === 'inc' ? '부가세 포함' : '부가세 별도') + '</small></b></div>' +
          '<dl class="sc-dl"><dt>행사</dt><dd>' + E(e.title || '') + '</dd><dt>일정</dt><dd>' + E(period(e)) + (e.time ? ' · ' + E(e.time) : '') + '</dd><dt>장소</dt><dd>' + E(e.place || '') + '</dd>' +
          '<dt>회사</dt><dd><b>' + E(e.to) + '</b></dd><dt>담당자</dt><dd>' + (E(e.ref || (j && j.clientName) || '') || '<span class="muted">없음</span>') + '</dd>' +
          '<dt>연락처</dt><dd>' + (function () { var t = e.tel || (j && j.clientTel) || '', m = e.mail || (j && j.clientEmail) || ''; return (t ? '<a href="tel:' + E(t.replace(/[^0-9+]/g, '')) + '">' + E(t) + '</a>' : '') + (t && m ? ' · ' : '') + (m ? '<a href="mailto:' + E(m) + '">' + E(m) + '</a>' : '') || '<span class="muted">없음 · [수정]에서 넣을 수 있어요</span>'; })() + '</dd>' +
          '<dt>내역</dt><dd>' + (e.items || []).map(function (it) { return E(it.n) + ' · ' + E(it.d || '') + ' · ' + it.q + (it.u || '') + ' × ' + I.won(+it.p) + ' = <b>' + I.won(it.q * it.p) + '</b>'; }).join('<br>') + '</dd></dl>' +
          '<div class="iq-f">' + (j ? '' : '<button class="btn btn-y btn-s" data-es2="' + e.id + '"><i data-lucide="calendar-plus"></i>스케줄에 넣기</button>') + '<button class="btn btn-o btn-s" data-ev="' + e.id + '"><i data-lucide="eye"></i>견적서 보기·인쇄</button><button class="btn btn-o btn-s" data-ee="' + e.id + '"><i data-lucide="pencil"></i>수정</button>' + (j ? '<a class="btn btn-o btn-s" href="jobs.html#' + j.id + '"><i data-lucide="megaphone"></i>연결된 행사 · ' + I.badge(I.JOB_STATE, j.status) + '</a>' : '') + '<button class="btn btn-o btn-s" data-ed="' + e.id + '" style="margin-left:auto;color:#d33">삭제</button></div></div>';
      }).join('') : '<div class="card empty-s"><i data-lucide="' + (qv ? 'search-x' : 'file-text') + '"></i>' + (qv ? '\'' + E(qv) + '\'에 맞는 견적서가 없어요.' : '저장한 견적서가 없어요.') + '</div>';
      I.icons();
    }
    if ($('#esQ')) $('#esQ').addEventListener('input', render);
    /* 보기 방식: 리스트형 · 그리드형 (이 브라우저에 기억) */
    var setVw = function (v, init) { vw = v === 'grid' ? 'grid' : 'list'; if (!init) render(); $$('.vw-b').forEach(function (b) { var on = b.dataset.vw === vw; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); }); try { localStorage.setItem('iux-es-view', vw); } catch (err) {} };
    $$('.vw-b').forEach(function (b) { b.addEventListener('click', function () { setVw(b.dataset.vw); }); });
    setVw(vw, true);
    function view(e) {
      var sum = sumOf(e), vat = e.vat === 'inc' ? 0 : Math.round(sum * 0.1);
      var st = db().settings.est || {};
      var html = '<style>' + window.IUX_EST_CSS + '</style><div style="overflow-x:auto">' + window.IUX_EST_DOC(e, { phone: I.phone, seal: st.seal, addr: st.addr, bank: st.bank }) + '</div>';
      I.modal('<div class="mh"><h3>견적서</h3><button class="x" data-close aria-label="닫기"><i data-lucide="x"></i></button></div>' + html +
        '<div class="mf"><button class="btn btn-o" data-close>닫기</button><button class="btn btn-y" id="esPrint"><i data-lucide="printer"></i>인쇄·PDF</button></div>', function (m) {
        m.querySelector('.modal-card').classList.add('wide'); I.icons();
        $('#esPrint', m).onclick = function () { var w = window.open('', '_blank'); if (!w) { I.toast('팝업이 막혀 있어요. 팝업을 허용해 주세요.'); return; } w.document.write('<!doctype html><html><head><meta charset="utf-8"><title>견적서 ' + E(e.to) + '</title><link rel="stylesheet" href="' + location.href.replace(/[^/]*$/, '') + 'css/admin.css"></head><body style="background:#fff;padding:24px;margin:0">' + html + '<script>setTimeout(function(){print()},400)<\/script></body></html>'); w.document.close(); };
      });
    }
    function edit(e) {
      var isNew = !e; e = e || { id: 'e' + Date.now().toString(36), no: 'IUX-' + I.today.replace(/-/g, '') + '-01', at: I.today, to: '', ref: '', title: '', start: '', end: '', time: '', place: '', vat: 'sep', items: [{ n: '', d: '', q: 1, u: '명', p: 0 }], notes: '' };
      var row = function (it, i) { return '<div class="es-row" data-i="' + i + '"><input class="inp" data-k="n" placeholder="품목" value="' + E(it.n) + '"><input class="inp" data-k="d" placeholder="내용 (예: 작가 2명 · 5시간)" value="' + E(it.d || '') + '"><input class="inp" data-k="q" type="number" min="0" value="' + it.q + '"><input class="inp" data-k="u" placeholder="단위" value="' + E(it.u || '') + '"><input class="inp" data-k="p" type="number" min="0" step="1000" value="' + it.p + '"><button type="button" class="x" data-rm="' + i + '" aria-label="줄 삭제">×</button></div>'; };
      I.modal('<div class="mh"><h3>' + (isNew ? '견적서 추가' : '견적서 수정') + '</h3><button class="x" data-close aria-label="닫기"><i data-lucide="x"></i></button></div><form class="form" id="esF">' +
        '<div class="f3"><div class="fld"><label>수신 (고객사)<i>*</i></label><input class="inp" id="es_to" required value="' + E(e.to) + '"></div><div class="fld"><label>참조</label><input class="inp" id="es_ref" value="' + E(e.ref || '') + '"></div><div class="fld"><label>견적일</label><input class="inp" id="es_at" type="date" value="' + E(e.at) + '"></div></div>' +
        '<div class="f2"><div class="fld"><label>연락처 (전화)</label><input class="inp" id="es_tel" inputmode="tel" placeholder="010-0000-0000" value="' + E(e.tel || '') + '"></div><div class="fld"><label>메일</label><input class="inp" id="es_mail" type="email" placeholder="name@company.com" value="' + E(e.mail || '') + '"></div></div>' +
        '<div class="f2"><div class="fld"><label>행사명</label><input class="inp" id="es_t" value="' + E(e.title || '') + '"></div><div class="fld"><label>견적 번호</label><input class="inp" id="es_no" value="' + E(e.no || '') + '"></div></div>' +
        '<div class="f3"><div class="fld"><label>행사 시작일</label><input class="inp" id="es_d1" type="date" value="' + E(e.start || '') + '"></div><div class="fld"><label>종료일</label><input class="inp" id="es_d2" type="date" value="' + E(e.end || '') + '"></div><div class="fld"><label>시간</label><input class="inp" id="es_tm" value="' + E(e.time || '') + '"></div></div>' +
        '<div class="fld"><label>장소</label><input class="inp" id="es_p" value="' + E(e.place || '') + '"></div>' +
        '<div class="fld"><span class="lb">견적 내역 <small class="muted">품목 · 내용 · 수량 · 단위 · 단가</small></span><div id="esRows">' + e.items.map(row).join('') + '</div><button type="button" class="btn btn-o btn-s" id="esAdd" style="margin-top:6px">+ 줄 추가</button></div>' +
        '<div class="fld"><span class="lb">부가세</span><div class="togs"><label class="tog"><input type="radio" name="es_v" value="sep"' + (e.vat !== 'inc' ? ' checked' : '') + '><span>별도</span></label><label class="tog"><input type="radio" name="es_v" value="inc"' + (e.vat === 'inc' ? ' checked' : '') + '><span>포함</span></label></div></div>' +
        '<div class="fld"><label>특기사항 <small class="muted">한 줄에 하나씩</small></label><textarea class="inp" id="es_n" rows="5">' + E(e.notes || '') + '</textarea></div>' +
        '<div class="mf"><button type="button" class="btn btn-o" data-close>취소</button><button class="btn btn-y" type="submit"><i data-lucide="check"></i>저장</button></div></form>', function (m, close) {
        m.querySelector('.modal-card').classList.add('wide'); I.icons();
        var read = function () { return $$('.es-row', m).map(function (r) { var g = function (k) { return r.querySelector('[data-k=' + k + ']').value; }; return { n: g('n').trim(), d: g('d').trim(), q: +g('q') || 0, u: g('u').trim(), p: +g('p') || 0 }; }); };
        $('#esAdd', m).onclick = function () { var it = read(); it.push({ n: '', d: '', q: 1, u: '명', p: 0 }); $('#esRows', m).innerHTML = it.map(row).join(''); };
        $('#esRows', m).addEventListener('click', function (ev) { var b = ev.target.closest('[data-rm]'); if (!b) return; var it = read(); it.splice(+b.dataset.rm, 1); if (!it.length) it.push({ n: '', d: '', q: 1, u: '명', p: 0 }); $('#esRows', m).innerHTML = it.map(row).join(''); });
        $('#esF', m).onsubmit = function (ev) {
          ev.preventDefault();
          e.to = $('#es_to', m).value.trim(); e.ref = $('#es_ref', m).value.trim(); e.tel = $('#es_tel', m).value.trim(); e.mail = $('#es_mail', m).value.trim(); e.at = $('#es_at', m).value || I.today; e.title = $('#es_t', m).value.trim(); e.no = $('#es_no', m).value.trim();
          e.start = $('#es_d1', m).value; e.end = $('#es_d2', m).value || e.start; e.time = $('#es_tm', m).value.trim(); e.place = $('#es_p', m).value.trim();
          e.items = read().filter(function (x) { return x.n || x.p; }); e.vat = $('input[name=es_v]:checked', m).value; e.notes = $('#es_n', m).value;
          if (isNew) db().estimates.push(e);
          I.save(); close(); render(); I.toast('견적서를 저장했어요.');
        };
      });
    }
    /* 견적서 → 스케줄 '대기' 일정으로 자동 등록 */
    var REG = [[/서울/, '서울'], [/인천/, '인천'], [/의정부|고양|일산|파주|양주|동두천|포천|남양주|구리|김포|연천|가평/, '경기 북부'], [/경기|수원|성남|분당|용인|안양|부천|화성|평택|안산|시흥|광명|하남|오산|이천|군포|의왕|과천|안성|여주/, '경기 남부'],
      [/강원|춘천|원주|강릉|속초/, '강원'], [/충청|충북|충남|대전|세종|청주|천안|아산/, '충청·대전'], [/전라|전북|전남|광주|전주|여수|순천|목포/, '전라·광주'], [/경상|경북|경남|대구|포항|구미|창원|김해|진주|경주|울진|안동/, '경상·대구'], [/부산|울산/, '부산·울산'], [/제주/, '제주']];
    function toSchedule(e) {
      var d = db(), sk = [], needs = {};
      (e.items || []).forEach(function (it) {
        var txt = (it.n || '') + ' ' + (it.d || ''), k = (d.skills.filter(function (x) { return txt.indexOf(x.n) > -1 || txt.indexOf(x.n.split(' ')[0]) > -1; })[0] || {}).k;
        if (!k) return; var m = String(it.d || '').match(/작가\s*(\d+)\s*명/), n = m ? +m[1] : (/일/.test(it.u || '') ? 1 : (+it.q || 1));
        if (sk.indexOf(k) < 0) sk.push(k); needs[k] = (needs[k] || 0) + n;
      });
      if (!sk.length) sk = ['caricature'];
      var tm = (String(e.time || '').replace(/[\-–—〜～]/g, '~').match(/(\d{1,2}:\d{2})\s*~\s*(\d{1,2}:\d{2})(?![\s\S]*\d{1,2}:\d{2}\s*~)/) || []);
      var time = tm.length ? tm[1] + '~' + tm[2] : '';
      var hm = time.match(/(\d+):(\d+)~(\d+):(\d+)/), hours = hm ? Math.max(0.5, Math.round(((+hm[3] * 60 + +hm[4]) - (+hm[1] * 60 + +hm[2])) / 6) / 10) : 0;
      var region = (REG.filter(function (r) { return r[0].test(e.place || ''); })[0] || [0, '서울'])[1];
      var need = sk.reduce(function (s2, k) { return s2 + (needs[k] || 0); }, 0) || 1;
      var j = { id: 'j' + (Date.now() % 1e6), title: e.title || (e.to + ' ' + I.skill(sk[0]).n), client: e.to, clientName: e.ref || '', clientTel: e.tel || '', clientEmail: e.mail || '',
        skill: sk[0], skills: sk, needs: needs, region: region, need: need, start: e.start, end: e.end || e.start, time: time, hours: hours, place: e.place || '',
        fee: sumOf(e), memo: (e.time && e.time !== time ? '시간: ' + e.time + '\n' : '') + (e.notes || ''), photoOk: false, status: 'hold', mode: 'direct', src: 'schedule', posted: I.stamp(), deadline: '', apps: [], estimate: e.id };
      if (!j.start) { I.toast('견적서에 행사 날짜가 없어요. [수정]에서 행사 시작일을 넣어 주세요.'); return; }
      d.jobs.push(j); I.hist(j, 'state', '견적서(' + (e.no || e.to) + ')에서 대기로 등록');
      I.save(); I.toast('스케줄에 대기로 넣었어요. 달력으로 이동해요.');
      location.href = 'schedule.html#' + j.id;
    }
    $('#esNew').onclick = function () { edit(null); };
    $('#esList').addEventListener('click', function (ev) {
      var v = ev.target.closest('[data-ev]'), ed = ev.target.closest('[data-ee]'), dl = ev.target.closest('[data-ed]'), f = function (id) { return db().estimates.filter(function (x) { return x.id === id; })[0]; };
      var s2 = ev.target.closest('[data-es2]'); if (s2) { toSchedule(f(s2.dataset.es2)); return; }
      if (v) view(f(v.dataset.ev)); if (ed) edit(f(ed.dataset.ee));
      if (dl) { var e = f(dl.dataset.ed); I.modal('<div class="mh"><h3>견적서를 지울까요?</h3><button class="x" data-close aria-label="닫기"><i data-lucide="x"></i></button></div><p><b>' + E(e.to) + '</b> · ' + E(e.no || '') + '</p><div class="mf"><button class="btn btn-y" data-close>아니요</button><button class="btn btn-o" id="esDel" style="color:#d33">삭제</button></div>', function (m, close) { $('#esDel', m).onclick = function () { db().estimates = db().estimates.filter(function (x) { return x !== e; }); I.save(); close(); render(); I.toast('견적서를 지웠어요.'); }; }); }
    });
    render();
  }


  /* =========================================================
     유입 분석: 홈페이지 방문 (유입 경로·기기·지역·페이지)
     ========================================================= */
  function visits() {
    var server = window.__IUX_MODE === 'admin', days = 30, cache = {};
    var P = [[1, '오늘'], [7, '최근 7일'], [30, '최근 30일'], [90, '최근 90일']];
    var DEV = { mobile: ['smartphone', '모바일'], tablet: ['tablet', '태블릿'], pc: ['monitor', 'PC'] };
    var SRC_IC = { '네이버 검색': 'search', '네이버 광고': 'badge-dollar-sign', '네이버 블로그': 'pen-line', '네이버 카페': 'coffee', '구글': 'search', '카카오톡': 'message-circle', '인스타그램': 'instagram', '직접 방문': 'mouse-pointer-click', '페이스북': 'facebook', '유튜브': 'youtube' };
    var PG = { '/': '메인', '/index.html': '메인', '/quote.html': '견적 문의', '/faq.html': '자주 묻는 질문', '/about.html': '회사 소개', '/artists.html': '작가 소개', '/event.html': '프로그램', '/review.html': '후기' };
    var pct = function (n, t) { return t ? Math.round(n / t * 100) : 0; };
    var mmss = function (ms) { var s = Math.round(ms / 1000); return s < 60 ? s + '초' : Math.floor(s / 60) + '분 ' + (s % 60) + '초'; };
    var pname = function (p, t) { return PG[p] || (t ? String(t).split(/[|—·-]/)[0].trim() : '') || p; };

    function sample(dn) {
      var rnd = (function () { var x = 7; return function () { x = (x * 16807) % 2147483647; return x / 2147483647; }; })();
      var daily = [], t = new Date(); for (var i = dn - 1; i >= 0; i--) { var d = new Date(t.getTime() - i * 86400e3), v = 8 + Math.round(rnd() * 22); daily.push([d.toISOString().slice(0, 10), v, v + Math.round(rnd() * 5), v * 2 + Math.round(rnd() * 10)]); }
      var tv = daily.reduce(function (a, x) { return a + x[1]; }, 0), ts = daily.reduce(function (a, x) { return a + x[2]; }, 0), tp = daily.reduce(function (a, x) { return a + x[3]; }, 0);
      var sp = function (arr) { var w = arr.reduce(function (a, x) { return a + x[1]; }, 0); return arr.map(function (x) { return [x[0], Math.round(ts * x[1] / w)]; }); };
      return { demo: true, days: dn, kpi: { visitors: tv, sessions: ts, views: tp, avgDur: 74000, bounce: 58, inquiries: Math.max(1, Math.round(ts / 60)), inquiriesAll: Math.max(1, Math.round(ts / 50)) }, daily: daily,
        source: sp([['네이버 검색', 38], ['직접 방문', 22], ['네이버 블로그', 14], ['카카오톡', 11], ['네이버 광고', 6], ['구글', 4], ['인스타그램', 3], ['기타 사이트', 2]]),
        device: sp([['mobile', 62], ['pc', 34], ['tablet', 4]]), os: sp([['Android', 40], ['Windows', 32], ['iOS', 24], ['macOS', 4]]), browser: sp([['네이버 앱', 30], ['Chrome', 28], ['카카오톡', 14], ['Safari', 12], ['Samsung Internet', 8], ['Whale', 5], ['Edge', 3]]),
        region: sp([['경기', 34], ['서울', 30], ['인천', 8], ['부산', 5], ['대구', 4], ['충남', 4], ['경북', 3], ['대전', 3], ['경남', 3], ['전남', 2]]), city: sp([['서울', 30], ['성남', 6], ['수원', 5], ['인천', 8], ['과천', 3], ['고양', 4], ['용인', 4]]), geoSessions: ts,
        pages: [['/', '메인', Math.round(tp * .35)], ['/quote.html', '견적 문의', Math.round(tp * .12)], ['/event-caricature.html', '캐리커처 출장 이벤트', Math.round(tp * .1)], ['/faq.html', '자주 묻는 질문', Math.round(tp * .07)], ['/event-facepainting.html', '페이스페인팅 출장 이벤트', Math.round(tp * .06)]],
        landing: [['/', '메인', Math.round(ts * .55)], ['/event-caricature.html', '캐리커처 출장 이벤트', Math.round(ts * .15)], ['/news-story-01.html', '현장 이야기', Math.round(ts * .08)]],
        refs: [['m.search.naver.com', Math.round(ts * .26)], ['search.naver.com', Math.round(ts * .12)], ['blog.naver.com', Math.round(ts * .1)], ['m.blog.naver.com', Math.round(ts * .05)], ['google.com', Math.round(ts * .04)]],
        keywords: [], utm: [], hours: [0, 0, 0, 0, 0, 1, 2, 4, 8, 14, 16, 15, 11, 13, 15, 14, 12, 9, 7, 8, 9, 7, 4, 2],
        recent: [{ at: new Date().toISOString(), source: '네이버 검색', ref: 'm.search.naver.com', device: 'mobile', os: 'Android', browser: '네이버 앱', region: '경기', city: '성남', land: '/', pages: 4, dur: 182000 }, { at: new Date(Date.now() - 3600e3).toISOString(), source: '카카오톡', ref: '', device: 'mobile', os: 'iOS', browser: '카카오톡', region: '서울', city: '서울', land: '/quote.html', pages: 2, dur: 64000 }] };
    }
    function load() {
      if (cache[days]) return Promise.resolve(cache[days]);
      if (!server) return Promise.resolve(cache[days] = sample(days));
      return fetch('/api/admin/visits?days=' + days, { cache: 'no-store', credentials: 'same-origin' }).then(function (r) { return r.json(); }).then(function (o) { if (o.error) throw new Error(o.error); return (cache[days] = o); });
    }
    var hb = function (arr, total, name) {
      var max = Math.max.apply(null, arr.map(function (x) { return x[1]; }).concat([1]));
      return arr.length ? arr.map(function (x) { return '<div class="hbar vs-hb"><span title="' + E(x[0]) + '">' + (name ? name(x[0]) : E(x[0])) + '</span><span class="tr"><i style="width:' + (x[1] / max * 100) + '%"></i></span><span class="r">' + x[1] + '<small> · ' + pct(x[1], total) + '%</small></span></div>'; }).join('') : '<p class="muted" style="padding:8px 0">아직 기록이 없어요.</p>';
    };
    function render(o) {
      var K = o.kpi, T = K.sessions;
      var srcIc = function (n) { return '<i data-lucide="' + (SRC_IC[n] || 'globe') + '" class="vs-ic"></i>' + E(n); };
      var maxD = Math.max.apply(null, o.daily.map(function (x) { return x[1]; }).concat([1]));
      var showLbl = o.daily.length <= 31 ? (o.daily.length > 14 ? 5 : 1) : 15;
      var dev = ['mobile', 'tablet', 'pc'].map(function (k) { var x = o.device.filter(function (d) { return d[0] === k; })[0]; return [k, x ? x[1] : 0]; });
      var dT = dev.reduce(function (a, x) { return a + x[1]; }, 0);
      var maxH = Math.max.apply(null, o.hours.concat([1]));
      var top3 = o.source.slice(0, 3).map(function (x) { return E(x[0]) + ' ' + pct(x[1], T) + '%'; }).join(' · ');
      $('#vsBody').innerHTML =
        (o.demo ? '<p class="demo"><i data-lucide="info"></i><span>미리보기라 <b>예시 숫자</b>예요. 운영 사이트(art.iux.kr/admin)에서는 실제 방문 기록이 보여요.</span></p>' : '') +
        '<div class="grid g4">' +
          '<div class="card kpi"><p class="k"><i data-lucide="users"></i>방문자</p><p class="v">' + K.visitors.toLocaleString() + '<small>명</small></p><p class="s">같은 기기는 한 명으로 셈</p></div>' +
          '<div class="card kpi"><p class="k"><i data-lucide="log-in"></i>방문 수</p><p class="v">' + K.sessions.toLocaleString() + '<small>회</small></p><p class="s">페이지뷰 ' + K.views.toLocaleString() + ' · 1회 평균 ' + (T ? (K.views / T).toFixed(1) : 0) + '쪽</p></div>' +
          '<div class="card kpi"><p class="k"><i data-lucide="timer"></i>평균 머문 시간</p><p class="v" style="font-size:24px">' + mmss(K.avgDur) + '</p><p class="s">한 쪽만 보고 나감 ' + K.bounce + '%</p></div>' +
          '<div class="card kpi"><p class="k"><i data-lucide="inbox"></i>견적 문의</p><p class="v">' + K.inquiries + '<small>건</small></p><p class="s">방문 100회당 ' + (T ? (K.inquiries / T * 100).toFixed(1) : 0) + '건' + (K.inquiriesAll > K.inquiries ? ' · 다른 문의 ' + (K.inquiriesAll - K.inquiries) + '건' : '') + '</p></div>' +
        '</div>' +
        '<div class="card" style="margin-top:16px"><div class="vs-h"><h2><i data-lucide="bar-chart-3"></i>날짜별 방문자</h2><small class="muted">' + E(o.daily.length ? o.daily[0][0] + ' ~ ' + o.daily[o.daily.length - 1][0] : '') + (top3 ? ' · 많이 들어온 곳: ' + top3 : '') + '</small></div>' +
          '<div class="vs-days">' + o.daily.map(function (x, i) { return '<div class="vs-day" title="' + x[0] + ' · 방문자 ' + x[1] + '명 · 방문 ' + x[2] + '회 · 페이지뷰 ' + x[3] + '"><b>' + (x[1] || '') + '</b><i style="height:' + Math.max(2, x[1] / maxD * 100) + '%"></i><small>' + (i % showLbl === 0 || i === o.daily.length - 1 ? x[0].slice(5).replace('-', '/') : '') + '</small></div>'; }).join('') + '</div></div>' +
        '<div class="grid g21" style="margin-top:16px">' +
          '<div class="card"><h2><i data-lucide="route"></i>유입 경로 <small class="muted">방문 수 기준</small></h2><div style="margin-top:10px">' + hb(o.source, T, srcIc) + '</div></div>' +
          '<div class="card"><h2><i data-lucide="monitor-smartphone"></i>기기</h2>' +
            '<div class="vs-dev">' + dev.map(function (x) { return '<div><i data-lucide="' + DEV[x[0]][0] + '"></i><b>' + pct(x[1], dT) + '%</b><small>' + DEV[x[0]][1] + ' ' + x[1] + '회</small></div>'; }).join('') + '</div>' +
            '<div class="vs-stack">' + dev.map(function (x) { return x[1] ? '<i class="d-' + x[0] + '" style="width:' + pct(x[1], dT) + '%"></i>' : ''; }).join('') + '</div>' +
            '<p class="sec-t" style="margin:16px 0 4px">브라우저·앱</p>' + hb(o.browser.slice(0, 6), T) +
            '<p class="sec-t" style="margin:12px 0 4px">운영체제</p>' + hb(o.os.slice(0, 5), T) + '</div>' +
        '</div>' +
        '<div class="grid g2" style="margin-top:16px">' +
          '<div class="card"><h2><i data-lucide="map-pin"></i>지역 (시·도)</h2>' + (o.geoSessions < T ? '<p class="muted" style="font-size:12px;margin-top:4px">지역은 ' + E(o.regionFrom || '') + '부터 기록해요. 그 전 방문 ' + (T - o.geoSessions) + '회는 빠져 있어요. 휴대폰은 통신사 위치라 실제와 다를 수 있어요.</p>' : '<p class="muted" style="font-size:12px;margin-top:4px">접속 위치 기준이라 대략이에요. 휴대폰은 통신사 위치로 잡힐 수 있어요.</p>') + '<div style="margin-top:8px">' + hb(o.region, o.geoSessions) + '</div></div>' +
          '<div class="card"><h2><i data-lucide="building-2"></i>도시</h2><div style="margin-top:10px">' + hb(o.city.slice(0, 10), o.geoSessions) + '</div></div>' +
        '</div>' +
        '<div class="grid g2" style="margin-top:16px">' +
          '<div class="card"><h2><i data-lucide="file-text"></i>많이 본 페이지</h2><div style="margin-top:10px">' + hb(o.pages.map(function (x) { return [pname(x[0], x[1]) + '|' + x[0], x[2]]; }), K.views, function (k) { var a = k.split('|'); return '<a href="' + E(a[1]) + '" target="_blank" rel="noopener">' + E(a[0]) + '</a>'; }) + '</div></div>' +
          '<div class="card"><h2><i data-lucide="door-open"></i>처음 들어온 페이지</h2><div style="margin-top:10px">' + hb(o.landing.map(function (x) { return [pname(x[0], x[1]) + '|' + x[0], x[2]]; }), T, function (k) { var a = k.split('|'); return '<a href="' + E(a[1]) + '" target="_blank" rel="noopener">' + E(a[0]) + '</a>'; }) + '</div></div>' +
        '</div>' +
        '<div class="grid g2" style="margin-top:16px">' +
          '<div class="card"><h2><i data-lucide="link"></i>들어온 사이트 주소</h2><div style="margin-top:10px">' + hb(o.refs, T) + '</div>' +
            (o.keywords.length ? '<p class="sec-t" style="margin:12px 0 4px">검색어</p>' + hb(o.keywords, T) : '<p class="muted" style="font-size:12px;margin-top:8px">검색어는 네이버·구글이 대부분 넘겨주지 않아요. 네이버 서치어드바이저에서 볼 수 있어요.</p>') +
            (o.utm.length ? '<p class="sec-t" style="margin:12px 0 4px">홍보 링크(UTM)</p>' + hb(o.utm, T) : '') + '</div>' +
          '<div class="card"><h2><i data-lucide="clock"></i>시간대 <small class="muted">방문 수</small></h2><div class="vs-hrs">' + o.hours.map(function (n, h) { return '<div title="' + h + '시 · ' + n + '회"><i style="height:' + Math.max(2, n / maxH * 100) + '%"></i><small>' + (h % 3 === 0 ? h : '') + '</small></div>'; }).join('') + '</div>' +
            '<p class="muted" style="font-size:12px;margin-top:8px">가장 많은 시간: ' + (function () { var m = o.hours.indexOf(Math.max.apply(null, o.hours)); return Math.max.apply(null, o.hours) ? m + '시~' + (m + 1) + '시' : '-'; })() + '</p></div>' +
        '</div>' +
        '<h2 style="font-size:16px;margin:28px 0 12px">최근 방문</h2>' +
        '<div class="tbl-wrap"><table class="tbl" style="min-width:720px"><thead><tr><th>시각</th><th>유입 경로</th><th>기기</th><th>지역</th><th>처음 본 페이지</th><th class="r">본 쪽수</th><th class="r">머문 시간</th></tr></thead><tbody>' +
          (o.recent.length ? o.recent.map(function (x) { var t = new Date(x.at), tt = ('0' + (t.getMonth() + 1)).slice(-2) + '/' + ('0' + t.getDate()).slice(-2) + ' ' + ('0' + t.getHours()).slice(-2) + ':' + ('0' + t.getMinutes()).slice(-2);
            return '<tr><td class="num">' + tt + '</td><td><b>' + E(x.source) + '</b>' + (x.ref ? '<br><small class="muted">' + E(x.ref) + '</small>' : '') + '</td><td>' + (DEV[x.device] || ['', x.device])[1] + '<br><small class="muted">' + E([x.os, x.browser].filter(Boolean).join(' · ')) + '</small></td><td>' + E([x.region, x.city && x.city !== x.region ? x.city : ''].filter(Boolean).join(' ') || '-') + '</td><td>' + E(pname(x.land, '')) + '<br><small class="muted">' + E(x.land) + '</small></td><td class="r">' + x.pages + '</td><td class="r">' + (x.dur ? mmss(x.dur) : '-') + '</td></tr>'; }).join('') : '<tr><td colspan="7" class="muted" style="text-align:center;padding:24px">아직 기록이 없어요.</td></tr>') +
        '</tbody></table></div>' +
        '<p class="note">· 방문자는 같은 휴대폰·컴퓨터 브라우저를 한 명으로 세요. 30분 넘게 쉬었다 다시 오면 새 방문으로 세요.<br>· 관리자 화면을 연 브라우저는 집계에서 빠져요 (내 방문 제외).' + (o.legacy ? '<br>· ' + E(o.regionFrom || '') + ' 전 기록은 studio(IUX Cloud) 방문 통계에서 가져왔어요. 이때는 사람 번호가 없어 기기·브라우저·화면 크기가 같으면 한 사람으로 셌고(대략), 내 방문도 섞여 있을 수 있어요.' : '') + '</p>';
      I.icons();
    }
    function draw() {
      $('#vsTabs').innerHTML = P.map(function (p) { return '<button class="tab' + (days === p[0] ? ' on' : '') + '" data-d="' + p[0] + '">' + p[1] + '</button>'; }).join('');
      load().then(render).catch(function (e) { $('#vsBody').innerHTML = '<div class="card empty-s"><i data-lucide="alert-triangle"></i>불러오지 못했어요. ' + E(e.message || '') + '</div>'; I.icons(); });
    }
    $('#vsTabs').addEventListener('click', function (e) { var b = e.target.closest('[data-d]'); if (!b) return; days = +b.dataset.d; draw(); });
    draw();
  }

  var PAGES = { visits: visits, estimates: estimates, inquiries: inquiries, schedule: schedule, reports: reports, photos: photos, dashboard: dashboard, jobs: jobs, artists: artists, notify: notify, settlement: settlement, stats: stats, settings: settings };
  if (PAGES[page]) PAGES[page]();
  sideCounts();
  I.icons();
})();
