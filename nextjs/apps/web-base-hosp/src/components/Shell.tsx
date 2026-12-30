'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { DynamicMenuNav } from './DynamicMenuNav';
import { LogoutButton } from './LogoutButton';
import { MobileBottomNav } from './MobileBottomNav';

/**
 * Shell portal Base HOSP — MẪU 3 (user chọn 30/12/2026, senior tự
 * duyệt, chi tiết docs/mau3-s1.md): thanh trên xanh biển đậm phẳng
 * một màu duy nhất #003087 (chuẩn NHS trong nghiên cứu
 * nghien-cuu-va-5-mau.md: xanh + trắng chủ đạo, nền xám nhạt
 * #F0F4F5, chữ #212B32, viền #D8DDE0, không gradient/bóng mềm),
 * menu NGANG trắng ngay dưới thanh trên (DynamicMenuNav: mục cấp
 * một trải ngang, nhóm thả xuống; điện thoại thu gọn disclosure),
 * KHÔNG sidebar. Nội dung FULL màn hình: không max-width/mx-auto
 * gom giữa, chỉ đệm ngang 16px (điện thoại) / 24px (máy tính) như
 * HIS thật (Epic/Oracle Health/TrakCare vùng làm việc trắng trải
 * hết chiều ngang).
 *
 * Giữ nguyên nghiệp vụ/route/landmark/aria: skip-link tới
 * #base-hosp-main-content, nav "Điều hướng chính Base HOSP" của
 * DynamicMenuNav (menu động theo quyền, fallback tối thiểu — quyết
 * định VN nhóm 3/4 mục 5), breadcrumb "Đường dẫn vị trí", main
 * "Nội dung chính Base HOSP", liên kết thật Trang chủ/Thông báo,
 * userCode thật của phiên (không bịa tên bệnh viện/cơ sở), đăng
 * xuất, thanh đáy điện thoại. Chỉ bỏ aside sidebar (landmark thừa
 * khi menu đã ngang) và toàn bộ trang trí gradient/kính mờ/chip
 * sặc sỡ của các đợt premium/ocean trước.
 */

const SHELL_CSS = `
.bh-shell { background: #f0f4f5; color: #212b32; }
.bh-topbar { background: #003087; }
.bh-topbar a { color: #ffffff; }
.bh-topbar a:hover { text-decoration: underline; text-underline-offset: 4px; }
.bh-topbar a:focus-visible, .bh-topbar button:focus-visible {
  outline: 3px solid #ffdd00; outline-offset: 2px;
}
.bh-topbar .bh-logout button {
  min-height: 44px; padding: 0.5rem 1rem; border: 1px solid #ffffff;
  border-radius: 4px; background: transparent; color: #ffffff;
  font-size: 0.9375rem; font-weight: 600; box-shadow: none;
}
.bh-topbar .bh-logout button:hover { background: #ffffff; color: #003087; }
.bh-menubar {
  background: #ffffff; border-bottom: 1px solid #d8dde0;
}
.bh-main-wrap { background: #f0f4f5; }
@media print {
  .bh-shell header, .bh-menubar { display: none !important; }
  .bh-main-wrap { background: #ffffff; }
}
`;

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
      className="h-4 w-4 shrink-0 text-[#4c6272]"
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
  return (
    <div className="bh-shell flex min-h-screen w-full flex-col">
      <style>{SHELL_CSS}</style>
      {/* Bỏ qua điều hướng — tới thẳng nội dung chính (bàn phím / screen reader). */}
      <a
        href="#base-hosp-main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:bg-[#ffdd00] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-[#212b32] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#212b32]"
      >
        Bỏ qua điều hướng — tới nội dung chính
      </a>
      {/* Thanh trên xanh biển đậm phẳng, trải hết chiều ngang. */}
      <header className="bh-topbar no-print w-full text-white">
        <div className="flex w-full flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 pt-[max(0.75rem,env(safe-area-inset-top))] sm:px-6">
          <div className="min-w-0 flex-1">
            <p className="break-words text-xl font-bold leading-tight">
              Viet HIS
              <span className="font-semibold"> — Base HOSP</span>
            </p>
            <p className="break-words text-sm text-white/85">
              Hệ thống quản trị bệnh viện
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            <Link
              href="/"
              prefetch={false}
              aria-label="Trang chủ Base HOSP"
              className="hidden min-h-[44px] items-center gap-2 px-2 text-[15px] font-medium sm:inline-flex"
            >
              <HomeIcon />
              Trang chủ
            </Link>
            <Link
              href="/thong-bao"
              prefetch={false}
              aria-label="Thông báo"
              className="hidden min-h-[44px] items-center gap-2 px-2 text-[15px] font-medium sm:inline-flex"
            >
              <BellIcon />
              Thông báo
            </Link>
            <span title={userCode} className="hidden max-w-[12rem] truncate px-2 text-[15px] md:inline">
              <strong className="font-semibold">{userCode}</strong>
              <span className="text-white/85"> · Quản trị bệnh viện</span>
            </span>
            <span className="bh-logout shrink-0">
              <LogoutButton />
            </span>
          </div>
        </div>
      </header>
      {/* Menu ngang dưới thanh trên, dính khi cuộn để chuyển phân hệ
          không phải cuộn lên đầu (như thanh công cụ HIS thật). */}
      <div className="bh-menubar no-print sticky top-0 z-30 w-full">
        <DynamicMenuNav userCode={userCode} />
      </div>
      <div className="bh-main-wrap flex min-w-0 w-full flex-1 flex-col">
        <main
          id="base-hosp-main-content"
          tabIndex={-1}
          aria-label="Nội dung chính Base HOSP"
          className="w-full min-w-0 flex-1 px-4 py-4 pb-[calc(6.5rem+env(safe-area-inset-bottom))] sm:px-6 sm:py-6 lg:pb-[max(1.5rem,env(safe-area-inset-bottom))]"
        >
          <nav aria-label="Đường dẫn vị trí" className="mb-3 min-w-0">
            <ol className="flex flex-nowrap items-center gap-1 overflow-x-auto whitespace-nowrap text-sm text-[#4c6272] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              <li className="hidden shrink-0 sm:block">Viet HIS</li>
              <li aria-hidden="true" className="hidden shrink-0 sm:block">
                <ChevronIcon />
              </li>
              <li className="shrink-0">
                <Link
                  href="/"
                  prefetch={false}
                  className="inline-flex min-h-[44px] items-center font-medium text-[#003087] underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]"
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
                className="min-w-0 truncate"
              >
                Quản trị bệnh viện
              </li>
            </ol>
          </nav>
          {children}
        </main>
      </div>
      {/* Thanh điều hướng đáy điện thoại; đệm đáy main chừa chỗ. */}
      <MobileBottomNav />
    </div>
  );
}
