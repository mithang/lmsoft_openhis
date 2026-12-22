import { describe, expect, it } from 'vitest';
import { baseRowSchemaForAction, parseBaseEnvelope } from '@/lib/base-api';
import { BASE_READ_ACTIONS } from '@/lib/base-actions';

/**
 * dot-2376 (partial-fix328, verify368): nhóm đồng nhất tiếp theo trong
 * 24 action kind 'row' còn record lỏng của web-base-web (SurgeryUp đã
 * typed dot-2375) — 7 GetFormJson từ điển PK int, port schema đã có ở
 * web-base-hosp dot-2363 (cùng HOSP.API BaseController.Catalog.cs):
 * SysNation/SysNationality GetForm -> FindEntity(keyValue),
 * SysMedicineUsage GetMedicineUsageEntity -> FindEntity(yfId),
 * SysMedicineFormulation/SysMedicineUnit/SysMedicineClassification/
 * SysMedicineStorageIOMode FindEntity(KeyInt); không khóa/không thấy
 * -> data null giữ nguyên. Entity Domain/Entity (EntityBase không có
 * property, các entity này không có OrganizeId nên không đặt điều
 * kiện tổ chức): PK int (mzId/gjId/yfId/jxId/ypdwId/ypflId/crkfsId),
 * code+name string, field phụ string (py; Usage thêm yplx,
 * Classification thêm bz, StorageIOMode crkbz thay py, Unit không
 * py), CreatorCode/LastModifierCode/zt string, CreateTime DateTime
 * non-nullable (Newtonsoft không bỏ null nên mọi property luôn có
 * mặt), LastModifyTime DateTime?, px int?. String C# nhận null/trắng
 * thật (nullability cột chưa chứng minh, mẫu dot-2235) nên chỉ chặn
 * sai kiểu/thiếu field, riêng CreateTime chuỗi không trắng. Trước
 * sửa BaseRowSchema record lỏng cho {}/{mzId:"1"}/{zt:1} qua như bản
 * ghi thật; nay typed fail-closed theo action, passthrough field lạ.
 * 17 'row' còn lại giữ record lỏng — residual riêng từng nhóm.
 */

const AUDIT = {
  CreatorCode: '000000',
  CreateTime: '2026-12-01 08:00:00',
  LastModifyTime: null,
  LastModifierCode: null,
  zt: '1',
  px: 1,
};

const VALID: Array<[string, Record<string, unknown>]> = [
  ['SysNation_GetFormJson', { mzId: 1, mzCode: '01', mzmc: 'Kinh', py: 'K', ...AUDIT }],
  ['SysNationality_GetFormJson', { gjId: 2, gjCode: 'VN', gjmc: 'Việt Nam', py: 'VN', ...AUDIT }],
  [
    'SysMedicineUsage_GetFormJson',
    { yfId: 3, yfCode: 'U', yfmc: 'Uống', py: 'U', yplx: null, ...AUDIT },
  ],
  [
    'SysMedicineFormulation_GetFormJson',
    { jxId: 4, jxCode: 'V', jxmc: 'Viên nén', py: 'VN', ...AUDIT },
  ],
  ['SysMedicineUnit_GetFormJson', { ypdwId: 5, ypdwCode: 'V', ypdwmc: 'Viên', ...AUDIT }],
  [
    'SysMedicineClassification_GetFormJson',
    { ypflId: 6, ypflCode: 'KS', ypflmc: 'Kháng sinh', py: 'KS', bz: null, ...AUDIT },
  ],
  [
    'SysMedicineStorageIOMode_GetFormJson',
    { crkfsId: 7, crkfsCode: 'NK', crkfsmc: 'Nhập kho', crkbz: '1', ...AUDIT },
  ],
];

describe('dot-2376 base-web typed row 7 GetFormJson từ điển PK int', () => {
  it('cả 7 action khai row, entity đúng spec giữ nguyên kể cả null thật', () => {
    for (const [action, row] of VALID) {
      expect(BASE_READ_ACTIONS[action], action).toBe('row');
      expect(baseRowSchemaForAction(action).parse(row), action).toEqual(row);
    }
    // Dòng legacy: code/name/py/zt/CreatorCode null, px null, zt '0'
    // đều hợp lệ theo kiểu entity — giữ nguyên; field lạ passthrough.
    const legacy = {
      mzId: 9,
      mzCode: null,
      mzmc: '',
      py: null,
      CreatorCode: null,
      CreateTime: '0001-01-01 00:00:00',
      LastModifyTime: '2026-12-02 09:30:00',
      LastModifierCode: '000000',
      zt: '0',
      px: null,
      extraCol: 'x',
    };
    expect(baseRowSchemaForAction('SysNation_GetFormJson').parse(legacy)).toEqual(legacy);
  });

  it('data lệch spec fail-closed, không qua như bản ghi thật', () => {
    const nation = VALID[0][1];
    const bad: Array<[string, unknown]> = [
      ['SysNation_GetFormJson', {}],
      ['SysNation_GetFormJson', { Id: 1, Name: 'Kinh' }],
      ['SysNation_GetFormJson', { ...nation, mzId: '1' }],
      ['SysNation_GetFormJson', { ...nation, mzId: 1.5 }],
      ['SysNation_GetFormJson', { ...nation, mzId: null }],
      ['SysNation_GetFormJson', { ...nation, mzId: 2147483648 }],
      ['SysNation_GetFormJson', { ...nation, mzCode: 1 }],
      ['SysNation_GetFormJson', { ...nation, mzmc: true }],
      ['SysNation_GetFormJson', { ...nation, py: { x: 1 } }],
      ['SysNation_GetFormJson', { ...nation, CreatorCode: 5 }],
      ['SysNation_GetFormJson', { ...nation, CreateTime: null }],
      ['SysNation_GetFormJson', { ...nation, CreateTime: 20261201 }],
      ['SysNation_GetFormJson', { ...nation, CreateTime: '  ' }],
      ['SysNation_GetFormJson', { ...nation, LastModifyTime: 5 }],
      ['SysNation_GetFormJson', { ...nation, LastModifierCode: [] }],
      ['SysNation_GetFormJson', { ...nation, zt: 1 }],
      ['SysNation_GetFormJson', { ...nation, zt: true }],
      ['SysNation_GetFormJson', { ...nation, px: '1' }],
      ['SysNation_GetFormJson', { ...nation, px: 1.5 }],
      // Thiếu field entity luôn serialize (Newtonsoft không bỏ null).
      ['SysNationality_GetFormJson', { gjId: 2, gjCode: 'VN', gjmc: 'Việt Nam' }],
      ['SysMedicineUsage_GetFormJson', { ...VALID[2][1], yplx: 2 }],
      ['SysMedicineFormulation_GetFormJson', { ...VALID[3][1], jxId: '4' }],
      ['SysMedicineUnit_GetFormJson', { ...VALID[4][1], ypdwmc: null, zt: 0 }],
      ['SysMedicineClassification_GetFormJson', { ...VALID[5][1], bz: ['x'] }],
      ['SysMedicineStorageIOMode_GetFormJson', { ...VALID[6][1], crkbz: { x: 1 } }],
      ['SysMedicineStorageIOMode_GetFormJson', {}],
    ];
    for (const [action, data] of bad) {
      expect(
        baseRowSchemaForAction(action).safeParse(data).success,
        `${action} ${JSON.stringify(data)}`,
      ).toBe(false);
    }
  });

  it('envelope: data lệch spec BAD_SCHEMA, null/40004 giữ nguyên, row ngoài bảng fail-closed (dot-2382)', () => {
    expect(() =>
      parseBaseEnvelope(
        { code: 10000, data: { mzId: '1' } },
        baseRowSchemaForAction('SysNation_GetFormJson'),
      ),
    ).toThrowError(expect.objectContaining({ code: 'BAD_SCHEMA' }));
    expect(
      parseBaseEnvelope(
        { code: 10000, data: null },
        baseRowSchemaForAction('SysNation_GetFormJson'),
      ),
    ).toBeNull();
    expect(() =>
      parseBaseEnvelope(
        { code: 40004, sub_code: 'FAIL', sub_msg: 'Không tìm thấy dân tộc', data: null },
        baseRowSchemaForAction('SysNation_GetFormJson'),
      ),
    ).toThrowError(expect.objectContaining({
      code: 40004, message: 'Không tìm thấy dân tộc',
    }));
    // dot-2382: 25/25 'row' đã typed, action ngoài bảng fail-closed.
    expect(
      baseRowSchemaForAction('Unknown_GetFormJson').safeParse({ Id: 'a1' }).success,
    ).toBe(false);
  });
});
