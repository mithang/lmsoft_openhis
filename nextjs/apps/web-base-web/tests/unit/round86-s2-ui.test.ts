import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 86 S2 web-base-web — giao diện mẫu 3 trong src/app +
 * src/components (không globals.css, không Shell.tsx, không
 * src/lib): trắng full ngang căn trái, một xanh #003087, đỏ
 * chỉ lỗi thật, đích chạm 44px, chữ >=14px, không gradient/
 * chip co cụm/căn giữa. Quy trình: Planning → Review →
 * Development → Testing → Review → Publishing (chỉ commit
 * branch, không merge/push; Publishing thuộc parent).
 *
 * Planning/Review (quét trên nền 85dcb78b8, toàn bộ .tsx
 * src/app ngoài api + src/components trừ Shell): gradient/
 * đa sắc/mx-auto/text-center/chữ dưới 14px đều 0, đỏ chỉ
 * lỗi/khóa/phá hủy thật. Residual thật còn sót là họ nút
 * chính (nền đặc #003087, chữ trắng, min-h 44/48px) không
 * thống nhất trạng thái di chuột: 23 chuỗi class nút chính,
 * 14 chuỗi mang token hover:bg-[#00215C] (hoặc biến thể !)
 * mà globals.css (vòng 56 S5) dùng làm hợp đồng hover mẫu 3
 * — gạch chân kèm underline-offset 0.18em, nền giữ #003087,
 * forced-colors đổi Highlight/HighlightText, aria-disabled
 * giữ xám và không gạch chân. Chín chuỗi còn lại chỉ có
 * hover:underline trần (trang chủ x5 gồm thẻ truy cập nhanh
 * đầu tiên, trang lỗi, trang 404, nút xác nhận đổi mật
 * khẩu, nút mở từ điển dùng chung): gạch chân không offset,
 * không Highlight khi forced-colors, và nút đổi mật khẩu
 * đang bận (aria-disabled) vẫn gạch chân khi di chuột,
 * lệch hẳn 14 nút chính còn lại.
 *
 * Senior tự duyệt: chín chỗ trên thay hover:underline bằng
 * hover:bg-[#00215C] để nhận đúng hợp đồng hover mẫu 3 đã
 * chốt ở globals.css — hiển thị thường vẫn gạch chân trên
 * nền #003087 (không thêm màu mới, #00215C là xanh đậm cùng
 * họ đã duyệt), chỉ thêm offset/forced-colors/aria-disabled
 * đúng chuẩn. Liên kết phụ duy nhất còn hover:underline
 * (trang chủ, nền trắng chữ xanh) giữ nguyên: gạch chân là
 * trạng thái di chuột chuẩn của liên kết phụ, hợp đồng
 * token chỉ dành cho nút chính nền đặc. Không thêm chữ mới,
 * không đổi logic/API/route/aria/data-testid/đích chạm.
 * Test cũ stale round37-s5 khóa palette thiếu #00215C đã cập
 * nhật tại chỗ kèm ghi chú vòng 86. Đỏ sẵn trên nền 85dcb78b8
 * (stash chứng minh, cùng 4 test): round35-s2 x2, round39-s2
 * x1, round54-s2 x1 — không do slice này. Residual: chưa
 * kiểm trình duyệt trong slice này — web-checker xác nhận
 * sau hợp nhất.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const strip = (src: string) =>
  src
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\{\/\*[\s\S]*?\*\/\}/g, '')
    .split('\n')
    .filter((line) => !line.trimStart().startsWith('//'))
    .join('\n');

const tsxIn = (dir: string): string[] =>
  readdirSync(join(process.cwd(), dir), { withFileTypes: true }).flatMap((e) => {
    const rel = `${dir}/${e.name}`;
    if (e.isDirectory()) return rel === 'src/app/api' ? [] : tsxIn(rel);
    return e.name.endsWith('.tsx') ? [rel] : [];
  });

const allTsx = [...tsxIn('src/app'), ...tsxIn('src/components')].filter(
  (rel) => rel !== 'src/components/Shell.tsx',
);

/** Mọi chuỗi class nút chính: nền đặc #003087 + chữ trắng + min-h. */
const primaryClassStrings = (): { rel: string; cls: string }[] =>
  allTsx.flatMap((rel) => {
    const src = strip(read(rel));
    return [...src.matchAll(/'([^']*)'|"([^"]*)"|`([^`]*)`/g)]
      .map((m) => m[1] ?? m[2] ?? m[3] ?? '')
      .filter(
        (cls) =>
          cls.includes('bg-[#003087]') &&
          cls.includes('text-white') &&
          cls.includes('min-h-'),
      )
      .map((cls) => ({ rel, cls }));
  });

describe('vòng 86 S2 — nút chính nhận đúng hợp đồng hover mẫu 3', () => {
  it('mọi nút chính mang token hover:bg-[#00215C], không còn hover:underline trần', () => {
    const primaries = primaryClassStrings();
    expect(primaries.length).toBeGreaterThanOrEqual(23);
    const offenders = primaries.filter(
      ({ cls }) => !/hover:!bg-\[#00215c\]|hover:bg-\[#00215[Cc]\]/.test(cls),
    );
    expect(offenders).toEqual([]);
    expect(primaries.filter(({ cls }) => cls.includes('hover:underline'))).toEqual([]);
  });

  it('chín chỗ từng lệch nay dùng token, đích chạm 44/48px giữ nguyên', () => {
    const touched: [string, number][] = [
      ['src/app/page.tsx', 5],
      ['src/app/error.tsx', 1],
      ['src/app/not-found.tsx', 1],
      ['src/app/doi-mat-khau/ChangePasswordClient.tsx', 1],
      ['src/app/tu-dien/page.tsx', 1],
    ];
    for (const [rel, count] of touched) {
      const src = strip(read(rel));
      expect(src.match(/hover:bg-\[#00215C\]/g) ?? [], rel).toHaveLength(count);
      expect(src, rel).toMatch(/min-h-\[(?:44|48)px\]/);
    }
  });

  it('liên kết phụ nền trắng duy nhất vẫn gạch chân khi di chuột', () => {
    const home = strip(read('src/app/page.tsx'));
    expect(home.match(/hover:underline/g) ?? []).toHaveLength(1);
    expect(home).toContain('hover:bg-[#F0F4F5] hover:text-[#003087] hover:underline');
  });

  it('bất biến mẫu 3 ở tệp chạm: không căn giữa cụm, chữ >=14px, không gradient', () => {
    for (const rel of [
      'src/app/page.tsx',
      'src/app/error.tsx',
      'src/app/not-found.tsx',
      'src/app/doi-mat-khau/ChangePasswordClient.tsx',
      'src/app/tu-dien/page.tsx',
    ]) {
      const src = strip(read(rel));
      expect(src, rel).not.toContain('mx-auto');
      expect(src, rel).not.toMatch(/text-xs\b|text-\[(?:[0-9]|1[0-3])px\]/);
      expect(src, rel).not.toMatch(/bg-gradient|from-(red|green|amber|purple|pink|teal|cyan)-/);
    }
  });
});
