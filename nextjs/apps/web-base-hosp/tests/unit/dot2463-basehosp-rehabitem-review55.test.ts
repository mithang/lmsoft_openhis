import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2463 review vòng 55 slice 3 (RehabChargeItem A174 Form +
 * A176 list + A178 SubmitForm PARTIAL/PASS tĩnh): Form.cshtml gốc
 * bắt buộc Tổ chức* + Tên* (Name) + Mã* (Code) + Mã đầu chữ* (py)
 * + Phương thức tính phí* (CollectionMethod select enum
 * Service=1/Time=2) + Phân loại* (sfflCode); px Thứ tự text, zt
 * checkbox Hiệu lực mặc định tích. Controller gốc chỉ ép zt
 * "true"->"1" còn lại "0"; HOSP.API RehabChargeItem_SubmitForm
 * Key(r,"sfxmId","keyValue"), Ent overlay cũ, ApplyFlag zt,
 * ForceIdentity Org(r) (OrganizeId envelope ép, client không
 * khai) nhưng KHÔNG Require trường nào; repo chỉ chặn trùng Code
 * (null/rỗng không khớp equality). Gọi thẳng /api/base tạo được
 * kf_sfxm mồ côi, sửa explicit rỗng xóa tên/mã/phân loại cũ,
 * CollectionMethod lạ (0/3) ghi thẳng, zt lạ thành 0 lặng lẽ.
 * Lưới GetRehabChargeItemList kind 'paged' trả
 * List<RehabChargeItemVO> mảng trần (SQL kf_sfxm.* + sfflName)
 * chưa typed — [{}]/{sfxmId:1} qua như lưới thật. Nhãn trang
 * Next lệch gốc (Tên hạng mục/Mã hạng mục/Tên phân loại phí/
 * Trạng thái) + description cũ khẳng định sai "Bảng dữ liệu
 * thiếu". Fix: validator BFF + typed lưới + nhãn/thứ tự form
 * gốc. callBase mock: không upstream, không ghi DB thật.
 */
const callBaseMock = vi.hoisted(() => vi.fn());
vi.mock('@/lib/base-api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/base-api')>();
  return { ...actual, callBase: callBaseMock };
});

import {
  BASE_TYPED_PAGED_ROW_ACTIONS,
  basePagedSchemaForAction,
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
const ACTION = 'RehabChargeItem_SubmitForm';
const VALID = {
  Name: 'Hạng mục 1',
  Code: 'HM01',
  py: 'HM',
  CollectionMethod: '1',
  sfflCode: 'PL01',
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

describe('dot2463 RehabChargeItem_SubmitForm BFF ép required gốc', () => {
  it('tạo mới thiếu/rỗng/lệch dạng trường bắt buộc -> 400, không upstream', async () => {
    const bodies: Record<string, unknown>[] = [
      {},
      { entity: {} },
      { entity: { ...VALID, Name: undefined } },
      { entity: { ...VALID, Code: '  ' } },
      { entity: { ...VALID, py: null } },
      { entity: { ...VALID, sfflCode: '' } },
      { entity: { ...VALID, Name: 123 } },
      { entity: { ...VALID, sfflCode: ['PL01'] } },
      { ...VALID },
      { entity: 'HM01' },
    ];
    for (const body of bodies) {
      const res = await post(body);
      expect(res.status, JSON.stringify(body)).toBe(400);
      expect(((await res.json()) as { ok?: unknown }).ok).toBe(false);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('CollectionMethod chỉ 1 Số lần dịch vụ / 2 Thời lượng (enum gốc)', async () => {
    for (const cm of [undefined, '', '0', 0, '3', 3, 'abc', true, null]) {
      const res = await post({ entity: { ...VALID, CollectionMethod: cm } });
      expect(res.status, String(cm)).toBe(400);
      expect(((await res.json()) as { error?: string }).error).toContain(
        'Phương thức tính phí',
      );
    }
    expect(callBaseMock).not.toHaveBeenCalled();
    const ok = await post({ entity: { ...VALID, CollectionMethod: 2 } });
    expect(ok.status).toBe(200);
    expect(upstreamPayload()).toEqual({
      entity: { ...VALID, CollectionMethod: '2' },
    });
  });

  it('lỗi nêu đúng nhãn form gốc', async () => {
    const cases: [Record<string, unknown>, string][] = [
      [{ ...VALID, Name: '' }, 'Tên'],
      [{ ...VALID, Code: '' }, 'Mã'],
      [{ ...VALID, py: '' }, 'Mã đầu chữ'],
      [{ ...VALID, sfflCode: '' }, 'Phân loại'],
    ];
    for (const [entity, label] of cases) {
      const res = await post({ entity });
      expect(res.status).toBe(400);
      expect(((await res.json()) as { error?: string }).error).toContain(label);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('sửa explicit rỗng/lệch dạng -> 400; khóa lệch dạng -> 400', async () => {
    for (const body of [
      { keyValue: 'id-1', entity: { Code: '' } },
      { sfxmId: 'id-1', entity: { sfflCode: ' ' } },
      { keyValue: 'id-1', entity: { CollectionMethod: '0' } },
      { keyValue: { id: 1 }, entity: { ...VALID } },
      { sfxmId: ['id-1'], entity: { ...VALID } },
    ]) {
      const res = await post(body);
      expect(res.status, JSON.stringify(body)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('sửa vắng mặt trường bắt buộc -> qua (overlay giữ cũ), cả 2 khóa', async () => {
    const res = await post({
      keyValue: 'id-1',
      entity: { sfxmId: 'id-1', zt: '0', px: 2 },
    });
    expect(res.status).toBe(200);
    expect(upstreamPayload()).toEqual({
      keyValue: 'id-1',
      entity: { sfxmId: 'id-1', zt: '0', px: 2 },
    });
    callBaseMock.mockClear();
    const res2 = await post({ sfxmId: 'id-2', entity: { zt: '1' } });
    expect(res2.status).toBe(200);
    expect(upstreamPayload()).toEqual({ sfxmId: 'id-2', entity: { zt: '1' } });
  });

  it('tạo hợp lệ: trim chuỗi, px chuỗi nguyên ép số, khóa entity khác hoa/thường', async () => {
    const res = await post({
      entity: {
        NAME: ' Hạng mục 1 ',
        code: ' HM01 ',
        PY: ' HM ',
        collectionmethod: ' 2 ',
        SFFLCODE: ' PL01 ',
        px: '3',
        zt: '1',
      },
    });
    expect(res.status).toBe(200);
    // dot-2513: alias khác hoa/thường gộp về khóa chuẩn duy nhất.
    expect(upstreamPayload()).toEqual({
      entity: {
        Name: 'Hạng mục 1',
        Code: 'HM01',
        py: 'HM',
        CollectionMethod: '2',
        sfflCode: 'PL01',
        px: 3,
        zt: '1',
      },
    });
  });

  it('px lệch dạng/vượt int32 và zt lạ -> 400; px/zt rỗng = vắng mặt', async () => {
    for (const entity of [
      { ...VALID, px: 1.5 },
      { ...VALID, px: 'abc' },
      { ...VALID, px: 2147483648 },
      { ...VALID, zt: '2' },
      { ...VALID, zt: 2 },
    ]) {
      const res = await post({ entity });
      expect(res.status, JSON.stringify(entity)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
    const blank = await post({ entity: { ...VALID, px: '', zt: '  ' } });
    expect(blank.status).toBe(200);
    expect(upstreamPayload()).toEqual({
      entity: {
        Name: VALID.Name,
        Code: VALID.Code,
        py: VALID.py,
        CollectionMethod: VALID.CollectionMethod,
        sfflCode: VALID.sfflCode,
      },
    });
  });
});

const GRID_ROW = {
  sfxmId: 'id-1',
  OrganizeId: 'org-top',
  dw: null,
  CollectionMethod: 1,
  Code: 'HM01',
  Name: 'Hạng mục 1',
  sfflCode: 'PL01',
  py: 'HM',
  duration: null,
  zt: '1',
  CreatorCode: '000000',
  CreateTime: '2026-12-01 08:00:00',
  LastModifierCode: null,
  LastModifyTime: null,
  px: null,
  sfflName: 'Phân loại 1',
};

describe('dot2463 lưới RehabChargeItem typed + nhãn trang gốc', () => {
  const schema = basePagedSchemaForAction(
    'RehabChargeItem_GetRehabChargeItemList',
  );

  it('registry typed paged chứa action lưới hạng mục phục hồi', () => {
    expect(BASE_TYPED_PAGED_ROW_ACTIONS).toContain(
      'RehabChargeItem_GetRehabChargeItemList',
    );
  });

  it('dòng VO thật + [] qua; dòng lỏng/lệch dạng bị chặn', () => {
    expect(schema.safeParse([GRID_ROW]).success).toBe(true);
    expect(schema.safeParse([]).success).toBe(true);
    for (const bad of [
      [{}],
      [{ ...GRID_ROW, sfxmId: 1 }],
      [{ ...GRID_ROW, CollectionMethod: '1' }],
      [{ ...GRID_ROW, zt: 1 }],
      [{ ...GRID_ROW, sfflName: 5 }],
    ]) {
      expect(schema.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
  });

  it('trang nhãn/thứ tự form gốc, bỏ khẳng định bảng thiếu sai', () => {
    const src = readFileSync(
      join(process.cwd(), 'src/app/phuc-hoi/hang-muc-phi/page.tsx'),
      'utf8',
    );
    expect(src).toContain("{ name: 'Name', label: 'Tên'");
    expect(src).toContain("{ name: 'Code', label: 'Mã'");
    expect(src).toContain("{ name: 'sfflName', label: 'Phân loại'");
    // dot-2583: zt tách cột-only hideInForm + form-only hideInTable.
    expect(src).toContain("{ name: 'zt', label: 'Hiệu lực', hideInTable: true }");
    expect(src).not.toContain('Bảng dữ liệu thiếu');
    expect(src.indexOf("name: 'CollectionMethod'")).toBeLessThan(
      src.indexOf("name: 'sfflCode'"),
    );
    expect(src).toContain("{ value: '2', label: 'Thời lượng' }");
  });
});
