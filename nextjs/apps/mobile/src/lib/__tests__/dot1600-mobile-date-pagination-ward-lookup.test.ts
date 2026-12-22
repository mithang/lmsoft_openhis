/**
 * dot-1600 — mobile residual chắc chắn sau dot-1593 (key khoảng trắng +
 * vô cực ở helper mã/lỗi/phân trang nhận đã xong): cùng lớp còn sót ở
 * helper ngày/phân trang dựng/khu/hàng đợi/tra cứu —
 * 1. addDaysStr: ngày giả (2024-02-31) lăn sang tháng khác, days
 *    NaN/vô cực/thập phân cho "NaN-NaN-NaN" -> null fail-closed.
 * 2. scheduleOutDateOf: regex tiền tố nhận ngày/giờ giả + đuôi rác ->
 *    null; datetime thật giữ phần ngày.
 * 3. buildScheduleParadata: page vô cực thành "page":null, rows thập
 *    phân gửi nguyên (dot-1593 mới chặn phía parse) -> mặc định 1/20;
 *    page/rows hợp lệ giữ nguyên payload.
 * 4. wardOf: key bqmc lệch hoa/thường/khoảng trắng bị coi như không có
 *    khu (mất chip/lọc nhầm), object dưới key lệch -> rỗng, không vỡ.
 * 5. groupQueueByDepartment: queno -vô cực (JSON -1e999) xếp đầu hàng
 *    đợi dù hiện '—' -> xếp cuối như thiếu số; queno 0 giữ đầu.
 * 6. lookupPatient: mzh khoảng trắng quanh gửi nguyên keyword pha 2 +
 *    không khớp ca chờ -> trim khi suy/gắn số chờ; mzh toàn khoảng
 *    trắng không tra pha 2. Kèm noi-tru: zyh toàn khoảng trắng không
 *    hiện nút xem tóm tắt (khóa nguồn).
 * KHÔNG đổi payload/query hợp lệ/F-API-01; mã/ngày/số thật giữ nguyên.
 */
import { readFileSync } from 'fs';
import { join } from 'path';
import {
  addDaysStr,
  buildScheduleParadata,
  distinctWards,
  filterInHosByWard,
  groupQueueByDepartment,
  lookupPatient,
  scheduleOutDateOf,
  wardOf,
  type InHosPatientRow,
  type RegistrationRow,
} from '../sett-api';

const inHos = (v: Record<string, unknown>) => v as unknown as InHosPatientRow;

describe('dot-1600 addDaysStr/scheduleOutDateOf ngày giả fail-closed', () => {
  it('addDaysStr: ngày giả/days không nguyên -> null, ngày thật giữ nguyên', () => {
    for (const [d, n] of [
      ['2024-02-31', 0],
      ['2024-13-01', 30],
      ['2023-02-29', 1],
      ['2026-12-12', NaN],
      ['2026-12-12', Infinity],
      ['2026-12-12', -Infinity],
      ['2026-12-12', 1.5],
    ] as const) {
      expect(addDaysStr(d, n)).toBeNull();
    }
    expect(addDaysStr('2026-12-12', 30)).toBe('2027-01-11');
    expect(addDaysStr('2024-02-29', 1)).toBe('2024-03-01');
    expect(addDaysStr('2026-12-12', 0)).toBe('2026-12-12');
    expect(addDaysStr('2026-01-01', -1)).toBe('2025-12-31');
  });

  it('scheduleOutDateOf: ngày/giờ giả + đuôi rác -> null, datetime thật giữ ngày', () => {
    for (const v of [
      '2024-13-45',
      '2024-02-31',
      '2023-02-29',
      '2024-10-12abc',
      '2024-10-12 25:00',
      '2024-10-12T08:60:00',
      '12/10/2024',
      '   ',
    ]) {
      expect(scheduleOutDateOf({ OutDate: v })).toBeNull();
    }
    expect(scheduleOutDateOf({ OutDate: '2024-10-12' })).toBe('2024-10-12');
    expect(scheduleOutDateOf({ OutDate: '2024-10-12 08:00:00' })).toBe('2024-10-12');
    expect(scheduleOutDateOf({ ' OutDate ': ' 2024-02-29T23:59:59.000Z ' })).toBe('2024-02-29');
  });
});

describe('dot-1600 buildScheduleParadata page/rows không khả thi -> mặc định', () => {
  it('vô cực/thập phân/âm/0 -> 1/20, hợp lệ giữ nguyên payload', () => {
    for (const p of [
      { page: Infinity, rows: Infinity },
      { page: 1.5, rows: 2.5 },
      { page: 0, rows: 0 },
      { page: -1, rows: NaN },
    ]) {
      expect(buildScheduleParadata(p)).toEqual({
        pagination: JSON.stringify({ page: 1, rows: 20, sidx: '', sord: '' }),
      });
    }
    expect(buildScheduleParadata({ page: 2, rows: 5, ks: '01', ysgh: '1001' })).toEqual({
      pagination: JSON.stringify({ page: 2, rows: 5, sidx: '', sord: '' }),
      ks: '01',
      ysgh: '1001',
    });
  });
});

describe('dot-1600 wardOf key lệch + queno vô cực', () => {
  it('wardOf/distinctWards/filter: " BQMC " đọc được khu, object -> rỗng', () => {
    expect(wardOf(inHos({ ' BQMC ': ' Khu 1 Khoa Noi ' }))).toBe('Khu 1 Khoa Noi');
    expect(wardOf(inHos({ bqmc: 'Khu 1 Khoa Noi' }))).toBe('Khu 1 Khoa Noi');
    for (const v of [{}, [], true, Infinity, '   ', null]) {
      expect(wardOf(inHos({ ' BQMC ': v }))).toBe('');
    }
    const rows = [inHos({ ' BQMC ': 'Khu 1 Khoa Noi', zyh: '01000' }), inHos({ bqmc: '  ' })];
    expect(distinctWards(rows)).toEqual(['Khu 1 Khoa Noi']);
    expect(filterInHosByWard(rows, 'Khu 1 Khoa Noi')).toHaveLength(1);
    expect(filterInHosByWard(rows, 'Tất cả')).toHaveLength(2);
  });

  it('queno -vô cực/vô cực xếp cuối như thiếu số, queno 0 giữ đầu', () => {
    const rows = [
      { mzh: 'a', ksmc: 'Khoa Noi', queno: -Infinity },
      { mzh: 'b', ksmc: 'Khoa Noi', queno: 2 },
      { mzh: 'c', ksmc: 'Khoa Noi', queno: 0 },
      { mzh: 'd', ksmc: 'Khoa Noi', queno: Infinity },
      { mzh: 'e', ksmc: 'Khoa Noi', queno: null },
    ] as unknown as RegistrationRow[];
    const groups = groupQueueByDepartment(rows);
    expect(groups[0]?.rows.slice(0, 2).map((r) => r.mzh)).toEqual(['c', 'b']);
    expect(groups[0]?.rows.slice(2).map((r) => r.mzh).sort()).toEqual(['a', 'd', 'e']);
  });
});

const fetchMock = jest.fn();

beforeEach(() => {
  fetchMock.mockReset();
  (globalThis as unknown as { fetch: unknown }).fetch = fetchMock;
});

function settResponse(code: number, data: unknown) {
  return {
    ok: true,
    status: 200,
    json: async () => ({ code, msg: '', data, sub_code: null, sub_msg: null }),
  };
}

describe('dot-1600 lookupPatient mzh khoảng trắng quanh', () => {
  it('suy mzh đã trim ở pha 2 + gắn số chờ khớp mzh sạch', async () => {
    const keywords: string[] = [];
    fetchMock.mockImplementation(async (url: string, opts: { body: string }) => {
      const body = JSON.parse(opts.body) as Record<string, unknown>;
      if (String(url).includes('OutPatientRegistrationQuery')) {
        const kw = (body as { keyword?: string }).keyword ?? '';
        keywords.push(kw);
        if (kw === '2410120860003') {
          return settResponse(10000, {
            list: [{ mzh: '2410120860003', ksmc: 'Khoa Noi', ysxm: 'BS A', ghsj: null, queno: 3 }],
            pagination: { page: 1, rows: 10, sidx: 'operatingTime', sord: '', records: 1, total: 1 },
          });
        }
        return settResponse(10000, { list: [], pagination: { page: 1, rows: 10, sidx: 'operatingTime', sord: '', records: 0, total: 0 } });
      }
      const pd = (body as { paradata?: { kh?: string } }).paradata ?? {};
      if (pd.kh === '10000') {
        return settResponse(10000, [{ mzh: ' 2410120860003 ', kh: '10000', xm: 'BN' }]);
      }
      return settResponse(40004, null);
    });
    const out = await lookupPatient('org-1', '10000');
    expect(keywords).toContain('2410120860003');
    expect(keywords).not.toContain(' 2410120860003 ');
    expect(out.records).toHaveLength(1);
    expect(out.records[0]?.queue?.queno).toBe(3);
  });

  it('mzh toàn khoảng trắng không tra pha 2, không gắn số chờ giả', async () => {
    fetchMock.mockImplementation(async (url: string, opts: { body: string }) => {
      const body = JSON.parse(opts.body) as Record<string, unknown>;
      if (String(url).includes('OutPatientRegistrationQuery')) {
        return settResponse(10000, { list: [], pagination: { page: 1, rows: 10, sidx: 'operatingTime', sord: '', records: 0, total: 0 } });
      }
      const pd = (body as { paradata?: { kh?: string } }).paradata ?? {};
      if (pd.kh === '10000') {
        return settResponse(10000, [{ mzh: '   ', kh: '10000', xm: 'BN' }]);
      }
      return settResponse(40004, null);
    });
    const out = await lookupPatient('org-1', '10000');
    // Chỉ 3 gọi pha 1 — không có pha 2 theo mzh rỗng.
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(out.records[0]?.queue).toBeUndefined();
  });
});

describe('dot-1600 khóa nguồn', () => {
  it('noi-tru trim zyh trước cổng nút; payload hợp lệ giữ nguyên', () => {
    const screen = readFileSync(join(__dirname, '../../../app/(tabs)/noi-tru.tsx'), 'utf8');
    expect(screen).not.toContain("const zyh = row.zyh ?? '';");
    expect(screen).toContain("const zyh = (row.zyh ?? '').trim();");
    const src = readFileSync(join(__dirname, '../sett-api.ts'), 'utf8');
    expect(src).not.toContain('params.page && params.page >= 1');
    expect(src).not.toContain("(row.bqmc ?? '').trim()");
    // Payload/query hợp lệ giữ nguyên: paradata các hàm gọi không đổi.
    // dot-1618: kh/mzh trim (payload hợp lệ không đổi, xem test dot-1618).
    expect(src).toContain("paradata: { kh: (kh ?? '').trim(), mzh: (mzh ?? '').trim() }");
    expect(src).toContain('= { PresId: presId.trim() }');
    expect(src).toContain("pagination: JSON.stringify({ page, rows, sidx: '', sord: '' })");
  });
});
