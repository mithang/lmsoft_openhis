import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2481 review vòng 61 slice 2 (SysMedicineUnit A480 Index/
 * A481 Form view thật Areas/PharmacyDrugStorage/Views/
 * SysMedicineUnit + A308 GetFormJson/A310 GetListSelectJson/
 * A311 SubmitForm): Index gốc cột Tên/Mã/Thứ tự/Hiệu lực/Thời
 * gian tạo/Thời gian sửa cuối, tìm "Tên/Mã", Tạo mới/Sửa (không
 * Xóa); Form Tên* (ypdwmc)/Mã* (ypdwCode, tạo mới tự sinh
 * HOME/GetNewFieldUniqueValue — nhóm blocked, nhập tay), Thứ tự
 * (px), Trạng thái: zt checkbox Hiệu lực mặc định tích.
 * Validator dot-2436 đã ép required/px/zt nhưng còn hở so với
 * tiền lệ dot-2470/2471: khóa sửa chỉ đọc đúng case
 * keyValue/id trong khi HOSP.API KeyInt qua ExtraToken không
 * phân biệt hoa/thường (KeyValue=5 bị BFF coi tạo mới nên sửa
 * vắng trường bị chặn oan, KeyValue="abc" lọt tới PInt), hai
 * khóa keyValue≠id mơ hồ không chặn, entity.ypdwId khai lệch/
 * khi tạo mới không chặn; GetFormJson thiếu/lệch khóa trả null
 * giả thay vì 400; select GetListSelectJson (repo GetValidList
 * List<SysMedicineUnitEntity> select * xt_ypdw zt='1') kind
 * 'rows' còn record lỏng; nhãn Next "Tên đơn vị"/"Mã đơn vị"/
 * zt "Trạng thái" lệch Index/Form gốc Tên/Mã/Hiệu lực.
 * callBase mock: không upstream/DB/login thật.
 */
const callBaseMock = vi.hoisted(() => vi.fn());
vi.mock('@/lib/base-api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/base-api')>();
  return { ...actual, callBase: callBaseMock };
});

import {
  BASE_TYPED_ROWS_ACTIONS,
  baseRowsSchemaForAction,
} from '@/lib/base-api';
import { baseBffGet, baseBffPost } from '@/lib/base-bff';
import { SESSION_COOKIE } from '@/lib/cookies';
import { createSession } from '@/lib/session';

const operator = {
  userId: 'user-1',
  userCode: '000000',
  userName: 'Quan tri vien',
  topOrganizeId: 'org-top',
  isRoot: true,
};

function post(
  action: string,
  body: Record<string, unknown>,
): Promise<Response> {
  const { id } = createSession(operator);
  return baseBffPost(
    new NextRequest('http://127.0.0.1:3533/api/base', {
      method: 'POST',
      body: JSON.stringify({ action, ...body }),
      headers: { cookie: `${SESSION_COOKIE}=${id}` },
    }),
  );
}

function get(query: string): Promise<Response> {
  const { id } = createSession(operator);
  return baseBffGet(
    new NextRequest(`http://127.0.0.1:3533/api/base?${query}`, {
      headers: { cookie: `${SESSION_COOKIE}=${id}` },
    }),
  );
}

const VALID_ROW = {
  ypdwId: 3,
  ypdwCode: 'VIEN',
  ypdwmc: 'Viên',
  CreatorCode: '000000',
  CreateTime: '2024-01-01T00:00:00',
  LastModifyTime: null,
  LastModifierCode: null,
  zt: '1',
  px: 1,
};

beforeEach(() => {
  callBaseMock.mockReset();
  callBaseMock.mockResolvedValue({ message: 'Thao tác thành công.' });
});

describe('dot2481 SysMedicineUnit_SubmitForm khóa sửa fail-closed', () => {
  it('keyValue≠id hoặc khóa lệch dạng mọi case -> 400, không upstream', async () => {
    for (const body of [
      { keyValue: 5, id: 7, entity: { ypdwmc: 'Viên', ypdwCode: 'VIEN' } },
      { keyValue: '5', ID: 7, entity: {} },
      { KeyValue: 'abc', entity: { ypdwmc: 'Viên', ypdwCode: 'VIEN' } },
      { KEYVALUE: 0, entity: { ypdwmc: 'Viên', ypdwCode: 'VIEN' } },
      { Id: -2, entity: { ypdwmc: 'Viên', ypdwCode: 'VIEN' } },
    ]) {
      const res = await post('SysMedicineUnit_SubmitForm', body);
      expect(res.status).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('entity.ypdwId lệch khóa sửa hoặc có khi tạo mới -> 400', async () => {
    for (const body of [
      { keyValue: 5, entity: { ypdwId: 7 } },
      { keyValue: 5, entity: { YPDWID: 'x' } },
      { entity: { ypdwId: 5, ypdwmc: 'Viên', ypdwCode: 'VIEN' } },
    ]) {
      const res = await post('SysMedicineUnit_SubmitForm', body);
      expect(res.status).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('sửa khóa khác case vắng trường giữ overlay; ypdwId khớp qua upstream', async () => {
    const res = await post('SysMedicineUnit_SubmitForm', {
      KeyValue: ' 5 ',
      entity: { ypdwId: 5 },
    });
    expect(res.status).toBe(200);
    expect(callBaseMock).toHaveBeenCalledTimes(1);
    const [action, payload, , kind] = callBaseMock.mock.calls[0] as [
      string,
      Record<string, unknown>,
      unknown,
      string,
    ];
    expect(action).toBe('SysMedicineUnit_SubmitForm');
    expect(kind).toBe('ack');
    expect(payload.KeyValue).toBe('5');
  });

  it('guard cũ: tạo mới đủ Tên/Mã qua, explicit rỗng khi sửa chặn', async () => {
    const ok = await post('SysMedicineUnit_SubmitForm', {
      entity: { ypdwmc: ' Viên ', ypdwCode: 'VIEN', px: '2', zt: '1' },
    });
    expect(ok.status).toBe(200);
    const bad = await post('SysMedicineUnit_SubmitForm', {
      keyValue: 5,
      entity: { ypdwmc: '   ' },
    });
    expect(bad.status).toBe(400);
    expect(callBaseMock).toHaveBeenCalledTimes(1);
  });
});

describe('dot2481 SysMedicineUnit_GetFormJson khóa đọc fail-closed', () => {
  it('thiếu/lệch dạng/lệch nhau -> 400, không upstream', async () => {
    for (const q of [
      'action=SysMedicineUnit_GetFormJson',
      'action=SysMedicineUnit_GetFormJson&keyValue=',
      'action=SysMedicineUnit_GetFormJson&keyValue=abc',
      'action=SysMedicineUnit_GetFormJson&KeyValue=0',
      'action=SysMedicineUnit_GetFormJson&keyValue=5&id=7',
      'action=SysMedicineUnit_GetFormJson&keyValue=5.5',
    ]) {
      const res = await get(q);
      expect(res.status, q).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('khóa hợp lệ mọi case qua upstream kind row', async () => {
    callBaseMock.mockResolvedValue(VALID_ROW);
    const res = await get(
      'action=SysMedicineUnit_GetFormJson&KeyValue=%203%20',
    );
    expect(res.status).toBe(200);
    expect(callBaseMock).toHaveBeenCalledTimes(1);
    const [, payload, , kind] = callBaseMock.mock.calls[0] as [
      string,
      Record<string, unknown>,
      unknown,
      string,
    ];
    expect(kind).toBe('row');
    expect(payload.KeyValue).toBe('3');
  });
});

describe('dot2481 SysMedicineUnit_GetListSelectJson typed rows', () => {
  it('đã đăng ký typed; dòng lỏng/lệch dạng bị chặn, dòng thật qua', () => {
    expect(BASE_TYPED_ROWS_ACTIONS).toContain(
      'SysMedicineUnit_GetListSelectJson',
    );
    const schema = baseRowsSchemaForAction('SysMedicineUnit_GetListSelectJson');
    expect(schema.safeParse([VALID_ROW]).success).toBe(true);
    expect(schema.safeParse([]).success).toBe(true);
    expect(schema.safeParse([{}]).success).toBe(false);
    expect(schema.safeParse([{ ...VALID_ROW, zt: 1 }]).success).toBe(false);
    expect(schema.safeParse([{ ...VALID_ROW, ypdwId: '3' }]).success).toBe(
      false,
    );
    expect(schema.safeParse([{ ...VALID_ROW, px: 1.5 }]).success).toBe(false);
    expect(schema.safeParse(null).success).toBe(false);
  });
});

describe('dot2481 trang Đơn vị thuốc nhãn/thứ tự cột gốc Areas', () => {
  it('Tên/Mã/Thứ tự/Hiệu lực + audit, không nhãn lệch, không Xóa', () => {
    const page = readFileSync(
      join(
        process.cwd(),
        'src/app/du-lieu-co-ban/don-vi-thuoc/page.tsx',
      ),
      'utf8',
    );
    expect(page).toContain("label: 'Tên'");
    expect(page).toContain("label: 'Mã'");
    expect(page).toContain("{ name: 'zt', label: 'Hiệu lực' }");
    expect(page).not.toContain('Tên đơn vị');
    expect(page).not.toContain('Mã đơn vị');
    expect(page).not.toContain("label: 'Trạng thái'");
    expect(page).not.toContain('deleteAction');
    const order = [
      'ypdwmc',
      'ypdwCode',
      'px',
      'zt',
      'CreatorCode',
      'CreateTime',
      'LastModifierCode',
      'LastModifyTime',
    ].map((name) => page.indexOf(`name: '${name}'`));
    expect(order.every((i) => i >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
  });
});
