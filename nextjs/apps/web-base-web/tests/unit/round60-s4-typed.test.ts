import { describe, expect, it } from 'vitest';
import { BASE_READ_ACTIONS, BASE_WRITE_ACTIONS } from '@/lib/base-actions';
import {
  BASE_TYPED_ROWS_ACTIONS,
  EmpowermentPharmacyDepartmentRowsSchema,
  SysPharmacyDepartmentRowsSchema,
  WardStaffSelectRowsSchema,
  baseRowsSchemaForAction,
  parseBaseEnvelope,
} from '@/lib/base-api';

/**
 * Vòng 60 S4 — typed fail-closed ba action 'rows' cuối cùng còn
 * qua BaseRowsSchema record lỏng, đóng họ rows 23/23. Spec gốc
 * đối chiếu trực tiếp HOSP.API BaseController + repo/entity:
 * - Ward_Selectzccx: IList<Getcz> {gh, Name, zc} từ Sys_Staff
 *   cùng tổ chức, zt='1', zc gốc zrys/hsz/zlsz theo xz và cột zc
 *   trả nhãn CASE đúng ba giá trị; gh là giá trị chọn.
 * - SysMedicine_GetAllYfbm: IList<SysPharmacyDepartmentEntity>
 *   xt_yfbm cùng tổ chức phiên, zt='1', đủ 17 property, yjbmjb
 *   byte, repo chặn trùng yfbmCode trong tổ chức.
 * - SysMedicine_GetEmpowermentPharmacyDepartment: List<
 *   SysPharmacyDepartmentVEntity> V_S_xt_yfbm, zt='1', 8
 *   property.
 * Payload lệch phải fail để BFF hiện lỗi tường minh tiếng Việt,
 * không lọc lặng thành danh sách chọn thiếu/rỗng giả; [] thật,
 * 0 thật, null/trắng thật đúng cột gốc và trường lạ passthrough
 * giữ nguyên. Action 'rows' ngoài bảng fail-closed.
 */

const wardStaff = {
  gh: 'BS001',
  Name: 'Nguyễn Văn A',
  zc: 'Trưởng khoa',
};

const pharmacyDept = {
  yfbmId: 1,
  yfbmCode: 'KDT01',
  yfbmmc: 'Khoa dược trung tâm',
  OrganizeId: 'org-1',
  ksCode: 'KD01',
  ynwbz: '1',
  yjbmjb: 0,
  fybz: '1',
  mzzybz: '1',
  jsfs: null,
  py: 'KDT',
  CreatorCode: '000000',
  CreateTime: '2026-01-01T00:00:00',
  LastModifyTime: null,
  LastModifierCode: null,
  zt: '1',
  px: 0,
};

const empowermentDept = {
  yfbmId: 1,
  yfbmmc: 'Khoa dược trung tâm',
  yfbmCode: 'KDT01',
  OrganizeId: 'org-1',
  mzzybz: '1',
  yjbmjb: 0,
  ksCode: 'KD01',
  zt: '1',
};

function sparse<T>(row: T): unknown[] {
  const rows: unknown[] = [row];
  rows.length = 3;
  rows[2] = row;
  return rows;
}

describe('vòng 60 S4 ba selector rows cuối typed fail-closed', () => {
  it('định tuyến đúng schema; rows typed đủ 23/23 allowlist, ngoài bảng fail', () => {
    expect(baseRowsSchemaForAction('Ward_Selectzccx')).toBe(
      WardStaffSelectRowsSchema,
    );
    expect(baseRowsSchemaForAction('SysMedicine_GetAllYfbm')).toBe(
      SysPharmacyDepartmentRowsSchema,
    );
    expect(
      baseRowsSchemaForAction('SysMedicine_GetEmpowermentPharmacyDepartment'),
    ).toBe(EmpowermentPharmacyDepartmentRowsSchema);
    const rowsActions = [
      ...Object.entries(BASE_READ_ACTIONS),
      ...Object.entries(BASE_WRITE_ACTIONS),
    ]
      .filter(([, kind]) => kind === 'rows')
      .map(([action]) => action)
      .sort();
    expect(rowsActions).toHaveLength(23);
    expect([...BASE_TYPED_ROWS_ACTIONS].sort()).toEqual(rowsActions);
    for (const action of rowsActions) {
      expect(baseRowsSchemaForAction(action).safeParse([]).success).toBe(true);
    }
    const unknown = baseRowsSchemaForAction('SysMedicine_GetGridJson');
    expect(unknown.safeParse([]).success).toBe(false);
    expect(unknown.safeParse([{ gh: 'BS001' }]).success).toBe(false);
    expect(baseRowsSchemaForAction('constructor').safeParse([]).success).toBe(
      false,
    );
  });

  it('Ward_Selectzccx: [] thật, ba nhãn zc, Name null/trắng và trường lạ giữ', () => {
    expect(WardStaffSelectRowsSchema.parse([])).toEqual([]);
    const rows = WardStaffSelectRowsSchema.parse([
      wardStaff,
      { gh: 'DD002', Name: null, zc: 'Y tá trưởng' },
      {
        gh: 'KTV003',
        Name: '   ',
        zc: 'Trưởng kỹ thuật viên phục hồi chức năng',
        truongLa: 1,
      },
    ]) as Record<string, unknown>[];
    expect(rows).toHaveLength(3);
    expect(rows[1]?.Name).toBeNull();
    expect(rows[2]?.Name).toBe('   ');
    expect(rows[2]?.truongLa).toBe(1);
  });

  it('Ward_Selectzccx: lệch hình Getcz, zc lạ, trùng gh và mảng thưa đều fail', () => {
    const bad: unknown[] = [
      null,
      {},
      'BS001',
      [null],
      [{}],
      [{ ...wardStaff, gh: '' }],
      [{ ...wardStaff, gh: '   ' }],
      [{ ...wardStaff, gh: null }],
      [{ ...wardStaff, gh: 1 }],
      [{ ...wardStaff, gh: '*' }],
      [{ ...wardStaff, gh: 'NaN' }],
      [{ ...wardStaff, gh: 'Infinity' }],
      [{ ...wardStaff, Name: 1 }],
      [{ ...wardStaff, zc: 'zrys' }],
      [{ ...wardStaff, zc: null }],
      [{ ...wardStaff, zc: '' }],
      [{ gh: 'BS001', Name: 'A' }],
      [wardStaff, { ...wardStaff, gh: ' bs001 ' }],
      sparse(wardStaff),
    ];
    for (const payload of bad) {
      expect(WardStaffSelectRowsSchema.safeParse(payload).success).toBe(false);
    }
    expect(() =>
      parseBaseEnvelope(
        { code: 10000, data: [{ ...wardStaff, zc: 'zrys' }] },
        WardStaffSelectRowsSchema,
      ),
    ).toThrow('Dữ liệu trả về không đúng định dạng');
  });

  it('GetAllYfbm: [] thật, 0/null/trắng thật và trường lạ giữ nguyên', () => {
    expect(SysPharmacyDepartmentRowsSchema.parse([])).toEqual([]);
    const rows = SysPharmacyDepartmentRowsSchema.parse([
      pharmacyDept,
      {
        ...pharmacyDept,
        yfbmId: 2,
        yfbmCode: null,
        yfbmmc: '   ',
        ksCode: null,
        ynwbz: null,
        yjbmjb: 255,
        fybz: null,
        mzzybz: null,
        py: null,
        CreatorCode: null,
        px: null,
        truongLa: 'x',
      },
      // Mã trắng thật không tính khóa trùng như mã không trắng.
      { ...pharmacyDept, yfbmId: 3, yfbmCode: '  ' },
      { ...pharmacyDept, yfbmId: 4, yfbmCode: '' },
    ]) as Record<string, unknown>[];
    expect(rows).toHaveLength(4);
    expect(rows[0]?.yjbmjb).toBe(0);
    expect(rows[0]?.px).toBe(0);
    expect(rows[0]?.jsfs).toBeNull();
    expect(rows[1]?.yfbmCode).toBeNull();
    expect(rows[1]?.truongLa).toBe('x');
  });

  it('GetAllYfbm: lệch entity, zt khác 1, byte hỏng, trùng khóa và mảng thưa fail', () => {
    const { px: _px, ...thieuPx } = pharmacyDept;
    const bad: unknown[] = [
      null,
      {},
      [null],
      [{}],
      [thieuPx],
      [{ ...pharmacyDept, yfbmId: '1' }],
      [{ ...pharmacyDept, yfbmId: 1.5 }],
      [{ ...pharmacyDept, yfbmId: 2147483648 }],
      [{ ...pharmacyDept, yfbmCode: 1 }],
      [{ ...pharmacyDept, OrganizeId: '' }],
      [{ ...pharmacyDept, OrganizeId: '   ' }],
      [{ ...pharmacyDept, OrganizeId: null }],
      [{ ...pharmacyDept, yjbmjb: -1 }],
      [{ ...pharmacyDept, yjbmjb: 256 }],
      [{ ...pharmacyDept, yjbmjb: 1.5 }],
      [{ ...pharmacyDept, yjbmjb: '0' }],
      [{ ...pharmacyDept, yjbmjb: null }],
      [{ ...pharmacyDept, CreateTime: '' }],
      [{ ...pharmacyDept, CreateTime: null }],
      [{ ...pharmacyDept, LastModifyTime: 1 }],
      [{ ...pharmacyDept, zt: '0' }],
      [{ ...pharmacyDept, zt: 1 }],
      [{ ...pharmacyDept, zt: null }],
      [{ ...pharmacyDept, px: '0' }],
      [{ ...pharmacyDept, px: 1.5 }],
      [pharmacyDept, { ...pharmacyDept, yfbmCode: 'KDT02' }],
      [pharmacyDept, { ...pharmacyDept, yfbmId: 2, yfbmCode: ' kdt01 ' }],
      sparse(pharmacyDept),
    ];
    for (const payload of bad) {
      expect(SysPharmacyDepartmentRowsSchema.safeParse(payload).success).toBe(
        false,
      );
    }
  });

  it('GetEmpowerment: [] thật, 0/null thật giữ; lệch view/trùng khóa/thưa fail', () => {
    expect(EmpowermentPharmacyDepartmentRowsSchema.parse([])).toEqual([]);
    const rows = EmpowermentPharmacyDepartmentRowsSchema.parse([
      empowermentDept,
      {
        ...empowermentDept,
        yfbmId: 2,
        yfbmCode: null,
        yfbmmc: null,
        mzzybz: null,
        ksCode: '   ',
        truongLa: true,
      },
    ]) as Record<string, unknown>[];
    expect(rows).toHaveLength(2);
    expect(rows[0]?.yjbmjb).toBe(0);
    expect(rows[1]?.yfbmmc).toBeNull();
    expect(rows[1]?.truongLa).toBe(true);

    const { ksCode: _ksCode, ...thieuKsCode } = empowermentDept;
    const bad: unknown[] = [
      null,
      {},
      [null],
      [{}],
      [thieuKsCode],
      [{ ...empowermentDept, yfbmId: '1' }],
      [{ ...empowermentDept, yfbmmc: 1 }],
      [{ ...empowermentDept, OrganizeId: ' ' }],
      [{ ...empowermentDept, OrganizeId: null }],
      [{ ...empowermentDept, yjbmjb: 256 }],
      [{ ...empowermentDept, yjbmjb: null }],
      [{ ...empowermentDept, zt: '0' }],
      [{ ...empowermentDept, zt: null }],
      [empowermentDept, { ...empowermentDept, yfbmCode: 'KDT02' }],
      [empowermentDept, { ...empowermentDept, yfbmId: 2, yfbmCode: 'KDT01' }],
      sparse(empowermentDept),
    ];
    for (const payload of bad) {
      expect(
        EmpowermentPharmacyDepartmentRowsSchema.safeParse(payload).success,
      ).toBe(false);
    }
    expect(() =>
      parseBaseEnvelope(
        { code: 10000, data: [{ ...empowermentDept, zt: '0' }] },
        EmpowermentPharmacyDepartmentRowsSchema,
      ),
    ).toThrow('Dữ liệu trả về không đúng định dạng');
  });
});
