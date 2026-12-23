import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2427 review vòng 27 (Tier A OpenMedicine A126/A128/A130):
 * OpenMadicineForm.cshtml gốc bắt buộc Tổ chức + Mã khoa dược
 * (yfbmCode, select PharmacyWindow_PharmacyDepartmentList) + Mã nhóm
 * thu phí lớn (dlCode, select ChargeCategory_GetTreeSelectJson),
 * px text, zt checkbox Hiệu lực mặc định tích; controller gốc
 * OpenMedicineSubmitForm chỉ kiểm OrganizeId/cơ sở y tế rồi
 * repo.submitForm insert/update. HOSP.API
 * PharmacyDepartment_OpenMedicineSubmitForm cũng chỉ
 * RequireMedicalOrg(Org(r)) + ForceIdentity, Ent overlay entity cũ
 * khi sửa — không Require yfbmCode/dlCode. UI Next required hai
 * select, nhưng gọi thẳng POST /api/base bỏ qua UI thì tạo được dòng
 * xt_yfbm_yp mồ côi (yfbmCode/dlCode null/rỗng, mã đệm trắng không
 * khớp lưới join), sửa explicit rỗng xóa mã cũ, px lệch dạng/zt lạ
 * ("2"/"abc") bị ApplyFlag lặng lẽ thành 0. BFF phải ép đúng form
 * gốc phía server như tiền lệ đổi mật khẩu dot-2396. callBase mock:
 * test không chạm upstream, không ghi DB thật.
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

const ACTION = 'PharmacyDepartment_OpenMedicineSubmitForm';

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

describe('dot2427 OpenMedicineSubmitForm BFF ép required gốc (A130)', () => {
  it('tạo mới thiếu/rỗng/không phải chuỗi yfbmCode hoặc dlCode -> 400, không gọi upstream', async () => {
    const bodies: Record<string, unknown>[] = [
      {},
      { entity: {} },
      { entity: { dlCode: 'DL01' } },
      { entity: { yfbmCode: 'YF01' } },
      { entity: { yfbmCode: '   ', dlCode: 'DL01' } },
      { entity: { yfbmCode: 'YF01', dlCode: '' } },
      { entity: { yfbmCode: 123, dlCode: 'DL01' } },
      { entity: { yfbmCode: 'YF01', dlCode: { code: 'DL01' } } },
      { entity: { yfbmCode: ['YF01'], dlCode: 'DL01' } },
      // Mã phẳng ngoài entity: API Ent chỉ đọc req.entity, phẳng bị
      // bỏ qua nên vẫn là dòng mồ côi nếu cho qua.
      { yfbmCode: 'YF01', dlCode: 'DL01' },
      { entity: 'YF01' },
      { entity: [{ yfbmCode: 'YF01', dlCode: 'DL01' }] },
    ];
    for (const body of bodies) {
      const res = await post(body);
      expect(res.status, JSON.stringify(body)).toBe(400);
      expect(((await res.json()) as { ok?: unknown }).ok).toBe(false);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('lỗi nêu đúng trường thiếu như nhãn form gốc', async () => {
    const noPharmacy = await post({ entity: { dlCode: 'DL01' } });
    expect(((await noPharmacy.json()) as { error?: string }).error).toContain(
      'Mã khoa dược',
    );
    const noCategory = await post({ entity: { yfbmCode: 'YF01' } });
    expect(((await noCategory.json()) as { error?: string }).error).toContain(
      'Mã nhóm thu phí lớn',
    );
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('sửa explicit rỗng/không phải chuỗi -> 400 (không xóa mã cũ); keyValue lệch dạng -> 400', async () => {
    for (const body of [
      { keyValue: 'om-1', entity: { yfbmCode: '', dlCode: 'DL01' } },
      { keyValue: 'om-1', entity: { yfbmCode: 'YF01', dlCode: '  ' } },
      { keyValue: 'om-1', entity: { dlCode: 42 } },
      { keyValue: { id: 'om-1' }, entity: { yfbmCode: 'YF01', dlCode: 'DL01' } },
      { keyValue: ['om-1'], entity: { yfbmCode: 'YF01', dlCode: 'DL01' } },
    ]) {
      const res = await post(body);
      expect(res.status, JSON.stringify(body)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('sửa vắng mặt hai mã -> qua (Ent overlay giữ mã cũ), chỉ zt/px đổi', async () => {
    const res = await post({ keyValue: 'om-1', entity: { zt: '0', px: 2 } });
    expect(res.status).toBe(200);
    expect(upstreamPayload()).toEqual({
      keyValue: 'om-1',
      entity: { zt: '0', px: 2 },
    });
  });

  it('tạo hợp lệ: trim mã đệm trắng, px chuỗi số nguyên ép số, tổ chức từ session', async () => {
    const res = await post({
      entity: { yfbmCode: '  YF01 ', dlCode: ' DL01  ', px: '3', zt: '1' },
    });
    expect(res.status).toBe(200);
    expect(upstreamPayload()).toEqual({
      entity: { yfbmCode: 'YF01', dlCode: 'DL01', px: 3, zt: '1' },
    });
  });

  it('khóa entity khác hoa/thường như backend Ent/Newtonsoft vẫn kiểm + trim', async () => {
    const res = await post({
      entity: { YFBMCODE: ' YF01 ', DlCode: ' DL01 ' },
    });
    expect(res.status).toBe(200);
    expect(upstreamPayload()).toEqual({
      entity: { YFBMCODE: 'YF01', DlCode: 'DL01' },
    });
  });

  it('px lệch dạng/vượt int32 và zt lạ -> 400, không lặng lẽ thành 0', async () => {
    for (const entity of [
      { yfbmCode: 'YF01', dlCode: 'DL01', px: 1.5 },
      { yfbmCode: 'YF01', dlCode: 'DL01', px: 'abc' },
      { yfbmCode: 'YF01', dlCode: 'DL01', px: '1.5' },
      { yfbmCode: 'YF01', dlCode: 'DL01', px: 2147483648 },
      { yfbmCode: 'YF01', dlCode: 'DL01', px: true },
      { yfbmCode: 'YF01', dlCode: 'DL01', zt: '2' },
      { yfbmCode: 'YF01', dlCode: 'DL01', zt: 'abc' },
      { yfbmCode: 'YF01', dlCode: 'DL01', zt: 2 },
      { yfbmCode: 'YF01', dlCode: 'DL01', zt: { on: true } },
    ]) {
      const res = await post({ entity });
      expect(res.status, JSON.stringify(entity)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('px/zt rỗng = vắng mặt như fieldSubmitValue UI; zt bool/0/1 hợp lệ giữ nguyên', async () => {
    const blank = await post({
      entity: { yfbmCode: 'YF01', dlCode: 'DL01', px: '', zt: '  ' },
    });
    expect(blank.status).toBe(200);
    expect(upstreamPayload()).toEqual({
      entity: { yfbmCode: 'YF01', dlCode: 'DL01' },
    });

    callBaseMock.mockClear();
    const flag = await post({
      entity: { yfbmCode: 'YF01', dlCode: 'DL01', zt: false, px: -1 },
    });
    expect(flag.status).toBe(200);
    expect(upstreamPayload()).toEqual({
      entity: { yfbmCode: 'YF01', dlCode: 'DL01', zt: false, px: -1 },
    });
  });
});
