import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { numberFieldErrorKind, numberFieldErrorMessage } from '@/lib/number-field';

/**
 * dot-2097 partial-fix52: form number OR chưa rà — OrParity chỉ chặn
 * Number() âm/không hữu hạn (hex/scientific/lẻ step 1/trần lọt);
 * oporder là string tối đa 2 ký tự backend (OpArrangementController
 * + ORRegistrationRepo Len 2) nhưng FE không chặn nên lỗi mờ sau
 * confirm. Nay guard phân loại int32/decimal (mẫu Sett dot-2096)
 * + maxLength cho oporder cả 2 form, payload giữ nguyên.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-2097 number-field + maxLength OR', () => {
  it('decimal: lẻ hợp lệ qua, âm/hex/scientific/trần chặn', () => {
    for (const ok of ['', '0', '0.5', '.5', '5.', '+3', '79228162514264337593543950335']) {
      expect(numberFieldErrorKind('any', ok)).toBeNull();
    }
    expect(numberFieldErrorKind('any', '-1')).toBe('nonnegative');
    expect(numberFieldErrorKind('any', '0x10')).toBe('format');
    expect(numberFieldErrorKind('any', '1e2')).toBe('format');
    expect(numberFieldErrorKind('any', '79228162514264337593543950335.1')).toBe('decimal-max');
  });

  it("step '1': int32 — chặn lẻ kể cả 5.0 và vượt trần", () => {
    for (const ok of ['', '0', '007', '2147483647']) {
      expect(numberFieldErrorKind('1', ok)).toBeNull();
    }
    expect(numberFieldErrorKind('1', '1.5')).toBe('integer');
    expect(numberFieldErrorKind('1', '5.0')).toBe('integer');
    expect(numberFieldErrorKind('1', '2147483648')).toBe('int32');
    expect(numberFieldErrorMessage('Thứ tự', 'int32')).toContain('vượt giới hạn số nguyên');
  });

  it('validateFields dùng guard + maxLength; oporder cả 2 form khai maxLength 2', () => {
    const parity = read('src/components/OrParity.tsx');
    expect(parity).toContain('numberFieldErrorKind(f.step');
    expect(parity).toContain('maxLength={f.maxLength}');
    expect(parity).not.toContain('Number.isFinite(Number(values[f.name]))');
    expect(read('src/app/sap-xep/Client.tsx')).toContain(
      "{name:'oporder',label:'Thứ tự mổ (tối đa 2 ký tự)',maxLength:2}",
    );
    expect(read('src/app/ca-mo/dang-ky-sau-mo/Client.tsx')).toContain(
      "{name:'oporder',label:'Thứ tự mổ',required:true,maxLength:2}",
    );
  });
});
