import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 69 — S2 UI mẫu 3. Truy vết console
 * "TypeError: Error in input stream" khi bấm nhóm Hồ sơ QC
 * (r68 xác định; sweep trực tiếp /ho-so console=0, client
 * không có console.*):
 * - Nút nhóm chỉ setOpenGroup, không điều hướng/fetch; lỗi chỉ
 *   xuất hiện theo chuỗi mở danh mục -> rê chuột/chạm mục con
 *   -> bấm mục. Mục con là next/link prefetch={false}, nhưng
 *   Next 15.5.31 chỉ tắt prefetch theo viewport: onMouseEnter/
 *   onTouchStart của Link vẫn prefetch RSC vô điều kiện (đọc
 *   dist/client/link.js bản cài thật: prefetchEnabled chỉ gác
 *   nhánh isVisible, hai handler hover/touch không gác). Trang
 *   đích force-dynamic nên hover từng mục bắn fetch RSC thật;
 *   bấm điều hướng ngay sau đó hủy stream prefetch đang bay,
 *   Firefox ném TypeError "Error in input stream" ra console
 *   (Next tự ghi nhận họ lỗi hủy stream này ở handler pagehide
 *   trong fetch-server-response.js). Không phải console.* của
 *   app, mà là prefetch hover trái ý prefetch={false}.
 * - Sửa tại Shell: liên kết điều hướng chính dùng NavLink tự
 *   điều hướng client bằng router.push khi bấm thường (giữ
 *   điều hướng RSC + nhận lại phiên SSO vòng 36, giữ href thật
 *   cho mở tab mới/sao chép), phím bổ trợ/chuột giữa để trình
 *   duyệt tự xử lý; không còn hover/touch prefetch nên không
 *   còn stream bị hủy. Liên kết trong trang nội dung giữ
 *   nguyên next/link (ngoài phạm vi lỗi menu).
 * Assertion cũ cần parent cập nhật: không có test cũ ghim
 * next/link/prefetch trong Shell (đã rà tests/unit).
 */

const root = process.cwd();
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const shell = read('src/components/Shell.tsx');

describe('MRQC r69 S2 — menu chính hết hover prefetch gây Error in input stream', () => {
  it('Shell không còn next/link/prefetch (nguồn hover/touch prefetch RSC)', () => {
    expect(shell).not.toContain("from 'next/link'");
    expect(shell).not.toContain('<Link');
    expect(shell).not.toContain('prefetch');
  });

  it('NavLink điều hướng client bằng router.push khi bấm thường', () => {
    expect(shell).toContain('useRouter');
    expect(shell).toContain('router.push(href)');
    expect(shell).toContain('e.preventDefault()');
  });

  it('phím bổ trợ/chuột giữa không bị chặn: trình duyệt mở tab mới như cũ', () => {
    expect(shell).toContain('e.button !== 0');
    expect(shell).toContain('e.metaKey');
    expect(shell).toContain('e.ctrlKey');
    expect(shell).toContain('e.shiftKey');
    expect(shell).toContain('e.altKey');
  });

  it('ba chỗ điều hướng Shell (header, mục đơn, danh mục thả xuống) đều qua NavLink, giữ href/aria-current', () => {
    expect(shell.match(/<NavLink/g)).toHaveLength(3);
    expect(shell).toContain('href="/thong-tin-ca-nhan"');
    expect(shell).toContain('href={item.href}');
    expect(shell.match(/aria-current=\{active \? 'page' : undefined\}/g)).toHaveLength(2);
  });

  it('Shell vẫn không có console.* phía client (lỗi không từ app tự ghi)', () => {
    expect(shell).not.toMatch(/console\./);
  });
});
