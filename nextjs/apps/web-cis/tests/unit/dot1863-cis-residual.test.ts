import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { normalizeYplxCode } from '@/lib/drug-usage-dict';
import { displayText } from '@/lib/text-normalize';

/**
 * dot-1863 CIS residual (stacked dot-1855 611b7fd53): ô mã/tên cùng họ
 * normalizeYplxCode còn field()/cell() thô ở TreatmentInfoSearch và
 * PatientRecord360Search (tab Lượt khám E4 + tab Nội trú E5) — cùng dữ
 * liệu E4/E5 mà InpatientInfoSearch đã chuẩn hoá dot-1848/1855, nên
 * boolean/mảng sai kiểu từ JSON cast hiện 'Có'/'k, n' ở ô mã/tên.
 * Verify dot-1855 PASS tĩnh (không fix-forward bắt buộc), §5 liệt kê
 * residual cùng họ vòng kế gồm cả ô ngày csny/ghsj/birth/ryrq, bảng
 * y lệnh và DRG ở Patient360. Quyết phạm vi: chuẩn hoá mọi ô
 * mã/tên/ngày chuỗi-số ở Treatment + Patient360 (kể cả tiêu đề,
 * banner name/dept, bảng y lệnh) và ô ngày birth/ryrq bản gốc
 * InpatientInfoSearch cùng helper; chúng không phải field boolean
 * thật, ngày thật giữ nguyên chuỗi qua formatCellValue. Giữ
 * nguyên: nhãn sexLabel/zybzLabel/yzztLabel/adviceTime, toàn bộ
 * tab DRG kể cả scalar + zdList.join/messages (mảng thật, verify
 * §5: quyết riêng, không blanket). (dot-1874 sửa chữ comment này
 * theo verify dot-1863 §3/§5.3 — trước viết ngược DRG/banner so
 * với code/assert; assert không đổi.)
 * Cập nhật có chủ đích literal jzId khóa dot1392. Không revert nới
 * kiểu outpRegTotalFee dot-1795; không chạm sett-query/F-API-01/
 * KcApply/menu numeric parentId/Shell.
 */
const src = (rel: string) =>
  readFileSync(join(process.cwd(), 'src', rel), 'utf8');

// Ô mã/tên TreatmentInfoSearch sau fix (field/cell -> displayText).
const codeCell = (v: unknown) => displayText(normalizeYplxCode(v));
const oldCodeCell = (v: unknown) => displayText(v);

describe('dot-1863 ô mã/tên E4/E5 Treatment + Patient360 chuẩn hoá', () => {
  it('sai kiểu/thiếu: ô mới —, ô cũ Có/Không/k, n (discriminating)', () => {
    for (const bad of [true, false, ['k', 'n'], [5], {}, null, undefined, NaN, Infinity, '   ']) {
      expect(codeCell(bad), String(bad)).toBe('—');
      // Patient360: cell('') -> trim||null -> ô thiếu; helper trả ''.
      expect(normalizeYplxCode(bad), String(bad)).toBe('');
    }
    expect(oldCodeCell(true)).toBe('Có');
    expect(oldCodeCell(false)).toBe('Không');
    expect(oldCodeCell(['k', 'n'])).toBe('k, n');
    expect(oldCodeCell([5])).toBe('5');
  });

  it('giá trị thật giữ nguyên: mã 0 đầu/tên đệm/số hữu hạn', () => {
    for (const [v, cell] of [
      ['2410221410001', '2410221410001'],
      ['01000', '01000'],
      [' KS01 ', 'KS01'],
      ['A Binh', 'A Binh'],
      ['Nam', 'Nam'],
      [5, '5'],
      [0, '0'],
    ] as const) {
      expect(codeCell(v)).toBe(cell);
    }
  });

  it('source-lock TreatmentInfoSearch: mọi ô mã/tên + tiêu đề qua helper', () => {
    const treatment = src('components/TreatmentInfoSearch.tsx');
    expect(treatment).toContain(
      "import { normalizeYplxCode } from '@/lib/drug-usage-dict';",
    );
    for (const literal of [
      '{cell(normalizeYplxCode(row.xm))} — {cell(normalizeYplxCode(row.mzh))}',
      "{field('Số khám bệnh', normalizeYplxCode(row.mzh), 'treatment-search-mzh-value')}",
      "{field('Họ tên', normalizeYplxCode(row.xm))}",
      "{field('Giới tính', normalizeYplxCode(row.xb))}",
      "{field('Tuổi', normalizeYplxCode(row.nlshow))}",
      "{field('Số bệnh án', normalizeYplxCode(row.blh))}",
      "{field('Khoa khám', normalizeYplxCode(row.ghksmc))}",
      "{field('Mã khoa khám', normalizeYplxCode(row.jzks))}",
      "{field('Bác sĩ khám', normalizeYplxCode(row.jzysmc))}",
      "{field('Đối tượng chi trả', normalizeYplxCode(row.brxzmc))}",
      "{field('Chẩn đoán chính', normalizeYplxCode(row.zyzdmc))}",
      "{field('Chẩn đoán phụ', normalizeYplxCode(row.xyzdmc))}",
      "{field('Loại giấy tờ (mã)', normalizeYplxCode(row.zjlx))}",
      "{field('Mã lượt khám', normalizeYplxCode(row.jzId))}",
      "{field('Ngày sinh', normalizeYplxCode(row.csny))}",
      "{field('Ngày khám', normalizeYplxCode(row.ghsj))}",
    ]) {
      expect(treatment, literal).toContain(literal);
    }
    for (const raw of [
      'cell(row.xm)',
      'cell(row.mzh)',
      "field('Số khám bệnh', row.mzh",
      "field('Họ tên', row.xm)",
      "field('Mã lượt khám', row.jzId)",
    ]) {
      expect(treatment, raw).not.toContain(raw);
    }
  });

  it('source-lock Patient360: tab Lượt khám + Nội trú + banner qua helper, DRG/nhãn giữ', () => {
    const p360 = src('components/PatientRecord360Search.tsx');
    expect(p360).toContain(
      "import { normalizeYplxCode } from '@/lib/drug-usage-dict';",
    );
    for (const literal of [
      '{cell(normalizeYplxCode(row.xm))} — {cell(normalizeYplxCode(row.mzh))}',
      "{field('Số khám bệnh', normalizeYplxCode(row.mzh))}",
      "{field('Họ tên', normalizeYplxCode(row.xm))}",
      "{field('Giới tính', normalizeYplxCode(row.xb))}",
      "{field('Tuổi', normalizeYplxCode(row.nlshow))}",
      "{field('Số bệnh án', normalizeYplxCode(row.blh))}",
      "{field('Khoa khám', normalizeYplxCode(row.ghksmc))}",
      "{field('Bác sĩ khám', normalizeYplxCode(row.jzysmc))}",
      "{field('Đối tượng chi trả', normalizeYplxCode(row.brxzmc))}",
      "{field('Chẩn đoán chính', normalizeYplxCode(row.zyzdmc))}",
      "{field('Chẩn đoán phụ', normalizeYplxCode(row.xyzdmc))}",
      '{cell(normalizeYplxCode(inpatient.data.xm))} — {cell(normalizeYplxCode(inpatient.data.zyh))}',
      "{field('Số nhập viện', normalizeYplxCode(inpatient.data.zyh))}",
      "{field('Họ tên', normalizeYplxCode(inpatient.data.xm))}",
      "{field('Số bệnh án', normalizeYplxCode(inpatient.data.blh))}",
      "{field('Khoa (mã)', normalizeYplxCode(inpatient.data.DeptCode))}",
      "{field('Buồng (mã)', normalizeYplxCode(inpatient.data.WardCode))}",
      "{field('Giường (mã)', normalizeYplxCode(inpatient.data.BedCode))}",
      "{field('Đối tượng chi trả', normalizeYplxCode(inpatient.data.brxzmc))}",
      "{field('Chẩn đoán', normalizeYplxCode(inpatient.data.zdmc))}",
      "{field('Ngày sinh', normalizeYplxCode(row.csny))}",
      "{field('Ngày khám', normalizeYplxCode(row.ghsj))}",
      "{field('Ngày sinh', formatCellValue(normalizeYplxCode(inpatient.data.birth) || null, 'birth'))}",
      "{field('Ngày nhập viện', formatCellValue(normalizeYplxCode(inpatient.data.ryrq) || null, 'ryrq'))}",
      // Bảng y lệnh + DRG cùng họ (verify dot-1855 §5).
      '{cell(normalizeYplxCode(r.Yzmc))}',
      '{cell(normalizeYplxCode(r.YztagName))}',
      '{cell(normalizeYplxCode(r.Yzlb))}',
      '{cell(normalizeYplxCode(r.Yzjl))}',
      '{cell(normalizeYplxCode(r.Yfmc))}',
      '{cell(normalizeYplxCode(r.Yzpcmc))}',
      '{cell(normalizeYplxCode(r.Ysmc))}',
      // Tab DRG giữ nguyên vòng này (quyết riêng): scalar thô +
      // zdList.join/messages mảng thật.
      '{cell(drg.data.result.drg)}',
      "{field('Mã DRG', drg.data.result.drg)}",
      "{field('Chẩn đoán', drg.data.input.zdList.join(', '))}",
      // Banner chuẩn hoá tầng hiển thị + nhãn helper giữ nguyên.
      "{field('Giới tính', sexLabel(inpatient.data.sex))}",
      "{field('Trạng thái nội trú', zybzLabel(inpatient.data.zybz))}",
      '{cell(normalizeYplxCode(banner.name))}',
      "{field('Khoa', normalizeYplxCode(banner.dept))}",
    ]) {
      expect(p360, literal).toContain(literal);
    }
    for (const raw of [
      'cell(row.xm)',
      'cell(inpatient.data.xm)',
      "field('Số khám bệnh', row.mzh)",
      "field('Số nhập viện', inpatient.data.zyh)",
      "field('Khoa (mã)', inpatient.data.DeptCode)",
    ]) {
      expect(p360, raw).not.toContain(raw);
    }
    // Ô ngày bản gốc InpatientInfoSearch cùng chuẩn hoá (verify §5).
    const inpatient = src('components/InpatientInfoSearch.tsx');
    // dot-1987: birth chuẩn hoá ở foundRow trước khi hiện.
    expect(inpatient).toContain(
      'birth: normalizeYplxCode(foundRow.birth) || null',
    );
    expect(inpatient).toContain(
      "{field('Ngày sinh', formatCellValue(row.birth, 'birth'))}",
    );
    expect(inpatient).toContain(
      "{field('Ngày nhập viện', formatCellValue(normalizeYplxCode(row.ryrq) || null, 'ryrq'))}",
    );
    // Banner an toàn sẵn: firstNonBlank chỉ nhận chuỗi.
    expect(src('lib/patient-360.ts')).toContain(
      'const name = firstNonBlank(inpatient?.xm, treatment?.xm) || null;',
    );
  });

  it('nới kiểu outpRegTotalFee dot-1795 không bị revert', () => {
    const outpReg = src('lib/outp-reg.ts');
    expect(outpReg).toContain('ghf?: unknown;');
    expect(outpReg).toContain('zlf?: unknown;');
    expect(outpReg).toContain('ckf?: unknown;');
    expect(outpReg).toContain('gbf?: unknown;');
  });
});
