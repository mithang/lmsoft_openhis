import { describe, expect, it } from 'vitest';
import {
  distinctRegistrationMzhs,
  feeByMzh,
  groupByPaymentObject,
  paymentObjectLabel,
  regRecordCallsForMzhs,
} from '@/lib/payment-object-groups';

/**
 * Unit test #36 — Chờ khám + phí khám theo đối tượng thanh toán (dot-21).
 * Fixture 1 = dữ liệu thật demo: 1 ca "Tu chi tra" (mzh 2410120860003)
 * + reg-record zlf 15 / ghf 0 -> total 15, avg 15, feeCases 1.
 * Fixture 2 = tổng hợp nhiều nhóm: 2 đối tượng, 1 ca không có
 * reg-record, brxzmc null -> "Chưa rõ đối tượng", 1 mzh có 2 dòng
 * reg-record -> cộng dồn. Không mock dữ liệu production, không bịa BN.
 */

describe('paymentObjectLabel', () => {
  it('giữ nguyên giá trị thô brxzmc, trim khoảng trắng', () => {
    expect(paymentObjectLabel('Tu chi tra')).toBe('Tu chi tra');
    expect(paymentObjectLabel('  BHYT  ')).toBe('BHYT');
  });

  it('null / rỗng / chỉ khoảng trắng -> "Chưa rõ đối tượng"', () => {
    expect(paymentObjectLabel(null)).toBe('Chưa rõ đối tượng');
    expect(paymentObjectLabel(undefined)).toBe('Chưa rõ đối tượng');
    expect(paymentObjectLabel('')).toBe('Chưa rõ đối tượng');
    expect(paymentObjectLabel('   ')).toBe('Chưa rõ đối tượng');
  });
});

describe('feeByMzh', () => {
  it('cộng dồn mọi dòng cùng mzh (ghf + zlf)', () => {
    const { totalByMzh, hasFeeMzhs } = feeByMzh([
      { mzh: '2410120860003', ghf: 0, zlf: 15 },
      { mzh: '2410120860003', ghf: 5, zlf: 5 },
      { mzh: '2410120860004', ghf: 0, zlf: 5 },
    ]);
    expect(totalByMzh.get('2410120860003')).toBe(25);
    expect(totalByMzh.get('2410120860004')).toBe(5);
    expect(hasFeeMzhs.has('2410120860003')).toBe(true);
  });

  it('bỏ qua dòng không có mzh và dòng ghf/zlf đều không phải số', () => {
    const { totalByMzh, hasFeeMzhs } = feeByMzh([
      { mzh: null, ghf: 0, zlf: 15 },
      { mzh: '2410120860005', ghf: null, zlf: null },
      { mzh: '2410120860006', ghf: 0, zlf: null },
    ]);
    expect(totalByMzh.size).toBe(1);
    expect(totalByMzh.get('2410120860006')).toBe(0);
    expect(hasFeeMzhs.has('2410120860005')).toBe(false);
    expect(hasFeeMzhs.has('2410120860006')).toBe(true);
  });
});

describe('groupByPaymentObject — dữ liệu thật demo', () => {
  it('1 ca "Tu chi tra", reg-record zlf 15 / ghf 0 -> total 15, avg 15, feeCases 1', () => {
    const groups = groupByPaymentObject(
      [{ mzh: '2410120860003', brxzmc: 'Tu chi tra' }],
      [{ mzh: '2410120860003', ghf: 0, zlf: 15 }],
    );
    expect(groups).toHaveLength(1);
    expect(groups[0]).toEqual({
      label: 'Tu chi tra',
      count: 1,
      totalFee: 15,
      feeCases: 1,
      avgFee: 15,
    });
  });

  it('tổng 50 ₫ của 4 lần khám timeline #6 KHÔNG phải tổng của ca đang chờ', () => {
    // 4 dòng reg-record của cùng 1 BN (4 mzh khác nhau, zlf 5/15/15/15)
    // nhưng chỉ 1 mzh là ca đang chờ -> nhóm chỉ tính phí của ca đó (15 ₫).
    const groups = groupByPaymentObject(
      [{ mzh: '2410120860003', brxzmc: 'Tu chi tra' }],
      [
        { mzh: '2410120860001', ghf: 0, zlf: 5 },
        { mzh: '2410120860002', ghf: 0, zlf: 15 },
        { mzh: '2410120860003', ghf: 0, zlf: 15 },
        { mzh: '2410120860004', ghf: 0, zlf: 15 },
      ],
    );
    expect(groups).toHaveLength(1);
    expect(groups[0].totalFee).toBe(15);
    expect(groups[0].totalFee).not.toBe(50);
  });
});

describe('groupByPaymentObject — fixture tổng hợp nhiều nhóm', () => {
  it('2 đối tượng, 1 ca không có reg-record, brxzmc null, 1 mzh 2 dòng cộng dồn', () => {
    const groups = groupByPaymentObject(
      [
        { mzh: 'M1', brxzmc: 'Tu chi tra' },
        { mzh: 'M2', brxzmc: 'Tu chi tra' },
        { mzh: 'M3', brxzmc: 'BHYT' },
        { mzh: 'M4', brxzmc: null },
        { mzh: 'M5', brxzmc: 'BHYT' },
      ],
      [
        { mzh: 'M1', ghf: 0, zlf: 15 },
        { mzh: 'M1', ghf: 10, zlf: 5 },
        { mzh: 'M3', ghf: 0, zlf: 20 },
        // M2: không có reg-record -> không có phí. M4/M5: không có dòng nào.
      ],
    );
    expect(groups).toHaveLength(3);
    // Xếp theo số ca giảm dần: "Tu chi tra" (2) trước "BHYT" (2) theo
    // nhãn vi-VN ("BHYT" < "Tu chi tra" — B trước T), rồi "Chưa rõ đối tượng" (1).
    expect(groups.map((g) => g.label)).toEqual(['BHYT', 'Tu chi tra', 'Chưa rõ đối tượng']);
    const bhyt = groups.find((g) => g.label === 'BHYT')!;
    expect(bhyt.count).toBe(2);
    expect(bhyt.totalFee).toBe(20);
    expect(bhyt.feeCases).toBe(1);
    expect(bhyt.avgFee).toBe(20);
    const tuChi = groups.find((g) => g.label === 'Tu chi tra')!;
    expect(tuChi.count).toBe(2);
    expect(tuChi.totalFee).toBe(30); // M1 cộng dồn 15 + 15
    expect(tuChi.feeCases).toBe(1); // chỉ M1 có phí, M2 không
    expect(tuChi.avgFee).toBe(30);
    const unknown = groups.find((g) => g.label === 'Chưa rõ đối tượng')!;
    expect(unknown).toEqual({
      label: 'Chưa rõ đối tượng',
      count: 1,
      totalFee: 0,
      feeCases: 0,
      avgFee: null,
    });
  });

  it('ca không có mzh vẫn đếm vào nhóm nhưng không có phí', () => {
    const groups = groupByPaymentObject(
      [{ mzh: null, brxzmc: 'BHYT' }],
      [{ mzh: 'M1', ghf: 0, zlf: 10 }],
    );
    expect(groups).toHaveLength(1);
    expect(groups[0].count).toBe(1);
    expect(groups[0].feeCases).toBe(0);
    expect(groups[0].avgFee).toBeNull();
  });

  it('danh sách rỗng -> 0 nhóm', () => {
    expect(groupByPaymentObject([], [])).toEqual([]);
  });
});

describe('distinctRegistrationMzhs / regRecordCallsForMzhs', () => {
  it('dedupe + tối đa 50 mzh, bỏ qua mzh rỗng', () => {
    const rows = [
      { mzh: 'M1' },
      { mzh: 'M1' },
      { mzh: '  ' },
      { mzh: null },
      ...Array.from({ length: 60 }, (_, i) => ({ mzh: `M${i + 2}` })),
    ];
    const mzhs = distinctRegistrationMzhs(rows);
    expect(mzhs).toHaveLength(50);
    expect(mzhs[0]).toBe('M1');
    expect(new Set(mzhs).size).toBe(50);
  });

  it('URL BFF reg-record theo từng mzh', () => {
    const calls = regRecordCallsForMzhs(['2410120860003', '2410120860003', '']);
    expect(calls).toEqual([{ url: '/api/sett/reg-record?mzh=2410120860003' }]);
  });
});
