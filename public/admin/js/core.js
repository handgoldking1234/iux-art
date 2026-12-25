/* IUX ART 관리자·작가 공통 — 저장소와 계산 (시안용 간단 스크립트)
   실제 서비스에서는 DB·인증·알림톡/메일 API로 교체합니다. */
var IUX = (function () {
  var KEY = 'iuxart-admin-v1';
  var clone = function (o) { return JSON.parse(JSON.stringify(o)); };

  /* 서버 모드(boot.js가 window.__IUX_MODE 설정): DB 상태를 쓰고 저장은 API로 */
  var MODE = window.__IUX_MODE || '';
  function load() {
    if (MODE) return clone(IUX_SEED);
    try {
      var s = localStorage.getItem(KEY);
      if (s) { var o = JSON.parse(s); if (o && o.version === IUX_SEED.version) return o; }
    } catch (e) {}
    return clone(IUX_SEED);
  }
  var db = load();
  function save() {
    if (MODE && window.IUXSave) return window.IUXSave(db);
    try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) {}
  }
  function reset() { if (MODE) return db; try { localStorage.removeItem(KEY); } catch (e) {} db = clone(IUX_SEED); return db; }

  /* ---------- 날짜 ---------- */
  var pad = function (n) { return (n < 10 ? '0' : '') + n; };
  var now = new Date();
  var today = now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate());
  var stamp = function () { var d = new Date(); return today + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()); };
  var toDate = function (s) { var p = s.slice(0, 10).split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); };
  var days = function (a, b) { return Math.round((toDate(b) - toDate(a)) / 864e5) + 1; };
  var md = function (s) { var p = s.slice(0, 10).split('-'); return (+p[1]) + '/' + (+p[2]); };
  var period = function (j) { return j.start === j.end ? j.start : j.start + ' ~ ' + j.end; };

  /* 나이: 생일 기준 만 나이 — 날짜가 바뀌면 자동 갱신 */
  function age(birth) {
    var b = toDate(birth), a = now.getFullYear() - b.getFullYear();
    if (now.getMonth() < b.getMonth() || (now.getMonth() === b.getMonth() && now.getDate() < b.getDate())) a--;
    return a;
  }
  /* 연차: 시작 연도를 1년차로 계산 — 해가 바뀌면 자동으로 +1 */
  function years(since) { return Math.max(1, now.getFullYear() - since + 1); }

  /* ---------- 조회 ---------- */
  var skill = function (k) { for (var i = 0; i < db.skills.length; i++) if (db.skills[i].k === k) return db.skills[i]; return { k: k, n: k, p4: 0, p6: 0 }; };
  /* 업체 견적 단가(작가 1명·1일): 4시간 이하 p4, 6시간까지 p6, 그 이상은 시간당 (p6-p4)/2 추가 */
  var unitPrice = function (k, h, color) { var s = skill(k), a = color && s.pc4 ? s.pc4 : s.p4, b = color && s.pc6 ? s.pc6 : s.p6; if (h <= 4) return a; if (h <= 6) return b; return b + Math.ceil(h - 6) * Math.round((b - a) / 2); };
  var quoteFee = function (k, h, need, d, color) { return unitPrice(k, h, color) * (need || 1) * (d || 1); };
  /* 작가 1명 몫 = 업체 견적 ÷ 인원 × 배분 비율(기본 70%) */
  var artistPay = function (j) { if (j.fee == null && j.pay != null) return j.pay; return Math.round(j.fee / Math.max(1, j.need) * (db.settings.share || 70) / 100 / 1000) * 1000; };
  /* 'staff' = 운영자가 직접 올린 현장 기록 (스케줄 메뉴). 작가 목록에는 들어가지 않음 */
  var STAFF = { id: 'staff', name: '운영팀', staff: true, skills: [], regions: [], status: 'staff', portfolio: [] };
  var artist = function (id) { if (id === 'staff') return STAFF; for (var i = 0; i < db.artists.length; i++) if (db.artists[i].id === id) return db.artists[i]; return null; };
  var job = function (id) { for (var i = 0; i < db.jobs.length; i++) if (db.jobs[i].id === id) return db.jobs[i]; return null; };
  var won = function (n) { return (Math.round(n) || 0).toLocaleString('ko-KR') + '원'; };
  var man = function (n) { n = Math.round(n) || 0; return n >= 10000 ? (Math.round(n / 1000) / 10).toLocaleString('ko-KR') + '만' : n.toLocaleString('ko-KR'); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };

  /* ---------- 참여·연속 ---------- */
  function history(aid) {
    return db.jobs.filter(function (j) { return j.status !== 'hold' && j.status !== 'cancel' && j.apps.some(function (p) { return p.a === aid; }); })
      .sort(function (x, y) { return x.start < y.start ? 1 : -1; });
  }
  function selectedJobs(aid) {
    return history(aid).filter(function (j) { return j.status !== 'open' && j.status !== 'review' && j.apps.some(function (p) { return p.a === aid && p.s === 'selected'; }); });
  }
  /* 연속 확정: 최근 restWindow일 안의 마감 공고를 최근부터 거꾸로 보며,
     신청한 공고에서 연달아 확정된 횟수. 미선정·휴식 제외가 있으면 끊김 */
  function streak(aid) {
    var list = history(aid).filter(function (j) { return j.status === 'confirmed' || j.status === 'done'; });
    var n = 0, from = new Date(now.getFullYear(), now.getMonth(), now.getDate() - db.settings.restWindow);
    for (var i = 0; i < list.length; i++) {
      if (toDate(list[i].start) < from) break;          /* 계산 기간 밖은 세지 않음 */
      var p = list[i].apps.filter(function (x) { return x.a === aid; })[0];
      if (p.s !== 'selected') break;                    /* 미선정·휴식 제외면 끊김 */
      n++;
    }
    return n;
  }
  var isRest = function (aid) { return streak(aid) >= db.settings.restCount; };
  var count = function (aid) { return selectedJobs(aid).length; };

  /* ---------- 정산 ---------- */
  /* 정산 정보: 프리랜서는 주민등록번호, 개인사업자는 사업자등록번호가 있어야 지급 가능 */
  function hasTaxInfo(a) { return !!(a && a.taxInfo && (a.tax === 'business' ? a.taxInfo.kind === 'biz' : a.taxInfo.kind === 'rrn')); }
  function needInfo() {
    /* 확정·완료 행사가 있는데 정산 정보가 없는 작가 */
    return db.artists.filter(function (a) { return !hasTaxInfo(a) && selectedJobs(a.id).length; });
  }
  function transport(j) { return /서울|경기|인천/.test(j.region) ? 0 : db.settings.transportOutside; }
  /* 원천징수 — 홈택스 · 위택스 신고 방식 그대로
     소득세 = 지급액 × 3% (2027-01-01 이후 지급분은 2%) → 10원 미만 버림
     지방소득세 = 소득세 × 10% → 10원 미만 버림
     소득세가 1,000원 미만이면 떼지 않아요 (소액부징수, 소득세법 제86조) */
  function wht(gross, when) {
    var s = db.settings || {}, ymd = String(when || today).slice(0, 10);
    var total = ymd >= '2027-01-01' ? (s.taxRate2027 != null ? +s.taxRate2027 : 2.2) : (s.taxRate != null ? +s.taxRate : 3.3);
    var ri = Math.round(total / 1.1 * 1000) / 1000;                 /* 소득세율(%) — 3.3 → 3, 2.2 → 2 */
    var inc = Math.floor((+gross || 0) * ri / 1000 + 1e-7) * 10;     /* 10원 미만 버림 */
    if (inc < 1000) inc = 0;
    var loc = Math.floor(inc / 100 + 1e-7) * 10;                     /* 소득세의 10%, 10원 미만 버림 */
    return { inc: inc, loc: loc, tax: inc + loc, rate: total };
  }

  function settlements() {
    var rows = [];
    db.jobs.forEach(function (j) {
      if (j.status !== 'confirmed' && j.status !== 'done') return;
      j.apps.forEach(function (p) {
        if (p.s !== 'selected') return;
        var a = artist(p.a); if (!a) return;
        /* 작가 지급액은 자동 계산하지 않고, 관리자가 행사 후 입력한 금액(j.pays[작가])만 쓴다 */
        var d = days(j.start, j.end), rate = 0;
        var key = j.id + ':' + a.id, paidAt = db.paid[key];
        var set = j.pays && j.pays[a.id] != null && j.pays[a.id] !== '', pay = set ? +j.pays[a.id] || 0 : 0, tr = 0;
        if (!set && paidAt && j.fee != null) { pay = artistPay(j) + transport(j) * d; set = true; } /* 예전에 이미 지급한 건은 그때 금액 유지 */
        var gross = pay;
        var W = a.tax === 'freelancer' ? wht(gross, paidAt || today) : null, tax = W ? W.tax : 0;
        var st = paidAt ? 'paid' : !set ? (j.status === 'done' ? 'needpay' : 'scheduled') : (hasTaxInfo(a) ? 'due' : 'needinfo');
        rows.push({ key: key, job: j, artist: a, days: d, hours: j.hours, rate: rate, pay: pay, set: set, transport: tr, gross: gross, tax: tax, incTax: W ? W.inc : 0, locTax: W ? W.loc : 0, taxRate: W ? W.rate : 0, net: gross - tax,
          state: st, paidAt: paidAt || '', infoOk: hasTaxInfo(a) });
      });
    });
    return rows.sort(function (x, y) { return x.job.start < y.job.start ? 1 : -1; });
  }

  /* ---------- 알림 ---------- */
  function send(type, jid, aids, chans, note) {
    var out = [];
    ['kakao', 'email'].forEach(function (ch) {
      if (!chans[ch]) return;
      if (ch === 'email' && type !== '결과 리포트') return; /* 작가 알림은 카카오 알림톡만 (메일 발송은 껐음) */
      var to = aids.filter(function (id) { var a = artist(id); return a && (ch === 'kakao' ? a.kakao : a.mail); });
      if (!to.length) return;
      var row = { at: stamp(), ch: ch, type: type, jid: jid || '', to: to, note: note || '', test: !(db.settings && db.settings.sendLive === true) };
      db.logs.unshift(row); out.push(row);
    });
    return out;
  }
  /* 공고 알림 대상: 활동 중 + 기술 보유 + 지역 일치 */
  /* 한 공고에 프로그램 여러 개 가능: j.skills = ['caricature','facepainting'], j.needs = { caricature: 2, ... } (예전 공고는 j.skill 하나) */
  function jobSkills(j) { return j && j.skills && j.skills.length ? j.skills : j && j.skill ? [j.skill] : []; }
  function skillsText(j, withN) { var nd = j.needs || {}; return jobSkills(j).map(function (k) { return skill(k).n + (withN && nd[k] ? ' ' + nd[k] + '명' : ''); }).join(' · '); }
  function targets(j) {
    var ks = jobSkills(j);
    return db.artists.filter(function (a) {
      return a.status === 'active' && a.skills.some(function (s) { return ks.indexOf(s.k) > -1; }) && a.regions.indexOf(j.region) > -1;
    }).map(function (a) { return a.id; });
  }

  /* ---------- 상태 라벨 ---------- */
  var JOB_STATE = { hold: ['대기', 'st-hold'], open: ['모집 중', 'st-open'], review: ['선정 대기', 'st-review'], confirmed: ['확정', 'st-ok'], done: ['완료', 'st-done'], cancel: ['취소', 'st-bad'] };
  /* 진행 기록(히스토리): 업체와 연락한 내용과 상태가 바뀐 때를 행사마다 쌓아 둠. 작가에게는 보내지 않음 */
  var HIST = { call: ['전화', 'phone'], msg: ['카톡·문자', 'message-circle'], mail: ['메일', 'mail'], web: ['홈페이지 문의', 'globe'], meet: ['미팅', 'users'], memo: ['메모', 'notebook-pen'], state: ['상태 변경', 'git-commit-horizontal'] };
  function hist(j, k, t) { (j.hist = j.hist || []).push({ at: stamp(), k: HIST[k] ? k : 'memo', t: String(t || '').slice(0, 500) }); }
  var ART_STATE = { active: ['활동 중', 'st-ok'], pending: ['승인 대기', 'st-review'], paused: ['활동 중지', 'st-done'] };
  /* ---------- 현장 후기 ---------- */
  var POST_STATE = { pending: ['검수 대기', 'st-review'], published: ['후기 게시', 'st-ok'], hidden: ['게시 안 함', 'st-done'], private: ['내부 보관', 'st-bad'] };
  var src = function (s) { return /^(data:|https?:|\/)/.test(s) ? s : '../' + s; };
  var postOf = function (jid, aid) { return (db.posts || []).filter(function (p) { return p.job === jid && p.a === aid; })[0]; };
  var postsOf = function (jid) { return (db.posts || []).filter(function (p) { return !jid || p.job === jid; }); };
  /* ---------- 결과 리포트 ---------- */
  var REPORT_STATE = { wait: ['후기 대기', 'st-open'], draft: ['발송 대기', 'st-review'], sent: ['발송 완료', 'st-ok'] };
  /* 행사 하나의 리포트 재료: 선정 작가, 작가별 현장 후기, 참여 인원 합계, 사진 */
  function reportOf(jid) {
    var j = job(jid); if (!j) return null;
    var sel = j.apps.filter(function (p) { return p.s === 'selected'; }).map(function (p) { return artist(p.a); }).filter(Boolean);
    var P = (db.posts || []).filter(function (p) { return p.job === jid; });
    /* 운영자 현장 기록이 있으면 작가 후기를 기다리지 않고 바로 리포트를 보낼 수 있음 */
    var staffRec = P.some(function (p) { return p.a === 'staff'; });
    var missing = staffRec ? [] : sel.filter(function (a) { return !P.some(function (p) { return p.a === a.id; }); });
    var total = P.reduce(function (s, p) { return s + (+p.count || 0); }, 0);
    var hrs = j.hours * days(j.start, j.end);
    var r = (db.reports = db.reports || {})[jid];
    var state = r ? r.state : 'wait';
    return { job: j, artists: sel, posts: P, missing: missing, total: total, hours: hrs, crew: Math.max(sel.length, j.need || 1), perHour: hrs ? Math.round(total / hrs / Math.max(sel.length, j.need || 1)) : 0,
      photos: P.reduce(function (s, p) { return s.concat(p.photos); }, []), rep: r, state: state };
  }
  /* 리포트 만들 차례인 행사: 완료 + 후기 1건 이상 */
  function reportJobs() { return db.jobs.filter(function (j) { return j.status === 'done' && !j.hidden && (db.posts || []).some(function (p) { return p.job === j.id; }); }); }
  function newToken() { var c = 'abcdefghjkmnpqrstuvwxyz23456789', t = ''; for (var i = 0; i < 8; i++) t += c[Math.floor(Math.random() * c.length)]; return t; }

  /* ---------- 작가 평가 ---------- */
  var CRIT = [['work', '작품 완성도'], ['time', '시간 준수'], ['cs', '고객 응대'], ['manner', '현장 매너']];
  var REHIRE = { yes: ['재섭외 추천', 'st-ok'], ok: ['보통', 'st-done'], no: ['재섭외 보류', 'st-bad'] };
  var reviewOf = function (jid, aid) { return (db.reviews || []).filter(function (r) { return r.job === jid && r.a === aid; })[0]; };
  var reviewsOf = function (aid) { return (db.reviews || []).filter(function (r) { return r.a === aid; }).sort(function (x, y) { return x.at < y.at ? 1 : -1; }); };
  var revAvg = function (r) { return CRIT.reduce(function (s, c) { return s + (r.s[c[0]] || 0); }, 0) / CRIT.length; };
  /* 평점: 평가가 있으면 평가 평균, 없으면 등록 때 값 */
  var rating = function (a) { var R = reviewsOf(a.id); if (!R.length) return a.rating || 0; return Math.round(R.reduce(function (s, r) { return s + revAvg(r); }, 0) / R.length * 10) / 10; };
  var needReview = function () {
    var out = [];
    db.jobs.forEach(function (j) { if (j.status !== 'done' || j.hidden) return; j.apps.forEach(function (p) { if (p.s === 'selected' && !reviewOf(j.id, p.a)) out.push({ j: j, a: artist(p.a) }); }); });
    return out;
  };
  var stars = function (v) { var n = Math.round(v); return '<span class="stars-v" aria-label="' + v + '점">' + '★★★★★'.slice(0, n) + '<i>' + '★★★★★'.slice(n) + '</i></span>'; };
  var PAY_STATE = { paid: ['지급 완료', 'st-ok'], due: ['지급 대기', 'st-review'], needinfo: ['정산 정보 미등록', 'st-bad'], scheduled: ['행사 후 정산', 'st-done'], needpay: ['금액 입력 전', 'st-done'] };
  var badge = function (map, k) { var v = map[k] || [k, '']; return '<span class="badge ' + v[1] + '">' + v[0] + '</span>'; };
  var skillChips = function (a) {
    return a.skills.map(function (s) { return '<span class="chip">' + esc(skill(s.k).n) + ' <b>' + years(s.since) + '년차</b></span>'; }).join('');
  };
  var avatar = function (a, cls) {
    var img = a.photo || (a.portfolio && a.portfolio[0]);
    return img ? '<span class="av ' + (cls || '') + '"><img src="' + (/^(data:|https?:|\/)/.test(img) ? img : '../images/' + img + '.jpg') + '" alt=""></span>'
               : '<span class="av ' + (cls || '') + '">' + esc(a.name.slice(-2)) + '</span>';
  };

  /* ---------- UI 공통 ---------- */
  function toast(msg) {
    var t = document.getElementById('toast');
    if (!t) { t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.textContent = msg; t.classList.add('show');
    clearTimeout(t._t); t._t = setTimeout(function () { t.classList.remove('show'); }, 2800);
  }
  function modal(html, onReady) {
    var m = document.createElement('div');
    m.className = 'modal';
    m.innerHTML = '<div class="modal-card" role="dialog" aria-modal="true">' + html + '</div>';
    document.body.appendChild(m);
    var close = function () { m.remove(); document.removeEventListener('keydown', onKey); };
    var onKey = function (e) { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    m.addEventListener('click', function (e) { if (e.target === m || e.target.closest('[data-close]')) close(); });
    if (onReady) onReady(m, close);
    var f = m.querySelector('button,input,select,textarea'); if (f) f.focus();
    return close;
  }
  function icons() { if (window.lucide) lucide.createIcons(); }

  /* ---------- 일정 도우미 (스케줄 달력) ----------
     겹침: 같은 작가가 날짜가 겹치는 두 행사에 확정된 경우 (SystemOne·Gigwell의 중복 배정 경고처럼)
     불가일: 작가가 포털에서 '못 하는 날'로 표시한 날짜 (a.off = ['2026-12-24', …]) */
  var liveJob = function (j) { return !j.hidden && (j.status === 'confirmed' || j.status === 'done'); };
  var selOf = function (j) { return (j.apps || []).filter(function (p) { return p.s === 'selected'; }).map(function (p) { return p.a; }); };
  var overlap = function (a, b) { return a.start <= b.end && b.start <= a.end; };
  var clashes = function (j) {
    var out = []; if (!liveJob(j)) return out;
    selOf(j).forEach(function (aid) {
      db.jobs.forEach(function (k) { if (k !== j && liveJob(k) && overlap(j, k) && selOf(k).indexOf(aid) > -1) out.push({ a: artist(aid), job: k }); });
    });
    return out;
  };
  var isOff = function (aid, d) { var a = artist(aid); return !!(a && a.off && a.off.indexOf(d) > -1); };
  var offIn = function () { return []; }; /* 작가 '못 하는 날' 기능은 뺐음 */
  /* 달력 파일(.ics) 만들기 — 구글·아이폰·아웃룩 캘린더로 가져오기 */
  var ics = function (list, fname, calName) {
    var pad = function (n) { return (n < 10 ? '0' : '') + n; };
    var esc2 = function (s) { return String(s || '').replace(/\\/g, '\\\\').replace(/[,;]/g, function (c) { return '\\' + c; }).replace(/\n/g, '\\n'); };
    var now = new Date(), stamp = now.getUTCFullYear() + pad(now.getUTCMonth() + 1) + pad(now.getUTCDate()) + 'T' + pad(now.getUTCHours()) + pad(now.getUTCMinutes()) + '00Z';
    var L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//IUX ART//Schedule//KO', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:' + esc2(calName || 'IUX ART 일정'), 'X-WR-TIMEZONE:Asia/Seoul'];
    list.forEach(function (ev) {
      var m = String(ev.time || '').match(/(\d+):(\d+)\s*[~\-–—〜～]\s*(\d+):(\d+)/), d = toDate(ev.start), last = toDate(ev.end || ev.start), n = 0;
      while (d <= last && n < 60) {
        var day = d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate());
        L.push('BEGIN:VEVENT', 'UID:' + ev.uid + '-' + day + '@art.iux.kr', 'DTSTAMP:' + stamp);
        if (m) L.push('DTSTART;TZID=Asia/Seoul:' + day + 'T' + pad(+m[1]) + pad(+m[2]) + '00', 'DTEND;TZID=Asia/Seoul:' + day + 'T' + pad(+m[3]) + pad(+m[4]) + '00');
        else { var nx = new Date(d); nx.setDate(nx.getDate() + 1); L.push('DTSTART;VALUE=DATE:' + day, 'DTEND;VALUE=DATE:' + nx.getFullYear() + pad(nx.getMonth() + 1) + pad(nx.getDate())); }
        L.push('SUMMARY:' + esc2(ev.title), 'LOCATION:' + esc2(ev.place), 'DESCRIPTION:' + esc2(ev.desc), 'END:VEVENT');
        d.setDate(d.getDate() + 1); n++;
      }
    });
    L.push('END:VCALENDAR');
    var blob = new Blob([L.join('\r\n')], { type: 'text/calendar;charset=utf-8' }), a2 = document.createElement('a');
    a2.href = URL.createObjectURL(blob); a2.download = fname || 'iuxart-schedule.ics'; document.body.appendChild(a2); a2.click();
    setTimeout(function () { URL.revokeObjectURL(a2.href); a2.remove(); }, 500);
  };

  /* 사진 크게 보기: .port(포트폴리오) 안 사진을 누르면 전체 화면으로 보고 좌우로 넘김 */
  var lightbox = function (list, at) {
    if (!list.length) return;
    var i = at || 0, box = document.createElement('div');
    box.className = 'lbx'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', '사진 크게 보기');
    box.innerHTML = '<img alt=""><button type="button" class="lbx-x" aria-label="닫기">×</button>' + (list.length > 1 ? '<button type="button" class="lbx-p" aria-label="이전 사진">‹</button><button type="button" class="lbx-n" aria-label="다음 사진">›</button><span class="lbx-c"></span>' : '');
    var im = box.querySelector('img'), c = box.querySelector('.lbx-c');
    var show = function () { im.src = list[i]; if (c) c.textContent = (i + 1) + ' / ' + list.length; };
    var go = function (d) { i = (i + d + list.length) % list.length; show(); };
    var close = function () { document.removeEventListener('keydown', key); box.remove(); document.body.style.overflow = ''; };
    var key = function (e) { if (e.key === 'Escape') close(); else if (e.key === 'ArrowLeft') go(-1); else if (e.key === 'ArrowRight') go(1); };
    box.addEventListener('click', function (e) {
      if (e.target.closest('.lbx-p')) go(-1); else if (e.target.closest('.lbx-n')) go(1); else if (e.target === box || e.target.closest('.lbx-x')) close();
    });
    var sx = null; box.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; }, { passive: true });
    box.addEventListener('touchend', function (e) { if (sx == null) return; var dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1); sx = null; });
    document.addEventListener('keydown', key); document.body.appendChild(box); document.body.style.overflow = 'hidden'; show();
    var x = box.querySelector('.lbx-x'); if (x) x.focus();
  };
  if (typeof document !== 'undefined' && !window.__iuxLbx) {
    window.__iuxLbx = 1;
    document.addEventListener('click', function (e) {
      var img = e.target.closest && e.target.closest('.port img'); if (!img) return;
      var all = [].slice.call(img.closest('.port').querySelectorAll('img'));
      lightbox(all.map(function (x) { return x.currentSrc || x.src; }), all.indexOf(img));
    });
  }

  /* 사진 끌어다 놓기: el 위로 파일을 끌면 강조(is-drag)하고, 놓으면 이미지 파일 목록을 take(files)로 넘김 */
  var hasFiles = function (e) { var t = e.dataTransfer && e.dataTransfer.types; return !!t && [].indexOf.call(t, 'Files') > -1; };
  var dropzone = function (el, take) {
    if (!el || el.__dz) return; el.__dz = 1; var n = 0;
    el.addEventListener('dragenter', function (e) { if (!hasFiles(e)) return; e.preventDefault(); n++; el.classList.add('is-drag'); });
    el.addEventListener('dragover', function (e) { if (!hasFiles(e)) return; e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; });
    el.addEventListener('dragleave', function (e) { if (!hasFiles(e)) return; if (--n <= 0) { n = 0; el.classList.remove('is-drag'); } });
    el.addEventListener('drop', function (e) {
      if (!hasFiles(e)) return; e.preventDefault(); n = 0; el.classList.remove('is-drag');
      var F = [].slice.call(e.dataTransfer.files || []).filter(function (f) { return /^image\//.test(f.type); });
      if (F.length) take(F); else toast('사진 파일만 올릴 수 있어요.');
    });
  };
  /* 정해진 칸 밖에 떨어뜨려도 브라우저가 사진을 열어 버리지 않게 */
  if (typeof window !== 'undefined' && !window.__iuxDropGuard) {
    window.__iuxDropGuard = 1;
    ['dragover', 'drop'].forEach(function (ev) { window.addEventListener(ev, function (e) { if (hasFiles(e) && !(e.target.closest && e.target.closest('.is-dz'))) e.preventDefault(); }); });
  }

  /* 행사 날짜가 지난 확정 행사는 자동으로 '완료'로 바꿈 (다음 저장 때 함께 저장됨) */
  (db.jobs || []).forEach(function (j) { if (j.status === 'confirmed' && j.end && j.end < today) { j.status = 'done'; hist(j, 'state', '행사 날짜가 지나 자동으로 완료 처리'); } });

  return {
    get db() { return db; }, save: save, reset: reset,
    PHONE: '010-6601-6143', get phone() { return (db && db.settings && db.settings.phone) || '010-6601-6143'; }, /* 대표 전화: 설정에서 바꾼 값 */
    today: today, stamp: stamp, toDate: toDate, days: days, md: md, period: period, age: age, years: years,
    skill: skill, jobSkills: jobSkills, skillsText: skillsText, unitPrice: unitPrice, quoteFee: quoteFee, artistPay: artistPay, artist: artist, job: job, won: won, man: man, esc: esc,
    history: history, selectedJobs: selectedJobs, streak: streak, isRest: isRest, count: count,
    settlements: settlements, wht: wht, send: send, targets: targets, hasTaxInfo: hasTaxInfo, needInfo: needInfo,
    JOB_STATE: JOB_STATE, HIST: HIST, hist: hist, ART_STATE: ART_STATE, PAY_STATE: PAY_STATE, POST_STATE: POST_STATE, REPORT_STATE: REPORT_STATE, reportOf: reportOf, reportJobs: reportJobs, newToken: newToken, src: src, postOf: postOf, postsOf: postsOf, CRIT: CRIT, REHIRE: REHIRE, reviewOf: reviewOf, reviewsOf: reviewsOf, revAvg: revAvg, rating: rating, needReview: needReview, stars: stars, badge: badge, skillChips: skillChips, avatar: avatar,
    toast: toast, modal: modal, icons: icons, clashes: clashes, isOff: isOff, offIn: offIn, ics: ics, selOf: selOf, lightbox: lightbox, dropzone: function (el, take) { if (el) el.classList.add('is-dz'); dropzone(el, take); }
  };
})();
