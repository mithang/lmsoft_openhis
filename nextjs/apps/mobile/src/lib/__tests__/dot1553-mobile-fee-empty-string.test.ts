/**
 * dot-1553 — màn tiếp theo sau dot-1544 (nội trú): thẻ thu phí
 * (thu-phi) render `field ?? '—'` cho field chuỗi của
 * BillUnpaidRow/BillItemRow (cfh/cflxmc/ksmc/ysmc/yp/dw, khai
 * z.string().nullable().optional()) và sl
 * (z.number().nullable().optional()), nên chuỗi rỗng/toàn khoảng
 * trắng lọt qua zod và hiện trống sau nhãn "Đơn/Mã thuốc/Số lượng";
 * đoạn phụ `row.ksmc ? …`, `row.ysmc ? ' · BS …'` và
 * `row.dw ? ' · Đơn vị …'` với chuỗi toàn khoảng trắng còn truthy
 * -> hiện đoạn trống. Dùng lại formatTextValue dot-1536 fail-closed
 * '—' (ksmc/ysmc/dw -> '' để ẩn đoạn), giữ 0 thật (sl) và chuỗi/mã
 * thật (yp giữ số 0 đầu). presIdOf vẫn là nguồn logic mã đơn; chỉ
 * hiển thị presId qua helper để null -> '—'.
 */
import { readFileSync } from 'fs';
import { join } from 'path';
import {
  BillItemRowSchema,
  BillUnpaidRowSchema,
  formatTextValue,
  presIdOf,
} from '../sett-api';

describe('dot-1553 formatTextValue (thẻ thu phí chuỗi rỗng)', () => {
  it('chuỗi rỗng/toàn khoảng trắng/null/undefined -> —', () => {
    for (const v of ['', '   ', '\t\n', null, undefined]) {
      expect(formatTextValue(v)).toBe('—');
    }
  });

  it('fallback ẩn đoạn phụ (ksmc/ysmc/dw) cũng fail-closed khi rỗng', () => {
    expect(formatTextValue('', '')).toBe('');
    expect(formatTextValue('  ', '')).toBe('');
    expect(formatTextValue(null, '')).toBe('');
  });

  it('0 thật giữ nguyên, cả số lẫn chuỗi; chuỗi/mã thật giữ nguyên vẹn', () => {
    expect(formatTextValue(0)).toBe('0');
    expect(formatTextValue('0')).toBe('0');
    expect(formatTextValue(1)).toBe('1');
    expect(formatTextValue('100000')).toBe('100000');
    expect(formatTextValue('  Khoa Nội  ')).toBe('Khoa Nội');
    // yp là mã thuốc: giữ số 0 đầu, không format thành số
    expect(formatTextValue('00001899')).toBe('00001899');
    expect(formatTextValue('CF001')).toBe('CF001');
    expect(formatTextValue('Viên')).toBe('Viên');
  });

  it('object/mảng/bool/vô cực -> —, không hiện chuỗi thô/[object Object]', () => {
    for (const v of [{}, { cfh: 'A' }, [], ['A'], true, false, NaN, Infinity, -Infinity]) {
      expect(formatTextValue(v)).toBe('—');
      expect(formatTextValue(v, '')).toBe('');
    }
  });

  it('chuỗi hợp đồng: schema thu phí nhận chuỗi rỗng rồi hiển thị —/ẩn đoạn, sl 0 giữ 0', () => {
    const unpaid = BillUnpaidRowSchema.parse({
      cfnm: '   ',
      cfh: '',
      cflxmc: ' ',
      ksmc: '   ',
      ysmc: '',
      zje: 0,
    });
    expect(formatTextValue(presIdOf(unpaid as unknown as Record<string, unknown>))).toBe('—');
    expect(formatTextValue(unpaid.cfh)).toBe('—');
    expect(formatTextValue(unpaid.cflxmc)).toBe('—');
    expect(formatTextValue(unpaid.ksmc, '')).toBe('');
    expect(formatTextValue(unpaid.ysmc, '')).toBe('');

    const item = BillItemRowSchema.parse({
      yp: '',
      cflxmc: '  ',
      cfh: '',
      dw: '   ',
      sl: 0,
    });
    expect(formatTextValue(item.yp)).toBe('—');
    expect(formatTextValue(item.cflxmc)).toBe('—');
    expect(formatTextValue(item.cfh)).toBe('—');
    expect(formatTextValue(item.dw, '')).toBe('');
    expect(formatTextValue(item.sl)).toBe('0');
  });

  it('dòng thật giữ nguyên mã/chuỗi/số lượng', () => {
    const unpaid = BillUnpaidRowSchema.parse({
      cfnm: 100000,
      cfh: 'CF001',
      cflxmc: 'Đơn thuốc thường',
      ksmc: 'Khoa Nội',
      ysmc: 'A Binh',
      zje: 6500,
    });
    expect(formatTextValue(presIdOf(unpaid as unknown as Record<string, unknown>))).toBe('100000');
    expect(formatTextValue(unpaid.cfh)).toBe('CF001');
    expect(formatTextValue(unpaid.cflxmc)).toBe('Đơn thuốc thường');
    expect(formatTextValue(unpaid.ksmc, '')).toBe('Khoa Nội');
    expect(formatTextValue(unpaid.ysmc, '')).toBe('A Binh');

    const item = BillItemRowSchema.parse({
      yp: '00001899',
      cflxmc: 'Đơn thuốc thường',
      cfh: 'CF001',
      dw: 'Viên',
      sl: 1,
    });
    expect(formatTextValue(item.yp)).toBe('00001899');
    expect(formatTextValue(item.cflxmc)).toBe('Đơn thuốc thường');
    expect(formatTextValue(item.cfh)).toBe('CF001');
    expect(formatTextValue(item.dw, '')).toBe('Viên');
    expect(formatTextValue(item.sl)).toBe('1');
  });

  it('thu-phi dùng helper cho mọi field thẻ, không còn ??/truthy lọt chuỗi rỗng', () => {
    const src = readFileSync(join(__dirname, '../../../app/(tabs)/thu-phi.tsx'), 'utf8');
    const cards = src.slice(src.indexOf('function UnpaidRow'), src.indexOf('export default'));
    const count = (s: string) => cards.split(s).length - 1;
    expect(count('formatTextValue(presId)')).toBe(1);
    expect(count('formatTextValue(row.cfh)')).toBe(2);
    expect(count('formatTextValue(row.cflxmc)')).toBe(2);
    expect(count("formatTextValue(row.ksmc, '')")).toBe(1);
    expect(count("formatTextValue(row.ysmc, '')")).toBe(1);
    expect(count('formatTextValue(row.yp)')).toBe(1);
    expect(count("formatTextValue(row.dw, '')")).toBe(1);
    expect(count('formatTextValue(row.sl)')).toBe(1);
    expect(cards).not.toContain("?? '—'");
    expect(cards).not.toMatch(/row\.ksmc \?/);
    expect(cards).not.toMatch(/row\.ysmc \?/);
    expect(cards).not.toMatch(/row\.dw \?/);
  });
});
