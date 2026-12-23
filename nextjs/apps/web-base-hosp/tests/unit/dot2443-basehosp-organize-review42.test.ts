import { readFileSync } from 'node:fs';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2443 review vòng 42 (Organize batch 81 view thật, A405–A407
 * Index/Form/Details PARTIAL): Views/Organize/Form.cshtml gốc bắt
 * buộc Cấp trên ParentId (select required) + Tên* Name + Mã* Code +
 * Phân loại* CategoryCode (ItemsData OrganizeType) + Điện thoại*
 * TelePhone + Địa chỉ* Address; tùy chọn ShortName/gjjgdm/
 * ybxzqhCode/ybxzqhName/Email/WeChat/Fax/px/Description, checkbox
 * zt Hiệu lực. Details.cshtml cùng form (không submit riêng, hiện
 * audit). HOSP.API Organize_SubmitForm chỉ Require ParentId + Code,
 * chặn ParentId=keyValue khi sửa, ApplyFlag zt, TopOrganizeId cấu
 * hình — Name/CategoryCode/TelePhone/Address thiếu = null vào
 * Sys_Organize, sửa explicit rỗng xóa cũ, cờ lạ thành "0" lặng lẽ
 * (tắt Hiệu lực), px/field tùy chọn lệch dạng lọt Ent. UI Next
 * required đủ nhưng gọi thẳng /api/base bỏ qua UI được; nhãn zt
 * "Trạng thái"/gjjgdm "Mã cơ quan"/yb "BHYT vùng" lệch gốc
 * "Hiệu lực"/"Mã quốc gia"/"vùng BHYT". Fix BFF + nhãn.
 * callBase mock: không upstream/DB thật, không IsRoot/account.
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
      body: JSON.stringify({ action: 'Organize_SubmitForm', ...body }),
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
  expect(calledAction).toBe('Organize_SubmitForm');
  expect(ctx.organizeId).toBe('org-top');
  expect(kind).toBe('ack');
  return payload;
}

beforeEach(() => {
  callBaseMock.mockReset();
  callBaseMock.mockResolvedValue('Thao tác thành công.');
});

describe('dot2443 Organize_SubmitForm BFF ép required gốc', () => {
  const VALID = {
    ParentId: 'org-top',
    Name: 'Bệnh viện A',
    Code: 'BVA',
    CategoryCode: '1',
    TelePhone: '0900000000',
    Address: 'Số 1 Đường B',
  };

  it('tạo mới thiếu/rỗng/lệch dạng required -> 400, không upstream', async () => {
    for (const body of [
      {},
      { entity: {} },
      { entity: { ...VALID, ParentId: undefined } },
      { entity: { ...VALID, Name: undefined } },
      { entity: { ...VALID, Code: undefined } },
      { entity: { ...VALID, CategoryCode: undefined } },
      { entity: { ...VALID, TelePhone: undefined } },
      { entity: { ...VALID, Address: undefined } },
      { entity: { ...VALID, Name: '   ' } },
      { entity: { ...VALID, Code: 123 } },
      { entity: { ...VALID, TelePhone: null } },
      { entity: { ...VALID, Address: '' } },
      { ...VALID },
      { entity: 'Bệnh viện A' },
      { entity: { Id: 'org-1', ...VALID, Name: undefined } },
    ]) {
      const res = await post(body);
      expect(res.status, JSON.stringify(body)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('sửa explicit rỗng/cờ lạ/px lệch/ParentId tự thân/tùy chọn lệch -> 400', async () => {
    for (const body of [
      { keyValue: 'org-1', entity: { Name: '' } },
      { keyValue: 'org-1', entity: { ParentId: '  ' } },
      { keyValue: 'org-1', entity: { CategoryCode: 5 } },
      { keyValue: 'org-1', entity: { zt: 'yes' } },
      { keyValue: 'org-1', entity: { zt: 2 } },
      { keyValue: 'org-1', entity: { px: '1.5' } },
      { keyValue: 'org-1', entity: { px: 2147483648 } },
      { keyValue: 'org-1', entity: { ParentId: 'org-1' } },
      { keyValue: 'org-1', entity: { Email: 5 } },
      { keyValue: 'org-1', entity: { Description: [] } },
      { keyValue: 5, entity: { ...VALID } },
      { id: ['org-1'], entity: { ...VALID } },
    ]) {
      const res = await post(body);
      expect(res.status, JSON.stringify(body)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('hợp lệ tạo/sửa qua, trim + px chuẩn hóa; sửa vắng mặt giữ overlay', async () => {
    const res = await post({
      entity: {
        ...VALID,
        Name: '  Bệnh viện A ',
        Code: ' BVA ',
        ShortName: ' BV A ',
        gjjgdm: ' GJ01 ',
        px: '3',
        zt: 'true',
      },
    });
    expect(res.status).toBe(200);
    expect(upstreamPayload()).toEqual({
      entity: {
        ...VALID,
        ShortName: 'BV A',
        gjjgdm: 'GJ01',
        px: 3,
        zt: 'true',
      },
    });

    callBaseMock.mockClear();
    const res2 = await post({
      keyValue: 'org-1',
      entity: { ShortName: '', Email: '', zt: '' },
    });
    expect(res2.status).toBe(200);
    expect(upstreamPayload()).toEqual({
      keyValue: 'org-1',
      entity: { ShortName: '', Email: '' },
    });
  });

  it('nhãn zt/gjjgdm/yb trang tổ chức đúng Index/Form gốc', () => {
    const page = readFileSync(
      new URL('../../src/app/to-chuc/page.tsx', import.meta.url),
      'utf8',
    );
    expect(page).toContain("{ name: 'zt', label: 'Hiệu lực' }");
    expect(page).toContain("{ name: 'gjjgdm', label: 'Mã quốc gia' }");
    expect(page).toContain("{ name: 'ybxzqhCode', label: 'Mã vùng BHYT' }");
    expect(page).toContain("{ name: 'ybxzqhName', label: 'Tên vùng BHYT' }");
    expect(page).not.toContain("label: 'Trạng thái'");
    expect(page).not.toContain("label: 'Mã cơ quan'");
  });
});
