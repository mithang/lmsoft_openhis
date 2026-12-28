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
const hosp = 'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot/Views/';
const hospArea =
  'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot/Areas/PharmacyDrugStorage/Views/';

/**
 * dot-1808 — cột select mzzybz/crkbz/yplx hiện mã thô 0/1/2 thay
 * nhãn formatter colModel gốc: ChargeCategory + Department
 * mzzybz 0 Chung/1 Ngoại trú/else Nội trú; SysMedicineStorageIOMode
 * crkbz "0" Nhập kho/else Xuất kho (nhãn form+grid gốc đều
 * 'Cờ xuất/nhập kho', FE cũ đảo thành 'Cờ nhập/xuất kho');
 * SysMedicineUsage yplx 1 Thuốc Tây/2 Thuốc Đông y/else rỗng.
 * Nay khai valueLabels đúng 4 field đó ('' = nhánh else cho
 * mzzybz/crkbz; yplx else rỗng gốc nên không khai '' — FE hiện
 * '—' như field không nhãn). Chỉ hiển thị cột, payload/options
 * giữ nguyên. mzzybz/ybbz thu-phi/thuoc không đụng: grid gốc
 * SysChargeItem/SysMedicine không có cột đó (mzzybz thuốc đã có
 * valueLabels dot-1626). Kèm fix-forward bắt buộc verify
 * dot-1793: exact import dot1773 thêm decimalOnlyValue.
 * Không mở flCode/badlCode/nbdlCode/isKss/kssId, không sửa
 * base-actions, pin formFields giữ 8.
 */
describe('dot-1808 mzzybz/crkbz/yplx nhãn cột theo formatter gốc', () => {
  it('provenance: formatter mzzybz ChargeCategory/Department, crkbz, yplx trong Index gốc', () => {
    const cc = readRepo(`${hosp}ChargeCategory/Index.cshtml`);
    expect(cc).toContain('label: "Cờ ngoại trú/nội trú", name: "mzzybz"');
    expect(cc).toContain('return "Chung"');
    expect(cc).toContain('return "Ngoại trú"');
    expect(cc).toContain('return "Nội trú"');
    const dept = readRepo(`${hosp}Department/Index.cshtml`);
    expect(dept).toContain('label: "Cờ ngoại trú/nội trú", name: "mzzybz"');
    const crk = readRepo(`${hospArea}SysMedicineStorageIOMode/Index.cshtml`);
    expect(crk).toContain(
      'label: "Cờ xuất/nhập kho", name: "crkbz", width: 115, align: "center", formatter: function (cellvalue) {',
    );
    expect(crk).toContain(
      'return cellvalue == "0" ? "Nhập kho" : "Xuất kho";',
    );
    const yf = readRepo(`${hospArea}SysMedicineUsage/Index.cshtml`);
    expect(yf).toContain('{ label: "Loại thuốc", name: "yplx"');
    expect(yf).toContain('return "Thuốc Tây";');
    expect(yf).toContain('return "Thuốc Đông y";');
  });

  it('FE khai valueLabels đúng 4 field + nhãn crkbz như gốc', () => {
    const mz =
      "valueLabels: { '0': 'Chung', '1': 'Ngoại trú', '2': 'Nội trú', '': 'Nội trú' }";
    expect(read('src/app/du-lieu-co-ban/nhom-thu-phi/page.tsx')).toContain(mz);
    expect(read('src/app/du-lieu-co-ban/khoa/page.tsx')).toContain(mz);
    expect(
      read('src/app/du-lieu-co-ban/phuong-thuc-nhap-xuat/page.tsx'),
    ).toContain(
      "{ name: 'crkbz', label: 'Cờ xuất/nhập kho', type: 'select', required: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '0', label: 'Nhập kho' }, { value: '1', label: 'Xuất kho' }], valueLabels: { '0': 'Nhập kho', '1': 'Xuất kho', '': 'Xuất kho' } }",
    );
    expect(read('src/app/du-lieu-co-ban/cach-dung-thuoc/page.tsx')).toContain(
      "{ name: 'yplx', label: 'Loại thuốc', type: 'select', required: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '1', label: 'Thuốc Tây' }, { value: '2', label: 'Thuốc Đông y' }], valueLabels: { '1': 'Thuốc Tây', '2': 'Thuốc Đông y' } }",
    );
  });

  it('cellDisplayValue: nhãn đúng formatter, else/null như gốc, mã lạ giữ nguyên', () => {
    const mzzybz = {
      name: 'mzzybz',
      valueLabels: { '0': 'Chung', '1': 'Ngoại trú', '2': 'Nội trú', '': 'Nội trú' },
    };
    expect(cellDisplayValue(mzzybz, '0')).toBe('Chung');
    expect(cellDisplayValue(mzzybz, 1)).toBe('Ngoại trú');
    expect(cellDisplayValue(mzzybz, '2')).toBe('Nội trú');
    expect(cellDisplayValue(mzzybz, null)).toBe('Nội trú');
    const crkbz = {
      name: 'crkbz',
      valueLabels: { '0': 'Nhập kho', '1': 'Xuất kho', '': 'Xuất kho' },
    };
    expect(cellDisplayValue(crkbz, '0')).toBe('Nhập kho');
    expect(cellDisplayValue(crkbz, '1')).toBe('Xuất kho');
    expect(cellDisplayValue(crkbz, null)).toBe('Xuất kho');
    const yplx = {
      name: 'yplx',
      valueLabels: { '1': 'Thuốc Tây', '2': 'Thuốc Đông y' },
    };
    expect(cellDisplayValue(yplx, '1')).toBe('Thuốc Tây');
    expect(cellDisplayValue(yplx, '2')).toBe('Thuốc Đông y');
    expect(cellDisplayValue(yplx, null)).toBe('—');
    expect(cellDisplayValue(yplx, '9')).toBe('9');
  });

  it('fix-forward verify dot-1793 + pin 8 + blocked vắng mặt', () => {
    const t1773 = read('tests/unit/dot1773-baseweb-residual.test.ts');
    expect(t1773).toContain(
      "import { blurDecimalValue, decimalOnlyValue, digitsOnlyValue } from '@/lib/input-format';",
    );
    expect(t1773).not.toContain(
      "import { blurDecimalValue, digitsOnlyValue } from '@/lib/input-format';\");",
    );
    const client = read('src/components/BaseCrudClient.tsx');
    expect(client.split('formFields(config.fields)').length - 1).toBe(8);
    for (const p of [
      'src/app/du-lieu-co-ban/nhom-thu-phi/page.tsx',
      'src/app/du-lieu-co-ban/khoa/page.tsx',
      'src/app/du-lieu-co-ban/phuong-thuc-nhap-xuat/page.tsx',
      'src/app/du-lieu-co-ban/cach-dung-thuoc/page.tsx',
    ]) {
      const page = read(p);
      for (const blocked of ['flCode', 'badlCode', 'nbdlCode', 'isKss', 'kssId']) {
        expect(page).not.toContain(`name: '${blocked}'`);
      }
    }
  });
});
