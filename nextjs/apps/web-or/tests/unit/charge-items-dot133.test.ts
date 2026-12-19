import { describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { ApiError } from '@his-next/api-client';
import {
  normalizeChargeItem,
  resolveChargeOrganizeId,
} from '@/lib/charge-items';
import {
  buildChargeItemPageQuery,
  DEMO_ORGANIZE_ID,
  mzzybzLabel,
  pageOffset,
  parsePageParams,
  toCatalogPage,
} from '@/lib/manage-api';
import { createSession, SESSION_COOKIE } from '@/lib/session';
import { GET } from '@/app/api/mau-phi/route';

/**
 * dot-133 — unit test danh mục hạng mục phí OR /mau-phi (#146,
 * GetChargeItemPage). Fixture = dòng thật probe-gate dot-133
 * (total 23949; keyword "门诊" → 72). Không token/secret.
 */

const rawRows = [
  {
    sfxmId: 1, sfxmCode: '20243326', sfxmmc: '下肢体感诱发电位检查', sfdlCode: '04',
    dw: '单肢', dj: 40.5, zfbl: 1.0, zfxz: '4', mzzybz: '0', dllx: 'Hang muc chan doan dieu tri',
  },
  {
    sfxmId: 2, sfxmCode: '20240613', sfxmmc: '门诊手册', sfdlCode: '04',
    dw: '次', dj: 1.0, zfbl: 1.0, zfxz: '4', mzzybz: '0', dllx: 'Xet nghiem',
  },
];

const mockFetch = vi.hoisted(() => vi.fn());
vi.mock('@/lib/manage-api', async (importOriginal) => {
  const mod = await importOriginal<typeof import('@/lib/manage-api')>();
  return { ...mod, getChargeItemPage: mockFetch };
});

describe('normalizeChargeItem / mzzybzLabel', () => {
  it('map đúng field SysChargeItemVO → ChargeItemRow, nhãn ngoại/nội trú', () => {
    expect(normalizeChargeItem(rawRows[0] as never)).toEqual({
      id: 1, code: '20243326', name: '下肢体感诱发电位检查', categoryCode: '04',
      categoryName: 'Hang muc chan doan dieu tri', unit: '单肢', price: 40.5,
      selfPayRatio: 1.0, selfPayKind: '4', scopeLabel: 'Chung (ngoại + nội trú)',
    });
  });

  it('field lạ bị loại, rỗng → null, mzzybz lạ giữ mã gốc', () => {
    const r = normalizeChargeItem({ sfxmCode: ' 20240613 ', sfxmmc: '  ', mzzybz: '9', extra: 'x' } as never);
    expect(r.code).toBe('20240613');
    expect(r.name).toBeNull();
    expect(r.price).toBeNull();
    expect(r.scopeLabel).toBe('Mã 9 (chưa xác minh ý nghĩa)');
    expect(r).not.toHaveProperty('extra');
    expect(mzzybzLabel('1')).toBe('Ngoại trú');
    expect(mzzybzLabel('2')).toBe('Nội trú');
    expect(mzzybzLabel(null)).toBe('—'); // dot-1424
  });
});

describe('parsePageParams / pageOffset / toCatalogPage / buildChargeItemPageQuery', () => {
  it('mặc định page 1 pageSize 20; offset đúng', () => {
    expect(parsePageParams(new URLSearchParams(''))).toEqual({ page: 1, pageSize: 20 });
    expect(parsePageParams(new URLSearchParams('page=3&pageSize=5'))).toEqual({ page: 3, pageSize: 5 });
    expect(pageOffset(3, 5)).toBe(10);
  });

  it('page/pageSize sai → throw (BFF 400)', () => {
    expect(() => parsePageParams(new URLSearchParams('page=0'))).toThrow();
    expect(() => parsePageParams(new URLSearchParams('pageSize=101'))).toThrow();
    expect(() => parsePageParams(new URLSearchParams('page=abc'))).toThrow();
  });

  it('toCatalogPage totalPages ≥ 1 kể cả total 0', () => {
    expect(toCatalogPage([], 0, 1, 20).totalPages).toBe(1);
    expect(toCatalogPage(rawRows, 23949, 1, 20).totalPages).toBe(1198);
  });

  it('buildChargeItemPageQuery: keyword rỗng bỏ queryParams.keyword, có keyword giữ nguyên', () => {
    expect(buildChargeItemPageQuery('  ', 1, 20)).toEqual({ offset: 0, limit: 20, queryParams: {} });
    expect(buildChargeItemPageQuery(' 门诊 ', 2, 20)).toEqual({
      offset: 20, limit: 20, queryParams: { keyword: '门诊' },
    });
  });
});

describe('resolveChargeOrganizeId', () => {
  it('ưu tiên topOrganizeId, thiếu → organizeId, thiếu cả hai → rỗng fail-closed (dot-1750)', () => {
    expect(resolveChargeOrganizeId({ topOrganizeId: 'org-a', organizeId: 'org-b' } as never)).toBe('org-a');
    expect(resolveChargeOrganizeId({ topOrganizeId: ' ', organizeId: 'org-b' } as never)).toBe('org-b');
    expect(resolveChargeOrganizeId({} as never)).toBe('');
  });
});

describe('GET /api/mau-phi', () => {
  it('no-cookie → 401, không gọi upstream', async () => {
    const callsBefore = mockFetch.mock.calls.length;
    const res = await GET(new NextRequest('http://127.0.0.1/api/mau-phi'));
    expect(res.status).toBe(401);
    expect(mockFetch.mock.calls.length).toBe(callsBefore);
  });

  it('đã login → 200 chuẩn shape, keyword/page truyền xuống đúng envelope opts', async () => {
    mockFetch.mockResolvedValue({ rows: rawRows, total: 23949, page: 1, pageSize: 20, totalPages: 1198 });
    const { id } = createSession({ userCode: '000000', topOrganizeId: DEMO_ORGANIZE_ID } as never);
    const req = new NextRequest('http://127.0.0.1/api/mau-phi?keyword=%E9%97%A8%E8%AF%8A&page=1&pageSize=20', {
      headers: { cookie: `${SESSION_COOKIE}=${id}` },
    });
    const res = await GET(req);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body).toMatchObject({ ok: true, total: 23949, page: 1, pageSize: 20, totalPages: 1198, found: true });
    expect(body.data[0].code).toBe('20243326');
    expect(body.source.endpoint).toBe('api/BaseData/GetChargeItemPage');
    expect(mockFetch).toHaveBeenCalledWith(DEMO_ORGANIZE_ID, { keyword: '门诊', page: 1, pageSize: 20 });
  });

  it('page sai → 400; keyword quá dài → 400', async () => {
    const { id } = createSession({ userCode: '000000' } as never);
    const headers = { cookie: `${SESSION_COOKIE}=${id}` };
    expect((await GET(new NextRequest('http://127.0.0.1/api/mau-phi?page=0', { headers }))).status).toBe(400);
    expect(
      (await GET(new NextRequest(`http://127.0.0.1/api/mau-phi?keyword=${'x'.repeat(101)}`, { headers }))).status,
    ).toBe(400);
  });

  it('upstream lỗi 500 → 502', async () => {
    const { id } = createSession({ userCode: '000000' } as never);
    const req = new NextRequest('http://127.0.0.1/api/mau-phi', {
      headers: { cookie: `${SESSION_COOKIE}=${id}` },
    });
    mockFetch.mockRejectedValue(new ApiError('HTTP 500', { code: 'HTTP_500', status: 500 }));
    const res = await GET(req);
    expect(res.status).toBe(502);
  });
});
