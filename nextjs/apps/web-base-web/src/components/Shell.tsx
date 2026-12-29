'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LogoutButton } from './LogoutButton';

// dot-3349: link "Về trang chủ SSO" = Login/ReturnSSOHome gốc (thẻ <a>
// thường, không next/link để prefetch không GET hủy phiên cổng này).

/**
 * Shell portal Base Web — pattern admin console / quản trị hệ thống của SaaS
 * healthcare chuẩn (quản trị người dùng, tổ chức, vai trò, tham số hệ thống):
 * sidebar điều hướng theo đúng menu TĨNH của bản .NET
 * (Views/Home/Index.cshtml, data-loadnavtree='false' — vendor design, KHÔNG
 * phải defect, giữ nguyên hành vi: không lọc DB/quyền).
 *
 * Menu tĩnh đo thật từ code (sửa ghi nhớ cũ "6 nhóm"): chỉ có **3 nhóm**:
 *  1. Quản trị hệ thống — Quản lý từ điển
 *  2. Tổ chức — Quản lý cơ sở
 *  3. Dữ liệu cơ bản — 10 mục (đơn vị thuốc, dạng bào chế, cách dùng, phân loại
 *     thuốc, vị trí, chẩn đoán, quốc tịch, dân tộc, phương thức nhập/xuất,
 *     chứng hậu Đông y)
 * Các route có trong code nhưng KHÔNG có trong menu tĩnh (Application,
 * SysGlobalConfig, RehabChargeClassification/RehabChargeItem) vẫn có trong
 * sidebar ở mục "Ngoài menu tĩnh" để đối chiếu đủ route inventory.
 */
const NAV: { group: string; items: { href: string; label: string; note?: string }[] }[] = [
  {
    group: 'Trang chủ',
    items: [
      { href: '/', label: 'Trang chủ', note: 'Home/Default' },
      { href: '/gioi-thieu', label: 'Giới thiệu nền tảng', note: 'Home/About' },
    ],
  },
  {
    group: 'Quản trị hệ thống',
    items: [
      { href: '/tu-dien', label: 'Quản lý từ điển', note: 'ItemsData → Sys_Items' },
      { href: '/quan-tri/nguoi-dung', label: 'Quản trị người dùng', note: 'SysUser' },
    ],
  },
  {
    group: 'Tổ chức',
    items: [
      { href: '/co-so', label: 'Quản lý cơ sở', note: 'Organize' },
      { href: '/co-so/chi-tiet', label: 'Chi tiết cơ sở', note: 'Organize/Details' },
      { href: '/co-so/ung-dung', label: 'Ứng dụng của cơ sở', note: 'Organize/Applications' },
    ],
  },
  {
    group: 'Dữ liệu cơ bản',
    items: [
      { href: '/du-lieu-co-ban/don-vi-thuoc', label: 'Đơn vị thuốc', note: 'SysMedicineUnit' },
      { href: '/du-lieu-co-ban/dang-bao-che', label: 'Dạng bào chế thuốc', note: 'SysMedicineFormulation' },
      { href: '/du-lieu-co-ban/cach-dung-thuoc', label: 'Cách dùng thuốc', note: 'SysMedicineUsage' },
      { href: '/du-lieu-co-ban/phan-loai-thuoc', label: 'Phân loại thuốc', note: 'SysMedicineClassification' },
      { href: '/du-lieu-co-ban/vi-tri', label: 'Vị trí hệ thống', note: 'Duty' },
      { href: '/du-lieu-co-ban/chan-doan', label: 'Chẩn đoán hệ thống', note: 'SysDiagnosis' },
      { href: '/du-lieu-co-ban/quoc-tich', label: 'Quốc tịch hệ thống', note: 'SysNationality' },
      { href: '/du-lieu-co-ban/dan-toc', label: 'Dân tộc hệ thống', note: 'SysNation' },
      { href: '/du-lieu-co-ban/phuong-thuc-nhap-xuat', label: 'Phương thức nhập/xuất thuốc', note: 'SysMedicineStorageIOMode' },
      { href: '/du-lieu-co-ban/chung-hau-dong-y', label: 'Chứng hậu Đông y', note: 'SysTCMSyndrome' },
      { href: '/du-lieu-co-ban/khoa', label: 'Khoa', note: 'GetsysDepartList' },
      { href: '/du-lieu-co-ban/tinh-chat-benh-nhan', label: 'Tính chất bệnh nhân', note: 'GetsysPatientNatureList' },
      { href: '/du-lieu-co-ban/chuc-vu', label: 'Chức vụ', note: 'GetsysStaffDutyList' },
      { href: '/du-lieu-co-ban/khu-benh', label: 'Khu bệnh', note: 'GetsysPatiAreaList' },
      { href: '/du-lieu-co-ban/nhom-thu-phi', label: 'Nhóm thu phí', note: 'GetsysMajorClassList' },
      { href: '/du-lieu-co-ban/phuong-thuc-tra-tien-mat', label: 'Phương thức trả tiền mặt', note: 'GetSysForCashPayList' },
      { href: '/du-lieu-co-ban/sys-items', label: 'Từ điển dùng chung', note: 'GetItemDetailsList' },
      { href: '/du-lieu-co-ban/ma-loi', label: 'Đối chiếu mã lỗi', note: 'GetSysFailedCodeMessageMapList' },
      { href: '/danh-muc-thuoc', label: 'Danh mục thuốc', note: 'BaseData/GetMedicineList' },
      { href: '/danh-muc-thu-phi', label: 'Danh mục thu phí', note: 'BaseData/GetChargeItemPage' },
    ],
  },
  {
    group: 'Chức năng bổ sung',
    items: [
      { href: '/ung-dung', label: 'Ứng dụng hệ thống', note: 'Application' },
      { href: '/ung-dung/co-so', label: 'Cơ sở của ứng dụng', note: 'Application/Organizes' },
      { href: '/cau-hinh-toan-cuc', label: 'Cấu hình toàn cục', note: 'SysGlobalConfig' },
      { href: '/phuc-hoi/phan-loai-phi', label: 'Phân loại phí phục hồi', note: 'RehabChargeClassification' },
      { href: '/phuc-hoi/khoan-thu', label: 'Khoản thu phục hồi', note: 'RehabChargeItem' },
      { href: '/du-lieu-co-ban/dang-bao-che/lien-he-cach-dung', label: 'Liên hệ dạng bào chế – cách dùng', note: 'CorrelationUsage' },
    ],
  },
];

export function Shell({ userCode, children }: { userCode: string; children: ReactNode }) {
  const pathname = usePathname();
  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900 lg:flex-row">
    {/* Bỏ qua điều hướng — tới thẳng nội dung chính (bàn phím / screen reader). */}
    <a
      href="#base-web-main-content"
      className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-teal-700 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
    >
      Bỏ qua điều hướng — tới nội dung chính
    </a>
      <aside className="border-b border-slate-200 bg-white lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-72 lg:shrink-0 lg:flex-col lg:overflow-y-auto lg:border-b-0 lg:border-r">
        <div className="px-4 py-4">
          <p className="text-lg font-bold text-teal-800">Viet HIS — Base Web</p>
          <p className="text-xs text-slate-500">Quản trị dữ liệu cơ sở</p>
        </div>
        <nav aria-label="Điều hướng chính Base Web" className="flex flex-col gap-3 px-2 pb-2">
          {NAV.map((g) => (
            <div key={g.group}>
              <p className="px-3 pb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">{g.group}</p>
              <div className="flex flex-col gap-1">
                {g.items.map((item) => {
                  const active = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      prefetch={false}
                      aria-current={active ? 'page' : undefined}
                      className={`min-h-[44px] rounded-md px-3 py-2 text-sm font-medium ${active ? 'bg-teal-700 text-white' : 'text-slate-800 hover:bg-slate-100'}`}
                    >
                      {item.label}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
        <div className="mt-auto hidden px-4 py-4 lg:block">
          <p className="text-sm text-slate-600">
            Đã đăng nhập: <strong>{userCode}</strong>
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            <a
              href="/api/auth/return-sso-home"
              className="inline-flex min-h-[44px] items-center rounded-md border border-teal-700 px-3 py-2 text-sm font-medium text-teal-800 hover:bg-teal-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
            >
              Về trang chủ SSO
            </a>
            <LogoutButton />
          </div>
        </div>
      </aside>
      <main id="base-web-main-content" tabIndex={-1} className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">
        <div className="mb-4 flex items-center justify-between gap-3 lg:hidden">
          <p className="text-sm text-slate-600">
            Đã đăng nhập: <strong>{userCode}</strong>
          </p>
          <div className="flex flex-wrap gap-2">
            <a
              href="/api/auth/return-sso-home"
              className="inline-flex min-h-[44px] items-center rounded-md border border-teal-700 px-3 py-2 text-sm font-medium text-teal-800 hover:bg-teal-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
            >
              Về trang chủ SSO
            </a>
            <LogoutButton />
          </div>
        </div>
        {children}
      </main>
    </div>
  );
}
