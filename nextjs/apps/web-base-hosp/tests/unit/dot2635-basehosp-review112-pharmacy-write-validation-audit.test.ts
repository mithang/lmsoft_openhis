import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  PHARMACY_WRITE_STRICT_ACTIONS,
  validatePharmacyWriteStrict,
} from '@/lib/pharmacy-write-strict';
import { validateAntibioticTypeDelete } from '@/lib/antibiotic-type-submit';
import { validateChargeCategoryRead } from '@/lib/charge-category-read';
import {
  validateCommonLibrarySync,
  validateSysMedicineEmpowermentSubmit,
  validateSysMedicineKssSubmit,
} from '@/lib/common-library-submit';
import { validateDosageUsageSubmit } from '@/lib/dosage-tree';
import { validateSysMedicineAuthorityRelationUpdateAuthority } from '@/lib/sys-medicine-authority-submit';

/**
 * dot-2635 review112 slice3 (X-22/X-23): strict allowlist cho
 * 7 action ghi còn lại họ thuốc/ủy quyền (mẫu số con dot-2626:
 * strict riêng slice 75/100 -> 82/100, còn 18; parent union
 * 3 slice hướng 100/100). Audit gốc .NET vs BFF: CommonLibrary_
 * Sync/AntibioticType_DeleteData/ChargeCategory_UpdateZt/
 * UpdateAuthority đã strict ở tier1 (khóa lại + đóng alias khóa
 * rỗng cạnh khóa thật); SubmitUsage/Empowerment/SubmitKssForm
 * rò field lạ top/entity + alias lệch (KssForm còn entity-id
 * đơn độc giả sửa né required khi chỉ kèm audit). Validator
 * strict chạy TRƯỚC tier1 từng họ: chỉ giữ param gốc, cắt
 * audit/identity/top-level/entity lạ, alias mọi hoa/thường
 * lệch/rỗng-cạnh-thật fail-closed, required/enum/range vẫn do
 * tier1 phía sau quyết (phòng thủ 2 lớp).
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

const AUDIT = {
  CreatorCode: 'hacker',
  CreateTime: '2020-01-01',
  LastModifierCode: 'hacker',
  LastModifyTime: '2020-01-01',
  OrganizeId: 'org-khac',
  TopOrganizeId: 'top',
  userId: 'u1',
  staffId: 's1',
  isRoot: true,
};

const ACTIONS = [
  'CommonLibrary_Sync',
  'SysMedicineFormulation_SubmitUsage',
  'SysMedicine_SubmitEmpowermentPharmacyDepartment',
  'SysMedicine_SubmitKssForm',
  'AntibioticType_DeleteData',
  'ChargeCategory_UpdateZt',
  'SysMedicineAuthorityRelation_UpdateAuthority',
];

/** Payload hợp lệ đúng UI/gốc từng action. */
const VALID: Record<string, Record<string, unknown>> = {
  CommonLibrary_Sync: { Type: 'yp', idList: [1, 2] },
  SysMedicineFormulation_SubmitUsage: { jxCode: 'VIEN', yfCode: 'UONG,TIEM' },
  SysMedicine_SubmitEmpowermentPharmacyDepartment: {
    keyValue: '7',
    ypCode: 'YP1',
    p: ['KD1', 'KD2'],
  },
  SysMedicine_SubmitKssForm: {
    entity: {
      kssLevel1TypeId: '3',
      kssLevel2TypeId: '4',
      qxjb: '1',
      kp: '0',
      jlfwBegin: 0.5,
      jlfwEnd: 1,
      DDDnum: 2,
      DDDdw: 'g',
      xj: 500,
      kssjldw: 'mg',
    },
  },
  AntibioticType_DeleteData: {
    Id: 'kss-1',
    keyValue: 'kss-1',
    entity: { Id: 'kss-1' },
  },
  ChargeCategory_UpdateZt: { keyValue: 9, zt: '0' },
  SysMedicineAuthorityRelation_UpdateAuthority: {
    gh: 'NV1',
    AuthorityList: 'qx1,qx2',
  },
};

describe('dot-2635 review112 slice3 pharmacy write strict 7', () => {
  it('đúng 7 action slice3, dispatch base-bff 1 import + 1 khối if trước tier1', () => {
    expect([...PHARMACY_WRITE_STRICT_ACTIONS].sort()).toEqual(
      [...ACTIONS].sort(),
    );
    const bff = read('src/lib/base-bff.ts');
    expect(bff.match(/pharmacy-write-strict/g)).toHaveLength(2);
    expect(bff.match(/validatePharmacyWriteStrict\(/g)).toHaveLength(1);
    const strictAt = bff.indexOf(
      'validatePharmacyWriteStrict(action, payload)',
    );
    expect(strictAt).toBeGreaterThan(0);
    for (const tier1 of [
      'validateDosageUsageSubmit(payload)',
      'validateAntibioticTypeDelete(payload)',
      'validateSysMedicineAuthorityRelationUpdateAuthority(payload)',
      'validateChargeCategoryRead(action, payload)',
      'validateSysMedicineEmpowermentSubmit(payload)',
    ]) {
      expect(strictAt, tier1).toBeLessThan(bff.indexOf(tier1));
    }
    for (const action of ACTIONS) {
      expect(bff).toContain(`action === '${action}'`);
    }
  });

  it('payload hợp lệ UI qua nguyên dạng nghiệp vụ, audit/identity bị cắt mọi action', () => {
    for (const action of ACTIONS) {
      const payload: Record<string, unknown> = {
        ...structuredClone(VALID[action]),
        ...AUDIT,
      };
      const entity = payload.entity as Record<string, unknown> | undefined;
      if (entity) Object.assign(entity, AUDIT);
      expect(validatePharmacyWriteStrict(action, payload), action).toBeNull();
      const outEntity = payload.entity as
        | Record<string, unknown>
        | undefined;
      for (const k of Object.keys(AUDIT)) {
        expect(payload, `${action} ${k}`).not.toHaveProperty(k);
        if (outEntity) {
          expect(outEntity, `${action} entity.${k}`).not.toHaveProperty(k);
        }
      }
    }
    // Dạng chuẩn hóa giữ đúng tier1/UI: Sync idList số, Usage csv,
    // Empowerment keyValue số + p, Kss entity số/enum chuỗi,
    // Delete Id/keyValue/entity, UpdateZt dlId, Authority csv.
    const sync: Record<string, unknown> = { Type: 'sfdl', idList: ['3', 4] };
    expect(validatePharmacyWriteStrict('CommonLibrary_Sync', sync)).toBeNull();
    expect(sync).toEqual({ Type: 'sfdl', idList: [3, 4] });
    const usage: Record<string, unknown> = {
      jxCode: ' VIEN ',
      yfCodeList: ['UONG', 'TIEM'],
    };
    expect(
      validatePharmacyWriteStrict(
        'SysMedicineFormulation_SubmitUsage',
        usage,
      ),
    ).toBeNull();
    expect(usage).toEqual({ jxCode: 'VIEN', yfCode: 'UONG,TIEM' });
    const emp: Record<string, unknown> = {
      keyValue: 7,
      ypCode: ' YP1 ',
      yfbmList: ['KD1'],
    };
    expect(
      validatePharmacyWriteStrict(
        'SysMedicine_SubmitEmpowermentPharmacyDepartment',
        emp,
      ),
    ).toBeNull();
    expect(emp).toEqual({ keyValue: 7, ypCode: 'YP1', p: ['KD1'] });
    const zt: Record<string, unknown> = { dlId: '9', zt: 1, orgScope: '*' };
    expect(
      validatePharmacyWriteStrict('ChargeCategory_UpdateZt', zt),
    ).toBeNull();
    expect(zt).toEqual({ dlId: 9, zt: '1', orgScope: '*' });
  });

  it('chuỗi strict -> tier1: payload hợp lệ qua cả hai lớp', () => {
    const tier1: Record<
      string,
      (payload: Record<string, unknown>) => string | null
    > = {
      CommonLibrary_Sync: validateCommonLibrarySync,
      SysMedicineFormulation_SubmitUsage: validateDosageUsageSubmit,
      SysMedicine_SubmitEmpowermentPharmacyDepartment:
        validateSysMedicineEmpowermentSubmit,
      SysMedicine_SubmitKssForm: validateSysMedicineKssSubmit,
      AntibioticType_DeleteData: validateAntibioticTypeDelete,
      ChargeCategory_UpdateZt: (p) =>
        validateChargeCategoryRead('ChargeCategory_UpdateZt', p),
      SysMedicineAuthorityRelation_UpdateAuthority:
        validateSysMedicineAuthorityRelationUpdateAuthority,
    };
    for (const action of ACTIONS) {
      const payload = structuredClone(VALID[action]);
      expect(validatePharmacyWriteStrict(action, payload), action).toBeNull();
      expect(tier1[action](payload), `${action} tier1`).toBeNull();
    }
    // KssForm sửa entity.Id đơn độc (UI) qua cả hai lớp.
    const kssEdit: Record<string, unknown> = {
      entity: { Id: '5', kssLevel1TypeId: '3', qxjb: '2' },
    };
    expect(
      validatePharmacyWriteStrict('SysMedicine_SubmitKssForm', kssEdit),
    ).toBeNull();
    expect(validateSysMedicineKssSubmit(kssEdit)).toBeNull();
  });

  it('field lạ top/entity: họ cắt thì cắt sạch, họ tier1 chặn thì giữ chặn', () => {
    // Cắt: SubmitUsage/Empowerment/SubmitKssForm/UpdateZt.
    const usage: Record<string, unknown> = {
      jxCode: 'VIEN',
      yfCode: '',
      entity: { CreatorCode: 'hacker' },
      fieldLa: 'x',
    };
    expect(
      validatePharmacyWriteStrict(
        'SysMedicineFormulation_SubmitUsage',
        usage,
      ),
    ).toBeNull();
    expect(usage).toEqual({ jxCode: 'VIEN', yfCode: '' });
    const emp: Record<string, unknown> = {
      ...structuredClone(VALID.SysMedicine_SubmitEmpowermentPharmacyDepartment),
      entity: { ypId: 999 },
      fieldLa: [{ CreatorCode: 'hacker' }],
    };
    expect(
      validatePharmacyWriteStrict(
        'SysMedicine_SubmitEmpowermentPharmacyDepartment',
        emp,
      ),
    ).toBeNull();
    expect(Object.keys(emp).sort()).toEqual(['keyValue', 'p', 'ypCode']);
    const kss: Record<string, unknown> = {
      fieldLa: 'x',
      entity: {
        ...(VALID.SysMedicine_SubmitKssForm.entity as object),
        zt: '0',
        fieldLa: 'x',
        nestedLa: { CreatorCode: 'hacker' },
      },
    };
    expect(
      validatePharmacyWriteStrict('SysMedicine_SubmitKssForm', kss),
    ).toBeNull();
    expect(Object.keys(kss)).toEqual(['entity']);
    const kssEntity = kss.entity as Record<string, unknown>;
    expect(kssEntity).not.toHaveProperty('zt');
    expect(kssEntity).not.toHaveProperty('fieldLa');
    expect(kssEntity).not.toHaveProperty('nestedLa');
    const zt: Record<string, unknown> = {
      dlId: 9,
      zt: '1',
      entity: { dlmc: 'lạ' },
      fieldLa: 'x',
    };
    expect(
      validatePharmacyWriteStrict('ChargeCategory_UpdateZt', zt),
    ).toBeNull();
    expect(zt).toEqual({ dlId: 9, zt: '1' });
    // Chặn như tier1 đã khóa: Sync/DeleteData/UpdateAuthority.
    for (const action of [
      'CommonLibrary_Sync',
      'AntibioticType_DeleteData',
      'SysMedicineAuthorityRelation_UpdateAuthority',
    ]) {
      expect(
        validatePharmacyWriteStrict(action, {
          ...structuredClone(VALID[action]),
          fieldLa: 'x',
        }),
        `${action} top-la`,
      ).not.toBeNull();
    }
    expect(
      validatePharmacyWriteStrict('AntibioticType_DeleteData', {
        Id: 'kss-1',
        entity: { Id: 'kss-1', typeName: 'lạ' },
      }),
    ).not.toBeNull();
  });

  it('alias lệch/rỗng cạnh giá trị thật fail-closed mọi action', () => {
    const cases: Array<[string, Record<string, unknown>]> = [
      ['CommonLibrary_Sync', { Type: 'yp', TYPE: 'sfdl', idList: [1] }],
      ['CommonLibrary_Sync', { Type: 'yp', idList: [1], IDLIST: [2] }],
      [
        'SysMedicineFormulation_SubmitUsage',
        { jxCode: 'VIEN', JXCODE: 'TIEM', yfCode: 'UONG' },
      ],
      [
        'SysMedicineFormulation_SubmitUsage',
        { jxCode: 'VIEN', yfCode: 'UONG', yfCodeList: ['TIEM'] },
      ],
      [
        'SysMedicine_SubmitEmpowermentPharmacyDepartment',
        { keyValue: 7, KEYVALUE: 8, ypCode: 'YP1', p: ['KD1'] },
      ],
      [
        'SysMedicine_SubmitEmpowermentPharmacyDepartment',
        { keyValue: 7, id: 8, ypCode: 'YP1', p: ['KD1'] },
      ],
      [
        'SysMedicine_SubmitEmpowermentPharmacyDepartment',
        { keyValue: 7, ypCode: 'YP1', p: ['KD1'], yfbmList: ['KD2'] },
      ],
      [
        'SysMedicine_SubmitKssForm',
        { entity: { kssLevel1TypeId: '3', KSSLEVEL1TYPEID: '4' } },
      ],
      [
        'SysMedicine_SubmitKssForm',
        { keyValue: 5, entity: { Id: 6, kssLevel1TypeId: '3' } },
      ],
      [
        'SysMedicine_SubmitKssForm',
        { keyValue: '', id: 5, entity: { kssLevel1TypeId: '3' } },
      ],
      ['AntibioticType_DeleteData', { Id: 'a', keyValue: 'b' }],
      ['AntibioticType_DeleteData', { Id: '', keyValue: 'a' }],
      ['AntibioticType_DeleteData', { Id: 'a', entity: { Id: 'b' } }],
      ['ChargeCategory_UpdateZt', { dlId: 9, keyValue: 10, zt: '1' }],
      ['ChargeCategory_UpdateZt', { dlId: '', keyValue: 9, zt: '1' }],
      ['ChargeCategory_UpdateZt', { dlId: 9, id: 10, zt: '1' }],
      ['ChargeCategory_UpdateZt', { dlId: 9, zt: '1', ZT: '0' }],
      [
        'SysMedicineAuthorityRelation_UpdateAuthority',
        { gh: 'NV1', GH: 'NV2', AuthorityList: 'qx1' },
      ],
      [
        'SysMedicineAuthorityRelation_UpdateAuthority',
        { gh: 'NV1', AuthorityList: 'qx1', authoritylist: 'qx2' },
      ],
    ];
    for (const [action, payload] of cases) {
      expect(
        validatePharmacyWriteStrict(action, payload),
        `${action} ${JSON.stringify(payload)}`,
      ).not.toBeNull();
    }
    // Alias khớp giá trị đã chuẩn hóa thì gộp một khóa canonical.
    const kss: Record<string, unknown> = {
      entity: { kssLevel1TypeId: '3', KSSLEVEL1TYPEID: 3, qxjb: '1', QXJB: 1 },
    };
    expect(
      validatePharmacyWriteStrict('SysMedicine_SubmitKssForm', kss),
    ).toBeNull();
    expect(kss.entity).toEqual({ kssLevel1TypeId: 3, qxjb: '1' });
  });

  it('KssForm: sửa entity.Id đơn độc hợp lệ UI, sửa chỉ audit/field lạ chặn, entity phẳng/list chặn', () => {
    const edit: Record<string, unknown> = {
      entity: { Id: '5', kssLevel1TypeId: '3', qxjb: '2' },
    };
    expect(
      validatePharmacyWriteStrict('SysMedicine_SubmitKssForm', edit),
    ).toBeNull();
    expect(edit.entity).toEqual({ Id: 5, kssLevel1TypeId: 3, qxjb: '2' });
    expect(
      validatePharmacyWriteStrict('SysMedicine_SubmitKssForm', {
        entity: { Id: 5, ...AUDIT, fieldLa: 'x' },
      }),
    ).not.toBeNull();
    expect(
      validatePharmacyWriteStrict('SysMedicine_SubmitKssForm', {
        entity: [{ kssLevel1TypeId: '3' }],
      }),
    ).not.toBeNull();
    expect(
      validatePharmacyWriteStrict('SysMedicine_SubmitKssForm', {
        kssLevel1TypeId: '3',
      }),
    ).not.toBeNull();
    // Optional rỗng explicit bỏ như tier1, required rỗng chặn.
    const opt: Record<string, unknown> = {
      entity: { kssLevel1TypeId: '3', kssLevel2TypeId: '', DDDdw: '' },
    };
    expect(
      validatePharmacyWriteStrict('SysMedicine_SubmitKssForm', opt),
    ).toBeNull();
    expect(opt.entity).toEqual({ kssLevel1TypeId: 3 });
    expect(
      validatePharmacyWriteStrict('SysMedicine_SubmitKssForm', {
        entity: { kssLevel1TypeId: '' },
      }),
    ).not.toBeNull();
  });

  it('xóa hết chủ đích giữ nguyên: yfCode/AuthorityList rỗng tường minh qua, vắng mặt chặn', () => {
    const usage: Record<string, unknown> = { jxCode: 'VIEN', yfCode: '' };
    expect(
      validatePharmacyWriteStrict(
        'SysMedicineFormulation_SubmitUsage',
        usage,
      ),
    ).toBeNull();
    expect(usage.yfCode).toBe('');
    expect(
      validatePharmacyWriteStrict('SysMedicineFormulation_SubmitUsage', {
        jxCode: 'VIEN',
      }),
    ).not.toBeNull();
    const auth: Record<string, unknown> = { gh: 'NV1', AuthorityList: '' };
    expect(
      validatePharmacyWriteStrict(
        'SysMedicineAuthorityRelation_UpdateAuthority',
        auth,
      ),
    ).toBeNull();
    expect(auth.AuthorityList).toBe('');
    expect(
      validatePharmacyWriteStrict(
        'SysMedicineAuthorityRelation_UpdateAuthority',
        { gh: 'NV1' },
      ),
    ).not.toBeNull();
    // Empowerment p rỗng vẫn chặn như tier1 (Success giả gốc).
    expect(
      validatePharmacyWriteStrict(
        'SysMedicine_SubmitEmpowermentPharmacyDepartment',
        { keyValue: 7, ypCode: 'YP1', p: [] },
      ),
    ).not.toBeNull();
  });
});
