import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { callBase, identityFromOperator } from '@/lib/base-api';
import { resolveBaseOrganizeId } from '@/lib/base-bff';
import { invalidateMustChangePasswordCache } from '@/lib/baseapi';
import {
  ackMustChangeEnforced,
  clearMustChangeSession,
} from '@/lib/must-change-password';
import { validatePersonalPassword } from '@/lib/personal-password';
import {
  SESSION_COOKIE,
  getSession,
  withSessionRefresh,
} from '@/lib/session';

/**
 * POST /api/doi-mat-khau { newpwd, renewpwd } — vòng 28 S2
 * (MustChangePassword, mẫu web-base-hosp dot-2396 X-26/A350),
 * đúng PersonalInfo.cshtml gốc: chỉ mật khẩu mới + nhập lại, gốc
 * không hỏi mật khẩu cũ. Chỉ nhận đúng 2 field; field lạ (userCode/
 * keyValue/organizeId...) bị bỏ — tài khoản lấy từ session, backend
 * HOSP.API User_SubmitPersonalPassword chỉ đổi mật khẩu của chính
 * userCode trong envelope. Khớp + độ phức tạp ép phía server trước
 * upstream (backend không ép). Không log mật khẩu; lỗi upstream
 * 502 tường minh, không báo thành công giả. Đây là route exempt
 * của phiên hạn chế: cờ must-change không chặn chính đường đổi
 * mật khẩu, đổi xong BFF xóa cờ session + Redis SSO + cache enrich
 * trong cùng response.
 */
export async function POST(req: NextRequest): Promise<NextResponse> {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    return NextResponse.json(
      { ok: false, error: 'Phiên đăng nhập không hợp lệ' },
      { status: 401, headers: { 'Cache-Control': 'no-store' } },
    );
  }
  const reply = (body: Record<string, unknown>, status = 200) =>
    withSessionRefresh(
      req,
      NextResponse.json(body, {
        status,
        headers: { 'Cache-Control': 'no-store' },
      }),
    );
  const body: unknown = await req.json().catch(() => null);
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return reply(
      { ok: false, error: 'Tham số không hợp lệ (dữ liệu gửi lên phải là đối tượng)' },
      400,
    );
  }
  const { newpwd, renewpwd } = body as Record<string, unknown>;
  const invalid = validatePersonalPassword(newpwd, renewpwd);
  if (invalid) {
    return reply({ ok: false, error: invalid }, 400);
  }
  try {
    const data = await callBase(
      'User_SubmitPersonalPassword',
      { newpwd: (newpwd as string).trim() },
      {
        identity: identityFromOperator(operator),
        organizeId: resolveBaseOrganizeId(operator),
      },
      'ack',
    );
    // Backend đã xóa cờ MustChangePassword DB — xóa cờ session BFF
    // + operator SSO Redis + cache enrich, phiên hết hạn chế ngay
    // (không chờ đăng nhập lại hồi sinh cờ cũ).
    await clearMustChangeSession(req, operator);
    invalidateMustChangePasswordCache(operator);
    return reply({
      ok: true,
      data,
      mustChangePassword: false,
      mustChangeEnforced: ackMustChangeEnforced(data),
    });
  } catch (e) {
    return reply(
      { ok: false, error: friendlyErrorMessage(e, 'Không gọi được API gốc') },
      502,
    );
  }
}
