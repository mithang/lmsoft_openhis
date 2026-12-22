import { describe, expect, it } from 'vitest';
import { baseRowSchemaForAction, parseBaseEnvelope } from '@/lib/base-api';
import { BASE_READ_ACTIONS } from '@/lib/base-actions';

/**
 * dot-2377 (partial-fix329, verify369): nhóm đồng nhất tiếp theo trong
 * 17 action kind 'row' còn record lỏng của web-base-web (8/25 đã typed
 * dot-2375/2376) — SysDiagnosis/SysGlobalConfig/SysTCMSyndrome
 * GetFormJson, port schema web-base-hosp dot-2365 sau đối chiếu spec
 * trực tiếp BaseController.Catalog.cs: SysTCMSyndrome/SysDiagnosis
 * FindEntity(KeyInt(r)), SysGlobalConfig GetForm(Key(r)) =
 * FindEntity(Id); không khóa/không thấy -> data null giữ nguyên.
 * FindEntity (RepositoryBase) chỉ query PK, không lọc OrganizeId nên
 * OrganizeId TCM/Diagnosis giữ nullable bảo thủ ('*'/legacy). Entity
 * Domain: PK int (zhId/zdId), Id GlobalConfig string không trắng
 * (P(r) trim, bỏ khóa trắng, query equality), string còn lại
 * null/trắng thật (nullability cột chưa chứng minh, mẫu dot-2235),
 * CreatorCode/LastModifierCode/zt string, CreateTime DateTime
 * non-nullable chuỗi không trắng (Newtonsoft không bỏ null nên mọi
 * property luôn có mặt), LastModifyTime DateTime?, px int?. Trước sửa
 * record lỏng cho {}/{zhId:"7"}/{zt:1} qua như bản ghi thật; nay typed
 * fail-closed theo action, passthrough field lạ. 14 'row' còn lại giữ
 * record lỏng — residual riêng từng nhóm.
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
  [
    'SysTCMSyndrome_GetFormJson',
    {
      zhId: 7,
      OrganizeId: '*',
      zhCode: 'ZH01',
      zhmc: 'Chứng hậu',
      py: 'ZH',
      wb: null,
      ...AUDIT,
    },
  ],
  [
    'SysGlobalConfig_GetFormJson',
    {
      Id: 'cfg-1',
      Name: 'Cấu hình',
      Code: 'CFG',
      Value: '1',
      Memo: null,
      ...AUDIT,
    },
  ],
  [
    'SysDiagnosis_GetFormJson',
    {
      zdId: 11,
      OrganizeId: null,
      zdCode: 'J00',
      zdmc: 'Cảm lạnh',
      icd10: 'J00',
      icd10fjm: null,
      py: 'CL',
      wb: null,
      ...AUDIT,
      zdlx: '1',
      ybnhlx: null,
      gjybdm: null,
      zdCode_yb: null,
      zdmc_yb: null,
      mxb: '0',
    },
  ],
];

describe('dot-2377 base-web typed row SysDiagnosis/SysGlobalConfig/SysTCMSyndrome', () => {
  it('cả 3 action khai row, entity đúng spec giữ nguyên kể cả null thật', () => {
    for (const [action, row] of VALID) {
      expect(BASE_READ_ACTIONS[action], action).toBe('row');
      expect(baseRowSchemaForAction(action).parse(row), action).toEqual(row);
    }
    // Legacy: OrganizeId/code/name/zt/CreatorCode null, px null,
    // zt '0' đều hợp lệ theo kiểu entity; field lạ passthrough.
    const legacy = {
      zdId: 12,
      OrganizeId: null,
      zdCode: null,
      zdmc: '',
      icd10: null,
      icd10fjm: null,
      py: null,
      wb: null,
      CreatorCode: null,
      CreateTime: '0001-01-01 00:00:00',
      LastModifyTime: '2026-12-02 09:30:00',
      LastModifierCode: '000000',
      zt: '0',
      px: null,
      zdlx: null,
      ybnhlx: null,
      gjybdm: null,
      zdCode_yb: null,
      zdmc_yb: null,
      mxb: null,
      extraCol: 'x',
    };
    expect(baseRowSchemaForAction('SysDiagnosis_GetFormJson').parse(legacy)).toEqual(legacy);
  });

  it('data lệch spec fail-closed, không qua như bản ghi thật', () => {
    const tcm = VALID[0][1];
    const cfg = VALID[1][1];
    const diag = VALID[2][1];
    const bad: Array<[string, unknown]> = [
      ['SysTCMSyndrome_GetFormJson', {}],
      ['SysTCMSyndrome_GetFormJson', { ...tcm, zhId: '7' }],
      ['SysTCMSyndrome_GetFormJson', { ...tcm, zhId: 1.5 }],
      ['SysTCMSyndrome_GetFormJson', { ...tcm, zhId: null }],
      ['SysTCMSyndrome_GetFormJson', { ...tcm, zhId: 2147483648 }],
      ['SysTCMSyndrome_GetFormJson', { ...tcm, OrganizeId: 5 }],
      ['SysTCMSyndrome_GetFormJson', { ...tcm, zhCode: 1 }],
      ['SysTCMSyndrome_GetFormJson', { ...tcm, zhmc: true }],
      ['SysTCMSyndrome_GetFormJson', { ...tcm, wb: { x: 1 } }],
      ['SysTCMSyndrome_GetFormJson', { ...tcm, CreatorCode: 5 }],
      ['SysTCMSyndrome_GetFormJson', { ...tcm, CreateTime: null }],
      ['SysTCMSyndrome_GetFormJson', { ...tcm, CreateTime: '  ' }],
      ['SysTCMSyndrome_GetFormJson', { ...tcm, LastModifyTime: 5 }],
      ['SysTCMSyndrome_GetFormJson', { ...tcm, zt: 1 }],
      ['SysTCMSyndrome_GetFormJson', { ...tcm, px: '1' }],
      // Thiếu field entity luôn serialize (Newtonsoft không bỏ null).
      ['SysTCMSyndrome_GetFormJson', { zhId: 7, zhCode: 'ZH01', zhmc: 'Chứng hậu' }],
      ['SysGlobalConfig_GetFormJson', {}],
      ['SysGlobalConfig_GetFormJson', { ...cfg, Id: '' }],
      ['SysGlobalConfig_GetFormJson', { ...cfg, Id: '  ' }],
      ['SysGlobalConfig_GetFormJson', { ...cfg, Id: null }],
      ['SysGlobalConfig_GetFormJson', { ...cfg, Id: 5 }],
      ['SysGlobalConfig_GetFormJson', { ...cfg, Value: 1 }],
      ['SysGlobalConfig_GetFormJson', { ...cfg, Memo: ['x'] }],
      ['SysGlobalConfig_GetFormJson', { ...cfg, zt: true }],
      ['SysGlobalConfig_GetFormJson', { ...cfg, px: 1.5 }],
      ['SysDiagnosis_GetFormJson', {}],
      ['SysDiagnosis_GetFormJson', { ...diag, zdId: '11' }],
      ['SysDiagnosis_GetFormJson', { ...diag, OrganizeId: 5 }],
      ['SysDiagnosis_GetFormJson', { ...diag, icd10fjm: 2 }],
      ['SysDiagnosis_GetFormJson', { ...diag, zdlx: 1 }],
      ['SysDiagnosis_GetFormJson', { ...diag, mxb: true }],
      ['SysDiagnosis_GetFormJson', { ...diag, zt: 0 }],
      ['SysDiagnosis_GetFormJson', { zdId: 11, zdCode: 'J00', zdmc: 'Cảm lạnh' }],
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
        { code: 10000, data: { zhId: '7' } },
        baseRowSchemaForAction('SysTCMSyndrome_GetFormJson'),
      ),
    ).toThrowError(expect.objectContaining({ code: 'BAD_SCHEMA' }));
    expect(
      parseBaseEnvelope(
        { code: 10000, data: null },
        baseRowSchemaForAction('SysDiagnosis_GetFormJson'),
      ),
    ).toBeNull();
    expect(() =>
      parseBaseEnvelope(
        { code: 40004, sub_code: 'FAIL', sub_msg: 'Không tìm thấy cấu hình', data: null },
        baseRowSchemaForAction('SysGlobalConfig_GetFormJson'),
      ),
    ).toThrowError(expect.objectContaining({
      code: 40004, message: 'Không tìm thấy cấu hình',
    }));
    // dot-2382: 25/25 'row' đã typed, action ngoài bảng fail-closed.
    expect(
      baseRowSchemaForAction('Unknown_GetFormJson').safeParse({ Id: 'a1' }).success,
    ).toBe(false);
  });
});
