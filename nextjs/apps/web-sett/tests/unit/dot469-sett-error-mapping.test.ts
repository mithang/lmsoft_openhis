import { describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { createSession, SESSION_COOKIE } from '@/lib/session';
import { isSettNotFound, settErrorMessage, SettApiError } from '@/lib/settapi';
import { callSettParity, parityErrorMessage } from '@/lib/sett-parity';
import { GET as billUnpaidGET } from '@/app/api/sett/bill-unpaid/route';
import { POST as parityPOST } from '@/app/api/sett/parity/route';

/**
 * dot-469 Sett error mapping (ngoài FilterIP/day-settlement):
 * - Envelope Sett.API {code,msg,data,sub_code,sub_msg}: lỗi không mất
 *   sub_msg/sub_code, msg toàn khoảng trắng không thành lỗi trống.
 * - 40004 kèm sub_code riêng (GATEWAY_PARAM_REQUIRED — thiếu OrganizeId ở
 *   cổng BookingESB, BookingService.cs) KHÔNG được map thành rỗng/thành
 *   công giả; 40004 SETT_FAIL (rỗng thật) vẫn map [] như cũ.
 * - Parity: PARITY_KEY_REQUIRED giữ trong error + sub_code trả kèm.
 * Mock fetch, không gọi Sett.API thật.
 */

const ORG = '6d5752a7-234a-403e-aa1c-df8b45d3469f';

function mockSettFetch(envelope: unknown, ok = true, status = 200) {
  const spy = vi.spyOn(globalThis, 'fetch').mockImplementation(
    (async () => ({ ok, status, json: async () => envelope })) as unknown as typeof fetch,
  );
  return () => spy.mockRestore();
}

function authedRequest(url: string) {
  const { id } = createSession({ userId: 'b245a633-1976-4dae-9153-58afed9d2b70', userCode: '000000', topOrganizeId: ORG });
  return new NextRequest(url, { headers: { cookie: `${SESSION_COOKIE}=${id}` } });
}

describe('dot-469 settErrorMessage / isSettNotFound', () => {
  it('ưu tiên sub_msg, trim msg khoảng trắng, giữ sub_code riêng', () => {
    expect(
      settErrorMessage({ code: 40004, msg: '   ', sub_code: 'GATEWAY_PARAM_REQUIRED', sub_msg: 'Thiếu OrganizeId' }),
    ).toBe('Thiếu OrganizeId [GATEWAY_PARAM_REQUIRED]');
    expect(settErrorMessage({ code: 40004, msg: 'Không tìm thấy', sub_code: 'SETT_FAIL', sub_msg: '' })).toBe(
      'Không tìm thấy',
    );
    expect(settErrorMessage({ code: 20000, msg: ' ', sub_code: 'SETT_ERROR', sub_msg: null })).toBe(
      'Sett.API trả mã 20000',
    );
  });

  it('chỉ 40004 rỗng thật (sub_code rỗng/SETT_FAIL) mới là not-found', () => {
    expect(isSettNotFound(new SettApiError(40004, 'x', 'SETT_FAIL'))).toBe(true);
    expect(isSettNotFound(new SettApiError(40004, 'x', ''))).toBe(true);
    expect(isSettNotFound(new SettApiError(40004, 'x', null))).toBe(true);
    expect(isSettNotFound(new SettApiError(40004, 'x', 'GATEWAY_PARAM_REQUIRED'))).toBe(false);
    expect(isSettNotFound(new SettApiError(20000, 'x', 'SETT_ERROR'))).toBe(false);
    expect(isSettNotFound(new Error('x'))).toBe(false);
  });
});

describe('dot-469 BFF bill-unpaid (Y028) không thành công giả', () => {
  it('40004 GATEWAY_PARAM_REQUIRED trả 502 kèm sub_code, không phải []', async () => {
    const restore = mockSettFetch({
      code: 40004,
      msg: 'Tham số cổng BookingESB không được để trống (OrganizeId/methodcode)',
      data: null,
      sub_code: 'GATEWAY_PARAM_REQUIRED',
      sub_msg: '',
    });
    try {
      const res = await billUnpaidGET(authedRequest('http://127.0.0.1/api/sett/bill-unpaid?mzh=2410120860003'));
      expect(res.status).toBe(502);
      const json = (await res.json()) as { ok: boolean; error?: string; code?: number };
      expect(json.ok).toBe(false);
      expect(json.code).toBe(40004);
      expect(json.error).toContain('GATEWAY_PARAM_REQUIRED');
    } finally {
      restore();
    }
  });

  it('40004 SETT_FAIL (rỗng thật) vẫn trả 200 [] + note như cũ', async () => {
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
      expect(json.note).toContain('Không tìm thấy');
    } finally {
      restore();
    }
  });
});

describe('dot-469 parity giữ sub_msg/sub_code', () => {
  it('callSettParity giữ subCode/subMsg; parityErrorMessage không nuốt', async () => {
    const restore = mockSettFetch({
      code: 40004,
      msg: 'Thiếu hoặc sai X-Parity-Key',
      data: null,
      sub_code: 'PARITY_KEY_REQUIRED',
      sub_msg: '',
    });
    try {
      const result = await callSettParity(ORG, '000000', 'Report_GetRevenueByDay', {});
      expect(result.subCode).toBe('PARITY_KEY_REQUIRED');
      expect(parityErrorMessage(result)).toBe('Thiếu hoặc sai X-Parity-Key [PARITY_KEY_REQUIRED]');
    } finally {
      restore();
    }
  });

  it('HTTP lỗi kèm envelope code=10000 vẫn là lỗi, giữ sub_msg', async () => {
    const restore = mockSettFetch(
      { code: 10000, msg: '', data: [], sub_code: 'UPSTREAM_DOWN', sub_msg: 'Sett.API đang bảo trì' },
      false,
      503,
    );
    try {
      const result = await callSettParity(ORG, '000000', 'Report_GetRevenueByDay', {});
      expect(result.code).toBe(20000);
      expect(parityErrorMessage(result)).toBe('Sett.API đang bảo trì [UPSTREAM_DOWN]');
    } finally {
      restore();
    }
  });

  it('route parity trả 502 + sub_code, không ok giả', async () => {
    const restore = mockSettFetch({
      code: 40004,
      msg: '  ',
      data: null,
      sub_code: 'PARITY_KEY_REQUIRED',
      sub_msg: 'Thiếu hoặc sai X-Parity-Key',
    });
    try {
      const { id } = createSession({ userId: 'b245a633-1976-4dae-9153-58afed9d2b70', userCode: '000000', topOrganizeId: ORG });
      const req = new NextRequest('http://127.0.0.1/api/sett/parity', {
        method: 'POST',
        headers: { cookie: `${SESSION_COOKIE}=${id}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'Report_GetRevenueByDay', params: {} }),
      });
      const res = await parityPOST(req);
      expect(res.status).toBe(502);
      const json = (await res.json()) as { ok: boolean; error?: string; sub_code?: string };
      expect(json.ok).toBe(false);
      expect(json.sub_code).toBe('PARITY_KEY_REQUIRED');
      expect(json.error).toContain('Thiếu hoặc sai X-Parity-Key');
    } finally {
      restore();
    }
  });
});
