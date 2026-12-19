import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { herpFallbackColumnKeys } from '@/lib/herp-grid-fallback';

/**
 * dot-1721 (xếp chồng dot-1716): residual khóa kỹ thuật/trùng cột ở
 * trang chưa khai cột. Dòng cây WarehouseList/TypeList: entityJson
 * là entity.ToJson() mang Id PascalCase (VKfWarehouseEntity.Id),
 * TreeGridJson chèn thêm id = item.Id cùng giá trị; seen cũ phân
 * biệt hoa/thường nên fallback hiện cả Id lẫn id — hai cột trùng
 * hệt cùng nhãn Mã (LABELS Id/id), tương tự ParentId/parentId khi
 * biến thể chỉ xuất hiện ở dòng muộn. Nay dedupe không phân biệt
 * hoa/thường, giữ khóa xuất hiện đầu tiên; khóa nghiệp vụ khác
 * nhau và lọc cấu trúc dot-1686/1716 giữ nguyên. Không đụng
 * kho/tra-ve, Shell.
 */
const readRepo = (p: string) =>
  readFileSync(join(process.cwd(), '..', '..', '..', p), 'utf8');

describe('dot-1721 Herp residual fallback trùng cột Id/id', () => {
  it('gốc: entity Id PascalCase + TreeGridJson chèn id cùng giá trị', () => {
    const tree = readRepo(
      'Newtouch.HIS.Herp/Newtouch.Herp.Infrastructure/Core/TreeModels.cs',
    );
    expect(tree).toContain('row["id"] = item.id;');
    const entity = readRepo(
      'Newtouch.HIS.Herp/Newtouch.Herp.Infrastructure/Domain/Entity/VEntity/V_kf_warehouseEntity.cs',
    );
    expect(entity).toContain('public string Id { get; set; }');
    expect(entity).toContain('public string parentId { get; set; }');
    const controller = readRepo(
      'Newtouch.HIS.Herp/Newtouch.Herp.API/Controllers/HerpController.cs',
    );
    expect(controller).toContain('id = item.Id,');
    expect(controller).toContain('entityJson = item.ToJson()');
    const views = readFileSync(
      join(process.cwd(), 'src/components/HerpViews.tsx'),
      'utf8',
    );
    // Cả hai biến thể cùng nhãn Mã: hiện cả hai là cột trùng hệt.
    expect(views).toContain("Id: 'Mã', id: 'Mã'");
  });

  it('dòng cây: Id/id và parentId/ParentId chỉ còn một cột mỗi khóa', () => {
    const keys = herpFallbackColumnKeys([
      {
        Id: 'k1', OrganizeId: 'org', name: 'Kho tổng', level: 1,
        parentId: null, zt: '1', id: 'k1', parent: null,
        expanded: true, isLeaf: false, loaded: true, treeLevel: 0,
      },
      {
        Id: 'k2', name: 'Kho khoa', level: 2, ParentId: 'k1',
        parentId: 'k1', id: 'k2', fph: 'HD1',
      },
    ]);
    const lower = keys.map((k) => k.toLowerCase());
    expect(lower.filter((k) => k === 'id')).toHaveLength(1);
    expect(lower.filter((k) => k === 'parentid')).toHaveLength(1);
    // Giữ khóa xuất hiện đầu tiên (entityJson trước khóa chèn).
    expect(keys).toContain('Id');
    expect(keys).not.toContain('id');
    expect(keys).toContain('parentId');
    expect(keys).not.toContain('ParentId');
    for (const biz of ['name', 'level', 'zt', 'fph']) {
      expect(keys).toContain(biz);
    }
    for (const tech of ['parent', 'loaded', 'treeLevel', 'expanded', 'isLeaf', 'OrganizeId']) {
      expect(keys).not.toContain(tech);
    }
    expect(keys[0]).toBe('name');
  });

  it('thứ tự ngược + biến thể dòng muộn vẫn một cột, khóa khác vẫn hiện', () => {
    const keys = herpFallbackColumnKeys([
      { id: 'a', name: 'A' },
      { ID: 'b', Name: 'B', gg: 'spec' },
    ]);
    expect(keys).toContain('id');
    expect(keys).not.toContain('ID');
    expect(keys).toContain('name');
    expect(keys).not.toContain('Name');
    expect(keys).toContain('gg');
    expect(herpFallbackColumnKeys([])).toEqual([]);
  });
});
