import { readFileSync } from 'node:fs';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { STAFF_EXPORT_COLS } from '@/components/BaseDot160Tools';

/**
 * dot-2482 review vòng 61 slice 3 (A207 Staff/ExcelExportChooseColumns
 * + X-13): Views/Staff/Index.cshtml gridDrugsInfoData colModel xuất
 * 16 cột (gh/Name/Gender/zc/kflb/MobilePhone/gjybdm/staffNames/
 * OrganizeName/DepartmentName/Description/zt/CreatorCode/sj1/
 * LastModifierCode/sj2, nhãn + width gốc), ExcelExportChooseColumns
 * checkbox CHƯA tích + Chọn tất cả + Bao gồm điều kiện lọc, chưa chọn
 * cột -> "Vui lòng chọn cột xuất", Export() gửi keyword txt_keyword
 * (placeholder Họ tên/Mã nhân viên/Điện thoại), isContainFilter,
 * colStanWidth=70, cols cookie JSON. Next cũ chỉ 9 cột sai nhãn/width/
 * thứ tự, thiếu 7 cột, tích sẵn hết, không Chọn tất cả; BFF không
 * validator nên gọi thẳng cols lạ/trùng/sai Heading-Width, colStanWidth
 * lạ, isContainFilter/keyword lệch dạng lọt HOSP.API (cột lạ thành cột
 * trống trong .xls lặng lẽ). Ép đúng 16 cột gốc phía server + typed
 * file trả về. callBase mock: 0 upstream/DB thật, không login thật.
 */
const callBaseMock = vi.hoisted(() => vi.fn());
vi.mock('@/lib/base-api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/base-api')>();
  return { ...actual, callBase: callBaseMock };
});

import { baseBffPost } from '@/lib/base-bff';
import { SESSION_COOKIE } from '@/lib/cookies';
import { createSession } from '@/lib/session';

const EXPECTED_COLS = [
  { Heading: 'Mã nhân viên', Name: 'gh', Width: 80 },
  { Heading: 'Họ tên', Name: 'Name', Width: 60 },
  { Heading: 'Giới tính', Name: 'Gender', Width: 60 },
  { Heading: 'Chức danh', Name: 'zc', Width: 75 },
  { Heading: 'Loại phục hồi chức năng', Name: 'kflb', Width: 155 },
  { Heading: 'Điện thoại', Name: 'MobilePhone', Width: 80 },
  { Heading: 'Mã bác sĩ quốc gia', Name: 'gjybdm', Width: 150 },
  { Heading: 'Vị trí nhân viên', Name: 'staffNames', Width: 100 },
  { Heading: 'Tên cơ sở', Name: 'OrganizeName', Width: 150 },
  { Heading: 'Tên khoa', Name: 'DepartmentName', Width: 150 },
  { Heading: 'Ghi chú', Name: 'Description', Width: 200 },
  { Heading: 'Hiệu lực', Name: 'zt', Width: 60 },
  { Heading: 'Người tạo', Name: 'CreatorCode', Width: 60 },
  { Heading: 'Thời gian tạo', Name: 'sj1', Width: 80 },
  { Heading: 'Sửa cuối', Name: 'LastModifierCode', Width: 60 },
  { Heading: 'Thời gian sửa cuối', Name: 'sj2', Width: 120 },
];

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
      body: JSON.stringify({ action: 'Staff_OutpatientExport', ...body }),
      headers: { cookie: `${SESSION_COOKIE}=${id}` },
    }),
  );
}

beforeEach(() => {
  callBaseMock.mockReset();
  callBaseMock.mockResolvedValue({
    fileName: '20261224203800Nhân viên.xls',
    contentType: 'application/x-xls',
    contentBase64: 'UEsDBA==',
  });
});

describe('dot2482 A207 cột xuất nhân viên đúng colModel gốc', () => {
  it('STAFF_EXPORT_COLS = 16 cột nhãn/Name/Width/thứ tự gốc', () => {
    expect(STAFF_EXPORT_COLS.map((c) => ({ ...c }))).toEqual(EXPECTED_COLS);
  });

  it('UI: chưa tích sẵn, Chọn tất cả, nhãn lọc + placeholder gốc', () => {
    const src = readFileSync(
      new URL('../../src/components/BaseDot160Tools.tsx', import.meta.url),
      'utf8',
    );
    expect(src).toContain('Chọn xuất Excel các cột');
    expect(src).toContain('Chọn tất cả');
    expect(src).toContain('Bao gồm điều kiện lọc');
    expect(src).toContain('Họ tên/Mã nhân viên/Điện thoại');
    expect(src).not.toContain(
      'useState<string[]>(STAFF_EXPORT_COLS.map((c) => c.Name))',
    );
  });
});

describe('dot2482 A207 Staff_OutpatientExport BFF fail-closed', () => {
  it('cols thiếu/rỗng/lạ/trùng/sai Heading-Width, cờ lệch dạng -> 400, không upstream', async () => {
    const one = EXPECTED_COLS[0];
    for (const body of [
      {},
      { cols: [] },
      { cols: 'gh' },
      { cols: [null] },
      { cols: [{ Heading: 'X', Name: 'khongCo', Width: 80 }] },
      { cols: [one, one] },
      { cols: [{ ...one, Heading: 'Sai nhãn' }] },
      { cols: [{ ...one, Width: 999 }] },
      { cols: [{ Name: 'gh' }] },
      { cols: [{ ...one, Name: 'GH' }] },
      { cols: [one], colStanWidth: 0 },
      { cols: [one], colStanWidth: -70 },
      { cols: [one], colStanWidth: '70' },
      { cols: [one], colStanWidth: 71 },
      { cols: [one], isContainFilter: 'true' },
      { cols: [one], isContainFilter: 1 },
      { cols: [one], keyword: { x: 1 } },
      { cols: [one], keyword: ['a'] },
    ]) {
      const res = await post(body);
      expect(res.status, JSON.stringify(body)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('hợp lệ đủ 16 cột + keyword + lọc -> upstream đúng payload, kind row typed', async () => {
    const res = await post({
      keyword: '  000000  ',
      cols: EXPECTED_COLS,
      colStanWidth: 70,
      isContainFilter: true,
    });
    expect(res.status).toBe(200);
    expect(callBaseMock).toHaveBeenCalledTimes(1);
    const [action, payload, ctx, kind] = callBaseMock.mock.calls[0] as [
      string,
      Record<string, unknown>,
      { organizeId: string },
      string,
    ];
    expect(action).toBe('Staff_OutpatientExport');
    expect(ctx.organizeId).toBe('org-top');
    expect(kind).toBe('row');
    expect(payload.keyword).toBe('000000');
    expect(payload.cols).toEqual(EXPECTED_COLS);
    expect(payload.colStanWidth).toBe(70);
    expect(payload.isContainFilter).toBe(true);
  });

  it('hợp lệ tối thiểu 1 cột, vắng keyword/cờ -> upstream (API mặc định gốc)', async () => {
    const res = await post({ cols: [EXPECTED_COLS[4]] });
    expect(res.status).toBe(200);
    expect(callBaseMock).toHaveBeenCalledTimes(1);
  });
});
