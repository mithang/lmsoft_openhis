import { describe, expect, it } from 'vitest';
import {
  DISCHARGED_ZYBZ,
  dischargeSummaryUrl,
  filterDischarged,
  formatDischargeDate,
  isDischarged,
  toDischargeEntry,
} from '@/lib/discharge-list';
import type { Row } from '@/lib/patient-lookup';

/**
 * Unit dot-41 — Danh sách ra viện #45.
 * Fixture = dòng thật đã probe live 2026-12-12 ~17:26 ICT (InHosPatientQuery
 * paradata rỗng) + verify dot-11 (zyh=01000): 阿炳, kh 10000, bqmc "Khu 1
 * Khoa Noi", cw 01, ryrq "2024-10-16 16:28:56", cyrq "2024-10-24", zyts 8,
 * zybz "3" (đã xuất viện), brxzmc "Tu chi tra", nl "25岁".
 */
const REAL_DISCHARGED: Row = {
  zyh: '01000',
  xm: '阿炳',
  kh: '10000',
  bqmc: 'Khu 1 Khoa Noi',
  cw: '01',
  ryrq: '2024-10-16 16:28:56',
  cyrq: '2024-10-24',
  zyts: 8,
  zybz: '3',
  brxzmc: 'Tu chi tra',
  nl: '25岁',
};

const STILL_IN_HOS: Row = { ...REAL_DISCHARGED, zyh: '01001', xm: 'Bệnh nhân đang nằm', zybz: '1', cyrq: null, zyts: 3 };

describe('dot-41 #45 — lọc ra viện (zybz=3)', () => {
  it('DISCHARGED_ZYBZ là "3"', () => {
    expect(DISCHARGED_ZYBZ).toBe('3');
  });

  it('isDischarged: chỉ "3" (chuỗi hoặc số) là đã xuất viện', () => {
    expect(isDischarged(REAL_DISCHARGED)).toBe(true);
    expect(isDischarged({ zybz: 3 })).toBe(true);
    expect(isDischarged(STILL_IN_HOS)).toBe(false);
    expect(isDischarged({ zybz: '0' })).toBe(false);
    expect(isDischarged({})).toBe(false);
  });

  it('filterDischarged: giữ đúng dòng zybz=3, bỏ dòng đang nằm', () => {
    expect(filterDischarged([STILL_IN_HOS, REAL_DISCHARGED])).toEqual([REAL_DISCHARGED]);
    expect(filterDischarged([STILL_IN_HOS])).toEqual([]);
    expect(filterDischarged([])).toEqual([]);
  });

  it('filterDischarged: key Sett.API không phân biệt hoa/thường', () => {
    expect(filterDischarged([{ ZYH: '01002', ZYBZ: '3' }])).toHaveLength(1);
  });

  it('toDischargeEntry: map đúng mọi field của dòng thật 01000', () => {
    const e = toDischargeEntry(REAL_DISCHARGED);
    expect(e).toEqual({
      zyh: '01000',
      xm: '阿炳',
      kh: '10000',
      ryrq: '2024-10-16 16:28:56',
      cyrq: '2024-10-24',
      zyts: 8,
      bqmc: 'Khu 1 Khoa Noi',
      cw: '01',
      zybz: '3',
      brxzmc: 'Tu chi tra',
      nl: '25岁',
    });
  });

  it('toDischargeEntry: field thiếu -> null, không bịa', () => {
    const e = toDischargeEntry({ zyh: '01003', zybz: '3' });
    expect(e.xm).toBeNull();
    expect(e.cyrq).toBeNull();
    expect(e.zyts).toBeNull();
  });
});

describe('dot-41 #45 — định dạng ngày ra/vào viện', () => {
  it('ngày chỉ-ngày "2024-10-24" -> "24/10/2024", KHÔNG thêm giờ 07:00 giả', () => {
    expect(formatDischargeDate('2024-10-24')).toBe('24/10/2024');
  });

  it('ngày + giờ "2024-10-16 16:28:56" -> "16:28:56 16/10/2024" (đúng formatDateTimeVi vi-VN có sẵn)', () => {
    expect(formatDischargeDate('2024-10-16 16:28:56')).toBe('16:28:56 16/10/2024');
  });

  it('null/rỗng -> "—"', () => {
    expect(formatDischargeDate(null)).toBe('—');
    expect(formatDischargeDate('')).toBe('—');
    expect(formatDischargeDate('   ')).toBe('—');
  });
});

describe('dot-41 #45 — link sang tóm tắt đợt nằm viện #7', () => {
  it('ưu tiên ?zyh= khi có số nội trú', () => {
    expect(dischargeSummaryUrl(toDischargeEntry(REAL_DISCHARGED))).toBe('/tom-tat-nam-vien?zyh=01000');
  });

  it('không có zyh thì dùng ?code= với số thẻ kh', () => {
    expect(dischargeSummaryUrl({ ...toDischargeEntry(REAL_DISCHARGED), zyh: null })).toBe(
      '/tom-tat-nam-vien?code=10000',
    );
  });

  it('không có cả zyh lẫn kh thì về trang #7 trống', () => {
    expect(
      dischargeSummaryUrl({ ...toDischargeEntry(REAL_DISCHARGED), zyh: null, kh: null }),
    ).toBe('/tom-tat-nam-vien');
  });
});
