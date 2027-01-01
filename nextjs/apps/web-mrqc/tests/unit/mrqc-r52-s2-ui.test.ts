import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 52 — S2 UI mẫu 3 (trắng, một xanh #003087, menu ngang,
 * không sidebar, content full-screen), nền 2f4286faf.
 * Lỗi UI thật còn sót: các ô nhập mã định danh trực tiếp còn bị bàn
 * phím mobile tự viết hoa chữ đầu/sửa chính tả — đúng lỗi đã sửa ở
 * ô tên đăng nhập (vòng 49), ô mã người nhận (vòng 50) và ô số hồ
 * sơ DRG (vòng 51), nhưng 5 ô mã anh em chưa được tắt:
 * - ChamDiemClient: ô mã loại mẫu trực tiếp (bllxDirect) và ô số
 *   nhập viện (zyh).
 * - HangMucClient: ô mã loại mẫu trực tiếp (blmbIdDirect).
 * - StaffByDuty: ô mã chức vụ (dutyCode).
 * - SysConfigClient: ô mã cấu hình (code) — mã sai một ký tự do tự
 *   sửa là lưu nhầm khóa cấu hình.
 * Ô chữ tự do (tên hồ sơ blmc, từ khóa, giá trị cấu hình) giữ nguyên
 * gợi ý/gõ tiếng Việt như cũ, không tắt theo.
 */

const root = process.cwd();
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const chamDiem = read('src/components/ChamDiemClient.tsx');
const hangMuc = read('src/components/HangMucClient.tsx');
const staff = read('src/components/StaffByDuty.tsx');
const sys = read('src/components/SysConfigClient.tsx');

function inputTag(src: string, name: string): string {
  const at = src.indexOf(`name="${name}"`);
  expect(at).toBeGreaterThan(-1);
  return src.slice(src.lastIndexOf('<input', at), src.indexOf('/>', at));
}

describe('MRQC r52 S2 — ô mã định danh không bị bàn phím mobile tự sửa', () => {
  it.each([
    ['ChamDiemClient mã loại mẫu trực tiếp', chamDiem, 'bllxDirect', 'search'],
    ['ChamDiemClient số nhập viện', chamDiem, 'zyh', 'search'],
    ['HangMucClient mã loại mẫu trực tiếp', hangMuc, 'blmbIdDirect', 'search'],
    ['StaffByDuty mã chức vụ', staff, 'dutyCode', 'search'],
    ['SysConfigClient mã cấu hình', sys, 'code', 'done'],
  ])('%s: tắt tự viết hoa/sửa chính tả, giữ enterKeyHint + autoComplete off', (_label, src, name, hint) => {
    const input = inputTag(src, name);
    expect(input).toContain('autoCapitalize="none"');
    expect(input).toContain('autoCorrect="off"');
    expect(input).toContain('spellCheck={false}');
    expect(input).toContain(`enterKeyHint="${hint}"`);
    expect(input).toContain('autoComplete="off"');
  });

  it('ô chữ tự do không bị tắt gợi ý theo: tên hồ sơ, từ khóa, giá trị cấu hình', () => {
    for (const [src, name] of [
      [chamDiem, 'blmc'],
      [staff, 'keyword'],
      [sys, 'keyword'],
      [sys, 'value'],
    ] as const) {
      const input = inputTag(src, name);
      expect(input).not.toContain('autoCapitalize="none"');
      expect(input).not.toContain('spellCheck={false}');
    }
  });

  it('đích chạm 44px qua inputCls ở cả 4 file, không gradient/sidebar', () => {
    for (const src of [chamDiem, hangMuc, staff, sys]) {
      expect(src).toContain("'min-h-[44px] w-full min-w-0 max-w-full");
      expect(src).not.toMatch(/linear-gradient|radial-gradient/);
      expect(src).not.toContain('<aside');
    }
    expect(sys).toContain('bg-[#003087]');
  });
});
