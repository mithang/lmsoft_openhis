import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { normalizeYplxCode } from '@/lib/drug-usage-dict';
import { displayText } from '@/lib/text-normalize';

/**
 * dot-1874 CIS residual (stacked dot-1863 850f3b308): verify dot-1863
 * PASS tĩnh, không fix-forward bắt buộc; residual §5.2 — bảng y lệnh
 * GỐC DoctorAdviceSearch còn cell(r.*) thô cùng họ normalizeYplxCode
 * trong khi bản sao 360 đã chuẩn hoá dot-1863, nên boolean/mảng sai
 * kiểu từ JSON cast hiện 'Có'/'k, n' ở ô tên/liều/khoa (BFF
 * nullableStr che đường thật, đây là lớp phòng thủ nhất quán).
 * Chuẩn hoá Yzmc/YztagName (điều kiện + nội dung badge)/Yzlb/Yzjl/
 * Zycldw/Yfmc/Yzpcmc/Ysmc/Zxr/DeptName; không field nào boolean
 * thật, giá trị thật giữ nguyên. Giữ yzztLabel/adviceTime. Kèm sửa
 * chữ comment đầu test dot1863 viết ngược DRG/banner (verify §5.3,
 * assert không đổi). Tab DRG scalar vẫn quyết riêng, không tự đổi;
 * không revert nới kiểu outpRegTotalFee dot-1795; không chạm
 * sett-query/F-API-01/KcApply/menu numeric/Shell.
 */
const src = (rel: string) =>
  readFileSync(join(process.cwd(), 'src', rel), 'utf8');
const testSrc = (rel: string) =>
  readFileSync(join(process.cwd(), 'tests/unit', rel), 'utf8');

const codeCell = (v: unknown) => displayText(normalizeYplxCode(v));
const oldCodeCell = (v: unknown) => displayText(v);

describe('dot-1874 bảng y lệnh gốc DoctorAdviceSearch chuẩn hoá', () => {
  it('sai kiểu/thiếu: ô mới —, ô cũ Có/Không/k, n (discriminating)', () => {
    for (const bad of [true, false, ['k', 'n'], [5], {}, null, undefined, NaN, Infinity, '   ']) {
      expect(codeCell(bad), String(bad)).toBe('—');
      expect(normalizeYplxCode(bad), String(bad)).toBe('');
    }
    expect(oldCodeCell(true)).toBe('Có');
    expect(oldCodeCell(false)).toBe('Không');
    expect(oldCodeCell(['k', 'n'])).toBe('k, n');
    expect(oldCodeCell([5])).toBe('5');
  });

  it('giá trị thật giữ nguyên: tên/liều đệm, mã 0 đầu, số hữu hạn', () => {
    for (const [v, cell] of [
      ['Aspirin 100mg', 'Aspirin 100mg'],
      [' 0.5g ', '0.5g'],
      ['01000', '01000'],
      ['Dài hạn', 'Dài hạn'],
      [5, '5'],
      [0, '0'],
    ] as const) {
      expect(codeCell(v)).toBe(cell);
    }
  });

  it('source-lock: mọi ô bảng y lệnh gốc qua helper, không còn thô', () => {
    const s = src('components/DoctorAdviceSearch.tsx');
    expect(s).toContain("import { normalizeYplxCode } from '@/lib/drug-usage-dict';");
    for (const f of ['Yzmc', 'Yzlb', 'Yzjl', 'Zycldw', 'Yfmc', 'Yzpcmc', 'Ysmc', 'Zxr', 'DeptName']) {
      expect(s, f).toContain(`cell(normalizeYplxCode(r.${f}))`);
      expect(s, f).not.toContain(`cell(r.${f})`);
    }
    // Badge YztagName: cả điều kiện hiện lẫn nội dung.
    expect(s.split('displayText(normalizeYplxCode(r.YztagName))')).toHaveLength(3);
    expect(s).not.toContain('displayText(r.YztagName)');
    // Nhãn/giờ giữ nguyên.
    expect(s).toContain('yzztLabel(r.Yzzt, r)');
    expect(s).toContain('adviceTime(r.Kssj)');
  });

  it('comment dot1863 hết ngược DRG/banner; DRG vẫn giữ quyết riêng', () => {
    const t = testSrc('dot1863-cis-residual.test.ts');
    expect(t).toContain('banner name/dept, bảng y lệnh');
    expect(t).toContain('toàn bộ\n * tab DRG kể cả scalar');
    expect(t).not.toContain('lệnh, DRG)');
    const p360 = src('components/PatientRecord360Search.tsx');
    expect(p360).toContain('drg.data.input.zdList.join');
    expect(p360).not.toContain('normalizeYplxCode(drg.data');
  });

  it('outpRegTotalFee widen dot-1795 giữ nguyên', () => {
    const s = src('lib/outp-reg.ts');
    for (const f of ['ghf', 'zlf', 'ckf', 'gbf']) {
      expect(s, f).toContain(`${f}?: unknown`);
    }
  });
});
