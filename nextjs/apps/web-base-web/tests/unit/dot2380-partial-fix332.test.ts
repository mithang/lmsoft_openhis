import { describe, expect, it } from 'vitest';
import { baseRowSchemaForAction, parseBaseEnvelope } from '@/lib/base-api';
import { BASE_READ_ACTIONS } from '@/lib/base-actions';

/**
 * dot-2380 (partial-fix332, verify377): nhóm đồng nhất tiếp theo trong
 * 10 action kind 'row' còn record lỏng của web-base-web (15/25 đã typed
 * dot-2375..2378) — Application/ItemsData/ItemsType GetFormJson, port
 * schema web-base-hosp dot-2372 sau đối chiếu spec trực tiếp:
 * - BaseController.Sys.cs:612 Application_GetFormJson =
 *   ISysApplicationRepo.FindEntity(Key(r)); BaseController.Sys2.cs:66/133
 *   ItemsData/ItemsType_GetFormJson = FindEntity(Key(r)) của
 *   SysItemsDetail/SysItems repository. Key=P trim bỏ khóa trắng,
 *   không khóa/không thấy -> data null giữ nguyên. FindEntity chỉ query
 *   PK, không lọc OrganizeId nên TopOrganizeId/OrganizeId giữ nullable
 *   bảo thủ (ItemsData OrganizeId '*' dùng chung thật).
 * - Entity Domain/Entity/SystemManage: SysApplicationEntity 8 property
 *   (Id/Name/Host + audit, KHÔNG có px — khác auditShape web dot-2376
 *   có px nên không spread nguyên), SysItemsDetailEntity 14 property
 *   (thêm TopOrganizeId/OrganizeId/ItemId/ParentId/Code/Description,
 *   px int?), SysItemsEntity 11 property (ParentId/Code/Description,
 *   px int?). String còn lại null/trắng thật (nullability cột chưa
 *   chứng minh, mẫu dot-2235; ParentId null, zt '0' thật),
 *   CreatorCode/LastModifierCode/zt string, CreateTime DateTime
 *   non-nullable chuỗi không trắng (Newtonsoft không bỏ null nên mọi
 *   property luôn có mặt), LastModifyTime DateTime?.
 * Trước sửa record lỏng cho {}/{Id:5}/{zt:1} qua như bản ghi thật; nay
 * typed fail-closed theo action, passthrough field lạ. 7 'row' còn lại
 * (Duty/Organize/Department/Ward/User/SysMedicine_GetFormJson/
 * SysMedicine_GetKssById) giữ record lỏng — residual riêng từng nhóm.
 */

const AUDIT = {
  CreatorCode: '000000',
  CreateTime: '2026-12-01 08:00:00',
  LastModifyTime: null,
  LastModifierCode: null,
  zt: '1',
};

const VALID: Array<[string, Record<string, unknown>]> = [
  [
    'Application_GetFormJson',
    {
      Id: 'app-1',
      Name: 'Hệ thống quản trị',
      Host: 'http://127.0.0.1:3538',
      ...AUDIT,
    },
  ],
  [
    'ItemsData_GetFormJson',
    {
      Id: 'item-1',
      TopOrganizeId: 'org-top',
      OrganizeId: '*',
      ItemId: 'type-1',
      ParentId: null,
      Name: 'Nam',
      Code: '1',
      Description: null,
      px: null,
      ...AUDIT,
      zt: '0',
    },
  ],
  [
    'ItemsType_GetFormJson',
    {
      Id: 'type-1',
      ParentId: '0',
      Name: 'Giới tính',
      Code: 'Sex',
      Description: '',
      px: 1,
      ...AUDIT,
    },
  ],
];

describe('dot-2380 base-web typed row Application/ItemsData/ItemsType', () => {
  it('cả 3 action khai row, entity đúng spec giữ nguyên kể cả null/zt 0 thật', () => {
    for (const [action, row] of VALID) {
      expect(BASE_READ_ACTIONS[action], action).toBe('row');
      expect(baseRowSchemaForAction(action).parse(row), action).toEqual(row);
    }
    // Legacy: Name/Host/CreatorCode null, CreateTime mặc định,
    // field lạ passthrough; Application không có px vẫn hợp lệ.
    const legacy = {
      Id: 'app-2',
      Name: null,
      Host: null,
      CreatorCode: null,
      CreateTime: '0001-01-01 00:00:00',
      LastModifyTime: '2026-12-02 09:30:00',
      LastModifierCode: '000000',
      zt: '0',
      extraCol: 'x',
    };
    expect(baseRowSchemaForAction('Application_GetFormJson').parse(legacy)).toEqual(
      legacy,
    );
  });

  it('data lệch spec fail-closed, không qua như bản ghi thật', () => {
    const application = VALID[0][1];
    const itemsData = VALID[1][1];
    const itemsType = VALID[2][1];
    const bad: Array<[string, unknown]> = [
      ['Application_GetFormJson', {}],
      ['Application_GetFormJson', { ...application, Id: 5 }],
      ['Application_GetFormJson', { ...application, Id: '' }],
      ['Application_GetFormJson', { ...application, Id: '  ' }],
      ['Application_GetFormJson', { ...application, Id: null }],
      ['Application_GetFormJson', { ...application, Name: 1 }],
      ['Application_GetFormJson', { ...application, Host: true }],
      ['Application_GetFormJson', { ...application, zt: 1 }],
      ['Application_GetFormJson', { ...application, CreateTime: null }],
      ['Application_GetFormJson', { ...application, CreateTime: '  ' }],
      ['Application_GetFormJson', { ...application, LastModifyTime: 5 }],
      // Thiếu field entity luôn serialize (Newtonsoft không bỏ null).
      ['Application_GetFormJson', { Id: 'app-1', Name: 'x' }],
      ['ItemsData_GetFormJson', {}],
      ['ItemsData_GetFormJson', { ...itemsData, Id: 7 }],
      ['ItemsData_GetFormJson', { ...itemsData, TopOrganizeId: 5 }],
      ['ItemsData_GetFormJson', { ...itemsData, OrganizeId: 5 }],
      ['ItemsData_GetFormJson', { ...itemsData, ItemId: 5 }],
      ['ItemsData_GetFormJson', { ...itemsData, ParentId: 5 }],
      ['ItemsData_GetFormJson', { ...itemsData, Code: true }],
      ['ItemsData_GetFormJson', { ...itemsData, Description: 3 }],
      ['ItemsData_GetFormJson', { ...itemsData, px: '1' }],
      ['ItemsData_GetFormJson', { ...itemsData, px: 1.5 }],
      ['ItemsData_GetFormJson', { ...itemsData, px: 2147483648 }],
      ['ItemsData_GetFormJson', { ...itemsData, zt: 0 }],
      ['ItemsData_GetFormJson', { Id: 'item-1', Code: '1' }],
      ['ItemsType_GetFormJson', {}],
      ['ItemsType_GetFormJson', { ...itemsType, Id: null }],
      ['ItemsType_GetFormJson', { ...itemsType, Id: ' ' }],
      ['ItemsType_GetFormJson', { ...itemsType, ParentId: 0 }],
      ['ItemsType_GetFormJson', { ...itemsType, Name: 1 }],
      ['ItemsType_GetFormJson', { ...itemsType, px: '1' }],
      ['ItemsType_GetFormJson', { ...itemsType, px: 1.5 }],
      ['ItemsType_GetFormJson', { ...itemsType, zt: true }],
      ['ItemsType_GetFormJson', { ...itemsType, CreateTime: null }],
      ['ItemsType_GetFormJson', { Id: 'type-1', Code: 'Sex' }],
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
        baseRowSchemaForAction('Application_GetFormJson'),
      ),
    ).toThrowError(expect.objectContaining({ code: 'BAD_SCHEMA' }));
    expect(
      parseBaseEnvelope(
        { code: 10000, data: null },
        baseRowSchemaForAction('ItemsData_GetFormJson'),
      ),
    ).toBeNull();
    expect(() =>
      parseBaseEnvelope(
        { code: 40004, sub_code: 'FAIL', sub_msg: 'Không tìm thấy dữ liệu', data: null },
        baseRowSchemaForAction('ItemsType_GetFormJson'),
      ),
    ).toThrowError(
      expect.objectContaining({ code: 40004, message: 'Không tìm thấy dữ liệu' }),
    );
    // dot-2382: 25/25 'row' đã typed, action ngoài bảng fail-closed.
    expect(
      baseRowSchemaForAction('Unknown_GetFormJson').safeParse({ Id: 'd1' }).success,
    ).toBe(false);
  });
});
