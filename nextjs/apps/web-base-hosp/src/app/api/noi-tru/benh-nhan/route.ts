import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { mustChangeForbidden } from '@/lib/must-change-password';
import { applySessionCookie, getOrAdoptSession } from '@/lib/session-adopt';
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
  // dot-2418: guard adopt/sliding như base dispatch (dot-2416/2390) —
  // BFF hết hạn + SSO còn sống thì mint session mới, SSO chết/thiếu 401 trần;
  // mọi response sau guard bọc applySessionCookie (refresh Max-Age).
  const resolution = await getOrAdoptSession(req);
  if (!resolution) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  // dot-2878 (review156 X-26 residual): phiên hạn chế must-change
  // chặn 403 trước validate/upstream (lib/must-change-password).
  const mustChange = mustChangeForbidden(req, resolution);
  if (mustChange) return mustChange;
  const operator = resolution.operator;
  try {
    const organizeId = sessionOrganizeId(operator);
    if (!organizeId) return applySessionCookie(req, resolution, organizeIdMissingResponse());
    const data = await getInHosPatients(organizeId);
    return applySessionCookie(req, resolution, NextResponse.json({
      ok: true,
      data,
      total: data.length,
      found: data.length > 0,
      source: { endpoint: 'Sett.API' },
    }));
  } catch (e) {
    if (e instanceof SettApiError && e.code === 40004) {
      return applySessionCookie(req, resolution, NextResponse.json({
        ok: true,
        data: [],
        total: 0,
        found: false,
        source: { endpoint: 'Sett.API' },
        note: e.message,
      }));
    }
    return applySessionCookie(req, resolution, NextResponse.json(
      { ok: false, error: friendlyErrorMessage(e, 'Lỗi máy chủ') },
      { status: 502 },
    ));
  }
}
