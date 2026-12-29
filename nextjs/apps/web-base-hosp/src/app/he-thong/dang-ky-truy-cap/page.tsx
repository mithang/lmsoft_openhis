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
          (gradient xanh biển, eyebrow, chip tai khoan + pham vi), chi trinh bay. */}
      <header className="his-hero relative overflow-hidden">
        <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-20 h-48 w-48 rounded-full bg-[#9CC6DE]/20 blur-3xl" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-24 right-40 h-40 w-40 rounded-full bg-[#C7DFEE]/10 blur-3xl" />
        <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 hidden w-1/2 bg-[radial-gradient(circle_at_top_right,rgba(199,223,238,0.22),transparent_62%)] sm:block" />
        <div className="relative grid gap-5 lg:grid-cols-[minmax(0,1fr)_17rem] lg:items-end">
          <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#C7DFEE]">
            Hệ thống · Base HOSP
          </p>
          <h1 className="mt-1 text-[clamp(1.5rem,6vw,2rem)] font-extrabold leading-tight tracking-tight">
            Đăng ký truy cập
          </h1>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#F4F9FC] sm:text-[15px]">
            Đăng ký ứng dụng truy cập và khóa truy cập của hệ thống. Khóa truy cập là thông tin nhạy cảm — máy chủ không hiển thị hay sinh khóa giả. Dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <p className="inline-flex min-h-[44px] max-w-full flex-wrap items-center gap-x-2 gap-y-1 rounded-full bg-white/10 px-3 py-1.5 text-sm text-[#F4F9FC] ring-1 ring-white/25">
              Tài khoản hiện tại:{' '}
              <strong className="break-all text-white">{operator.userCode ?? operator.userName ?? ''}</strong>
            </p>
            <p className="inline-flex min-h-[44px] items-center rounded-full bg-[#9CC6DE]/15 px-3 py-1.5 text-sm font-medium text-[#F4F9FC] ring-1 ring-[#C7DFEE]/30">
              Khóa truy cập không hiển thị tại cổng mới
            </p>
          </div>
          </div>
          {/* dot-3315 premium đợt 4: thẻ kính tóm tắt phạm vi thật của màn hình trong hero. */}
          <aside aria-label="Tóm tắt phạm vi màn hình" className="min-w-0 rounded-2xl bg-white/10 p-4 shadow-lg shadow-[#04263B]/20 ring-1 ring-white/25 backdrop-blur-sm">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#C7DFEE]">Phạm vi màn hình</p>
            <ul className="mt-3 space-y-3">
              <li className="flex min-w-0 items-start gap-2.5"><span aria-hidden="true" className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#9CC6DE] ring-4 ring-[#9CC6DE]/20" /><span className="min-w-0"><span className="block text-[11px] font-bold uppercase tracking-[0.14em] text-[#C7DFEE]">Cấp quyền</span><span className="mt-0.5 block break-words text-sm font-semibold leading-snug text-white">Ba mức đăng ký</span></span></li>
              <li className="flex min-w-0 items-start gap-2.5"><span aria-hidden="true" className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#9CC6DE] ring-4 ring-[#9CC6DE]/20" /><span className="min-w-0"><span className="block text-[11px] font-bold uppercase tracking-[0.14em] text-[#C7DFEE]">Thời hạn ủy quyền</span><span className="mt-0.5 block break-words text-sm font-semibold leading-snug text-white">Bốn mức thời hạn</span></span></li>
              <li className="flex min-w-0 items-start gap-2.5"><span aria-hidden="true" className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#9CC6DE] ring-4 ring-[#9CC6DE]/20" /><span className="min-w-0"><span className="block text-[11px] font-bold uppercase tracking-[0.14em] text-[#C7DFEE]">Khóa truy cập</span><span className="mt-0.5 block break-words text-sm font-semibold leading-snug text-white">Không hiển thị tại cổng mới</span></span></li>
            </ul>
          </aside>
        </div>
      </header>

      {/* dot-3315 premium đợt 4: thẻ hướng dẫn thao tác thật của màn hình, chỉ trình bày. */}
      <section aria-label="Cách làm việc với đăng ký truy cập" className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <article className="group relative min-w-0 overflow-hidden rounded-2xl border border-[#E3F0F7] bg-gradient-to-b from-white to-[#F4F9FC]/70 p-4 pt-5 shadow-sm transition duration-200 before:absolute before:inset-x-0 before:top-0 before:h-1 before:bg-gradient-to-r before:from-[#0A4D73] before:via-[#1283C3] before:to-[#5FA8CF] hover:border-[#C7DFEE] hover:shadow-md motion-safe:hover:-translate-y-0.5 sm:p-5 sm:pt-6">
          <p aria-hidden="true" className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#0A5C8C] to-[#062F49] text-base font-extrabold text-white shadow-md shadow-[#062F49]/20 ring-1 ring-[#C7DFEE]">1</p>
          <h2 className="mt-3 text-base font-bold leading-snug text-slate-900">Xác định đúng ứng dụng</h2>
          <p className="mt-1 text-sm leading-relaxed text-slate-600">Tên đăng ký và mã phải khớp ứng dụng được cấp quyền truy cập hệ thống.</p>
        </article>
        <article className="group relative min-w-0 overflow-hidden rounded-2xl border border-[#E3F0F7] bg-gradient-to-b from-white to-[#F4F9FC]/70 p-4 pt-5 shadow-sm transition duration-200 before:absolute before:inset-x-0 before:top-0 before:h-1 before:bg-gradient-to-r before:from-[#0A4D73] before:via-[#1283C3] before:to-[#5FA8CF] hover:border-[#C7DFEE] hover:shadow-md motion-safe:hover:-translate-y-0.5 sm:p-5 sm:pt-6">
          <p aria-hidden="true" className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#0A5C8C] to-[#062F49] text-base font-extrabold text-white shadow-md shadow-[#062F49]/20 ring-1 ring-[#C7DFEE]">2</p>
          <h2 className="mt-3 text-base font-bold leading-snug text-slate-900">Chọn cấp quyền và thời hạn</h2>
          <p className="mt-1 text-sm leading-relaxed text-slate-600">Cấp quyền đi cùng thời hạn ủy quyền; chọn mức vừa đủ cho nhu cầu kết nối.</p>
        </article>
        <article className="group relative min-w-0 overflow-hidden rounded-2xl border border-[#E3F0F7] bg-gradient-to-b from-white to-[#F4F9FC]/70 p-4 pt-5 shadow-sm transition duration-200 before:absolute before:inset-x-0 before:top-0 before:h-1 before:bg-gradient-to-r before:from-[#0A4D73] before:via-[#1283C3] before:to-[#5FA8CF] hover:border-[#C7DFEE] hover:shadow-md motion-safe:hover:-translate-y-0.5 sm:p-5 sm:pt-6">
          <p aria-hidden="true" className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#0A5C8C] to-[#062F49] text-base font-extrabold text-white shadow-md shadow-[#062F49]/20 ring-1 ring-[#C7DFEE]">3</p>
          <h2 className="mt-3 text-base font-bold leading-snug text-slate-900">Không lộ khóa truy cập</h2>
          <p className="mt-1 text-sm leading-relaxed text-slate-600">Máy chủ không hiển thị hay sinh khóa giả tại cổng mới vì đây là thông tin nhạy cảm.</p>
        </article>
      </section>

      <BaseCrudClient config={{ title: "Đăng ký truy cập", keywordPlaceholder: 'Tên/Mã', description: "Đăng ký truy cập: đăng ký ứng dụng truy cập + khóa truy cập. Khóa truy cập là thông tin nhạy cảm — máy chủ không hiển thị hay sinh khóa giả. Dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc.", listAction: 'Registor_GetRegistorList', idField: 'Id', fields: [{ name: 'RegName', label: 'Tên', hideInForm: true }, { name: 'RegCode', label: 'Mã', hideInForm: true }, { name: 'AuthorizedLev', label: 'Cấp quyền', hideInForm: true, options: [{ value: '0', label: 'Đăng nhập mô phỏng' }, { value: '1', label: 'Đăng nhập ủy quyền' }, { value: '2', label: 'Đăng nhập bằng khẩu lệnh' }] }, { name: 'AuthorizedPeriod', label: 'Thời hạn ủy quyền', hideInForm: true, options: [{ value: '0', label: 'Hiệu lực vĩnh viễn' }, { value: '1', label: '1 tháng' }, { value: '2', label: 'Nửa năm' }, { value: '3', label: '1 năm' }] }, { name: 'Memo', label: 'Ghi chú', hideInForm: true }, { name: 'zt', label: 'Hiệu lực', hideInForm: true }, { name: 'CreatorCode', label: 'Người tạo', hideInForm: true }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }, { name: 'px', label: 'Thứ tự', hideInForm: true }, { name: 'RegName', label: 'Tên đăng ký', required: true, hideInTable: true, placeholder: 'Vui lòng nhập tên' }, { name: 'RegCode', label: 'Mã', required: true, hideInTable: true, placeholder: 'Vui lòng nhập mã' }, { name: 'AuthorizedLev', label: 'Cấp quyền', type: 'select', required: true, hideInTable: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '0', label: 'Đăng nhập mô phỏng' }, { value: '1', label: 'Truy cập bằng salt' }, { value: '2', label: 'Truy cập bằng token' }] }, { name: 'AuthorizedPeriod', label: 'Thời hạn ủy quyền', type: 'select', required: true, hideInTable: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '0', label: 'Dài hạn' }, { value: '1', label: 'Tháng' }, { value: '2', label: 'Nửa năm' }, { value: '3', label: 'Năm' }] }, { name: 'py', label: 'Mã đầu chữ', required: true, hideInTable: true, placeholder: '' }, { name: 'Memo', label: 'Ghi chú', hideInTable: true, placeholder: '' }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1', hideInTable: true, placeholder: '' }, { name: 'zt', label: 'Hiệu lực', hideInTable: true }], formAction: 'Registor_GetRegistorForm', submitAction: 'Registor_SubmitForm', note: "(lộ khóa truy cập API) không mở ở cổng mới — giữ chặn vì lý do an toàn." }} />
    </Shell>
  );
}
