import { describe, expect, it } from 'vitest';
import { dedupeRows, lookupQuerySets, normalizeLookupCode, orderNoOf, sqdhOf } from '@/lib/patient-lookup';

/**
 * Unit test logic thuần cổng tra cứu tổng hợp (lib/patient-lookup.ts).
 * Không gọi Sett.API thật, không gọi BFF — chỉ kiểm tra fan-out + gộp.
 */

describe('normalizeLookupCode', () => {
  it('cắt khoảng trắng 2 đầu, giữ nguyên mã bên trong', () => {
    expect(normalizeLookupCode('  2410120860003 ')).toBe('2410120860003');
    expect(normalizeLookupCode('10000')).toBe('10000');
  });
  it('mã rỗng sau khi cắt là rỗng', () => {
    expect(normalizeLookupCode('   ')).toBe('');
  });
});

describe('lookupQuerySets', () => {
  it('fan-out đủ 13 lần gọi, chỉ dùng BFF /api/sett/* đã có', () => {
    const calls = lookupQuerySets('2410120860003');
    expect(calls).toHaveLength(13);
    for (const c of calls) expect(c.url.startsWith('/api/sett/')).toBe(true);
    // Không endpoint ghi nào trong fan-out.
    expect(calls.some((c) => /order-create|pay|locker|booking/i.test(c.url))).toBe(false);
  });
  it('đủ 6 phần, mỗi phần ít nhất 1 lần gọi', () => {
    const sections = new Set(lookupQuerySets('10000').map((c) => c.section));
    expect(sections).toEqual(
      new Set(['registration', 'reg-record', 'orders', 'in-hos-patients', 'in-hos-bill-unpaid', 'lis-report']),
    );
  });
  it('mỗi phần đều mang đúng mã đã chuẩn hóa', () => {
    const calls = lookupQuerySets(' 10000 ');
    expect(calls.every((c) => c.url.includes('10000'))).toBe(true);
    expect(calls.some((c) => c.url.includes(' 10000'))).toBe(false);
  });
  it('lis-report gọi cả 2 ywlx (1 ngoại trú + 2 nội trú)', () => {
    const lis = lookupQuerySets('10000').filter((c) => c.section === 'lis-report');
    expect(lis).toHaveLength(4);
    expect(lis.filter((c) => c.url.includes('ywlx=1'))).toHaveLength(2);
    expect(lis.filter((c) => c.url.includes('ywlx=2'))).toHaveLength(2);
  });
  it('orders gọi cả VisitNo và CardNo; reg-record gọi cả kh và mzh', () => {
    const urls = lookupQuerySets('10000').map((c) => c.url);
    expect(urls).toContain('/api/sett/orders?visitNo=10000');
    expect(urls).toContain('/api/sett/orders?cardNo=10000');
    expect(urls).toContain('/api/sett/reg-record?kh=10000');
    expect(urls).toContain('/api/sett/reg-record?mzh=10000');
  });
});

describe('dedupeRows', () => {
  it('khử dòng trùng JSON (cùng mã gọi 2 vai trò), giữ thứ tự xuất hiện', () => {
    const a = { mzh: '1', xm: 'A Binh' };
    const b = { mzh: '2', xm: 'B' };
    expect(dedupeRows([a, b, { ...a }, b])).toEqual([a, b]);
  });
  it('dòng khác key nhưng cùng giá trị không bị gộp sai', () => {
    expect(dedupeRows([{ a: 1 }, { b: 1 }])).toHaveLength(2);
  });
});

describe('orderNoOf / sqdhOf', () => {
  it('tìm OrderNo không phân biệt hoa/thường, cắt khoảng trắng', () => {
    expect(orderNoOf({ OrderNo: ' OD001 ' })).toBe('OD001');
    expect(orderNoOf({ orderno: 'OD002' })).toBe('OD002');
    expect(orderNoOf({ orderNo: 'OD003' })).toBe('OD003');
  });
  it('không có OrderNo -> null (không đoán khóa, không gọi chi tiết)', () => {
    expect(orderNoOf({ mzh: '2410120860003' })).toBeNull();
    expect(orderNoOf({ OrderNo: '' })).toBeNull();
    expect(orderNoOf({ OrderNo: 123 })).toBeNull();
  });
  it('tìm sqdh không phân biệt hoa/thường', () => {
    expect(sqdhOf({ SQDH: 'SQ001' })).toBe('SQ001');
    expect(sqdhOf({ sqdh: 'SQ002' })).toBe('SQ002');
    expect(sqdhOf({ mzh: '2410120860003' })).toBeNull();
  });
});
