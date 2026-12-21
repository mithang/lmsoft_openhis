import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { formatMzzybz } from '@/lib/pds-api';

/** dot-2066 (verify61 residual): PharmacyDeptSearch hiển thị
 * object/mảng/bool/Infinity runtime + formatMzzybz guard. */
describe('dot-2066 PDS PharmacyDeptSearch display guard', () => {
  it('formatMzzybz: cờ thật giữ nhãn/cờ lạ nguyên văn, rác thành —', () => {
    expect(formatMzzybz('0')).toBe('Không phát thuốc');
    expect(formatMzzybz(1)).toBe('Thuốc ngoại trú');
    expect(formatMzzybz(' 2 ')).toBe('Thuốc nội trú');
    expect(formatMzzybz('3')).toBe('Dùng chung ngoại trú/nội trú');
    expect(formatMzzybz('9')).toBe('9');
    for (const v of [['1'], { flag: 1 }, true, false, Infinity, NaN, 'Infinity', null, undefined, ' ']) {
      expect(formatMzzybz(v)).toBe('—');
    }
  });

  it('component hiển thị qua finiteCellText/identityText, không render thô', () => {
    const src = readFileSync(join(process.cwd(), 'src/components/PharmacyDeptSearch.tsx'), 'utf8');
    for (const lit of [
      'finiteCellText(m.ypmc)',
      'finiteCellText(m.ypCode)',
      'identityText(m.ypgg)',
      'identityText(m.zxdw)',
      'finiteCellText(result.ypId)',
      'finiteCellText(result.drug.ypmc)',
      'finiteCellText(result.drug.ypCode)',
      'finiteCellText(result.total)',
      'finiteCellText(r.yfbmmc)',
      'finiteCellText(r.yfbmCode)',
      'finiteCellText(r.ksCode)',
      'const zt = identityText(r.zt)',
      'const note = identityText(n)',
      "identityText(json.error) || 'Không tải được danh mục thuốc'",
      "identityText(json.error) || 'Không tải được bộ phận nhà thuốc'",
      'parseMedicinePickRows(json.rows)',
      'parsePharmacyDeptResult(json)',
    ]) {
      expect(src).toContain(lit);
    }
    for (const stale of [
      '{m.ypmc}', '({m.ypCode})', '` · ${m.ypgg}`', '` · ${m.zxdw}`',
      '{result.ypId}', '{result.drug.ypmc}', '{result.total}',
      'r.yfbmmc ??', 'r.yfbmCode ??', 'r.ksCode ??', '`Trạng thái ${r.zt}`',
      'key={n}>{n}', 'json.error ??',
    ]) {
      expect(src).not.toContain(stale);
    }
  });
});
