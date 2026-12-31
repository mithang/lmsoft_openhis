import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { requireApiOperator } from '@/lib/require-operator';
import { DEMO_ORGANIZE_ID } from '@/lib/manage-api';
import { getStaffByDutyCode } from '@/lib/mrqc-api';
import { hasInvalidQueryParams } from '@/lib/query-param';
import { hasUnexpectedBody } from '@/lib/request-body';

/**
 * GET /api/qc/nhan-vien — nhân viên theo chức vụ
 * (SystemManage/Common/GetStaffListByDutyCode gốc, dot-143).
 */
export async function GET(req: NextRequest) {
  const guard = requireApiOperator(req);
  if (!guard) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const { operator, withRefresh } = guard;
  const sp = req.nextUrl.searchParams;
  // dot-1681: khóa query trùng/lạ bị bỏ qua im lặng + rơi mặc định.
  if (hasInvalidQueryParams(sp, ['dutyCode', 'keyword'])) {
    return withRefresh(NextResponse.json({ ok: false, error: 'Tham số truy vấn không hợp lệ' }, { status: 400 }));
  }
  // dot-1729: body GET lạ trước đây bị bỏ qua, trả dữ liệu phiên như
  // đã lọc theo body (xem lib/request-body); client thật GET không body.
  if (await hasUnexpectedBody(req)) {
    return withRefresh(NextResponse.json({ ok: false, error: 'Tham số truy vấn không hợp lệ' }, { status: 400 }));
  }
  // dot-1681: dutyCode toàn khoảng trắng trước đây gửi lên gốc như
  // mã chức vụ thật (rỗng khó hiểu) thay vì '' = tất cả theo nhãn
  // client; keyword đệm khoảng trắng cũng vậy. Trim như cai-dat GET
  // cùng portal, chặn chuỗi quá dài thay vì gửi nguyên lên gốc.
  const dutyCode = (sp.get('dutyCode') ?? '').trim();
  const keyword = (sp.get('keyword') ?? '').trim();
  if (dutyCode.length > 200 || keyword.length > 200) {
    return withRefresh(NextResponse.json({ ok: false, error: 'Tham số truy vấn không hợp lệ' }, { status: 400 }));
  }
  try {
    const data = await getStaffByDutyCode(
      dutyCode,
      keyword,
      operator.topOrganizeId ?? DEMO_ORGANIZE_ID,
    );
    return withRefresh(NextResponse.json({ ok: true, data, count: data.length }));
  } catch (e) {
    return withRefresh(NextResponse.json(
      { ok: false, error: friendlyErrorMessage(e, 'Không tải được danh sách nhân viên') },
      { status: 502 },
    ));
  }
}
