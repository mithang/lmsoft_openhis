import { NextRequest, NextResponse } from 'next/server';
import { mustChangeForbidden } from '@/lib/must-change-password';
import { applySessionCookie, getOrAdoptSession } from '@/lib/session-adopt';
import {
  ZZFAKE_SAMPLE_BHYT_INPUT,
  buildBhytGiamDinhXml,
} from '@/lib/bhyt-xml';

/**
 * dot-2769 (review139 slice6) X-15 bước 1: tải XML giám định BHYT
 * QĐ 130 mẫu ZZFAKE (XML1–XML5) sau đăng nhập. CHƯA ký số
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
  // dot-2878 (review156 X-26 residual): phiên hạn chế must-change
  // chặn 403 trước validate/upstream (lib/must-change-password).
  const mustChange = mustChangeForbidden(req, resolution);
  if (mustChange) return mustChange;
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
