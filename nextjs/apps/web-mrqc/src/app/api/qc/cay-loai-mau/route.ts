import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import { DEMO_ORGANIZE_ID, getBllxRecord, getBlmbRecord } from '@/lib/manage-api';

/**
 * GET /api/qc/cay-loai-mau — Cây loại bệnh án → mẫu con (dot-83 #86a).
 * BFF gọi song song WebAPI.Manage 8016 `MedicalbllxRecord` (6 loại) +
 * `MedicalblmbRecord` (14 mẫu) bằng app-token AuthCenter (xem lib/manage-api.ts),
 * trả cả hai danh sách để client ghép cây bằng mã loại `Bllx` (lib/bllx-tree.ts).
 * Chỉ đọc, yêu cầu đã login. Khác BFF dot-60 `/api/qc/cay-loai-mau-benh-an`
 * (chỉ trả 6 dòng `bllxmbRecord` phẳng) — route này giữ nguyên, không thay.
 */
export async function GET(req: NextRequest) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  try {
    const organizeId = operator.topOrganizeId ?? DEMO_ORGANIZE_ID;
    const [types, templates] = await Promise.all([getBllxRecord(organizeId), getBlmbRecord(organizeId)]);
    return NextResponse.json({
      ok: true,
      data: { types, templates },
      counts: { types: types.length, templates: templates.length },
    });
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: friendlyErrorMessage(e, 'Không tải được cây loại mẫu bệnh án') },
      { status: 502 },
    );
  }
}
