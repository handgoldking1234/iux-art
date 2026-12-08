/* 사진 저장: Cloudflare R2(R2_* 설정이 있으면, 바로웹툰과 같은 계정) → Supabase Storage → public/uploads(로컬)
   순서로 시도합니다. data: URL을 받아 공개 URL을 돌려줍니다. */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { r2Ready, r2Put } from './r2';

const MAX = 6 * 1024 * 1024;

export async function saveDataUrl(dataUrl: string, folder: string): Promise<string> {
  const m = /^data:(image\/(jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl || '');
  if (!m) throw new Error('이미지 형식이 올바르지 않아요.');
  const buf = Buffer.from(m[3], 'base64');
  if (buf.length > MAX) throw new Error('이미지가 너무 커요.');
  const ext = m[2] === 'jpeg' ? 'jpg' : m[2];
  const name = `${folder.replace(/[^a-z0-9/_-]/gi, '')}/${Date.now()}-${crypto.randomBytes(6).toString('hex')}.${ext}`;
  if (r2Ready()) return r2Put(name, buf, m[1]);
  const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY, bucket = process.env.SUPABASE_BUCKET || 'iuxart';
  if (url && key) {
    const put = () => fetch(`${url}/storage/v1/object/${bucket}/${name}`, {
      method: 'POST', headers: { Authorization: `Bearer ${key}`, apikey: key, 'Content-Type': m[1], 'x-upsert': 'false' }, body: buf,
    });
    let r = await put();
    if (!r.ok && /bucket not found/i.test(await r.clone().text())) {
      // 처음 한 번: 공개 버킷 만들기 (studio의 media 버킷과 분리)
      await fetch(`${url}/storage/v1/bucket`, { method: 'POST', headers: { Authorization: `Bearer ${key}`, apikey: key, 'Content-Type': 'application/json' }, body: JSON.stringify({ id: bucket, name: bucket, public: true, file_size_limit: MAX, allowed_mime_types: ['image/jpeg', 'image/png', 'image/webp'] }) });
      r = await put();
    }
    if (!r.ok) throw new Error('사진 업로드에 실패했어요: ' + (await r.text()).slice(0, 200));
    return `${url}/storage/v1/object/public/${bucket}/${name}`;
  }
  /* Vercel 같은 서버는 폴더에 쓸 수 없어요 → 저장소 설정이 빠졌다는 것을 분명히 알림 */
  if (process.env.VERCEL) throw Object.assign(new Error('사진 저장소 설정이 서버에 없어요. Vercel에 R2_* (또는 SUPABASE_URL·SUPABASE_SERVICE_ROLE_KEY)를 넣어 주세요.'), { status: 503, code: 'NO_STORAGE' });
  const out = path.join(process.cwd(), 'public', 'uploads', name);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, buf);
  return `/uploads/${name}`;
}

/* 배열 안의 data: URL만 올리고 나머지는 그대로 */
export async function uploadAll(list: string[] = [], folder: string, max = 10) {
  const out: string[] = [];
  try {
    for (const s of list.slice(0, max)) out.push(typeof s === 'string' && s.startsWith('data:') ? await saveDataUrl(s, folder) : s);
  } catch (e: any) {
    console.error('[storage] upload failed:', e?.message || e);
    /* 화면에 '서버에서 문제가 생겼어요' 대신 실제 원인을 보여 줌 */
    throw Object.assign(new Error('사진을 저장하지 못했어요. ' + String(e?.message || '').slice(0, 160)), { status: 503 });
  }
  return out;
}
