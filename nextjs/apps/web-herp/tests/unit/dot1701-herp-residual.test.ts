import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { herpFallbackColumnKeys } from '@/lib/herp-grid-fallback';

/**
 * dot-1701 (xếp chồng dot-1693): residual fallback cột dot-1686 —
 * helper chỉ quét 20 dòng đầu. Lưới chính pageSize=20 nên không
 * đổi, nhưng panel chi tiết không phân trang: khóa nghiệp vụ chỉ
 * xuất hiện từ dòng 21 trở đi bị che lặng lẽ (verify dot-1686 ghi
 * rõ bound này). Nay quét mọi dòng (Set chống trùng), cột chi
 * tiết memo một lần thay vì tính lại ở thead + mỗi dòng tbody.
 * Không đụng kho/tra-ve DeliveryOfReturn, productCode, Shell/HO71.
 */
const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');

describe('dot-1701 Herp residual fallback cột mọi dòng', () => {
  it('khóa xuất hiện sau dòng 20 vẫn hiện, khóa cấu trúc muộn vẫn bỏ', () => {
    const rows: Record<string, unknown>[] = Array.from(
      { length: 30 },
      (_, i) => ({ name: `x${i}`, sl: i }),
    );
    rows[25].lateKey = 'L';
    rows[29].lastKey = 'Z';
    rows[29].OrganizeId = 'org';
    rows[29].entityJson = '{}';
    const keys = herpFallbackColumnKeys(rows);
    expect(keys).toContain('lateKey');
    expect(keys).toContain('lastKey');
    expect(keys).not.toContain('OrganizeId');
    expect(keys).not.toContain('entityJson');
    expect(keys[0]).toBe('name');
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('danh sách dài: khóa ở dòng cuối vẫn hiện, rỗng giữ rỗng', () => {
    const big: Record<string, unknown>[] = Array.from(
      { length: 5000 },
      (_, i) => ({ a: i, b: i, c: i }),
    );
    big[4999].tail = 1;
    expect(herpFallbackColumnKeys(big)).toContain('tail');
    expect(herpFallbackColumnKeys([])).toEqual([]);
  });

  it('wiring: không còn bound 20, cột chi tiết memo một lần', () => {
    const helper = read('src/lib/herp-grid-fallback.ts');
    expect(helper).not.toContain('rows.slice(0, 20)');
    expect(helper).toContain('for (const r of rows)');
    const views = read('src/components/HerpViews.tsx');
    expect(views).toContain('const detailColumns = useMemo');
    expect(views).toContain('herpFallbackColumnKeys(detail.rows)');
    // thead + tbody dùng chung detailColumns, không tính lại mỗi dòng.
    expect(views.match(/detailColumns\.map\(\(c\) =>/g)).toHaveLength(2);
    expect(views).not.toContain(
      'config.detailColumns ?? herpFallbackColumnKeys',
    );
  });
});
