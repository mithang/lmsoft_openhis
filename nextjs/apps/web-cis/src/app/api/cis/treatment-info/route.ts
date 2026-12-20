import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import { sessionOrgCode } from '@/lib/session-org';
import {
  DEMO_ORGANIZE_ID,
  getTreatmentInfo,
  publicTreatmentInfo,
} from '@/lib/cis-api';
import { conflictingQueryParams } from '@/lib/text-normalize';

/**
 * GET /api/cis/treatment-info?mzh=... — thông tin điều trị ngoại trú (dot-76 E4).
 * BFF gọi CIS.API 5334 `POST api/PatientSeekingInfo/PatientTreatmentInfoQuery`
 * bằng GUID token tài khoản dịch vụ (xem lib/cis-api.ts). Chỉ đọc, yêu cầu đã login.
 * Endpoint trả LIST (thường 1 dòng theo mzh); list rỗng → `found:false`
 * ("không tìm thấy", KHÔNG phải lỗi). Số giấy tờ `zjh` + số thẻ `kh` đã strip trước khi trả browser.
 */
const QuerySchema = z.object({
  mzh: z.string().trim().min(1),
});

export async function GET(req: NextRequest) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const sp = req.nextUrl.searchParams;
  // dot-1690: param lặp mâu thuẫn từng bị sp.get() bỏ giá trị sau
  // im lặng (tra nhầm bệnh nhân/trang) — 400 tường minh.
  const conflicting = conflictingQueryParams(sp, ['mzh']);
  if (conflicting.length > 0) {
    return NextResponse.json(
      { ok: false, error: `Tham số truy vấn bị lặp với giá trị khác nhau: ${conflicting.join(', ')}` },
      { status: 400 },
    );
  }
  const parsed = QuerySchema.safeParse({ mzh: sp.get('mzh') ?? undefined });
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: 'Tham số mzh (số khám bệnh) là bắt buộc' }, { status: 400 });
  }
  try {
    const rows = await getTreatmentInfo(parsed.data.mzh, sessionOrgCode(operator) || DEMO_ORGANIZE_ID);
    if (rows.length === 0) {
      return NextResponse.json({ ok: true, found: false, data: [], total: 0, count: 0 });
    }
    const data = rows.map(publicTreatmentInfo);
    return NextResponse.json({ ok: true, found: true, data, total: data.length, count: data.length });
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: friendlyErrorMessage(e, 'Không tải được thông tin điều trị ngoại trú') },
      { status: 502 },
    );
  }
}
