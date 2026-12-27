import type { OperatorModel } from '@his-next/shared-types';
import { NextResponse } from 'next/server';
import { SESSION_COOKIE, SSO_COOKIE } from './cookies';
import {
  persistSessionRecord,
  updateSessionOperator,
} from './session';
import {
  applySessionCookie,
  type SessionResolution,
} from './session-adopt';
import { invalidateMustChangePasswordCache } from './authority';
import { clearSsoMustChangePassword } from './sso-adopt';

/**
 * dot-2865 (review155 X-26, decisions-vn-group34 mục 2): phiên hạn
 * chế buộc đổi mật khẩu sau khi quản trị đặt lại mật khẩu tạm.
 * Nguồn thật là cột DB Sys_UserLogOn.MustChangePassword; cờ đi theo
 * operator (CheckPwd login trực tiếp / OperatorModel Redis SSO khi
 * adopt) vào session BFF. OperatorModelSchema dùng chung chưa khai
 * field này (passthrough giữ nguyên) nên đọc/ghi qua helper này
 * thay vì sửa package dùng chung 11 portal — chỉ đúng boolean true
 * mới là cờ bật, rác/thiếu = không ép (không khóa oan phiên cũ
 * trước deploy).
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

/**
 * dot-2887 (review158 X-26 propagation): hợp nhất cờ khi operator
 * mới (snapshot SSO adopt/revalidate) thay operator hiện tại.
 * Incoming explicit thắng (false tường minh = đã tự đổi, xóa cờ
 * Redis qua clearSsoMustChangePassword); incoming absent (snapshot
 * mint trước deploy dot-2865 — r157 session flag=None) giữ cờ
 * hiện tại thay vì ghi đè mất cờ true; cả hai absent -> false
 * tường minh để session không còn flag None. Enrich authoritative
 * (authority.resolveMustChangePasswordFlag) boolean thì caller
 * ghi đè sau merge này.
 */
export function mergeMustChangePassword(
  current: OperatorModel | null | undefined,
  incoming: OperatorModel,
): OperatorModel {
  return withMustChangePassword(
    incoming,
    operatorMustChangeFlag(incoming) ??
      operatorMustChangeFlag(current) ??
      false,
  );
}

/**
 * dot-2878 (review156 X-26 residual): chặn phiên hạn chế ở route
 * BFF dữ liệu ngoài /api/base (dispatch base đã guard theo action
 * dot-2865, trang đã redirect qua requireOperator). Route gọi ngay
 * sau guard 401 getOrAdoptSession, trước validate query/body và
 * trước upstream: cờ bật -> 403 MUST_CHANGE_PASSWORD + no-store,
 * bọc applySessionCookie để phiên vừa adopt từ SSO vẫn nhận cookie
 * BFF mà vào được /doi-mat-khau/logout; không cờ -> null, route
 * chạy như cũ. Exempt (doi-mat-khau/logout/health/base/auth/*,
 * legacy-redirect) không gọi helper — audit test dot-2878 phân
 * loại toàn bộ route, route mới chưa phân loại làm test đỏ.
 */
export function mustChangeForbidden(
  req: CookieReader,
  resolution: SessionResolution,
): NextResponse | null {
  if (!operatorMustChangePassword(resolution.operator)) return null;
  return applySessionCookie(
    req,
    resolution,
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
 * Ack HOSP.API {result:{message,mustChangeEnforced}} (dot-2865):
 * chỉ true tường minh mới là cờ đã ép thật trong DB; thiếu ack
 * (backend cũ/chưa chạy DDL) = false trung thực, UI dặn đổi ngay
 * thay vì trình bày hệ thống đã ép.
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

type CookieReader = {
  cookies?: { get(name: string): { value: string } | undefined };
};

/**
 * Tự đổi mật khẩu thành công (DB đã xóa cờ): xóa cờ ở session BFF
 * hiện hành (đúng record vừa adopt qua resolution.sessionId, không
 * theo cookie cũ đã chết) + bản operator SSO Redis (compare-and-set
 * trong sso-adopt, không hồi sinh phiên SIDELINED). Không kéo dài
 * grace SSO (preserveSsoMarks). Trả true khi session BFF đã xóa cờ.
 */
export async function clearMustChangeSession(
  req: CookieReader,
  resolution: SessionResolution,
): Promise<boolean> {
  const sessionId =
    resolution.sessionId ?? req.cookies?.get(SESSION_COOKIE)?.value;
  const cleared = updateSessionOperator(
    sessionId,
    withMustChangePassword(resolution.operator, false),
    { preserveSsoMarks: true },
  );
  if (cleared) await persistSessionRecord(sessionId);
  // dot-2887: bỏ cache enrich true, revalidate kế không hồi cờ.
  invalidateMustChangePasswordCache(resolution.operator);
  const ssoToken = req.cookies?.get(SSO_COOKIE)?.value;
  if (ssoToken?.trim()) {
    await clearSsoMustChangePassword(ssoToken).catch(() => false);
  }
  return cleared;
}
