'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { DynamicMenuNav } from './DynamicMenuNav';
import { LogoutButton } from './LogoutButton';
import { MobileBottomNav } from './MobileBottomNav'; // dot-3302 premium mobile
import styles from './shell-premium.module.css'; // dot-3317 premium đợt 5 (chỉ trình bày)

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
 *
 * dot-3326 premium breadcrumb: ở khổ điện thoại breadcrumb cũ
 * flex-wrap vỡ thành nhiều dòng, chevron mồ côi và header dính
 * cao che nội dung. Nay header 1 hàng không xuống dòng,
 * breadcrumb 1 dòng duy nhất: ẩn cấp "Viet HIS" dưới sm (thương
 * hiệu đã ở khối sidebar ngay trên), cấp cuối ellipsis kèm
 * title + aria-current, cuộn ngang ẩn thanh cuộn làm lưới an
 * toàn khi chữ dài — không tràn ở 390px. Liên kết Trang
 * chủ/Thông báo ở header ẩn dưới sm vì thanh điều hướng đáy
 * điện thoại + menu ghim đã có đúng 2 đích đó (không mất điều
 * hướng, bỏ trùng lặp chật chội); từ sm hiện lại như cũ.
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
    linear-gradient(rgba(13,84,80,.045) 1px, transparent 1px),
    linear-gradient(90deg, rgba(13,84,80,.045) 1px, transparent 1px),
    linear-gradient(180deg, #f8fafc 0%, #eef4f6 55%, #f1f5f9 100%);
  background-size: auto, auto, auto, 44px 44px, 44px 44px, auto;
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
.bh-shell aside nav a { box-shadow: inset 0 0 0 1px rgba(255,255,255,.045); }
.bh-shell aside nav a.his-nav-active {
  background: linear-gradient(95deg, #0b5e56 0%, #0d9488 52%, #0284c7 135%);
  transform: translateX(3px);
  box-shadow: inset 4px 0 0 #5eead4, inset 0 1px 0 rgba(255,255,255,.4), inset 0 0 0 1px rgba(94,234,212,.35), 0 14px 28px -10px rgba(13,148,136,.9);
}
.bh-shell aside nav li > p::before {
  content: ""; width: .5rem; height: .5rem; flex: 0 0 auto; border-radius: 999px;
  background: linear-gradient(135deg, #5eead4, #22d3ee);
  box-shadow: 0 0 0 4px rgba(94,234,212,.16);
}
.bh-sidebar-mesh {
  background-image:
    radial-gradient(circle at 1px 1px, rgba(153,246,228,.16) 1px, transparent 0),
    linear-gradient(rgba(153,246,228,.05) 1px, transparent 1px),
    linear-gradient(90deg, rgba(153,246,228,.05) 1px, transparent 1px);
  background-size: 20px 20px, 52px 52px, 52px 52px;
  mask-image: linear-gradient(180deg, black 0%, transparent 62%);
  -webkit-mask-image: linear-gradient(180deg, black 0%, transparent 62%);
}
.bh-brand-glow { box-shadow: inset 0 1px 0 rgba(255,255,255,.22), inset 0 0 0 1px rgba(94,234,212,.22), 0 22px 40px -22px rgba(0,0,0,.85); }
.bh-userchip button {
  background: linear-gradient(90deg, rgba(45,212,191,.22), rgba(56,189,248,.16));
  color: #f0fdfa; border-radius: 12px;
  box-shadow: inset 0 0 0 1px rgba(94,234,212,.35);
}
.bh-userchip button:hover { background: linear-gradient(90deg, rgba(45,212,191,.34), rgba(56,189,248,.24)); color: #ffffff; }
.bh-userchip button:focus-visible { outline: 2px solid #5eead4; outline-offset: 2px; }
@media (prefers-reduced-motion: reduce) {
  .bh-shell aside nav a { transition: none; }
  .bh-shell aside nav a:hover, .bh-shell aside nav a.his-nav-active { transform: none; }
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
      className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-[18px] bg-gradient-to-br from-teal-300 via-teal-500 to-cyan-600 text-white shadow-xl shadow-teal-950/50 ring-1 ring-white/40 ${styles.logoMark}`}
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
      <aside aria-label="Thanh bên quản trị Base HOSP" className={`relative shrink-0 overflow-hidden bg-gradient-to-b from-teal-950 via-[#0b2e35] to-slate-900 text-slate-100 shadow-xl shadow-slate-900/20 lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-80 lg:flex-col lg:overflow-y-auto ${styles.sidebar}`}>
        {/* Vầng sáng trang trí khối thương hiệu (không chứa thông tin). */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 -top-24 h-56 w-56 rounded-full bg-teal-400/20 blur-3xl"
        />
        <div aria-hidden="true" className="bh-sidebar-mesh pointer-events-none absolute inset-0 opacity-70" />
        <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 hidden w-px bg-gradient-to-b from-teal-300/60 via-cyan-300/25 to-transparent lg:block" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-28 -left-24 h-64 w-64 rounded-full bg-indigo-500/15 blur-3xl" />
        <div className="relative px-4 pb-3 pt-4 sm:px-5 sm:pt-5">
          <div className={`bh-brand-glow relative flex items-center gap-3.5 overflow-hidden rounded-2xl bg-gradient-to-br from-white/[0.13] via-white/[0.07] to-cyan-400/[0.08] p-3.5 ring-1 ring-white/10 backdrop-blur ${styles.brandCard}`}>
            <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-300 via-teal-300 to-cyan-300" />
            <span className="relative shrink-0">
              <LogoMark />
              <span aria-hidden="true" className="absolute -right-1 -top-1 h-3.5 w-3.5 rounded-full bg-emerald-300 shadow-[0_0_0_4px_rgba(110,231,183,0.25)] ring-2 ring-teal-950" />
            </span>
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
          <div className={`relative overflow-hidden rounded-2xl bg-gradient-to-br from-white/[0.13] via-white/[0.07] to-cyan-400/[0.09] p-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_20px_36px_-18px_rgba(0,0,0,0.85)] ring-1 ring-teal-300/25 backdrop-blur ${styles.userCard}`}>
            <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-cyan-300 via-teal-300 to-emerald-300" />
            <div className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-cyan-500 to-teal-600 text-sm font-bold text-white shadow-lg shadow-teal-950/50 ring-2 ring-teal-200/50"
              >
                {initials}
              </span>
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 text-xs text-slate-300"><span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-emerald-300 shadow-[0_0_0_3px_rgba(110,231,183,0.25)]" />Đã đăng nhập</p>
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
      <div className={`bh-main-wrap flex min-w-0 flex-1 flex-col ${styles.mainWrap}`}>
        <header className={`no-print sticky top-0 z-30 border-b border-teal-900/10 bg-white/75 [background-image:linear-gradient(90deg,rgba(255,255,255,0.92),rgba(240,253,250,0.82),rgba(255,255,255,0.92))] shadow-[0_14px_36px_-18px_rgba(8,60,56,0.5)] backdrop-blur-md ${styles.header}`}>
          <div aria-hidden="true" className={`bh-header-accent ${styles.headerAccent}`} />
          <div className="mx-auto flex min-h-[60px] w-full max-w-[1440px] flex-nowrap items-center gap-x-2 px-4 py-2 pt-[max(0.5rem,env(safe-area-inset-top))] sm:gap-x-3 sm:px-6 lg:px-8">
            <div className="min-w-0 flex-1">
              <nav aria-label="Đường dẫn vị trí" className="min-w-0">
                {/* dot-3326: 1 dòng, không wrap; cấp cuối ellipsis,
                    cuộn ngang ẩn thanh cuộn là lưới an toàn. */}
                <ol className={`flex w-fit max-w-full flex-nowrap items-center gap-0.5 overflow-x-auto overflow-y-hidden whitespace-nowrap rounded-full bg-gradient-to-r from-white to-teal-50/90 py-1 pl-3 pr-2 text-[13px] text-slate-600 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_10px_24px_-16px_rgba(8,60,56,0.55)] ring-1 ring-teal-900/10 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:gap-1 sm:pl-4 ${styles.breadcrumb}`}>
                  <li className="hidden shrink-0 font-medium sm:block">Viet HIS</li>
                  <li aria-hidden="true" className="hidden shrink-0 sm:block">
                    <ChevronIcon />
                  </li>
                  <li className="shrink-0">
                    <Link
                      href="/"
                      prefetch={false}
                      className="inline-flex min-h-[44px] items-center whitespace-nowrap rounded-lg px-0.5 font-semibold text-teal-800 hover:text-teal-600 hover:underline hover:underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-800 sm:px-1"
                    >
                      Base HOSP
                    </Link>
                  </li>
                  <li aria-hidden="true" className="shrink-0">
                    <ChevronIcon />
                  </li>
                  <li
                    aria-current="page"
                    title="Quản trị bệnh viện"
                    className="min-w-0 truncate font-medium text-slate-700"
                  >
                    Quản trị bệnh viện
                  </li>
                </ol>
              </nav>
            </div>
            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              <Link
                href="/"
                prefetch={false}
                aria-label="Trang chủ Base HOSP"
                className="hidden min-h-[44px] min-w-[44px] items-center justify-center gap-2 rounded-full bg-gradient-to-b from-white to-slate-50 px-3.5 text-sm sm:inline-flex font-semibold text-slate-700 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_8px_20px_-14px_rgba(15,23,42,0.6)] ring-1 ring-slate-200 transition duration-200 hover:-translate-y-0.5 hover:from-teal-700 hover:to-cyan-700 hover:text-white hover:shadow-lg hover:shadow-teal-700/30 hover:ring-teal-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-800"
              >
                <HomeIcon />
                <span className="hidden sm:inline">Trang chủ</span>
              </Link>
              <Link
                href="/thong-bao"
                prefetch={false}
                aria-label="Thông báo"
                className="hidden min-h-[44px] min-w-[44px] items-center justify-center gap-2 rounded-full bg-gradient-to-b from-white to-slate-50 px-3.5 text-sm sm:inline-flex font-semibold text-slate-700 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_8px_20px_-14px_rgba(15,23,42,0.6)] ring-1 ring-slate-200 transition duration-200 hover:-translate-y-0.5 hover:from-teal-700 hover:to-cyan-700 hover:text-white hover:shadow-lg hover:shadow-teal-700/30 hover:ring-teal-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-800"
              >
                <BellIcon />
                <span className="hidden sm:inline">Thông báo</span>
              </Link>
              <span className={`hidden items-center gap-2 rounded-full bg-white/80 px-3 py-2 text-xs font-bold uppercase tracking-[0.08em] text-teal-900 shadow-sm ring-1 ring-teal-900/10 xl:inline-flex ${styles.contextChip}`}>
                <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-teal-600 shadow-[0_0_0_3px_rgba(13,148,136,0.2)]" />
                Base HOSP · Quản trị bệnh viện
              </span>
              <span className={`hidden items-center gap-2 rounded-full bg-gradient-to-r from-teal-800 via-teal-700 to-cyan-700 py-1 pl-1 pr-3.5 shadow-lg shadow-teal-800/25 ring-1 ring-teal-600/50 md:inline-flex ${styles.accountChip}`}>
                <span
                  aria-hidden="true"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/20 text-xs font-bold text-white ring-1 ring-inset ring-white/40"
                >
                  {initials}
                </span>
                <span className="max-w-[10rem] truncate text-sm font-semibold text-white">
                  {userCode}
                </span>
              </span>
              <span className="bh-userchip shrink-0 lg:hidden">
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
