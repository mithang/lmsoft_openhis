import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 91 slice S3 web-base-web — đóng residual vòng 90: liên
 * kết bỏ qua điều hướng trong Shell.tsx tắt outline + ring
 * box-shadow ở focus: mà chưa có viền Highlight forced-colors.
 *
 * Quy trình 6 bước: Planning (ưu tiên residual vòng 90 —
 * skip-link là phần tử nhận tiêu điểm đầu tiên khi Tab; rà
 * toàn bộ src/components theo cùng lớp khuyết: Shell.tsx còn
 * 8 chuỗi focus-visible:outline-none + ring (đổi mật khẩu,
 * mục menu, thương hiệu, 2 summary điều hướng, breadcrumb,
 * về đầu nội dung, điều hướng nhanh điện thoại) chưa có lớp
 * forced-colors nào, các component khác đã đủ từ vòng
 * 67/82/88/89/90) → Review (mẫu đã chốt: ring là box-shadow
 * bị forced-colors gỡ mất, outline bị tắt tường minh nên ở
 * Windows High Contrast tiêu điểm vô hình; skip-link dùng
 * focus: nên thêm bộ bốn lớp focus:forced-colors:!outline…
 * Highlight như vòng 90; 8 chuỗi còn lại dùng focus-visible:
 * nên bộ tương ứng focus-visible:forced-colors:!outline…,
 * giữ hình học ring cũ: 5 chuỗi ring-inset dùng lệch âm
 * -2px để viền nằm trong phần tử, 3 chuỗi ring ngoài dùng
 * lệch +2px) → Development (test đỏ trước) → Testing
 * (targeted + hồi quy a11y liên quan + tsc nếu RAM đủ) →
 * Review (diff chỉ Shell.tsx + test vòng 91, thêm lớp ở cuối
 * chuỗi lớp cũ, không src/app/globals.css, giữ nguyên dữ
 * liệu/aria/data-testid/đích chạm 44px và giao diện thường)
 * → Publishing (1 commit branch slice, không merge/push).
 *
 * Khuyết thật: ở forced-colors, người dùng bàn phím Tab tới
 * skip-link/mục menu/nút trong Shell thì không thấy viền tiêu
 * điểm đâu cả — nền vàng #ffdd00 của skip-link và ring đều bị
 * hệ thống gỡ/ép màu, outline bị tắt tường minh.
 *
 * Guard quét tĩnh, không thay kiểm chứng trình đọc màn hình
 * thật (BLOCKED trong VM: không có NVDA/VoiceOver/Orca),
 * Windows High Contrast thật hay web-checker live.
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

const count = (src: string, needle: string) => src.split(needle).length - 1;

// Bộ bốn lớp viền hệ thống vòng 67/82/88/89/90 cho focus:.
const FC_FOCUS_CLS =
  'focus:forced-colors:!outline focus:forced-colors:!outline-2 ' +
  'focus:forced-colors:!outline-offset-2 focus:forced-colors:!outline-[Highlight]';

// Bộ tương ứng cho focus-visible: — lệch ngoài +2px (ring ngoài)
// và lệch trong -2px (ring-inset).
const FC_FV_OUT_CLS =
  'focus-visible:forced-colors:!outline focus-visible:forced-colors:!outline-2 ' +
  'focus-visible:forced-colors:!outline-offset-2 focus-visible:forced-colors:!outline-[Highlight]';
const FC_FV_IN_CLS =
  'focus-visible:forced-colors:!outline focus-visible:forced-colors:!outline-2 ' +
  'focus-visible:forced-colors:!outline-offset-[-2px] focus-visible:forced-colors:!outline-[Highlight]';

describe('vòng 91 S3 — Shell có viền Highlight ở forced-colors, đóng residual skip-link vòng 90', () => {
  const shell = read('src/components/Shell.tsx');

  it('skip-link bỏ qua điều hướng có bộ bốn lớp focus:forced-colors Highlight', () => {
    const line = shell
      .split('\n')
      .find((l) => l.includes('sr-only focus:not-sr-only'));
    expect(line).toBeDefined();
    expect(line).toContain('focus:outline-none focus:ring-2');
    expect(line).toContain(FC_FOCUS_CLS);
    expect(count(shell, FC_FOCUS_CLS)).toBe(1);
  });

  it('8 chuỗi focus-visible còn lại của Shell đủ viền forced-colors đúng hình học ring', () => {
    // 5 ring-inset: mục menu, thương hiệu, summary menu máy tính,
    // summary menu điện thoại, điều hướng nhanh điện thoại.
    expect(count(shell, FC_FV_IN_CLS)).toBe(5);
    // 3 ring ngoài: đổi mật khẩu, breadcrumb Trang chủ, về đầu nội dung.
    expect(count(shell, FC_FV_OUT_CLS)).toBe(3);
  });

  it('không còn dòng outline-none + ring nào thiếu viền forced-colors trong toàn bộ src/components', () => {
    const dir = join(appRoot, 'src', 'components');
    let checked = 0;
    for (const name of readdirSync(dir).filter((n) => n.endsWith('.tsx'))) {
      for (const line of read(join('src', 'components', name)).split('\n')) {
        const trimmed = line.trimStart();
        if (trimmed.startsWith('*') || trimmed.startsWith('//')) continue;
        if (line.includes('outline-none') && line.includes('ring-')) {
          checked += 1;
          expect(line, name).toContain('forced-colors:');
          expect(line, name).toContain('outline-[Highlight]');
        }
      }
    }
    expect(checked).toBeGreaterThan(0);
  });
});
