'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LogoutButton } from './LogoutButton';
import { RealMenu } from './RealMenu';

/**
 * Shell portal OR — pattern cockpit 3-pane (Epic OpTime / Cerner SurgiNet):
 * sidebar điều hướng theo luồng mổ (đơn xin mổ → sắp xếp → ca mổ → sau mổ →
 * báo cáo) + nội dung + panel trạng thái kết nối. Sidebar thu gọn ở mobile
 * (responsive thật). Nhóm nav theo 3 area gốc: Operation / ReportManage /
 * SystemManage, giữ đúng tên mục gốc đã dịch.
 */
const NAV: { href: string; label: string; note?: string }[] = [
  { href: '/', label: 'Tổng quan' },
  { href: '/lich-mo', label: 'Đơn xin mổ / Lịch mổ', note: 'OpApply' },
  { href: '/lich-mo/dang-ky', label: 'Đăng ký đơn mổ' },
  { href: '/lich-mo/chi-tiet', label: 'Chi tiết đơn mổ' },
  { href: '/sap-xep', label: 'Sắp xếp ca mổ', note: 'OpArrangement' },
  { href: '/sap-xep/chi-tiet', label: 'Chi tiết sắp xếp' },
  { href: '/ca-mo', label: 'Quản lý ca mổ', note: 'OpOperation' },
  { href: '/ca-mo/dang-ky-sau-mo', label: 'Đăng ký sau mổ', note: 'OpRegister' },
  { href: '/gay-me', label: 'Gây mê', note: 'OPAnesthesia' },
  { href: '/tra-cuu-cach-dung-thuoc', label: 'Tra cứu cách dùng thuốc', note: 'DrugUsage' },
  { href: '/phong-mo', label: 'Phòng mổ', note: 'OpRoom' },
  { href: '/nhan-vien', label: 'Nhân viên phòng mổ', note: 'OPStaff' },
  { href: '/cap-bac', label: 'Cấp bậc vết mổ', note: 'OpNotchGrade' },
  { href: '/phi-mo', label: 'Báo cáo phí mổ', note: 'OpFeeReport' },
  { href: '/bao-cao', label: 'Báo cáo đăng ký / Thông báo mổ' },
  { href: '/mau-phi', label: 'Mẫu phí mổ', note: 'GetChargeItemPage' },
  { href: '/nguoi-dung', label: 'Người dùng' },
  { href: '/chon-co-so', label: 'Chọn cơ sở y tế' },
];

export function Shell({ userCode, children }: { userCode: string; children: ReactNode }) {
  const pathname = usePathname();
  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900 lg:flex-row">
    {/* Bỏ qua điều hướng — tới thẳng nội dung chính (bàn phím / screen reader). */}
    <a
      href="#or-main-content"
      className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-teal-700 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
    >
      Bỏ qua điều hướng — tới nội dung chính
    </a>
      <aside className="border-b border-slate-200 bg-white lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-64 lg:shrink-0 lg:flex-col lg:border-b-0 lg:border-r">
        <div className="px-4 py-4">
          <p className="text-lg font-bold text-teal-800">Viet HIS — OR</p>
          <p className="text-xs text-slate-500">Hệ thống phòng mổ</p>
        </div>
        <nav aria-label="Điều hướng chính OR" className="flex flex-wrap gap-1 px-2 pb-2 lg:min-h-0 lg:flex-1 lg:flex-col lg:flex-nowrap lg:overflow-y-auto lg:pb-0">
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
        <div className="border-t border-slate-200 lg:h-[320px] lg:shrink-0 lg:overflow-y-auto">
          <RealMenu />
        </div>
        <div className="mt-auto hidden px-4 py-4 lg:block">
          <p className="text-sm text-slate-600">
            Đã đăng nhập: <strong>{userCode}</strong>
          </p>
          <div className="mt-2">
            <LogoutButton />
          </div>
        </div>
      </aside>
      <main id="or-main-content" tabIndex={-1} className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">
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
