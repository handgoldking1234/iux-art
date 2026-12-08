/* Cloudflare R2 업로드 (S3 호환 API) — 바로웹툰과 같은 R2_* 환경 변수를 씁니다.
   외부 패키지 없이 AWS 서명(SigV4)을 직접 만듭니다. */
import crypto from 'node:crypto';

const v = (s?: string) => String(s || '').trim();
export const r2Env = () => ({
  // 계정 ID만 넣어도, S3 API 주소(https://<ID>.r2.cloudflarestorage.com/…)를 통째로 넣어도 돼요
  account: v(process.env.R2_ACCOUNT_ID).replace(/^https?:\/\//, '').split(/[./]/)[0],
  accessKey: v(process.env.R2_ACCESS_KEY_ID),
  secret: v(process.env.R2_SECRET_ACCESS_KEY),
  // IUX ART 전용 버킷을 따로 정하고 싶으면 IUXART_R2_BUCKET, 아니면 바로웹툰 공개 버킷(R2_READ_BUCKET) → R2_BUCKET 순
  bucket: v(process.env.IUXART_R2_BUCKET || process.env.R2_READ_BUCKET || process.env.R2_BUCKET),
  // 사진을 보여 줄 공개 주소 (R2 공개 버킷의 r2.dev 주소 또는 연결한 도메인), 예: https://img.iux.kr
  publicUrl: v(process.env.IUXART_R2_PUBLIC_URL || process.env.R2_PUBLIC_URL).replace(/\/$/, ''),
});
export const r2Ready = () => { const e = r2Env(); return !!(e.account && e.accessKey && e.secret && e.bucket && e.publicUrl); };

// Secret Access Key(64자리 16진수)를 넣어도, API 토큰 값을 넣어도 돼요 — 토큰 값이면 SHA-256이 비밀 키 (Cloudflare 규칙)
const secretKey = (s: string) => (/^[0-9a-f]{64}$/i.test(s) ? s : crypto.createHash('sha256').update(s).digest('hex'));
const sha = (b: Buffer | string) => crypto.createHash('sha256').update(b).digest('hex');
const hmac = (k: Buffer | string, s: string) => crypto.createHmac('sha256', k).update(s).digest();
const enc = (p: string) => p.split('/').map((x) => encodeURIComponent(x).replace(/[!'()*]/g, (c) => '%' + c.charCodeAt(0).toString(16).toUpperCase())).join('/');

/** SigV4 서명 헤더 (테스트에서도 쓰려고 따로 뺌) */
export function signPut(o: { account: string; accessKey: string; secret: string; bucket: string; key: string; type?: string; body: Buffer; now?: Date; host?: string; region?: string; extra?: Record<string, string>; rawSecret?: boolean }) {
  const host = o.host || `${o.account}.r2.cloudflarestorage.com`;
  const path = o.host ? `/${enc(o.key)}` : `/${o.bucket}/${enc(o.key)}`;
  const amz = (o.now || new Date()).toISOString().replace(/[:-]|\.\d{3}/g, '');
  const day = amz.slice(0, 8), region = o.region || 'auto', service = 's3';
  const hash = sha(o.body);
  const headers: Record<string, string> = { ...(o.type ? { 'content-type': o.type } : {}), ...(o.extra || {}), host, 'x-amz-content-sha256': hash, 'x-amz-date': amz };
  const names = Object.keys(headers).sort();
  const canon = ['PUT', path, '', names.map((n) => `${n}:${headers[n]}\n`).join(''), names.join(';'), hash].join('\n');
  const scope = `${day}/${region}/${service}/aws4_request`;
  const toSign = ['AWS4-HMAC-SHA256', amz, scope, sha(canon)].join('\n');
  const k = hmac(hmac(hmac(hmac('AWS4' + (o.rawSecret ? o.secret : secretKey(o.secret)), day), region), service), 'aws4_request');
  const sig = crypto.createHmac('sha256', k).update(toSign).digest('hex');
  return {
    url: `https://${host}${path}`,
    headers: { ...headers, authorization: `AWS4-HMAC-SHA256 Credential=${o.accessKey}/${scope}, SignedHeaders=${names.join(';')}, Signature=${sig}` },
  };
}

/** 사진 한 장을 R2에 올리고 공개 주소를 돌려줌. 경로 앞에 항상 iuxart/ 를 붙여 다른 서비스 파일과 섞이지 않게 */
export async function r2Put(key: string, body: Buffer, type: string): Promise<string> {
  const e = r2Env();
  const full = `iuxart/${key}`;
  const { url, headers } = signPut({ account: e.account, accessKey: e.accessKey, secret: e.secret, bucket: e.bucket, key: full, type, body });
  const send: Record<string, string> = { ...headers }; delete send.host; // fetch가 host를 직접 넣어요
  const r = await fetch(url, { method: 'PUT', headers: send, body: new Uint8Array(body) });
  if (!r.ok) throw new Error(`R2 업로드 실패 (${r.status}): ${(await r.text()).slice(0, 200)}`);
  return `${e.publicUrl}/${enc(full)}`;
}
