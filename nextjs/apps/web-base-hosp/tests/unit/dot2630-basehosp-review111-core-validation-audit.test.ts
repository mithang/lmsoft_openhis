import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  CORE_STRICT_ACTIONS,
  validateCoreSubmitStrict,
} from '@/lib/core-submit-strict';

/**
 * dot-2630 review111 slice1: X-22/X-23 strict bulk 21 SubmitForm
 * còn lại của mẫu số con dot-2626 (strict 54/100 -> 75/100,
 * SubmitForm 27/48 -> 48/48, còn 25 action = 3 DeleteForm + 22
 * khác) — allowlist field form thật (UI BaseCrudClient/custom
 * client + validator tầng một từng họ), cắt audit/identity/
 * top-level/entity lạ, alias lệch fail-closed, entity-id chỉ
 * kèm sửa khớp khóa, sửa chỉ audit/field lạ chặn; top-level
 * nghiệp vụ gốc (permissionIds/dutyList/asLoginUser/p/
 * yfbmList/ypCode) và logOnEntity.UserPassword giữ nguyên cho
 * validator tầng một phía sau trong dispatch quyết định.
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

/** Payload tạo mới hợp lệ tối thiểu từng action (field form thật). */
const CREATE: Record<string, Record<string, unknown>> = {
  Organize_SubmitForm: {
    ParentId: 'org-cha', Name: 'Bệnh viện', Code: 'BV1',
    CategoryCode: '1', TelePhone: '0900', Address: 'Hà Nội', zt: '1',
  },
  Department_SubmitForm: {
    Name: 'Khoa Nội', Code: 'KN', py: 'KN', mzzybz: '1', zt: '1',
  },
  Staff_SubmitForm: {
    Name: 'Nguyễn Văn A', gh: 'NV1', py: 'NVA', zjlx: '1',
    Gender: 'true', zt: '1',
  },
  Role_SubmitForm: { Name: 'Bác sĩ', Code: 'BS', zt: 'true' },
  User_SubmitForm: { Account: 'bs01', px: 1, zt: '1' },
  Module_SubmitForm: { Name: 'Menu', Target: 'iframe', zt: '1' },
  ModuleButton_SubmitForm: {
    ModuleId: 'm1', Name: 'Thêm', Code: 'add', zt: 'true',
  },
  Application_SubmitForm: { Name: 'HIS', Host: 'http://127.0.0.1/', zt: '1' },
  ItemsData_SubmitForm: {
    Name: 'Mục', Code: 'M1', ItemId: 'loai1', zt: '1',
  },
  Registor_SubmitForm: {
    RegName: 'Đăng ký', RegCode: 'DK1', AuthorizedLev: '1',
    AuthorizedPeriod: '0', py: 'DK', zt: '1',
  },
  SysMedicine_SubmitForm: {
    ypmc: 'Paracetamol', py: 'P', dlCode: '01', ypCode: 'YP1',
    ypgg: '500mg', jldw: 'viên', jl: '1', ybbz: '1', zfxz: '1',
    lsj: '1000', zycldw: 'viên', mzcldw: 'viên', bzdw: 'hộp',
    jzlx: '1', jybz: '1', jx: 'VIEN', isKss: '0', kssId: '',
    zycls: 1, mzcls: 1, bzs: 10, zt: '1',
  },
  MedicineSupplier_SubmitForm: {
    gysmc: 'NCC', gysCode: 'N1', Dz: 'Hà Nội', Lxdh: '0900',
    py: 'N', zt: '1',
  },
  PharmacyDepartment_OpenMedicineSubmitForm: {
    yfbmCode: 'KD1', dlCode: '01', zt: '1',
  },
  PharmacyDepartment_SubmitForm: {
    yfbmmc: 'Khoa dược', yfbmCode: 'KD1', ksCode: 'KD', py: 'KD',
    yjbmjb: '1', mzzybz: '0', zt: '1',
  },
  AntibioticType_SubmitForm_AntibioticType: {
    typeName: 'Nhóm lớn', typelevel: '1', qxjb: '0',
    qxjbmc: 'Thuốc dùng không hạn chế', parentId: '', zt: '1',
  },
  ChargeCategory_SubmitForm: {
    dlmc: 'Nhóm phí', dlCode: '01', py: 'N', dllb: '1',
    fjCode: '1001', mzzybz: '0', sn: 0, ParentId: 0, zt: '1',
  },
  SysChargeItem_SubmitForm: {
    sfxmmc: 'Khám', sfxmCode: 'K1', py: 'K', zfxz: '1', jjcl: '1',
    dj: '50000', dw: 'lần', sfdlCode: '01', ybbz: '1', mzzybz: '0',
    zt: '1',
  },
  SysMedicineAuthority_SubmitForm: {
    qxCode: 'QX1', qxmc: 'Quyền', rel_lxcode: '1', rel_value: '9',
    rel_lxywcode: 'tsypbz', rel_lxywdesc: 'Thuốc đặc biệt', zt: '1',
  },
  RehabChargeClassification_SubmitForm: {
    Name: 'Phân loại', Code: 'PL1', py: 'PL', zt: '1',
  },
  RehabChargeItem_SubmitForm: {
    Name: 'Hạng mục', Code: 'HM1', py: 'HM', sfflCode: 'PL1',
    CollectionMethod: '1', zt: '1',
  },
  RehabChargeItemComparison_SubmitForm: {
    kfsfxmCode: 'HM1', xtsfxmCode: 'K1', zt: '1',
  },
};

const ID_FIELD: Record<string, string> = {
  Organize_SubmitForm: 'Id',
  Department_SubmitForm: 'Id',
  Staff_SubmitForm: 'Id',
  Role_SubmitForm: 'Id',
  User_SubmitForm: 'Id',
  Module_SubmitForm: 'Id',
  ModuleButton_SubmitForm: 'Id',
  Application_SubmitForm: 'Id',
  ItemsData_SubmitForm: 'Id',
  Registor_SubmitForm: 'Id',
  SysMedicine_SubmitForm: 'ypId',
  MedicineSupplier_SubmitForm: 'gysId',
  PharmacyDepartment_OpenMedicineSubmitForm: 'Id',
  PharmacyDepartment_SubmitForm: 'yfbmId',
  AntibioticType_SubmitForm_AntibioticType: 'Id',
  ChargeCategory_SubmitForm: 'dlId',
  SysChargeItem_SubmitForm: 'sfxmId',
  SysMedicineAuthority_SubmitForm: 'qxId',
  RehabChargeClassification_SubmitForm: 'sfflId',
  RehabChargeItem_SubmitForm: 'sfxmId',
  RehabChargeItemComparison_SubmitForm: 'sfxmdzId',
};

const INT_KEY = new Set([
  'SysMedicine_SubmitForm',
  'MedicineSupplier_SubmitForm',
  'PharmacyDepartment_SubmitForm',
  'ChargeCategory_SubmitForm',
  'SysChargeItem_SubmitForm',
]);

/** Top-level nghiệp vụ gốc đi kèm từng action (giữ nguyên). */
const TOP: Record<string, Record<string, unknown>> = {
  Staff_SubmitForm: { asLoginUser: '1', dutyList: 'D1,D2' },
  Role_SubmitForm: { permissionIds: 'p1,p2' },
  User_SubmitForm: { logOnEntity: { UserPassword: ' mat khau 1 ' } },
  SysMedicine_SubmitForm: { ypCode: 'YP1', p: ['KD1'] },
};

describe('dot-2630 review111 core SubmitForm strict bulk 21', () => {
  it('bulk đúng 21 action, dispatch base-bff 1 import + 1 khối if trước tier1', () => {
    expect(CORE_STRICT_ACTIONS).toHaveLength(21);
    expect(Object.keys(CREATE).sort()).toEqual(
      [...CORE_STRICT_ACTIONS].sort(),
    );
    const bff = read('src/lib/base-bff.ts');
    // dot-2637: union review112 thêm 1 comment nhắc lib (3 lần
    // nhắc), vẫn đúng 1 import + 1 lời gọi dispatch dưới đây.
    expect(bff.match(/core-submit-strict/g)).toHaveLength(3);
    expect(bff.match(/validateCoreSubmitStrict\(/g)).toHaveLength(1);
    const strictAt = bff.indexOf('validateCoreSubmitStrict(action, payload)');
    expect(strictAt).toBeGreaterThan(0);
    // Trước validator tầng một của họ đầu/cuối trong bulk.
    for (const tier1 of [
      'validateOpenMedicineSubmit(payload)',
      'validateOrganizeSubmit(payload)',
      'validateSysMedicineAuthoritySubmit(payload)',
    ]) {
      expect(strictAt).toBeLessThan(bff.indexOf(tier1));
    }
    for (const action of CORE_STRICT_ACTIONS) {
      expect(bff).toContain(`action === '${action}'`);
    }
  });

  it('tạo mới hợp lệ qua, audit/identity/top-level/entity lạ bị cắt mọi action', () => {
    for (const action of CORE_STRICT_ACTIONS) {
      const strictUnknown = [
        'AntibioticType_SubmitForm_AntibioticType',
        'Role_SubmitForm',
      ].includes(action);
      const payload: Record<string, unknown> = {
        ...AUDIT,
        scopeOrganizeId: 'org-khac',
        // Họ strictUnknown chặn top lạ thay vì cắt (kiểm riêng dưới).
        ...(strictUnknown ? {} : { entityList: [{ Name: 'lạ' }] }),
        ...(TOP[action] ?? {}),
        entity: {
          ...CREATE[action],
          ...AUDIT,
          ...(strictUnknown ? {} : { AllowEdit: '1', fieldLa: 'x' }),
        },
      };
      if (strictUnknown) {
        expect(
          validateCoreSubmitStrict(action, {
            entity: { ...CREATE[action], fieldLa: 'x' },
          }),
          `${action} field-la`,
        ).not.toBeNull();
        expect(
          validateCoreSubmitStrict(action, {
            entity: { ...CREATE[action] },
            topLa: 'x',
          }),
          `${action} top-la`,
        ).not.toBeNull();
      }
      expect(validateCoreSubmitStrict(action, payload), action).toBeNull();
      expect(Object.keys(payload).sort()).toEqual(
        ['entity', ...Object.keys(TOP[action] ?? {})].sort(),
      );
      const entity = payload.entity as Record<string, unknown>;
      for (const k of Object.keys(AUDIT)) {
        expect(entity, `${action} ${k}`).not.toHaveProperty(k);
      }
      expect(entity).not.toHaveProperty('fieldLa');
      // Field form thật giữ nguyên giá trị (số thập phân chuẩn hóa chuỗi).
      for (const [k, v] of Object.entries(CREATE[action])) {
        expect(String(entity[k]), `${action} ${k}`).toBe(String(v));
      }
      // Top-level nghiệp vụ gốc + mật khẩu không trim giữ nguyên.
      for (const [k, v] of Object.entries(TOP[action] ?? {})) {
        expect(payload[k], `${action} top ${k}`).toEqual(v);
      }
    }
  });

  it('sửa hợp lệ qua; entity-id tạo mới/lệch khóa, sửa chỉ audit bị chặn', () => {
    for (const action of CORE_STRICT_ACTIONS) {
      const key = INT_KEY.has(action) ? 7 : 'key-7';
      const edit: Record<string, unknown> = {
        keyValue: key,
        ...(action === 'Role_SubmitForm' ? { permissionIds: '' } : {}),
        entity: { ...CREATE[action], [ID_FIELD[action]]: key },
      };
      expect(validateCoreSubmitStrict(action, edit), `${action} edit`).toBeNull();

      expect(
        validateCoreSubmitStrict(action, {
          entity: { ...CREATE[action], [ID_FIELD[action]]: key },
        }),
        `${action} create-id`,
      ).not.toBeNull();
      expect(
        validateCoreSubmitStrict(action, {
          keyValue: key,
          entity: {
            ...CREATE[action],
            [ID_FIELD[action]]: INT_KEY.has(action) ? 8 : 'key-8',
          },
        }),
        `${action} id-lech`,
      ).not.toBeNull();
      expect(
        validateCoreSubmitStrict(action, {
          keyValue: key,
          entity: { ...AUDIT, fieldLa: 'x' },
        }),
        `${action} edit-audit-only`,
      ).not.toBeNull();
      // Alias field trùng khác hoa/thường lệch giá trị = mơ hồ.
      const firstField = Object.keys(CREATE[action])[0];
      expect(
        validateCoreSubmitStrict(action, {
          entity: {
            ...CREATE[action],
            [firstField.toUpperCase()]: 'gia-tri-lech',
          },
        }),
        `${action} alias-lech`,
      ).not.toBeNull();
      // Entity vắng/list/phẳng không thay entity được.
      expect(
        validateCoreSubmitStrict(action, { entity: [CREATE[action]] }),
        `${action} entity-list`,
      ).not.toBeNull();
      expect(
        validateCoreSubmitStrict(action, { ...CREATE[action] }),
        `${action} entity-phang`,
      ).not.toBeNull();
    }
  });

  it('field chặn tường minh giữ nguyên ngữ nghĩa tier1 (secret/VO/non-entity)', () => {
    expect(
      validateCoreSubmitStrict('Registor_SubmitForm', {
        entity: { ...CREATE.Registor_SubmitForm, accesskey: 'k' },
      }),
    ).not.toBeNull();
    expect(
      validateCoreSubmitStrict('Registor_SubmitForm', {
        entity: { ...CREATE.Registor_SubmitForm },
        AuthToken: 't',
      }),
    ).not.toBeNull();
    expect(
      validateCoreSubmitStrict(
        'PharmacyDepartment_OpenMedicineSubmitForm',
        { entity: { ...CREATE.PharmacyDepartment_OpenMedicineSubmitForm, yfbmmc: 'Tên VO' } },
      ),
    ).not.toBeNull();
    expect(
      validateCoreSubmitStrict('SysMedicineAuthority_SubmitForm', {
        entity: { ...CREATE.SysMedicineAuthority_SubmitForm, ypsxCode: '9' },
      }),
    ).not.toBeNull();
    // Mật khẩu lạc ngoài logOnEntity: có giá trị chặn, rỗng cắt.
    expect(
      validateCoreSubmitStrict('User_SubmitForm', {
        entity: { ...CREATE.User_SubmitForm, UserPassword: 'secret1' },
        logOnEntity: { UserPassword: 'secret1' },
      }),
    ).not.toBeNull();
    const emptyStray: Record<string, unknown> = {
      entity: { ...CREATE.User_SubmitForm, UserPassword: '' },
      logOnEntity: { UserPassword: 'secret1', Locked: '1', UserId: 'u9' },
    };
    expect(validateCoreSubmitStrict('User_SubmitForm', emptyStray)).toBeNull();
    expect(emptyStray.logOnEntity).toEqual({ UserPassword: 'secret1' });
    // Container alias trùng có mật khẩu chặn như tier1; alias
    // rỗng bỏ qua như tier1 đã khóa dot-2491.
    expect(
      validateCoreSubmitStrict('User_SubmitForm', {
        entity: { ...CREATE.User_SubmitForm },
        logOnEntity: { UserPassword: 'secret1' },
        userLogOnEntity: { UserPassword: 'secret1' },
      }),
    ).not.toBeNull();
    expect(
      validateCoreSubmitStrict('User_SubmitForm', {
        entity: { ...CREATE.User_SubmitForm },
        logOnEntity: { UserPassword: 'secret1' },
        userLogOnEntity: {},
      }),
    ).toBeNull();
  });

  it('top-level nghiệp vụ: csv chuẩn hóa, p/yfbmList giữ cho tier1, orgScope BFF giữ', () => {
    const role: Record<string, unknown> = {
      keyValue: 'r1',
      permissionIds: ['p1', ' p2 ', 'p1'],
      entity: { Name: 'Vai trò', Id: 'r1' },
    };
    expect(validateCoreSubmitStrict('Role_SubmitForm', role)).toBeNull();
    expect(role.permissionIds).toBe('p1,p2');

    const staff: Record<string, unknown> = {
      asLoginUser: true,
      dutyList: '',
      entity: { ...CREATE.Staff_SubmitForm },
    };
    expect(validateCoreSubmitStrict('Staff_SubmitForm', staff)).toBeNull();
    expect(staff.dutyList).toBe('');

    const med: Record<string, unknown> = {
      orgScope: '*',
      ypCode: 'YP1',
      p: ['KD1', 'KD2'],
      yfbmList: ['KD1', 'KD2'],
      entity: { ...CREATE.SysMedicine_SubmitForm },
    };
    expect(validateCoreSubmitStrict('SysMedicine_SubmitForm', med)).toBeNull();
    expect(med.orgScope).toBe('*');
    expect(med.p).toEqual(['KD1', 'KD2']);
    // p trùng mã/blank: tier1 chặn, strict không nới.
    expect(
      validateCoreSubmitStrict('SysMedicine_SubmitForm', {
        p: ['KD1', 'KD1'],
        entity: { ...CREATE.SysMedicine_SubmitForm },
      }),
    ).not.toBeNull();
    // kssId rỗng explicit giữ nguyên (xóa liên kết kháng sinh).
    const med2: Record<string, unknown> = {
      entity: { ...CREATE.SysMedicine_SubmitForm, kssId: '' },
    };
    expect(validateCoreSubmitStrict('SysMedicine_SubmitForm', med2)).toBeNull();
    expect((med2.entity as Record<string, unknown>).kssId).toBe('');
  });
});
