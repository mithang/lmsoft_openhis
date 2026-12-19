import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import {
  BaseAckSchema,
  BaseApiError,
  baseAckError,
  baseEnvelopeErrorMessage,
  isBaseTokenInvalidError,
  parseBaseEnvelope,
} from '@/lib/base-api';

/**
 * dot-467: envelope HOSP.API {code, sub_code, sub_msg, data} (không có msg).
 * Lỗi CRUD phải giữ sub_msg tới UI, không báo thành công giả.
 * CHƯA CHẠY theo cổng tài nguyên đóng — queued cho controller verify.
 */
describe('dot-467 base error mapping', () => {
  it('FAIL 40004 giữ nguyên sub_msg tiếng Việt, không rút thành mã generic', () => {
    const env = {
      code: 40004,
      sub_code: null,
      sub_msg: 'Mã danh mục đã tồn tại',
      data: null,
    };
    expect(() => parseBaseEnvelope(env, BaseAckSchema)).toThrowError('Mã danh mục đã tồn tại');
    try {
      parseBaseEnvelope(env, BaseAckSchema);
    } catch (e) {
      expect(e).toBeInstanceOf(BaseApiError);
      expect((e as BaseApiError).code).toBe(40004);
    }
  });

  it('sub_msg rỗng/khoảng trắng thì giữ sub_code để chẩn đoán; msg là dự phòng', () => {
    expect(
      baseEnvelopeErrorMessage({ code: 40004, sub_msg: '   ', sub_code: 'TIMESTAMP_IS_REQUIRED' }),
    ).toContain('TIMESTAMP_IS_REQUIRED');
    expect(baseEnvelopeErrorMessage({ code: 40004, sub_msg: null, msg: 'Lỗi từ msg' })).toBe(
      'Lỗi từ msg',
    );
    expect(baseEnvelopeErrorMessage({ code: 20000 })).toContain('Lỗi hệ thống');
  });

  it('thành công 10000 unwrap data; data null đọc trả null (rỗng thật)', () => {
    expect(
      parseBaseEnvelope(
        { code: 10000, sub_code: null, sub_msg: null, data: { message: 'Thao tác thành công' } },
        BaseAckSchema,
      ),
    ).toEqual({ result: { message: 'Thao tác thành công' } });
    expect(
      parseBaseEnvelope({ code: 10000, sub_msg: null, data: null }, z.array(z.unknown())),
    ).toBeNull();
  });

  it('dạng bọc busData unwrap; httpStatus >= 400 throw message bọc', () => {
    expect(
      parseBaseEnvelope(
        { httpStatus: 200, message: '', busData: { code: 10000, data: { message: 'OK' } } },
        BaseAckSchema,
      ),
    ).toEqual({ result: { message: 'OK' } });
    expect(() =>
      parseBaseEnvelope({ httpStatus: 401, message: 'Chưa xác thực', busData: null }, BaseAckSchema),
    ).toThrowError('Chưa xác thực');
  });

  it('ack false/null/thiếu là không xác nhận — không thành công giả', () => {
    expect(baseAckError('SysNation_SubmitForm', { result: false })).toContain('không thành công');
    expect(baseAckError('SysNation_DeleteForm', { result: null })).toContain('không thành công');
    expect(baseAckError('SysNation_DeleteForm', null)).toContain('không thành công');
    expect(baseAckError('SysNation_SubmitForm', { result: { message: 'Thao tác thành công' } })).toBeNull();
    expect(baseAckError('SysNation_SubmitForm', { result: { message: '' } })).toBeNull();
  });

  it('ReportManagement_*: message khác rỗng là lỗi domain, rỗng mới thành công', () => {
    expect(
      baseAckError('ReportManagement_SubmitFormMain', { result: { message: 'Mã báo cáo trùng lặp!' } }),
    ).toBe('Mã báo cáo trùng lặp!');
    expect(
      baseAckError('ReportManagement_ReportStopOrON', { result: { message: 'Chỉ được bật một báo cáo!' } }),
    ).toBe('Chỉ được bật một báo cáo!');
    expect(baseAckError('ReportManagement_ReportDelMain', { result: { message: '' } })).toBeNull();
    // Cảnh báo một phần của thuốc không bị chặn thành lỗi (lưu thuốc đã thành công).
    expect(
      baseAckError('SysMedicine_SubmitForm', {
        result: { message: 'Lưu thông tin thuốc thành công,nhưng ủy quyền nhà thuốc/kho thuốc thất bại,x' },
      }),
    ).toBeNull();
  });

  it('retry token chỉ khi sub_code TOKEN_IS_EXPIRED, lỗi nghiệp vụ nhắc token không retry', () => {
    expect(
      isBaseTokenInvalidError(
        new BaseApiError('Token truy cập đã hết hạn hoặc không hợp lệ', 40004, 'TOKEN_IS_EXPIRED'),
      ),
    ).toBe(true);
    expect(
      isBaseTokenInvalidError(new BaseApiError('Token không hợp lệ', 40004, 'ACK_NOT_CONFIRMED')),
    ).toBe(false);
    expect(isBaseTokenInvalidError(new Error('Token không hợp lệ hoặc đã hết hạn'))).toBe(true);
    expect(isBaseTokenInvalidError(new Error('Mã danh mục đã tồn tại'))).toBe(false);
  });
});
