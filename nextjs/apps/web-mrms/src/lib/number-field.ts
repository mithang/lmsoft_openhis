/**
 * dot-2097 (partial-fix52): phân loại field number MRMS theo spec
 * backend — mẫu settNumberFieldErrorKind web-sett dot-2096.
 * Trước đây MrmsParity chỉ chặn Number() không hữu hạn/âm nên
 * "0x10"->16, "1e2"->100, step '1' gõ 1.5/2147483648, decimal
 * gõ 1e29 đều qua FE rồi payload chuỗi thô xuống bind int/decimal
 * gốc lỗi tràn mờ (hoặc tuổi âm NL lưu thẳng vì PatBasicCheck
 * không kiểm NL). Payload giữ chuỗi thô nên so trần bằng chuỗi
 * chính xác, không qua double: tiền/tuổi lẻ hợp lệ (.5/5./+3)
 * qua nguyên, hex/scientific chặn.
 * - step '1': int32 gốc — chặn lẻ (kể cả "5.0"), vượt 2147483647.
 * - step khác/'any': decimal gốc — chặn vượt decimal.MaxValue.
 */
export type NumberFieldErrorKind =
  | 'format'
  | 'nonnegative'
  | 'integer'
  | 'int32'
  | 'decimal-max';

const DECIMAL_MAX_TEXT = '79228162514264337593543950335';

export function numberFieldErrorKind(
  step: string | undefined,
  value: string,
): NumberFieldErrorKind | null {
  if (typeof value !== 'string') return 'format';
  const s = value.trim();
  if (s === '') return null;
  const m = /^([+-]?)(?:(\d+)(?:\.(\d*))?|\.(\d+))$/.exec(s);
  if (!m) return 'format';
  const intPart = (m[2] ?? '0').replace(/^0+/, '') || '0';
  const fracPart = m[3] ?? m[4] ?? '';
  const isZero = intPart === '0' && !/[1-9]/.test(fracPart);
  if (m[1] === '-' && !isZero) return 'nonnegative';
  if (step === '1') {
    if (m[3] !== undefined || m[4] !== undefined) return 'integer';
    if (intPart.length > 10 || (intPart.length === 10 && intPart > '2147483647')) {
      return 'int32';
    }
    return null;
  }
  if (
    intPart.length > DECIMAL_MAX_TEXT.length ||
    (intPart.length === DECIMAL_MAX_TEXT.length &&
      (intPart > DECIMAL_MAX_TEXT ||
        (intPart === DECIMAL_MAX_TEXT && /[1-9]/.test(fracPart))))
  ) {
    return 'decimal-max';
  }
  return null;
}

export function numberFieldErrorMessage(
  label: string,
  kind: NumberFieldErrorKind,
): string {
  switch (kind) {
    case 'integer':
      return `Trường ${label} phải là số nguyên`;
    case 'int32':
      return `Trường ${label} vượt giới hạn số nguyên (tối đa 2147483647)`;
    case 'decimal-max':
      return `Trường ${label} vượt giới hạn số thập phân (tối đa 79228162514264337593543950335)`;
    default:
      return `Trường ${label} phải là số không âm`;
  }
}
