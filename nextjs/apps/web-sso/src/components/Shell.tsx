'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LogoutButton } from './LogoutButton';

/**
 * Shell portal SSO — pattern cổng SSO / SaaS admin chuẩn (Okta / Azure AD /
 * Keycloak + Epic/Cerner cockpit): sidebar điều hướng theo luồng SSO
 * (cổng ứng dụng → bàn làm việc → quản trị hệ thống) + nội dung + panel trạng
 * thái kết nối. Sidebar thu gọn ở mobile (responsive thật).
 *
 * Luồng chuẩn SSO: đăng nhập 1 lần → cổng chọn ứng dụng (launcher) → mở portal
 * đích bằng token (UALogin) → đổi vai trò/vị trí → bàn làm việc (phím tắt +
 * thống kê theo vai trò) → quản trị (menu / vai trò / người dùng / thông báo).
 * Trong P2 hạn chế, menu theo vai trò + launcher thật đều BLOCKED-JWT nên
 * sidebar dùng menu tĩnh theo route inventory, ghi rõ trạng thái chặn.
 */
const NAV: { href: string; label: string; note?: string }[] = [
  { href: '/', label: 'Cổng ứng dụng', note: 'Chọn portal' },
  { href: '/workspace', label: 'Bàn làm việc', note: 'Phím tắt + thống kê' },
  { href: '/sso-index', label: 'Cổng SSO (giao diện cũ)' },
  { href: '/privacy', label: 'Cổng công việc' },
  { href: '/quan-tri/menu', label: 'Quản trị menu', note: 'SysModule' },
  { href: '/quan-tri/menu/dong-bo', label: 'Đồng bộ menu', note: 'SysModule' },
  { href: '/quan-tri/vai-tro', label: 'Vai trò hệ thống', note: 'SysRole' },
  { href: '/quan-tri/nguoi-dung', label: 'Người dùng', note: 'SysUser' },
  { href: '/quan-tri/nguoi-dung/chon', label: 'Chọn người dùng', note: 'Selector' },
  { href: '/quan-tri/nguoi-dung/vai-tro', label: 'Vai trò người dùng', note: 'UserRoles' },
  { href: '/quan-tri/thong-bao', label: 'Thông báo hệ thống', note: 'Notice' },
  { href: '/quan-tri/ung-dung', label: 'Ứng dụng đã đăng ký', note: 'GetRegAppList' },
  { href: '/quan-tri/nhat-ky', label: 'Nhật ký hệ thống', note: 'SysLog' },
];

export function Shell({ userCode, children }: { userCode: string; children: ReactNode }) {
  const pathname = usePathname();
  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900 lg:flex-row">
    {/* Bỏ qua điều hướng — tới thẳng nội dung chính (bàn phím / screen reader). */}
    <a
      href="#sso-main-content"
      className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-teal-700 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
    >
      Bỏ qua điều hướng — tới nội dung chính
    </a>
      <aside className="border-b border-slate-200 bg-white lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-64 lg:shrink-0 lg:flex-col lg:border-b-0 lg:border-r">
        <div className="px-4 py-4">
          <p className="text-lg font-bold text-teal-800">Viet HIS — SSO</p>
          <p className="text-xs text-slate-500">Cổng đăng nhập tập trung</p>
        </div>
        <nav aria-label="Điều hướng chính SSO" className="flex flex-wrap gap-1 px-2 pb-2 lg:flex-col lg:pb-0">
          {NAV.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                prefetch={false}
                aria-current={active ? 'page' : undefined}
                className={`min-h-[44px] shrink-0 rounded-md px-3 py-2 text-sm font-medium ${active ? 'bg-teal-700 text-white' : 'text-slate-800 hover:bg-slate-100'}`}
              >
                {item.label}
                {item.note ? <span className={`ml-1 text-xs ${active ? 'text-teal-100' : 'text-slate-500'}`}>· {item.note}</span> : null}
              </Link>
            );
          })}
        </nav>
        <div className="mt-auto hidden px-4 py-4 lg:block">
          <p className="text-sm text-slate-600">
            Đã đăng nhập: <strong>{userCode}</strong>
          </p>
          <div className="mt-2">
            <LogoutButton />
          </div>
        </div>
      </aside>
      <main id="sso-main-content" tabIndex={-1} className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">
        <div className="mb-4 flex items-center justify-between gap-3 lg:hidden">
          <p className="text-sm text-slate-600">
            Đã đăng nhập: <strong>{userCode}</strong>
          </p>
          <LogoutButton />
        </div>
        {children}
      </main>
    </div>
  );
}
