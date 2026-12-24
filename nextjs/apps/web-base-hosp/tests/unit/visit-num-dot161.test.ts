import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { normalizeVisitNum, resolveVisitNumOrganizeId } from '@/lib/visit-num';
import { createSession, SESSION_COOKIE } from '@/lib/session';
import { GET } from '@/app/api/visit-num/route';

/**
 * dot-161 — biểu đồ số lượng người khám (Home/GetVisitNum qua HOSP.API
 * Home_GetVisitNum): mapping VisitNumBO {OutpatientList/InpatientList:[{num}]}
 * đệm 0 đủ 12 tháng, route session bắt buộc + lỗi upstream 502 trung thực.
 * fetchVisitNum mock ở tầng lib (không gọi HOSP.API thật trong unit test).
 */

const mockFetch = vi.hoisted(() => vi.fn());
vi.mock('@/lib/visit-num', async (importOriginal) => {
  const mod = await importOriginal<typeof import('@/lib/visit-num')>();
  return { ...mod, fetchVisitNum: mockFetch };
});

const operator = { userCode: '000000', userName: 'Quản trị', organizeId: 'org-1', topOrganizeId: 'top-1' };

function authedRequest(path = '/api/visit-num'): NextRequest {
  const { id } = createSession(operator);
  return new NextRequest(`http://127.0.0.1:3533${path}`, {
    headers: { cookie: `${SESSION_COOKIE}=${id}` },
  });
}

beforeEach(() => { mockFetch.mockReset(); });

describe('normalizeVisitNum — VisitNumBO gốc', () => {
  it('đệm 0 tháng thiếu, num null thành 0, tổng đúng', () => {
    const d = normalizeVisitNum({
      OutpatientList: [{ num: 3 }, { num: null }, { num: 5 }],
      InpatientList: [{ num: 1 }],
    });
    expect(d.hasData).toBe(true);
    expect(d.months).toHaveLength(12);
    expect(d.months[0]).toEqual({ month: 1, outpatient: 3, inpatient: 1 });
    expect(d.months[1]).toEqual({ month: 2, outpatient: 0, inpatient: 0 });
    expect(d.months[11]).toEqual({ month: 12, outpatient: 0, inpatient: 0 });
    expect(d.outpatientTotal).toBe(8);
    expect(d.inpatientTotal).toBe(1);
  });

  it('data null (root) -> hasData false, 12 tháng đệm 0 như gốc', () => {
    const d = normalizeVisitNum(null);
    expect(d.hasData).toBe(false);
    expect(d.months.every((m) => m.outpatient === 0 && m.inpatient === 0)).toBe(true);
  });

  it('nhận cả camelCase; list thừa hơn 12 throw (dot-2458: SQL gốc đúng 12 dòng, cắt lặng làm sai tổng)', () => {
    const d = normalizeVisitNum({ outpatientList: [{ num: 2 }], inpatientList: [] });
    expect(d.months).toHaveLength(12);
    expect(d.outpatientTotal).toBe(2);
    expect(() =>
      normalizeVisitNum({
        outpatientList: Array.from({ length: 14 }, () => ({ num: 2 })),
        inpatientList: [],
      }),
    ).toThrow();
  });
});

describe('resolveVisitNumOrganizeId — org của operator, không phải top org', () => {
  it('ưu tiên organizeId, thiếu mới topOrganizeId', () => {
    expect(resolveVisitNumOrganizeId(operator as never)).toBe('org-1');
    expect(resolveVisitNumOrganizeId({ topOrganizeId: 'top-1' } as never)).toBe('top-1');
    expect(resolveVisitNumOrganizeId({} as never)).toBeNull(); // dot-2405 D3 fail-closed
  });
});

describe('GET /api/visit-num', () => {
  it('không session -> 401, không gọi upstream', async () => {
    const res = await GET(new NextRequest('http://127.0.0.1:3533/api/visit-num'));
    expect(res.status).toBe(401);
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it('có session -> 200 dữ liệu thật; query orgId client bị bỏ qua', async () => {
    mockFetch.mockResolvedValue(normalizeVisitNum({ OutpatientList: [{ num: 7 }], InpatientList: [] }));
    const res = await GET(authedRequest('/api/visit-num?orgId=fake-org'));
    expect(res.status).toBe(200);
    const json = (await res.json()) as { ok: boolean; data: { months: unknown[]; outpatientTotal: number } };
    expect(json.ok).toBe(true);
    expect(json.data.months).toHaveLength(12);
    expect(json.data.outpatientTotal).toBe(7);
    expect(mockFetch).toHaveBeenCalledWith(expect.objectContaining({ userCode: '000000', organizeId: 'org-1' }));
  });

  it('upstream lỗi -> 502 trung thực, không số bịa', async () => {
    mockFetch.mockImplementation(async () => { throw new Error('HOSP.API không phản hồi'); });
    const res = await GET(authedRequest());
    expect(res.status).toBe(502);
    const json = (await res.json()) as { ok: boolean; error: string };
    expect(json.ok).toBe(false);
    expect(json.error).toContain('HOSP.API');
  });
});
