/* IUX ART 방문 기록 (관리자 > 유입 분석)
   - 어디서 들어왔는지(검색·블로그·카톡 등), 기기, 지역(서버에서 대략 판별), 본 페이지만 남겨요. 이름·연락처·IP는 남기지 않아요.
   - 관리자 화면을 연 브라우저는 집계에서 빠져요. */
(function () {
  try {
    if (location.protocol === 'file:' || /^(localhost|127\.)/.test(location.hostname)) return;
    var ls = window.localStorage, ss = window.sessionStorage;
    if (/[?&]notrack=1/.test(location.search)) ls.setItem('iuxNoTrack', '1');
    if (ls.getItem('iuxNoTrack') === '1' || navigator.webdriver) return;
    var rnd = function () { return Math.random().toString(36).slice(2, 10) + Date.now().toString(36); };
    var vid = ls.getItem('iuxVid'); if (!vid) { vid = rnd(); ls.setItem('iuxVid', vid); }
    var last = +(ss.getItem('iuxLast') || 0), sid = ss.getItem('iuxSid'), land = false;
    if (!sid || Date.now() - last > 30 * 60e3) { sid = rnd(); ss.setItem('iuxSid', sid); land = true; }
    ss.setItem('iuxLast', String(Date.now()));
    var p = new URLSearchParams(location.search);
    var body = {
      vid: vid, sid: sid, land: land, path: location.pathname, title: document.title.slice(0, 120), ref: document.referrer || '',
      us: p.get('utm_source') || '', um: p.get('utm_medium') || '', uc: p.get('utm_campaign') || '',
      sc: screen.width + 'x' + screen.height, tm: navigator.maxTouchPoints > 1
    };
    var t0 = Date.now(), id = 0, sent = false;
    fetch('/api/track', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), keepalive: true })
      .then(function (r) { return r.json(); }).then(function (o) { id = o && o.id || 0; }).catch(function () {});
    var bye = function () {
      if (!id || sent) return; sent = true;
      var b = JSON.stringify({ id: id, vid: vid, dur: Date.now() - t0 });
      if (navigator.sendBeacon) navigator.sendBeacon('/api/track', new Blob([b], { type: 'application/json' }));
      else fetch('/api/track', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: b, keepalive: true });
    };
    addEventListener('pagehide', bye);
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') bye(); else { sent = false; } });
  } catch (e) {}
})();
