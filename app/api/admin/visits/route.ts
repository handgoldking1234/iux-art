/* 관리자: 유입 분석 (기간별 방문자·유입 경로·기기·지역·페이지)
   - 2026-12-12부터: iuxart.visits (지역 포함)
   - 그 전: studio(IUX Cloud) public.pageviews 기록을 함께 보여 줌 (지역 정보 없음) */
import { handler, json } from '@/lib/http';
import { q } from '@/lib/db';
import { sourceOf } from '@/lib/visit';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

type V = { at: string; vid: string; sid: string; path: string; title: string; landing: boolean; source: string; ref_host: string; keyword: string; utm: string; device: string; os: string; browser: string; region: string; city: string; dur: number | null };

const KST = 9 * 3600e3;
const day = (t: string | Date) => new Date(new Date(t).getTime() + KST).toISOString().slice(0, 10);
const top = (m: Map<string, number>, n = 50) => Array.from(m.entries()).sort((a, b) => b[1] - a[1]).slice(0, n);
const inc = (m: Map<string, number>, k: string, v = 1) => m.set(k, (m.get(k) || 0) + v);
const APP_UA: Record<string, string> = { '카카오톡': 'KAKAOTALK', '인스타그램 앱': 'Instagram', '페이스북 앱': 'FBAN', '밴드 앱': 'BAND/' };

export const GET = handler('admin', async (req) => {
  const u = new URL(req.url);
  const days = Math.max(1, Math.min(365, Number(u.searchParams.get('days')) || 30));
  const today0 = new Date(Date.parse(day(new Date()) + 'T00:00:00+09:00'));
  const since = new Date(today0.getTime() - (days - 1) * 86400e3);

  const rows = await q<V>(`select at, vid, sid, path, title, landing, source, ref_host, keyword, utm, device, os, browser, region, city, dur
    from iuxart.visits where at >= $1 order by at limit 50000`, [since.toISOString()]);
  const first = await q<{ t: string | null }>('select min(at) t from iuxart.visits');
  const t0 = first[0]?.t ? new Date(first[0].t) : new Date();

  /* 이전 기록 (studio 방문 통계) */
  let legacy: V[] = [];
  if (since < t0) {
    try {
      /* 800x600 PC는 자동 점검 프로그램(사람 아님)이라 뺌 */
      const old = await q<any>(`select created_at as at, sid, path, title, ref_host, source, keyword, device, os, browser, screen, duration
        from public.pageviews where site_id = 'iux-art' and created_at >= $1 and created_at < $2 and not (device = 'pc' and screen = '800x600') order by created_at limit 50000`, [since.toISOString(), t0.toISOString()]);
      const seen = new Set<string>();
      legacy = old.map((r: any) => {
        const land = !seen.has(r.sid); seen.add(r.sid);
        const src = r.source === 'direct' || !r.ref_host ? sourceOf('', APP_UA[r.browser] || '', '', '') : sourceOf(r.ref_host, '', '', 'art.iux.kr');
        /* 예전 기록엔 사람 번호가 없어 기기·운영체제·브라우저·화면 크기가 같으면 같은 사람으로 셈 (대략) */
        return { at: r.at, vid: [r.device, r.os, r.browser, r.screen].join('|'), sid: r.sid, path: r.path, title: r.title || '', landing: land && src !== '내부 이동', source: src, ref_host: r.ref_host || '', keyword: r.keyword || '', utm: '', device: r.device || 'pc', os: r.os || '', browser: r.browser || '', region: '', city: '', dur: r.duration ?? null };
      });
    } catch { legacy = []; }
  }
  const all = legacy.concat(rows);

  /* 방문(세션) 단위로 묶기 */
  type S = { sid: string; vid: string; at: string; source: string; ref: string; device: string; os: string; browser: string; region: string; city: string; land: string; pages: number; dur: number; utm: string; keyword: string };
  const ses = new Map<string, S>();
  for (const r of all) {
    const k = r.sid || r.vid + r.at;
    let x = ses.get(k);
    if (!x) { x = { sid: k, vid: r.vid, at: r.at, source: r.source, ref: r.ref_host, device: r.device, os: r.os, browser: r.browser, region: r.region, city: r.city, land: r.path, pages: 0, dur: 0, utm: r.utm, keyword: r.keyword }; ses.set(k, x); }
    if (r.landing) { x.source = r.source; x.ref = r.ref_host; x.land = r.path; x.utm = r.utm || x.utm; x.keyword = r.keyword || x.keyword; }
    x.pages++; x.dur += Math.max(0, Number(r.dur) || 0);
  }
  const S = Array.from(ses.values()).map((x) => (x.source === '내부 이동' ? { ...x, source: '직접 방문' } : x));

  const titles = new Map<string, string>();
  all.forEach((r) => { if (r.title && !titles.has(r.path)) titles.set(r.path, r.title); });

  const daily = new Map<string, { v: Set<string>; s: number; p: number }>();
  for (let t = since.getTime(); t <= today0.getTime(); t += 86400e3) daily.set(day(new Date(t)), { v: new Set(), s: 0, p: 0 });
  all.forEach((r) => { const d = daily.get(day(r.at)); if (d) { d.p++; d.v.add(r.vid); } });
  S.forEach((x) => { const d = daily.get(day(x.at)); if (d) d.s++; });

  const by = (f: (x: S) => string) => { const m = new Map<string, number>(); S.forEach((x) => inc(m, f(x) || '알 수 없음')); return top(m); };
  const pages = new Map<string, number>(); all.forEach((r) => inc(pages, r.path || '/'));
  const hours = new Array(24).fill(0); S.forEach((x) => { hours[new Date(new Date(x.at).getTime() + KST).getUTCHours()]++; });

  const inq = await q<{ n: string; m: string }>(`select count(*) filter (where kind = '행사 견적 문의') n, count(*) m from iuxart.inquiries where created_at >= $1 and kind <> '정산 정보 열람'`, [since.toISOString()]);
  const geoS = S.filter((x) => x.region);

  return json({
    days, since: day(since), until: day(new Date()), regionFrom: day(t0), legacy: legacy.length > 0,
    kpi: {
      visitors: new Set(all.map((r) => r.vid)).size, sessions: S.length, views: all.length,
      avgDur: S.length ? Math.round(S.reduce((a, x) => a + x.dur, 0) / S.length) : 0,
      bounce: S.length ? Math.round(S.filter((x) => x.pages === 1).length / S.length * 100) : 0,
      inquiries: Number(inq[0]?.n || 0), inquiriesAll: Number(inq[0]?.m || 0),
    },
    daily: Array.from(daily.entries()).map(([d, x]) => [d, x.v.size, x.s, x.p]),
    source: by((x) => x.source), device: by((x) => x.device), os: by((x) => x.os), browser: by((x) => x.browser),
    region: (() => { const m = new Map<string, number>(); geoS.forEach((x) => inc(m, x.region)); return top(m); })(),
    city: (() => { const m = new Map<string, number>(); geoS.forEach((x) => inc(m, x.region === '해외' ? '해외 · ' + (x.city || '') : x.city || x.region)); return top(m, 15); })(),
    geoSessions: geoS.length,
    pages: top(pages, 15).map(([p, n]) => [p, titles.get(p) || '', n]),
    landing: by((x) => x.land).slice(0, 10).map(([p, n]) => [p, titles.get(p) || '', n]),
    refs: by((x) => x.ref).filter(([h]) => h !== '알 수 없음').slice(0, 12),
    keywords: by((x) => x.keyword).filter(([h]) => h !== '알 수 없음').slice(0, 12),
    utm: by((x) => x.utm).filter(([h]) => h !== '알 수 없음').slice(0, 12),
    hours,
    recent: S.slice(-40).reverse().map((x) => ({ at: x.at, source: x.source, ref: x.ref, device: x.device, os: x.os, browser: x.browser, region: x.region, city: x.city, land: x.land, pages: x.pages, dur: x.dur })),
  });
});
