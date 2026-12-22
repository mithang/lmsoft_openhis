import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import { getInHosPatients, SettApiError } from '@/lib/ward-bed';
import { organizeIdMissingResponse, sessionOrganizeId } from '@/lib/org-scope';

/**
 * GET /api/noi-tru/benh-nhan — toàn bộ BN nội trú THẬT qua Sett.API 7002
 * POST api/PatientAnon/InHosPatientQuery (tokenless, dot-78, probe 1 dòng:
 * zyh 01000, khu "Khu 1 Khoa Noi", giường 01).
 * Sett.API trả 40004 khi không có bản ghi khớp — đó là kết quả đúng
 * (danh sách rỗng), không phải lỗi kết nối (mẫu web-sett).
 * Chưa login → 401; lỗi upstream khác → 502; rỗng → found:false + data [].
 */
export async function GET(req: NextRequest) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  try {
    const organizeId = sessionOrganizeId(operator);
    if (!organizeId) return organizeIdMissingResponse();
    const data = await getInHosPatients(organizeId);
    return NextResponse.json({
      ok: true,
      data,
      total: data.length,
      found: data.length > 0,
      source: { endpoint: 'Sett.API' },
    });
  } catch (e) {
    if (e instanceof SettApiError && e.code === 40004) {
      return NextResponse.json({
        ok: true,
        data: [],
        total: 0,
        found: false,
        source: { endpoint: 'Sett.API' },
        note: e.message,
      });
    }
    return NextResponse.json(
      { ok: false, error: friendlyErrorMessage(e, 'Lỗi máy chủ') },
      { status: 502 },
    );
  }
}
