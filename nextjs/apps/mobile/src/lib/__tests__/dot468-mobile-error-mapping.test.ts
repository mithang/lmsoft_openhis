/**
 * dot-468 — khóa error/status mapping mobile: không báo thành công/rỗng giả,
 * lỗi hiển thị tiếng Việt, giữ msg/sub_msg/sub_code nghiệp vụ.
 * Fetch mock hoàn toàn — không gọi máy chủ thật, không login thật.
 * CHƯA CHẠY ở vòng dot-468 (cổng build/unit đang có verifier khác) — queued.
 */
import { assertVerifiedIdentity, checkPwd, getMediUsageList } from '../base-api';
import {
  getOutPatientRegistration,
  lookupPatient,
  settEnvelopeErrorMessage,
  SettApiError,
} from '../sett-api';
import { getIdentity, SESSION_KEY, type SessionStorage } from '../session';

const fetchMock = jest.fn();

beforeEach(() => {
  fetchMock.mockReset();
  (globalThis as unknown as { fetch: unknown }).fetch = fetchMock;
});

function settResponse(code: number, data: unknown, extra: Record<string, unknown> = {}) {
  return {
    ok: true,
    status: 200,
    json: async () => ({ code, msg: '', data, sub_code: null, sub_msg: null, ...extra }),
  };
}

describe('dot-468 Sett envelope error mapping', () => {
  it('msg nghiệp vụ giữ nguyên (đã trim); msg rỗng thì giữ sub_msg', () => {
    expect(settEnvelopeErrorMessage({ code: 20000, msg: '  Lỗi máy chủ  ' })).toBe('Lỗi máy chủ');
    expect(
      settEnvelopeErrorMessage({ code: 20000, msg: '   ', sub_msg: 'Chi tiết nghiệp vụ' }),
    ).toBe('Chi tiết nghiệp vụ');
  });

  it('sub_msg JSON phân trang không lọt ra UI; giữ sub_code rồi generic kèm mã', () => {
    expect(
      settEnvelopeErrorMessage({
        code: 20000,
        msg: '',
        sub_msg: '{"page":1,"records":0}',
        sub_code: 'SETT_X',
      }),
    ).toContain('SETT_X');
    expect(settEnvelopeErrorMessage({ code: 20000, msg: null })).toContain('mã 20000');
  });

  it('code lỗi + msg rỗng + sub_msg chi tiết -> ném SettApiError mang sub_msg', async () => {
    fetchMock.mockResolvedValueOnce(
      settResponse(20000, null, { msg: ' ', sub_msg: 'Không xử lý được yêu cầu' }),
    );
    await expect(getOutPatientRegistration('', 1, 10)).rejects.toThrow('Không xử lý được yêu cầu');
  });

  it('HTTP lỗi kèm envelope -> giữ sub_msg, code là HTTP status', async () => {
    fetchMock.mockResolvedValueOnce({
      ok: false,
      status: 500,
      json: async () => ({ code: 20000, msg: '', data: null, sub_code: null, sub_msg: 'Máy chủ bận' }),
    });
    const err = await getOutPatientRegistration('', 1, 10).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(SettApiError);
    expect((err as SettApiError).code).toBe(500);
    expect((err as Error).message).toBe('Máy chủ bận');
  });

  it('code 10000 nhưng data null sai schema -> lỗi tiếng Việt, không rỗng giả, không ZodError', async () => {
    fetchMock.mockResolvedValueOnce(settResponse(10000, null));
    const err = await getOutPatientRegistration('', 1, 10).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(SettApiError);
    expect((err as Error).message).toContain('không đúng định dạng');
    expect((err as Error).message).not.toMatch(/invalid_type|expected/i);
  });

  it('envelope sai định dạng / body không phải JSON -> lỗi tiếng Việt', async () => {
    fetchMock.mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ nope: 1 }) });
    await expect(getOutPatientRegistration('', 1, 10)).rejects.toThrow('không đúng định dạng');
    fetchMock.mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => {
        throw new SyntaxError('Unexpected token < in JSON');
      },
    });
    await expect(getOutPatientRegistration('', 1, 10)).rejects.toThrow('không đúng định dạng');
  });
});

describe('dot-468 lookupPatient không nuốt lỗi thành rỗng', () => {
  it('một phần lỗi + phần còn lại rỗng -> allFailed (không kết luận không tìm thấy)', async () => {
    fetchMock
      .mockRejectedValueOnce(new Error('network down'))
      .mockResolvedValueOnce(settResponse(40004, null, { msg: 'Không tìm thấy' }))
      .mockResolvedValueOnce(settResponse(40004, null, { msg: 'Không tìm thấy' }));
    const out = await lookupPatient('org-1', '10000');
    expect(out.allFailed).toBe(true);
    expect(out.partialFailed).toBe(false);
    expect(out.records).toEqual([]);
  });

  it('một phần lỗi nhưng có hồ sơ thật -> partialFailed để UI cảnh báo chưa đầy đủ', async () => {
    fetchMock
      .mockRejectedValueOnce(new Error('network down'))
      .mockResolvedValueOnce(settResponse(10000, [{ mzh: 'M1', kh: '10000', xm: 'BN' }]))
      .mockResolvedValueOnce(settResponse(40004, null, { msg: 'Không tìm thấy' }))
      // Pha 2 tra số chờ theo mzh: rỗng thật.
      .mockResolvedValueOnce(settResponse(40004, null, { msg: 'Không tìm thấy' }));
    const out = await lookupPatient('org-1', '10000');
    expect(out.allFailed).toBe(false);
    expect(out.partialFailed).toBe(true);
    expect(out.records).toHaveLength(1);
  });
});

describe('dot-468 BaseAPI không báo thành công giả', () => {
  it('assertVerifiedIdentity chặn danh tính rỗng/thiếu', () => {
    expect(() => assertVerifiedIdentity(null)).toThrow('không xác nhận danh tính');
    expect(() =>
      assertVerifiedIdentity({ id: ' ', account: '000000', topOrganizeId: 'org-1' }),
    ).toThrow('không xác nhận danh tính');
    expect(
      assertVerifiedIdentity({ id: 'u-1', account: '000000', topOrganizeId: 'org-1' }).account,
    ).toBe('000000');
  });

  it('CheckPwd code 10000 nhưng id rỗng -> đăng nhập thất bại tiếng Việt', async () => {
    fetchMock.mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({
        httpStatus: 200,
        message: '',
        busData: {
          code: 10000,
          msg: '',
          data: { id: '', account: '000000', topOrganizeId: 'org-1' },
        },
      }),
    });
    await expect(checkPwd('000000', 'mat-khau-gia-trong-test')).rejects.toThrow(
      'không xác nhận danh tính',
    );
  });

  it('code 10000 nhưng data null -> lỗi định dạng, không phải danh sách rỗng', async () => {
    fetchMock.mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({
        httpStatus: 200,
        message: '',
        busData: { code: 10000, msg: '', data: null },
      }),
    });
    await expect(getMediUsageList()).rejects.toThrow('không đúng định dạng');
  });

  it('HTTP 500 -> message tiếng Việt kèm mã, giữ code HTTP_500', async () => {
    const http500 = { ok: false, status: 500, json: async () => ({}) };
    fetchMock.mockResolvedValueOnce(http500).mockResolvedValueOnce(http500);
    const err = await getMediUsageList().catch((e: unknown) => e);
    expect((err as Error).message).toContain('Máy chủ phản hồi lỗi (mã 500)');
    expect((err as { code?: unknown }).code).toBe('HTTP_500');
  });
});

describe('dot-468 phiên lưu rỗng không qua gate', () => {
  it('userId/account/topOrganizeId rỗng -> null như chưa đăng nhập', async () => {
    const map = new Map<string, string>([
      [SESSION_KEY, JSON.stringify({ userId: ' ', account: '', topOrganizeId: 'org-1' })],
    ]);
    const storage: SessionStorage = {
      getItemAsync: (key) => Promise.resolve(map.get(key) ?? null),
      setItemAsync: (key, value) => {
        map.set(key, value);
        return Promise.resolve();
      },
      deleteItemAsync: (key) => {
        map.delete(key);
        return Promise.resolve();
      },
    };
    expect(await getIdentity(storage)).toBeNull();
  });
});
