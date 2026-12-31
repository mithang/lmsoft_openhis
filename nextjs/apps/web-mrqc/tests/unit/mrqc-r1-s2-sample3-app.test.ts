import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 1 S2 mẫu 3 (web-mrqc, chỉ src/app/**): trắng nghiêm túc,
 * một xanh đậm #003087, nội dung full màn hình, không gradient/
 * nhiều màu. Khuyết thật trước sửa: toàn bộ nút/link/KPI/focus
 * trong app dùng teal, ghi chú dùng amber, trang lỗi/không-tìm-
 * thấy bị max-w-2xl gom giữa màn hình. Đỏ semantic cho trạng
 * thái chặn/lỗi vẫn giữ (như web-base-web mẫu 3).
 */
const appDir = join(process.cwd(), 'src/app');

function tsxFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) return name === 'api' ? [] : tsxFiles(p);
    return name.endsWith('.tsx') ? [p] : [];
  });
}

const files = tsxFiles(appDir);
const read = (rel: string) => readFileSync(join(appDir, rel), 'utf8');

describe('mẫu 3 trong src/app/**', () => {
  it('không còn teal/amber/gradient ở bất kỳ trang nào', () => {
    const offenders = files.filter((f) => /\b(teal|amber)-|gradient/.test(readFileSync(f, 'utf8')));
    expect(offenders).toEqual([]);
  });

  it('trang lỗi và không-tìm-thấy full màn hình, trắng, một xanh #003087', () => {
    for (const rel of ['error.tsx', 'not-found.tsx']) {
      const src = read(rel);
      expect(src, rel).not.toContain('max-w-2xl');
      expect(src, rel).not.toContain('mx-auto');
      expect(src, rel).toContain('w-full');
      expect(src, rel).toContain('max-w-none');
      expect(src, rel).toContain('bg-white');
      expect(src, rel).toContain('bg-[#003087]');
      expect(src, rel).toContain('hover:bg-[#00215C]');
    }
  });

  it('trang tổng quan: KPI/link/nút chính dùng #003087, focus cùng xanh', () => {
    const src = read('page.tsx');
    expect(src).toContain('text-[#003087]');
    expect(src).toContain('bg-[#003087]');
    expect(src).toContain('focus:border-[#003087]');
    expect(src).toContain('focus:ring-[#003087]');
  });
});
