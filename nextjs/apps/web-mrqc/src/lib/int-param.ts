import { z } from 'zod';

/**
 * dot-1676: param số nguyên trên query BFF trước đây qua Number()/
 * z.coerce.number() — ''/' ' thành 0, '0x10' thành 16, '1e2' thành
 * 100, '+1'/'1.0' thành 1, và id '9007199254740993' mất chính xác
 * thành ...992 (DELETE hang-muc xóa nhầm dòng kề). Client thật chỉ
 * gửi chuỗi thập phân chuẩn (String(id), offset=0&limit=100); nay
 * chỉ nhận ^\d+$ trong miền số nguyên an toàn, giá trị hợp lệ và
 * mặc định khi vắng param giữ nguyên.
 *
 * dot-1804: miền an toàn JS (tới 9007199254740991) vẫn rộng hơn
 * kiểu int/int? gốc .NET mà các param này đổ vào — offset của
 * OLPagination<T> (Lib.Base Pagination.cs: `public int offset`),
 * page của GetBlApplyListRequest (`int? page`), Id của
 * QcItemIdRequest (`int Id`, hang-muc GET/DELETE). Giá trị
 * 2147483648..9007199254740991 qua BFF rồi tràn binding int ở gốc
 * thành lỗi upstream 502 khó hiểu, thay vì 400 tham số không hợp
 * lệ như mọi giá trị sai dạng khác. Nay id dương và param phân
 * trang không khai max đều trần INT32_MAX (limit/rows đã khai trần
 * nhỏ hơn 100/200 nên không đổi); client thật offset/page/id theo
 * dữ liệu thật không bao giờ gần trần, giá trị hợp lệ giữ nguyên.
 */
export const INT32_MAX = 2147483647;

export function isCanonicalIntParam(v: string): boolean {
  return /^\d+$/.test(v) && Number.isSafeInteger(Number(v));
}

/** Id dương dạng thập phân chuẩn trong miền int gốc (hang-muc GET/DELETE ?id=). */
export function isCanonicalPositiveId(v: string): boolean {
  return isCanonicalIntParam(v) && Number(v) > 0 && Number(v) <= INT32_MAX;
}

/**
 * Param phân trang thập phân chuẩn trong [min, max]; không khai max
 * thì trần INT32_MAX của kiểu int gốc (dot-1804: offset/page).
 */
export function decimalIntParam(min: number, max: number = INT32_MAX) {
  return z
    .string()
    .refine(isCanonicalIntParam)
    .transform(Number)
    .refine((n) => n >= min && n <= max);
}

/**
 * dot-1817: offset/limit nguoi-dung từng trường đã trần int gốc
 * (dot-1804) nhưng tổ hợp vẫn sai im lặng ở gốc: GetSysUserPage
 * (BaseAPI) không skip đúng offset mà đổi sang số trang
 * PageIndexOffset(offset, limit) = offset/limit + 1 (int, chia
 * nguyên) rồi ToPageList(page, limit) — offset=15&limit=20 trả
 * trang đầu (skip 0), offset=101&limit=100 skip 100, đều như đã
 * phân trang đúng vị trí người gọi chọn; riêng offset=2147483647
 * &limit=1 làm (offset/limit)+1 tràn int thành số trang âm.
 * Client thật luôn gửi offset=(page-1)*pageSize (UsersClient)
 * hoặc offset=0&limit=100 nên offset là bội của limit và số trang
 * không gần trần. Nay chỉ nhận tổ hợp gốc biểu diễn đúng được:
 * offset chia hết cho limit và số trang offset/limit+1 còn trong
 * miền int. Nhánh lọc departmentCode không qua helper này vì BFF
 * tự slice exact theo offset (lib/users) nên giữ mọi offset.
 */
export function isAlignedPageOffset(offset: number, limit: number): boolean {
  return offset % limit === 0 && offset / limit < INT32_MAX;
}

/**
 * dot-2087 (partial-fix42): mẫu intParamOf web-sett dot-1675 / áp
 * 8 portal dot-2086, nay cho web-mrqc — hai chỗ còn sót (trang chủ
 * ?page=, /api/drug-usage ?page=&rows=) qua Number() + guard
 * finite/floor của dot-1629: guard đó chặn lẻ/Infinity nhưng
 * '0x10'->16, '1e2'->100, '+2'->2 vẫn qua thành trang/kích thước
 * giả. Khác decimalIntParam ở trên (sai dạng -> 400 cho BFF QC),
 * hai chỗ này từ trước kẹp biên + fallback thay vì lỗi, nên giữ
 * đúng ngữ nghĩa đó: chỉ nguyên thập phân thuần (kể cả 0/âm/007/
 * đệm trắng) mới qua để caller tự clamp như cũ; còn lại về
 * fallback, chuỗi quá safe-integer cũng về fallback.
 */
export function intParamOf(raw: string | null | undefined, fallback: number): number {
  if (typeof raw !== 'string') return fallback;
  const s = raw.trim();
  if (!/^-?\d+$/.test(s)) return fallback;
  const n = Number(s);
  return Number.isSafeInteger(n) ? n : fallback;
}

/** Như intParamOf nhưng không hợp lệ -> undefined (tham số lọc tùy chọn). */
export function optionalIntParamOf(raw: string | null | undefined): number | undefined {
  const n = intParamOf(raw, NaN);
  return Number.isNaN(n) ? undefined : n;
}
