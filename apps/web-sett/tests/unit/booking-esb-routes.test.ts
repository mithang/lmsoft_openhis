import { describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { createSession, SESSION_COOKIE } from '@/lib/session';
import { GET as billUnpaidGET } from '@/app/api/sett/bill-unpaid/route';
import { GET as billItemsGET } from '@/app/api/sett/bill-items/route';
import { GET as bookingScheduleGET } from '@/app/api/sett/booking-schedule/route';
import { GET as bookRecordGET } from '@/app/api/sett/book-record/route';

/**
 * Unit test 4 BFF BookingESB chỉ-đọc (dot-34) — mock fetch Sett.API
 * (không gọi 7002 thật). Session thật từ createSession (in-memory store
 * của lib/session). Mẫu theo tests/unit/reg-record-route.test.ts.
 * - 10000 -> {ok:true, data:[...]} (dòng thật ở probe live)
 * - 40004 -> {ok:true, data:[], note} (rỗng thật, không phải 502)
 * - Không cookie -> 401; thiếu tham số bắt buộc -> 400.
 * - 20000 (lỗi thật) vẫn trả 502.
 *
 * Giá trị thật (booking-esb-probe-report.md): Y029 PresId=100000 -> 1 dòng
 * (yp 00001899, dj 6.50, sl 1.00, je 6.50); Y028/Y009/Y021 trên demo
 * 40004 (rỗng thật).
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

describe('BFF /api/sett/bill-unpaid (Y028)', () => {
  it('không cookie trả 401', async () => {
    const res = await billUnpaidGET(new NextRequest('http://127.0.0.1/api/sett/bill-unpaid?mzh=2410120860003'));
    expect(res.status).toBe(401);
  });

  it('thiếu mzh trả 400 (chưa gọi Sett.API)', async () => {
    const res = await billUnpaidGET(authedRequest('http://127.0.0.1/api/sett/bill-unpaid'));
    expect(res.status).toBe(400);
  });

  it('code 10000 trả danh sách thật (mock)', async () => {
    const restore = mockSettFetch({
      code: 10000,
      msg: '',
      data: [{ cfnm: '100001', cfh: 'R20241016N000001', cflxmc: 'Tay y Don thuoc', zje: 25.5, ksmc: 'Khoa Noi' }],
      sub_code: '',
      sub_msg: '',
    });
    try {
      const res = await billUnpaidGET(authedRequest('http://127.0.0.1/api/sett/bill-unpaid?mzh=2410120860003'));
      expect(res.status).toBe(200);
      const json = (await res.json()) as { ok: boolean; data: unknown[] };
      expect(json.ok).toBe(true);
      expect(json.data).toHaveLength(1);
    } finally {
      restore();
    }
  });

  it('code 40004 trả 200 danh sách rỗng + note (demo rỗng thật)', async () => {
    const restore = mockSettFetch({
      code: 40004,
      msg: 'Không tìm thấy hóa đơn chưa thanh toán liên quan',
      data: null,
      sub_code: 'SETT_FAIL',
      sub_msg: '',
    });
    try {
      const res = await billUnpaidGET(authedRequest('http://127.0.0.1/api/sett/bill-unpaid?mzh=2410120860003'));
      expect(res.status).toBe(200);
      const json = (await res.json()) as { ok: boolean; data: unknown[]; note?: string };
      expect(json.ok).toBe(true);
      expect(json.data).toEqual([]);
      expect(json.note).toContain('Không tìm thấy hóa đơn chưa thanh toán');
    } finally {
      restore();
    }
  });

  it('code 20000 (lỗi thật) vẫn trả 502', async () => {
    const restore = mockSettFetch({ code: 20000, msg: 'Lỗi máy chủ Sett.API', data: null, sub_code: '', sub_msg: '' });
    try {
      const res = await billUnpaidGET(authedRequest('http://127.0.0.1/api/sett/bill-unpaid?mzh=2410120860003'));
      expect(res.status).toBe(502);
    } finally {
      restore();
    }
  });
});

describe('BFF /api/sett/bill-items (Y029)', () => {
  it('không cookie trả 401', async () => {
    const res = await billItemsGET(new NextRequest('http://127.0.0.1/api/sett/bill-items?presId=100000'));
    expect(res.status).toBe(401);
  });

  it('thiếu presId trả 400 (chưa gọi Sett.API)', async () => {
    const res = await billItemsGET(authedRequest('http://127.0.0.1/api/sett/bill-items'));
    expect(res.status).toBe(400);
  });

  it('code 10000 trả dòng thật PresId=100000 (mock)', async () => {
    const restore = mockSettFetch({
      code: 10000,
      msg: '',
      data: [{ cfmxId: 100000, cfnm: 100000, yp: '00001899', dj: 6.5, sl: 1.0, je: 6.5, dw: '盒', cfh: 'R20241016N000002' }],
      sub_code: '',
      sub_msg: '',
    });
    try {
      const res = await billItemsGET(authedRequest('http://127.0.0.1/api/sett/bill-items?presId=100000'));
      expect(res.status).toBe(200);
      const json = (await res.json()) as { ok: boolean; data: Record<string, unknown>[] };
      expect(json.ok).toBe(true);
      expect(json.data).toHaveLength(1);
      expect(json.data[0].yp).toBe('00001899');
      expect(json.data[0].je).toBe(6.5);
    } finally {
      restore();
    }
  });

  it('code 40004 trả 200 danh sách rỗng + note', async () => {
    const restore = mockSettFetch({
      code: 40004,
      msg: 'Không tìm thấy chi tiết hóa đơn liên quan',
      data: null,
      sub_code: '',
      sub_msg: '',
    });
    try {
      const res = await billItemsGET(authedRequest('http://127.0.0.1/api/sett/bill-items?presId=NOPE'));
      expect(res.status).toBe(200);
      const json = (await res.json()) as { ok: boolean; data: unknown[] };
      expect(json.ok).toBe(true);
      expect(json.data).toEqual([]);
    } finally {
      restore();
    }
  });
});

describe('BFF /api/sett/booking-schedule (Y009)', () => {
  it('không cookie trả 401', async () => {
    const res = await bookingScheduleGET(new NextRequest('http://127.0.0.1/api/sett/booking-schedule'));
    expect(res.status).toBe(401);
  });

  it('code 10000 trả danh sách + pagination từ sub_msg (mock)', async () => {
    const restore = mockSettFetch({
      code: 10000,
      msg: '',
      data: [{ ScheduId: '1', OutDate: '2026-12-20', ysxm: 'BS A', czksmc: 'Khoa Noi' }],
      sub_code: '',
      sub_msg: '{"page":1,"rows":20,"sidx":"","sord":"","records":1}',
    });
    try {
      const res = await bookingScheduleGET(
        authedRequest('http://127.0.0.1/api/sett/booking-schedule?ksrq=2026-12-12&jsrq=2027-01-11&page=1&rows=20'),
      );
      expect(res.status).toBe(200);
      const json = (await res.json()) as {
        ok: boolean;
        data: unknown[];
        pagination: { page: number; rows: number; records: number | null };
      };
      expect(json.ok).toBe(true);
      expect(json.data).toHaveLength(1);
      expect(json.pagination).toEqual({ page: 1, rows: 20, records: 1 });
    } finally {
      restore();
    }
  });

  it('code 40004 trả 200 danh sách rỗng + pagination records 0 (demo rỗng thật)', async () => {
    const restore = mockSettFetch({
      code: 40004,
      msg: 'Không tìm thấy bản ghi liên quan',
      data: null,
      sub_code: '',
      sub_msg: '',
    });
    try {
      const res = await bookingScheduleGET(authedRequest('http://127.0.0.1/api/sett/booking-schedule'));
      expect(res.status).toBe(200);
      const json = (await res.json()) as {
        ok: boolean;
        data: unknown[];
        pagination: { page: number; rows: number; records: number | null };
      };
      expect(json.ok).toBe(true);
      expect(json.data).toEqual([]);
      expect(json.pagination.records).toBe(0);
    } finally {
      restore();
    }
  });
});

describe('BFF /api/sett/book-record (Y021)', () => {
  it('không cookie trả 401', async () => {
    const res = await bookRecordGET(new NextRequest('http://127.0.0.1/api/sett/book-record?kh=10000'));
    expect(res.status).toBe(401);
  });

  it('code 10000 trả danh sách thật (mock)', async () => {
    const restore = mockSettFetch({
      code: 10000,
      msg: '',
      data: [{ BookId: 1, kh: '10000', xm: 'A Binh', OutDate: '2030-01-15', yyzt: 'Đã đặt hẹn', ks: 'Khoa Noi' }],
      sub_code: '',
      sub_msg: '',
    });
    try {
      const res = await bookRecordGET(authedRequest('http://127.0.0.1/api/sett/book-record?kh=10000'));
      expect(res.status).toBe(200);
      const json = (await res.json()) as { ok: boolean; data: Record<string, unknown>[] };
      expect(json.ok).toBe(true);
      expect(json.data).toHaveLength(1);
      expect(json.data[0].yyzt).toBe('Đã đặt hẹn');
    } finally {
      restore();
    }
  });

  it('code 40004 trả 200 danh sách rỗng + note (demo mz_gh_book 0 dòng)', async () => {
    const restore = mockSettFetch({
      code: 40004,
      msg: 'Không tìm thấy bản ghi đặt hẹn',
      data: null,
      sub_code: '',
      sub_msg: '',
    });
    try {
      const res = await bookRecordGET(authedRequest('http://127.0.0.1/api/sett/book-record?kh=10000'));
      expect(res.status).toBe(200);
      const json = (await res.json()) as { ok: boolean; data: unknown[]; note?: string };
      expect(json.ok).toBe(true);
      expect(json.data).toEqual([]);
      expect(json.note).toContain('Không tìm thấy bản ghi đặt hẹn');
    } finally {
      restore();
    }
  });
});
