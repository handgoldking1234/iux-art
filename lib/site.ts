/* 홈페이지에 보이는 대표 전화번호 — 관리자 > 설정에서 바꾸면 여기서 읽어 갑니다. */
import { q } from './db';

export const DEFAULT_PHONE = '010-6601-6143';
const OK = /^[0-9+][0-9\- ]{6,18}[0-9]$/;
export const cleanPhone = (v: any) => (typeof v === 'string' && OK.test(v.trim()) ? v.trim() : '');

export async function sitePhone(): Promise<string> {
  try {
    const rows = await q<{ data: any }>(`select data from iuxart.docs where coll = 'meta' and id = 'settings'`);
    const d = rows[0]?.data;
    const s = typeof d === 'string' ? JSON.parse(d) : d;
    return cleanPhone(s?.phone) || DEFAULT_PHONE;
  } catch { return DEFAULT_PHONE; }
}
