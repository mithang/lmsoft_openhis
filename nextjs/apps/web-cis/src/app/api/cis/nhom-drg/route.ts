import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import { sessionOrgCode } from '@/lib/session-org';
import { DEMO_ORGANIZE_ID, groupByMedRecord } from '@/lib/manage-api';
import { buildDrgRecord, DrgRecordNotFoundError } from '@/lib/drg-group';
import { conflictingQueryParams } from '@/lib/text-normalize';

/**
 * GET /api/cis/nhom-drg?zyh=... — Nhóm DRG cho hồ sơ nội trú (dot-108 #116, chỉ đọc).
 * BFF gọi WebAPI.Manage 8016 `POST api/DRGGrouper/DrgGroupByMedRecord` bằng
 * app-token AuthCenter (xem lib/manage-api.ts) — cùng endpoint 8016 như
 * BFF web-mrqc `/api/qc/nhom-drg` (dot-86), route BFF riêng cho portal CIS.
 * Yêu cầu đã login. Chỉ nhóm 1 hồ sơ thật (không có chế độ batch / ví dụ
 * vendor — trang 360° chỉ nhóm hồ sơ thật).
 *
 * Trả {ok, zyh, input, result} — KHÔNG trả tên DRG (engine chỉ trả mã),
 * KHÔNG tự dịch status/messages (chuỗi engine tiếng Trung giữ nguyên văn).
 * zyh không có trong hệ thống → 404 trung thực (không bịa record).
 * zyh sai định dạng → 400; upstream lỗi → 502.
 */
const ZYH_RE = /^[A-Za-z0-9]{1,20}$/;

export async function GET(req: NextRequest) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const organizeId = sessionOrgCode(operator) || DEMO_ORGANIZE_ID;
  const sp = req.nextUrl.searchParams;
  // dot-1690: param lặp mâu thuẫn từng bị sp.get() bỏ giá trị sau
  // im lặng (tra nhầm bệnh nhân/trang) — 400 tường minh.
  const conflicting = conflictingQueryParams(sp, ['zyh']);
  if (conflicting.length > 0) {
    return NextResponse.json(
      { ok: false, error: `Tham số truy vấn bị lặp với giá trị khác nhau: ${conflicting.join(', ')}` },
      { status: 400 },
    );
  }

  // dot-1597: zyh đệm từ deep-link trim trước kiểm định dạng (trước 400 oan).
  const zyh = (sp.get('zyh') ?? '').trim();
  if (!zyh || !ZYH_RE.test(zyh)) {
    return NextResponse.json(
      { ok: false, error: 'Tham số zyh bắt buộc: 1–20 ký tự chữ/số' },
      { status: 400 },
    );
  }
  try {
    const record = await buildDrgRecord(zyh, organizeId);
    const result = await groupByMedRecord(record, organizeId);
    return NextResponse.json({
      ok: true,
      zyh,
      input: {
        gender: record.gender,
        age: record.age,
        dept: record.dept,
        inHospitalTime: record.inHospitalTime,
        zdList: record.zdList,
      },
      result: {
        Index: result.Index,
        status: result.status,
        mdc: result.mdc,
        adrg: result.adrg,
        drg: result.drg,
        messages: result.messages,
      },
    });
  } catch (e) {
    if (e instanceof DrgRecordNotFoundError) {
      return NextResponse.json({ ok: false, error: e.message }, { status: 404 });
    }
    return NextResponse.json(
      { ok: false, error: friendlyErrorMessage(e, 'Không nhóm được DRG') },
      { status: 502 },
    );
  }
}
