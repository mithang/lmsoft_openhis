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
