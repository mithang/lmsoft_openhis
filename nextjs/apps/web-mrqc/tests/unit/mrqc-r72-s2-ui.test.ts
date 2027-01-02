import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { claimClientNavigation } from '@/lib/nav-guard';

/**
 * MRQC vòng 72 — S2 UI/console, truy vết residual
 * "TypeError: Error in input stream" khi bấm menu chuẩn Hồ sơ
 * QC (vòng 69 NavLink Shell, vòng 70 ContentLink toàn src hết
 * next/link, vòng 71 hover -> bấm nhanh 3/3 console=0 nhưng bấm
 * menu chuẩn vẫn tái hiện một lần ở chunk router 4111):
 * - Rà toàn bộ src: không còn next/link, không router.prefetch
 *   thủ công, không fetch RSC thủ công; các <a> thường còn lại
 *   đều ngoài đường menu (bỏ qua điều hướng #hash, trang lỗi/
 *   không tìm thấy, tải lại chọn cơ sở, liên kết chi tiết
 *   ManageBrowse, cổng đăng nhập chung mở tab mới) — ghim danh
 *   sách này để <a> thường mới lọt vào đường điều hướng chính
 *   sẽ bị phát hiện.
 * - Đọc bản cài Next 15.5.31
 *   (dist/client/components/router-reducer/fetch-server-response.js):
 *   fetch RSC chỉ bị hủy chủ động khi pagehide và nhánh catch
 *   ghi lỗi ra console khi stream bị cắt giữa chừng. Nguồn cắt
 *   stream phía client còn lại là điều hướng chồng: NavLink/
 *   ContentLink gọi router.push vô điều kiện nên bấm đúp cùng
 *   mục hoặc bấm lại mục của trang hiện tại mở thêm fetch RSC
 *   force-dynamic chồng stream đang bay. Giả thuyết còn lại
 *   không sửa được phía client: máy chủ/mạng cắt stream RSC
 *   giữa chừng (RAM thấp) — khi đó Next vẫn ghi lỗi một lần và
 *   tự chuyển sang điều hướng trình duyệt, cần web-check vòng
 *   72 ghi kèm thời điểm/máy chủ để phân biệt.
 * - Sửa: chốt nav-guard dùng chung cho NavLink + ContentLink
 *   (bấm trùng trang hiện tại và bấm lặp cùng đích đang chờ bị
 *   bỏ qua, bấm sang đích khác vẫn nhận ngay, hết cửa sổ chờ
 *   bấm lại được); danh mục thả xuống Shell đóng ngay khi bấm
 *   thường để không bấm tiếp mục khác lúc đang chuyển trang và
 *   không kẹt mở khi bấm mục của trang hiện tại.
 * Assertion cũ cần parent cập nhật: không có (r69/r70 vẫn xanh:
 * router.push(href), phím bổ trợ, ba NavLink, 18 ContentLink
 * giữ nguyên; Shell không chứa chuỗi 'prefetch').
 */

const root = process.cwd();
const read = (p: string) => readFileSync(join(root, p), 'utf8');

function walk(dir: string): string[] {
  return readdirSync(join(root, dir)).flatMap((name) => {
    const rel = join(dir, name);
    return statSync(join(root, rel)).isDirectory() ? walk(rel) : [rel];
  });
}

const srcFiles = walk('src').filter((p) => /\.(tsx|ts)$/.test(p));

describe('MRQC r72 S2 — chốt chống điều hướng chồng gây Error in input stream', () => {
  it('toàn src không còn next/link, router.prefetch thủ công hay fetch RSC thủ công', () => {
    const offenders = srcFiles.filter((p) => {
      const s = read(p);
      return (
        s.includes("from 'next/link'") ||
        s.includes('<Link') ||
        s.includes('router.prefetch') ||
        s.includes('.prefetch(') ||
        /headers[^}]*RSC/.test(s)
      );
    });
    expect(offenders).toEqual([]);
  });

  it('các <a> thường còn lại đều ngoài đường menu, danh sách ghim cứng', () => {
    const plainAnchorFiles = srcFiles.filter((p) => /<a[\s>]/.test(read(p))).sort();
    expect(plainAnchorFiles).toEqual([
      'src/app/chon-co-so/page.tsx',
      'src/app/error.tsx',
      'src/app/not-found.tsx',
      'src/components/ContentLink.tsx',
      'src/components/LoginForm.tsx',
      'src/components/ManageBrowse.tsx',
      'src/components/Shell.tsx',
    ]);
    // Shell: <a> thường duy nhất ngoài NavLink là bỏ qua điều
    // hướng #hash, không fetch/điều hướng trang.
    const shell = read('src/components/Shell.tsx');
    expect(shell.match(/<a[\s>]/g)).toHaveLength(2);
    expect(shell).toContain('href="#mrqc-main-content"');
  });

  it('chốt nhận điều hướng thường, chặn bấm lặp cùng đích đang chờ', () => {
    const t = 1_000_000;
    expect(claimClientNavigation('/ho-so', '/', t)).toBe(true);
    // Bấm đúp cùng mục trong lúc stream RSC đang bay: bỏ qua.
    expect(claimClientNavigation('/ho-so', '/', t + 300)).toBe(false);
    expect(claimClientNavigation('/ho-so', '/', t + 5_000)).toBe(false);
    // Hết cửa sổ chờ mà chưa chuyển được trang thì bấm lại được.
    expect(claimClientNavigation('/ho-so', '/', t + 15_001)).toBe(true);
  });

  it('bấm lại mục của trang hiện tại không mở fetch RSC mới', () => {
    const t = 2_000_000;
    expect(claimClientNavigation('/ho-so', '/ho-so', t)).toBe(false);
    expect(claimClientNavigation('/ho-so#mrqc-main-content', '/ho-so', t)).toBe(false);
    expect(claimClientNavigation('/?q=a&page=1', '/?q=a&page=1', t)).toBe(false);
    // Phân trang sang trang khác vẫn điều hướng bình thường.
    expect(claimClientNavigation('/?q=a&page=2', '/?q=a&page=1', t)).toBe(true);
  });

  it('bấm sang đích khác vẫn nhận ngay, quay lại đích cũ từ trang khác không bị chặn oan', () => {
    const t = 3_000_000;
    expect(claimClientNavigation('/ho-so', '/', t)).toBe(true);
    expect(claimClientNavigation('/don-xin', '/', t + 300)).toBe(true);
    // Đã tới /ho-so rồi bấm về / rồi lại /ho-so: cặp trang khác
    // cặp đang chờ nên không bị chốt giữ.
    expect(claimClientNavigation('/', '/ho-so', t + 600)).toBe(true);
    expect(claimClientNavigation('/ho-so', '/', t + 900)).toBe(true);
  });

  it('NavLink và ContentLink đều qua chốt trước router.push, phím bổ trợ vẫn để trình duyệt xử lý', () => {
    for (const file of ['src/components/Shell.tsx', 'src/components/ContentLink.tsx']) {
      const s = read(file);
      expect(s, file).toContain("from '@/lib/nav-guard'");
      expect(s, file).toContain(
        'claimClientNavigation(href, window.location.pathname + window.location.search)',
      );
      expect(s, file).toContain('router.push(href)');
      expect(s.indexOf('claimClientNavigation(href')).toBeLessThan(s.indexOf('router.push(href)'));
      expect(s, file).toContain('e.metaKey');
      expect(s, file).not.toMatch(/console\./);
    }
  });

  it('danh mục thả xuống Shell đóng ngay khi bấm thường, kể cả bấm mục trang hiện tại', () => {
    const shell = read('src/components/Shell.tsx');
    expect(shell).toContain('onPlainClick={() => setOpenGroup(null)}');
    expect(shell).toContain('onPlainClick?.();');
    // Đóng danh mục trước chốt điều hướng: bấm trùng trang hiện
    // tại bị chốt chặn push nhưng danh mục vẫn đóng.
    expect(shell.indexOf('onPlainClick?.();')).toBeLessThan(
      shell.indexOf('claimClientNavigation(href'),
    );
  });
});
