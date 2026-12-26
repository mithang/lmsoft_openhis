import { NextRequest, NextResponse } from 'next/server';
import { applySessionCookie, getOrAdoptSession } from '@/lib/session-adopt';
import {
  ZZFAKE_SAMPLE_BHYT_INPUT,
  buildBhytGiamDinhXml,
} from '@/lib/bhyt-xml';

/**
 * dot-2769 (review139 slice6) X-15 bước 1: tải XML giám định BHYT
 * QĐ 130 mẫu ZZFAKE (XML1/XML2/XML3) sau đăng nhập. CHƯA ký số
 * thật (CHUKYDONVI = ZZFAKE-CHUA-KY-SO-THAT), không gửi Cổng giám
 * định; tên file mang dấu ZZFAKE.
 */
export async function GET(req: NextRequest) {
  const resolution = await getOrAdoptSession(req);
  if (!resolution) {
    return NextResponse.json(
      { ok: false, error: 'Chưa đăng nhập' },
      { status: 401, headers: { 'Cache-Control': 'no-store' } },
    );
  }
  const out = buildBhytGiamDinhXml({
    ...ZZFAKE_SAMPLE_BHYT_INPUT,
    exportedAt: new Date().toISOString(),
  });
  return applySessionCookie(
    req,
    resolution,
    new NextResponse(out.xml, {
      status: 200,
      headers: {
        'Content-Type': 'application/xml; charset=utf-8',
        'Content-Disposition':
          'attachment; filename="ZZFAKE-giam-dinh-bhyt-qd130-mau.xml"',
        'Cache-Control': 'no-store',
      },
    }),
  );
}
