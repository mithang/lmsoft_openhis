import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BASE_WRITE_ACTIONS } from '@/lib/base-actions';
import { validateCatalogSubmitStrict } from '@/lib/catalog-submit-strict';
import { validateCoreSubmitStrict } from '@/lib/core-submit-strict';
import { validateRelationDeleteExportStrict } from '@/lib/relation-delete-export-strict';
import { validateRelationProjectStrict } from '@/lib/relation-project-strict';
import { validatePharmacyWriteStrict } from '@/lib/pharmacy-write-strict';
import { validateReportManagementWrite } from '@/lib/report-management-submit';
import { validateConsultWrite } from '@/lib/consult-submit';
import { validateAuthOrganizeWrite } from '@/lib/auth-organize-submit';
import { validateDeleteFormWrite } from '@/lib/delete-form-submit';
import { validateDeptUserWrite } from '@/lib/department-user-submit';
import { validateDutyAuditWrite } from '@/lib/duty-audit-submit';
import { validateProductUnitAuditWrite } from '@/lib/product-unit-audit-submit';
import { validateProductTypeAuditWrite } from '@/lib/product-type-audit-submit';
import { validateProductCrkfsAuditWrite } from '@/lib/product-crkfs-audit-submit';
import { validateSysGlobalConfigAuditWrite } from '@/lib/sys-global-config-audit-submit';
import { validateWardAuditWrite } from '@/lib/ward-audit-submit';
import { validatePharmacyWindowAuditWrite } from '@/lib/pharmacy-window-audit-submit';
import { validateSysChargeItemAuditWrite } from '@/lib/sys-charge-item-audit-submit';
import { validateStaffPictureUpload } from '@/lib/staff-submit';
import { validateStaffExport } from '@/lib/staff-export';
import { validatePersonalPasswordValue } from '@/lib/personal-password';
import { validateRoleSubmit, validateRoleUserSubmit } from '@/lib/role-submit';
import { validateUserRelationSubmit } from '@/lib/user-submit';
import {
  validateProjectDeleteMl,
  validateProjectMlSubmit,
  validateProjectMxSubmit,
} from '@/lib/project-submit';

/**
 * dot-2898 review159 slice5 X-22: harness normalization cho
 * bảng probe invalid dot-2891 (P1-P14, 101 action). Câu hỏi:
 * payload khóa có còn truly-invalid sau mọi normalization
 * validator/dispatch áp (trim giá trị/khóa, case khóa, dedupe
 * trùng, clamp/default-fill số cực trị, ép kiểu, rỗng/null/
 * false/mảng) hay bị "repair" thành ghi thật (bài học r132
 * whitespace quanh mã thật bị trim; r119/r133 self-parent
 * 200 no-op; duplicate list bị dedupe)? Senior approve:
 * harness chạy mọi biến thể normalization của probe khóa qua
 * đúng validator lớp đầu/tier1 của 101/101 action; biến thể
 * nào qua validator thì loại khỏi bảng an toàn + khóa CẤM,
 * chỉ sửa validator khi defect thật (repair trái ngữ nghĩa
 * gốc). Audit code: normalization ghi thật gồm trim chuỗi/
 * mã, rỗng->absent, flag trim+case, int-chuỗi trim, dedupe
 * CI csv permissionIds/dutyList (core/role), codeList trùng
 * bị chặn (core/pharmacy), idlist trùng bị chặn (pharmacy);
 * không clamp Math.min/max trong validator ghi (chỉ canonical
 * thập phân), default-fill chỉ Export cookie + list rỗng
 * tường minh (đã CẤM dot-2891). X-22 vẫn PARTIAL chờ
 * web-checker live, worker không tự promote.
 */
import { validateOrganizeSubmit } from '@/lib/organize-submit';
import { validateDepartmentSubmit } from '@/lib/department-submit';
import { validateStaffSubmit } from '@/lib/staff-submit';
import { validateUserSubmit } from '@/lib/user-submit';
import { validateModuleButtonSubmit, validateModuleSubmit } from '@/lib/module-submit';
import { validateApplicationSubmit } from '@/lib/application-submit';
import { validateItemsDataSubmit } from '@/lib/items-data-submit';
import { validateItemsTypeSubmit } from '@/lib/items-type-submit';
import { validateRegistorSubmit } from '@/lib/registor-submit';
import { validateSysNationSubmit, validateSysNationalitySubmit } from '@/lib/sys-nation-nationality';
import { validateSysDiagnosisSubmit, validateSysSurgerySubmit } from '@/lib/sys-diagnosis-submit';
import { validateSysTCMSyndromeSubmit } from '@/lib/sys-tcm-syndrome-submit';
import { validateSysMedicineUsageSubmit } from '@/lib/sys-medicine-usage';
import { validateSysMedicineFormulationSubmit } from '@/lib/sys-medicine-formulation';
import { validateSysMedicineUnitSubmit } from '@/lib/sys-medicine-unit';
import { validateSysMedicineClassificationSubmit } from '@/lib/sys-medicine-classification';
import { validateSysMedicineStorageIOModeSubmit } from '@/lib/sys-medicine-storage-io-mode';
import {
  validateChargeCategorySubmit,
  validateSysChargeItemSubmit,
  validateSysMedicalOrderFrequencySubmit,
  validateSysMedicineKssSubmit,
  validateSysMedicineSubmit,
} from '@/lib/common-library-submit';
import { validateMedicineSupplierSubmit } from '@/lib/medicine-supplier-submit';
import { validateOpenMedicineSubmit } from '@/lib/open-medicine';
import { validatePharmacyDepartmentSubmit } from '@/lib/pharmacy-department';
import { validateAntibioticTypeSubmit } from '@/lib/antibiotic-type-submit';
import { validateSysChargeClassificationSubmit } from '@/lib/sys-charge-classification-submit';
import {
  validateSysAgriInsuranceChargeCategorySubmit,
  validateSysMedicalRecordChargeCategorySubmit,
} from '@/lib/sys-dl-category-submit';
import { validateSysChargeCategoryTypeRelationSubmit } from '@/lib/sys-charge-category-type-relation-submit';
import { validateSysMedicineAuthoritySubmit } from '@/lib/sys-medicine-authority-submit';
import { validateSysWardRoomSubmit } from '@/lib/sys-ward-room-submit';
import { validateSysWardBedSubmit } from '@/lib/sys-ward-bed-submit';
import { validateRehabChargeClassificationSubmit } from '@/lib/rehab-charge-classification';
import { validateRehabChargeItemSubmit } from '@/lib/rehab-charge-item';
import { validateRehabChargeItemComparisonSubmit } from '@/lib/rehab-charge-item-comparison';

type Payload = Record<string, unknown>;
const clone = (p: Payload): Payload => JSON.parse(JSON.stringify(p)) as Payload;

const CATALOG = [
  'SysMedicineUsage_SubmitForm', 'SysMedicineFormulation_SubmitForm',
  'SysMedicineUnit_SubmitForm', 'SysMedicineClassification_SubmitForm',
  'SysMedicineStorageIOMode_SubmitForm', 'SysNation_SubmitForm',
  'SysNationality_SubmitForm', 'SysTCMSyndrome_SubmitForm',
  'SysDiagnosis_SubmitForm', 'SysDiagnosis_SurSubmitForm',
  'SysWardRoom_SubmitForm', 'SysWardBed_SubmitForm',
  'ItemsType_SubmitForm', 'SysChargeClassification_SubmitForm',
  'SysAgriInsuranceChargeCategory_SubmitForm',
  'SysMedicalRecordChargeCategory_SubmitForm',
  'SysChargeCategoryTypeRelation_SubmitForm',
  'SysMedicalOrderFrequency_SubmitForm',
];
const CORE = [
  'Organize_SubmitForm', 'Department_SubmitForm', 'Staff_SubmitForm',
  'Role_SubmitForm', 'User_SubmitForm', 'Module_SubmitForm',
  'ModuleButton_SubmitForm', 'Application_SubmitForm',
  'ItemsData_SubmitForm', 'Registor_SubmitForm', 'SysMedicine_SubmitForm',
  'MedicineSupplier_SubmitForm',
  'PharmacyDepartment_OpenMedicineSubmitForm',
  'PharmacyDepartment_SubmitForm',
  'AntibioticType_SubmitForm_AntibioticType', 'ChargeCategory_SubmitForm',
  'SysChargeItem_SubmitForm', 'SysMedicineAuthority_SubmitForm',
  'RehabChargeClassification_SubmitForm', 'RehabChargeItem_SubmitForm',
  'RehabChargeItemComparison_SubmitForm',
];
const RELDEL = [
  'SysMedicineUsage_DeleteForm', 'SysMedicalOrderFrequency_DeleteForm',
  'RehabChargeItemComparison_DeleteForm', 'Department_UpdateDeptWard',
  'Staff_UpdateStaffConsult', 'Staff_UpdateStaffDuty',
  'Staff_UpdateStaffWard',
];
const RELPROJ = [
  'Role_SubmitRoleUser', 'User_SubmitPersonalPassword',
  'User_UpdateUserRole', 'User_SubmitUserStaff', 'User_SubmitUserYfbm',
  'Project_InsertProjectMx', 'Project_UpdateProjectMx',
  'Project_DeleteMl', 'Project_InsertMl', 'Project_UpdateMl',
];
const PHARM = [
  'CommonLibrary_Sync', 'SysMedicineFormulation_SubmitUsage',
  'SysMedicine_SubmitEmpowermentPharmacyDepartment',
  'SysMedicine_SubmitKssForm', 'AntibioticType_DeleteData',
  'ChargeCategory_UpdateZt',
  'SysMedicineAuthorityRelation_UpdateAuthority',
];
const AUDIT_SUBMIT: Record<string, (p: Payload) => string | null> = {
  Duty_SubmitForm: validateDutyAuditWrite,
  ProductUnit_SubmitForm: validateProductUnitAuditWrite,
  ProductType_SubmitForm: validateProductTypeAuditWrite,
  ProductCrkfs_SubmitForm: validateProductCrkfsAuditWrite,
  SysGlobalConfig_SubmitForm: validateSysGlobalConfigAuditWrite,
  Ward_SubmitForm: validateWardAuditWrite,
  PharmacyWindow_SubmitForm: validatePharmacyWindowAuditWrite,
};

/** Lỗi validator lớp đầu dispatch; null = qua lớp đầu. */
function firstLayerError(action: string, payload: Payload): string | null {
  const p = clone(payload);
  if (action === 'User_SubmitPersonalPassword') {
    return validatePersonalPasswordValue(p.newpwd);
  }
  if (CATALOG.includes(action)) return validateCatalogSubmitStrict(action, p);
  if (CORE.includes(action)) return validateCoreSubmitStrict(action, p);
  if (RELDEL.includes(action) || action === 'Staff_OutpatientExport') {
    return validateRelationDeleteExportStrict(action, p);
  }
  if (RELPROJ.includes(action)) return validateRelationProjectStrict(action, p);
  if (PHARM.includes(action)) return validatePharmacyWriteStrict(action, p);
  if (AUDIT_SUBMIT[action]) return AUDIT_SUBMIT[action](p);
  if (action.startsWith('ReportManagement_')) {
    return validateReportManagementWrite(action, p);
  }
  if (action.startsWith('Consult_')) return validateConsultWrite(action, p);
  if (/AuthAllOrganize|AuthCancelAllOrganize|UpdateAuthOrganizeList/.test(action)) {
    return validateAuthOrganizeWrite(action, p);
  }
  if (action.endsWith('_DeleteForm')) return validateDeleteFormWrite(action, p);
  if (
    ['Department_UpdateYbUpload', 'User_DisabledAccount', 'User_EnabledAccount']
      .includes(action)
  ) {
    return validateDeptUserWrite(action, p);
  }
  if (action === 'Staff_FileUpLoad') {
    return validateStaffPictureUpload(p, 'ZZFAKE-ORG');
  }
  if (action === 'SysChargeItem_UpdateZt' || action === 'SysChargeItem_SaveYbblValue') {
    return validateSysChargeItemAuditWrite(action, p);
  }
  throw new Error(`action chưa map validator lớp đầu: ${action}`);
}

/** Tier1 sau strict cho họ relation-project (strict chỉ cắt). */
function relationProjectTier1Error(action: string, payload: Payload): string | null {
  const p = clone(payload);
  const strict = validateRelationProjectStrict(action, p);
  if (strict) return strict;
  switch (action) {
    case 'Role_SubmitRoleUser':
      return validateRoleUserSubmit(p, 'ZZFAKE-ORG');
    case 'User_UpdateUserRole':
      return validateUserRelationSubmit(p, 'roleList', 'vai trò');
    case 'User_SubmitUserStaff':
      return validateUserRelationSubmit(p, 'staffIds', 'nhân viên');
    case 'User_SubmitUserYfbm':
      return validateUserRelationSubmit(p, 'yfbmCode', 'nhà thuốc');
    case 'Project_InsertMl':
      return validateProjectMlSubmit(p, false);
    case 'Project_UpdateMl':
      return validateProjectMlSubmit(p, true);
    case 'Project_InsertProjectMx':
    case 'Project_UpdateProjectMx':
      return validateProjectMxSubmit(p);
    case 'Project_DeleteMl':
      return validateProjectDeleteMl(p);
    default:
      throw new Error(`không phải relation-project tier1: ${action}`);
  }
}

/** Biến thể normalization của probe khóa dot-2891. */
const VARIANTS: Array<[string, Payload]> = [
  ['gốc {}', {}],
  ['gốc entity-chuỗi', { entity: 'ZZFAKE-INVALID' }],
  ['trim giá trị', { entity: '  ZZFAKE-INVALID\t\n' }],
  ['trim NBSP giá trị', { entity: '\u00a0ZZFAKE-INVALID\u00a0' }],
  ['entity trắng-only (trim->rỗng)', { entity: '   ' }],
  ['entity rỗng', { entity: '' }],
  ['entity null (default-fill?)', { entity: null }],
  ['entity false', { entity: false }],
  ['entity mảng rỗng', { entity: [] }],
  ['entity mảng trùng (dedupe?)', { entity: ['ZZFAKE-INVALID', 'ZZFAKE-INVALID'] }],
  ['entity csv trùng (dedupe?)', { entity: 'ZZFAKE-INVALID,ZZFAKE-INVALID' }],
  ['entity số 0 (ép kiểu?)', { entity: 0 }],
  ['entity số âm (clamp?)', { entity: -1 }],
  ['entity số > int32 (clamp?)', { entity: 2147483648 }],
  ['entity số cực lớn', { entity: 1e20 }],
  ['entity boolean true', { entity: true }],
  ['khóa có whitespace', { ' entity ': 'ZZFAKE-INVALID' }],
  ['khóa khác case', { ENTITY: 'ZZFAKE-INVALID' }],
  ['khóa trùng khác case', { entity: 'ZZFAKE-INVALID', ENTITY: 'ZZFAKE-INVALID' }],
  ['default/clamp fields phụ', { entity: 'ZZFAKE-INVALID', zt: 999, page: -1, rows: 100000 }],
  ['zt cực trị đơn độc', { zt: 999 }],
  ['zt chuỗi padded đơn độc', { zt: ' 1 ' }],
  ['keyValue trắng-only', { keyValue: '   ' }],
  ['keyValue rỗng', { keyValue: '' }],
  ['keyValue null', { keyValue: null }],
  ['keyValue mảng trùng', { keyValue: ['ZZFAKE-INVALID', 'ZZFAKE-INVALID'] }],
];

/** Biến thể normalization của probe Export (kể cả cookie hợp lệ). */
const EXPORT_VARIANTS: Array<[string, Payload]> = [
  ['gốc cols rác', { cols: 'ZZFAKE-NOT-JSON' }],
  ['trim cols rác', { cols: '  ZZFAKE-NOT-JSON\t' }],
  ['cols mảng trùng', { cols: ['ZZFAKE-NOT-JSON', 'ZZFAKE-NOT-JSON'] }],
  ['cols object rỗng', { cols: {} }],
  ['cols số cực trị', { cols: 2147483648 }],
  ['khóa Cols khác case', { Cols: 'ZZFAKE-NOT-JSON' }],
  ['cols JSON mảng rỗng', { cols: '[]' }],
  ['cols JSON trùng cột rác', { cols: '[{"Name":"ZZFAKE"},{"Name":"ZZFAKE"}]' }],
];

function probeError(action: string, payload: Payload): string | null {
  return RELPROJ.includes(action) && action !== 'User_SubmitPersonalPassword'
    ? relationProjectTier1Error(action, payload)
    : firstLayerError(action, payload);
}

const doc = readFileSync(
  join(__dirname, '..', '..', 'docs/x-coverage-denominators.md'),
  'utf8',
);

describe('dot2898 X-22 harness normalization probe P1-P14', () => {
  it('mọi biến thể normalization vẫn invalid 100/101 (trừ Export)', () => {
    const actions = Object.keys(BASE_WRITE_ACTIONS)
      .filter((a) => a !== 'Staff_OutpatientExport');
    expect(actions).toHaveLength(100);
    let checked = 0;
    for (const action of actions) {
      for (const [label, variant] of VARIANTS) {
        const err = probeError(action, variant);
        expect(
          err,
          `${action} biến thể ${label} ${JSON.stringify(variant)} bị repair qua validator`,
        ).not.toBeNull();
        checked += 1;
      }
    }
    expect(checked).toBe(100 * VARIANTS.length);
  });

  it('Export: mọi biến thể cols vẫn 400 kể cả cookie cột hợp lệ', () => {
    const cookie = `ExportExcelCols=${encodeURIComponent(
      JSON.stringify([{ Heading: 'Mã nhân viên', Name: 'gh', Width: 80 }]),
    )}`;
    for (const [label, variant] of EXPORT_VARIANTS) {
      expect(
        validateStaffExport(clone(variant), cookie).error,
        `Export biến thể ${label} bị repair (cookie hợp lệ)`,
      ).not.toBeNull();
      expect(
        validateStaffExport(clone(variant), null).error,
        `Export biến thể ${label} bị repair (không cookie)`,
      ).not.toBeNull();
    }
  });

  it('JSON khóa trùng (duplicate key, last-wins) vẫn invalid', () => {
    // JSON.parse giữ giá trị cuối: cả hai thứ tự đều phải 400,
    // kể cả khi giá trị đầu là object/rỗng trông hợp lệ hơn.
    const texts = [
      '{"entity":{},"entity":"ZZFAKE-INVALID"}',
      '{"entity":null,"entity":"  ZZFAKE-INVALID  "}',
      '{"keyValue":"ZZFAKE-INVALID","keyValue":"   "}',
    ];
    for (const action of Object.keys(BASE_WRITE_ACTIONS)) {
      if (action === 'Staff_OutpatientExport') continue;
      for (const text of texts) {
        const payload = JSON.parse(text) as Payload;
        expect(
          probeError(action, payload),
          `${action} duplicate-key ${text} bị repair`,
        ).not.toBeNull();
      }
    }
    const exportText = '{"cols":null,"cols":"ZZFAKE-NOT-JSON"}';
    expect(
      validateStaffExport(JSON.parse(exportText) as Payload, null).error,
    ).not.toBeNull();
  });

  it('dạng bị repair thật: khóa CẤM (trim/dedupe/default)', () => {
    // Trim repair: keyValue padded quanh mã (kể cả mã giả) qua
    // validator sau trim -> cấm whitespace quanh BẤT KỲ mã nào,
    // không chỉ mã thật (r132).
    expect(
      validateDeleteFormWrite('Organize_DeleteForm', {
        keyValue: '  ZZFAKE-NOT-EXIST\t',
      }),
    ).toBeNull();
    // Dedupe repair: permissionIds csv trùng + padded bị dedupe
    // CI/trim thành danh sách hợp lệ kèm entity vai trò hợp lệ
    // -> cấm duplicate/padded trong mọi list/csv mã.
    expect(
      validateRoleSubmit({
        entity: { Name: 'ZZFAKE vai trò', Code: 'ZZFAKE', zt: '1' },
        permissionIds: ' ZZFAKE-P1 , zzfake-p1,ZZFAKE-P1 ',
      }),
    ).toBeNull();
    // Default-fill repair: list quan hệ rỗng tường minh = xóa
    // hết (đã CẤM dot-2891, nhắc lại trong harness này).
    expect(
      validateRoleUserSubmit({ roleId: 'ZZFAKE', userList: [] }, 'ZZFAKE-ORG'),
    ).toBeNull();
  });

  it('duplicate bị chặn cứng ở họ không dedupe (không dựa dedupe)', () => {
    // CommonLibrary_Sync idlist trùng -> lỗi, không dedupe repair.
    expect(
      validatePharmacyWriteStrict('CommonLibrary_Sync', {
        type: 'yp',
        idList: [1, 1],
      }),
    ).not.toBeNull();
    expect(
      validatePharmacyWriteStrict('CommonLibrary_Sync', {
        type: 'yp',
        idList: [' 1 ', 1],
      }),
    ).not.toBeNull();
  });


  it('entity {} (default-fill) qua strict 40 action nhưng tier1 chặn 40/40', () => {
    // Audit dot-2898: {"entity":{}} là biến thể duy nhất qua
    // validator lớp đầu (strict chỉ cắt/kiểm dạng, không ép
    // required) ở đúng 40 SubmitForm dưới đây; dispatch luôn
    // chạy tier1 từng họ sau strict nên payload vẫn 400 trước
    // upstream. Khóa cả hai lớp: strict qua đúng 40, tier1
    // chặn 40/40 — entity {} KHÔNG vào bảng probe khóa (probe
    // khóa vẫn {} + entity-chuỗi chặn ngay lớp đầu/tier1
    // relation-project), web-checker không tự thêm biến thể.
    const tier1: Record<string, (p: Payload) => string | null> = {
      Organize_SubmitForm: validateOrganizeSubmit,
      Department_SubmitForm: validateDepartmentSubmit,
      Staff_SubmitForm: validateStaffSubmit,
      Role_SubmitForm: validateRoleSubmit,
      User_SubmitForm: validateUserSubmit,
      Module_SubmitForm: validateModuleSubmit,
      ModuleButton_SubmitForm: validateModuleButtonSubmit,
      Application_SubmitForm: validateApplicationSubmit,
      ItemsData_SubmitForm: validateItemsDataSubmit,
      ItemsType_SubmitForm: validateItemsTypeSubmit,
      Registor_SubmitForm: validateRegistorSubmit,
      SysNation_SubmitForm: validateSysNationSubmit,
      SysNationality_SubmitForm: validateSysNationalitySubmit,
      SysDiagnosis_SubmitForm: validateSysDiagnosisSubmit,
      SysDiagnosis_SurSubmitForm: validateSysSurgerySubmit,
      SysTCMSyndrome_SubmitForm: validateSysTCMSyndromeSubmit,
      SysMedicineUsage_SubmitForm: validateSysMedicineUsageSubmit,
      SysMedicineFormulation_SubmitForm: validateSysMedicineFormulationSubmit,
      SysMedicineUnit_SubmitForm: validateSysMedicineUnitSubmit,
      SysMedicineClassification_SubmitForm: validateSysMedicineClassificationSubmit,
      SysMedicineStorageIOMode_SubmitForm: validateSysMedicineStorageIOModeSubmit,
      SysMedicine_SubmitKssForm: validateSysMedicineKssSubmit,
      SysMedicine_SubmitForm: validateSysMedicineSubmit,
      ChargeCategory_SubmitForm: validateChargeCategorySubmit,
      SysChargeItem_SubmitForm: validateSysChargeItemSubmit,
      SysMedicalOrderFrequency_SubmitForm: validateSysMedicalOrderFrequencySubmit,
      MedicineSupplier_SubmitForm: validateMedicineSupplierSubmit,
      PharmacyDepartment_OpenMedicineSubmitForm: validateOpenMedicineSubmit,
      PharmacyDepartment_SubmitForm: validatePharmacyDepartmentSubmit,
      AntibioticType_SubmitForm_AntibioticType: validateAntibioticTypeSubmit,
      SysChargeClassification_SubmitForm: validateSysChargeClassificationSubmit,
      SysAgriInsuranceChargeCategory_SubmitForm: validateSysAgriInsuranceChargeCategorySubmit,
      SysMedicalRecordChargeCategory_SubmitForm: validateSysMedicalRecordChargeCategorySubmit,
      SysChargeCategoryTypeRelation_SubmitForm: validateSysChargeCategoryTypeRelationSubmit,
      SysMedicineAuthority_SubmitForm: validateSysMedicineAuthoritySubmit,
      SysWardRoom_SubmitForm: validateSysWardRoomSubmit,
      SysWardBed_SubmitForm: validateSysWardBedSubmit,
      RehabChargeClassification_SubmitForm: validateRehabChargeClassificationSubmit,
      RehabChargeItem_SubmitForm: validateRehabChargeItemSubmit,
      RehabChargeItemComparison_SubmitForm: validateRehabChargeItemComparisonSubmit,
    };
    expect(Object.keys(tier1)).toHaveLength(40);
    for (const [action, validate] of Object.entries(tier1)) {
      expect(
        probeError(action, { entity: {} }),
        `${action} entity {} phải qua strict (audit)`,
      ).toBeNull();
      expect(
        validate({ entity: {} }),
        `${action} entity {} phải bị tier1 chặn`,
      ).not.toBeNull();
      // Duplicate-key last-wins về entity {} cũng bị tier1 chặn.
      const dup = JSON.parse(
        '{"entity":"ZZFAKE-INVALID","entity":{}}',
      ) as Payload;
      expect(validate(dup), `${action} duplicate entity {} tier1`)
        .not.toBeNull();
    }
    // 60 action còn lại (trừ Export): entity {} chặn ngay lớp đầu.
    for (const action of Object.keys(BASE_WRITE_ACTIONS)) {
      if (action === 'Staff_OutpatientExport' || tier1[action]) continue;
      expect(
        probeError(action, { entity: {} }),
        `${action} entity {} phải chặn lớp đầu`,
      ).not.toBeNull();
    }
  });

  it('Export cols rỗng/trắng/null/khóa-whitespace = cookie fallback: CẤM', () => {
    // Normalization default-fill thật: cols thiếu/rỗng/trắng/
    // null (trim->absent) hoặc khóa ' cols ' bị cắt thì cookie
    // ExportExcelCols hợp lệ được dùng -> xuất thật. Chỉ cols
    // rác có giá trị (probe khóa) mới tắt cookie và 400.
    const cookie = `ExportExcelCols=${encodeURIComponent(
      JSON.stringify([{ Heading: 'Mã nhân viên', Name: 'gh', Width: 80 }]),
    )}`;
    const fallback: Payload[] = [
      {}, { cols: '' }, { cols: '   ' }, { cols: null },
      { ' cols ': 'ZZFAKE-NOT-JSON' },
    ];
    for (const variant of fallback) {
      expect(
        validateStaffExport(clone(variant), cookie).error,
        `Export ${JSON.stringify(variant)} + cookie phải qua (CẤM)`,
      ).toBeNull();
      expect(
        validateStaffExport(clone(variant), null).error,
        `Export ${JSON.stringify(variant)} không cookie phải 400`,
      ).not.toBeNull();
    }
  });

  it('docs khóa harness normalization + cấm duplicate/whitespace-mã-giả', () => {
    const start = doc.indexOf('Harness normalization dot-2898');
    expect(start, 'thiếu mục harness normalization dot-2898 trong X-22')
      .toBeGreaterThan(-1);
    const end = doc.indexOf('Tiêu chí promote X-22', start);
    expect(end).toBeGreaterThan(start);
    const s = doc.slice(start, end).replace(/\s+/g, ' ');
    for (const term of [
      'trim',
      'dedupe',
      'clamp',
      'default',
      'duplicate',
      'whitespace quanh bất kỳ mã',
      'self-parent',
      '100/101',
      'CẤM',
      '0 ghi',
    ]) {
      expect(s, `mục harness thiếu: ${term}`).toContain(term);
    }
  });
});
