/* 정산 계산기 히스토리: iuxart.docs 의 coll='paycalc' 문서로 저장 (운영 상태 저장과 서로 건드리지 않음) */
import { q } from './db';

export const COLL = 'paycalc';
export type Pay = { id: string; name: string; date: string; input: Record<string, any>; out: Record<string, number>; at: string; token?: string };

const parse = (v: any) => (typeof v === 'string' ? JSON.parse(v) : v);
const bad = (m: string, status = 400) => Object.assign(new Error(m), { status });

const NUM = ['ratio', 'cnt', 'rev', 'kq', 'kp', 'kc', 'ad', 'it'];
const OUT = ['total', 'vat', 'p', 'pool', 'inT', 'loc', 'tax', 'net', 'netAll', 'taxAll', 'fee', 'kit', 'ad', 'pre', 'est', 'post'];
const num = (v: any) => { const n = Number(v); if (!Number.isFinite(n) || Math.abs(n) > 1e12) throw bad('금액을 확인해 주세요.'); return n; };

/* 화면에서 온 값은 정해진 항목만 골라 담는다 */
export function clean(b: any): Omit<Pay, 'id' | 'at' | 'token'> {
  const name = String(b?.name || '').trim().slice(0, 80);
  const date = String(b?.date || '');
  if (!name) throw bad('행사명을 넣어 주세요.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw bad('지급일을 확인해 주세요.');
  const input: Record<string, any> = { vat: b?.input?.vat === 'in' ? 'in' : 'ex' };
  for (const k of NUM) input[k] = num(b?.input?.[k]);
  const out: Record<string, number> = {};
  for (const k of OUT) out[k] = num(b?.out?.[k]);
  return { name, date, input, out };
}

export async function list(): Promise<Pay[]> {
  const r = await q<{ data: any }>(`select data from iuxart.docs where coll = $1 order by data->>'date' desc, data->>'at' desc`, [COLL]);
  return r.map((x) => parse(x.data));
}
export async function get(id: string): Promise<Pay | null> {
  const r = await q<{ data: any }>('select data from iuxart.docs where coll = $1 and id = $2', [COLL, id]);
  return r[0] ? parse(r[0].data) : null;
}
export async function byToken(token: string): Promise<Pay | null> {
  const r = await q<{ data: any }>(`select data from iuxart.docs where coll = $1 and data->>'token' = $2 limit 1`, [COLL, token]);
  return r[0] ? parse(r[0].data) : null;
}
export async function put(p: Pay) {
  await q(`insert into iuxart.docs (coll, id, data, updated_at) values ($1,$2,$3::jsonb, now())
           on conflict (coll, id) do update set data = excluded.data, updated_at = now()`, [COLL, p.id, JSON.stringify(p)]);
}
export async function remove(id: string) { await q('delete from iuxart.docs where coll = $1 and id = $2', [COLL, id]); }
