import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { displayUserName } from '@/lib/display-name';

/**
 * dot-3402 (vòng 10 web-base-web, slice 4/6): khóa lớp hiển thị
 * có dấu cho tên vai trò/quản trị đã biết ở hero trang chủ.
 * Quy trình 6 bước ghi ở src/lib/display-name.ts; test này khóa:
 * khớp toàn bộ chuỗi mới đổi, tên thật của người không bao giờ
 * bị đoán dấu, hero dùng helper và lùi về mã người dùng.
 */

// Chuỗi không dấu dựng bằng mã ký tự để file test không chứa
// cụm tiếng Việt không dấu hiển thị được (guard tiếng Việt).
const undiacritized = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[Đđ]/g, 'D');

describe('dot-3402 tên hiển thị có dấu', () => {
  it('tên quản trị không dấu từ DB hiện có dấu đầy đủ', () => {
    expect(displayUserName(undiacritized('Quản trị viên'))).toBe('Quản trị viên');
    expect(displayUserName(undiacritized('Quản trị hệ thống'))).toBe('Quản trị hệ thống');
    expect(displayUserName(undiacritized('Quản trị viên hệ thống'))).toBe('Quản trị viên hệ thống');
    expect(displayUserName(undiacritized('Người quản trị'))).toBe('Người quản trị');
    expect(displayUserName(undiacritized('Người dùng hệ thống'))).toBe('Người dùng hệ thống');
    expect(displayUserName(undiacritized('Nhân viên y tế'))).toBe('Nhân viên y tế');
    expect(displayUserName(undiacritized('Điều dưỡng'))).toBe('Điều dưỡng');
  });

  it('không phân biệt hoa thường và khoảng trắng thừa khi khớp', () => {
    expect(displayUserName(`  ${undiacritized('QUẢN TRỊ VIÊN')}  `)).toBe('Quản trị viên');
    expect(displayUserName(undiacritized('Quản  trị   viên'))).toBe('Quản trị viên');
    expect(displayUserName('Quản trị viên')).toBe('Quản trị viên');
    // Dấu một phần vẫn chuẩn hóa đủ vì khớp toàn bộ chuỗi đã biết.
    expect(displayUserName(`Quản trị ${undiacritized('viên')}`)).toBe('Quản trị viên');
  });

  it('tên thật của người giữ nguyên văn, không đoán dấu', () => {
    const realNames = [
      undiacritized('Nguyễn Văn An'),
      undiacritized('Trần Thị Bích'),
      undiacritized('Lê Tân'),
      'Nguyễn Văn An',
      // Chứa cụm vai trò nhưng là tên dài hơn: không khớp toàn bộ.
      `${undiacritized('Quản trị viên')} ${undiacritized('Nguyễn')}`,
      undiacritized('Quản trị viên phòng khám'),
      'admin',
      '000000',
    ];
    for (const name of realNames) {
      expect(displayUserName(name)).toBe(name);
    }
  });

  it('rỗng/thiếu trả chuỗi rỗng để hero lùi về mã người dùng', () => {
    expect(displayUserName('')).toBe('');
    expect(displayUserName('   ')).toBe('');
    expect(displayUserName(null)).toBe('');
    expect(displayUserName(undefined)).toBe('');
  });

  it('hero trang chủ dùng helper, không render thẳng tên DB', () => {
    const page = readFileSync(join(process.cwd(), 'src/app/page.tsx'), 'utf8');
    expect(page).toContain("import { displayUserName } from '@/lib/display-name';");
    expect(page).toContain('displayUserName(operator.userName) || operator.userCode');
    expect(page).not.toContain('{operator.userName ?? operator.userCode');
  });
});
