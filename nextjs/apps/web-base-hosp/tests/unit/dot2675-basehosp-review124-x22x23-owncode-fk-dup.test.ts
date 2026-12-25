import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { validateCatalogSubmitStrict } from '@/lib/catalog-submit-strict';
import { validateCoreSubmitStrict } from '@/lib/core-submit-strict';
import { validateRelationDeleteExportStrict } from '@/lib/relation-delete-export-strict';

/**
 * dot-2675 review124 slice3: X-22/X-23 residual dot-2665/
 * 2668 — mã gốc của chính bản ghi (own-code) ở core/catalog
 * strict còn kind text nên nhận whitespace nội bộ/phẩy/
 * zero-width/'&nbsp;' (Code/gh/Account/ypCode entity/dlCode/
 * sfxmCode/yfbmCode/qxCode/yfCode/jxCode/zdCode/icd10/
 * cwCode/yzpcCode...), trong khi FK selector trỏ tới chính
 * các mã đó đã bị isBadKeyText chặn ở dot-2665/2668 — tạo
 * được bản ghi mà không selector nào tham chiếu nổi, tier1
 * không kiểm dạng mã. Đồng thời danh sách FK còn trùng
 * khác hoa/thường: permissionIds/dutyList (core csv) và
 * wardList/dutyList/zsCode (relation) dedupe đúng tên nên
 * 'ABC,abc' qua cả hai phần tử dù SQL collation CI coi là
 * một FK; p/yfbmList (core codeList) trùng đúng tên bị
 * chặn nhưng trùng CI qua, lệch với pharmacy p dot-2668.
 *
 * Chuẩn app HIS/EMR tương tự (OpenMRS/Bahmni: mã định danh
 * validate phía server, audit hệ thống đóng). Senior tự
 * approve: own-code dùng đúng ngữ nghĩa kind fk sẵn có
 * (chuỗi sạch, rỗng explicit giữ cho tier1 quyết required,
 * không ép số), csv/relation dedupe CI giữ phần tử đầu như
 * dedupe đúng tên cũ, codeList trùng CI chặn như trùng
 * đúng tên cũ. Không đổi UI/flow/nhãn/nghiệp vụ, không
 * base-bff.ts; tên có khoảng trắng, mã sạch, permissionIds
 * rỗng xóa quyền chủ đích giữ nguyên. FK tồn tại thật vẫn
 * backend/DB; worker không tự promote X-22/X-23.
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const BAD = ['KS 01', 'KS,01', 'KS\u200b01', 'KS\n01', '&nbsp;', '&NBSP;'];

describe('dot-2675 review124 X-22/X-23 own-code FK + trùng CI danh sách', () => {
  it('core own-code mã rác bị chặn, mã sạch/tên có khoảng trắng qua', () => {
    const cases: Array<[string, (bad: string) => Record<string, unknown>]> = [
      ['Organize_SubmitForm', (bad) => ({ entity: { Name: 'Bệnh viện A', Code: bad } })],
      ['Department_SubmitForm', (bad) => ({ entity: { Name: 'Khoa Nội', Code: bad } })],
      ['Staff_SubmitForm', (bad) => ({ entity: { Name: 'Nguyễn Văn A', gh: bad } })],
      [
        'User_SubmitForm',
        (bad) => ({ keyValue: 'u1', entity: { Id: 'u1', Account: bad, zt: '1' } }),
      ],
      [
        'Role_SubmitForm',
        (bad) => ({ entity: { Name: 'Vai trò A', Code: bad }, permissionIds: '' }),
      ],
      ['ModuleButton_SubmitForm', (bad) => ({ entity: { ModuleId: 'M1', Name: 'Nút A', Code: bad } })],
      ['ItemsData_SubmitForm', (bad) => ({ entity: { Name: 'Mục A', Code: bad, ItemId: 'IT1' } })],
      ['Registor_SubmitForm', (bad) => ({ entity: { RegName: 'Đăng ký A', RegCode: bad } })],
      ['SysMedicine_SubmitForm', (bad) => ({ entity: { ypmc: 'Thuốc A', ypCode: bad } })],
      ['MedicineSupplier_SubmitForm', (bad) => ({ entity: { gysmc: 'Nhà cung cấp A', gysCode: bad } })],
      ['PharmacyDepartment_SubmitForm', (bad) => ({ entity: { yfbmmc: 'Kho A', yfbmCode: bad } })],
      ['ChargeCategory_SubmitForm', (bad) => ({ entity: { dlmc: 'Nhóm A', dlCode: bad } })],
      ['SysChargeItem_SubmitForm', (bad) => ({ entity: { sfxmmc: 'Hạng mục A', sfxmCode: bad } })],
      ['SysMedicineAuthority_SubmitForm', (bad) => ({ entity: { qxCode: bad, qxmc: 'Quyền A' } })],
      ['RehabChargeClassification_SubmitForm', (bad) => ({ entity: { Name: 'Phân loại A', Code: bad } })],
      [
        'RehabChargeItem_SubmitForm',
        (bad) => ({ entity: { Name: 'Hạng mục A', Code: bad, sfflCode: 'FL1' } }),
      ],
    ];
    for (const [action, make] of cases) {
      for (const bad of BAD) {
        expect(validateCoreSubmitStrict(action, make(bad)), `${action} ${bad}`).not.toBeNull();
      }
      expect(validateCoreSubmitStrict(action, make('KS01')), `${action} sạch`).toBeNull();
    }
    // Rỗng explicit giữ cho tier1 quyết required, không chặn ở strict.
    expect(
      validateCoreSubmitStrict('Department_SubmitForm', {
        entity: { Name: 'Khoa Nội', Code: '' },
      }),
    ).toBeNull();
  });

  it('catalog own-code mã rác bị chặn, mã sạch qua', () => {
    const cases: Array<[string, (bad: string) => Record<string, unknown>]> = [
      ['SysMedicineUsage_SubmitForm', (bad) => ({ entity: { yfCode: bad, yfmc: 'Uống' } })],
      ['SysMedicineFormulation_SubmitForm', (bad) => ({ entity: { jxmc: 'Viên nén', jxCode: bad } })],
      ['SysMedicineUnit_SubmitForm', (bad) => ({ entity: { ypdwmc: 'Viên', ypdwCode: bad } })],
      [
        'SysMedicineClassification_SubmitForm',
        (bad) => ({ entity: { ypflmc: 'Phân loại A', ypflCode: bad } }),
      ],
      [
        'SysMedicineStorageIOMode_SubmitForm',
        (bad) => ({ entity: { crkfsmc: 'Nhập kho', crkfsCode: bad } }),
      ],
      ['SysNation_SubmitForm', (bad) => ({ entity: { mzCode: bad, mzmc: 'Kinh' } })],
      ['SysNationality_SubmitForm', (bad) => ({ entity: { gjCode: bad, gjmc: 'Việt Nam' } })],
      ['SysTCMSyndrome_SubmitForm', (bad) => ({ entity: { zhmc: 'Chứng A', zhCode: bad } })],
      [
        'SysDiagnosis_SubmitForm',
        (bad) => ({ entity: { zdmc: 'Bệnh A', zdCode: bad, icd10: 'A00.1' } }),
      ],
      [
        'SysDiagnosis_SubmitForm',
        (bad) => ({ entity: { zdmc: 'Bệnh A', zdCode: 'ZD01', icd10: bad } }),
      ],
      ['SysDiagnosis_SurSubmitForm', (bad) => ({ entity: { ssm: bad, ssmc: 'Phẫu thuật A' } })],
      [
        'SysWardRoom_SubmitForm',
        (bad) => ({ entity: { bqCode: 'BQ1', bfNo: '101', bfCode: bad, ksCode: 'KS01' } }),
      ],
      [
        'SysWardBed_SubmitForm',
        (bad) => ({
          entity: { bqCode: 'BQ1', bfCode: 'BF1', cwCode: bad, cwmc: 'Giường 1' },
        }),
      ],
      ['ItemsType_SubmitForm', (bad) => ({ entity: { Name: 'Loại A', Code: bad } })],
      [
        'SysChargeClassification_SubmitForm',
        (bad) => ({ entity: { flCode: bad, flmc: 'Phân loại A' } }),
      ],
      [
        'SysAgriInsuranceChargeCategory_SubmitForm',
        (bad) => ({ entity: { dlmc: 'Phân loại A', dlCode: bad } }),
      ],
      [
        'SysMedicalRecordChargeCategory_SubmitForm',
        (bad) => ({ entity: { dlmc: 'Phân loại A', dlCode: bad } }),
      ],
      [
        'SysMedicalOrderFrequency_SubmitForm',
        (bad) => ({
          entity: { yzpcCode: bad, yzpcmc: 'Ngày 2 lần', zxcs: 2, zxzq: 1 },
        }),
      ],
    ];
    for (const [action, make] of cases) {
      for (const bad of BAD) {
        expect(
          validateCatalogSubmitStrict(action, make(bad)),
          `${action} ${bad}`,
        ).not.toBeNull();
      }
      expect(validateCatalogSubmitStrict(action, make('KS01')), `${action} sạch`).toBeNull();
    }
  });

  it('danh sách FK trùng khác hoa/thường gộp/chặn như trùng đúng tên', () => {
    // permissionIds/dutyList csv: dedupe CI giữ phần tử đầu.
    const role: Record<string, unknown> = {
      entity: { Name: 'Vai trò A', Code: 'VT01' },
      permissionIds: 'ABC,abc,DEF,def',
    };
    expect(validateCoreSubmitStrict('Role_SubmitForm', role)).toBeNull();
    expect(role.permissionIds).toBe('ABC,DEF');

    const staff: Record<string, unknown> = {
      entity: { Name: 'Nguyễn Văn A', gh: 'NV01' },
      dutyList: ['DV1', 'dv1', 'DV2'],
    };
    expect(validateCoreSubmitStrict('Staff_SubmitForm', staff)).toBeNull();
    expect(staff.dutyList).toBe('DV1,DV2');

    // p/yfbmList codeList: trùng CI chặn như trùng đúng tên cũ.
    for (const field of ['p', 'yfbmList']) {
      expect(
        validateCoreSubmitStrict('SysMedicine_SubmitForm', {
          entity: { ypmc: 'Thuốc A', ypCode: 'YP01' },
          [field]: ['YF1', 'yf1'],
        }),
        field,
      ).not.toBeNull();
      expect(
        validateCoreSubmitStrict('SysMedicine_SubmitForm', {
          entity: { ypmc: 'Thuốc A', ypCode: 'YP01' },
          [field]: ['YF1', 'YF2'],
        }),
        `${field} sạch`,
      ).toBeNull();
    }

    // Relation wardList/dutyList/zsCode: dedupe CI giữ đầu.
    const ward: Record<string, unknown> = {
      keyValue: 'nv1',
      wardList: 'BQ1,bq1,BQ2',
    };
    expect(validateRelationDeleteExportStrict('Staff_UpdateStaffWard', ward)).toBeNull();
    expect(ward.wardList).toBe('BQ1,BQ2');

    const deptWard: Record<string, unknown> = {
      keyValue: 'ks1',
      wardList: ['BQ1', 'bq1'],
    };
    expect(
      validateRelationDeleteExportStrict('Department_UpdateDeptWard', deptWard),
    ).toBeNull();
    expect(deptWard.wardList).toBe('BQ1');

    // Hợp lệ giữ nguyên: permissionIds rỗng xóa quyền chủ đích.
    const clearRole: Record<string, unknown> = {
      entity: { Name: 'Vai trò A', Code: 'VT01' },
      permissionIds: '',
    };
    expect(validateCoreSubmitStrict('Role_SubmitForm', clearRole)).toBeNull();
    expect(clearRole.permissionIds).toBe('');
  });

  it('ma trận validation-audit ghi mục dot-2675 review124', () => {
    const matrix = readFileSync(
      join(appRoot, 'docs/validation-audit-matrix.md'),
      'utf8',
    );
    expect(matrix).toContain('## dot-2675 review124');
    expect(matrix).toContain('own-code');
  });
});
