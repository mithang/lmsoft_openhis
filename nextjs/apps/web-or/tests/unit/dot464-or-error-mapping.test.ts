import { describe, expect, it } from 'vitest';
import { parityErrorMessage } from '@/lib/or-api';

/**
 * dot-464 lock: arrangement/register error mapping — sub_msg nghiệp vụ
 * không bị mất/thay bằng message chung; sub_msg rỗng thì giữ sub_code.
 * (Chưa chạy trong vòng này — cổng tài nguyên đóng, controller chạy queued.)
 */
describe('dot-464 OR parity error mapping', () => {
  it('giữ nguyên sub_msg nghiệp vụ (arrangement/register FailedException)', () => {
    expect(
      parityErrorMessage({ code: 40004, sub_code: '', sub_msg: 'Đơn phẫu thuật đã bị hủy, không thể sắp xếp!' }),
    ).toBe('Đơn phẫu thuật đã bị hủy, không thể sắp xếp!');
    expect(
      parityErrorMessage({ code: 40004, sub_code: null, sub_msg: 'Lịch phẫu thuật đã được đăng ký hoặc đã hủy' }),
    ).toBe('Lịch phẫu thuật đã được đăng ký hoặc đã hủy');
  });

  it('sub_msg trống/null thì giữ sub_code thay vì chỉ còn mã số', () => {
    expect(parityErrorMessage({ code: 40004, sub_code: 'TIMESTAMP_IS_REQUIRED', sub_msg: null })).toBe(
      'API gốc lỗi TIMESTAMP_IS_REQUIRED (mã 40004)',
    );
    expect(parityErrorMessage({ code: 40004, sub_code: 'KEYVALUE_IS_REQUIRED', sub_msg: '   ' })).toBe(
      'API gốc lỗi KEYVALUE_IS_REQUIRED (mã 40004)',
    );
  });

  it('msg dự phòng khi không có sub_msg; không gì cả thì mã/không rõ', () => {
    expect(parityErrorMessage({ code: 20000, sub_msg: null, msg: 'Lỗi hệ thống' })).toBe('Lỗi hệ thống');
    expect(parityErrorMessage({ code: 20000 })).toBe('API gốc lỗi mã 20000');
    expect(parityErrorMessage({})).toBe('API gốc lỗi mã không rõ');
    expect(parityErrorMessage({}, 'Không lấy được mã truy cập API gốc')).toBe(
      'Không lấy được mã truy cập API gốc',
    );
  });
});
