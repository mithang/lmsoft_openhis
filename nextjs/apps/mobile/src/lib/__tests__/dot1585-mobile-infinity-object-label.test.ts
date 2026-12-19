/**
 * dot-1585 — mobile residual chắc chắn sau dot-1577 (tai-khoan/modules
 * đã xong, không còn `??` hiển thị lọt rỗng): lớp hiển thị fail-closed
 * còn sót trong sett-api.ts —
 * 1. formatMoneyVnd/formatMoneyVndFixed/formatStatementValue chỉ chặn
 *    NaN, số vô cực (tổng tràn số, JSON 1e999, chuỗi số "1e999" qua
 *    bookingNumOf vào unpaidTotal/billItemsTotal) hiện "∞ ₫"/"∞" thay
 *    vì '—' như formatMoneyVndValue/formatCountValue/formatTextValue
 *    (dot-1510/1516/1536) đã fail-closed.
 * 2. inHosStatusText String(zybz): zybz đọc không phân biệt hoa/thường
 *    (inHosFieldOf) nên key lệch case (ZYBZ) lọt schema passthrough
 *    với object/bool/vô cực -> mã trạng thái "[object Object]"/"true"/
 *    "Infinity".
 * 3. statementLabel: cột động (columnsOf, schema passthrough sao kê)
 *    key rỗng/toàn khoảng trắng -> nhãn trống ": giá trị"; key có
 *    khoảng trắng quanh (" OrderNo ") trượt bảng nhãn (chỉ hạ
 *    hoa/thường) và hiện thô.
 * Chỉ hiển thị — KHÔNG đổi payload/query/F-API-01; mã/tiền/số thật
 * (kể cả 0, "03") giữ nguyên.
 */
import { readFileSync } from 'fs';
import { join } from 'path';
import {
  billItemsTotal,
  formatMoneyVnd,
  formatMoneyVndFixed,
  formatStatementValue,
  inHosStatusText,
  statementLabel,
  unpaidTotal,
  type InHosPatientRow,
} from '../sett-api';

const row = (v: Record<string, unknown>) => v as unknown as InHosPatientRow;

describe('dot-1585 tiền/sao kê vô cực -> —', () => {
  it('formatMoneyVnd/formatMoneyVndFixed: Infinity/-Infinity/NaN/null -> —, 0 và tiền thật giữ nguyên', () => {
    for (const v of [Infinity, -Infinity, NaN, null, undefined]) {
      expect(formatMoneyVnd(v)).toBe('—');
      expect(formatMoneyVndFixed(v)).toBe('—');
    }
    expect(formatMoneyVnd(0)).toBe('0 ₫');
    expect(formatMoneyVnd(15000)).toBe('15.000 ₫');
    expect(formatMoneyVndFixed(0)).toBe('0,00 ₫');
    expect(formatMoneyVndFixed(6.5)).toBe('6,50 ₫');
  });

  it('gốc vô cực: JSON 1e999 và chuỗi số "1e999" qua tổng thu phí', () => {
    expect(JSON.parse('1e999')).toBe(Infinity);
    // bookingNumOf nhận chuỗi số không chặn tràn -> tổng vô cực,
    // lớp hiển thị phải fail-closed thay vì "∞ ₫".
    expect(unpaidTotal([{ zje: '1e999' }])).toBe(Infinity);
    expect(billItemsTotal([{ je: '1e999' }])).toBe(Infinity);
    expect(formatMoneyVndFixed(unpaidTotal([{ zje: '1e999' }]))).toBe('—');
    expect(formatMoneyVndFixed(billItemsTotal([{ je: 6.5 }]))).toBe('6,50 ₫');
  });

  it('formatStatementValue: vô cực/NaN -> —, số thật/bool/chuỗi giữ nguyên', () => {
    for (const v of [Infinity, -Infinity, NaN]) {
      expect(formatStatementValue(v)).toBe('—');
    }
    expect(formatStatementValue(0)).toBe('0');
    expect(formatStatementValue(12500)).toBe('12.500');
    expect(formatStatementValue(6.5)).toBe('6,50');
    expect(formatStatementValue(true)).toBe('Có');
    expect(formatStatementValue('10000')).toBe('10000');
  });
});

describe('dot-1585 inHosStatusText mã trạng thái object/bool/vô cực', () => {
  it('key lệch case ZYBZ object/mảng/bool/vô cực/rỗng -> Đang nằm, không chuỗi thô', () => {
    for (const v of [{}, { code: 1 }, [], [1], true, false, Infinity, -Infinity, NaN, '', '   ', null]) {
      expect(inHosStatusText(row({ ZYBZ: v }))).toBe('Đang nằm');
    }
    expect(inHosStatusText(row({}))).toBe('Đang nằm');
  });

  it('mã thật giữ nguyên: 0, "03", số, khoảng trắng quanh; đã xuất viện giữ nguyên', () => {
    expect(inHosStatusText(row({ zybz: 0 }))).toBe('Đang nằm (mã 0)');
    expect(inHosStatusText(row({ zybz: '03' }))).toBe('Đang nằm (mã 03)');
    expect(inHosStatusText(row({ zybz: 1 }))).toBe('Đang nằm (mã 1)');
    expect(inHosStatusText(row({ zybz: ' 2 ' }))).toBe('Đang nằm (mã 2)');
    expect(inHosStatusText(row({ ZYBZ: '1' }))).toBe('Đang nằm (mã 1)');
    expect(inHosStatusText(row({ zybz: '3' }))).toBe('Đã xuất viện (mã 3)');
    expect(inHosStatusText(row({ zybz: 3 }))).toBe('Đã xuất viện (mã 3)');
  });
});

describe('dot-1585 statementLabel key rỗng/khoảng trắng quanh', () => {
  it('key rỗng/toàn khoảng trắng -> —, không nhãn trống', () => {
    for (const k of ['', '   ', '\t\n']) {
      expect(statementLabel(k)).toBe('—');
    }
  });

  it('key khoảng trắng quanh vẫn tra được nhãn Việt, cột lạ giữ tên đã trim', () => {
    expect(statementLabel(' OrderNo ')).toBe('Mã đơn');
    expect(statementLabel('\tcardno\n')).toBe('Mã thẻ');
    expect(statementLabel('OrderNo')).toBe('Mã đơn');
    expect(statementLabel(' Extra ')).toBe('Extra');
    expect(statementLabel('Extra')).toBe('Extra');
  });
});

describe('dot-1585 khóa nguồn sett-api', () => {
  it('không còn chặn NaN-only/String(zybz)/tra nhãn chưa trim', () => {
    const src = readFileSync(join(__dirname, '../sett-api.ts'), 'utf8');
    expect(src).not.toContain("Number.isNaN(v)) return '—'");
    expect(src).not.toContain('String(zybz)');
    expect(src).not.toContain('STATEMENT_LABELS[key.toLowerCase()]');
    expect(src).toContain("formatTextValue(inHosFieldOf(row as unknown as Record<string, unknown>, 'zybz'), '')");
    // Payload/query giữ nguyên: paradata các hàm gọi không qua lớp hiển thị này.
    // dot-1618: kh/mzh trim (payload hợp lệ không đổi, xem test dot-1618).
    expect(src).toContain("paradata: { kh: (kh ?? '').trim(), mzh: (mzh ?? '').trim() }");
    expect(src).toContain('= { PresId: presId.trim() }');
  });
});
