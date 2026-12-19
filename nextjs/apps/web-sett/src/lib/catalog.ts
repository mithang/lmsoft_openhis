import type { OperatorModel } from '@his-next/shared-types';
import type { Department } from './admin-ops';

/**
 * Hàm thuần cho danh mục khoa Sett — dot-116 #128, copy rút gọn mẫu
 * catalog dot-124 (web-base-hosp). CHỈ ĐỌC.
 *
 * GIỚI HẠN THẬT (probe research-14 14e, 2026-12-14): BaseAPI
 * `GetsysDepartList` trả TOÀN BỘ khoa zt=1 mọi tổ chức (18 dòng = 17 org
 * demo + 1 org khác; service bỏ qua OrganizeId trong envelope) nên BFF
 * PHẢI tự lọc theo org của user bằng `filterByOrg`. Mọi dòng có chung
 * `topOrganizeId` nên lọc theo `organizeId` của user mới ra đúng 17 —
 * `resolveOrganizeId` ưu tiên `operator.organizeId` trước `topOrganizeId`.
 */

/** OrganizeId của user trong session (ưu tiên org trực tiếp, fallback top). */
export function resolveOrganizeId(operator: OperatorModel): string {
  return operator.organizeId ?? operator.topOrganizeId ?? '';
}

type OrgRow = Record<string, unknown>;

/**
 * Lọc danh mục theo org của user: giữ dòng có `organizeId` hoặc
 * `topOrganizeId` trùng org user (không phân biệt hoa/thường).
 * Dòng không có cả hai cột thì giữ lại (không đủ thông tin để loại).
 * Org rỗng → trả nguyên danh sách (không lọc lén).
 */
export function filterByOrg<T extends OrgRow>(rows: T[], organizeId: string): T[] {
  if (!organizeId) return rows;
  const want = organizeId.toLowerCase();
  return rows.filter((r) => {
    const org = typeof r['organizeId'] === 'string' ? r['organizeId'].toLowerCase() : null;
    const top = typeof r['topOrganizeId'] === 'string' ? r['topOrganizeId'].toLowerCase() : null;
    if (!org && !top) return true;
    return org === want || top === want;
  });
}

/** Bỏ dấu tiếng Việt để tìm kiếm client-side không cần gõ dấu. */
export function foldVi(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

/** Tìm khoa client-side theo mã / tên / mã vần (py) / mã BHYT (ybksbm). */
export function searchDepartments(rows: Department[], keyword: string): Department[] {
  const kw = foldVi(keyword);
  if (!kw) return rows;
  return rows.filter((r) =>
    [r.code, r.name, r.py, r.ybksbm].some((v) => typeof v === 'string' && foldVi(v).includes(kw)),
  );
}

/** Sắp xếp khoa theo mã rồi tên (ổn định, không đổi mảng gốc). */
export function sortDepartments(rows: Department[]): Department[] {
  return [...rows].sort((a, b) => {
    const byCode = String(a.code ?? '').localeCompare(String(b.code ?? ''), 'vi');
    if (byCode !== 0) return byCode;
    return String(a.name ?? '').localeCompare(String(b.name ?? ''), 'vi');
  });
}

/** Nhãn cờ 0/1 vendor (zxks khoa thực hiện, zlks khoa điều trị...): khác → mã gốc. */
export function flagLabel(v: unknown): string {
  if (v === '1' || v === 1 || v === true) return 'Có';
  if (v === '0' || v === 0 || v === false) return 'Không';
  // dot-1575: object/array/toàn khoảng trắng/Infinity trước đây thành
  // "Mã [object Object]"/"Mã    "/"Mã Infinity"; mã thật (chuỗi có nội
  // dung/số hữu hạn) giữ nguyên, còn lại -> '—'.
  if (typeof v === 'string' && v.trim() !== '') return `Mã ${v.trim()}`;
  if (typeof v === 'number' && Number.isFinite(v)) return `Mã ${v}`;
  return '—';
}
