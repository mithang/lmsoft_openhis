import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2494 review vòng 65 slice 3 (Application A362 Index/A363
 * Form, Views gốc thật Areas/Sys/Views/Application; A364 Details
 * route kế thừa chờ user ký, không đụng): Index gốc cột
 * Tên/Hiệu lực (zt toggle)/Thời gian tạo/Thời gian sửa cuối,
 * nút Tạo mới/Sửa/Ủy quyền cơ sở, không cột Host; Form gốc
 * Tên* + Url* (Host, VD http://.../) + checkbox Hiệu lực mặc
 * định tích. Controller gốc ép zt "true"->"1" còn lại "0",
 * không kiểm required. HOSP.API Application_SubmitForm
 * Key(keyValue/id) + Ent overlay entity cũ khi sửa + ApplyFlag
 * zt + ForceIdentity, KHÔNG Require Name/Host; repo SubmitForm
 * insert/update thẳng Sys_Application — gọi thẳng /api/base tạo
 * ứng dụng Tên/Url null, sửa explicit rỗng xóa Tên/Url cũ, zt
 * lạ thành "0" lặng lẽ, keyValue lệch entity.Id ghi đè bản ghi
 * khác. Lưới Application_GetGridJson trả IList<SysApplication
 * Entity> mảng trần (repo GetList IQueryable().ToList(), gồm cả
 * vô hiệu) còn record lỏng dù form 'row' đã typed: [{}]/{Id:5}/
 * {zt:1} qua như dòng thật. Nhãn Next Tên ứng dụng/Địa chỉ máy
 * chủ/Trạng thái lệch gốc Tên/Url/Hiệu lực + cột Host thừa trên
 * lưới (residual review26). callBase mock: không upstream/DB/
 * login thật.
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
  callBaseMock.mockResolvedValue({ ok: true });
});

const ACTION = 'Application_SubmitForm';
const valid = { Name: ' HIS ', Host: ' http://127.0.0.1:3533/ ', zt: '1' };

describe('dot-2494 Application_SubmitForm validator BFF', () => {
  it('tạo mới hợp lệ: trim Tên/Url, qua upstream', async () => {
    const res = await post(ACTION, { entity: { ...valid } });
    expect(res.status).toBe(200);
    expect(upstream(ACTION).entity).toMatchObject({
      Name: 'HIS',
      Host: 'http://127.0.0.1:3533/',
      zt: '1',
    });
  });

  it('tạo mới thiếu/rỗng/lệch dạng Tên/Url hoặc entity lệch -> 400, không upstream', async () => {
    for (const body of [
      { entity: { Host: 'http://x/' } },
      { entity: { Name: 'HIS' } },
      { entity: { ...valid, Name: '   ' } },
      { entity: { ...valid, Host: '' } },
      { entity: { ...valid, Name: null } },
      { entity: { ...valid, Name: 12 } },
      { entity: { ...valid, Host: true } },
      { entity: null },
      {},
    ]) {
      callBaseMock.mockClear();
      const res = await post(ACTION, body);
      expect(res.status).toBe(400);
      expect(callBaseMock).not.toHaveBeenCalled();
    }
  });

  it('sửa vắng mặt (kể cả null bị sanitize bỏ) giữ overlay cũ; explicit rỗng -> 400', async () => {
    const ok = await post(ACTION, {
      keyValue: 'app-1',
      entity: { Id: 'app-1', zt: '0' },
    });
    expect(ok.status).toBe(200);
    upstream(ACTION);
    callBaseMock.mockClear();
    const nullName = await post(ACTION, {
      keyValue: 'app-1',
      entity: { Id: 'app-1', Name: null },
    });
    expect(nullName.status).toBe(200);
    expect(upstream(ACTION).entity).not.toHaveProperty('Name');
    for (const body of [
      { keyValue: 'app-1', entity: { Id: 'app-1', Name: '' } },
      { keyValue: 'app-1', entity: { Id: 'app-1', Host: '  ' } },
    ]) {
      callBaseMock.mockClear();
      const res = await post(ACTION, body);
      expect(res.status).toBe(400);
      expect(callBaseMock).not.toHaveBeenCalled();
    }
  });

  it('zt lạ -> 400; zt rỗng = vắng mặt; bool/1/0/on/off qua', async () => {
    for (const zt of ['2', 'yes', [], {}]) {
      callBaseMock.mockClear();
      const res = await post(ACTION, { entity: { ...valid, zt } });
      expect(res.status).toBe(400);
      expect(callBaseMock).not.toHaveBeenCalled();
    }
    for (const zt of ['0', 'true', 'off', true, 1, 0]) {
      callBaseMock.mockClear();
      const res = await post(ACTION, { entity: { ...valid, zt } });
      expect(res.status).toBe(200);
      upstream(ACTION);
    }
    callBaseMock.mockClear();
    const empty = await post(ACTION, { entity: { ...valid, zt: ' ' } });
    expect(empty.status).toBe(200);
    expect(upstream(ACTION).entity).not.toHaveProperty('zt');
  });

  it('khóa sửa lệch entity.Id / entity.Id khi tạo mới / khóa lệch dạng -> 400', async () => {
    for (const body of [
      { keyValue: 'app-1', entity: { Id: 'app-2', ...valid } },
      { entity: { Id: 'app-1', ...valid } },
      { keyValue: 5, entity: { ...valid } },
      { keyValue: 'app-1', id: 'app-2', entity: { ...valid } },
      { keyValue: 'app-1', entity: { Id: '', ...valid } },
    ]) {
      callBaseMock.mockClear();
      const res = await post(ACTION, body);
      expect(res.status).toBe(400);
      expect(callBaseMock).not.toHaveBeenCalled();
    }
  });

  it('khóa field khác hoa/thường vẫn nhận + trim như Ent/Newtonsoft', async () => {
    const res = await post(ACTION, {
      KEYVALUE: ' app-1 ',
      entity: { id: ' app-1 ', name: ' HIS ', host: ' http://x/ ', ZT: ' TRUE ' },
    });
    expect(res.status).toBe(200);
    expect(upstream(ACTION).entity).toMatchObject({
      id: 'app-1',
      name: 'HIS',
      host: 'http://x/',
      ZT: 'TRUE',
    });
  });
});

describe('dot-2494 Application_GetGridJson typed grid', () => {
  const schema = basePagedSchemaForAction('Application_GetGridJson');
  const row = {
    Id: 'app-1',
    Name: 'HIS',
    Host: 'http://127.0.0.1:3533/',
    CreateTime: '2026-01-01T00:00:00',
    CreatorCode: '000000',
    LastModifyTime: null,
    LastModifierCode: null,
    zt: '1',
  };

  it('dòng entity thật (mảng trần + envelope paged) qua', () => {
    expect(schema.safeParse([row]).success).toBe(true);
    expect(schema.safeParse({ rows: [row], total: 1, page: 1, records: 1 }).success).toBe(true);
    expect(
      schema.safeParse([{ ...row, Name: null, Host: null, zt: '0' }]).success,
    ).toBe(true);
  });

  it('record lỏng [{}]/{Id:5}/{zt:1}/thiếu audit -> fail-closed', () => {
    for (const bad of [
      [{}],
      [{ ...row, Id: 5 }],
      [{ ...row, Id: ' ' }],
      [{ ...row, zt: 1 }],
      [{ ...row, Name: 12 }],
      [{ Id: 'app-1', Name: 'HIS' }],
    ]) {
      expect(schema.safeParse(bad).success).toBe(false);
    }
  });
});

describe('dot-2494 nhãn gốc Application Index/Form', () => {
  it('Tên/Url (ẩn cột)/Hiệu lực, không nhãn lệch cũ', () => {
    const page = readFileSync(
      join(process.cwd(), 'src/app/to-chuc/ung-dung/page.tsx'),
      'utf8',
    );
    expect(page).toContain("{ name: 'Name', label: 'Tên'");
    expect(page).toContain(
      "{ name: 'Host', label: 'Url', required: true, hideInTable: true, placeholder: '' }",
    );
    expect(page).toContain("{ name: 'zt', label: 'Hiệu lực' }");
    expect(page).not.toContain("label: 'Tên ứng dụng'");
    expect(page).not.toContain("label: 'Địa chỉ máy chủ'");
    expect(page).not.toContain("label: 'Trạng thái'");
  });
});
