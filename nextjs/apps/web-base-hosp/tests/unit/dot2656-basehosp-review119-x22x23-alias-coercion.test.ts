import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { validateCatalogSubmitStrict } from '@/lib/catalog-submit-strict';
import { validateCoreSubmitStrict } from '@/lib/core-submit-strict';

/**
 * dot-2656 review119 slice3: X-22/X-23 alias/case/whitespace/
 * type-coercion còn sót sau strict 100/100 + dot-2647/2650/2653.
 * Audit core/catalog strict (rebuild payload allowlist) thấy:
 *
 * 1. Alias khóa có khoảng trắng/fullwidth/zero-width
 *    (' keyValue', 'ｋeyValue', 'key\u200bValue', ' zt',
 *    'ParentId ', ' CreatorCode') không khớp matchingKeys
 *    (chỉ lower-case) nên bị cắt lặng lẽ khi rebuild: sửa
 *    thành tạo mới, zt/px/parent/FK ý định mất, audit/identity
 *    alias biến mất không dấu vết. Họ strictUnknown chặn field
 *    lạ nhưng họ còn lại không; tier1 phía sau chỉ thấy payload
 *    đã cắt nên không cứu được.
 * 2. Khóa sửa chuỗi + ParentId text nhận whitespace nội bộ/
 *    phẩy/control/zero-width và placeholder '&nbsp;' (chỉ
 *    Organize tier1 chặn nbsp) thành FK/identity rác; tiền lệ
 *    relation/delete-form dot-2601 đã chặn dạng này.
 * 3. boolcode (Gender/LanguageType) nhận mọi chuỗi ('yes'/
 *    '2', Gender cả 'en') và code enum nhận số thập phân/
 *    mũ (0.5, 1e21 -> '1e+21') ép chuỗi lặng lẽ; tier1 chặn
 *    phía sau nhưng strict cho qua.
 *
 * Giá trị hợp lệ giữ nguyên: alias khác hoa/thường thật,
 * audit đúng tên bị cắt như cũ, khóa/parent mã không trắng,
 * Gender true/false, LanguageType true/false/en, code số
 * nguyên/chuỗi. Required/tồn tại thật vẫn tier1/backend/DB.
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');

describe('dot-2656 review119 X-22/X-23 alias/coercion', () => {
  it('core: alias khóa padded/fullwidth/zero-width bị chặn, không sửa-thành-tạo', () => {
    for (const alias of [' keyValue', 'keyValue ', 'ｋeyValue', 'key\u200bValue']) {
      expect(
        validateCoreSubmitStrict('Organize_SubmitForm', {
          [alias]: 'org-1',
          entity: { Name: 'Cơ sở' },
        }),
      ).not.toBeNull();
    }
    // Alias padded cạnh khóa thật lệch giá trị: mơ hồ, chặn.
    expect(
      validateCoreSubmitStrict('Organize_SubmitForm', {
        keyValue: 'org-1',
        ' keyValue': 'org-2',
        entity: { Name: 'Cơ sở' },
      }),
    ).not.toBeNull();
    // zt/parent/audit/identity alias padded trong entity + top.
    for (const entity of [
      { Name: 'Cơ sở', ' zt': '0' },
      { Name: 'Cơ sở', 'ParentId ': 'org-2' },
      { Name: 'Cơ sở', ' CreatorCode': '000000' },
    ]) {
      expect(
        validateCoreSubmitStrict('Organize_SubmitForm', { entity }),
      ).not.toBeNull();
    }
    expect(
      validateCoreSubmitStrict('Organize_SubmitForm', {
        ' OrganizeId': 'org-9',
        entity: { Name: 'Cơ sở' },
      }),
    ).not.toBeNull();
    // Hợp lệ: alias hoa/thường thật + audit đúng tên cắt như cũ.
    expect(
      validateCoreSubmitStrict('Organize_SubmitForm', {
        KEYVALUE: 'org-1',
        entity: { Name: 'Cơ sở', ParentId: 'org-2', CreatorCode: '000000' },
      }),
    ).toBeNull();
  });

  it('catalog: alias khóa/px padded bị chặn', () => {
    expect(
      validateCatalogSubmitStrict('ItemsType_SubmitForm', {
        ' keyValue': 'type-1',
        entity: { Name: 'Loại' },
      }),
    ).not.toBeNull();
    expect(
      validateCatalogSubmitStrict('ItemsType_SubmitForm', {
        entity: { Name: 'Loại', ' px': 5 },
      }),
    ).not.toBeNull();
    expect(
      validateCatalogSubmitStrict('ItemsType_SubmitForm', {
        KEYVALUE: 'type-1',
        entity: { Name: 'Loại', ParentId: 'type-2', px: 5 },
      }),
    ).toBeNull();
  });

  it('khóa/parent chuỗi whitespace/phẩy/control/nbsp bị chặn ở strict', () => {
    for (const keyValue of ['org 1', 'org,1', 'org\u200b1', 'org\n1']) {
      expect(
        validateCoreSubmitStrict('Organize_SubmitForm', {
          keyValue,
          entity: { Name: 'Cơ sở' },
        }),
      ).not.toBeNull();
    }
    for (const ParentId of ['org 2', 'org,2', '&nbsp;', '&NBSP;', 'org\u200b2']) {
      expect(
        validateCoreSubmitStrict('Department_SubmitForm', {
          entity: { Name: 'Khoa', ParentId },
        }),
      ).not.toBeNull();
      expect(
        validateCatalogSubmitStrict('ItemsType_SubmitForm', {
          entity: { Name: 'Loại', ParentId },
        }),
      ).not.toBeNull();
    }
    // Parent rỗng = gốc/xóa liên kết như cũ; mã sạch qua.
    expect(
      validateCoreSubmitStrict('Department_SubmitForm', {
        entity: { Name: 'Khoa', ParentId: '' },
      }),
    ).toBeNull();
  });

  it('boolcode/enum: chuỗi lạ + số thập phân/mũ bị chặn ở strict', () => {
    for (const Gender of ['yes', '2', 'en', 'nam']) {
      expect(
        validateCoreSubmitStrict('Staff_SubmitForm', {
          entity: { Name: 'NV', Gender },
        }),
      ).toBe('Trường Giới tính không hợp lệ');
    }
    for (const Gender of ['true', 'FALSE', true, false, '']) {
      expect(
        validateCoreSubmitStrict('Staff_SubmitForm', {
          entity: { Name: 'NV', Gender },
        }),
      ).toBeNull();
    }
    for (const LanguageType of ['yes', '2', 'vi']) {
      expect(
        validateCoreSubmitStrict('User_SubmitForm', {
          entity: { Account: 'nv1', LanguageType },
        }),
      ).toBe('Trường Ngôn ngữ không hợp lệ');
    }
    for (const LanguageType of ['true', 'false', 'en', 'EN', '']) {
      expect(
        validateCoreSubmitStrict('User_SubmitForm', {
          entity: { Account: 'nv1', LanguageType },
        }),
      ).toBeNull();
    }
    for (const mzzybz of [0.5, 1e21, Number.NaN]) {
      expect(
        validateCoreSubmitStrict('Department_SubmitForm', {
          entity: { Name: 'Khoa', mzzybz },
        }),
      ).not.toBeNull();
    }
    for (const mzzybz of [0, 1, '1', '0']) {
      expect(
        validateCoreSubmitStrict('Department_SubmitForm', {
          entity: { Name: 'Khoa', mzzybz },
        }),
      ).toBeNull();
    }
    expect(
      validateCatalogSubmitStrict('SysMedicineUsage_SubmitForm', {
        entity: { yfCode: 'UONG', yfmc: 'Uống', yplx: 0.5 },
      }),
    ).not.toBeNull();
    expect(
      validateCatalogSubmitStrict('SysMedicineUsage_SubmitForm', {
        entity: { yfCode: 'UONG', yfmc: 'Uống', yplx: 1 },
      }),
    ).toBeNull();
  });

  it('docs validation-audit ghi mục dot-2656 review119', () => {
    const doc = readFileSync(
      join(appRoot, 'docs/validation-audit-matrix.md'),
      'utf8',
    );
    expect(doc).toContain('dot-2656 review119');
  });
});
