import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 50 slice S3 web-base-web — accessibility trong src/app/**
 * (không Shell, không globals.css): viền tiêu điểm, nhãn, tương
 * phản, đích chạm ≥44px.
 *
 * Lỗi thật đã sửa: trang chủ src/app/page.tsx còn 13 chỗ
 * liên kết/nút chỉ có focus-visible:outline-none kèm ring (bóng
 * hộp) — residual vòng 42 S4 ghi rõ chờ xử lý cùng khóa cũ
 * dot3390. Ở chế độ forced-colors (Windows High Contrast) bóng
 * bị hệ thống bỏ và outline-none của Tailwind (độ đặc hiệu
 * 0,2,0) thắng quy tắc `html body :focus-visible` outline
 * Highlight trong globals.css (0,1,2), nên tiêu điểm biến mất
 * hoàn toàn khi đi bàn phím qua truy cập nhanh, thẻ chỉ số, liên
 * kết cảnh báo, nhóm danh mục, tìm kiếm và phân trang trang chủ.
 * Nay cả 13 chỗ khai outline đặc 2px #003087 lệch ngoài 2px kèm
 * giữ nguyên ring cũ, đúng mẫu vòng 40/42 đã áp cho components
 * và các màn src/app khác; quét toàn src/app không còn chỗ nào
 * cùng họ lỗi. Khung đích bỏ qua đăng nhập (tabIndex -1,
 * outline-none trơn) là chủ đích cũ, không phải control.
 *
 * Khóa cũ dot3390 (ngoài phạm vi slice này) còn khóa nguyên
 * chuỗi outline-none của thẻ chỉ số — parent cập nhật khóa đó
 * khi hợp nhất, như residual vòng 42 đã ghi.
 *
 * Kiểm chứng trình đọc màn hình thật (NVDA/VoiceOver/Orca) và
 * forced-colors thật vẫn BLOCKED trong VM này — guard ở đây là
 * quét tĩnh, không thay thế kiểm chứng đó; web-checker live của
 * vòng cần Tab qua trang chủ xác nhận viền tiêu điểm rõ.
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

function tsxFiles(dir: string): string[] {
  return readdirSync(join(appRoot, dir), { withFileTypes: true }).flatMap(
    (entry) => {
      const rel = `${dir}/${entry.name}`;
      if (entry.isDirectory()) return tsxFiles(rel);
      return entry.name.endsWith('.tsx') ? [rel] : [];
    },
  );
}

function contrastRatio(fg: string, bg: string): number {
  const lum = (hex: string) => {
    const channels = [0, 2, 4].map((i) => {
      const c = parseInt(hex.slice(i, i + 2), 16) / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
  };
  const [hi, lo] = [lum(fg), lum(bg)].sort((a, b) => b - a);
  return (hi + 0.05) / (lo + 0.05);
}

const OUTLINE =
  'focus-visible:outline-2 focus-visible:outline-offset-2 ' +
  'focus-visible:outline-[#003087] focus-visible:ring-2';

describe('vòng 50 S3 — viền tiêu điểm trang chủ không biến mất ở forced-colors', () => {
  it('toàn src/app không còn focus/focus-visible:outline-none chỉ kèm ring', () => {
    const offenders: string[] = [];
    for (const rel of tsxFiles('src/app')) {
      read(rel)
        .split('\n')
        .forEach((line, index) => {
          if (
            /(?:focus|focus-visible):outline-none/.test(line) &&
            !line.includes('focus-visible:outline-2')
          ) {
            offenders.push(`${rel}:${index + 1}`);
          }
        });
    }
    expect(offenders).toEqual([]);
  });

  it('13 control trang chủ khai outline đặc 2px #003087 và giữ ring', () => {
    const home = read('src/app/page.tsx');
    expect(home).not.toContain('focus-visible:outline-none');
    expect(home.split(OUTLINE).length - 1).toBe(13);
    // Hai vùng bảng cuộn ngang và ô tìm kiếm đã có outline từ trước.
    expect(home.split('focus-visible:outline-2').length - 1).toBeGreaterThanOrEqual(16);
  });

  it('control đã sửa giữ đích chạm ≥44px và nhãn phân trang/chỉ số', () => {
    const home = read('src/app/page.tsx');
    for (const line of home.split('\n')) {
      if (line.includes(OUTLINE)) {
        expect(line, line.trim().slice(0, 80)).toContain('min-h-[44px]');
      }
    }
    expect(home).toContain(
      'aria-label={`Trang trước, tới trang ${currentPage - 1} của danh sách cách dùng thuốc`}',
    );
    expect(home).toContain(
      'aria-label={`Trang sau, tới trang ${currentPage + 1} của danh sách cách dùng thuốc`}',
    );
    expect(home).toContain('aria-label="Truy cập nhanh"');
    expect(home).toContain('role="search" aria-label="Tìm kiếm cách dùng thuốc"');
  });

  it('tương phản viền tiêu điểm đạt ngưỡng phi văn bản, chữ đạt AA', () => {
    expect(contrastRatio('003087', 'ffffff')).toBeGreaterThanOrEqual(3);
    expect(contrastRatio('003087', 'f0f4f5')).toBeGreaterThanOrEqual(3);
    // Chữ trắng trên nút/liên kết chính #003087.
    expect(contrastRatio('ffffff', '003087')).toBeGreaterThanOrEqual(4.5);
    // Chữ phụ trang chủ trên trắng.
    expect(contrastRatio('5a6b76', 'ffffff')).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio('42525e', 'ffffff')).toBeGreaterThanOrEqual(4.5);
  });

  it('0 ký tự CJK trong trang chủ', () => {
    expect(/[\u3400-\u9fff]/.test(read('src/app/page.tsx'))).toBe(false);
  });
});
