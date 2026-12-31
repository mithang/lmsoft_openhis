import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 4 — S2 UI mẫu 3 trong src/app (trừ api, trừ globals.css).
 * Khuyết thật còn sót sau vòng 1–3 (đo trên nền d9d241f59):
 * (1) Chỉ layout có metadata: cả 24 trang + not-found dùng chung một
 *     tiêu đề tab, không phân biệt được trang khi mở nhiều tab/lịch sử.
 * (2) Không có loading.tsx: chuyển trang không có trạng thái đang tải
 *     mẫu 3 (trắng, một xanh #003087, chữ ≥14px, full màn hình).
 * (3) Chữ <14px còn sót: text-xs mã lỗi ở error.tsx, chip trạng thái
 *     trang chủ; text-[13px] liên kết mã tài khoản ở /nguoi-dung.
 * (4) Chip bo góc lớn rounded-full (trạng thái mô-đun trang chủ, vai
 *     trò ở chi tiết người dùng) + nền đỏ bg-red-100 màu mè; mẫu 3
 *     bo góc vừa, trắng chủ đạo, đỏ chỉ giữ ở chữ/viền ngữ nghĩa lỗi.
 * Slate giữ nguyên: components ngoài phạm vi dùng cùng thang slate
 * làm xám trung tính, đổi riêng src/app sẽ lệch hai nửa giao diện.
 * Không đổi nghiệp vụ/API/testid/điều hướng.
 */

const appDir = join(process.cwd(), 'src/app');

function tsxFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = join(dir, e.name);
    if (e.isDirectory()) return e.name === 'api' ? [] : tsxFiles(p);
    return e.name.endsWith('.tsx') ? [p] : [];
  });
}

const files = tsxFiles(appDir);
const pages = files.filter((f) => f.endsWith('page.tsx') || f.endsWith('not-found.tsx'));

describe('mrqc r4 s2 — metadata tiêu đề trang tiếng Việt có dấu', () => {
  it('mọi page + not-found có metadata title riêng, có dấu, đúng hậu tố cổng', () => {
    expect(pages.length).toBe(25);
    const titles = pages.map((f) => {
      const src = readFileSync(f, 'utf8');
      const m = src.match(/export const metadata(?:: Metadata)? = \{\s*title: '([^']+)'/);
      expect(m, f).not.toBeNull();
      return m![1];
    });
    for (const t of titles) {
      expect(t.endsWith('— MRQC | Viet HIS')).toBe(true);
      // phần tên trang phải có dấu tiếng Việt, không phải slug trần
      expect(/[à-ỹÀ-Ỹ]/.test(t)).toBe(true);
    }
    expect(new Set(titles).size).toBe(titles.length);
  });
});

describe('mrqc r4 s2 — trạng thái đang tải mẫu 3', () => {
  it('có loading.tsx full màn hình, trắng, LoadingState nhãn tiếng Việt', () => {
    const p = join(appDir, 'loading.tsx');
    expect(existsSync(p)).toBe(true);
    const src = readFileSync(p, 'utf8');
    expect(src).toContain('LoadingState');
    expect(src).toMatch(/label="Đang tải[^"]*"/);
    expect(src).toContain('w-full');
    expect(src).toContain('max-w-none');
    expect(src).toContain('bg-white');
    expect(src).not.toMatch(/gradient|shadow-(lg|xl|2xl)|rounded-(xl|2xl|3xl)/);
  });
});

describe('mrqc r4 s2 — chữ tối thiểu 14px, không chip màu mè/bo góc lớn', () => {
  it('không còn text-xs hay text-[10–13px] trong src/app', () => {
    for (const f of files) {
      const src = readFileSync(f, 'utf8');
      expect(src, f).not.toMatch(/\btext-xs\b/);
      expect(src, f).not.toMatch(/text-\[(?:10|11|12|13)px\]/);
    }
  });

  it('không còn rounded-full hay nền đỏ chip bg-red-100', () => {
    for (const f of files) {
      const src = readFileSync(f, 'utf8');
      expect(src, f).not.toContain('rounded-full');
      expect(src, f).not.toContain('bg-red-100');
    }
  });

  it('guard mẫu 3: không gradient/màu lệch chuẩn, không gom giữa max-w', () => {
    for (const f of files) {
      const src = readFileSync(f, 'utf8');
      expect(src, f).not.toMatch(/gradient|teal|amber|emerald|violet|indigo|cyan|orange|pink/);
      expect(src, f).not.toMatch(/max-w-(?:sm|md|lg|xl|2xl|3xl|4xl|5xl|6xl|7xl)\b/);
      expect(src, f).not.toMatch(/shadow-(?:lg|xl|2xl)\b|rounded-(?:xl|2xl|3xl)\b/);
    }
  });
});
