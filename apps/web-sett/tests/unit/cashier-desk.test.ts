import { describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { createSession, SESSION_COOKIE } from '@/lib/session';
import {
  deskDeptOptions,
  feesLabel,
  filterDeskRows,
  summarizeDesk,
  unpaidLabel,
  type CashierDeskRow,
} from '@/lib/cashier-desk';
import { GET as cashierDeskGET } from '@/app/api/sett/cashier-desk/route';

/**
 * Unit test bàn thu ngân ngoại trú (#41, dot-36).
 *
 * - Helper thuần: tổng hợp, nhãn phí, nhãn cờ nợ, lọc theo từ khóa/khoa,
 *   danh sách khoa.
 * - BFF /api/sett/cashier-desk: mock fetch Sett.API (không gọi 7002 thật),
 *   phân luồng theo path — registration / reg-record / BookingESB Y028.
 *   Session thật từ createSession (in-memory store của lib/session).
 *   Mẫu theo tests/unit/booking-esb-routes.test.ts.
 *
 * Giá trị thật (probe live 2026-12-12): ca chờ duy nhất mzh 2410120860003
 * "A Binh", Khoa Noi, queno 3, ghf 0, zlf 15; Y028 rỗng thật (40004) nên
 * cờ "Không nợ" là đúng dữ liệu. Y028 có đơn thật thì trả danh sách
 * (mock 2 đơn, zje 25,5 + 10 = 35,5).
 */

const ORG = '6d5752a7-234a-403e-aa1c-df8b45d3469f';

function row(partial: Partial<CashierDeskRow>): CashierDeskRow {
  return {
    mzh: '2410120860003',
    blh: '11000',
    brxm: 'A Binh',
    ksmc: 'Khoa Noi',
    ysxm: null,
    ghsj: '2024-10-12 17:08:11',
    mjzbz: '1',
    mjzbzValue: '普通门诊',
    queno: 3,
    ghf: 0,
    zlf: 15,
    feesKnown: true,
    unpaidStatus: 'clear',
    unpaidCount: 0,
    unpaidTotal: 0,
    ...partial,
  };
}

describe('helper thuần cashier-desk', () => {
  it('summarizeDesk đếm đúng 3 trạng thái cờ', () => {
    const s = summarizeDesk([
      row({ unpaidStatus: 'unpaid', unpaidCount: 2 }),
      row({ unpaidStatus: 'clear' }),
      row({ unpaidStatus: 'unknown' }),
    ]);
    expect(s).toEqual({ total: 3, unpaidCases: 1, clearCases: 1, unknownCases: 1 });
  });

  it('feesLabel: có phí thì hiện cả ghf+zlf; không có thì "Chưa có dữ liệu phí", không hiện 0 ₫', () => {
    expect(feesLabel(row({}))).toBe('Phí khám 0,00 ₫ · Phí điều trị 15,00 ₫');
    expect(feesLabel(row({ feesKnown: false, ghf: null, zlf: null }))).toBe('Chưa có dữ liệu phí');
  });

  it('unpaidLabel: còn nợ kèm số đơn + tổng tiền; không nợ; chưa rõ', () => {
    expect(unpaidLabel(row({ unpaidStatus: 'unpaid', unpaidCount: 2, unpaidTotal: 35.5 }))).toBe(
      'Còn 2 đơn chưa trả · 35,50 ₫',
    );
    expect(unpaidLabel(row({ unpaidStatus: 'clear' }))).toBe('Không nợ');
    expect(unpaidLabel(row({ unpaidStatus: 'unknown' }))).toBe('Chưa rõ — lỗi tra cứu');
  });

  it('filterDeskRows: từ khóa khớp tên/mzh, rồi lọc khoa', () => {
    const rows = [
      row({}),
      row({ mzh: 'MZH-UNPAID', brxm: 'Nguyen Van B', ksmc: 'Khoa Ngoai', queno: 5 }),
    ];
    expect(filterDeskRows(rows, 'a binh', '')).toHaveLength(1);
    expect(filterDeskRows(rows, 'MZH-UNPAID', '')).toHaveLength(1);
    expect(filterDeskRows(rows, '', 'Khoa Ngoai')).toHaveLength(1);
    expect(filterDeskRows(rows, '', 'Khoa Noi')).toHaveLength(1);
    expect(filterDeskRows(rows, 'zzz', '')).toHaveLength(0);
  });

  it('deskDeptOptions: khoa xếp theo tên vi-VN, kèm số ca', () => {
    const opts = deskDeptOptions([
      row({}),
      row({ mzh: 'MZH-2', ksmc: 'Khoa Ngoai' }),
      row({ mzh: 'MZH-3', ksmc: 'Khoa Noi' }),
    ]);
    expect(opts).toEqual([
      { dept: 'Khoa Ngoai', count: 1 },
      { dept: 'Khoa Noi', count: 2 },
    ]);
  });
});

type Scenario = {
  queue: Record<string, unknown>[];
  regRecordByMzh: Record<string, { code: number; msg: string; data: unknown }>;
  y028ByMzh: Record<string, { code: number; msg: string; data: unknown }>;
  registrationCode?: number;
};

function mockSettFetch(scenario: Scenario) {
  const calls: { url: string; body: Record<string, unknown> }[] = [];
  const spy = vi.spyOn(globalThis, 'fetch').mockImplementation(
    (async (input: unknown, init?: { body?: unknown }) => {
      const url = String(input);
      const body = init?.body ? (JSON.parse(String(init.body)) as Record<string, unknown>) : {};
      calls.push({ url, body });
      let envelope: unknown;
      if (url.includes('OutPatientRegistrationQuery')) {
        envelope = {
          code: scenario.registrationCode ?? 10000,
          msg: scenario.registrationCode === 40004 ? 'Không tìm thấy bản ghi' : '',
          data: {
            list: scenario.queue,
            pagination: { page: 1, rows: 50, records: scenario.queue.length, total: 1 },
          },
        };
      } else if (url.includes('OutpatRegRecord')) {
        const paradata = body.paradata as { mzh?: string };
        const mzh = paradata?.mzh ?? '';
        envelope = scenario.regRecordByMzh[mzh] ?? { code: 40004, msg: 'Không tìm thấy bản ghi liên quan', data: null };
      } else if (url.includes('BookingESB')) {
        const paradata = body.paradata as { mzh?: string };
        const mzh = paradata?.mzh ?? '';
        envelope = scenario.y028ByMzh[mzh] ?? { code: 40004, msg: 'Không tìm thấy hóa đơn chưa thanh toán liên quan', data: null };
      } else {
        envelope = { code: 20000, msg: `URL không mong đợi: ${url}`, data: null };
      }
      return { ok: true, json: async () => envelope } as unknown as Response;
    }) as unknown as typeof fetch,
  );
  return { calls, restore: () => spy.mockRestore() };
}

function authedRequest(url: string) {
  const { id } = createSession({ userId: 'b245a633-1976-4dae-9153-58afed9d2b70', userCode: '000000', topOrganizeId: ORG });
  return new NextRequest(url, { headers: { cookie: `${SESSION_COOKIE}=${id}` } });
}

const QUEUE_ABINH = {
  mzh: '2410120860003',
  blh: '11000',
  brxm: 'A Binh',
  ksmc: 'Khoa Noi',
  ysxm: null,
  ghsj: '2024-10-12 17:08:11',
  mjzbz: '1',
  mjzbzValue: '普通门诊',
  queno: 3,
};

const REG_ABINH = {
  code: 10000,
  msg: '',
  data: [
    {
      mzh: '2410120860003',
      kh: '10000',
      xm: 'A Binh',
      blh: '11000',
      ghf: 0,
      zlf: 15,
      ghrq: '2024-10-12 17:08:11',
      brxz: '0',
    },
  ],
};

const Y028_EMPTY = { code: 40004, msg: 'Không tìm thấy hóa đơn chưa thanh toán liên quan', data: null };

describe('BFF /api/sett/cashier-desk', () => {
  it('không cookie trả 401', async () => {
    const res = await cashierDeskGET(new NextRequest('http://127.0.0.1/api/sett/cashier-desk'));
    expect(res.status).toBe(401);
  });

  it('ca chờ thật: ghf 0 / zlf 15 + Y028 rỗng thật -> cờ "clear", không nợ', async () => {
    const { restore } = mockSettFetch({
      queue: [QUEUE_ABINH],
      regRecordByMzh: { '2410120860003': REG_ABINH },
      y028ByMzh: { '2410120860003': Y028_EMPTY },
    });
    try {
      const res = await cashierDeskGET(authedRequest('http://127.0.0.1/api/sett/cashier-desk'));
      expect(res.status).toBe(200);
      const json = (await res.json()) as {
        ok: boolean;
        data: { rows: CashierDeskRow[]; total: number; unpaidCases: number };
      };
      expect(json.ok).toBe(true);
      expect(json.data.total).toBe(1);
      expect(json.data.unpaidCases).toBe(0);
      const r = json.data.rows[0];
      expect(r.brxm).toBe('A Binh');
      expect(r.queno).toBe(3);
      expect(r.ghf).toBe(0);
      expect(r.zlf).toBe(15);
      expect(r.feesKnown).toBe(true);
      expect(r.unpaidStatus).toBe('clear');
      expect(r.unpaidCount).toBe(0);
    } finally {
      restore();
    }
  });

  it('Y028 có 2 đơn thật -> cờ "unpaid", đếm 2 đơn, tổng 35,50', async () => {
    const { restore } = mockSettFetch({
      queue: [{ ...QUEUE_ABINH, mzh: 'MZH-UNPAID', brxm: 'Nguyen Van B', ksmc: 'Khoa Ngoai', queno: 5 }],
      regRecordByMzh: {
        'MZH-UNPAID': { code: 10000, msg: '', data: [{ mzh: 'MZH-UNPAID', ghf: 10, zlf: 20 }] },
      },
      y028ByMzh: {
        'MZH-UNPAID': {
          code: 10000,
          msg: '',
          data: [
            { cfnm: '100001', zje: 25.5 },
            { cfnm: '100002', zje: 10 },
          ],
        },
      },
    });
    try {
      const res = await cashierDeskGET(authedRequest('http://127.0.0.1/api/sett/cashier-desk'));
      const json = (await res.json()) as {
        ok: boolean;
        data: { rows: CashierDeskRow[]; unpaidCases: number };
      };
      expect(json.data.unpaidCases).toBe(1);
      const r = json.data.rows[0];
      expect(r.unpaidStatus).toBe('unpaid');
      expect(r.unpaidCount).toBe(2);
      expect(r.unpaidTotal).toBe(35.5);
      expect(r.ghf).toBe(10);
      expect(r.zlf).toBe(20);
    } finally {
      restore();
    }
  });

  it('reg-record 40004 -> feesKnown=false (không bịa 0 ₫); Y028 rỗng -> clear', async () => {
    const { restore } = mockSettFetch({
      queue: [{ ...QUEUE_ABINH, mzh: 'MZH-NOFEE' }],
      regRecordByMzh: { 'MZH-NOFEE': { code: 40004, msg: 'Không tìm thấy bản ghi liên quan', data: null } },
      y028ByMzh: { 'MZH-NOFEE': Y028_EMPTY },
    });
    try {
      const res = await cashierDeskGET(authedRequest('http://127.0.0.1/api/sett/cashier-desk'));
      const json = (await res.json()) as { data: { rows: CashierDeskRow[] } };
      const r = json.data.rows[0];
      expect(r.feesKnown).toBe(false);
      expect(r.ghf).toBeNull();
      expect(r.zlf).toBeNull();
      expect(r.unpaidStatus).toBe('clear');
    } finally {
      restore();
    }
  });

  it('Y028 lỗi thật (20000) -> cờ "unknown", không bịa thành không nợ', async () => {
    const { restore } = mockSettFetch({
      queue: [{ ...QUEUE_ABINH, mzh: 'MZH-ERR' }],
      regRecordByMzh: { 'MZH-ERR': { code: 10000, msg: '', data: [{ mzh: 'MZH-ERR', ghf: 0, zlf: 5 }] } },
      y028ByMzh: { 'MZH-ERR': { code: 20000, msg: 'Lỗi máy chủ Sett.API', data: null } },
    });
    try {
      const res = await cashierDeskGET(authedRequest('http://127.0.0.1/api/sett/cashier-desk'));
      const json = (await res.json()) as { data: { rows: CashierDeskRow[] } };
      const r = json.data.rows[0];
      expect(r.unpaidStatus).toBe('unknown');
      expect(r.unpaidCount).toBe(0);
      expect(r.feesKnown).toBe(true);
    } finally {
      restore();
    }
  });

  it('ca không có mzh -> không tra được phí/nợ, cờ "unknown"', async () => {
    const { restore } = mockSettFetch({
      queue: [{ brxm: 'Khong Ma', ksmc: 'Khoa Noi', queno: 9 }],
      regRecordByMzh: {},
      y028ByMzh: {},
    });
    try {
      const res = await cashierDeskGET(authedRequest('http://127.0.0.1/api/sett/cashier-desk'));
      const json = (await res.json()) as { data: { rows: CashierDeskRow[] } };
      const r = json.data.rows[0];
      expect(r.feesKnown).toBe(false);
      expect(r.unpaidStatus).toBe('unknown');
    } finally {
      restore();
    }
  });

  it('hàng đợi trống (registration 40004) -> 502, như BFF registration', async () => {
    const { restore } = mockSettFetch({
      queue: [],
      regRecordByMzh: {},
      y028ByMzh: {},
      registrationCode: 40004,
    });
    try {
      const res = await cashierDeskGET(authedRequest('http://127.0.0.1/api/sett/cashier-desk'));
      expect(res.status).toBe(502);
      const json = (await res.json()) as { ok: boolean; code: number };
      expect(json.ok).toBe(false);
      expect(json.code).toBe(40004);
    } finally {
      restore();
    }
  });

  it('cache Y028 60s: gọi GET 2 lần cùng mzh thì BookingESB chỉ gọi 1 lần', async () => {
    const { calls, restore } = mockSettFetch({
      queue: [{ ...QUEUE_ABINH, mzh: 'MZH-CACHE' }],
      regRecordByMzh: { 'MZH-CACHE': { code: 10000, msg: '', data: [{ mzh: 'MZH-CACHE', ghf: 0, zlf: 5 }] } },
      y028ByMzh: { 'MZH-CACHE': Y028_EMPTY },
    });
    try {
      await cashierDeskGET(authedRequest('http://127.0.0.1/api/sett/cashier-desk'));
      await cashierDeskGET(authedRequest('http://127.0.0.1/api/sett/cashier-desk'));
      const count = (part: string) => calls.filter((c) => c.url.includes(part)).length;
      expect(count('BookingESB')).toBe(1);
      expect(count('OutPatientRegistrationQuery')).toBe(2);
      expect(count('OutpatRegRecord')).toBe(2);
    } finally {
      restore();
    }
  });
});
