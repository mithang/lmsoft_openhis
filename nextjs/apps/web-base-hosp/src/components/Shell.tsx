'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LogoutButton } from './LogoutButton';

/**
 * Shell portal Base HOSP — pattern admin console / quản trị bệnh viện của SaaS
 * healthcare chuẩn (quản trị tổ chức → khoa/phòng → nhân viên → vai trò/quyền
 * → danh mục dùng chung; tham khảo Epic/Cerner admin + Oracle Health admin:
 * điều hướng nhóm theo luồng quản trị, không theo bảng chữ cái).
 *
 * KHÁC Base Web (đợt 2): menu HOSP .NET là ĐỘNG theo vai trò qua
 * ClientsData/GetClientsDataJson → GetMenuListByTopOrg (Sys_Module Base DB,
 * 53 zt=1, 44 nodes) — nhưng BFF chưa lấy được menu động (BLOCKED-JWT, cần
 * BuildLoginStatusOpr + JWT) nên sidebar dưới đây là NHÓM ĐIỀU HƯỚNG TĨNH
 * theo đúng inventory 60 controller, chỉ để điều hướng giữa các trang shell;
 * không giả vờ là menu theo vai trò (ghi rõ ở dashboard). Khi mở khóa JWT,
 * sidebar sẽ thay bằng menu động thật từ BFF /api/menu.
 *
 * Mobile: nav xếp dọc (flex-col), nhãn đầy đủ không cắt — bài học MRQC P1
 * (nav mobile cắt chữ khi dùng overflow-x-auto) nên KHÔNG dùng cuộn ngang.
 */
const NAV: { group: string; items: { href: string; label: string; note?: string }[] }[] = [
  {
    group: 'Trang chủ',
    items: [
      { href: '/', label: 'Trang tổng quan', note: 'Home/Default' },
      { href: '/gioi-thieu', label: 'Giới thiệu nền tảng', note: 'Home/About' },
      { href: '/chon-co-so', label: 'Chọn cơ sở y tế', note: 'Home/UserOrgChoose' },
      { href: '/thong-bao', label: 'Thông báo hệ thống', note: 'Home/Notice' },
    ],
  },
  {
    group: 'Tổ chức',
    items: [
      { href: '/to-chuc', label: 'Quản lý tổ chức', note: 'Organize' },
      { href: '/to-chuc/khoa-phong', label: 'Khoa / Phòng', note: 'Department' },
      { href: '/to-chuc/nhan-vien', label: 'Nhân viên', note: 'Staff' },
      { href: '/to-chuc/chuc-vu', label: 'Chức vụ', note: 'Duty' },
      { href: '/to-chuc/vai-tro', label: 'Vai trò', note: 'Role' },
      { href: '/to-chuc/phan-quyen', label: 'Phân quyền vai trò', note: 'RoleAuthorize' },
      { href: '/to-chuc/nguoi-dung', label: 'Người dùng', note: 'User' },
      { href: '/to-chuc/menu', label: 'Menu chức năng', note: 'Module' },
      { href: '/to-chuc/nut-chuc-nang', label: 'Nút chức năng', note: 'ModuleButton' },
      { href: '/to-chuc/ung-dung', label: 'Ứng dụng hệ thống', note: 'Application' },
      { href: '/to-chuc/to-hop', label: 'Tổ hợp (mẫu gộp)', note: 'Combination' },
      { href: '/to-chuc/du-an', label: 'Dự án / gói mẫu', note: 'Project' },
    ],
  },
  {
    group: 'Từ điển',
    items: [
      { href: '/tu-dien', label: 'Quản lý từ điển', note: 'ItemsData' },
      { href: '/tu-dien/loai-tu-dien', label: 'Loại từ điển', note: 'ItemsType' },
    ],
  },
  {
    group: 'Dữ liệu cơ bản',
    items: [
      { href: '/du-lieu-co-ban/dan-toc', label: 'Dân tộc', note: 'SysNation' },
      { href: '/du-lieu-co-ban/quoc-tich', label: 'Quốc tịch', note: 'SysNationality' },
      { href: '/du-lieu-co-ban/chan-doan', label: 'Chẩn đoán', note: 'SysDiagnosis' },
      { href: '/du-lieu-co-ban/chung-hau-dong-y', label: 'Chứng hậu Đông y', note: 'SysTCMSyndrome' },
      { href: '/du-lieu-co-ban/cach-dung-thuoc', label: 'Cách dùng thuốc', note: 'SysMedicineUsage' },
      { href: '/du-lieu-co-ban/dang-bao-che', label: 'Dạng bào chế thuốc', note: 'SysMedicineFormulation' },
      { href: '/du-lieu-co-ban/don-vi-thuoc', label: 'Đơn vị thuốc', note: 'SysMedicineUnit' },
      { href: '/du-lieu-co-ban/phan-loai-thuoc', label: 'Phân loại thuốc', note: 'SysMedicineClassification' },
      { href: '/du-lieu-co-ban/phuong-thuc-nhap-xuat', label: 'Phương thức nhập/xuất thuốc', note: 'SysMedicineStorageIOMode' },
      { href: '/du-lieu-co-ban/thuoc', label: 'Thuốc (danh mục)', note: 'SysMedicine' },
      { href: '/du-lieu-co-ban/danh-muc-thuoc', label: 'Danh mục thuốc (thật)', note: 'BaseData.GetMedicineList' },
      { href: '/du-lieu-co-ban/danh-muc-thu-phi', label: 'Danh mục thu phí (thật)', note: 'BaseData.GetChargeItemList' },
      { href: '/du-lieu-co-ban/vat-tu', label: 'Vật tư (thật)', note: 'BaseData.GetMaterialItemList' },
      { href: '/du-lieu-co-ban/nha-cung-cap-thuoc', label: 'Nhà cung cấp thuốc', note: 'MedicineSupplier' },
      { href: '/du-lieu-co-ban/khoa-duoc', label: 'Khoa dược', note: 'PharmacyDepartment' },
      { href: '/du-lieu-co-ban/cua-so-phat-thuoc', label: 'Cửa sổ phát thuốc', note: 'PharmacyWindow' },
      { href: '/du-lieu-co-ban/loai-khang-sinh', label: 'Loại kháng sinh', note: 'AntibioticType' },
      { href: '/du-lieu-co-ban/don-thuoc-dien-tu', label: 'Đơn thuốc điện tử', note: 'SysMedicineElectronicPrescription' },
    ],
  },
  {
    group: 'Thanh toán',
    items: [
      { href: '/thanh-toan/phan-loai-phi', label: 'Phân loại phí (cây)', note: 'ChargeCategory' },
      { href: '/thanh-toan/danh-muc-phan-loai-phi', label: 'Danh mục phân loại phí', note: 'SysChargeClassification' },
      { href: '/thanh-toan/hang-muc-phi', label: 'Hạng mục phí', note: 'SysChargeItem' },
      { href: '/thanh-toan/quan-he-phan-loai-phi', label: 'Quan hệ loại phí', note: 'SysChargeCategoryTypeRelation' },
      { href: '/thanh-toan/tan-suat-y-lenh', label: 'Tần suất y lệnh', note: 'SysMedicalOrderFrequency' },
      { href: '/thanh-toan/phan-loai-bao-hiem-nong-nghiep', label: 'Phân loại BH nông nghiệp', note: 'SysAgriInsuranceChargeCategory' },
      { href: '/thanh-toan/phan-loai-phi-benh-an', label: 'Phân loại phí bệnh án', note: 'SysMedicalRecordChargeCategory' },
      { href: '/thanh-toan/uy-quyen-thuoc', label: 'Ủy quyền thuốc', note: 'SysMedicineAuthority' },
      { href: '/thanh-toan/quan-he-uy-quyen-thuoc', label: 'Quan hệ ủy quyền thuốc', note: 'SysMedicineAuthorityRelation' },
      { href: '/thanh-toan/khu-phong', label: 'Khu / Buồng bệnh', note: 'Ward' },
      { href: '/thanh-toan/phong-benh', label: 'Phòng bệnh', note: 'SysWardRoom' },
      { href: '/thanh-toan/giuong-benh', label: 'Giường bệnh', note: 'SysWardBed' },
      { href: '/thanh-toan/du-lieu-bao-hiem-y-te', label: 'Dữ liệu BHYT', note: 'DataMedicalInsurance' },
      { href: '/thanh-toan/co-so-bao-hiem-y-te', label: 'Cơ sở dữ liệu BHYT', note: 'GzybBaseInfo' },
    ],
  },
  {
    group: 'Phục hồi chức năng',
    items: [
      { href: '/phuc-hoi/phan-loai-phi', label: 'Phân loại phí phục hồi', note: 'RehabChargeClassification' },
      { href: '/phuc-hoi/hang-muc-phi', label: 'Hạng mục phí phục hồi', note: 'RehabChargeItem' },
      { href: '/phuc-hoi/doi-chieu-hang-muc', label: 'Đối chiếu hạng mục', note: 'RehabChargeItemComparison' },
    ],
  },
  {
    group: 'Sản phẩm',
    items: [
      { href: '/san-pham/loai-san-pham', label: 'Loại sản phẩm', note: 'ProductType' },
      { href: '/san-pham/don-vi-san-pham', label: 'Đơn vị sản phẩm', note: 'ProductUnit' },
      { href: '/san-pham/phuong-thuc-nhap-xuat', label: 'Phương thức nhập/xuất', note: 'ProductCrkfs' },
    ],
  },
  {
    group: 'Hệ thống',
    items: [
      { href: '/he-thong/cau-hinh-toan-cuc', label: 'Cấu hình toàn cục', note: 'SysGlobalConfig' },
      { href: '/he-thong/dang-ky-truy-cap', label: 'Đăng ký truy cập (API)', note: 'Registor' },
      { href: '/he-thong/bao-cao', label: 'Quản lý báo cáo', note: 'ReportManagement' },
      { href: '/he-thong/thu-vien-chung', label: 'Thư viện dùng chung', note: 'CommonLibrary' },
      { href: '/he-thong/tu-van', label: 'Hội chẩn / Tư vấn', note: 'Consult' },
    ],
  },
];

export function Shell({ userCode, children }: { userCode: string; children: ReactNode }) {
  const pathname = usePathname();
  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900 lg:flex-row">
    {/* Bỏ qua điều hướng — tới thẳng nội dung chính (bàn phím / screen reader). */}
    <a
      href="#base-hosp-main-content"
      className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-teal-700 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
    >
      Bỏ qua điều hướng — tới nội dung chính
    </a>
      <aside className="border-b border-slate-200 bg-white lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-72 lg:shrink-0 lg:flex-col lg:overflow-y-auto lg:border-b-0 lg:border-r">
        <div className="px-4 py-4">
          <p className="text-lg font-bold text-teal-800">Viet HIS — Base HOSP</p>
          <p className="text-xs text-slate-500">Quản trị bệnh viện · Tổ chức → Khoa → Nhân viên → Vai trò → Danh mục</p>
        </div>
        <nav aria-label="Điều hướng chính Base HOSP" className="flex flex-col gap-3 px-2 pb-2">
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
                      {item.note ? <span className={`ml-1 text-xs ${active ? 'text-teal-100' : 'text-slate-500'}`}>· {item.note}</span> : null}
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
          <div className="mt-2">
            <LogoutButton />
          </div>
        </div>
      </aside>
      <main id="base-hosp-main-content" tabIndex={-1} className="mx-auto w-full max-w-6xl min-w-0 flex-1 px-4 py-6">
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
