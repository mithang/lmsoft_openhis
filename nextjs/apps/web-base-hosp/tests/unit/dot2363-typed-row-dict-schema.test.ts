import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { callBase, type BaseCallContext } from '@/lib/base-api';

/**
 * dot-2363 (partial-fix315, verify355): nhóm đồng nhất tiếp theo trong
 * 49 action kind 'row' entity còn record lỏng — 7 GetFormJson từ điển
 * PK int cùng khuôn entity (BaseController.Catalog.cs):
 * SysNation/SysNationality (GetForm -> FindEntity) và
 * SysMedicineUsage (GetMedicineUsageEntity -> FindEntity)/
 * SysMedicineFormulation/SysMedicineUnit/SysMedicineClassification/
 * SysMedicineStorageIOMode (FindEntity(KeyInt)) đều trả nguyên entity
 * hoặc null khi không thấy/không có khóa.
 * Entity (Domain/Entity): PK int (mzId/gjId/yfId/jxId/ypdwId/ypflId/
 * crkfsId), code+name string, field phụ string (py; Usage thêm yplx,
 * Classification thêm bz, StorageIOMode crkbz thay py, Unit không có
 * py), CreatorCode/LastModifierCode/zt string, CreateTime DateTime
 * (Newtonsoft DateFormatString "yyyy-MM-dd HH:mm:ss" ở
 * ApiControllerBase.CreateResponse, không NullValueHandling.Ignore nên
 * mọi property luôn có mặt), LastModifyTime DateTime?, px int?.
 * String C# nhận null/trắng thật (nullability cột DB chưa chứng minh,
 * mẫu catalog dot-2235) nên chỉ chặn sai kiểu/thiếu field; CreateTime
 * non-nullable nên chuỗi không trắng. Trước đây BaseRowSchema record
 * lỏng cho {}/{mzId:"1"}/{zt:1}... qua BFF như bản ghi thật, form sửa
 * mở trên dữ liệu giả. Nay typed theo action, fail-closed BAD_SCHEMA;
 * data null envelope và lỗi 40004 giữ nguyên; 'row' entity khác
 * không đổi (residual riêng).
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
  process.env.SVC_NEXTJS_PASSWORD = 'svc-pass-test';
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

describe('dot-2363 typed row schema cho 7 GetFormJson từ điển PK int', () => {
  it('entity đúng spec giữ nguyên, kể cả string/px/LastModifyTime null thật', async () => {
    for (const [action, row] of VALID) {
      await expect(callRow(action, row), action).resolves.toEqual(row);
    }
    // Dòng legacy: code/name/py/zt/CreatorCode null, px null, zt '0'
    // đều là giá trị string/int? hợp lệ theo kiểu entity — giữ nguyên.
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
    };
    await expect(callRow('SysNation_GetFormJson', legacy)).resolves.toEqual(legacy);
    // Field lạ passthrough như convention portal.
    await expect(
      callRow('SysMedicineUnit_GetFormJson', { ...VALID[4][1], extraCol: 'x' }),
    ).resolves.toMatchObject({ ypdwId: 5, extraCol: 'x' });
  });

  it('data lệch spec fail-closed BAD_SCHEMA, không qua như bản ghi thật', async () => {
    const nation = VALID[0][1];
    const bad: Array<[string, unknown]> = [
      ['SysNation_GetFormJson', {}],
      ['SysNation_GetFormJson', { Id: 1, Name: 'Kinh' }],
      ['SysNation_GetFormJson', { ...nation, mzId: '1' }],
      ['SysNation_GetFormJson', { ...nation, mzId: 1.5 }],
      ['SysNation_GetFormJson', { ...nation, mzId: null }],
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
      await expect(callRow(action, data), `${action} ${JSON.stringify(data)}`).rejects.toThrowError(
        'Dữ liệu trả về không đúng định dạng',
      );
    }
  });

  it('envelope data null giữ null, lỗi 40004 giữ sub_msg, row entity khác không đổi', async () => {
    await expect(callRow('SysNation_GetFormJson', null)).resolves.toBeNull();
    nextEnvelope = { code: 40004, sub_msg: 'Mã tổ chức không được để trống.', data: null };
    await expect(callBase('SysMedicineUnit_GetFormJson', {}, CTX, 'row')).rejects.toThrowError(
      'Mã tổ chức không được để trống.',
    );
    nextEnvelope = null;
    // dot-2372: Application_GetFormJson đã typed (52/52 'row'
    // typed) nên ví dụ dùng entity đủ 8 property đúng spec.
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
