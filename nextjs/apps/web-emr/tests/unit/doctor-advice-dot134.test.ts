import { describe, expect, it } from 'vitest';
import {
  ADVICE_COLUMNS,
  ADVICE_DETAILS,
  YZLX_OPTIONS,
  adviceCellText,
  parseDoctorAdviceQuery,
} from '@/lib/doctor-advice';
import { DoctorAdviceSchema } from '@/lib/manage-api';

/**
 * dot-134 #147 — xem y lệnh EMR chỉ-đọc. Dòng mẫu đúng shape probe-gate
 * dot-134 (zyh 01000 yzlx cq, 4 dòng, code 10000): Yzlx/Yzzt/Sl là số,
 * Zh/Tzr/DeptName/Yztag/YztagName null, Yzlb mojibake nguyên văn.
 */
const PROBE_ROW = {
  Yzlb: 'Dài h?n',
  Yzlx: 1,
  Kssj: '2024-01-01 08:00:00',
  Ysmc: 'Bác sĩ demo',
  Yzmc: '藿香正气软胶囊',
  Yzjl: '1',
  Yfmc: 'Uống',
  Yzpcmc: 'bid',
  Zh: null,
  Tzsj: '',
  Tzr: null,
  Zxr: '',
  Yzzt: 1,
  Shsj: '',
  Zxsj: '',
  DeptName: null,
  Yztag: null,
  YztagName: null,
  Xmdm: '00000001',
  Sl: 2,
  Zycldw: 'hộp',
};

describe('parseDoctorAdviceQuery', () => {
  it('thiếu tham số → mặc định zyh 01000, yzlx cq', () => {
    expect(parseDoctorAdviceQuery(new URLSearchParams())).toEqual({ zyh: '01000', yzlx: 'cq' });
  });

  it('trim zyh và nhận đủ 4 loại yzlx whitelist', () => {
    for (const o of YZLX_OPTIONS) {
      expect(parseDoctorAdviceQuery(new URLSearchParams({ zyh: ' 01000 ', yzlx: o.value }))).toEqual({
        zyh: '01000',
        yzlx: o.value,
      });
    }
  });

  it('zyh rỗng/toàn khoảng trắng → null (400)', () => {
    expect(parseDoctorAdviceQuery(new URLSearchParams({ zyh: '' }))).toBeNull();
    expect(parseDoctorAdviceQuery(new URLSearchParams({ zyh: '   ' }))).toBeNull();
  });

  it('yzlx ngoài whitelist → null (400)', () => {
    expect(parseDoctorAdviceQuery(new URLSearchParams({ zyh: '01000', yzlx: 'xx' }))).toBeNull();
    expect(parseDoctorAdviceQuery(new URLSearchParams({ zyh: '01000', yzlx: '' }))).toBeNull();
  });
});

describe('DoctorAdviceSchema', () => {
  it('parse dòng đúng shape probe-gate, giữ nguyên văn mojibake + tiếng Trung', () => {
    const row = DoctorAdviceSchema.parse(PROBE_ROW);
    expect(row.Yzlb).toBe('Dài h?n');
    expect(row.Yzmc).toBe('藿香正气软胶囊');
    expect(row.Sl).toBe(2);
    expect(row.Zh).toBeNull();
  });

  it('cột bảng + chi tiết đều nằm trong keys của dòng probe', () => {
    const keys = new Set(Object.keys(PROBE_ROW));
    for (const c of [...ADVICE_COLUMNS, ...ADVICE_DETAILS]) {
      expect(keys.has(c.field), c.field).toBe(true);
    }
  });
});

describe('adviceCellText', () => {
  it('null/undefined/rỗng → —, số và chuỗi nguyên văn', () => {
    expect(adviceCellText(null)).toBe('—');
    expect(adviceCellText(undefined)).toBe('—');
    expect(adviceCellText('  ')).toBe('—');
    expect(adviceCellText(0)).toBe('0');
    expect(adviceCellText('Dài h?n')).toBe('Dài h?n');
  });
});
