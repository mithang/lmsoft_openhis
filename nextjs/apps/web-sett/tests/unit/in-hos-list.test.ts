import { describe, expect, it } from 'vitest';
import {
  IN_HOS_FILTER_LABELS,
  filterInHosByStatus,
  inHosStatus,
  inHosStatusText,
  inHosSummaryUrl,
  toDischargeEntry,
} from '@/lib/in-hos-list';
import type { Row } from '@/lib/patient-lookup';

/**
 * Unit dot-44 — Danh sách bệnh nhân nội trú #49.
 * Fixture = dòng thật đã probe live 2026-12-12 (InHosPatientQuery paradata
 * rỗng + verify dot-11/dot-41, zyh=01000): 阿炳, kh 10000, bqmc "Khu 1 Khoa
 * Noi", cw 01, ryrq "2024-10-16 16:28:56", cyrq "2024-10-24", zyts 8, zybz
 * "3" (đã xuất viện), brxzmc "Tu chi tra", nl "25岁".
 * Các dòng "đang nằm" là dòng GIẢ ĐỊNH chỉ dùng trong test (demo thật chỉ
 * có 1 dòng đã xuất viện) — không phải dữ liệu thật, không hiển thị ra UI.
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

const HYPOTHETICAL_IN: Row = {
  ...REAL_DISCHARGED,
  zyh: '01001',
  xm: 'Bệnh nhân đang nằm (giả định, chỉ dùng trong test)',
  zybz: '1',
  cyrq: null,
  zyts: 3,
};

const HYPOTHETICAL_IN_ZERO: Row = {
  ...REAL_DISCHARGED,
  zyh: '01002',
  xm: 'Bệnh nhân đang nằm mã 0 (giả định, chỉ dùng trong test)',
  zybz: '0',
  cyrq: null,
  zyts: 1,
};

describe('dot-44 #49 — trạng thái nội trú (zybz=3 đã ra, còn lại đang nằm)', () => {
  it('inHosStatus: chỉ "3" (chuỗi hoặc số) là đã xuất viện', () => {
    expect(inHosStatus(REAL_DISCHARGED)).toBe('discharged');
    expect(inHosStatus({ zybz: 3 })).toBe('discharged');
    expect(inHosStatus(HYPOTHETICAL_IN)).toBe('in');
    expect(inHosStatus(HYPOTHETICAL_IN_ZERO)).toBe('in');
    expect(inHosStatus({})).toBe('in');
  });

  it('filterInHosByStatus: all giữ tất cả, in/discharged lọc đúng chiều', () => {
    const rows = [HYPOTHETICAL_IN, REAL_DISCHARGED, HYPOTHETICAL_IN_ZERO];
    expect(filterInHosByStatus(rows, 'all')).toEqual(rows);
    expect(filterInHosByStatus(rows, 'discharged')).toEqual([REAL_DISCHARGED]);
    expect(filterInHosByStatus(rows, 'in')).toEqual([HYPOTHETICAL_IN, HYPOTHETICAL_IN_ZERO]);
    expect(filterInHosByStatus([], 'in')).toEqual([]);
  });

  it('filterInHosByStatus: key Sett.API không phân biệt hoa/thường', () => {
    expect(filterInHosByStatus([{ ZYH: '01003', ZYBZ: '3' }], 'discharged')).toHaveLength(1);
    expect(filterInHosByStatus([{ ZYH: '01003', ZYBZ: '3' }], 'in')).toHaveLength(0);
  });

  it('nhãn nút lọc đúng 3 trạng thái', () => {
    expect(IN_HOS_FILTER_LABELS).toEqual({ all: 'Tất cả', in: 'Đang nằm', discharged: 'Đã xuất viện' });
  });
});

describe('dot-44 #49 — nhãn trạng thái hiển thị (không đoán nghĩa mã khác)', () => {
  it('zybz=3 -> "Đã xuất viện (mã 3)"', () => {
    expect(inHosStatusText(toDischargeEntry(REAL_DISCHARGED))).toBe('Đã xuất viện (mã 3)');
  });

  it('zybz khác -> "Đang nằm" + ghi rõ mã thô', () => {
    expect(inHosStatusText(toDischargeEntry(HYPOTHETICAL_IN))).toBe('Đang nằm (mã zybz: 1)');
    expect(inHosStatusText(toDischargeEntry(HYPOTHETICAL_IN_ZERO))).toBe('Đang nằm (mã zybz: 0)');
  });

  it('không có zybz -> "Đang nằm" (không ghi mã giả)', () => {
    expect(inHosStatusText(toDischargeEntry({ zyh: '01004' }))).toBe('Đang nằm');
  });
});

describe('dot-44 #49 — link sang tóm tắt đợt nằm viện #7', () => {
  it('ưu tiên ?zyh= khi có số nội trú', () => {
    expect(inHosSummaryUrl(toDischargeEntry(REAL_DISCHARGED))).toBe('/tom-tat-nam-vien?zyh=01000');
  });

  it('không có zyh thì dùng ?code= với số thẻ kh', () => {
    expect(inHosSummaryUrl({ ...toDischargeEntry(REAL_DISCHARGED), zyh: null })).toBe(
      '/tom-tat-nam-vien?code=10000',
    );
  });
});
