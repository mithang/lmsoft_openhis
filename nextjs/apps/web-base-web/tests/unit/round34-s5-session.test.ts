import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GET as bacSiGet } from '@/app/api/danh-muc/bac-si-theo-chuc-vu/route';
import { GET as chanDoanGet } from '@/app/api/danh-muc/chan-doan/route';
import { GET as hangMucGet } from '@/app/api/danh-muc/hang-muc-thu-phi/route';
import { GET as hangMucDetailGet } from '@/app/api/danh-muc/hang-muc-thu-phi/[sfxmCode]/route';
import { GET as nhomThuPhiGet } from '@/app/api/danh-muc/nhom-thu-phi-manage/route';
import { GET as thuocGet } from '@/app/api/danh-muc/thuoc/route';
import { GET as thuocDetailGet } from '@/app/api/danh-muc/thuoc/[ypCode]/route';
import { GET as drugFormulationsGet } from '@/app/api/drug-formulations/route';
import { GET as drugUsageGet } from '@/app/api/drug-usage/route';
import { GET as nguoiDungGet } from '@/app/api/nguoi-dung/route';
import { GET as visitNumGet } from '@/app/api/visit-num/route';
import { SESSION_COOKIE } from '@/lib/cookies';
import { createSession, destroySession, sessionCookieValue } from '@/lib/session';

/**
 * Vòng 34 slice S5 web-base-web, nền V2.2 efeccfbee — residual
 * vòng 33 S4 ghi rõ: các route danh mục inline (chan-doan,
 * thuoc(+[ypCode]), hang-muc-thu-phi(+[sfxmCode]),
 * nhom-thu-phi-manage, drug-formulations, drug-usage) và nhánh
 * 400 validation inline (bac-si-theo-chuc-vu, nguoi-dung) chưa
 * có Cache-Control no-store, chưa qua withSessionRefresh; rà
 * lại vòng này thấy thêm 401 guard của visit-num cùng họ.
 *
 * Lỗ fail-open: response dữ liệu đã xác thực (200) lẫn lỗi sau
 * guard (400/404/502) và 401 guard không khai no-store nên
 * cache trung gian/trình duyệt được phép giữ và phát lại sau
 * đăng xuất/đổi tài khoản trên máy dùng chung; cookie phiên
 * cũng không trượt theo hoạt động ở các route này. Mẫu đã chốt
 * vòng 27–33: 401 guard no-store tường minh, nhánh sau guard
 * bọc withSessionRefresh (no-store + cookie trượt throttle 60
 * giây). Upstream giả lập hoàn toàn, không đăng nhập/ghi thật.
 */

const mockManage = vi.hoisted(() => ({
  getCachedHisDiagnose: vi.fn(),
  getMedicinePage: vi.fn(),
  getMedicineByCode: vi.fn(),
  getChargeItemPage: vi.fn(),
  getChargeItemByCode: vi.fn(),
  getChargeCategory: vi.fn(),
}));
const mockBaseapi = vi.hoisted(() => ({
  getDrugFormulationUsageList: vi.fn(),
  getMediUsageList: vi.fn(),
}));
const mockLookups = vi.hoisted(() => ({
  fetchFormulationNameMap: vi.fn(),
  fetchMedicineUsageNameMap: vi.fn(),
}));

vi.mock('../../src/lib/manage-api', async (importOriginal) => {
  const mod = await importOriginal<typeof import('../../src/lib/manage-api')>();
  return { ...mod, ...mockManage };
});
vi.mock('../../src/lib/baseapi', async (importOriginal) => {
  const mod = await importOriginal<typeof import('../../src/lib/baseapi')>();
  return { ...mod, ...mockBaseapi };
});
vi.mock('../../src/lib/code-lookups-server', async (importOriginal) => {
  const mod =
    await importOriginal<typeof import('../../src/lib/code-lookups-server')>();
  return { ...mod, ...mockLookups };
});

const operator = {
  userId: 'user-r34-s5',
  userCode: 'NV34S5',
  userName: 'Người kiểm vòng 34 S5',
  organizeId: 'org-r34-s5',
  topOrganizeId: 'top-org-r34-s5',
};

let sessionId: string | null = null;

function req(path: string, cookie: string | null): NextRequest {
  return new NextRequest(`http://127.0.0.1:3538${path}`, {
    headers: cookie ? { cookie } : {},
  });
}

function liveCookie(): string {
  const created = createSession(operator);
  sessionId = created.id;
  return `${SESSION_COOKIE}=${sessionCookieValue(created.id)}`;
}

function expectNoStore(res: Response, status: number): void {
  expect(res.status).toBe(status);
  expect(res.headers.get('cache-control')).toBe('no-store');
}

beforeEach(() => {
  for (const fn of [
    ...Object.values(mockManage),
    ...Object.values(mockBaseapi),
    ...Object.values(mockLookups),
  ]) {
    fn.mockReset();
  }
  mockManage.getCachedHisDiagnose.mockResolvedValue([
    { icdCode: 'A00', icdName: 'Bệnh tả' },
  ]);
  mockManage.getMedicinePage.mockResolvedValue({ rows: [], total: 0 });
  mockManage.getMedicineByCode.mockResolvedValue({ ypCode: 'T34' });
  mockManage.getChargeItemPage.mockResolvedValue({ rows: [], total: 0 });
  mockManage.getChargeItemByCode.mockResolvedValue({ sfxmCode: 'HM34' });
  mockManage.getChargeCategory.mockResolvedValue([]);
  mockBaseapi.getDrugFormulationUsageList.mockResolvedValue([
    { jxCode: 'J34', yfCode: 'Y34', zt: '1' },
  ]);
  mockBaseapi.getMediUsageList.mockResolvedValue([
    { yfmc: 'Uống', yfCode: 'Y34', py: 'U', yplx: '1', zt: '1' },
  ]);
  mockLookups.fetchFormulationNameMap.mockResolvedValue(new Map());
  mockLookups.fetchMedicineUsageNameMap.mockResolvedValue(new Map());
});

afterEach(() => {
  vi.restoreAllMocks();
  if (sessionId) destroySession(sessionId);
  sessionId = null;
});

describe('vòng 34 S5 — route danh mục inline: mọi nhánh no-store', () => {
  it('chan-doan: 401/400/200/502 đều no-store', async () => {
    expectNoStore(await chanDoanGet(req('/api/danh-muc/chan-doan', null)), 401);
    const cookie = liveCookie();
    expectNoStore(
      await chanDoanGet(req('/api/danh-muc/chan-doan?page=0', cookie)),
      400,
    );
    expectNoStore(await chanDoanGet(req('/api/danh-muc/chan-doan', cookie)), 200);
    mockManage.getCachedHisDiagnose.mockRejectedValue(new Error('upstream'));
    expectNoStore(await chanDoanGet(req('/api/danh-muc/chan-doan', cookie)), 502);
  });

  it('thuoc: 401/400/200/502 đều no-store', async () => {
    expectNoStore(await thuocGet(req('/api/danh-muc/thuoc', null)), 401);
    const cookie = liveCookie();
    expectNoStore(
      await thuocGet(req('/api/danh-muc/thuoc?offset=-1', cookie)),
      400,
    );
    expectNoStore(await thuocGet(req('/api/danh-muc/thuoc', cookie)), 200);
    mockManage.getMedicinePage.mockRejectedValue(new Error('upstream'));
    expectNoStore(await thuocGet(req('/api/danh-muc/thuoc', cookie)), 502);
  });

  it('thuoc/[ypCode]: 401/400/404/200/502 đều no-store', async () => {
    const params = (ypCode: string) => ({ params: Promise.resolve({ ypCode }) });
    expectNoStore(
      await thuocDetailGet(req('/api/danh-muc/thuoc/T34', null), params('T34')),
      401,
    );
    const cookie = liveCookie();
    expectNoStore(
      await thuocDetailGet(req('/api/danh-muc/thuoc/%20', cookie), params(' ')),
      400,
    );
    mockManage.getMedicineByCode.mockResolvedValueOnce(null);
    expectNoStore(
      await thuocDetailGet(
        req('/api/danh-muc/thuoc/KHONG-CO', cookie),
        params('KHONG-CO'),
      ),
      404,
    );
    expectNoStore(
      await thuocDetailGet(req('/api/danh-muc/thuoc/T34', cookie), params('T34')),
      200,
    );
    mockManage.getMedicineByCode.mockRejectedValue(new Error('upstream'));
    expectNoStore(
      await thuocDetailGet(req('/api/danh-muc/thuoc/T34', cookie), params('T34')),
      502,
    );
  });

  it('hang-muc-thu-phi: 401/400/200/502 đều no-store', async () => {
    expectNoStore(
      await hangMucGet(req('/api/danh-muc/hang-muc-thu-phi', null)),
      401,
    );
    const cookie = liveCookie();
    expectNoStore(
      await hangMucGet(req('/api/danh-muc/hang-muc-thu-phi?offset=-1', cookie)),
      400,
    );
    expectNoStore(
      await hangMucGet(req('/api/danh-muc/hang-muc-thu-phi', cookie)),
      200,
    );
    mockManage.getChargeItemPage.mockRejectedValue(new Error('upstream'));
    expectNoStore(
      await hangMucGet(req('/api/danh-muc/hang-muc-thu-phi', cookie)),
      502,
    );
  });

  it('hang-muc-thu-phi/[sfxmCode]: 401/400/404/200/502 đều no-store', async () => {
    const params = (sfxmCode: string) => ({
      params: Promise.resolve({ sfxmCode }),
    });
    expectNoStore(
      await hangMucDetailGet(
        req('/api/danh-muc/hang-muc-thu-phi/HM34', null),
        params('HM34'),
      ),
      401,
    );
    const cookie = liveCookie();
    expectNoStore(
      await hangMucDetailGet(
        req('/api/danh-muc/hang-muc-thu-phi/%20', cookie),
        params(' '),
      ),
      400,
    );
    mockManage.getChargeItemByCode.mockResolvedValueOnce(null);
    expectNoStore(
      await hangMucDetailGet(
        req('/api/danh-muc/hang-muc-thu-phi/KHONG-CO', cookie),
        params('KHONG-CO'),
      ),
      404,
    );
    expectNoStore(
      await hangMucDetailGet(
        req('/api/danh-muc/hang-muc-thu-phi/HM34', cookie),
        params('HM34'),
      ),
      200,
    );
    mockManage.getChargeItemByCode.mockRejectedValue(new Error('upstream'));
    expectNoStore(
      await hangMucDetailGet(
        req('/api/danh-muc/hang-muc-thu-phi/HM34', cookie),
        params('HM34'),
      ),
      502,
    );
  });

  it('nhom-thu-phi-manage: 401/200/502 đều no-store', async () => {
    expectNoStore(
      await nhomThuPhiGet(req('/api/danh-muc/nhom-thu-phi-manage', null)),
      401,
    );
    const cookie = liveCookie();
    expectNoStore(
      await nhomThuPhiGet(req('/api/danh-muc/nhom-thu-phi-manage', cookie)),
      200,
    );
    mockManage.getChargeCategory.mockRejectedValue(new Error('upstream'));
    expectNoStore(
      await nhomThuPhiGet(req('/api/danh-muc/nhom-thu-phi-manage', cookie)),
      502,
    );
  });

  it('drug-formulations: 401/200/502 đều no-store', async () => {
    expectNoStore(await drugFormulationsGet(req('/api/drug-formulations', null)), 401);
    const cookie = liveCookie();
    expectNoStore(
      await drugFormulationsGet(req('/api/drug-formulations', cookie)),
      200,
    );
    mockBaseapi.getDrugFormulationUsageList.mockRejectedValue(
      new Error('upstream'),
    );
    expectNoStore(
      await drugFormulationsGet(req('/api/drug-formulations', cookie)),
      502,
    );
  });

  it('drug-usage: 401/400/200/502 đều no-store', async () => {
    expectNoStore(await drugUsageGet(req('/api/drug-usage', null)), 401);
    const cookie = liveCookie();
    expectNoStore(await drugUsageGet(req('/api/drug-usage?page=0', cookie)), 400);
    expectNoStore(await drugUsageGet(req('/api/drug-usage', cookie)), 200);
    mockBaseapi.getMediUsageList.mockRejectedValue(new Error('upstream'));
    expectNoStore(await drugUsageGet(req('/api/drug-usage', cookie)), 502);
  });
});

describe('vòng 34 S5 — nhánh inline còn lại cùng họ', () => {
  it('bac-si-theo-chuc-vu 400 validation và nguoi-dung 400 validation đều no-store', async () => {
    const cookie = liveCookie();
    expectNoStore(
      await bacSiGet(
        req(`/api/danh-muc/bac-si-theo-chuc-vu?dutyCode=${'x'.repeat(201)}`, cookie),
      ),
      400,
    );
    expectNoStore(await nguoiDungGet(req('/api/nguoi-dung?limit=0', cookie)), 400);
  });

  it('visit-num 401 guard no-store, không phát cookie', async () => {
    const res = await visitNumGet(req('/api/visit-num', null));
    expectNoStore(res, 401);
    expect(res.headers.get('set-cookie')).toBeNull();
  });

  it('phiên sống qua throttle 60 giây: route inline phát lại Set-Cookie trượt', async () => {
    const cookie = liveCookie();
    const realNow = Date.now();
    vi.spyOn(Date, 'now').mockReturnValue(realNow + 61_000);
    const res = await thuocGet(req('/api/danh-muc/thuoc', cookie));
    expectNoStore(res, 200);
    expect(res.headers.get('set-cookie') ?? '').toContain(`${SESSION_COOKIE}=`);
  });
});
