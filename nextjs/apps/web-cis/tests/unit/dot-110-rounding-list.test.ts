import { describe, expect, it } from 'vitest';
import { InHosPatientRowSchema } from '@/lib/settapi';
import {
  ROUNDING_FILTER_LABELS,
  ROUNDING_LIMITS,
  doctorAdviceUrl,
  filterRoundingRows,
  formatRoundingDate,
  patient360Url,
  roundingStatus,
  roundingStatusText,
  toRoundingRow,
  wardOptions,
  type RoundingRow,
} from '@/lib/rounding-list';

/**
 * Unit dot-110 #121 — danh sách đi buồng nội trú (rounding list).
 * Dữ liệu thật: 1 dòng census duy nhất của demo, probe-gate dot-110
 * (probe-12e-rerun.json — khớp probe 12e): zyh 01000, xm 阿炳 (tiếng
 * Trung giữ nguyên văn, không dịch), nl "25岁", bqmc "Khu 1 Khoa Noi",
 * cw "01", ryrq 2024-10-16 16:28:56, cyrq 2024-10-24, zybz "3" (đã ra
 * viện), zyts 8. Số y lệnh dài hạn: 4 dòng thật trong zy_cqyz (SQL
 * read-only dot-110) — trùng probe dot-101 (tab cq, zyh 01000).
 */
const REAL_CENSUS_ROW = {
  zyh: '01000',
  xm: '阿炳',
  xb: '1',
  zybz: '3',
  brxzmc: 'Tu chi tra',
  kh: '10000',
  nl: '25岁',
  cw: '01',
  ryrq: '2024-10-16 16:28:56',
  cyrq: '2024-10-24 00:00:00',
  bqmc: 'Khu 1 Khoa Noi',
  zyts: 8,
};

const REAL_ROW: RoundingRow = toRoundingRow(REAL_CENSUS_ROW, 4);

describe('InHosPatientRowSchema (Sett.API InHosPatientQuery)', () => {
  it('parse đúng dòng census thật duy nhất của demo', () => {
    const parsed = InHosPatientRowSchema.parse(REAL_CENSUS_ROW);
    expect(parsed.zyh).toBe('01000');
    expect(parsed.xm).toBe('阿炳');
    expect(parsed.zybz).toBe('3');
    expect(parsed.zyts).toBe(8);
    expect(parsed.bqmc).toBe('Khu 1 Khoa Noi');
    expect(parsed.cw).toBe('01');
  });
});

describe('roundingStatus / roundingStatusText', () => {
  it('zybz "3" -> đã ra viện', () => {
    expect(roundingStatus(REAL_ROW)).toBe('discharged');
    expect(roundingStatusText(REAL_ROW)).toBe('Đã ra viện (mã 3)');
  });
  it('zybz khác 3 -> đang nằm, giữ mã thô (không đoán nghĩa)', () => {
    expect(roundingStatus({ ...REAL_ROW, zybz: '1' })).toBe('in');
    expect(roundingStatusText({ ...REAL_ROW, zybz: '1' })).toBe('Đang nằm (mã zybz: 1)');
  });
  it('thiếu zybz -> đang nằm', () => {
    expect(roundingStatus({ ...REAL_ROW, zybz: null })).toBe('in');
    expect(roundingStatusText({ ...REAL_ROW, zybz: null })).toBe('Đang nằm');
  });
});

describe('filterRoundingRows / wardOptions', () => {
  const inRow: RoundingRow = toRoundingRow(
    { ...REAL_CENSUS_ROW, zyh: '01001', xm: 'BN đang nằm (giả lập test)', zybz: '1', bqmc: 'Khu 2 Khoa Ngoai' },
    0,
  );
  const rows = [REAL_ROW, inRow];

  it('lọc "Đang nằm" trên dữ liệu demo thật -> rỗng (BN duy nhất đã ra viện)', () => {
    expect(filterRoundingRows([REAL_ROW], 'in', '')).toEqual([]);
  });
  it('lọc "Đã ra viện" -> đúng 1 dòng thật', () => {
    expect(filterRoundingRows(rows, 'discharged', '')).toEqual([REAL_ROW]);
  });
  it('lọc "Tất cả" -> đủ 2 dòng, giữ thứ tự Sett.API trả về', () => {
    expect(filterRoundingRows(rows, 'all', '')).toEqual(rows);
  });
  it('lọc theo khu/buồng (bqmc khớp chính xác)', () => {
    expect(filterRoundingRows(rows, 'all', 'Khu 1 Khoa Noi')).toEqual([REAL_ROW]);
    expect(filterRoundingRows(rows, 'all', 'Khu 2 Khoa Ngoai')).toEqual([inRow]);
    expect(filterRoundingRows(rows, 'all', 'Khu không có')).toEqual([]);
  });
  it('kết hợp trạng thái + khu', () => {
    expect(filterRoundingRows(rows, 'in', 'Khu 1 Khoa Noi')).toEqual([]);
    expect(filterRoundingRows(rows, 'in', 'Khu 2 Khoa Ngoai')).toEqual([inRow]);
  });
  it('wardOptions: distinct bqmc, đã sắp xếp', () => {
    expect(wardOptions(rows)).toEqual(['Khu 1 Khoa Noi', 'Khu 2 Khoa Ngoai']);
    expect(wardOptions([REAL_ROW])).toEqual(['Khu 1 Khoa Noi']);
  });
  it('nhãn lọc đủ 3 trạng thái', () => {
    expect(ROUNDING_FILTER_LABELS).toEqual({ all: 'Tất cả', in: 'Đang nằm', discharged: 'Đã ra viện' });
  });
});

describe('toRoundingRow', () => {
  it('gắn số y lệnh dài hạn thật (4) vào dòng census', () => {
    expect(REAL_ROW.cqCount).toBe(4);
    expect(REAL_ROW.zyh).toBe('01000');
  });
  it('cqCount null khi BFF y-lệnh lỗi (UI hiện "—", không hỏng danh sách)', () => {
    expect(toRoundingRow(REAL_CENSUS_ROW, null).cqCount).toBeNull();
  });
});

describe('patient360Url / doctorAdviceUrl', () => {
  it('link 360° mang đủ zyh + xm (encode tên tiếng Trung)', () => {
    expect(patient360Url(REAL_ROW)).toBe(
      `/ho-so-benh-nhan-360?zyh=01000&xm=${encodeURIComponent('阿炳')}`,
    );
  });
  it('link y lệnh mang zyh + tab dài hạn cq', () => {
    expect(doctorAdviceUrl(REAL_ROW)).toBe('/danh-sach-noi-tru/y-lenh?zyh=01000&yzlx=cq');
  });
});

describe('formatRoundingDate', () => {
  it("'2024-10-16 16:28:56' -> '16/10/2024' (chỉ lấy ngày, bỏ giờ)", () => {
    expect(formatRoundingDate('2024-10-16 16:28:56')).toBe('16/10/2024');
  });
  it("rỗng/null -> '—'", () => {
    expect(formatRoundingDate(null)).toBe('—');
    expect(formatRoundingDate('')).toBe('—');
  });
  it('chuỗi lạ giữ nguyên văn', () => {
    expect(formatRoundingDate('không phải ngày')).toBe('không phải ngày');
  });
});

describe('ROUNDING_LIMITS', () => {
  it('ghi đủ 6 giới hạn thật (chỉ đọc, demo 1 BN đã ra viện, không sinh hiệu/lab, cw thô, tên chưa dịch, 15 action còn chặn)', () => {
    expect(ROUNDING_LIMITS).toHaveLength(6);
    expect(ROUNDING_LIMITS.join(' ')).toContain('chỉ đọc');
    expect(ROUNDING_LIMITS.join(' ')).toContain('rỗng thật');
    expect(ROUNDING_LIMITS.join(' ')).toContain('sinh hiệu');
    expect(ROUNDING_LIMITS.join(' ')).toContain('không phải số giường thật');
    expect(ROUNDING_LIMITS.join(' ')).toContain('tiếng Trung');
    expect(ROUNDING_LIMITS.join(' ')).toContain('15 action');
  });
});
