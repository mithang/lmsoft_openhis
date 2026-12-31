'use client';

import {
  useEffect,
  useRef,
  type FocusEvent as ReactFocusEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent,
  type ReactNode,
  type SyntheticEvent,
} from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LogoutButton } from './LogoutButton';

// Vòng 35 S1 web-base-web: áp MẪU 3 người dùng đã chọn cho
// web-base-hosp (thanh trên xanh biển đậm phẳng #003087, menu NGANG
// trắng ngay dưới, KHÔNG thanh bên, trắng trong nghiêm túc, nội
// dung FULL màn hình không max-width gom giữa, cấm gradient/thẻ
// nhiều màu/chip màu mè) vào khung Base Web, tham chiếu
// web-base-hosp Shell.tsx ở cf14fefbf. Giữ nguyên mọi chức năng:
// menu tĩnh đủ mục như cũ, breadcrumb, mã người dùng của phiên,
// đổi mật khẩu tự nguyện vòng 29, đăng xuất + về trang chủ SSO
// trong LogoutButton, thanh điều hướng nhanh điện thoại, chân
// trang trạng thái. Chỉ đổi bố cục/màu khung.
// Vòng 36 S2 web-base-web: rà soát lại mẫu 3 trên khung vòng 35.
// Defect thật đã sửa: (1) mở một nhóm menu ngang không đóng các
// nhóm còn lại nên nhiều danh mục thả xuống chồng nhau che nội
// dung; (2) bấm ra ngoài menu hoặc nhấn phím Escape không đóng
// danh mục đang mở; (3) danh mục thả xuống chỉ có chiều rộng tối
// thiểu, nhãn dài làm khung phình quá mép phải màn hình. Nay mỗi
// lần chỉ mở một nhóm, bấm ngoài/Escape đóng hết, khung thả xuống
// rộng cố định và không vượt quá chiều ngang màn hình. Giữ nguyên
// menu/chức năng/phiên, thanh trên xanh biển đậm phẳng, menu
// ngang, không thanh bên, nội dung full màn hình, không gradient.
// Vòng 40 S1 web-base-web: rà soát lại mẫu 3 trên khung vòng
// 35/36. Defect thật đã sửa: (1) danh mục thả xuống của nhóm cuối
// menu ngang neo mép trái mục cha, ở bề rộng máy tính vừa (khoảng
// 1024px) khung rộng 320px vượt mép phải màn hình và bị cắt mất
// phần chữ — nay đo thật khi mở, tràn mép phải thì lật neo sang
// mép phải mục cha, đổi kích thước cửa sổ thì đo lại; (2) cuộn
// hết danh mục thả xuống/menu điện thoại thì cuộn lan sang trang
// phía sau — nay chặn cuộn lan trong chính danh mục; (3) xoay
// máy/đổi kích thước qua ngưỡng máy tính-điện thoại khi menu đang
// mở để lại trạng thái mở của menu đã bị ẩn, quay lại bề rộng cũ
// menu tự bật ra che nội dung — nay đóng hết khi qua ngưỡng. Giữ
// nguyên menu/chức năng/phiên, thanh trên xanh biển đậm phẳng,
// menu ngang, không thanh bên, nội dung full màn hình.
// Vòng 43 S2 web-base-web: rà soát lại khung mẫu 3 (thanh trên
// xanh biển đậm phẳng, menu ngang không thanh bên, nội dung full
// màn hình, trắng nghiêm túc). Defect thật đã sửa: trang đổi mật
// khẩu dùng Shell nhưng không nằm trong menu tĩnh, nên đường dẫn
// phân cấp thiếu mục hiện tại và chân trang ghi sai "Đang xem:
// Trang chủ"; đồng thời danh mục điện thoại đóng không cho biết
// mục đang xem như nhóm đang chọn trên máy tính. Nay trang tài
// khoản có mục đường dẫn riêng, chân trang ghi đúng tên trang
// (route lạ ghi "Trang hiện tại", không gán thành Trang chủ) và
// nút mở danh mục điện thoại hiện rõ "Đang xem: ..." có dấu.
// Vòng 52 S2 web-base-web: rà a11y khung Shell (mẫu 3 trắng
// trong nghiêm túc). Defect thật đã sửa: (1) hai landmark điều
// hướng chính máy tính/điện thoại trùng một aria-label nên danh
// sách landmark không phân biệt được; (2) nhóm menu đang xem chỉ
// đậm/gạch chân bằng mắt, trình đọc màn hình không biết nhóm hiện
// tại; (3) bàn phím chỉ có Tab/Escape — danh mục thả xuống không
// đi bằng phím mũi tên/Home/End như menu ngang hệ thống bệnh viện
// thật, và Tab qua khỏi thanh menu vẫn để danh mục mở che nội
// dung; (4) landmark banner/main/contentinfo chưa khai tường
// minh/tên. Nay nhãn điện thoại riêng, nhóm đang xem có chữ ẩn
// cho trình đọc màn hình, mũi tên dọc/ngang + Home/End điều hướng
// menu, tiêu điểm rời thanh menu thì đóng danh mục, landmark khai
// rõ. Giữ nguyên menu/chức năng/phiên, không đổi màu/bố cục.
// Vòng 29 S1: lối vào tự nguyện trang đổi mật khẩu (/doi-mat-khau)
// chỉ hiện khi Shell phục vụ phiên đã đăng nhập có danh tính và
// không ở chính trang đổi mật khẩu; phiên hạn chế
// MustChangePassword không thấy Shell, chưa đăng nhập về /login.
export const SHELL_CHANGE_PASSWORD_HREF = '/doi-mat-khau';

export function shellChangePasswordLinkVisible(
  userCode: string,
  pathname: string,
): boolean {
  return userCode.trim() !== '' && pathname !== SHELL_CHANGE_PASSWORD_HREF;
}

// Vòng 43 S2: trang đổi mật khẩu có Shell nhưng cố ý không nằm
// trong menu tĩnh, vẫn cần tên nhóm/mục đúng cho đường dẫn phân
// cấp, chân trang và nhãn mục đang xem trên điện thoại.
export function shellAccountPageCrumb(
  pathname: string,
): { group: string; label: string } | null {
  return pathname === SHELL_CHANGE_PASSWORD_HREF
    ? { group: 'Tài khoản', label: 'Đổi mật khẩu' }
    : null;
}

// Vòng 40 S1: danh mục thả xuống menu ngang cần lật neo sang mép
// phải mục cha khi mép phải của nó vượt quá chiều ngang cửa sổ
// trừ đệm an toàn 16px (đệm ngang của nội dung chính).
export function shellDropdownNeedsFlip(
  dropdownRight: number,
  viewportWidth: number,
): boolean {
  return dropdownRight > viewportWidth - 16;
}

// Vòng 52 S2: chỉ số đích khi đi menu bằng bàn phím. Dọc
// (ArrowDown/ArrowUp trong danh mục thả xuống), ngang
// (ArrowLeft/ArrowRight giữa các nhóm menu ngang), Home/End về
// đầu/cuối; vòng quanh hai đầu như menubar chuẩn. Phím khác hoặc
// danh sách rỗng trả null để không chặn phím mặc định.
export function shellMenuKeyIndex(
  key: string,
  index: number,
  count: number,
  orientation: 'vertical' | 'horizontal',
): number | null {
  if (count <= 0 || index < 0 || index >= count) return null;
  const nextKey = orientation === 'vertical' ? 'ArrowDown' : 'ArrowRight';
  const prevKey = orientation === 'vertical' ? 'ArrowUp' : 'ArrowLeft';
  if (key === nextKey) return (index + 1) % count;
  if (key === prevKey) return (index - 1 + count) % count;
  if (key === 'Home') return 0;
  if (key === 'End') return count - 1;
  return null;
}

function resetShellDropdown(details: HTMLDetailsElement) {
  const dropdown = details.querySelector<HTMLElement>(':scope > ul');
  if (!dropdown) return;
  dropdown.style.left = '';
  dropdown.style.right = '';
}

// Đo vị trí thật sau khi danh mục mở: xóa neo lật cũ trước khi đo
// để bề rộng cửa sổ mới quyết định, lật sang mép phải mục cha khi
// tràn mép phải, và trả về neo trái nếu lật lại tràn mép trái.
function positionShellDropdown(details: HTMLDetailsElement) {
  const dropdown = details.querySelector<HTMLElement>(':scope > ul');
  if (!dropdown) return;
  resetShellDropdown(details);
  const rect = dropdown.getBoundingClientRect();
  if (rect.width === 0) return;
  if (!shellDropdownNeedsFlip(rect.right, window.innerWidth)) return;
  dropdown.style.left = 'auto';
  dropdown.style.right = '0';
  if (dropdown.getBoundingClientRect().left < 16) {
    resetShellDropdown(details);
  }
}

function ChangePasswordLink() {
  return (
    <Link
      prefetch={false}
      href={SHELL_CHANGE_PASSWORD_HREF}
      aria-label="Đổi mật khẩu của tài khoản đang đăng nhập"
      className="inline-flex min-h-[44px] items-center gap-2 rounded-sm border border-white bg-white px-3 py-2 text-sm font-semibold text-[#003087] transition-colors hover:bg-[#f0f4f5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffdd00] focus-visible:ring-offset-2 focus-visible:ring-offset-[#003087] focus-visible:forced-colors:!outline focus-visible:forced-colors:!outline-2 focus-visible:forced-colors:!outline-offset-2 focus-visible:forced-colors:!outline-[Highlight]"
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

/**
 * Shell portal Base Web — pattern admin console / quản trị hệ thống của SaaS
 * healthcare chuẩn (quản trị người dùng, tổ chức, vai trò, tham số hệ thống):
 * menu ngang điều hướng theo đúng menu TĨNH của bản .NET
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
 * menu ngang ở nhóm "Chức năng bổ sung" để đối chiếu đủ route inventory.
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
  // Mọi danh mục thả xuống (menu ngang máy tính + danh mục điện
  // thoại) tự đóng khi đường dẫn đổi, để nội dung không bị che và
  // trạng thái mở không giữ sang trang mới.
  const menubarRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    menubarRef.current
      ?.querySelectorAll('details[open]')
      .forEach((d) => {
        (d as HTMLDetailsElement).open = false;
        resetShellDropdown(d as HTMLDetailsElement);
      });
  }, [pathname]);
  // Vòng 36 S2: bấm ra ngoài thanh menu hoặc nhấn phím Escape thì
  // đóng mọi danh mục đang mở, như menu ngang của hệ thống bệnh
  // viện thật; không đóng khi bấm trong chính thanh menu.
  useEffect(() => {
    const closeAllMenus = () => {
      menubarRef.current
        ?.querySelectorAll('details[open]')
        .forEach((d) => {
          (d as HTMLDetailsElement).open = false;
          resetShellDropdown(d as HTMLDetailsElement);
        });
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      // Vòng 39 S5: tiêu điểm đang ở liên kết trong danh mục sắp
      // đóng thì phần tử bị ẩn và tiêu điểm rơi về body; trả tiêu
      // điểm về summary của chính danh mục đó. Tiêu điểm ngoài
      // danh mục không bị cướp.
      const active = document.activeElement;
      let summary: HTMLElement | null = null;
      menubarRef.current
        ?.querySelectorAll('details[open]')
        .forEach((d) => {
          if (active instanceof HTMLElement && d.contains(active)) {
            summary = d.querySelector<HTMLElement>('summary');
          }
          (d as HTMLDetailsElement).open = false;
        });
      (summary as HTMLElement | null)?.focus();
    };
    const onPointerDown = (event: PointerEvent) => {
      if (
        menubarRef.current &&
        !menubarRef.current.contains(event.target as Node)
      ) {
        closeAllMenus();
      }
    };
    // Vòng 40 S1: đổi kích thước cửa sổ khi danh mục đang mở thì
    // đo lại neo để không tràn mép phải; qua ngưỡng máy tính
    // (1024px, khớp lớp lg của menu ngang/menu điện thoại) thì
    // đóng hết, không để trạng thái mở của menu bị ẩn bật lại che
    // nội dung khi quay về bề rộng cũ.
    const onResize = () => {
      menubarRef.current
        ?.querySelectorAll('details[open]')
        .forEach((d) => positionShellDropdown(d as HTMLDetailsElement));
    };
    const desktopQuery = window.matchMedia('(min-width: 1024px)');
    const onBreakpointChange = () => closeAllMenus();
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('resize', onResize);
    desktopQuery.addEventListener('change', onBreakpointChange);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('resize', onResize);
      desktopQuery.removeEventListener('change', onBreakpointChange);
    };
  }, []);
  // Breadcrumb gọn: khớp đúng route trước, không có thì khớp tiền tố dài
  // nhất (trang chi tiết theo mã nằm dưới mục danh mục của nó).
  const flat = NAV.flatMap((g) => g.items.map((item) => ({ group: g.group, ...item })));
  const current =
    flat.find((i) => i.href === pathname) ??
    flat
      .filter((i) => i.href !== '/' && pathname.startsWith(`${i.href}/`))
      .sort((a, b) => b.href.length - a.href.length)[0];
  const isHome = pathname === '/';
  const crumb = current ?? shellAccountPageCrumb(pathname);
  const currentPageLabel =
    crumb?.label ?? (isHome ? 'Trang chủ' : 'Trang hiện tại');
  const showChangePassword = shellChangePasswordLinkVisible(userCode, pathname);

  // Bấm mục trong danh mục thả xuống thì đóng danh mục ngay, kể cả
  // khi bấm lại mục đang xem (đường dẫn không đổi nên hiệu ứng trên
  // không chạy).
  const closeMenu = (event: MouseEvent<HTMLElement>) => {
    const details = event.currentTarget.closest('details');
    if (details) details.open = false;
  };

  // Vòng 36 S2: mở một nhóm thì đóng mọi nhóm còn lại để các danh
  // mục thả xuống không chồng nhau; đóng một nhóm không làm gì thêm.
  const closeOtherMenus = (event: SyntheticEvent<HTMLDetailsElement>) => {
    const opened = event.currentTarget;
    if (!opened.open) return;
    menubarRef.current
      ?.querySelectorAll('details[open]')
      .forEach((d) => {
        if (d !== opened) (d as HTMLDetailsElement).open = false;
      });
    // Vòng 40 S1: nhóm cuối menu ngang ở bề rộng máy tính vừa dễ
    // tràn mép phải, đo và lật neo ngay khi mở.
    positionShellDropdown(opened);
  };

  // Vòng 52 S2: tiêu điểm rời hẳn thanh menu (Tab qua mục cuối
  // hoặc Shift+Tab ngược ra) thì đóng danh mục đang mở để không
  // che nội dung; relatedTarget rỗng (bấm chuột vào vùng không
  // nhận tiêu điểm, chuyển sang cửa sổ khác) giữ nguyên vì
  // pointerdown/Escape đã xử lý các trường hợp đó.
  const closeMenusOnFocusLeave = (event: ReactFocusEvent<HTMLDivElement>) => {
    const next = event.relatedTarget;
    if (next instanceof Node && !event.currentTarget.contains(next)) {
      event.currentTarget
        .querySelectorAll('details[open]')
        .forEach((d) => {
          (d as HTMLDetailsElement).open = false;
          resetShellDropdown(d as HTMLDetailsElement);
        });
    }
  };

  // Vòng 52 S2: phím mũi tên/Home/End trong thanh menu. Trên
  // summary nhóm máy tính: ArrowDown mở danh mục và đưa tiêu
  // điểm vào mục đầu, ArrowLeft/ArrowRight sang nhóm kề (đang mở
  // nhóm nào thì mở luôn nhóm đích). Trên liên kết trong danh mục
  // thả xuống/danh mục điện thoại: ArrowDown/ArrowUp/Home/End đi
  // giữa các liên kết của chính danh mục đó. Tab/Escape giữ
  // nguyên hành vi cũ.
  const onMenubarKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement;
    const summary = target.closest('summary');
    if (summary && summary.closest('.his-menu-details')) {
      const summaries = Array.from(
        event.currentTarget.querySelectorAll<HTMLElement>(
          '.his-menu-details > summary',
        ),
      );
      const index = summaries.indexOf(summary as HTMLElement);
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        const details = summary.closest('details') as HTMLDetailsElement;
        if (!details.open) details.open = true;
        const first = details.querySelector<HTMLElement>('ul a');
        requestAnimationFrame(() => first?.focus());
        return;
      }
      const nextIndex = shellMenuKeyIndex(
        event.key,
        index,
        summaries.length,
        'horizontal',
      );
      if (nextIndex === null) return;
      event.preventDefault();
      const wasOpen = (summary.closest('details') as HTMLDetailsElement).open;
      summaries[nextIndex].focus();
      if (wasOpen) {
        const nextDetails = summaries[nextIndex].closest(
          'details',
        ) as HTMLDetailsElement;
        if (!nextDetails.open) nextDetails.open = true;
      }
      return;
    }
    const link = target.closest('a');
    if (!link) return;
    const container =
      link.closest('.his-menu-details > ul') ??
      link.closest('.his-nav-details > nav');
    if (!container) return;
    const links = Array.from(container.querySelectorAll<HTMLElement>('a'));
    const nextIndex = shellMenuKeyIndex(
      event.key,
      links.indexOf(link as HTMLElement),
      links.length,
      'vertical',
    );
    if (nextIndex === null) return;
    event.preventDefault();
    links[nextIndex].focus();
  };

  const renderItem = (item: { href: string; label: string }) => {
    const active = current?.href === item.href;
    return (
      <Link
        key={item.href}
        href={item.href}
        prefetch={false}
        onClick={closeMenu}
        aria-current={active ? 'page' : undefined}
        className={`flex min-h-[44px] min-w-0 items-center gap-2 break-words px-4 py-2 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#003087] focus-visible:forced-colors:!outline focus-visible:forced-colors:!outline-2 focus-visible:forced-colors:!outline-offset-[-2px] focus-visible:forced-colors:!outline-[Highlight] ${
          active
            ? 'bg-[#003087] font-semibold text-white'
            : 'font-medium text-[#212b32] hover:bg-[#f0f4f5] hover:text-[#003087] hover:underline hover:underline-offset-4'
        }`}
      >
        <span className="min-w-0 flex-1 break-words">{item.label}</span>
        {active ? (
          <span className="shrink-0 text-sm font-bold uppercase tracking-wide">
            Đang xem
          </span>
        ) : null}
      </Link>
    );
  };

  return (
    <div className="his-shell flex min-h-screen w-full flex-col bg-[#f0f4f5] text-[#212b32]">
      {/* Bỏ qua điều hướng — tới thẳng nội dung chính (bàn phím / screen reader); vòng 91 S3: viền Highlight ở forced-colors vì ring/nền vàng bị hệ thống gỡ, 8 chuỗi focus-visible còn lại của Shell cùng bộ viền đó. */}
      <a
        href="#base-web-main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:flex focus:min-h-[44px] focus:min-w-[44px] focus:items-center focus:bg-[#ffdd00] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-[#212b32] focus:outline-none focus:ring-2 focus:ring-[#212b32] focus:forced-colors:!outline focus:forced-colors:!outline-2 focus:forced-colors:!outline-offset-2 focus:forced-colors:!outline-[Highlight]"
      >
        Bỏ qua điều hướng — tới nội dung chính
      </a>
      {/* Thanh trên xanh biển đậm phẳng một màu #003087, trải hết
          chiều ngang: thương hiệu bên trái, phiên + hành động phiên
          bên phải, xuống hàng gọn trên điện thoại. */}
      <header role="banner" className="his-topbar w-full bg-[#003087] text-white">
        <div className="flex w-full flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 pt-[max(0.75rem,env(safe-area-inset-top))] sm:px-6">
          <div className="his-brand relative min-w-0 flex-1">
            <Link
              prefetch={false}
              href="/"
              aria-label="Viet HIS — Base Web, về trang chủ"
              className="flex min-h-[44px] min-w-0 items-center gap-3 transition-colors hover:underline hover:underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white focus-visible:forced-colors:!outline focus-visible:forced-colors:!outline-2 focus-visible:forced-colors:!outline-offset-[-2px] focus-visible:forced-colors:!outline-[Highlight]"
            >
              <span
                aria-hidden="true"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-sm bg-white text-base font-extrabold tracking-tight text-[#003087]"
              >
                VH
              </span>
              <span className="min-w-0 flex-1">
                <span title="Viet HIS — Base Web" className="block break-words text-lg font-bold leading-tight text-white">Viet HIS — Base Web</span>
                <span className="mt-0.5 block break-words text-sm text-[#C2DCEC]">Quản trị dữ liệu cơ sở</span>
                <span className="mt-1 hidden w-fit text-sm font-bold uppercase tracking-wide text-[#EAF4FA] sm:inline-flex">Cổng quản trị</span>
              </span>
            </Link>
          </div>
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <p className="hidden min-w-0 items-center gap-2 px-2 text-sm text-white md:flex">
              <span aria-hidden="true" className="his-status-dot" />
              <span className="min-w-0 break-all">
                Đã đăng nhập: <strong className="font-semibold">{userCode}</strong>
              </span>
            </p>
            {showChangePassword ? <ChangePasswordLink /> : null}
            <LogoutButton />
          </div>
        </div>
      </header>
      {/* Menu NGANG trắng ngay dưới thanh trên, dính khi cuộn như
          thanh công cụ HIS thật. Máy tính: mỗi nhóm là một mục
          ngang thả xuống chứa đủ mục của nhóm. Điện thoại/máy tính
          bảng: một danh mục gọn mở ra liệt kê đủ nhóm/mục, cuộn
          trong khung nên không tràn ngang và không đẩy nội dung. */}
      <div ref={menubarRef} onKeyDown={onMenubarKeyDown} onBlur={closeMenusOnFocusLeave} className="his-menubar sticky top-0 z-30 w-full bg-white">
        <nav aria-label="Điều hướng chính Base Web" className="hidden w-full lg:block">
          <ul className="flex w-full flex-wrap items-stretch px-2 sm:px-4">
            {NAV.map((g) => {
              const groupActive = current?.group === g.group;
              return (
                <li key={g.group} className="relative">
                  <details className="his-menu-details" onToggle={closeOtherMenus}>
                    <summary
                      className={`flex min-h-[44px] cursor-pointer list-none items-center gap-2 px-4 py-2 text-[15px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#003087] focus-visible:forced-colors:!outline focus-visible:forced-colors:!outline-2 focus-visible:forced-colors:!outline-offset-[-2px] focus-visible:forced-colors:!outline-[Highlight] ${
                        groupActive
                          ? 'font-bold text-[#003087] shadow-[inset_0_-4px_0_#003087]'
                          : 'font-semibold text-[#212b32] hover:bg-[#f0f4f5] hover:text-[#003087]'
                      }`}
                    >
                      <span className="min-w-0 break-words">{g.group}</span>
                      {/* Vòng 89 S2 mẫu 3: một chữ ẩn duy nhất ở menu
                          máy tính; bản trùng trước đây chuyển sang
                          tiêu đề nhóm menu điện thoại bên dưới. */}
                      {groupActive ? (
                        <span className="sr-only">(nhóm đang xem)</span>
                      ) : null}
                      <span className="shrink-0 text-sm font-medium text-[#4c6272]">
                        {g.items.length} mục
                      </span>
                      <span aria-hidden="true" className="his-nav-chevron shrink-0 text-sm leading-none text-[#4c6272]">
                        ▾
                      </span>
                    </summary>
                    <ul className="absolute left-0 top-full z-40 max-h-[70vh] w-80 max-w-[calc(100vw-2rem)] overflow-y-auto overscroll-contain border border-[#d8dde0] bg-white py-2 shadow-lg">
                      {g.items.map((item) => (
                        <li key={item.href}>{renderItem(item)}</li>
                      ))}
                    </ul>
                  </details>
                </li>
              );
            })}
          </ul>
        </nav>
        <details className="his-nav-details px-2 lg:hidden">
          <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-3 px-3 py-2 text-sm font-semibold text-[#212b32] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#003087] focus-visible:forced-colors:!outline focus-visible:forced-colors:!outline-2 focus-visible:forced-colors:!outline-offset-[-2px] focus-visible:forced-colors:!outline-[Highlight]">
            <span className="min-w-0 flex-1">
              <span className="block break-words">Danh mục điều hướng</span>
              <span className="mt-0.5 block break-words text-sm font-semibold text-[#003087]">
                Đang xem: {currentPageLabel}
              </span>
            </span>
            <span className="flex shrink-0 items-center gap-2">
              <span className="text-sm font-medium text-[#4c6272]">{flat.length} mục</span>
              <span aria-hidden="true" className="his-nav-chevron text-base leading-none text-[#4c6272]">
                ▾
              </span>
            </span>
          </summary>
          <nav
            aria-label="Điều hướng chính Base Web trên điện thoại"
            className="max-h-[70vh] overflow-y-auto overscroll-contain border-t border-[#d8dde0] py-2"
          >
            {NAV.map((g) => (
              <div key={g.group} className="py-1">
                <p className="his-nav-group px-4 pb-1 pt-2 text-sm font-bold uppercase tracking-wide text-[#4c6272]">
                  {/* Vòng 89 S2 mẫu 3: nhóm đang xem ở menu điện
                      thoại cũng một xanh #003087 + chữ ẩn như menu
                      máy tính, không chỉ dựa vào mục con. */}
                  <span className={`min-w-0 break-words ${current?.group === g.group ? 'text-[#003087]' : ''}`}>{g.group}</span>
                  {current?.group === g.group ? (
                    <span className="sr-only">(nhóm đang xem)</span>
                  ) : null}
                  <span className="shrink-0 text-sm font-medium normal-case tracking-normal">
                    {g.items.length} mục
                  </span>
                </p>
                <div className="flex flex-col">{g.items.map((item) => renderItem(item))}</div>
              </div>
            ))}
          </nav>
        </details>
      </div>
      {/* Nội dung FULL màn hình: không max-width, không mx-auto gom
          giữa; chỉ đệm ngang 16px điện thoại / 24px máy tính. */}
      <main
        id="base-web-main-content"
        aria-label="Nội dung chính"
        tabIndex={-1}
        className="his-main w-full min-w-0 flex-1 overflow-x-clip px-4 py-4 sm:px-6 sm:py-6"
      >
        <nav aria-label="Đường dẫn phân cấp" className="mb-3 min-w-0 text-sm">
          <ol className="flex min-w-0 flex-wrap items-center gap-1.5">
            <li className="shrink-0">
              {isHome ? (
                <span aria-current="page" className="inline-flex min-h-[44px] items-center font-semibold text-[#212b32]">
                  Trang chủ
                </span>
              ) : (
                <Link
                  prefetch={false}
                  href="/"
                  className="inline-flex min-h-[44px] items-center font-medium text-[#003087] underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#003087] focus-visible:ring-offset-2 focus-visible:forced-colors:!outline focus-visible:forced-colors:!outline-2 focus-visible:forced-colors:!outline-offset-2 focus-visible:forced-colors:!outline-[Highlight]"
                >
                  Trang chủ
                </Link>
              )}
            </li>
            {!isHome && crumb ? (
              <>
                <li aria-hidden="true" className="shrink-0 text-[#4c6272]">
                  ›
                </li>
                <li className="hidden shrink-0 text-[#4c6272] sm:block">{crumb.group}</li>
                <li aria-hidden="true" className="hidden shrink-0 text-[#4c6272] sm:block">
                  ›
                </li>
                <li aria-current="page" title={crumb.label} className="min-w-0 break-words font-semibold text-[#212b32]">
                  {crumb.label}
                </li>
              </>
            ) : null}
          </ol>
        </nav>
        {children}
      </main>
      {/* Thanh trạng thái cuối trang: tên cổng, mục đang xem, trạng
          thái phiên kèm chữ, nhắc kiểm tra trước khi lưu; trải hết
          chiều ngang như nội dung, đệm dưới điện thoại tránh thanh
          điều hướng nhanh che mất (lớp vòng 35 trong globals.css). */}
      <footer role="contentinfo" aria-label="Thông tin cổng quản trị" className="his-footer w-full bg-white px-4 py-4 text-sm text-[#4c6272] sm:px-6">
        <div className="flex w-full min-w-0 flex-wrap items-center gap-x-5 gap-y-2">
          <p className="min-w-0 break-words">
            <strong className="font-bold text-[#003087]">Viet HIS — Base Web</strong>
            {' · '}Quản trị dữ liệu cơ sở toàn viện
          </p>
          <p className="min-w-0 break-words">
            Đang xem: <strong className="font-semibold text-[#212b32]">{currentPageLabel}</strong>
            {crumb ? <span> ({crumb.group})</span> : null}
          </p>
          <p className="flex min-w-0 items-center gap-2 break-words">
            <span aria-hidden="true" className="his-status-dot" />
            Phiên đăng nhập đang hoạt động
            <span className="break-all md:hidden">
              · <strong className="font-semibold text-[#212b32]">{userCode}</strong>
            </span>
          </p>
          <p className="min-w-0 break-words lg:ml-auto">
            Dữ liệu hiển thị lấy từ hệ thống gốc — kiểm tra mã, tên và trạng thái hiệu lực trước khi lưu thay đổi.
          </p>
          <a
            href="#base-web-main-content"
            className="inline-flex min-h-[44px] shrink-0 items-center font-semibold text-[#003087] underline underline-offset-4 hover:text-[#212b32] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#003087] focus-visible:ring-offset-2 focus-visible:forced-colors:!outline focus-visible:forced-colors:!outline-2 focus-visible:forced-colors:!outline-offset-2 focus-visible:forced-colors:!outline-[Highlight]"
          >
            Về đầu nội dung
          </a>
        </div>
      </footer>
      {/* Điều hướng nhanh điện thoại: cố định dưới cùng, nội dung và
          chân trang có đệm dưới tương ứng nên không che nội dung. */}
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
                  className={`flex min-h-[56px] min-w-0 flex-col items-center justify-center gap-0.5 break-words border-t-4 px-1 py-1.5 text-center text-sm leading-tight focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#003087] focus-visible:forced-colors:!outline focus-visible:forced-colors:!outline-2 focus-visible:forced-colors:!outline-offset-[-2px] focus-visible:forced-colors:!outline-[Highlight] ${
                    active
                      ? 'border-[#003087] bg-white font-bold text-[#003087]'
                      : 'border-transparent bg-white font-medium text-[#4c6272]'
                  }`}
                >
                  <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    {item.paths.map((d) => (
                      <path key={d} d={d} />
                    ))}
                  </svg>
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
