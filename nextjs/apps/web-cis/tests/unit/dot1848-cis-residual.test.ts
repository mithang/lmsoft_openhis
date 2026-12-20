import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { normalizeYplxCode } from '@/lib/drug-usage-dict';
import { displayText } from '@/lib/text-normalize';

/**
 * dot-1848 CIS residual (stacked dot-1841 e9f481c01): fix-forward
 * bắt buộc mục 5 verify dot-1841 (CONDITIONAL PASS, merge-tree sạch
 * tree d1737cbb4) — InpatientInfoSearch field('Mã mã vần', row.py) /
 * field('Mã wubi', row.wb) đi qua cell() = displayText thô; BFF
 * publicInpatientBaseInfo chỉ strip sfzh/cardno, không chuẩn hoá
 * kiểu nên py/wb boolean/mảng sai kiểu từ JSON cast hiện 'Có'/'k, n'
 * ở ô mã. Nay chuẩn hoá cùng helper cột Mã vần dot-1841
 * (normalizeYplxCode: chỉ chuỗi/số hữu hạn mới là mã), nhãn trùng
 * chữ 'Mã' sửa thành 'Mã vần'. Mã thật giữ nguyên; không revert nới
 * kiểu outpRegTotalFee dot-1795; source-lock 1548/1597/1619/1631/1690
 * giữ nguyên văn. Các ô mã khác cùng field() (zyh/blh/DeptCode/
 * WardCode/BedCode/Id) hoãn theo verify §5 — cần quyết phạm vi
 * riêng, không blanket vì displayText boolean->Có/Không là chủ đích
 * cho field boolean thật.
 */
const src = (rel: string) =>
  readFileSync(join(process.cwd(), 'src', rel), 'utf8');

// Ô mã đúng như InpatientInfoSearch sau fix (field -> cell -> displayText).
const codeCell = (v: unknown) => displayText(normalizeYplxCode(v));
// Ô mã cũ trước fix, để chứng minh ca discriminating.
const oldCodeCell = (v: unknown) => displayText(v);

describe('dot-1848 ô Mã vần/Mã wubi chỉ đọc py/wb đã chuẩn hoá', () => {
  it('py/wb sai kiểu: ô mới —, ô cũ hiện thô Có/k, n', () => {
    for (const bad of [true, false, ['k', 'n'], [5], {}, null, undefined, NaN, Infinity, '   ']) {
      expect(codeCell(bad), String(bad)).toBe('—');
      expect(normalizeYplxCode(bad)).toBe('');
    }
    // Ca discriminating: boolean/mảng từng trông như mã thật.
    expect(oldCodeCell(true)).toBe('Có');
    expect(oldCodeCell(false)).toBe('Không');
    expect(oldCodeCell(['k', 'n'])).toBe('k, n');
    expect(oldCodeCell([5])).toBe('5');
    expect(codeCell(true)).not.toBe(oldCodeCell(true));
    expect(codeCell(['k', 'n'])).not.toBe(oldCodeCell(['k', 'n']));
  });

  it('py/wb thật giữ nguyên: chuỗi đệm/số hữu hạn/mã số 0 đầu', () => {
    for (const [v, cell] of [
      ['kn', 'kn'],
      [' kn ', 'kn'],
      ['008', '008'],
      [5, '5'],
      [0, '0'],
    ] as const) {
      expect(codeCell(v)).toBe(cell);
    }
    expect(codeCell('kn')).toBe(oldCodeCell('kn'));
  });

  it('source-lock: py/wb qua helper, nhãn Mã vần, ô mã khác giữ nguyên phạm vi', () => {
    const inpatient = src('components/InpatientInfoSearch.tsx');
    expect(inpatient).toContain("{field('Mã vần', normalizeYplxCode(row.py))}");
    expect(inpatient).toContain("{field('Mã wubi', normalizeYplxCode(row.wb))}");
    expect(inpatient).not.toContain("field('Mã mã vần', row.py)");
    expect(inpatient).not.toContain("field('Mã wubi', row.wb)");
    expect(inpatient).toContain("import { normalizeYplxCode } from '@/lib/drug-usage-dict';");
    // Phạm vi hoãn verify §5: các ô mã khác cùng field() chưa đổi
    // trong dot này; dot-1855 (fix-forward verify dot-1848 §5) đã
    // quyết phạm vi và chuẩn hoá chúng — khóa dưới cập nhật có chủ
    // đích theo dot-1855, py/wb dot-1848 giữ nguyên.
    expect(inpatient).toContain("{field('Số nhập viện', normalizeYplxCode(row.zyh), 'inpatient-search-zyh-value')}");
    expect(inpatient).toContain("{field('Số bệnh án', normalizeYplxCode(row.blh))}");
    expect(inpatient).toContain("{field('Khoa (mã)', normalizeYplxCode(row.DeptCode))}");
    expect(inpatient).toContain("{field('Buồng (mã)', normalizeYplxCode(row.WardCode))}");
    expect(inpatient).toContain("{field('Giường (mã)', normalizeYplxCode(row.BedCode), 'inpatient-search-bed-value')}");
    expect(inpatient).toContain("{field('Mã bệnh nhân', normalizeYplxCode(row.Id))}");
  });
});
