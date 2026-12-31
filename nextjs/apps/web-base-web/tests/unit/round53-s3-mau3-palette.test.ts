import { readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 53 S3 web-base-web — rà toàn src (trừ globals.css của S1
 * và Shell.tsx) tìm màu ngoài bảng mẫu 3: xanh lá, teal, tím,
 * cam, gradient, thẻ nhiều màu. Chuẩn giữ nguyên: một xanh biển
 * đậm #003087 (hover đậm hơn #00215c), trắng, xám; đỏ chỉ cho
 * lỗi thật / xóa / thu quyền / trạng thái lỗi (mất kết nối,
 * khóa tài khoản).
 *
 * Kết quả rà: không còn xanh lá/teal/tím/cam/gradient trong mã
 * chạy; lệch chuẩn thật còn lại là đỏ dùng sai chỗ — 5 nút thử
 * tải lại viền/chữ đỏ (hành động khôi phục, không phải xóa;
 * BaseCrud/DiagnoseLookup vốn đã dùng nút phụ xanh/xám) và 5
 * dấu * bắt buộc đỏ (chưa có lỗi nào; trang đổi mật khẩu vốn để
 * dấu * theo màu nhãn). Nay cả 10 chỗ về xanh biển/xám, chữ lỗi
 * và nút xóa/thu quyền giữ đỏ.
 */
const root = process.cwd();

const strip = (src: string) =>
  src
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .split('\n')
    .filter((line) => !line.trimStart().startsWith('//'))
    .join('\n');

function walk(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) return walk(full);
    return [full];
  });
}

const srcFiles = walk(join(root, 'src'))
  .map((full) => relative(root, full))
  .filter((rel) => /\.(tsx?|svg)$/.test(rel))
  .filter((rel) => rel !== 'src/app/globals.css' && rel !== 'src/components/Shell.tsx')
  .sort();

const read = (rel: string) => readFileSync(join(root, rel), 'utf8');
const code = (rel: string) => strip(read(rel));

// Bảng màu mẫu 3 được phép trong src: một xanh + trắng/xám +
// đỏ lỗi/xóa (#b91c1c). Mọi hex khác đều là lệch chuẩn.
const allowedHex = new Set([
  '#003087', // xanh biển đậm duy nhất
  '#00215c', // cùng xanh, đậm hơn khi di chuột nút chính
  '#ffffff',
  '#f0f4f5', // xám nhạt nền/đầu bảng
  '#e8edee', // xám đầu bảng theo token mẫu 3
  '#e5e9ec',
  '#d8dde0',
  '#d0d7de',
  '#768692', // viền điều khiển
  '#5a6b76',
  '#4c6272', // chữ phụ
  '#425466',
  '#42525e',
  '#212b32', // chữ chính
  '#1f2a33',
  '#b91c1c', // đỏ chỉ lỗi/xóa thật
]);

describe('vòng 53 S3 — bảng màu mẫu 3 toàn src web-base-web', () => {
  it('quét đủ toàn src trừ globals.css và Shell.tsx', () => {
    expect(srcFiles.length).toBeGreaterThan(100);
    expect(srcFiles).toContain('src/app/page.tsx');
    expect(srcFiles).toContain('src/components/BaseCrudClient.tsx');
    expect(srcFiles).toContain('src/app/icon.svg');
    expect(srcFiles).not.toContain('src/app/globals.css');
    expect(srcFiles).not.toContain('src/components/Shell.tsx');
  });

  it('mọi hex trong mã chạy thuộc bảng một xanh/trắng/xám/đỏ-lỗi', () => {
    for (const rel of srcFiles) {
      for (const match of code(rel).matchAll(/#[0-9a-fA-F]{6}\b/g)) {
        expect(allowedHex.has(match[0].toLowerCase()), `${rel}: ${match[0]}`).toBe(true);
      }
      // Không hex rút gọn 3/8 số trong mã chạy (số hiệu #125… chỉ ở chú thích đã gỡ).
      expect(code(rel), rel).not.toMatch(/#[0-9a-fA-F]{3}(?![0-9a-fA-F])/);
      expect(code(rel), rel).not.toMatch(/#[0-9a-fA-F]{8}\b/);
    }
  });

  it('không xanh lá/teal/tím/cam/vàng/hồng, không gradient, không thẻ nhiều màu', () => {
    const banned =
      /\b(?:bg|text|border|ring|fill|stroke|divide|outline|shadow|accent|caret|placeholder|decoration|from|via|to)-(?:teal|emerald|green|lime|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|orange|amber|yellow|slate|gray|zinc|neutral|stone)(?:-\d+)?\b/;
    for (const rel of srcFiles) {
      const src = code(rel);
      expect(src, rel).not.toMatch(banned);
      expect(src, rel).not.toMatch(/gradient/i);
      expect(src, rel).not.toMatch(/\b(?:hsl|hsla|oklch|color-mix)\(/i);
      // rgb duy nhất được phép: lớp phủ hộp thoại xám #212b32 mờ.
      for (const match of src.matchAll(/rgba?\([^)]*\)/gi)) {
        expect(match[0], rel).toBe('rgb(33_43_50/0.45)');
      }
    }
  });

  it('đỏ Tailwind chỉ còn sắc lỗi/xóa red-200/700/800, không nền hồng', () => {
    for (const rel of srcFiles) {
      for (const match of code(rel).matchAll(/\bred-(\d+)\b/g)) {
        expect(['200', '700', '800'], `${rel}: red-${match[1]}`).toContain(match[1]);
      }
    }
  });

  it('dấu * bắt buộc xanh biển, không đỏ khi chưa có lỗi', () => {
    const crud = code('src/components/BaseCrudClient.tsx');
    const tools = code('src/components/BaseDot160Tools.tsx');
    expect(crud).toContain(
      'Loại từ điển <span aria-hidden="true" className="font-bold text-[#003087]">*</span>',
    );
    expect(crud).toContain(
      'Trường có dấu <span aria-hidden="true" className="font-bold text-[#003087]">*</span> là bắt buộc.',
    );
    expect(crud).toContain(
      '{f.required ? <span aria-hidden="true" className="font-bold text-[#003087]"> *</span> : null}',
    );
    expect(tools).toContain(
      'Mã hạng mục <span aria-hidden="true" className="font-bold text-[#003087]">*</span>',
    );
    expect(tools).toContain(
      'Cột xuất <span aria-hidden="true" className="font-bold text-[#003087]">*</span>',
    );
    for (const rel of srcFiles) {
      expect(code(rel), rel).not.toMatch(/text-red-\d+">\s*\*/);
    }
  });

  it('nút thử tải lại là nút phụ xanh/xám, đỏ chỉ ở chữ lỗi quanh nó', () => {
    const retryFiles: Array<[string, string]> = [
      ['src/components/AppOrgAuthClient.tsx', 'app-org-auth-retry'],
      ['src/components/AppOrgAuthClient.tsx', 'app-org-auth-orgs-retry'],
      ['src/components/OrgsClient.tsx', 'orgs-retry'],
      ['src/components/SystemAppsClient.tsx', 'apps-retry'],
      ['src/app/quan-tri/nguoi-dung/UsersClient.tsx', 'nguoi-dung-dept-retry'],
    ];
    for (const [rel, testId] of retryFiles) {
      const src = code(rel);
      const at = src.indexOf(`data-testid="${testId}"`);
      expect(at, `${rel} ${testId}`).toBeGreaterThanOrEqual(0);
      // Class của chính nút nằm trong đoạn ngay sau testid.
      const button = src.slice(at, at + 900);
      expect(button, `${rel} ${testId}`).toContain('text-[#003087]');
      expect(button, `${rel} ${testId}`).not.toMatch(/red-|#b91c1c/i);
    }
  });

  it('đỏ thật vẫn giữ: lỗi, xóa, thu quyền, mất kết nối, khóa tài khoản', () => {
    // Nút xóa dùng danger đỏ riêng trong lưới CRUD.
    expect(code('src/components/BaseCrudClient.tsx')).toContain(
      'border border-red-700 bg-white px-3 py-2 text-sm font-medium text-red-700',
    );
    // Hủy tất cả ủy quyền là thu quyền thật.
    expect(code('src/components/AppOrgAuthClient.tsx')).toContain(
      'data-testid="app-org-auth-cancel-all"',
    );
    expect(code('src/components/AppOrgAuthClient.tsx')).toMatch(
      /app-org-auth-cancel-all[\s\S]{0,600}border-red-700/,
    );
    // Xác nhận phá hủy nền đỏ, chữ trắng.
    expect(code('src/components/OceanConfirmDialog.tsx')).toContain('bg-red-700');
    // Mất kết nối / khóa tài khoản là trạng thái lỗi.
    expect(code('src/app/page.tsx')).toContain("text-[#B91C1C]"); // vòng 77 S2: hết chip hộp, đỏ chữ khi chưa kết nối
    expect(code('src/app/quan-tri/nguoi-dung/UsersClient.tsx')).toContain(
      "r.locked === true ? 'h-2 w-2 shrink-0 rounded-full bg-red-700' : 'h-2 w-2 shrink-0 rounded-full bg-[#003087]'", // vòng 77 S2: chấm tròn như trang chủ
    );
  });
});
