'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LogoutButton } from './LogoutButton';

// Vòng 32 S1: thương hiệu thanh bên bị cắt "Viet H…" (web-checker
// vòng 31) — huy hiệu "Cổng quản trị" co cứng cùng hàng ăn mất
// khoảng 115px của thanh bên 288px, cột chữ còn khoảng 73px nên
// truncate cắt tên cổng. Huy hiệu chuyển xuống dòng riêng dưới
// dòng phụ trong cột chữ, tên thương hiệu bỏ truncate cho xuống
// dòng kèm title đầy đủ: hiển thị trọn ở mọi bề rộng/phóng to.
// Quy trình sáu bước ghi ở docs/round32-s1-brand.md.
// Vòng 29 S1: lối vào tự nguyện trang đổi mật khẩu vòng 28
// (/doi-mat-khau) từ khung Shell — đặt ở thẻ phiên (máy tính) và
// thanh trên cùng cạnh đăng xuất (điện thoại/máy tính bảng), không
// thêm vào menu tĩnh/bảng điều hướng nhanh để giữ nguyên đối chiếu
// menu gốc. Chỉ hiện khi Shell đang phục vụ phiên đã đăng nhập có
// danh tính và không ở chính trang đổi mật khẩu: phiên hạn chế
// MustChangePassword không bao giờ thấy Shell (requireOperator
// chuyển thẳng về /doi-mat-khau, trang đó không dùng Shell), chưa
// đăng nhập bị chuyển về /login. Quy trình sáu bước + senior tự phê
// duyệt ghi ở docs/round29-s1-shell-link.md.
export const SHELL_CHANGE_PASSWORD_HREF = '/doi-mat-khau';

export function shellChangePasswordLinkVisible(
  userCode: string,
  pathname: string,
): boolean {
  return userCode.trim() !== '' && pathname !== SHELL_CHANGE_PASSWORD_HREF;
}

function ChangePasswordLink({ variant }: { variant: 'sidebar' | 'topbar' }) {
  const sidebar = variant === 'sidebar';
  return (
    <Link
      prefetch={false}
      href={SHELL_CHANGE_PASSWORD_HREF}
      aria-label="Đổi mật khẩu của tài khoản đang đăng nhập"
      className={
        sidebar
          ? 'inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-white px-3 py-2 text-sm font-semibold text-[#073B5C] shadow-sm transition-colors hover:bg-[#DCEEF7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#073B5C]'
          : 'inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#B9D6E8] bg-white px-3 py-2 text-sm font-semibold text-[#0A5C8C] shadow-sm transition-colors hover:border-[#0A5C8C] hover:bg-[#EDF5FA] hover:text-[#073B5C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0A5C8C] focus-visible:ring-offset-2'
      }
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="h-5 w-5 shrink-0"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M12 3.5 5 6v5.2c0 4.4 2.9 7.6 7 9.3 4.1-1.7 7-4.9 7-9.3V6l-7-2.5Z" />
        <path d="m9.2 11.8 2 2 3.6-3.8" />
      </svg>
      <span>Đổi mật khẩu</span>
    </Link>
  );
}

// Vòng 13, slice S1: thanh trạng thái cuối trang (chân trang) xanh
// biển + trắng nghiêm túc kiểu khung quản trị HIS/EMR — tên cổng,
// mục đang xem, nhắc kiểm tra mã/tên trước khi lưu, chấm trạng thái
// phiên kèm chữ; danh mục điều hướng điện thoại tự đóng sau khi
// chuyển trang để nội dung không bị đẩy xuống. Không đổi menu,
// đường dẫn hay logic phiên. Quy trình sáu bước ghi ở
// docs/round13-s1-workflow.md (senior tự phê duyệt).
// dot-3422 (slice 6 vòng 12): khả năng tiếp cận khung — liên kết
// bỏ qua điều hướng và liên kết đường dẫn phân cấp đạt vùng bấm
// 44px, thương hiệu bấm về trang chủ kèm nhãn đọc màn hình, nhãn
// điều hướng nhanh 12px; không đổi menu/route/logic phiên.
// dot-3396 (slice 3/6 vòng 9): nâng tiếp premium ocean nhìn thấy
// được — nhãn nhóm có huy hiệu số mục thật, mục điều hướng có chấm
// trạng thái + dấu ›, thanh điều hướng nhanh điện thoại có biểu
// tượng nét SVG kèm chữ (không dùng màu đơn độc), thẻ phiên có
// vòng chữ cái đầu của mã người dùng, thanh trên cùng có thẻ người
// dùng dạng viên thuốc; không đổi menu/route/logic phiên.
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

/**
 * Điều hướng nhanh cố định dưới cùng trên điện thoại (dot-3357).
 * dot-3396: thêm biểu tượng nét SVG trang trí (aria-hidden, chữ vẫn
 * là nhãn chính) theo mẫu thanh điều hướng dưới của ứng dụng
 * HIS/EMR trên điện thoại — quét nhanh bằng hình, vẫn đọc được chữ.
 */
const BOTTOM_NAV: { href: string; label: string; paths: string[] }[] = [
  { href: '/', label: 'Trang chủ', paths: ['M3 10.5 12 3l9 7.5', 'M5.5 9v11h13V9', 'M9.5 20v-5.5h5V20'] },
  { href: '/tu-dien', label: 'Từ điển', paths: ['M5 3.5h13.5v17H5z', 'M9 3.5v17', 'M12.5 8h3.5M12.5 12h3.5'] },
  { href: '/co-so', label: 'Cơ sở', paths: ['M6 20.5v-16h12v16', 'M3.5 20.5h17', 'M10 8.5h4M10 12.5h4M10 16.5h4'] },
  { href: '/du-lieu-co-ban/chan-doan', label: 'Chẩn đoán', paths: ['M3 12h4l2.5-7 4 14 2.5-7H21'] },
  { href: '/quan-tri/nguoi-dung', label: 'Người dùng', paths: ['M12 4a3.8 3.8 0 1 1 0 7.6A3.8 3.8 0 0 1 12 4', 'M4.5 20.5c.8-3.8 3.8-5.7 7.5-5.7s6.7 1.9 7.5 5.7'] },
];

export function Shell({ userCode, children }: { userCode: string; children: ReactNode }) {
  const pathname = usePathname();
  // Danh mục điều hướng điện thoại: tự đóng khi đường dẫn đổi, nếu
  // không mục mở/đóng giữ nguyên trạng thái mở sau khi chuyển trang
  // và đẩy nội dung chính xuống dưới 34 mục điều hướng.
  const navDetailsRef = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    if (navDetailsRef.current) navDetailsRef.current.open = false;
  }, [pathname]);
  // Breadcrumb gọn: khớp đúng route trước, không có thì khớp tiền tố dài
  // nhất (trang chi tiết theo mã nằm dưới mục danh mục của nó).
  const flat = NAV.flatMap((g) => g.items.map((item) => ({ group: g.group, ...item })));
  const current =
    flat.find((i) => i.href === pathname) ??
    flat
      .filter((i) => i.href !== '/' && pathname.startsWith(`${i.href}/`))
      .sort((a, b) => b.href.length - a.href.length)[0];
  const isHome = pathname === '/';
  const showChangePassword = shellChangePasswordLinkVisible(userCode, pathname);

  const renderNav = () => (
    <>
      {NAV.map((g) => (
        <div key={g.group}>
          <p className="his-nav-group px-3 pb-1 text-xs font-semibold uppercase tracking-wide text-[#9CCFE8]">
            <span className="min-w-0 break-words">{g.group}</span>
            <span className="shrink-0 rounded-full bg-white/10 px-2 py-0.5 text-[11px] font-bold normal-case tracking-normal text-[#EAF4FA]">
              {g.items.length} mục
            </span>
          </p>
          <div className="flex flex-col gap-1">
            {g.items.map((item) => {
              const active = current?.href === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  prefetch={false}
                  aria-current={active ? 'page' : undefined}
                  className={`flex min-h-[44px] min-w-0 items-center gap-2.5 break-words rounded-lg px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#073B5C] ${
                    active
                      ? 'bg-[#0A5C8C] font-semibold text-white shadow-[inset_4px_0_0_#1283C3]'
                      : 'text-[#EAF4FA] hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`h-1.5 w-1.5 shrink-0 rounded-full ${active ? 'bg-white' : 'bg-[#7FC3E6]'}`}
                  />
                  <span className="min-w-0 flex-1 break-words">{item.label}</span>
                  {/* Vòng 19 S3b: mục đang xem có huy hiệu chữ trắng
                      trên nền ocean đậm — nhận biết bằng chữ, không
                      chỉ bằng màu/chấm; aria-current giữ nguyên. */}
                  {active ? (
                    <span className="shrink-0 rounded-full bg-white px-2 py-0.5 text-[11px] font-extrabold leading-tight text-[#073B5C]">
                      Đang xem
                    </span>
                  ) : (
                    <span aria-hidden="true" className="shrink-0 text-base leading-none text-[#9CCFE8]">
                      ›
                    </span>
                  )}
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
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:flex focus:min-h-[44px] focus:items-center focus:rounded-lg focus:bg-[#073B5C] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white focus:shadow-lg focus:outline-none focus:ring-2 focus:ring-[#1283C3] focus:ring-offset-2"
      >
        Bỏ qua điều hướng — tới nội dung chính
      </a>
      <aside className="his-sidebar max-w-full shrink-0 bg-gradient-to-b from-[#073B5C] to-[#0A4D73] text-white lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-72 lg:flex-col lg:overflow-y-auto">
        <div className="his-brand relative border-b border-white/10">
          <Link
            prefetch={false}
            href="/"
            aria-label="Viet HIS — Base Web, về trang chủ"
            className="flex min-h-[44px] min-w-0 items-center gap-3 px-4 py-4 transition-colors hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white"
            >
            <span
              aria-hidden="true"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-base font-extrabold tracking-tight text-[#073B5C] shadow-md ring-2 ring-white/30"
            >
              VH
            </span>
            <span className="min-w-0 flex-1">
              <span title="Viet HIS — Base Web" className="block break-words text-lg font-bold leading-tight text-white">Viet HIS — Base Web</span>
              <span className="mt-0.5 block break-words text-xs text-[#C2DCEC]">Quản trị dữ liệu cơ sở</span>
              <span className="mt-2 hidden w-fit rounded-full border border-white/25 bg-white/10 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-[#EAF4FA] sm:inline-flex">
                Cổng quản trị
              </span>
            </span>
          </Link>
        </div>
        {/* Điện thoại: menu đầy đủ thu trong mục mở/đóng để nội dung
            không bị đẩy xuống sau 34 mục; lối tắt thường dùng ở
            thanh điều hướng nhanh dưới cùng. */}
        <details ref={navDetailsRef} className="his-nav-details px-2 pb-3 lg:hidden">
          <summary className="flex min-h-[44px] cursor-pointer items-center justify-between gap-3 rounded-lg bg-white/10 px-3 py-2 text-sm font-semibold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#073B5C]">
            <span className="min-w-0 break-words">Danh mục điều hướng</span>
            <span className="flex shrink-0 items-center gap-2">
              <span className="rounded-full bg-white/15 px-2 py-0.5 text-[11px] font-bold text-[#EAF4FA]">{flat.length} mục</span>
              <span aria-hidden="true" className="his-nav-chevron text-base leading-none text-[#9CCFE8]">
                ▾
              </span>
            </span>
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
            <p className="mt-2 flex items-center gap-2.5 text-sm text-[#C2DCEC]">
              <span
                aria-hidden="true"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-xs font-extrabold uppercase text-[#073B5C]"
              >
                {(userCode.trim().slice(0, 2) || 'VH').toUpperCase()}
              </span>
              <span className="min-w-0 break-all">
                Đã đăng nhập: <strong className="text-white">{userCode}</strong>
              </span>
            </p>
            <p className="mt-2 text-xs leading-relaxed text-[#C2DCEC]">
              Kiểm tra mã, tên và trạng thái hiệu lực trước khi lưu thay đổi.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {showChangePassword ? <ChangePasswordLink variant="sidebar" /> : null}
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
                  <Link prefetch={false} href="/" className="inline-flex min-h-[44px] items-center rounded-lg px-2 font-medium text-[#0A5C8C] hover:bg-[#EDF5FA] hover:text-[#073B5C] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0A5C8C] focus-visible:ring-offset-2">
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
                  <li aria-current="page" title={current.label} className="min-w-0 truncate font-semibold text-[#073B5C]">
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
            <p className="hidden items-center gap-2 rounded-full border border-[#D7E6EF] bg-white px-3 py-1.5 text-sm text-[#476274] shadow-sm md:flex">
              <span
                aria-hidden="true"
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#0A5C8C] text-[10px] font-extrabold uppercase text-white"
              >
                {(userCode.trim().slice(0, 2) || 'VH').toUpperCase()}
              </span>
              <span className="min-w-0 break-all">
                Đã đăng nhập: <strong className="text-[#102A3C]">{userCode}</strong>
              </span>
            </p>
            <div className="flex flex-wrap gap-2 lg:hidden">
              {showChangePassword ? <ChangePasswordLink variant="topbar" /> : null}
              <LogoutButton />
            </div>
          </div>
        </header>
        <main id="base-web-main-content" tabIndex={-1} className="his-main mx-auto w-full min-w-0 max-w-[1600px] flex-1 overflow-x-clip px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
        {/* Thanh trạng thái cuối trang: neo ngữ cảnh cổng quản trị,
            mục đang xem và nhắc nghiệp vụ trước khi lưu; trên điện
            thoại có đệm dưới tránh thanh điều hướng nhanh che mất
            (lớp vòng 13 trong globals.css). */}
        <footer aria-label="Thông tin cổng quản trị" className="his-footer px-4 py-4 text-sm text-[#476274] sm:px-6 lg:px-8">
          <div className="mx-auto flex w-full min-w-0 max-w-[1600px] flex-wrap items-center gap-x-5 gap-y-2">
            <p className="min-w-0 break-words">
              <strong className="font-bold text-[#073B5C]">Viet HIS — Base Web</strong>
              {' · '}Quản trị dữ liệu cơ sở toàn viện
            </p>
            <p className="min-w-0 break-words">
              Đang xem: <strong className="font-semibold text-[#073B5C]">{current?.label ?? 'Trang chủ'}</strong>
              {current ? <span className="text-[#476274]"> ({current.group})</span> : null}
            </p>
            <p className="flex min-w-0 items-center gap-2 break-words">
              <span aria-hidden="true" className="his-status-dot" />
              Phiên đăng nhập đang hoạt động
            </p>
            <p className="min-w-0 break-words lg:ml-auto">
              Dữ liệu hiển thị lấy từ hệ thống gốc — kiểm tra mã và tên trước khi lưu thay đổi.
            </p>
            <a
              href="#base-web-main-content"
              className="inline-flex min-h-[44px] shrink-0 items-center rounded-lg px-2 font-semibold text-[#0A5C8C] underline decoration-[#1283C3] decoration-2 underline-offset-4 hover:text-[#073B5C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0A5C8C] focus-visible:ring-offset-2"
            >
              Về đầu nội dung
            </a>
          </div>
        </footer>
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
                  <span
                    aria-hidden="true"
                    className={`flex items-center justify-center rounded-full px-3 py-0.5 ${active ? 'bg-[#DCEEF7] text-[#073B5C]' : 'text-[#476274]'}`}
                  >
                    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                      {item.paths.map((d) => (
                        <path key={d} d={d} />
                      ))}
                    </svg>
                  </span>
                  <span className="min-w-0 break-words">{item.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
