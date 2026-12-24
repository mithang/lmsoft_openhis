import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2428 review vòng 28 (Tier A Khoa dược A408/A409/A131):
 * PharmacyDepartment/Form.cshtml gốc bắt buộc Tên (yfbmmc) + Mã
 * (yfbmCode) + Mã khoa tương ứng (ksCode) + Cấp khoa dược (yjbmjb
 * select 1/2) + Cờ ngoại trú/nội trú (mzzybz select 0/1/2/3) + Mã
 * đầu chữ (py); ynwbz/fybz/zt checkbox mặc định tích, px text.
 * Controller gốc submitForm chỉ kiểm OrganizeId/cơ sở y tế, ép 3 cờ
 * "true"->1 còn lại 0 lặng lẽ; HOSP.API PharmacyDepartment_SubmitForm
 * chỉ RequireMedicalOrg + ForceIdentity + ApplyFlag, Ent overlay cũ
 * khi sửa — không Require trường nào. UI Next required đủ 6 trường
 * nhưng gọi thẳng POST /api/base bỏ qua UI tạo được xt_yfbm mồ côi
 * (mã/tên null, yjbmjb byte=0 ngoài select, mzzybz null), sửa
 * explicit rỗng xóa mã/tên cũ, enum/cờ lạ lưu nguyên hoặc thành 0
 * lặng lẽ. BFF ép đúng form gốc phía server (tiền lệ dot-2427).
 * callBase mock: không chạm upstream, không ghi DB thật.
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
};

const ACTION = 'PharmacyDepartment_SubmitForm';
const VALID = {
  yfbmmc: 'Khoa dược trung tâm',
  yfbmCode: 'YF01',
  ksCode: 'KS01',
  ynwbz: '1',
  yjbmjb: '1',
  fybz: '1',
  mzzybz: '3',
  py: 'KDTT',
  px: 1,
  zt: '1',
};

function post(body: Record<string, unknown>): Promise<Response> {
  const { id } = createSession(operator);
  return baseBffPost(
    new NextRequest('http://127.0.0.1:3533/api/base', {
      method: 'POST',
      body: JSON.stringify({ action: ACTION, ...body }),
      headers: { cookie: `${SESSION_COOKIE}=${id}` },
    }),
  );
}

function upstreamPayload(): Record<string, unknown> {
  expect(callBaseMock).toHaveBeenCalledTimes(1);
  const [action, payload, ctx, kind] = callBaseMock.mock.calls[0] as [
    string,
    Record<string, unknown>,
    { organizeId: string },
    string,
  ];
  expect(action).toBe(ACTION);
  expect(ctx.organizeId).toBe('org-top');
  expect(kind).toBe('ack');
  return payload;
}

beforeEach(() => {
  callBaseMock.mockReset();
  callBaseMock.mockResolvedValue('Thao tác thành công');
});

describe('dot2428 PharmacyDepartment_SubmitForm BFF ép required gốc (A131)', () => {
  it('tạo mới thiếu/rỗng/không phải chuỗi trường bắt buộc -> 400, không upstream', async () => {
    const bodies: Record<string, unknown>[] = [
      {},
      { entity: {} },
      { entity: { ...VALID, yfbmmc: undefined } },
      { entity: { ...VALID, yfbmmc: '   ' } },
      { entity: { ...VALID, yfbmCode: '' } },
      { entity: { ...VALID, ksCode: 123 } },
      { entity: { ...VALID, py: ['KD'] } },
      { entity: { ...VALID, yjbmjb: '' } },
      { entity: { ...VALID, mzzybz: undefined } },
      // Trường phẳng ngoài entity: Ent chỉ đọc req.entity.
      { ...VALID },
      { entity: 'YF01' },
    ];
    for (const body of bodies) {
      const res = await post(body);
      expect(res.status, JSON.stringify(body)).toBe(400);
      expect(((await res.json()) as { ok?: unknown }).ok).toBe(false);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('lỗi nêu đúng nhãn form gốc của trường thiếu', async () => {
    const cases: [Record<string, unknown>, string][] = [
      [{ ...VALID, yfbmmc: '' }, 'Vui lòng nhập Tên'], // dot-2503 nhãn Form gốc
      [{ ...VALID, yfbmCode: '' }, 'Vui lòng nhập Mã'], // dot-2503 nhãn Form gốc
      [{ ...VALID, ksCode: '' }, 'Mã khoa tương ứng'], // dot-2503 nhãn Form gốc
      [{ ...VALID, py: '' }, 'Mã đầu chữ'],
      [{ ...VALID, yjbmjb: '' }, 'Cấp khoa dược'],
      [{ ...VALID, mzzybz: '' }, 'Cờ ngoại trú/nội trú'],
    ];
    for (const [entity, label] of cases) {
      const res = await post({ entity });
      expect(res.status).toBe(400);
      expect(((await res.json()) as { error?: string }).error).toContain(label);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('enum ngoài select gốc -> 400 (yjbmjb chỉ 1/2, mzzybz chỉ 0-3)', async () => {
    for (const entity of [
      { ...VALID, yjbmjb: '0' },
      { ...VALID, yjbmjb: '3' },
      { ...VALID, yjbmjb: 0 },
      { ...VALID, yjbmjb: 'abc' },
      { ...VALID, mzzybz: '4' },
      { ...VALID, mzzybz: '-1' },
      { ...VALID, mzzybz: 9 },
      { ...VALID, mzzybz: true },
    ]) {
      const res = await post({ entity });
      expect(res.status, JSON.stringify(entity)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('sửa explicit rỗng/enum lạ -> 400; keyValue lệch dạng -> 400', async () => {
    for (const body of [
      { keyValue: '12', entity: { yfbmCode: '' } },
      { keyValue: '12', entity: { yfbmmc: '  ' } },
      { keyValue: '12', entity: { yjbmjb: '5' } },
      { keyValue: '12', entity: { mzzybz: '' } },
      { keyValue: { id: 12 }, entity: { ...VALID } },
      { keyValue: [12], entity: { ...VALID } },
    ]) {
      const res = await post(body);
      expect(res.status, JSON.stringify(body)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('sửa vắng mặt trường bắt buộc -> qua (Ent overlay giữ cũ)', async () => {
    const res = await post({ keyValue: '12', entity: { zt: '0', px: 2 } });
    expect(res.status).toBe(200);
    expect(upstreamPayload()).toEqual({
      keyValue: '12',
      entity: { zt: '0', px: 2 },
    });
  });

  it('tạo hợp lệ: trim chuỗi, px chuỗi số nguyên ép số, enum số nguyên hóa chuỗi', async () => {
    const res = await post({
      entity: {
        ...VALID,
        yfbmmc: '  Khoa dược trung tâm ',
        yfbmCode: ' YF01 ',
        yjbmjb: 2,
        mzzybz: 0,
        px: '3',
      },
    });
    expect(res.status).toBe(200);
    expect(upstreamPayload()).toEqual({
      entity: { ...VALID, yjbmjb: '2', mzzybz: '0', px: 3 },
    });
  });

  it('khóa entity khác hoa/thường như Ent/Newtonsoft vẫn kiểm + trim', async () => {
    const res = await post({
      entity: {
        YFBMMC: ' Khoa dược ',
        YFBMCODE: ' YF01 ',
        KSCODE: ' KS01 ',
        YJBMJB: '1',
        MZZYBZ: '1',
        PY: ' KD ',
      },
    });
    expect(res.status).toBe(200);
    expect(upstreamPayload()).toEqual({
      entity: {
        YFBMMC: 'Khoa dược',
        YFBMCODE: 'YF01',
        KSCODE: 'KS01',
        YJBMJB: '1',
        MZZYBZ: '1',
        PY: 'KD',
      },
    });
  });

  it('px lệch dạng/vượt int32 và cờ zt/fybz/ynwbz lạ -> 400, không lặng lẽ 0', async () => {
    for (const entity of [
      { ...VALID, px: 1.5 },
      { ...VALID, px: 'abc' },
      { ...VALID, px: 2147483648 },
      { ...VALID, px: true },
      { ...VALID, zt: '2' },
      { ...VALID, fybz: 'abc' },
      { ...VALID, ynwbz: 2 },
      { ...VALID, zt: { on: true } },
    ]) {
      const res = await post({ entity });
      expect(res.status, JSON.stringify(entity)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('px/cờ rỗng = vắng mặt như fieldSubmitValue UI; cờ bool/0/1 hợp lệ', async () => {
    const blank = await post({
      entity: { ...VALID, px: '', zt: '  ', fybz: '', ynwbz: '' },
    });
    expect(blank.status).toBe(200);
    const rest: Record<string, unknown> = { ...VALID };
    delete rest.px;
    delete rest.zt;
    delete rest.fybz;
    delete rest.ynwbz;
    expect(upstreamPayload()).toEqual({ entity: rest });

    callBaseMock.mockClear();
    const flag = await post({
      entity: { ...VALID, zt: false, fybz: 0, ynwbz: true },
    });
    expect(flag.status).toBe(200);
    expect(upstreamPayload()).toEqual({
      entity: { ...VALID, zt: false, fybz: 0, ynwbz: true },
    });
  });
});
