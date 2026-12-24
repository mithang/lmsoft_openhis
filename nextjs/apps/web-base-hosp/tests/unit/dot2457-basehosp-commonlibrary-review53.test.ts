import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2457 review vòng 53 slice 3/3 (CommonLibrary forms
 * A035 ChargeItemForm/A041 SysCommonChargeCategoryForm/
 * A042 SysCommonMedicineAdd/A043 SysCommonStuffAdd/
 * A044 SysMedicalOrderFrequencyForm): form gốc submit sang
 * controller entity (SysChargeItem/ChargeCategory/SysMedicine
 * +SubmitKssForm/SysMedicalOrderFrequency SubmitForm) và
 * CommonLibrary_Sync Type∈{yp,sfdl,hc,sfxm,yzpc}; HOSP.API
 * handler chỉ Ent overlay + ApplyFlag, không Require field
 * required của form gốc — gọi thẳng /api/base bỏ qua UI tạo
 * được bản ghi thiếu Tên/Mã/required, sửa explicit rỗng xóa
 * giá trị cũ, enum/cờ/số lệch dạng lọt Ent, Sync idList/Type
 * lệch dạng lọt upstream. Fix: BFF validator fail-closed
 * common-library-submit.ts (tạo mới đủ required gốc, sửa vắng
 * mặt giữ overlay, explicit rỗng/lệch dạng chặn, ssdj/kssType1
 * required có điều kiện không ép cứng) + typed grid/list
 * (CommonLibrary_GetGridJson SysMedicineVO,
 * ChargeCategory_GetTreeGridJson TreeRow(entity),
 * SysChargeItem_GetGridJson SysChargeItemVO,
 * SysMedicalOrderFrequency_GetGridJson List<entity>,
 * CommonLibrary_GetPcSelectJson {id,text}) tái dùng spec form
 * 'row' đã typed. callBase mock: không upstream/DB/login thật.
 */
const callBaseMock = vi.hoisted(() => vi.fn());
vi.mock('@/lib/base-api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/base-api')>();
  return { ...actual, callBase: callBaseMock };
});

import {
  BASE_TYPED_PAGED_ROW_ACTIONS,
  BASE_TYPED_ROWS_ACTIONS,
  basePagedSchemaForAction,
  baseRowsSchemaForAction,
} from '@/lib/base-api';
import { baseBffPost } from '@/lib/base-bff';
import { SESSION_COOKIE } from '@/lib/cookies';
import { createSession } from '@/lib/session';

const operator = {
  userId: 'user-1',
  userCode: '000000',
  userName: 'Quan tri vien',
  topOrganizeId: 'org-top',
};

function post(action: string, body: Record<string, unknown>): Promise<Response> {
  const { id } = createSession(operator);
  return baseBffPost(
    new NextRequest('http://127.0.0.1:3533/api/base', {
      method: 'POST',
      body: JSON.stringify({ action, ...body }),
      headers: { cookie: `${SESSION_COOKIE}=${id}` },
    }),
  );
}

async function expectBlocked(action: string, body: Record<string, unknown>) {
  const res = await post(action, body);
  expect(res.status).toBe(400);
  expect(callBaseMock).not.toHaveBeenCalled();
}

async function expectPassed(action: string, body: Record<string, unknown>) {
  const res = await post(action, body);
  expect(res.status).toBe(200);
  expect(callBaseMock).toHaveBeenCalledTimes(1);
  return callBaseMock.mock.calls[0][1] as Record<string, unknown>;
}

function omit<T extends Record<string, unknown>>(obj: T, key: string): Record<string, unknown> {
  const copy: Record<string, unknown> = { ...obj };
  delete copy[key];
  return copy;
}

beforeEach(() => {
  callBaseMock.mockReset();
  callBaseMock.mockResolvedValue('Thao tác thành công.');
});

const CHARGE_ITEM = {
  sfxmmc: 'Khám bệnh',
  sfxmCode: 'KB01',
  py: 'KB',
  zfxz: '1',
  jjcl: '2',
  dj: 50000,
  dw: 'Lần',
  sfdlCode: '1002',
  ybbz: '1',
  mzzybz: '0',
};
const CHARGE_CATEGORY = {
  dlmc: 'Phí khám',
  dlCode: '1002',
  py: 'PK',
  dllb: '2',
  fjCode: '1002',
  mzzybz: '0',
};
const FREQUENCY = {
  yzpcmc: 'Mỗi ngày 3 lần',
  yzpcmcsm: 'mỗi ngày 3 lần',
  yzpcCode: 'QD3',
  zxcs: 3,
  zxzq: 1,
  zxzqdw: '1',
  zbz: '1',
  zxsj: '8-12-16',
};
const MEDICINE = {
  ypmc: 'Paracetamol',
  py: 'P',
  dlCode: '01',
  ypCode: 'YP01',
  ypgg: '500mg',
  jldw: 'Viên',
  jl: 1,
  ybbz: '1',
  zfxz: '4',
  lsj: 1000,
  zycldw: 'Viên',
  mzcldw: 'Viên',
  bzdw: 'Hộp',
  jzlx: '1',
  jybz: '1',
  // dot-2469: jx + hệ số nguyên dương bắt buộc gốc.
  jx: 'Viên nén',
  zycls: 10,
  mzcls: 10,
  bzs: 10,
  isKss: '0',
  kssId: '',
};

describe('dot-2457 CommonLibrary_Sync validator', () => {
  it('hợp lệ: Type + idList nguyên dương qua, normalize số', async () => {
    const payload = await expectPassed('CommonLibrary_Sync', {
      Type: 'yp',
      idList: [1, '2', 3],
    });
    expect(payload).toMatchObject({ Type: 'yp', idList: [1, 2, 3] });
  });
  it.each([
    [{ Type: 'xx', idList: [1] }],
    [{ Type: 'yp', idList: [] }],
    [{ Type: 'yp', idList: '1' }],
    [{ Type: 'yp', idList: [0] }],
    [{ Type: 'yp', idList: [-1] }],
    [{ Type: 'yp', idList: [1.5] }],
    [{ Type: 'yp', idList: [[1]] }],
    [{ Type: 'yp', idList: [1, 1] }],
    [{ idList: [1] }],
    [{ Type: 'yp' }],
  ])('chặn lệch dạng %#', async (body) => {
    await expectBlocked('CommonLibrary_Sync', body);
  });
});

describe('dot-2457 SysChargeItem_SubmitForm (A035)', () => {
  it('tạo mới đủ required, không ssdj vẫn qua (điều kiện)', async () => {
    await expectPassed('SysChargeItem_SubmitForm', { entity: { ...CHARGE_ITEM } });
  });
  it('tạo mới thiếu/rỗng required bị chặn', async () => {
    const rest = omit(CHARGE_ITEM, 'sfxmmc');
    await expectBlocked('SysChargeItem_SubmitForm', { entity: rest });
    callBaseMock.mockClear();
    await expectBlocked('SysChargeItem_SubmitForm', {
      entity: { ...CHARGE_ITEM, dj: '' },
    });
  });
  it('enum lạ / dj âm / ssdj lạ bị chặn; ssdj hợp lệ qua', async () => {
    await expectBlocked('SysChargeItem_SubmitForm', {
      entity: { ...CHARGE_ITEM, zfxz: '9' },
    });
    callBaseMock.mockClear();
    await expectBlocked('SysChargeItem_SubmitForm', {
      entity: { ...CHARGE_ITEM, dj: -1 },
    });
    callBaseMock.mockClear();
    await expectBlocked('SysChargeItem_SubmitForm', {
      entity: { ...CHARGE_ITEM, ssdj: '9' },
    });
    callBaseMock.mockClear();
    await expectPassed('SysChargeItem_SubmitForm', {
      entity: { ...CHARGE_ITEM, ssdj: '2' },
    });
  });
  it('sửa vắng mặt giữ overlay; explicit rỗng/khóa lệch chặn', async () => {
    await expectPassed('SysChargeItem_SubmitForm', {
      keyValue: '7',
      entity: { sfxmId: '7', dj: 60000 },
    });
    callBaseMock.mockClear();
    await expectBlocked('SysChargeItem_SubmitForm', {
      keyValue: '7',
      entity: { sfxmmc: '  ' },
    });
    callBaseMock.mockClear();
    await expectBlocked('SysChargeItem_SubmitForm', {
      keyValue: 'abc',
      entity: { ...CHARGE_ITEM },
    });
  });
});

describe('dot-2457 ChargeCategory_SubmitForm (A041)', () => {
  it('tạo mới đủ required qua; thiếu fjCode/enum lạ chặn', async () => {
    await expectPassed('ChargeCategory_SubmitForm', {
      entity: { ...CHARGE_CATEGORY },
    });
    callBaseMock.mockClear();
    const rest = omit(CHARGE_CATEGORY, 'fjCode');
    await expectBlocked('ChargeCategory_SubmitForm', { entity: rest });
    callBaseMock.mockClear();
    await expectBlocked('ChargeCategory_SubmitForm', {
      entity: { ...CHARGE_CATEGORY, dllb: '9' },
    });
  });
  it('sửa vắng mặt qua; ParentId lệch dạng chặn', async () => {
    await expectPassed('ChargeCategory_SubmitForm', {
      keyValue: 3,
      entity: { dlId: 3, dlmc: 'Phí khám mới' },
    });
    callBaseMock.mockClear();
    await expectBlocked('ChargeCategory_SubmitForm', {
      entity: { ...CHARGE_CATEGORY, ParentId: 'x' },
    });
  });
});

describe('dot-2457 SysMedicalOrderFrequency_SubmitForm (A044)', () => {
  it('tạo mới đủ required qua (zxzqdw/zbz dạng UI select)', async () => {
    await expectPassed('SysMedicalOrderFrequency_SubmitForm', {
      entity: { ...FREQUENCY },
    });
  });
  it('thiếu zxsj / zxcs lệch dạng chặn; sửa vắng mặt qua', async () => {
    const rest = omit(FREQUENCY, 'zxsj');
    await expectBlocked('SysMedicalOrderFrequency_SubmitForm', { entity: rest });
    callBaseMock.mockClear();
    await expectBlocked('SysMedicalOrderFrequency_SubmitForm', {
      entity: { ...FREQUENCY, zxcs: 'ba' },
    });
    callBaseMock.mockClear();
    await expectPassed('SysMedicalOrderFrequency_SubmitForm', {
      keyValue: '5',
      entity: { yzpcId: '5', zxsj: '8-16' },
    });
  });
});

describe('dot-2457 SysMedicine_SubmitForm (A042/A043)', () => {
  it('tạo mới đủ required, isKss=0 kssId rỗng qua', async () => {
    await expectPassed('SysMedicine_SubmitForm', { entity: { ...MEDICINE } });
  });
  it('thiếu bzdw / lsj âm / jybz lạ chặn', async () => {
    const rest = omit(MEDICINE, 'bzdw');
    await expectBlocked('SysMedicine_SubmitForm', { entity: rest });
    callBaseMock.mockClear();
    await expectBlocked('SysMedicine_SubmitForm', {
      entity: { ...MEDICINE, lsj: -5 },
    });
    callBaseMock.mockClear();
    await expectBlocked('SysMedicine_SubmitForm', {
      entity: { ...MEDICINE, jybz: '9' },
    });
  });
  it('isKss=1 thiếu kssId chặn; có kssId qua; sửa vắng mặt qua', async () => {
    await expectBlocked('SysMedicine_SubmitForm', {
      entity: { ...MEDICINE, isKss: '1', kssId: '' },
    });
    callBaseMock.mockClear();
    await expectPassed('SysMedicine_SubmitForm', {
      entity: { ...MEDICINE, isKss: '1', kssId: '11' },
    });
    callBaseMock.mockClear();
    await expectPassed('SysMedicine_SubmitForm', {
      keyValue: '9',
      entity: { ypId: '9', lsj: 1200 },
    });
  });
});

describe('dot-2457 SysMedicine_SubmitKssForm (kssType1 điều kiện)', () => {
  it('có kssLevel1TypeId qua; thiếu/rỗng chặn', async () => {
    await expectPassed('SysMedicine_SubmitKssForm', {
      entity: { kssLevel1TypeId: '4', qxjb: '1', kp: '0' },
    });
    callBaseMock.mockClear();
    await expectBlocked('SysMedicine_SubmitKssForm', { entity: { qxjb: '1' } });
    callBaseMock.mockClear();
    await expectBlocked('SysMedicine_SubmitKssForm', {
      entity: { kssLevel1TypeId: ' ' },
    });
  });
  it('khoảng liều đảo / qxjb lạ chặn', async () => {
    await expectBlocked('SysMedicine_SubmitKssForm', {
      entity: { kssLevel1TypeId: '4', jlfwBegin: 5, jlfwEnd: 1 },
    });
    callBaseMock.mockClear();
    await expectBlocked('SysMedicine_SubmitKssForm', {
      entity: { kssLevel1TypeId: '4', qxjb: '9' },
    });
  });
});

describe('dot-2457 typed grid/list CommonLibrary', () => {
  it('4 grid paged + PcSelect rows đã đăng ký typed', () => {
    for (const a of [
      'CommonLibrary_GetGridJson',
      'ChargeCategory_GetTreeGridJson',
      'SysChargeItem_GetGridJson',
      'SysMedicalOrderFrequency_GetGridJson',
    ]) {
      expect(BASE_TYPED_PAGED_ROW_ACTIONS).toContain(a);
    }
    expect(BASE_TYPED_ROWS_ACTIONS).toContain('CommonLibrary_GetPcSelectJson');
  });
  it('dòng lệch dạng bị schema chặn, [] thật qua', () => {
    for (const a of [
      'CommonLibrary_GetGridJson',
      'ChargeCategory_GetTreeGridJson',
      'SysChargeItem_GetGridJson',
      'SysMedicalOrderFrequency_GetGridJson',
    ]) {
      const schema = basePagedSchemaForAction(a);
      expect(
        schema.safeParse({ rows: [{}], total: 1, page: 1, records: 1 }).success,
      ).toBe(false);
      expect(schema.safeParse([{}]).success).toBe(false);
      expect(schema.safeParse([]).success).toBe(true);
    }
    const pc = baseRowsSchemaForAction('CommonLibrary_GetPcSelectJson');
    expect(pc.safeParse([{ id: 'QD', text: 'Mỗi ngày' }]).success).toBe(true);
    expect(pc.safeParse([{}]).success).toBe(false);
    expect(pc.safeParse([{ id: 1, text: 'x' }]).success).toBe(false);
    expect(pc.safeParse([]).success).toBe(true);
  });
});
