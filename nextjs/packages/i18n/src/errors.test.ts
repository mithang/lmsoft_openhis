import { describe, expect, it } from 'vitest';
import { friendlyErrorMessage } from './errors.js';

describe('friendlyErrorMessage (dot-281)', () => {
  it('lỗi mạng trình duyệt -> tiếng Việt', () => {
    expect(friendlyErrorMessage(new TypeError('Failed to fetch'), 'Dự phòng')).toContain('Không kết nối được máy chủ');
    expect(friendlyErrorMessage(new TypeError('Load failed'), 'Dự phòng')).toContain('Không kết nối được máy chủ');
    expect(friendlyErrorMessage(new Error('fetch failed'), 'Dự phòng')).toContain('Không kết nối được máy chủ');
  });
  it('timeout/abort -> tiếng Việt', () => {
    const e = new Error('The operation was aborted'); e.name = 'AbortError';
    expect(friendlyErrorMessage(e, 'Dự phòng')).toContain('phản hồi quá lâu');
    const t = new Error('signal timed out'); t.name = 'TimeoutError';
    expect(friendlyErrorMessage(t, 'Dự phòng')).toContain('phản hồi quá lâu');
  });
  it('lỗi nghiệp vụ tiếng Việt giữ nguyên; rỗng/parse -> dự phòng', () => {
    expect(friendlyErrorMessage(new Error('Phiên đăng nhập không hợp lệ'), 'Dự phòng')).toBe('Phiên đăng nhập không hợp lệ');
    expect(friendlyErrorMessage(new Error(''), 'Dự phòng')).toBe('Dự phòng');
    expect(friendlyErrorMessage(new SyntaxError('Unexpected token < in JSON'), 'Dự phòng')).toBe('Dự phòng');
    expect(friendlyErrorMessage('x', 'Dự phòng')).toBe('Dự phòng');
    expect(friendlyErrorMessage(null, 'Dự phòng')).toBe('Dự phòng');
  });
});
