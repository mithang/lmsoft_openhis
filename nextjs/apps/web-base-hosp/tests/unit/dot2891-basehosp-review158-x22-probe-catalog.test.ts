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
import { validateRoleUserSubmit } from '@/lib/role-submit';
import { validateUserRelationSubmit } from '@/lib/user-submit';
import {
  validateProjectDeleteMl,
  validateProjectMlSubmit,
  validateProjectMxSubmit,
} from '@/lib/project-submit';

/**
 * dot-2891 review158 slice5 X-22: khóa danh sách probe invalid
 * an toàn cho web-checker trong docs/x-coverage-denominators.md
 * (mục X-22, bảng probe dot-2891). Residual X-22 là probe
 * invalid live từng họ chưa đo; probe chỉ an toàn khi payload
 * truly-invalid ở validator BFF (400 trước upstream, không phụ
 * thuộc mã có tồn tại trong DB hay không) — bài học r35/r58
 * (form hợp lệ + save = ghi thật), r119/r133 (self-parent 200
 * no-op), r132 (whitespace quanh mã thật bị trim thành mã thật).
 *
 * Audit dot-2891 (base df387ed34): payload `{}` và
 * `{"entity":"ZZFAKE-INVALID"}` bị validator lớp đầu trong
 * dispatch chặn 91/101 action; 10 action còn lại
 * (relation-project 9 + Staff_OutpatientExport) strict chỉ cắt
 * field nên phải xét cả tier1: relation-project tier1 chặn cả
 * hai payload, riêng Export `{}` KHÔNG an toàn (cookie
 * ExportExcelCols hợp lệ thì xuất thật + tiêu thụ cookie) nên
 * probe Export khóa `{"cols":"ZZFAKE-NOT-JSON"}` (cols rác có
 * giá trị -> cookie bị bỏ qua, tier1 400). Không defect
 * validator thật trong họ này: các dạng trông-invalid-nhưng-
 * qua-validator (keyValue ZZFAKE đơn độc, list quan hệ rỗng
 * tường minh kèm khóa, DeleteMl kmdm ZZFAKE) là ngữ nghĩa gốc
 * (xóa hết quan hệ/xóa bản ghi) nên khóa CẤM làm probe, test
 * dưới chứng minh chúng qua validator để web-checker không
 * dùng. X-22 vẫn PARTIAL, worker không tự promote.
 */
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

const PROBES: Payload[] = [{}, { entity: 'ZZFAKE-INVALID' }];
const EXPORT_PROBE: Payload = { cols: 'ZZFAKE-NOT-JSON' };

const doc = readFileSync(
  join(__dirname, '..', '..', 'docs/x-coverage-denominators.md'),
  'utf8',
);
function catalogSection(): string {
  const start = doc.indexOf('Bảng probe invalid an toàn dot-2891');
  expect(start, 'thiếu bảng probe dot-2891 trong denominators X-22')
    .toBeGreaterThan(-1);
  const end = doc.indexOf('Tiêu chí promote X-22', start);
  expect(end, 'bảng probe phải đứng trước tiêu chí promote X-22')
    .toBeGreaterThan(start);
  return doc.slice(start, end);
}

describe('dot2891 X-22 probe invalid an toàn 101/101', () => {
  it('bảng probe phủ đúng 101 action ghi, không trùng/không sót', () => {
    const rows = catalogSection()
      .split('\n')
      .filter((l) => l.startsWith('| P'));
    expect(rows.length).toBeGreaterThanOrEqual(10);
    const listed = rows.flatMap((r) =>
      [...r.matchAll(/`([A-Za-z]+_[A-Za-z_]+)`/g)].map((m) => m[1]),
    );
    expect(listed).toHaveLength(101);
    expect(new Set(listed).size).toBe(101);
    expect([...listed].sort()).toEqual(
      Object.keys(BASE_WRITE_ACTIONS).sort(),
    );
  });

  it('probe {} + entity-chuỗi bị chặn trước upstream 100/101 (trừ Export)', () => {
    for (const action of Object.keys(BASE_WRITE_ACTIONS)) {
      if (action === 'Staff_OutpatientExport') continue;
      for (const probe of PROBES) {
        const err = RELPROJ.includes(action) &&
            action !== 'User_SubmitPersonalPassword'
          ? relationProjectTier1Error(action, probe)
          : firstLayerError(action, probe);
        expect(err, `${action} probe ${JSON.stringify(probe)} phải 400`)
          .not.toBeNull();
      }
    }
  });

  it('Export: cols rác 400 kể cả khi cookie cột hợp lệ; {} không an toàn', () => {
    const cookie = `ExportExcelCols=${encodeURIComponent(
      JSON.stringify([{ Heading: 'Mã nhân viên', Name: 'gh', Width: 80 }]),
    )}`;
    // Probe khóa: cols có giá trị rác -> cookie bỏ qua, tier1 chặn.
    expect(validateStaffExport(clone(EXPORT_PROBE), cookie).error)
      .not.toBeNull();
    expect(validateStaffExport(clone(EXPORT_PROBE), null).error)
      .not.toBeNull();
    // {} + cookie hợp lệ qua validator (xuất thật) -> cấm dùng {}.
    expect(validateStaffExport({}, cookie).error).toBeNull();
  });

  it('dạng CẤM làm probe qua validator (ngữ nghĩa ghi thật/no-op)', () => {
    // keyValue ZZFAKE đơn độc: DeleteForm qua validator, backend
    // xóa/no-op tùy tồn tại -> không truly-invalid.
    expect(
      validateDeleteFormWrite('Organize_DeleteForm', {
        keyValue: 'ZZFAKE-NOT-EXIST',
      }),
    ).toBeNull();
    // List quan hệ rỗng tường minh kèm khóa = xóa hết quan hệ.
    expect(
      validateRoleUserSubmit(
        { roleId: 'ZZFAKE', userList: [] },
        'ZZFAKE-ORG',
      ),
    ).toBeNull();
    expect(
      validateUserRelationSubmit(
        { keyValue: 'ZZFAKE', roleList: [] },
        'roleList',
        'vai trò',
      ),
    ).toBeNull();
    // DeleteMl kmdm ZZFAKE qua validator (xóa nếu trùng mã thật).
    expect(validateProjectDeleteMl({ kmdm: 'ZZFAKE' })).toBeNull();
  });

  it('bảng probe khóa cấm + evidence cho web-checker', () => {
    const s = catalogSection().replace(/\s+/g, ' ');
    for (const term of [
      'ZZFAKE-NOT-JSON',
      'CẤM',
      'whitespace quanh mã thật',
      'list quan hệ rỗng',
      '400',
      'counts',
      'desktop+mobile',
      '403',
      '0 ghi',
    ]) {
      expect(s, `bảng probe thiếu: ${term}`).toContain(term);
    }
  });
});
