'use client';

import type { ReactNode } from 'react';
import { DynamicMenuNav } from './DynamicMenuNav';
import { LogoutButton } from './LogoutButton';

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
 */
export function Shell({ userCode, children }: { userCode: string; children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900 lg:flex-row">
    {/* Bỏ qua điều hướng — tới thẳng nội dung chính (bàn phím / screen reader). */}
    <a
      href="#base-hosp-main-content"
      className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-teal-700 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-800"
    >
      Bỏ qua điều hướng — tới nội dung chính
    </a>
      <aside aria-label="Thanh bên quản trị Base HOSP" className="border-b border-slate-200 bg-white lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-72 lg:shrink-0 lg:flex-col lg:overflow-y-auto lg:border-b-0 lg:border-r">
        <div className="px-4 py-4">
          <p className="text-lg font-bold text-teal-800">Viet HIS — Base HOSP</p>
          <p className="text-xs text-slate-500">Quản trị bệnh viện · Tổ chức → Khoa → Nhân viên → Vai trò → Danh mục</p>
        </div>
        <DynamicMenuNav userCode={userCode} />
        <div className="mt-auto hidden px-4 py-4 lg:block">
          <p className="text-sm text-slate-600">
            Đã đăng nhập: <strong>{userCode}</strong>
          </p>
          <div className="mt-2">
            <LogoutButton />
          </div>
        </div>
      </aside>
      <main id="base-hosp-main-content" tabIndex={-1} aria-label="Nội dung chính Base HOSP" className="mx-auto w-full max-w-6xl min-w-0 flex-1 px-4 py-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 lg:hidden">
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
