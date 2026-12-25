import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { validateCatalogSubmitStrict } from '@/lib/catalog-submit-strict';
import { validateCoreSubmitStrict } from '@/lib/core-submit-strict';
import { validateDepartmentSubmit } from '@/lib/department-submit';
import { validateOrganizeSubmit } from '@/lib/organize-submit';

/**
 * dot-2647 review116 slice3: audit FK/rule X-22/X-23 promote —
 * họ tree SubmitForm tự-làm-cha. dot-2637 đã vá Module ở strict
 * vì tier1/backend không kiểm; audit lại toàn bộ họ tree thấy
 * Organize/Department tier1 chỉ đọc khóa đúng hoa/thường
 * keyValue/id (organize-submit/department-submit) trong khi
 * strict giữ spelling một alias và API Key(r) không phân biệt
 * hoa/thường: KEYVALUE/ID + ParentId = chính nó qua cả strict
 * lẫn tier1 (tier1 coi là tạo mới, đủ required là qua), chỉ
 * backend chặn. Vá: selfParentField ở strict cho mọi họ tree
 * core/catalog (Organize/Department/ItemsData/AntibioticType/
 * ChargeCategory + ItemsType/SysChargeClassification) để rule
 * FK tự-trỏ bị chặn tại BFF bất kể alias khóa/kiểu khóa, như
 * Module dot-2637 + ProductType audit-submit đã có. Cha hợp
 * lệ/rỗng/tạo mới giữ nguyên.
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');

const ORGANIZE_ENTITY = {
  Name: 'Cơ sở A',
  Code: 'CS01',
  CategoryCode: '1',
  TelePhone: '0900000000',
  Address: 'Địa chỉ',
};

describe('dot-2647 review116 X-22/X-23 FK self-parent', () => {
  it('Organize: KEYVALUE/ID tự-làm-cha bị chặn ở strict (base: qua strict+tier1)', () => {
    for (const payload of [
      { KEYVALUE: 'org1', entity: { ...ORGANIZE_ENTITY, ParentId: 'org1' } },
      { ID: 'org1', entity: { Id: 'org1', ...ORGANIZE_ENTITY, parentid: ' org1 ' } },
      { keyValue: 'org1', entity: { ...ORGANIZE_ENTITY, ParentId: 'org1' } },
    ]) {
      expect(validateCoreSubmitStrict('Organize_SubmitForm', payload)).toBe(
        'Trường Cơ sở cấp trên không hợp lệ',
      );
    }
  });

  it('Organize: cha hợp lệ qua strict + tier1', () => {
    const payload = {
      KEYVALUE: 'org1',
      entity: { ...ORGANIZE_ENTITY, ParentId: 'org0' },
    };
    expect(validateCoreSubmitStrict('Organize_SubmitForm', payload)).toBeNull();
    expect(validateOrganizeSubmit(payload)).toBeNull();
  });

  it('Department: ID/KEYVALUE tự-làm-cha bị chặn ở strict, cha hợp lệ/rỗng qua', () => {
    for (const payload of [
      { ID: 'dept1', entity: { Name: 'Khoa A', Code: 'K01', py: 'KA', mzzybz: '0', ParentId: 'dept1' } },
      { KEYVALUE: 'dept1', entity: { Id: 'dept1', ParentId: ' dept1 ' } },
    ]) {
      expect(validateCoreSubmitStrict('Department_SubmitForm', payload)).toBe(
        'Trường Khoa cha không hợp lệ',
      );
    }
    const valid = {
      keyValue: 'dept1',
      entity: { Name: 'Khoa A', Code: 'K01', py: 'KA', mzzybz: '0', ParentId: 'dept0' },
    };
    expect(validateCoreSubmitStrict('Department_SubmitForm', valid)).toBeNull();
    expect(validateDepartmentSubmit(valid)).toBeNull();
    const root = {
      keyValue: 'dept1',
      entity: { Name: 'Khoa A', Code: 'K01', py: 'KA', mzzybz: '0', ParentId: '' },
    };
    expect(validateCoreSubmitStrict('Department_SubmitForm', root)).toBeNull();
    expect(validateDepartmentSubmit(root)).toBeNull();
  });

  it('core tree còn lại: ItemsData/AntibioticType/ChargeCategory tự-trỏ chặn ở strict', () => {
    expect(
      validateCoreSubmitStrict('ItemsData_SubmitForm', {
        keyValue: 'item1',
        entity: { Name: 'Mục', Code: 'M1', ItemId: 'type1', ParentId: 'item1' },
      }),
    ).toBe('Trường Mục cha không hợp lệ');
    expect(
      validateCoreSubmitStrict('AntibioticType_SubmitForm_AntibioticType', {
        keyValue: 'ab1',
        entity: { typeName: 'Nhóm', typelevel: '2', parentId: 'ab1' },
      }),
    ).toBe('Trường Nhóm lớn không hợp lệ');
    // Khóa chuỗi số/id: tier1 guard đã chuẩn hóa nên chỉ khóa
    // lại ở strict cho đồng nhất, cha khác/rỗng vẫn qua.
    expect(
      validateCoreSubmitStrict('ChargeCategory_SubmitForm', {
        id: '5',
        entity: { dlmc: 'Nhóm', dlCode: 'N1', ParentId: 5 },
      }),
    ).toBe('Trường Nhóm lớn cấp trên không hợp lệ');
    expect(
      validateCoreSubmitStrict('ChargeCategory_SubmitForm', {
        id: '5',
        entity: { dlmc: 'Nhóm', dlCode: 'N1', ParentId: 0 },
      }),
    ).toBeNull();
    expect(
      validateCoreSubmitStrict('ItemsData_SubmitForm', {
        entity: { Name: 'Mục', Code: 'M1', ItemId: 'type1', ParentId: 'item0' },
      }),
    ).toBeNull();
  });

  it('catalog tree: ItemsType/SysChargeClassification tự-trỏ chặn ở strict', () => {
    expect(
      validateCatalogSubmitStrict('ItemsType_SubmitForm', {
        KEYWORD: 'type1',
        entity: { Name: 'Loại', Code: 'L1', ParentId: 'type1' },
      }),
    ).toBe('Trường Cấp trên không hợp lệ');
    // ParentId chuỗi số có số 0 dẫn đầu vẫn là chính nó.
    expect(
      validateCatalogSubmitStrict('SysChargeClassification_SubmitForm', {
        keyValue: 7,
        entity: { flCode: 'F1', flmc: 'Phí', ParentId: '07' },
      }),
    ).toBe('Trường Phân loại cấp trên không hợp lệ');
    expect(
      validateCatalogSubmitStrict('SysChargeClassification_SubmitForm', {
        keyValue: 7,
        entity: { flCode: 'F1', flmc: 'Phí', ParentId: '3' },
      }),
    ).toBeNull();
    expect(
      validateCatalogSubmitStrict('ItemsType_SubmitForm', {
        keyValue: 'type1',
        entity: { Name: 'Loại', Code: 'L1', ParentId: '' },
      }),
    ).toBeNull();
  });

  it('docs validation-audit ghi mục dot-2647 review116', () => {
    const doc = readFileSync(
      join(appRoot, 'docs/validation-audit-matrix.md'),
      'utf8',
    );
    expect(doc).toContain('dot-2647 review116');
    expect(doc).toContain('selfParentField');
  });
});
