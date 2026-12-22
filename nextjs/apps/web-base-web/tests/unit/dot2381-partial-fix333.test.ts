import { describe, expect, it } from 'vitest';
import { baseRowSchemaForAction, parseBaseEnvelope } from '@/lib/base-api';
import { BASE_READ_ACTIONS } from '@/lib/base-actions';

/**
 * dot-2381 (partial-fix333, verify378): nhóm đồng nhất tiếp theo trong
 * 7 action kind 'row' còn record lỏng của web-base-web (18/25 đã typed
 * dot-2375..2380) — Organize/Department/Duty GetFormJson, port schema
 * web-base-hosp dot-2370 sau đối chiếu spec trực tiếp:
 * - BaseController.Sys.cs:86/207 Organize/Department_GetFormJson =
 *   FindEntity(Key(r)); :296 Duty_GetFormJson = ISysDutyRepo.GetForm
 *   (Key(r)) = FindEntity(keyValue) (SysDutyRepo). Key=P trim bỏ khóa
 *   trắng, không khóa/không thấy -> data null giữ nguyên.
 *   RepositoryBase.FindEntity:61 chỉ query PK Id=@pk, không lọc
 *   OrganizeId nên OrganizeId/TopOrganizeId giữ nullable bảo thủ,
 *   Id không trắng (query equality theo khóa).
 * - Entity Domain/Entity/SystemManage: SysOrganizeEntity 24 property,
 *   SysDepartmentEntity 20 (mzzybz byte non-nullable 0..255, yjbz bool
 *   non-nullable, UploadYB/RevokeYB int?), SysDutyEntity 10; px int?,
 *   LastModifyTime DateTime?, string còn lại null/trắng thật
 *   (nullability cột chưa chứng minh, mẫu dot-2235; ParentId/Email/
 *   Description null, zt '0' thật), CreatorCode/LastModifierCode/zt
 *   string, CreateTime DateTime non-nullable chuỗi không trắng
 *   (Newtonsoft không bỏ null nên mọi property luôn có mặt).
 * Trước sửa record lỏng cho {}/{Id:5}/{zt:1} qua như bản ghi thật; nay
 * typed fail-closed theo action, passthrough field lạ. 4 'row' còn lại
 * (Ward/User/SysMedicine_GetFormJson/SysMedicine_GetKssById) giữ
 * record lỏng — residual riêng từng nhóm.
 */

const AUDIT = {
  CreatorCode: '000000',
  CreateTime: '2026-12-01 08:00:00',
  LastModifyTime: null,
  LastModifierCode: null,
  zt: '1',
  px: null,
};

const VALID: Array<[string, Record<string, unknown>]> = [
  [
    'Organize_GetFormJson',
    {
      Id: 'org-1',
      ParentId: 'org-top',
      TopOrganizeId: 'org-top',
      Name: 'Bệnh viện mẫu',
      Code: 'BV01',
      ShortName: 'BV',
      CategoryCode: '1',
      ManagerCode: '000000',
      TelePhone: '0900000000',
      WeChat: null,
      Fax: null,
      Email: null,
      AreaId: null,
      Address: 'Địa chỉ mẫu',
      Description: null,
      gjjgdm: null,
      ybxzqhCode: null,
      ybxzqhName: null,
      ...AUDIT,
      zt: '0',
    },
  ],
  [
    'Department_GetFormJson',
    {
      Id: 'dept-1',
      OrganizeId: 'org-1',
      TopOrganizeId: 'org-top',
      ParentId: null,
      Name: 'Khoa Nội',
      Code: 'K01',
      py: 'KN',
      mzzybz: 0,
      yjbz: false,
      zxks: '0',
      ybksbm: null,
      zlks: '1',
      UploadYB: null,
      RevokeYB: 1,
      ...AUDIT,
      px: 2,
    },
  ],
  [
    'Duty_GetFormJson',
    {
      Id: 'duty-1',
      Name: 'Trưởng khoa',
      Code: 'TK',
      Description: null,
      ...AUDIT,
    },
  ],
];

describe('dot-2381 base-web typed row Organize/Department/Duty', () => {
  it('cả 3 action khai row, entity đúng spec giữ nguyên kể cả null/zt 0 thật', () => {
    for (const [action, row] of VALID) {
      expect(BASE_READ_ACTIONS[action], action).toBe('row');
      expect(baseRowSchemaForAction(action).parse(row), action).toEqual(row);
    }
    // Legacy: ParentId/Name/CreatorCode null, CreateTime mặc định,
    // field lạ passthrough; Department mzzybz biên 255/yjbz true.
    const legacy = {
      ...VALID[0][1],
      Id: 'org-2',
      ParentId: null,
      Name: null,
      CreatorCode: null,
      CreateTime: '0001-01-01 00:00:00',
      LastModifyTime: '2026-12-02 09:30:00',
      LastModifierCode: '000000',
      extraCol: 'x',
    };
    expect(baseRowSchemaForAction('Organize_GetFormJson').parse(legacy)).toEqual(
      legacy,
    );
    const deptEdge = { ...VALID[1][1], mzzybz: 255, yjbz: true, UploadYB: 0 };
    expect(baseRowSchemaForAction('Department_GetFormJson').parse(deptEdge)).toEqual(
      deptEdge,
    );
  });

  it('data lệch spec fail-closed, không qua như bản ghi thật', () => {
    const organize = VALID[0][1];
    const department = VALID[1][1];
    const duty = VALID[2][1];
    const bad: Array<[string, unknown]> = [
      ['Organize_GetFormJson', {}],
      ['Organize_GetFormJson', { ...organize, Id: 5 }],
      ['Organize_GetFormJson', { ...organize, Id: '' }],
      ['Organize_GetFormJson', { ...organize, Id: '  ' }],
      ['Organize_GetFormJson', { ...organize, Id: null }],
      ['Organize_GetFormJson', { ...organize, ParentId: 5 }],
      ['Organize_GetFormJson', { ...organize, TopOrganizeId: 5 }],
      ['Organize_GetFormJson', { ...organize, Name: 1 }],
      ['Organize_GetFormJson', { ...organize, TelePhone: true }],
      ['Organize_GetFormJson', { ...organize, gjjgdm: 3 }],
      ['Organize_GetFormJson', { ...organize, px: '1' }],
      ['Organize_GetFormJson', { ...organize, px: 1.5 }],
      ['Organize_GetFormJson', { ...organize, zt: 0 }],
      ['Organize_GetFormJson', { ...organize, CreateTime: null }],
      ['Organize_GetFormJson', { ...organize, CreateTime: '  ' }],
      ['Organize_GetFormJson', { ...organize, LastModifyTime: 5 }],
      // Thiếu field entity luôn serialize (Newtonsoft không bỏ null).
      ['Organize_GetFormJson', { Id: 'org-1', Name: 'x' }],
      ['Department_GetFormJson', {}],
      ['Department_GetFormJson', { ...department, Id: 7 }],
      ['Department_GetFormJson', { ...department, OrganizeId: 5 }],
      ['Department_GetFormJson', { ...department, TopOrganizeId: 5 }],
      ['Department_GetFormJson', { ...department, ParentId: 5 }],
      ['Department_GetFormJson', { ...department, py: 1 }],
      ['Department_GetFormJson', { ...department, mzzybz: '1' }],
      ['Department_GetFormJson', { ...department, mzzybz: 1.5 }],
      ['Department_GetFormJson', { ...department, mzzybz: -1 }],
      ['Department_GetFormJson', { ...department, mzzybz: 256 }],
      ['Department_GetFormJson', { ...department, mzzybz: null }],
      ['Department_GetFormJson', { ...department, yjbz: 'true' }],
      ['Department_GetFormJson', { ...department, yjbz: 1 }],
      ['Department_GetFormJson', { ...department, yjbz: null }],
      ['Department_GetFormJson', { ...department, zxks: true }],
      ['Department_GetFormJson', { ...department, UploadYB: '1' }],
      ['Department_GetFormJson', { ...department, UploadYB: 1.5 }],
      ['Department_GetFormJson', { ...department, RevokeYB: '0' }],
      ['Department_GetFormJson', { ...department, px: 2147483648 }],
      ['Department_GetFormJson', { ...department, zt: 1 }],
      ['Department_GetFormJson', { Id: 'dept-1', Code: 'K01' }],
      ['Duty_GetFormJson', {}],
      ['Duty_GetFormJson', { ...duty, Id: null }],
      ['Duty_GetFormJson', { ...duty, Id: ' ' }],
      ['Duty_GetFormJson', { ...duty, Name: 1 }],
      ['Duty_GetFormJson', { ...duty, Code: true }],
      ['Duty_GetFormJson', { ...duty, Description: 3 }],
      ['Duty_GetFormJson', { ...duty, px: '1' }],
      ['Duty_GetFormJson', { ...duty, px: 1.5 }],
      ['Duty_GetFormJson', { ...duty, zt: true }],
      ['Duty_GetFormJson', { ...duty, CreateTime: null }],
      ['Duty_GetFormJson', { Id: 'duty-1', Code: 'TK' }],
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
        { code: 10000, data: { Id: 5 } },
        baseRowSchemaForAction('Organize_GetFormJson'),
      ),
    ).toThrowError(expect.objectContaining({ code: 'BAD_SCHEMA' }));
    expect(
      parseBaseEnvelope(
        { code: 10000, data: null },
        baseRowSchemaForAction('Department_GetFormJson'),
      ),
    ).toBeNull();
    expect(() =>
      parseBaseEnvelope(
        { code: 40004, sub_code: 'FAIL', sub_msg: 'Không tìm thấy dữ liệu', data: null },
        baseRowSchemaForAction('Duty_GetFormJson'),
      ),
    ).toThrowError(
      expect.objectContaining({ code: 40004, message: 'Không tìm thấy dữ liệu' }),
    );
    // dot-2382: 25/25 'row' đã typed, action ngoài bảng fail-closed.
    expect(
      baseRowSchemaForAction('Unknown_GetFormJson').safeParse({ bqId: 1 }).success,
    ).toBe(false);
  });
});
