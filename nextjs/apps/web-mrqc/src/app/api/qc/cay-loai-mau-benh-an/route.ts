import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import { DEMO_ORGANIZE_ID, getBllxTreeRecord } from '@/lib/manage-api';

/**
 * GET /api/qc/cay-loai-mau-benh-an — Cây loại mẫu bệnh án (dot-60 #7).
 * BFF gọi WebAPI.Manage 8016 `POST api/MedicalBl/MedicalbllxTreeRecord` bằng
 * app-token AuthCenter (xem lib/manage-api.ts). Chỉ đọc, yêu cầu đã login.
 * Endpoint gốc không nhận param (Data="" theo mẫu SysItemController) — đã
 * probe PASS, trả bllxmbRecord 6 dòng.
 */
export async function GET(req: NextRequest) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  try {
    const data = await getBllxTreeRecord(operator.topOrganizeId ?? DEMO_ORGANIZE_ID);
    return NextResponse.json({ ok: true, data, count: data.length });
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: friendlyErrorMessage(e, 'Không tải được cây loại mẫu bệnh án') },
      { status: 502 },
    );
  }
}
