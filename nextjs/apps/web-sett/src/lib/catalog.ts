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
export function pickOrganizeId(...values: unknown[]): string {
  for (const v of values) {
    if (typeof v === 'string' && v.trim() !== '') return v.trim();
  }
  return '';
}

export function resolveOrganizeId(operator: OperatorModel): string {
  // dot-1590: org runtime object/toàn khoảng trắng thành khóa lọc giả.
  return pickOrganizeId(operator?.organizeId, operator?.topOrganizeId);
}

/**
 * OrganizeId cho envelope Sett/BaseAPI: giữ ưu tiên topOrganizeId như các
 * route cũ, nhưng top trắng/thiếu thì rơi về organizeId thật thay vì gửi
 * "   "/"" xuống gốc (dot-1651; tiền lệ users/baseapi top ?? organize).
 * Org thật giữ nguyên giá trị, chỉ bỏ khoảng trắng quanh mã.
 */
export function resolveTopOrganizeId(operator: OperatorModel): string {
  return pickOrganizeId(operator?.topOrganizeId, operator?.organizeId);
}

type OrgRow = Record<string, unknown>;

/**
 * Lọc danh mục theo org của user: giữ dòng có `organizeId` hoặc
 * `topOrganizeId` trùng org user (không phân biệt hoa/thường).
 * Dòng không có cả hai cột thì giữ lại (không đủ thông tin để loại).
 * Org rỗng → trả nguyên danh sách (không lọc lén).
 */
export function filterByOrg<T extends OrgRow>(rows: T[], organizeId: string): T[] {
  const list = Array.isArray(rows) ? rows : [];
  if (typeof organizeId !== 'string' || organizeId.trim() === '') return list;
  const want = organizeId.trim().toLowerCase();
  return list.filter((r) => {
    if (typeof r !== 'object' || r === null || Array.isArray(r)) return false;
    // dot-1664: org " org1 "/"   " trước đây không khớp/không rỗng nên
    // dòng khoa thật bị loại; trim + trắng = không có thông tin org.
    const orgRaw = typeof r['organizeId'] === 'string' ? r['organizeId'].trim().toLowerCase() : '';
    const topRaw = typeof r['topOrganizeId'] === 'string' ? r['topOrganizeId'].trim().toLowerCase() : '';
    const org = orgRaw === '' ? null : orgRaw;
    const top = topRaw === '' ? null : topRaw;
    if (!org && !top) return true;
    return org === want || top === want;
  });
}

/** Bỏ dấu tiếng Việt để tìm kiếm client-side không cần gõ dấu. */
export function foldVi(s: string): string {
  if (typeof s !== 'string') return '';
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
  const list = Array.isArray(rows) ? rows : [];
  const kw = foldVi(keyword);
  if (!kw) return list;
  return list.filter(
    (r) =>
      typeof r === 'object' &&
      r !== null &&
      [r.code, r.name, r.py, r.ybksbm].some(
        (v) =>
          (typeof v === 'string' || (typeof v === 'number' && Number.isFinite(v))) &&
          foldVi(String(v)).includes(kw),
      ),
  );
}

/** Sắp xếp khoa theo mã rồi tên (ổn định, không đổi mảng gốc). */
export function sortDepartments(rows: Department[]): Department[] {
  // dot-1935: code/name qua DepartmentSchema optStr khong transform nen
  // dem CHAR giu nguyen; khoa key tho lam " KS02 " xep truoc "KS01"
  // (localeCompare coi dau cach truoc chu) va hoa ma thi ten dem cung
  // sai thu tu, lech activeDepartments/UsersClient da trim truoc khi
  // sort. Trim khoa sap xep tai goc; gia tri dong giu nguyen, blank/
  // object/bool/Infinity -> '' nhu cu, so huu han giu.
  const key = (v: unknown): string =>
    typeof v === 'string' ? v.trim() : typeof v === 'number' && Number.isFinite(v) ? String(v) : '';
  return [...(Array.isArray(rows) ? rows : [])].sort((a, b) => {
    const byCode = key(a?.code).localeCompare(key(b?.code), 'vi');
    if (byCode !== 0) return byCode;
    return key(a?.name).localeCompare(key(b?.name), 'vi');
  });
}

/** Nhãn cờ 0/1 vendor (zxks khoa thực hiện, zlks khoa điều trị...): khác → mã gốc. */
export function flagLabel(v: unknown): string {
  // dot-1888: co " 1 "/" 0 " (CHAR dem) truoc day roi ve nhanh fallback
  // "Ma 1"/"Ma 0" du fallback da trim — nhan la thay vi Co/Khong nhu
  // mzzybzLabel/zybzLabel anh em da trim truoc khi so.
  const code = typeof v === 'string' ? v.trim() : v;
  if (code === '1' || code === 1 || code === true) return 'Có';
  if (code === '0' || code === 0 || code === false) return 'Không';
  // dot-1575: object/array/toàn khoảng trắng/Infinity trước đây thành
  // "Mã [object Object]"/"Mã    "/"Mã Infinity"; mã thật (chuỗi có nội
  // dung/số hữu hạn) giữ nguyên, còn lại -> '—'.
  if (typeof v === 'string' && v.trim() !== '') return `Mã ${v.trim()}`;
  if (typeof v === 'number' && Number.isFinite(v)) return `Mã ${v}`;
  return '—';
}
