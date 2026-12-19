/**
 * dot-1414 — ngày ISO thô/format máy còn lại ngoài Sao kê/Tài khoản:
 * helper hiển thị dùng chung (lịch trực/hẹn, nội trú, hàng đợi, bệnh nhân)
 * phải ra vi-VN chắc chắn, không parse được thì '—' (không hiện chuỗi thô),
 * payload/logic (todayStr/scheduleOutDateOf/paradata) giữ nguyên.
 * TZ ghim Asia/Ho_Chi_Minh để ca ISO kèm múi giờ có kỳ vọng cố định.
 */
process.env.TZ = 'Asia/Ho_Chi_Minh';

import {
  formatDateVi,
  formatInHosDate,
  formatQueueTime,
  formatStatementValue,
  scheduleOutDateOf,
  scheduleTimeRange,
  todayStr,
} from '../sett-api';

describe('dot-1414 formatDateVi (lịch trực/hẹn, bệnh nhân)', () => {
  it('dạng máy -> dd/MM/yyyy, kể cả thiếu giây/múi giờ/gọn', () => {
    expect(formatDateVi('2024-10-12')).toBe('12/10/2024');
    expect(formatDateVi('2024-10-12T08:30')).toBe('12/10/2024');
    expect(formatDateVi('2024/10/12 08:30:00')).toBe('12/10/2024');
    expect(formatDateVi('20241012')).toBe('12/10/2024');
    expect(formatDateVi('20241012083000')).toBe('12/10/2024');
    expect(formatDateVi('12/10/2024')).toBe('12/10/2024');
    expect(formatDateVi('12-10-2024')).toBe('12/10/2024');
    expect(formatDateVi('2024-10-12T23:30:00Z')).toBe('13/10/2024'); // +07 qua ngày
    expect(formatDateVi('10/12/2024 8:30:00 AM')).toBe('12/10/2024'); // en-US MM/dd
    expect(formatDateVi('12/10/2024 8:30:00 CH')).toBe('12/10/2024'); // vi-VN SA/CH
  });

  it('không parse được/ngày không có thật -> —, không hiện chuỗi thô/mã nhúng', () => {
    expect(formatDateVi(null)).toBe('—');
    expect(formatDateVi(undefined)).toBe('—');
    expect(formatDateVi('')).toBe('—');
    expect(formatDateVi('không parse được')).toBe('—');
    expect(formatDateVi('2024-13-45')).toBe('—');
    expect(formatDateVi('2023-02-29')).toBe('—'); // 2023 không nhuận
    expect(formatDateVi('2024-02-29')).toBe('29/02/2024'); // 2024 nhuận
    expect(formatDateVi('ORD-2024-10-12')).toBe('—'); // mã nhúng ngày không bị cắt thành ngày
    expect(formatDateVi('2024-10-12T25:00:00')).toBe('—');
  });
});

describe('dot-1414 formatInHosDate (nội trú)', () => {
  it('thiếu giây/múi giờ không còn trả ISO thô', () => {
    expect(formatInHosDate('2024-10-16T10:20')).toBe('10:20 16/10/2024');
    expect(formatInHosDate('2024-10-16 16:28:56')).toBe('16:28:56 16/10/2024');
    expect(formatInHosDate('2024-10-16T16:28:56.123')).toBe('16:28:56 16/10/2024');
    expect(formatInHosDate('2024-10-16T09:28:56Z')).toBe('16:28:56 16/10/2024');
    expect(formatInHosDate('2024-10-24')).toBe('24/10/2024');
    expect(formatInHosDate('16/10/2024 4:28:56 CH')).toBe('16:28:56 16/10/2024');
  });

  it('không parse được -> —', () => {
    expect(formatInHosDate('2024-02-30 10:00:00')).toBe('—');
    expect(formatInHosDate('16-10-2024 25:00:00')).toBe('—');
    expect(formatInHosDate('không parse được')).toBe('—');
    expect(formatInHosDate(null)).toBe('—');
  });
});

describe('dot-1414 formatQueueTime (hàng đợi)', () => {
  it('chỉ-ngày không còn hiện yyyy-MM-dd thô', () => {
    expect(formatQueueTime('2024-10-12')).toBe('12/10/2024');
    expect(formatQueueTime('2024-10-12T08:30:00')).toBe('08:30 12/10');
    expect(formatQueueTime('2024-10-12T01:30:00Z')).toBe('08:30 12/10');
    expect(formatQueueTime('12/10/2024 8:30 SA')).toBe('08:30 12/10');
    expect(formatQueueTime('không parse được')).toBe('—');
    expect(formatQueueTime(null)).toBe('—');
  });
});

describe('dot-1414 scheduleTimeRange (khung giờ trực)', () => {
  it('giờ thuần/datetime máy -> HH:mm, giờ sai -> —', () => {
    expect(scheduleTimeRange({ PeriodStart: '08:00', PeriodEnd: '11:30' })).toBe('08:00 – 11:30');
    expect(scheduleTimeRange({ PeriodStart: '08:00:00', PeriodEnd: '11:30:00' })).toBe(
      '08:00 – 11:30',
    );
    expect(
      scheduleTimeRange({ PeriodStart: '2024-10-12 08:00:00', PeriodEnd: '2024-10-12T11:30:00' }),
    ).toBe('08:00 – 11:30');
    expect(
      scheduleTimeRange({
        PeriodDesc: 'Buổi sáng',
        PeriodStart: '2024-10-12T08:00:00',
        PeriodEnd: '11:30',
      }),
    ).toBe('Buổi sáng (08:00 – 11:30)');
    expect(scheduleTimeRange({ PeriodStart: '25:00', PeriodEnd: '11:30' })).toBe('—');
    expect(scheduleTimeRange({ PeriodDesc: 'Buổi sáng', PeriodStart: 'sai' })).toBe('Buổi sáng (—)');
    expect(scheduleTimeRange({})).toBe('—');
  });
});

describe('dot-1414 giữ payload/logic + mã consumer thật', () => {
  it('todayStr/scheduleOutDateOf vẫn yyyy-MM-dd cho logic, sao kê giữ mã', () => {
    expect(todayStr(new Date(2026, 11, 12))).toBe('2026-12-12');
    expect(scheduleOutDateOf({ OutDate: '2024-10-12 08:00:00' })).toBe('2024-10-12');
    expect(formatStatementValue('ORD-20241016-0001')).toBe('ORD-20241016-0001');
    expect(formatStatementValue('2024-10-16')).toBe('16/10/2024');
  });
});
