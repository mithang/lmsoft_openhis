import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2460 review vòng 54 (PharmacyDepartment OpenMedicine
 * A128 Form/A129 Index/A130 SubmitForm): đối chiếu lại
 * OpenMedicineIndex.cshtml (lưới Id ẩn/yfbmmc/dlmc/zt Hiệu lực/
 * CreatorCode/CreateTime/LastModifierCode/LastModifyTime/px, tìm
 * Tên/Mã/Mã đầu chữ, chỉ Tạo mới + Sửa) + OpenMadicineForm.cshtml
 * (Tổ chức*, Mã khoa dược yfbmCode*, Mã nhóm thu phí lớn dlCode*,
 * Thứ tự px, Trạng thái zt checkbox Hiệu lực mặc định tích) +
 * PharmacyDepartmentController gốc + HOSP.API
 * PharmacyDepartment_OpenMedicineSubmitForm: Key(r) =
 * P(r,"keyValue","id") đọc Extra không phân biệt hoa/thường rồi
 * property keyValue (Newtonsoft bind cả KEYVALUE), Ent overlay
 * entity cũ khi sửa, ApplyFlag zt, RequireMedicalOrg +
 * ForceIdentity, repo.submitForm (tạo: Id=Guid mới + Create() ép
 * zt="1"; sửa: entity.Id=keyValue, khôi phục CreatorCode/
 * CreateTime cũ). dot-2427 đã ép required yfbmCode/dlCode + px/zt
 * phía BFF nhưng validator chỉ đọc đúng payload.keyValue:
 * - sửa qua alias id/KEYVALUE bị coi tạo mới -> 400 oan dù backend
 *   nhận là sửa (vắng mặt mã giữ overlay cũ);
 * - keyValue số (123/0/1.5) bị coi sửa hợp lệ, backend ép chuỗi
 *   "123" FindEntity không thấy -> repo rơi nhánh Update 0 dòng
 *   mà ack thành công giả, mã vắng mặt lọt;
 * - keyValue + id lệch nhau không bị chặn (mơ hồ khóa sửa);
 * - entity.Id lệch khóa sửa / có mặt khi tạo mới không bị chặn
 *   (UI sửa gửi entity.Id = editingId = keyValue, tạo mới không
 *   gửi Id — tiền lệ dot-2452 bfId/dot-2454 Id);
 * - khóa entity trùng khác hoa/thường giá trị lệch nhau
 *   (yfbmCode/YFBMCODE) Ent overlay lấy giá trị cuối lặng lẽ.
 * Nay khóa sửa keyValue/id quét không phân biệt hoa/thường, phải
 * chuỗi không trắng và khớp nhau, entity.Id phải khớp khóa sửa
 * (cấm khi tạo), trùng khóa khác case lệch giá trị bị chặn.
 * callBase mock: test không chạm upstream, không ghi DB thật.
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

describe('dot2460 OpenMedicineSubmitForm khóa sửa/entity.Id fail-closed (A130)', () => {
  it('sửa qua alias id/KEYVALUE như backend Key() -> qua, vắng mặt mã giữ overlay cũ', async () => {
    const byId = await post({ id: 'om-1', entity: { zt: '0', px: 2 } });
    expect(byId.status).toBe(200);
    expect(upstreamPayload()).toEqual({
      id: 'om-1',
      entity: { zt: '0', px: 2 },
    });

    callBaseMock.mockClear();
    const byCase = await post({ KEYVALUE: ' om-1 ', entity: { Id: 'om-1', zt: '1' } });
    expect(byCase.status).toBe(200);
    expect(upstreamPayload()).toEqual({
      KEYVALUE: 'om-1',
      entity: { Id: 'om-1', zt: '1' },
    });
  });

  it('keyValue/id số, bool, mảng, object hoặc hai khóa lệch nhau -> 400, không gọi upstream', async () => {
    for (const body of [
      { keyValue: 123, entity: {} },
      { keyValue: 0, entity: { zt: '0' } },
      { keyValue: 1.5, entity: {} },
      { id: 123, entity: {} },
      { keyValue: true, entity: { yfbmCode: 'YF01', dlCode: 'DL01' } },
      { keyValue: ['om-1'], entity: { yfbmCode: 'YF01', dlCode: 'DL01' } },
      { keyValue: 'om-1', id: 'om-2', entity: { zt: '0' } },
      { keyValue: 'om-1', Id: 'om-2', entity: { zt: '0' } },
    ]) {
      const res = await post(body);
      expect(res.status, JSON.stringify(body)).toBe(400);
      expect(((await res.json()) as { ok?: unknown }).ok).toBe(false);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('keyValue/id trắng = tạo mới như P gốc bỏ qua trắng; hai khóa khớp nhau (kể cả đệm trắng) -> sửa', async () => {
    const create = await post({
      keyValue: '  ',
      id: '',
      entity: { yfbmCode: 'YF01', dlCode: 'DL01' },
    });
    expect(create.status).toBe(200);
    upstreamPayload();

    callBaseMock.mockClear();
    const edit = await post({
      keyValue: ' om-1 ',
      id: 'om-1',
      entity: { Id: ' om-1 ', zt: '0' },
    });
    expect(edit.status).toBe(200);
    expect(upstreamPayload()).toEqual({
      keyValue: 'om-1',
      id: 'om-1',
      entity: { Id: 'om-1', zt: '0' },
    });
  });

  it('entity.Id lệch khóa sửa, rỗng/lệch dạng, hoặc có mặt khi tạo mới -> 400', async () => {
    for (const body of [
      { keyValue: 'om-1', entity: { Id: 'om-2', zt: '0' } },
      { keyValue: 'om-1', entity: { Id: '', zt: '0' } },
      { keyValue: 'om-1', entity: { Id: 123, zt: '0' } },
      { entity: { Id: 'om-9', yfbmCode: 'YF01', dlCode: 'DL01' } },
      { entity: { ID: 'om-9', yfbmCode: 'YF01', dlCode: 'DL01' } },
    ]) {
      const res = await post(body);
      expect(res.status, JSON.stringify(body)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('khóa entity trùng khác hoa/thường lệch giá trị -> 400; trùng khớp giá trị -> qua', async () => {
    for (const entity of [
      { yfbmCode: 'YF01', YFBMCODE: 'YF02', dlCode: 'DL01' },
      { yfbmCode: 'YF01', dlCode: 'DL01', DLCODE: 'DL02' },
      { yfbmCode: 'YF01', dlCode: 'DL01', px: 1, PX: '2' },
      { yfbmCode: 'YF01', dlCode: 'DL01', zt: '1', ZT: '0' },
    ]) {
      const res = await post({ entity });
      expect(res.status, JSON.stringify(entity)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();

    const same = await post({
      entity: { yfbmCode: ' YF01 ', YFBMCODE: 'YF01', dlCode: 'DL01', px: 2, PX: '2', zt: true, ZT: '1' },
    });
    expect(same.status).toBe(200);
    upstreamPayload();
  });

  it('hồi quy dot-2427: tạo mới thiếu mã / sửa explicit rỗng / px-zt lạ vẫn 400', async () => {
    for (const body of [
      { entity: { dlCode: 'DL01' } },
      { entity: { yfbmCode: 'YF01' } },
      { keyValue: 'om-1', entity: { yfbmCode: '', dlCode: 'DL01' } },
      { entity: { yfbmCode: 'YF01', dlCode: 'DL01', px: 'abc' } },
      { entity: { yfbmCode: 'YF01', dlCode: 'DL01', zt: '2' } },
    ]) {
      const res = await post(body);
      expect(res.status, JSON.stringify(body)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });
});
