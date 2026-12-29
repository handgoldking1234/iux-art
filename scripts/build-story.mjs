// 블로그 원고(public/blog-desk/data/*.json)로 art.iux.kr '행사 스토리' 웹페이지를 만든다.
// 실행: node scripts/build-story.mjs            (오늘 날짜 기준, webDate가 지난 글만 공개)
//       node scripts/build-story.mjs --today 2026-12-09
// 만드는 것: public/story/<id>.html, public/story/index.html, sitemap.xml·rss.xml 의 스토리 항목
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const PUB = path.join(ROOT, 'public');
const DATA = path.join(PUB, 'blog-desk', 'data');
const OUT = path.join(PUB, 'story');
const SITE = 'https://art.iux.kr';
const SECTIONS = ['전시', '체험', '행사'];

const argToday = process.argv.indexOf('--today');
const today = argToday > -1 ? process.argv[argToday + 1]
  : new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10); // 한국 시간

const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmt = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>');
const plain = s => String(s ?? '').replace(/\*\*(.+?)\*\*/g, '$1').replace(/\s+/g, ' ').trim();
const abs = u => /^https?:/.test(u) ? u : SITE + (u.startsWith('/') ? '' : '/') + u;
const addDay = (d, n) => { const t = new Date(d + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
const dot = d => d.replaceAll('-', '.');
const sectionOf = p => SECTIONS.includes(p.section) ? p.section : '행사';
// 전시·체험·공연 정보 글(IUX 현장 글이 아닌 것)은 이 날짜 원고부터 하루에 1편만 웹에 올린다.
// 고르는 순서: 날마다 전시 → 체험 → 행사 차례로 돌아가며, 그 분류의 첫 글. 블로그 원고 데스크에는 그대로 다 남는다.
const ONE_A_DAY_FROM = '2026-12-29';
const isInfo = p => p.category !== 'IUX';

// 사이트 머리·꼬리는 news.html 에서 가져와 링크를 절대 경로로 바꾼다
const news = fs.readFileSync(path.join(PUB, 'news.html'), 'utf8');
const absLinks = h => h
  .replace(/href="index\.html"/g, 'href="/"')
  .replace(/(href|src)="(?!https?:|\/|#|mailto:|tel:)([^"]+)"/g, '$1="/$2"')
  .replace(/<li class="on">/g, '<li>');
const header = absLinks(news.slice(news.indexOf('<header'), news.indexOf('</header>') + 9));
const footer = absLinks(news.slice(news.indexOf('<footer'), news.indexOf('<script src="https://unpkg.com/lucide')));
const verify = (news.match(/<meta name="naver-site-verification"[^>]*>\s*<meta name="google-site-verification"[^>]*>/) || [''])[0];

const CSS = `<style>
.st-wrap{max-width:760px;margin:0 auto}
.st-meta{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin-top:14px;font-size:13px;color:var(--ink-3)}
.st-chip{display:inline-block;padding:3px 12px;border-radius:500px;background:var(--brand);color:#121212;font-weight:800;font-size:12px}
.st-chip.g{background:var(--card);color:var(--ink-2)}
.st-body{font-size:17px;line-height:1.9;color:var(--ink)}
.st-body p{margin:0 0 18px}
.st-body h2{font-size:22px;font-weight:800;margin:40px 0 14px;line-height:1.4}
.st-body ul{margin:0 0 18px;padding-left:22px}.st-body li{margin-bottom:6px}
.st-body figure{margin:26px 0;text-align:center}
.st-body img{max-width:100%;height:auto;border-radius:12px;background:var(--card)}
.st-body figcaption{font-size:13px;color:var(--ink-3);margin-top:8px}
.st-tags{display:flex;flex-wrap:wrap;gap:6px;margin:30px 0}.st-tags span{font-size:13px;color:var(--ink-2);background:var(--card);padding:4px 10px;border-radius:500px}
.st-src{font-size:13px;color:var(--ink-3);border-top:1px solid var(--line);padding-top:16px;margin-top:20px}.st-src a{text-decoration:underline}
.st-cta{background:var(--dark);color:#fff;border-radius:16px;padding:28px;margin:36px 0;text-align:center}
.st-cta h3{font-size:20px;margin:0 0 8px;color:#fff}.st-cta p{color:#bbb;margin:0 0 18px}
.st-cta .btn{display:inline-flex;margin:4px}
.st-filter{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-bottom:26px}
.st-filter button{height:38px;padding:0 18px;border-radius:500px;background:var(--card);font-weight:700}
.st-filter button.on{background:var(--ink);color:var(--bg)}
.st-list{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:18px}
.st-card{background:var(--card);border-radius:14px;overflow:hidden;display:flex;flex-direction:column}
.st-card img{width:100%;aspect-ratio:16/10;object-fit:cover;display:block;background:var(--line)}
.st-card div{padding:14px 16px 18px}
.st-card h2{font-size:16px;line-height:1.45;margin:8px 0 6px;font-weight:800}
.st-card p{font-size:13px;color:var(--ink-2);margin:0;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.st-card time{font-size:12px;color:var(--ink-3)}
.st-nav{display:flex;justify-content:space-between;gap:10px;margin-top:30px;font-size:14px}
.st-nav a{color:var(--ink-2)}.st-nav a:hover{color:var(--ink)}
</style>`;

function head({ title, desc, url, image, type = 'article', ld }) {
  return `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
${verify}
<link rel="canonical" href="${esc(url)}">
<meta property="og:type" content="${type}">
<meta property="og:site_name" content="IUX ART">
<meta property="og:locale" content="ko_KR">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${esc(url)}">
<meta property="og:image" content="${esc(image)}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="alternate" type="application/rss+xml" title="IUX ART" href="${SITE}/rss.xml">
${ld ? `<script type="application/ld+json">${JSON.stringify(ld)}</script>` : ''}
<script src="/js/iux-config.js" defer></script><script src="/js/cloud.js" defer></script>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Figtree:wght@500;700;800;900&family=Noto+Sans+KR:wght@400;500;700;800&family=Nanum+Pen+Script&display=swap">
<link rel="stylesheet" href="/css/common.css">
${CSS}
</head>
<body>
${header}
<main>`;
}
const tail = `</main>
${footer}<script src="https://unpkg.com/lucide@0.460.0/dist/umd/lucide.min.js"></script>
<script src="/js/common.js"></script>
</body>
</html>
`;

function body(p) {
  return p.blocks.map(b => {
    if (b.t === 'h') return `<h2>${fmt(b.text)}</h2>`;
    if (b.t === 'p') return `<p>${fmt(b.text)}</p>`;
    if (b.t === 'ul') return `<ul>${b.items.map(i => `<li>${fmt(i)}</li>`).join('')}</ul>`;
    if (b.t === 'img') return `<figure><img src="${esc(abs(b.src))}" alt="${esc(b.caption || p.title)}" loading="lazy" referrerpolicy="no-referrer"><figcaption>${esc(b.caption || '')}${b.credit ? ' · ' + esc(b.credit) : ''}</figcaption></figure>`;
    return '';
  }).join('\n');
}
const firstImg = p => { const b = p.blocks.find(x => x.t === 'img'); return b ? abs(b.src) : SITE + '/images/og.jpg'; };
const summary = p => { const b = p.blocks.find(x => x.t === 'p'); return plain(b ? b.text : p.title).slice(0, 140); };

// 1) 공개할 글 모으기
const files = fs.readdirSync(DATA).filter(f => /^\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort();
const posts = [];
for (const f of files) {
  const day = JSON.parse(fs.readFileSync(path.join(DATA, f), 'utf8'));
  let pick = null;
  if (day.date >= ONE_A_DAY_FROM) {
    const info = (day.posts || []).filter(p => p.web !== false && isInfo(p));
    const turn = SECTIONS[Math.round(Date.parse(day.date + 'T00:00:00Z') / 864e5) % SECTIONS.length];
    pick = (info.find(p => sectionOf(p) === turn) || info[0] || {}).id;
  }
  for (const p of day.posts || []) {
    if (p.web === false) continue;
    if (pick !== null && isInfo(p) && p.id !== pick) continue;
    const webDate = p.webDate || addDay(day.date, 1);
    if (webDate > today) continue;
    if (!/^[a-z0-9-]+$/.test(p.id)) throw new Error('id 는 영문 소문자·숫자·- 만: ' + p.id);
    posts.push({ ...p, date: day.date, webDate, section: sectionOf(p) });
  }
}
posts.sort((a, b) => b.webDate.localeCompare(a.webDate) || b.date.localeCompare(a.date));

// 목록 순서: 'pin'(1, 2 …)을 단 글을 맨 위에 고정하고, 나머지는 최신순
const listed = posts.filter(p => p.pin).sort((a, b) => a.pin - b.pin).concat(posts.filter(p => !p.pin));

// 2) 글 페이지
fs.mkdirSync(OUT, { recursive: true });
for (const f of fs.readdirSync(OUT)) if (f.endsWith('.html')) fs.unlinkSync(path.join(OUT, f));
posts.forEach((p, i) => {
  const url = `${SITE}/story/${p.id}.html`;
  const desc = summary(p);
  const ld = { '@context': 'https://schema.org', '@type': 'BlogPosting', headline: p.title, description: desc, image: [firstImg(p)], datePublished: p.webDate + 'T07:00:00+09:00', author: { '@type': 'Organization', name: 'IUX ART' }, publisher: { '@type': 'Organization', name: 'IUX ART', logo: { '@type': 'ImageObject', url: SITE + '/images/og.jpg' } }, mainEntityOfPage: url, keywords: (p.tags || []).join(', ') };
  const newer = posts[i - 1], older = posts[i + 1];
  const html = head({ title: `${p.title} | IUX ART 행사 스토리`, desc, url, image: firstImg(p), ld }) + `
<section class="subhero center"><div class="wrap">
  <nav class="crumb" aria-label="현재 위치"><a href="/">홈</a><i data-lucide="chevron-right"></i><a href="/story/">행사 스토리</a><i data-lucide="chevron-right"></i><a href="/story/?c=${encodeURIComponent(p.section)}">${esc(p.section)}</a></nav>
  <h1 style="max-width:820px;margin-inline:auto;font-size:clamp(26px,3.6vw,40px)">${esc(p.title)}</h1>
  <div class="st-meta"><span class="st-chip">${esc(p.section)}</span>${p.region ? `<span class="st-chip g">${esc(p.region)}</span>` : ''}<time datetime="${p.webDate}">${dot(p.webDate)}</time></div>
</div></section>
<section class="sec-sm"><div class="wrap"><article class="st-wrap st-body">
${body(p)}
<div class="st-tags">${(p.tags || []).map(t => `<span>#${esc(t)}</span>`).join('')}</div>
<div class="st-cta"><h3>우리 행사에도 라이브 아트 부스를</h3><p>체험행사·캐리커처·페이스페인팅 등 14가지 프로그램으로 전국 어디든 찾아갑니다. 일정과 인원에 맞춰 맞춤 견적을 안내해 드려요.</p><a class="btn btn-sm" style="background:var(--brand);color:#121212" href="/quote.html">견적 문의하기</a><a class="btn btn-sm" style="background:#2a2a2a;color:#fff" href="tel:010-6601-6143">010-6601-6143</a></div>
${p.sources && p.sources.length ? `<div class="st-src">참고한 공식 안내: ${p.sources.map(s => `<a href="${esc(s.url)}" target="_blank" rel="noopener nofollow">${esc(s.title)}</a>`).join(' · ')}<br>행사 일정과 운영 내용은 주최 측 사정으로 바뀔 수 있으니 방문 전 공식 안내를 확인해 주세요.</div>` : ''}
<nav class="st-nav">${older ? `<a href="/story/${older.id}.html">← ${esc(older.title.slice(0, 28))}…</a>` : '<span></span>'}${newer ? `<a href="/story/${newer.id}.html">${esc(newer.title.slice(0, 28))}… →</a>` : ''}</nav>
</article></div></section>
` + tail;
  fs.writeFileSync(path.join(OUT, p.id + '.html'), html);
});

// 3) 목록 페이지
const listDesc = '전국 전시·체험·행사 소식과 IUX ART 라이브 아트 현장 이야기. 서울·경기·부산·전주 등 가볼 만한 축제와 체험 정보를 매일 전합니다.';
const list = head({ title: '행사 스토리 — 전시·체험·행사 소식 | IUX ART', desc: listDesc, url: SITE + '/story/', image: SITE + '/images/og.jpg', type: 'website' }) + `
<section class="subhero center"><div class="wrap">
  <nav class="crumb" aria-label="현재 위치"><a href="/">홈</a><i data-lucide="chevron-right"></i><span>행사 스토리</span></nav>
  <span class="eyebrow">Story</span>
  <h1>행사 스토리</h1>
  <p class="lead" style="margin-inline:auto;max-width:none">전국의 전시·체험·행사 소식과 IUX ART 현장 이야기를 매일 전합니다.</p>
</div></section>
<section class="sec-sm"><div class="wrap">
  <div class="st-filter" role="tablist"><button class="on" data-c="">전체 ${posts.length}</button>${SECTIONS.map(s => `<button data-c="${s}">${s} ${posts.filter(p => p.section === s).length}</button>`).join('')}</div>
  <div class="st-list">
${listed.map(p => `    <a class="st-card" href="/story/${p.id}.html" data-c="${esc(p.section)}"><img src="${esc(firstImg(p))}" alt="${esc(p.title)}" loading="lazy" referrerpolicy="no-referrer"><div><span class="st-chip">${esc(p.section)}</span>${p.region ? ` <span class="st-chip g">${esc(p.region)}</span>` : ''}<h2>${esc(p.title)}</h2><p>${esc(summary(p))}</p><time datetime="${p.webDate}">${dot(p.webDate)}</time></div></a>`).join('\n') || '    <p style="text-align:center;color:var(--ink-3)">곧 첫 이야기가 올라옵니다.</p>'}
  </div>
</div></section>
<script>
(function(){var bs=document.querySelectorAll('.st-filter button'),cs=document.querySelectorAll('.st-card');
function go(c){bs.forEach(function(b){b.classList.toggle('on',b.dataset.c===c)});cs.forEach(function(a){a.style.display=!c||a.dataset.c===c?'':'none'})}
bs.forEach(function(b){b.onclick=function(){go(b.dataset.c);history.replaceState(null,'',b.dataset.c?'?c='+encodeURIComponent(b.dataset.c):'./')}});
var q=new URLSearchParams(location.search).get('c');if(q)go(q);})();
</script>
` + tail;
fs.writeFileSync(path.join(OUT, 'index.html'), list);

// 4) sitemap.xml — 스토리 항목만 갈아 끼움
const smPath = path.join(PUB, 'sitemap.xml');
let sm = fs.readFileSync(smPath, 'utf8').split('\n').filter(l => !l.includes(SITE + '/story/')).join('\n');
const smItems = [`  <url><loc>${SITE}/story/</loc><lastmod>${posts[0]?.webDate || today}</lastmod><priority>0.8</priority></url>`]
  .concat(posts.map(p => `  <url><loc>${SITE}/story/${p.id}.html</loc><lastmod>${p.webDate}</lastmod><priority>0.7</priority></url>`));
sm = sm.replace('</urlset>', smItems.join('\n') + '\n</urlset>');
fs.writeFileSync(smPath, sm);

// 5) rss.xml — 최신 스토리 50개를 맨 앞에
const rssPath = path.join(PUB, 'rss.xml');
let rss = fs.readFileSync(rssPath, 'utf8').replace(/<item><title>[^]*?<\/item>/g, m => m.includes(SITE + '/story/') ? '' : m);
const rssItems = posts.slice(0, 50).map(p => `<item><title>${esc(p.title)}</title><link>${SITE}/story/${p.id}.html</link><guid>${SITE}/story/${p.id}.html</guid><pubDate>${new Date(p.webDate + 'T07:00:00+09:00').toUTCString()}</pubDate><category>${esc(p.section)}</category><description>${esc(summary(p))}</description></item>`).join('');
rss = rss.replace('<language>ko</language>', '<language>ko</language>' + rssItems);
fs.writeFileSync(rssPath, rss);

console.log(`행사 스토리: 공개 ${posts.length}편 (기준일 ${today})`);
