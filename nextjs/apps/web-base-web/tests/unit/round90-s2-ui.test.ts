import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 90 S2 web-base-web — UI mẫu 3 chỉ trong src/app:
 * top bar #003087, menu ngang không sidebar, trắng nghiêm túc
 * một xanh, content full màn hình, không gradient/chip màu/
 * chữ dưới 14px/hover lệch chuẩn.
 * Quy trình: Planning → Review → Development → Testing →
 * Review → Publishing (chỉ commit branch, không merge/push;
 * Publishing thuộc parent).
 *
 * Planning/Review (quét nền ff4eeebd0, 92 tệp src/app):
 * gradient thật = 0 (chỉ tên biến --his-gradient-* trong
 * globals.css thuộc S5, không chạm), chữ dưới 14px = 0
 * (text-sm nhỏ nhất), chip màu = 0 (rounded-full chỉ chấm
 * trạng thái 8px), max-w chỉ max-w-none, hover chỉ 5 dạng
 * chuẩn một xanh/xám, nút chính đều hover #00215C. Hai
 * khiếm khuyết thật còn sót:
 * - 7 phần tử tương tác lệch ring tiêu điểm: 6 chỗ có
 *   focus-visible:ring-2 mà thiếu ring-offset-2 (4 nút
 *   CatalogClient gồm phân trang trước/sau, 2 liên kết phân
 *   trang trang chủ) và 1 liên kết mục lục trang chủ dùng
 *   ring-offset-1 duy nhất trong src/app (35 chỗ còn lại
 *   offset-2):
 *   vòng ring dính sát viền trong khi outline đã offset 2px
 *   nên quầng tiêu điểm lệch chuẩn so với 29 chỗ còn lại có
 *   đủ ring-offset-2 (summary cơ sở dùng ring-inset +
 *   outline âm là biến thể chủ đích, giữ nguyên).
 * - 5 nhãn eyebrow uppercase dùng tracking-wide trong khi
 *   chuẩn trang của cổng là tracking-[0.14em] ở 43 chỗ
 *   (kể cả 2 nhãn đóng hộp giống hệt nhãn ở đổi mật khẩu/
 *   giới thiệu): khoảng cách chữ nhãn lệch giữa các trang.
 * Senior tự duyệt: thêm/sửa ring-offset-2 đúng 7 chỗ, đổi 5
 * tracking-wide thành tracking-[0.14em]; cập nhật test stale
 * khóa đúng chuỗi đã đổi (round13-s4, round75-s2, round77-s2,
 * round82-s2). Không đổi nghiệp vụ/API/route/data-testid/
 * aria/nội dung chữ. Chưa kiểm trình duyệt trong slice —
 * web-checker xác nhận sau hợp nhất.
 */
const appDir = join(process.cwd(), 'src/app');
const tsxFiles: string[] = [];
const walk = (dir: string) => {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (entry.name.endsWith('.tsx')) tsxFiles.push(full);
  }
};
walk(appDir);
const sources = tsxFiles.map((file) => ({
  file: file.slice(appDir.length + 1),
  text: readFileSync(file, 'utf8'),
}));
const all = sources.map((s) => s.text).join('\n');

describe('vòng 90 S2 — ring tiêu điểm đủ offset và eyebrow một chuẩn tracking', () => {
  it('mọi focus-visible:ring-2 trong src/app đều có ring-offset-2 hoặc ring-inset cùng chuỗi class', () => {
    const offenders: string[] = [];
    for (const { file, text } of sources) {
      for (const match of text.matchAll(/className=(?:"([^"]*)"|\{`([^`]*)`\})/g)) {
        const cls = match[1] ?? match[2] ?? '';
        if (
          cls.includes('focus-visible:ring-2') &&
          !cls.includes('focus-visible:ring-offset-2') &&
          !cls.includes('focus-visible:ring-inset')
        ) {
          offenders.push(file);
        }
      }
    }
    expect(offenders).toEqual([]);
    // Biến thể inset chủ đích ở summary cơ sở vẫn giữ nguyên.
    expect(all).toContain('focus-visible:ring-inset');
    expect(all).not.toContain('ring-offset-1');
  });

  it('không còn nhãn uppercase tracking-wide lệch chuẩn eyebrow 0.14em trong src/app', () => {
    expect(all).not.toContain('uppercase tracking-wide');
    expect(all.match(/tracking-\[0\.14em\]/g)?.length ?? 0).toBeGreaterThanOrEqual(48);
  });

  it('bất biến mẫu 3 trong src/app giữ nguyên', () => {
    expect(all).not.toMatch(/bg-gradient|text-xs\b|text-\[(?:[0-9]|1[0-3])px\]/);
    expect(all).not.toMatch(/max-w-(?:sm|md|lg|xl|2xl|3xl|4xl|5xl|6xl|7xl)\b/);
    expect(all).toContain('bg-[#003087]');
    expect(all).toContain('hover:bg-[#00215C]');
  });
});
