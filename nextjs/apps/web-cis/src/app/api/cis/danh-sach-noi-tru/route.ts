import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import { sessionOrgCode } from '@/lib/session-org';
import { DEMO_ORGANIZE_ID, getDoctorAdvice } from '@/lib/manage-api';
import { SettApiError, getInHosPatientQuery } from '@/lib/settapi';
import { toRoundingRow } from '@/lib/rounding-list';
import { errorText } from '@/lib/text-normalize';

/**
 * GET /api/cis/danh-sach-noi-tru — danh sách đi buồng nội trú THẬT
 * (dot-110 #121).
 *
 * BFF gộp 2 nguồn đã verify, server-side (browser chỉ gọi 1 request):
 * 1. Census nội trú: Sett.API 7002 `POST api/PatientAnon/InHosPatientQuery`
 *    không tham số (tokenless — xem lib/settapi.ts). Không có bản ghi khớp
 *    -> Sett.API trả 40004, BFF chuyển thành danh sách rỗng + note (kết
 *    quả đúng, không phải lỗi kết nối — cùng mẫu web-sett #49).
 * 2. Số y lệnh dài hạn từng BN: `getDoctorAdvice(zyh, 'cq')` (dot-101,
 *    WebAPI.Manage 8016) — đếm, không trả chi tiết y lệnh. Lỗi ở 1 dòng
 *    -> `cqCount: null` ở dòng đó (UI hiện "—"), không làm hỏng cả danh
 *    sách.
 * Chỉ đọc, yêu cầu đã login. Không gọi BFF stub `cis/sett-query` (503).
 */
export async function GET(req: NextRequest) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const organizeId = sessionOrgCode(operator) || DEMO_ORGANIZE_ID;
  try {
    const census = await getInHosPatientQuery(organizeId, {});
    const rows = await Promise.all(
      census.map(async (row) => {
        // dot-1578: zyh census trắng coi như thiếu, đệm trim trước
        // khi đếm y lệnh (trước đây '   ' gọi upstream nguyên văn).
        const zyh = (row.zyh ?? '').trim();
        if (!zyh) return toRoundingRow(row, null);
        try {
          const advice = await getDoctorAdvice(zyh, 'cq', organizeId);
          return toRoundingRow(row, advice.length);
        } catch {
          return toRoundingRow(row, null);
        }
      }),
    );
    return NextResponse.json({ ok: true, data: rows });
  } catch (e) {
    if (e instanceof SettApiError && e.code === 40004) {
      return NextResponse.json({ ok: true, data: [], note: errorText('Không tìm thấy bệnh nhân nội trú', e.message) });
    }
    return NextResponse.json(
      { ok: false, error: friendlyErrorMessage(e, 'Không tải được danh sách nội trú') },
      { status: 502 },
    );
  }
}
