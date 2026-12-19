import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  herpFallbackCellValue, herpFallbackColumnKeys, herpFallbackLabel,
} from '@/lib/herp-grid-fallback';

/**
 * dot-1731 (xếp chồng dot-1721): hệ quả còn sót của dedupe cột
 * không phân biệt hoa/thường. Cột fallback giữ casing xuất hiện
 * đầu tiên (Id/name/parentId/zt) nhưng render cũ tra r[key] exact
 * ở lưới chính + panel chi tiết — dòng muộn chỉ mang biến thể
 * casing khác (ID/Name/ParentId/ZT, entity PascalCase trộn DTO
 * camelCase) bị trống ô dù có giá trị thật. Nay
 * herpFallbackCellValue tra exact trước, exact vắng mặt mới lấy
 * biến thể trùng không phân biệt hoa/thường; null tường minh ở
 * khóa exact giữ nguyên, không bịa giá trị khi không có biến thể.
 * Cùng vòng đóng residual verify dot-1721 giữ-khóa-đầu: biến thể
 * casing của khóa ưu tiên (Name/GG/ZT) vẫn ưu tiên thứ tự + nhãn
 * như bản thường. Không đụng kho/tra-ve, Shell.
 */
const readRepo = (p: string) =>
  readFileSync(join(process.cwd(), '..', '..', '..', p), 'utf8');

describe('dot-1731 Herp residual ô fallback biến thể casing dòng muộn', () => {
  it('gốc: entity PascalCase Id + TreeGridJson chèn id, cột giữ casing đầu', () => {
    const entity = readRepo(
      'Newtouch.HIS.Herp/Newtouch.Herp.Infrastructure/Domain/Entity/VEntity/V_kf_warehouseEntity.cs',
    );
    expect(entity).toContain('public string Id { get; set; }');
    expect(entity).toContain('public string parentId { get; set; }');
    const tree = readRepo(
      'Newtouch.HIS.Herp/Newtouch.Herp.Infrastructure/Core/TreeModels.cs',
    );
    expect(tree).toContain('row["id"] = item.id;');
    expect(tree).toContain('row["parentId"] = item.parentId;');
    // Cột dedupe dot-1721 giữ casing dòng đầu.
    const keys = herpFallbackColumnKeys([
      { Id: 'k1', name: 'Kho tổng', parentId: null, zt: '1', id: 'k1' },
      { ID: 'k2', Name: 'Kho khoa', ParentId: 'k1', ZT: '1' },
    ]);
    expect(keys).toEqual(['name', 'zt', 'Id', 'parentId']);
  });

  it('dòng muộn chỉ biến thể casing khác vẫn hiện giá trị thật', () => {
    const late = { ID: 'k2', Name: 'Kho khoa', ParentId: 'k1', ZT: '1' };
    expect(herpFallbackCellValue(late, 'Id')).toBe('k2');
    expect(herpFallbackCellValue(late, 'name')).toBe('Kho khoa');
    expect(herpFallbackCellValue(late, 'parentId')).toBe('k1');
    expect(herpFallbackCellValue(late, 'zt')).toBe('1');
    // Chiều ngược: cột PascalCase, dòng camelCase.
    expect(herpFallbackCellValue({ id: 'k3', name: 'Kho lẻ' }, 'Id')).toBe('k3');
    expect(herpFallbackCellValue({ id: 'k3', name: 'Kho lẻ' }, 'Name')).toBe('Kho lẻ');
  });

  it('exact thắng biến thể, null tường minh giữ, vắng hẳn trả undefined', () => {
    expect(herpFallbackCellValue({ Id: 'a', id: 'b' }, 'Id')).toBe('a');
    expect(herpFallbackCellValue({ parentId: null, ParentId: 'k1' }, 'parentId'))
      .toBeNull();
    expect(herpFallbackCellValue({ gg: 'spec' }, 'name')).toBeUndefined();
    expect(herpFallbackCellValue({}, 'Id')).toBeUndefined();
  });

  it('biến thể casing khóa ưu tiên vẫn lên trước + giữ nhãn', () => {
    // Parent: ID,ZT,GG,Name,fph (Name mất ưu tiên vì indexOf exact).
    expect(herpFallbackColumnKeys([
      { ID: 'k', ZT: '1', GG: 'spec', Name: 'Kho', fph: 'HD1' },
    ])).toEqual(['Name', 'GG', 'ZT', 'ID', 'fph']);
    const labels = { name: 'Tên', wzmc: 'Tên vật tư', zt: 'Trạng thái' };
    expect(herpFallbackLabel(labels, 'Name')).toBe('Tên');
    expect(herpFallbackLabel(labels, 'WZMC')).toBe('Tên vật tư');
    expect(herpFallbackLabel(labels, 'zt')).toBe('Trạng thái');
    expect(herpFallbackLabel(labels, 'fph')).toBeUndefined();
  });

  it('wiring: lưới chính + panel chi tiết cùng tra ô qua helper', () => {
    const views = readFileSync(
      join(process.cwd(), 'src/components/HerpViews.tsx'),
      'utf8',
    );
    expect(views.match(
      /\{formatColumnCell\(c, herpFallbackCellValue\(r, c\.key\)\)\}/g,
    )).toHaveLength(2);
    expect(views).not.toContain('{formatColumnCell(c, r[c.key])}');
    // dot-1741: thêm chỗ thứ 3 ở ackMessage, đếm exact vẫn khóa.
    expect(views.match(/herpFallbackLabel\(LABELS, k\)/g)).toHaveLength(3);
  });
});
