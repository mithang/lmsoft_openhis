import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { drugUsageCode, normalizeYplxCode } from '@/lib/drug-usage-dict';
import { displayText } from '@/lib/text-normalize';

/**
 * dot-1841 CIS residual (stacked dot-1834 138893451): dot-1834 đã
 * chuẩn hoá cột mã yfCode/jxCode nhưng cột "Mã vần" (py) trong cùng
 * bảng DrugUsageDictionary và trang chủ vẫn `displayText(r.py)` thô —
 * py boolean/mảng sai kiểu từ JSON cast hiện 'Có'/'1, 2' ở cột mã.
 * Nay đọc `displayText(drugUsageCode(r.py))` / normalizeYplxCode
 * (cùng thân helper). py thật giữ nguyên. Đây là fix-forward bắt
 * buộc mục 6 verify dot-1834 (CONDITIONAL PASS, tip 138893451);
 * không revert nới kiểu
 * outpRegTotalFee dot-1795; source-lock 1548/1597/1619/1631/1690
 * giữ nguyên văn.
 */
const src = (rel: string) =>
  readFileSync(join(process.cwd(), 'src', rel), 'utf8');

// Ô Mã vần đúng như DrugUsageDictionary/page sau fix.
const pyCell = (py: unknown) => displayText(drugUsageCode(py));
// Ô Mã vần cũ trước fix, để chứng minh ca discriminating.
const oldPyCell = (py: unknown) => displayText(py);

describe('dot-1841 cột Mã vần chỉ đọc py đã chuẩn hoá', () => {
  it('py sai kiểu: ô mới —, ô cũ hiện thô Có/1, 2', () => {
    for (const bad of [true, false, ['k', 'n'], [5], {}, null, undefined, NaN, Infinity, '   ']) {
      expect(pyCell(bad), String(bad)).toBe('—');
      expect(drugUsageCode(bad)).toBe('');
    }
    // Ca discriminating: boolean/mảng từng trông như mã vần thật.
    expect(oldPyCell(true)).toBe('Có');
    expect(oldPyCell(false)).toBe('Không');
    expect(oldPyCell(['k', 'n'])).toBe('k, n');
    expect(oldPyCell([5])).toBe('5');
    expect(pyCell(true)).not.toBe(oldPyCell(true));
    expect(pyCell(['k', 'n'])).not.toBe(oldPyCell(['k', 'n']));
  });

  it('py thật giữ nguyên: chuỗi đệm/số hữu hạn', () => {
    for (const [py, cell] of [
      ['kn', 'kn'],
      [' kn ', 'kn'],
      [5, '5'],
      [0, '0'],
    ] as const) {
      expect(pyCell(py)).toBe(cell);
      // normalizeYplxCode (page.tsx) cùng một chuẩn hoá.
      expect(displayText(normalizeYplxCode(py))).toBe(cell);
    }
    expect(pyCell('kn')).toBe(oldPyCell('kn'));
  });

  it('source-lock: không còn displayText(r.py) thô, cột mã dot-1834 giữ nguyên', () => {
    const dict = src('components/DrugUsageDictionary.tsx');
    expect(dict).toContain(
      "{ key: 'py', header: 'Mã vần', render: (r) => displayText(drugUsageCode(r.py)) }",
    );
    expect(dict).not.toContain('displayText(r.py)');
    // Cột mã/nút Chép mã dot-1830/1834 không bị revert.
    expect(dict).toContain(
      '<span data-testid="drug-usage-row">{displayText(drugUsageCode(r.yfCode))}</span>',
    );
    expect(dict).toContain('`Chép mã ${displayText(code)}`');
    const page = src('app/page.tsx');
    expect(page).toContain(
      "{ key: 'py', header: 'Mã vần', render: (r) => displayText(normalizeYplxCode(r.py)) }",
    );
    expect(page).not.toContain('displayText(r.py)');
    expect(page).toContain(
      "{ key: 'yfCode', header: 'Mã', render: (r) => displayText(normalizeYplxCode(r.yfCode)) }",
    );
  });
});
