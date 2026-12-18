import { describe, expect, it } from 'vitest';
import {
  buildQueueTicket,
  KIOSK_IDLE_SECONDS_DEFAULT,
  KIOSK_LIMITS,
  maskLookupCode,
  maskPatientName,
  normalizeScannedCode,
  parseIdleSeconds,
  ticketFromQueueRow,
} from '@/lib/kiosk';

/** Dòng đăng ký thật đã probe live (Sett.API 7002, mzh 2410120860003, queno 3). */
const REAL_ROW = {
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
};

describe('kiosk.ts — che tên bệnh nhân (tính năng #22)', () => {
  it('giữ chữ cái đầu mỗi từ, che phần còn lại, giữ nguyên tên gọi', () => {
    expect(maskPatientName('Nguyễn Văn An')).toBe('N*** V*** An');
    expect(maskPatientName('Trần Thị Bích Ngọc')).toBe('T*** T*** B*** Ngọc');
  });

  it('từ 1 chữ cái giữ nguyên; từ cuối (tên gọi) giữ nguyên', () => {
    expect(maskPatientName('A Binh')).toBe('A Binh');
  });

  it('1 từ duy nhất là tên gọi nên giữ nguyên', () => {
    expect(maskPatientName('An')).toBe('An');
  });

  it('khoảng trắng thừa + rỗng/null → "—"', () => {
    expect(maskPatientName('  Nguyễn   Văn An  ')).toBe('N*** V*** An');
    expect(maskPatientName('')).toBe('—');
    expect(maskPatientName('   ')).toBe('—');
    expect(maskPatientName(null)).toBe('—');
    expect(maskPatientName(undefined)).toBe('—');
  });
});

describe('kiosk.ts — phiếu số chờ (tính năng #22)', () => {
  it('dựng phiếu từ dữ liệu đã hiển thị: queno/khoa/bác sĩ/giờ + mã đã che, không tên BN', () => {
    const ticket = buildQueueTicket({
      queno: 3,
      ksmc: 'Khoa Noi',
      ysxm: null,
      ghsj: '2024-10-12 17:08:11',
      code: '10000',
    });
    expect(ticket).toEqual({
      queno: 3,
      ksmc: 'Khoa Noi',
      ysxm: null,
      ghsj: '2024-10-12 17:08:11',
      maskedCode: '10**0',
    });
    expect(JSON.stringify(ticket)).not.toContain('Binh');
  });

  it('ticketFromQueueRow lấy đúng field từ dòng hàng đợi thật', () => {
    const ticket = ticketFromQueueRow(REAL_ROW, '10000');
    expect(ticket.queno).toBe(3);
    expect(ticket.ksmc).toBe('Khoa Noi');
    expect(ticket.ghsj).toBe('2024-10-12 17:08:11');
    expect(ticket.maskedCode).toBe('10**0');
  });

  it('maskLookupCode: giữ 2 đầu + 1 cuối, che giữa; mã ngắn giữ ký tự đầu', () => {
    expect(maskLookupCode('10000')).toBe('10**0');
    expect(maskLookupCode('2410120860003')).toBe('24**********3');
    expect(maskLookupCode('abc')).toBe('a**');
    expect(maskLookupCode('ab')).toBe('a*');
    expect(maskLookupCode('')).toBe('—');
    expect(maskLookupCode(null)).toBe('—');
  });
});

describe('kiosk.ts — parse ?idle= (tính năng #22)', () => {
  it('mặc định 60 khi thiếu/không phải số', () => {
    expect(KIOSK_IDLE_SECONDS_DEFAULT).toBe(60);
    expect(parseIdleSeconds(null)).toBe(60);
    expect(parseIdleSeconds(undefined)).toBe(60);
    expect(parseIdleSeconds('abc')).toBe(60);
    expect(parseIdleSeconds('')).toBe(60);
  });

  it('nhận số nguyên trong [10, 300]', () => {
    expect(parseIdleSeconds('10')).toBe(10);
    expect(parseIdleSeconds('120')).toBe(120);
    expect(parseIdleSeconds('300')).toBe(300);
  });

  it('ngoài khoảng → 60 mặc định', () => {
    expect(parseIdleSeconds('5')).toBe(60);
    expect(parseIdleSeconds('9')).toBe(60);
    expect(parseIdleSeconds('301')).toBe(60);
    expect(parseIdleSeconds('0')).toBe(60);
    expect(parseIdleSeconds('-30')).toBe(60);
  });
});

describe('kiosk.ts — chuẩn hóa mã quét (tính năng #22)', () => {
  it('bỏ ký tự điều khiển cuối mã quét (CR/LF của keyboard-wedge) + khoảng trắng', () => {
    expect(normalizeScannedCode('10000\r\n')).toBe('10000');
    expect(normalizeScannedCode('10000\r')).toBe('10000');
    expect(normalizeScannedCode('  10000\t\n')).toBe('10000');
    expect(normalizeScannedCode('10000')).toBe('10000');
  });

  it('không bỏ ký tự giữa mã', () => {
    expect(normalizeScannedCode('24 1012')).toBe('24 1012');
  });
});

describe('kiosk.ts — banner giới hạn thật (tính năng #22)', () => {
  it('ghi rõ CHỈ tra cứu + in phiếu, KHÔNG đăng ký mới / đổi trạng thái tiếp đón, máy ảnh, mã thẻ mẫu 1 bệnh nhân', () => {
    const joined = KIOSK_LIMITS.join('\n');
    expect(joined).toContain('CHỈ tra cứu + in phiếu số chờ');
    expect(joined).toContain('KHÔNG tự đăng ký khám mới');
    expect(joined).toContain('KHÔNG đổi trạng thái tiếp đón');
    expect(joined).toContain('cần quyết mở khóa ghi');
    expect(joined).toContain('cần quyết mở khóa ghi');
    expect(joined).toContain('quyền máy ảnh');
    expect(joined).toContain('kh 10000');
  });
});
