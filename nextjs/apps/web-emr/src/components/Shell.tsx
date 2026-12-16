'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LogoutButton } from './LogoutButton';
import { RealMenu } from './RealMenu';

/**
 * Shell portal EMR — pattern cockpit 3-pane (Epic Hyperspace chart review /
 * Cerner PowerChart): sidebar điều hướng theo luồng bệnh án (bệnh nhân →
 * trang bìa → ghi chép lâm sàng → chỉ định → kết quả → ký duyệt) + nội dung +
 * panel trạng thái kết nối. Sidebar thu gọn ở mobile (responsive thật).
 * Nhóm nav theo 3 area gốc: MRHomePage / MedicalRecordManage / SystemManage,
 * giữ đúng tên mục gốc đã dịch.
 */
const NAV: { href: string; label: string; note?: string }[] = [
  { href: '/', label: 'Tổng quan' },
  { href: '/benh-an', label: 'Bệnh nhân / Bệnh án', note: 'PatInfo' },
  { href: '/benh-an/trang-bia', label: 'Trang bìa bệnh án', note: 'MRHomePage' },
  { href: '/benh-an/chan-doan', label: 'Chẩn đoán' },
  { href: '/benh-an/phau-thuat', label: 'Phẫu thuật' },
  { href: '/benh-an/phi', label: 'Thông tin phí' },
  { href: '/benh-an/lich-su', label: 'Bệnh án lịch sử' },
  { href: '/benh-an/nop-duyet', label: 'Nộp duyệt bệnh án' },
  { href: '/ghi-chep', label: 'Ghi chép lâm sàng', note: 'MedicalRecord' },
  { href: '/ghi-chep/soan-thao', label: 'Soạn ghi chép' },
  { href: '/ghi-chep/xem-truoc', label: 'Xem trước ghi chép' },
  { href: '/ghi-chep/y-lenh', label: 'Y lệnh' },
  { href: '/dieu-duong', label: 'Hồ sơ điều dưỡng', note: 'NursingRecord' },
  { href: '/tra-cuu-cach-dung-thuoc', label: 'Tra cứu cách dùng thuốc', note: 'DrugUsage' },
  { href: '/benh-an-ngoai-tru', label: 'Bệnh án ngoại trú', note: 'Outpatient' },
  { href: '/quan-ly-benh-an', label: 'Quản lý bệnh án', note: 'Blctgl' },
  { href: '/benh-an/cau-truc', label: 'Cấu trúc bệnh án', note: 'Bljgh' },
  { href: '/xem-y-lenh', label: 'Xem trước y lệnh', note: 'YzPreView' },
  { href: '/quy-tac', label: 'Quy tắc bệnh án', note: 'MedicalRules' },
  { href: '/bao-cao', label: 'Báo cáo bệnh án', note: 'BasyReport' },
  { href: '/mau-benh-an', label: 'Mẫu bệnh án (HARD-BAN)', note: 'MedRecordTemplate' },
  { href: '/danh-muc', label: 'Danh mục dùng chung', note: 'Common' },
  { href: '/cau-hinh', label: 'Cấu hình hệ thống', note: 'SysConfig' },
  { href: '/nguoi-dung', label: 'Người dùng' },
  { href: '/nhan-vien', label: 'Nhân viên' },
  { href: '/vai-tro', label: 'Vai trò' },
  { href: '/module', label: 'Module hệ thống' },
  { href: '/nhat-ky', label: 'Nhật ký hệ thống' },
  { href: '/chon-co-so', label: 'Chọn cơ sở y tế' },
];

export function Shell({ userCode, children }: { userCode: string; children: ReactNode }) {
  const pathname = usePathname();
  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900 lg:flex-row">
    {/* Bỏ qua điều hướng — tới thẳng nội dung chính (bàn phím / screen reader). */}
    <a
      href="#emr-main-content"
      className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-teal-700 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
    >
      Bỏ qua điều hướng — tới nội dung chính
    </a>
      <aside className="border-b border-slate-200 bg-white lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-64 lg:shrink-0 lg:flex-col lg:border-b-0 lg:border-r">
        <div className="px-4 py-4">
          <p className="text-lg font-bold text-teal-800">Viet HIS — EMR</p>
          <p className="text-xs text-slate-500">Bệnh án điện tử</p>
        </div>
        <nav aria-label="Điều hướng chính EMR" className="flex gap-1 overflow-x-auto px-2 pb-2 lg:min-h-0 lg:flex-1 lg:flex-col lg:overflow-y-auto lg:pb-0">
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
      <main id="emr-main-content" tabIndex={-1} className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">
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
