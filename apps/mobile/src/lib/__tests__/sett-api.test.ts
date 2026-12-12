/**
 * Unit test cho client Sett.API mobile (dot-35) — fetch mock, không gọi
 * Sett.API thật. Kiểm tra envelope, body đúng wire format web-sett, 40004
 * -> rỗng, lỗi -> ném SettApiError, fan-out tra cứu + gộp số chờ, nhóm
 * khoa, format tiền/giờ.
 */
import {
  dedupeRows,
  formatDateVi,
  formatMoneyVnd,
  formatQueueTime,
  getOutPatientRegistration,
  getOutpatRegRecord,
  groupQueueByDepartment,
  lookupPatient,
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
      settResponse(10000, { list: [REG_ROW], pagination: { page: 1, rows: 10, records: 1 } }),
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

  it('40004 -> {list: [], pagination: null} (không ném)', async () => {
    fetchMock.mockResolvedValueOnce(settResponse(40004, null, 'Không tìm thấy bản ghi'));
    const out = await getOutPatientRegistration('99999', 1, 10);
    expect(out).toEqual({ list: [], pagination: null });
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
    await expect(getOutpatRegRecord('', '10000')).rejects.toThrow('OrganizeId');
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
          return settResponse(10000, { list: [REG_ROW], pagination: { page: 1, rows: 10, records: 1 } });
        }
        return settResponse(40004, null, 'Không tìm thấy bản ghi');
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
      .mockResolvedValueOnce(settResponse(10000, { list: [], pagination: null }))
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
    expect(formatQueueTime('không parse được')).toBe('không parse được');
  });

  it('ngày: "2024-10-12T00:00:00" -> "12/10/2024"', () => {
    expect(formatDateVi('2024-10-12T00:00:00')).toBe('12/10/2024');
    expect(formatDateVi(null)).toBe('—');
  });
});
