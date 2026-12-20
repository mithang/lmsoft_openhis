import { z } from 'zod';
import type { OperatorModel } from '@his-next/shared-types';

const looseStr = z.union([z.string(), z.number(), z.boolean()]).nullable().optional();
const optStr = z.string().nullable().optional();

/** 1 khoa/phòng — GetsysDepartList, 18 dòng zt=1 đã probe (KS04 Khoa Phu san…). */
export const DepartmentSchema = z
  .object({
    id: optStr,
    code: optStr,
    name: optStr,
    organizeId: optStr,
    topOrganizeId: optStr,
    parentId: optStr,
    py: optStr,
    zt: looseStr,
    // Mã BHYT, khoa thực hiện/điều trị, ngoại-nội trú, khoa cấp cứu (probe dot-118).
    ybksbm: optStr,
    zxks: looseStr,
    zlks: looseStr,
    mzzybz: looseStr,
    yjbz: looseStr,
  })
  .passthrough();
export type Department = z.infer<typeof DepartmentSchema>;

/**
 * Hàm thuần cho danh mục khoa MRMS — dot-118 #129, copy rút gọn mẫu
 * catalog dot-124 (web-base-hosp). CHỈ ĐỌC.
 *
 * GIỚI HẠN THẬT (probe dot-118 (kế thừa research-14 14e), 2026-12-14): BaseAPI
 * `GetsysDepartList` trả TOÀN BỘ khoa zt=1 mọi tổ chức (18 dòng = 17 org
 * demo + 1 org khác; service bỏ qua OrganizeId trong envelope) nên BFF
 * PHẢI tự lọc theo org của user bằng `filterByOrg`. Mọi dòng có chung
 * `topOrganizeId` nên lọc theo `organizeId` của user mới ra đúng 17 —
 * `resolveOrganizeId` ưu tiên `operator.organizeId` trước `topOrganizeId`.
 */

// dot-2067: org chỉ-khoảng-trắng/đệm/rác runtime từng chặn
// topOrganizeId thật qua `??` rồi lọc khoa theo org trắng (mất hết
// dòng có org) — lấy chuỗi không trống đầu tiên, trim đệm cột char.
const orgText = (v: unknown): string => (typeof v === 'string' ? v.trim() : '');

/** OrganizeId của user trong session (ưu tiên org trực tiếp, fallback top). */
export function resolveOrganizeId(operator: OperatorModel): string {
  return orgText(operator.organizeId) || orgText(operator.topOrganizeId);
}

type OrgRow = Record<string, unknown>;

/**
 * Lọc danh mục theo org của user: giữ dòng có `organizeId` hoặc
 * `topOrganizeId` trùng org user (không phân biệt hoa/thường).
 * Dòng không có cả hai cột thì giữ lại (không đủ thông tin để loại).
 * Org rỗng → trả nguyên danh sách (không lọc lén).
 */
export function filterByOrg<T extends OrgRow>(rows: T[], organizeId: string): T[] {
  // dot-2067: org đệm/trắng hai phía phải trim trước so khớp; dòng
  // org trắng = không có thông tin (giữ lại) thay vì bị loại oan.
  const want = orgText(organizeId).toLowerCase();
  if (!want) return rows;
  return rows.filter((r) => {
    const org = orgText(r['organizeId']).toLowerCase() || null;
    const top = orgText(r['topOrganizeId']).toLowerCase() || null;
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
  // dot-2067: String(code/name) biến mảng ['KS01'] thành khóa 'KS01'
  // giả, object thành '[object Object]', bool thành 'true' khi dữ
  // liệu runtime lệch schema — chỉ chuỗi thật (trim) mới là khóa,
  // mã 'Infinity'/'NaN' dạng chữ coi như thiếu mã.
  const codeKey = (v: unknown): string => {
    const s = orgText(v);
    return /^[+-]?(Infinity|NaN)$/.test(s) ? '' : s;
  };
  return [...rows].sort((a, b) => {
    const byCode = codeKey(a.code).localeCompare(codeKey(b.code), 'vi');
    if (byCode !== 0) return byCode;
    return orgText(a.name).localeCompare(orgText(b.name), 'vi');
  });
}

/** Nhãn cờ 0/1 vendor (zxks khoa thực hiện, zlks khoa điều trị...): khác → mã gốc. */
export function flagLabel(v: unknown): string {
  // dot-2056: mã đệm trim; mảng ['1']/object/Infinity/trắng trước đây
  // thành 'Mã 1'/'Mã [object Object]'/'Mã Infinity' — nay coi như thiếu.
  // dot-2067: 'Infinity'/'NaN' dạng chữ còn lọt thành 'Mã Infinity'.
  const raw = typeof v === 'string' ? v.trim() : typeof v === 'number' && Number.isFinite(v) ? String(v) : '';
  const code = /^[+-]?(Infinity|NaN)$/.test(raw) ? '' : raw;
  if (code === '1' || v === true) return 'Có';
  if (code === '0' || v === false) return 'Không';
  return code === '' ? '—' : `Mã ${code}`;
}
