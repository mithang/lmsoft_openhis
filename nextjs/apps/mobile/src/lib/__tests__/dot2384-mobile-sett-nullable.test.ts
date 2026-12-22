/**
 * dot-2384 partial-fix336 (verify381) — residual nullable/fake-empty của
 * sett-api mobile, đối chiếu trực tiếp Sett.API .NET:
 *
 * - PatientQueryService.Query: rỗng thật là code 10000
 *   data={list:[], pagination:{page,rows,sidx,sord,records,total}} —
 *   Fail (40004) chỉ là validation/cấu hình (req rỗng, OrganizeId
 *   thiếu/sai, ksCode/ysgh/mjzbz/jiuzhenbz/sidx/sord sai). Mobile cũ
 *   nuốt mọi 40004 thành {list:[], pagination:null} = hàng đợi rỗng giả
 *   khi cấu hình sai; pagination nullable/optional/thiếu field cũng
 *   lệch spec (service luôn dựng object đủ 6 field, page/rows đã clamp
 *   >= 1, records/total int >= 0).
 * - BookingService.Dispatch: cổng thiếu OrganizeId/methodcode trả
 *   40004 + sub_code GATEWAY_PARAM_REQUIRED — khác rỗng thật
 *   (ResponseBaseOld.Fail mặc định sub_code SETT_FAIL). Mobile cũ bỏ
 *   sub_code, nuốt cả lỗi cổng thành [] (web-sett đã sửa dot-469 bằng
 *   isSettNotFound, mobile chưa có).
 * - PatientAnonService.OutpatRegRecord / BookingService Y028/Y029:
 *   thiếu mã bắt buộc (kh+mzh đều trống / mzh trống / PresId trống)
 *   là Fail validation, không phải rỗng thật — guard tại lib như
 *   getOrderQuery/getOrderDetailQuery đã làm, không gọi fetch.
 * - OrderService.OrderDetail: trả đúng MỘT trong {mzList} / {zyList}
 *   (anonymous type 1 key, list không bao giờ null, [] thật khi đơn
 *   không có dòng chi tiết). Cả hai key cùng lúc là lệch spec — cũ
 *   lặng lẽ bỏ zyList thành kết quả thiếu giả.
 *
 * Genuine giữ nguyên: 10000 list [] + pagination records/total 0,
 * 40004 SETT_FAIL -> [] ở endpoint tra cứu, mzList [] -> [].
 */
import {
  getBillItemDetail,
  getBillUnpaidByMzh,
  getDoctorSchedule,
  getOrderDetailQuery,
  getOutPatientRegistration,
  getOutpatRegRecord,
  isSettNotFound,
  RegistrationListSchema,
  SettApiError,
} from '../sett-api';

const fetchMock = jest.fn();

function settResponse(code: number, data: unknown, msg = '', subCode: string | null = 'SETT_FAIL') {
  return {
    ok: true,
    status: 200,
    json: async () => ({ code, msg, data, sub_code: code === 10000 ? '' : subCode, sub_msg: '' }),
  };
}

const FULL_PAGINATION = { page: 1, rows: 20, sidx: 'operatingTime', sord: '', records: 0, total: 0 };

beforeEach(() => {
  fetchMock.mockReset();
  (globalThis as unknown as { fetch: unknown }).fetch = fetchMock;
});

describe('dot-2384 registration: 40004 không phải rỗng thật', () => {
  it('40004 validation/cấu hình -> ném SettApiError, không nuốt thành hàng đợi rỗng', async () => {
    fetchMock.mockResolvedValueOnce(
      settResponse(40004, null, 'Thiếu OrganizeId (body) và Top_OrganizeId (cấu hình)'),
    );
    await expect(getOutPatientRegistration('', 1, 20)).rejects.toBeInstanceOf(SettApiError);
  });

  it('rỗng thật 10000 list [] + pagination đủ spec giữ nguyên (records/total 0)', async () => {
    fetchMock.mockResolvedValueOnce(settResponse(10000, { list: [], pagination: FULL_PAGINATION }));
    const out = await getOutPatientRegistration('khong-co', 1, 20);
    expect(out.list).toEqual([]);
    expect(out.pagination).toEqual(FULL_PAGINATION);
  });

  it('pagination null/thiếu/thiếu field lệch spec -> fail-closed', () => {
    for (const data of [
      { list: [], pagination: null },
      { list: [] },
      { list: [], pagination: { page: 1, rows: 20, records: 0 } },
      { list: [], pagination: { ...FULL_PAGINATION, sidx: null } },
      { list: [], pagination: { ...FULL_PAGINATION, sord: 'sideways' } },
    ]) {
      expect(RegistrationListSchema.safeParse(data).success).toBe(false);
    }
    expect(RegistrationListSchema.safeParse({ list: [], pagination: FULL_PAGINATION }).success).toBe(true);
  });
});

describe('dot-2384 sub_code: chỉ SETT_FAIL mới là rỗng thật', () => {
  it('isSettNotFound phân biệt GATEWAY_PARAM_REQUIRED với SETT_FAIL/rỗng', () => {
    expect(isSettNotFound(new SettApiError(40004, 'x', 'SETT_FAIL'))).toBe(true);
    expect(isSettNotFound(new SettApiError(40004, 'x', ''))).toBe(true);
    expect(isSettNotFound(new SettApiError(40004, 'x', null))).toBe(true);
    expect(isSettNotFound(new SettApiError(40004, 'x', 'GATEWAY_PARAM_REQUIRED'))).toBe(false);
    expect(isSettNotFound(new SettApiError(20000, 'x', 'SETT_FAIL'))).toBe(false);
    expect(isSettNotFound(new Error('x'))).toBe(false);
  });

  it('Y028 40004 GATEWAY_PARAM_REQUIRED -> ném lỗi rõ, không thành []', async () => {
    fetchMock.mockResolvedValueOnce(
      settResponse(40004, null, 'Tham số cổng BookingESB không được để trống (OrganizeId/methodcode)', 'GATEWAY_PARAM_REQUIRED'),
    );
    await expect(getBillUnpaidByMzh('org-1', '2410120860003')).rejects.toBeInstanceOf(SettApiError);
  });

  it('Y009 40004 SETT_FAIL (lịch trống thật) -> rows [] giữ nguyên', async () => {
    fetchMock.mockResolvedValueOnce(settResponse(40004, null, 'Không tìm thấy bản ghi liên quan'));
    const out = await getDoctorSchedule('org-1', { page: 1, rows: 20 });
    expect(out.rows).toEqual([]);
    expect(out.pagination.records).toBe(0);
  });
});

describe('dot-2384 guard mã bắt buộc tại lib (không gọi fetch)', () => {
  it('getOutpatRegRecord kh+mzh đều trống -> ném lỗi rõ', async () => {
    await expect(getOutpatRegRecord('org-1', '  ', undefined)).rejects.toThrow(/kh|mã thẻ|số khám/i);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('getBillUnpaidByMzh mzh trống -> ném lỗi rõ', async () => {
    await expect(getBillUnpaidByMzh('org-1', '   ')).rejects.toThrow(/số khám|mzh/i);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('getBillItemDetail PresId trống -> ném lỗi rõ', async () => {
    await expect(getBillItemDetail('org-1', '')).rejects.toThrow(/mã đơn|PresId/i);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('dot-2384 OrderDetail đúng một trong mzList/zyList', () => {
  it('cả mzList lẫn zyList -> fail-closed, không lặng lẽ bỏ zyList', async () => {
    fetchMock.mockResolvedValueOnce(
      settResponse(10000, { mzList: [{ OrderNo: 'A1' }], zyList: [{ OrderNo: 'A1' }] }),
    );
    await expect(getOrderDetailQuery('org-1', 'A1')).rejects.toBeInstanceOf(SettApiError);
  });

  it('mzList [] thật -> [] giữ nguyên; zyList có dòng -> dòng thật', async () => {
    fetchMock.mockResolvedValueOnce(settResponse(10000, { mzList: [] }));
    await expect(getOrderDetailQuery('org-1', 'A1')).resolves.toEqual([]);
    fetchMock.mockResolvedValueOnce(settResponse(10000, { zyList: [{ OrderNo: 'A2', je: 0 }] }));
    await expect(getOrderDetailQuery('org-1', 'A2')).resolves.toEqual([{ OrderNo: 'A2', je: 0 }]);
  });

  it('mzList null lệch spec -> fail-closed', async () => {
    fetchMock.mockResolvedValueOnce(settResponse(10000, { mzList: null }));
    await expect(getOrderDetailQuery('org-1', 'A1')).rejects.toBeInstanceOf(SettApiError);
  });
});
