import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import { invokeCis } from '@/lib/cis-api';
import { compareIsoDateParam, firstNonBlank, isValidIsoDateParam, conflictingQueryParams } from '@/lib/text-normalize';
import { PATIENT_VISIT_PAGE_SIZE, parsePatientVisitPage, patientVisitListState } from '@/lib/patient-visit';

/**
 * GET /api/cis/patients — danh sách lượt khám ngoại trú thật (dot-148).
 * Gốc: PatientListController.SelectPatientVisitList → ITreatmentDmnService.GetPatientVisitList.
 */
export async function GET(req: NextRequest) {
  if (!getSession(req.cookies.get(SESSION_COOKIE)?.value)) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const sp = req.nextUrl.searchParams;
  // dot-1690: param lặp mâu thuẫn từng bị sp.get() bỏ giá trị sau
  // im lặng (tra nhầm bệnh nhân/trang) — 400 tường minh.
  const conflicting = conflictingQueryParams(sp, ['mzh', 'kh', 'ksrq', 'jsrq', 'xm', 'page']);
  if (conflicting.length > 0) {
    return NextResponse.json(
      { ok: false, error: `Tham số truy vấn bị lặp với giá trị khác nhau: ${conflicting.join(', ')}` },
      { status: 400 },
    );
  }
  // dot-1631: ksrq/jsrq là DateTime? gốc — ngày rác/không tồn tại
  // hoặc khoảng đảo từng gửi thẳng upstream thành 502/rỗng khó hiểu.
  // dot-1640: mzh không phải tham số GetPatientVisitList gốc
  // (kh/xm/jzlx/jszt/kssj/jssj) — 400 thay vì bỏ qua im lặng;
  // kh được forward đúng tham số gốc.
  if (firstNonBlank(sp.get('mzh'))) {
    return NextResponse.json(
      { ok: false, error: 'Tham số mzh không được hỗ trợ; tra theo mã thẻ hoặc họ tên' },
      { status: 400 },
    );
  }
  const kh = firstNonBlank(sp.get('kh'));
  const ksrq = firstNonBlank(sp.get('ksrq'));
  const jsrq = firstNonBlank(sp.get('jsrq'));
  if (
    (ksrq && !isValidIsoDateParam(ksrq)) ||
    (jsrq && !isValidIsoDateParam(jsrq)) ||
    // dot-1652: so instant đã chuẩn hoá — mốc bằng nhau khác format
    // ('10:00:00' vs '10:00') không còn bị coi khoảng đảo.
    (ksrq && jsrq && compareIsoDateParam(ksrq, jsrq) > 0)
  ) {
    return NextResponse.json(
      { ok: false, error: 'Khoảng ngày khám không hợp lệ (từ ngày phải trước hoặc bằng đến ngày)' },
      { status: 400 },
    );
  }
  // dot-2038: page thật thay cố định page 1 (lượt khám 21+ từng
  // không xem được); page rác -> 400 thay vì lùi trang 1 im lặng.
  const page = parsePatientVisitPage(sp.get('page'));
  if (page === null) {
    return NextResponse.json(
      { ok: false, error: 'Tham số trang không hợp lệ' },
      { status: 400 },
    );
  }
  try {
    // dot-1578: tham số trắng bỏ như thiếu, đệm trim trước upstream
    // (ngày trắng từng gửi nguyên văn cho tham số DateTime gốc).
    const data = await invokeCis('ITreatmentDmnService', 'GetPatientVisitList', {
      rows: PATIENT_VISIT_PAGE_SIZE, page,
      kh: kh || undefined,
      xm: firstNonBlank(sp.get('xm')) || undefined,
      kssj: ksrq || undefined,
      jssj: jsrq || undefined,
    });
    // dot-2203: Invoke bọc {rows,total,page,records} — lệch spec
    // (dòng rác/thiếu records/total sai cửa sổ) là 502 tường minh,
    // không trả ok:true để client lọc lặng thành rỗng giả.
    if (!patientVisitListState(data, page)) {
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
