import { describe, expect, it } from 'vitest';
import { ApiError, dotNetCodeToMessage, envelopeErrorMessage } from './errors.js';

describe('envelopeErrorMessage (dot-493)', () => {
  it('ưu tiên sub_msg nghiệp vụ, rồi msg; khoảng trắng coi như trống', () => {
    expect(envelopeErrorMessage(40004, { msg: null, sub_msg: 'Đơn đã bị hủy' })).toBe('Đơn đã bị hủy');
    expect(envelopeErrorMessage(40004, { msg: 'Không tìm thấy', sub_msg: '  ' })).toBe('Không tìm thấy');
    expect(envelopeErrorMessage(20000, { msg: 'Lỗi hệ thống', sub_msg: null })).toBe('Lỗi hệ thống');
  });
  it('thiếu sub_msg/msg thì giữ sub_code thay vì chỉ còn mã số', () => {
    expect(envelopeErrorMessage(40004, { sub_code: 'TIMESTAMP_IS_REQUIRED', sub_msg: null })).toBe(
      'Lỗi nghiệp vụ TIMESTAMP_IS_REQUIRED (mã 40004)',
    );
    expect(envelopeErrorMessage(40004, { sub_code: ' ', sub_msg: ' ' })).toBe('Lỗi nghiệp vụ (mã 40004)');
    expect(envelopeErrorMessage(20000, {})).toBe('Lỗi hệ thống, vui lòng thử lại sau');
  });
  it('40000/40001 giữ message auth chuẩn hoá', () => {
    expect(envelopeErrorMessage(40000, { sub_msg: 'Token truy cập đã hết hạn' })).toContain('Phiên đăng nhập không hợp lệ');
    expect(envelopeErrorMessage(40001, { sub_msg: 'Sai mật khẩu' })).toBe('Xác thực thất bại');
  });
});

describe('dotNetCodeToMessage + ApiError (dot-493)', () => {
  it('fallback toàn khoảng trắng không thành message rỗng', () => {
    expect(dotNetCodeToMessage(20000, '   ')).toBe('Lỗi hệ thống, vui lòng thử lại sau');
    expect(dotNetCodeToMessage(40004, '  Chi tiết  ')).toBe('Chi tiết');
    expect(dotNetCodeToMessage(10000)).toBe('Thành công');
  });
  it('ApiError giữ subCode/subMsg, mặc định retryable=false', () => {
    const e = new ApiError('x', { code: 40004, subCode: 'TOKEN_IS_REQUIRED', subMsg: 'Token trống' });
    expect(e.subCode).toBe('TOKEN_IS_REQUIRED');
    expect(e.subMsg).toBe('Token trống');
    expect(e.retryable).toBe(false);
  });
});
