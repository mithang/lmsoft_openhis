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
 *
 * MẪU 3 S1: trắng phẳng, viền trên xám #D8DDE0, mục đang mở chữ
 * xanh đậm #003087 + gạch trên 3px cùng màu (không pill gradient),
 * trải hết chiều ngang (bỏ max-w-xl gom giữa).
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
      className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-[#d8dde0] bg-white pb-[env(safe-area-inset-bottom)] lg:hidden print:hidden"
    >
      <ul className="grid w-full grid-cols-4">
        {MOBILE_BOTTOM_NAV_ITEMS.map((item) => {
          const active = isMobileBottomNavActive(pathname, item.href);
          return (
            <li key={item.href} className="min-w-0">
              <Link
                href={item.href}
                prefetch={false}
                aria-current={active ? 'page' : undefined}
                className={`flex min-h-[56px] min-w-[44px] touch-manipulation flex-col items-center justify-center gap-0.5 border-t-[3px] px-1 py-1.5 text-[12px] leading-tight focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[-3px] focus-visible:outline-[#003087] ${
                  active
                    ? 'border-[#003087] font-bold text-[#003087]'
                    : 'border-transparent font-medium text-[#4c6272] hover:text-[#003087] active:bg-[#f0f4f5]'
                }`}
              >
                <NavIcon icon={item.icon} />
                <span className="max-w-full break-words text-center">{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
