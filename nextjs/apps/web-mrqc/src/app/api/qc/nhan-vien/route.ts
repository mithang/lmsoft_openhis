import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import { DEMO_ORGANIZE_ID } from '@/lib/manage-api';
import { getStaffByDutyCode } from '@/lib/mrqc-api';
import { hasInvalidQueryParams } from '@/lib/query-param';
import { hasUnexpectedBody } from '@/lib/request-body';

/**
 * GET /api/qc/nhan-vien — nhân viên theo chức vụ
 * (SystemManage/Common/GetStaffListByDutyCode gốc, dot-143).
 */
export async function GET(req: NextRequest) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const sp = req.nextUrl.searchParams;
  // dot-1681: khóa query trùng/lạ bị bỏ qua im lặng + rơi mặc định.
  if (hasInvalidQueryParams(sp, ['dutyCode', 'keyword'])) {
    return NextResponse.json({ ok: false, error: 'Tham số truy vấn không hợp lệ' }, { status: 400 });
  }
  // dot-1729: body GET lạ trước đây bị bỏ qua, trả dữ liệu phiên như
  // đã lọc theo body (xem lib/request-body); client thật GET không body.
  if (await hasUnexpectedBody(req)) {
    return NextResponse.json({ ok: false, error: 'Tham số truy vấn không hợp lệ' }, { status: 400 });
  }
  // dot-1681: dutyCode toàn khoảng trắng trước đây gửi lên gốc như
  // mã chức vụ thật (rỗng khó hiểu) thay vì '' = tất cả theo nhãn
  // client; keyword đệm khoảng trắng cũng vậy. Trim như cai-dat GET
  // cùng portal, chặn chuỗi quá dài thay vì gửi nguyên lên gốc.
  const dutyCode = (sp.get('dutyCode') ?? '').trim();
  const keyword = (sp.get('keyword') ?? '').trim();
  if (dutyCode.length > 200 || keyword.length > 200) {
    return NextResponse.json({ ok: false, error: 'Tham số truy vấn không hợp lệ' }, { status: 400 });
  }
  try {
    const data = await getStaffByDutyCode(
      dutyCode,
      keyword,
      operator.topOrganizeId ?? DEMO_ORGANIZE_ID,
    );
    return NextResponse.json({ ok: true, data, count: data.length });
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: friendlyErrorMessage(e, 'Không tải được danh sách nhân viên') },
      { status: 502 },
    );
  }
}
