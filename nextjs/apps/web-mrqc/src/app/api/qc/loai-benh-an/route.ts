import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import { DEMO_ORGANIZE_ID, getBllxRecord } from '@/lib/manage-api';

/**
 * GET /api/qc/loai-benh-an — Loại bệnh án (dot-64 #86a).
 * BFF gọi WebAPI.Manage 8016 `POST api/MedicalBl/MedicalbllxRecord` bằng
 * app-token AuthCenter (xem lib/manage-api.ts). Chỉ đọc, yêu cầu đã login.
 * Endpoint gốc không nhận param (Data="" vì MedicalTypeItemRequest rỗng) —
 * đã probe PASS, trả bllxRecord 6 dòng (bl_bllx zt=1, tổ chức demo).
 */
export async function GET(req: NextRequest) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  try {
    const data = await getBllxRecord(operator.topOrganizeId ?? DEMO_ORGANIZE_ID);
    return NextResponse.json({ ok: true, data, count: data.length });
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: friendlyErrorMessage(e, 'Không tải được loại bệnh án') },
      { status: 502 },
    );
  }
}
