import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 43 S1 web-base-web — rà trang chủ (13 chỗ hiển thị: hero,
 * pill trạng thái, lối tắt, thẻ chỉ số, banner lỗi, biểu đồ, nhóm
 * danh mục, bảng trạng thái kết nối, giới thiệu tham chiếu, cảnh
 * báo dạng bào chế, cảnh báo cách dùng thuốc, tìm kiếm/bảng, phân
 * trang) theo mẫu 3 user chọn: thanh trên xanh đậm + menu ngang
 * (Shell, ngoài slice), nội dung full màn hình không gom giữa,
 * trắng trong nghiêm túc, một xanh #003087, đỏ chỉ cho lỗi, tiếng
 * Việt có dấu, dữ liệu thật, không nút giả.
 *
 * Lỗi thật nhỏ đã sửa trong slice này:
 * 1) Tìm cách dùng thuốc chỉ thường hóa: gõ "uong" không khớp
 *    "Uống" — nay gấp dấu hai phía bằng foldSearchText như API
 *    drug-usage.
 * 2) Cột chi tiết trạng thái kết nối hiện số thô (1234) trong khi
 *    thẻ chỉ số dùng formatNumber (1.234); hướng dẫn xử lý
 *    (unlock) khai mà không hiển thị — nay format số và ghép
 *    hướng dẫn vào chi tiết khi nguồn lỗi.
 * 3) Mục danh mục hover:bg-white trên thẻ trắng: hover không thấy
 *    gì — nay hover:bg-[#F0F4F5] như các nút phụ khác.
 * 4) Thẻ chỉ số mất kết nối tô "Chưa kết nối" xanh như số thật —
 *    nay đỏ như nhãn trạng thái bên dưới.
 * 5) Thiếu tên hiển thị hiện "Xin chào (mã)" trống tên / lặp mã —
 *    nay chào bằng mã một lần, không có cả hai thì bỏ lời chào.
 * 6) Phân trang gắn aria-current lên nhãn chữ (không phải liên
 *    kết) và luôn gắn q rỗng vào URL — nay bỏ cả hai.
 */
const appRoot = join(__dirname, '..', '..');
const home = readFileSync(join(appRoot, 'src/app/page.tsx'), 'utf8');

describe('vòng 43 S1 — trang chủ web-base-web theo mẫu 3', () => {
  it('13 chỗ hiển thị còn đủ, full màn hình, không gom giữa, không gradient/bóng', () => {
    for (const marker of [
      'Trang chủ — Quản trị dữ liệu cơ sở',
      'Trạng thái kết nối: tất cả 5 nguồn dữ liệu đang kết nối',
      'aria-label="Truy cập nhanh"',
      'aria-label="Chỉ số dữ liệu nền"',
      'data-testid="jwt-blocked-banner"',
      // Vòng 59 S3: vùng lấy tên từ tiêu đề h2 qua aria-labelledby.
      'aria-labelledby="trang-chu-bieu-do-tieu-de"',
      'aria-labelledby="trang-chu-nhom-danh-muc-tieu-de"',
      'data-testid="connection-status"',
      'Dữ liệu tham chiếu thật — cách dùng thuốc',
      'data-testid="formulations-error"',
      'data-testid="drug-usage-error"',
      'caption="Danh sách cách dùng thuốc"',
      'aria-label="Phân trang cách dùng thuốc"',
    ]) {
      expect(home, marker).toContain(marker);
    }
    expect(home).toContain('w-full max-w-none');
    expect(home).not.toMatch(/mx-auto|max-w-(sm|md|lg|xl|2xl|3xl|4xl|5xl|6xl|7xl)\b/);
    expect(home).not.toMatch(/bg-gradient|shadow-(sm|md|lg|xl)\b/);
    expect(home).not.toContain('href="#"');
  });

  it('một xanh #003087 trên trắng/xám, đỏ chỉ cho trạng thái lỗi', () => {
    const allowed = new Set([
      '#003087', '#00215C', '#FFFFFF', '#1F2A33', '#42525E',
      '#5A6B76', '#768692', '#D0D7DE', '#F0F4F5', '#B91C1C',
    ]);
    for (const hex of home.match(/#[0-9A-Fa-f]{6}/g) ?? []) {
      expect(allowed.has(hex.toUpperCase()), hex).toBe(true);
    }
    expect(home).not.toContain('hover:bg-white');
    expect(home).toContain('hover:bg-[#F0F4F5] hover:text-[#003087] hover:underline');
  });

  it('tìm cách dùng thuốc gấp dấu hai phía, chữ hiển thị giữ dấu', () => {
    expect(home).toContain(
      "import { foldSearchText, formatNumber, friendlyErrorMessage } from '@his-next/i18n';",
    );
    expect(home).toContain('const foldedQ = foldSearchText(q);');
    expect(home).toContain(
      'drugs.filter((r) => foldSearchText(`${r.yfmc ?? \'\'} ${r.yfCode ?? \'\'} ${r.py ?? \'\'}`).includes(foldedQ))',
    );
    expect(home).not.toContain('.toLowerCase().includes(q.toLowerCase())');
    expect(home).toContain('placeholder="Tìm theo tên / mã / mã vần…"');
  });

  it('số liệu thật qua formatNumber, lỗi không hiện số 0 giả, hướng dẫn lỗi được hiển thị', () => {
    for (const expr of [
      '${formatNumber(orgRes.value.length)} tổ chức',
      '${formatNumber(deptRes.value.length)} khoa',
      '${formatNumber(userRes.value.total)} người dùng',
      '${formatNumber(menuRes.value.length)} mục danh mục',
      '${formatNumber(appsRes.value.length)} ứng dụng',
    ]) {
      expect(home, expr).toContain(expr);
    }
    expect(home).toContain(
      "detail: g.status === 'fulfilled' ? g.detail : `${g.detail} ${g.unlock}`,",
    );
    expect(home).toContain("'Chưa kết nối'");
    expect(home).toContain('Số liệu chưa tải được, không phải bằng 0.');
    expect(home).toContain(
      "k.connected ? 'mt-1 block break-words text-2xl font-extrabold tabular-nums text-[#003087]' : 'mt-1 block break-words text-2xl font-extrabold tabular-nums text-red-700'",
    );
  });

  it('lời chào không trống tên, không lặp mã người dùng', () => {
    expect(home).toContain(
      "const greetingName = displayUserName(operator.userName) || operator.userCode || '';",
    );
    expect(home).toContain(
      'const showGreetingCode = Boolean(greetingName && operator.userCode && greetingName !== operator.userCode);',
    );
    expect(home).toContain("{showGreetingCode ? ` (${operator.userCode})` : ''}");
    expect(home).toContain("'Cổng quản trị dữ liệu cơ sở.'");
  });

  it('nhóm danh mục 32 mục href duy nhất, lối tắt 4 mục thật', () => {
    const menuBlock = home.slice(home.indexOf('const MENU_GROUPS'), home.indexOf('export default'));
    const hrefs = [...menuBlock.matchAll(/href: '([^']+)'/g)].map((m) => m[1]);
    expect(hrefs).toHaveLength(32);
    expect(new Set(hrefs).size).toBe(32);
    for (const label of ['Quản lý từ điển', 'Quản lý cơ sở', 'Người dùng', 'Cấu hình toàn cục']) {
      expect(home, label).toContain(`label: '${label}'`);
    }
    expect(home).toContain('chưa lọc theo vai trò');
  });

  it('phân trang: không aria-current trên nhãn chữ, không q rỗng trong URL', () => {
    expect(home).not.toContain('aria-current="page"');
    expect(home).toContain(
      "href={q ? `/?q=${encodeURIComponent(q)}&page=${currentPage - 1}` : `/?page=${currentPage - 1}`}",
    );
    expect(home).toContain(
      "href={q ? `/?q=${encodeURIComponent(q)}&page=${currentPage + 1}` : `/?page=${currentPage + 1}`}",
    );
    expect(home).toContain('const currentPage = Math.min(page, totalPages);');
    expect(home).toContain('Trang {formatNumber(currentPage)}/{formatNumber(totalPages)}');
  });
});
