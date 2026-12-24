import { readFileSync } from 'node:fs';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2445 review vòng 44 (User batch 81, A497–A499 + A338–A354):
 * Views/User/Form.cshtml gốc bắt buộc Tài khoản* Account + Mật khẩu*
 * UserPassword (sửa: disabled "******", không đổi mật khẩu qua
 * SubmitForm), checkbox zt Hiệu lực, px tùy chọn; Index cột zt
 * "Hiệu lực", DepartmentName "Tên khoa". HOSP.API User_SubmitForm
 * chỉ ép mật khẩu ban đầu khi tạo mới, KHÔNG Require Account —
 * gọi thẳng /api/base tạo user Account null/rỗng (service chỉ kiểm
 * trùng Account), sửa explicit rỗng xóa Account cũ, zt lạ thành
 * "0" (tắt Hiệu lực), LanguageType lạ thành null lặng lẽ, px lệch
 * dạng lọt Ent, logOnEntity lệch dạng/UserSecretkey client khai.
 * Quan hệ Roles/CorrelationPharmacy/StaffCorrelation: modal gốc
 * luôn gửi key + roleList/staffIds/yfbmCode csv ('' = xóa hết)
 * nhưng API PList vắng mặt = mảng rỗng -> xóa sạch vai trò/nhân
 * viên/nhà thuốc lặng lẽ. Nhãn zt Next "Trạng thái" + DepartmentName
 * "Khoa" lệch Index gốc. callBase mock: không upstream/DB/login thật.
 */
const callBaseMock = vi.hoisted(() => vi.fn());
vi.mock('@/lib/base-api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/base-api')>();
  return { ...actual, callBase: callBaseMock };
});

import { baseBffPost } from '@/lib/base-bff';
import { SESSION_COOKIE } from '@/lib/cookies';
import { createSession } from '@/lib/session';

const operator = {
  userId: 'user-1',
  userCode: '000000',
  userName: 'Quan tri vien',
  topOrganizeId: 'org-top',
  isRoot: true,
};

function post(
  action: string,
  body: Record<string, unknown>,
): Promise<Response> {
  const { id } = createSession(operator);
  return baseBffPost(
    new NextRequest('http://127.0.0.1:3533/api/base', {
      method: 'POST',
      body: JSON.stringify({ action, ...body }),
      headers: { cookie: `${SESSION_COOKIE}=${id}` },
    }),
  );
}

function upstream(action: string): Record<string, unknown> {
  expect(callBaseMock).toHaveBeenCalledTimes(1);
  const [calledAction, payload, ctx, kind] = callBaseMock.mock.calls[0] as [
    string,
    Record<string, unknown>,
    { organizeId: string },
    string,
  ];
  expect(calledAction).toBe(action);
  expect(ctx.organizeId).toBe('org-top');
  expect(kind).toBe('ack');
  return payload;
}

beforeEach(() => {
  callBaseMock.mockReset();
  callBaseMock.mockResolvedValue('Thao tác thành công.');
});

describe('dot2445 User_SubmitForm BFF ép required gốc', () => {
  const PWD = { logOnEntity: { UserPassword: 'MatKhau1' } };

  it('tạo mới thiếu/rỗng/lệch dạng Account/mật khẩu -> 400, không upstream', async () => {
    for (const body of [
      {},
      { entity: {}, ...PWD },
      { entity: { Account: '   ' }, ...PWD },
      { entity: { Account: 123 }, ...PWD },
      { entity: { Account: null }, ...PWD },
      { entity: { Account: 'nv01' } },
      { entity: { Account: 'nv01' }, logOnEntity: {} },
      { entity: { Account: 'nv01' }, logOnEntity: { UserPassword: '   ' } },
      { entity: { Account: 'nv01' }, logOnEntity: { UserPassword: 123456 } },
      { entity: { Account: 'nv01' }, logOnEntity: 'MatKhau1' },
      // logOnEntity rỗng che userLogOnEntity như API (?? ưu tiên logOnEntity)
      {
        entity: { Account: 'nv01' },
        logOnEntity: {},
        userLogOnEntity: { UserPassword: 'MatKhau1' },
      },
      { Account: 'nv01', ...PWD },
      { entity: 'nv01', ...PWD },
    ]) {
      const res = await post('User_SubmitForm', body);
      expect(res.status, JSON.stringify(body)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('sửa explicit rỗng/cờ-ngôn ngữ lạ/px lệch/mật khẩu lệch -> 400', async () => {
    for (const body of [
      { keyValue: 'user-9', entity: { Account: '' } },
      { keyValue: 'user-9', entity: { Account: '  ' } },
      { keyValue: 'user-9', entity: { zt: 'yes' } },
      { keyValue: 'user-9', entity: { zt: 2 } },
      { keyValue: 'user-9', entity: { LanguageType: 'fr' } },
      { keyValue: 'user-9', entity: { LanguageType: 1 } },
      { keyValue: 'user-9', entity: { px: '1.5' } },
      { keyValue: 'user-9', entity: { px: 2147483648 } },
      { keyValue: 'user-9', entity: { Id: 'user-khac' } },
      { keyValue: 123, entity: { Account: 'nv01' } },
      {
        keyValue: 'user-9',
        entity: { Account: 'nv01' },
        logOnEntity: { UserPassword: { x: 1 } },
      },
    ]) {
      const res = await post('User_SubmitForm', body);
      expect(res.status, JSON.stringify(body)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('tạo mới hợp lệ: trim Account, giữ nguyên mật khẩu (không trim), bỏ secret client khai', async () => {
    const res = await post('User_SubmitForm', {
      entity: { Account: '  nv01  ', zt: 'true', px: '3' },
      logOnEntity: {
        UserPassword: ' MatKhau1 ',
        UserSecretkey: 'client-khai',
        UserId: 'user-khac',
      },
    });
    expect(res.status).toBe(200);
    const payload = upstream('User_SubmitForm');
    expect(payload.entity).toEqual({ Account: 'nv01', zt: 'true', px: 3 });
    expect(payload.logOnEntity).toEqual({ UserPassword: ' MatKhau1 ' });
  });

  it('sửa vắng mặt giữ overlay; zt/px rỗng bỏ như vắng mặt; LanguageType bool chuẩn hóa', async () => {
    const res = await post('User_SubmitForm', {
      keyValue: ' user-9 ',
      entity: { Id: 'user-9', zt: '', px: '', LanguageType: true },
    });
    expect(res.status).toBe(200);
    const payload = upstream('User_SubmitForm');
    expect(payload.keyValue).toBe('user-9');
    expect(payload.entity).toEqual({ Id: 'user-9', LanguageType: 'true' });
  });
});

describe('dot2445 User quan hệ: list tường minh (vắng mặt != xóa hết)', () => {
  it('vắng list/thiếu khóa/list lệch dạng -> 400, không upstream', async () => {
    for (const [action, body] of [
      ['User_UpdateUserRole', { keyValue: 'user-9' }],
      ['User_UpdateUserRole', { roleList: 'role-1' }],
      ['User_UpdateUserRole', { keyValue: 'user-9', roleList: { x: 1 } }],
      ['User_UpdateUserRole', { keyValue: 'user-9', roleList: [{}] }],
      ['User_SubmitUserStaff', { userId: 'user-9' }],
      ['User_SubmitUserStaff', { staffIds: 'staff-1' }],
      ['User_SubmitUserStaff', { userId: '  ', staffIds: '' }],
      ['User_SubmitUserYfbm', { userId: 'user-9' }],
      ['User_SubmitUserYfbm', { yfbmCode: 'org1a88123jkjfwe13120jyf1' }],
      ['User_SubmitUserYfbm', { userId: 'user-9', yfbmCode: 123 }],
    ] as const) {
      const res = await post(action, body);
      expect(res.status, `${action} ${JSON.stringify(body)}`).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it("'' xóa hết chủ đích qua; csv chuẩn hóa trim/bỏ rỗng/trùng", async () => {
    let res = await post('User_UpdateUserRole', {
      keyValue: 'user-9',
      roleList: '',
    });
    expect(res.status).toBe(200);
    expect(upstream('User_UpdateUserRole').roleList).toBe('');

    callBaseMock.mockClear();
    res = await post('User_SubmitUserStaff', {
      userId: ' user-9 ',
      staffIds: ' staff-1, ,staff-2,staff-1 ',
    });
    expect(res.status).toBe(200);
    const payload = upstream('User_SubmitUserStaff');
    expect(payload.userId).toBe('user-9');
    expect(payload.staffIds).toBe('staff-1,staff-2');

    callBaseMock.mockClear();
    res = await post('User_SubmitUserYfbm', {
      userId: 'user-9',
      yfbmCode: ['org1a88123jkjfwe13120jyf1'],
    });
    expect(res.status).toBe(200);
    expect(upstream('User_SubmitUserYfbm').yfbmCode).toBe(
      'org1a88123jkjfwe13120jyf1',
    );
  });
});

describe('dot2445 nhãn User đúng Index/Form gốc', () => {
  it('zt "Hiệu lực", DepartmentName "Tên khoa"', () => {
    const page = readFileSync(
      new URL(
        '../../src/app/to-chuc/nguoi-dung/page.tsx',
        import.meta.url,
      ),
      'utf8',
    );
    expect(page).toContain("{ name: 'zt', label: 'Hiệu lực' }");
    expect(page).toContain(
      "{ name: 'DepartmentName', label: 'Tên khoa'",
    );
    expect(page).not.toContain("{ name: 'zt', label: 'Trạng thái' }");
  });
});
