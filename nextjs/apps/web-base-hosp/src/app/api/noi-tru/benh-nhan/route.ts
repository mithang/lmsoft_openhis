import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { mustChangeForbidden } from '@/lib/must-change-password';
import { applySessionCookie, getOrAdoptSession } from '@/lib/session-adopt';
import { getInHosPatients, SettApiError } from '@/lib/ward-bed';
import { organizeIdMissingResponse, sessionOrganizeId } from '@/lib/org-scope';
import { settUnavailableDegrade } from '@/lib/sett-unavailable';

/**
 * GET /api/noi-tru/benh-nhan — toàn bộ BN nội trú THẬT qua Sett.API 7002
 * POST api/PatientAnon/InHosPatientQuery (tokenless, dot-78, probe 1 dòng:
 * zyh 01000, khu "Khu 1 Khoa Noi", giường 01).
 * Sett.API trả 40004 khi không có bản ghi khớp — đó là kết quả đúng
 * (danh sách rỗng), không phải lỗi kết nối (mẫu web-sett).
 * Chưa login → 401; lỗi upstream khác → 502; rỗng → found:false + data [].
 * dot-3090 (pilot vòng 61/100): Sett.API tắt/shed theo lệnh một
 * portal (không tới được, SettApiError code 0) → degrade trung
 * thực 200 rỗng + degraded/kind/notice tiếng Việt có dấu, total
 * null (chưa xác định, không phải 0 thật), không bịa bệnh nhân;
 * lỗi thật (HTTP 401/500, envelope lỗi) vẫn 502 fail-closed.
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
    // dot-3090: chỉ Sett.API không tới được (code 0) mới degrade;
    // helper trả null với mọi lỗi thật nên đường 502 dưới giữ nguyên.
    const degrade = settUnavailableDegrade(e);
    if (degrade) {
      return applySessionCookie(req, resolution, NextResponse.json({
        ok: true,
        data: degrade.data,
        total: null,
        found: false,
        degraded: true,
        kind: degrade.kind,
        notice: degrade.notice,
        note: degrade.notice,
        source: { endpoint: 'Sett.API' },
      }));
    }
    return applySessionCookie(req, resolution, NextResponse.json(
      { ok: false, error: friendlyErrorMessage(e, 'Lỗi máy chủ') },
      { status: 502 },
    ));
  }
}
