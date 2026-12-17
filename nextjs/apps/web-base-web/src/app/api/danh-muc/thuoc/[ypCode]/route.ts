import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import { DEMO_ORGANIZE_ID, getMedicineByCode } from '@/lib/manage-api';

/**
 * GET /api/danh-muc/thuoc/[ypCode] — Chi tiết 1 thuốc (dot-62 #81).
 * BFF gọi WebAPI.Manage 8016 `GetMedicineList` với `ypdm=ypCode`
 * (probe ep2b → đúng 1 dòng). 404 thật khi không có thuốc nào khớp mã.
 * Chỉ đọc, yêu cầu đã login.
 */
export async function GET(req: NextRequest, { params }: { params: Promise<{ ypCode: string }> }) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const { ypCode } = await params;
  const code = decodeURIComponent(ypCode);
  if (!code) {
    return NextResponse.json({ ok: false, error: 'Thiếu mã thuốc (ypCode)' }, { status: 400 });
  }
  try {
    const row = await getMedicineByCode(code, operator.topOrganizeId ?? DEMO_ORGANIZE_ID);
    if (!row) {
      return NextResponse.json(
        { ok: false, error: `Không tìm thấy thuốc có mã ${code}` },
        { status: 404 },
      );
    }
    return NextResponse.json({ ok: true, data: row });
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: friendlyErrorMessage(e, 'Không tải được chi tiết thuốc') },
      { status: 502 },
    );
  }
}
