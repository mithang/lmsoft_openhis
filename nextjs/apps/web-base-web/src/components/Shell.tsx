'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LogoutButton } from './LogoutButton';

// dot-3390 (slice 3/6 vòng 8): premium ocean — thanh bên tự mang
// gradient #073B5C→#0A4D73 chữ trắng (không phụ thuộc globals.css của
// slice khác), mọi liên kết điều hướng/breadcrumb/thanh dưới có vòng
// focus ocean nhìn rõ, nội dung chính chặn tràn ngang trên điện thoại;
// không đổi menu/route/logic phiên.
// dot-3349: link "Về trang chủ SSO" = Login/ReturnSSOHome gốc (thẻ <a>
// thường, không next/link để prefetch không GET hủy phiên cổng này);
// từ dot-3352 link này nằm trong LogoutButton, Shell chỉ đặt nút đó
// ở chân thanh bên (máy tính) và thanh trên cùng (điện thoại).
// dot-3379 (slice 4/6 vòng 6): nâng tiếp Shell/trang chủ/đăng nhập —
// khôi phục khối .his-shell/.his-sidebar/.his-topbar/.his-bottom-nav/
// .his-login-* trong globals.css bị mất khi merge dot-3357 với
// dot-3358 (thanh bên mất nền xanh biển, chữ trắng trên nền trắng),
// thêm vạch phân nhóm, thẻ phiên có chấm trạng thái, nhãn trạng thái
// ở thanh trên cùng; không đổi menu/route/nghiệp vụ.
// dot-3357 (slice 3/6 vòng 3): premium ocean xanh biển + trắng nghiêm
// túc theo docs/ux-redesign-senior-approve.md mục 6.1 — thanh bên
// #073B5C→#0A4D73, mục đang chọn #0A5C8C chữ trắng (7,19:1), nhấn
// #1283C3 chỉ làm vạch trang trí, nền nội dung trắng/#F4F9FC, thanh
// trên cùng trắng có breadcrumb gọn, điện thoại có thanh điều hướng
// nhanh cố định dưới cùng + đệm nội dung (globals .his-main) để
// không che nội dung; bỏ hẳn lớp màu cũ trong Shell.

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

/** Điều hướng nhanh cố định dưới cùng trên điện thoại (dot-3357). */
const BOTTOM_NAV: { href: string; label: string }[] = [
  { href: '/', label: 'Trang chủ' },
  { href: '/tu-dien', label: 'Từ điển' },
  { href: '/co-so', label: 'Cơ sở' },
  { href: '/du-lieu-co-ban/chan-doan', label: 'Chẩn đoán' },
  { href: '/quan-tri/nguoi-dung', label: 'Người dùng' },
];

export function Shell({ userCode, children }: { userCode: string; children: ReactNode }) {
  const pathname = usePathname();
  // Breadcrumb gọn: khớp đúng route trước, không có thì khớp tiền tố dài
  // nhất (trang chi tiết theo mã nằm dưới mục danh mục của nó).
  const flat = NAV.flatMap((g) => g.items.map((item) => ({ group: g.group, ...item })));
  const current =
    flat.find((i) => i.href === pathname) ??
    flat
      .filter((i) => i.href !== '/' && pathname.startsWith(`${i.href}/`))
      .sort((a, b) => b.href.length - a.href.length)[0];
  const isHome = pathname === '/';

  const renderNav = () => (
    <>
      {NAV.map((g) => (
        <div key={g.group}>
          <p className="his-nav-group px-3 pb-1 text-xs font-semibold uppercase tracking-wide text-[#9CCFE8]">{g.group}</p>
          <div className="flex flex-col gap-1">
            {g.items.map((item) => {
              const active = current?.href === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  prefetch={false}
                  aria-current={active ? 'page' : undefined}
                  className={`flex min-h-[44px] min-w-0 items-center break-words rounded-lg px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#073B5C] ${
                    active
                      ? 'bg-[#0A5C8C] font-semibold text-white shadow-[inset_4px_0_0_#1283C3]'
                      : 'text-[#EAF4FA] hover:bg-white/10 hover:text-white'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </>
  );

  return (
    <div className="his-shell flex min-h-screen flex-col lg:flex-row">
      {/* Bỏ qua điều hướng — tới thẳng nội dung chính (bàn phím / screen reader). */}
      <a
        href="#base-web-main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-[#073B5C] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Bỏ qua điều hướng — tới nội dung chính
      </a>
      <aside className="his-sidebar max-w-full shrink-0 bg-gradient-to-b from-[#073B5C] to-[#0A4D73] text-white lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-72 lg:flex-col lg:overflow-y-auto">
        <div className="flex items-center gap-3 border-b border-white/10 px-4 py-4">
          <span
            aria-hidden="true"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-base font-extrabold tracking-tight text-[#073B5C]"
          >
            VH
          </span>
          <span className="min-w-0">
            <span className="block truncate text-lg font-bold leading-tight text-white">Viet HIS — Base Web</span>
            <span className="block text-xs text-[#C2DCEC]">Quản trị dữ liệu cơ sở</span>
          </span>
        </div>
        {/* Điện thoại: menu đầy đủ thu trong mục mở/đóng để nội dung
            không bị đẩy xuống sau 34 mục; lối tắt thường dùng ở
            thanh điều hướng nhanh dưới cùng. */}
        <details className="px-2 pb-3 lg:hidden">
          <summary className="flex min-h-[44px] cursor-pointer items-center rounded-lg bg-white/10 px-3 py-2 text-sm font-semibold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#073B5C]">
            Danh mục điều hướng
          </summary>
          <nav aria-label="Điều hướng chính Base Web" className="mt-2 flex flex-col gap-3">
            {renderNav()}
          </nav>
        </details>
        <nav aria-label="Điều hướng chính Base Web" className="hidden flex-col gap-3 px-2 pb-2 lg:flex">
          {renderNav()}
        </nav>
        <div className="mt-auto hidden px-4 py-4 lg:block">
          <div className="rounded-xl border border-white/20 bg-white/10 p-3">
            <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-[#9CCFE8]">
              <span aria-hidden="true" className="his-status-dot" />
              Phiên đăng nhập đang hoạt động
            </p>
            <p className="mt-1.5 break-all text-sm text-[#C2DCEC]">
              Đã đăng nhập: <strong className="text-white">{userCode}</strong>
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              <LogoutButton />
            </div>
          </div>
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="his-topbar sticky top-0 z-30 flex min-h-[56px] flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-2 sm:px-6 lg:px-8">
          <nav aria-label="Đường dẫn phân cấp" className="min-w-0 text-sm">
            <ol className="flex min-w-0 items-center gap-1.5">
              <li className="shrink-0">
                {isHome ? (
                  <span aria-current="page" className="font-semibold text-[#073B5C]">
                    Trang chủ
                  </span>
                ) : (
                  <Link prefetch={false} href="/" className="rounded font-medium text-[#0A5C8C] hover:text-[#073B5C] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1283C3] focus-visible:ring-offset-2">
                    Trang chủ
                  </Link>
                )}
              </li>
              {!isHome && current ? (
                <>
                  <li aria-hidden="true" className="shrink-0 text-[#476274]">
                    ›
                  </li>
                  <li className="hidden shrink-0 text-[#476274] sm:block">{current.group}</li>
                  <li aria-hidden="true" className="hidden shrink-0 text-[#476274] sm:block">
                    ›
                  </li>
                  <li aria-current="page" className="min-w-0 truncate font-semibold text-[#073B5C]">
                    {current.label}
                  </li>
                </>
              ) : null}
            </ol>
          </nav>
          <div className="flex flex-wrap items-center gap-2">
            <p className="hidden items-center gap-2 rounded-full border border-[#D7E6EF] bg-[#F4F9FC] px-3 py-1 text-xs font-semibold text-[#0A4D73] xl:flex">
              <span aria-hidden="true" className="his-status-dot" />
              Quản trị dữ liệu cơ sở toàn viện
            </p>
            <p className="hidden text-sm text-[#476274] md:block">
              Đã đăng nhập: <strong className="text-[#102A3C]">{userCode}</strong>
            </p>
            <div className="flex flex-wrap gap-2 lg:hidden">
              <LogoutButton />
            </div>
          </div>
        </header>
        <main id="base-web-main-content" tabIndex={-1} className="his-main mx-auto w-full min-w-0 max-w-[1600px] flex-1 overflow-x-clip px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
      {/* Điều hướng nhanh điện thoại: cố định dưới cùng, nội dung có
          đệm dưới tương ứng (.his-main trong globals.css) + vùng an
          toàn thiết bị nên không che nút/nội dung cuối trang. */}
      <nav aria-label="Điều hướng nhanh" className="his-bottom-nav lg:hidden">
        <ul className="grid grid-cols-5">
          {BOTTOM_NAV.map((item) => {
            const active = item.href === '/' ? isHome : pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <li key={item.href}>
                <Link
                  prefetch={false}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={`flex min-h-[56px] min-w-0 flex-col items-center justify-center gap-0.5 break-words border-t-2 px-1 py-1.5 text-center text-xs leading-tight focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1283C3] ${
                    active
                      ? 'border-[#1283C3] bg-[#F4F9FC] font-bold text-[#073B5C]'
                      : 'border-transparent font-medium text-[#476274]'
                  }`}
                >
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
