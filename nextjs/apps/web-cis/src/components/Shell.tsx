'use client';

import { useState } from 'react';
import type { ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LogoutButton } from './LogoutButton';
import { RealMenu } from './RealMenu';

/**
 * Shell portal CIS — pattern cockpit 3-pane (Epic Ambulatory / Cerner
 * PowerChart / Athenahealth): sidebar điều hướng theo luồng khám ngoại trú
 * (đăng ký → khám → chỉ định → thuốc → viện phí → ra viện) + nội dung +
 * panel trạng thái kết nối. Sidebar thu gọn ở mobile (responsive thật).
 * Nhóm nav theo area gốc: DoctorManage / NurseManage / ClinicManage /
 * QueueManage / ReportManage / SystemManage / TemplateManage + controller root,
 * giữ đúng tên mục gốc đã dịch. Lưu ý LOOP-1000: tên menu CIS gốc trong
 * Sys_Module chưa có dấu (deferred, không tự sửa bừa) — nhãn Next.js dùng
 * tiếng Việt có dấu đã dịch, không đổi dữ liệu gốc.
 */
const NAV: { href: string; label: string; note?: string }[] = [
  { href: "/", label: "Tổng quan" },
  { href: "/dang-ky-kham", label: "Đăng ký khám", note: "OutpRegQuery #139" },
  { href: "/danh-sach-benh-nhan", label: "Danh sách bệnh nhân", note: "PatientList" },
  { href: "/kham-benh", label: "Khám bệnh (Encounter)", note: "MedicalRecord" },
  { href: "/don-thuoc", label: "Đơn thuốc", note: "Prescription" },
  { href: "/tra-cuu-cach-dung-thuoc", label: "Tra cứu cách dùng thuốc", note: "DrugUsage #26" },
  { href: "/don-thuoc-dien-tu", label: "Đơn thuốc điện tử", note: "ElectronicPrescription" },
  { href: "/chi-dinh", label: "Chỉ định / Y lệnh", note: "DoctorsAdvice" },
  { href: "/chi-dinh-xet-nghiem", label: "Chỉ định xét nghiệm / CĐHA", note: "Apply/LIS/PACS" },
  { href: "/tra-cuu-lis-pacs/lis-his", label: "Tra cứu LIS — dữ liệu HIS", note: "LIS/PACS #89" },
  { href: "/tra-cuu-lis-pacs/lis-tu-dien", label: "Tra cứu LIS — từ điển", note: "LIS/PACS #89" },
  { href: "/tra-cuu-lis-pacs/pacs", label: "Tra cứu PACS", note: "LIS/PACS #89" },
  { href: "/chi-dinh-phau-thuat", label: "Chỉ định phẫu thuật", note: "Operation" },
  { href: "/vat-ly-tri-lieu", label: "Vật lý trị liệu", note: "Rehab" },
  { href: "/tu-van-dinh-duong", label: "Tư vấn dinh dưỡng", note: "DietaryAdvice" },
  { href: "/tra-cuu-ngoai-tru", label: "Tra cứu ngoại trú", note: "OutpatientQuery" },
  { href: "/tra-cuu-ngoai-tru/dieu-tri", label: "Thông tin điều trị ngoại trú", note: "PatientTreatmentInfo #84" },
  { href: "/ho-so-benh-nhan-360", label: "Hồ sơ bệnh nhân 360°", note: "PatientRecord360 #116" },
  { href: "/danh-sach-noi-tru", label: "Danh sách đi buồng nội trú", note: "RoundingList #121" },
  { href: "/dieu-duong-ngoai-tru", label: "Điều dưỡng ngoại trú", note: "OutpatientNurse" },
  { href: "/hang-doi", label: "Hàng đợi / Gọi số", note: "QueueInfo" },
  { href: "/truyen-dich", label: "Truyền dịch / Tiêm", note: "Infusion" },
  { href: "/nhap-vien", label: "Nhập viện / Vào khu", note: "EntryRegistration" },
  { href: "/danh-sach-noi-tru", label: "Danh sách nội trú", note: "InpatientList" },
  { href: "/danh-sach-noi-tru/thong-tin-co-ban", label: "Thông tin cơ bản nội trú", note: "InpatientBaseInfo #84" },
  { href: "/danh-sach-noi-tru/y-lenh", label: "Y lệnh nội trú", note: "MedicalDoctorsAdvice #96" },
  { href: "/sinh-hieu", label: "Sinh hiệu nội trú", note: "InpatientVitalSigns" },
  { href: "/thuc-hien-y-lenh", label: "Thực hiện y lệnh", note: "OrderExecution" },
  { href: "/duyet-y-lenh", label: "Duyệt y lệnh", note: "OrderAudit" },
  { href: "/di-ung", label: "Dị ứng thuốc", note: "Allergy" },
  { href: "/chuan-bi-thuoc", label: "Chuẩn bị thuốc", note: "PrepareMedicine" },
  { href: "/tra-thuoc-noi-tru", label: "Trả thuốc nội trú", note: "InpatientMedReturn" },
  { href: "/bao-cao", label: "Báo cáo", note: "Report" },
  { href: "/mau-benh-an", label: "Mẫu bệnh án", note: "MRecordTemplate" },
  { href: "/mau-don-thuoc", label: "Mẫu đơn thuốc", note: "PresTemplate" },
  { href: "/mau-chi-dinh", label: "Mẫu chỉ định / Gói", note: "DoctorServiceTemplate" },
  { href: "/lich-hen-phong-kham", label: "Lịch hẹn / Hội chẩn", note: "ClinicApply" },
  { href: "/tu-dien-phu", label: "Từ điển phụ", note: "AuxiliaryDictionary" },
  { href: "/tu-dien-chan-doan", label: "Từ điển chẩn đoán", note: "HisDiagnose #98" },
  { href: "/tu-dien-thu-thuat", label: "Từ điển thủ thuật", note: "HisOperation #98" },
  { href: "/danh-muc-xet-nghiem-lis", label: "Danh mục xét nghiệm LIS", note: "LisFeeItem #99a" },
  { href: "/danh-muc", label: "Danh mục hệ thống", note: "BaseData" },
  { href: "/khoa-phong", label: "Khoa / Phòng", note: "SysDepartment" },
  { href: "/nguoi-dung", label: "Danh bạ người dùng", note: "SysUser #126" },
  { href: "/he-thong", label: "Quản trị hệ thống", note: "SystemManage" },
  { href: "/kho-khoa", label: "Kho khoa / Vật tư khoa", note: "DepartmentSupplies" },
  { href: "/in-an", label: "In ấn điều trị", note: "TreatmentPrint" },
  { href: "/quan-ly-giuong", label: "Quản lý giường", note: "WardMaintenance" },
  { href: "/tu-van-benh-nhan", label: "Tư vấn bệnh nhân", note: "OutpatientConsult" },
  { href: "/hoi-chan", label: "Hội chẩn", note: "ClinicMetting" },
  { href: "/tu-vung-bac-si", label: "Từ vựng bác sĩ", note: "Words" },
  { href: "/benh-an-goc", label: "Bệnh án gốc", note: "Orginal" },
  { href: "/nghiep-vu-chinh", label: "Nghiệp vụ chính", note: "MainBusiness" },
  { href: "/chon-co-so", label: "Chọn cơ sở y tế" },
  { href: "/gioi-thieu", label: "Giới thiệu" },
];

export function Shell({ userCode, children }: { userCode: string; children: ReactNode }) {
  const pathname = usePathname();
  // Mobile: nav 41 mục đóng mặc định (mở ra mới thấy đủ nhãn, không cắt chữ);
  // desktop: sidebar luôn hiện. Không dùng overflow-x-auto (cắt nhãn) hay
  // flex-wrap luôn mở (41 mục chiếm hết màn hình mobile đầu tiên).
  const [navOpen, setNavOpen] = useState(false);
  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900 lg:flex-row">
    {/* Bỏ qua điều hướng — tới thẳng nội dung chính (bàn phím / screen reader). */}
    <a
      href="#cis-main-content"
      className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-teal-700 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
    >
      Bỏ qua điều hướng — tới nội dung chính
    </a>
      <aside className="border-b border-slate-200 bg-white lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-64 lg:shrink-0 lg:flex-col lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between px-4 py-4">
          <div>
            <p className="text-lg font-bold text-teal-800">Viet HIS — CIS</p>
            <p className="text-xs text-slate-500">Khám chữa bệnh ngoại trú</p>
          </div>
          <button
            type="button"
            aria-expanded={navOpen}
            aria-controls="cis-main-nav"
            onClick={() => setNavOpen((v) => !v)}
            className="inline-flex min-h-[44px] items-center rounded-md border border-slate-300 px-3 py-2 text-sm font-medium text-slate-800 hover:bg-slate-100 lg:hidden"
          >
            {navOpen ? 'Đóng menu' : 'Mở menu'}
          </button>
        </div>
        <nav
          id="cis-main-nav"
          aria-label="Điều hướng chính CIS"
          className={`${navOpen ? 'flex' : 'hidden'} flex-wrap gap-1 px-2 pb-2 lg:flex lg:min-h-0 lg:flex-1 lg:flex-col lg:flex-nowrap lg:overflow-y-auto lg:pb-0`}
        >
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
      <main id="cis-main-content" tabIndex={-1} className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">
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
