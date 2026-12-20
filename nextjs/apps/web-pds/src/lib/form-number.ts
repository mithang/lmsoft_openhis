/**
 * dot-2095 (verify90, mẫu dot-2094/base-web dot-1886..1914):
 * ParityPanel trước đây chỉ finite>=0 rồi Number(v) gửi entity —
 * field int gốc (type/djlx/operationType int DTO PDS, px int?)
 * gõ 1.5/2147483648 qua thành bind lỗi/trunc mờ; field giá
 * decimal (pfj/lsj/ypfj/ylsj/jl) gõ 1e29 vượt decimal.MaxValue
 * hoặc nhiều chữ số mất chính xác double ghi sai lặng lẽ.
 * step '1' = int32, còn lại = decimal; rỗng = null (giữ đường
 * gửi null cũ); 1e2=100/5.0=5 ô type=number là giá trị thật.
 */
const DECIMAL_RE = /^([+-]?)(\d+(?:\.\d*)?|\.\d+)(?:[eE]([+-]?\d+))?$/;
const DECIMAL_MAX_NUMBER = Number('79228162514264337593543950335');

function normalizeDecimal(value: string): string | null {
  const m = DECIMAL_RE.exec(value.trim());
  if (!m) return null;
  const [, sign, mantissa, expPart] = m;
  const dot = mantissa.indexOf('.');
  const intPart = dot === -1 ? mantissa : mantissa.slice(0, dot);
  const fracPart = dot === -1 ? '' : mantissa.slice(dot + 1);
  let digits = (intPart + fracPart).replace(/^0+/, '');
  if (digits === '') return '0';
  let exp10 = (expPart ? Number(expPart) : 0) - fracPart.length;
  const trimmed = digits.replace(/0+$/, '');
  exp10 += digits.length - trimmed.length;
  digits = trimmed;
  return `${sign === '-' ? '-' : '+'}:${digits}:${exp10}`;
}

export type PdsNumberFieldErrorKind =
  | 'nonnegative' | 'integer' | 'int32' | 'decimal-max' | 'precision';

export function pdsNumberFieldErrorKind(
  step: string | undefined,
  value: string,
): PdsNumberFieldErrorKind | null {
  const v = value.trim();
  if (v === '') return null;
  // dot-2098: Number() trần nhận echo "0x10"->16/"0b101"->5 (prefill
  // chuỗi gốc/state sửa) thành mã/thứ tự giả; chỉ thập phân thuần
  // (kể cả 1e2=100/5.0=5 ô type=number là giá trị thật, giữ).
  if (!DECIMAL_RE.test(v)) return 'nonnegative';
  const n = Number(v);
  if (!Number.isFinite(n) || n < 0) return 'nonnegative';
  if (step === '1') {
    if (!Number.isInteger(n)) return 'integer';
    if (n > 2147483647) return 'int32';
    return null;
  }
  if (Math.abs(n) >= DECIMAL_MAX_NUMBER) return 'decimal-max';
  const typed = normalizeDecimal(v);
  const sent = normalizeDecimal(String(n));
  if (typed === null || sent === null || sent !== typed) return 'precision';
  return null;
}
