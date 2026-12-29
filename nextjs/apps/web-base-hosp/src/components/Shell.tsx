'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { DynamicMenuNav } from './DynamicMenuNav';
import { LogoutButton } from './LogoutButton';
import { MobileBottomNav } from './MobileBottomNav'; // dot-3302 premium mobile

/**
 * Shell portal Base HOSP — pattern admin console / quản trị bệnh viện của SaaS
 * healthcare chuẩn (quản trị tổ chức → khoa/phòng → nhân viên → vai trò/quyền
 * → danh mục dùng chung; tham khảo Epic/Cerner admin + Oracle Health admin:
 * điều hướng nhóm theo luồng quản trị, không theo bảng chữ cái).
 *
 * dot-2770 review140 slice1 (X-03/A020): sidebar là menu ĐỘNG theo vai trò
 * qua DynamicMenuNav (BFF GET /api/menu -> authorizeMenu Sys_Module, như
 * ClientsData/GetClientsDataJson gốc), thay NAV tĩnh 61 mục cho mọi vai trò.
 * Lỗi/rỗng/đang tải -> fallback tĩnh tối thiểu trang chủ + thông báo
 * (đăng xuất giữ ở Shell), tuyệt đối không fallback full menu — quyết định
 * VN nhóm 3/4 mục 5 (docs/decisions-vn-group34.md, docs/menu-matrix.md §6).
 * Shell không có slot nav và mọi page import Shell trực tiếp nên sửa Shell
 * tối thiểu phần nav là bắt buộc; khung skip-link/aside/main giữ nguyên.
 *
 * dot-2893 review158 slice3b (X-21): aside/main có aria-label phân
 * biệt với nav "Điều hướng chính Base HOSP" của DynamicMenuNav để
 * danh sách landmark của screen reader không trùng tên; skip-link
 * thêm outline focus-visible rõ (WCAG 2.2 AA 2.4.7, mẫu GOV.UK).
 *
 * Mobile: nav xếp dọc (flex-col), nhãn đầy đủ không cắt — bài học MRQC P1
 * (nav mobile cắt chữ khi dùng overflow-x-auto) nên KHÔNG dùng cuộn ngang.
 *
 * dot-3290 premium redesign slice B (senior tự approve, mẫu admin
 * console Epic/Oracle Health + VNPT HIS): sidebar tối gradient sâu
 * (teal-950 → slate-900) với khối thương hiệu + logo mark SVG, nhãn
 * mục menu phân đoạn rõ (tiêu đề nhóm kèm đường kẻ), mục đang chọn
 * dạng pill gradient + vạch accent trái, hover nổi nhẹ; header dính
 * kính mờ (sticky + backdrop-blur) mang breadcrumb cấp portal +
 * chip người dùng + liên kết thật Trang chủ/Thông báo (2 mục ghim
 * cho mọi vai trò — portal không có route tìm kiếm toàn cục nên
 * KHÔNG đặt ô/nút tìm kiếm giả). Toàn bộ CSS mới tự chứa trong
 * file này qua <style> phạm vi .bh-shell (không sửa globals.css —
 * slice khác; không sửa DynamicMenuNav — logic menu/phiên/route
 * nguyên vẹn, chỉ lớp trình bày bọc ngoài). Chip người dùng chỉ
 * hiện userCode thật của phiên + ngữ cảnh portal; Shell không có
 * dữ liệu tổ chức nên không bịa tên bệnh viện/cơ sở. Mọi đích bấm
 * ≥44px, tiếng Việt có dấu, mobile panel menu thành thẻ drawer
 * cuộn riêng (max-height dvh) + đệm safe-area đáy, không tràn ngang.
 */

/** CSS trình bày phạm vi Shell (dot-3290) — xem ghi chú đầu file. */
const SHELL_CSS = `
.bh-shell aside { scrollbar-width: thin; scrollbar-color: rgba(94,234,212,.35) transparent; }
.bh-shell aside::-webkit-scrollbar { width: 6px; }
.bh-shell aside::-webkit-scrollbar-thumb { background: rgba(94,234,212,.35); border-radius: 999px; }
.bh-shell aside nav a {
  position: relative; border-radius: 12px; color: #cbd5e1;
  font-size: .9375rem; line-height: 1.45; letter-spacing: .005em;
  transition: background-color 140ms ease, color 140ms ease, transform 140ms ease, box-shadow 140ms ease;
}
.bh-shell aside nav a:hover {
  background: linear-gradient(90deg, rgba(45,212,191,.16), rgba(255,255,255,.06));
  color: #ffffff; transform: translateX(2px);
  box-shadow: inset 0 0 0 1px rgba(94,234,212,.22), 0 8px 18px -10px rgba(0,0,0,.7);
}
.bh-shell aside nav a:focus-visible {
  outline: 2px solid #5eead4; outline-offset: 2px; color: #ffffff;
}
.bh-shell aside nav a.his-nav-active {
  background: linear-gradient(90deg, #0f766e 0%, #0d9488 55%, #0891b2 130%);
  color: #ffffff; font-weight: 600;
  box-shadow: inset 4px 0 0 #5eead4, inset 0 1px 0 rgba(255,255,255,.35), 0 12px 24px -10px rgba(13,148,136,.85);
}
.bh-shell aside nav a.his-nav-active:hover { background: linear-gradient(90deg, #115e59 0%, #0f766e 55%, #0e7490 130%); color: #ffffff; }
.bh-shell aside nav li > p {
  display: flex; align-items: center; gap: .625rem; color: #5eead4;
  letter-spacing: .14em; font-size: .72rem; font-weight: 800;
  text-transform: uppercase; margin-top: .5rem;
}
.bh-shell aside nav li > p::after {
  content: ""; flex: 1 1 auto; height: 1px; min-width: 1.5rem;
  background: linear-gradient(90deg, rgba(94,234,212,.45), rgba(94,234,212,0));
}
.bh-shell aside nav ul ul {
  margin-left: .875rem; border-left: 1px solid rgba(148,163,184,.28);
}
.bh-shell aside nav > button {
  background: rgba(255,255,255,.07); color: #f0fdfa;
  box-shadow: inset 0 0 0 1px rgba(255,255,255,.14);
  border-radius: 12px;
}
.bh-shell aside nav > button:hover { background: rgba(255,255,255,.13); color: #ffffff; }
.bh-shell .bh-userchip button { width: 100%; min-height: 44px; }
.bh-main-wrap {
  background:
    radial-gradient(760px 340px at 88% -90px, rgba(20,184,166,.18), rgba(20,184,166,0) 70%),
    radial-gradient(600px 300px at -140px 10%, rgba(8,145,178,.12), rgba(8,145,178,0) 70%),
    radial-gradient(520px 260px at 55% 110%, rgba(99,102,241,.07), rgba(99,102,241,0) 70%),
    linear-gradient(180deg, #f8fafc 0%, #eef4f6 55%, #f1f5f9 100%);
}
.bh-header-accent {
  height: 3px;
  background: linear-gradient(90deg, #0f766e, #14b8a6 35%, #06b6d4 65%, #6366f1);
}
@media (max-width: 1023.5px) {
  .bh-shell #base-hosp-menu-panel {
    max-height: min(70dvh, 560px); overflow-y: auto; overscroll-behavior: contain;
    border-radius: 16px; padding: .625rem;
    background: rgba(255,255,255,.04);
    box-shadow: inset 0 0 0 1px rgba(255,255,255,.10);
    padding-bottom: max(.625rem, env(safe-area-inset-bottom));
  }
}
@media print {
  .bh-shell header { display: none !important; }
  .bh-main-wrap { background: #ffffff; }
}
`;

function LogoMark() {
  return (
    <span
      aria-hidden="true"
      className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[18px] bg-gradient-to-br from-teal-300 via-teal-500 to-cyan-600 text-white shadow-xl shadow-teal-950/50 ring-1 ring-white/40"
    >
      <svg
        viewBox="0 0 24 24"
        className="h-7 w-7"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M12 4v16M6 10h12" />
        <path d="M4 20h4l2-3 3 5 2-2h5" opacity="0.85" />
      </svg>
    </span>
  );
}

function HomeIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="h-5 w-5 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m4 11 8-7 8 7" />
      <path d="M6 9.5V20h12V9.5" />
      <path d="M10 20v-5h4v5" />
    </svg>
  );
}

function BellIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="h-5 w-5 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M18 9a6 6 0 1 0-12 0c0 6-2.5 7-2.5 7h17S18 15 18 9" />
      <path d="M10 20a2.2 2.2 0 0 0 4 0" />
    </svg>
  );
}

function ChevronIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="h-4 w-4 shrink-0 text-slate-400"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m9 5 7 7-7 7" />
    </svg>
  );
}

export function Shell({ userCode, children }: { userCode: string; children: ReactNode }) {
  const initials = userCode.trim().slice(0, 2).toUpperCase() || '—';
  return (
    <div className="bh-shell flex min-h-screen flex-col bg-slate-100 text-slate-900 lg:flex-row">
      <style>{SHELL_CSS}</style>
      {/* Bỏ qua điều hướng — tới thẳng nội dung chính (bàn phím / screen reader). */}
      <a
        href="#base-hosp-main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-teal-700 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-800"
      >
        Bỏ qua điều hướng — tới nội dung chính
      </a>
      <aside aria-label="Thanh bên quản trị Base HOSP" className="relative shrink-0 overflow-hidden bg-gradient-to-b from-teal-950 via-[#0b2e35] to-slate-900 text-slate-100 shadow-xl shadow-slate-900/20 lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-80 lg:flex-col lg:overflow-y-auto">
        {/* Vầng sáng trang trí khối thương hiệu (không chứa thông tin). */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 -top-24 h-56 w-56 rounded-full bg-teal-400/20 blur-3xl"
        />
        <div className="relative px-4 pb-3 pt-4 sm:px-5 sm:pt-5">
          <div className="flex items-center gap-3.5 rounded-2xl bg-white/[0.06] p-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.14)] ring-1 ring-white/10 backdrop-blur">
            <LogoMark />
            <div className="min-w-0">
              <p className="truncate text-[19px] font-extrabold leading-tight tracking-tight text-white">
                Viet HIS — Base HOSP
              </p>
              <p className="mt-0.5 text-xs font-medium uppercase tracking-[0.14em] text-teal-300">
                Quản trị bệnh viện
              </p>
            </div>
          </div>
          <p className="mt-3 hidden text-[13px] leading-relaxed text-slate-300 lg:block">
            Tổ chức → Khoa / Phòng → Nhân viên → Vai trò / Quyền → Danh mục
            dùng chung
          </p>
          <p className="mt-4 hidden items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-teal-300/90 lg:flex">
            <span aria-hidden="true" className="h-px flex-1 bg-gradient-to-r from-teal-300/50 to-transparent" />
            Điều hướng theo quyền
            <span aria-hidden="true" className="h-px flex-1 bg-gradient-to-l from-teal-300/50 to-transparent" />
          </p>
        </div>
        <div className="relative pb-3 lg:pb-2">
          <DynamicMenuNav userCode={userCode} />
        </div>
        <div className="bh-userchip relative mt-auto hidden px-4 pb-5 pt-3 lg:block">
          <div className="rounded-2xl bg-gradient-to-br from-white/[0.10] to-white/[0.04] p-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_16px_30px_-18px_rgba(0,0,0,0.8)] ring-1 ring-teal-300/20 backdrop-blur">
            <div className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-cyan-500 to-teal-600 text-sm font-bold text-white ring-2 ring-white/25"
              >
                {initials}
              </span>
              <div className="min-w-0">
                <p className="text-xs text-slate-400">Đã đăng nhập</p>
                <p className="truncate text-sm font-semibold text-white">
                  <strong>{userCode}</strong>
                </p>
                <p className="truncate text-xs text-teal-200/80">
                  Base HOSP · Quản trị bệnh viện
                </p>
              </div>
            </div>
            <div className="mt-3">
              <LogoutButton />
            </div>
          </div>
        </div>
      </aside>
      <div className="bh-main-wrap flex min-w-0 flex-1 flex-col">
        <header className="no-print sticky top-0 z-30 border-b border-slate-200/80 bg-white/75 shadow-[0_10px_30px_-18px_rgba(15,23,42,0.45)] backdrop-blur-md">
          <div aria-hidden="true" className="bh-header-accent" />
          <div className="mx-auto flex min-h-[60px] w-full max-w-[1440px] flex-wrap items-center gap-x-3 gap-y-2 px-4 py-2 pt-[max(0.5rem,env(safe-area-inset-top))] sm:px-6 lg:px-8">
            <div className="min-w-0 flex-1">
              <nav aria-label="Đường dẫn vị trí">
                <ol className="inline-flex max-w-full flex-wrap items-center gap-1 rounded-full bg-white/70 py-1 pl-4 pr-2 text-[13px] text-slate-500 shadow-sm ring-1 ring-slate-200/90">
                  <li className="font-medium">Viet HIS</li>
                  <li aria-hidden="true">
                    <ChevronIcon />
                  </li>
                  <li>
                    <Link
                      href="/"
                      prefetch={false}
                      className="inline-flex min-h-[44px] items-center rounded-lg px-1 font-semibold text-teal-800 hover:text-teal-600 hover:underline hover:underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-800"
                    >
                      Base HOSP
                    </Link>
                  </li>
                  <li aria-hidden="true">
                    <ChevronIcon />
                  </li>
                  <li className="font-medium text-slate-700">Quản trị bệnh viện</li>
                </ol>
              </nav>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <Link
                href="/"
                prefetch={false}
                aria-label="Trang chủ Base HOSP"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-white px-3 text-sm font-semibold text-slate-700 shadow-sm ring-1 ring-slate-200 transition duration-200 hover:-translate-y-0.5 hover:text-teal-800 hover:shadow-md hover:shadow-teal-700/15 hover:ring-teal-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-800"
              >
                <HomeIcon />
                <span className="hidden sm:inline">Trang chủ</span>
              </Link>
              <Link
                href="/thong-bao"
                prefetch={false}
                aria-label="Thông báo"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-white px-3 text-sm font-semibold text-slate-700 shadow-sm ring-1 ring-slate-200 transition duration-200 hover:-translate-y-0.5 hover:text-teal-800 hover:shadow-md hover:shadow-teal-700/15 hover:ring-teal-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-800"
              >
                <BellIcon />
                <span className="hidden sm:inline">Thông báo</span>
              </Link>
              <span className="hidden items-center gap-2 rounded-full bg-gradient-to-r from-teal-50 to-cyan-50 py-1 pl-1 pr-3 shadow-sm ring-1 ring-teal-200/80 md:inline-flex">
                <span
                  aria-hidden="true"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-cyan-600 to-teal-700 text-xs font-bold text-white"
                >
                  {initials}
                </span>
                <span className="max-w-[10rem] truncate text-sm font-semibold text-teal-950">
                  {userCode}
                </span>
              </span>
              <span className="bh-userchip lg:hidden">
                <LogoutButton />
              </span>
            </div>
          </div>
        </header>
        <main id="base-hosp-main-content" tabIndex={-1} aria-label="Nội dung chính Base HOSP" className="mx-auto w-full max-w-[1440px] min-w-0 flex-1 px-4 py-6 pb-[calc(6.5rem+env(safe-area-inset-bottom))] lg:pb-[max(2rem,env(safe-area-inset-bottom))] sm:px-6 sm:py-8 lg:px-10">
          {children}
        </main>
      </div>
      {/* dot-3302: thanh điều hướng đáy điện thoại (lg:hidden trong
          component); đệm đáy main ở trên chừa chỗ không che nội dung. */}
      <MobileBottomNav />
    </div>
  );
}
