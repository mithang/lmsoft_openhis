import { describe, expect, it } from 'vitest';
import {
  buildRecordSummary,
  identityFromRows,
  RECORD_SUMMARY_LIMIT,
  RECORD_SUMMARY_RECENT_VISITS,
  sumVisitFees,
} from '@/lib/record-summary';
import { mergeVisitTimeline } from '@/lib/visit-timeline';

/**
 * Unit test logic thuần tóm tắt hồ sơ một trang (lib/record-summary.ts).
 * Dữ liệu mẫu lấy đúng shape + giá trị probe live đã biết (không gọi
 * Sett.API thật, không gọi BFF):
 * - reg-record kh=10000 -> 4 dòng thật: xm "A Binh", ghf 0, zlf 5/15/15/15
 *   (tổng 50), mzh 2410221740001 / 2410221410001 / ... (ngày 22/10/2024).
 * - InHosPatientQuery zyh=01000 -> 1 dòng thật: xm "阿炳" (giữ nguyên chữ
 *   Trung thô, KHÔNG tự dịch), kh "10000", bqmc "Khu 1 Khoa Noi", cw "01",
 *   ryrq "2024-10-16 16:28:56", cyrq "2024-10-24 00:00:00", zyts 8,
 *   zybz "3" (đã xuất viện), brxzmc "Tu chi tra", nl "25岁".
 * - InHosBillUnpaid + PatientLisReport ywlx=2 zyh=01000 -> [] (0 dòng).
 */

// 4 dòng đăng ký ngoại trú thật (kh=10000), mới nhất lên đầu theo ghrq.
const REG_RECORDS = [
  { mzh: '2410221740001', kh: '10000', xm: 'A Binh', blh: 'BLH001', ghf: 0, zlf: 5, ghrq: '2024-10-22 17:33:16', brxz: '1', mjzbz: '1', ghzt: '1' },
  { mzh: '2410221410001', kh: '10000', xm: 'A Binh', blh: 'BLH001', ghf: 0, zlf: 15, ghrq: '2024-10-22 11:25:00', brxz: '1', mjzbz: '1', ghzt: '1' },
  { mzh: '2410210900001', kh: '10000', xm: 'A Binh', blh: 'BLH001', ghf: 0, zlf: 15, ghrq: '2024-10-21 09:00:00', brxz: '1', mjzbz: '1', ghzt: '1' },
  { mzh: '2410200800001', kh: '10000', xm: 'A Binh', blh: 'BLH001', ghf: 0, zlf: 15, ghrq: '2024-10-20 08:00:00', brxz: '1', mjzbz: '1', ghzt: '1' },
];

// Đăng ký chờ khám bổ sung khoa/bác sĩ/số thứ tự cho 2 lần khám mới nhất.
const REGISTRATIONS = [
  { mzh: '2410221740001', brxm: 'A Binh', blh: 'BLH001', ksmc: 'Khoa Noi', ysxm: 'BS A', queno: 3, ghsj: '2024-10-22 17:33:16', brxzmc: 'Tu chi tra', mjzbzValue: 'Kham moi' },
  { mzh: '2410221410001', brxm: 'A Binh', blh: 'BLH001', ksmc: 'Khoa Noi', ysxm: 'BS B', queno: 5, ghsj: '2024-10-22 11:25:00', brxzmc: 'Tu chi tra', mjzbzValue: 'Kham moi' },
];

const IN_HOS_PATIENT_01000 = {
  zyh: '01000',
  xm: '阿炳',
  kh: '10000',
  bqmc: 'Khu 1 Khoa Noi',
  cw: '01',
  ryrq: '2024-10-16 16:28:56',
  cyrq: '2024-10-24 00:00:00',
  zyts: 8,
  xb: '1',
  zybz: '3',
  brxzmc: 'Tu chi tra',
  nl: '25岁',
};

describe('record-summary — giới hạn 4 lần khám + hằng số giới hạn thật', () => {
  it('hiển thị tối đa 4 lần khám gần nhất', () => {
    expect(RECORD_SUMMARY_RECENT_VISITS).toBe(4);
  });

  it('ghi rõ đây là tóm tắt hành chính + viện phí, không phải tóm tắt y khoa', () => {
    expect(RECORD_SUMMARY_LIMIT).toContain('không phải tóm tắt y khoa');
    expect(RECORD_SUMMARY_LIMIT).toContain('chẩn đoán');
    expect(RECORD_SUMMARY_LIMIT).toContain('dị ứng');
    expect(RECORD_SUMMARY_LIMIT).toContain('tiêm chủng');
    expect(RECORD_SUMMARY_LIMIT).toContain('thuốc đang dùng');
  });
});

describe('identityFromRows — định danh từ hồ sơ đăng ký (#2)', () => {
  it('lấy tên/kh/mzh/blh từ dòng reg-record đầu tiên', () => {
    expect(identityFromRows(REG_RECORDS, [])).toEqual({
      name: 'A Binh',
      kh: '10000',
      mzh: '2410221740001',
      blh: 'BLH001',
    });
  });

  it('bù tên từ registration (brxm) khi reg-record không có tên', () => {
    expect(identityFromRows([], REGISTRATIONS)).toEqual({
      name: 'A Binh',
      kh: null,
      mzh: '2410221740001',
      blh: 'BLH001',
    });
  });

  it('không có dòng nào -> null', () => {
    expect(identityFromRows([], [])).toBeNull();
  });
});

describe('sumVisitFees — tổng ghf+zlf', () => {
  it('4 lần khám demo: 0+5 + 0+15 + 0+15 + 0+15 = 50', () => {
    const entries = mergeVisitTimeline(REG_RECORDS, REGISTRATIONS);
    expect(entries).toHaveLength(4);
    expect(sumVisitFees(entries)).toBe(50);
  });

  it('không lần nào có phí -> null (không hiện 0 ₫ giả)', () => {
    const entries = mergeVisitTimeline(
      [{ mzh: '1', kh: '10000', xm: 'A Binh', ghrq: '2024-10-22 10:00:00' }],
      [],
    );
    expect(sumVisitFees(entries)).toBeNull();
  });
});

describe('buildRecordSummary — ghép #2 + #6 + #7 thành một trang', () => {
  it('đủ 4 khối với dữ liệu demo: định danh + 4 lần khám + đợt nằm viện + tổng phí 50', () => {
    const s = buildRecordSummary({
      regRecords: REG_RECORDS,
      registrations: REGISTRATIONS,
      inHosPatients: [IN_HOS_PATIENT_01000],
      unpaidBills: [],
      lisReports: [],
    });
    expect(s.hasData).toBe(true);
    expect(s.identity).toEqual({ name: 'A Binh', kh: '10000', mzh: '2410221740001', blh: 'BLH001' });
    expect(s.totalVisitCount).toBe(4);
    expect(s.recentVisits).toHaveLength(4);
    expect(s.recentVisits[0].mzh).toBe('2410221740001');
    expect(s.recentVisits[0].ksmc).toBe('Khoa Noi');
    expect(s.recentVisitsTotalFee).toBe(50);
    expect(s.allVisitsTotalFee).toBe(50);
    // Đợt nằm viện: giữ nguyên tên thô tiếng Trung, không tự dịch.
    expect(s.inHos?.zyh).toBe('01000');
    expect(s.inHos?.xm).toBe('阿炳');
    expect(s.inHos?.ryrq).toBe('2024-10-16 16:28:56');
    expect(s.inHos?.cyrq).toBe('2024-10-24 00:00:00');
    expect(s.inHos?.zyts).toBe(8);
    expect(s.inHos?.cw).toBe('01');
    // Nợ nội trú + xét nghiệm demo rỗng thật (0 dòng).
    expect(s.unpaidBillCount).toBe(0);
    expect(s.lisReportCount).toBe(0);
  });

  it('chỉ hiển thị 4 lần gần nhất khi có 5 lần khám (lần cũ nhất rơi ra)', () => {
    const extra = {
      mzh: '2410190700001', kh: '10000', xm: 'A Binh', blh: 'BLH001',
      ghf: 0, zlf: 10, ghrq: '2024-10-19 07:00:00', brxz: '1', mjzbz: '1', ghzt: '1',
    };
    const s = buildRecordSummary({
      regRecords: [...REG_RECORDS, extra],
      registrations: REGISTRATIONS,
      inHosPatients: [IN_HOS_PATIENT_01000],
      unpaidBills: [],
      lisReports: [],
    });
    expect(s.totalVisitCount).toBe(5);
    expect(s.recentVisits).toHaveLength(4);
    expect(s.recentVisits.map((v) => v.mzh)).not.toContain('2410190700001');
    // Tổng 4 lần hiển thị = 50; tổng tất cả 5 lần = 60.
    expect(s.recentVisitsTotalFee).toBe(50);
    expect(s.allVisitsTotalFee).toBe(60);
  });

  it('không có đợt nằm viện: inHos null, hasData vẫn true nhờ lần khám', () => {
    const s = buildRecordSummary({
      regRecords: REG_RECORDS,
      registrations: REGISTRATIONS,
      inHosPatients: [],
      unpaidBills: [],
      lisReports: [],
    });
    expect(s.inHos).toBeNull();
    expect(s.hasData).toBe(true);
    expect(s.recentVisits).toHaveLength(4);
  });

  it('mã không khớp gì: tất cả rỗng, hasData false', () => {
    const s = buildRecordSummary({
      regRecords: [],
      registrations: [],
      inHosPatients: [],
      unpaidBills: [],
      lisReports: [],
    });
    expect(s.hasData).toBe(false);
    expect(s.identity).toBeNull();
    expect(s.inHos).toBeNull();
    expect(s.recentVisits).toHaveLength(0);
    expect(s.recentVisitsTotalFee).toBeNull();
    expect(s.allVisitsTotalFee).toBeNull();
  });

  it('nhiều đợt nằm viện: lấy đợt có ngày nhập viện mới nhất', () => {
    const older = { ...IN_HOS_PATIENT_01000, zyh: '00999', ryrq: '2024-09-01 10:00:00', cyrq: '2024-09-05 00:00:00', zyts: 4 };
    const s = buildRecordSummary({
      regRecords: REG_RECORDS,
      registrations: REGISTRATIONS,
      inHosPatients: [older, IN_HOS_PATIENT_01000],
      unpaidBills: [],
      lisReports: [],
    });
    expect(s.inHos?.zyh).toBe('01000');
  });
});
