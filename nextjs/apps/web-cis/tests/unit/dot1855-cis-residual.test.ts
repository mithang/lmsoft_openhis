import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { normalizeYplxCode } from '@/lib/drug-usage-dict';
import { displayText } from '@/lib/text-normalize';

/**
 * dot-1855 CIS residual (stacked dot-1848 5ffefc6e9): verify
 * dot-1848 CONDITIONAL PASS (tip 5ffefc6e9, merge-tree sạch tree
 * fbf69bbdd), fix-forward §5 — các ô mã/tên còn lại cùng
 * InpatientInfoSearch (zyh/xm/blh/DeptCode/WardCode/BedCode/brxzmc/
 * zdmc/Id, kể cả tiêu đề) vẫn field()/cell() thô nên boolean/mảng
 * sai kiểu hiện 'Có'/'k, n'. Quyết phạm vi: chuẩn hoá mọi ô mã/tên
 * chuỗi của hồ sơ nội trú cùng helper py/wb dot-1848 (không phải
 * field boolean thật), cập nhật có chủ đích khóa phạm vi hoãn
 * dot1848 + literal Id dot1392. Residual kèm: dòng hướng
 * dẫn trạng thái chưa tra cứu ở InpatientInfoSearch và
 * TreatmentInfoSearch đều thiếu chữ "Tra" — "rồi bấm cứu." — trong
 * khi nút submit của chính hai form là "Tra cứu" và cùng câu ở
 * PatientRecord360Search viết đúng "bấm Tra cứu". Nay hai dòng hướng
 * dẫn khớp nhãn nút. Không revert nới kiểu outpRegTotalFee dot-1795;
 * source-lock 1548/1597/1619/1631/1690 giữ nguyên văn.
 */
const src = (rel: string) =>
  readFileSync(join(process.cwd(), 'src', rel), 'utf8');

describe('dot-1855 dòng hướng dẫn khớp nhãn nút Tra cứu', () => {
  it('InpatientInfoSearch: hướng dẫn bấm Tra cứu, không còn bấm cứu', () => {
    const inpatient = src('components/InpatientInfoSearch.tsx');
    expect(inpatient).toContain(
      'Nhập số nhập viện và họ tên rồi bấm Tra cứu.',
    );
    expect(inpatient).not.toContain('rồi bấm cứu.');
    // Nhãn nút submit mà dòng hướng dẫn trỏ tới.
    expect(inpatient).toContain('Tra cứu\n        </AppButton>');
  });

  it('TreatmentInfoSearch: hướng dẫn bấm Tra cứu, không còn bấm cứu', () => {
    const treatment = src('components/TreatmentInfoSearch.tsx');
    expect(treatment).toContain('Nhập số khám bệnh rồi bấm Tra cứu.');
    expect(treatment).not.toContain('rồi bấm cứu.');
    expect(treatment).toContain('Tra cứu\n        </AppButton>');
  });

  it('cùng câu ở PatientRecord360Search vốn đúng giữ nguyên làm mốc', () => {
    const patient360 = src('components/PatientRecord360Search.tsx');
    expect(patient360).toContain('rồi bấm Tra cứu để xem');
    expect(patient360).not.toContain('rồi bấm cứu');
  });

  it('nới kiểu outpRegTotalFee dot-1795 không bị revert', () => {
    const outpReg = src('lib/outp-reg.ts');
    expect(outpReg).toContain('ghf?: unknown;');
    expect(outpReg).toContain('zlf?: unknown;');
    expect(outpReg).toContain('ckf?: unknown;');
    expect(outpReg).toContain('gbf?: unknown;');
  });
});

// Ô mã/tên đúng như InpatientInfoSearch sau fix (field/cell -> displayText).
const codeCell = (v: unknown) => displayText(normalizeYplxCode(v));
const oldCodeCell = (v: unknown) => displayText(v);

describe('dot-1855 fix-forward verify dot-1848 §5 ô mã/tên nội trú', () => {
  it('zyh/blh/DeptCode/WardCode/BedCode/Id/xm sai kiểu: ô mới —, ô cũ Có/k, n', () => {
    for (const bad of [true, false, ['k', 'n'], [5], {}, null, undefined, NaN, Infinity, '   ']) {
      expect(codeCell(bad), String(bad)).toBe('—');
    }
    expect(oldCodeCell(true)).toBe('Có');
    expect(oldCodeCell(false)).toBe('Không');
    expect(oldCodeCell(['k', 'n'])).toBe('k, n');
    expect(oldCodeCell([5])).toBe('5');
  });

  it('giá trị thật giữ nguyên: mã 0 đầu/tên đệm/số hữu hạn', () => {
    for (const [v, cell] of [
      ['01000', '01000'],
      ['0537', '0537'],
      [' KS01 ', 'KS01'],
      ['A Binh', 'A Binh'],
      [5, '5'],
      [0, '0'],
    ] as const) {
      expect(codeCell(v)).toBe(cell);
    }
  });

  it('source-lock: mọi ô mã/tên + tiêu đề qua helper, không còn dạng thô', () => {
    const inpatient = src('components/InpatientInfoSearch.tsx');
    for (const literal of [
      '{cell(normalizeYplxCode(row.xm))} — {cell(normalizeYplxCode(row.zyh))}',
      "{field('Số nhập viện', normalizeYplxCode(row.zyh), 'inpatient-search-zyh-value')}",
      "{field('Họ tên', normalizeYplxCode(row.xm))}",
      "{field('Số bệnh án', normalizeYplxCode(row.blh))}",
      "{field('Khoa (mã)', normalizeYplxCode(row.DeptCode))}",
      "{field('Buồng (mã)', normalizeYplxCode(row.WardCode))}",
      "{field('Giường (mã)', normalizeYplxCode(row.BedCode), 'inpatient-search-bed-value')}",
      "{field('Đối tượng chi trả', normalizeYplxCode(row.brxzmc))}",
      "{field('Chẩn đoán', normalizeYplxCode(row.zdmc))}",
      "{field('Mã bệnh nhân', normalizeYplxCode(row.Id))}",
      // py/wb dot-1848 giữ nguyên.
      "{field('Mã vần', normalizeYplxCode(row.py))}",
      "{field('Mã wubi', normalizeYplxCode(row.wb))}",
    ]) {
      expect(inpatient, literal).toContain(literal);
    }
    for (const raw of [
      'cell(row.xm)',
      'cell(row.zyh)',
      "field('Số nhập viện', row.zyh",
      "field('Họ tên', row.xm)",
      "field('Số bệnh án', row.blh)",
      "field('Khoa (mã)', row.DeptCode)",
      "field('Buồng (mã)', row.WardCode)",
      "field('Giường (mã)', row.BedCode",
      "field('Đối tượng chi trả', row.brxzmc)",
      "field('Chẩn đoán', row.zdmc)",
      "field('Mã bệnh nhân', row.Id)",
    ]) {
      expect(inpatient, raw).not.toContain(raw);
    }
  });
});
