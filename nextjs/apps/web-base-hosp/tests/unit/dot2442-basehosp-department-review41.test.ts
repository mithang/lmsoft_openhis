import { readFileSync } from 'node:fs';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2442 review vòng 41 (Department batch 81 view thật, A380–A382
 * Index/Form/Details kế thừa có view thật + A055–A061 PASS tĩnh):
 * Views/Department/Form.cshtml gốc bắt buộc Tổ chức* (Next ép org
 * session qua ForceIdentity, UI không gửi) + Tên* Name + Mã* Code +
 * Cờ ngoại trú/nội trú* mzzybz (select 0 Chung/1 Ngoại trú/2 Nội
 * trú) + Mã đầu chữ* py; ParentId/ybksbm/px tùy chọn, checkbox
 * yjbz/zxks/zlks/zt (Hiệu lực). Details.cshtml cùng form sửa qua
 * GetFormJson/SubmitForm (không chỉ đọc). HOSP.API
 * Department_SubmitForm (BaseController.Sys.cs) Ent overlay khi sửa,
 * ApplyFlag yjbz/zt/zxks/zlks, chặn ParentId=keyValue khi sửa,
 * ForceIdentity — KHÔNG Require trường nào; mzzybz là byte không
 * nullable nên thiếu = 0 "Chung" lặng lẽ, Name/Code/py thiếu =
 * null vào Sys_Department (mất tra cứu khoa, mã null lọt chặn
 * trùng Code), sửa explicit rỗng xóa Name/Code/py cũ, mzzybz lạ
 * (3+) lưu nguyên ngoài select gốc, cờ lạ thành "0" lặng lẽ (tắt
 * Hiệu lực/khoa thực hiện/chẩn trị). UI Next (to-chuc/khoa-phong
 * BaseCrudClient required Name/Code/py/mzzybz) luôn gửi đủ nhưng
 * gọi thẳng /api/base bỏ qua UI được; nhãn zt Next "Trạng thái"
 * lệch gốc "Hiệu lực" (Index+Form+Details). Fix: BFF ép required/
 * enum/cờ/px/ParentId phía server (tiền lệ dot-2427..2441) + nhãn
 * zt "Hiệu lực". callBase mock: không chạm upstream/DB thật.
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

function post(body: Record<string, unknown>): Promise<Response> {
  const { id } = createSession(operator);
  return baseBffPost(
    new NextRequest('http://127.0.0.1:3533/api/base', {
      method: 'POST',
      body: JSON.stringify({ action: 'Department_SubmitForm', ...body }),
      headers: { cookie: `${SESSION_COOKIE}=${id}` },
    }),
  );
}

function upstreamPayload(): Record<string, unknown> {
  expect(callBaseMock).toHaveBeenCalledTimes(1);
  const [calledAction, payload, ctx, kind] = callBaseMock.mock.calls[0] as [
    string,
    Record<string, unknown>,
    { organizeId: string },
    string,
  ];
  expect(calledAction).toBe('Department_SubmitForm');
  expect(ctx.organizeId).toBe('org-top');
  expect(kind).toBe('ack');
  return payload;
}

beforeEach(() => {
  callBaseMock.mockReset();
  callBaseMock.mockResolvedValue('Thao tác thành công.');
});

describe('dot2442 Department_SubmitForm BFF ép required gốc', () => {
  const VALID = { Name: 'Khoa Nội', Code: 'KN01', py: 'KN', mzzybz: '1' };

  it('tạo mới thiếu/rỗng/lệch dạng Name/Code/py/mzzybz -> 400, không upstream', async () => {
    for (const body of [
      {},
      { entity: {} },
      { entity: { Code: 'KN01', py: 'KN', mzzybz: '1' } },
      { entity: { Name: 'Khoa Nội', py: 'KN', mzzybz: '1' } },
      { entity: { Name: 'Khoa Nội', Code: 'KN01', mzzybz: '1' } },
      { entity: { Name: 'Khoa Nội', Code: 'KN01', py: 'KN' } },
      { entity: { ...VALID, Name: '   ' } },
      { entity: { ...VALID, Code: 123 } },
      { entity: { ...VALID, py: null } },
      { entity: { ...VALID, mzzybz: '' } },
      { entity: { ...VALID, mzzybz: '3' } },
      { entity: { ...VALID, mzzybz: 'x' } },
      { entity: { ...VALID, mzzybz: 1.5 } },
      // Field phẳng ngoài entity: Ent chỉ đọc req.entity.
      { ...VALID },
      { entity: 'Khoa Nội' },
      // entity.Id không phải khóa API nên vẫn là tạo mới.
      { entity: { Id: 'dept-1', Code: 'KN01', py: 'KN', mzzybz: '1' } },
    ]) {
      const res = await post(body);
      expect(res.status, JSON.stringify(body)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('sửa explicit rỗng/enum lạ/cờ lạ/px lệch/ParentId tự thân -> 400', async () => {
    for (const body of [
      { keyValue: 'dept-1', entity: { Name: '' } },
      { keyValue: 'dept-1', entity: { Code: '  ' } },
      { keyValue: 'dept-1', entity: { py: 5 } },
      { keyValue: 'dept-1', entity: { mzzybz: '3' } },
      // mzzybz:null bị sanitize bỏ = vắng mặt giữ overlay (an toàn), không 400.
      { keyValue: 'dept-1', entity: { zt: 'yes' } },
      { keyValue: 'dept-1', entity: { yjbz: 2 } },
      { keyValue: 'dept-1', entity: { zxks: 'co' } },
      { keyValue: 'dept-1', entity: { zlks: [] } },
      { keyValue: 'dept-1', entity: { px: '1.5' } },
      { keyValue: 'dept-1', entity: { px: 2147483648 } },
      { keyValue: 'dept-1', entity: { ParentId: 'dept-1' } },
      { keyValue: 'dept-1', entity: { ParentId: 5 } },
      { keyValue: 'dept-1', entity: { ybksbm: 5 } },
      { keyValue: 5, entity: { ...VALID } },
      { id: ['dept-1'], entity: { ...VALID } },
    ]) {
      const res = await post(body);
      expect(res.status, JSON.stringify(body)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('hợp lệ tạo/sửa qua, trim + px/mzzybz chuẩn hóa; sửa vắng mặt giữ overlay', async () => {
    const res = await post({
      entity: {
        Name: '  Khoa Nội ',
        Code: ' KN01 ',
        py: ' KN ',
        mzzybz: 1,
        ParentId: 'dept-0',
        ybksbm: ' YB01 ',
        px: '3',
        zt: 'true',
        yjbz: '0',
        zxks: true,
        zlks: 'off',
      },
    });
    expect(res.status).toBe(200);
    expect(upstreamPayload()).toEqual({
      entity: {
        Name: 'Khoa Nội',
        Code: 'KN01',
        py: 'KN',
        mzzybz: '1',
        ParentId: 'dept-0',
        ybksbm: 'YB01',
        px: 3,
        zt: 'true',
        yjbz: '0',
        zxks: true,
        zlks: 'off',
      },
    });

    callBaseMock.mockClear();
    // Sửa vắng mặt required = giữ overlay cũ; ParentId/ybksbm rỗng
    // = xóa chủ đích như select/input gốc; cờ rỗng = vắng mặt.
    const res2 = await post({
      keyValue: 'dept-1',
      entity: { ParentId: '', ybksbm: '', zt: '' },
    });
    expect(res2.status).toBe(200);
    expect(upstreamPayload()).toEqual({
      keyValue: 'dept-1',
      entity: { ParentId: '', ybksbm: '' },
    });
  });

  it('nhãn zt trang khoa-phòng là "Hiệu lực" đúng Index/Form gốc', () => {
    const page = readFileSync(
      new URL('../../src/app/to-chuc/khoa-phong/page.tsx', import.meta.url),
      'utf8',
    );
    expect(page).toContain("{ name: 'zt', label: 'Hiệu lực' }");
    expect(page).not.toContain("{ name: 'zt', label: 'Trạng thái' }");
  });
});
