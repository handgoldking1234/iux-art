/* 견적서 문서 양식 (표 양식 · 공급자 칸 · 한글 금액 · 직인)
   - 화면 보기, 인쇄·PDF 모두 이 함수 하나로 만든다.
   - 직인·주소·입금 계좌는 코드에 넣지 않고 운영 설정(settings.est)에서 받는다. */
(function () {
  var E = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var num = function (n) { return (Math.round(n) || 0).toLocaleString('ko-KR'); };
  var DAYS = ['일', '월', '화', '수', '목', '금', '토'];
  var day = function (d) { var t = new Date(d + 'T00:00:00'); return isNaN(t) ? '' : ' (' + DAYS[t.getDay()] + ')'; };
  var dot = function (d) { return d ? d.replace(/-/g, '. ') + day(d) : ''; };
  var kdate = function (d) { var p = String(d || '').split('-'); return p.length === 3 ? p[0] + '년 ' + (+p[1]) + '월 ' + (+p[2]) + '일' : (d || ''); };
  /* 500000 → 오십만 */
  function han(n) {
    n = Math.round(n) || 0; if (!n) return '영';
    var D = ['', '일', '이', '삼', '사', '오', '육', '칠', '팔', '구'], U = ['', '십', '백', '천'], B = ['', '만', '억', '조'], out = '', b = 0;
    while (n > 0) {
      var part = n % 10000, s = '';
      for (var i = 0; i < 4; i++) { var d = Math.floor(part / Math.pow(10, i)) % 10; if (d) s = D[d] + U[i] + s; }
      if (s) out = s + B[b] + out;
      n = Math.floor(n / 10000); b++;
    }
    return out;
  }
  window.IUX_EST_DOC = function (e, o) {
    o = o || {};
    var items = e.items || [], sum = items.reduce(function (s, it) { return s + (+it.q || 0) * (+it.p || 0); }, 0);
    var inc = e.vat === 'inc', vatTxt = inc ? '부가세 포함' : '부가세 별도';
    /* 비교 견적(e.choice): 품목 한 줄이 한 가지 안. 합계를 더하지 않고 안별로 보여 준다 */
    var ch = !!e.choice, AB = 'ABCDEFGH';
    var tag = function (i) { return AB.charAt(i) + '안'; };
    var period = !e.start ? '' : (!e.end || e.end === e.start ? dot(e.start) : dot(e.start) + ' ~ ' + dot(e.end));
    var rows = items.map(function (it, k) {
      return '<tr><td class="l">' + (ch ? '<b>' + tag(k) + '</b> · ' : '') + E(it.n) + '</td><td>' + E(it.d || '') + '</td><td>' + E(it.q) + '</td><td>' + E(it.u || '') + '</td><td class="r">' + num(+it.p) + '</td><td class="r">' + num(it.q * it.p) + '</td><td class="s">' + E(it.r || '') + '</td></tr>';
    }).join('');
    var notes = [], hasImgs = (e.imgs || []).some(function (x) { return x && x.src; });
    if (!hasImgs && (period || e.time)) notes.push('행사 일정 : ' + [period, e.time].filter(Boolean).join(' · '));
    if (!hasImgs && e.place) notes.push('행사 장소 : ' + e.place);
    String(e.notes || '').split('\n').forEach(function (x) { if (x.trim()) notes.push(x.trim()); });
    /* 품목 아래 안내 한 줄 (e.itemNote, 예: 출장비 무료 · VAT 별도) — 금액 없이 규격 칸에만 적는다 */
    var nRows = items.length;
    if (e.itemNote) { rows += '<tr class="inote"><td></td><td class="b">' + E(e.itemNote) + '</td><td></td><td></td><td></td><td></td><td></td></tr>'; nRows++; }
    /* 특기사항이 길면 빈 줄을 줄여 A4 한 장에 맞춘다 */
    var imgs = (e.imgs || []).filter(function (x) { return x && x.src; });
    for (var i = nRows; i < (o.rows || (imgs.length ? 0 : Math.max(3, 8 - Math.max(0, notes.length - 7)))); i++) rows += '<tr class="blank"><td>&nbsp;</td><td></td><td></td><td></td><td></td><td></td><td></td></tr>';
    var seal = o.seal ? '<img class="seal" src="' + E(o.seal) + '" alt="">' : '';
    return '<div class="es2' + (hasImgs ? ' tight' : '') + '">' +
      '<p class="no">No : ' + E(e.no || '') + '</p><h1>견 적 서</h1>' +
      '<div class="top"><div class="to"><p class="dt">' + E(kdate(e.at)) + '</p><p class="nm"><b>' + E(e.to || '') + '</b><span>귀하</span></p>' + (e.ref ? '<p class="rf">참조 : ' + E(e.ref) + '</p>' : '') + '<p class="say">아래와 같이 견적합니다.</p></div>' +
      '<table class="sup"><colgroup><col style="width:30px"><col style="width:62px"><col><col style="width:50px"><col style="width:88px"></colgroup>' +
      '<tr><th rowspan="5" class="v">공<br>급<br>자</th><th>등록번호</th><td colspan="3" class="b">424-41-01509</td></tr>' +
      '<tr><th>상 호<br><small>(법인명)</small></th><td>다마유 (IUX ART)</td><th>대표자</th><td class="ceo">손금왕 (인)' + seal + '</td></tr>' +
      '<tr><th>주 소</th><td colspan="3">' + E(o.addr || '경기도 과천시 과천대로8길 65') + '</td></tr>' +
      '<tr><th>업 태</th><td>도매·서비스</td><th>종 목</th><td>시각디자인</td></tr>' +
      '<tr><th>전화번호</th><td>' + E(o.phone || '010-6601-6143') + '</td><th>이메일</th><td>art@iux.kr</td></tr></table></div>' +
      (ch ? '<table class="tot"><tr><th>합 계 금 액<br><small>(' + vatTxt + ' · 택1)</small></th><td class="cmp">' + items.map(function (it, k) { var v = (+it.q || 0) * (+it.p || 0); return '<p><b>' + tag(k) + '</b> ' + E(it.d || it.n) + ' : 일금 ' + han(v) + '원정 ( ₩ ' + num(v) + ' )</p>'; }).join('') + '</td></tr></table>'
        : '<table class="tot"><tr><th>합 계 금 액<br><small>(' + vatTxt + ')</small></th><td>일금 ' + han(sum) + '원정 ( ₩ ' + num(sum) + ' ) ' + vatTxt + '</td></tr></table>') +
      '<table class="it"><colgroup><col style="width:23%"><col style="width:27%"><col style="width:6%"><col style="width:7%"><col style="width:11%"><col style="width:12%"><col></colgroup>' +
      '<thead><tr><th>품 명</th><th>규 격</th><th>수량</th><th>단위</th><th>단 가</th><th>금 액</th><th>비 고</th></tr></thead><tbody>' + rows + '</tbody>' +
      (ch && hasImgs ? '</table>' : ch ? '<tfoot>' + items.map(function (it, k) { var v = (+it.q || 0) * (+it.p || 0); return '<tr><th colspan="5">' + tag(k) + ' 합계 (' + vatTxt + ')</th><td class="r b">' + num(v) + '</td><td></td></tr>'; }).join('') + '</tfoot></table>' :
      '<tfoot><tr><th colspan="5">공 급 가 액</th><td class="r">' + num(inc ? Math.round(sum / 1.1) : sum) + '</td><td></td></tr>' +
      '<tr><th colspan="5">부 가 세</th><td class="r">' + (inc ? num(sum - Math.round(sum / 1.1)) : '별도') + '</td><td></td></tr>' +
      '<tr><th colspan="5">합 계 (' + vatTxt + ')</th><td class="r b">' + num(sum) + '</td><td></td></tr></tfoot></table>') +
      (notes.length ? '<table class="nt"><tr><th>특 기 사 항</th></tr>' + notes.map(function (x) { return '<tr><td>※ ' + E(x) + '</td></tr>'; }).join('') + '</table>' : '') +
      '<table class="ev"><tr><th>행 사 일</th><td>' + E(period) + (hasImgs && e.time ? '<br>' + E(e.time) : '') + '</td><th>행사장소</th><td>' + E(e.place || '') + '</td><th>결제방법</th><td class="b">계좌이체' + (o.bank ? '<br>' + E(o.bank) : '') + '</td></tr></table>' +
      (imgs.length ? '<table class="ims"><tr><th colspan="' + imgs.length + '">참 고 이 미 지</th></tr><tr>' + imgs.map(function (x) { return '<td><img src="' + E(x.src) + '" alt=""><p>' + E(x.cap || '') + '</p></td>'; }).join('') + '</tr></table>' : '') +
      (e.img ? '<table class="im"><tr><th>참 고 이 미 지' + (e.imgNote ? ' (' + E(e.imgNote) + ')' : '') + '</th></tr><tr><td><img src="' + E(e.img) + '" alt=""></td></tr></table>' : '') +
      '</div>';
  };
  /* 화면·인쇄 공통 스타일 (문서 안에 같이 넣어 어디서든 같은 모양) */
  window.IUX_EST_CSS = '.es2{width:720px;max-width:none;margin:0 auto;color:#000;background:#fff;font-size:11.5px;line-height:1.45;font-family:"Noto Sans KR","Noto Sans CJK KR","Malgun Gothic",sans-serif;-webkit-print-color-adjust:exact;print-color-adjust:exact}' +
    '.es2 *{box-sizing:border-box}.es2 p{margin:0}.es2 .no{font-size:10px}' +
    '.es2 h1{text-align:center;font-size:27px;font-weight:700;letter-spacing:.35em;margin:6px 0 22px;padding-left:.35em}.es2 h1{text-decoration:underline;text-decoration-style:double;text-underline-offset:6px}' +
    '.es2 table{border-collapse:collapse;width:100%;table-layout:fixed;margin:0 0 16px;border:2px solid #000}' +
    '.es2 th,.es2 td{border:1px solid #000;padding:5px 6px;text-align:center;vertical-align:middle;font-weight:400;word-break:keep-all;overflow-wrap:anywhere}' +
    '.es2 th{background:#efefef;font-weight:500}.es2 small{font-size:10px}.es2 .b{font-weight:700}.es2 .r{text-align:right;padding-right:10px}.es2 .l{text-align:left;padding-left:9px}.es2 .s{font-size:10.5px}' +
    '.es2 .top{display:flex;gap:14px;align-items:flex-start;margin-bottom:16px}.es2 .to{flex:1;padding-top:6px}.es2 .to .dt{text-align:center;margin-bottom:14px}' +
    '.es2 .to .nm{display:flex;justify-content:space-between;align-items:baseline;gap:8px;padding:0 14px 0 12px;font-size:13px}.es2 .to .nm span{font-size:11.5px}.es2 .to .rf{padding:14px 0 0 12px}.es2 .to .say{text-align:center;margin-top:34px}' +
    '.es2 .sup{width:442px;flex:none;margin:0}.es2 .sup .v{font-weight:700;font-size:12.5px;line-height:1.7}.es2 .sup td{height:26px}.es2 .sup .b{font-size:13px}' +
    '.es2 .ceo{position:relative;text-align:left;padding-left:10px}.es2 .seal{position:absolute;right:3px;top:50%;width:36px;height:36px;transform:translateY(-50%)}' +
    '.es2 .tot th{width:156px;font-weight:700}.es2 .tot td{font-size:15px;font-weight:700;padding:7px}.es2 .tot td.cmp{font-size:13.5px;text-align:left;padding:6px 16px;line-height:1.75}' +
    '.es2 .it th{font-weight:700;padding:3px}.es2 .it td{height:27px}.es2 .it tfoot th{font-weight:700}' +
    '.es2 .nt th{font-weight:700;padding:2px}.es2 .nt td{text-align:left;padding:4px 10px}' +
    '.es2 .ev th{width:76px;font-weight:500}.es2 .ev td{padding:5px 6px}.es2 .ev td.b{width:226px}' +
    '.es2.tight h1{margin:2px 0 14px}.es2.tight table{margin-bottom:11px}.es2.tight .top{margin-bottom:11px}.es2.tight .to .say{margin-top:24px}' +
    '.es2 .ims th{font-weight:700;padding:2px}.es2 .ims td{padding:6px;vertical-align:top}.es2 .ims img{display:block;width:100%;height:132px;object-fit:cover;border-radius:2px}.es2 .ims p{margin:5px 0 0;font-size:11px;font-weight:700}' +
    '.es2 .im th{font-weight:700;padding:2px}.es2 .im td{padding:8px}.es2 .im img{max-width:100%;max-height:230px}' +
    '@media print{@page{size:A4;margin:12mm 10mm}body{padding:0!important}}';
})();
