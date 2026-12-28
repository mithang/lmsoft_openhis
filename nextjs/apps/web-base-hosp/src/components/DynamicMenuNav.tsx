'use client';

import { useEffect, useState } from 'react';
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
 * dot-3040: nhãn render qua displayMenuLabel (lib) để tên
 * Sys_Module không dấu từ DB ("Menu he thong", "Quan ly vai tro")
 * hiện có dấu đầy đủ kể cả khi state đến từ initialState/SSR;
 * id/href/route không đổi, tên đã có dấu giữ nguyên.
 */

const LOADING_STATE: DynamicMenuState = {
  kind: 'fallback',
  items: FALLBACK_MENU_ITEMS.map((i) => ({ ...i, children: [] })),
  unmappedCount: 0,
  orphanCount: 0,
  message: 'Đang tải menu theo quyền…',
};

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
  // div/p, đọc phẳng không phân cấp); class/href/aria-current
  // giữ nguyên nên giao diện không đổi.
  return (
    <ul className={`flex flex-col gap-1 ${depth > 0 ? 'pl-3' : ''}`}>
      {items.map((item) => {
        const active = item === activeItem;
        return (
          <li key={item.id}>
            {item.href ? (
              <Link
                href={item.href}
                prefetch={false}
                aria-current={active ? 'page' : undefined}
                className={`flex min-h-[44px] items-center rounded-lg px-3 py-2 text-sm font-medium ${
                  active
                    ? 'his-nav-active bg-teal-700 font-semibold text-white'
                    : 'text-slate-800 hover:bg-teal-50 hover:text-teal-900'
                }`}
              >
                {displayMenuLabel(item.label, item.href)}
              </Link>
            ) : (
              <p className="px-3 pb-1 pt-3 text-xs font-bold uppercase tracking-wider text-slate-500">
                {displayMenuLabel(item.label, item.href)}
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

  return (
    <nav
      aria-label="Điều hướng chính Base HOSP"
      aria-busy={loading || undefined}
      className="flex flex-col gap-3 px-2 pb-2"
    >
      {loading ? (
        <div aria-hidden="true" className="flex flex-col gap-2 px-1">
          <div className="his-skeleton h-11 w-full" />
          <div className="his-skeleton h-11 w-5/6" />
          <div className="his-skeleton h-11 w-4/6" />
        </div>
      ) : null}
      {state.message ? (
        <p
          role={loading ? 'status' : 'alert'}
          className="mx-1 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900"
        >
          {state.message}
        </p>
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
    </nav>
  );
}
