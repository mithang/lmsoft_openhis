import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { validateDutyAuditWrite } from '@/lib/duty-audit-submit';
import { validatePharmacyWindowAuditWrite } from '@/lib/pharmacy-window-audit-submit';
import { validateProductCrkfsAuditWrite } from '@/lib/product-crkfs-audit-submit';
import { validateProductTypeAuditWrite } from '@/lib/product-type-audit-submit';
import { validateProductUnitAuditWrite } from '@/lib/product-unit-audit-submit';
import { validateRelationDeleteExportStrict } from '@/lib/relation-delete-export-strict';
import { validateRelationProjectStrict } from '@/lib/relation-project-strict';
import { validateSysChargeItemAuditWrite } from '@/lib/sys-charge-item-audit-submit';
import { validateSysGlobalConfigAuditWrite } from '@/lib/sys-global-config-audit-submit';
import { validateWardAuditWrite } from '@/lib/ward-audit-submit';

/**
 * dot-2659 review120 slice3: X-22/X-23 residual dot-2656 —
 * họ audit-submit/relation chưa áp guard alias padded/
 * fullwidth/zero-width. matchingKeys chỉ lower-case nên
 * ' keyValue'/'ｋeyValue'/' zt'/' CreatorCode' bị cắt lặng
 * lẽ khi rebuild allowlist: sửa thành tạo mới, zt/parent/
 * FK ý định mất, audit alias biến mất; tier1 phía sau chỉ
 * thấy payload đã cắt. Relation: alias padded cạnh khóa
 * thật lệch giá trị bị cắt (mơ hồ đích xóa/gán), mã liên
 * kết số thập phân/mũ/âm ép chuỗi thành FK không thể tồn
 * tại. Khóa sửa chuỗi họ audit nhận whitespace nội bộ/
 * phẩy/control/zero-width (core/catalog đã chặn dot-2656).
 *
 * Hợp lệ giữ nguyên: alias hoa/thường thật, audit đúng tên
 * cắt như cũ, khóa mã sạch, list mã sạch/số nguyên.
 * Required/tồn tại thật vẫn tier1/backend/DB.
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');

describe('dot-2659 review120 X-22/X-23 alias họ còn lại', () => {
  it('audit-submit: alias khóa padded/fullwidth/zero-width bị chặn', () => {
    const cases: Array<
      [(p: Record<string, unknown>) => string | null, Record<string, unknown>]
    > = [
      [validateDutyAuditWrite, { entity: { Name: 'CV', Code: 'CV1' } }],
      [validateProductUnitAuditWrite, { entity: { name: 'ĐV' } }],
      [validateProductTypeAuditWrite, { entity: { name: 'Loại' } }],
      [
        validateProductCrkfsAuditWrite,
        { entity: { crkbz: '1', crkfsmc: 'Nhập' } },
      ],
      [
        validateSysGlobalConfigAuditWrite,
        { entity: { Name: 'C', Code: 'C1', Value: 'v' } },
      ],
      [
        validateWardAuditWrite,
        { entity: { bqmc: 'Khu', bqCode: 'K1', py: 'K' } },
      ],
      [
        validatePharmacyWindowAuditWrite,
        { entity: { yfckmc: 'Cửa', yfckCode: 'CK1' } },
      ],
    ];
    for (const [validate, valid] of cases) {
      expect(validate(structuredClone(valid))).toBeNull();
      for (const alias of [' keyValue', 'ｋeyValue', 'key\u200bValue']) {
        expect(
          validate({ ...structuredClone(valid), [alias]: 'x-1' }),
        ).not.toBeNull();
      }
      // zt/audit alias padded trong entity: ý định mất lặng.
      const entity = {
        ...(valid.entity as Record<string, unknown>),
        ' zt': '0',
      };
      expect(validate({ entity })).not.toBeNull();
      const auditEntity = {
        ...(valid.entity as Record<string, unknown>),
        ' CreatorCode': '000000',
      };
      expect(validate({ entity: auditEntity })).not.toBeNull();
      // Audit đúng tên + alias hoa/thường thật qua/cắt như cũ.
      const okEntity = {
        ...(valid.entity as Record<string, unknown>),
        CreatorCode: '000000',
      };
      expect(validate({ entity: okEntity })).toBeNull();
    }
    // ParentId padded họ tree ProductType.
    expect(
      validateProductTypeAuditWrite({
        entity: { name: 'Loại', ' parentId': 'type-2' },
      }),
    ).not.toBeNull();
    expect(
      validateProductTypeAuditWrite({
        KEYVALUE: 'type-1',
        entity: { name: 'Loại', ParentId: 'type-2' },
      }),
    ).toBeNull();
  });

  it('audit-submit: khóa sửa chuỗi whitespace/phẩy/control bị chặn', () => {
    for (const keyValue of ['a b', 'a,b', 'a\u200bb', 'a\nb', '&nbsp;']) {
      expect(
        validateProductUnitAuditWrite({
          keyValue,
          entity: { name: 'ĐV' },
        }),
      ).not.toBeNull();
      expect(
        validateDutyAuditWrite({
          keyValue,
          entity: { Name: 'CV', Code: 'CV1' },
        }),
      ).not.toBeNull();
    }
    expect(
      validateProductUnitAuditWrite({
        keyValue: 'unit-1',
        entity: { name: 'ĐV', Id: 'unit-1' },
      }),
    ).toBeNull();
  });

  it('sys-charge-item: alias padded khóa/zt/list/row bị chặn', () => {
    expect(
      validateSysChargeItemAuditWrite('SysChargeItem_UpdateZt', {
        sfxmId: 7,
        zt: '1',
        ' sfxmId': 9,
      }),
    ).not.toBeNull();
    expect(
      validateSysChargeItemAuditWrite('SysChargeItem_UpdateZt', {
        sfxmId: 7,
        ' zt': '0',
        zt: '1',
      }),
    ).not.toBeNull();
    expect(
      validateSysChargeItemAuditWrite('SysChargeItem_UpdateZt', {
        SFXMID: 7,
        zt: '1',
        CreatorCode: '000000',
      }),
    ).toBeNull();
    const row = { xzId: 'BHYT', xzmc: 'BHYT', zfbl: 0, fyxe: 100, cxbl: 0 };
    expect(
      validateSysChargeItemAuditWrite('SysChargeItem_SaveYbblValue', {
        xmbm: 'XM1',
        xmmc: 'Mục',
        entityList: [{ ...row, ' xzId': 'DV' }],
      }),
    ).not.toBeNull();
    expect(
      validateSysChargeItemAuditWrite('SysChargeItem_SaveYbblValue', {
        xmbm: 'XM1',
        xmmc: 'Mục',
        ' entityList': [row],
        entityList: [row],
      }),
    ).not.toBeNull();
    expect(
      validateSysChargeItemAuditWrite('SysChargeItem_SaveYbblValue', {
        xmbm: 'XM1',
        xmmc: 'Mục',
        entityList: [row],
      }),
    ).toBeNull();
  });

  it('relation: alias padded cạnh khóa/list thật + mã số không thể tồn tại', () => {
    expect(
      validateRelationDeleteExportStrict('Staff_UpdateStaffDuty', {
        keyValue: 'nv1',
        ' keyValue': 'nv2',
        dutyList: 'CV1',
      }),
    ).not.toBeNull();
    expect(
      validateRelationDeleteExportStrict('Staff_UpdateStaffDuty', {
        keyValue: 'nv1',
        ' dutyList': 'CV2',
        dutyList: 'CV1',
      }),
    ).not.toBeNull();
    expect(
      validateRelationDeleteExportStrict('SysMedicineUsage_DeleteForm', {
        keyValue: 7,
        entity: { yfId: 7, ' yfId': 9 },
      }),
    ).not.toBeNull();
    expect(
      validateRelationDeleteExportStrict('Staff_OutpatientExport', {
        keyword: 'a',
        ' keyword': 'b',
      }),
    ).not.toBeNull();
    // Mã liên kết số thập phân/mũ/âm/không hữu hạn: FK rác.
    for (const item of [0.5, 1e21, -5, Number.NaN]) {
      expect(
        validateRelationDeleteExportStrict('Staff_UpdateStaffDuty', {
          keyValue: 'nv1',
          dutyList: [item],
        }),
      ).not.toBeNull();
    }
    for (const item of ['CV 1', 'CV\u200b1']) {
      expect(
        validateRelationDeleteExportStrict('Staff_UpdateStaffDuty', {
          keyValue: 'nv1',
          dutyList: [item],
        }),
      ).not.toBeNull();
    }
    expect(
      validateRelationDeleteExportStrict('Staff_UpdateStaffDuty', {
        KEYVALUE: 'nv1',
        dutyList: ['CV1', 7],
      }),
    ).toBeNull();
  });

  it('relation-project: alias padded bị chặn, không chạm personal-password', () => {
    expect(
      validateRelationProjectStrict('User_UpdateUserRole', {
        keyValue: 'nv1',
        ' keyValue': 'nv2',
        roleList: 'R1',
      }),
    ).not.toBeNull();
    expect(
      validateRelationProjectStrict('Role_SubmitRoleUser', {
        roleId: 'R1',
        userList: [{ First: 'nv1', Second: 'org1', ' First': 'nv2' }],
      }),
    ).not.toBeNull();
    expect(
      validateRelationProjectStrict('Project_InsertMl', {
        kmdm: 'KM1',
        entity: { kmdm: 'KM1', ' sjkmdm': 'KM0' },
      }),
    ).not.toBeNull();
    expect(
      validateRelationProjectStrict('User_UpdateUserRole', {
        KEYVALUE: 'nv1',
        roleList: 'R1',
      }),
    ).toBeNull();
  });

  it('docs validation-audit ghi mục dot-2659 review120', () => {
    const doc = readFileSync(
      join(appRoot, 'docs/validation-audit-matrix.md'),
      'utf8',
    );
    expect(doc).toContain('dot-2659 review120');
  });
});
