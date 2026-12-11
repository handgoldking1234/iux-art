/* 홈페이지 방문 기록 (유입 분석). 로그인 필요 없음, IP는 저장하지 않음 */
import { handler, json } from '@/lib/http';
import { q } from '@/lib/db';
import { sourceOf, keywordOf, deviceOf, isBot, geoOf } from '@/lib/visit';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const s = (v: any, n: number) => String(v ?? '').slice(0, n);

export const POST = handler(null, async (req) => {
  let b: any = {};
  try { const t = await req.text(); if (t.length > 4000) return json({ ok: false }); b = JSON.parse(t || '{}'); } catch { return json({ ok: false }); }
  const ua = req.headers.get('user-agent') || '';
  if (isBot(ua)) return json({ ok: true });
  const vid = s(b.vid, 40);

  /* 머문 시간: 페이지를 떠날 때 한 번 더 보냄 */
  if (b.id && b.dur != null) {
    const dur = Math.max(0, Math.min(3 * 3600e3, Math.round(Number(b.dur) || 0)));
    await q('update iuxart.visits set dur = $1 where id = $2 and vid = $3 and at > now() - interval \'1 day\'', [dur, Number(b.id) || 0, vid]);
    return json({ ok: true });
  }

  let ref = s(b.ref, 500), refHost = '';
  try { refHost = ref ? new URL(ref).hostname : ''; } catch { refHost = ''; }
  const own = (() => { try { return new URL(req.url).hostname; } catch { return ''; } })();
  const utm = [b.us, b.um, b.uc].map((x: any) => s(x, 60)).filter(Boolean).join(' / ');
  const source = sourceOf(refHost, ua, s(b.us, 60) + ' ' + s(b.um, 60), own);
  const { device, os, browser } = deviceOf(ua, !!b.tm);
  const { country, region, city } = geoOf(req.headers);
  const r = await q<{ id: number }>(
    `insert into iuxart.visits (vid, sid, path, title, landing, source, ref_host, keyword, utm, device, os, browser, screen, country, region, city)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16) returning id`,
    [vid, s(b.sid, 40), s(b.path, 200) || '/', s(b.title, 120), !!b.land && source !== '내부 이동', source, refHost.slice(0, 120), keywordOf(ref), utm, device, os, browser, s(b.sc, 20), country, region, city]);
  return json({ ok: true, id: r[0]?.id });
});
