import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Mẫu 3 S3 — Tổ chức/Khoa phòng/Nhân viên/Người dùng/Vai trò/
 * Phân quyền: trắng nghiêm túc, xanh biển đậm một màu, cấm
 * gradient/thẻ nhiều màu/chip sặc sỡ/nền xanh tràn lan; full màn
 * hình (bỏ max-width hẹp/mx-auto, bảng/form hết ngang, đệm
 * 16–24px, đầu bảng xám nhạt). Giữ nghiệp vụ/API/testid/aria.
 */
const appRoot = join(__dirname, '..', '..');
const read = (p: string) => readFileSync(join(appRoot, p), 'utf8');

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}

const scopeFiles = [
  ...walk(join(appRoot, 'src/app/to-chuc')).filter((f) => /\.(tsx|css)$/.test(f)),
  ...['OrgsClient.tsx', 'ChucVuClient.tsx', 'DutyDoctors.tsx', 'SystemAppsClient.tsx'].map(
    (n) => join(appRoot, 'src/components', n),
  ),
];
const scopeText = scopeFiles
  .map((f) => readFileSync(f, 'utf8'))
  // Bỏ chú thích nêu điều cấm, chỉ kiểm mã trình bày thật.
  .join('\n')
  .replace(/\/\*[\s\S]*?\*\//g, '')
  .replace(/^\s*\/\/.*$/gm, '')
  .replace(/\{\/\*[\s\S]*?\*\/\}/g, '');

const premium = read('src/app/to-chuc/ToChucPremium.tsx');
const css = read('src/app/to-chuc/to-chuc-premium.css');
const pqCss = read('src/app/to-chuc/phan-quyen/phan-quyen-premium.css');

describe('mẫu 3 S3 tổ chức: trắng nghiêm túc, một màu xanh biển đậm', () => {
  it('không gradient, không nền xanh nhạt tràn lan, không chip sặc sỡ', () => {
    expect(scopeText).not.toMatch(/gradient/);
    expect(scopeText).not.toMatch(/bg-gradient|from-\[#|via-\[#|to-\[#/);
    expect(scopeText).not.toContain('#F4F9FC');
    expect(scopeText).not.toContain('#E3F0F7');
    expect(scopeText).not.toMatch(/his-(panel|input|note|btn|link)-premium|his-org-card|his-btn-shine/);
    expect(premium).toContain('bg-[#003087]');
    expect(premium).toContain('border-slate-300 bg-white');
    expect(premium).not.toContain('blur-3xl');
  });

  it('đầu trang trắng, chữ đậm, giữ testid/aria phạm vi', () => {
    expect(premium).toContain('data-testid="to-chuc-hero"');
    expect(premium).toContain('aria-label="Phạm vi màn hình"');
    expect(premium).toContain('bg-white p-4 shadow-sm sm:p-6');
    expect(premium).toContain('[&_h1]:text-slate-900');
    expect(premium).not.toContain('fetch(');
  });

  it('đầu bảng xám nhạt chữ đậm, không chữ trắng trên nền màu', () => {
    expect(css).toContain('.tc5-scope thead th');
    expect(css).toContain('background: #f1f5f9;');
    expect(css).toContain('color: #334155;');
    expect(scopeText).not.toContain('[&_th]:text-white');
    expect(scopeText).not.toContain('bg-amber-100 text-amber-950');
    // Đợt 2 mẫu 3: tổ chức hết amber/emerald/green hiển thị.
    expect(scopeText).not.toMatch(
      /\b(?:bg|text|border|ring)-(?:amber|emerald|green)-\d/,
    );
    expect(scopeText.toLowerCase()).not.toMatch(
      /#(?:fffbeb|fef3c7|fde68a|92400e|78350f|f59e0b|b45309|ecfdf5|a7f3d0|065f46|047857|059669)\b/,
    );
  });
});

describe('mẫu 3 S3 tổ chức: full màn hình', () => {
  it('bỏ max-width hẹp/mx-auto (trừ hộp thoại chọn người dùng)', () => {
    const withoutDialog = scopeText.replace('max-w-[650px]', '');
    expect(withoutDialog).not.toMatch(/max-w-(xs|sm|md|lg|xl|2xl|3xl|4xl|5xl|6xl|7xl)\b/);
    expect(withoutDialog).not.toMatch(/max-w-\[/);
    expect(scopeText).not.toContain('mx-auto');
    expect(css).toContain('width: 100%;');
    expect(css).toContain('max-width: none;');
    expect(pqCss).toContain('max-width: none;');
    expect(pqCss).not.toContain('72ch');
  });

  it('mọi trang tổ chức bọc phạm vi hết ngang, bảng w-full', () => {
    for (const page of [
      'page.tsx',
      'khoa-phong/page.tsx',
      'nhan-vien/page.tsx',
      'nguoi-dung/page.tsx',
      'vai-tro/page.tsx',
      'phan-quyen/page.tsx',
      'chuc-vu/page.tsx',
      'ung-dung/page.tsx',
    ]) {
      expect(read(`src/app/to-chuc/${page}`), page).toContain(
        'tc5-scope w-full max-w-none',
      );
    }
    expect(scopeText).not.toContain('tc5-table min-w-full');
    expect(css).toContain('.tc5-scope table {\n  width: 100%;');
  });

  it('đệm thẻ/form 16–24px và component được giao hết ngang', () => {
    expect(css).toContain('padding: 1.25rem;');
    expect(css).toContain('padding: 1.5rem;');
    for (const name of ['OrgsClient.tsx', 'ChucVuClient.tsx', 'SystemAppsClient.tsx']) {
      expect(read(`src/components/${name}`), name).toContain('w-full max-w-none');
    }
    expect(read('src/components/DutyDoctors.tsx')).toContain(
      'w-full max-w-none rounded-lg border border-slate-200 bg-white p-4 shadow-sm sm:p-6',
    );
  });

  it('giữ testid/aria nghiệp vụ tiêu biểu', () => {
    expect(read('src/components/OrgsClient.tsx')).toContain('data-testid="orgs-table"');
    expect(read('src/components/DutyDoctors.tsx')).toContain('data-testid="duty-doctors"');
    expect(read('src/components/SystemAppsClient.tsx')).toContain('data-testid="apps-table"');
    expect(read('src/app/to-chuc/phan-quyen/page.tsx')).toContain('Phân quyền vai trò');
    expect(read('src/app/to-chuc/vai-tro/page.tsx')).toContain('>Vai trò</h1>');
  });
});
