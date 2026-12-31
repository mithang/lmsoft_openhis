import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 35 S2 web-base-web — áp mẫu 3 (người dùng chọn 2026-12-30,
 * tham chiếu web-base-hosp) cho màn đăng nhập + trang chủ:
 * thanh trên xanh biển đậm #003087 phẳng, trắng trong nghiêm túc,
 * nội dung full màn hình không gom giữa, cấm gradient/thẻ nhiều
 * màu. Chỉ trình bày: logic đăng nhập (BFF, khóa gửi lặp, next an
 * toàn, đổi mật khẩu bắt buộc), đăng xuất và dữ liệu biểu đồ giữ
 * nguyên. Shell.tsx/globals.css do S1 giữ, không đụng ở slice này.
 */
const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const loginForm = read('src/components/LoginForm.tsx');
const logout = read('src/components/LogoutButton.tsx');
const chart = read('src/components/VisitNumChart.tsx');
const home = read('src/app/page.tsx');
const loginPage = read('src/app/login/page.tsx');
const all = [loginForm, logout, chart, home, loginPage];

describe('vòng 35 S2 mẫu 3 — đăng nhập + trang chủ web-base-web', () => {
  it('không còn gradient, token ocean hay màu xanh cũ trong phạm vi S2', () => {
    for (const src of all) {
      expect(src).not.toMatch(/bg-gradient|his-gradient|--his-ocean-/);
      expect(src).not.toMatch(/#(073B5C|0A4D73|0A5C8C|1283C3|7FC3E6|9CCFE8)/i);
      expect(src).not.toContain('his-status-dot');
      expect(src).not.toContain('his-kpi-status');
    }
  });

  it('một xanh duy nhất #003087 trên trắng/xám, đỏ chỉ cho trạng thái lỗi', () => {
    // Vòng 54 S1: thêm mực #212B32 của biểu đồ và cặp xám khóa
    // nút vòng 53 S4 (#425466 trên #E5E9EC, 6,39:1 đạt AA);
    // vẫn một xanh #003087, đỏ chỉ cho lỗi.
    const allowed = new Set([
      '#003087', '#00215C', '#FFFFFF', '#1F2A33', '#212B32',
      '#42525E', '#425466', '#5A6B76', '#768692', '#D0D7DE',
      '#E5E9EC', '#F0F4F5', '#B91C1C',
    ]);
    for (const src of all) {
      for (const hex of src.match(/#[0-9A-Fa-f]{6}/g) ?? []) {
        expect(allowed.has(hex.toUpperCase()), hex).toBe(true);
      }
    }
    expect(loginPage).not.toContain('his-login-hero');
    expect(loginPage).toContain('w-full max-w-none bg-[#003087] px-4 py-3 shadow-none');
    expect(loginForm).toContain('border-t-4 border-t-[#003087] bg-white');
    expect(home).toContain('border-t-4 border-t-[#003087] bg-white');
  });

  it('nội dung full màn hình, không gom giữa bằng max-w-3xl/max-w-2xl', () => {
    expect(home).not.toContain('his-home-hero');
    expect(home).toContain('mb-6 w-full max-w-none overflow-hidden rounded-sm border border-[#D0D7DE] border-t-4 border-t-[#003087] bg-white');
    expect(home).toContain('mt-2 w-full max-w-none text-sm leading-relaxed text-[#42525E]');
    expect(loginPage).toContain('w-full max-w-none');
    expect(loginPage).not.toMatch(/max-w-(3xl|2xl)/);
    expect(home).not.toMatch(/max-w-(3xl|2xl)/);
  });

  it('thẻ KPI trắng viền xám, trạng thái đọc thành chữ kèm chấm một xanh/đỏ lỗi', () => {
    expect(home).not.toContain('his-kpi-card');
    expect(home).toContain('block h-full min-h-[44px] min-w-0 break-words rounded-sm border border-[#D0D7DE] border-t-2 border-t-[#003087] bg-white p-4 shadow-none');
    expect(home).toContain("k.connected ? 'h-2 w-2 shrink-0 rounded-full bg-[#003087]' : 'h-2 w-2 shrink-0 rounded-full bg-red-700'");
    expect(home).toContain("'Đang kết nối' : 'Chưa kết nối'");
    expect(home).not.toMatch(/rounded-(2xl|xl)/);
  });

  it('biểu đồ: ngoại trú #003087 nét liền, nội trú xám nét đứt, thẻ tổng trắng', () => {
    expect(chart).toContain(`<polyline points={line('outpatient')} fill="none" stroke="#003087"`);
    expect(chart).toContain(`<polyline points={line('inpatient')} fill="none" stroke="#768692"`);
    expect(chart).toContain('strokeDasharray="6 3"');
    expect(chart).toContain('border-l-4 border-l-[#768692] bg-white');
    expect(chart).toContain('data-testid="visit-num-chart"');
    expect(chart).toContain('data-testid="visit-num-error"');
  });

  it('logic đăng nhập/đăng xuất giữ nguyên, chỉ đổi trình bày', () => {
    expect(loginForm).toContain("fetch('/api/auth/login'");
    expect(loginForm).toContain('submittingRef');
    expect(loginForm).toContain('resolveSafeNextPath(searchParams.get(\'next\'))');
    expect(loginForm).toContain("router.push('/doi-mat-khau')");
    expect(loginForm).toContain('Vui lòng nhập tên đăng nhập');
    expect(loginForm).toContain('Vui lòng nhập mật khẩu');
    expect(logout).toContain("fetch('/api/auth/logout', { method: 'POST' })");
    expect(logout).toContain('href="/api/auth/return-sso-home"');
    expect(logout).toContain('text-[#003087]');
  });
});
