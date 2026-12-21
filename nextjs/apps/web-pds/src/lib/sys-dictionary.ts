import { z } from 'zod';
import { intParamOf } from './int-param';
import type { SysItemDetail, SysItemGroup } from './catalog';
import { formatCellValue } from '@his-next/i18n';

/**
 * Hàm thuần từ điển dùng chung PDS — dot-121 (#133). Dùng chung BFF/client/test:
 * chuẩn hóa nhóm, đếm tổng thật, lọc keyword, validate query, phân trang.
 * Field khớp đúng probe-gate dot-121: group {type, items:[{name,code,zt}]},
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

/** Chuẩn hóa: bỏ nhóm type rỗng/toàn khoảng trắng. Giữ nguyên type còn lại (items luôn mảng từ dot-2291, ?? [] chỉ phòng thủ). */
export function normalizeGroups(rows: SysItemGroup[]): DictionaryGroup[] {
  return rows
    .filter((r) => typeof r.type === 'string' && r.type.trim() !== '')
    .map((r) => ({ type: r.type, items: r.items ?? [] }));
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

// dot-2088: z.coerce.number nhan hex/exponent/rong (0x10->16, 1e2->100, ''->0)
// thanh phan trang gia (mau sett dot-1683/cis dot-1756) — chi nguyen thap
// phan thuan qua intParamOf, dang hong -> NaN -> 400 nhu gia tri am/0 cu.
export const DictionaryQuerySchema = z.object({
  keyword: z.string().max(100).default(''),
  type: z.string().max(100).default(''),
  page: z.union([z.string(), z.number()]).transform((v) => (typeof v === 'number' ? v : intParamOf(v, NaN))).pipe(z.number().int().min(1).max(100000)).default(1),
  pageSize: z.union([z.string(), z.number()]).transform((v) => (typeof v === 'number' ? v : intParamOf(v, NaN))).pipe(z.number().int().min(1).max(100)).default(15),
});
export type DictionaryQuery = z.infer<typeof DictionaryQuerySchema>;

/** Validate query BFF; throw khi tham số sai (route map thành 400). */
export function parseDictionaryQuery(sp: URLSearchParams): DictionaryQuery {
  const parsed = DictionaryQuerySchema.safeParse({
    keyword: sp.get('keyword') ?? '',
    type: sp.get('type') ?? '',
    page: sp.get('page') ?? undefined,
    pageSize: sp.get('pageSize') ?? undefined,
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
