import { z } from 'zod';
import type { SysItemDetail, SysItemGroup } from './catalog';
import { formatCellValue } from '@his-next/i18n';
import { intParamOf } from './int-param';

/**
 * Hàm thuần từ điển dùng chung Base HOSP — dot-127 (#140), copy mẫu PDS dot-121 (#133). Dùng chung BFF/client/test:
 * chuẩn hóa nhóm, đếm tổng thật, lọc keyword, validate query, phân trang.
 * Field khớp đúng probe-gate dot-127 (2026-12-14, 72 loại / 388 mục): group {type, items:[{name,code,zt}]},
 * 72 loại / 388 mục. `type` giữ NGUYÊN VĂN (kể cả trailing-space như
 * `YB_DLBM `) — đó là khóa hệ thống, không trim/dịch.
 */

export interface DictionaryGroup {
  type: string;
  items: SysItemDetail[];
}

export interface DictionaryGroupSummary {
  type: string;
  itemCount: number;
}

/** Chuẩn hóa: bỏ nhóm type rỗng/toàn khoảng trắng. items luôn là mảng (dot-2200: null/thiếu fail-closed ở schema, 0 mục = []). Giữ nguyên type còn lại. */
export function normalizeGroups(rows: SysItemGroup[]): DictionaryGroup[] {
  return rows
    .filter((r) => typeof r.type === 'string' && r.type.trim() !== '')
    .map((r) => ({ type: r.type, items: r.items }));
}

/** Tổng thật từ dữ liệu upstream (không hardcode 72/388 vào logic). */
export function summarizeGroups(groups: DictionaryGroup[]): { typeCount: number; itemCount: number } {
  return {
    typeCount: groups.length,
    itemCount: groups.reduce((sum, g) => sum + g.items.length, 0),
  };
}

function searchableText(value: unknown): string {
  // dot-2069: chỉ chuỗi thật/số hữu hạn mới tìm được — String(v) cũ
  // biến mảng ['abc']/bool/Infinity/object-toString thành khớp giả.
  if (typeof value === 'string') return value;
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return '';
}

function includesKeyword(value: unknown, keywordLower: string): boolean {
  return searchableText(value).toLowerCase().includes(keywordLower);
}

/**
 * Lọc nhóm theo keyword: khớp `type` hoặc name/code của bất kỳ mục nào
 * (substring, không phân biệt hoa/thường). Keyword rỗng → giữ nguyên.
 * Phân biệt probe: 'XT_YP_TSSX' → đúng 1 loại (5 mục); tên mục 'Gay me' →
 * loại XT_YP_TSSX.
 */
export function filterGroups(groups: DictionaryGroup[], keyword: string): DictionaryGroup[] {
  const kw = keyword.trim().toLowerCase();
  if (!kw) return groups;
  return groups.filter(
    (g) =>
      includesKeyword(g.type, kw) ||
      g.items.some((it) => includesKeyword(it.name, kw) || includesKeyword(it.code, kw)),
  );
}

/** Tìm 1 loại theo type khớp chính xác nguyên văn; undefined khi không có (không bịa). */
export function findGroup(groups: DictionaryGroup[], type: string): DictionaryGroup | undefined {
  return groups.find((g) => g.type === type);
}

export function groupSummaries(groups: DictionaryGroup[]): DictionaryGroupSummary[] {
  return groups.map((g) => ({ type: g.type, itemCount: g.items.length }));
}

export const DictionaryQuerySchema = z.object({
  keyword: z.string().max(100).default(''),
  type: z.string().max(100).default(''),
  page: z.coerce.number().int().min(1).max(100000).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(15),
});
export type DictionaryQuery = z.infer<typeof DictionaryQuerySchema>;

/** Validate query BFF; throw khi tham số sai (route map thành 400). */
export function parseDictionaryQuery(sp: URLSearchParams): DictionaryQuery {
  const parsed = DictionaryQuerySchema.safeParse({
    keyword: sp.get('keyword') ?? '',
    type: sp.get('type') ?? '',
    // dot-2089: hex/scientific/rỗng không qua z.coerce thành trang giả.
    page: sp.has('page') ? intParamOf(sp.get('page'), NaN) : undefined,
    pageSize: sp.has('pageSize') ? intParamOf(sp.get('pageSize'), NaN) : undefined,
  });
  if (!parsed.success) {
    throw new Error('Tham số không hợp lệ');
  }
  return parsed.data;
}

/** Phân trang server-side: browser nhận tối đa pageSize dòng. */
export function paginateRows<T>(
  rows: T[],
  page: number,
  pageSize: number,
): { data: T[]; total: number; count: number; totalPages: number } {
  const total = rows.length;
  const start = (page - 1) * pageSize;
  const data = rows.slice(start, start + pageSize);
  return { data, total, count: data.length, totalPages: Math.max(1, Math.ceil(total / pageSize)) };
}

/** Hiển thị ô bảng: null/rỗng → —, còn lại nguyên văn. */
export function cellText(v: unknown, key?: string): string {
  return formatCellValue(v, key);
}
