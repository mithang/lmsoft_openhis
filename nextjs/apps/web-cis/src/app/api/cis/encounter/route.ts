import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import { invokeCis } from '@/lib/cis-api';
import { firstNonBlank, conflictingQueryParams } from '@/lib/text-normalize';
import { PATIENT_VISIT_PAGE_SIZE, parsePatientVisitPage, patientVisitListState, patientVisitSingleRows } from '@/lib/patient-visit';

/**
 * GET /api/cis/encounter — lượt khám ngoại trú thật (dot-148).
 * Gốc: MedicalRecordController.OutpatientPatientQuery → ITreatmentDmnService
 * (SelectTreatmentEntitie theo mzh, hoặc GetPatientVisitList theo xm).
 */
export async function GET(req: NextRequest) {
  if (!getSession(req.cookies.get(SESSION_COOKIE)?.value)) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const sp = req.nextUrl.searchParams;
  // dot-1690: param lặp mâu thuẫn từng bị sp.get() bỏ giá trị sau
  // im lặng (tra nhầm bệnh nhân/trang) — 400 tường minh.
  const conflicting = conflictingQueryParams(sp, ['mzh', 'xm', 'jzId', 'page']);
  if (conflicting.length > 0) {
    return NextResponse.json(
      { ok: false, error: `Tham số truy vấn bị lặp với giá trị khác nhau: ${conflicting.join(', ')}` },
      { status: 400 },
    );
  }
  // dot-1578: mzh trắng không chọn nhánh SelectTreatmentEntitie với
  // mã trắng (lùi nhánh danh sách theo xm), mã/tên đệm trim.
  const mzh = firstNonBlank(sp.get('mzh'));
  const xm = firstNonBlank(sp.get('xm'));
  // dot-1640: jzId không phải tham số SelectTreatmentEntitie/
  // GetPatientVisitList gốc — báo 400 thay vì bỏ qua im lặng.
  // dot-1652: nhập cả mzh lẫn xm từng bỏ qua xm im lặng (nhánh mzh
  // SelectTreatmentEntitie không nhận xm) rồi báo kết quả như đã lọc
  // theo cả hai; gốc chỉ tra theo một trong hai.
  if (mzh && xm) {
    return NextResponse.json(
      { ok: false, error: 'Chỉ tra theo một trong hai: số khám bệnh hoặc họ tên' },
      { status: 400 },
    );
  }
  if (firstNonBlank(sp.get('jzId'))) {
    return NextResponse.json(
      { ok: false, error: 'Tham số jzId không được hỗ trợ; tra theo số khám bệnh hoặc họ tên' },
      { status: 400 },
    );
  }
  // dot-2038: page thật cho nhánh danh sách theo xm (trước cố định
  // page 1/rows 20); nhánh mzh là 1 lượt khám nên page>1 -> 400
  // thay vì bỏ qua im lặng.
  const page = parsePatientVisitPage(sp.get('page'));
  if (page === null || (mzh && page > 1)) {
    return NextResponse.json(
      { ok: false, error: 'Tham số trang không hợp lệ' },
      { status: 400 },
    );
  }
  try {
    const data = mzh
      ? await invokeCis('ITreatmentDmnService', 'SelectTreatmentEntitie', { mzh })
      : await invokeCis('ITreatmentDmnService', 'GetPatientVisitList', { rows: PATIENT_VISIT_PAGE_SIZE, page, xm: xm || undefined });
    // dot-2203: nhánh xm kiểm {rows,total,page,records}, nhánh mzh
    // kiểm TreatEntityObj/sentinel {ok:true} — lệch spec là 502
    // tường minh, không ok:true cho client thành rỗng/dòng trắng giả.
    const valid = mzh ? patientVisitSingleRows(data) : patientVisitListState(data, page);
    if (!valid) {
      return NextResponse.json(
        { ok: false, error: 'Dịch vụ khám chữa bệnh trả dữ liệu lượt khám không đúng định dạng' },
        { status: 502 },
      );
    }
    return NextResponse.json({ ok: true, data, pagination: { page, rows: PATIENT_VISIT_PAGE_SIZE } });
  } catch (e) {
    return NextResponse.json({ ok: false, error: friendlyErrorMessage(e, 'Lỗi API gốc') }, { status: 502 });
  }
}
