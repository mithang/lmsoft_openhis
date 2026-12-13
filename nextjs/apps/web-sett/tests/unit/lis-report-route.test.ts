import { describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { createSession, SESSION_COOKIE } from '@/lib/session';
import { GET as lisReportGET } from '@/app/api/sett/lis-report/route';
import { GET as lisReportDetailGET } from '@/app/api/sett/lis-report-detail/route';

/**
 * Unit test BFF route LIS — mock fetch Sett.API (không gọi 7002 thật).
 * Session thật từ createSession (in-memory store của lib/session).
 * - 10000 -> {ok:true, data:[...]}
 * - 40004 -> {ok:true, data:[], note} (0 dòng là kết quả đúng, không phải lỗi)
 * - Không cookie -> 401; thiếu khóa tra cứu -> 400.
 */

const ORG = '6d5752a7-234a-403e-aa1c-df8b45d3469f';

function mockSettFetch(envelope: unknown) {
  const spy = vi.spyOn(globalThis, 'fetch').mockImplementation(
    (async () => ({ ok: true, json: async () => envelope })) as unknown as typeof fetch,
  );
  return () => spy.mockRestore();
}

function authedRequest(url: string) {
  const { id } = createSession({ userId: 'b245a633-1976-4dae-9153-58afed9d2b70', userCode: '000000', topOrganizeId: ORG });
  return new NextRequest(url, { headers: { cookie: `${SESSION_COOKIE}=${id}` } });
}

describe('BFF /api/sett/lis-report', () => {
  it('không cookie trả 401', async () => {
    const res = await lisReportGET(new NextRequest('http://127.0.0.1/api/sett/lis-report?ywlx=1&mzh=2410120860003'));
    expect(res.status).toBe(401);
  });

  it('ywlx=1 thiếu mzh/kh trả 400 (chưa gọi Sett.API)', async () => {
    const res = await lisReportGET(authedRequest('http://127.0.0.1/api/sett/lis-report?ywlx=1'));
    expect(res.status).toBe(400);
  });

  it('ywlx=2 thiếu zyh/kh trả 400', async () => {
    const res = await lisReportGET(authedRequest('http://127.0.0.1/api/sett/lis-report?ywlx=2'));
    expect(res.status).toBe(400);
  });

  it('code 10000 trả danh sách thật (mock)', async () => {
    const restore = mockSettFetch({ code: 10000, msg: '', data: [{ sqdh: 'SQ001', xh: 1 }], sub_code: '', sub_msg: '' });
    try {
      const res = await lisReportGET(authedRequest('http://127.0.0.1/api/sett/lis-report?ywlx=1&mzh=2410120860003'));
      expect(res.status).toBe(200);
      const json = (await res.json()) as { ok: boolean; data: unknown[] };
      expect(json.ok).toBe(true);
      expect(json.data).toHaveLength(1);
    } finally {
      restore();
    }
  });

  it('code 40004 trả danh sách rỗng + note (probe thật: demo 0 báo cáo)', async () => {
    const restore = mockSettFetch({
      code: 40004,
      msg: 'Không tìm thấy báo cáo xét nghiệm',
      data: null,
      sub_code: 'SETT_FAIL',
      sub_msg: '',
    });
    try {
      const res = await lisReportGET(authedRequest('http://127.0.0.1/api/sett/lis-report?ywlx=1&mzh=2410120860003'));
      expect(res.status).toBe(200);
      const json = (await res.json()) as { ok: boolean; data: unknown[]; note?: string };
      expect(json.ok).toBe(true);
      expect(json.data).toEqual([]);
      expect(json.note).toBe('Không tìm thấy báo cáo xét nghiệm');
    } finally {
      restore();
    }
  });
});

describe('BFF /api/sett/lis-report-detail', () => {
  it('không cookie trả 401', async () => {
    const res = await lisReportDetailGET(
      new NextRequest('http://127.0.0.1/api/sett/lis-report-detail?sqdh=SQ001&ywlx=1'),
    );
    expect(res.status).toBe(401);
  });

  it('thiếu sqdh trả 400', async () => {
    const res = await lisReportDetailGET(authedRequest('http://127.0.0.1/api/sett/lis-report-detail?ywlx=1'));
    expect(res.status).toBe(400);
  });

  it('code 10000 trả chi tiết thật (mock)', async () => {
    const restore = mockSettFetch({ code: 10000, msg: '', data: [{ sqdh: 'SQ001', xh: 1 }], sub_code: '', sub_msg: '' });
    try {
      const res = await lisReportDetailGET(
        authedRequest('http://127.0.0.1/api/sett/lis-report-detail?sqdh=SQ001&ywlx=1'),
      );
      expect(res.status).toBe(200);
      const json = (await res.json()) as { ok: boolean; data: unknown[] };
      expect(json.ok).toBe(true);
      expect(json.data).toHaveLength(1);
    } finally {
      restore();
    }
  });

  it('code 40004 trả danh sách rỗng + note (sqdh không có chi tiết)', async () => {
    const restore = mockSettFetch({
      code: 40004,
      msg: 'Không tìm thấy chi tiết báo cáo xét nghiệm',
      data: null,
      sub_code: 'SETT_FAIL',
      sub_msg: '',
    });
    try {
      const res = await lisReportDetailGET(
        authedRequest('http://127.0.0.1/api/sett/lis-report-detail?sqdh=NOPE&ywlx=1'),
      );
      expect(res.status).toBe(200);
      const json = (await res.json()) as { ok: boolean; data: unknown[]; note?: string };
      expect(json.ok).toBe(true);
      expect(json.data).toEqual([]);
      expect(json.note).toBe('Không tìm thấy chi tiết báo cáo xét nghiệm');
    } finally {
      restore();
    }
  });
});
