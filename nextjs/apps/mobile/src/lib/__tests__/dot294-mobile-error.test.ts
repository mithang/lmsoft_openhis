import { friendlyErrorMessage } from '@his-next/i18n';

describe('dot-294 thông báo lỗi mobile tiếng Việt', () => {
  it('lỗi mạng React Native hiện tiếng Việt', () => {
    expect(friendlyErrorMessage(new TypeError('Network request failed'), 'Dự phòng')).toContain(
      'Không kết nối được máy chủ',
    );
    expect(friendlyErrorMessage(new TypeError('Failed to fetch'), 'Dự phòng')).toContain(
      'Không kết nối được máy chủ',
    );
  });

  it('lỗi nghiệp vụ tiếng Việt giữ nguyên, lỗi rỗng dùng dự phòng', () => {
    expect(friendlyErrorMessage(new Error('Mật khẩu không đúng'), 'Dự phòng')).toBe(
      'Mật khẩu không đúng',
    );
    expect(friendlyErrorMessage(new Error(''), 'Đăng nhập thất bại')).toBe('Đăng nhập thất bại');
  });
});
