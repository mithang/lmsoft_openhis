import { describe, expect, it } from 'vitest';
import {
  buildVisitChoices,
  distinctMzhs,
  registrationCallsForMzhs,
  registrationRowsForMzh,
} from '@/lib/kiosk-derive';
import type { Row } from '@/lib/patient-lookup';

/**
 * Fixture theo đúng field Sett.API trả (định dạng ngày "YYYY-MM-DD HH:mm:ss").
 * Chỉ 1 dòng có giá trị đã probe live (dot-31): mzh 2410120860003, queno 3,
 * Khoa Noi, ghsj 2024-10-12 17:08:11. Các mzh/ngày còn lại là fixture tổng
 * hợp để test logic sắp xếp/gộp/khử trùng — KHÔNG phải dữ liệu thật.
 */
const REG_RECORDS: Row[] = [
  { mzh: '2410120860001', kh: '10000', xm: 'A Binh', blh: '11000', ghrq: '2024-10-10 09:15:00', ghf: 15, zlf: 0 },
  { mzh: '2410120860002', kh: '10000', xm: 'A Binh', blh: '11000', ghrq: '2024-10-11 10:30:00', ghf: 15, zlf: 0 },
  { mzh: '2410120860003', kh: '10000', xm: 'A Binh', blh: '11000', ghrq: '2024-10-12 17:08:11', ghf: 15, zlf: 0 },
  { mzh: '2410120860003', kh: '10000', xm: 'A Binh', blh: '11000', ghrq: '2024-10-12 17:08:11', ghf: 15, zlf: 0 },
  { mzh: '2410120860004', kh: '10000', xm: 'A Binh', blh: '11000', ghrq: '2024-10-12 08:00:00', ghf: 15, zlf: 0 },
  { kh: '10000', xm: 'A Binh', blh: '11000', ghrq: '2024-10-09 08:00:00', ghf: 15, zlf: 0 },
];

const REGISTRATIONS: Row[] = [
  {
    mzh: '2410120860003',
    blh: '11000',
    brxm: 'A Binh',
    ksmc: 'Khoa Noi',
    ysxm: null,
    ghsj: '2024-10-12 17:08:11',
    mjzbz: '1',
    mjzbzValue: '普通门诊',
    brxzmc: 'Tu chi tra',
    queno: 3,
    py: 'AB',
  },
];

describe('kiosk-derive.ts — dựng danh sách lần khám từ số thẻ (dot-33)', () => {
  it('gộp reg-record + registration: 4 lần khám, mới nhất lên đầu, trùng + thiếu mzh bị loại', () => {
    const choices = buildVisitChoices(REG_RECORDS, REGISTRATIONS);
    expect(choices.map((c) => c.mzh)).toEqual([
      '2410120860003',
      '2410120860004',
      '2410120860002',
      '2410120860001',
    ]);
  });

  it('lần khám có dòng registration thì đủ khoa + số chờ + ngày/giờ + tên', () => {
    const choices = buildVisitChoices(REG_RECORDS, REGISTRATIONS);
    expect(choices[0]).toEqual({
      mzh: '2410120860003',
      visitDate: '2024-10-12 17:08:11',
      ksmc: 'Khoa Noi',
      name: 'A Binh',
      queno: 3,
    });
  });

  it('lần khám không có dòng registration thì khoa + số chờ là null (không bịa 0)', () => {
    const choices = buildVisitChoices(REG_RECORDS, REGISTRATIONS);
    const withoutReg = choices.find((c) => c.mzh === '2410120860001');
    expect(withoutReg).toEqual({
      mzh: '2410120860001',
      visitDate: '2024-10-10 09:15:00',
      ksmc: null,
      name: 'A Binh',
      queno: null,
    });
  });

  it('rỗng 2 đầu vào → danh sách rỗng', () => {
    expect(buildVisitChoices([], [])).toEqual([]);
    expect(buildVisitChoices(REG_RECORDS, [])).toHaveLength(4);
    expect(buildVisitChoices([], REGISTRATIONS)).toHaveLength(1);
  });

  it('distinctMzhs + registrationCallsForMzhs: 1 lần gọi registration theo từng mzh', () => {
    expect(distinctMzhs(REG_RECORDS)).toEqual([
      '2410120860001',
      '2410120860002',
      '2410120860003',
      '2410120860004',
    ]);
    const calls = registrationCallsForMzhs(distinctMzhs(REG_RECORDS));
    expect(calls).toHaveLength(4);
    expect(calls.map((c) => c.url)).toEqual([
      '/api/sett/registration?q=2410120860001&rows=50&page=1',
      '/api/sett/registration?q=2410120860002&rows=50&page=1',
      '/api/sett/registration?q=2410120860003&rows=50&page=1',
      '/api/sett/registration?q=2410120860004&rows=50&page=1',
    ]);
    expect(calls.every((c) => c.section === 'registration')).toBe(true);
  });
});

describe('kiosk-derive.ts — dòng registration của 1 mzh đã chọn', () => {
  it('chỉ trả dòng đúng mzh', () => {
    const rows = registrationRowsForMzh(REGISTRATIONS, '2410120860003');
    expect(rows).toHaveLength(1);
    expect(rows[0]?.queno).toBe(3);
  });

  it('mzh không có ca chờ / mzh rỗng → danh sách rỗng', () => {
    expect(registrationRowsForMzh(REGISTRATIONS, '2410120860001')).toEqual([]);
    expect(registrationRowsForMzh(REGISTRATIONS, '')).toEqual([]);
    expect(registrationRowsForMzh(REGISTRATIONS, '   ')).toEqual([]);
  });
});
