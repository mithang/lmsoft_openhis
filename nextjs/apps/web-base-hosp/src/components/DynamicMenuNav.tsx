'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  FALLBACK_MENU_ITEMS,
  fetchDynamicMenu,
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
 * Cache SWR theo userCode: Shell mount lại mỗi page nên không cache
 * thì menu nháy về tối thiểu mỗi lần chuyển trang. Cache chỉ giữ
 * trạng thái authorized/empty của đúng userCode (đổi tài khoản cùng
 * tab không lộ menu người trước), vẫn fetch lại nền để cập nhật
 * quyền; fallback lỗi không cache để lần mount sau thử lại.
 */

const LOADING_STATE: DynamicMenuState = {
  kind: 'fallback',
  items: FALLBACK_MENU_ITEMS.map((i) => ({ ...i, children: [] })),
  unmappedCount: 0,
  message: 'Đang tải menu theo quyền…',
};

let cachedMenu: { userCode: string; state: DynamicMenuState } | null = null;

function MenuItems({
  items,
  pathname,
  depth,
}: {
  items: DynamicMenuItem[];
  pathname: string | null;
  depth: number;
}) {
  return (
    <div className={`flex flex-col gap-1 ${depth > 0 ? 'pl-3' : ''}`}>
      {items.map((item) => {
        const active = item.href !== null && pathname === item.href;
        return (
          <div key={item.id}>
            {item.href ? (
              <Link
                href={item.href}
                prefetch={false}
                aria-current={active ? 'page' : undefined}
                className={`flex min-h-[44px] items-center rounded-md px-3 py-2 text-sm font-medium ${
                  active
                    ? 'bg-teal-700 text-white'
                    : 'text-slate-800 hover:bg-slate-100'
                }`}
              >
                {item.label}
              </Link>
            ) : (
              <p className="px-3 pb-1 pt-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                {item.label}
              </p>
            )}
            {item.children.length > 0 ? (
              <MenuItems items={item.children} pathname={pathname} depth={depth + 1} />
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

export function DynamicMenuNav({
  userCode = '',
  initialState,
  autoFetch = true,
  showLogoutInFallback = false,
}: {
  /** Khóa cache SWR; Shell truyền userCode đã đăng nhập. */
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
    initialState ??
      (cachedMenu && cachedMenu.userCode === userCode
        ? cachedMenu.state
        : LOADING_STATE),
  );
  const loading = state === LOADING_STATE;

  useEffect(() => {
    if (!autoFetch) return;
    let cancelled = false;
    void fetchDynamicMenu().then((next) => {
      if (next.kind !== 'fallback') {
        cachedMenu = { userCode, state: next };
      } else if (cachedMenu?.userCode === userCode) {
        cachedMenu = null;
      }
      if (!cancelled) setState(next);
    });
    return () => {
      cancelled = true;
    };
  }, [autoFetch, userCode]);

  return (
    <nav
      aria-label="Điều hướng chính Base HOSP"
      aria-busy={loading || undefined}
      className="flex flex-col gap-3 px-2 pb-2"
    >
      {state.message ? (
        <p
          role={loading ? 'status' : 'alert'}
          className="mx-1 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900"
        >
          {state.message}
        </p>
      ) : null}
      <MenuItems items={state.items} pathname={pathname} depth={0} />
      {showLogoutInFallback && state.kind !== 'authorized' ? (
        <div className="px-3 py-2">
          <LogoutButton />
        </div>
      ) : null}
    </nav>
  );
}
