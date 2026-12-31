import type { OperatorModel } from '@his-next/shared-types';
import { NextResponse } from 'next/server';
import { SESSION_COOKIE, SSO_COOKIE } from './cookies';
import { destroySession, rotateSessionId, withSessionRefresh } from './session';
import { clearSsoMustChangePassword } from './sso-adopt';

/**
 * Vòng 28 S2: phiên hạn chế buộc đổi mật khẩu cho web-base-web,
 * đối chiếu web-base-hosp dot-2865/2878/2887 (X-26,
 * decisions-vn-group34 mục 2) và SSO gốc. Nguồn thật là cột DB
 * Sys_UserLogOn.MustChangePassword; cờ đi theo operator vào session
 * BFF qua ba đường: CheckPwd khi đăng nhập trực tiếp (BaseAPI
 * SysUserVDmnService đọc cờ DB), OperatorModel Redis khi nhận
 * phiên SSO (BuildLoginStatusOpr ghi cờ vào operator), và enrich
 * authoritative BuildLoginStatusOpr khi snapshot thiếu cờ
 * (lib/baseapi resolveMustChangePasswordFlag). OperatorModelSchema
 * dùng chung chưa khai field này (passthrough giữ nguyên) nên
 * đọc/ghi qua helper này thay vì sửa package dùng chung 11 cổng —
 * chỉ đúng boolean true mới là cờ bật, rác/thiếu = không ép (không
 * khóa oan phiên cũ trước deploy). Khác hosp: base-web không có
 * session-adopt/revalidate nên không có merge khi revalidate; hợp
 * nhất chỉ ở lúc mint phiên (login/sso-adopt).
 */

export const MUST_CHANGE_PASSWORD_KIND = 'MUST_CHANGE_PASSWORD';
export const MUST_CHANGE_PASSWORD_ERROR =
  'Tài khoản đang dùng mật khẩu tạm do quản trị đặt lại. Vui lòng đổi mật khẩu cá nhân trước khi tiếp tục.';
export const MUST_CHANGE_PASSWORD_PATH = '/doi-mat-khau';

type OperatorWithFlag = OperatorModel & { mustChangePassword?: unknown };

export function operatorMustChangePassword(
  operator: OperatorModel | null | undefined,
): boolean {
  return (operator as OperatorWithFlag | null | undefined)?.mustChangePassword === true;
}

export function withMustChangePassword(
  operator: OperatorModel,
  mustChangePassword: boolean,
): OperatorModel {
  return { ...operator, mustChangePassword } as OperatorModel;
}

/** Cờ tường minh của operator: true/false, absent/rác -> undefined. */
export function operatorMustChangeFlag(
  operator: OperatorModel | null | undefined,
): boolean | undefined {
  const flag = (operator as OperatorWithFlag | null | undefined)
    ?.mustChangePassword;
  return typeof flag === 'boolean' ? flag : undefined;
}

type CookieReader = {
  cookies?: { get(name: string): { value: string } | undefined };
};

/**
 * Chặn phiên hạn chế ở route BFF dữ liệu (mẫu hosp dot-2878).
 * Route gọi ngay sau guard 401 của nó, trước validate query/body và
 * trước upstream: cờ bật -> 403 MUST_CHANGE_PASSWORD + no-store,
 * bọc withSessionRefresh để cookie trượt vẫn đồng bộ mà vào được
 * /doi-mat-khau/đăng xuất; không cờ -> null, route chạy như cũ.
 * Exempt (auth/*, health, doi-mat-khau) không gọi helper; dispatch
 * /api/base chặn theo action trong lib/base-bff. Audit test vòng
 * 28 S2 phân loại toàn bộ route — route dữ liệu mới chưa gắn guard
 * làm test đỏ.
 */
export function mustChangeForbidden(
  req: CookieReader,
  operator: OperatorModel | null | undefined,
): NextResponse | null {
  if (!operatorMustChangePassword(operator)) return null;
  return withSessionRefresh(
    req,
    NextResponse.json(
      {
        ok: false,
        kind: MUST_CHANGE_PASSWORD_KIND,
        mustChangePassword: true,
        error: MUST_CHANGE_PASSWORD_ERROR,
      },
      { status: 403, headers: { 'Cache-Control': 'no-store' } },
    ),
  );
}

/**
 * Ack HOSP.API {result:{message,mustChangeEnforced}} (mẫu hosp
 * dot-2865): chỉ true tường minh mới là cờ đã ép thật trong DB;
 * thiếu ack (backend cũ/chưa chạy DDL) = false trung thực.
 */
export function ackMustChangeEnforced(data: unknown): boolean {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return false;
  const record = data as Record<string, unknown>;
  if (record.mustChangeEnforced === true) return true;
  const result = record.result;
  return Boolean(
    result &&
      typeof result === 'object' &&
      !Array.isArray(result) &&
      (result as Record<string, unknown>).mustChangeEnforced === true,
  );
}

/**
 * Tự đổi mật khẩu thành công (DB đã xóa cờ): xóa cờ ở session BFF
 * hiện hành + bản operator SSO Redis (compare-and-set trong
 * sso-adopt, không hồi sinh phiên SIDELINED). Vòng 32 S5: đồng
 * thời XOAY id phiên BFF (rotateSessionId, giữ trần tuyệt đối 12
 * giờ) — id cũ chết ngay, caller phải phát cookie của id mới
 * trong cùng response, không qua withSessionRefresh theo cookie
 * cũ đã chết. Xoay không được (phiên chết trong lúc chờ upstream)
 * thì hủy nốt id trình kèm fail-closed và trả null: caller trả
 * 401 bắt đăng nhập lại bằng mật khẩu mới, không báo thành công
 * trên phiên không còn sống, không hồi sinh. Cờ SSO Redis vẫn
 * xóa bất kể kết quả xoay vì DB đã xóa cờ thật, nhưng vòng 50 S1
 * chỉ khi bản Redis thuộc đúng người vừa đổi mật khẩu (cookie SSO
 * có thể của người khác trên máy dùng chung). Cache enrich
 * authoritative do caller xóa qua
 * invalidateMustChangePasswordCache (lib/baseapi) — tách để tránh
 * vòng import must-change-password <-> baseapi.
 */
export async function clearMustChangeSession(
  req: CookieReader,
  operator: OperatorModel,
): Promise<{ id: string; expiresAt: number } | null> {
  const presented = req.cookies?.get(SESSION_COOKIE)?.value;
  const rotated = rotateSessionId(
    presented,
    withMustChangePassword(operator, false),
  );
  if (!rotated) destroySession(presented);
  const ssoToken = req.cookies?.get(SSO_COOKIE)?.value;
  if (ssoToken?.trim()) {
    // Vòng 50 S1: chỉ xóa cờ trên bản Redis thuộc đúng người vừa
    // đổi mật khẩu — cookie SSO trình kèm có thể của người khác
    // trên máy dùng chung, cờ hạn chế của họ phải giữ nguyên.
    await clearSsoMustChangePassword(ssoToken, undefined, {
      userId: operator.userId,
      userCode: operator.userCode,
    }).catch(() => false);
  }
  return rotated;
}

/** Thông điệp khi mật khẩu đã đổi nhưng phiên không xoay được. */
export const PASSWORD_CHANGED_RELOGIN_ERROR =
  'Mật khẩu đã đổi nhưng phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại bằng mật khẩu mới.';
