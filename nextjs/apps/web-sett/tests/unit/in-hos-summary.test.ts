import { describe, expect, it } from 'vitest';
import {
  dynamicColumns,
  mergeInHosSummary,
  summaryCalls,
  summaryMissingLabels,
  zybzLabel,
  type InHosSummaryEntry,
} from '@/lib/in-hos-summary';

/**
 * Unit test logic thuần tóm tắt đợt nằm viện (lib/in-hos-summary.ts).
 * Dữ liệu mẫu lấy đúng shape + giá trị probe live 2026-12-12 ~04:43 ICT
 * (coordinator, qua BFF Sett 3521 — dùng đúng số này, không bịa thêm):
 * - InHosPatientQuery zyh=01000 -> 1 dòng thật: zyh "01000", xm "阿炳"
 *   (giữ nguyên chữ Trung thô, KHÔNG tự dịch), kh "10000", bqmc
 *   "Khu 1 Khoa Noi", cw "01", ryrq "2024-10-16 16:28:56", zyts 8,
 *   xb "1", zybz "3" (đã xuất viện), brxzmc "Tu chi tra", nl "25岁",
 *   cyrq "2024-10-24 00:00:00".
 * - InHosBillUnpaid zyh=01000 -> [] (0 dòng, CHƯA CÓ dữ liệu tiền thật).
 * - PatientLisReport ywlx=2 zyh=01000 -> [] "Không tìm thấy báo cáo xét nghiệm".
 * Không gọi Sett.API thật, không gọi BFF.
 */

// 1 dòng nội trú thật zyh=01000 (probe live, xem header file).
const PATIENT_01000 = {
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

describe('summaryCalls', () => {
  it('6 lần gọi đúng 3 BFF đã wire (zyh + kh mỗi BFF), không endpoint ghi', () => {
    const calls = summaryCalls('01000');
    expect(calls).toHaveLength(6);
    expect(calls.map((c) => c.url)).toEqual([
      '/api/sett/in-hos-patients?zyh=01000',
      '/api/sett/in-hos-patients?kh=01000',
      '/api/sett/in-hos-bill-unpaid?zyh=01000',
      '/api/sett/in-hos-bill-unpaid?kh=01000',
      '/api/sett/lis-report?ywlx=2&zyh=01000',
      '/api/sett/lis-report?ywlx=2&kh=01000',
    ]);
    expect(calls.map((c) => c.section)).toEqual([
      'in-hos-patients',
      'in-hos-patients',
      'in-hos-bill-unpaid',
      'in-hos-bill-unpaid',
      'lis-report',
      'lis-report',
    ]);
    expect(calls.some((c) => /pay|order-create|locker|booking|emr|bljg/i.test(c.url))).toBe(false);
  });
  it('chuẩn hóa mã (cắt khoảng trắng) trước khi gọi', () => {
    expect(summaryCalls(' 01000 ')[0].url).toBe('/api/sett/in-hos-patients?zyh=01000');
  });
});

describe('zybzLabel', () => {
  it('mã 3 (đã probe live là đã xuất viện) -> nhãn "Đã xuất viện (mã 3)"', () => {
    expect(zybzLabel('3')).toBe('Đã xuất viện (mã 3)');
  });
  it('mã khác chưa probe -> giữ mã thô, không đoán nghĩa', () => {
    expect(zybzLabel('1')).toBe('Mã 1 (chưa rõ nghĩa — giữ mã thô)');
    expect(zybzLabel('2')).toContain('Mã 2');
  });
  it('null -> "—"', () => {
    expect(zybzLabel(null)).toBe('—');
  });
});

describe('mergeInHosSummary', () => {
  it('zyh 01000 -> đủ field hành chính thật (giữ chữ Trung thô, không dịch)', () => {
    const entry = mergeInHosSummary([PATIENT_01000]);
    expect(entry).not.toBeNull();
    expect(entry!.zyh).toBe('01000');
    expect(entry!.xm).toBe('阿炳');
    expect(entry!.kh).toBe('10000');
    expect(entry!.bqmc).toBe('Khu 1 Khoa Noi');
    expect(entry!.cw).toBe('01');
    expect(entry!.ryrq).toBe('2024-10-16 16:28:56');
    expect(entry!.cyrq).toBe('2024-10-24 00:00:00');
    expect(entry!.zyts).toBe(8);
    expect(entry!.xb).toBe('1');
    expect(entry!.zybz).toBe('3');
    expect(entry!.brxzmc).toBe('Tu chi tra');
    expect(entry!.nl).toBe('25岁');
  });
  it('dòng trùng (gọi zyh và kh cùng trả) không nhân đôi đợt', () => {
    const entry = mergeInHosSummary([PATIENT_01000, { ...PATIENT_01000 }]);
    expect(entry!.zyh).toBe('01000');
  });
  it('không có dòng nào -> null (không bịa đợt nằm viện)', () => {
    expect(mergeInHosSummary([])).toBeNull();
  });
  it('field key hoa/thường lẫn lộn vẫn đọc được', () => {
    const entry = mergeInHosSummary([{ ZYH: '01000', XM: '阿炳', ZYTS: 8 }]);
    expect(entry!.zyh).toBe('01000');
    expect(entry!.xm).toBe('阿炳');
    expect(entry!.zyts).toBe(8);
  });
});

describe('summaryMissingLabels', () => {
  it('đợt 01000 đầy đủ field hành chính -> không thiếu gì', () => {
    const entry = mergeInHosSummary([PATIENT_01000])!;
    expect(summaryMissingLabels(entry)).toEqual([]);
  });
  it('đợt thiếu khu/giường/ngày ra viện -> ghi rõ từng field', () => {
    const base: InHosSummaryEntry = {
      zyh: '01001',
      xm: 'A Binh',
      kh: '10000',
      bqmc: null,
      cw: null,
      ryrq: '2024-10-16 16:28:56',
      cyrq: null,
      zyts: null,
      xb: null,
      zybz: '1',
      brxzmc: null,
      nl: null,
    };
    expect(summaryMissingLabels(base)).toEqual([
      'khu',
      'giường',
      'ngày ra viện',
      'số ngày nằm viện',
      'đối tượng',
      'tuổi',
    ]);
  });
});

describe('dynamicColumns', () => {
  it('hợp các key theo thứ tự xuất hiện, không đoán trước tên cột tiền', () => {
    expect(
      dynamicColumns([
        { zyh: '01000', je: 100 },
        { zyh: '01000', fyje: 50, bz: 'x' },
      ]),
    ).toEqual(['zyh', 'je', 'fyje', 'bz']);
  });
  it('0 dòng -> 0 cột (khối rỗng hiển thị empty, không bảng giả)', () => {
    expect(dynamicColumns([])).toEqual([]);
  });
});
