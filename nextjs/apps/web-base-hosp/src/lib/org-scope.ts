import { NextResponse } from 'next/server';
import { ApiError } from '@his-next/api-client';
import type { OperatorModel } from '@his-next/shared-types';

/**
 * Phạm vi tổ chức của phiên — dot-2405 (D3/X-08 ma trận verify386).
 *
 * Trước đây nhiều BFF route fallback org demo cứng khi session
 * thiếu OrganizeId: user thật thiếu org (SSO adopt lỗi, tài khoản chưa
 * gán cơ sở) đọc/ghi âm thầm vào cơ sở demo thay vì bị chặn — sai dữ
 * liệu đa cơ sở, nguy hiểm khi vận hành thật. Gốc MVC lấy OrganizeId từ
 * operator Redis (FrameworkAuthorizationFilter đặt IDENTITY_ORGANIZEID
 * = operatorModel.OrganizeId ?? ""), không có khái niệm org demo dự
 * phòng. Nay: thiếu org = fail-closed 403 NO_ORGANIZE (đã login nhưng
 * phiên thiếu cơ sở; khác 401 chưa login), không gọi upstream.
 *
 * Residual dot-2405 (lib/staff.ts + lib/baseapi.ts svcOrganizeId còn
 * fallback demo) đã đóng ở dot-2540 (review81 X-08): cả hai đi qua
 * requireSessionOrganizeId dưới đây, hằng org demo đã gỡ khỏi
 * lib/manage-api.ts.
 */

/** Chọn OrganizeId đầu tiên không trắng; thiếu hẳn -> null (không bịa). */
export function pickOrganizeId(
  ...candidates: Array<string | null | undefined>
): string | null {
  for (const c of candidates) {
    if (typeof c === 'string' && c.trim()) return c.trim();
  }
  return null;
}

/**
 * OrganizeId của phiên. Mặc định ưu tiên topOrganizeId như base-bff/
 * catalog danh mục hiện hành; 'organize' ưu tiên cơ sở hiện tại như
 * resolveOrganizeId (catalog) / visit-num (opr.OrganizeId gốc).
 */
export function sessionOrganizeId(
  operator: OperatorModel,
  prefer: 'top' | 'organize' = 'top',
): string | null {
  return prefer === 'organize'
    ? pickOrganizeId(operator.organizeId, operator.topOrganizeId)
    : pickOrganizeId(operator.topOrganizeId, operator.organizeId);
}

export const NO_ORGANIZE_MESSAGE =
  'Phiên đăng nhập thiếu thông tin cơ sở y tế. Vui lòng đăng nhập lại hoặc liên hệ quản trị để gán cơ sở cho tài khoản.';

/**
 * OrganizeId bắt buộc của phiên (dot-2540 X-08): thiếu/trắng -> throw
 * ApiError 403 NO_ORGANIZE TRƯỚC mọi upstream/token, thay fallback org
 * demo cứng âm thầm (sai dữ liệu đa cơ sở). Caller route map qua
 * organizeIdMissingResponse()/staffError; caller allSettled (trang chủ,
 * connection-status) hiện lỗi tường minh, không dữ liệu cơ sở khác.
 */
export function requireSessionOrganizeId(
  operator: Pick<OperatorModel, 'topOrganizeId' | 'organizeId'>,
  prefer: 'top' | 'organize' = 'top',
): string {
  const organizeId = sessionOrganizeId(operator as OperatorModel, prefer);
  if (!organizeId) {
    throw new ApiError(NO_ORGANIZE_MESSAGE, { code: 'NO_ORGANIZE', status: 403 });
  }
  return organizeId;
}

/** Lỗi thiếu cơ sở của requireSessionOrganizeId — route map 403, không 502. */
export function isNoOrganizeError(e: unknown): boolean {
  return e instanceof ApiError && e.code === 'NO_ORGANIZE';
}

/** Response 403 chuẩn khi phiên thiếu cơ sở — dùng chung mọi BFF route. */
export function organizeIdMissingResponse(): NextResponse {
  return NextResponse.json(
    { ok: false, kind: 'NO_ORGANIZE', error: NO_ORGANIZE_MESSAGE },
    { status: 403 },
  );
}
