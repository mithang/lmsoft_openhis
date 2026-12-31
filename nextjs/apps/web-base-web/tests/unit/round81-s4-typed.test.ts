import { describe, expect, it } from 'vitest';
import { stripEnvelopeKeys } from '@/lib/envelope-strip';

/**
 * Vòng 81 S4 web-base-web — exemption họ password phía gửi
 * envelope-strip quá rộng: mọi khóa chứa literal "password"
 * đều giữ nguyên vì CheckPwd gửi Data {Username, Password}
 * và cờ mustChangePassword là trạng thái thật, nên
 * userPassword/newPassword/oldPassword/passwordHash/
 * dbPassword lồng trong entity/queryParams/mảng vẫn đi
 * nguyên văn upstream BaseAPI/Manage (phía response bốn
 * client đã cắt họ password trừ mustChangePassword exact từ
 * vòng 62–76). Nay chỉ Password exact (mọi hoa-thường, dạng
 * literal thật) và mustChangePassword exact được giữ; biến
 * thể còn lại của họ password bị cắt như khóa bí mật.
 * []/0/null/false thật và trường thường giữ nguyên.
 */

describe('vòng 81 S4 envelope-strip họ password exact', () => {
  it('cắt biến thể password mọi cấp, giữ Password/mustChangePassword exact', () => {
    expect(
      stripEnvelopeKeys({
        Username: '000000',
        Password: 'md5-that',
        mustChangePassword: false,
        userPassword: 'hash-gia',
        newPassword: 'moi-gia',
        entity: {
          oldPassword: 'cu-gia',
          currentPassword: 'hien-gia',
          confirmPassword: 'khop-gia',
          passwordHash: 'hash-gia',
          passwordSalt: 'muoi-gia',
          dbPassword: 'db-gia',
          admin_password: 'admin-gia',
          code: 'A1',
          count: 0,
          empty: [],
          nothing: null,
          flag: false,
        },
        rows: [{ UserPassword: 'hash-gia', id: 'r1' }],
      }),
    ).toEqual({
      Username: '000000',
      Password: 'md5-that',
      mustChangePassword: false,
      entity: {
        code: 'A1',
        count: 0,
        empty: [],
        nothing: null,
        flag: false,
      },
      rows: [{ id: 'r1' }],
    });
  });

  it('Password hoa-thường exact và MustChangePassword exact vẫn giữ', () => {
    expect(
      stripEnvelopeKeys({
        PASSWORD: 'md5-that',
        MustChangePassword: true,
        must_change_password: true,
        pass_word: 'nguy-trang',
        myPasswordValue: 'gia',
      }),
    ).toEqual({
      PASSWORD: 'md5-that',
      MustChangePassword: true,
    });
  });
});
