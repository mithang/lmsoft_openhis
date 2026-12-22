/**
 * dot-2102 (partial-fix57, residual verify96): envelope Sett code
 * backend là int (10000/40004/20000) nhưng z.number() trần nhận lẻ
 * 10000.5/vô cực (JSON 1e999) thành SettApiError mã giả — nay
 * .int() như web-sett dot-1637, sai dạng fail-closed generic code 0.
 */
import { getOutPatientRegistration, SettApiError } from '../sett-api';

const fetchMock = jest.fn();

function settResponse(code: number, data: unknown, msg = '') {
  return {
    ok: true,
    status: 200,
    json: async () => ({ code, msg, data, sub_code: null, sub_msg: null }),
  };
}

beforeEach(() => {
  fetchMock.mockReset();
  (globalThis as unknown as { fetch: unknown }).fetch = fetchMock;
});

describe('dot-2102 mobile sett code int', () => {
  it('code nguyên thật giữ nguyên (10000 OK rỗng thật, 40004 ném lỗi dot-2384)', async () => {
    fetchMock.mockResolvedValueOnce(
      settResponse(10000, { list: [], pagination: { page: 1, rows: 10, sidx: 'operatingTime', sord: '', records: 0, total: 0 } }),
    );
    await expect(getOutPatientRegistration('', 1, 10)).resolves.toEqual({
      list: [],
      pagination: { page: 1, rows: 10, sidx: 'operatingTime', sord: '', records: 0, total: 0 },
    });
    fetchMock.mockResolvedValueOnce(settResponse(40004, null, 'OrganizeId không hợp lệ'));
    await expect(getOutPatientRegistration('x', 1, 10)).rejects.toMatchObject({
      name: 'SettApiError',
      code: 40004,
    });
  });

  it('code lẻ/vô cực -> SettApiError code 0 generic, không mã giả', async () => {
    fetchMock.mockResolvedValueOnce(settResponse(10000.5, { list: [] }));
    await expect(getOutPatientRegistration('', 1, 10)).rejects.toMatchObject({
      name: 'SettApiError',
      code: 0,
    });
    fetchMock.mockResolvedValueOnce(settResponse(Infinity, null, 'Lỗi'));
    const err = await getOutPatientRegistration('', 1, 10).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(SettApiError);
    expect((err as SettApiError).code).toBe(0);
    expect((err as SettApiError).message).not.toContain('Infinity');
  });
});
