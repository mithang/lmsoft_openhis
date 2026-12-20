import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { settNumberFieldErrorKind } from '@/lib/money';

/**
 * dot-2096 (verify91, residual dot-2095): phân loại field number Sett
 * theo spec backend ParityService — int gốc (int.TryParse: jsnm/
 * expectedjsnm/patid/cxzyjfbbh/refundNum/zh/year/month; số lần
 * zcs/sycs, số hóa đơn qsfph/jsfph/dqfph) step '1' chặn lẻ/vượt
 * int32; decimal tiền/tỷ lệ (Dec/decimal.TryParse: zfje/price/bl/
 * bxbl/total_amount) step 'any' chặn hex/scientific/vượt
 * decimal.MaxValue, tiền lẻ hợp lệ giữ nguyên (payload chuỗi thô
 * nên không chặn precision như portal gửi Number(v)).
 */
const INT_FIELDS = new Set([
  'zcs', 'sycs', 'year', 'month', 'patid', 'qsfph', 'jsfph', 'dqfph',
  'jsnm', 'expectedjsnm', 'cxzyjfbbh', 'refundNum', 'zh',
]);
const DECIMAL_FIELDS = new Set(['bxbl', 'bl', 'zfje', 'price', 'total_amount']);

function pageSources(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = join(dir, e.name);
    if (e.isDirectory()) return pageSources(p);
    return e.name === 'page.tsx' ? [readFileSync(p, 'utf8')] : [];
  });
}

describe('dot-2096 settNumberFieldErrorKind', () => {
  it('int step 1: lẻ/5.0/vượt int32/hex/scientific/âm chặn, nguyên thật qua', () => {
    for (const v of ['0', '007', '+5', '2026', '2147483647', '']) {
      expect(settNumberFieldErrorKind('1', v), v).toBeNull();
    }
    expect(settNumberFieldErrorKind('1', '1.5')).toBe('integer');
    // Payload chuỗi thô: int.TryParse backend không nhận '5.0'.
    expect(settNumberFieldErrorKind('1', '5.0')).toBe('integer');
    expect(settNumberFieldErrorKind('1', '.5')).toBe('integer');
    expect(settNumberFieldErrorKind('1', '2147483648')).toBe('int32');
    expect(settNumberFieldErrorKind('1', '99999999999999999999')).toBe('int32');
    expect(settNumberFieldErrorKind('1', '0x10')).toBe('format');
    expect(settNumberFieldErrorKind('1', '1e3')).toBe('format');
    expect(settNumberFieldErrorKind('1', '-1')).toBe('nonnegative');
  });

  it('decimal step any: tiền lẻ qua, hex/scientific/vượt trần decimal chặn', () => {
    for (const v of ['0', '100.5', '.5', '5.', '+3', '123456789.123456789',
      '79228162514264337593543950335', '']) {
      expect(settNumberFieldErrorKind('any', v), v).toBeNull();
    }
    expect(settNumberFieldErrorKind('any', '0x10')).toBe('format');
    expect(settNumberFieldErrorKind('any', '1e3')).toBe('format');
    expect(settNumberFieldErrorKind('any', '-0.5')).toBe('nonnegative');
    expect(settNumberFieldErrorKind('any', '79228162514264337593543950336'))
      .toBe('decimal-max');
    expect(settNumberFieldErrorKind('any', '79228162514264337593543950335.1'))
      .toBe('decimal-max');
    expect(settNumberFieldErrorKind('any', '100000000000000000000000000000'))
      .toBe('decimal-max');
    // Không khai step mặc định decimal như panel (f.step ?? 'any').
    expect(settNumberFieldErrorKind(undefined, '1.5')).toBeNull();
  });

  it('mọi field number Sett khai step đúng phân loại int/decimal', () => {
    const fields: [string, string | undefined][] = [];
    for (const src of pageSources(join(process.cwd(), 'src/app'))) {
      for (const m of src.matchAll(
        /\{\s*name:\s*'([^']+)'[^}]*?type:\s*'number'([^}]*)\}/g,
      )) {
        fields.push([m[1] as string, /step:\s*'([^']+)'/.exec(m[2] as string)?.[1]]);
      }
    }
    expect(fields.length).toBe(41);
    for (const [name, step] of fields) {
      if (INT_FIELDS.has(name)) expect(step, name).toBe('1');
      else if (DECIMAL_FIELDS.has(name)) expect(step, name).toBe('any');
      else throw new Error(`field number chưa phân loại: ${name}`);
    }
    // Tiền zfje cả nạp/rút/thu đều decimal, không lẫn int.
    expect(fields.filter(([n]) => n === 'zfje')).toHaveLength(4);
  });

  it('panel dùng guard + thông báo theo loại, trước confirm', () => {
    const s = readFileSync(
      join(process.cwd(), 'src/components/SettParityPanel.tsx'), 'utf8');
    expect(s).toContain('settNumberFieldErrorKind(f.step, values[f.name]');
    expect(s).toContain('phải là số nguyên');
    expect(s).toContain('vượt quá giới hạn số nguyên');
    expect(s).toContain('vượt quá giới hạn số thập phân');
    expect(s).toContain('phải là số không âm');
    expect(s.indexOf('settNumberFieldErrorKind(f.step'))
      .toBeLessThan(s.indexOf('window.confirm'));
  });
});
