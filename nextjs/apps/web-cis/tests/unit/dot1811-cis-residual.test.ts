import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { foundFlagConsistent } from '@/lib/text-normalize';

/**
 * dot-1811 CIS residual (stacked dot-1806 d98978323): cờ `found`
 * của BFF tra cứu qua JSON cast không được bảo đảm boolean.
 * InpatientInfoSearch chỉ kiểm found === false/=== true từng nhánh
 * (dot-1662) nên found:'false'/1/thiếu hẳn kèm data object vẫn hiện
 * hồ sơ như tìm thấy, found:'true' thiếu data lại báo không tìm
 * thấy thay vì sai shape; TreatmentInfoSearch bỏ qua found hoàn
 * toàn nên found:false kèm dòng vẫn hiện bệnh nhân. Contract cả 2
 * route luôn found:true+data / found:false+data rỗng|null — cờ phải
 * boolean thật và khớp dữ liệu, fail-closed như guard ok dot-1792.
 * Source-lock dot-1548/1597/1619/1631/1690 giữ nguyên văn.
 */
const src = (rel: string) =>
  readFileSync(join(process.cwd(), 'src', rel), 'utf8');

describe('dot-1811 found phải boolean thật và khớp data', () => {
  it('foundFlagConsistent: chỉ true+có data / false+không data mới qua', () => {
    expect(foundFlagConsistent(true, true)).toBe(true);
    expect(foundFlagConsistent(false, false)).toBe(true);
    expect(foundFlagConsistent(true, false)).toBe(false);
    expect(foundFlagConsistent(false, true)).toBe(false);
  });

  it('found sai kiểu/thiếu hẳn không qua dù data khớp hướng', () => {
    for (const bad of ['false', 'true', 1, 0, undefined, null, {}, []]) {
      expect(foundFlagConsistent(bad, true)).toBe(false);
      expect(foundFlagConsistent(bad, false)).toBe(false);
    }
  });

  it('cả 2 component tra cứu dùng helper, không còn nhánh === lẻ/bỏ qua', () => {
    const inpatient = src('components/InpatientInfoSearch.tsx');
    expect(inpatient).toContain(
      '!foundFlagConsistent(json.found, json.data != null)',
    );
    expect(inpatient).not.toContain('json.found === false');
    expect(inpatient).not.toContain('json.found === true');
    const treatment = src('components/TreatmentInfoSearch.tsx');
    // dot-2199: found/dòng object/total/count nay do
    // treatmentInfoPageState fail-closed (found khớp data, dòng
    // object thật — data [null] + found:true là sai shape, không
    // phải tìm thấy; hết objectRows lọc lặng).
    expect(treatment).toContain('treatmentInfoPageState<TreatmentRow>(json)');
    expect(treatment).not.toContain('objectRows<');
    expect(treatment).toContain('setRows(page.data)');
  });
});
