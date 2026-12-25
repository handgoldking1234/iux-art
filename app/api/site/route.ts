/* 공개 정보: 대표 전화번호 (관리자 > 설정에서 바꾼 값) */
import { NextResponse } from 'next/server';
import { ensureReady } from '@/lib/boot';
import { sitePhone, DEFAULT_PHONE } from '@/lib/site';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET() {
  let phone = DEFAULT_PHONE;
  try { await ensureReady(); phone = await sitePhone(); } catch {}
  return NextResponse.json({ phone }, { headers: { 'Cache-Control': 'public, max-age=60, s-maxage=60, stale-while-revalidate=600' } });
}
