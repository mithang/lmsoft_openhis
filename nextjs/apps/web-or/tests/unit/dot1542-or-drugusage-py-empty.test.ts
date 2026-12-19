import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { drugUsagePyText, filterDrugUsage } from '@/lib/drug-usage-dict';
import type { DrugUsage } from '@his-next/shared-types';

/**
 * dot-1542 OR residual chắc chắn (stacked dot-1528): ô `py` rỗng ở trang
 * chủ + DrugUsageDictionary hiện '—' nhất quán dot-1424/dot-1445.
 * - `DrugUsage.py` nullable/optional (shared-types DrugUsageSchema).
 * - Trước: page.tsx `r.py ?? '—'` lọt ''/toàn khoảng trắng;
 *   DrugUsageDictionary.tsx `r.py ?? ''` trắng mọi trường hợp rỗng.
 * - `py` thật giữ nguyên văn; filter theo py không đổi (vẫn khớp mã thật,
 *   dòng py rỗng không bịa mã). Không or-api.ts/Shell.tsx/backend/allowlist.
 * Residual để lại (không đoán): cột mã join Name cần live/quyết,
 * staff/ssdm floating, enum shbq/lxrgx chưa chắc.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-1542 ô py rỗng cách dùng thuốc', () => {
  it('null/undefined/rỗng/toàn khoảng trắng -> —, py thật giữ nguyên văn', () => {
    expect(drugUsagePyText(null)).toBe('—');
    expect(drugUsagePyText(undefined)).toBe('—');
    expect(drugUsagePyText('')).toBe('—');
    expect(drugUsagePyText('   ')).toBe('—');
    expect(drugUsagePyText('\t\n')).toBe('—');
    // Mã thật từ fixture probe live cũ (drug-usage-dict.test.ts): XJ/KF.
    expect(drugUsagePyText('XJ')).toBe('XJ');
    expect(drugUsagePyText('KF')).toBe('KF');
    expect(drugUsagePyText('0')).toBe('0');
  });

  it('filterDrugUsage không đổi: khớp py thật, py rỗng không khớp mã bịa', () => {
    const rows: DrugUsage[] = [
      { yfId: 'id-00001', yfCode: '00001', yfmc: 'Sac truoc', py: 'XJ', yplx: '2', zt: '1' },
      { yfId: 'id-00009', yfCode: '00009', yfmc: 'Khong ma van', py: null, yplx: '2', zt: '1' },
      { yfId: 'id-00010', yfCode: '00010', yfmc: 'Ma van trang', py: '  ', yplx: '2', zt: '1' },
    ];
    expect(filterDrugUsage(rows, 'xj', '').map((r) => r.yfCode)).toEqual(['00001']);
    expect(filterDrugUsage(rows, '—', '')).toEqual([]);
    expect(filterDrugUsage(rows, '', '').map((r) => drugUsagePyText(r.py)))
      .toEqual(['XJ', '—', '—']);
  });

  it('cả 2 nơi hiển thị dùng helper chung, mẫu rỗng cũ đã hết', () => {
    const page = read('src/app/page.tsx');
    const dict = read('src/components/DrugUsageDictionary.tsx');
    expect(page).toContain("render: (r) => drugUsagePyText(r.py)");
    expect(dict).toContain("render: (r) => drugUsagePyText(r.py)");
    expect(page).not.toContain("r.py ?? '—'");
    expect(dict).not.toContain("r.py ?? ''");
  });
});
