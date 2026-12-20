import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { drugUsageCode } from '@/lib/drug-usage-dict';
import { displayText } from '@/lib/text-normalize';

/**
 * dot-1830 CIS residual (stacked dot-1823 3d4a16288): nhãn nút
 * "Chép mã" trong DrugUsageDictionary lùi `displayText(code ||
 * r.yfCode)` — yfCode boolean/mảng sai kiểu từ JSON cast hiện
 * 'Chép mã Có'/'Chép mã 1, 2' trên nút đã disabled (verify
 * dot-1806 §4), như thể mã chép được. Nay nhãn chỉ đọc mã đã
 * chuẩn hoá `displayText(code)`: mã rỗng hiện '—', mã thật giữ
 * nguyên. Source-lock dot-1548/1597/1619/1631/1690 giữ nguyên văn.
 */
const src = (rel: string) =>
  readFileSync(join(process.cwd(), 'src', rel), 'utf8');

// Nhãn nút đúng như DrugUsageDictionary sau fix (chưa chép).
const copyLabel = (yfCode: unknown) =>
  `Chép mã ${displayText(drugUsageCode(yfCode))}`;
// Nhãn cũ trước fix, để chứng minh ca discriminating.
const oldCopyLabel = (yfCode: unknown) =>
  `Chép mã ${displayText(drugUsageCode(yfCode) || yfCode)}`;

describe('dot-1830 nhãn nút Chép mã chỉ đọc mã đã chuẩn hoá', () => {
  it('yfCode sai kiểu: nhãn mới Chép mã —, nhãn cũ hiện thô', () => {
    for (const bad of [true, false, ['1', '2'], [5], {}, null, undefined, NaN, '   ']) {
      expect(copyLabel(bad), String(bad)).toBe('Chép mã —');
      // Nút vẫn disabled vì mã chuẩn hoá rỗng.
      expect(drugUsageCode(bad)).toBe('');
    }
    // Ca discriminating: boolean/mảng từng hiện như mã chép được.
    expect(oldCopyLabel(true)).toBe('Chép mã Có');
    expect(oldCopyLabel(['1', '2'])).toBe('Chép mã 1, 2');
  });

  it('mã thật giữ nguyên nhãn cũ: chuỗi đệm/số hữu hạn', () => {
    for (const [yfCode, label] of [
      ['00001', 'Chép mã 00001'],
      [' 5 ', 'Chép mã 5'],
      [5, 'Chép mã 5'],
      [0, 'Chép mã 0'],
    ] as const) {
      expect(copyLabel(yfCode)).toBe(label);
      expect(copyLabel(yfCode)).toBe(oldCopyLabel(yfCode));
    }
  });

  it('source-lock: nhãn không còn lùi yfCode thô', () => {
    const dict = src('components/DrugUsageDictionary.tsx');
    expect(dict).toContain('`Chép mã ${displayText(code)}`');
    expect(dict).not.toContain('displayText(code || r.yfCode)');
    // disabled/copy vẫn dùng cùng mã chuẩn hoá như dot-1806.
    expect(dict).toContain('disabled={!code}');
    expect(dict).toContain('copyYfCode(code)');
  });
});
