import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { numberFieldErrorKind, numberFieldErrorMessage } from '@/lib/number-field';

/**
 * dot-2097 partial-fix52: form number MRMS chưa rà — NL decimal gốc
 * (BasyVO.NL) trước là ô text, MrmsParity chỉ chặn Number() âm/
 * không hữu hạn nên tuổi âm/hex/scientific/trần decimal lọt xuống
 * bind. Nay NL type number step any + guard phân loại int32/decimal
 * (mẫu Sett dot-2096), payload chuỗi thô giữ nguyên.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-2097 number-field MRMS', () => {
  it('decimal (NL): lẻ hợp lệ qua, âm/hex/scientific/trần chặn', () => {
    for (const ok of ['', '0', '30', '0.5', '.5', '5.', '+3', '007', '79228162514264337593543950335']) {
      expect(numberFieldErrorKind('any', ok)).toBeNull();
    }
    expect(numberFieldErrorKind('any', '-1')).toBe('nonnegative');
    expect(numberFieldErrorKind('any', '0x10')).toBe('format');
    expect(numberFieldErrorKind('any', '1e2')).toBe('format');
    expect(numberFieldErrorKind('any', 'abc')).toBe('format');
    expect(numberFieldErrorKind('any', '79228162514264337593543950335.1')).toBe('decimal-max');
    expect(numberFieldErrorKind('any', '79228162514264337593543950336')).toBe('decimal-max');
    expect(numberFieldErrorKind(undefined, '1e29')).toBe('format');
  });

  it("step '1': int32 — chặn lẻ kể cả 5.0 và vượt trần", () => {
    for (const ok of ['', '0', '007', '+5', '2147483647']) {
      expect(numberFieldErrorKind('1', ok)).toBeNull();
    }
    expect(numberFieldErrorKind('1', '1.5')).toBe('integer');
    expect(numberFieldErrorKind('1', '5.0')).toBe('integer');
    expect(numberFieldErrorKind('1', '2147483648')).toBe('int32');
    expect(numberFieldErrorKind('1', '-2')).toBe('nonnegative');
  });

  it('thông báo theo loại, câu cũ giữ cho format/âm', () => {
    expect(numberFieldErrorMessage('Tuổi', 'format')).toBe('Trường Tuổi phải là số không âm');
    expect(numberFieldErrorMessage('Tuổi', 'decimal-max')).toContain('vượt giới hạn số thập phân');
    expect(numberFieldErrorMessage('Số lần', 'integer')).toBe('Trường Số lần phải là số nguyên');
  });

  it('NL khai type number step any; ZYCS string gốc giữ text; guard gắn cả filter + write', () => {
    const page = read('src/app/trang-dau-benh-an/chinh-sua/page.tsx');
    expect(page).toContain("{name:'NL',label:'Tuổi',type:'number',step:'any',required:true}");
    expect(page).toContain("{name:'ZYCS',label:'Số lần nội trú',required:true}");
    const parity = read('src/components/MrmsParity.tsx');
    expect(parity.match(/numberFieldErrorKind\(f\.step/g)).toHaveLength(2);
    expect(parity).not.toContain('Number.isFinite(Number(values[f.name]))');
  });
});
