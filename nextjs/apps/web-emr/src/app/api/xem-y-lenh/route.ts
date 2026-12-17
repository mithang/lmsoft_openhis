import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { DEMO_ORGANIZE_ID, getDoctorAdviceRecord } from '@/lib/manage-api';
import { parseDoctorAdviceQuery } from '@/lib/doctor-advice';
import { getSession, SESSION_COOKIE } from '@/lib/session';

/**
 * GET /api/xem-y-lenh?zyh=01000&yzlx=cq — Xem y lệnh EMR chỉ-đọc (dot-134 #147).
 * BFF gọi WebAPI.Manage 8016 `POST api/MedicalDoctorsAdvice/GetDoctorAdviceRecore`
 * bằng app-token AuthCenter (xem lib/manage-api.ts), copy mẫu MRQC dot-60.
 * Session bắt buộc 401, tham số sai 400, upstream lỗi 502.
 * Mặc định zyh=01000, yzlx=cq (y lệnh dài hạn — probe-gate dot-134: 4 dòng).
 */
export async function GET(req: NextRequest) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const query = parseDoctorAdviceQuery(req.nextUrl.searchParams);
  if (!query) {
    return NextResponse.json(
      { ok: false, error: 'Tham số không hợp lệ (zyh không được rỗng, yzlx thuộc cq/ls/dr/zx)' },
      { status: 400 },
    );
  }
  try {
    const data = await getDoctorAdviceRecord(
      query.zyh,
      query.yzlx,
      operator.topOrganizeId ?? DEMO_ORGANIZE_ID,
    );
    return NextResponse.json({ ok: true, data, count: data.length });
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: friendlyErrorMessage(e, 'Không tải được danh sách y lệnh') },
      { status: 502 },
    );
  }
}
