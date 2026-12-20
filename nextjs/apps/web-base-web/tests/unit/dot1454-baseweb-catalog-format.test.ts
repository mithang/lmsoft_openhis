// dot-1454: port y do dot-1149 (CatalogClient fallback String(value) ->
// formatCellValue(value, field), tien le base-hosp CatalogClient:20-37)
// vao catalogCellText sau khi dot-1382/1410 da tach helper + valueLabels.
// dot-1149 nguyen trang conflict CatalogClient nen khong merge/cherry-pick;
// dot nay supersede dot-1149 khi merge. Chi hien thi, payload khong doi.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { catalogCellText } from '@/lib/catalog-cell-text';

const unitDir = dirname(fileURLToPath(import.meta.url));
const appRoot = join(unitDir, '../..');
const readApp = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

describe('dot-1454 catalogCellText fallback formatCellValue theo field', () => {
  it('null/rong -> —; 0 -> 0 (khong nuot so 0)', () => {
    expect(catalogCellText(null, 'text', undefined, 'dj')).toBe('—');
    expect(catalogCellText(undefined, 'text', undefined, 'dj')).toBe('—');
    expect(catalogCellText('', 'text', undefined, 'dj')).toBe('—');
    expect(catalogCellText(0, 'text', undefined, 'px')).toBe('0');
    expect(catalogCellText(0, 'text', undefined, 'dj')).toBe('0');
  });

  it('tien/ngay/zt format theo field (String(value) cu khong lam duoc)', () => {
    expect(catalogCellText(1234567, 'text', undefined, 'lsj')).toBe('1.234.567');
    expect(catalogCellText('1500.5', 'text', undefined, 'dj')).toBe('1.500,5');
    expect(catalogCellText('2026-01-12 00:00:00', 'text', undefined, 'yxq')).toBe('12/01/2026');
    expect(catalogCellText('2026-12-15T19:40:54', 'text', undefined, 'createTime')).toBe(
      '15/12/2026 19:40:54',
    );
    expect(catalogCellText('1', 'text', undefined, 'zt')).toBe('1 — Đang dùng');
    expect(catalogCellText(0, 'text', undefined, 'zt')).toBe('0 — Ngừng dùng');
  });

  it('ma giu nguyen, khong phan cach so', () => {
    expect(catalogCellText('00000019', 'text', undefined, 'ypCode')).toBe('00000019');
    expect(catalogCellText(123456, 'text', undefined, 'ypdm')).toBe('123456');
    expect(catalogCellText('01000', 'text', undefined, 'zyh')).toBe('01000');
    expect(catalogCellText('OrganizeType', 'text', undefined, 'type')).toBe('OrganizeType');
  });

  it('object/mang o cot text -> JSON, khong [object Object]', () => {
    // dot-2054 supersede: object/mảng cột text -> '—' như thiếu
    // (mẫu dot-2053), không còn JSON rác; count/keys giữ nguyên.
    expect(catalogCellText({ a: 1 }, 'text', undefined, 'ext')).toBe('—');
    expect(catalogCellText([{ code: '1' }], 'text', undefined, 'items')).toBe('—');
  });

  it('cot tuong minh dot-1382/1410 thang fallback', () => {
    const zt = { '1': 'Đang dùng', '0': 'Ngừng dùng' };
    // valueLabels hit thang nhan chung formatCellValue ('1 — Đang dùng')
    expect(catalogCellText('1', 'text', zt, 'zt')).toBe('Đang dùng');
    expect(catalogCellText(0, 'text', zt, 'zt')).toBe('Ngừng dùng');
    // ma ngoai map giu nguyen ma tho
    expect(catalogCellText('9', 'text', zt, 'zt')).toBe('9');
    // count/keys tren mang items that, field='items' khong doi nhanh tuong minh
    const items = [
      { name: 'A', code: '1', zt: '1' },
      { name: 'B', code: '2', zt: '1' },
      { name: 'C', code: '3', zt: '0' },
    ];
    expect(catalogCellText(items, 'count', undefined, 'items')).toBe('3 mục');
    expect(catalogCellText(items, 'keys', undefined, 'items')).toBe('1, 2, 3');
    expect(catalogCellText([], 'keys', undefined, 'items')).toBe('—');
    // boolean + count scalar giu hanh vi cu (tien le base-hosp)
    expect(catalogCellText(true, 'text', undefined, 'ybbz')).toBe('Có');
    expect(catalogCellText(false, 'text', undefined, 'ybbz')).toBe('Không');
    expect(catalogCellText(5, 'count', undefined, 'sl')).toBe('5');
  });
});

describe('dot-1454 day noi BaseWeb (residual dot-1149 chua co)', () => {
  it('catalogCellText dung formatCellValue; CatalogClient truyen field/key ca 2 nhanh render', () => {
    const helper = readApp('src/lib/catalog-cell-text.ts');
    expect(helper).toContain("import { formatCellValue } from '@his-next/i18n';");
    expect(helper).toContain('formatCellValue(t, field)'); // dot-2054: guard scalar trước fallback

    const client = readApp('src/app/du-lieu-co-ban/CatalogClient.tsx');
    const renderCall =
      'catalogCellText(r[c.field ?? c.key], c.format, c.valueLabels, c.field ?? c.key)';
    // mono + thuong: ca hai nhanh deu truyen field du lieu (khong phai key cot
    // ao nhu items-count/items-keys), dung tien le base-hosp c.field ?? c.key
    expect(client.split(renderCall).length - 1).toBe(2);
    // tim kiem giu nguyen nhu base-hosp/dot-1149: khong truyen field
    expect(client).toContain("catalogCellText(r[k], 'text')");
  });
});
