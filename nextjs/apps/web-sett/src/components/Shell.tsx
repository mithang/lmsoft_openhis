'use client';

import { useState } from 'react';
import type { ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AccessibilityToolbar } from './AccessibilityToolbar';
import { LogoutButton } from './LogoutButton';

/**
 * Shell portal Sett — pattern billing cockpit (Epic Resolute / Cerner
 * Revenue Cycle / Athenahealth Collector + SaaS billing Stripe/Bill.com):
 * sidebar điều hướng theo luồng viện phí (đăng ký → thu ngân → ghi sổ nội trú
 * → quyết toán → bảo hiểm → báo cáo) + nội dung + panel trạng thái kết nối.
 * Sidebar thu gọn ở mobile (responsive thật).
 * Nhóm nav theo area gốc: OutpatientManage / HospitalizationManage /
 * PatientManage / FeeConfirmManage / InsuranceManage / DRGManage / PayManage /
 * DaySettleManage / ReportManage / DeanInquiryManage / SystemManage /
 * SystemSecurity / TherapeutistManage / BusinessManage + controller root,
 * giữ đúng tên mục gốc đã dịch.
 * Mobile: nav 49 mục đóng mặc định sau nút "Mở menu" (mẫu CIS đợt 4 — nav
 * luôn mở chiếm hết màn hình mobile đầu tiên); desktop sidebar luôn hiện.
 */
const NAV: { href: string; label: string; note?: string }[] = [
  { href: '/', label: 'Tổng quan' },
  { href: '/dang-ky-ngoai-tru', label: 'Đăng ký khám ngoại trú', note: 'OutpatientReg' },
  { href: '/hang-doi-kham', label: 'Bảng hàng đợi khám', note: 'QueueBoard' },
  { href: '/khoa-dang-kham', label: 'Khoa đang khám hôm nay', note: 'DeptWaitingBoard' },
  { href: '/kiosk', label: 'Kiosk tự phục vụ', note: 'KioskShell' },
  { href: '/dat-lich-kham', label: 'Đặt lịch khám', note: 'OutBook' },
  { href: '/huy-dang-ky', label: 'Hủy đăng ký khám', note: 'CancelOutpatientReg' },
  { href: '/dang-ky-giu-cho', label: 'Đăng ký giữ chỗ chưa xác nhận', note: 'DealGuiAnNotConfirm' },
  { href: '/thu-ngan-ngoai-tru', label: 'Thu ngân ngoại trú', note: 'OutpatCharge' },
  { href: '/hoan-tien-ngoai-tru', label: 'Hoàn tiền ngoại trú', note: 'OutpatientRefund' },
  { href: '/quyet-toan-ngoai-tru', label: 'Quyết toán ngoại trú', note: 'OutpatientAccounting' },
  { href: '/tra-cuu-thu-phi', label: 'Tra cứu thu phí ngoại trú', note: 'OutpatientChargeQuery' },
  { href: '/ban-thu-ngan', label: 'Bàn thu ngân ngoại trú', note: 'CashierDesk' },
  { href: '/tra-cuu-quyet-toan', label: 'Tra cứu quyết toán', note: 'QueryForSettle' },
  { href: '/nhap-vien', label: 'Nhập viện / Bệnh nhân nội trú', note: 'Inpatient' },
  { href: '/danh-sach-noi-tru', label: 'Danh sách bệnh nhân nội trú', note: 'PatientInHosList' },
  { href: '/danh-sach-ra-vien', label: 'Danh sách ra viện', note: 'PatientOutOfHosList' },
  { href: '/danh-sach-ra-vien', label: 'Danh sách bệnh nhân ra viện', note: 'PatientOutOfHosList' },
  { href: '/ghi-so-noi-tru', label: 'Ghi sổ nội trú', note: 'BookkeepInHos' },
  { href: '/quyet-toan-ra-vien', label: 'Quyết toán ra viện', note: 'DischargeSettle' },
  { href: '/hoan-tien-noi-tru', label: 'Hoàn tiền nội trú', note: 'InpatientRefund' },
  { href: '/tai-khoan-benh-nhan', label: 'Tài khoản bệnh nhân', note: 'AccountManage' },
  { href: '/trung-tam-benh-nhan', label: 'Trung tâm bệnh nhân', note: 'PatientCenter' },
  { href: '/ho-so-benh-nhan', label: 'Hồ sơ bệnh án bệnh nhân', note: 'SysPatientMedicalRecord' },
  { href: '/tra-cuu-benh-nhan', label: 'Tra cứu bệnh nhân (tổng hợp)', note: 'PatientLookup' },
  { href: '/lich-su-kham', label: 'Lịch sử khám ngoại trú', note: 'VisitTimeline' },
  { href: '/lich-kham-sap-toi', label: 'Lịch khám sắp tới', note: 'UpcomingAppointments' },
  { href: '/tom-tat-nam-vien', label: 'Tóm tắt đợt nằm viện', note: 'InHosSummary' },
  { href: '/tom-tat-ho-so', label: 'Tóm tắt hồ sơ', note: 'RecordSummary' },
  { href: '/xac-nhan-phi', label: 'Xác nhận phí', note: 'FeeConfirm' },
  { href: '/phieu-dieu-tri', label: 'Phiếu điều trị', note: 'TherapistAdvice' },
  { href: '/danh-sach-hoan-thanh', label: 'Danh sách điều trị hoàn thành', note: 'TherapeutistCompleteList' },
  { href: '/khoan-muc-khong-tinh-phi', label: 'Khoản mục không tính phí', note: 'NonChargeableItems' },
  { href: '/bao-hiem', label: 'Bảo hiểm thương mại', note: 'CommercialInsurance' },
  { href: '/bao-hiem-y-te', label: 'Bảo hiểm y tế (kiến thức)', note: 'MedicalInsurance' },
  { href: '/drg', label: 'Tải lên DRG / JG', note: 'DRGUpload' },
  { href: '/thanh-toan-vi', label: 'Thanh toán ví (MicroPay)', note: 'MicroPay' },
  { href: '/don-hang', label: 'Tra cứu đơn hàng', note: 'OrderCenter' },
  { href: '/sao-ke-vien-phi', label: 'Sao kê chi tiết viện phí', note: 'ItemizedStatement' },
  { href: '/dashboard-van-hanh', label: 'Dashboard vận hành', note: 'OpsDashboard' },
  { href: '/tra-cuu-xet-nghiem', label: 'Tra cứu báo cáo xét nghiệm', note: 'PatientLisReport' },
  { href: '/tra-cuu-cach-dung-thuoc', label: 'Tra cứu cách dùng thuốc', note: 'DrugUsage' },
  { href: '/quyet-toan-ngay', label: 'Quyết toán ngày', note: 'DaySettle' },
  { href: '/bao-cao', label: 'Báo cáo viện phí', note: 'Report' },
  { href: '/bao-cao-thang', label: 'Báo cáo tháng', note: 'MonthReport' },
  { href: '/vien-truong', label: 'Tra cứu viện trưởng', note: 'DeanInquiry' },
  { href: '/he-thong', label: 'Quản trị hệ thống', note: 'SystemManage' },
  { href: '/danh-muc-phi', label: 'Danh mục phí / Giá dịch vụ', note: 'SysChargeItem' },
  { href: '/danh-muc-khoa', label: 'Danh mục khoa / phòng', note: 'Department' },
  { href: '/nguoi-dung', label: 'Người dùng', note: 'SysUser' },
  { href: '/vai-tro', label: 'Vai trò / Phân quyền', note: 'SysRole' },
  { href: '/doi-mat-khau', label: 'Đổi mật khẩu', note: 'User.RevisePassword' },
  { href: '/bao-mat', label: 'Bảo mật hệ thống', note: 'SystemSecurity' },
  { href: '/vi-du', label: 'Trang ví dụ (vendor)', note: 'ExampleManage' },
  { href: '/bieu-do', label: 'Biểu đồ mẫu (vendor)', note: 'Highcharts' },
  { href: '/chon-co-so', label: 'Chọn cơ sở y tế' },
  { href: '/huong-dan', label: 'Hướng dẫn bệnh nhân', note: 'PatientGuide' },
  { href: '/so-tay-nhan-vien', label: 'Sổ tay nhân viên', note: 'StaffHandbook' },
  { href: '/thong-bao', label: 'Thông báo', note: 'HospitalNotices' },
  { href: '/ca-truc-hom-nay', label: 'Ca trực hôm nay', note: 'ShiftHandover' },
  { href: '/gioi-thieu', label: 'Giới thiệu' },
];

export function Shell({ userCode, children }: { userCode: string; children: ReactNode }) {
  const pathname = usePathname();
  // Mobile: nav 50 mục đóng mặc định (mở ra mới thấy đủ nhãn, không cắt chữ);
  // desktop: sidebar luôn hiện. Không dùng overflow-x-auto (cắt nhãn) hay
  // flex-wrap luôn mở (48 mục chiếm hết màn hình mobile đầu tiên).
  const [navOpen, setNavOpen] = useState(false);
  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900 lg:flex-row">
      {/* Bỏ qua điều hướng — tới thẳng nội dung chính (bàn phím / screen reader). */}
      <a
        href="#sett-main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-teal-700 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Bỏ qua điều hướng — tới nội dung chính
      </a>
      <aside className="border-b border-slate-200 bg-white lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-64 lg:shrink-0 lg:flex-col lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between px-4 py-4">
          <div>
            <p className="text-lg font-bold text-teal-800">Viet HIS — Sett</p>
            <p className="text-xs text-slate-500">Kế toán viện phí</p>
          </div>
          <button
            type="button"
            aria-expanded={navOpen}
            aria-controls="sett-main-nav"
            onClick={() => setNavOpen((v) => !v)}
            className="inline-flex min-h-[44px] items-center rounded-md border border-slate-300 px-3 py-2 text-sm font-medium text-slate-800 hover:bg-slate-100 lg:hidden"
          >
            {navOpen ? 'Đóng menu' : 'Mở menu'}
          </button>
        </div>
        <nav
          id="sett-main-nav"
          aria-label="Điều hướng chính Sett"
          className={`${navOpen ? 'flex' : 'hidden'} flex-wrap gap-1 px-2 pb-2 lg:flex lg:min-h-0 lg:flex-col lg:flex-nowrap lg:overflow-y-auto lg:pb-0`}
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
        <div className="mt-auto hidden px-4 py-4 lg:block">
          <p className="text-sm text-slate-600">
            Đã đăng nhập: <strong>{userCode}</strong>
          </p>
          <div className="mt-2">
            <LogoutButton />
          </div>
        </div>
      </aside>
      <main id="sett-main-content" tabIndex={-1} className="mx-auto w-full max-w-6xl min-w-0 flex-1 px-4 py-6">
        <AccessibilityToolbar />
        <div className="no-print mb-4 flex items-center justify-between gap-3 lg:hidden">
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
