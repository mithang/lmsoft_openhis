import { describe, expect, it } from 'vitest';
import {
  distinctDoctors,
  doctorLabel,
  filterQueueRowsByDoctor,
  UNASSIGNED_DOCTOR_LABEL,
} from '@/lib/doctor-queue';
import type { QueueRow } from '@/lib/queue-board';

/**
 * Unit dot-42 — lib lọc hàng đợi theo bác sĩ #47.
 * Fixture: dòng thật duy nhất trên demo (A Binh, queno 3, ysxm null, Khoa Noi)
 * + 2 dòng giả định có bác sĩ (chỉ dùng trong test, không phải dữ liệu app).
 */
const DEMO_ROW: QueueRow = {
  mzh: '2410120860003',
  brxm: 'A Binh',
  ksmc: 'Khoa Noi',
  ysxm: null,
  ghsj: '2024-10-12 17:08:11',
  queno: 3,
};

const ROWS: QueueRow[] = [
  DEMO_ROW,
  { mzh: '1', brxm: 'BN mot', ksmc: 'Khoa Noi', ysxm: 'Nguyen Van A', queno: 1 },
  { mzh: '2', brxm: 'BN hai', ksmc: 'Khoa Noi', ysxm: 'Tran Thi B', queno: 2 },
  { mzh: '3', brxm: 'BN ba', ksmc: 'Khoa Noi', ysxm: 'Nguyen Van A', queno: 4 },
  { mzh: '4', brxm: 'BN bon', ksmc: 'Khoa Noi', ysxm: '  ', queno: 5 },
];

describe('doctorLabel — nhãn bác sĩ #47', () => {
  it('ysxm null/rỗng/khoảng trắng -> "Chưa phân bác sĩ", không bịa tên', () => {
    expect(doctorLabel(null)).toBe('Chưa phân bác sĩ');
    expect(doctorLabel(undefined)).toBe('Chưa phân bác sĩ');
    expect(doctorLabel('')).toBe('Chưa phân bác sĩ');
    expect(doctorLabel('   ')).toBe('Chưa phân bác sĩ');
  });

  it('ysxm có tên -> giữ nguyên, chỉ trim khoảng trắng thừa', () => {
    expect(doctorLabel('Nguyen Van A')).toBe('Nguyen Van A');
    expect(doctorLabel('  Tran Thi B  ')).toBe('Tran Thi B');
  });

  it('hằng UNASSIGNED_DOCTOR_LABEL đúng nhãn hiển thị trên dòng', () => {
    expect(UNASSIGNED_DOCTOR_LABEL).toBe('Chưa phân bác sĩ');
  });
});

describe('distinctDoctors — bác sĩ đang có ca chờ #47', () => {
  it('demo chỉ 1 ca chưa phân bác sĩ -> dropdown chỉ có đúng 1 mục', () => {
    expect(distinctDoctors([DEMO_ROW])).toEqual(['Chưa phân bác sĩ']);
  });

  it('khử trùng theo nhãn + xếp theo tên vi-VN', () => {
    expect(distinctDoctors(ROWS)).toEqual([
      'Chưa phân bác sĩ',
      'Nguyen Van A',
      'Tran Thi B',
    ]);
  });

  it('danh sách rỗng -> dropdown rỗng', () => {
    expect(distinctDoctors([])).toEqual([]);
  });
});

describe('filterQueueRowsByDoctor — lọc client-side #47', () => {
  it('bác sĩ rỗng -> trả nguyên danh sách (mặc định "Tất cả bác sĩ")', () => {
    expect(filterQueueRowsByDoctor(ROWS, '')).toEqual(ROWS);
    expect(filterQueueRowsByDoctor(ROWS, '   ')).toEqual(ROWS);
  });

  it('lọc theo tên bác sĩ -> chỉ các ca của bác sĩ đó', () => {
    const out = filterQueueRowsByDoctor(ROWS, 'Nguyen Van A');
    expect(out.map((r) => r.mzh)).toEqual(['1', '3']);
  });

  it('không phân biệt hoa thường, bỏ khoảng trắng thừa', () => {
    const out = filterQueueRowsByDoctor(ROWS, '  nguyen van a ');
    expect(out.map((r) => r.mzh)).toEqual(['1', '3']);
  });

  it('"Chưa phân bác sĩ" -> chỉ các ca ysxm null/rỗng', () => {
    const out = filterQueueRowsByDoctor(ROWS, 'Chưa phân bác sĩ');
    expect(out.map((r) => r.mzh)).toEqual(['2410120860003', '4']);
  });

  it('bác sĩ không có ca chờ -> danh sách rỗng (không phải lỗi)', () => {
    expect(filterQueueRowsByDoctor(ROWS, 'Le Van C')).toEqual([]);
  });
});
