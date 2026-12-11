/* IUX ART 작가 등록·작가 포털 (시안용 간단 스크립트) */
(function () {
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return [].slice.call((c || document).querySelectorAll(s)); };
  var I = IUX, db = function () { return I.db; }, E = I.esc;
  var page = document.body.dataset.page;
  var thisYear = new Date().getFullYear();

  /* =========================================================
     작가 등록
     ========================================================= */
  function register() {
    var d = db(), files = [];
    /* 기술: 선택하면 시작 연도 칸이 열리고 연차를 바로 계산 */
    $('#skills').innerHTML = d.skills.map(function (s) {
      var yrs = ''; for (var y = thisYear; y >= thisYear - 40; y--) yrs += '<option value="' + y + '">' + y + '년부터</option>';
      return '<div class="skrow" data-k="' + s.k + '"><label class="tog"><input type="checkbox" name="sk" value="' + s.k + '"><span>' + s.n + '</span></label>' +
        '<span class="since" hidden><select class="sel" aria-label="' + s.n + ' 시작 연도">' + yrs + '</select><b class="yr">1년차</b></span></div>';
    }).join('');
    $$('.skrow').forEach(function (row) {
      var cb = $('input', row), sp = $('.since', row), sel = $('select', row), yr = $('.yr', row);
      var upd = function () { yr.textContent = I.years(+sel.value) + '년차'; };
      cb.onchange = function () { sp.hidden = !cb.checked; row.classList.toggle('on', cb.checked); };
      sel.onchange = upd; sel.value = thisYear - 2; upd();
    });
    $('#regions').innerHTML = d.regions.map(function (r) { return '<label class="tog"><input type="checkbox" name="rg" value="' + r + '"><span>' + r + '</span></label>'; }).join('');

    var birth = $('#r_birth');
    birth.max = I.today;
    birth.oninput = function () { $('#ageOut').textContent = birth.value ? '만 ' + I.age(birth.value) + '세' : ''; };

    /* 포트폴리오 미리보기 */
    var fin = $('#r_files'), grid = $('#pf');
    function drawPf() {
      grid.innerHTML = files.map(function (f, i) { return '<figure><img src="' + f.url + '" alt="포트폴리오 ' + (i + 1) + '"><button type="button" data-rm="' + i + '" aria-label="삭제">×</button></figure>'; }).join('') +
        (files.length < 12 ? '<label class="add" for="r_files"><i data-lucide="image-plus"></i><span>사진 추가<br><small>끌어다 놓아도 돼요 · ' + files.length + ' / 12</small></span></label>' : '');
      I.icons();
    }
    function addFiles(list) {
      var room = 12 - files.length;
      if (list.length > room) I.toast(room > 0 ? '사진은 12장까지예요. 앞의 ' + room + '장만 넣었어요.' : '사진은 12장까지 올릴 수 있어요.');
      list.slice(0, Math.max(0, room)).forEach(function (f) {
        if (!/^image\//.test(f.type)) return;
        files.push({ name: f.name, url: URL.createObjectURL(f), file: f });
      });
      drawPf();
    }
    fin.onchange = function () { addFiles([].slice.call(fin.files)); fin.value = ''; };
    I.dropzone(grid.closest('.card'), addFiles);
    grid.addEventListener('click', function (e) { var b = e.target.closest('[data-rm]'); if (b) { files.splice(+b.dataset.rm, 1); drawPf(); } });
    drawPf();

    $$('input[name=tax]').forEach(function (r) { r.onchange = function () { $('#taxNote').textContent = $('input[name=tax]:checked').value === 'business' ? '개인사업자는 행사 후 세금계산서를 발행해 주시면 전액 지급합니다.' : '프리랜서는 사업소득 3.3%를 원천징수한 뒤 지급하고, 다음 해 5월 종합소득세 신고 때 정산됩니다.'; }; });

    $('#regForm').onsubmit = function (e) {
      e.preventDefault();
      var f = e.target;
      var sk = $$('.skrow').filter(function (r) { return $('input', r).checked; }).map(function (r) { return { k: r.dataset.k, since: +$('select', r).value }; });
      var rg = $$('input[name=rg]:checked').map(function (c) { return c.value; });
      if (!sk.length) { I.toast('보유 기술을 1개 이상 골라 주세요.'); $('#skills').scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
      if (!rg.length) { I.toast('활동 지역을 1곳 이상 골라 주세요.'); $('#regions').scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
      if (!f.checkValidity()) { f.reportValidity(); return; }
      var acc = $('#r_acc').value.replace(/\D/g, '');
      var a = { id: 'a' + (Date.now() % 1e7), name: $('#r_name').value.trim(), birth: birth.value, phone: $('#r_phone').value.trim(), email: $('#r_email').value.trim(),
        regions: rg, skills: sk, status: 'pending', rating: 0, tax: $('input[name=tax]:checked').value, bank: $('#r_bank').value, account: '****-**-' + acc.slice(-4),
        kakao: $('#r_k').checked, mail: $('#r_m').checked, joined: I.today, bio: $('#r_bio').value.trim() || '자기소개를 아직 쓰지 않았어요.', portfolio: [], localFiles: files.length };
      var done = function () {
        f.hidden = true;
      $('#regDone').hidden = false;
      $('#doneName').textContent = a.name;
      $('#doneSkills').innerHTML = I.skillChips(a);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      };
      var pw = $('#r_pw') ? $('#r_pw').value : '';
      if ($('#r_pw2') && pw !== $('#r_pw2').value) { I.toast('비밀번호 확인이 일치하지 않아요.'); $('#r_pw2').focus(); return; }
      /* 서버가 있으면 계정을 만들고, 없으면(정적 시안) 브라우저에만 저장 */
      var btn = f.querySelector('[type=submit]'); if (btn) btn.disabled = true;
      Promise.all(files.map(function (x) { return shrinkFile(x.file); })).then(function (pf) {
        return fetch('/api/auth/signup-artist', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ artist: a, password: pw, account: acc, portfolio: pf.filter(Boolean) }) });
      }).then(function (res) {
        if (res.status === 404 || res.status === 405) { db().artists.push(a); I.save(); try { localStorage.setItem('iuxart-me', a.id); } catch (err) {} done(); return; }
        return res.json().then(function (o) { if (!res.ok) throw new Error(o.error || '등록하지 못했어요.'); done(); if (o.warn) setTimeout(function () { I.toast(o.warn); }, 600); });
      }).catch(function (err) { I.toast(err.message || '등록하지 못했어요. 잠시 뒤 다시 시도해 주세요.'); }).then(function () { if (btn) btn.disabled = false; });
    };
    function shrinkFile(file) {
      return new Promise(function (res) {
        if (!file) return res(null);
        var r = new FileReader();
        r.onload = function () { var im = new Image(); im.onload = function () { var k = Math.min(1, 1000 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); res(c.toDataURL('image/jpeg', .74)); }; im.onerror = function () { res(null); }; im.src = r.result; };
        r.readAsDataURL(file);
      });
    }
  }

  /* =========================================================
     작가 포털
     ========================================================= */
  function portal() {
    var me = null, tab = 'jobs';
    try { me = localStorage.getItem('iuxart-me'); } catch (e) {}
    // 시안 확인용: artist/index.html?a=a3 처럼 주소로 작가 전환 (실서비스는 로그인한 본인)
    var kk = (location.search.match(/[?&]kakao=(\w+)/) || [])[1];
    if (kk) setTimeout(function () { I.toast(kk === 'linked' ? '카카오 계정을 연결했어요. 다음부터 카카오로 로그인할 수 있어요.' : kk === 'taken' ? '이미 다른 작가 계정에 연결된 카카오 계정이에요.' : '카카오 연결에 실패했어요. 다시 시도해 주세요.'); }, 300);
    var qa = (location.search.match(/[?&]a=([\w-]+)/) || [])[1];
    if (window.__IUX_ME) { me = window.__IUX_ME; qa = null; }
    if (qa) { me = qa; try { localStorage.setItem('iuxart-me', me); } catch (e) {} }
    function fillMe() {
      if (!me || !I.artist(me)) me = 'a1';
      var a = I.artist(me);
      $('#umAv').innerHTML = I.avatar(a); $('#umName').textContent = a.name + ' 작가님';
    }
    var um = $('#um'), umBtn = $('#umBtn'), umMenu = $('#umMenu');
    function umSet(o) { um.classList.toggle('open', o); umMenu.hidden = !o; umBtn.setAttribute('aria-expanded', o); }
    umBtn.onclick = function (e) { e.stopPropagation(); umSet(umMenu.hidden); };
    document.addEventListener('click', function (e) { if (!um.contains(e.target)) umSet(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') umSet(false); });
    umMenu.addEventListener('click', function (e) { var b = e.target.closest('[data-go]'); if (!b) return; tab = b.dataset.go; umSet(false); render(); $('#ptabs').scrollIntoView({ behavior: 'smooth', block: 'start' }); });

    function header() {
      var a = I.artist(me), rest = a.status === 'active' && I.isRest(a.id);
      var S = I.settlements().filter(function (r) { return r.artist.id === a.id; });
      var due = S.filter(function (r) { return r.state !== 'paid'; }).reduce(function (s, r) { return s + r.gross; }, 0);
      var up = I.selectedJobs(a.id).filter(function (j) { return j.status === 'confirmed'; }).length;
      $('#meCard').innerHTML = '<div class="prof"><label class="av-edit" title="프로필 사진 바꾸기">' + I.avatar(a, 'lg') + '<span class="av-cam" aria-hidden="true"><i data-lucide="camera"></i></span><input type="file" id="avFile" accept="image/*" aria-label="프로필 사진 바꾸기"></label><div><h2 style="font-size:20px">' + E(a.name) + ' 작가님 ' + (rest ? '<span class="badge st-rest">휴식 기간</span>' : I.badge(I.ART_STATE, a.status)) + '</h2><div class="chips" style="margin-top:6px">' + I.skillChips(a) + '</div></div></div>' +
        '<div class="mstat"><div><span>총 참여</span><b>' + I.count(a.id) + '회</b></div><div><span>예정 행사</span><b>' + up + '건</b></div><div><span>받을 정산</span><b>' + I.won(due) + '</b></div></div>';
      var avf = $('#avFile');
      if (avf) avf.onchange = function () {
        var f = this.files && this.files[0]; this.value = '';
        if (!f || !/^image\//.test(f.type)) return;
        var r = new FileReader();
        r.onload = function () {
          var im = new Image();
          im.onload = function () {
            /* 가운데를 정사각형으로 잘라 600px로 */
            var s = Math.min(im.width, im.height), c = document.createElement('canvas'), n = Math.min(600, s);
            c.width = c.height = n; c.getContext('2d').drawImage(im, (im.width - s) / 2, (im.height - s) / 2, s, s, 0, 0, n, n);
            a.photo = c.toDataURL('image/jpeg', .82); I.save(); fillMe(); render(); I.toast('프로필 사진을 바꿨어요.');
          };
          im.src = r.result;
        };
        r.readAsDataURL(f);
      };
      $('#restNote').hidden = !rest;
      if (rest) $('#restNote').innerHTML = '<i data-lucide="coffee"></i>최근 연속 ' + I.streak(a.id) + '회 참여하셨어요. 다른 작가에게도 기회를 나누기 위해 이번 공고 1회는 자동 선정에서 빠집니다. 신청은 할 수 있어요.';
      $('#pendNote').hidden = a.status !== 'pending';
      /* 행사 당일부터 30일 동안, 아직 현장 후기를 안 쓴 행사 */
      var fd = new Date(I.toDate(I.today) - 30 * 864e5), from = fd.getFullYear() + '-' + ('0' + (fd.getMonth() + 1)).slice(-2) + '-' + ('0' + fd.getDate()).slice(-2);
      var noPh = I.selectedJobs(a.id).filter(function (j) { return !j.hidden && j.start <= I.today && j.start >= from && !I.postOf(j.id, a.id); })
        .sort(function (x, y) { return x.start < y.start ? 1 : -1; });
      $('#photoNote').hidden = !noPh.length;
      if (noPh.length) $('#photoNote').innerHTML = '<p class="pn-h"><i data-lucide="camera"></i>현장 후기를 남겨 주세요. 사진과 분위기 몇 줄이면 돼요.</p>' +
        noPh.map(function (j) { return '<div class="pn-r"><span><b>' + E(j.title) + '</b><small>' + I.period(j) + (j.start === I.today ? ' · 오늘 행사' : '') + '</small></span><button class="btn btn-k btn-s" data-photo="' + j.id + '"><i data-lucide="camera"></i>현장 후기 올리기</button></div>'; }).join('');
      var needInfo = !I.hasTaxInfo(a) && I.selectedJobs(a.id).length;
      $('#infoNote').hidden = !needInfo;
      if (needInfo) $('#infoNote').innerHTML = '<i data-lucide="id-card"></i><span>선정을 축하드려요. 정산금을 받으려면 <b>정산 정보</b>를 등록해 주세요. 등록 전까지 지급이 보류됩니다.</span><button class="btn btn-k btn-s" data-goinfo style="margin-left:auto">지금 등록</button>';
    }

    function jobsTab() {
      var a = I.artist(me), mine = a.skills.map(function (s) { return s.k; });
      var open = db().jobs.filter(function (j) { return j.status === 'open'; }).sort(function (x, y) { return x.deadline < y.deadline ? -1 : 1; });
      var fit = function (j) { return I.jobSkills(j).some(function (k) { return mine.indexOf(k) > -1; }); };
      open.sort(function (x, y) { return fit(y) - fit(x); });
      return open.length ? '<div class="jobs">' + open.map(function (j) {
        var p = j.apps.filter(function (x) { return x.a === a.id; })[0], ok = fit(j);
        var near = a.regions.indexOf(j.region) > -1;
        var btn;
        if (a.status !== 'active') btn = '<button class="btn btn-o" disabled>승인 후 신청 가능</button>';
        else if (!ok) btn = '<button class="btn btn-o" disabled>보유 기술이 아니에요</button>';
        else if (p) btn = '<button class="btn btn-k" data-cancel="' + j.id + '"><i data-lucide="check"></i>신청 완료 · 취소</button>';
        else btn = '<button class="btn btn-y" data-apply="' + j.id + '"><i data-lucide="hand"></i>참석 신청</button>';
        var order = p ? j.apps.slice().sort(function (x, y) { return x.at < y.at ? -1 : 1; }).map(function (x) { return x.a; }).indexOf(a.id) + 1 : 0;
        return '<article class="job' + (ok ? '' : ' dim') + '"><div class="jt"><span class="badge ' + (j.mode === 'fcfs' ? 'st-open">선착순' : 'st-review">운영자 선정') + '</span>' + (near ? '<span class="badge st-ok">내 활동 지역</span>' : '') + '</div>' +
          '<h3>' + E(j.title) + '</h3><dl><dt>일정</dt><dd class="num">' + I.period(j) + ' · ' + j.time + '</dd><dt>장소</dt><dd>' + E(j.place) + '</dd><dt>항목</dt><dd>' + I.jobSkills(j).map(function (k) { return '<span class="chip' + (mine.indexOf(k) > -1 ? ' on' : '') + '" style="margin:0 4px 4px 0">' + I.skill(k).n + (k === 'caricature' ? (j.color ? ' 컬러' : ' 흑백') : '') + (j.needs && j.needs[k] ? ' <b>' + j.needs[k] + '명</b>' : '') + '</span>'; }).join('') + '</dd><dt>모집</dt><dd>총 ' + j.need + '명 · 현재 신청 ' + j.apps.length + '명</dd><dt>마감</dt><dd class="num">' + j.deadline + '</dd></dl>' +
          (p ? '<p class="mine">내 신청 순번 <b>' + order + '번째</b> · ' + p.at.slice(5) + '</p>' : '') + '<div class="jb">' + btn + '</div></article>';
      }).join('') + '</div>' : '<div class="card empty-s"><i data-lucide="inbox"></i>지금 모집 중인 공고가 없어요. 새 공고가 올라오면 알림톡으로 알려드려요.</div>';
    }
    /* 내 일정 달력: 확정·신청한 행사, 지원할 수 있는 모집 공고, 못 하는 날(불가일) — 날짜를 눌러 불가일 표시 */
    var sView = matchMedia('(max-width:720px)').matches ? 'list' : 'cal', sYm = I.today.slice(0, 7);
    var pad2 = function (n) { return (n < 10 ? '0' : '') + n; };
    function schedCal(a) {
      var y = +sYm.slice(0, 4), mo = +sYm.slice(5, 7), first = new Date(y, mo - 1, 1).getDay(), dim = new Date(y, mo, 0).getDate();
      var J = db().jobs.filter(function (j) { return !j.hidden && j.status !== 'hold' && j.status !== 'cancel'; }), off = a.off || [];
      var mineOf = function (j) { var p = (j.apps || []).filter(function (x) { return x.a === a.id; })[0]; return p && p.s !== 'dropped' ? p.s : ''; };
      var canApply = function (j) { return j.status === 'open' && a.skills.some(function (k) { return I.jobSkills(j).indexOf(k.k) > -1; }); };
      var c = ['일', '월', '화', '수', '목', '금', '토'].map(function (w, i) { return '<div class="sc-w' + (i === 0 ? ' sun' : i === 6 ? ' sat' : '') + '">' + w + '</div>'; });
      for (var i = 0; i < first; i++) c.push('<div class="sc-d out" aria-hidden="true"></div>');
      for (var d = 1; d <= dim; d++) {
        var ds = sYm + '-' + pad2(d), isOff = off.indexOf(ds) > -1;
        var ev = J.filter(function (j) { return j.start <= ds && ds <= j.end && (mineOf(j) || canApply(j)); });
        c.push('<div class="sc-d' + (ds === I.today ? ' today' : '') + (ds < I.today ? ' past' : '') + (isOff ? ' off' : '') + '" data-day="' + ds + '"><span class="n">' + d + '</span>' + (isOff ? '<span class="sc-off">못 하는 날</span>' : '') +
          ev.map(function (j) {
            var s = mineOf(j), cls = s === 'selected' ? (j.status === 'done' ? 'is-done' : 'is-confirmed') : s ? 'is-applied' : 'is-open';
            var lab = s === 'selected' ? '확정' : s === 'applied' ? '신청' : s === 'rejected' ? '미선정' : s ? '' : '모집';
            return '<button type="button" class="sc-ev ' + cls + '" data-sj="' + j.id + '" title="' + E(j.title + ' · ' + j.time + ' · ' + j.place) + '"><b>' + lab + '</b> ' + E(j.title) + '</button>';
          }).join('') + '</div>');
      }
      while (c.length % 7) c.push('<div class="sc-d out" aria-hidden="true"></div>');
      return '<div class="sc-cal" id="sCal">' + c.join('') + '</div>' +
        '<div class="sc-legend"><span><i class="sw is-confirmed"></i>확정된 내 행사</span><span><i class="sw is-applied"></i>신청한 행사</span><span><i class="sw is-open"></i>지원할 수 있는 공고</span><span><b class="sc-off">못 하는 날</b>빈 날짜를 누르면 표시·해제돼요</span></div>';
    }
    function scheduleTab() {
      var a = I.artist(me);
      /* 배정이 취소된(작가 변경으로 빠진) 행사는 내 일정에서 뺀다 */
      var list = I.history(a.id).filter(function (j) { return !(j.apps || []).some(function (p) { return p.a === a.id && p.s === 'dropped'; }); });
      var bar = '<div class="toolbar sc-bar" style="margin-bottom:14px"><div class="sc-nav"><button type="button" class="btn btn-o btn-s" id="sPrev" aria-label="이전 달"><i data-lucide="chevron-left"></i></button><b>' + sYm.slice(0, 4) + '년 ' + (+sYm.slice(5)) + '월</b><button type="button" class="btn btn-o btn-s" id="sNext" aria-label="다음 달"><i data-lucide="chevron-right"></i></button><button type="button" class="btn btn-o btn-s" id="sToday">오늘</button></div>' +
        '<div class="sc-flt"><button type="button" class="btn btn-o btn-s" id="sIcs"><i data-lucide="calendar-arrow-down"></i>내 캘린더로 내보내기</button><div class="tabs" id="sView"><button type="button" class="tab' + (sView === 'cal' ? ' on' : '') + '" data-v="cal">달력</button><button type="button" class="tab' + (sView === 'list' ? ' on' : '') + '" data-v="list">목록</button></div></div></div>';
      if (sView === 'cal') return bar + schedCal(a);
      return bar + (list.length ? '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>행사</th><th>일정</th><th>장소</th><th>결과</th><th>현장 후기</th></tr></thead><tbody>' + list.filter(function (j) { return !j.hidden; }).map(function (j) {
        var p = j.apps.filter(function (x) { return x.a === a.id; })[0];
        var st = p.s === 'selected' ? (j.status === 'done' ? '<span class="badge st-done">참여 완료</span>' : '<span class="badge st-ok">선정 · 예정</span>') : p.s === 'rejected' ? '<span class="badge st-done">미선정</span>' : p.s === 'rest' ? '<span class="badge st-rest">휴식 제외</span>' : '<span class="badge st-open">결과 대기</span>';
        return '<tr><td><button type="button" class="lnk" data-sjd="' + j.id + '"><b>' + E(j.title) + '</b></button><br><small class="muted">' + I.skillsText(j) + '</small></td><td class="num">' + I.period(j) + '<br><small class="muted">' + j.time + '</small></td><td>' + E(j.place) + '</td><td>' + st + '</td><td>' + photoCell(j, p) + '</td></tr>';
      }).join('') + '</tbody></table></div>' : '<div class="card empty-s"><i data-lucide="calendar"></i>신청한 행사가 없어요.</div>');
    }
    function bindSched() {
      if (tab !== 'schedule') return;
      var a = I.artist(me), mv = function (n) { var t = I.toDate(sYm + '-01'); t.setMonth(t.getMonth() + n); sYm = t.getFullYear() + '-' + pad2(t.getMonth() + 1); render(); };
      var b = function (s, f) { var el = $(s); if (el) el.onclick = f; };
      b('#sPrev', function () { mv(-1); }); b('#sNext', function () { mv(1); }); b('#sToday', function () { sYm = I.today.slice(0, 7); render(); });
      var v = $('#sView'); if (v) v.onclick = function (e) { var t = e.target.closest('[data-v]'); if (t) { sView = t.dataset.v; render(); } };
      b('#sIcs', function () {
        var L = I.selectedJobs(a.id).filter(function (j) { return !j.hidden && (j.status === 'confirmed' || j.status === 'done') && j.end >= I.today; });
        if (!L.length) { I.toast('다가오는 확정 행사가 없어요.'); return; }
        I.ics(L.map(function (j) { return { uid: 'job-' + j.id + '-' + a.id, title: '[IUX ART] ' + j.title, start: j.start, end: j.end, time: j.time, place: j.place, desc: I.skillsText(j) + (j.memo ? '\n' + j.memo : '') }; }), 'iuxart-my-schedule.ics', 'IUX ART 내 일정');
        I.toast('캘린더 파일을 받았어요. 휴대폰에서 파일을 열면 내 캘린더에 추가돼요.');
      });
      var cal = $('#sCal');
      if (cal) cal.onclick = function (e) {
        var ev = e.target.closest('[data-sj]');
        if (ev) { var j = I.job(ev.dataset.sj); if (j && j.status === 'open' && !(j.apps || []).some(function (p) { return p.a === a.id; })) { tab = 'jobs'; render(); I.toast('모집 공고에서 ' + j.title + '에 신청할 수 있어요.'); } else if (j) jobInfo(j.id); return; }
        var day = e.target.closest('[data-day]'); if (!day) return;
        var ds = day.dataset.day; if (ds < I.today) { I.toast('지난 날짜는 바꿀 수 없어요.'); return; }
        var busy = I.selectedJobs(a.id).some(function (j) { return (j.status === 'confirmed') && j.start <= ds && ds <= j.end; });
        if (busy) { I.toast('이미 확정된 행사가 있는 날이에요. 변경은 운영자에게 문의해 주세요.'); return; }
        a.off = a.off || []; var k = a.off.indexOf(ds);
        if (k > -1) a.off.splice(k, 1); else a.off.push(ds);
        a.off.sort(); I.save(); render();
        I.toast(k > -1 ? I.md(ds) + ' 못 하는 날 표시를 지웠어요.' : I.md(ds) + '을 못 하는 날로 표시했어요. 이 날짜 공고는 운영자가 참고해요.');
      };
    }
    /* 행사 자세히 (작가용): 업체 연락처·금액은 빼고, 선정된 행사에는 운영팀 전달 사항까지 */
    function jobInfo(id) {
      var j = I.job(id); if (!j) return;
      var p = (j.apps || []).filter(function (x) { return x.a === me; })[0], sel = p && p.s === 'selected';
      var dw = '일월화수목금토'[I.toDate(j.start).getDay()];
      var crew = (j.apps || []).filter(function (x) { return x.s === 'selected'; }).map(function (x) { var w = I.artist(x.a); return x.a === me ? '<b>나</b>' : E(w ? w.name : '작가'); });
      var note = sel ? (j.note != null ? j.note : j.memo) : '';
      var row = function (k, v) { return v ? '<dt>' + k + '</dt><dd>' + v + '</dd>' : ''; };
      var st = sel ? (j.status === 'done' ? '<span class="badge st-done">참여 완료</span>' : '<span class="badge st-ok">확정</span>') : p ? (p.s === 'rejected' ? '<span class="badge st-done">미선정</span>' : p.s === 'dropped' ? '<span class="badge st-bad">배정 취소</span>' : '<span class="badge st-open">결과 대기</span>') : '<span class="badge st-open">모집 중</span>';
      I.modal('<div class="mh"><div><h3>' + E(j.title) + '</h3><p class="muted">' + I.period(j) + ' (' + dw + ') · ' + E(j.time) + ' · ' + E(j.place) + '</p></div><button class="x" data-close aria-label="닫기"><i data-lucide="x"></i></button></div>' +
        '<p style="margin-bottom:12px">' + st + '</p>' +
        '<dl class="sc-dl">' + row('일정', I.period(j) + ' (' + dw + ')') + row('시간', E(j.time) + (j.hours ? ' · ' + j.hours + '시간' : '')) + row('장소', E(j.place)) +
        row('프로그램', I.jobSkills(j).map(function (k) { return I.skill(k).n + (k === 'caricature' ? (j.color ? ' 컬러' : ' 흑백') : '') + (j.needs && j.needs[k] ? ' ' + j.needs[k] + '명' : ''); }).join(' · ')) +
        row('함께하는 작가', sel && crew.length ? crew.join(', ') : '') + row('전달 사항', note ? E(note).replace(/\n/g, '<br>') : '') + '</dl>' +
        (sel ? '<p class="note">행사 시작 30분 전까지 도착해 주세요. 현장 문의와 변경은 운영팀(010-9033-1491)으로 연락해 주세요.</p>' : '') +
        (sel && p.cancelReq ? '<div class="demo" style="margin-top:12px"><i data-lucide="hourglass"></i><span><b>확정 취소를 요청했어요</b> (' + E(p.cancelReq.at) + ')' + (p.cancelReq.why ? ' · ' + E(p.cancelReq.why) : '') + '<br>운영팀이 확인하고 다른 작가를 정하면 이 일정이 내 일정에서 빠져요.</span></div>' : '') +
        (sel && j.status === 'confirmed' && !p.cancelReq && j.start >= I.today ? '<div id="crBox" hidden style="margin-top:12px"><label class="lb" for="crWhy">취소 사유</label><input class="inp" id="crWhy" placeholder="예) 개인 사정으로 참석이 어려워요"></div>' : '') +
        '<div class="mf">' + (sel && j.status === 'confirmed' && j.start >= I.today ? (p.cancelReq ? '<button class="btn btn-o" id="crUndo">취소 요청 철회</button>' : '<button class="btn btn-o" id="crGo"><i data-lucide="calendar-x"></i>확정 취소 요청</button>') : '') + '<button class="btn btn-o" data-close>닫기</button></div>', function (m, close) {
          I.icons();
          var go = m.querySelector('#crGo'), undo = m.querySelector('#crUndo');
          if (go) go.onclick = function () {
            var box = m.querySelector('#crBox');
            if (box.hidden) { box.hidden = false; go.textContent = '취소 요청 보내기'; m.querySelector('#crWhy').focus(); return; }
            var why = m.querySelector('#crWhy').value.trim();
            if (!why) { I.toast('취소 사유를 적어 주세요.'); m.querySelector('#crWhy').focus(); return; }
            p.cancelReq = { at: I.stamp(), why: why }; I.save(); close(); render();
            I.toast('확정 취소를 요청했어요. 운영팀이 확인 후 연락드려요.');
          };
          if (undo) undo.onclick = function () { delete p.cancelReq; I.save(); close(); render(); I.toast('취소 요청을 철회했어요.'); };
        });
    }
    document.addEventListener('click', function (e) { var b = e.target.closest('[data-sjd]'); if (b) { e.preventDefault(); jobInfo(b.dataset.sjd); } });

    function photoCell(j, p) {
      if (p.s !== 'selected') return '<small class="muted">-</small>';
      if (j.start > I.today) return '<small class="muted">행사 당일부터</small>';
      var po = I.postOf(j.id, me);
      return po ? '<span class="pc-st">' + I.badge(I.POST_STATE, po.state) + '<button class="btn btn-o btn-s" data-photo="' + j.id + '">수정</button></span>'
                : '<button class="btn btn-y btn-s" data-photo="' + j.id + '"><i data-lucide="camera"></i>현장 후기 올리기</button>';
    }
    /* 현장 후기 작성: 사진 + 분위기 글 → 운영자 검수 → 홈페이지 행사 후기 */
    function photoModal(jid) {
      var j = I.job(jid), a = I.artist(me), po = I.postOf(jid, me), sk = I.skill(j.skill);
      var MOODS = ['기업행사', '대학축제', '지역축제', '웨딩', '가족', '어린이', '송년회', '파티', '실내', '야외'];
      var GUESTS = ['50명 이하', '50~100명', '100~200명', '200명 이상'];
      var HINTS = [['공간', '부스는 '], ['손님 반응', '손님들은 '], ['인기 도안·화풍', '가장 많이 요청받은 건 '], ['기억에 남는 순간', '기억에 남는 순간은 ']];
      var shots = po ? po.photos.slice() : [], MAX = 10;
      var yrs = (a.skills.filter(function (s) { return s.k === j.skill; })[0] || {}).since;
      var defTitle = j.title.replace(/^\S*OO\S*\s*/, '').trim();
      I.modal('<div class="mh"><div><h3>' + (po ? '현장 후기 수정' : '현장 후기 올리기') + '</h3><p class="muted">' + E(j.title) + ' · ' + I.period(j) + '</p></div><button class="x" data-close aria-label="닫기"><i data-lucide="x"></i></button></div>' +
        (j.photoOk
          ? '<p class="demo" style="background:var(--ok-bg);color:var(--ok)"><i data-lucide="badge-check"></i><span>고객이 홍보 활용에 동의한 행사예요. 운영자 확인 후 홈페이지 <b>행사 후기 › 현장 스케치</b>에 실려요.' + (po && po.state === 'published' ? ' 수정하면 다시 확인을 거쳐요.' : '') + '</span></p>'
          : '<p class="demo" style="background:var(--bad-bg);color:var(--bad)"><i data-lucide="lock"></i>고객이 홍보 활용에 동의하지 않은 행사예요. 홈페이지에는 실리지 않고 내부 기록으로만 보관돼요.</p>') +
        '<div class="pw"><form class="form" id="upF" novalidate>' +
        '<div class="fld"><span class="lb">현장 사진 <i>*</i> <small class="muted" id="upCnt"></small></span><div class="ups up-edit" id="upList"></div>' +
        '<label class="drop"><input type="file" id="upFile" accept="image/*" multiple><i data-lucide="image-plus"></i><b>사진 추가</b><small>최대 10장 · 첫 번째 사진이 대표 사진이 돼요</small></label></div>' +
        '<div class="fld"><label for="upT">제목 <i>*</i></label><input class="inp" id="upT" maxlength="40" required placeholder="예) 임직원 가족의 날 캐리커처" value="' + E(po ? po.title : defTitle) + '"><p class="help">업체명은 빼고 적어 주세요. 홈페이지에는 업체명과 정확한 장소가 나오지 않아요.</p></div>' +
        '<div class="fld"><label for="upM">현장 분위기 <i>*</i> <small class="muted" id="upMc"></small></label>' +
        '<div class="hints">' + HINTS.map(function (h) { return '<button type="button" class="hint" data-hint="' + h[1] + '">+ ' + h[0] + '</button>'; }).join('') + '</div>' +
        '<textarea class="inp" id="upM" rows="4" maxlength="300" required placeholder="공간, 손님 반응, 기억에 남는 순간을 2~3문장으로 적어 주세요.">' + (po ? E(po.mood) : '') + '</textarea></div>' +
        '<div class="f2"><div class="fld"><span class="lb">분위기 태그 <small class="muted">최대 4개</small></span><div class="togs">' + MOODS.map(function (t) { return '<label class="tog"><input type="checkbox" name="upTag" value="' + t + '"' + (po && po.tags.indexOf(t) > -1 ? ' checked' : '') + '><span>#' + t + '</span></label>'; }).join('') + '</div></div>' +
        '<div class="fld"><label for="upN">그린 인원 <i>*</i></label><div class="n-in"><input class="inp" id="upN" type="number" min="1" max="2000" inputmode="numeric" required value="' + (po && po.count ? po.count : '') + '" placeholder="예) 120"><span>명</span></div><p class="help">실제로 그려 드린 손님 수예요. 담당자에게 보내는 결과 리포트에 들어가요.</p></div></div>' +
        (j.photoOk ? '<label class="ck"><input type="checkbox" id="upAgree"' + (po ? ' checked' : '') + '>얼굴이 나온 손님에게 촬영·게시 동의를 받았어요. 어린이는 보호자 동의를 받았어요. (필수)</label>' : '') +
        '<div class="mf">' + (po && po.state !== 'published' ? '<button type="button" class="btn btn-o" id="upDel">삭제</button>' : '') + '<button type="button" class="btn btn-o" data-close>취소</button><button class="btn btn-y" type="submit"><i data-lucide="send"></i>' + (j.photoOk ? (po ? '수정해서 다시 올리기' : '후기 올리기') : '내부 기록으로 저장') + '</button></div></form>' +
        '<aside class="pv"><p class="pv-l">홈페이지 미리보기</p><article class="sk-card" id="upPv"></article></aside></div>',
        function (m, close) {
          m.querySelector('.modal-card').classList.add('wide', 'xl'); I.icons();
          var shrink = function (file) {
            return new Promise(function (res) {
              var r = new FileReader();
              r.onload = function () { var im = new Image(); im.onload = function () { var k = Math.min(1, 900 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); res(c.toDataURL('image/jpeg', .72)); }; im.onerror = function () { res(null); }; im.src = r.result; };
              r.readAsDataURL(file);
            });
          };
          var tags = function () { return $$('input[name=upTag]:checked', m).map(function (x) { return x.value; }); };
          var preview = function () {
            var t = $('#upT', m).value.trim() || '제목을 적어 주세요', md = $('#upM', m).value.trim() || '현장 분위기가 여기에 보여요.';
            $('#upPv', m).innerHTML = '<div class="sk-ph">' + (shots[0] ? '<img src="' + I.src(shots[0]) + '" alt="">' : '<span>대표 사진</span>') + (shots.length > 1 ? '<span class="sk-n">+' + (shots.length - 1) + '</span>' : '') + '</div>' +
              '<div class="sk-b"><p class="sk-m"><span>' + sk.n + '</span>' + E(j.region) + ' · ' + j.start.slice(0, 7).replace('-', '.') + '</p><h4>' + E(t) + '</h4><p class="sk-t">' + E(md) + '</p>' +
              '<p class="sk-tags">' + tags().map(function (x) { return '#' + E(x); }).join(' ') + '</p><p class="sk-a">IUX 작가 · ' + sk.n + (yrs ? ' ' + I.years(yrs) + '년차' : '') + '</p></div>';
            $('#upMc', m).textContent = $('#upM', m).value.length + ' / 300';
          };
          var draw = function () {
            $('#upList', m).innerHTML = shots.map(function (s, i) { return '<figure class="up" draggable="false"><img src="' + I.src(s) + '" alt="">' + (i === 0 ? '<span class="cover-b">대표</span>' : '<button type="button" class="mk" data-cover="' + i + '">대표로</button>') + '<button type="button" class="del" data-rm="' + i + '" aria-label="사진 빼기">×</button></figure>'; }).join('');
            $('#upCnt', m).textContent = shots.length + ' / ' + MAX;
            $('.drop', m).hidden = shots.length >= MAX;
            preview();
          };
          $('#upFile', m).onchange = function () {
            var fs = [].slice.call(this.files).filter(function (f) { return /^image\//.test(f.type) && f.size <= 10 * 1024 * 1024; }).slice(0, MAX - shots.length);
            Promise.all(fs.map(shrink)).then(function (r) { shots = shots.concat(r.filter(Boolean)); draw(); });
            this.value = '';
          };
          m.addEventListener('click', function (e) {
            var rm = e.target.closest('[data-rm]'), cv = e.target.closest('[data-cover]'), h = e.target.closest('[data-hint]');
            if (rm) { shots.splice(+rm.dataset.rm, 1); draw(); }
            if (cv) { var x = shots.splice(+cv.dataset.cover, 1)[0]; shots.unshift(x); draw(); }
            if (h) { var ta = $('#upM', m); ta.value = (ta.value.trim() ? ta.value.trim() + ' ' : '') + h.dataset.hint; ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); preview(); }
          });
          m.addEventListener('change', function (e) {
            if (e.target.name === 'upTag' && tags().length > 4) { e.target.checked = false; I.toast('태그는 4개까지 고를 수 있어요.'); }
            preview();
          });
          m.addEventListener('input', preview);
          var del = $('#upDel', m);
          if (del) del.onclick = function () { db().posts = db().posts.filter(function (x) { return x !== po; }); I.save(); close(); render(); I.toast('현장 후기를 지웠어요.'); };
          $('#upF', m).onsubmit = function (e) {
            e.preventDefault();
            if (!shots.length) { I.toast('사진을 1장 이상 올려 주세요.'); return; }
            if (!$('#upT', m).value.trim()) { $('#upT', m).focus(); I.toast('제목을 적어 주세요.'); return; }
            if ($('#upM', m).value.trim().length < 20) { $('#upM', m).focus(); I.toast('현장 분위기를 20자 이상 적어 주세요.'); return; }
            if (!(+$('#upN', m).value > 0)) { $('#upN', m).focus(); I.toast('그린 인원을 적어 주세요.'); return; }
            if (j.photoOk && !$('#upAgree', m).checked) { I.toast('손님 촬영·게시 동의를 확인해 주세요.'); return; }
            var row = po || { id: 's' + Date.now(), job: jid, a: me };
            row.at = I.stamp(); row.subj = true; row.title = $('#upT', m).value.trim(); row.mood = $('#upM', m).value.trim();
            row.tags = tags(); var cnt = +$('#upN', m).value; row.count = cnt; row.guests = cnt <= 50 ? '50명 이하' : cnt <= 100 ? '50~100명' : cnt <= 200 ? '100~200명' : '200명 이상'; row.photos = shots; row.state = j.photoOk ? 'pending' : 'private';
            db().posts = db().posts || []; if (!po) db().posts.push(row);
            I.save(); close(); render();
            I.toast(j.photoOk ? '현장 후기를 올렸어요. 운영자 확인 후 홈페이지에 게시돼요.' : '내부 기록으로 저장했어요.');
          };
          draw();
        });
    }
    function payTab() {
      /* 작가에게는 언제 일했는지와 관리자가 입력한 지급액만 보여 준다 */
      var a = I.artist(me), R = I.settlements().filter(function (r) { return r.artist.id === a.id; });
      var sum = function (f) { return R.filter(f).reduce(function (s, r) { return s + r.gross; }, 0); };
      return '<div class="grid g2" style="margin-bottom:14px"><div class="card kpi"><p class="k">지급 완료</p><p class="v">' + I.man(sum(function (r) { return r.state === 'paid'; })) + '<small>원</small></p></div><div class="card kpi"><p class="k">지급 예정</p><p class="v">' + I.man(sum(function (r) { return r.state !== 'paid'; })) + '<small>원</small></p></div></div>' +
        (R.length ? '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>일한 날</th><th>행사</th><th class="r">지급액</th><th>상태</th></tr></thead><tbody>' + R.map(function (r) {
          return '<tr><td class="num">' + I.period(r.job) + '</td><td><b>' + E(r.job.title) + '</b></td><td class="r">' + (r.set ? '<b>' + I.won(r.gross) + '</b>' : '<small class="muted">행사 후 안내</small>') + '</td><td>' + I.badge(I.PAY_STATE, r.state === 'needpay' ? 'scheduled' : r.state) + (r.paidAt ? '<br><small class="muted num">' + r.paidAt + '</small>' : '') + '</td></tr>';
        }).join('') + '</tbody></table></div><p class="note">지급액은 세전 금액이에요.' + (a.tax === 'freelancer' ? ' 프리랜서는 3.3% 원천징수 후 입금됩니다.' : ' 개인사업자는 세금계산서 발행 후 입금됩니다.') + '<br>입금 계좌: ' + E(a.bank + ' ' + a.account) + ' · 계좌 변경은 고객센터로 문의해 주세요.</p>' : '<div class="card empty-s"><i data-lucide="wallet"></i>정산 내역이 없어요.</div>');
    }
    var editing = false, pfDraft = null;
    var pfSrc = function (p) { return /^(data:|https?:|\/)/.test(p) ? p : '../images/' + p + '.jpg'; };
    function profileTab() {
      var a = I.artist(me);
      if (!editing) return '<div class="card"><div class="pf-top"><p class="muted">다른 작가·업체에게는 실명과 연락처가 보이지 않아요. 공고 선정과 정산에만 쓰여요.</p><button class="btn btn-y btn-s" id="pfEdit"><i data-lucide="pencil"></i>프로필 수정</button></div><div class="grid g2"><div><p class="sec-t" style="margin-top:0">기본 정보</p><p>' + E(a.name) + ' · 만 ' + I.age(a.birth) + '세 (' + a.birth + ')</p><p class="num">' + E(a.phone) + ' · ' + E(a.email) + '</p>' +
        '<p class="sec-t">기술·경력 <small class="muted" style="font-weight:500">해가 바뀌면 연차가 자동으로 올라가요</small></p><div class="chips">' + a.skills.map(function (s) { return '<span class="chip">' + I.skill(s.k).n + ' <b>' + I.years(s.since) + '년차</b> <span class="muted">(' + s.since + '~)</span></span>'; }).join('') + '</div>' +
        '<p class="sec-t">활동 지역</p><div class="chips">' + a.regions.map(function (r) { return '<span class="chip">' + r + '</span>'; }).join('') + '</div>' +
        '<p class="sec-t">알림 수신</p><label class="ck"><input type="checkbox" id="pk" ' + (a.kakao ? 'checked' : '') + '>카카오 알림톡</label><label class="ck" style="margin-top:6px"><input type="checkbox" id="pm" ' + (a.mail ? 'checked' : '') + '>메일</label>' +
        (window.__IUX_MODE ? '<p class="sec-t">간편 로그인</p><div id="kkLink" class="muted">확인 중…</div>' : '') + '</div>' +
        '<div><p class="sec-t" style="margin-top:0">포트폴리오</p><div class="port">' + (a.portfolio.length ? a.portfolio.map(function (p) { return '<img src="' + pfSrc(p) + '" alt="포트폴리오">'; }).join('') : '<p class="empty">등록된 포트폴리오가 없어요.</p>') + '</div>' +
        '<p class="sec-t">소개</p><p>' + E(a.bio) + '</p></div></div></div>';
      var d = db(), Y = new Date().getFullYear();
      pfDraft = pfDraft || a.portfolio.slice();
      var yopt = function (v) { var h = ''; for (var y = Y; y >= Y - 40; y--) h += '<option value="' + y + '"' + (y === v ? ' selected' : '') + '>' + y + '년부터</option>'; return h; };
      return '<form class="card form" id="pfF" novalidate><div class="pf-top"><h3 style="font-size:17px">프로필 수정</h3><span class="muted">저장하면 바로 반영돼요</span></div>' +
        '<div class="grid g2"><div>' +
        '<p class="sec-t" style="margin-top:0">기본 정보</p><div class="f2"><div class="fld"><label>이름</label><input class="inp" value="' + E(a.name) + '" disabled></div><div class="fld"><label>생년월일</label><input class="inp" value="' + a.birth + '" disabled></div></div>' +
        '<p class="pf-lock">이름·생년월일은 본인 인증 정보라 바꿀 수 없어요. 잘못됐다면 운영자에게 문의해 주세요.</p>' +
        '<div class="f2"><div class="fld"><label for="pf_ph">휴대폰<i>*</i></label><input class="inp" id="pf_ph" inputmode="tel" value="' + E(a.phone) + '" required><p class="help">바꾸면 휴대폰 인증을 다시 해요.</p></div><div class="fld"><label for="pf_em">이메일<i>*</i></label><input class="inp" id="pf_em" type="email" value="' + E(a.email) + '" required></div></div>' +
        '<p class="sec-t">기술·경력</p><div id="pfSk">' + d.skills.map(function (s) {
          var mine = a.skills.filter(function (x) { return x.k === s.k; })[0];
          return '<div class="skrow' + (mine ? ' on' : '') + '" data-k="' + s.k + '"><label class="tog"><input type="checkbox"' + (mine ? ' checked' : '') + '><span>' + s.n + '</span></label><span class="since"' + (mine ? '' : ' hidden') + '><select class="sel" aria-label="' + s.n + ' 시작 연도">' + yopt(mine ? mine.since : Y - 2) + '</select><b class="yr">' + I.years(mine ? mine.since : Y - 2) + '년차</b></span></div>';
        }).join('') + '</div>' +
        '<p class="sec-t">활동 지역</p><div class="togs" id="pfRg">' + d.regions.map(function (r) { return '<label class="tog"><input type="checkbox" value="' + r + '"' + (a.regions.indexOf(r) > -1 ? ' checked' : '') + '><span>' + r + '</span></label>'; }).join('') + '</div>' +
        '</div><div>' +
        '<p class="sec-t" style="margin-top:0">포트폴리오 <small class="muted" id="pfCnt"></small></p><div class="ups up-edit" id="pfList"></div>' +
        '<label class="drop" id="pfDrop"><input type="file" id="pfFile" accept="image/*" multiple><i data-lucide="image-plus"></i><b>작품 사진 추가</b><small>끌어다 놓거나 눌러서 올려요 · 최대 12장 · 첫 번째 사진이 프로필 사진이 돼요</small></label>' +
        '<p class="sec-t">소개</p><div class="fld"><textarea class="inp" id="pf_bio" rows="4" maxlength="200" placeholder="주로 하는 행사, 화풍, 완성 시간 등을 적어 주세요.">' + E(a.bio) + '</textarea><p class="help" id="pfBioC"></p></div>' +
        '</div></div>' +
        '<div class="mf"><button type="button" class="btn btn-o" id="pfCancel">취소</button><button class="btn btn-y" type="submit"><i data-lucide="check"></i>저장</button></div></form>';
    }
    /* 카카오 계정 연결 상태 (서버 모드에서만) */
    function fillKakao() {
      var el = $('#kkLink'); if (!el) return;
      fetch('/api/auth/me').then(function (r) { return r.json(); }).then(function (o) {
        if (!o.kakaoReady) { el.textContent = '카카오 로그인은 준비 중이에요.'; return; }
        el.innerHTML = o.kakao
          ? '<span class="chip">카카오 연결됨</span> <button type="button" class="btn btn-o btn-s" id="kkOff">연결 해제</button>'
          : '<a class="btn btn-o btn-s" href="/api/auth/kakao?mode=link">카카오 계정 연결</a> <small>연결하면 다음부터 카카오로 바로 로그인돼요.</small>';
        var off = $('#kkOff');
        if (off) off.onclick = function () { fetch('/api/auth/kakao/unlink', { method: 'POST' }).then(function () { I.toast('카카오 연결을 해제했어요.'); fillKakao(); }); };
      }).catch(function () { el.textContent = ''; });
    }
    function bindProfile() {
      fillKakao();
      var ed = $('#pfEdit'); if (ed) ed.onclick = function () { editing = true; pfDraft = null; render(); };
      var f = $('#pfF'); if (!f) return;
      var MAX = 12;
      var draw = function () {
        $('#pfList').innerHTML = pfDraft.map(function (p, i) { return '<figure class="up"><img src="' + pfSrc(p) + '" alt="">' + (i === 0 ? '<span class="cover-b">프로필</span>' : '<button type="button" class="mk" data-pfc="' + i + '">맨 앞으로</button>') + '<button type="button" class="del" data-pfr="' + i + '" aria-label="사진 빼기">×</button></figure>'; }).join('');
        $('#pfCnt').textContent = pfDraft.length + ' / ' + MAX; $('#pfDrop').hidden = pfDraft.length >= MAX;
      };
      var shrink = function (file) {
        return new Promise(function (res) { var r = new FileReader(); r.onload = function () { var im = new Image(); im.onload = function () { var k = Math.min(1, 900 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); res(c.toDataURL('image/jpeg', .72)); }; im.onerror = function () { res(null); }; im.src = r.result; }; r.readAsDataURL(file); });
      };
      var addPf = function (list) {
        var fs = list.filter(function (x) { return /^image\//.test(x.type) && x.size <= 10 * 1024 * 1024; }), room = MAX - pfDraft.length;
        if (fs.length > room) I.toast(room > 0 ? '사진은 ' + MAX + '장까지예요. 앞의 ' + room + '장만 넣었어요.' : '사진은 ' + MAX + '장까지 올릴 수 있어요.');
        Promise.all(fs.slice(0, Math.max(0, room)).map(shrink)).then(function (r) { pfDraft = pfDraft.concat(r.filter(Boolean)); draw(); });
      };
      $('#pfFile').onchange = function () { addPf([].slice.call(this.files)); this.value = ''; };
      I.dropzone($('#pfList').parentNode, addPf);
      f.addEventListener('click', function (e) {
        var r = e.target.closest('[data-pfr]'), c = e.target.closest('[data-pfc]');
        if (r) { pfDraft.splice(+r.dataset.pfr, 1); draw(); }
        if (c) { pfDraft.unshift(pfDraft.splice(+c.dataset.pfc, 1)[0]); draw(); }
      });
      $$('#pfSk .skrow').forEach(function (row) {
        var cb = $('input', row), sp = $('.since', row), sel = $('select', row);
        cb.onchange = function () { sp.hidden = !cb.checked; row.classList.toggle('on', cb.checked); };
        sel.onchange = function () { $('.yr', row).textContent = I.years(+sel.value) + '년차'; };
      });
      var bio = $('#pf_bio'), bc = function () { $('#pfBioC').textContent = bio.value.length + ' / 200'; }; bio.oninput = bc; bc();
      $('#pfCancel').onclick = function () { editing = false; pfDraft = null; render(); };
      f.onsubmit = function (e) {
        e.preventDefault();
        var a = I.artist(me);
        var sk = $$('#pfSk .skrow').filter(function (r) { return $('input', r).checked; }).map(function (r) { return { k: r.dataset.k, since: +$('select', r).value }; });
        var rg = $$('#pfRg input:checked').map(function (x) { return x.value; });
        var ph = $('#pf_ph').value.replace(/[^\d]/g, ''), em = $('#pf_em').value.trim();
        if (!/^01\d{8,9}$/.test(ph)) { $('#pf_ph').focus(); I.toast('휴대폰 번호를 확인해 주세요.'); return; }
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) { $('#pf_em').focus(); I.toast('이메일 주소를 확인해 주세요.'); return; }
        if (!sk.length) { I.toast('기술을 1개 이상 골라 주세요.'); return; }
        if (!rg.length) { I.toast('활동 지역을 1곳 이상 골라 주세요.'); return; }
        var phF = ph.replace(/^(\d{3})(\d{3,4})(\d{4})$/, '$1-$2-$3'), phChanged = phF !== a.phone;
        a.phone = phF; a.email = em; a.skills = sk; a.regions = rg; a.portfolio = pfDraft.slice(); a.bio = bio.value.trim() || a.bio;
        I.save(); editing = false; pfDraft = null; render(); scrollTo({ top: $('#ptabs').offsetTop - 80, behavior: 'smooth' });
        I.toast('프로필을 저장했어요.' + (phChanged ? ' 바뀐 번호로 인증 문자를 보냈어요. (시안)' : ''));
      };
      draw();
    }


    /* ---------- 정산 정보 (주민등록번호·사업자등록번호) ---------- */
    function taxTab() {
      var a = I.artist(me), t = a.taxInfo, biz = a.tax === 'business';
      var cur = I.hasTaxInfo(a)
        ? '<div class="demo" style="background:var(--ok-bg);color:var(--ok)"><i data-lucide="shield-check"></i>' + (t.kind === 'rrn' ? '주민등록번호 <b class="num" style="margin:0 4px">' + E(t.masked) + '</b>' : '사업자등록번호 <b class="num" style="margin:0 4px">' + E(t.bizNo) + '</b>') + '등록 완료 (' + t.at + ') · 다시 입력하면 새 정보로 바뀝니다.</div>'
        : '<div class="demo" style="background:var(--bad-bg);color:var(--bad)"><i data-lucide="id-card"></i>아직 등록하지 않았어요. 첫 정산 전에 등록해 주세요.</div>';
      var visas = ['E-6 예술흥행', 'F-2 거주', 'F-4 재외동포', 'F-5 영주', 'F-6 결혼이민', 'D-2 유학(시간제 취업허가)', '기타'];
      return '<div class="card" style="max-width:760px">' + cur +
        '<form class="form" id="taxForm" novalidate>' +
        '<div class="fld"><span class="lb">소득 유형</span><div class="togs"><label class="tog"><input type="radio" name="tk" value="freelancer"' + (biz ? '' : ' checked') + '><span>프리랜서 (3.3% 원천징수)</span></label><label class="tog"><input type="radio" name="tk" value="business"' + (biz ? ' checked' : '') + '><span>개인사업자 (세금계산서)</span></label></div></div>' +
        '<div id="tkRrn"' + (biz ? ' hidden' : '') + '>' +
          '<label class="ck" style="margin-bottom:10px"><input type="checkbox" id="tFor">외국인입니다 (외국인등록번호)</label>' +
          '<div class="fld"><label for="tR1" id="tRl">주민등록번호<i>*</i></label><div class="rrn"><input class="inp num" id="tR1" inputmode="numeric" maxlength="6" placeholder="앞 6자리" autocomplete="off" aria-label="앞 6자리"><span>-</span><input class="inp num" id="tR2" type="password" inputmode="numeric" maxlength="7" placeholder="뒤 7자리" autocomplete="off" aria-label="뒤 7자리"></div>' +
          '<p class="help">소득세법에 따른 원천징수 신고와 (간이)지급명세서 제출에만 사용합니다.</p></div>' +
          '<div class="fld" id="tVisaF" hidden style="margin-top:10px"><label for="tVisa">체류자격<i>*</i></label><select class="sel" id="tVisa">' + visas.map(function (v) { return '<option>' + v + '</option>'; }).join('') + '</select><p class="help">취업이 가능한 체류자격인지 확인이 필요해 외국인등록증 사본을 따로 요청드릴 수 있어요.</p></div>' +
        '</div>' +
        '<div id="tkBiz"' + (biz ? '' : ' hidden') + '><div class="f2"><div class="fld"><label for="tB">사업자등록번호<i>*</i></label><input class="inp num" id="tB" inputmode="numeric" maxlength="12" placeholder="000-00-00000" autocomplete="off"></div>' +
          '<div class="fld"><label for="tBn">상호<i>*</i></label><input class="inp" id="tBn" value="' + E(t && t.bizName || '') + '"></div></div>' +
          '<div class="fld" style="margin-top:10px"><label for="tBm">세금계산서 받을 메일<i>*</i></label><input class="inp" id="tBm" type="email" value="' + E(t && t.invoiceMail || a.email) + '"></div></div>' +
        '<div class="f3"><div class="fld"><label for="tBank">은행<i>*</i></label><input class="inp" id="tBank" value="' + E(a.bank) + '"></div><div class="fld"><label for="tAcc">계좌번호</label><input class="inp num" id="tAcc" inputmode="numeric" placeholder="' + E(a.account) + '"></div><div class="fld"><label for="tHold">예금주<i>*</i></label><input class="inp" id="tHold" value="' + E(t && t.holder || a.name) + '"></div></div>' +
        '<div class="demo" style="background:var(--soft);color:var(--ink-2);margin:0;align-items:flex-start"><i data-lucide="lock"></i><span>수집 근거: 소득세법(원천징수·지급명세서 제출), 개인정보 보호법 제24조의2 · 보관: 암호화 저장, 정산 담당자만 열람 · 보관 기간: 마지막 지급 후 5년(세무 신고 기준) 뒤 파기 · 법령에 따라 처리되며 다른 용도로 쓰지 않습니다.</span></div>' +
        '<div style="display:flex;justify-content:flex-end"><button class="btn btn-y" type="submit"><i data-lucide="shield-check"></i>정산 정보 저장</button></div></form>' +
        '<p class="note">시안에서는 입력한 번호를 저장하지 않고 가린 형태(예: 950505-1******)만 남깁니다. 실제 서비스는 서버에서 암호화해 저장합니다.</p></div>';
    }
    function bindTax() {
      var f = $('#taxForm'); if (!f) return;
      var a = I.artist(me);
      $$('input[name=tk]', f).forEach(function (r) { r.onchange = function () { var b = $('input[name=tk]:checked', f).value === 'business'; $('#tkRrn').hidden = b; $('#tkBiz').hidden = !b; }; });
      $('#tFor').onchange = function () { $('#tVisaF').hidden = !this.checked; $('#tRl').firstChild.textContent = this.checked ? '외국인등록번호' : '주민등록번호'; };
      var digits = function (el) { el.addEventListener('input', function () { el.value = el.value.replace(/\D/g, ''); }); };
      digits($('#tR1')); digits($('#tR2'));
      $('#tR1').addEventListener('input', function () { if (this.value.length === 6) $('#tR2').focus(); });
      $('#tB').addEventListener('input', function () { var v = this.value.replace(/\D/g, '').slice(0, 10); this.value = v.length > 5 ? v.slice(0, 3) + '-' + v.slice(3, 5) + '-' + v.slice(5) : v.length > 3 ? v.slice(0, 3) + '-' + v.slice(3) : v; });
      f.onsubmit = function (e) {
        e.preventDefault();
        var biz = $('input[name=tk]:checked', f).value === 'business';
        var bank = $('#tBank').value.trim(), acc = $('#tAcc').value.replace(/\D/g, ''), hold = $('#tHold').value.trim();
        if (!bank || !hold) { I.toast('은행과 예금주를 입력해 주세요.'); return; }
        if (biz) {
          var b = $('#tB').value.replace(/\D/g, '');
          if (b.length !== 10) { I.toast('사업자등록번호 10자리를 입력해 주세요.'); $('#tB').focus(); return; }
          if (!$('#tBn').value.trim()) { I.toast('상호를 입력해 주세요.'); return; }
          a.tax = 'business';
          a.taxInfo = { kind: 'biz', bizNo: b.slice(0, 3) + '-' + b.slice(3, 5) + '-*****', bizName: $('#tBn').value.trim(), invoiceMail: $('#tBm').value.trim(), holder: hold, at: I.today };
        } else {
          var r1 = $('#tR1').value, r2 = $('#tR2').value;
          if (r1.length !== 6 || r2.length !== 7) { I.toast('번호 앞 6자리와 뒤 7자리를 모두 입력해 주세요.'); (r1.length !== 6 ? $('#tR1') : $('#tR2')).focus(); return; }
          var foreign = $('#tFor').checked;
          if (!foreign && !/[1-4]/.test(r2[0])) { I.toast('주민등록번호 뒷자리 첫 숫자를 확인해 주세요. 외국인이면 "외국인입니다"를 체크해 주세요.'); return; }
          a.tax = 'freelancer';
          a.taxInfo = { kind: 'rrn', masked: r1 + '-' + r2[0] + '******', foreign: foreign, visa: foreign ? $('#tVisa').value : '', holder: hold, at: I.today };
        }
        a.bank = bank; if (acc) a.account = '****-**-' + acc.slice(-4);
        if (window.__IUX_MODE === 'artist') {
          var x = new XMLHttpRequest(); x.open('POST', '/api/artist/tax', false); x.setRequestHeader('Content-Type', 'application/json');
          x.send(JSON.stringify(biz ? { kind: 'biz', bizNo: $('#tB').value.replace(/\D/g, ''), bank: bank, account: acc, holder: hold } : { kind: 'rrn', rrn: $('#tR1').value + $('#tR2').value, bank: bank, account: acc, holder: hold }));
          if (x.status !== 200) { var why = ''; try { why = JSON.parse(x.responseText).error || ''; } catch (er) {} I.toast(why ? '정산 정보를 저장하지 못했어요: ' + why : '정산 정보를 저장하지 못했어요. 다시 시도해 주세요.'); return; }
        }
        if (!biz) $('#tR2').value = '';
        I.save(); render(); I.toast('정산 정보를 저장했어요. 보류된 정산이 지급 대기로 바뀝니다.');
      };
    }

    function render() {
      header();
      $$('#ptabs [data-t]').forEach(function (b) { b.classList.toggle('on', b.dataset.t === tab); b.setAttribute('aria-selected', b.dataset.t === tab); });
      var n = db().jobs.filter(function (j) { return j.status === 'open'; }).length;
      $('#openN').textContent = n;
      $('#pbody').innerHTML = tab === 'jobs' ? jobsTab() : tab === 'schedule' ? scheduleTab() : tab === 'pay' ? payTab() : tab === 'tax' ? taxTab() : profileTab();
      bindTax(); bindProfile(); bindSched();
      I.icons();
      var a = I.artist(me);
      var pk = $('#pk'), pm = $('#pm');
      if (pk) pk.onchange = function () { a.kakao = pk.checked; I.save(); I.toast('알림톡 수신을 ' + (pk.checked ? '켰어요.' : '껐어요.')); };
      if (pm) pm.onchange = function () { a.mail = pm.checked; I.save(); I.toast('메일 수신을 ' + (pm.checked ? '켰어요.' : '껐어요.')); };
    }
    $('#ptabs').addEventListener('click', function (e) { var b = e.target.closest('[data-t]'); if (b) { tab = b.dataset.t; editing = false; pfDraft = null; render(); } });
    $('#infoNote').addEventListener('click', function (e) { if (e.target.closest('[data-goinfo]')) { tab = 'tax'; render(); $('#ptabs').scrollIntoView({ behavior: 'smooth', block: 'start' }); } });
    document.addEventListener('click', function (e) { var b = e.target.closest('[data-photo]'); if (b) photoModal(b.dataset.photo); });
    $('#pbody').addEventListener('click', function (e) {
      var ap = e.target.closest('[data-apply]'), cc = e.target.closest('[data-cancel]');
      if (ap) {
        var j = I.job(ap.dataset.apply);
        j.apps.push({ a: me, at: I.stamp(), s: 'applied' });
        I.save(); render();
        var order = j.apps.length;
        I.toast(j.mode === 'fcfs' ? '신청했어요. 현재 ' + order + '번째 신청입니다. (모집 ' + j.need + '명, 선착순)' : '신청했어요. 운영자가 확인 후 결과를 알림톡으로 보내드려요.');
      }
      if (cc) {
        var j2 = I.job(cc.dataset.cancel);
        j2.apps = j2.apps.filter(function (p) { return p.a !== me; });
        I.save(); render(); I.toast('신청을 취소했어요.');
      }
    });
    fillMe(); render();
  }

  if (page === 'register') register();
  if (page === 'portal') portal();
  I.icons();
})();
