import { describe, expect, it, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';
import { GET } from '@/app/api/qc/nhom-drg/route';
import { DrgRecordNotFoundError } from '@/lib/drg-group';

/**
 * Unit dot-86 #90 — BFF GET /api/qc/nhom-drg (mock lib, không gọi mạng).
 * Cover: 401 (chưa login), 400 (zyh sai định dạng/thiếu), 404 (zyh không
 * tồn tại), 502 (upstream lỗi), 200 single + batch.
 */
// Vòng 59 S1: route đi qua requireApiOperator nên mock session
// phải có withSessionRefresh passthrough — thiếu nó fixture đỏ
// sẵn trên nền (31 FAIL/6 file) thay vì kiểm nghiệp vụ. Giữ nguyên
// assertion cũ, khóa thêm số lần bọc gia hạn: 401 không bọc,
// mỗi response sau guard bọc đúng 1 lần.
vi.mock('@/lib/session', () => ({
  SESSION_COOKIE: 'ohis_next_session_mrqc',
  getSession: vi.fn(),
  withSessionRefresh: vi.fn((_req: unknown, res: unknown) => res),
}));
vi.mock('@/lib/manage-api', () => ({
  DEMO_ORGANIZE_ID: '6d5752a7-234a-403e-aa1c-df8b45d3469f',
  groupByMedRecord: vi.fn(),
  groupByMedRecordList: vi.fn(),
}));
vi.mock('@/lib/drg-group', async (importOriginal) => {
  const orig = await importOriginal<typeof import('@/lib/drg-group')>();
  return { ...orig, buildDrgRecord: vi.fn() };
});

import { getSession, withSessionRefresh } from '@/lib/session';
import { groupByMedRecord, groupByMedRecordList } from '@/lib/manage-api';
import { buildDrgRecord } from '@/lib/drg-group';

const mockedGetSession = vi.mocked(getSession);
const mockedGroup = vi.mocked(groupByMedRecord);
const mockedGroupList = vi.mocked(groupByMedRecordList);
const mockedBuild = vi.mocked(buildDrgRecord);

const OPERATOR = { userId: 'x', userCode: '000000', userName: '000000', topOrganizeId: '6d5752a7-234a-403e-aa1c-df8b45d3469f' } as never;

function req(url: string) {
  return new NextRequest(`http://127.0.0.1:3522${url}`);
}

const RESULT_01000 = {
  Index: '01000',
  status: '无法入组',
  messages: ['0.001 未知名称', '不符合所有MDC的入组条件，无法入组'],
  mdc: '0000',
  adrg: '00',
  drg: '0000',
  record: null,
};
const RESULT_VENDOR = {
  Index: '22058878',
  status: '分组成功',
  messages: ['K80.302 胆总管结石伴胆管炎'],
  mdc: 'MDCH',
  adrg: 'HC1',
  drg: 'HC15',
  record: null,
};

beforeEach(() => {
  vi.clearAllMocks();
  mockedGetSession.mockReturnValue(OPERATOR);
  mockedBuild.mockResolvedValue({
    Index: '01000',
    gender: '1',
    age: 25,
    ageDay: 0,
    weight: 0,
    dept: 'KS01',
    inHospitalTime: 788,
    leavingType: '1',
    zdList: ['0.001'],
    ssList: [],
    remark: '',
    version: 'chs_drg_11',
  });
  mockedGroup.mockResolvedValue(RESULT_01000);
  mockedGroupList.mockResolvedValue([RESULT_01000, RESULT_VENDOR]);
});

describe('GET /api/qc/nhom-drg — BFF nhóm DRG', () => {
  it('chưa login → 401', async () => {
    mockedGetSession.mockReturnValue(null);
    const res = await GET(req('/api/qc/nhom-drg?zyh=01000'));
    expect(withSessionRefresh).toHaveBeenCalledTimes(0);
    expect(res.status).toBe(401);
    expect((await res.json()).ok).toBe(false);
  });

  it('thiếu zyh → 400; zyh sai định dạng (ký tự đặc biệt / quá dài) → 400', async () => {
    const r1 = await GET(req('/api/qc/nhom-drg'));
    expect(withSessionRefresh).toHaveBeenCalledTimes(1);
    expect(r1.status).toBe(400);
    const r2 = await GET(req('/api/qc/nhom-drg?zyh=01%2000'));
    expect(withSessionRefresh).toHaveBeenCalledTimes(2);
    expect(r2.status).toBe(400);
    const r3 = await GET(req('/api/qc/nhom-drg?zyh=123456789012345678901'));
    expect(withSessionRefresh).toHaveBeenCalledTimes(3);
    expect(r3.status).toBe(400);
  });

  it('zyh không tồn tại (build record lỗi) → 404 với thông điệp trung thực', async () => {
    mockedBuild.mockRejectedValue(new DrgRecordNotFoundError('Không tìm thấy hồ sơ nội trú có số nhập viện 99999'));
    const res = await GET(req('/api/qc/nhom-drg?zyh=99999'));
    expect(withSessionRefresh).toHaveBeenCalledTimes(1);
    expect(res.status).toBe(404);
    const json = (await res.json()) as { ok: boolean; error: string };
    expect(json.ok).toBe(false);
    expect(json.error).toContain('99999');
  });

  it('upstream lỗi (engine ném lỗi) → 502', async () => {
    mockedGroup.mockRejectedValue(new Error('Upstream 8016 timeout'));
    const res = await GET(req('/api/qc/nhom-drg?zyh=01000'));
    expect(withSessionRefresh).toHaveBeenCalledTimes(1);
    expect(res.status).toBe(502);
    expect(((await res.json()) as { error: string }).error).toContain('Máy chủ phản hồi quá lâu');
  });

  it('zyh=01000 → 200, trả đúng input + result 0000 (không tên DRG)', async () => {
    const res = await GET(req('/api/qc/nhom-drg?zyh=01000'));
    expect(withSessionRefresh).toHaveBeenCalledTimes(1);
    expect(res.status).toBe(200);
    const json = (await res.json()) as {
      ok: boolean;
      zyh: string;
      input: { gender: string; age: number; dept: string; zdList: string[] };
      result: typeof RESULT_01000;
    };
    expect(json.ok).toBe(true);
    expect(json.zyh).toBe('01000');
    expect(json.input).toEqual({ gender: '1', age: 25, dept: 'KS01', inHospitalTime: 788, zdList: ['0.001'] });
    expect(json.result.drg).toBe('0000');
    expect(json.result.mdc).toBe('0000');
    expect(json.result.status).toBe('无法入组');
    expect('drgName' in json.result).toBe(false);
  });

  it('batch=1 → 200, 2 dòng đúng thứ tự + cờ isVendorExample', async () => {
    const res = await GET(req('/api/qc/nhom-drg?batch=1'));
    expect(withSessionRefresh).toHaveBeenCalledTimes(1);
    expect(res.status).toBe(200);
    const json = (await res.json()) as {
      ok: boolean;
      results: (typeof RESULT_01000 & { isVendorExample: boolean })[];
    };
    expect(json.ok).toBe(true);
    expect(json.results).toHaveLength(2);
    expect(json.results[0]?.drg).toBe('0000');
    expect(json.results[0]?.isVendorExample).toBe(false);
    expect(json.results[1]?.drg).toBe('HC15');
    expect(json.results[1]?.isVendorExample).toBe(true);
    expect(mockedGroupList).toHaveBeenCalledOnce();
  });
});
