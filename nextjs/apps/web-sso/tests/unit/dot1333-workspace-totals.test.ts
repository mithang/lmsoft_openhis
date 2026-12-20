import { describe, expect, it } from 'vitest';
import { TOTAL_COLUMNS, totalColumnsForDuty } from '@/lib/workspace-totals';

// dot-1333 Dot A: khóa tập cột/nhãn theo DutyTabInit() WorkSpace.cshtml gốc.
describe('workspace totals — cột theo vai trò (dot-1333)', () => {
  it('tollman đúng 5 cột gốc, đúng thứ tự và nhãn', () => {
    expect(totalColumnsForDuty('tollman')).toEqual([
      { key: 'brxz', header: 'Loại bệnh nhân' },
      { key: 'ghrc', header: 'Số lượng đăng ký khám' },
      { key: 'thrc', header: 'Số lượng hủy đăng ký khám' },
      { key: 'jsje', header: 'Số tiền thanh toán' },
      { key: 'tfje', header: 'Số tiền hoàn trả' },
    ]);
  });

  it('Doctor đúng 4 cột gốc, đúng thứ tự và nhãn', () => {
    expect(totalColumnsForDuty('Doctor')).toEqual([
      { key: 'brxz', header: 'Loại bệnh nhân' },
      { key: 'jzrc', header: 'Số lượng người khám' },
      { key: 'kfje', header: 'Số tiền kê đơn' },
      { key: 'jsje', header: 'Số tiền thanh toán' },
    ]);
  });

  it('Nurse đúng 7 cột gốc, đúng thứ tự và nhãn', () => {
    expect(totalColumnsForDuty('Nurse')).toEqual([
      { key: 'brxz', header: 'Loại bệnh nhân' },
      { key: 'yrqrc', header: 'Vào khu hôm nay' },
      { key: 'wrqrc', header: 'Chờ vào khu hôm nay' },
      { key: 'jrcqrc', header: 'Ra khỏi khu hôm nay' },
      { key: 'jrwcqrc', header: 'Lượt người đang nằm viện' },
      { key: 'zcw', header: 'Tổng số giường' },
      { key: 'sycw', header: 'Số giường trống còn lại' },
    ]);
  });

  it('ẩn cflx và cột null của vai trò khác; brxz không dùng nhãn map chung', () => {
    const all = Object.values(TOTAL_COLUMNS).flat();
    expect(all.map((c) => c.key)).not.toContain('cflx');
    // 13 field có nhãn gốc, không header nào là tên field thô
    expect(new Set(all.map((c) => c.key)).size).toBe(13);
    for (const c of all) expect(c.header).not.toBe(c.key);
    expect(all.find((c) => c.key === 'brxz')?.header).toBe('Loại bệnh nhân');
    // cột của vai trò khác không lọt sang
    expect(totalColumnsForDuty('tollman').map((c) => c.key)).not.toContain('zcw');
    expect(totalColumnsForDuty('Nurse').map((c) => c.key)).not.toContain('ghrc');
  });

  it('vai trò lạ/chưa tải -> không cột, không lộ field thô', () => {
    expect(totalColumnsForDuty(null)).toEqual([]);
    expect(totalColumnsForDuty(undefined)).toEqual([]);
    expect(totalColumnsForDuty('unknown')).toEqual([]);
  });
});
