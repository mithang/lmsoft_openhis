import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { callBase, type BaseCallContext } from '@/lib/base-api';

/**
 * dot-2370 (partial-fix322, verify362): nhóm Organize/Department/
 * Staff/Duty trong 13 action kind 'row' entity còn record lỏng —
 * BaseController.Sys.cs / BaseController.UserStaff.cs (HOSP.API):
 * - Organize_GetFormJson (Sys :87): ISysOrganizeRepository
 *   .FindEntity(Key(r)) -> SysOrganizeEntity (Sys_Organize, 24
 *   property) hoặc null.
 * - Department_GetFormJson (Sys :208): ISysDepartmentRepository
 *   .FindEntity(Key(r)) -> SysDepartmentEntity (Sys_Department,
 *   20 property) hoặc null.
 * - Duty_GetFormJson (Sys :297): ISysDutyRepo.GetForm(Key(r)) =
 *   FindEntity(keyValue) -> SysDutyEntity (Sys_Duty, 10 property)
 *   hoặc null.
 * - Staff_GetFormJson (UserStaff :310): ISysStaffRepo
 *   .FindEntity(Key(r)) -> SysStaffEntity (Sys_Staff, 29
 *   property) hoặc null.
 * FindEntity (RepositoryBase:61) chỉ query PK (Id = @pk), không
 * lọc OrganizeId nên OrganizeId/TopOrganizeId của Department/
 * Staff giữ nullable bảo thủ (legacy/'*'); Key(r)=P(r) trim, bỏ
 * khóa trắng nên Id trả về không trắng, không thấy/không khóa ->
 * data null giữ nguyên. Kiểu entity: Id string không trắng,
 * mzzybz byte non-nullable 0..255, yjbz bool non-nullable,
 * Gender bool?, Birthday/LastModifyTime DateTime?, px/UploadYB/
 * RevokeYB int?, CreateTime DateTime non-nullable chuỗi không
 * trắng, CreatorCode/LastModifierCode/zt + string còn lại
 * null/trắng thật (mẫu dot-2235; Newtonsoft CreateResponse không
 * bỏ null nên mọi property luôn có mặt). Trước đây BaseRowSchema
 * record lỏng cho {}/{Id:5}/{zt:1} qua BFF như bản ghi thật, form
 * sửa mở trên dữ liệu giả. Nay typed theo action, fail-closed
 * BAD_SCHEMA; data null envelope và lỗi 40004 giữ nguyên; 'row'
 * entity khác (Role/...) không đổi.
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
    'Organize_GetFormJson',
    {
      Id: 'org-1',
      ParentId: 'org-top',
      TopOrganizeId: 'org-top',
      Name: 'Bệnh viện mẫu',
      Code: 'BV01',
      ShortName: 'BV',
      CategoryCode: '1',
      ManagerCode: null,
      TelePhone: null,
      WeChat: null,
      Fax: null,
      Email: null,
      AreaId: null,
      Address: null,
      Description: '',
      ...AUDIT,
      px: 1,
      gjjgdm: null,
      ybxzqhCode: null,
      ybxzqhName: null,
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
      mzzybz: 1,
      yjbz: false,
      ...AUDIT,
      px: null,
      zxks: '0',
      ybksbm: null,
      zlks: '0',
      UploadYB: null,
      RevokeYB: null,
    },
  ],
  [
    'Staff_GetFormJson',
    {
      Id: 'staff-1',
      OrganizeId: 'org-1',
      TopOrganizeId: 'org-top',
      gh: '000000',
      zjlx: null,
      zjh: null,
      Name: 'Quản trị viên',
      py: 'QTV',
      DepartmentCode: 'K01',
      zc: null,
      HeadIcon: null,
      Gender: true,
      Birthday: null,
      MobilePhone: null,
      Email: null,
      WeChat: null,
      ManagerCode: null,
      px: 1,
      Description: null,
      ...AUDIT,
      kflb: null,
      mbqx: null,
      gjybdm: null,
      MsEmail: null,
      yszydm: null,
    },
  ],
  [
    'Duty_GetFormJson',
    {
      Id: 'duty-1',
      Name: 'Bác sĩ',
      Code: 'BS',
      Description: null,
      px: 1,
      ...AUDIT,
    },
  ],
];

describe('dot-2370 typed row schema cho Organize/Department/Staff/Duty', () => {
  it('entity đúng spec giữ nguyên, kể cả null thật và zt 0', async () => {
    for (const [action, row] of VALID) {
      await expect(callRow(action, row), action).resolves.toEqual(row);
    }
    // Tổ chức cấp cao nhất: ParentId null, string trắng/null,
    // px null, zt '0' — hợp lệ theo kiểu entity.
    const legacyOrg = {
      ...VALID[0][1],
      ParentId: null,
      TopOrganizeId: null,
      ShortName: '',
      CreatorCode: null,
      px: null,
      zt: '0',
    };
    await expect(callRow('Organize_GetFormJson', legacyOrg)).resolves.toEqual(legacyOrg);
    // Department/Staff OrganizeId null (FindEntity chỉ query PK,
    // không lọc Org), byte biên 0/255, bool false, int? có giá trị.
    await expect(
      callRow('Department_GetFormJson', {
        ...VALID[1][1],
        OrganizeId: null,
        mzzybz: 0,
        UploadYB: 1,
        RevokeYB: 0,
        zt: '0',
      }),
    ).resolves.toMatchObject({ OrganizeId: null, mzzybz: 0, UploadYB: 1, zt: '0' });
    await expect(
      callRow('Department_GetFormJson', { ...VALID[1][1], mzzybz: 255, yjbz: true }),
    ).resolves.toMatchObject({ mzzybz: 255, yjbz: true });
    await expect(
      callRow('Staff_GetFormJson', {
        ...VALID[2][1],
        OrganizeId: null,
        Gender: null,
        Birthday: '1990-01-01 00:00:00',
        px: null,
        zt: '0',
      }),
    ).resolves.toMatchObject({ OrganizeId: null, Gender: null, zt: '0' });
    await expect(
      callRow('Staff_GetFormJson', { ...VALID[2][1], Gender: false }),
    ).resolves.toMatchObject({ Gender: false });
    // Field lạ passthrough như convention portal.
    await expect(
      callRow('Duty_GetFormJson', { ...VALID[3][1], extraCol: 'x', zt: '0', px: null }),
    ).resolves.toMatchObject({ Id: 'duty-1', extraCol: 'x', zt: '0', px: null });
  });

  it('data lệch spec fail-closed BAD_SCHEMA, không qua như bản ghi thật', async () => {
    const bad: Array<[string, unknown]> = [
      ['Organize_GetFormJson', {}],
      ['Organize_GetFormJson', { ...VALID[0][1], Id: null }],
      ['Organize_GetFormJson', { ...VALID[0][1], Id: '  ' }],
      ['Organize_GetFormJson', { ...VALID[0][1], Id: 5 }],
      ['Organize_GetFormJson', { ...VALID[0][1], Name: 5 }],
      ['Organize_GetFormJson', { ...VALID[0][1], ParentId: 5 }],
      ['Organize_GetFormJson', { ...VALID[0][1], px: '1' }],
      ['Organize_GetFormJson', { ...VALID[0][1], px: 1.5 }],
      ['Organize_GetFormJson', { ...VALID[0][1], CreateTime: null }],
      ['Organize_GetFormJson', { ...VALID[0][1], CreateTime: '  ' }],
      ['Organize_GetFormJson', { ...VALID[0][1], zt: 1 }],
      ['Organize_GetFormJson', { Id: 'org-1', Name: 'Bệnh viện mẫu' }],
      ['Department_GetFormJson', {}],
      ['Department_GetFormJson', { ...VALID[1][1], Id: null }],
      ['Department_GetFormJson', { ...VALID[1][1], Id: '  ' }],
      ['Department_GetFormJson', { ...VALID[1][1], OrganizeId: 5 }],
      ['Department_GetFormJson', { ...VALID[1][1], mzzybz: '1' }],
      ['Department_GetFormJson', { ...VALID[1][1], mzzybz: null }],
      ['Department_GetFormJson', { ...VALID[1][1], mzzybz: 256 }],
      ['Department_GetFormJson', { ...VALID[1][1], mzzybz: -1 }],
      ['Department_GetFormJson', { ...VALID[1][1], mzzybz: 1.5 }],
      ['Department_GetFormJson', { ...VALID[1][1], yjbz: '0' }],
      ['Department_GetFormJson', { ...VALID[1][1], yjbz: null }],
      ['Department_GetFormJson', { ...VALID[1][1], yjbz: 0 }],
      ['Department_GetFormJson', { ...VALID[1][1], UploadYB: '1' }],
      ['Department_GetFormJson', { ...VALID[1][1], RevokeYB: 0.5 }],
      ['Department_GetFormJson', { Id: 'dept-1', Code: 'K01' }],
      ['Staff_GetFormJson', {}],
      ['Staff_GetFormJson', { ...VALID[2][1], Id: null }],
      ['Staff_GetFormJson', { ...VALID[2][1], Id: '  ' }],
      ['Staff_GetFormJson', { ...VALID[2][1], gh: 5 }],
      ['Staff_GetFormJson', { ...VALID[2][1], Gender: '1' }],
      ['Staff_GetFormJson', { ...VALID[2][1], Gender: 1 }],
      ['Staff_GetFormJson', { ...VALID[2][1], Birthday: 5 }],
      ['Staff_GetFormJson', { ...VALID[2][1], px: '1' }],
      ['Staff_GetFormJson', { ...VALID[2][1], zt: false }],
      ['Staff_GetFormJson', { Id: 'staff-1', Name: 'Quản trị viên' }],
      ['Duty_GetFormJson', {}],
      ['Duty_GetFormJson', { ...VALID[3][1], Id: null }],
      ['Duty_GetFormJson', { ...VALID[3][1], Id: '  ' }],
      ['Duty_GetFormJson', { ...VALID[3][1], Id: 5 }],
      ['Duty_GetFormJson', { ...VALID[3][1], Name: 5 }],
      ['Duty_GetFormJson', { ...VALID[3][1], px: '1' }],
      ['Duty_GetFormJson', { ...VALID[3][1], CreateTime: null }],
      ['Duty_GetFormJson', { ...VALID[3][1], zt: 1 }],
      ['Duty_GetFormJson', { Id: 'duty-1', Name: 'Bác sĩ' }],
    ];
    for (const [action, data] of bad) {
      await expect(callRow(action, data), `${action} ${JSON.stringify(data)}`).rejects.toThrowError(
        'Dữ liệu trả về không đúng định dạng',
      );
    }
    // Thiếu bất kỳ property nào của entity cũng fail-closed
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
    await expect(callRow('Organize_GetFormJson', null)).resolves.toBeNull();
    await expect(callRow('Department_GetFormJson', null)).resolves.toBeNull();
    await expect(callRow('Staff_GetFormJson', null)).resolves.toBeNull();
    await expect(callRow('Duty_GetFormJson', null)).resolves.toBeNull();
    nextEnvelope = { code: 40004, sub_msg: 'Mã tổ chức không được để trống.', data: null };
    await expect(callBase('Staff_GetFormJson', {}, CTX, 'row')).rejects.toThrowError(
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
