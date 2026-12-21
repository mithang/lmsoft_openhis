import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { callBase, type BaseCallContext } from '@/lib/base-api';

/**
 * dot-2371 (partial-fix323, verify363): nhóm Role/User/Module/
 * ModuleButton trong 9 action kind 'row' entity còn record lỏng —
 * BaseController.Sys.cs / BaseController.UserStaff.cs (HOSP.API):
 * - Role_GetFormJson (Sys :349): IRoleApp.GetForm(Key(r)) =
 *   FindEntity(keyValue) -> SysRoleEntity (Sys_Role, 11 property)
 *   hoặc null.
 * - User_GetFormJson (UserStaff :48): Safe(ISysUserDmnService
 *   .GetSysUserByUserId(Key(r))) — SQL select a.* from Sys_User
 *   where a.Id=@userId -> SysUserVO (SysUserEntity 10 + VO 8 =
 *   18 property; cột Sys_User không có gh/Name/DepartmentCode/
 *   DepartmentName/OrganizeId/OrganizeName/Description/Locked
 *   nên các field VO đó null thật, Locked bool?) hoặc null;
 *   Safe cắt field password/secretkey/accesskey (VO không có
 *   field nào như vậy nên shape giữ nguyên 18 property).
 * - Module_GetFormJson (Sys :478): IModuleApp.GetForm(Key(r)) =
 *   FindEntity(keyValue) -> SysModuleEntity (Sys_Module, 16
 *   property; cột AppId không có trong entity) hoặc null.
 * - ModuleButton_GetFormJson (Sys :530): IModuleButtonApp
 *   .GetForm(Key(r)) = FindEntity(keyValue) ->
 *   SysModuleButtonEntity (Sys_ModuleButton, 12 property) hoặc
 *   null.
 * FindEntity (RepositoryBase:61) chỉ query PK (Id = @pk), User
 * query a.Id = @userId — không lọc OrganizeId nên OrganizeId/
 * TopOrganizeId giữ nullable bảo thủ (Module OrganizeId null/
 * trắng 46/58 dòng thật); Key(r)=P(r) trim, bỏ khóa trắng nên Id
 * trả về không trắng, không thấy -> data null giữ nguyên. Kiểu
 * entity/VO: Id string không trắng, px int?, Locked bool?,
 * LastModifyTime DateTime?, CreateTime DateTime non-nullable
 * chuỗi không trắng, CreatorCode/LastModifierCode/zt + string
 * còn lại null/trắng thật (Sys_Role px null 142/159 + zt '0' 1,
 * Sys_User LanguageType null 10/10 + zt '0' 2, Sys_Module
 * EnName null 56/58 + zt '0' 5, Sys_ModuleButton px null 6/9 —
 * probe DB read-only; mẫu dot-2235; Newtonsoft CreateResponse
 * không bỏ null nên mọi property luôn có mặt). Trước đây
 * BaseRowSchema record lỏng cho {}/{Id:5}/{zt:1} qua BFF như bản
 * ghi thật, form sửa mở trên dữ liệu giả. Nay typed theo action,
 * fail-closed BAD_SCHEMA; data null envelope và lỗi 40004 giữ
 * nguyên; 'row' entity khác (Application/...) không đổi.
 */

const CTX: BaseCallContext = {
  identity: { userCode: '000000', userName: 'Quản trị' },
  organizeId: 'org-1',
};

let nextData: unknown = null;
let nextEnvelope: Record<string, unknown> | null = null;

beforeEach(() => {
  process.env.HOSP_API_URL = 'http://127.0.0.1:5333';
  process.env.SVC_NEXTJS_ACCOUNT = 'svc-test';
  process.env.SVC_NEXTJS_PASSWORD = 'svc-test-password';
  nextEnvelope = null;
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => ({
      ok: true,
      status: 200,
      json: async () =>
        String(url).includes('/api/Auth/GetToken')
          ? { code: 10000, sub_msg: null, data: { token: 'tok-test' } }
          : (nextEnvelope ?? { code: 10000, sub_msg: null, data: nextData }),
    })),
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
});

async function callRow(action: string, data: unknown): Promise<unknown> {
  nextData = data;
  return callBase(action, {}, CTX, 'row');
}

const AUDIT = {
  CreatorCode: '000000',
  CreateTime: '2026-12-01 08:00:00',
  LastModifyTime: null,
  LastModifierCode: null,
  zt: '1',
};

const VALID: Array<[string, Record<string, unknown>]> = [
  [
    'Role_GetFormJson',
    {
      Id: 'role-1',
      OrganizeId: 'org-1',
      Name: 'Quản trị hệ thống',
      Code: 'ADMIN',
      Description: null,
      px: 1,
      ...AUDIT,
    },
  ],
  [
    'User_GetFormJson',
    {
      Id: 'user-1',
      TopOrganizeId: 'org-top',
      Account: '000000',
      LanguageType: null,
      px: null,
      ...AUDIT,
      gh: null,
      Name: null,
      DepartmentCode: null,
      DepartmentName: null,
      OrganizeId: null,
      OrganizeName: null,
      Description: null,
      Locked: null,
    },
  ],
  [
    'Module_GetFormJson',
    {
      Id: 'mod-1',
      ParentId: null,
      Name: 'Quản trị hệ thống',
      EnName: null,
      Code: 'SYS',
      Icon: null,
      UrlAddress: '/sys',
      Target: 'iframe',
      px: 1,
      Description: '',
      ...AUDIT,
      OrganizeId: 'org-1',
    },
  ],
  [
    'ModuleButton_GetFormJson',
    {
      Id: 'btn-1',
      ModuleId: 'mod-1',
      Name: 'Thêm mới',
      Code: 'ADD',
      UrlAddress: null,
      Description: null,
      ...AUDIT,
      px: 1,
    },
  ],
];

describe('dot-2371 typed row schema cho Role/User/Module/ModuleButton', () => {
  it('entity đúng spec giữ nguyên, kể cả null thật và zt 0', async () => {
    for (const [action, row] of VALID) {
      await expect(callRow(action, row), action).resolves.toEqual(row);
    }
    // Role OrganizeId null (FindEntity chỉ query PK, không lọc
    // Org), string trắng/null, px null, zt '0' — hợp lệ.
    await expect(
      callRow('Role_GetFormJson', {
        ...VALID[0][1],
        OrganizeId: null,
        Code: '',
        CreatorCode: null,
        px: null,
        zt: '0',
      }),
    ).resolves.toMatchObject({ OrganizeId: null, px: null, zt: '0' });
    // User: TopOrganizeId null bảo thủ, Locked bool? false/true,
    // field VO có giá trị string vẫn qua (chỉ chặn sai kiểu,
    // không siết null-only chưa chứng minh ngoài demo DB).
    await expect(
      callRow('User_GetFormJson', {
        ...VALID[1][1],
        TopOrganizeId: null,
        LanguageType: 'en',
        Locked: false,
        zt: '0',
      }),
    ).resolves.toMatchObject({ TopOrganizeId: null, Locked: false, zt: '0' });
    await expect(
      callRow('User_GetFormJson', {
        ...VALID[1][1],
        gh: '000000',
        Name: 'Quản trị viên',
        Locked: true,
        px: 2,
      }),
    ).resolves.toMatchObject({ gh: '000000', Locked: true, px: 2 });
    // Module OrganizeId null/trắng thật (46/58 dòng), ParentId
    // null, zt '0'.
    await expect(
      callRow('Module_GetFormJson', {
        ...VALID[2][1],
        OrganizeId: null,
        ParentId: 'mod-top',
        px: null,
        zt: '0',
      }),
    ).resolves.toMatchObject({ OrganizeId: null, px: null, zt: '0' });
    await expect(
      callRow('Module_GetFormJson', { ...VALID[2][1], OrganizeId: '' }),
    ).resolves.toMatchObject({ OrganizeId: '' });
    // Field lạ passthrough như convention portal.
    await expect(
      callRow('ModuleButton_GetFormJson', {
        ...VALID[3][1],
        extraCol: 'x',
        ModuleId: null,
        px: null,
        zt: '0',
      }),
    ).resolves.toMatchObject({ Id: 'btn-1', extraCol: 'x', zt: '0', px: null });
  });

  it('data lệch spec fail-closed BAD_SCHEMA, không qua như bản ghi thật', async () => {
    const bad: Array<[string, unknown]> = [
      ['Role_GetFormJson', {}],
      ['Role_GetFormJson', { ...VALID[0][1], Id: null }],
      ['Role_GetFormJson', { ...VALID[0][1], Id: '  ' }],
      ['Role_GetFormJson', { ...VALID[0][1], Id: 5 }],
      ['Role_GetFormJson', { ...VALID[0][1], Name: 5 }],
      ['Role_GetFormJson', { ...VALID[0][1], OrganizeId: 5 }],
      ['Role_GetFormJson', { ...VALID[0][1], px: '1' }],
      ['Role_GetFormJson', { ...VALID[0][1], px: 1.5 }],
      ['Role_GetFormJson', { ...VALID[0][1], CreateTime: null }],
      ['Role_GetFormJson', { ...VALID[0][1], CreateTime: '  ' }],
      ['Role_GetFormJson', { ...VALID[0][1], zt: 1 }],
      ['Role_GetFormJson', { Id: 'role-1', Name: 'Quản trị' }],
      ['User_GetFormJson', {}],
      ['User_GetFormJson', { ...VALID[1][1], Id: null }],
      ['User_GetFormJson', { ...VALID[1][1], Id: '  ' }],
      ['User_GetFormJson', { ...VALID[1][1], Id: 5 }],
      ['User_GetFormJson', { ...VALID[1][1], Account: 5 }],
      ['User_GetFormJson', { ...VALID[1][1], TopOrganizeId: 5 }],
      ['User_GetFormJson', { ...VALID[1][1], Locked: '0' }],
      ['User_GetFormJson', { ...VALID[1][1], Locked: 0 }],
      ['User_GetFormJson', { ...VALID[1][1], gh: 5 }],
      ['User_GetFormJson', { ...VALID[1][1], px: '1' }],
      ['User_GetFormJson', { ...VALID[1][1], CreateTime: null }],
      ['User_GetFormJson', { ...VALID[1][1], zt: false }],
      ['User_GetFormJson', { Id: 'user-1', Account: '000000' }],
      ['Module_GetFormJson', {}],
      ['Module_GetFormJson', { ...VALID[2][1], Id: null }],
      ['Module_GetFormJson', { ...VALID[2][1], Id: '  ' }],
      ['Module_GetFormJson', { ...VALID[2][1], Id: 5 }],
      ['Module_GetFormJson', { ...VALID[2][1], Name: 5 }],
      ['Module_GetFormJson', { ...VALID[2][1], ParentId: 5 }],
      ['Module_GetFormJson', { ...VALID[2][1], OrganizeId: 5 }],
      ['Module_GetFormJson', { ...VALID[2][1], px: '1' }],
      ['Module_GetFormJson', { ...VALID[2][1], px: 0.5 }],
      ['Module_GetFormJson', { ...VALID[2][1], CreateTime: null }],
      ['Module_GetFormJson', { ...VALID[2][1], zt: 1 }],
      ['Module_GetFormJson', { Id: 'mod-1', Name: 'Menu' }],
      ['ModuleButton_GetFormJson', {}],
      ['ModuleButton_GetFormJson', { ...VALID[3][1], Id: null }],
      ['ModuleButton_GetFormJson', { ...VALID[3][1], Id: '  ' }],
      ['ModuleButton_GetFormJson', { ...VALID[3][1], Id: 5 }],
      ['ModuleButton_GetFormJson', { ...VALID[3][1], Name: 5 }],
      ['ModuleButton_GetFormJson', { ...VALID[3][1], ModuleId: 5 }],
      ['ModuleButton_GetFormJson', { ...VALID[3][1], px: '1' }],
      ['ModuleButton_GetFormJson', { ...VALID[3][1], CreateTime: null }],
      ['ModuleButton_GetFormJson', { ...VALID[3][1], CreateTime: '  ' }],
      ['ModuleButton_GetFormJson', { ...VALID[3][1], zt: 1 }],
      ['ModuleButton_GetFormJson', { Id: 'btn-1', Name: 'Thêm mới' }],
    ];
    for (const [action, data] of bad) {
      await expect(callRow(action, data), `${action} ${JSON.stringify(data)}`).rejects.toThrowError(
        'Dữ liệu trả về không đúng định dạng',
      );
    }
    // Thiếu bất kỳ property nào của entity/VO cũng fail-closed
    // (Newtonsoft không bỏ null nên property luôn có mặt).
    for (const [action, row] of VALID) {
      for (const field of Object.keys(row)) {
        const missing = { ...row };
        delete missing[field];
        await expect(callRow(action, missing), `${action} thiếu ${field}`).rejects.toThrowError(
          'Dữ liệu trả về không đúng định dạng',
        );
      }
    }
  });

  it('envelope data null giữ null, lỗi 40004 giữ sub_msg, row entity khác không đổi', async () => {
    await expect(callRow('Role_GetFormJson', null)).resolves.toBeNull();
    await expect(callRow('User_GetFormJson', null)).resolves.toBeNull();
    await expect(callRow('Module_GetFormJson', null)).resolves.toBeNull();
    await expect(callRow('ModuleButton_GetFormJson', null)).resolves.toBeNull();
    nextEnvelope = { code: 40004, sub_msg: 'Mã tổ chức không được để trống.', data: null };
    await expect(callBase('Role_GetFormJson', {}, CTX, 'row')).rejects.toThrowError(
      'Mã tổ chức không được để trống.',
    );
    nextEnvelope = null;
    // dot-2372: Application_GetFormJson đã typed (52/52 'row'
    // typed) nên ví dụ dùng entity đủ 8 property đúng spec.
    await expect(
      callRow('Application_GetFormJson', {
        Id: 'app-1',
        Name: 'Ứng dụng',
        Host: null,
        CreatorCode: '000000',
        CreateTime: '2026-12-01 08:00:00',
        LastModifyTime: null,
        LastModifierCode: null,
        zt: '1',
      }),
    ).resolves.toMatchObject({ Id: 'app-1', Name: 'Ứng dụng', zt: '1' });
  });
});
