'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LogoutButton } from './LogoutButton';
import { RealMenu } from './RealMenu';

/**
 * Shell portal PDS — pattern cockpit 3-pane (Epic Willow / Cerner PharmNet):
 * sidebar điều hướng theo luồng dược (nhập → tồn → phát → kiểm kê → giá →
 * cảnh báo) + nội dung + panel trạng thái kết nối. Sidebar thu gọn ở mobile
 * (responsive thật). Nhóm nav theo area gốc: OutOrInStoredManage / BillManage /
 * PurchaseManage / ReportManage / StorageManage + controller root, giữ đúng
 * tên mục gốc đã dịch.
 */
const NAV: { href: string; label: string; note?: string }[] = [
  { href: "/", label: "Tổng quan" },
  { href: "/nhap-kho", label: "Nhập kho", note: "InStorage" },
  { href: "/mua-thuoc", label: "Mua thuốc / Đặt hàng", note: "Purchase" },
  { href: "/don-hang", label: "Đơn hàng / Yêu cầu", note: "ApplyBill" },
  { href: "/chung-tu-nhap-xuat", label: "Chứng từ nhập / xuất", note: "OutOrInStorageBill" },
  { href: "/xuat-kho", label: "Xuất kho trực tiếp", note: "DeliveryDirect" },
  { href: "/cap-phat-khoa", label: "Cấp phát cho khoa", note: "DeliveryToDepartment" },
  { href: "/chuyen-kho", label: "Chuyển kho", note: "Transfer" },
  { href: "/tra-nha-cung-cap", label: "Trả hàng nhà cung cấp", note: "ReturnInwardToGys" },
  { href: "/tra-kho", label: "Trả lại kho", note: "ReturnInward" },
  { href: "/phat-thuoc-ngoai-tru", label: "Phát thuốc ngoại trú", note: "OutPatientPharmacy" },
  { href: "/phat-thuoc-noi-tru", label: "Phát thuốc nội trú", note: "HospitalizationPharmacy" },
  { href: "/tra-cuu-cach-dung-thuoc", label: "Tra cứu cách dùng thuốc", note: "DrugUsage" },
  { href: "/linh-thuoc", label: "Yêu cầu lĩnh thuốc", note: "Pharmacy" },
  { href: "/duoc-khoa", label: "Dược khoa / Kho thuốc khoa", note: "PharmacyDrugStorage" },
  { href: "/quay-thuoc", label: "Quầy thuốc / Cửa sổ phát", note: "PharmacyWindow" },
  { href: "/ton-kho", label: "Tồn kho thuốc", note: "DrugStorage" },
  { href: "/kiem-ke", label: "Kiểm kê kho", note: "StockInventoryV3" },
  { href: "/tra-cuu-ton-kho", label: "Tra cứu tồn kho", note: "DrugStockSearch" },
  { href: "/tra-cuu-bo-phan-nha-thuoc", label: "Tra cứu bộ phận nhà thuốc theo thuốc", note: "DrugStockSearch #82" },
  { href: "/thuoc-qua-han", label: "Thuốc quá hạn", note: "GqYpcx" },
  { href: "/thuoc-sap-het-han", label: "Thuốc sắp hết hạn", note: "JsYpcx" },
  { href: "/duyet-gia", label: "Duyệt điều chỉnh giá", note: "PriceAdjustmentApproval" },
  { href: "/danh-muc-thuoc", label: "Danh mục thuốc", note: "Medicine" },
  { href: "/danh-muc-he-thong", label: "Danh mục thuốc hệ thống", note: "SysMedicine" },
  { href: "/tu-dien", label: "Từ điển dùng chung", note: "Dictionaries" },
  { href: "/khang-sinh", label: "Phân loại kháng sinh", note: "AntibioticType" },
  { href: "/kho-duoc", label: "Kho dược", note: "PharmacyDepartment" },
  { href: "/phuong-thuc-xuat-nhap", label: "Phương thức xuất / nhập", note: "MedicineStorageIOMode" },
  { href: "/bao-cao", label: "Báo cáo dược", note: "ReportManage" },
  { href: "/he-thong", label: "Quản trị hệ thống", note: "SystemManage" },
  { href: "/chon-co-so", label: "Chọn cơ sở y tế" },
  { href: "/gioi-thieu", label: "Giới thiệu" },
];

export function Shell({ userCode, children }: { userCode: string; children: ReactNode }) {
  const pathname = usePathname();
  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900 lg:flex-row">
    {/* Bỏ qua điều hướng — tới thẳng nội dung chính (bàn phím / screen reader). */}
    <a
      href="#pds-main-content"
      className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-teal-700 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
    >
      Bỏ qua điều hướng — tới nội dung chính
    </a>
      <aside className="border-b border-slate-200 bg-white lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-64 lg:shrink-0 lg:flex-col lg:border-b-0 lg:border-r">
        <div className="px-4 py-4">
          <p className="text-lg font-bold text-teal-800">Viet HIS — PDS</p>
          <p className="text-xs text-slate-500">Hệ thống dược</p>
        </div>
        <nav aria-label="Điều hướng chính PDS" className="flex gap-1 overflow-x-auto px-2 pb-2 lg:min-h-0 lg:flex-1 lg:flex-col lg:flex-nowrap lg:overflow-y-auto lg:pb-0">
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
      <main id="pds-main-content" tabIndex={-1} className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">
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
