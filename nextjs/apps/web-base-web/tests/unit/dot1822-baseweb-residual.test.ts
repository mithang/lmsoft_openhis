import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@his-next/i18n', () => ({
  fieldLabel: (k: string) => k,
  formatCellValue: (v: unknown) =>
    v === null || v === undefined || v === '' ? '—' : String(v),
  friendlyErrorMessage: (e: unknown, fallback: string) =>
    e instanceof Error && e.message ? e.message : fallback,
}));

import { cellDisplayValue } from '@/components/BaseCrudClient';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const repo = join(root, '../../..');
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const readRepo = (p: string) => readFileSync(join(repo, p), 'utf8');

/**
 * dot-1822 — cột giá gốc formatter "number" chưa có ở FE: grid HOSP
 * SysChargeItem/Index dj 'Đơn giá' formatoptions decimalPlaces 2,
 * defaultValue '0.00'; SysMedicine/Index lsj 'Giá bán lẻ'
 * decimalPlaces 4, defaultValue '0.0000'. FE hiện số thô
 * (vd 1500, 0.5) thay vì 1,500.00 / 0.5000 như gốc. Nay thêm
 * displayDecimals (2 cho dj, 4 cho lsj) + cellDisplayValue định
 * dạng đúng n thập phân, ngăn nghìn ',' jqGrid mặc định,
 * null/rỗng -> defaultValue 0.00/0.0000, không phải số giữ
 * nguyên. Chỉ hiển thị cột; form/required/payload giữ nguyên
 * (lsj blurDecimals 4 dot-1773 giữ). Kèm fix-forward verify
 * dot-1815: thứ tự sort dot1366 khoa mzzybz sau UploadYB.
 * Union base-actions.ts parent resolve, không sửa file đó.
 * Không mở flCode/badlCode/nbdlCode/isKss/kssId, pin
 * formFields(config.fields) giữ 8.
 */
describe('dot-1822 dj/lsj cột giá formatter number gốc', () => {
  it('provenance: formatter number + formatoptions dj 2 / lsj 4 ở grid gốc', () => {
    const charge = readRepo(
      'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot/Views/SysChargeItem/Index.cshtml',
    );
    expect(charge).toContain('label: "Đơn giá", name: "dj"');
    expect(charge).toContain('formatter: "number"');
    expect(charge).toContain(
      "formatoptions: { decimalPlaces: 2, defaultValue: '0.00' }",
    );
    const medicine = readRepo(
      'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot/Views/SysMedicine/Index.cshtml',
    );
    expect(medicine).toContain('label: "Giá bán lẻ", name: "lsj"');
    expect(medicine).toContain('formatter: "number"');
    expect(medicine).toContain(
      "formatoptions: { decimalPlaces: 4, defaultValue: '0.0000' }",
    );
  });

  it('FE: dj displayDecimals 2, lsj displayDecimals 4 exact, listAction giữ nguyên', () => {
    const thu = read('src/app/danh-muc-thu-phi/page.tsx');
    expect(thu).toContain("listAction: 'SysChargeItem_GetGridJson'");
    expect(
      thu.split(
        "{ name: 'dj', label: 'Đơn giá', type: 'number', step: 'any' , required: true, displayDecimals: 2}",
      ).length - 1,
    ).toBe(1);
    const thuoc = read('src/app/danh-muc-thuoc/page.tsx');
    expect(thuoc).toContain("listAction: 'SysMedicine_GetGridJson'");
    expect(
      thuoc.split(
        "{ name: 'lsj', label: 'Giá bán lẻ', type: 'number', step: 'any' , required: true, blurDecimals: 4, displayDecimals: 4}",
      ).length - 1,
    ).toBe(1);
    const client = read('src/components/BaseCrudClient.tsx');
    expect(client).toContain('displayDecimals: f.displayDecimals');
    expect(client).toContain(
      'cellDisplayValue({ name: c.key, valueLabels: c.valueLabels, displayDecimals: c.displayDecimals }, row[c.key])',
    );
  });

  it('cellDisplayValue: dj 2 thập phân, lsj 4, ngăn nghìn, null/rỗng defaultValue, lạ giữ nguyên', () => {
    const dj = { name: 'dj', displayDecimals: 2 };
    expect(cellDisplayValue(dj, 1500)).toBe('1,500.00');
    expect(cellDisplayValue(dj, '0.5')).toBe('0.50');
    expect(cellDisplayValue(dj, 0)).toBe('0.00');
    expect(cellDisplayValue(dj, null)).toBe('0.00');
    expect(cellDisplayValue(dj, undefined)).toBe('0.00');
    expect(cellDisplayValue(dj, '')).toBe('0.00');
    expect(cellDisplayValue(dj, 'abc')).toBe('abc');
    const lsj = { name: 'lsj', displayDecimals: 4 };
    expect(cellDisplayValue(lsj, 0.5)).toBe('0.5000');
    expect(cellDisplayValue(lsj, '12345.67891')).toBe('12,345.6789');
    expect(cellDisplayValue(lsj, null)).toBe('0.0000');
    // Field không khai displayDecimals giữ hành vi cũ.
    expect(cellDisplayValue({ name: 'dj' }, 1500)).toBe('1500');
    expect(cellDisplayValue({ name: 'dj' }, null)).toBe('—');
  });

  it('fix-forward verify dot-1815: dot1366 khoa mzzybz sau UploadYB đúng sort JS', () => {
    const t = read('tests/unit/dot1366-baseweb-issynch-locked.test.ts');
    const list = t.slice(t.indexOf('expect(found.sort()).toEqual(['));
    const uploadAt = list.indexOf("'du-lieu-co-ban/khoa/page.tsx:UploadYB',");
    const mzAt = list.indexOf("'du-lieu-co-ban/khoa/page.tsx:mzzybz',");
    expect(uploadAt).toBeGreaterThanOrEqual(0);
    expect(mzAt).toBeGreaterThan(uploadAt);
  });

  it('pin formFields=8, blocked vắng mặt ở 2 trang', () => {
    const client = read('src/components/BaseCrudClient.tsx');
    expect(client.split('formFields(config.fields)').length - 1).toBe(8);
    for (const page of [
      'src/app/danh-muc-thu-phi/page.tsx',
      'src/app/danh-muc-thuoc/page.tsx',
    ]) {
      const src = read(page);
      for (const blocked of ['flCode', 'badlCode', 'nbdlCode', 'isKss', 'kssId']) {
        expect(src, `${page}:${blocked}`).not.toContain(`name: '${blocked}'`);
      }
    }
  });
});
