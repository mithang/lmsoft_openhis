import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { drugUsageCode, normalizeYplxCode } from '@/lib/drug-usage-dict';
import { displayText } from '@/lib/text-normalize';

/**
 * dot-1834 CIS residual (stacked dot-1830 3409261ca): fix-forward
 * bắt buộc verify dot-1830 §5 — cột "Mã cách dùng" trong
 * DrugUsageDictionary vẫn `displayText(r.yfCode)` thô nên yfCode
 * boolean/mảng sai kiểu từ JSON cast hiện 'Có'/'1, 2' ở cột mã
 * trong khi nút Chép mã (dot-1830) đã hiện 'Chép mã —'. Nay cột mã
 * đọc `displayText(drugUsageCode(r.yfCode))`. Residual riêng cùng
 * họ: cột "Mã dạng bào chế" (jxCode), dòng phụ "Mã: yfCode" cùng
 * bảng và cột "Mã" trang chủ (page.tsx) cũng hiện mã thô — chuẩn
 * hoá cùng helper (normalizeYplxCode = drugUsageCode). Mã thật giữ
 * nguyên. Verify dot-1823 CONDITIONAL không nợ fix code; verify
 * dot-1830 PASS tĩnh. Source-lock 1548/1597/1619/1631/1690 giữ
 * nguyên văn; không revert nới kiểu outpRegTotalFee dot-1795.
 */
const src = (rel: string) =>
  readFileSync(join(process.cwd(), 'src', rel), 'utf8');

// Ô mã đúng như DrugUsageDictionary/page sau fix.
const codeCell = (code: unknown) => displayText(drugUsageCode(code));
// Ô mã cũ trước fix, để chứng minh ca discriminating.
const oldCodeCell = (code: unknown) => displayText(code);

describe('dot-1834 cột mã chỉ đọc mã đã chuẩn hoá', () => {
  it('yfCode/jxCode sai kiểu: ô mới —, ô cũ hiện thô Có/1, 2', () => {
    for (const bad of [true, false, ['1', '2'], [5], {}, null, undefined, NaN, Infinity, '   ']) {
      expect(codeCell(bad), String(bad)).toBe('—');
      expect(drugUsageCode(bad)).toBe('');
    }
    // Ca discriminating: boolean/mảng từng trông như mã thật ở cột mã.
    expect(oldCodeCell(true)).toBe('Có');
    expect(oldCodeCell(false)).toBe('Không');
    expect(oldCodeCell(['1', '2'])).toBe('1, 2');
    expect(oldCodeCell([5])).toBe('5');
    expect(codeCell(true)).not.toBe(oldCodeCell(true));
    expect(codeCell(['1', '2'])).not.toBe(oldCodeCell(['1', '2']));
  });

  it('mã thật giữ nguyên: chuỗi đệm/số hữu hạn/số 0 đầu', () => {
    for (const [code, cell] of [
      ['00001', '00001'],
      [' 5 ', '5'],
      [5, '5'],
      [0, '0'],
      ['008', '008'],
    ] as const) {
      expect(codeCell(code)).toBe(cell);
      // normalizeYplxCode (page.tsx) cùng một chuẩn hoá.
      expect(displayText(normalizeYplxCode(code))).toBe(cell);
    }
    expect(codeCell('00001')).toBe(oldCodeCell('00001'));
  });

  it('source-lock: không còn displayText mã thô yfCode/jxCode', () => {
    const dict = src('components/DrugUsageDictionary.tsx');
    // Fix-forward verify dot-1830 §5: cột Mã cách dùng.
    expect(dict).toContain(
      '<span data-testid="drug-usage-row">{displayText(drugUsageCode(r.yfCode))}</span>',
    );
    // Residual riêng: cột jxCode + dòng phụ Mã: yfCode.
    expect(dict).toContain(
      '<span data-testid="drug-formulation-row">{displayText(drugUsageCode(r.jxCode))}</span>',
    );
    expect(dict).toContain('Mã: {displayText(drugUsageCode(r.yfCode))}');
    expect(dict).not.toContain('displayText(r.yfCode)');
    expect(dict).not.toContain('displayText(r.jxCode)');
    // Nút Chép mã dot-1830 giữ nguyên mã đã chuẩn hoá.
    expect(dict).toContain('`Chép mã ${displayText(code)}`');
    const page = src('app/page.tsx');
    expect(page).toContain(
      "{ key: 'yfCode', header: 'Mã', render: (r) => displayText(normalizeYplxCode(r.yfCode)) }",
    );
    expect(page).not.toContain('displayText(r.yfCode)');
  });
});
