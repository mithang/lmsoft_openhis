/**
 * Guard nội bộ cho schema dùng chung (dot-2077, mẫu dot-2073/2074/2076
 * ở các portal) — KHÔNG export qua index.ts, không mở rộng contract
 * 11 portal + mobile: kiểu output của mọi field giữ nguyên như cũ,
 * chỉ nới kiểu INPUT rác thành giá trị an toàn thay vì ném vỡ cả
 * danh sách/envelope vì 1 field sai kiểu.
 *
 * Mỗi guard là transform(...).optional() để key output vẫn optional
 * như schema cũ (thiếu key vẫn thiếu, không thành key bắt buộc
 * undefined) — contract type dùng chung không đổi.
 *
 * Quy tắc cờ bool: bool .NET thật + cờ vendor 1/0 (số 1/0, chuỗi
 * '1'/'0' có đệm khoảng trắng — CIS dot-1652 locked/yjbz dạng 1/0
 * từng vỡ cả danh sách) giữ semantics. 'true'/'false'/Infinity/NaN/
 * số khác/object/mảng là rác, không thành cờ giả.
 */
import { z } from 'zod';

function boolFlag(v: unknown): boolean | null {
  if (typeof v === 'boolean') return v;
  if (v === 1 || (typeof v === 'string' && v.trim() === '1')) return true;
  if (v === 0 || (typeof v === 'string' && v.trim() === '0')) return false;
  return null;
}

/**
 * Cờ hiển thị nullable (locked, yjbz): null/thiếu giữ nguyên,
 * rác -> null (không rõ) thay vì ném vỡ danh sách người dùng/khoa.
 */
export const nullableBoolFlag = z
  .unknown()
  .transform((v): boolean | null => (v === null ? null : boolFlag(v)))
  .optional();

/**
 * Cờ quyền optional không-nullable (OperatorModel isAdministrator/
 * isRoot/isHospAdministrator, MenuAuthRequest IsRoot/IsAdministrator):
 * thiếu giữ undefined như cũ, null/rác -> false (fail-closed, không
 * cấp quyền giả, không ném vỡ phiên/menu). Nguồn là phiên/operator
 * phía server, không phải input client.
 */
export const optionalBoolFlag = z
  .unknown()
  .transform((v): boolean => boolFlag(v) ?? false)
  .optional();

/**
 * Cờ giới hạn optional (MenuAuthRequest ValidLimit, .NET mặc định
 * true): thiếu giữ undefined (backend tự mặc định true), bool/1/0
 * giữ semantics, null/rác -> true (giữ giới hạn, không nới menu).
 */
export const optionalLimitFlag = z
  .unknown()
  .transform((v): boolean => boolFlag(v) ?? true)
  .optional();

/**
 * Chuỗi hiển thị/mô tả nullable (msg/sub_code/sub_msg, zt...):
 * chuỗi thật giữ nguyên văn, số hữu hạn thành chuỗi (mã/mô tả số
 * từ serializer khác), bool/Infinity/NaN/object/mảng -> null,
 * null/thiếu giữ nguyên. Không ném vỡ envelope vì mô tả sai kiểu.
 */
export const nullableStr = z
  .unknown()
  .transform((v): string | null =>
    v === null
      ? null
      : typeof v === 'string'
        ? v
        : typeof v === 'number' && Number.isFinite(v)
          ? String(v)
          : null,
  )
  .optional();

/** Số nguyên nullable có cận dưới (mzzybz, Pagination rows/page/...): rác -> null. */
export const nullableInt = (min: number) =>
  z
    .unknown()
    .transform((v): number | null =>
      v === null
        ? null
        : typeof v === 'number' && Number.isInteger(v) && v >= min
          ? v
          : null,
    )
    .optional();

/** Số nguyên optional không-nullable (OLPagination total): rác -> undefined. */
export const optionalInt = (min: number) =>
  z
    .unknown()
    .transform((v): number | undefined =>
      typeof v === 'number' && Number.isInteger(v) && v >= min ? v : undefined,
    )
    .optional();
