import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SettApiError } from '@/lib/ward-bed';
import {
  SETT_API_UNAVAILABLE_KIND,
  settUnavailableDegrade,
} from '@/lib/sett-unavailable';

/**
 * dot-3090 (pilot vòng 61 + 100 FAIL): BFF /api/noi-tru/benh-nhan
 * trả 502 trần vì Sett.API 7002 tắt/shed theo lệnh một portal
 * (web-base-hosp là portal đầu tiên, không bật API portal khác).
 *
 * Quyết định senior tự approve (mẫu dot-3075 combination-vendor-
 * missing): chỉ lỗi KHÔNG TỚI ĐƯỢC Sett.API — fetch trong
 * getInHosPatients ném (connection refused/timeout) thành
 * SettApiError code 0 — mới map thành degrade trung thực: 200,
 * data rỗng, degraded/kind tường minh, ghi chú tiếng Việt có dấu
 * nói rõ chưa xác định được bệnh nhân nội trú, không phải rỗng
 * thật và không phải dữ liệu bệnh nhân thật. Không bịa/seed bệnh
 * nhân. Sett.API trả HTTP 401/500, envelope lỗi nghiệp vụ/hệ
 * thống (vd 20000), payload SUCCESS lệch spec vẫn fail-closed
 * 502 như cũ; 40004 (0 dòng thật) vẫn rỗng trung thực; dữ liệu
 * thật giữ nguyên. UI sơ đồ giường hiện ghi chú degrade và giữ
 * nhãn "Chưa xác định", không hiện Tổng 0 giả.
 */
const mocks = vi.hoisted(() => ({
  getInHosPatients: vi.fn(),
  actualGetInHosPatients: null as
    | ((organizeId: string) => Promise<unknown[]>)
    | null,
}));

vi.mock('@/lib/session-adopt', () => ({
  getOrAdoptSession: vi.fn(async () => ({
    operator: { userCode: '000000', organizeId: 'org-1', topOrganizeId: 'org-1' },
  })),
  applySessionCookie: (_req: unknown, _resolution: unknown, res: unknown) => res,
}));

vi.mock('@/lib/must-change-password', () => ({
  mustChangeForbidden: vi.fn(() => null),
}));

vi.mock('@/lib/ward-bed', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/ward-bed')>();
  mocks.actualGetInHosPatients = actual.getInHosPatients;
  return { ...actual, getInHosPatients: mocks.getInHosPatients };
});

const row = { zyh: '01000', xm: 'Bệnh nhân thật A', cw: '01', bqmc: 'Khu 1' };

async function callRoute() {
  const route = await import('@/app/api/noi-tru/benh-nhan/route');
  const res = await route.GET(
    new NextRequest('http://127.0.0.1:3533/api/noi-tru/benh-nhan'),
  );
  return { status: res.status, body: (await res.json()) as Record<string, unknown> };
}

describe('dot3090 helper degrade chỉ cho Sett.API không tới được', () => {
  it('SettApiError code 0 (refused/timeout) -> rỗng + ghi chú có dấu, không dữ liệu giả', () => {
    const out = settUnavailableDegrade(
      new SettApiError(0, 'Không kết nối được Sett.API'),
    );
    expect(out?.kind).toBe(SETT_API_UNAVAILABLE_KIND);
    expect(out?.kind).toBe('SETT_API_UNAVAILABLE');
    expect(out?.data).toEqual([]);
    expect(out?.notice).toContain('chưa xác định được bệnh nhân nội trú');
    expect(out?.notice).toContain('không phải không có bệnh nhân nội trú');
    expect(out?.notice).toContain('không phải dữ liệu bệnh nhân thật');
    expect(out?.notice).toContain('bật lại Sett.API');
  });

  it('không nuốt lỗi thật: HTTP 401/500, envelope 20000/40004, lỗi lạ -> null', () => {
    for (const code of [401, 403, 500, 502, 20000, 40004, 10000]) {
      expect(
        settUnavailableDegrade(new SettApiError(code, 'lỗi thật')),
        `code ${code}`,
      ).toBeNull();
    }
    expect(settUnavailableDegrade(new Error('Không kết nối được Sett.API'))).toBeNull();
    expect(settUnavailableDegrade(null)).toBeNull();
    expect(settUnavailableDegrade('SETT_API_UNAVAILABLE')).toBeNull();
  });
});

describe('dot3090 getInHosPatients thật: phân biệt down với lỗi thật', () => {
  beforeEach(() => {
    process.env.SETT_API_URL = 'http://127.0.0.1:7002';
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('fetch refused/timeout -> SettApiError code 0, helper degrade', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new TypeError('fetch failed');
      }),
    );
    const err = await mocks.actualGetInHosPatients?.('org-1').catch(
      (e: unknown) => e,
    );
    expect(err).toBeInstanceOf(SettApiError);
    expect((err as SettApiError).code).toBe(0);
    expect(settUnavailableDegrade(err)?.data).toEqual([]);
  });

  it('Sett trả dữ liệu thật -> giữ nguyên dòng', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: true,
        status: 200,
        json: async () => ({ code: 10000, msg: '', data: [row] }),
      })),
    );
    await expect(mocks.actualGetInHosPatients?.('org-1')).resolves.toEqual([
      expect.objectContaining({ zyh: '01000', cw: '01' }),
    ]);
  });

  it('HTTP 500 / envelope 20000 -> lỗi thật, helper không degrade', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({ ok: false, status: 500, json: async () => ({}) })),
    );
    const httpErr = await mocks.actualGetInHosPatients?.('org-1').catch(
      (e: unknown) => e,
    );
    expect((httpErr as SettApiError).code).toBe(500);
    expect(settUnavailableDegrade(httpErr)).toBeNull();

    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: true,
        status: 200,
        json: async () => ({ code: 20000, msg: 'Lỗi hệ thống', data: null }),
      })),
    );
    const envErr = await mocks.actualGetInHosPatients?.('org-1').catch(
      (e: unknown) => e,
    );
    expect((envErr as SettApiError).code).toBe(20000);
    expect(settUnavailableDegrade(envErr)).toBeNull();
  });
});

describe('dot3090 BFF route: degrade 200 thay 502 trần, lỗi thật vẫn 502', () => {
  beforeEach(() => {
    mocks.getInHosPatients.mockReset();
  });

  it('Sett down (code 0) -> 200 rỗng + degraded/kind/notice có dấu, total chưa xác định', async () => {
    mocks.getInHosPatients.mockRejectedValue(
      new SettApiError(0, 'Không kết nối được Sett.API'),
    );
    const { status, body } = await callRoute();
    expect(status).toBe(200);
    expect(body.ok).toBe(true);
    expect(body.data).toEqual([]);
    expect(body.total).toBeNull();
    expect(body.degraded).toBe(true);
    expect(body.kind).toBe('SETT_API_UNAVAILABLE');
    expect(String(body.notice)).toContain('chưa xác định được bệnh nhân nội trú');
    expect(body.note).toBe(body.notice);
  });

  it('dữ liệu thật -> 200 giữ nguyên, không degraded', async () => {
    mocks.getInHosPatients.mockResolvedValue([row]);
    const { status, body } = await callRoute();
    expect(status).toBe(200);
    expect(body.data).toEqual([row]);
    expect(body.total).toBe(1);
    expect(body.found).toBe(true);
    expect(body.degraded).toBeUndefined();
  });

  it('40004 rỗng thật giữ nguyên; HTTP 500/envelope lỗi vẫn 502 fail-closed', async () => {
    mocks.getInHosPatients.mockRejectedValue(
      new SettApiError(40004, 'Không tìm thấy bản ghi liên quan'),
    );
    const empty = await callRoute();
    expect(empty.status).toBe(200);
    expect(empty.body.data).toEqual([]);
    expect(empty.body.total).toBe(0);
    expect(empty.body.degraded).toBeUndefined();

    for (const code of [401, 500, 20000]) {
      mocks.getInHosPatients.mockRejectedValue(
        new SettApiError(code, 'Lỗi thật từ Sett.API'),
      );
      const { status, body } = await callRoute();
      expect(status, `code ${code}`).toBe(502);
      expect(body.ok).toBe(false);
      expect(body.degraded).toBeUndefined();
    }
  });
});

describe('dot3090 UI sơ đồ giường hiện ghi chú degrade, không Tổng 0 giả', () => {
  const root = process.cwd();
  const client = readFileSync(
    join(root, 'src/components/WardBedClient.tsx'),
    'utf8',
  );

  it('đọc degraded/kind/notice từ BFF và hiện role=note riêng, không alert đỏ', () => {
    expect(client).toContain('settNotice');
    expect(client).toContain('SETT_API_UNAVAILABLE');
    expect(client).toContain('data-testid="ward-bed-sett-notice"');
    expect(client).toContain('role="note"');
  });

  it('nhãn đếm/widget/lưới giữ Chưa xác định khi degrade', () => {
    expect(client).toContain('settUnknown');
    expect(client).toContain("'Chưa xác định tổng số bệnh nhân nội trú'");
    expect(client).toContain('Chưa xác định (Sett.API không khả dụng)');
    expect(client).toContain('data-testid="bed-grid-unavailable"');
    expect(client).not.toContain('Tổng 0 giường');
  });
});
