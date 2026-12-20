import { describe, expect, it } from 'vitest';
import { wrapHerpParamPayload } from '@/lib/herp-actions';

/** dot-2066 (verify61 residual): BillPayGrid main/qybm/ngày guard
 * mẫu identityText dot-2060/2065. */
describe('dot-2066 Herp BillPayGrid guard', () => {
  const fixed = { FPDM: ' ', FPH: ' ', FPBHCXTJ: ' ' };

  it('main object thuần đã bọc giữ nguyên; main mảng/chuỗi/bool/Infinity bọc lại từ phẳng', () => {
    const already = { main: { QYBM: 'CTA', QSRQ: '20261201' } };
    expect(wrapHerpParamPayload('BillPayGrid', already)).toEqual(already);
    for (const main of [['CTA'], 'CTA', true, Infinity, NaN, 151]) {
      expect(wrapHerpParamPayload('BillPayGrid', {
        main, qybm: 'CTA', QSRQ: '2026-12-01', JZRQ: '2026-12-20',
      })).toEqual({
        main: { QSRQ: '20261201', JZRQ: '20261220', QYBM: 'CTA', ...fixed },
      });
    }
    // main rác + không có trường phẳng: main dựng đủ khóa '' gốc.
    expect(wrapHerpParamPayload('BillPayGrid', { main: ['x'] })).toEqual({
      main: { QSRQ: '', JZRQ: '', QYBM: '', ...fixed },
    });
  });

  it('qybm object/mảng/bool/Infinity/chuỗi Infinity lùi QYBM thật; số hữu hạn giữ', () => {
    for (const qybm of [['CTA'], { code: 'CTA' }, true, Infinity, NaN, 'Infinity', 'NaN', '  ']) {
      expect(wrapHerpParamPayload('BillPayGrid', { qybm, QYBM: 'QY01' }))
        .toMatchObject({ main: { QYBM: 'QY01' } });
    }
    expect(wrapHerpParamPayload('BillPayGrid', { qybm: ' CTA ' }))
      .toMatchObject({ main: { QYBM: 'CTA' } });
    expect(wrapHerpParamPayload('BillPayGrid', { qybm: 151 }))
      .toMatchObject({ main: { QYBM: '151' } });
    expect(wrapHerpParamPayload('BillPayGrid', { qybm: ['CTA'] }))
      .toMatchObject({ main: { QYBM: '' } });
  });

  it('ngày chuỗi Infinity/NaN/object/mảng/bool thành rỗng; ngày thật bỏ dấu gạch', () => {
    expect(wrapHerpParamPayload('BillPayGrid', {
      qybm: 'CTA', QSRQ: 'Infinity', JZRQ: '2026-12-20',
    })).toMatchObject({ main: { QSRQ: '', JZRQ: '20261220' } });
    for (const bad of ['NaN', { y: 2026 }, ['2026-12-01'], true, Infinity, 20261201]) {
      expect(wrapHerpParamPayload('BillPayGrid', { QSRQ: bad, JZRQ: bad }))
        .toMatchObject({ main: { QSRQ: '', JZRQ: '' } });
    }
  });
});
