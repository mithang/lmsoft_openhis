import { describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { createSession, SESSION_COOKIE } from '@/lib/session';
import { GET as regRecordGET } from '@/app/api/sett/reg-record/route';

/**
 * Unit test BFF /api/sett/reg-record — mock fetch Sett.API (không gọi 7002 thật).
 * Session thật từ createSession (in-memory store của lib/session).
 * - 10000 -> {ok:true, data:[...]} (4 dòng thật ở probe live)
 * - 40004 -> {ok:true, data:[], note} (sửa dot-7: nhất quán 7 BFF còn lại;
 *   trước đó trả 502 — cổng tra cứu tổng hợp cần rỗng thật, không phải lỗi)
 * - Không cookie -> 401; thiếu kh/mzh -> 400.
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

describe('BFF /api/sett/reg-record', () => {
  it('không cookie trả 401', async () => {
    const res = await regRecordGET(new NextRequest('http://127.0.0.1/api/sett/reg-record?kh=10000'));
    expect(res.status).toBe(401);
  });

  it('thiếu kh/mzh trả 400 (chưa gọi Sett.API)', async () => {
    const res = await regRecordGET(authedRequest('http://127.0.0.1/api/sett/reg-record'));
    expect(res.status).toBe(400);
  });

  it('code 10000 trả danh sách thật (mock)', async () => {
    const restore = mockSettFetch({
      code: 10000,
      msg: '',
      data: [{ mzh: '2410221740001', kh: '10000', xm: 'A Binh', ghf: 5000, zlf: 10000 }],
      sub_code: '',
      sub_msg: '',
    });
    try {
      const res = await regRecordGET(authedRequest('http://127.0.0.1/api/sett/reg-record?kh=10000'));
      expect(res.status).toBe(200);
      const json = (await res.json()) as { ok: boolean; data: unknown[] };
      expect(json.ok).toBe(true);
      expect(json.data).toHaveLength(1);
    } finally {
      restore();
    }
  });

  it('code 40004 trả 200 danh sách rỗng + note (không phải 502)', async () => {
    const restore = mockSettFetch({ code: 40004, msg: 'Không tìm thấy bản ghi liên quan', data: null, sub_code: '', sub_msg: '' });
    try {
      const res = await regRecordGET(authedRequest('http://127.0.0.1/api/sett/reg-record?kh=NOPE'));
      expect(res.status).toBe(200);
      const json = (await res.json()) as { ok: boolean; data: unknown[]; note?: string };
      expect(json.ok).toBe(true);
      expect(json.data).toEqual([]);
      expect(json.note).toContain('Không tìm thấy bản ghi liên quan');
    } finally {
      restore();
    }
  });

  it('code 20000 (lỗi thật) vẫn trả 502', async () => {
    const restore = mockSettFetch({ code: 20000, msg: 'Lỗi máy chủ Sett.API', data: null, sub_code: '', sub_msg: '' });
    try {
      const res = await regRecordGET(authedRequest('http://127.0.0.1/api/sett/reg-record?kh=10000'));
      expect(res.status).toBe(502);
    } finally {
      restore();
    }
  });
});
