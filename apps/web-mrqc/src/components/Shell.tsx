'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LogoutButton } from './LogoutButton';

/**
 * Shell portal MRQC — pattern cockpit 3-pane (Epic/Cerner): sidebar điều hướng
 * theo luồng QC (danh sách hồ sơ → chấm điểm → phản hồi → thống kê) + nội dung
 * + panel trạng thái kết nối. Sidebar thu gọn ở mobile (responsive thật).
 */
const NAV: { href: string; label: string; note?: string }[] = [
  { href: '/', label: 'Tổng quan' },
  { href: '/ho-so', label: 'Danh sách hồ sơ', note: 'Trung tâm QC' },
  { href: '/ho-so/xem-truoc', label: 'Xem trước hồ sơ' },
  { href: '/ho-so/cham-diem', label: 'Chấm điểm QC' },
  { href: '/don-xin', label: 'Đơn xin bệnh án' },
  { href: '/tin-nhan', label: 'Tin nhắn QC' },
  { href: '/hang-muc', label: 'Hạng mục QC' },
  { href: '/nguoi-dung', label: 'Người dùng' },
  { href: '/cai-dat', label: 'Cài đặt hệ thống' },
  { href: '/chon-co-so', label: 'Chọn cơ sở y tế' },
  { href: '/thong-bao', label: 'Hộp tin nhắn' },
];

export function Shell({ userCode, children }: { userCode: string; children: ReactNode }) {
  const pathname = usePathname();
  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900 lg:flex-row">
      <aside className="border-b border-slate-200 bg-white lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-64 lg:shrink-0 lg:flex-col lg:border-b-0 lg:border-r">
        <div className="px-4 py-4">
          <p className="text-lg font-bold text-teal-800">Viet HIS — MRQC</p>
          <p className="text-xs text-slate-500">Kiểm soát chất lượng hồ sơ bệnh án</p>
        </div>
        <nav aria-label="Điều hướng chính MRQC" className="flex gap-1 overflow-x-auto px-2 pb-2 lg:flex-col lg:overflow-visible lg:pb-0">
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
