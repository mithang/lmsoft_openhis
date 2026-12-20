import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { sexLabel, zybzLabel } from '@/components/InpatientInfoSearch';
import { identityText } from '@/lib/text-normalize';
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

// dot-2064 (verify60, residual verify59): LisPacsBrowser rowKey +
// InpatientInfoSearch code còn String(...) — mã mảng/object/bool/
// Infinity thành khóa/mã giả, chuỗi 'Infinity'/'NaN' hiện như mã lạ.
describe('dot-2064 CIS identityText LisPacs/Inpatient', () => {
  it('identityText chỉ chuỗi trim/số hữu hạn, rác -> rỗng', () => {
    expect(identityText(' KS01 ')).toBe('KS01');
    expect(identityText(7)).toBe('7');
    expect(identityText(0)).toBe('0');
    for (const v of [['KS01'], {}, true, false, Infinity, NaN, 'Infinity', '-NaN', '  ', null, undefined]) {
      expect(identityText(v)).toBe('');
    }
  });
  it('sex/zybz: Infinity/NaN dạng chữ -> —, mã thật giữ nguyên', () => {
    expect(sexLabel('Infinity')).toBe('—');
    expect(sexLabel('NaN')).toBe('—');
    expect(sexLabel(['1'] as never)).toBe('—');
    expect(sexLabel('01')).toBe('Nam');
    expect(sexLabel(2)).toBe('Nữ');
    expect(sexLabel('9')).toBe('Không rõ');
    expect(zybzLabel('Infinity')).toBe('—');
    expect(zybzLabel(['3'] as never)).toBe('—');
    expect(zybzLabel(true as never)).toBe('—');
    expect(zybzLabel('03')).toBe('Đã xuất viện (mã 3)');
    expect(zybzLabel(' 1 ')).toBe('Đang nằm (mã 1)');
  });
  it('LisPacsBrowser rowKey qua identityText, hết String(r.', () => {
    const src = read('src/components/LisPacsBrowser.tsx');
    expect(src).toContain('identityText(r.KSDM)');
    expect(src).toContain('identityText(r.code)');
    expect(src).not.toContain('String(r.');
    expect(read('src/components/InpatientInfoSearch.tsx')).not.toContain('String(v ??');
  });
});
