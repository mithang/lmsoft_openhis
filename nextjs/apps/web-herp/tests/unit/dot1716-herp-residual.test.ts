import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { herpFallbackColumnKeys } from '@/lib/herp-grid-fallback';

/**
 * dot-1716 (xếp chồng dot-1708): residual "khóa kỹ thuật ngoài danh
 * sách cấu trúc vẫn lộ ở trang chưa khai cột" (dot-1701/1708).
 * TreeGridJson gốc (Herp Infrastructure TreeModels) tự chèn vào
 * mọi dòng cây: id, parent (= parentId), parentId, expanded,
 * isLeaf, loaded (hằng true), treeLevel (độ sâu tính khi dựng
 * JSON), level (chỉ khi entity chưa có — cấp kho nghiệp vụ).
 * Danh sách cấu trúc dot-1686 sót parent/loaded/treeLevel nên
 * fallback hiện ba cột kỹ thuật trùng/thừa. Nay lọc cả ba (mọi
 * biến thể hoa/thường, kể cả chỉ xuất hiện ở dòng muộn), giữ
 * parentId + level + id nghiệp vụ. Không đụng kho/tra-ve, Shell.
 */
const readRepo = (p: string) =>
  readFileSync(join(process.cwd(), '..', '..', '..', p), 'utf8');

describe('dot-1716 Herp residual khóa kỹ thuật TreeGridJson', () => {
  it('gốc TreeGridJson chèn parent/loaded/treeLevel, level là cấp kho', () => {
    const tree = readRepo(
      'Newtouch.HIS.Herp/Newtouch.Herp.Infrastructure/Core/TreeModels.cs',
    );
    expect(tree).toContain('row["parent"] = item.parentId;');
    expect(tree).toContain('row["loaded"] = true;');
    expect(tree).toContain('row["treeLevel"] = level;');
    // dot-238: entity có level nghiệp vụ (cấp kho 1-6) thì không ghi đè.
    expect(tree).toContain('if (row["level"] == null) row["level"] = level;');
  });

  it('dòng cây: bỏ parent/loaded/treeLevel, giữ id/parentId/level/nghiệp vụ', () => {
    const keys = herpFallbackColumnKeys([
      {
        id: 'k1', kcmc: 'Kho tổng', level: 1, parent: null, parentId: null,
        expanded: true, isLeaf: false, loaded: true, treeLevel: 0,
        OrganizeId: 'org',
      },
      {
        id: 'k2', kcmc: 'Kho khoa', level: 2, parent: 'k1', parentId: 'k1',
        expanded: false, isLeaf: true, loaded: true, treeLevel: 1,
        fph: 'HD1',
      },
    ]);
    for (const tech of ['parent', 'loaded', 'treeLevel', 'expanded', 'isLeaf', 'OrganizeId']) {
      expect(keys).not.toContain(tech);
    }
    for (const biz of ['id', 'kcmc', 'level', 'parentId', 'fph']) {
      expect(keys).toContain(biz);
    }
    expect(keys[0]).toBe('kcmc');
  });

  it('biến thể hoa/thường + chỉ xuất hiện dòng muộn vẫn bỏ, khóa muộn nghiệp vụ vẫn hiện', () => {
    const keys = herpFallbackColumnKeys([
      { name: 'A' },
      { name: 'B', Parent: 'x', LOADED: true, TreeLevel: 2, gg: 'spec' },
    ]);
    expect(keys.map((k) => k.toLowerCase())).not.toContain('parent');
    expect(keys.map((k) => k.toLowerCase())).not.toContain('loaded');
    expect(keys.map((k) => k.toLowerCase())).not.toContain('treelevel');
    expect(keys).toContain('gg');
    expect(herpFallbackColumnKeys([])).toEqual([]);
  });
});
