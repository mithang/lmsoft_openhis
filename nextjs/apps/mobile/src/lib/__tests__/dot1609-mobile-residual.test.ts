/**
 * dot-1609 — mobile residual chắc chắn sau dot-1600 (ngày giả/phân trang
 * lịch trực/khu/queno/mzh đã xong): cùng lớp khoảng trắng/vô cực/tràn
 * còn sót ở helper lân cận —
 * 1. isDischargedRow: key zybz đã trim (dot-1593) nhưng giá trị " 3 "
 *    chưa — dòng xếp đang nằm mà nhãn hiện "Đang nằm (mã 3)".
 * 2. buildScheduleParadata/buildBookRecordParadata: field lọc gửi
 *    nguyên " 01 "/"   " thành rỗng giả (buildOrderQueryParadata đã
 *    trim + bỏ rỗng từ dot-50).
 * 3. getOutPatientRegistration: keyword chưa trim, page vô cực thành
 *    "page":null + rows thập phân gửi nguyên (dot-1600 mới chặn lịch
 *    trực).
 * 4. addDaysStr tràn lịch yyyy-MM-dd ("10000-01-01"/"0NaN-NaN-NaN") và
 *    scheduleOutDateOf nhận độ lệch múi giờ giả (+99:99).
 * 5. dedupeRows: JSON replacer cũ nuốt dòng khác nhau (vô cực/NaN =
 *    null, key lồng nhau bị bỏ) thành trùng.
 * 6. columnsOf: key lệch hoa/thường/khoảng trắng của cùng cột thành
 *    2 dòng nhãn trùng trên thẻ sao kê.
 * 7. env: giá trị khoảng trắng quanh trả nguyên chưa trim (URL/AppId
 *    hỏng); thuoc yplxLabel: mã " 1 " thành "Chưa phân loại".
 * KHÔNG đổi payload/query hợp lệ/F-API-01; mã/ngày/số thật (kể cả
 * "03", queno 0, records 0) giữ nguyên.
 */
import { readFileSync } from 'fs';
import { join } from 'path';
import { baseApiAppId, baseApiUrl, settApiUrl, ssoUrl } from '../env';
import {
  addDaysStr,
  buildBookRecordParadata,
  buildScheduleParadata,
  columnsOf,
  dedupeRows,
  filterDischargedInHos,
  filterInpatientInHos,
  getOutPatientRegistration,
  inHosStatusText,
  isDischargedRow,
  scheduleOutDateOf,
  type InHosPatientRow,
} from '../sett-api';

const inHos = (v: Record<string, unknown>) => v as unknown as InHosPatientRow;

describe('dot-1609 zybz giá trị khoảng trắng quanh', () => {
  it('" 3 " là đã xuất viện, "03"/"3.0"/object/bool vẫn không phải', () => {
    expect(isDischargedRow({ zybz: ' 3 ' })).toBe(true);
    expect(isDischargedRow({ ' zybz ': '\t3\n' })).toBe(true);
    expect(isDischargedRow({ zybz: 3 })).toBe(true);
    for (const v of ['03', '3.0', ' 03 ', {}, [], true, null, '   ']) {
      expect(isDischargedRow({ zybz: v })).toBe(false);
    }
    expect(inHosStatusText(inHos({ zybz: ' 3 ' }))).toBe('Đã xuất viện (mã 3)');
    expect(inHosStatusText(inHos({ zybz: '03' }))).toBe('Đang nằm (mã 03)');
    const rows = [inHos({ zyh: '01000', zybz: ' 3 ' }), inHos({ zyh: '01001', zybz: '1' })];
    expect(filterDischargedInHos(rows).map((r) => r.zyh)).toEqual(['01000']);
    expect(filterInpatientInHos(rows).map((r) => r.zyh)).toEqual(['01001']);
  });
});

describe('dot-1609 paradata lịch trực/hẹn trim field lọc', () => {
  it('khoảng trắng quanh trim, toàn khoảng trắng bỏ, hợp lệ giữ nguyên', () => {
    expect(
      buildScheduleParadata({
        fromDate: ' 2026-12-12 ',
        toDate: ' 2027-01-11 ',
        ks: ' 01 ',
        ysgh: '   ',
        page: 2,
        rows: 5,
      }),
    ).toEqual({
      pagination: JSON.stringify({ page: 2, rows: 5, sidx: '', sord: '' }),
      ksrq: '2026-12-12',
      jsrq: '2027-01-11',
      ks: '01',
    });
    expect(buildScheduleParadata({ fromDate: '2026-12-12', ks: '01', ysgh: '1001' })).toEqual({
      pagination: JSON.stringify({ page: 1, rows: 20, sidx: '', sord: '' }),
      ksrq: '2026-12-12',
      ks: '01',
      ysgh: '1001',
    });
    expect(buildBookRecordParadata({ kh: ' 10000 ', yyzt: '  ', bookId: ' 5001 ' })).toEqual({
      kh: '10000',
      bookId: '5001',
    });
    expect(buildBookRecordParadata({ kh: '10000', yyzt: '1', bookId: '5001' })).toEqual({
      kh: '10000',
      yyzt: '1',
      bookId: '5001',
    });
    expect(buildBookRecordParadata({ kh: '   ' })).toEqual({});
  });
});

const fetchMock = jest.fn();

beforeEach(() => {
  fetchMock.mockReset();
  (globalThis as unknown as { fetch: unknown }).fetch = fetchMock;
});

describe('dot-1609 getOutPatientRegistration keyword/pagination', () => {
  it('keyword trim, page/rows không khả thi -> 1/20, hợp lệ giữ nguyên body', async () => {
    const bodies: unknown[] = [];
    fetchMock.mockImplementation(async (_url: string, opts: { body: string }) => {
      bodies.push(JSON.parse(opts.body));
      return {
        ok: true,
        status: 200,
        // dot-2384: rỗng thật của registration là 10000 list [] +
        // pagination đủ spec (40004 chỉ là validation/cấu hình).
        json: async () => ({
          code: 10000,
          msg: '',
          data: {
            list: [],
            pagination: { page: 1, rows: 20, sidx: 'operatingTime', sord: '', records: 0, total: 0 },
          },
          sub_code: '',
          sub_msg: '',
        }),
      };
    });
    await getOutPatientRegistration(' 2410120860003 ', Infinity, 2.5);
    expect(bodies[0]).toEqual({
      keyword: '2410120860003',
      pagination: { rows: 20, page: 1 },
    });
    await getOutPatientRegistration('A Binh', 1, 10);
    expect(bodies[1]).toEqual({ keyword: 'A Binh', pagination: { rows: 10, page: 1 } });
    await getOutPatientRegistration('   ', 0, NaN);
    expect(bodies[2]).toEqual({ keyword: '', pagination: { rows: 20, page: 1 } });
  });
});

describe('dot-1609 addDaysStr tràn lịch + múi giờ giả', () => {
  it('tràn năm 0001–9999/days cực lớn -> null, ngày thật giữ nguyên', () => {
    expect(addDaysStr('9999-12-31', 1)).toBeNull();
    expect(addDaysStr('0001-01-01', -1)).toBeNull();
    expect(addDaysStr('2026-12-12', 100000000)).toBeNull();
    expect(addDaysStr('2026-12-12', -100000000)).toBeNull();
    expect(addDaysStr('9999-12-31', 0)).toBe('9999-12-31');
    expect(addDaysStr('0001-01-01', 0)).toBe('0001-01-01');
    expect(addDaysStr('2026-12-12', 30)).toBe('2027-01-11');
  });

  it('scheduleOutDateOf: độ lệch múi giờ giả -> null, thật giữ ngày', () => {
    for (const v of [
      '2024-10-12T08:30:00+99:99',
      '2024-10-12T08:30+07:60',
      '2024-10-12T08:30:00+2400',
    ]) {
      expect(scheduleOutDateOf({ OutDate: v })).toBeNull();
    }
    expect(scheduleOutDateOf({ OutDate: '2024-10-12T08:30:00+07:00' })).toBe('2024-10-12');
    expect(scheduleOutDateOf({ OutDate: '2024-10-12T08:30:00.000Z' })).toBe('2024-10-12');
    expect(scheduleOutDateOf({ OutDate: '2024-10-12' })).toBe('2024-10-12');
  });
});

describe('dot-1609 dedupeRows/columnsOf không nuốt dòng/cột khác nhau', () => {
  it('vô cực/NaN/nested khác null/khác nhau giữ cả hai, trùng thật khử', () => {
    expect(dedupeRows([{ mzh: 'a', queno: Infinity }, { mzh: 'a', queno: null }])).toHaveLength(2);
    expect(dedupeRows([{ v: NaN }, { v: null }])).toHaveLength(2);
    expect(
      dedupeRows([
        { mzh: 'a', q: { queno: 1 } },
        { mzh: 'a', q: { queno: 2 } },
      ]),
    ).toHaveLength(2);
    expect(dedupeRows([{ a: 1, b: { x: 1, y: 2 } }, { b: { y: 2, x: 1 }, a: 1 }])).toHaveLength(1);
    expect(dedupeRows([{ a: 1 }, { a: 1 }, { a: 2 }])).toEqual([{ a: 1 }, { a: 2 }]);
    expect(dedupeRows([{ a: undefined }, {}])).toHaveLength(1);
  });

  it('columnsOf khử trùng key lệch, giữ key gốc đầu + thứ tự', () => {
    expect(columnsOf([{ OrderNo: 'A', ' orderno ': 'B', CardNo: '1' }])).toEqual([
      'OrderNo',
      'CardNo',
    ]);
    expect(columnsOf([{ '': 'x', '  ': 'y', OrderNo: 'A' }])).toEqual(['', 'OrderNo']);
    expect(columnsOf([{ OrderNo: 'A' }, { orderno: 'B', Extra: 1 }])).toEqual(['OrderNo', 'Extra']);
    expect(columnsOf([])).toEqual([]);
  });
});

describe('dot-1609 env trim giá trị', () => {
  const KEYS = [
    'EXPO_PUBLIC_BASE_API_URL',
    'EXPO_PUBLIC_SETT_API_URL',
    'EXPO_PUBLIC_BASE_API_APP_ID',
    'EXPO_PUBLIC_SSO_URL',
  ] as const;
  const saved = KEYS.map((k) => process.env[k]);

  afterEach(() => {
    KEYS.forEach((k, i) => {
      if (saved[i] === undefined) delete process.env[k];
      else process.env[k] = saved[i];
    });
  });

  it('khoảng trắng quanh trim + cắt / cuối, rỗng -> mặc định', () => {
    process.env.EXPO_PUBLIC_BASE_API_URL = ' http://127.0.0.1:7001/ ';
    process.env.EXPO_PUBLIC_SETT_API_URL = ' http://127.0.0.1:7002/ ';
    process.env.EXPO_PUBLIC_BASE_API_APP_ID = ' His.SSO ';
    process.env.EXPO_PUBLIC_SSO_URL = ' http://127.0.0.1:5208/ ';
    expect(baseApiUrl()).toBe('http://127.0.0.1:7001');
    expect(settApiUrl()).toBe('http://127.0.0.1:7002');
    expect(baseApiAppId()).toBe('His.SSO');
    expect(ssoUrl()).toBe('http://127.0.0.1:5208');
    process.env.EXPO_PUBLIC_SETT_API_URL = '   ';
    expect(settApiUrl()).toBe('http://127.0.0.1:7002');
  });
});

describe('dot-1609 khóa nguồn', () => {
  it('thuoc trim yplx; payload hợp lệ giữ nguyên', () => {
    const thuoc = readFileSync(join(__dirname, '../../../app/(tabs)/thuoc.tsx'), 'utf8');
    expect(thuoc).not.toContain("if (yplx === '1')");
    expect(thuoc).toContain("const code = typeof yplx === 'string' ? yplx.trim() : '';");
    const src = readFileSync(join(__dirname, '../sett-api.ts'), 'utf8');
    expect(src).not.toContain('keyword: keyword ||');
    expect(src).not.toContain('JSON.stringify(r, Object.keys');
    // Payload/query hợp lệ giữ nguyên: paradata các hàm gọi không đổi.
    // dot-1618: kh/mzh trim (payload hợp lệ không đổi, xem test dot-1618).
    expect(src).toContain("paradata: { kh: (kh ?? '').trim(), mzh: (mzh ?? '').trim() }");
    expect(src).toContain('= { PresId: presId.trim() }');
    expect(src).toContain("pagination: JSON.stringify({ page, rows, sidx: '', sord: '' })");
  });
});
