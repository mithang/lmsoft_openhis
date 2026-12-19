import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { mapHerpSelectOptions } from '@/lib/herp-actions';
import { herpFallbackColumnKeys } from '@/lib/herp-grid-fallback';

/**
 * dot-1755 (xếp chồng dot-1748): ô lưới/YY/ack đã qua fallback
 * casing (dot-1731/1741/1748) nhưng prefill form + option select
 * còn tra exact: dòng chỉ mang biến thể casing (PDID/PDSJ,
 * VALUE/TEXT, Name/BelongedId, fphszje) thì option bị bỏ/nhãn
 * rơi về value, ô Sửa (chính + chi tiết) và prefill modal
 * btn_accept trống dù dòng có giá trị — lưu có thể ghi đè rỗng.
 * Nay qua herpFallbackCellValue: exact thắng, exact null tường
 * minh giữ nguyên (option vẫn bỏ dòng), value '' giữ nguyên văn.
 * Khóa gửi đi không đổi: payload params row[src], idField và
 * param chi tiết YY giữ exact, không case-fold id/payload.
 * Không đụng productCode dot-1310, kho/tra-ve, Shell/HO71.
 */
describe('dot-1755 Herp residual prefill/select biến thể casing', () => {
  it('option select: biến thể value/text hiện đủ, giá trị nguyên văn', () => {
    expect(mapHerpSelectOptions(
      [{ PDID: 7, PDSJ: '2026-12-20' }], 'pdId', 'pdsj',
    )).toEqual([{ value: '7', label: '2026-12-20' }]);
    expect(mapHerpSelectOptions(
      [{ VALUE: '', TEXT: 'Hiện tại' }], 'value', 'text',
    )).toEqual([{ value: '', label: 'Hiện tại' }]);
    expect(mapHerpSelectOptions(
      [{ Id: 'g1', Name: 'Nhà cung cấp A' }], 'id', 'name',
    )).toEqual([{ value: 'g1', label: 'Nhà cung cấp A' }]);
  });

  it('exact thắng biến thể, exact null bỏ dòng, nhãn null rơi về value', () => {
    expect(mapHerpSelectOptions(
      [{ pdId: 1, PDID: 2, pdsj: 'A', PDSJ: 'B' }], 'pdId', 'pdsj',
    )).toEqual([{ value: '1', label: 'A' }]);
    expect(mapHerpSelectOptions(
      [{ pdId: null, PDID: 2, pdsj: 'A' }], 'pdId', 'pdsj',
    )).toEqual([]);
    expect(mapHerpSelectOptions(
      [{ pdId: 3, PDSJ: null }], 'pdId', 'pdsj',
    )).toEqual([{ value: '3', label: '3' }]);
    expect(mapHerpSelectOptions(
      [{ pdIdx: 3, pdsj: 'A' }], 'pdId', 'pdsj',
    )).toEqual([]);
  });

  it('wiring: prefill Sửa/modal qua helper, payload/id giữ exact; exact13 không vỡ', () => {
    const views = readFileSync(
      join(process.cwd(), 'src/components/HerpViews.tsx'), 'utf8',
    );
    expect(views).toContain(
      "fmt(herpFallbackCellValue(row, f.defaultFromRow) ?? '')",
    );
    expect(views).toContain(
      "f[fld.name] = fmt(herpFallbackCellValue(r, fld.name) ?? '')",
    );
    expect(views).toContain(
      "f[fld.name] = String(herpFallbackCellValue(r, fld.name) ?? '');",
    );
    expect(views).toContain(
      'herpFallbackCellValue(r, fld.derivedTextField)',
    );
    expect(views).toContain(
      'herpFallbackCellValue(r, fld.derivedRowField ?? fld.derivedTextField)',
    );
    expect(views).not.toContain('r[fld.name]');
    expect(views).not.toContain('row[f.defaultFromRow]');
    // Param payload từ dòng + id sửa giữ exact như cũ.
    expect(views).toContain("row ? fmt(row[src] ?? '') : ''");
    expect(views).toContain('setEditingId(String(r[idField] ?? \'\'));');
    expect(herpFallbackColumnKeys([{
      name: 'n', a: 1, b: 1, c: 1, d: 1, e: 1, f: 1, g: 1, h: 1,
      i: 1, j: 1, fph: 'HD', parentId: 'p',
      OrganizeId: 'o', entityJson: '{}', isLeaf: true,
    }])).toEqual([
      'name', 'a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j',
      'fph', 'parentId',
    ]);
  });
});
