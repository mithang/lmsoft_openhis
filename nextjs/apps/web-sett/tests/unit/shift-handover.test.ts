import { describe, expect, it } from 'vitest';
import { partitionInHosByDischarge, todayStrVn } from '@/lib/shift-handover';
import type { Row } from '@/lib/patient-lookup';

/**
 * Unit dot-74 — Bảng tin ca trực / bàn giao ca #74.
 * Fixture = dòng thật đã probe live dot-74 (InHosPatientQuery paradata
 * rỗng, zyh=01000): 阿炳, kh 10000, bqmc "Khu 1 Khoa Noi", cw 01, ryrq
 * "2024-10-16 16:28:56", cyrq "2024-10-24 00:00:00", zyts 8, zybz "3",
 * brxzmc "Tu chi tra", nl "25岁".
 * Các dòng "đang nằm" là dòng GIẢ ĐỊNH chỉ dùng trong test (demo thật chỉ
 * có 1 dòng đã xuất viện, 0 dòng đang nằm) — không phải dữ liệu thật,
 * không hiển thị ra UI.
 */
const REAL_DISCHARGED: Row = {
  zyh: '01000',
  xm: '阿炳',
  kh: '10000',
  bqmc: 'Khu 1 Khoa Noi',
  cw: '01',
  ryrq: '2024-10-16 16:28:56',
  cyrq: '2024-10-24 00:00:00',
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

const HYPOTHETICAL_IN_EMPTY_STR: Row = {
  ...REAL_DISCHARGED,
  zyh: '01002',
  xm: 'Bệnh nhân đang nằm cyrq rỗng (giả định, chỉ dùng trong test)',
  zybz: '1',
  cyrq: '',
  zyts: 1,
};

describe('dot-74 #74 — tách nội trú theo ngày ra viện (cyrq), KHÔNG theo zybz', () => {
  it('BN thật 01000 (cyrq 2024-10-24) -> đã ra viện, kể cả khi zybz khác 3', () => {
    const part = partitionInHosByDischarge([REAL_DISCHARGED]);
    expect(part.inHos).toEqual([]);
    expect(part.discharged).toHaveLength(1);
    expect(part.discharged[0].zyh).toBe('01000');
    expect(part.discharged[0].xm).toBe('阿炳');
    expect(part.discharged[0].cyrq).toBe('2024-10-24 00:00:00');
    expect(part.discharged[0].zyts).toBe(8);
    // zybz không quyết định chiều tách: cyrq có giá trị mà zybz=1 vẫn là đã ra.
    const wrongZybz = partitionInHosByDischarge([{ ...REAL_DISCHARGED, zybz: '1' }]);
    expect(wrongZybz.discharged).toHaveLength(1);
    expect(wrongZybz.inHos).toEqual([]);
  });

  it('cyrq rỗng/null -> đang nằm, kể cả khi zybz=3', () => {
    const part = partitionInHosByDischarge([HYPOTHETICAL_IN, HYPOTHETICAL_IN_EMPTY_STR]);
    expect(part.inHos).toHaveLength(2);
    expect(part.discharged).toEqual([]);
    // zybz=3 nhưng chưa có cyrq thì KHÔNG xếp vào đã ra viện ở trang này.
    const zybz3NoCyrq = partitionInHosByDischarge([{ ...HYPOTHETICAL_IN, zybz: '3' }]);
    expect(zybz3NoCyrq.inHos).toHaveLength(1);
    expect(zybz3NoCyrq.discharged).toEqual([]);
  });

  it('trộn thật + giả định: 2 đang nằm / 1 đã ra viện, giữ thứ tự Sett.API', () => {
    const part = partitionInHosByDischarge([HYPOTHETICAL_IN, REAL_DISCHARGED, HYPOTHETICAL_IN_EMPTY_STR]);
    expect(part.inHos.map((e) => e.zyh)).toEqual(['01001', '01002']);
    expect(part.discharged.map((e) => e.zyh)).toEqual(['01000']);
  });

  it('danh sách rỗng (Y009 empty / không có BN) -> cả 2 nhóm rỗng', () => {
    const part = partitionInHosByDischarge([]);
    expect(part.inHos).toEqual([]);
    expect(part.discharged).toEqual([]);
  });

  it('khử trùng theo mẫu dot-11: cùng zyh 2 lần chỉ tính 1', () => {
    const part = partitionInHosByDischarge([REAL_DISCHARGED, { ...REAL_DISCHARGED }]);
    expect(part.discharged).toHaveLength(1);
  });
});

describe('dot-74 #74 — ngày hôm nay theo giờ Việt Nam (Asia/Ho_Chi_Minh)', () => {
  it('23:30 UTC ngày 12 -> 13/12 giờ VN (không sai 1 ngày như todayStr UTC)', () => {
    expect(todayStrVn(new Date('2026-12-12T23:30:00Z'))).toBe('2026-12-13');
  });

  it('16:30 UTC ngày 12 -> vẫn 12/12 giờ VN', () => {
    expect(todayStrVn(new Date('2026-12-12T16:30:00Z'))).toBe('2026-12-12');
  });

  it('00:30 UTC ngày 13 -> 13/12 giờ VN', () => {
    expect(todayStrVn(new Date('2026-12-13T00:30:00Z'))).toBe('2026-12-13');
  });
});
