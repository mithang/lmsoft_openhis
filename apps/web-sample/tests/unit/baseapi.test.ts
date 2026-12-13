/**
 * Unit test BFF login + danh mục thuốc (web-sample).
 *
 * - fetch tới BaseAPI được MOCK hoàn toàn — KHÔNG gọi live, KHÔNG dùng mật khẩu thật.
 * - Mọi dữ liệu dưới đây là FIXTURE GIẢ LẬP viết tay cho test (tên có hậu tố
 *   "fixture"), KHÔNG phải dữ liệu production / demo thật.
 * - Mật khẩu fixture được sinh ngẫu nhiên mỗi lần chạy (randomUUID) — không có
 *   literal mật khẩu hay MD5 nào trong file này; MD5 kỳ vọng được tính bằng
 *   node:crypto ngay trong test.
 */
import { createHash, randomUUID } from 'node:crypto';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { checkPwd, getDrugFormulationUsageList, getMediUsageList } from '@/lib/baseapi';

function mockFetchJson(body: unknown, ok = true, status = 200) {
  const fn = vi.fn().mockResolvedValue({ ok, status, json: async () => body });
  vi.stubGlobal('fetch', fn);
  return fn;
}

function busResult(data: unknown, code = 10000, msg = 'Thành công') {
  return { httpStatus: 200, message: 'ok', busData: { code, msg, data } };
}

const fixtureUser = {
  id: 'fixture-user-id-001',
  topOrganizeId: 'fixture-org-001',
  account: 'fixture-user',
  languageType: 'vi-VN',
  locked: false,
  zt: '1',
};

const fixtureDrugUsage = [
  {
    yfId: 'fixture-yf-001',
    yfCode: 'YF-FIX-01',
    yfmc: 'Uống trước ăn (fixture)',
    py: 'UTAT',
    px: 1,
    yplx: '1',
    zt: '1',
  },
  {
    yfId: 'fixture-yf-002',
    yfCode: 'YF-FIX-02',
    yfmc: 'Ngày 2 lần (fixture)',
    py: 'N2L',
    px: 2,
    yplx: '1',
    zt: '1',
  },
];

const fixtureFormulations = [
  { jxCode: 'JX-FIX-01', yfCode: 'YF-FIX-01', zt: '1' },
  { jxCode: 'JX-FIX-02', yfCode: 'YF-FIX-02', zt: '1' },
];

beforeAll(() => {
  // BaseAPI URL giả — fetch đã mock nên không bao giờ gọi ra ngoài.
  process.env.BASE_API_URL = 'http://127.0.0.1:7001';
  process.env.BASE_API_APP_ID = 'HIS.BaseAPI';
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('checkPwd — BFF login qua BaseAPI CheckPwd (mock fetch)', () => {
  it('thành công: trả về user đã parse, password gửi đi là MD5 hex 32 ký tự', async () => {
    const fixturePassword = randomUUID();
    const expectedMd5 = createHash('md5').update(fixturePassword, 'utf8').digest('hex');
    const fetchMock = mockFetchJson(busResult(fixtureUser));

    const user = await checkPwd('fixture-user', fixturePassword);

    expect(user.id).toBe('fixture-user-id-001');
    expect(user.account).toBe('fixture-user');
    expect(user.topOrganizeId).toBe('fixture-org-001');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, { body: string }];
    expect(url).toContain('/api/login/CheckPwd');
    const sent = JSON.parse(init.body) as { AppId: string; Timestamp: string; Data: { Username: string; Password: string } };
    expect(sent.AppId).toBe('HIS.BaseAPI');
    expect(Number.isNaN(Date.parse(sent.Timestamp))).toBe(false);
    expect(sent.Data.Username).toBe('fixture-user');
    expect(sent.Data.Password).toMatch(/^[0-9a-f]{32}$/);
    expect(sent.Data.Password).toBe(expectedMd5);
    expect(sent.Data.Password).not.toBe(fixturePassword);
  });

  it('thất bại nghiệp vụ (code != 10000): ném ApiError với đúng thông điệp .NET', async () => {
    mockFetchJson(busResult(null, 20000, 'Mật khẩu không đúng, vui lòng nhập lại'));
    await expect(checkPwd('fixture-user', randomUUID())).rejects.toThrow('Mật khẩu không đúng');
  });

  it('wrapper HTTP 200 nhưng httpStatus 401: ném ApiError, không trả user', async () => {
    mockFetchJson({ HttpStatus: 401, Message: 'Xác thực token thất bại', BusData: null });
    await expect(checkPwd('fixture-user', randomUUID())).rejects.toThrow('Xác thực token thất bại');
  });
});

describe('getMediUsageList — cách dùng thuốc {code,msg,data}', () => {
  it('parse đúng mảng dữ liệu + map field (yfCode/yfmc/py/yplx)', async () => {
    const fetchMock = mockFetchJson(busResult(fixtureDrugUsage));
    const rows = await getMediUsageList();
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({ yfId: 'fixture-yf-001', yfCode: 'YF-FIX-01', yfmc: 'Uống trước ăn (fixture)', py: 'UTAT', yplx: '1' });
    expect(rows[1]?.yfmc).toBe('Ngày 2 lần (fixture)');
    const [url] = fetchMock.mock.calls[0] as [string, unknown];
    expect(url).toContain('/api/system/GetMediUsageList');
  });

  it('dữ liệu rỗng: trả về mảng rỗng, không crash', async () => {
    mockFetchJson(busResult([]));
    await expect(getMediUsageList()).resolves.toEqual([]);
  });

  it('lỗi nghiệp vụ: ném ApiError thay vì trả mảng', async () => {
    mockFetchJson(busResult(null, 20000, 'Lỗi hệ thống, vui lòng thử lại sau'));
    await expect(getMediUsageList()).rejects.toThrow('Lỗi hệ thống');
  });

  it('schema sai (thiếu field bắt buộc): ném lỗi định dạng, không trả dữ liệu dở', async () => {
    mockFetchJson(busResult([{ yfCode: 'YF-FIX-99' }]));
    await expect(getMediUsageList()).rejects.toThrow('không đúng định dạng');
  });
});

describe('getDrugFormulationUsageList — dạng bào chế ↔ cách dùng', () => {
  it('parse đúng mảng {jxCode, yfCode, zt}', async () => {
    const fetchMock = mockFetchJson(busResult(fixtureFormulations));
    const rows = await getDrugFormulationUsageList();
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({ jxCode: 'JX-FIX-01', yfCode: 'YF-FIX-01' });
    const [url] = fetchMock.mock.calls[0] as [string, unknown];
    expect(url).toContain('/api/system/GetDrugFormulationUsageList');
  });

  it('dữ liệu rỗng: trả về mảng rỗng', async () => {
    mockFetchJson(busResult([]));
    await expect(getDrugFormulationUsageList()).resolves.toEqual([]);
  });

  it('lỗi nghiệp vụ: ném ApiError', async () => {
    mockFetchJson(busResult(null, 20000, 'Lỗi hệ thống, vui lòng thử lại sau'));
    await expect(getDrugFormulationUsageList()).rejects.toThrow('Lỗi hệ thống');
  });
});
