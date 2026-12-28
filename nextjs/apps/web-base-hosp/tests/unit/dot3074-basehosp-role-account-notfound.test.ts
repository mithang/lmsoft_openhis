import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BaseApiError, baseBffErrorStatus } from '@/lib/base-api';

/**
 * dot-3074 (pilot fix vòng 26/32, slice 1): lỗi nghiệp vụ upstream
 * "Không tìm thấy vai trò/tài khoản" (Fail/FailedException phía
 * HOSP.API, envelope FAIL 40004 không sub_code) đang bị đọc như
 * lỗi hạ tầng: qua /api/base là 400 chung chung, còn route trực
 * tiếp /api/doi-mat-khau cứng 502. Quyết định senior tự approve:
 * 404 đúng ngữ nghĩa không-tìm-thấy chỉ khi đủ ba điều kiện —
 * BaseApiError code 40004, không sub_code hệ thống/xác thực
 * (guard dot-3068), thông điệp bắt đầu "Không tìm thấy vai trò"
 * hoặc "Không tìm thấy tài khoản". FAIL nghiệp vụ khác giữ 400
 * (dot-3064/3069); lỗi hệ thống 20000/mạng/BAD_SCHEMA/HTTP, lỗi
 * kèm sub_code và Error thường (kể cả trùng thông điệp) giữ 502 —
 * không che lỗi kết nối thật thành lỗi client.
 */
describe('dot3074 không tìm thấy vai trò/tài khoản -> 404', () => {
  it('40004 không sub_code + thông điệp vai trò/tài khoản -> 404', () => {
    for (const [action, message] of [
      ['Role_DeleteForm', 'Không tìm thấy vai trò cần xóa'],
      ['Role_SubmitForm', 'Không tìm thấy vai trò cần sửa'],
      ['User_UpdateUserRole', 'Không tìm thấy vai trò cần gán người dùng.'],
      ['User_DisabledAccount', 'Không tìm thấy tài khoản.'],
      ['User_EnabledAccount', 'Không tìm thấy tài khoản.'],
      ['User_SubmitRevisePassword', 'Không tìm thấy tài khoản.'],
      ['User_SubmitPersonalPassword', 'Không tìm thấy tài khoản hiện tại'],
    ] as const) {
      expect(
        baseBffErrorStatus(action, new BaseApiError(message, 40004)),
        `${action}: ${message}`,
      ).toBe(404);
      expect(
        baseBffErrorStatus(action, new BaseApiError(message, 40004, '')),
        `${action} sub_code rỗng`,
      ).toBe(404);
    }
  });

  it('FAIL nghiệp vụ khác (kể cả không tìm thấy đối tượng khác) giữ 400', () => {
    expect(
      baseBffErrorStatus(
        'ProductUnit_DeleteForm',
        new BaseApiError('Không tìm thấy bản ghi', 40004),
      ),
    ).toBe(400);
    expect(
      baseBffErrorStatus(
        'User_DisabledAccount',
        new BaseApiError('Không thể vô hiệu tài khoản của chính mình.', 40004),
      ),
    ).toBe(400);
    expect(
      baseBffErrorStatus(
        'Role_SubmitForm',
        new BaseApiError('Mã vai trò đã tồn tại', 40004),
      ),
    ).toBe(400);
  });

  it('lỗi kết nối/hệ thống/xác thực giữ 502, không che thành 404/400', () => {
    // Cùng thông điệp nhưng không phải FAIL nghiệp vụ 40004.
    for (const code of [20000, 'NETWORK', 'BAD_SCHEMA', 'HTTP_500'] as const) {
      expect(
        baseBffErrorStatus(
          'Role_DeleteForm',
          new BaseApiError('Không tìm thấy vai trò cần xóa', code),
        ),
        String(code),
      ).toBe(502);
    }
    // 40004 kèm sub_code hệ thống/xác thực (guard dot-3068).
    for (const subCode of [
      'IDENTITY_SIG_INVALID',
      'TOKEN_IS_EXPIRED',
      'SYS_GET_ORGANIZATIONAL_FAILURE',
      'ORGANIZE_ID_IS_REQUIRED',
    ]) {
      expect(
        baseBffErrorStatus(
          'User_DisabledAccount',
          new BaseApiError('Không tìm thấy tài khoản.', 40004, subCode),
        ),
        subCode,
      ).toBe(502);
    }
    // Error thường (mất kết nối) trùng thông điệp vẫn 502.
    expect(
      baseBffErrorStatus(
        'User_SubmitPersonalPassword',
        new Error('Không tìm thấy tài khoản hiện tại'),
      ),
    ).toBe(502);
  });

  it('route trực tiếp doi-mat-khau dùng cùng helper, không cứng 502', () => {
    const route = readFileSync(
      join(process.cwd(), 'src/app/api/doi-mat-khau/route.ts'),
      'utf8',
    );
    expect(route).toContain(
      "baseBffErrorStatus('User_SubmitPersonalPassword', e)",
    );
    expect(route).not.toContain('{ status: 502 }');
    // Audit action nhạy cảm ghi not_found_404, không denied_403.
    const bff = readFileSync(
      join(process.cwd(), 'src/lib/base-bff.ts'),
      'utf8',
    );
    expect(bff).toContain("'not_found_404'");
  });
});
