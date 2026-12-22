/**
 * Unit test cho client Sett.API mobile (dot-35) — fetch mock, không gọi
 * Sett.API thật. Kiểm tra envelope, body đúng wire format web-sett, 40004
 * -> rỗng, lỗi -> ném SettApiError, fan-out tra cứu + gộp số chờ, nhóm
 * khoa, format tiền/giờ.
 */
import {
  ALL_WARDS,
  dedupeRows,
  distinctWards,
  addDaysStr,
  billItemsTotal,
  buildBookRecordParadata,
  buildScheduleParadata,
  filterDischargedInHos,
  filterInHosByWard,
  filterInpatientInHos,
  formatDateVi,
  formatInHosDate,
  formatMoneyVnd,
  formatMoneyVndFixed,
  formatQueueTime,
  getBillItemDetail,
  getBillUnpaidByMzh,
  buildOrderQueryParadata,
  columnsOf,
  formatStatementValue,
  getBookRecords,
  getDoctorSchedule,
  getInHosPatients,
  getOrderDetailQuery,
  getOrderQuery,
  getOutPatientRegistration,
  orderNoOf,
  statementRowKey,
  getOutpatRegRecord,
  groupQueueByDepartment,
  inHosStatusText,
  isDischargedRow,
  lookupPatient,
  parseSchedulePagination,
  scheduleOutDateOf,
  scheduleTimeRange,
  todayStr,
  unpaidTotal,
  presIdOf,
  SettApiError,
  type RegistrationRow,
} from '../sett-api';

const fetchMock = jest.fn();

function settResponse(code: number, data: unknown, msg = '') {
  return {
    ok: true,
    status: 200,
    json: async () => ({ code, msg, data, sub_code: null, sub_msg: null }),
  };
}

function lastBody() {
  const call = fetchMock.mock.calls[fetchMock.mock.calls.length - 1];
  return { url: call[0] as string, body: JSON.parse(call[1].body as string) as Record<string, unknown> };
}

beforeEach(() => {
  fetchMock.mockReset();
  (globalThis as unknown as { fetch: unknown }).fetch = fetchMock;
});

afterEach(() => {
  jest.clearAllTimers();
});

const REG_ROW: RegistrationRow = {
  mzh: '2410120860003',
  blh: 'BLH1',
  brxm: 'A Binh',
  ksmc: 'Khoa Noi',
  ysxm: null,
  ghsj: '2024-10-12T08:30:00',
  brxzmc: 'Tu chi tra',
  queno: 3,
};

const REG_RECORD = {
  mzh: '2410120860003',
  kh: '10000',
  xm: 'A Binh',
  blh: 'BLH1',
  ghf: 6.5,
  zlf: 0,
  ghrq: '2024-10-12T00:00:00',
  brxz: 'Tu chi tra',
};

describe('getOutPatientRegistration', () => {
  it('gửi đúng URL + body {keyword, pagination}, parse {list, pagination}', async () => {
    fetchMock.mockResolvedValueOnce(
      settResponse(10000, { list: [REG_ROW], pagination: { page: 1, rows: 10, sidx: 'operatingTime', sord: '', records: 1, total: 1 } }),
    );
    const out = await getOutPatientRegistration('A Binh', 1, 10);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const { url, body } = lastBody();
    expect(url).toBe('http://127.0.0.1:7002/api/Patient/OutPatientRegistrationQuery');
    expect(body).toEqual({ keyword: 'A Binh', pagination: { rows: 10, page: 1 } });
    expect(out.list).toHaveLength(1);
    expect(out.list[0]?.brxm).toBe('A Binh');
    expect(out.list[0]?.queno).toBe(3);
  });

  it('40004 -> ném SettApiError (dot-2384: rỗng thật là 10000 list [], 40004 chỉ là validation/cấu hình)', async () => {
    fetchMock.mockResolvedValueOnce(settResponse(40004, null, 'OrganizeId không hợp lệ'));
    await expect(getOutPatientRegistration('99999', 1, 10)).rejects.toBeInstanceOf(SettApiError);
  });

  it('20000 -> ném SettApiError kèm code', async () => {
    fetchMock.mockResolvedValueOnce(settResponse(20000, null, 'Lỗi máy chủ'));
    await expect(getOutPatientRegistration('', 1, 10)).rejects.toBeInstanceOf(SettApiError);
    await expect(getOutPatientRegistration('', 1, 10)).rejects.toThrow();
  });

  it('HTTP != 200 -> ném SettApiError', async () => {
    fetchMock.mockResolvedValueOnce({ ok: false, status: 500, json: async () => ({}) });
    await expect(getOutPatientRegistration('', 1, 10)).rejects.toBeInstanceOf(SettApiError);
  });
});

describe('getOutpatRegRecord', () => {
  it('gửi đúng envelope {AppId, OrganizeId, methodcode, paradata}', async () => {
    fetchMock.mockResolvedValueOnce(settResponse(10000, [REG_RECORD]));
    const out = await getOutpatRegRecord('org-1', '10000', undefined);
    const { url, body } = lastBody();
    expect(url).toBe('http://127.0.0.1:7002/api/PatientAnon/OutpatRegRecord');
    expect(body).toEqual({
      AppId: 'Sett',
      OrganizeId: 'org-1',
      methodcode: 'OutpatRegRecord',
      paradata: { kh: '10000', mzh: '' },
    });
    expect(out).toHaveLength(1);
    expect(out[0]?.ghf).toBe(6.5);
  });

  it('thiếu OrganizeId -> ném lỗi rõ ràng, không gọi fetch', async () => {
    await expect(getOutpatRegRecord('', '10000')).rejects.toThrow('Thiếu mã cơ sở');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('40004 -> [] (không ném)', async () => {
    fetchMock.mockResolvedValueOnce(settResponse(40004, null, 'Không tìm thấy bản ghi'));
    await expect(getOutpatRegRecord('org-1', '99999')).resolves.toEqual([]);
  });
});

describe('lookupPatient (fan-out)', () => {
  /** Mock định tuyến theo body — mô phỏng đúng proc thật: registration q=kh
   * trả rỗng (không khớp theo thẻ), chỉ q=mzh mới trả ca chờ. */
  function routeByBody() {
    fetchMock.mockImplementation(async (url: string, opts: { body: string }) => {
      const body = JSON.parse(opts.body) as Record<string, unknown>;
      if (String(url).includes('OutPatientRegistrationQuery')) {
        const kw = (body as { keyword?: string }).keyword ?? '';
        if (kw === '2410120860003') {
          return settResponse(10000, { list: [REG_ROW], pagination: { page: 1, rows: 10, sidx: 'operatingTime', sord: '', records: 1, total: 1 } });
        }
        // dot-2384: không khớp keyword là rỗng thật 10000 list [], không phải 40004.
        return settResponse(10000, { list: [], pagination: { page: 1, rows: 10, sidx: 'operatingTime', sord: '', records: 0, total: 0 } });
      }
      const pd = (body as { paradata?: { kh?: string; mzh?: string } }).paradata ?? {};
      if (pd.kh === '10000' || pd.mzh === '2410120860003') {
        return settResponse(10000, [REG_RECORD]);
      }
      return settResponse(40004, null, 'Không tìm thấy bản ghi');
    });
  }

  it('nhập kh=10000: suy mzh từ reg-record rồi tra số chờ theo mzh', async () => {
    routeByBody();
    const out = await lookupPatient('org-1', '10000');
    // Pha 1: reg q=10000 (rỗng) + reg-record kh + mzh; pha 2: reg q=mzh.
    expect(fetchMock).toHaveBeenCalledTimes(4);
    expect(out.allFailed).toBe(false);
    expect(out.records).toHaveLength(1); // trùng kh/mzh -> 1 dòng
    expect(out.records[0]?.queue?.queno).toBe(3);
    expect(out.records[0]?.queue?.ksmc).toBe('Khoa Noi');
    expect(out.waiting).toHaveLength(1);
  });

  it('nhập thẳng mzh: số chờ gắn ngay từ pha 1, pha 2 khử trùng', async () => {
    routeByBody();
    const out = await lookupPatient('org-1', '2410120860003');
    expect(out.allFailed).toBe(false);
    expect(out.records).toHaveLength(1);
    expect(out.records[0]?.queue?.queno).toBe(3);
    expect(out.waiting).toHaveLength(1);
  });

  it('1 phần lỗi mạng -> các phần còn lại vẫn trả, allFailed=false', async () => {
    fetchMock
      .mockResolvedValueOnce(
        settResponse(10000, {
          list: [],
          pagination: { page: 1, rows: 10, sidx: 'operatingTime', sord: '', records: 0, total: 0 },
        }),
      )
      .mockRejectedValueOnce(new Error('network down'))
      .mockResolvedValueOnce(settResponse(10000, [REG_RECORD]));
    const out = await lookupPatient('org-1', '10000');
    expect(out.allFailed).toBe(false);
    expect(out.records).toHaveLength(1);
  });

  it('cả 3 phần pha 1 lỗi + pha 2 không có mzh -> allFailed=true, kết quả rỗng', async () => {
    fetchMock
      .mockRejectedValueOnce(new Error('down 1'))
      .mockRejectedValueOnce(new Error('down 2'))
      .mockRejectedValueOnce(new Error('down 3'));
    const out = await lookupPatient('org-1', '10000');
    expect(out.allFailed).toBe(true);
    expect(out.records).toEqual([]);
    expect(out.waiting).toEqual([]);
  });
});

describe('dedupeRows', () => {
  it('khử dòng JSON trùng, giữ thứ tự', () => {
    expect(dedupeRows([{ a: 1 }, { a: 1 }, { a: 2 }])).toEqual([{ a: 1 }, { a: 2 }]);
  });
});

describe('groupQueueByDepartment', () => {
  it('nhóm theo ksmc, đông nhất lên đầu, trong nhóm xếp theo queno', () => {
    const rows: RegistrationRow[] = [
      { ...REG_ROW, mzh: '1', ksmc: 'Khoa Ngoai', queno: 2, brxm: 'B' },
      { ...REG_ROW, mzh: '2', ksmc: 'Khoa Noi', queno: 5, brxm: 'C' },
      { ...REG_ROW, mzh: '3', ksmc: 'Khoa Ngoai', queno: 1, brxm: 'D' },
      { ...REG_ROW, mzh: '4', ksmc: null, queno: null, brxm: 'E' },
    ];
    const groups = groupQueueByDepartment(rows);
    // Đông nhất lên đầu; cùng số lượng thì xếp theo tên vi-VN
    // ('C' của "Chưa rõ khoa" đứng trước 'K' của "Khoa Noi").
    expect(groups.map((g) => g.ksmc)).toEqual(['Khoa Ngoai', 'Chưa rõ khoa', 'Khoa Noi']);
    expect(groups[0]?.count).toBe(2);
    expect(groups[0]?.rows.map((r) => r.queno)).toEqual([1, 2]);
  });
});

describe('formatMoneyVnd / formatQueueTime / formatDateVi', () => {
  it('tiền: số nguyên grouping, thập phân tối đa 2 chữ, null -> —', () => {
    expect(formatMoneyVnd(15000)).toBe('15.000 ₫');
    expect(formatMoneyVnd(6.5)).toBe('6,5 ₫');
    expect(formatMoneyVnd(null)).toBe('—');
    expect(formatMoneyVnd(undefined)).toBe('—');
  });

  it('giờ đăng ký: "2024-10-12T08:30:00" -> "08:30 12/10"', () => {
    expect(formatQueueTime('2024-10-12T08:30:00')).toBe('08:30 12/10');
    expect(formatQueueTime('2024-10-12 08:30:00')).toBe('08:30 12/10');
    expect(formatQueueTime(null)).toBe('—');
    expect(formatQueueTime('không parse được')).toBe('—');
  });

  it('ngày: "2024-10-12T00:00:00" -> "12/10/2024"', () => {
    expect(formatDateVi('2024-10-12T00:00:00')).toBe('12/10/2024');
    expect(formatDateVi(null)).toBe('—');
  });
});

/** Fixture Y029 thật (probe live dot-45: PresId=100000 -> 1 dòng). */
const BILL_ITEM_ROW = {
  cfmxId: 100000,
  OrganizeId: '6d5752a7-234a-403e-aa1c-df8b45d3469f',
  cfnm: 100000,
  yp: '00001899',
  dl: '01',
  dj: 6.5,
  sl: 1.0,
  je: 6.5,
  zfbl: 0.0,
  zfxz: '4',
  dw: '盒',
  cfh: 'R20241016N000002',
  cflx: 1,
  cflxmc: 'Tay y Don thuoc',
};

/** Fixture Y028 GIẢ ĐỊNH chỉ dùng trong test (demo thật TRỐNG — Y028 trả 40004). */
const BILL_UNPAID_ROW = {
  cfnm: 100001,
  cfh: 'R20241016N000003',
  cflx: 1,
  cflxmc: 'Tay y Don thuoc',
  zje: 12.5,
  ksmc: 'Khoa Noi',
  ysmc: 'BS A',
  klsj: '2024-10-16T10:20:00',
};

describe('getBillUnpaidByMzh (Y028, dot-45)', () => {
  it('gửi đúng URL + body {AppId, OrganizeId, methodcode Y028, paradata {mzh}}, parse rows', async () => {
    fetchMock.mockResolvedValueOnce(settResponse(10000, [BILL_UNPAID_ROW]));
    const out = await getBillUnpaidByMzh('6d5752a7-234a-403e-aa1c-df8b45d3469f', '2410120860003');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const { url, body } = lastBody();
    expect(url).toBe('http://127.0.0.1:7002/api/OutpBook/BookingESB');
    expect(body).toEqual({
      AppId: 'Sett',
      OrganizeId: '6d5752a7-234a-403e-aa1c-df8b45d3469f',
      methodcode: 'Y028',
      paradata: { mzh: '2410120860003' },
    });
    expect(out).toHaveLength(1);
    expect(out[0]?.cfh).toBe('R20241016N000003');
    expect(presIdOf(out[0] as unknown as Record<string, unknown>)).toBe('100001');
  });

  it('40004 (demo trống thật) -> []', async () => {
    fetchMock.mockResolvedValueOnce(settResponse(40004, null, 'Không tìm thấy hóa đơn chưa thanh toán liên quan'));
    const out = await getBillUnpaidByMzh('6d5752a7-234a-403e-aa1c-df8b45d3469f', '2410120860003');
    expect(out).toEqual([]);
  });

  it('thiếu OrganizeId -> ném lỗi, không gọi fetch', async () => {
    await expect(getBillUnpaidByMzh('', '2410120860003')).rejects.toThrow('Thiếu mã cơ sở');
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('getBillItemDetail (Y029, dot-45)', () => {
  it('gửi đúng body {PresId} + mzh tùy chọn, parse dòng thật 6,50 ₫', async () => {
    fetchMock.mockResolvedValueOnce(settResponse(10000, [BILL_ITEM_ROW]));
    const out = await getBillItemDetail('6d5752a7-234a-403e-aa1c-df8b45d3469f', '100000');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const { url, body } = lastBody();
    expect(url).toBe('http://127.0.0.1:7002/api/OutpBook/BookingESB');
    expect(body).toEqual({
      AppId: 'Sett',
      OrganizeId: '6d5752a7-234a-403e-aa1c-df8b45d3469f',
      methodcode: 'Y029',
      paradata: { PresId: '100000' },
    });
    expect(out).toHaveLength(1);
    expect(out[0]?.yp).toBe('00001899');
    expect(out[0]?.je).toBe(6.5);
    expect(billItemsTotal(out)).toBe(6.5);
  });

  it('mzh tùy chọn được gửi kèm khi có', async () => {
    fetchMock.mockResolvedValueOnce(settResponse(10000, [BILL_ITEM_ROW]));
    await getBillItemDetail('6d5752a7-234a-403e-aa1c-df8b45d3469f', '100000', '2410120860003');
    const { body } = lastBody();
    expect(body.paradata).toEqual({ PresId: '100000', mzh: '2410120860003' });
  });

  it('40004 -> []', async () => {
    fetchMock.mockResolvedValueOnce(settResponse(40004, null, 'Không tìm thấy'));
    const out = await getBillItemDetail('6d5752a7-234a-403e-aa1c-df8b45d3469f', '999999');
    expect(out).toEqual([]);
  });

  it('lỗi 20000 -> ném SettApiError', async () => {
    fetchMock.mockResolvedValueOnce(settResponse(20000, null, 'Lỗi máy chủ'));
    await expect(getBillItemDetail('6d5752a7-234a-403e-aa1c-df8b45d3469f', '100000')).rejects.toBeInstanceOf(
      SettApiError,
    );
  });
});

describe('presIdOf / unpaidTotal / billItemsTotal / formatMoneyVndFixed (dot-45)', () => {
  it('presIdOf: cfnm số -> chuỗi, chuỗi -> giữ nguyên, thiếu -> null', () => {
    expect(presIdOf({ cfnm: 100000 })).toBe('100000');
    expect(presIdOf({ cfnm: ' 100001 ' })).toBe('100001');
    expect(presIdOf({ cfh: 'x' })).toBeNull();
    expect(presIdOf({ CFNM: 100002 })).toBe('100002');
  });

  it('tổng: zje Y028 + je Y029, chuỗi số cũng cộng được, thiếu -> 0', () => {
    expect(unpaidTotal([{ zje: 12.5 }, { zje: '7.5' }, {}])).toBe(20);
    expect(billItemsTotal([{ je: 6.5 }, { je: 3.25 }])).toBe(9.75);
    expect(billItemsTotal([])).toBe(0);
  });

  it('tiền 2 chữ số thập phân: 6.5 -> "6,50 ₫", null -> —', () => {
    expect(formatMoneyVndFixed(6.5)).toBe('6,50 ₫');
    expect(formatMoneyVndFixed(15000)).toBe('15.000,00 ₫');
    expect(formatMoneyVndFixed(null)).toBe('—');
    expect(formatMoneyVndFixed(undefined)).toBe('—');
  });
});

/** Fixture InHosPatientQuery THẬT (probe live dot-46: paradata {} -> 1 dòng). */
const IN_HOS_ROW = {
  zyh: '01000',
  xm: '阿炳',
  xb: '1',
  zybz: '3',
  brxzmc: 'Tu chi tra',
  kh: '10000',
  nl: '25岁',
  cw: '01',
  ryrq: '2024-10-16 16:28:56',
  cyrq: '2024-10-24 00:00:00',
  bqmc: 'Khu 1 Khoa Noi',
  zyts: 8,
};

/** Dòng "đang nằm" GIẢ ĐỊNH chỉ dùng trong test (demo thật chỉ có 1 BN đã xuất viện). */
const IN_HOS_IN_ROW = { ...IN_HOS_ROW, zyh: '01001', xm: 'BN Dang Nam', zybz: '1', cyrq: null, zyts: 3 };

describe('getInHosPatients (dot-46)', () => {
  it('không zyh: paradata rỗng, parse 1 dòng thật (zyh 01000, zybz "3", 8 ngày)', async () => {
    fetchMock.mockResolvedValueOnce(settResponse(10000, [IN_HOS_ROW]));
    const out = await getInHosPatients('6d5752a7-234a-403e-aa1c-df8b45d3469f');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const { url, body } = lastBody();
    expect(url).toBe('http://127.0.0.1:7002/api/PatientAnon/InHosPatientQuery');
    expect(body).toEqual({
      AppId: 'Sett',
      OrganizeId: '6d5752a7-234a-403e-aa1c-df8b45d3469f',
      methodcode: 'InHosPatientQuery',
      paradata: {},
    });
    expect(out).toHaveLength(1);
    expect(out[0]?.zyh).toBe('01000');
    expect(out[0]?.zybz).toBe('3');
    expect(out[0]?.zyts).toBe(8);
  });

  it('có zyh: paradata {zyh} đúng wire format web-sett', async () => {
    fetchMock.mockResolvedValueOnce(settResponse(10000, [IN_HOS_ROW]));
    await getInHosPatients('6d5752a7-234a-403e-aa1c-df8b45d3469f', '01000');
    const { body } = lastBody();
    expect(body.paradata).toEqual({ zyh: '01000' });
  });

  it('40004 -> [] (không ném)', async () => {
    fetchMock.mockResolvedValueOnce(settResponse(40004, null, 'Không tìm thấy bản ghi'));
    const out = await getInHosPatients('6d5752a7-234a-403e-aa1c-df8b45d3469f', '99999');
    expect(out).toEqual([]);
  });

  it('thiếu OrganizeId -> ném lỗi, không gọi fetch', async () => {
    await expect(getInHosPatients('', '01000')).rejects.toThrow('Thiếu mã cơ sở');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('lỗi 20000 -> ném SettApiError', async () => {
    fetchMock.mockResolvedValueOnce(settResponse(20000, null, 'Lỗi máy chủ'));
    await expect(getInHosPatients('6d5752a7-234a-403e-aa1c-df8b45d3469f')).rejects.toBeInstanceOf(
      SettApiError,
    );
  });
});

describe('isDischargedRow / filterDischargedInHos / inHosStatusText / formatInHosDate (dot-46)', () => {
  it('zybz "3" hoặc số 3 -> đã xuất viện; "1"/thiếu -> đang nằm', () => {
    expect(isDischargedRow(IN_HOS_ROW)).toBe(true);
    expect(isDischargedRow({ ...IN_HOS_ROW, zybz: 3 })).toBe(true);
    expect(isDischargedRow(IN_HOS_IN_ROW)).toBe(false);
    expect(isDischargedRow({ zyh: '01002' })).toBe(false);
  });

  it('lọc ra viện: khử trùng + chỉ giữ zybz=3, giữ thứ tự', () => {
    const out = filterDischargedInHos([IN_HOS_IN_ROW, IN_HOS_ROW, IN_HOS_ROW]);
    expect(out).toHaveLength(1);
    expect(out[0]?.zyh).toBe('01000');
  });

  it('nhãn trạng thái: đã ra ghi "(mã 3)", đang nằm ghi mã thô, không đoán nghĩa mã khác', () => {
    expect(inHosStatusText(IN_HOS_ROW)).toBe('Đã xuất viện (mã 3)');
    expect(inHosStatusText(IN_HOS_IN_ROW)).toBe('Đang nằm (mã 1)');
    expect(inHosStatusText({ zyh: '01002' })).toBe('Đang nằm');
  });

  it('ngày: datetime -> "16:28:56 16/10/2024", chỉ-ngày -> "24/10/2024", null -> —', () => {
    expect(formatInHosDate('2024-10-16 16:28:56')).toBe('16:28:56 16/10/2024');
    expect(formatInHosDate('2024-10-24 00:00:00')).toBe('00:00:00 24/10/2024');
    expect(formatInHosDate('2024-10-24')).toBe('24/10/2024');
    expect(formatInHosDate(null)).toBe('—');
    expect(formatInHosDate('không parse được')).toBe('—');
  });
});

/** Dòng khu khác GIẢ ĐỊNH chỉ dùng trong test (demo thật chỉ có 1 khu). */
const IN_HOS_OTHER_WARD_ROW = {
  ...IN_HOS_IN_ROW,
  zyh: '01002',
  xm: 'BN Khu Khac',
  bqmc: 'Khu 2 Khoa Ngoai',
  cw: '05',
};

describe('filterInpatientInHos / distinctWards / filterInHosByWard (dot-80, #79)', () => {
  it('đang nằm: chỉ giữ zybz khác "3", khử trùng; demo thật -> 0 dòng', () => {
    expect(filterInpatientInHos([IN_HOS_ROW])).toEqual([]);
    const out = filterInpatientInHos([IN_HOS_ROW, IN_HOS_IN_ROW, IN_HOS_IN_ROW]);
    expect(out).toHaveLength(1);
    expect(out[0]?.zyh).toBe('01001');
  });

  it('khu distinct: lấy từ bqmc đã tải, xếp tiếng Việt, bỏ khu rỗng', () => {
    expect(distinctWards([IN_HOS_ROW])).toEqual(['Khu 1 Khoa Noi']);
    expect(distinctWards([IN_HOS_OTHER_WARD_ROW, IN_HOS_ROW, IN_HOS_ROW])).toEqual([
      'Khu 1 Khoa Noi',
      'Khu 2 Khoa Ngoai',
    ]);
    expect(distinctWards([{ ...IN_HOS_ROW, bqmc: '  ' }, { ...IN_HOS_ROW, bqmc: null }])).toEqual([]);
    expect(distinctWards([])).toEqual([]);
  });

  it('lọc theo khu: "Tất cả" giữ nguyên, khu cụ thể chỉ giữ đúng bqmc', () => {
    const rows = [IN_HOS_ROW, IN_HOS_IN_ROW, IN_HOS_OTHER_WARD_ROW];
    expect(filterInHosByWard(rows, ALL_WARDS)).toHaveLength(3);
    expect(filterInHosByWard(rows, '')).toHaveLength(3);
    const ward1 = filterInHosByWard(rows, 'Khu 1 Khoa Noi');
    expect(ward1).toHaveLength(2);
    expect(ward1.map((r) => r.zyh)).toEqual(['01000', '01001']);
    const ward2 = filterInHosByWard(rows, 'Khu 2 Khoa Ngoai');
    expect(ward2).toHaveLength(1);
    expect(ward2[0]?.zyh).toBe('01002');
    expect(filterInHosByWard(rows, 'Khu không có')).toEqual([]);
  });

  it('kết hợp: đang nằm + theo khu — demo thật: khu 1 -> 0 dòng đang nằm, 1 dòng đã ra', () => {
    const rows = [IN_HOS_ROW, IN_HOS_IN_ROW, IN_HOS_OTHER_WARD_ROW];
    expect(filterInHosByWard(filterInpatientInHos(rows), 'Khu 1 Khoa Noi')).toHaveLength(1);
    expect(filterInHosByWard(filterInpatientInHos(rows), 'Khu 2 Khoa Ngoai')).toHaveLength(1);
    expect(filterInHosByWard(filterDischargedInHos(rows), 'Khu 1 Khoa Noi')).toHaveLength(1);
    expect(filterInHosByWard(filterDischargedInHos(rows), 'Khu 2 Khoa Ngoai')).toEqual([]);
  });
});

/** Fixture Y009 GIẢ ĐỊNH theo đúng cột SQL GetSchedule (demo thật TRỐNG — 40004 đã probe live dot-49). */
const SCHEDULE_ROW = {
  ScheduId: '12345',
  OrganizeId: '6d5752a7-234a-403e-aa1c-df8b45d3469f',
  OutDate: '2024-10-12',
  ysgh: '1001',
  ysxm: 'BS Nguyen Van A',
  czks: '01',
  czksmc: 'Khoa Noi',
  RegType: '1',
  Title: 'Kham thuong',
  Period: 'Sang',
  PeriodDesc: 'Buoi sang',
  TotalNum: 20,
  PeriodStart: '08:00',
  PeriodEnd: '11:30',
  RegFee: 6.5,
  IsCancel: '0',
  CancelReason: null,
  CancelTime: null,
  YYNum: 3,
  ghpbid: '7',
  IsBook: '1',
  ghlx: 'GH01',
  zlxm: null,
  weekdd: '6',
  ghxmmc: 'Kham benh',
  zlxmmc: null,
};

/** Fixture Y021 GIẢ ĐỊNH theo đúng cột SQL BookRecordQuery (demo thật TRỐNG — mz_gh_book 0 dòng). */
const BOOK_RECORD_ROW = {
  OrganizeId: '6d5752a7-234a-403e-aa1c-df8b45d3469f',
  BookId: '5001',
  yyzt: 'Đã đặt hẹn',
  ScheduId: '12345',
  ghxz: 'Tu chi tra',
  patid: 'P10000',
  xm: 'Nguyen Van B',
  xb: 'Nam',
  lxdh: '0900000000',
  kh: '10000',
  ks: 'Khoa Noi',
  ys: 'BS Nguyen Van A',
  OutDate: '2024-10-15',
  RegType: 'Kham thuong',
  Period: 'Sang',
  PeriodStart: '08:00',
  PeriodEnd: '11:30',
  QueueNo: 5,
  RegFee: 6.5,
  PayFee: 6.5,
  PayLsh: 'LSH001',
  PayTime: '2024-10-14 09:00:00',
  CancelReason: null,
  CancelTime: null,
  mzh: '2410120860003',
  ghrq: '2024-10-14',
  AppId: 'Sett',
  yynr: null,
};

function settResponseWithSubMsg(code: number, data: unknown, subMsg: string | null, msg = '') {
  return {
    ok: true,
    status: 200,
    json: async () => ({ code, msg, data, sub_code: null, sub_msg: subMsg }),
  };
}

describe('getDoctorSchedule (Y009, dot-49)', () => {
  it('gửi đúng body {optype "1", paradata ksrq/jsrq + pagination JSON}, parse 1 dòng + pagination từ sub_msg', async () => {
    fetchMock.mockResolvedValueOnce(
      settResponseWithSubMsg(10000, [SCHEDULE_ROW], '{"page":1,"rows":20,"sidx":"","sord":"","records":1}'),
    );
    const out = await getDoctorSchedule('6d5752a7-234a-403e-aa1c-df8b45d3469f', {
      fromDate: '2026-12-12',
      toDate: '2027-01-11',
      page: 1,
      rows: 20,
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const { url, body } = lastBody();
    expect(url).toBe('http://127.0.0.1:7002/api/OutpBook/BookingESB');
    expect(body).toEqual({
      AppId: 'Sett',
      OrganizeId: '6d5752a7-234a-403e-aa1c-df8b45d3469f',
      methodcode: 'Y009',
      optype: '1',
      paradata: {
        pagination: '{"page":1,"rows":20,"sidx":"","sord":""}',
        ksrq: '2026-12-12',
        jsrq: '2027-01-11',
      },
    });
    expect(out.rows).toHaveLength(1);
    expect(out.rows[0]?.ysxm).toBe('BS Nguyen Van A');
    expect(out.rows[0]?.OutDate).toBe('2024-10-12');
    expect(out.pagination).toEqual({ page: 1, rows: 20, records: 1 });
  });

  it('40004 (demo trống thật) -> {rows: [], pagination records 0}, không ném', async () => {
    fetchMock.mockResolvedValueOnce(settResponse(40004, null, 'Không tìm thấy bản ghi liên quan'));
    const out = await getDoctorSchedule('6d5752a7-234a-403e-aa1c-df8b45d3469f', {
      fromDate: '2026-12-12',
      toDate: '2027-01-11',
    });
    expect(out).toEqual({ rows: [], pagination: { page: 1, rows: 20, records: 0 } });
  });

  it('thiếu OrganizeId -> ném lỗi, không gọi fetch', async () => {
    await expect(
      getDoctorSchedule('', { fromDate: '2026-12-12', toDate: '2027-01-11' }),
    ).rejects.toThrow('Thiếu mã cơ sở');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('lỗi 20000 -> ném SettApiError', async () => {
    fetchMock.mockResolvedValueOnce(settResponse(20000, null, 'Lỗi máy chủ'));
    await expect(
      getDoctorSchedule('6d5752a7-234a-403e-aa1c-df8b45d3469f', {
        fromDate: '2026-12-12',
        toDate: '2027-01-11',
      }),
    ).rejects.toBeInstanceOf(SettApiError);
  });
});

describe('getBookRecords (Y021, dot-49)', () => {
  it('gửi đúng body {methodcode Y021, KHÔNG có key optype, paradata {kh}}, parse 1 dòng thật dạng', async () => {
    fetchMock.mockResolvedValueOnce(settResponse(10000, [BOOK_RECORD_ROW]));
    const out = await getBookRecords('6d5752a7-234a-403e-aa1c-df8b45d3469f', { kh: '10000' });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const { url, body } = lastBody();
    expect(url).toBe('http://127.0.0.1:7002/api/OutpBook/BookingESB');
    expect(body).toEqual({
      AppId: 'Sett',
      OrganizeId: '6d5752a7-234a-403e-aa1c-df8b45d3469f',
      methodcode: 'Y021',
      paradata: { kh: '10000' },
    });
    expect('optype' in body).toBe(false);
    expect(out).toHaveLength(1);
    expect(out[0]?.xm).toBe('Nguyen Van B');
    expect(out[0]?.yyzt).toBe('Đã đặt hẹn');
    expect(out[0]?.OutDate).toBe('2024-10-15');
  });

  it('40004 (mz_gh_book 0 dòng) -> []', async () => {
    fetchMock.mockResolvedValueOnce(settResponse(40004, null, 'Không tìm thấy bản ghi đặt hẹn'));
    const out = await getBookRecords('6d5752a7-234a-403e-aa1c-df8b45d3469f', { kh: '10000' });
    expect(out).toEqual([]);
  });

  it('thiếu OrganizeId -> ném lỗi, không gọi fetch', async () => {
    await expect(getBookRecords('', { kh: '10000' })).rejects.toThrow('Thiếu mã cơ sở');
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('todayStr / addDaysStr / buildScheduleParadata / buildBookRecordParadata / parseSchedulePagination / scheduleTimeRange / scheduleOutDateOf (dot-49)', () => {
  it('todayStr: ngày hiện tại dạng yyyy-MM-dd; addDaysStr: cộng ngày, sai định dạng -> null', () => {
    expect(todayStr(new Date(2026, 11, 12))).toBe('2026-12-12');
    expect(addDaysStr('2026-12-12', 30)).toBe('2027-01-11');
    expect(addDaysStr('2026-12-12', 0)).toBe('2026-12-12');
    expect(addDaysStr('12/12/2026', 30)).toBeNull();
  });

  it('buildScheduleParadata: mặc định page 1 rows 20, pagination là chuỗi JSON, chỉ gửi field có giá trị', () => {
    expect(buildScheduleParadata({ fromDate: '2026-12-12', toDate: '2027-01-11' })).toEqual({
      pagination: '{"page":1,"rows":20,"sidx":"","sord":""}',
      ksrq: '2026-12-12',
      jsrq: '2027-01-11',
    });
    expect(buildScheduleParadata({})).toEqual({
      pagination: '{"page":1,"rows":20,"sidx":"","sord":""}',
    });
    expect(buildScheduleParadata({ page: 2, rows: 5, ks: '01', ysgh: '1001' })).toEqual({
      pagination: '{"page":2,"rows":5,"sidx":"","sord":""}',
      ks: '01',
      ysgh: '1001',
    });
  });

  it('buildBookRecordParadata: chỉ gửi field có giá trị, rỗng -> {}', () => {
    expect(buildBookRecordParadata({ kh: '10000' })).toEqual({ kh: '10000' });
    expect(buildBookRecordParadata({})).toEqual({});
    expect(buildBookRecordParadata({ kh: '10000', yyzt: '1', bookId: '5001' })).toEqual({
      kh: '10000',
      yyzt: '1',
      bookId: '5001',
    });
  });

  it('parseSchedulePagination: sub_msg JSON đúng -> {page, rows, records}; sai/rỗng -> null', () => {
    expect(parseSchedulePagination('{"page":1,"rows":20,"sidx":"","sord":"","records":206}')).toEqual({
      page: 1,
      rows: 20,
      records: 206,
    });
    expect(parseSchedulePagination('')).toBeNull();
    expect(parseSchedulePagination(null)).toBeNull();
    expect(parseSchedulePagination('không phải JSON')).toBeNull();
    expect(parseSchedulePagination('{"page":1}')).toBeNull();
  });

  it('scheduleTimeRange: "Buổi (giờ – giờ)", không desc -> "giờ – giờ", thiếu giờ -> —', () => {
    expect(scheduleTimeRange(SCHEDULE_ROW)).toBe('Buoi sang (08:00 – 11:30)');
    expect(scheduleTimeRange({ PeriodStart: '08:00', PeriodEnd: '11:30' })).toBe('08:00 – 11:30');
    expect(scheduleTimeRange({ PeriodDesc: 'Buoi sang' })).toBe('Buoi sang (—)');
    expect(scheduleTimeRange({})).toBe('—');
  });

  it('scheduleOutDateOf: OutDate yyyy-MM-dd -> giữ nguyên ngày, sai/thiếu -> null', () => {
    expect(scheduleOutDateOf(SCHEDULE_ROW)).toBe('2024-10-12');
    expect(scheduleOutDateOf(BOOK_RECORD_ROW)).toBe('2024-10-15');
    expect(scheduleOutDateOf({ OutDate: '2024-10-12 08:00:00' })).toBe('2024-10-12');
    expect(scheduleOutDateOf({})).toBeNull();
    expect(scheduleOutDateOf({ OutDate: 'không phải ngày' })).toBeNull();
  });
});

/**
 * Fixture OrderQuery/OrderDetailQuery GIẢ ĐỊNH theo đúng schema passthrough
 * (demo thật 0 đơn hàng — VisitNo/CardNo đều 40004 đã probe các đợt trước;
 * chưa có dòng thật nào để biết tên cột tiền/trạng thái). Chỉ dùng trong test.
 */
const ORDER_ROW = {
  OrderNo: 'ORD-20241016-0001',
  CardNo: '10000',
  VisitNo: '2410120860003',
  OrderDate: '2024-10-16 10:20:00',
  TotalAmount: 12500,
  Quantity: 3,
  IsPaid: true,
};

const ORDER_DETAIL_ROW = {
  OrderNo: 'ORD-20241016-0001',
  ItemName: 'Kham benh',
  Price: 6.5,
  Qty: 1,
  Amount: 6.5,
};

describe('getOrderQuery (dot-50, #53)', () => {
  it('gửi đúng URL + body {AppId Sett, OrganizeId, methodcode OrderQuery, paradata {VisitNo}}, parse rows', async () => {
    fetchMock.mockResolvedValueOnce(settResponse(10000, [ORDER_ROW]));
    const out = await getOrderQuery('6d5752a7-234a-403e-aa1c-df8b45d3469f', { VisitNo: '2410120860003' });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const { url, body } = lastBody();
    expect(url).toBe('http://127.0.0.1:7002/api/OrderCenter/OrderQuery');
    expect(body).toEqual({
      AppId: 'Sett',
      OrganizeId: '6d5752a7-234a-403e-aa1c-df8b45d3469f',
      methodcode: 'OrderQuery',
      paradata: { VisitNo: '2410120860003' },
    });
    expect(out).toHaveLength(1);
    expect(out[0]?.OrderNo).toBe('ORD-20241016-0001');
  });

  it('paradata chỉ gửi mã đã nhập (OrderNo + CardNo, bỏ VisitNo rỗng)', async () => {
    fetchMock.mockResolvedValueOnce(settResponse(10000, [ORDER_ROW]));
    await getOrderQuery('org-1', { OrderNo: ' ORD-1 ', CardNo: '10000', VisitNo: '   ' });
    const { body } = lastBody();
    expect(body.paradata).toEqual({ OrderNo: 'ORD-1', CardNo: '10000' });
  });

  it('40004 (demo 0 đơn hàng) -> [] (không ném)', async () => {
    fetchMock.mockResolvedValueOnce(settResponse(40004, null, 'Không tìm thấy đơn hàng'));
    const out = await getOrderQuery('org-1', { VisitNo: '2410120860003' });
    expect(out).toEqual([]);
  });

  it('thiếu OrganizeId -> ném lỗi, không gọi fetch', async () => {
    await expect(getOrderQuery('', { VisitNo: '2410120860003' })).rejects.toThrow('Thiếu mã cơ sở');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('không có mã nào -> ném lỗi rõ ràng, không gọi fetch', async () => {
    await expect(getOrderQuery('org-1', {})).rejects.toThrow('ít nhất một mã');
    await expect(getOrderQuery('org-1', { VisitNo: '   ' })).rejects.toThrow('ít nhất một mã');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('lỗi 20000 -> ném SettApiError', async () => {
    fetchMock.mockResolvedValueOnce(settResponse(20000, null, 'Lỗi máy chủ'));
    await expect(getOrderQuery('org-1', { OrderNo: 'ORD-1' })).rejects.toBeInstanceOf(SettApiError);
  });
});

describe('getOrderDetailQuery (dot-50, #53)', () => {
  it('gửi đúng URL + body {methodcode OrderDetailQuery, paradata {OrderNo}}, parse rows', async () => {
    fetchMock.mockResolvedValueOnce(settResponse(10000, [ORDER_DETAIL_ROW]));
    const out = await getOrderDetailQuery('6d5752a7-234a-403e-aa1c-df8b45d3469f', 'ORD-20241016-0001');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const { url, body } = lastBody();
    expect(url).toBe('http://127.0.0.1:7002/api/OrderCenter/OrderDetailQuery');
    expect(body).toEqual({
      AppId: 'Sett',
      OrganizeId: '6d5752a7-234a-403e-aa1c-df8b45d3469f',
      methodcode: 'OrderDetailQuery',
      paradata: { OrderNo: 'ORD-20241016-0001' },
    });
    expect(out).toHaveLength(1);
    expect(out[0]?.Amount).toBe(6.5);
  });

  it('40004 -> []', async () => {
    fetchMock.mockResolvedValueOnce(settResponse(40004, null, 'Không tìm thấy chi tiết đơn'));
    const out = await getOrderDetailQuery('org-1', 'ORD-NOPE');
    expect(out).toEqual([]);
  });

  it('thiếu OrganizeId -> ném lỗi, không gọi fetch', async () => {
    await expect(getOrderDetailQuery('', 'ORD-1')).rejects.toThrow('Thiếu mã cơ sở');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('thiếu mã đơn -> ném lỗi, không gọi fetch', async () => {
    await expect(getOrderDetailQuery('org-1', '   ')).rejects.toThrow('Thiếu mã đơn');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('lỗi 20000 -> ném SettApiError', async () => {
    fetchMock.mockResolvedValueOnce(settResponse(20000, null, 'Lỗi máy chủ'));
    await expect(getOrderDetailQuery('org-1', 'ORD-1')).rejects.toBeInstanceOf(SettApiError);
  });
});

describe('orderNoOf / columnsOf / formatStatementValue / statementRowKey / buildOrderQueryParadata (dot-50, port web #9)', () => {
  it('orderNoOf: tìm OrderNo không phân biệt hoa/thường, rỗng/thiếu -> null', () => {
    expect(orderNoOf(ORDER_ROW)).toBe('ORD-20241016-0001');
    expect(orderNoOf({ orderno: '  ORD-2 ' })).toBe('ORD-2');
    expect(orderNoOf({ ORDERNO: 'ORD-3' })).toBe('ORD-3');
    expect(orderNoOf({ CardNo: '10000' })).toBeNull();
    expect(orderNoOf({ OrderNo: '   ' })).toBeNull();
    expect(orderNoOf({ OrderNo: 123 })).toBeNull();
  });

  it('columnsOf: hợp các key theo thứ tự xuất hiện, không trùng', () => {
    expect(columnsOf([ORDER_ROW, { OrderNo: 'X', Extra: 1 }])).toEqual([
      'OrderNo',
      'CardNo',
      'VisitNo',
      'OrderDate',
      'TotalAmount',
      'Quantity',
      'IsPaid',
      'Extra',
    ]);
    expect(columnsOf([])).toEqual([]);
  });

  it('formatStatementValue: số nguyên -> đếm vi-VN, thập phân -> 2 chữ số, bool -> Có/Không, null -> —', () => {
    expect(formatStatementValue(12500)).toBe('12.500');
    expect(formatStatementValue(3)).toBe('3');
    expect(formatStatementValue(6.5)).toBe('6,50');
    expect(formatStatementValue(true)).toBe('Có');
    expect(formatStatementValue(false)).toBe('Không');
    expect(formatStatementValue(null)).toBe('—');
    expect(formatStatementValue(undefined)).toBe('—');
    expect(formatStatementValue('ORD-1')).toBe('ORD-1');
  });

  it('statementRowKey: OrderNo thật, không có thì dong-<index>', () => {
    expect(statementRowKey(ORDER_ROW, 0)).toBe('ORD-20241016-0001');
    expect(statementRowKey({ CardNo: '10000' }, 2)).toBe('dong-2');
  });

  it('buildOrderQueryParadata: trim + bỏ mã rỗng, rỗng -> {}', () => {
    expect(buildOrderQueryParadata({ OrderNo: ' ORD-1 ', CardNo: '', VisitNo: 'V1' })).toEqual({
      OrderNo: 'ORD-1',
      VisitNo: 'V1',
    });
    expect(buildOrderQueryParadata({})).toEqual({});
  });
});
