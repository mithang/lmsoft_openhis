import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { validateCatalogSubmitStrict } from '@/lib/catalog-submit-strict';
import { validateCoreSubmitStrict } from '@/lib/core-submit-strict';
import { validateProductTypeAuditWrite } from '@/lib/product-type-audit-submit';

/**
 * dot-2650 review117 slice3: X-22/X-23 FK/rule residual sau
 * strict 100/100 + self-parent dot-2637/2647. Audit họ tree
 * còn lại thấy hai lỗ alias/fail-closed thật:
 *
 * 1. Tự-làm-cha khác hoa/thường: strict core/catalog +
 *    ProductType audit-submit so ParentId === khóa sửa đúng
 *    hoa/thường, tier1/backend C# cũng vậy — ParentId
 *    'ORG1' với khóa 'org1' qua mọi lớp, trong khi SQL
 *    collation CI coi là cùng bản ghi (tiền lệ Project
 *    sjkmdm dot-2505: DeleteMl SQL thấy con là chính nó).
 *    Nút tự-cha khác case làm cây/select mất nút hoặc
 *    không xóa được. Vá: so không phân biệt hoa/thường ở
 *    tầng strict/audit (dispatch chạy trước tier1).
 * 2. FK số không thể tồn tại: ChargeCategory ParentId âm
 *    qua core strict (kind int nhận số âm, dlId là khóa
 *    nguyên dương) và SysChargeClassification ParentId
 *    '-5'/'abc'/'5.5' qua catalog strict (kind text,
 *    flId nguyên dương) — chỉ tier1 phía sau chặn. Vá:
 *    họ intKey + selfParentField thì ParentId có mặt phải
 *    rỗng/'0' (gốc) hoặc nguyên dương int32, fail-closed
 *    ngay strict, invalid-only không cần tra DB.
 *
 * Cha hợp lệ (kể cả khác hoa/thường với bản ghi khác),
 * rỗng/'0' về gốc, tạo mới giữ nguyên.
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');

describe('dot-2650 review117 X-22/X-23 FK alias', () => {
  it('core tree: tự-làm-cha khác hoa/thường bị chặn ở strict', () => {
    expect(
      validateCoreSubmitStrict('Organize_SubmitForm', {
        keyValue: 'org1',
        entity: { Name: 'Cơ sở A', Code: 'CS01', ParentId: 'ORG1' },
      }),
    ).toBe('Trường Cơ sở cấp trên không hợp lệ');
    expect(
      validateCoreSubmitStrict('Department_SubmitForm', {
        ID: 'dept1',
        entity: { Name: 'Khoa A', Code: 'K01', ParentId: 'Dept1' },
      }),
    ).toBe('Trường Khoa cha không hợp lệ');
    expect(
      validateCoreSubmitStrict('Module_SubmitForm', {
        keyValue: 'menu1',
        entity: { Name: 'Menu', Target: 'expand', ParentId: 'MENU1' },
      }),
    ).toBe('Trường Menu cha không hợp lệ');
    expect(
      validateCoreSubmitStrict('ItemsData_SubmitForm', {
        keyValue: 'item1',
        entity: { Name: 'Mục', Code: 'M1', ItemId: 'type1', ParentId: 'ITEM1' },
      }),
    ).toBe('Trường Mục cha không hợp lệ');
    expect(
      validateCoreSubmitStrict('AntibioticType_SubmitForm_AntibioticType', {
        keyValue: 'ab1',
        entity: { typeName: 'Nhóm', typelevel: '2', parentId: 'AB1' },
      }),
    ).toBe('Trường Nhóm lớn không hợp lệ');
  });

  it('core tree: cha khác bản ghi (khác hoa/thường) + rỗng vẫn qua', () => {
    expect(
      validateCoreSubmitStrict('Organize_SubmitForm', {
        keyValue: 'org1',
        entity: { Name: 'Cơ sở A', Code: 'CS01', ParentId: 'ORG0' },
      }),
    ).toBeNull();
    expect(
      validateCoreSubmitStrict('Department_SubmitForm', {
        keyValue: 'dept1',
        entity: { Name: 'Khoa A', Code: 'K01', ParentId: '' },
      }),
    ).toBeNull();
    // Tạo mới: chưa có khóa sửa, ParentId bất kỳ qua strict
    // (tồn tại thật do backend/DB, residual giữ PARTIAL).
    expect(
      validateCoreSubmitStrict('Module_SubmitForm', {
        entity: { Name: 'Menu', Target: 'expand', ParentId: 'MENU0' },
      }),
    ).toBeNull();
  });

  it('catalog tree: ItemsType tự-làm-cha khác hoa/thường bị chặn', () => {
    expect(
      validateCatalogSubmitStrict('ItemsType_SubmitForm', {
        keyValue: 'type1',
        entity: { Name: 'Loại', Code: 'L1', ParentId: 'TYPE1' },
      }),
    ).toBe('Trường Cấp trên không hợp lệ');
    expect(
      validateCatalogSubmitStrict('ItemsType_SubmitForm', {
        keyValue: 'type1',
        entity: { Name: 'Loại', Code: 'L1', ParentId: 'TYPE0' },
      }),
    ).toBeNull();
    expect(
      validateCatalogSubmitStrict('ItemsType_SubmitForm', {
        keyValue: 'type1',
        entity: { Name: 'Loại', Code: 'L1', ParentId: '0' },
      }),
    ).toBeNull();
  });

  it('ProductType (họ ngoài core/catalog): tự-làm-cha khác case bị chặn', () => {
    expect(
      validateProductTypeAuditWrite({
        keyValue: 'wz1',
        entity: { name: 'Loại SP', parentId: 'WZ1' },
      }),
    ).toBe('Cấp trên không được là chính loại sản phẩm này');
    expect(
      validateProductTypeAuditWrite({
        keyValue: 'wz1',
        entity: { name: 'Loại SP', parentId: 'WZ0' },
      }),
    ).toBeNull();
    expect(
      validateProductTypeAuditWrite({
        keyValue: 'wz1',
        entity: { name: 'Loại SP', parentId: '' },
      }),
    ).toBeNull();
  });

  it('FK số không thể tồn tại fail-closed ở strict (invalid-only)', () => {
    // ChargeCategory dlId nguyên dương: ParentId âm không
    // bao giờ khớp bản ghi, 0 = gốc, dương = cha hợp lệ.
    for (const parentId of [-5, '-5', -2147483648]) {
      expect(
        validateCoreSubmitStrict('ChargeCategory_SubmitForm', {
          id: '5',
          entity: { dlmc: 'Nhóm', dlCode: 'N1', ParentId: parentId },
        }),
      ).toBe('Trường Nhóm lớn cấp trên không hợp lệ');
    }
    expect(
      validateCoreSubmitStrict('ChargeCategory_SubmitForm', {
        id: '5',
        entity: { dlmc: 'Nhóm', dlCode: 'N1', ParentId: 0 },
      }),
    ).toBeNull();
    expect(
      validateCoreSubmitStrict('ChargeCategory_SubmitForm', {
        id: '5',
        entity: { dlmc: 'Nhóm', dlCode: 'N1', ParentId: 3 },
      }),
    ).toBeNull();
    // SysChargeClassification flId nguyên dương: ParentId
    // âm/chữ/thập phân/vượt int32 không thể tồn tại.
    for (const parentId of ['-5', 'abc', '5.5', '2147483648', '+0x']) {
      expect(
        validateCatalogSubmitStrict('SysChargeClassification_SubmitForm', {
          keyValue: 7,
          entity: { flCode: 'F1', flmc: 'Phí', ParentId: parentId },
        }),
      ).toBe('Trường Phân loại cấp trên không hợp lệ');
    }
    for (const parentId of ['', '0', '3', '03', '+3']) {
      expect(
        validateCatalogSubmitStrict('SysChargeClassification_SubmitForm', {
          keyValue: 7,
          entity: { flCode: 'F1', flmc: 'Phí', ParentId: parentId },
        }),
      ).toBeNull();
    }
  });

  it('docs validation-audit ghi mục dot-2650 review117', () => {
    const doc = readFileSync(
      join(appRoot, 'docs/validation-audit-matrix.md'),
      'utf8',
    );
    expect(doc).toContain('dot-2650 review117');
  });
});
