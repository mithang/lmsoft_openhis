import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2483 review vòng 62 slice 1 (Registor A163 Form PARTIAL +
 * A165 GetRegistorList/A166 GetRegistorForm/A167 submitForm PASS
 * tĩnh; A164 GetAccessKey BLOCKED lộ khóa — không mở/không đụng):
 * Form gốc Areas/AccessManage/Views/Registor bắt buộc Tên đăng ký
 * (RegName) + Mã (RegCode) + Cấp quyền (AuthorizedLev select
 * EnumAuthorizedLev 0/1/2) + Thời hạn ủy quyền (AuthorizedPeriod
 * select EnumAuthorizedPeriod 0..3) + Mã đầu chữ (py); Ghi chú
 * (Memo)/Thứ tự (px text)/Trạng thái zt checkbox Hiệu lực mặc
 * định tích; nút Tạo khóa định danh + AuthToken thuộc A164 chặn.
 * Index gốc tìm Tên/Mã, cột Tên/Mã/Cấp quyền/Thời hạn ủy quyền/
 * Ghi chú/Hiệu lực/audit/Thứ tự, Tạo mới/Sửa (Xóa không handler
 * gốc, Next không có deleteAction — đúng). Controller/API gốc
 * chỉ Require RegCode/RegName, Ent overlay entity cũ khi sửa,
 * ApplyFlag zt, ForceIdentity OrganizeId phiên; repo
 * RegistProcess sửa zt="1" chỉ copy RegCode/RegName/Lev/Period/
 * accesskey/Memo (py/px không copy — residual), accesskey client
 * gửi (kể cả rỗng) ghi đè/xóa khóa cũ, entity.Id không keyValue
 * tạo mới với PK client chọn. Gọi thẳng /api/base trước đây tạo
 * xt_accessregistor thiếu py/enum, enum lạ 99 hiển thị rỗng,
 * px/zt lệch dạng thành 0 lặng lẽ. Lưới GetRegistorList Paged
 * Safe(FindList zt='1' + org phiên) còn record lỏng dù form
 * 'row' đã typed + accesskey z.never (dot-2372). Nhãn Next Mã
 * đăng ký/Trạng thái lệch Form/Index gốc (Mã/Hiệu lực), thiếu
 * placeholder gốc. callBase mock: không upstream/DB/login thật.
 */
const callBaseMock = vi.hoisted(() => vi.fn());
vi.mock('@/lib/base-api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/base-api')>();
  return { ...actual, callBase: callBaseMock };
});

import { basePagedSchemaForAction } from '@/lib/base-api';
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
      body: JSON.stringify({ action: 'Registor_SubmitForm', ...body }),
      headers: { cookie: `${SESSION_COOKIE}=${id}` },
    }),
  );
}

function upstream(): Record<string, unknown> {
  expect(callBaseMock).toHaveBeenCalledTimes(1);
  const [action, payload, ctx, kind] = callBaseMock.mock.calls[0] as [
    string,
    Record<string, unknown>,
    { organizeId: string },
    string,
  ];
  expect(action).toBe('Registor_SubmitForm');
  expect(ctx.organizeId).toBe('org-top');
  expect(kind).toBe('ack');
  return payload;
}

beforeEach(() => {
  callBaseMock.mockReset();
  callBaseMock.mockResolvedValue({ ok: true });
});

const valid = {
  RegName: ' Ứng dụng A ',
  RegCode: ' APP01 ',
  AuthorizedLev: '1',
  AuthorizedPeriod: '0',
  py: ' uda ',
  Memo: ' ghi chú ',
  px: '2',
  zt: '1',
};

describe('dot-2483 Registor_SubmitForm validator BFF', () => {
  it('tạo mới hợp lệ: trim text, enum/px ép số nguyên, qua upstream', async () => {
    const res = await post({ entity: { ...valid } });
    expect(res.status).toBe(200);
    expect(upstream().entity).toMatchObject({
      RegName: 'Ứng dụng A',
      RegCode: 'APP01',
      AuthorizedLev: 1,
      AuthorizedPeriod: 0,
      py: 'uda',
      Memo: 'ghi chú',
      px: 2,
      zt: '1',
    });
  });

  it('tạo mới thiếu/rỗng/lệch dạng trường bắt buộc hoặc enum lạ -> 400, không upstream', async () => {
    for (const entity of [
      { ...valid, RegName: undefined },
      { ...valid, RegCode: '   ' },
      { ...valid, py: '' },
      { ...valid, AuthorizedLev: '' },
      { ...valid, AuthorizedPeriod: undefined },
      { ...valid, AuthorizedLev: '3' },
      { ...valid, AuthorizedLev: -1 },
      { ...valid, AuthorizedPeriod: '4' },
      { ...valid, AuthorizedPeriod: 1.5 },
      { ...valid, AuthorizedLev: true },
      { ...valid, RegName: 12 },
      { ...valid, py: ['a'] },
    ]) {
      callBaseMock.mockClear();
      const res = await post({ entity });
      expect(res.status).toBe(400);
      expect(callBaseMock).not.toHaveBeenCalled();
    }
  });

  it('sửa vắng mặt giữ overlay cũ; explicit rỗng/enum lạ/khóa lệch -> 400', async () => {
    const ok = await post({ keyValue: 'reg-1', entity: { Id: 'reg-1', px: 5 } });
    expect(ok.status).toBe(200);
    upstream();
    for (const body of [
      { keyValue: 'reg-1', entity: { Id: 'reg-1', RegName: ' ' } },
      { keyValue: 'reg-1', entity: { Id: 'reg-1', AuthorizedLev: '9' } },
      { keyValue: 'reg-1', entity: { Id: 'reg-2', RegName: 'A' } },
      { entity: { ...valid, Id: 'reg-9' } },
      { keyValue: { id: 'reg-1' }, entity: { ...valid } },
      { keyValue: 'reg-1', entity: { Id: 7, RegName: 'A' } },
    ]) {
      callBaseMock.mockClear();
      const res = await post(body);
      expect(res.status).toBe(400);
      expect(callBaseMock).not.toHaveBeenCalled();
    }
  });

  it('accesskey/AuthToken client gửi (mọi hoa/thường, cấp entity/top) -> 400, không upstream', async () => {
    for (const body of [
      { entity: { ...valid, accesskey: 'x' } },
      { entity: { ...valid, AccessKey: '' } },
      { entity: { ...valid, AuthToken: 'x' } },
      { entity: { ...valid }, accesskey: 'x' },
      { keyValue: 'reg-1', entity: { Id: 'reg-1', accesskey: '' } },
    ]) {
      callBaseMock.mockClear();
      const res = await post(body);
      expect(res.status).toBe(400);
      expect(callBaseMock).not.toHaveBeenCalled();
    }
  });

  it('px/zt/Memo lệch dạng -> 400; Memo/px rỗng bỏ khỏi payload', async () => {
    for (const entity of [
      { ...valid, px: '1.5' },
      { ...valid, px: 2147483648 },
      { ...valid, zt: 'maybe' },
      { ...valid, zt: 2 },
      { ...valid, Memo: 12 },
    ]) {
      callBaseMock.mockClear();
      const res = await post({ entity });
      expect(res.status).toBe(400);
      expect(callBaseMock).not.toHaveBeenCalled();
    }
    const res = await post({ entity: { ...valid, Memo: '  ', px: '' } });
    expect(res.status).toBe(200);
    const entity = upstream().entity as Record<string, unknown>;
    expect(entity).not.toHaveProperty('Memo');
    expect(entity).not.toHaveProperty('px');
  });
});

describe('dot-2483 Registor lưới typed + nhãn gốc', () => {
  const row = {
    Id: 'reg-1',
    OrganizeId: 'org-top',
    RegCode: 'APP01',
    RegName: 'Ứng dụng A',
    py: 'uda',
    AuthorizedLev: 1,
    AuthorizedPeriod: 0,
    Memo: null,
    CreatorCode: '000000',
    CreateTime: '2026-12-24T00:00:00',
    LastModifyTime: null,
    LastModifierCode: null,
    zt: '1',
    px: 2,
  };

  it('lưới Paged dòng thật qua; dòng rác/accesskey lọt -> fail-closed', () => {
    const schema = basePagedSchemaForAction('Registor_GetRegistorList');
    expect(
      schema.safeParse({ rows: [row], total: 1, page: 1, records: 1 }).success,
    ).toBe(true);
    for (const bad of [
      {},
      { ...row, Id: 7 },
      { ...row, AuthorizedLev: '1' },
      { ...row, px: '2' },
      { ...row, accesskey: 'secret' },
    ]) {
      expect(
        schema.safeParse({ rows: [bad], total: 1, page: 1, records: 1 }).success,
      ).toBe(false);
    }
  });

  it('trang dùng nhãn Mã/Hiệu lực + placeholder gốc, không mở GetAccessKey', () => {
    const page = readFileSync(
      join(process.cwd(), 'src/app/he-thong/dang-ky-truy-cap/page.tsx'),
      'utf8',
    );
    expect(page).toContain("label: 'Mã'");
    expect(page).toContain("label: 'Hiệu lực'");
    expect(page).toContain("placeholder: 'Vui lòng nhập tên'");
    expect(page).toContain("placeholder: 'Vui lòng nhập mã'");
    expect(page).not.toContain('Registor_GetAccessKey');
  });
});
