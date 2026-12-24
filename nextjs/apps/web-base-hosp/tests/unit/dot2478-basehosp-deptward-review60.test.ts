import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  deptOptionsFromRows,
  needsClearConfirm,
  wardListCsv,
  wardSelectionFromRows,
} from '@/app/to-chuc/khoa-phong/dept-ward';

/**
 * dot-2478 review vòng 60 slice 3 (A060/A062, A058 đọc không regress):
 * Views/Department/WardInfo.cshtml gốc luôn submit
 * UpdateDeptWard?keyValue=Id {wardList: String(getCheckedNodes())}
 * (csv bqCode, '' = xóa hết); DepartmentController.UpdateDeptWard +
 * HOSP.API Department_UpdateDeptWard: wardList vắng mặt -> PList rỗng
 * -> UpdateDepartmentWard xóa TOÀN BỘ liên kết + Success, lệch dạng
 * (object/bool/mảng rác) -> P/PList ToString thành bqCode rác.
 * BFF /api/base chưa có validator cho action này (Staff ward đã có
 * dot-2444) — gọi thẳng bỏ qua UI xóa hết lặng lẽ. Ép keyValue +
 * wardList tường minh phía server, '' vẫn là xóa hết chủ đích.
 * Confirm xóa hết phải theo csv hiệu lực (mã lạ/trắng không tính là
 * còn chọn), nhãn khoa zt vắng mặt không được khẳng định ngừng hiệu
 * lực, mã khu chứa dấu phẩy sẽ vỡ csv thành 2 mã lạ nên fail-closed.
 * callBase mock: không upstream/DB thật, không login thật.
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
      body: JSON.stringify({ action: 'Department_UpdateDeptWard', ...body }),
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
  expect(action).toBe('Department_UpdateDeptWard');
  expect(ctx.organizeId).toBe('org-top');
  expect(kind).toBe('ack');
  return payload;
}

beforeEach(() => {
  callBaseMock.mockReset();
  callBaseMock.mockResolvedValue('Thao tác thành công.');
});

describe('dot2478 A060 Department_UpdateDeptWard BFF ép wardList tường minh', () => {
  it('thiếu keyValue/wardList hoặc lệch dạng -> 400, không upstream (không xóa hết lặng lẽ)', async () => {
    for (const body of [
      {},
      { keyValue: 'dept-1' },
      { wardList: 'BQ01' },
      { keyValue: '  ', wardList: '' },
      { keyValue: 5, wardList: '' },
      { keyValue: ['dept-1'], wardList: '' },
      { keyValue: 'dept-1', id: 'dept-2', wardList: '' },
      { keyValue: 'dept-1', wardList: null },
      { keyValue: 'dept-1', wardList: { code: 'BQ01' } },
      { keyValue: 'dept-1', wardList: ['BQ01', {}] },
      { keyValue: 'dept-1', wardList: ['BQ01,BQ02'] },
      { keyValue: 'dept-1', wardList: true },
      { keyValue: 'dept-1', wardList: 5 },
      { keyValue: 'dept-1', wardList: 'BQ01', WardList: '' },
    ]) {
      const res = await post(body);
      expect(res.status, JSON.stringify(body)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('csv hợp lệ qua + chuẩn hóa trim/trùng; rỗng tường minh = xóa hết chủ đích như gốc', async () => {
    const res = await post({
      keyValue: ' dept-1 ',
      wardList: ' BQ01, BQ02 ,BQ01,, ',
    });
    expect(res.status).toBe(200);
    expect(upstream()).toEqual({ keyValue: 'dept-1', wardList: 'BQ01,BQ02' });

    callBaseMock.mockClear();
    const res2 = await post({ keyValue: 'dept-1', wardList: '' });
    expect(res2.status).toBe(200);
    expect(upstream()).toEqual({ keyValue: 'dept-1', wardList: '' });

    callBaseMock.mockClear();
    const res3 = await post({ keyValue: 'dept-1', wardList: [' BQ02 ', 'BQ01', 'BQ02'] });
    expect(res3.status).toBe(200);
    expect(upstream()).toEqual({ keyValue: 'dept-1', wardList: 'BQ02,BQ01' });
  });
});

describe('dot2478 confirm/nhãn/csv panel khu bệnh (A060/A062)', () => {
  const options = [
    { code: 'BQ01', name: 'Khu A' },
    { code: 'BQ02', name: 'Khu B' },
  ];

  it('confirm xóa hết theo csv hiệu lực: mã lạ/trắng không che được việc xóa toàn bộ', () => {
    expect(needsClearConfirm(['BQ01'], [], options)).toBe(true);
    expect(needsClearConfirm(['BQ01'], ['XX'], options)).toBe(true);
    expect(needsClearConfirm(['BQ01'], ['  '], options)).toBe(true);
    expect(needsClearConfirm(['BQ01'], ['BQ02'], options)).toBe(false);
    expect(needsClearConfirm([], [], options)).toBe(false);
    expect(needsClearConfirm(['  '], [], options)).toBe(false);
  });

  it('wardListCsv không phát mã trùng khi option trùng mã', () => {
    expect(
      wardListCsv([...options, { code: 'BQ01', name: 'Khu A trùng' }], ['BQ01']),
    ).toBe('BQ01');
  });

  it('mã khu chứa dấu phẩy fail-closed (csv gốc sẽ vỡ thành 2 mã lạ)', () => {
    expect(() =>
      wardSelectionFromRows([
        { id: 'BQ,01', text: 'Khu A', value: 'BQ,01', checkstate: 1 },
      ]),
    ).toThrow();
  });

  it('nhãn khoa: zt vắng mặt/rỗng không khẳng định ngừng hiệu lực, zt=0 thì có', () => {
    const out = deptOptionsFromRows({
      rows: [
        { Id: 'dept-1', Name: 'Khoa Nội', Code: 'KN01' },
        { Id: 'dept-2', Name: 'Khoa Ngoại', Code: 'KNG01', zt: '' },
        { Id: 'dept-3', Name: 'Khoa Sản', Code: 'KS01', zt: '0' },
        { Id: 'dept-4', Name: 'Khoa Nhi', Code: 'KNH01', zt: '1' },
      ],
      total: 4,
      page: 1,
      records: 4,
    });
    expect(out).toEqual([
      { id: 'dept-1', name: 'Khoa Nội (KN01)' },
      { id: 'dept-2', name: 'Khoa Ngoại (KNG01)' },
      { id: 'dept-3', name: 'Khoa Sản (KS01) — ngừng hiệu lực' },
      { id: 'dept-4', name: 'Khoa Nhi (KNH01)' },
    ]);
  });
});
