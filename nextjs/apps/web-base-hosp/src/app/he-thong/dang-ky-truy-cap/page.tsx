import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';

// dot-2603 (review102 X-21): title riêng từng trang (WCAG 2.4.2),
// tên trang khớp h1/menu gốc + hậu tố portal như forbidden/page.tsx.
export const metadata: Metadata = {
  title: 'Đăng ký truy cập | Base HOSP',
};

export const dynamic = 'force-dynamic';

/**
 * Đăng ký truy cập (API) (Registor) — dot-147 Base parity: trang thật đọc/ghi qua BFF /api/base
 * ← BaseController trên HOSP.API (bọc controller gốc .NET Base), thay stub
 * MasterDataPage/BlockedPanel cũ. Không nút giả: action backend không phủ
 * thì không hiện (xem note trên trang nếu có).
 *
 * dot-2587 review96 (A426 Index): một mảng fields dùng chung làm
 * cột bảng lệch Index.cshtml gốc (Areas/AccessManage: Tên/Mã/
 * Cấp quyền/Thời hạn ủy quyền/Ghi chú/Hiệu lực/audit/Thứ tự,
 * không cột py, px cuối) và nhãn cột lấy Description dropdown
 * Form thay formatter lưới gốc (Đăng nhập ủy quyền/khẩu lệnh,
 * Hiệu lực vĩnh viễn/1 tháng/1 năm). Tách bản cột-only
 * hideInForm đúng thứ tự + formatter Index, bản form-only
 * hideInTable đúng Form gốc (Tên đăng ký/Mã/Cấp quyền/Thời hạn
 * dropdown Description enum/Mã đầu chữ/Ghi chú/Thứ tự/Hiệu lực,
 * placeholder py/Memo/px rỗng như gốc). Nút Xóa Index gốc gọi
 * hàm không định nghĩa và API không có delete nên không hiện.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      {/* dot-3306 premium he thong/tu dien: hero dong bo trang chu/thong bao
          (gradient teal, eyebrow, chip tai khoan + pham vi), chi trinh bay. */}
      <header className="his-hero relative overflow-hidden">
        <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-20 h-48 w-48 rounded-full bg-teal-300/20 blur-3xl" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-24 right-40 h-40 w-40 rounded-full bg-cyan-200/10 blur-3xl" />
        <div className="relative">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-teal-200">
            Hệ thống · Base HOSP
          </p>
          <h1 className="mt-1 text-[clamp(1.5rem,6vw,2rem)] font-extrabold leading-tight tracking-tight">
            Đăng ký truy cập
          </h1>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-teal-50 sm:text-[15px]">
            Đăng ký ứng dụng truy cập và khóa truy cập của hệ thống. Khóa truy cập là thông tin nhạy cảm — máy chủ không hiển thị hay sinh khóa giả. Dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <p className="inline-flex min-h-[44px] max-w-full flex-wrap items-center gap-x-2 gap-y-1 rounded-full bg-white/10 px-3 py-1.5 text-sm text-teal-50 ring-1 ring-white/25">
              Tài khoản hiện tại:{' '}
              <strong className="break-all text-white">{operator.userCode ?? operator.userName ?? ''}</strong>
            </p>
            <p className="inline-flex min-h-[44px] items-center rounded-full bg-teal-300/15 px-3 py-1.5 text-sm font-medium text-teal-50 ring-1 ring-teal-200/30">
              Khóa truy cập không hiển thị tại cổng mới
            </p>
          </div>
        </div>
      </header>
      <BaseCrudClient config={{ title: "Đăng ký truy cập", keywordPlaceholder: 'Tên/Mã', description: "Đăng ký truy cập: đăng ký ứng dụng truy cập + khóa truy cập. Khóa truy cập là thông tin nhạy cảm — máy chủ không hiển thị hay sinh khóa giả. Dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc.", listAction: 'Registor_GetRegistorList', idField: 'Id', fields: [{ name: 'RegName', label: 'Tên', hideInForm: true }, { name: 'RegCode', label: 'Mã', hideInForm: true }, { name: 'AuthorizedLev', label: 'Cấp quyền', hideInForm: true, options: [{ value: '0', label: 'Đăng nhập mô phỏng' }, { value: '1', label: 'Đăng nhập ủy quyền' }, { value: '2', label: 'Đăng nhập bằng khẩu lệnh' }] }, { name: 'AuthorizedPeriod', label: 'Thời hạn ủy quyền', hideInForm: true, options: [{ value: '0', label: 'Hiệu lực vĩnh viễn' }, { value: '1', label: '1 tháng' }, { value: '2', label: 'Nửa năm' }, { value: '3', label: '1 năm' }] }, { name: 'Memo', label: 'Ghi chú', hideInForm: true }, { name: 'zt', label: 'Hiệu lực', hideInForm: true }, { name: 'CreatorCode', label: 'Người tạo', hideInForm: true }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }, { name: 'px', label: 'Thứ tự', hideInForm: true }, { name: 'RegName', label: 'Tên đăng ký', required: true, hideInTable: true, placeholder: 'Vui lòng nhập tên' }, { name: 'RegCode', label: 'Mã', required: true, hideInTable: true, placeholder: 'Vui lòng nhập mã' }, { name: 'AuthorizedLev', label: 'Cấp quyền', type: 'select', required: true, hideInTable: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '0', label: 'Đăng nhập mô phỏng' }, { value: '1', label: 'Truy cập bằng salt' }, { value: '2', label: 'Truy cập bằng token' }] }, { name: 'AuthorizedPeriod', label: 'Thời hạn ủy quyền', type: 'select', required: true, hideInTable: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '0', label: 'Dài hạn' }, { value: '1', label: 'Tháng' }, { value: '2', label: 'Nửa năm' }, { value: '3', label: 'Năm' }] }, { name: 'py', label: 'Mã đầu chữ', required: true, hideInTable: true, placeholder: '' }, { name: 'Memo', label: 'Ghi chú', hideInTable: true, placeholder: '' }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1', hideInTable: true, placeholder: '' }, { name: 'zt', label: 'Hiệu lực', hideInTable: true }], formAction: 'Registor_GetRegistorForm', submitAction: 'Registor_SubmitForm', note: "(lộ khóa truy cập API) không mở ở cổng mới — giữ chặn vì lý do an toàn." }} />
    </Shell>
  );
}
