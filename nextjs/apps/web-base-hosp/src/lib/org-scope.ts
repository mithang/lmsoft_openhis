import { NextResponse } from 'next/server';
import type { OperatorModel } from '@his-next/shared-types';

/**
 * Phạm vi tổ chức của phiên — dot-2405 (D3/X-08 ma trận verify386).
 *
 * Trước đây nhiều BFF route fallback `DEMO_ORGANIZE_ID` cứng khi session
 * thiếu OrganizeId: user thật thiếu org (SSO adopt lỗi, tài khoản chưa
 * gán cơ sở) đọc/ghi âm thầm vào cơ sở demo thay vì bị chặn — sai dữ
 * liệu đa cơ sở, nguy hiểm khi vận hành thật. Gốc MVC lấy OrganizeId từ
 * operator Redis (FrameworkAuthorizationFilter đặt IDENTITY_ORGANIZEID
 * = operatorModel.OrganizeId ?? ""), không có khái niệm org demo dự
 * phòng. Nay: thiếu org = fail-closed 403 NO_ORGANIZE (đã login nhưng
 * phiên thiếu cơ sở; khác 401 chưa login), không gọi upstream.
 *
 * Residual ngoài phạm vi dot-2405 (worker khác đang giữ file):
 * lib/staff.ts (Staff) và lib/baseapi.ts svcOrganizeId (menu/người dùng)
 * còn fallback demo — ghi trong report verify392, không tự sửa chéo.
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

/** Response 403 chuẩn khi phiên thiếu cơ sở — dùng chung mọi BFF route. */
export function organizeIdMissingResponse(): NextResponse {
  return NextResponse.json(
    {
      ok: false,
      kind: 'NO_ORGANIZE',
      error:
        'Phiên đăng nhập thiếu thông tin cơ sở y tế. Vui lòng đăng nhập lại hoặc liên hệ quản trị để gán cơ sở cho tài khoản.',
    },
    { status: 403 },
  );
}
