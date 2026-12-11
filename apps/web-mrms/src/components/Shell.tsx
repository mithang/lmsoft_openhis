'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LogoutButton } from './LogoutButton';

/**
 * Shell portal MRMS — pattern quản lý hồ sơ bệnh án (Epic/Cerner chart-review):
 * sidebar điều hướng theo luồng hồ sơ (lưu trữ trang đầu → ký nhận/mượn-trả →
 * số hóa/xem trước → danh mục → báo cáo thống kê) + nội dung + panel trạng thái
 * kết nối. Sidebar thu gọn ở mobile (responsive thật).
 */
const NAV: { href: string; label: string; note?: string }[] = [
  { href: '/', label: 'Tổng quan' },
  { href: '/trang-dau-benh-an', label: 'Trang đầu bệnh án', note: 'Lưu trữ hồ sơ' },
  { href: '/trang-dau-benh-an/tra-cuu-xuat-vien', label: 'Tra cứu BN xuất viện' },
  { href: '/nhan-ho-so', label: 'Ký nhận bệnh án', note: 'Mượn / trả' },
  { href: '/nhan-ho-so/xem-truoc', label: 'Xem trước bệnh án' },
  { href: '/danh-muc/khoa', label: 'Danh mục khoa' },
  { href: '/danh-muc/phi', label: 'Danh mục phí' },
  { href: '/danh-muc/chi-tiet-phi', label: 'Chi tiết phí' },
  { href: '/danh-muc/lien-ket-phi', label: 'Liên kết phí' },
  { href: '/bao-cao/noi-tru', label: 'Báo cáo nội trú' },
  { href: '/bao-cao/tu-vong', label: 'Sổ đăng ký tử vong' },
  { href: '/bao-cao/benh-tat', label: 'Báo cáo bệnh tật' },
  { href: '/bao-cao/phau-thuat', label: 'Báo cáo phẫu thuật' },
  { href: '/bao-cao/lich-su-benh-nhan', label: 'Lịch sử bệnh nhân' },
  { href: '/bao-cao/bao-cao', label: 'Báo cáo trang đầu' },
  { href: '/he-thong/nguoi-dung', label: 'Người dùng' },
  { href: '/he-thong/tham-so', label: 'Tham số hệ thống' },
  { href: '/cai-dat', label: 'Cài đặt hệ thống' },
  { href: '/chon-co-so', label: 'Chọn cơ sở y tế' },
];

export function Shell({ userCode, children }: { userCode: string; children: ReactNode }) {
  const pathname = usePathname();
  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900 lg:flex-row">
      <aside className="border-b border-slate-200 bg-white lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-64 lg:shrink-0 lg:flex-col lg:border-b-0 lg:border-r">
        <div className="px-4 py-4">
          <p className="text-lg font-bold text-teal-800">Viet HIS — MRMS</p>
          <p className="text-xs text-slate-500">Quản lý hồ sơ bệnh án</p>
        </div>
        <nav aria-label="Điều hướng chính MRMS" className="flex gap-1 overflow-x-auto px-2 pb-2 lg:flex-col lg:overflow-visible lg:pb-0">
          {NAV.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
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
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">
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
