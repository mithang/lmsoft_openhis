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
 * Chuỗi hiển thị/mô tả/mã/tên nullable (msg/sub_code/sub_msg, zt,
 * OperatorModel userName/departmentCode, SysOrgVo name/code... —
 * dot-2078 quét nốt field chuỗi nullable còn lại): chuỗi thật giữ
 * nguyên văn, số hữu hạn thành chuỗi (mã số từ serializer khác),
 * bool/Infinity/NaN/object/mảng -> null (không thành mã/tên giả
 * kiểu "true"/"[object Object]"), null/thiếu giữ nguyên. Không
 * ném vỡ cả phiên/danh sách vì 1 field sai kiểu. Field danh tính
 * bắt buộc (SysUserV id/account, SysDepartment id, DrugUsage
 * yfId/yfCode/yfmc, LoginBO) KHÔNG dùng guard này — giữ strict
 * fail-closed, không bịa danh tính.
 */
function strOrNull(v: unknown): string | null {
  if (typeof v === 'string') return v;
  if (typeof v === 'number' && Number.isFinite(v)) return String(v);
  return null;
}

export const nullableStr = z
  .unknown()
  .transform((v): string | null => (v === null ? null : strOrNull(v)))
  .optional();

/**
 * Mảng mã nullable (OperatorModel yfbmCodeList/roleIdList/
 * roleCodeList, MenuAuthRequest RoleIdList, QueryParamsBase
 * stringList — dot-2078): mảng thật giữ phần tử chuỗi nguyên văn
 * + số hữu hạn thành chuỗi (mã vai trò số, mẫu normalizeRoleIdList
 * CIS dot-1652); phần tử bool/Infinity/NaN/null/object/mảng bị
 * bỏ (không thành mã giả, không cấp vai trò giả, không ném vỡ
 * phiên/menu vì 1 phần tử rác). Không phải mảng (chuỗi vô hướng/
 * số/bool/object) -> null chứ không tự bọc thành [mã] — tầng
 * sso-adopt từng portal tự quyết scalar-wrap trước khi parse.
 * Null/thiếu giữ nguyên; mảng rỗng giữ rỗng.
 */
export const nullableStrList = z
  .unknown()
  .transform((v): string[] | null => {
    if (v === null || !Array.isArray(v)) return null;
    const out: string[] = [];
    for (const item of v) {
      const s = strOrNull(item);
      if (s !== null) out.push(s);
    }
    return out;
  })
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

/**
 * Số nguyên nullable không cận (DrugUsage px, DrugUsageRequest
 * yplx — dot-2078): giữ mọi số nguyên như schema cũ (kể cả âm,
 * backend tự quyết semantics), lẻ/Infinity/NaN/bool/chuỗi/object/
 * mảng -> null thay vì ném vỡ danh sách thuốc/request.
 */
export const nullableAnyInt = z
  .unknown()
  .transform((v): number | null =>
    v === null
      ? null
      : typeof v === 'number' && Number.isInteger(v)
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
