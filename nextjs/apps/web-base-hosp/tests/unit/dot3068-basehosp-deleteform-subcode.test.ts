import { describe, expect, it } from 'vitest';
import { BaseApiError, baseBffErrorStatus } from '@/lib/base-api';

/**
 * dot-3068 (slice4 audit vòng 53): dot-3064 map DeleteForm
 * FAIL 40004 -> 400 với ý định chỉ lỗi nghiệp vụ (không tìm
 * thấy/đang dùng) mới 400, lỗi hệ thống vẫn 502. Nhưng backend
 * dùng chung code FAIL=40004 cho cả lỗi hệ thống/xác thực kèm
 * sub_code: IDENTITY_SIG_INVALID (BaseController), TOKEN_*
 * (ApiControllerBase), SYS_GET_ORGANIZATIONAL_FAILURE
 * (FailedCodeException), *_IS_REQUIRED (envelope BFF thiếu
 * trường) — map hết sang 400 che lỗi hạ tầng thành lỗi client
 * và audit ghi validation_400 sai. Lỗi nghiệp vụ DeleteForm
 * thật (Fail(msg)/FailedException(msg) trong Base) không mang
 * sub_code, nên chỉ 40004 không sub_code mới -> 400; có
 * sub_code giữ 502 như trước dot-3064.
 */
describe('dot3068 DeleteForm 40004 kèm sub_code hệ thống giữ 502', () => {
  it('40004 không sub_code (nghiệp vụ) -> 400', () => {
    expect(
      baseBffErrorStatus(
        'ProductUnit_DeleteForm',
        new BaseApiError('Không tìm thấy bản ghi', 40004),
      ),
    ).toBe(400);
    // dot-3074: riêng không tìm thấy vai trò -> 404 đúng ngữ nghĩa.
    expect(
      baseBffErrorStatus(
        'Role_DeleteForm',
        new BaseApiError('Không tìm thấy vai trò cần xóa', 40004, ''),
      ),
    ).toBe(404);
  });

  it('40004 kèm sub_code hệ thống/xác thực -> 502', () => {
    for (const subCode of [
      'IDENTITY_SIG_INVALID',
      'TOKEN_IS_EXPIRED',
      'TOKEN_IS_REQUIRED',
      'TOKEN_TYPE_NOT_MATCH',
      'TOKEN_IS_ILLEGAL',
      'SYS_GET_ORGANIZATIONAL_FAILURE',
      'SYS_GET_TOPORGANIZATIONAL_FAILURE',
      'TIMESTAMP_IS_REQUIRED',
      'SOMEARGUMENTS_IS_REQUIRED',
      'NOT_IMPLEMENTED',
    ]) {
      expect(
        baseBffErrorStatus(
          'ProductUnit_DeleteForm',
          new BaseApiError('Lỗi hệ thống', 40004, subCode),
        ),
        subCode,
      ).toBe(502);
    }
  });
});
