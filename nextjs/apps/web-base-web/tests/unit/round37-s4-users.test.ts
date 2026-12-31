import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 37 S4 web-base-web — trang người dùng + hồ sơ người dùng
 * theo mẫu 3 (trắng chủ đạo, nghiêm túc, full màn hình): gỡ hero
 * gradient và toàn bộ token màu inline cũ, chỉ còn xanh #003087
 * (hover #00215C) trên trắng/xám, viền xám #D0D7DE, không thẻ
 * màu, không bóng, bo góc 2px. Đỏ #B91C1C chỉ cho trạng thái
 * đã khóa/lỗi. Logic, dữ liệu, testid, aria giữ nguyên.
 */
const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const listPage = read('src/app/quan-tri/nguoi-dung/page.tsx');
const users = read('src/app/quan-tri/nguoi-dung/UsersClient.tsx');
const detailPage = read('src/app/quan-tri/nguoi-dung/[account]/page.tsx');
const detail = read('src/app/quan-tri/nguoi-dung/[account]/UserDetailClient.tsx');
const all = [listPage, users, detailPage, detail];

describe('vòng 37 S4 mẫu 3 — người dùng web-base-web', () => {
  it('không còn gradient/token màu cũ/bóng/bo góc lớn/thẻ màu', () => {
    for (const src of all) {
      expect(src).not.toMatch(
        /gradient|ocean|premium|1283C3|073B5C|0A5C8C|var\(--his-|shadow-(sm|md|lg|xl)\b|rounded-(2xl|xl)\b|text-red-|border-red-/i, // vòng 77 S2: chấm trạng thái tròn bg-red-700 khi khóa, như trang chủ
      );
      expect(src).toContain('rounded-sm'); // vòng 77 S2: thống nhất bo góc
      expect(src).toContain('border-[#D0D7DE]');
      expect(src).toContain('bg-white');
    }
  });

  it('một xanh #003087 trên trắng/xám, đỏ chỉ cho khóa/lỗi', () => {
    const allowed = new Set([
      '#003087', '#00215C', '#1F2A33', '#42525E',
      '#5A6B76', '#768692', '#D0D7DE', '#F0F4F5', '#B91C1C',
    ]);
    for (const src of all) {
      for (const hex of src.match(/#[0-9A-Fa-f]{6}/g) ?? []) {
        expect(allowed.has(hex.toUpperCase()), hex).toBe(true);
      }
      expect(src).toContain('#003087');
    }
    // Chữ trắng chỉ trên nút chính/avatar nền xanh đặc, không trên nền trắng.
    expect(listPage).not.toContain('text-white');
    expect(detailPage).not.toContain('text-white');
    expect(users).toContain('bg-[#003087] px-5 text-sm font-semibold text-white');
    expect(users).toContain("hover:bg-[#00215C]");
    expect(detail).toContain('bg-[#003087] text-2xl font-bold text-white');
    expect(users).toContain("r.locked === true ? 'text-[#B91C1C]' : 'text-[#1F2A33]'"); // vòng 77 S2: hết chip hộp trong ô bảng
    expect(detail).toContain("'border-[#D0D7DE] border-l-[#B91C1C] bg-white text-[#B91C1C]'"); // vòng 75 S2: hàng khóa hết ngang
  });

  it('tiêu đề trắng viền xám, chữ tối, nội dung full màn hình', () => {
    for (const page of [listPage, detailPage]) {
      expect(page).toContain('<div className="w-full min-w-0 max-w-none space-y-4">');
      expect(page).toContain(
        '<section className="w-full max-w-none rounded-sm border border-[#D0D7DE] bg-white px-4 py-5 text-[#1F2A33] shadow-none sm:px-5">',
      );
      expect(page).toContain('font-bold tracking-tight text-[#1F2A33]');
      expect(page).toContain('mt-2 max-w-none text-sm leading-6 text-[#42525E]');
      expect(page).not.toContain('max-w-3xl');
    }
    expect(listPage).toContain('>Quản trị người dùng</h1>');
    expect(detailPage).toContain('Người dùng:');
    expect(users).toContain('<div className="w-full min-w-0 max-w-none space-y-4">');
    expect(detail).toContain('data-testid="nguoi-dung-detail" className="w-full min-w-0 max-w-none space-y-4"');
  });

  it('logic/dữ liệu/testid giữ nguyên, chỉ đổi trình bày', () => {
    expect(listPage).toContain('<UsersClient />');
    expect(listPage).toContain('<StaffExportForm />');
    expect(listPage).toContain("listAction: 'User_GetGridJson'");
    expect(listPage).toContain("action: 'User_DisabledAccount'");
    expect(listPage).toContain("action: 'User_EnabledAccount'");
    expect(users).toContain('export function usersPageState(');
    expect(users).toContain('export function deptOptionsFromRows(');
    expect(users).toContain('fetch(`/api/nguoi-dung?${params.toString()}`');
    expect(detail).toContain('fetch(`/api/nguoi-dung/${encodeURIComponent(account)}`');
    expect(detail).toContain('parseHeldRoles(body.data, body.count)');
    for (const id of [
      'nguoi-dung-search', 'nguoi-dung-dept', 'nguoi-dung-sort',
      'nguoi-dung-count', 'nguoi-dung-table', 'nguoi-dung-pagination',
      'nguoi-dung-prev', 'nguoi-dung-next',
    ]) {
      expect(users).toContain(`data-testid="${id}"`);
    }
    for (const id of ['nguoi-dung-detail', 'nguoi-dung-roles', 'nguoi-dung-sessions']) {
      expect(detail).toContain(`data-testid="${id}"`);
    }
    expect(listPage).toContain('data-testid="readonly-note"');
    expect(detailPage).toContain('data-testid="readonly-note"');
    expect(users).toContain('aria-label="Bộ lọc danh sách người dùng"');
    expect(detail).toContain('aria-label="Định danh người dùng"');
  });
});
