'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  FALLBACK_MENU_ITEMS,
  activeMenuItem,
  displayMenuLabel,
  fetchDynamicMenu,
  pinnedNavItems,
  type DynamicMenuItem,
  type DynamicMenuState,
} from '@/lib/dynamic-menu';
import { LogoutButton } from './LogoutButton';

/**
 * dot-2768 review139 slice5 (X-03/A020): nav menu động theo quyền
 * Sys_Module. dot-2770 review140 slice1: đã nối vào Shell.tsx
 * (chỉ phần nav). Quyết định VN nhóm 3/4 mục 5: chỉ hiện menu được
 * cấp; lỗi API/rỗng -> fallback tĩnh tối thiểu trang chủ/thông báo
 * + thông báo + đăng xuất ở Shell, không bao giờ full menu tĩnh.
 * Đang tải lần đầu cũng chỉ hiện tối thiểu (không nháy full menu
 * rồi ẩn). Nhãn đầy đủ không cắt, touch target 44px, aria-current
 * (bài học mobile MRQC P1: không cuộn ngang/cắt chữ).
 *
 * dot-2784 review142 slice3: BỎ cache SWR hiển thị menu authorized
 * cũ (dot-2770) — khi /api/menu bị chặn/treo hoặc quyền vừa thu
 * hồi/đổi tài khoản, cache cũ lộ menu không còn quyền trước khi
 * revalidate xong (treo thì vô hạn). Least-privilege (quyết định
 * mục 5) thắng chống nháy: mỗi mount/đổi userCode chỉ hiện tối
 * thiểu + trạng thái tải tới khi fetch tươi /api/menu xong; lỗi/
 * timeout -> fallback tối thiểu. Không cache menu ở client.
 *
 * dot-2790 review143 slice1: menu authorized luôn ghim Trang chủ
 * '/' + Thông báo '/thong-bao' đầu nav (pinnedNavItems) vì cây
 * được cấp thường thiếu 2 mục này; fallback/empty/đang tải giữ
 * nguyên tập tối thiểu, không nhân đôi.
 *
 * dot-2803 review145 slice2: fetch kèm expectedUserCode của Shell —
 * payload /api/menu lệch danh tính (cookie đổi giữa chừng) bị loại
 * về fallback tối thiểu ở lib, không hiện menu tài khoản khác.
 *
 * dot-2809 review146 slice2: bfcache (back/forward) khôi phục DOM
 * menu authorized cũ không refetch — đăng xuất/đăng nhập tài khoản
 * khác ở tab khác rồi quay lại vẫn thấy menu phiên trước, no-store
 * không chặn bfcache. pageshow persisted -> reset tối thiểu +
 * fetch tươi (reloadNonce), không phát lại menu cache chéo user.
 *
 * dot-2820 review148 slice2: message authorized một phần (mục cấp
 * bị ẩn unmapped/orphan) hiện cùng hộp cảnh báo như empty/fallback
 * — menu thiếu mục không còn trông trọn vẹn lặng.
 *
 * dot-2797 review144 slice2: active tính 1 lần bằng activeMenuItem
 * (href khớp dài nhất theo biên segment) — trang chi tiết lồng dưới
 * mục menu vẫn giữ highlight + đúng 1 aria-current, thay so khớp
 * tuyệt đối từng mục (mất active ở chi tiết, trùng current khi
 * cha/con cùng đích).
 *
 * dot-3041 (web-checker mobile 390x844): menu dọc đầy đủ chiếm
 * toàn màn, nội dung chính dưới fold; banner vàng mục chưa hiển
 * thị hiện nguyên văn mọi màn. Senior UX tự approve (mẫu admin
 * console HIS/EMR + GOV.UK header: desktop sidebar cố định,
 * mobile disclosure thu gọn, nội dung trước — không cuộn ngang,
 * không cắt nhãn): dưới lg menu THU GỌN mặc định, nút mở/đóng
 * >=44px có aria-expanded/aria-controls/nhãn tiếng Việt có dấu,
 * chọn mục xong (đổi pathname) hoặc Escape thì tự đóng; từ lg
 * nút ẩn và panel luôn hiện như cũ nên desktop không đổi. Không
 * cần sửa Shell.tsx: thu gọn nằm trọn trong component này.
 * Banner tách mức độ, không giấu lỗi thật: fallback/empty (không
 * tải được menu / chưa cấp menu) giữ role=alert nguyên văn, không
 * ẩn được; authorized một phần (còn mục dùng được, chỉ thiếu cấu
 * hình vài mục) là thông báo cấu hình — thu thành 1 dòng tóm tắt
 * role=status + nút Chi tiết xem nguyên văn + nút Ẩn chỉ trong
 * phiên trình duyệt hiện tại (sessionStorage theo userCode +
 * nguyên văn thông báo: đổi tài khoản/số mục là hiện lại, phiên
 * mới hiện lại nếu chưa sửa cấu hình). Người dùng chủ động ẩn
 * sau khi đã thấy, không tự biến mất lặng.
 *
 * dot-3040 + dot-3044 (union verify): nhãn render qua
 * displayMenuLabel (lib) để tên Sys_Module không dấu từ DB
 * ("Menu he thong", "Quan ly vai tro") hiện có dấu đầy đủ kể cả
 * khi state đến từ initialState/SSR; id/href/route không đổi,
 * tên đã có dấu giữ nguyên. Union merge dot-3041 từng lấy
 * nguyên bản mobile và làm rơi phần này ở component (lib vẫn
 * còn) — dot-3044 khôi phục, khóa test union để hai tính năng
 * (có dấu + thu gọn mobile/banner) luôn cùng tồn tại.
 *
 * dot-3294 premium redesign slice F (menu/nav): chỉ tầng trình
 * bày, tự chứa trong file này (không sửa Shell/globals, không
 * đổi dữ liệu menu/route/permission/fetch/active/thu gọn mobile).
 * Senior tự approve theo mẫu admin console HIS/EMR hiện đại
 * (Epic/Cerner/Oracle Health + Linear/Stripe dashboard): tiêu đề
 * nhóm có chip biểu tượng + đường dẫn cấp con, mỗi mục có chip
 * biểu tượng theo phân hệ (suy từ href đã chứng minh, không thêm
 * dữ liệu), mục đang chọn gradient teal + bóng + vạch sáng,
 * hover/focus-visible rõ, badge đếm mục con tính từ cây thật
 * đang hiển thị (không số giả), panel cuộn riêng với thanh cuộn
 * mảnh (mobile giới hạn chiều cao để không che hết nội dung,
 * desktop cuộn trong sidebar giữ nút đăng xuất của Shell luôn
 * thấy), nhãn min-w-0/break-words không tràn, target >=44px,
 * tôn trọng prefers-reduced-motion.
 *
 * dot-3326 premium banner: hộp vàng đặc (amber-50 + viền trái
 * dày) hiện mọi màn kể cả lúc đang tải khiến giao diện rẻ và
 * đẩy nội dung. Nay tách đúng mức: đang tải là trạng thái
 * trung tính teal/trắng (không vàng, không báo động giả);
 * vàng chỉ còn khi thật sự cần — lỗi/rỗng (alert nguyên văn,
 * không ẩn được) và thiếu cấu hình một phần (tóm tắt 1 hàng
 * gọn, chip biểu tượng cảnh báo nhỏ trên nền kính tối của
 * sidebar ngả vàng rất nhạt, Chi tiết/Ẩn trong phiên như cũ).
 * Banner nằm trong luồng tài liệu, thu gọn chiều cao, không fixed nên
 * không che nội dung; không giấu lỗi thật.
 *
 * dot-3331 banner gọn (web-checker: cảnh báo thiếu cấu hình một
 * phần vẫn hiện 30/32 ảnh mọi màn tới khi bấm Ẩn): đây là cảnh
 * báo cấu hình, không phải lỗi/rỗng, nên không được chiếm mọi
 * màn làm việc. Senior tự approve: trang chủ hiện banner đầy đủ
 * như cũ (nơi người dùng đáp xuống sau đăng nhập, thấy rõ để báo
 * quản trị); mọi màn khác chỉ còn chip nhỏ mặc định thu gọn
 * (biểu tượng + số mục chưa hiển thị, đích bấm >=44px), bấm chip
 * mới mở banner kèm Chi tiết/Ẩn như cũ, đổi trang là chip tự
 * thu lại. Không giấu hẳn: tín hiệu cấu hình vẫn còn ở mọi màn,
 * chỉ hết chiếm chỗ. Lỗi/rỗng thật (fallback/empty) không đổi:
 * role=alert nguyên văn, rõ ràng, không ẩn/thu gọn được.
 *
 * dot-3336 OCEAN menu: mục đang chọn trắng sạch chữ #073B5C +
 * vạch accent #1283C3 trên sidebar xanh biển đậm, mục thường
 * chữ #DCEEF7/chip kính trắng, nút mở menu mobile + chip/banner
 * cấu hình thẻ trắng chữ #073B5C/#0A4D73 (biểu tượng cảnh báo
 * vẫn hổ phách đậm để giữ tín hiệu, không báo động giả), đang
 * tải kính trắng trung tính, lỗi/rỗng nền hổ phách rất nhạt
 * chữ đậm AA. Không đổi dữ liệu menu/route/permission/fetch/
 * active/thu gọn mobile/banner chip/Chi tiết/Ẩn.
 *
 * dot-3378 banner tương phản (web-checker vòng 6): banner cấu
 * hình một phần từng là thẻ trắng chữ text-slate-800, nút Ẩn
 * text-slate-600 — nhưng globals.css có `aside .text-slate-800`
 * / `aside .text-slate-600` nhuộm chữ sáng của sidebar
 * (#EAF4FA / #C2DCEC) và selector đó thắng utility, nên chữ
 * banner trên nền trắng chỉ còn ~1,12:1 / ~1,42:1 (dưới AA).
 * Nay banner dùng hex tường minh không bị ghi đè: nền vàng
 * nhạt #FFFBEB + chữ hổ phách đậm #78350F (~8,75:1), nút Ẩn
 * #92400E (~6,84:1), Chi tiết #0A4D73 (~8,72:1) — đều đạt
 * WCAG AA cho chữ thường, giữ tín hiệu cảnh báo trang nghiêm.
 * Không đổi nội dung tiếng Việt có dấu, chip, Chi tiết/Ẩn,
 * sessionStorage hay nhánh alert lỗi/rỗng.
 */

const MENU_PANEL_ID = 'base-hosp-menu-panel';
const MENU_PARTIAL_NOTICE_ID = 'base-hosp-menu-partial-notice';
const MENU_NOTICE_DETAIL_ID = 'base-hosp-menu-notice-detail';
const MENU_NOTICE_DISMISSED_PREFIX = 'base-hosp:menu-notice-dismissed:';

/**
 * Style tự chứa dot-3294: thanh cuộn mảnh, gradient mục đang
 * chọn, chuyển động hover/focus — tiền tố bh-menu- để không rò
 * ra ngoài nav, không cần sửa globals.css.
 */
const MENU_SCOPED_CSS = `
.bh-menu-scroll {
  max-height: min(68dvh, 38rem);
  scrollbar-width: thin;
  scrollbar-color: rgba(191, 227, 245, 0.4) transparent;
  overscroll-behavior: contain;
}
.bh-menu-scroll::-webkit-scrollbar { width: 6px; height: 6px; }
.bh-menu-scroll::-webkit-scrollbar-track { background: transparent; }
.bh-menu-scroll::-webkit-scrollbar-thumb {
  background: rgba(191, 227, 245, 0.35);
  border-radius: 999px;
}
.bh-menu-scroll::-webkit-scrollbar-thumb:hover {
  background: rgba(191, 227, 245, 0.55);
}
@media (min-width: 1024px) {
  .bh-menu-scroll {
    max-height: calc(100dvh - 15.5rem);
    min-height: 8rem;
  }
}
.bh-menu-link {
  transition: background-color 150ms ease, color 150ms ease,
    transform 150ms ease, box-shadow 150ms ease;
}
.bh-menu-link:hover { transform: translateX(2px); }
.bh-menu-link:focus-visible {
  outline: 2px solid #bfe3f5;
  outline-offset: 2px;
  box-shadow: 0 0 0 4px rgba(18, 131, 195, 0.5);
}
.bh-menu-active {
  background-color: #ffffff;
  background-image: linear-gradient(120deg, #ffffff, #eaf4fa);
  box-shadow: 0 10px 22px -12px rgba(0, 0, 0, 0.55),
    inset 4px 0 0 #1283c3;
}
.bh-menu-chevron { transition: opacity 150ms ease, transform 150ms ease; }
.bh-menu-scroll ul ul {
  margin-left: 1.35rem;
  border-left: 1px solid rgba(191, 227, 245, 0.22);
}
.bh-menu-scroll .his-skeleton {
  background-color: rgba(255, 255, 255, 0.12);
  background-image: linear-gradient(90deg, rgba(255,255,255,.08) 25%, rgba(255,255,255,.18) 50%, rgba(255,255,255,.08) 75%);
}
@media (prefers-reduced-motion: reduce) {
  .bh-menu-link, .bh-menu-chevron { transition: none; }
  .bh-menu-link:hover { transform: none; }
}
`;

const LOADING_STATE: DynamicMenuState = {
  kind: 'fallback',
  items: FALLBACK_MENU_ITEMS.map((i) => ({ ...i, children: [] })),
  unmappedCount: 0,
  orphanCount: 0,
  message: 'Đang tải menu theo quyền…',
};

/** Đường vẽ biểu tượng nét (viewBox 24), tự chứa, không thư viện. */
const MENU_ICON_PATHS = {
  home: 'M3 10.5 12 3l9 7.5M5.5 9v11h13V9M9.5 20v-6h5v6',
  bell: 'M6 9a6 6 0 1 1 12 0c0 5 2 6 2 6H4s2-1 2-6M10 20a2 2 0 0 0 4 0',
  spark: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z',
  building:
    'M5 21V4h9v17M14 9h5v12M3 21h18M8 8h2.5M8 12h2.5M8 16h2.5',
  users:
    'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM3 20c0-3.2 2.7-5 6-5s6 1.8 6 5M16 4.6a3.5 3.5 0 0 1 0 6.3M17.5 15.3c2 .6 3.5 2.2 3.5 4.7',
  shield:
    'M12 3l7 3v6c0 4.5-3 7.6-7 9-4-1.4-7-4.5-7-9V6l7-3Zm-3 9 2 2 4-4',
  book: 'M12 6C10 4.5 7 4 4 4v14c3 0 6 .5 8 2 2-1.5 5-2 8-2V4c-3 0-6 .5-8 2Zm0 0v14',
  cross: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM12 8v8M8 12h8',
  card: 'M3 6.5A1.5 1.5 0 0 1 4.5 5h15A1.5 1.5 0 0 1 21 6.5v11a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5v-11ZM3 10h18',
  heart:
    'M12 20.2S4.7 15.6 2.8 11A5.2 5.2 0 0 1 12 6.4 5.2 5.2 0 0 1 21.2 11c-1.9 4.6-9.2 9.2-9.2 9.2Z',
  box: 'M3 8l9-5 9 5v8l-9 5-9-5V8Zm0 0 9 5 9-5M12 13v8',
  gear: 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6ZM12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.2 5.2l2.1 2.1M16.7 16.7l2.1 2.1M18.8 5.2l-2.1 2.1M7.3 16.7l-2.1 2.1',
  chart: 'M4 20V10M10 20V4M16 20v-8M21 20H3',
  chat: 'M4 4h16v12H8l-4 4V4Zm4 5h8M8 12.5h5',
  grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
} as const;

type MenuIconName = keyof typeof MENU_ICON_PATHS;

/**
 * Biểu tượng suy thuần từ href đã chứng minh của mục (không đổi
 * dữ liệu/route): phân hệ quyết định hình, mục lạ dùng lưới.
 */
function menuIconName(href: string): MenuIconName {
  if (href === '/') return 'home';
  if (href === '/thong-bao') return 'bell';
  if (href.startsWith('/gioi-thieu')) return 'spark';
  if (href.startsWith('/chon-co-so')) return 'building';
  if (href.includes('vai-tro') || href.includes('phan-quyen')) return 'shield';
  if (href.includes('nhan-vien') || href.includes('nguoi-dung')) return 'users';
  if (href.includes('khoa-phong') || href.includes('khoa-duoc')) return 'building';
  if (href.includes('/menu') || href.includes('nut-chuc-nang')) return 'grid';
  if (href.includes('bao-cao')) return 'chart';
  if (href.includes('tu-van')) return 'chat';
  if (href.includes('cau-hinh') || href.includes('dang-ky-truy-cap')) return 'gear';
  if (href.startsWith('/to-chuc')) return 'building';
  if (href.startsWith('/tu-dien')) return 'book';
  if (href.startsWith('/du-lieu-co-ban')) return 'cross';
  if (href.startsWith('/thanh-toan')) return 'card';
  if (href.startsWith('/phuc-hoi')) return 'heart';
  if (href.startsWith('/san-pham')) return 'box';
  if (href.startsWith('/he-thong')) return 'gear';
  return 'grid';
}

/** Href lá đầu tiên dưới nhóm, để tiêu đề nhóm mượn biểu tượng phân hệ. */
function firstDescendantHref(item: DynamicMenuItem): string | null {
  if (item.href) return item.href;
  for (const child of item.children) {
    const found = firstDescendantHref(child);
    if (found) return found;
  }
  return null;
}

/**
 * Số liên kết thật trong cây đang hiển thị (badge đếm dot-3294):
 * đếm đúng node có href, không suy diễn số ngoài dữ liệu menu.
 */
function countMenuLinks(item: DynamicMenuItem): number {
  return (
    (item.href ? 1 : 0) +
    item.children.reduce((sum, child) => sum + countMenuLinks(child), 0)
  );
}

function MenuIcon({ name }: { name: MenuIconName }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="h-[18px] w-[18px] shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={MENU_ICON_PATHS[name]} />
    </svg>
  );
}

/** Badge đếm: số hiện thị giác, chữ đầy đủ cho screen reader. */
function CountBadge({
  count,
  active,
  srSuffix,
}: {
  count: number;
  active: boolean;
  srSuffix: string;
}) {
  return (
    <>
      <span
        aria-hidden="true"
        className={`shrink-0 rounded-full px-1.5 py-0.5 text-[11px] font-semibold tabular-nums ${
          active
            ? 'bg-[#EAF4FA] text-[#0A4D73]'
            : 'bg-white/10 text-[#DCEEF7]'
        }`}
      >
        {count}
      </span>
      <span className="sr-only">
        {count} {srSuffix}
      </span>
    </>
  );
}

function MenuItems({
  items,
  activeItem,
  depth,
}: {
  items: DynamicMenuItem[];
  /** Node current duy nhất (activeMenuItem); so tham chiếu. */
  activeItem: DynamicMenuItem | null;
  depth: number;
}) {
  // dot-2916 (review162 slice3 X-21): ul/li lồng nhau để screen
  // reader biết cấp nhóm/con (trước chỉ thụt lề thị giác trên
  // div/p, đọc phẳng không phân cấp).
  // dot-3294: cấp con có đường dẫn dọc mảnh căn dưới chip nhóm,
  // tiêu đề nhóm có chip + badge đếm lá thật, mục lá có chip
  // biểu tượng phân hệ + chevron; href/aria-current giữ nguyên.
  return (
    <ul className={`flex flex-col gap-1 ${depth > 0 ? 'pl-3' : ''}`}>
      {items.map((item, index) => {
        const active = item === activeItem;
        const descendantCount = item.children.reduce(
          (sum, child) => sum + countMenuLinks(child),
          0,
        );
        const groupHref = item.href ?? firstDescendantHref(item);
        return (
          <li key={item.id}>
            {item.href ? (
              <Link
                href={item.href}
                prefetch={false}
                aria-current={active ? 'page' : undefined}
                className={`bh-menu-link group flex min-h-[44px] min-w-0 items-center gap-2.5 rounded-xl px-2.5 py-2 text-sm font-medium ${
                  active
                    ? 'bh-menu-active his-nav-active bg-white font-semibold text-[#073B5C]'
                    : 'text-[#DCEEF7] hover:bg-white/10 hover:text-white hover:ring-1 hover:ring-inset hover:ring-white/15'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${
                    active
                      ? 'bg-[#EAF4FA] text-[#0A4D73] ring-1 ring-inset ring-[#1283C3]/25'
                      : 'bg-white/10 text-[#BFE3F5] ring-1 ring-inset ring-white/10 group-hover:bg-white/15 group-hover:text-white'
                  }`}
                >
                  <MenuIcon name={menuIconName(item.href)} />
                </span>
                <span className="min-w-0 flex-1 break-words leading-snug">
                  {displayMenuLabel(item.label, item.href)}
                </span>
                {descendantCount > 0 ? (
                  <CountBadge
                    count={descendantCount}
                    active={active}
                    srSuffix="mục con"
                  />
                ) : null}
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  className={`bh-menu-chevron h-4 w-4 shrink-0 ${
                    active
                      ? 'opacity-90'
                      : 'opacity-0 group-hover:translate-x-0.5 group-hover:opacity-60'
                  }`}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="m9 6 6 6-6 6" />
                </svg>
              </Link>
            ) : (
              <p
                className={`flex min-w-0 items-center gap-2 px-2 pb-1.5 ${
                  depth === 0 && index === 0 ? 'pt-1' : 'pt-4'
                }`}
              >
                <span
                  aria-hidden="true"
                  className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-white/10 text-[#BFE3F5] ring-1 ring-inset ring-white/15 [&>svg]:h-4 [&>svg]:w-4"
                >
                  <MenuIcon
                    name={groupHref ? menuIconName(groupHref) : 'grid'}
                  />
                </span>
                <span className="min-w-0 flex-1 break-words text-[11px] font-bold uppercase leading-snug tracking-[0.08em] text-[#BFE3F5]">
                  {displayMenuLabel(item.label, item.href)}
                </span>
                {descendantCount > 0 ? (
                  <CountBadge
                    count={descendantCount}
                    active={false}
                    srSuffix="mục trong nhóm"
                  />
                ) : null}
              </p>
            )}
            {item.children.length > 0 ? (
              <MenuItems items={item.children} activeItem={activeItem} depth={depth + 1} />
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}

export function DynamicMenuNav({
  userCode = '',
  initialState,
  autoFetch = true,
  showLogoutInFallback = false,
}: {
  /** Danh tính phiên hiện tại; Shell truyền userCode đã đăng nhập. */
  userCode?: string;
  /** Trạng thái dựng sẵn (SSR/test); mặc định fetch /api/menu khi mount. */
  initialState?: DynamicMenuState;
  autoFetch?: boolean;
  /**
   * Hiện nút đăng xuất trong fallback/empty. Mặc định false vì
   * Shell đã giữ LogoutButton; bật khi bỏ nút đó khỏi Shell để
   * fallback vẫn đủ trang chủ/thông báo/đăng xuất.
   */
  showLogoutInFallback?: boolean;
}) {
  const pathname = usePathname();
  const [state, setState] = useState<DynamicMenuState>(
    initialState ?? LOADING_STATE,
  );
  // Đổi tài khoản cùng mount (không remount): reset ngay về tối
  // thiểu trong render, không giữ menu người trước tới khi fetch
  // xong — /api/menu bị chặn/treo cũng không lộ menu cũ.
  const [prevUserCode, setPrevUserCode] = useState(userCode);
  if (prevUserCode !== userCode) {
    setPrevUserCode(userCode);
    setState(LOADING_STATE);
  }
  const loading = state === LOADING_STATE;
  const [reloadNonce, setReloadNonce] = useState(0);
  // dot-3041: mobile thu gọn mặc định; desktop (lg) panel luôn
  // hiện bằng class nên state này không ảnh hưởng desktop.
  const [mobileOpen, setMobileOpen] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const [noticeDetailOpen, setNoticeDetailOpen] = useState(false);
  // dot-3331: chip cảnh báo cấu hình ở màn ngoài trang chủ mặc
  // định thu gọn; chỉ nhớ pathname đang mở nên đổi trang là tự
  // thu lại, không cần effect dọn.
  const [noticeChipOpenPath, setNoticeChipOpenPath] = useState<string | null>(
    null,
  );
  const [dismissedNoticeKey, setDismissedNoticeKey] = useState<string | null>(
    null,
  );

  // Chọn mục xong thì đóng menu mobile để nội dung trang mới
  // hiện ngay đầu màn, không bị menu che như trước.
  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  // Chỉ authorized một phần mới là thông báo cấu hình thu gọn
  // được; fallback/empty giữ banner alert nguyên văn (xem đầu file).
  const hiddenCount = state.unmappedCount + state.orphanCount;
  const partialNotice =
    state.kind === 'authorized' && state.message && hiddenCount > 0
      ? state.message
      : null;
  const noticeKey = partialNotice ? `${userCode}\n${partialNotice}` : null;
  const noticeDismissed =
    noticeKey !== null && dismissedNoticeKey === noticeKey;
  // dot-3331: banner cấu hình đầy đủ chỉ ở trang chủ, hoặc khi
  // người dùng chủ động mở chip ở màn khác; mặc định thu gọn.
  const isHomePage = pathname === '/';
  const noticeChipOpen =
    !isHomePage && pathname !== null && noticeChipOpenPath === pathname;
  const showPartialBanner = isHomePage || noticeChipOpen;

  useEffect(() => {
    setNoticeDetailOpen(false);
    if (!noticeKey) return;
    try {
      if (
        window.sessionStorage.getItem(
          `${MENU_NOTICE_DISMISSED_PREFIX}${noticeKey}`,
        ) !== null
      ) {
        setDismissedNoticeKey(noticeKey);
      }
    } catch {
      // sessionStorage bị chặn (chế độ riêng tư): cứ hiện thông
      // báo, không giấu lỗi cấu hình.
    }
  }, [noticeKey]);

  const dismissNotice = () => {
    if (!noticeKey) return;
    setDismissedNoticeKey(noticeKey);
    try {
      window.sessionStorage.setItem(
        `${MENU_NOTICE_DISMISSED_PREFIX}${noticeKey}`,
        '1',
      );
    } catch {
      // Không lưu được thì chỉ ẩn trong lần mount này; màn sau
      // hiện lại — vẫn đúng hướng không giấu lỗi.
    }
  };

  useEffect(() => {
    if (!autoFetch) return;
    const onPageShow = (event: PageTransitionEvent) => {
      if (!event.persisted) return;
      setState(LOADING_STATE);
      setReloadNonce((n) => n + 1);
    };
    window.addEventListener('pageshow', onPageShow);
    return () => window.removeEventListener('pageshow', onPageShow);
  }, [autoFetch]);

  useEffect(() => {
    if (!autoFetch) return;
    let cancelled = false;
    void fetchDynamicMenu(fetch, { expectedUserCode: userCode }).then((next) => {
      if (!cancelled) setState(next);
    });
    return () => {
      cancelled = true;
    };
  }, [autoFetch, userCode, reloadNonce]);

  const items = pinnedNavItems(state);
  // dot-3294: tổng liên kết thật đang hiển thị cho badge nút mở
  // menu mobile; đang tải thì không hiện số (chưa biết cây thật).
  const totalCount = items.reduce(
    (sum, item) => sum + countMenuLinks(item),
    0,
  );

  return (
    <nav
      aria-label="Điều hướng chính Base HOSP"
      aria-busy={loading || undefined}
      className="flex min-w-0 flex-col gap-3 px-2 pb-3 pt-1"
      onKeyDown={(event) => {
        if (event.key === 'Escape' && mobileOpen) {
          setMobileOpen(false);
          // Trả focus về nút mở, không để focus rơi vào panel ẩn.
          toggleRef.current?.focus();
        }
      }}
    >
      {/* dot-3294: style tự chứa của nav, không sửa globals. */}
      <style>{MENU_SCOPED_CSS}</style>
      {/* dot-3041: nút mở/đóng chỉ có ở mobile; desktop sidebar
          luôn hiện nên nút ẩn từ lg. dot-3294: thẻ gradient nhẹ
          + chip biểu tượng + badge tổng mục thật. */}
      <button
        ref={toggleRef}
        type="button"
        aria-expanded={mobileOpen}
        aria-controls={MENU_PANEL_ID}
        aria-label={mobileOpen ? 'Đóng menu điều hướng' : 'Mở menu điều hướng'}
        onClick={() => setMobileOpen((open) => !open)}
        className="flex min-h-[44px] w-full min-w-0 items-center gap-2.5 rounded-xl border border-white/20 bg-white px-3 py-2 text-sm font-semibold text-[#073B5C] shadow-sm hover:bg-[#EAF4FA] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#BFE3F5] lg:hidden"
      >
        <span
          aria-hidden="true"
          className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[#0A4D73] text-white shadow-sm"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="h-[18px] w-[18px]"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          >
            <path d="M4 7h16M4 12h16M4 17h16" />
          </svg>
        </span>
        <span>Menu điều hướng</span>
        {!loading && totalCount > 0 ? (
          <span
            aria-hidden="true"
            className="ml-auto shrink-0 rounded-full bg-[#EAF4FA] px-2 py-0.5 text-[11px] font-semibold tabular-nums text-[#0A4D73]"
          >
            {totalCount} mục
          </span>
        ) : null}
        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          className={`h-5 w-5 shrink-0 transition-transform ${mobileOpen ? 'rotate-180' : ''} ${!loading && totalCount > 0 ? '' : 'ml-auto'}`}
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="m5 7.5 5 5 5-5" />
        </svg>
      </button>
      {partialNotice && !noticeDismissed ? (
        <div className="flex min-w-0 flex-col gap-2">
          {/* dot-3331: ngoài trang chủ chỉ chip nhỏ thu gọn; bấm
              mới mở banner đầy đủ bên dưới (Chi tiết/Ẩn giữ nguyên). */}
          {!isHomePage ? (
            <button
              type="button"
              data-testid="menu-partial-chip"
              aria-expanded={noticeChipOpen}
              aria-controls={
                noticeChipOpen ? MENU_PARTIAL_NOTICE_ID : undefined
              }
              aria-label={`${hiddenCount} mục menu chưa hiển thị, ${
                noticeChipOpen ? 'thu gọn' : 'mở'
              } cảnh báo cấu hình menu`}
              onClick={() => {
                setNoticeChipOpenPath(noticeChipOpen ? null : pathname);
                setNoticeDetailOpen(false);
              }}
              className="mx-1 inline-flex min-h-[44px] w-fit max-w-full items-center gap-1.5 self-start rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-[#073B5C] shadow-sm ring-1 ring-inset ring-white/50 hover:bg-[#EAF4FA] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#BFE3F5]"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className="h-3.5 w-3.5 shrink-0 text-[#B45309]"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M12 4 2.8 20h18.4L12 4Z" />
                <path d="M12 10v4.5M12 17.4h.01" />
              </svg>
              <span className="min-w-0 whitespace-nowrap">
                {hiddenCount} mục menu chưa hiển thị
              </span>
              <svg
                aria-hidden="true"
                viewBox="0 0 20 20"
                className={`h-4 w-4 shrink-0 transition-transform motion-reduce:transition-none ${noticeChipOpen ? 'rotate-180' : ''}`}
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="m5 7.5 5 5 5-5" />
              </svg>
            </button>
          ) : null}
          {showPartialBanner ? (
        <div
          id={MENU_PARTIAL_NOTICE_ID}
          data-testid="menu-partial-notice"
          className="mx-1 rounded-2xl bg-[#FFFBEB] px-2.5 text-[13px] font-medium leading-snug text-[#78350F] shadow-lg shadow-black/20 ring-1 ring-amber-300/70"
        >
          <div className="flex flex-nowrap items-center gap-x-0.5">
            <span
              aria-hidden="true"
              className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-amber-100 text-amber-800 ring-1 ring-inset ring-amber-200"
            >
              <svg
                viewBox="0 0 24 24"
                className="h-4 w-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M12 4 2.8 20h18.4L12 4Z" />
                <path d="M12 10v4.5M12 17.4h.01" />
              </svg>
            </span>
            <p role="status" className="min-w-0 flex-1 py-2">
              Có {hiddenCount} mục menu chưa hiển thị được.
            </p>
            <button
              type="button"
              aria-expanded={noticeDetailOpen}
              aria-controls={noticeDetailOpen ? MENU_NOTICE_DETAIL_ID : undefined}
              onClick={() => setNoticeDetailOpen((open) => !open)}
              className="min-h-[44px] px-2 font-medium shrink-0 rounded-lg text-[#0A4D73] underline decoration-[#1283C3]/50 underline-offset-2 hover:bg-[#EAF4FA] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1283C3]"
            >
              Chi tiết
            </button>
            <button
              type="button"
              aria-label="Ẩn thông báo menu chưa hiển thị trong phiên này"
              onClick={dismissNotice}
              className="min-h-[44px] px-2 font-medium shrink-0 rounded-lg text-[#92400E] underline decoration-[#B45309]/60 underline-offset-2 hover:bg-[#FEF3C7] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1283C3]"
            >
              Ẩn
            </button>
          </div>
          {noticeDetailOpen ? (
            <p id={MENU_NOTICE_DETAIL_ID} className="pb-3 pl-9 leading-relaxed">
              {partialNotice} Chọn Ẩn chỉ ẩn thông báo trong phiên làm
              việc hiện tại; phiên mới sẽ hiện lại nếu cấu hình menu
              chưa được sửa.
            </p>
          ) : null}
        </div>
          ) : null}
        </div>
      ) : null}
      {state.message && !partialNotice ? (
        <p
          data-testid="menu-state-notice"
          role={loading ? 'status' : 'alert'}
          className={
            loading
              ? 'mx-1 flex items-center gap-2 rounded-2xl bg-white/10 px-3 py-2.5 text-[13px] leading-relaxed text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] ring-1 ring-white/20'
              : 'mx-1 rounded-2xl bg-[#FFFBEB] px-3 py-2.5 text-[13px] leading-relaxed text-[#78350F] shadow-lg shadow-black/20 ring-1 ring-amber-300/60'
          }
        >
          {loading ? (
            <span
              aria-hidden="true"
              className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-[#7FC4E8] motion-reduce:animate-none"
            />
          ) : null}
          <span className="min-w-0">{state.message}</span>
        </p>
      ) : null}
      <div
        id={MENU_PANEL_ID}
        className={
          mobileOpen
            ? 'flex flex-col gap-3'
            : 'hidden lg:flex lg:flex-col lg:gap-3'
        }
      >
        {/* dot-3294: vùng cuộn riêng thanh mảnh; đệm ngang đủ cho
            vòng focus không bị cắt, overflow-x ẩn chống tràn. */}
        <div className="bh-menu-scroll min-w-0 overflow-x-hidden overflow-y-auto px-1 pb-1 pr-1.5">
          {loading ? (
            <div aria-hidden="true" className="flex flex-col gap-2 px-1 py-1">
              <div className="his-skeleton h-11 w-full rounded-xl" />
              <div className="his-skeleton h-11 w-5/6 rounded-xl" />
              <div className="his-skeleton h-11 w-4/6 rounded-xl" />
            </div>
          ) : null}
          <MenuItems
            items={items}
            activeItem={activeMenuItem(items, pathname)}
            depth={0}
          />
          {showLogoutInFallback && state.kind !== 'authorized' ? (
            <div className="px-3 py-2">
              <LogoutButton />
            </div>
          ) : null}
        </div>
      </div>
    </nav>
  );
}
