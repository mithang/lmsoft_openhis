import { describe, expect, it } from 'vitest';
import {
  columnsOf,
  formatStatementValue,
  orderNoOf,
  statementRowKey,
} from '@/lib/itemized-statement';

/**
 * Unit test logic thuần sao kê viện phí (lib/itemized-statement.ts).
 * FIXTURE — không phải dữ liệu thật: demo 0 dòng đơn (probe 2026-12-12:
 * VisitNo/CardNo đều 40004) nên shape cột thật của OrderQuery /
 * OrderDetailQuery chưa biết; fixture dưới đây chỉ chứng minh logic cột
 * động + lấy OrderNo + định dạng giá trị đúng, không khẳng định field nào
 * tồn tại trong dữ liệu thật. Không gọi Sett.API thật, không gọi BFF.
 */

const ORDER_FIXTURE = [
  { OrderNo: 'DH001', CardNo: '10000', VisitNo: '2410120860003', OrderStu: '1', OrderAmt: 15000 },
  { OrderNo: 'DH002', VisitNo: '2410120860003', Qty: 2, UnitPrice: 2500.5, Paid: true },
];

describe('orderNoOf', () => {
  it('lấy OrderNo đúng tên field', () => {
    expect(orderNoOf(ORDER_FIXTURE[0])).toBe('DH001');
  });

  it('không phân biệt hoa/thường (orderno / ORDERNO)', () => {
    expect(orderNoOf({ orderno: 'DH009' })).toBe('DH009');
    expect(orderNoOf({ ORDERNO: 'DH010' })).toBe('DH010');
  });

  it('trả null khi không có OrderNo hoặc rỗng', () => {
    expect(orderNoOf({ CardNo: '10000' })).toBeNull();
    expect(orderNoOf({ OrderNo: '   ' })).toBeNull();
    expect(orderNoOf({ OrderNo: 123 })).toBeNull();
  });
});

describe('columnsOf', () => {
  it('hợp các key theo thứ tự xuất hiện, không trùng, không đoán trước', () => {
    expect(columnsOf(ORDER_FIXTURE)).toEqual([
      'OrderNo',
      'VisitNo',
      'OrderStu',
      'OrderAmt',
      'Qty',
      'UnitPrice',
      'Paid',
    ]);
    // dot-1338: CardNo bị denylist cột động strip có chủ đích dù fixture có.
    expect(columnsOf(ORDER_FIXTURE)).not.toContain('CardNo');
  });

  it('danh sách rỗng -> không có cột nào', () => {
    expect(columnsOf([])).toEqual([]);
  });
});

describe('formatStatementValue', () => {
  it('null/undefined -> —', () => {
    expect(formatStatementValue(null)).toBe('—');
    expect(formatStatementValue(undefined)).toBe('—');
  });

  it('số nguyên -> đếm vi-VN, số thập phân -> 2 chữ số, không gán đơn vị tiền', () => {
    expect(formatStatementValue(15000)).toBe('15.000');
    expect(formatStatementValue(2500.5)).toBe('2.500,50');
  });

  it('bool -> Có/Không, chuỗi giữ nguyên', () => {
    expect(formatStatementValue(true)).toBe('Có');
    expect(formatStatementValue(false)).toBe('Không');
    expect(formatStatementValue('2410120860003')).toBe('2410120860003');
  });
});

describe('statementRowKey', () => {
  it('ưu tiên OrderNo thật, fallback theo vị trí khi không có', () => {
    expect(statementRowKey(ORDER_FIXTURE[0], 0)).toBe('DH001');
    expect(statementRowKey({ CardNo: '10000' }, 3)).toBe('dong-3');
  });
});
