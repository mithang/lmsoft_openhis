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
import { baseBffPost } from '@/lib/base-bff';
import { SESSION_COOKIE } from '@/lib/cookies';
import { createSession, destroySession, sessionCookieValue } from '@/lib/session';

/**
 * Vòng 34 slice S1 web-base-web, nền V2.2 efeccfbee — residual
 * vòng 33 S4: builder catalog/users đã no-store, nhưng các route
 * GET trả JSON trực tiếp (thuốc/hạng mục thu phí/chẩn đoán/nhóm
 * thu phí Manage/dạng bào chế/cách dùng) chưa qua
 * withSessionRefresh nên response dữ liệu đã xác thực không có
 * Cache-Control no-store và cookie phiên không trượt theo hoạt
 * động; 401 guard của chúng (và visit-num) cũng thiếu no-store,
 * 400 inline của bác-sĩ-theo-chức-vụ/người-dùng tương tự. Cache
 * trình duyệt/trung gian có thể giữ và phát lại sau đăng xuất/đổi
 * tài khoản trên máy dùng chung. Upstream giả lập hoàn toàn.
 */

const mockManage = vi.hoisted(() => ({
  getMedicinePage: vi.fn(),
  getMedicineByCode: vi.fn(),
  getChargeItemPage: vi.fn(),
  getChargeItemByCode: vi.fn(),
  getChargeCategory: vi.fn(),
  getCachedHisDiagnose: vi.fn(),
}));
const mockBaseapi = vi.hoisted(() => ({
  getMediUsageList: vi.fn(),
  getDrugFormulationUsageList: vi.fn(),
}));
const mockLookups = vi.hoisted(() => ({
  fetchMedicineUsageNameMap: vi.fn(),
  fetchFormulationNameMap: vi.fn(),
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
  const mod = await importOriginal<typeof import('../../src/lib/code-lookups-server')>();
  return { ...mod, ...mockLookups };
});

const operator = {
  userId: 'user-r34-s1',
  userCode: 'NV34S1',
  userName: 'Người kiểm vòng 34 S1',
  organizeId: 'org-r34-s1',
  topOrganizeId: 'top-org-r34-s1',
};

let sessionId: string | null = null;

function req(path: string, cookie: string | null) {
  return new NextRequest(`http://127.0.0.1:3538${path}`, {
    headers: cookie ? { cookie } : {},
  });
}

function liveCookie(): string {
  const created = createSession(operator);
  sessionId = created.id;
  return `${SESSION_COOKIE}=${sessionCookieValue(created.id)}`;
}

function expectNoStore(res: Response, status: number) {
  expect(res.status).toBe(status);
  expect(res.headers.get('cache-control')).toBe('no-store');
}

beforeEach(() => {
  for (const fn of Object.values(mockManage)) fn.mockReset();
  for (const fn of Object.values(mockBaseapi)) fn.mockReset();
  for (const fn of Object.values(mockLookups)) fn.mockReset();
  mockManage.getMedicinePage.mockResolvedValue({ rows: [{ ypCode: 'TH01' }], total: 1 });
  mockManage.getMedicineByCode.mockResolvedValue({ ypCode: 'TH01' });
  mockManage.getChargeItemPage.mockResolvedValue({ rows: [{ sfxmCode: 'HM01' }], total: 1 });
  mockManage.getChargeItemByCode.mockResolvedValue({ sfxmCode: 'HM01' });
  mockManage.getChargeCategory.mockResolvedValue([{ dlCode: '04' }]);
  mockManage.getCachedHisDiagnose.mockResolvedValue([{ icdCode: 'A00', icdName: 'Bệnh tả' }]);
  mockBaseapi.getMediUsageList.mockResolvedValue([
    { yfmc: 'Uống', yfCode: 'UO', py: 'uong', yplx: '1', zt: '1' },
  ]);
  mockBaseapi.getDrugFormulationUsageList.mockResolvedValue([
    { jxCode: 'VN', yfCode: 'UO', zt: '1' },
  ]);
  mockLookups.fetchMedicineUsageNameMap.mockResolvedValue(new Map());
  mockLookups.fetchFormulationNameMap.mockResolvedValue(new Map());
});

afterEach(() => {
  vi.restoreAllMocks();
  if (sessionId) destroySession(sessionId);
  sessionId = null;
});

describe('vòng 34 S1 — route JSON trực tiếp: 401 guard no-store', () => {
  it('không phiên: mọi route 401 + no-store, không gọi upstream', async () => {
    expectNoStore(await thuocGet(req('/api/danh-muc/thuoc', null)), 401);
    expectNoStore(
      await thuocDetailGet(req('/api/danh-muc/thuoc/TH01', null), {
        params: Promise.resolve({ ypCode: 'TH01' }),
      }),
      401,
    );
    expectNoStore(await hangMucGet(req('/api/danh-muc/hang-muc-thu-phi', null)), 401);
    expectNoStore(
      await hangMucDetailGet(req('/api/danh-muc/hang-muc-thu-phi/HM01', null), {
        params: Promise.resolve({ sfxmCode: 'HM01' }),
      }),
      401,
    );
    expectNoStore(await chanDoanGet(req('/api/danh-muc/chan-doan', null)), 401);
    expectNoStore(await nhomThuPhiGet(req('/api/danh-muc/nhom-thu-phi-manage', null)), 401);
    expectNoStore(await drugFormulationsGet(req('/api/drug-formulations', null)), 401);
    expectNoStore(await drugUsageGet(req('/api/drug-usage', null)), 401);
    expectNoStore(await visitNumGet(req('/api/visit-num', null)), 401);
    expect(mockManage.getMedicinePage).not.toHaveBeenCalled();
    expect(mockBaseapi.getMediUsageList).not.toHaveBeenCalled();
  });
});

describe('vòng 34 S1 — phiên sống: 200 qua withSessionRefresh', () => {
  it('thành công mọi route JSON trực tiếp: 200 + no-store', async () => {
    const cookie = liveCookie();
    expectNoStore(await thuocGet(req('/api/danh-muc/thuoc', cookie)), 200);
    expectNoStore(
      await thuocDetailGet(req('/api/danh-muc/thuoc/TH01', cookie), {
        params: Promise.resolve({ ypCode: 'TH01' }),
      }),
      200,
    );
    expectNoStore(await hangMucGet(req('/api/danh-muc/hang-muc-thu-phi', cookie)), 200);
    expectNoStore(
      await hangMucDetailGet(req('/api/danh-muc/hang-muc-thu-phi/HM01', cookie), {
        params: Promise.resolve({ sfxmCode: 'HM01' }),
      }),
      200,
    );
    expectNoStore(await chanDoanGet(req('/api/danh-muc/chan-doan', cookie)), 200);
    expectNoStore(await nhomThuPhiGet(req('/api/danh-muc/nhom-thu-phi-manage', cookie)), 200);
    expectNoStore(await drugFormulationsGet(req('/api/drug-formulations', cookie)), 200);
    expectNoStore(await drugUsageGet(req('/api/drug-usage', cookie)), 200);
  });

  it('qua throttle 60 giây: phát lại Set-Cookie trượt + no-store', async () => {
    const cookie = liveCookie();
    const realNow = Date.now();
    vi.spyOn(Date, 'now').mockReturnValue(realNow + 61_000);
    const res = await thuocGet(req('/api/danh-muc/thuoc', cookie));
    expectNoStore(res, 200);
    expect(res.headers.get('set-cookie') ?? '').toContain(`${SESSION_COOKIE}=`);
  });
});

describe('vòng 34 S1 — nhánh lỗi sau guard vẫn no-store', () => {
  it('400 tham số/mã trống + 404 chi tiết: no-store', async () => {
    const cookie = liveCookie();
    expectNoStore(await thuocGet(req('/api/danh-muc/thuoc?offset=-1', cookie)), 400);
    expectNoStore(await hangMucGet(req('/api/danh-muc/hang-muc-thu-phi?limit=0', cookie)), 400);
    expectNoStore(await chanDoanGet(req('/api/danh-muc/chan-doan?page=0', cookie)), 400);
    expectNoStore(await drugUsageGet(req('/api/drug-usage?rows=0', cookie)), 400);
    expectNoStore(
      await bacSiGet(req(`/api/danh-muc/bac-si-theo-chuc-vu?dutyCode=${'x'.repeat(201)}`, cookie)),
      400,
    );
    expectNoStore(await nguoiDungGet(req('/api/nguoi-dung?limit=0', cookie)), 400);
    expectNoStore(
      await thuocDetailGet(req('/api/danh-muc/thuoc/%20', cookie), {
        params: Promise.resolve({ ypCode: ' ' }),
      }),
      400,
    );
    mockManage.getMedicineByCode.mockResolvedValue(null);
    expectNoStore(
      await thuocDetailGet(req('/api/danh-muc/thuoc/KHONG-CO', cookie), {
        params: Promise.resolve({ ypCode: 'KHONG-CO' }),
      }),
      404,
    );
    mockManage.getChargeItemByCode.mockResolvedValue(null);
    expectNoStore(
      await hangMucDetailGet(req('/api/danh-muc/hang-muc-thu-phi/KHONG-CO', cookie), {
        params: Promise.resolve({ sfxmCode: 'KHONG-CO' }),
      }),
      404,
    );
  });

  it('502 upstream lỗi: no-store', async () => {
    const cookie = liveCookie();
    mockManage.getMedicinePage.mockRejectedValue(new Error('upstream down'));
    expectNoStore(await thuocGet(req('/api/danh-muc/thuoc', cookie)), 502);
    mockBaseapi.getMediUsageList.mockRejectedValue(new Error('upstream down'));
    expectNoStore(await drugUsageGet(req('/api/drug-usage', cookie)), 502);
    mockBaseapi.getDrugFormulationUsageList.mockRejectedValue(new Error('upstream down'));
    expectNoStore(await drugFormulationsGet(req('/api/drug-formulations', cookie)), 502);
  });

  it('baseBffPost: body hỏng/không phải đối tượng sau guard: 400 + no-store', async () => {
    const cookie = liveCookie();
    const badJson = new NextRequest('http://127.0.0.1:3538/api/base', {
      method: 'POST',
      headers: { cookie, 'content-type': 'application/json' },
      body: '{hong',
    });
    expectNoStore(await baseBffPost(badJson), 400);
    const notObject = new NextRequest('http://127.0.0.1:3538/api/base', {
      method: 'POST',
      headers: { cookie, 'content-type': 'application/json' },
      body: '[1,2]',
    });
    expectNoStore(await baseBffPost(notObject), 400);
  });
});
