import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 84 S2 web-base-web — giao diện mẫu 3 trong src/app +
 * src/components (không globals.css, không session/typed):
 * top bar #003087, menu ngang không sidebar, trắng nghiêm
 * túc một xanh, full màn hình căn trái, chữ >=14px, đích
 * chạm 44px, đỏ chỉ lỗi thật. Quy trình: Planning → Review
 * → Development → Testing → Review → Publishing (chỉ commit
 * branch, không merge/push; Publishing thuộc parent).
 *
 * Planning/Review (quét trên nền 8b645e79d, toàn bộ .tsx
 * src/app ngoài api + src/components): text-xs/text-[13px]
 * 0, đa sắc/gradient/mx-auto 0, đỏ chỉ lỗi/khóa/phá hủy
 * thật. Lệch còn sót là một họ khung không thống nhất:
 * - Bo góc ba kiểu cùng tồn tại: rounded-sm (2px) là chuẩn
 *   của cổng (hơn 300 chỗ, vòng 77 đã đưa rounded-[2px] về
 *   rounded-sm ở src/app), nhưng còn rounded trần (4px)
 *   x21 ở AppOrgAuthClient/BaseDot160Tools/Shell (huy hiệu
 *   VH trên thanh trên lệch huy hiệu VH rounded-sm ở trang
 *   lỗi/404), rounded-[2px] x10 ở LogoutButton/
 *   VisitNumChart và rounded-none x11 ở BaseCrudClient
 *   (thông báo/biểu mẫu/panel chọn vuông góc giữa các khung
 *   rounded-sm; residual vòng 79 ghi chờ cụm riêng).
 * - Vạch trên panel hai kiểu: border-t-4 border-t-[#003087]
 *   là chuẩn (khoảng 20 panel), nhưng panel đổi mật khẩu và
 *   panel từ điển dùng chung còn span absolute h-1 trang
 *   trí aria-hidden kèm relative/overflow-hidden (từ điển
 *   còn đệm trên pt-6/sm:pt-7 bù vạch) — cùng một vạch xanh
 *   4px mà thêm DOM và đệm lệch các panel khác.
 *
 * Senior tự duyệt: mọi bo góc trên về rounded-sm (giữ
 * rounded-full chấm trạng thái h-2/vòng xoay tải và
 * [&>div]:!rounded-none ghi đè khung bảng con, là chức
 * năng); hai span h-1 bỏ hẳn, hai panel nhận border-t-4
 * border-t-[#003087] như chuẩn, bỏ relative/overflow-hidden
 * chỉ phục vụ vạch và đệm bù pt-6/sm:pt-7. Giữ nguyên có
 * chủ đích: shadow-lg duy nhất của danh mục thả xuống Shell
 * (vòng 39 duyệt, lớp thả nổi cần tách khỏi nội dung dưới,
 * đã có viền), text-center thanh điều hướng dưới điện
 * thoại (ô tab biểu tượng + nhãn), câu chữ/aria/
 * data-testid/logic/API, đích chạm min-h 44px. Không thêm
 * chữ mới. Test cũ stale khóa chuỗi cũ cập nhật tại chỗ
 * kèm ghi chú vòng 84 (dot-r31, dot3390, round21/53/60/67/
 * 68, round78-s3). Đỏ sẵn trên nền 8b645e79d (stash chứng
 * minh, cùng 5 test): round21-s4 (suite), round39-s2 x1,
 * round53-s4 x2, round60-s2 x2 — không do slice này.
 * Residual: chưa kiểm trình duyệt trong slice này —
 * web-checker xác nhận sau hợp nhất.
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

const allTsx = [...tsxIn('src/app'), ...tsxIn('src/components')];
const shell = strip(read('src/components/Shell.tsx'));
const changePassword = strip(
  read('src/app/doi-mat-khau/ChangePasswordClient.tsx'),
);
const tuDien = strip(read('src/app/tu-dien/page.tsx'));

describe('vòng 84 S2 — bo góc và vạch trên panel mẫu 3 thống nhất', () => {
  it('toàn bộ src/app + src/components hết rounded trần, rounded-[2px], rounded-none tự thân', () => {
    const offenders = allTsx.filter((rel) => {
      const src = strip(read(rel));
      return (
        /(?<![\w:-])rounded(?=[\s"'])/.test(src) ||
        src.includes('rounded-[2px]') ||
        /(?<![\w:!-])rounded-none\b/.test(src)
      );
    });
    expect(offenders).toEqual([]);
  });

  it('toàn bộ src/app + src/components hết span vạch trang trí absolute h-1', () => {
    const offenders = allTsx.filter((rel) =>
      strip(read(rel)).includes('absolute inset-x-0 top-0 h-1'),
    );
    expect(offenders).toEqual([]);
  });

  it('panel đổi mật khẩu và từ điển dùng chung nhận border-t-4 một xanh như chuẩn', () => {
    expect(changePassword).toContain(
      'className="mt-4 w-full max-w-none rounded-sm border border-[#D0D7DE] border-t-4 border-t-[#003087] bg-white p-5 shadow-none focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] sm:p-6"',
    );
    expect(tuDien).toContain(
      'className="mb-6 w-full max-w-none rounded-sm border border-[#D0D7DE] border-t-4 border-t-[#003087] bg-white p-5 shadow-none sm:p-6"',
    );
    expect(tuDien).not.toContain('pt-6 shadow-none sm:p-6 sm:pt-7');
  });

  it('Shell: huy hiệu VH và liên kết đổi mật khẩu về rounded-sm, thanh trên một xanh', () => {
    expect(shell).toContain(
      'className="flex h-11 w-11 shrink-0 items-center justify-center rounded-sm bg-white text-base font-extrabold tracking-tight text-[#003087]"',
    );
    expect(shell).toContain(
      'className="inline-flex min-h-[44px] items-center gap-2 rounded-sm border border-white bg-white px-3 py-2 text-sm font-semibold text-[#003087]',
    );
    expect(shell).toContain('bg-[#003087]');
    // Bóng duy nhất đã duyệt vòng 39 cho danh mục thả xuống.
    expect(shell.match(/\bshadow-(?:sm|md|lg|xl|2xl)\b/g)).toEqual([
      'shadow-lg',
    ]);
  });

  it('bất biến mẫu 3 ở tệp chạm: không gradient/căn giữa cụm, đích chạm 44px giữ nguyên', () => {
    for (const rel of [
      'src/components/AppOrgAuthClient.tsx',
      'src/components/BaseDot160Tools.tsx',
      'src/components/BaseCrudClient.tsx',
      'src/components/LogoutButton.tsx',
      'src/components/VisitNumChart.tsx',
      'src/app/doi-mat-khau/ChangePasswordClient.tsx',
      'src/app/tu-dien/page.tsx',
    ]) {
      const src = strip(read(rel));
      expect(src, rel).not.toMatch(
        /bg-gradient|from-(red|green|amber|purple|pink|teal|cyan)-/,
      );
      expect(src, rel).not.toContain('mx-auto');
      expect(src, rel).toMatch(/min-h-\[(?:44|48)px\]/);
    }
  });
});
