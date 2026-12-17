import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import { DEMO_ORGANIZE_ID, getBlmbRecord } from '@/lib/manage-api';

/**
 * GET /api/qc/mau-benh-an — Mẫu bệnh án (dot-64 #86a).
 * BFF gọi WebAPI.Manage 8016 `POST api/MedicalBl/MedicalblmbRecord` bằng
 * app-token AuthCenter (xem lib/manage-api.ts). Chỉ đọc, yêu cầu đã login.
 * Route thật là `MedicalblmbRecord` (method vendor `MedicalblmbRecordgAsync`).
 * Endpoint gốc không nhận param (Data="" vì MedicalTypeItemRequest rỗng) —
 * đã probe PASS, trả blmbRecord 14 dòng (bl_mblb zt=1, tổ chức demo).
 */
export async function GET(req: NextRequest) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  try {
    const data = await getBlmbRecord(operator.topOrganizeId ?? DEMO_ORGANIZE_ID);
    return NextResponse.json({ ok: true, data, count: data.length });
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: friendlyErrorMessage(e, 'Không tải được mẫu bệnh án') },
      { status: 502 },
    );
  }
}
