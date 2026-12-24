/* 정산 계산기 히스토리 (관리자만): 목록 · 저장(새로/수정) · 삭제 */
import { randomUUID } from 'node:crypto';
import { handler, json, body, fail } from '@/lib/http';
import { clean, get, list, put, remove, Pay } from '@/lib/pay';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export const GET = handler('admin', async () => json({ items: await list() }));

export const POST = handler('admin', async (req) => {
  const b = await body(req, 10_000);
  const data = clean(b);
  let old: Pay | null = null;
  if (b.id) { old = await get(String(b.id)); if (!old) return fail('이미 삭제된 정산이에요. 새로 저장해 주세요.', 404); }
  const item: Pay = { ...data, id: old?.id || randomUUID(), at: new Date().toISOString(), ...(old?.token ? { token: old.token } : {}) };
  await put(item);
  return json({ item });
});

export const DELETE = handler('admin', async (req) => {
  const id = new URL(req.url).searchParams.get('id') || '';
  if (!id) return fail('삭제할 정산을 찾지 못했어요.');
  await remove(id);
  return json({ ok: true });
});
