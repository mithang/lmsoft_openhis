import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2487 review vòng 63 slice 2 (SysMedicalOrderFrequency
 * A254 Form/A257 Index + A253 DeleteForm/A255 GetFormJson/
 * A256 GetGridJson/A258 SubmitForm): đối chiếu trực tiếp
 * HOSP.Web Views/SysMedicalOrderFrequency/{Index,Form}.cshtml +
 * Controllers/Settlement/SysMedicalOrderFrequencyController.cs
 * + Views/CommonLibrary/SysMedicalOrderFrequencyForm.cshtml
 * (A044) + HOSP.API BaseController.Settlement.cs + repo
 * SysMedicalOrderFrequencyRepo (xt_yzpc).
 * - Index gốc chỉ Tạo mới/Sửa (NF-delete/btn_delete comment),
 *   lưới Mã/Tên tần suất/Mô tả tên/Số lần/Chu kỳ/Đơn vị thời
 *   gian chu kỳ thực hiện (1 ngày/2 giờ/3 Phút)/Cờ tuần/Thời
 *   gian thực hiện/Hiệu lực/audit, tìm Mã/Tên — dot-2422 đã
 *   khóa, không thêm nút Xóa.
 * - Form gốc (trang thường) zxzqdw select 1/2/3, zbz select
 *   1 Có/0 Không; form thư viện chung A044 hai trường này là
 *   input text required. Validator dot-2457 dùng scalar cho cả
 *   hai nên trang thường gọi thẳng /api/base ghi được
 *   zxzqdw="9"/zbz="2" (lưới formatter không hiện nhãn).
 * - API SubmitForm/GetFormJson/DeleteForm chỉ đọc khóa
 *   KeyInt(r,"yzpcId","keyValue") (ExtraToken không phân biệt
 *   hoa/thường), KHÔNG đọc id/entity.yzpcId làm khóa sửa;
 *   validator cũ coi id/entity.yzpcId là sửa nên
 *   {id:5,entity thiếu required} / {entity:{yzpcId:9,...thiếu}}
 *   lọt BFF rồi API tạo mới bản ghi thiếu required, khóa
 *   keyValue≠yzpcId mơ hồ (API ưu tiên yzpcId), KeyValue case
 *   lệch bị coi tạo mới chặn oan sửa vắng trường.
 * - GetFormJson thiếu/lệch khóa: API KeyInt null -> repo
 *   Where(yzpcId==null) trả null giả như không có bản ghi;
 *   DeleteForm khóa lệch tương tự chỉ Fail ở upstream.
 *   GetGridJson keyword/keyWord/key xung đột API lặng lẽ ưu
 *   tiên keyword.
 * Fix: BFF fail-closed khóa mọi case + xung đột, enum
 * zxzqdw/zbz cho trang thường (marker thư viện chung
 * orgScope="*" giữ scalar như input text A044), đọc/xóa khóa
 * nguyên dương tường minh. Typed grid/form/select đã có
 * dot-2457 — khóa lại bằng schema thật. callBase mock:
 * không upstream/DB/login thật.
 */
const callBaseMock = vi.hoisted(() => vi.fn());
vi.mock('@/lib/base-api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/base-api')>();
  return { ...actual, callBase: callBaseMock };
});

import {
  BASE_TYPED_PAGED_ROW_ACTIONS,
  BASE_TYPED_ROWS_ACTIONS,
  SysMedicalOrderFrequencyFormSchema,
  basePagedSchemaForAction,
  baseRowSchemaForAction,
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

function get(query: string): Promise<Response> {
  const { id } = createSession(operator);
  return baseBffGet(
    new NextRequest(`http://127.0.0.1:3533/api/base?${query}`, {
      headers: { cookie: `${SESSION_COOKIE}=${id}` },
    }),
  );
}

async function expectBlockedPost(
  action: string,
  body: Record<string, unknown>,
) {
  const res = await post(action, body);
  expect(res.status).toBe(400);
  expect(callBaseMock).not.toHaveBeenCalled();
  callBaseMock.mockClear();
}

async function expectPassedPost(action: string, body: Record<string, unknown>) {
  const res = await post(action, body);
  expect(res.status).toBe(200);
  expect(callBaseMock).toHaveBeenCalledTimes(1);
  const payload = callBaseMock.mock.calls[0][1] as Record<string, unknown>;
  callBaseMock.mockClear();
  return payload;
}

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

const VALID_ROW = {
  yzpcId: 5,
  yzpcCode: 'QD3',
  yzpcmc: 'Mỗi ngày 3 lần',
  zxcs: 3,
  zxzq: 1,
  zxzqdw: '1',
  zbz: '1',
  zxsj: '8-12-16',
  OrganizeId: 'org-top',
  CreatorCode: '000000',
  CreateTime: '2024-01-01 00:00:00',
  LastModifyTime: null,
  LastModifierCode: null,
  zt: '1',
  px: null,
  yzpcmcsm: 'mỗi ngày 3 lần',
};

beforeEach(() => {
  callBaseMock.mockReset();
  callBaseMock.mockResolvedValue({ message: 'Thao tác thành công.' });
});

describe('dot2487 SysMedicalOrderFrequency_SubmitForm khóa/enum fail-closed', () => {
  it('tạo mới đủ required + enum gốc qua; sửa keyValue+entity cùng khóa qua', async () => {
    await expectPassedPost('SysMedicalOrderFrequency_SubmitForm', {
      entity: { ...FREQUENCY },
    });
    await expectPassedPost('SysMedicalOrderFrequency_SubmitForm', {
      keyValue: '5',
      entity: { yzpcId: 5, zxsj: '8-16' },
    });
    // Khóa case lệch như ExtraToken gốc: sửa vắng trường qua.
    const payload = await expectPassedPost(
      'SysMedicalOrderFrequency_SubmitForm',
      { KeyValue: ' 5 ', entity: { zxsj: '8-16' } },
    );
    expect(payload.keyValue).toBe(5);
  });

  it('id/entity.yzpcId đơn độc không phải khóa sửa API -> chặn tạo thiếu required', async () => {
    await expectBlockedPost('SysMedicalOrderFrequency_SubmitForm', {
      id: 5,
      entity: { zxsj: '8-16' },
    });
    await expectBlockedPost('SysMedicalOrderFrequency_SubmitForm', {
      entity: { yzpcId: 9, zxsj: '8-16' },
    });
    await expectBlockedPost('SysMedicalOrderFrequency_SubmitForm', {
      keyValue: 5,
      yzpcId: 9,
      entity: { zxsj: '8-16' },
    });
    await expectBlockedPost('SysMedicalOrderFrequency_SubmitForm', {
      keyValue: 5,
      entity: { yzpcId: 9, zxsj: '8-16' },
    });
    await expectBlockedPost('SysMedicalOrderFrequency_SubmitForm', {
      keyValue: 'abc',
      entity: { ...FREQUENCY },
    });
  });

  it('trang thường: zxzqdw ngoài 1/2/3, zbz ngoài 0/1 chặn; thư viện chung giữ text A044', async () => {
    await expectBlockedPost('SysMedicalOrderFrequency_SubmitForm', {
      entity: { ...FREQUENCY, zxzqdw: '9' },
    });
    await expectBlockedPost('SysMedicalOrderFrequency_SubmitForm', {
      entity: { ...FREQUENCY, zbz: '2' },
    });
    await expectBlockedPost('SysMedicalOrderFrequency_SubmitForm', {
      keyValue: 5,
      entity: { yzpcId: 5, zxzqdw: 'ngày' },
    });
    // Marker thư viện chung -> orgScope="*" như A044 input text.
    const payload = await expectPassedPost(
      'SysMedicalOrderFrequency_SubmitForm',
      {
        libraryScope: 'common',
        entity: { ...FREQUENCY, zxzqdw: '9', zbz: '2' },
      },
    );
    expect(payload.orgScope).toBe('*');
  });
});

describe('dot2487 GetFormJson/DeleteForm/GetGridJson fail-closed', () => {
  it('GetFormJson thiếu/lệch/xung đột/id-đơn-độc chặn 400, khóa đúng qua', async () => {
    for (const q of [
      'action=SysMedicalOrderFrequency_GetFormJson',
      'action=SysMedicalOrderFrequency_GetFormJson&keyValue=',
      'action=SysMedicalOrderFrequency_GetFormJson&keyValue=abc',
      'action=SysMedicalOrderFrequency_GetFormJson&KeyValue=0',
      'action=SysMedicalOrderFrequency_GetFormJson&keyValue=5&yzpcId=9',
      'action=SysMedicalOrderFrequency_GetFormJson&id=5',
      'action=SysMedicalOrderFrequency_GetFormJson&keyValue=5.5',
    ]) {
      const res = await get(q);
      expect(res.status).toBe(400);
      expect(callBaseMock).not.toHaveBeenCalled();
      callBaseMock.mockClear();
    }
    callBaseMock.mockResolvedValue(VALID_ROW);
    const ok = await get(
      'action=SysMedicalOrderFrequency_GetFormJson&YzpcId=%205%20',
    );
    expect(ok.status).toBe(200);
    expect(callBaseMock).toHaveBeenCalledTimes(1);
  });

  it('DeleteForm thiếu/lệch/xung đột chặn, khóa đúng qua (không nút UI)', async () => {
    await expectBlockedPost('SysMedicalOrderFrequency_DeleteForm', {});
    await expectBlockedPost('SysMedicalOrderFrequency_DeleteForm', {
      id: 5,
    });
    await expectBlockedPost('SysMedicalOrderFrequency_DeleteForm', {
      keyValue: 5,
      yzpcId: 9,
    });
    await expectPassedPost('SysMedicalOrderFrequency_DeleteForm', {
      yzpcId: '5',
    });
  });

  it('GetGridJson keyword xung đột chặn; keyword thường/rỗng qua', async () => {
    const bad = await get(
      'action=SysMedicalOrderFrequency_GetGridJson&keyword=QD&keyWord=TN',
    );
    expect(bad.status).toBe(400);
    expect(callBaseMock).not.toHaveBeenCalled();
    callBaseMock.mockClear();
    callBaseMock.mockResolvedValue([VALID_ROW]);
    const ok = await get(
      'action=SysMedicalOrderFrequency_GetGridJson&keyword=%20QD%20',
    );
    expect(ok.status).toBe(200);
    expect(callBaseMock).toHaveBeenCalledTimes(1);
    const payload = callBaseMock.mock.calls[0][1] as Record<string, unknown>;
    expect(payload.keyword).toBe('QD');
  });
});

describe('dot2487 typed grid/form/select + nhãn gốc', () => {
  it('grid/form schema entity thật: dòng đúng qua, lệch kiểu/thiếu chặn', () => {
    expect(BASE_TYPED_PAGED_ROW_ACTIONS).toContain(
      'SysMedicalOrderFrequency_GetGridJson',
    );
    const grid = basePagedSchemaForAction(
      'SysMedicalOrderFrequency_GetGridJson',
    );
    expect(grid.safeParse([VALID_ROW]).success).toBe(true);
    expect(grid.safeParse([]).success).toBe(true);
    expect(grid.safeParse([{ ...VALID_ROW, zxcs: '3' }]).success).toBe(false);
    expect(grid.safeParse([{}]).success).toBe(false);
    const form = baseRowSchemaForAction('SysMedicalOrderFrequency_GetFormJson');
    expect(form.safeParse(VALID_ROW).success).toBe(true);
    expect(
      SysMedicalOrderFrequencyFormSchema.safeParse({
        ...VALID_ROW,
        OrganizeId: ' ',
      }).success,
    ).toBe(false);
    // Select tần suất mrpc {id=yzpcCode,text=yzpcmc} typed.
    for (const a of [
      'CommonLibrary_GetPcSelectJson',
      'SysMedicine_GetPcSelectJson',
    ]) {
      expect(BASE_TYPED_ROWS_ACTIONS).toContain(a);
      const schema = baseRowsSchemaForAction(a);
      expect(schema.safeParse([{ id: 'QD3', text: 'Mỗi ngày 3 lần' }]).success).toBe(true);
      expect(schema.safeParse([{ id: 3, text: 'x' }]).success).toBe(false);
    }
  });

  it('trang thường không nút Xóa, nhãn/thứ tự lưới gốc giữ nguyên', () => {
    const unitDir = dirname(fileURLToPath(import.meta.url));
    const appRoot = join(unitDir, '../..');
    const page = readFileSync(
      join(appRoot, 'src/app/thanh-toan/tan-suat-y-lenh/page.tsx'),
      'utf8',
    );
    expect(page).not.toContain('deleteAction:');
    expect(page).toContain("keywordPlaceholder: 'Mã/Tên'");
    const names = [...page.matchAll(/\{ name: '([^']+)'/g)].map((m) => m[1]);
    expect(names).toEqual([
      'yzpcCode',
      'yzpcmc',
      'yzpcmcsm',
      'zxcs',
      'zxzq',
      'zxzqdw',
      'zbz',
      'zxsj',
      'zt',
      'CreatorCode',
      'CreateTime',
      'LastModifierCode',
      'LastModifyTime',
    ]);
  });
});
