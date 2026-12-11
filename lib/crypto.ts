/* 주민등록번호·계좌번호 같은 민감 정보 암호화 (AES-256-GCM) */
import crypto from 'node:crypto';

/* 암호화 키: DATA_KEY(64자리 hex)를 먼저 쓰고, 없으면 SESSION_SECRET에서 만든 키를 씀.
   (DATA_KEY가 빠져 있어도 정산 정보 저장이 막히지 않게) 읽을 때는 두 키를 모두 시도한다. */
function keys(): Buffer[] {
  const out: Buffer[] = [];
  const k = process.env.DATA_KEY || '';
  if (/^[0-9a-f]{64}$/i.test(k)) out.push(Buffer.from(k, 'hex'));
  const ss = process.env.SESSION_SECRET || '';
  if (ss.length >= 16) out.push(crypto.createHash('sha256').update('iuxart-data-key:' + ss).digest());
  if (!out.length) {
    if (process.env.NODE_ENV === 'production') throw new Error('암호화 키가 없어요. Vercel 환경 변수 DATA_KEY(64자리 hex)를 설정하세요.');
    out.push(crypto.createHash('sha256').update('dev-only-data-key').digest());
  }
  return out;
}
export function seal(obj: unknown): string {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', keys()[0], iv);
  const enc = Buffer.concat([c.update(JSON.stringify(obj), 'utf8'), c.final()]);
  return [iv, c.getAuthTag(), enc].map((b) => b.toString('base64')).join('.');
}
export function open<T = any>(s?: string | null): T | null {
  if (!s) return null;
  const [iv, tag, enc] = s.split('.').map((x) => Buffer.from(x, 'base64'));
  let last: any;
  for (const k of keys()) {
    try {
      const d = crypto.createDecipheriv('aes-256-gcm', k, iv);
      d.setAuthTag(tag);
      return JSON.parse(Buffer.concat([d.update(enc), d.final()]).toString('utf8'));
    } catch (e) { last = e; }
  }
  throw last;
}
export const token = (n = 10) => crypto.randomBytes(n).toString('base64url').replace(/[-_]/g, '').slice(0, n).toLowerCase();
