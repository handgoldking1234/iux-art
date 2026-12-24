/* 공유 링크로 보는 작가용 정산. 로그인 없이 열리므로 작가 1인 정산만 내보내고
   매출·비율·수수료·우리 수익은 절대 넣지 않는다 */
import { handler, json, fail } from '@/lib/http';
import { byToken } from '@/lib/pay';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export const GET = handler(null, async (_req, { params }) => {
  const token = String(params?.token || '');
  const p = /^[\w-]{24}$/.test(token) ? await byToken(token) : null;
  if (!p) return fail('링크가 바뀌었거나 공유가 끝났어요.', 404);
  const { p: rate, pool, inT, loc, tax, net } = p.out;
  return json({ name: p.name, date: p.date, rate, pool, inT, loc, tax, net });
});
