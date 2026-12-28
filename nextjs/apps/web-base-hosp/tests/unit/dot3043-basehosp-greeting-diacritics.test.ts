import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { displayMenuLabel } from '@/lib/dynamic-menu';

/**
 * dot-3043 slice1 demo-ready (quy trình 6 bước, yêu cầu 2026-12-29:
 * mọi nội dung tiếng Việt hiển thị phải có dấu đầy đủ).
 *
 * Planning/Review (senior tự approve): web-checker thấy lời chào
 * trang chủ "Xin chào Quan tri vien" — chuỗi cứng "Xin chào" đã có
 * dấu, phần không dấu là operator.userName lấy từ DB render nguyên
 * văn ở src/app/page.tsx. dot-3040 đã giao helper displayMenuLabel
 * (từ điển thuật ngữ chuẩn, tên đã có dấu/tên lạ giữ nguyên) và ghi
 * rõ để slice trang chủ áp dụng. Quyết định: chỉ bọc userName khi
 * hiển thị lời chào; userCode là mã định danh giữ nguyên văn;
 * không đổi identifier/key/route, không sửa Shell, không đoán dấu
 * cho tên riêng ngoài từ điển (giữ nguyên, residual DB/web-check).
 * DOD: "Quan tri vien" -> "Quản trị viên"; tên có dấu giữ nguyên;
 * fallback mã giữ nguyên; targeted vitest + eslint xanh.
 */

const appRoot = join(__dirname, '..', '..');

describe('dot-3043 lời chào trang chủ tiếng Việt có dấu', () => {
  it('tên người dùng DB không dấu được gắn dấu đầy đủ', () => {
    expect(displayMenuLabel('Quan tri vien')).toBe('Quản trị viên');
    expect(`Xin chào ${displayMenuLabel('Quan tri vien')}`).toBe(
      'Xin chào Quản trị viên',
    );
  });

  it('tên đã có dấu giữ nguyên; tên lạ ngoài từ điển không bị đoán dấu', () => {
    expect(displayMenuLabel('Nguyễn Văn A')).toBe('Nguyễn Văn A');
    expect(displayMenuLabel('Quan tri vien khoa X')).toBe(
      'Quan tri vien khoa X',
    );
  });

  it('trang chủ áp helper cho userName, userCode định danh giữ nguyên', () => {
    const page = readFileSync(join(appRoot, 'src', 'app', 'page.tsx'), 'utf8');
    expect(page).toContain('Xin chào');
    expect(page).toContain('displayMenuLabel(operator.userName)');
    // Không còn render nguyên văn userName trong lời chào.
    expect(page).not.toContain(
      '{operator.userName ?? operator.userCode ??',
    );
    // Mã định danh trong ngoặc giữ nguyên văn, không qua helper.
    expect(page).toContain('` (${operator.userCode})`');
    expect(page).not.toContain('displayMenuLabel(operator.userCode)');
  });
});
