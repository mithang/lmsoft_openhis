import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import { resolveTopOrganizeId } from '@/lib/catalog';
import { bffObject } from '@/lib/bff-envelope';
import {
  SETT_PARITY_ACTIONS,
  callSettParity,
  parityErrorMessage,
  type SettParityAction,
} from '@/lib/sett-parity';
import { parseHeldRoles } from '@/lib/user-roles';

/**
 * POST /api/sett/parity {action, params} — dot-154 Sett parity phần 1.
 * Bắt buộc session; action ngoài allowlist 98 endpoint -> 403.
 * OrganizeId/operator lấy từ session, params client không override được.
 */
export async function POST(req: NextRequest) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  let parsed: unknown;
  try {
    parsed = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Dữ liệu gửi lên không hợp lệ' }, { status: 400 });
  }
  // dot-1621: body JSON null/mảng/chuỗi không crash body.action (500 HTML);
  // envelope không phải object thường -> 400 như JSON hỏng.
  const body = bffObject(parsed);
  if (!body) {
    return NextResponse.json({ ok: false, error: 'Dữ liệu gửi lên không hợp lệ' }, { status: 400 });
  }
  const action = typeof body.action === 'string' ? body.action : '';
  if (!(SETT_PARITY_ACTIONS as readonly string[]).includes(action)) {
    return NextResponse.json({ ok: false, error: 'Ngoài danh sách cho phép' }, { status: 403 });
  }
  const params = bffObject(body.params) ?? {};
  try {
    const result = await callSettParity(
      resolveTopOrganizeId(operator),
      operator.userCode ?? '',
      action as SettParityAction,
      params,
    );
    if (result.code !== 10000) {
      // dot-469: error giữ sub_msg/sub_code; sub_code trả kèm để chẩn đoán.
      return NextResponse.json(
        {
          ok: false,
          error: parityErrorMessage(result),
          code: result.code,
          ...(result.subCode ? { sub_code: result.subCode } : {}),
        },
        { status: 502 },
      );
    }
    // dot-2161: User_Roles lệch shape UserRoles158 (mảng dòng
    // RoleId/roleName/roleCode) → 502 tường minh, không ok:true để
    // client hiện "chưa được gán vai trò nào" giả. Chỉ validate,
    // KHÔNG biến đổi data/count: envelope parity dùng chung không
    // có count và trang /vai-tro còn đọc cột thô từ data này.
    if (action === 'User_Roles' && parseHeldRoles(result.data) === null) {
      return NextResponse.json(
        { ok: false, error: 'Dữ liệu vai trò trả về không đúng định dạng' },
        { status: 502 },
      );
    }
    return NextResponse.json({
      ok: true,
      data: result.data,
      msg: result.msg,
      ...(result.subMsg ? { sub_msg: result.subMsg } : {}),
    });
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: friendlyErrorMessage(e, 'Lỗi máy chủ') },
      { status: 502 },
    );
  }
}
