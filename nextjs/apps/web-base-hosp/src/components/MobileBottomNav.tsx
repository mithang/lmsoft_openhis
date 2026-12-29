'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

/**
 * dot-3302 (PREMIUM mobile/responsive, senior tự approve — mẫu ứng
 * dụng HIS/EMR di động Epic Haiku/Canto, Oracle Health mobile và
 * VNPT HIS mobile: thanh điều hướng đáy cố định 4 mục chạm nhanh,
 * mục đang mở dạng pill nổi, nhãn chữ đầy đủ không cắt): trước đây
 * điện thoại chỉ có menu dọc ở đầu trang + header, muốn chuyển giữa
 * trang chủ/thông báo phải cuộn lên đầu — sơ sài so với ứng dụng
 * quản trị di động hiện đại.
 *
 * Chỉ 4 đích thật, mở được cho mọi tài khoản đã đăng nhập vào Shell
 * (trang chủ + thông báo là 2 mục ghim sẵn có; chọn cơ sở và giới
 * thiệu là trang phụ chỉ cần phiên đăng nhập, tự kiểm quyền ở trang
 * đích) — không phơi menu theo quyền, không nút giả, không đổi
 * nghiệp vụ/API/route. Chỉ hiện dưới khổ lg (máy tính đã có sidebar),
 * đệm safe-area đáy, đích chạm cao 56px/rộng tối thiểu 44px, mục
 * đang mở có aria-current="page" + nhãn đậm (không dựa vào màu đơn
 * thuần), ẩn khi in. Shell chừa đệm đáy nội dung tương ứng để thanh
 * không che nút cuối trang.
 */

type BottomNavItem = {
  href: string;
  label: string;
  icon: 'home' | 'bell' | 'building' | 'info';
};

export const MOBILE_BOTTOM_NAV_ITEMS: BottomNavItem[] = [
  { href: '/', label: 'Trang chủ', icon: 'home' },
  { href: '/thong-bao', label: 'Thông báo', icon: 'bell' },
  { href: '/chon-co-so', label: 'Cơ sở', icon: 'building' },
  { href: '/gioi-thieu', label: 'Giới thiệu', icon: 'info' },
];

/** Mục đang mở: trang chủ khớp đúng "/", mục khác khớp tiền tố đoạn. */
export function isMobileBottomNavActive(pathname: string | null, href: string): boolean {
  if (!pathname) return false;
  if (href === '/') return pathname === '/';
  return pathname === href || pathname.startsWith(`${href}/`);
}

function NavIcon({ icon }: { icon: BottomNavItem['icon'] }) {
  const paths: Record<BottomNavItem['icon'], React.ReactNode> = {
    home: (
      <>
        <path d="m4 11 8-7 8 7" />
        <path d="M6 9.5V20h12V9.5" />
        <path d="M10 20v-5h4v5" />
      </>
    ),
    bell: (
      <>
        <path d="M18 9a6 6 0 1 0-12 0c0 6-2.5 7-2.5 7h17S18 15 18 9" />
        <path d="M10 20a2.2 2.2 0 0 0 4 0" />
      </>
    ),
    building: (
      <>
        <path d="M5 21V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v16" />
        <path d="M15 9h3a2 2 0 0 1 2 2v10" />
        <path d="M3 21h18" />
        <path d="M10 6v4M8 8h4" />
      </>
    ),
    info: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 11v5" />
        <path d="M12 8h.01" />
      </>
    ),
  };
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="h-6 w-6 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths[icon]}
    </svg>
  );
}

export function MobileBottomNav() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Điều hướng nhanh trên điện thoại"
      data-testid="mobile-bottom-nav"
      className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-[#062F49]/10 bg-white/90 pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_28px_-12px_rgba(10,31,51,0.35)] backdrop-blur-md lg:hidden print:hidden"
    >
      <ul className="mx-auto grid w-full max-w-xl grid-cols-4 px-2 py-1.5">
        {MOBILE_BOTTOM_NAV_ITEMS.map((item) => {
          const active = isMobileBottomNavActive(pathname, item.href);
          return (
            <li key={item.href} className="min-w-0">
              <Link
                href={item.href}
                prefetch={false}
                aria-current={active ? 'page' : undefined}
                className={`flex min-h-[56px] min-w-[44px] touch-manipulation flex-col items-center justify-center gap-0.5 rounded-2xl px-1 py-1.5 text-[11px] leading-tight transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#073B5C] ${
                  active
                    ? 'bg-gradient-to-br from-[#0A4D73] to-[#073B5C] font-bold text-white shadow-md shadow-[#062F49]/25'
                    : 'font-medium text-slate-600 hover:bg-[#F4F9FC] hover:text-[#062F49] active:bg-[#E3F0F7]'
                }`}
              >
                <NavIcon icon={item.icon} />
                <span className="max-w-full truncate">{item.label}</span>
                <span
                  aria-hidden="true"
                  className={`h-1 w-6 rounded-full ${active ? 'bg-[#C7DFEE]' : 'bg-transparent'}`}
                />
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
