import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { baseBffErrorStatus, callBase } from '@/lib/base-api';
import { baseContextFromOperator } from '@/lib/base-bff';
import { organizeIdMissingResponse } from '@/lib/org-scope';
import {
  ackMustChangeEnforced,
  clearMustChangeSession,
} from '@/lib/must-change-password';
import { validatePersonalPassword } from '@/lib/personal-password';
import { applySessionCookie, getOrAdoptSession } from '@/lib/session-adopt';

/**
 * POST /api/doi-mat-khau { newpwd, renewpwd } — dot-2396 (X-26/A350),
 * đúng PersonalInfo.cshtml gốc: chỉ mật khẩu mới + nhập lại, gốc
 * không hỏi mật khẩu cũ. Chỉ nhận đúng 2 field; field lạ (userCode/
 * keyValue/organizeId...) bị bỏ — tài khoản lấy từ session, backend
 * HOSP.API User_SubmitPersonalPassword chỉ đổi mật khẩu của chính
 * userCode trong envelope. Khớp + độ phức tạp ép phía server trước
 * upstream (backend không ép). Không log mật khẩu; lỗi upstream map
 * theo baseBffErrorStatus (dot-3074: không tìm thấy tài khoản hiện
 * tại 404, FAIL nghiệp vụ khác 400, lỗi kết nối/hệ thống 502),
 * không báo thành công giả.
 */
export async function POST(req: NextRequest): Promise<NextResponse> {
  // dot-2418: guard adopt/sliding như base dispatch (dot-2416/2390) —
  // BFF hết hạn + SSO còn sống thì mint session mới, SSO chết/thiếu 401 trần;
  // mọi response sau guard bọc applySessionCookie (refresh Max-Age).
  // Đã login nhưng thiếu cơ sở -> 403 NO_ORGANIZE fail-closed (dot-2405 D3,
  // trước đây baseContextFromSession gộp cả thiếu org thành 401).
  const resolution = await getOrAdoptSession(req);
  if (!resolution) {
    return NextResponse.json(
      { ok: false, error: 'Phiên đăng nhập không hợp lệ' },
      { status: 401 },
    );
  }
  const ctx = baseContextFromOperator(resolution.operator);
  if (!ctx) return applySessionCookie(req, resolution, organizeIdMissingResponse());
  const body: unknown = await req.json().catch(() => null);
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return applySessionCookie(
      req,
      resolution,
      NextResponse.json(
        { ok: false, error: 'Tham số không hợp lệ (dữ liệu gửi lên phải là đối tượng)' },
        { status: 400 },
      ),
    );
  }
  const { newpwd, renewpwd } = body as Record<string, unknown>;
  const invalid = validatePersonalPassword(newpwd, renewpwd);
  if (invalid) {
    return applySessionCookie(
      req,
      resolution,
      NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
    );
  }
  try {
    const data = await callBase(
      'User_SubmitPersonalPassword',
      { newpwd: (newpwd as string).trim() },
      ctx,
      'ack',
    );
    // dot-2865 (X-26): backend đã xóa cờ MustChangePassword DB —
    // xóa cờ session BFF + operator SSO Redis, phiên hết hạn chế
    // ngay (không chờ login lại/revalidate hồi sinh cờ cũ).
    await clearMustChangeSession(req, resolution);
    return applySessionCookie(
      req,
      resolution,
      NextResponse.json({
        ok: true,
        data,
        mustChangePassword: false,
        mustChangeEnforced: ackMustChangeEnforced(data),
      }),
    );
  } catch (e) {
    return applySessionCookie(
      req,
      resolution,
      NextResponse.json(
        { ok: false, error: friendlyErrorMessage(e, 'Không gọi được API gốc') },
        { status: baseBffErrorStatus('User_SubmitPersonalPassword', e) },
      ),
    );
  }
}
