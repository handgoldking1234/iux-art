/* 공유 링크 켜기·끄기 (관리자만). 끄면 옛 주소는 바로 열리지 않고, 다시 켜면 새 주소가 된다 */
import { randomBytes } from 'node:crypto';
import { handler, json, body, fail } from '@/lib/http';
import { get, put } from '@/lib/pay';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export const POST = handler('admin', async (req) => {
  const b = await body(req, 1000);
  const p = await get(String(b.id || ''));
  if (!p) return fail('정산을 찾지 못했어요.', 404);
  if (b.on) p.token ||= randomBytes(18).toString('base64url');
  else delete p.token;
  await put(p);
  return json({ item: p });
});
