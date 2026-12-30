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
 * dot-3336 OCEAN menu: mục đang chọn trắng sạch chữ #003087 +
 * vạch accent #003087 trên sidebar xanh biển đậm, mục thường
 * chữ #DCEEF7/chip kính trắng, nút mở menu mobile + chip/banner
 * cấu hình thẻ trắng chữ #003087/#003087 (biểu tượng cảnh báo
 * vẫn hổ phách đậm để giữ tín hiệu, không báo động giả), đang
 * tải kính trắng trung tính, lỗi/rỗng nền hổ phách rất nhạt
 * chữ đậm AA. Không đổi dữ liệu menu/route/permission/fetch/
 * active/thu gọn mobile/banner chip/Chi tiết/Ẩn.
 *
 * dot-3378 banner tương phản (web-checker vòng 6): banner cấu
 * hình một phần từng bị selector sidebar trong globals.css nhuộm
 * chữ sáng trên nền sáng (dưới AA) nên từ đó banner chỉ dùng hex
 * tường minh không bị ghi đè, đạt WCAG AA cho chữ thường.
 *
 * MẪU 3 hồi quy S1 (31/12/2026): banner "mục menu chưa hiển thị"
 * bỏ nền vàng phá tông mẫu 3, chuyển thẻ trắng viền xám + vạch
 * trái xanh biển #003087, chữ #212b32, nút Chi tiết/Ẩn #003087
 * (tương phản trên trắng đều trên 10:1). Nhãn nhóm menu gốc DB
 * thiếu dấu ngoài từ điển lib ("Co so Du lieu", "Cong cu bao
 * hiem y te", "Bao cao Quan ly" — nhóm không href nên lib giữ
 * nguyên) được chuẩn hóa ở lớp hiển thị tại component này qua
 * MENU_GROUP_LABEL_OVERRIDES, không đổi key/route/logic khớp
 * menu. Không đổi nội dung, chip, Chi tiết/Ẩn, sessionStorage
 * hay nhánh alert lỗi/rỗng (lỗi thật giữ tín hiệu riêng).
 *
 * MẪU 3 S1 (user chọn 30/12/2026, senior tự duyệt — docs/mau3-s1.md):
 * menu NGANG trắng dưới thanh trên xanh đậm, không sidebar. Cấp một
 * trải ngang (xuống hàng khi chật, không tràn ngang), nhóm thả
 * xuống khi hover/focus-within (panel ẩn bằng clip-path + opacity
 * nên liên kết con vẫn trong thứ tự Tab và cây trợ năng, bàn phím
 * tới là panel mở), mục đang chọn chữ xanh đậm #003087 + gạch chân
 * 3px cùng màu, nhóm chứa mục đang chọn cũng gạch chân. Điện thoại
 * giữ disclosure thu gọn + danh sách dọc như cũ (nhãn đầy đủ,
 * không cuộn ngang cắt chữ). Bỏ chip biểu tượng/badge đếm sặc sỡ,
 * gradient và bóng mềm; số mục con vẫn đọc cho screen reader.
 * Không đổi dữ liệu menu/route/permission/fetch/active/banner.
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
.bh-menu-scroll { scrollbar-width: thin; scrollbar-color: #d8dde0 transparent; }
@media (max-width: 1023.5px) {
  .bh-menu-scroll {
    max-height: min(70dvh, 560px); overflow-y: auto; overflow-x: hidden;
    overscroll-behavior: contain;
    padding-bottom: max(0.5rem, env(safe-area-inset-bottom));
  }
}
.bh-menu-link { transition: color 120ms ease, background-color 120ms ease; }
.bh-menu-link:focus-visible {
  outline: 3px solid #ffdd00; outline-offset: -3px;
  box-shadow: inset 0 0 0 2px #212b32;
}
.bh-menu-scroll ul ul { margin-left: 0.75rem; border-left: 1px solid #d8dde0; }
@media (min-width: 1024px) {
  .bh-menu-top { flex-direction: row; flex-wrap: wrap; align-items: stretch; gap: 0; }
  .bh-menu-top > li { position: relative; display: flex; }
  .bh-menu-top > li > ul {
    position: absolute; top: 100%; left: 0; z-index: 40;
    min-width: 17rem; max-width: 22rem; max-height: 72dvh; overflow-y: auto;
    margin-left: 0; padding: 0.25rem 0;
    background: #ffffff; border: 1px solid #d8dde0; border-top: 3px solid #003087;
    box-shadow: 0 8px 24px rgb(33 43 50 / 0.16);
    opacity: 0; pointer-events: none; clip-path: inset(0 0 100% 0);
  }
  .bh-menu-top > li:hover > ul,
  .bh-menu-top > li:focus-within > ul {
    opacity: 1; pointer-events: auto; clip-path: none;
  }
  .bh-menu-top > li > ul ul { margin-left: 0.75rem; }
  /* Nhóm cuối hàng: panel neo mép phải, không tràn khỏi màn hình. */
  .bh-menu-top > li:nth-last-child(-n + 2) > ul { left: auto; right: 0; }
}
@media (prefers-reduced-motion: reduce) {
  .bh-menu-link { transition: none; }
}
`;

/**
 * MẪU 3 hồi quy S1: nhãn nhóm menu gốc (Sys_Module) thiếu dấu mà
 * từ điển displayMenuLabel ở lib chưa có và nhóm không có href để
 * suy nhãn chuẩn — chuẩn hóa chỉ ở lớp hiển thị, khóa tra cứu bỏ
 * dấu/thường hóa/gộp khoảng trắng để khớp mọi biến thể viết hoa.
 * Không đổi id/href/route/logic khớp menu hay dữ liệu gốc.
 */
const MENU_GROUP_LABEL_OVERRIDES: Readonly<Record<string, string>> = {
  'co so du lieu': 'Cơ sở dữ liệu',
  'cong cu bao hiem y te': 'Công cụ bảo hiểm y tế',
  'bao cao quan ly': 'Báo cáo quản lý',
};

function menuDisplayLabel(label: string, href?: string | null): string {
  const key = label
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[Đđ]/g, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ');
  return MENU_GROUP_LABEL_OVERRIDES[key] ?? displayMenuLabel(label, href);
}

const LOADING_STATE: DynamicMenuState = {
  kind: 'fallback',
  items: FALLBACK_MENU_ITEMS.map((i) => ({ ...i, children: [] })),
  unmappedCount: 0,
  orphanCount: 0,
  message: 'Đang tải menu theo quyền…',
};




/**
 * Số liên kết thật trong cây đang hiển thị: đếm đúng node có
 * href, không suy diễn số ngoài dữ liệu menu.
 */
function countMenuLinks(item: DynamicMenuItem): number {
  return (
    (item.href ? 1 : 0) +
    item.children.reduce((sum, child) => sum + countMenuLinks(child), 0)
  );
}

/** Số mục con chỉ đọc cho screen reader (mẫu 3 bỏ badge màu). */
function CountBadge({
  count,
  srSuffix,
}: {
  count: number;
  active?: boolean;
  srSuffix: string;
}) {
  return (
    <span className="sr-only">
      {count} {srSuffix}
    </span>
  );
}

function containsActiveItem(
  item: DynamicMenuItem,
  activeItem: DynamicMenuItem | null,
): boolean {
  if (!activeItem) return false;
  if (item === activeItem) return true;
  return item.children.some((child) => containsActiveItem(child, activeItem));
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
  // reader biết cấp nhóm/con. MẪU 3: cấp một ngang (bh-menu-top),
  // nhóm thả xuống ở máy tính, dọc thu gọn ở điện thoại.
  return (
    <ul className={depth === 0 ? 'bh-menu-top flex flex-col' : 'flex flex-col'}>
      {items.map((item) => {
        const active = item === activeItem;
        const inActiveBranch = containsActiveItem(item, activeItem);
        const descendantCount = item.children.reduce(
          (sum, child) => sum + countMenuLinks(child),
          0,
        );
        const chevron =
          depth === 0 && item.children.length > 0 ? (
            <svg
              aria-hidden="true"
              viewBox="0 0 20 20"
              className="h-4 w-4 shrink-0"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="m5 7.5 5 5 5-5" />
            </svg>
          ) : null;
        return (
          <li key={item.id}>
            {item.href ? (
              <Link
                href={item.href}
                prefetch={false}
                aria-current={active ? 'page' : undefined}
                className={`bh-menu-link flex min-h-[44px] min-w-0 items-center gap-1.5 px-3 py-2 text-[15px] ${
                  depth === 0
                    ? `border-b-[3px] ${
                        active || inActiveBranch
                          ? 'his-nav-active border-[#003087] font-bold text-[#003087]'
                          : 'border-transparent font-medium text-[#212b32] hover:text-[#003087] hover:underline hover:underline-offset-4'
                      }`
                    : active
                      ? 'his-nav-active border-l-[3px] border-[#003087] bg-[#f0f4f5] font-bold text-[#003087]'
                      : 'border-l-[3px] border-transparent font-medium text-[#212b32] hover:bg-[#f0f4f5] hover:text-[#003087] hover:underline hover:underline-offset-4'
                }`}
              >
                <span className="min-w-0 break-words leading-snug">
                  {menuDisplayLabel(item.label, item.href)}
                </span>
                {descendantCount > 0 ? (
                  <CountBadge count={descendantCount} srSuffix="mục con" />
                ) : null}
                {chevron}
              </Link>
            ) : (
              <p
                className={`flex min-h-[44px] min-w-0 items-center gap-1.5 px-3 py-2 text-[15px] ${
                  depth === 0
                    ? `border-b-[3px] ${
                        inActiveBranch
                          ? 'border-[#003087] font-bold text-[#003087]'
                          : 'border-transparent font-medium text-[#212b32]'
                      }`
                    : 'pt-3 text-[13px] font-bold uppercase tracking-wide text-[#4c6272]'
                }`}
              >
                <span className="min-w-0 break-words leading-snug">
                  {menuDisplayLabel(item.label, item.href)}
                </span>
                {descendantCount > 0 ? (
                  <CountBadge count={descendantCount} srSuffix="mục trong nhóm" />
                ) : null}
                {chevron}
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
      className="flex w-full min-w-0 flex-col px-4 sm:px-6"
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
        className="my-2 flex min-h-[44px] w-full min-w-0 items-center gap-2.5 border border-[#d8dde0] bg-white px-3 py-2 text-[15px] font-semibold text-[#212b32] hover:text-[#003087] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#003087] lg:hidden"
      >
        <span
          aria-hidden="true"
          className="grid h-8 w-8 shrink-0 place-items-center bg-[#003087] text-white"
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
            className="ml-auto shrink-0 text-[13px] font-medium tabular-nums text-[#4c6272]"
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
              className="my-2 inline-flex min-h-[44px] w-fit max-w-full items-center gap-1.5 self-start border border-[#d8dde0] bg-white px-3 py-1.5 text-[13px] font-semibold text-[#212b32] hover:text-[#003087] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#003087]"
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
          className="my-2 border border-[#d8dde0] border-l-4 border-l-[#003087] bg-white px-3 text-sm font-medium leading-snug text-[#212b32]"
        >
          <div className="flex flex-nowrap items-center gap-x-0.5">
            <span
              aria-hidden="true"
              className="grid h-7 w-7 shrink-0 place-items-center text-[#003087]"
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
              className="min-h-[44px] px-2 font-semibold shrink-0 text-[#003087] underline underline-offset-2 hover:bg-[#f0f4f5] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#003087]"
            >
              Chi tiết
            </button>
            <button
              type="button"
              aria-label="Ẩn thông báo menu chưa hiển thị trong phiên này"
              onClick={dismissNotice}
              className="min-h-[44px] px-2 font-semibold shrink-0 text-[#003087] underline underline-offset-2 hover:bg-[#f0f4f5] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#003087]"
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
              ? 'my-2 flex items-center gap-2 border border-[#d8dde0] bg-[#f0f4f5] px-3 py-2.5 text-sm leading-relaxed text-[#212b32]'
              : 'my-2 border border-amber-300 bg-[#FFFBEB] px-3 py-2.5 text-sm leading-relaxed text-[#78350F]'
          }
        >
          {loading ? (
            <span
              aria-hidden="true"
              className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-[#003087] motion-reduce:animate-none"
            />
          ) : null}
          <span className="min-w-0">{state.message}</span>
        </p>
      ) : null}
      <div
        id={MENU_PANEL_ID}
        className={
          mobileOpen
            ? 'flex flex-col'
            : 'hidden lg:flex lg:flex-col'
        }
      >
        {/* dot-3294: vùng cuộn riêng thanh mảnh; đệm ngang đủ cho
            vòng focus không bị cắt, overflow-x ẩn chống tràn. */}
        <div className="bh-menu-scroll min-w-0">
          {loading ? (
            <div aria-hidden="true" className="flex flex-col gap-2 py-2 lg:flex-row">
              <div className="his-skeleton h-11 w-32" />
              <div className="his-skeleton h-11 w-28" />
              <div className="his-skeleton h-11 w-36" />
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
