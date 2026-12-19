import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  herpFallbackCellValue, herpFallbackColumnKeys,
} from '@/lib/herp-grid-fallback';

/**
 * dot-1758 (xếp chồng dot-1755): ô lưới/YY/ack/prefill/select đã qua
 * fallback casing (dot-1731/1741/1748/1755) nhưng hai chỗ hiển thị
 * còn tra exact — visibleWhenEmptyField 'fph' (nút bổ sung số hóa
 * đơn Duyệt/Tạm lưu dot-1311: dòng chỉ mang FPH bị coi trống, nút
 * hiện dù đã có số) và detailTitleField 'name' (tiêu đề panel
 * Người liên hệ nhà cung cấp / Đơn vị khả dụng vật tư: dòng Name
 * mất tên ở tiêu đề). Nay qua herpFallbackCellValue: exact thắng,
 * exact null/'' tường minh giữ nguyên, không khớp prefix. Chỉ
 * hiển thị/điều kiện hiện nút — payload params row[src], param
 * chi tiết row[idField]/row[param] và id sửa giữ exact, không
 * case-fold id/payload. Không đụng productCode dot-1310,
 * kho/tra-ve DeliveryOfReturn, Shell nav het-han, HO71.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const views = read('src/components/HerpViews.tsx');

// Logic actionVisible sau sửa (khóa wiring ở test dưới).
const visible = (field: string | undefined, row: Record<string, unknown>) => {
  if (!field) return true;
  const v = herpFallbackCellValue(row, field);
  return v == null || String(v).trim() === '';
};

describe('dot-1758 Herp residual visibleWhenEmpty/detailTitle casing', () => {
  it('visibleWhenEmptyField fph: biến thể FPH/Fph quyết định hiện nút như exact', () => {
    expect(visible('fph', { FPH: 'HD1' })).toBe(false);
    expect(visible('fph', { Fph: 'HD1' })).toBe(false);
    expect(visible('fph', { FPH: '  ' })).toBe(true);
    expect(visible('fph', { FPH: null })).toBe(true);
    expect(visible('fph', {})).toBe(true);
    expect(visible(undefined, { FPH: 'HD1' })).toBe(true);
    // Không khớp prefix: FPHX không phải fph.
    expect(visible('fph', { FPHX: 'HD1' })).toBe(true);
  });

  it('exact thắng biến thể: fph null/rỗng tường minh vẫn hiện nút, name null không lấy Name', () => {
    expect(visible('fph', { fph: '', FPH: 'HD1' })).toBe(true);
    expect(visible('fph', { fph: null, FPH: 'HD1' })).toBe(true);
    expect(visible('fph', { fph: 'HD0', FPH: '' })).toBe(false);
    expect(herpFallbackCellValue({ Name: 'Nhà cung cấp A' }, 'name'))
      .toBe('Nhà cung cấp A');
    expect(herpFallbackCellValue({ name: 'A', Name: 'B' }, 'name')).toBe('A');
    expect(herpFallbackCellValue({ name: null, Name: 'B' }, 'name')).toBeNull();
    expect(herpFallbackCellValue({ nameX: 'B' }, 'name')).toBeUndefined();
  });

  it('wiring: hai chỗ qua helper, hết tra exact; trang khai fph/name nguyên; payload/id exact; exact13', () => {
    expect(views).toContain(
      'herpFallbackCellValue(row, a.visibleWhenEmptyField)',
    );
    expect(views).toContain(
      'herpFallbackCellValue(row, config.detailTitleField)',
    );
    expect(views).not.toContain('row[a.visibleWhenEmptyField]');
    expect(views).not.toContain('row[config.detailTitleField]');
    // Khai báo trang giữ nguyên (dot-1311 fph, supplier/vật tư name).
    for (const rel of [
      'src/app/chung-tu/duyet/page.tsx',
      'src/app/chung-tu/tam-luu/page.tsx',
    ]) {
      expect(read(rel)).toContain("visibleWhenEmptyField: 'fph'");
    }
    expect(read('src/app/nha-cung-cap/page.tsx')).toContain(
      "detailTitle: 'Người liên hệ', detailTitleField: 'name'",
    );
    expect(read('src/app/vat-tu/page.tsx')).toContain(
      "detailTitle: 'Đơn vị khả dụng', detailTitleField: 'name'",
    );
    // Payload/id gửi đi giữ exact như cũ, không case-fold.
    expect(views).toContain("row ? fmt(row[src] ?? '') : ''");
    expect(views).toContain('fmt(row[idField] ?? row[param] ?? \'\')');
    expect(views).toContain('setEditingId(String(r[idField] ?? \'\'));');
    // dot-1311 literal khóa + dot-1686 exact 13 nguyên.
    expect(views).toContain('visibleWhenEmptyField?: string');
    expect(views).toContain("crkmxId: 'ID chi tiết', fph: 'Số hóa đơn'");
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
