import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2550 review vòng 84 slice 2 (RehabChargeItemComparison
 * A180 Form/A183 GetRehabBindSelect/A185 Index PARTIAL):
 * Index.cshtml gốc chỉ có Tạo mới + Sửa, không nút Xóa, nhưng
 * Next khai deleteAction nên BaseCrudClient hiện nút Xóa phá hủy
 * không có ở gốc. DeleteForm vẫn là action controller/API gốc
 * nên giữ allowlist, nhưng BFF chưa validate: khóa thiếu/lệch
 * dạng/alias sfxmdzId-keyValue lệch nhau lọt upstream (Key/P
 * ép number thành chuỗi, alias đầu thắng lặng lẽ), entity PK
 * lệch khóa cũng lọt. Form.cshtml gốc cả hai floating selector
 * GetRehabBindSelect/GetHisBindSelect minlength 2, UI Next đã
 * chặn <2 ký tự nhưng gọi thẳng /api/base keyword rỗng/1 ký tự
 * vẫn liệt kê danh mục. Fix: bỏ deleteAction khỏi trang, BFF
 * validate DeleteForm khóa fail-closed + lookup keyword trim
 * >=2 ký tự; lưới Index keyword rỗng/1 ký tự giữ nguyên như
 * gốc (tìm kiếm tự do). callBase mock: không upstream thật,
 * không DB/login/ghi.
 */
const callBaseMock = vi.hoisted(() => vi.fn());
vi.mock('@/lib/base-api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/base-api')>();
  return { ...actual, callBase: callBaseMock };
});

import { baseBffGet, baseBffPost } from '@/lib/base-bff';
import { SESSION_COOKIE } from '@/lib/cookies';
import { createSession } from '@/lib/session';

const operator = {
  userId: 'user-1',
  userCode: '000000',
  userName: 'Quan tri vien',
  topOrganizeId: 'org-top',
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

function get(action: string, params: Record<string, string>): Promise<Response> {
  const { id } = createSession(operator);
  const qs = new URLSearchParams({ action, ...params });
  return baseBffGet(
    new NextRequest(`http://127.0.0.1:3533/api/base?${qs}`, {
      headers: { cookie: `${SESSION_COOKIE}=${id}` },
    }),
  );
}

beforeEach(() => {
  callBaseMock.mockReset();
  callBaseMock.mockResolvedValue([]);
});

describe('dot2550 A185 Index gốc không nút Xóa', () => {
  it('trang không khai deleteAction, giữ list/form/submit gốc', () => {
    const src = readFileSync(
      join(process.cwd(), 'src/app/phuc-hoi/doi-chieu-hang-muc/page.tsx'),
      'utf8',
    );
    expect(src).not.toContain('deleteAction:');
    expect(src).toContain(
      "listAction: 'RehabChargeItemComparison_GetRehabChargeItemComparisonList'",
    );
    expect(src).toContain(
      "formAction: 'RehabChargeItemComparison_GetFormJson'",
    );
    expect(src).toContain(
      "submitAction: 'RehabChargeItemComparison_SubmitForm'",
    );
  });
});

describe('dot2550 DeleteForm khóa fail-closed', () => {
  it('thiếu/rỗng/lệch dạng/alias lệch/entity PK lệch -> 400, không upstream', async () => {
    callBaseMock.mockResolvedValue('Thao tác thành công');
    for (const body of [
      {},
      { keyValue: '   ' },
      { keyValue: 123 },
      { sfxmdzId: 'id-a', keyValue: 'id-b' },
      { SFXMDZID: 'id-a', sfxmdzId: 'id-b' },
      { keyValue: 'id-a', entity: { sfxmdzId: 'id-b' } },
      { keyValue: 'id-a', entity: { SFXMDZID: 123 } },
      { keyValue: 'id-a', entity: 'id-a' },
    ]) {
      const res = await post('RehabChargeItemComparison_DeleteForm', body);
      expect(res.status, JSON.stringify(body)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('khóa hợp lệ (kể cả alias nhất quán/entity khớp) -> upstream', async () => {
    callBaseMock.mockResolvedValue('Thao tác thành công');
    const res = await post('RehabChargeItemComparison_DeleteForm', {
      sfxmdzId: ' id-a ',
      keyValue: 'id-a',
      entity: { sfxmdzId: 'id-a' },
    });
    expect(res.status).toBe(200);
    expect(callBaseMock).toHaveBeenCalledTimes(1);
    expect(callBaseMock.mock.calls[0][0]).toBe(
      'RehabChargeItemComparison_DeleteForm',
    );
  });
});

describe('dot2550 A183/A182 lookup minlength 2 như Form gốc', () => {
  it('keyword thiếu/rỗng/1 ký tự/lệch dạng/alias lệch -> 400 cả 2 lookup', async () => {
    for (const action of [
      'RehabChargeItemComparison_GetRehabBindSelect',
      'RehabChargeItemComparison_GetHisBindSelect',
    ]) {
      const cases: Record<string, string>[] = [
        {},
        { keyword: '' },
        { keyword: 'a' },
        { keyword: ' a ' },
        { keyword: 'ab', keyWord: 'cd' },
      ];
      for (const params of cases) {
        const res = await get(action, params);
        expect(res.status, `${action} ${JSON.stringify(params)}`).toBe(400);
      }
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('keyword >=2 ký tự -> upstream; lưới Index keyword rỗng/1 ký tự vẫn qua', async () => {
    for (const action of [
      'RehabChargeItemComparison_GetRehabBindSelect',
      'RehabChargeItemComparison_GetHisBindSelect',
    ]) {
      const res = await get(action, { keyword: 'ab' });
      expect(res.status, action).toBe(200);
    }
    const listEmpty = await get(
      'RehabChargeItemComparison_GetRehabChargeItemComparisonList',
      { keyword: '' },
    );
    expect(listEmpty.status).toBe(200);
    const listOne = await get(
      'RehabChargeItemComparison_GetRehabChargeItemComparisonList',
      { keyword: 'a' },
    );
    expect(listOne.status).toBe(200);
    expect(callBaseMock).toHaveBeenCalledTimes(4);
  });
});
