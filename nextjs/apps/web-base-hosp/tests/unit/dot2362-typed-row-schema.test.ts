import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { callBase, type BaseCallContext } from '@/lib/base-api';

/**
 * dot-2362 (partial-fix314, verify354): 3 action kind 'row' duy nhất
 * trả anonymous object cố định thay vì entity GetFormJson đa dạng —
 * spec trực tiếp HOSP.API BaseController:
 * - Staff_GetFormPicture (BaseController.UserStaff.cs): luôn
 *   {image: string|null} (không có chữ ký -> null; có dòng ->
 *   ImagePrefix+ImageData, cả hai null cho "").
 * - Staff_CheckEamil (cùng file): luôn {valid: 0|1} (int regex email).
 * - Consult_InitConsultInfo (BaseController.Sys2.cs): luôn
 *   {orgId, orgName, ksCode, ksmc}; orgId = Org(r) đã trim, rỗng bị
 *   backend throw; orgName/ksmc = string|null (FirstOrDefault/
 *   GetNameByCode trả null khi không thấy); ksCode = P(r) string
 *   đã trim khác rỗng hoặc null khi vắng.
 * Trước đây cả 3 dùng BaseRowSchema record lỏng nên {}, {valid:"1"},
 * {valid:2}, {image:123}, thiếu orgId... đều qua BFF như dữ liệu
 * thật. Nay schema typed theo action, fail-closed BAD_SCHEMA;
 * data null của envelope và lỗi 40004 giữ nguyên; các action 'row'
 * entity còn lại không đổi (residual riêng).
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
  process.env.SVC_NEXTJS_PASSWORD = 'svc-test';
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

describe('dot-2362 typed row schema cho 3 action anonymous-object', () => {
  it('dữ liệu đúng spec giữ nguyên, kể cả null/rỗng thật', async () => {
    await expect(callRow('Staff_GetFormPicture', { image: null })).resolves.toEqual({
      image: null,
    });
    await expect(callRow('Staff_GetFormPicture', { image: '' })).resolves.toEqual({
      image: '',
    });
    await expect(
      callRow('Staff_GetFormPicture', { image: 'data:image/png;base64,AAA' }),
    ).resolves.toEqual({ image: 'data:image/png;base64,AAA' });
    await expect(callRow('Staff_CheckEamil', { valid: 0 })).resolves.toEqual({ valid: 0 });
    await expect(callRow('Staff_CheckEamil', { valid: 1 })).resolves.toEqual({ valid: 1 });
    await expect(
      callRow('Consult_InitConsultInfo', {
        orgId: 'org-1',
        orgName: null,
        ksCode: null,
        ksmc: null,
      }),
    ).resolves.toEqual({ orgId: 'org-1', orgName: null, ksCode: null, ksmc: null });
    await expect(
      callRow('Consult_InitConsultInfo', {
        orgId: 'org-1',
        orgName: 'Bệnh viện',
        ksCode: 'K01',
        ksmc: 'Khoa Nội',
      }),
    ).resolves.toEqual({
      orgId: 'org-1',
      orgName: 'Bệnh viện',
      ksCode: 'K01',
      ksmc: 'Khoa Nội',
    });
  });

  it('data lệch spec fail-closed BAD_SCHEMA, không qua như dữ liệu thật', async () => {
    const bad: Array<[string, unknown]> = [
      ['Staff_GetFormPicture', {}],
      ['Staff_GetFormPicture', { image: 123 }],
      ['Staff_GetFormPicture', { image: { url: 'x' } }],
      ['Staff_GetFormPicture', { image: true }],
      ['Staff_CheckEamil', {}],
      ['Staff_CheckEamil', { valid: '1' }],
      ['Staff_CheckEamil', { valid: 2 }],
      ['Staff_CheckEamil', { valid: -1 }],
      ['Staff_CheckEamil', { valid: true }],
      ['Staff_CheckEamil', { valid: null }],
      ['Consult_InitConsultInfo', {}],
      ['Consult_InitConsultInfo', { orgId: 'org-1' }],
      ['Consult_InitConsultInfo', { orgId: '', orgName: null, ksCode: null, ksmc: null }],
      ['Consult_InitConsultInfo', { orgId: '  ', orgName: null, ksCode: null, ksmc: null }],
      ['Consult_InitConsultInfo', { orgId: null, orgName: null, ksCode: null, ksmc: null }],
      ['Consult_InitConsultInfo', { orgId: 'org-1', orgName: 5, ksCode: null, ksmc: null }],
      ['Consult_InitConsultInfo', { orgId: 'org-1', orgName: null, ksCode: '', ksmc: null }],
      ['Consult_InitConsultInfo', { orgId: 'org-1', orgName: null, ksCode: 5, ksmc: null }],
      ['Consult_InitConsultInfo', { orgId: 'org-1', orgName: null, ksCode: null, ksmc: {} }],
    ];
    for (const [action, data] of bad) {
      await expect(callRow(action, data), `${action} ${JSON.stringify(data)}`).rejects.toThrowError(
        'Dữ liệu trả về không đúng định dạng',
      );
    }
  });

  it('envelope data null giữ null, lỗi 40004 giữ sub_msg, row entity khác không đổi', async () => {
    await expect(callRow('Staff_CheckEamil', null)).resolves.toBeNull();
    nextEnvelope = { code: 40004, sub_msg: 'Mã tổ chức không được để trống.', data: null };
    await expect(callBase('Consult_InitConsultInfo', {}, CTX, 'row')).rejects.toThrowError(
      'Mã tổ chức không được để trống.',
    );
    nextEnvelope = null;
    // GetFormJson entity đa dạng vẫn record lỏng (residual riêng, ngoài nhóm này).
    // dot-2363: SysNation_GetFormJson đã typed theo entity nên ví dụ
    // lỏng chuyển sang Duty_GetFormJson (chưa typed; dot-2370
    // Duty đã typed, ví dụ lỏng nay là Role_GetFormJson).
    // dot-2370: Duty_GetFormJson đã typed theo entity nên ví dụ
    // lỏng chuyển sang Role_GetFormJson (chưa typed).
    // dot-2371: Role_GetFormJson đã typed theo entity nên ví dụ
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
