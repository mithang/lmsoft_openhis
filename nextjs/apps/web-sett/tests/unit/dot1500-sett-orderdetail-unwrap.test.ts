import { describe, expect, it } from 'vitest';
import { getOrderDetailQuery } from '@/lib/settapi';

/**
 * dot-1500 (residual dot-1488): OrderDetailQuery của Sett.API trả data
 * {mzList:[...]} (ngoại trú) hoặc {zyList:[...]} (nội trú) — đúng
 * OrderDetailVO gốc (OrderService.OrderDetail) — KHÔNG phải mảng thuần.
 * Web-sett trước đây ép z.array nên đơn thật nào cũng lỗi parse ở BFF
 * (demo 0 đơn nên chưa lộ). Nay unwrap mzList/zyList thành rows cho
 * PatientLookup/ItemizedStatement, vẫn nhận mảng thuần (tương thích
 * fixture/backend cũ, test dot-1345), object lạ fail-closed, strip
 * denylist dot-1345 và payload gửi giữ nguyên tuyệt đối.
 */

type CapturedCall = { url: string; init: { method?: string; body?: string } };

/** Mock fetch Sett.API: envelope {code,msg,data} HTTP 200 như thật. */
function mockSettFetch(data: unknown) {
  const orig = globalThis.fetch;
  const calls: CapturedCall[] = [];
  globalThis.fetch = (async (url: unknown, init: CapturedCall['init']) => {
    calls.push({ url: String(url), init });
    return {
      ok: true,
      json: async () => ({ code: 10000, msg: '', data, sub_code: '', sub_msg: '' }),
    };
  }) as unknown as typeof fetch;
  return { calls, restore: () => { globalThis.fetch = orig; } };
}

describe('dot-1500 Sett OrderDetail unwrap mzList/zyList', () => {
  it('mzList (ngoại trú): unwrap thành rows, strip denied, payload gửi nguyên', async () => {
    const { calls, restore } = mockSettFetch({
      mzList: [
        {
          OrderNo: 'DD1', mzh: 'MZ1', cfh: 'CF1', cfje: 50000, cfmc: 'Đơn thuốc',
          cflx: '1', ksmc: 'Khoa Nội', ysmc: 'BS A', brxz: 'BHYT',
          sfxmmc: 'Khám bệnh', sfxm: 'KB01', cfxmmx: 'MX1',
          OrganizeId: 'org-1', CardNo: 'KH001', sfzh: '001122', accessToken: 'tok-1',
        },
      ],
    });
    try {
      const rows = (await getOrderDetailQuery('org', 'DD1')) as Record<string, unknown>[];
      expect(rows).toEqual([
        {
          OrderNo: 'DD1', mzh: 'MZ1', cfh: 'CF1', cfje: 50000, cfmc: 'Đơn thuốc',
          cflx: '1', ksmc: 'Khoa Nội', ysmc: 'BS A', brxz: 'BHYT',
          sfxmmc: 'Khám bệnh', sfxm: 'KB01', cfxmmx: 'MX1',
        },
      ]);
      expect(calls).toHaveLength(1);
      expect(calls[0]?.url.endsWith('/api/OrderCenter/OrderDetailQuery')).toBe(true);
      expect(calls[0]?.init.method).toBe('POST');
      expect(JSON.parse(calls[0]?.init.body ?? '{}')).toEqual({
        AppId: 'Sett',
        OrganizeId: 'org',
        methodcode: 'OrderDetailQuery',
        paradata: { OrderNo: 'DD1' },
      });
    } finally {
      restore();
    }
  });

  it('zyList (nội trú): unwrap thành rows, je tiền giữ nguyên số', async () => {
    const { restore } = mockSettFetch({
      zyList: [
        { OrderNo: 'DD2', zyh: '01000', dlcode: '01', dlmc: 'Giường bệnh', je: 123456.78 },
        { OrderNo: 'DD2', zyh: '01000', dlcode: '02', dlmc: 'Thuốc', je: 0 },
      ],
    });
    try {
      const rows = (await getOrderDetailQuery('org', 'DD2')) as Record<string, unknown>[];
      expect(rows).toEqual([
        { OrderNo: 'DD2', zyh: '01000', dlcode: '01', dlmc: 'Giường bệnh', je: 123456.78 },
        { OrderNo: 'DD2', zyh: '01000', dlcode: '02', dlmc: 'Thuốc', je: 0 },
      ]);
    } finally {
      restore();
    }
  });

  it('mảng thuần vẫn nhận (tương thích fixture/backend cũ, dot-1345)', async () => {
    const { restore } = mockSettFetch([{ OrderNo: 'DD1', mzh: 'MZ1', je: 50000 }]);
    try {
      const rows = (await getOrderDetailQuery('org', 'DD1')) as Record<string, unknown>[];
      expect(rows).toEqual([{ OrderNo: 'DD1', mzh: 'MZ1', je: 50000 }]);
    } finally {
      restore();
    }
  });

  it('mzList/zyList rỗng thật -> [] (không phải lỗi)', async () => {
    for (const data of [{ mzList: [] }, { zyList: [] }, []]) {
      const { restore } = mockSettFetch(data);
      try {
        await expect(getOrderDetailQuery('org', 'DD1')).resolves.toEqual([]);
      } finally {
        restore();
      }
    }
  });

  it('cả mzList+zyList (backend không bao giờ trả): mzList thắng, khớp mobile dot-1488', async () => {
    const { restore } = mockSettFetch({
      mzList: [{ OrderNo: 'DD1', mzh: 'MZ1' }],
      zyList: [{ OrderNo: 'DD1', zyh: '01000' }],
    });
    try {
      const rows = (await getOrderDetailQuery('org', 'DD1')) as Record<string, unknown>[];
      expect(rows).toEqual([{ OrderNo: 'DD1', mzh: 'MZ1' }]);
    } finally {
      restore();
    }
  });

  it('object lạ/null/sai kiểu fail-closed, không coi là rỗng', async () => {
    const bad: unknown[] = [
      {},
      { list: [{ OrderNo: 'DD1' }] },
      { MzList: [{ OrderNo: 'DD1' }] },
      { mzList: null },
      { zyList: 'DD1' },
      { mzList: [42] },
      null,
      'DD1',
      42,
    ];
    for (const data of bad) {
      const { restore } = mockSettFetch(data);
      try {
        await expect(getOrderDetailQuery('org', 'DD1')).rejects.toThrow();
      } finally {
        restore();
      }
    }
  });
});
