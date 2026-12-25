import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  RELATION_DELETE_EXPORT_STRICT_ACTIONS,
  validateRelationDeleteExportStrict,
} from '@/lib/relation-delete-export-strict';
import { validateSysMedicalOrderFrequencyRead } from '@/lib/common-library-submit';
import { validateDepartmentWardSubmit } from '@/lib/department-submit';
import { validateRehabChargeItemComparisonDelete } from '@/lib/rehab-charge-item-comparison';
import { validateStaffExport } from '@/lib/staff-export';
import { validateStaffRelationSubmit } from '@/lib/staff-submit';
import { validateSysMedicineUsageRead } from '@/lib/sys-medicine-usage';

/**
 * dot-2633 review112 slice1 (X-22/X-23): strict allowlist cho
 * 8/25 action ghi còn lại của mẫu số con dot-2626 (strict
 * 75/100 -> 83/100 phần slice này, parent union 2 slice kia):
 * 3 DeleteForm (SysMedicineUsage/SysMedicalOrderFrequency/
 * RehabChargeItemComparison) + Department_UpdateDeptWard +
 * Staff_UpdateStaffConsult/Duty/Ward + Staff_OutpatientExport.
 * Audit gốc HOSP.API: DeleteForm chỉ KeyInt/Key khóa xóa;
 * UpdateDeptWard/Staff relation Key(r)=keyValue/id + PList
 * wardList/dutyList/zsCode ('' = xóa hết liên kết); Export
 * cols + Keyword(r)=keyword/keyWord/key + colStanWidth +
 * isContainFilter. Tier1 hiện tại: Frequency_Delete +
 * DeptWard đã prune keepOnly (chứng minh lại ở đây), còn
 * Usage/Rehab Delete chỉ kiểm khóa (entity/top-level lạ lọt),
 * Staff relation không prune + keyValue/id lệch lấy id lặng +
 * alias list lệch cùng qua, Export không prune top-level lạ
 * và alias key lọt upstream. Strict chạy TRƯỚC tier1 trong
 * dispatch: chỉ giữ param gốc canonical, cắt audit/identity/
 * entity/top-level thừa, alias mọi hoa/thường phải khớp giá
 * trị chuẩn hóa (lệch/rỗng-cạnh-thật chặn 400), payload hợp
 * lệ UI qua nguyên dạng cho tier1 quyết required/enum/cookie.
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
  scopeOrganizeId: 'org-khac',
  userId: 'u1',
  staffId: 's1',
  isRoot: true,
  zt: '0',
  keyword: 'rac',
  entityList: [{ Id: 'x' }],
};

const ACTIONS = [
  'SysMedicineUsage_DeleteForm',
  'SysMedicalOrderFrequency_DeleteForm',
  'RehabChargeItemComparison_DeleteForm',
  'Department_UpdateDeptWard',
  'Staff_UpdateStaffConsult',
  'Staff_UpdateStaffDuty',
  'Staff_UpdateStaffWard',
  'Staff_OutpatientExport',
];

describe('dot-2633 review112 slice1 relation/delete/export strict', () => {
  it('đủ 8 action, dispatch base-bff nối strict trước tier1', () => {
    expect([...RELATION_DELETE_EXPORT_STRICT_ACTIONS].sort()).toEqual([...ACTIONS].sort());
    const bff = read('src/lib/base-bff.ts');
    const strictAt = bff.indexOf('validateRelationDeleteExportStrict(action');
    expect(strictAt).toBeGreaterThan(-1);
    for (const action of ACTIONS) {
      expect(bff.slice(0, strictAt)).toContain(`action === '${action}'`);
    }
    // Strict nằm sau khối core-submit-strict dot-2630 và trước
    // validator tầng một đầu tiên phía dưới (PharmacyDepartment).
    expect(strictAt).toBeGreaterThan(bff.indexOf('validateCoreSubmitStrict(action'));
    expect(strictAt).toBeLessThan(bff.indexOf('validateOpenMedicineRead('));
  });

  it('DeleteForm: payload hợp lệ UI qua, audit/top/entity lạ bị cắt', () => {
    const usage: Record<string, unknown> = {
      keyValue: 5,
      entity: { yfId: 5, yfmc: 'Uống', ...AUDIT },
      ...AUDIT,
    };
    expect(validateRelationDeleteExportStrict('SysMedicineUsage_DeleteForm', usage)).toBeNull();
    expect(usage).toEqual({ keyValue: 5, entity: { yfId: 5 } });
    expect(validateSysMedicineUsageRead(usage)).toBeNull();

    const freq: Record<string, unknown> = {
      yzpcId: '7',
      entity: { yzpcId: 7, ...AUDIT },
      ...AUDIT,
    };
    expect(
      validateRelationDeleteExportStrict('SysMedicalOrderFrequency_DeleteForm', freq),
    ).toBeNull();
    expect(freq).toEqual({ keyValue: 7, entity: { yzpcId: 7 } });
    // Tier1 dot-2507 prune tiếp về đúng {keyValue} như cũ.
    expect(
      validateSysMedicalOrderFrequencyRead('SysMedicalOrderFrequency_DeleteForm', freq),
    ).toBeNull();
    expect(freq).toEqual({ keyValue: 7 });

    const rehab: Record<string, unknown> = {
      sfxmdzId: 'dz1',
      entity: { sfxmdzId: 'dz1', kfsfxmCode: 'KF1', ...AUDIT },
      ...AUDIT,
    };
    expect(
      validateRelationDeleteExportStrict('RehabChargeItemComparison_DeleteForm', rehab),
    ).toBeNull();
    expect(rehab).toEqual({
      keyValue: 'dz1',
      entity: { sfxmdzId: 'dz1' },
    });
    expect(validateRehabChargeItemComparisonDelete(rehab)).toBeNull();
  });

  it('DeleteForm: alias lệch/rỗng-cạnh-thật/entity PK lệch chặn', () => {
    const bad: [string, Record<string, unknown>][] = [
      ['SysMedicineUsage_DeleteForm', { keyValue: 5, yfId: 6 }],
      ['SysMedicineUsage_DeleteForm', { keyValue: 5, id: 6 }],
      ['SysMedicineUsage_DeleteForm', { keyValue: '', yfId: 5 }],
      ['SysMedicineUsage_DeleteForm', { keyValue: 5, entity: { yfId: 6 } }],
      ['SysMedicineUsage_DeleteForm', { keyValue: 5, entity: [{ yfId: 5 }] }],
      ['SysMedicineUsage_DeleteForm', { entity: { yfId: 5 } }],
      ['SysMedicineUsage_DeleteForm', { keyValue: '5.5' }],
      ['SysMedicineUsage_DeleteForm', { keyValue: 0 }],
      ['SysMedicalOrderFrequency_DeleteForm', { keyValue: 7, YZPCID: 8 }],
      ['SysMedicalOrderFrequency_DeleteForm', { keyValue: 7, entity: 'x' }],
      ['RehabChargeItemComparison_DeleteForm', { keyValue: 'a', id: 'b' }],
      ['RehabChargeItemComparison_DeleteForm', { keyValue: 'a b' }],
      [
        'RehabChargeItemComparison_DeleteForm',
        { keyValue: 'a', Entity: { sfxmdzId: 'a' }, entity: { sfxmdzId: 'a' } },
      ],
      ['RehabChargeItemComparison_DeleteForm', { sfxmdzId: '  ' }],
    ];
    for (const [action, payload] of bad) {
      expect(validateRelationDeleteExportStrict(action, payload)).not.toBeNull();
    }
    // Alias khớp nhau mọi hoa/thường gộp canonical.
    const ok: Record<string, unknown> = { KEYVALUE: '5', yfId: 5, id: '05' };
    expect(validateRelationDeleteExportStrict('SysMedicineUsage_DeleteForm', ok)).toBeNull();
    expect(ok).toEqual({ keyValue: 5 });
  });

  it('DeptWard + Staff relation: hợp lệ qua, audit/top lạ cắt, list chuẩn hóa', () => {
    const dept: Record<string, unknown> = {
      keyValue: 'dept1',
      wardList: 'bq1, bq2,bq1',
      entity: { Id: 'dept1', ...AUDIT },
      ...AUDIT,
    };
    expect(validateRelationDeleteExportStrict('Department_UpdateDeptWard', dept)).toBeNull();
    expect(dept).toEqual({ keyValue: 'dept1', wardList: 'bq1,bq2' });
    expect(validateDepartmentWardSubmit(dept)).toBeNull();

    const cases: [string, string, 'dutyList' | 'wardList' | 'zsCode', string][] = [
      ['Staff_UpdateStaffDuty', 'dutyList', 'dutyList', 'vị trí nhân viên'],
      ['Staff_UpdateStaffWard', 'wardList', 'wardList', 'khu bệnh'],
      ['Staff_UpdateStaffConsult', 'zsCode', 'zsCode', 'phòng khám'],
    ];
    for (const [action, field, tierField, label] of cases) {
      const payload: Record<string, unknown> = {
        keyValue: 'nv1',
        [field]: ['a', ' b ', 'a'],
        entity: { Id: 'nv1', ...AUDIT },
        ...AUDIT,
      };
      expect(validateRelationDeleteExportStrict(action, payload)).toBeNull();
      expect(payload).toEqual({ keyValue: 'nv1', [field]: 'a,b' });
      expect(validateStaffRelationSubmit(payload, tierField, label)).toBeNull();

      // '' tường minh = xóa hết liên kết như gốc, giữ nguyên.
      const clear: Record<string, unknown> = { keyValue: 'nv1', [field]: '' };
      expect(validateRelationDeleteExportStrict(action, clear)).toBeNull();
      expect(clear).toEqual({ keyValue: 'nv1', [field]: '' });
    }
  });

  it('DeptWard + Staff relation: alias khóa/list lệch, thiếu list/khóa chặn', () => {
    const bad: [string, Record<string, unknown>][] = [
      ['Department_UpdateDeptWard', { keyValue: 'd1', id: 'd2', wardList: '' }],
      ['Department_UpdateDeptWard', { keyValue: 'd1', departmentId: 'd2', wardList: '' }],
      ['Department_UpdateDeptWard', { keyValue: 'd1' }],
      ['Department_UpdateDeptWard', { wardList: 'bq1' }],
      ['Department_UpdateDeptWard', { keyValue: 'd1', wardList: ['a,b'] }],
      ['Staff_UpdateStaffDuty', { keyValue: 'nv1', id: 'nv2', dutyList: '' }],
      ['Staff_UpdateStaffDuty', { KEYVALUE: 'nv1', id: 'nv2', dutyList: '' }],
      ['Staff_UpdateStaffDuty', { keyValue: '', id: 'nv1', dutyList: '' }],
      ['Staff_UpdateStaffDuty', { keyValue: 'nv1' }],
      ['Staff_UpdateStaffWard', { keyValue: 'nv1', wardList: 'a', WARDLIST: 'b' }],
      ['Staff_UpdateStaffConsult', { keyValue: 'nv1', zsCode: [{ x: 1 }] }],
      ['Staff_UpdateStaffConsult', { keyValue: 123, zsCode: '' }],
    ];
    for (const [action, payload] of bad) {
      expect(validateRelationDeleteExportStrict(action, payload)).not.toBeNull();
    }
    // Alias list khớp sau chuẩn hóa gộp canonical; id khớp khóa giữ.
    const ok: Record<string, unknown> = {
      keyValue: 'nv1',
      id: 'nv1',
      dutyList: 'a,b',
      DUTYLIST: ['a', 'b'],
    };
    expect(validateRelationDeleteExportStrict('Staff_UpdateStaffDuty', ok)).toBeNull();
    expect(ok).toEqual({ keyValue: 'nv1', dutyList: 'a,b' });
  });

  it('Export: hợp lệ UI (cookie cols) qua, top lạ cắt, tier1 quyết tiếp', () => {
    const payload: Record<string, unknown> = {
      keyword: 'nguyen',
      colStanWidth: 70,
      isContainFilter: true,
      entity: { ...AUDIT },
      page: 1,
      rows: 500,
      ...AUDIT,
      keyword2: 'rac',
    };
    // AUDIT.keyword bị ghi đè bởi keyword thật phía trên? Thứ tự
    // spread đặt keyword='rac' sau — đặt lại tường minh.
    payload.keyword = 'nguyen';
    expect(validateRelationDeleteExportStrict('Staff_OutpatientExport', payload)).toBeNull();
    expect(payload).toEqual({
      keyword: 'nguyen',
      colStanWidth: 70,
      isContainFilter: true,
    });
    const cookie = `ExportExcelCols=${encodeURIComponent(
      JSON.stringify([{ Heading: 'Họ tên', Name: 'Name', Width: 60 }]),
    )}`;
    const res = validateStaffExport(payload, cookie);
    expect(res.error).toBeNull();
    expect(res.consumedCookie).toBe(true);
    expect(payload.cols).toEqual([{ Heading: 'Họ tên', Name: 'Name', Width: 60 }]);
  });

  it('Export: alias key gốc gộp keyword, alias lệch chặn, cols giữ nguyên cho tier1', () => {
    const onlyKey: Record<string, unknown> = { key: 'tran', colStanWidth: 70 };
    expect(validateRelationDeleteExportStrict('Staff_OutpatientExport', onlyKey)).toBeNull();
    expect(onlyKey).toEqual({ keyword: 'tran', colStanWidth: 70 });

    const emptyKeyword: Record<string, unknown> = { keyword: '', key: 'tran' };
    expect(validateRelationDeleteExportStrict('Staff_OutpatientExport', emptyKeyword)).toBeNull();
    expect(emptyKeyword).toEqual({ keyword: 'tran' });

    const cols = [{ Heading: 'Họ tên', Name: 'Name', Width: 60 }];
    const withCols: Record<string, unknown> = {
      cols,
      KEYWORD: 'a',
      keyword: 'a',
      CreatorCode: 'hacker',
    };
    expect(validateRelationDeleteExportStrict('Staff_OutpatientExport', withCols)).toBeNull();
    expect(withCols).toEqual({ cols, keyword: 'a' });

    for (const payload of [
      { keyword: 'a', key: 'b' },
      { keyword: 'a', KEYWORD: 'b' },
      { cols, COLS: [] },
      { colStanWidth: 70, COLSTANWIDTH: 71 },
      { isContainFilter: true, ISCONTAINFILTER: false },
    ]) {
      expect(validateRelationDeleteExportStrict('Staff_OutpatientExport', payload)).not.toBeNull();
    }
  });

  it('action ngoài họ fail-closed', () => {
    expect(
      validateRelationDeleteExportStrict('Role_SubmitRoleUser', { keyValue: 'x' }),
    ).not.toBeNull();
  });
});
