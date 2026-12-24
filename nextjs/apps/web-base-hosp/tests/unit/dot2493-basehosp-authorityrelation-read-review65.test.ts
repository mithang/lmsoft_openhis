import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2493 review vòng 65 slice 2 (SysMedicineAuthorityRelation
 * A283 Form/A285 GetFormJson/A288 Index, A289 SubmitForm giữ chặn):
 * Index gốc lưới trái GetGridJson {keyword txt_keyword_User
 * placeholder "Mã nhân viên/Họ tên/Khoa phòng", organizeId} cột
 * gh Mã nhân viên/Name Họ tên/DepartmentName Khoa; chọn dòng mới
 * tải lưới phải GetGridQx {gh, keyword "Mã quyền/Tên quyền"} và
 * nút Gán quyền chặn khi chưa chọn dòng ("Vui lòng chọn một bản
 * ghi") rồi mở Form GetAuthorityList {gh, keyword "Tên quyền"}
 * cây checkstate = đang gán. HOSP.API tương ứng: GetGridJson
 * Paged(Keyword(r)/Page(r)), GetGridQx P(r,"gh") không Require
 * (gh vắng -> SQL b.gh=@gh null -> [] giả "chưa gán quyền"),
 * GetAuthorityList gh trắng -> current rỗng, cây checkstate 0
 * hết (lưu tiếp là xóa hết ủy quyền thật), GetFormJson
 * Key(r)=keyValue|id không Require (thiếu khóa -> FindEntity
 * null -> row null giả); P/Keyword biến mảng/bool/số thành chuỗi,
 * khóa trùng khác hoa/thường/alias lệch nhau API ưu tiên lặng lẽ,
 * page/rows rác dispatch ép thầm 1/20, field lạ (sidx client
 * khai) lên upstream. Validator BFF đọc fail-closed (tiền lệ
 * dot-2486/2488): gh bắt buộc cho GetGridQx/GetAuthorityList,
 * khóa bắt buộc cho GetFormJson, keyword/gh/khóa chuỗi <=200
 * trim, alias lệch nhau chặn, page nguyên >=1 rows 1..500,
 * chỉ giữ tham số gốc. Trang Next placeholder tìm kiếm còn mặc
 * định "Tìm theo mã / tên" và thứ tự cột Name trước gh lệch
 * lưới gốc. SubmitForm quan hệ vẫn ngoài allowlist ghi (403,
 * dot-2411). callBase mock: không upstream/DB/login thật.
 */
const callBaseMock = vi.hoisted(() => vi.fn());
vi.mock('@/lib/base-api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/base-api')>();
  return { ...actual, callBase: callBaseMock };
});

import { BASE_WRITE_ACTIONS } from '@/lib/base-actions';
import { baseBffGet } from '@/lib/base-bff';
import { SESSION_COOKIE } from '@/lib/cookies';
import { createSession } from '@/lib/session';

const operator = {
  userId: 'user-1',
  userCode: '000000',
  userName: 'Quan tri vien',
  topOrganizeId: 'org-top',
  isRoot: true,
};

function get(
  action: string,
  params: Record<string, string>,
): Promise<Response> {
  const { id } = createSession(operator);
  const qs = new URLSearchParams({ action, ...params });
  return baseBffGet(
    new NextRequest(`http://127.0.0.1:3533/api/base?${qs}`, {
      headers: { cookie: `${SESSION_COOKIE}=${id}` },
    }),
  );
}

function upstream(action: string, kind: string): Record<string, unknown> {
  expect(callBaseMock).toHaveBeenCalledTimes(1);
  const [called, payload, ctx, calledKind] = callBaseMock.mock.calls[0] as [
    string,
    Record<string, unknown>,
    { organizeId: string },
    string,
  ];
  expect(called).toBe(action);
  expect(ctx.organizeId).toBe('org-top');
  expect(calledKind).toBe(kind);
  return payload;
}

beforeEach(() => {
  callBaseMock.mockReset();
  callBaseMock.mockResolvedValue([]);
});

describe('dot-2493 SysMedicineAuthorityRelation validator BFF đọc', () => {
  it('A288 GetGridJson hợp lệ: trim keyword, page/rows số, bỏ field lạ', async () => {
    callBaseMock.mockResolvedValue({ rows: [], total: 0, page: 2, records: 0 });
    const res = await get('SysMedicineAuthorityRelation_GetGridJson', {
      keyword: '  Nguyen Van A ',
      page: '2',
      rows: '20',
      sidx: 'gh; DROP',
      foo: 'bar',
    });
    expect(res.status).toBe(200);
    expect(
      upstream('SysMedicineAuthorityRelation_GetGridJson', 'paged'),
    ).toEqual({ keyword: 'Nguyen Van A', page: 2, rows: 20 });
  });

  it('A288 GetGridJson keyword rỗng bỏ param, alias keyWord/key chuẩn hoá', async () => {
    callBaseMock.mockResolvedValue({ rows: [], total: 0, page: 1, records: 0 });
    let res = await get('SysMedicineAuthorityRelation_GetGridJson', {
      keyword: '  ',
      page: '1',
      rows: '20',
    });
    expect(res.status).toBe(200);
    expect(
      upstream('SysMedicineAuthorityRelation_GetGridJson', 'paged'),
    ).toEqual({ page: 1, rows: 20 });

    callBaseMock.mockClear();
    res = await get('SysMedicineAuthorityRelation_GetGridJson', {
      key: ' BS01 ',
      page: '1',
      rows: '20',
    });
    expect(res.status).toBe(200);
    expect(
      upstream('SysMedicineAuthorityRelation_GetGridJson', 'paged'),
    ).toEqual({ keyword: 'BS01', page: 1, rows: 20 });
  });

  it('A288/A283 page/rows rác hoặc alias keyword lệch nhau -> 400, không upstream', async () => {
    for (const [action, params] of [
      ['SysMedicineAuthorityRelation_GetGridJson', { page: '0' }],
      ['SysMedicineAuthorityRelation_GetGridJson', { page: 'abc' }],
      ['SysMedicineAuthorityRelation_GetGridJson', { rows: '501' }],
      ['SysMedicineAuthorityRelation_GetGridJson', { rows: '1.5' }],
      [
        'SysMedicineAuthorityRelation_GetGridJson',
        { keyword: 'BS01', key: 'BS02' },
      ],
      [
        'SysMedicineAuthorityRelation_GetGridJson',
        { keyword: 'x'.repeat(201) },
      ],
      ['SysMedicineAuthorityRelation_GetGridQx', { gh: 'BS01', page: '-1' }],
    ] as const) {
      callBaseMock.mockClear();
      const res = await get(action, { ...params });
      expect(res.status).toBe(400);
      expect(callBaseMock).not.toHaveBeenCalled();
    }
  });

  it('A288 GetGridQx gh bắt buộc: vắng/trắng -> 400 thay vì [] giả chưa gán', async () => {
    for (const params of [{}, { gh: '  ' }, { keyword: 'QX01' }] as Record<string, string>[]) {
      callBaseMock.mockClear();
      const res = await get('SysMedicineAuthorityRelation_GetGridQx', params);
      expect(res.status).toBe(400);
      expect(callBaseMock).not.toHaveBeenCalled();
    }
    const res = await get('SysMedicineAuthorityRelation_GetGridQx', {
      gh: ' BS01 ',
      keyword: ' QX01 ',
      page: '1',
      rows: '20',
      foo: 'bar',
    });
    expect(res.status).toBe(200);
    expect(upstream('SysMedicineAuthorityRelation_GetGridQx', 'rows')).toEqual(
      { gh: 'BS01', keyword: 'QX01', page: 1, rows: 20 },
    );
  });

  it('A283 GetAuthorityList gh bắt buộc: vắng/trắng/lệch alias -> 400 thay vì cây checkstate 0 giả', async () => {
    for (const params of [
      {},
      { gh: '' },
      { gh: 'BS01', GH: 'BS02' },
      { gh: 'x'.repeat(201) },
    ] as Record<string, string>[]) {
      callBaseMock.mockClear();
      const res = await get(
        'SysMedicineAuthorityRelation_GetAuthorityList',
        params,
      );
      expect(res.status).toBe(400);
      expect(callBaseMock).not.toHaveBeenCalled();
    }
    const res = await get('SysMedicineAuthorityRelation_GetAuthorityList', {
      gh: ' BS01 ',
      keyword: ' Thuoc dac biet ',
      page: '9',
      foo: 'bar',
    });
    expect(res.status).toBe(200);
    expect(
      upstream('SysMedicineAuthorityRelation_GetAuthorityList', 'rows'),
    ).toEqual({ gh: 'BS01', keyword: 'Thuoc dac biet' });
  });

  it('A285 GetFormJson khóa bắt buộc: thiếu/trắng/lệch keyValue-id -> 400 thay vì row null giả', async () => {
    callBaseMock.mockResolvedValue(null);
    for (const params of [
      {},
      { keyValue: '  ' },
      { keyValue: 'rel-1', id: 'rel-2' },
    ] as Record<string, string>[]) {
      callBaseMock.mockClear();
      const res = await get('SysMedicineAuthorityRelation_GetFormJson', params);
      expect(res.status).toBe(400);
      expect(callBaseMock).not.toHaveBeenCalled();
    }
    let res = await get('SysMedicineAuthorityRelation_GetFormJson', {
      keyValue: ' rel-1 ',
      foo: 'bar',
    });
    expect(res.status).toBe(200);
    expect(upstream('SysMedicineAuthorityRelation_GetFormJson', 'row')).toEqual(
      { keyValue: 'rel-1' },
    );

    callBaseMock.mockClear();
    res = await get('SysMedicineAuthorityRelation_GetFormJson', {
      id: 'rel-1',
    });
    expect(res.status).toBe(200);
    expect(upstream('SysMedicineAuthorityRelation_GetFormJson', 'row')).toEqual(
      { keyValue: 'rel-1' },
    );
  });

  it('A289 SubmitForm quan hệ vẫn ngoài allowlist ghi (giữ chặn dot-2411)', () => {
    expect(
      Object.hasOwn(
        BASE_WRITE_ACTIONS,
        'SysMedicineAuthorityRelation_SubmitForm',
      ),
    ).toBe(false);
  });

  it('A288 trang placeholder + thứ tự cột đầu đúng lưới gốc Index', () => {
    const src = readFileSync(
      join(
        process.cwd(),
        'src/app/thanh-toan/quan-he-uy-quyen-thuoc/page.tsx',
      ),
      'utf8',
    );
    expect(src).toContain(
      "keywordPlaceholder: 'Mã nhân viên/Họ tên/Khoa phòng'",
    );
    const fields = [...src.matchAll(/\{ name: '([^']+)'/g)].map((m) => m[1]);
    expect(fields.slice(0, 3)).toEqual(['gh', 'Name', 'DepartmentName']);
  });
});
