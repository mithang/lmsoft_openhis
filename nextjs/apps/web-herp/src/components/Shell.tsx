'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LogoutButton } from './LogoutButton';

/**
 * Shell portal Herp — pattern cockpit 3-pane (Epic Supply Chain / Oracle SCM):
 * sidebar điều hướng theo luồng kho thật (mua hàng → nhập kho → xuất kho →
 * tồn kho → kiểm kê → điều chuyển → báo cáo) + nội dung + panel trạng thái
 * kết nối. Sidebar thu gọn ở mobile (responsive thật). Nhóm nav theo 11 area
 * gốc, giữ đúng tên mục gốc đã dịch. K27-D1: giá trị kho tiếng Trung trong
 * Base DB (wz_crkfs) là data decision — không tự dịch bừa, không hiển thị
 * giá trị đó ở đây.
 */
const NAV: { href: string; label: string; note?: string }[] = [
  { href: '/', label: 'Tổng quan' },
  { href: '/mua-hang/ke-hoach', label: 'Kế hoạch mua hàng', note: 'PurchasingPlan' },
  { href: '/mua-hang/don-hang', label: 'Đơn mua hàng', note: 'PurchasingOrder' },
  { href: '/mua-hang', label: 'Mua hàng', note: 'Purchase' },
  { href: '/mua-hang/hoa-don', label: 'Hóa đơn mua hàng', note: 'Bill' },
  { href: '/mua-hang/giao-hang', label: 'Giao hàng', note: 'Delivery' },
  { href: '/mua-hang/thanh-toan', label: 'Thanh toán', note: 'BillPay' },
  { href: '/mua-hang/tra-hang', label: 'Trả hàng', note: 'ReturnedMaterials' },
  { href: '/mua-hang/tra-cuu', label: 'Tra cứu mua hàng (YY)', note: 'QueryYY' },
  { href: '/kho/nhap-kho', label: 'Nhập kho', note: 'InStorage' },
  { href: '/kho/xuat-kho', label: 'Xuất kho', note: 'OutStorage' },
  { href: '/kho/xuat-truc-tiep', label: 'Xuất trực tiếp', note: 'DirectDelivery' },
  { href: '/kho/tra-ve', label: 'Trả về kho', note: 'DeliveryOfReturn' },
  { href: '/kho/cap-phat', label: 'Cấp phát cho khoa', note: 'DeliveryToDepartment' },
  { href: '/kho/ton-kho', label: 'Tồn kho', note: 'WarehouseStorageQuery' },
  { href: '/kho/kiem-ke', label: 'Kiểm kê kho', note: 'StockInventory' },
  { href: '/kho/ket-chuyen', label: 'Kết chuyển kho', note: 'StockCarryOver' },
  { href: '/kho/thong-ke', label: 'Thống kê nhập–xuất–tồn', note: 'PSIStatistics' },
  { href: '/kho/het-han', label: 'Vật tư hết hạn', note: 'ExpiredStorageQuery' },
  { href: '/chung-tu', label: 'Chứng từ kho', note: 'OutOrInStorageBill' },
  { href: '/chung-tu/duyet', label: 'Duyệt chứng từ', note: 'Approval' },
  { href: '/chung-tu/tam-luu', label: 'Chứng từ tạm lưu', note: 'MyTemporaryCrkdj' },
  { href: '/vat-tu', label: 'Danh mục vật tư', note: 'Product' },
  { href: '/vat-tu/loai', label: 'Loại vật tư', note: 'ProductType' },
  { href: '/vat-tu/don-vi', label: 'Đơn vị tính', note: 'ProductUnit' },
  { href: '/vat-tu/phuong-thuc', label: 'Phương thức nhập/xuất', note: 'ProductCrkfs' },
  { href: '/vat-tu/chi-phi', label: 'Khoản thu chi vật tư', note: 'ProductSfxm' },
  { href: '/nha-cung-cap', label: 'Nhà cung cấp', note: 'Supplier' },
  { href: '/nha-cung-cap/giay-phep', label: 'Giấy phép nhà cung cấp', note: 'Licence' },
  { href: '/dieu-chinh-gia', label: 'Điều chỉnh giá', note: 'PriceAdjustment' },
  { href: '/lai-lo', label: 'Lãi / lỗ kho', note: 'ProfitAndLoss' },
  { href: '/kho-hang', label: 'Kho hàng', note: 'Warehouse' },
  { href: '/khoa-phong', label: 'Khoa / phòng', note: 'Department' },
  { href: '/bao-cao', label: 'Báo cáo', note: 'Report (SSRS)' },
  { href: '/he-thong', label: 'Quản trị hệ thống', note: 'SystemManage' },
  { href: '/cau-hinh', label: 'Cấu hình hệ thống', note: 'SysConfig' },
  { href: '/nhat-ky', label: 'Nhật ký hệ thống', note: 'SysLog' },
  { href: '/vai-tro', label: 'Vai trò', note: 'SysRole' },
  { href: '/nguoi-dung', label: 'Người dùng' },
  { href: '/chon-co-so', label: 'Chọn cơ sở / đổi kho' },
  { href: '/gioi-thieu', label: 'Giới thiệu' },
];

export function Shell({ userCode, children }: { userCode: string; children: ReactNode }) {
  const pathname = usePathname();
  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900 lg:flex-row">
    {/* Bỏ qua điều hướng — tới thẳng nội dung chính (bàn phím / screen reader). */}
    <a
      href="#herp-main-content"
      className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-teal-700 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
    >
      Bỏ qua điều hướng — tới nội dung chính
    </a>
      <aside className="border-b border-slate-200 bg-white lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-64 lg:shrink-0 lg:flex-col lg:border-b-0 lg:border-r">
        <div className="px-4 py-4">
          <p className="text-lg font-bold text-teal-800">Viet HIS — Herp</p>
          <p className="text-xs text-slate-500">Vật tư &amp; Kho</p>
        </div>
        <nav aria-label="Điều hướng chính Herp" className="flex gap-1 overflow-x-auto px-2 pb-2 lg:flex-col lg:overflow-visible lg:pb-0">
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
      <main id="herp-main-content" tabIndex={-1} className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">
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
