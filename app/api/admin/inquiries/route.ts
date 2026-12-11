/* 관리자: 홈페이지로 들어온 문의 원문 목록 + 상담 상태 */
import { handler, json, body, fail } from '@/lib/http';
import { q } from '@/lib/db';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const STATES = ['new', 'talk', 'won', 'lost'];
const parse = (v: any) => { try { return typeof v === 'string' ? JSON.parse(v) : v; } catch { return {}; } };

async function stateMap(): Promise<Record<string, string>> {
  const r = await q<{ data: any }>("select data from iuxart.docs where coll = 'meta' and id = 'inqState'");
  return (r[0] && parse(r[0].data)) || {};
}

export const GET = handler('admin', async () => {
  const rows = await q<{ id: number; kind: string; data: any; created_at: string }>(
    "select id, kind, data, created_at from iuxart.inquiries where kind <> '정산 정보 열람' order by created_at desc limit 500");
  const st = await stateMap();
  return json({ items: rows.map((r) => { const d = parse(r.data) || {}; return { id: String(r.id), kind: r.kind, at: r.created_at, page: d.page || '', data: d.data || {}, state: st[String(r.id)] || 'new' }; }) });
});

export const POST = handler('admin', async (req) => {
  const b = await body(req, 2000);
  const id = String(b.id || ''), state = String(b.state || '');
  if (!id || !STATES.includes(state)) return fail('상태를 확인해 주세요.');
  const st = await stateMap(); st[id] = state;
  await q(`insert into iuxart.docs (coll, id, data, updated_at) values ('meta', 'inqState', $1::jsonb, now())
           on conflict (coll, id) do update set data = excluded.data, updated_at = now()`, [JSON.stringify(st)]);
  return json({ ok: true });
});
