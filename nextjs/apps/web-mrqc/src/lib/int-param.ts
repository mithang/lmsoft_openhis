import { z } from 'zod';

/**
 * dot-1676: param số nguyên trên query BFF trước đây qua Number()/
 * z.coerce.number() — ''/' ' thành 0, '0x10' thành 16, '1e2' thành
 * 100, '+1'/'1.0' thành 1, và id '9007199254740993' mất chính xác
 * thành ...992 (DELETE hang-muc xóa nhầm dòng kề). Client thật chỉ
 * gửi chuỗi thập phân chuẩn (String(id), offset=0&limit=100); nay
 * chỉ nhận ^\d+$ trong miền số nguyên an toàn, giá trị hợp lệ và
 * mặc định khi vắng param giữ nguyên.
 */
export function isCanonicalIntParam(v: string): boolean {
  return /^\d+$/.test(v) && Number.isSafeInteger(Number(v));
}

/** Id dương dạng thập phân chuẩn (hang-muc GET/DELETE ?id=). */
export function isCanonicalPositiveId(v: string): boolean {
  return isCanonicalIntParam(v) && Number(v) > 0;
}

/** Param phân trang thập phân chuẩn trong [min, max] (max tùy chọn). */
export function decimalIntParam(min: number, max?: number) {
  return z
    .string()
    .refine(isCanonicalIntParam)
    .transform(Number)
    .refine((n) => n >= min && (max === undefined || n <= max));
}
