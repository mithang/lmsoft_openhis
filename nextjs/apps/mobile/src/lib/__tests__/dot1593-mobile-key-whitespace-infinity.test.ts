/**
 * dot-1593 — mobile residual chắc chắn sau dot-1585 (tiền/sao kê vô cực
 * + nhãn cột khoảng trắng đã xong): helper đọc field/mã trong sett-api.ts
 * còn sót cùng lớp —
 * 1. Key khoảng trắng quanh: statementLabel đã trim key (dot-1585) nhưng
 *    bookingFieldOf/inHosFieldOf/orderNoOf chỉ hạ hoa/thường nên
 *    " cfnm "/" zybz "/" OrderNo " bị coi như thiếu (mã đơn mất nút chi
 *    tiết, " zybz "="3" xếp nhầm đang nằm, tổng tiền/khung giờ mất).
 * 2. presIdOf: cfnm vô cực (JSON 1e999 qua z.number) -> mã đơn
 *    "Infinity" hiện/gửi đi, thay vì null fail-closed như formatTextValue.
 * 3. settEnvelopeErrorMessage: code vô cực -> "mã Infinity".
 * 4. parseSchedulePagination: page/rows/records vô cực (1e999)/âm/thập
 *    phân lọt qua typeof number -> phân trang không khả thi, phải null
 *    để getDoctorSchedule fallback theo dữ liệu thật.
 * Chỉ đọc/hiển thị — KHÔNG đổi payload/query/F-API-01; mã/tiền/số thật
 * (kể cả 0, "03", records 0) giữ nguyên. Kèm sửa 2 assert khóa-nguồn sai
 * của test dot-1585 (verify CONDITIONAL): guard NaN-only chỉ cấm dạng
 * trả '—' (bookingNumOf vẫn hợp lệ dùng !Number.isNaN), và paradata
 * Y029 khai `const paradata: Record<...> = { PresId: ... }`.
 */
import { readFileSync } from 'fs';
import { join } from 'path';
import {
  billItemsTotal,
  bookingFieldOf,
  inHosFieldOf,
  inHosStatusText,
  isDischargedRow,
  orderNoOf,
  parseSchedulePagination,
  presIdOf,
  scheduleOutDateOf,
  scheduleTimeRange,
  settEnvelopeErrorMessage,
  statementRowKey,
  unpaidTotal,
  type InHosPatientRow,
} from '../sett-api';

const inHos = (v: Record<string, unknown>) => v as unknown as InHosPatientRow;

describe('dot-1593 key khoảng trắng quanh vẫn đọc được field', () => {
  it('bookingFieldOf/inHosFieldOf: trim + hoa/thường, key thật giữ nguyên', () => {
    expect(bookingFieldOf({ ' cfnm ': '100001' }, 'cfnm')).toBe('100001');
    expect(bookingFieldOf({ '\tCFNM\n': 100002 }, 'cfnm')).toBe(100002);
    expect(bookingFieldOf({ cfnm: '100003' }, 'cfnm')).toBe('100003');
    expect(bookingFieldOf({ '   ': 'x' }, 'cfnm')).toBeUndefined();
    expect(inHosFieldOf({ ' zybz ': '3' }, 'zybz')).toBe('3');
  });

  it('hệ quả: mã đơn/tổng tiền/khung giờ/ngày dưới key lệch khoảng trắng', () => {
    expect(presIdOf({ ' cfnm ': ' 100001 ' })).toBe('100001');
    expect(unpaidTotal([{ ' zje ': 15000 }, { zje: '5000' }])).toBe(20000);
    expect(billItemsTotal([{ ' je ': 6.5 }])).toBe(6.5);
    expect(
      scheduleTimeRange({ ' PeriodStart ': '08:00', ' PeriodEnd ': '11:30', ' PeriodDesc ': 'Sáng' }),
    ).toBe('Sáng (08:00 – 11:30)');
    expect(scheduleOutDateOf({ ' OutDate ': '2024-10-12' })).toBe('2024-10-12');
  });

  it('nội trú: " zybz "="3" là đã xuất viện, mã thật giữ nguyên', () => {
    expect(isDischargedRow({ ' zybz ': '3' })).toBe(true);
    expect(inHosStatusText(inHos({ ' zybz ': '3' }))).toBe('Đã xuất viện (mã 3)');
    expect(inHosStatusText(inHos({ ' ZYBZ ': '03' }))).toBe('Đang nằm (mã 03)');
    expect(inHosStatusText(inHos({ zybz: 0 }))).toBe('Đang nằm (mã 0)');
  });

  it('sao kê: " OrderNo " đọc được mã đơn + key dòng, rỗng vẫn null', () => {
    expect(orderNoOf({ ' OrderNo ': ' ORD-1 ' })).toBe('ORD-1');
    expect(statementRowKey({ ' OrderNo ': 'ORD-1' }, 0)).toBe('ORD-1');
    expect(orderNoOf({ OrderNo: 'ORD-2' })).toBe('ORD-2');
    expect(orderNoOf({ ' OrderNo ': '   ' })).toBeNull();
    expect(statementRowKey({}, 2)).toBe('dong-2');
  });
});

describe('dot-1593 vô cực fail-closed ở helper mã/lỗi/phân trang', () => {
  it('presIdOf: cfnm vô cực/NaN/object -> null, 0 và mã thật giữ nguyên', () => {
    for (const v of [Infinity, -Infinity, NaN, {}, [], true, null, '', '   ']) {
      expect(presIdOf({ cfnm: v })).toBeNull();
    }
    expect(JSON.parse('1e999')).toBe(Infinity);
    expect(presIdOf({ cfnm: JSON.parse('1e999') })).toBeNull();
    expect(presIdOf({ cfnm: 0 })).toBe('0');
    expect(presIdOf({ cfnm: '03' })).toBe('03');
    expect(presIdOf({ cfnm: 100000 })).toBe('100000');
  });

  it('settEnvelopeErrorMessage: code vô cực -> generic không mã, mã thật/msg giữ nguyên', () => {
    for (const code of [Infinity, -Infinity, NaN]) {
      expect(settEnvelopeErrorMessage({ code })).toBe(
        'Máy chủ viện phí báo lỗi, vui lòng thử lại',
      );
    }
    expect(settEnvelopeErrorMessage({ code: 20000 })).toContain('mã 20000');
    expect(settEnvelopeErrorMessage({ code: Infinity, msg: ' Lỗi nghiệp vụ ' })).toBe(
      'Lỗi nghiệp vụ',
    );
  });

  it('parseSchedulePagination: vô cực/âm/thập phân -> null, phân trang thật giữ nguyên', () => {
    for (const s of [
      '{"page":1e999,"rows":20,"records":206}',
      '{"page":1,"rows":1e999,"records":206}',
      '{"page":1,"rows":20,"records":1e999}',
      '{"page":0,"rows":20,"records":206}',
      '{"page":-1,"rows":20,"records":206}',
      '{"page":1,"rows":0,"records":206}',
      '{"page":1,"rows":2.5,"records":206}',
      '{"page":1,"rows":20,"records":-3}',
      '{"page":1.5,"rows":20,"records":206}',
    ]) {
      expect(parseSchedulePagination(s)).toBeNull();
    }
    expect(
      parseSchedulePagination('{"page":1,"rows":20,"sidx":"","sord":"","records":206}'),
    ).toEqual({ page: 1, rows: 20, records: 206 });
    expect(parseSchedulePagination('{"page":1,"rows":20,"records":0}')).toEqual({
      page: 1,
      rows: 20,
      records: 0,
    });
  });
});

describe('dot-1593 khóa nguồn sett-api', () => {
  it('không còn so key chưa trim / presId NaN-only; payload giữ nguyên', () => {
    const src = readFileSync(join(__dirname, '../sett-api.ts'), 'utf8');
    expect(src).not.toContain('k.toLowerCase() === name.toLowerCase()');
    expect(src).not.toContain("k.toLowerCase() === 'orderno'");
    expect(src).toContain('k.trim().toLowerCase() === name.trim().toLowerCase()');
    expect(src).toContain("k.trim().toLowerCase() === 'orderno'");
    expect(src).toContain('Number.isInteger(parsed.page)');
    // Payload/query giữ nguyên: paradata các hàm gọi không qua lớp này.
    // dot-1618: kh/mzh trim (payload hợp lệ không đổi, xem test dot-1618).
    expect(src).toContain("paradata: { kh: (kh ?? '').trim(), mzh: (mzh ?? '').trim() }");
    expect(src).toContain('= { PresId: presId.trim() }');
  });
});
