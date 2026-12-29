import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';

// dot-2603 (review102 X-21): title riêng từng trang (WCAG 2.4.2),
// tên trang khớp h1/menu gốc + hậu tố portal như forbidden/page.tsx.
export const metadata: Metadata = {
  title: 'Hạng mục phí phục hồi | Base HOSP',
};

export const dynamic = 'force-dynamic';

/**
 * Hạng mục phí phục hồi (RehabChargeItem) — dot-147 Base parity: trang thật đọc/ghi qua BFF /api/base
 * ← BaseController trên HOSP.API (bọc controller gốc .NET Base), thay stub
 * MasterDataPage/BlockedPanel cũ. Không nút giả: action backend không phủ
 * thì không hiện (xem note trên trang nếu có).
 *
 * dot-2583 review95 (A174 Form): Index.cshtml gốc chỉ Tạo mới +
 * Sửa, không nút Xóa — bỏ deleteAction (trước hiện Xóa phá hủy
 * không có ở gốc; DeleteForm action gốc vẫn qua BFF/allowlist).
 * Một mảng fields dùng chung làm cột bảng lệch thứ tự Index gốc
 * (Tên/Mã/Phân loại/Mã đầu chữ/Phương thức tính phí/Hiệu lực/
 * Thời gian tạo/Thời gian sửa cuối/Thứ tự) và px/zt đảo so Form
 * gốc (Tổ chức phiên ép/Tên/Mã/Mã đầu chữ/Phương thức tính phí/
 * Phân loại/Thứ tự/Hiệu lực) — tách bản cột-only hideInForm giữ
 * thứ tự Index + bản form-only hideInTable đúng thứ tự Form
 * (required/optionsAction ở bản form, options nhãn ở bản cột
 * CollectionMethod). Input gốc không placeholder nên placeholder
 * rỗng thay nhãn trùng; select giữ ==Vui lòng chọn== gốc. Mã tự
 * sinh GetNewFieldUniqueValue + py tự suy toShouPin: residual
 * blocked/không thư viện pinyin, nhập tay như hiện tại.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      {/* dot-3307 premium phụ: hero đầu trang như trang chủ/thông báo
          (gradient xanh biển, eyebrow nhóm, chip điểm chính thật của màn),
          thay h1 trần; chỉ trình bày, config/API giữ nguyên. */}
      <header className="his-hero relative overflow-hidden">
        <div aria-hidden="true" className="his-hero-shade" />
        <div aria-hidden="true" className="his-hero-rings -right-20 -top-24 h-56 w-56" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-24 right-40 h-40 w-40 rounded-full bg-[#C7DFEE]/10 blur-3xl" />
        <div className="relative grid gap-5 lg:grid-cols-[minmax(0,1fr)_17rem] lg:items-end">
          <div className="min-w-0">
            <p className="his-eyebrow-pill"><span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#9CC6DE]" />
              Phục hồi chức năng · Base HOSP
            </p>
            <h1 className="mt-3 text-[clamp(1.5rem,6vw,2rem)] font-extrabold leading-tight tracking-tight text-white drop-shadow-sm">
              Hạng mục phí phục hồi
            </h1>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#F4F9FC] sm:text-[15px]">
              Hạng mục thu phí phục hồi chức năng theo phân loại phí, tính theo số lần dịch vụ hoặc theo thời lượng, đúng thao tác tạo mới và sửa của màn gốc.
            </p>
            <ul aria-label="Điểm chính của màn Hạng mục phí phục hồi" className="mt-4 flex flex-wrap gap-2">
              <li className="his-chip-glass inline-flex min-h-[36px] items-center rounded-full bg-white/10 px-3 py-1 text-[13px] font-semibold text-[#F4F9FC] ring-1 ring-white/25">Theo phân loại phí</li>
              <li className="his-chip-glass inline-flex min-h-[36px] items-center rounded-full bg-white/10 px-3 py-1 text-[13px] font-semibold text-[#F4F9FC] ring-1 ring-white/25">Số lần dịch vụ</li>
              <li className="his-chip-glass inline-flex min-h-[36px] items-center rounded-full bg-white/10 px-3 py-1 text-[13px] font-semibold text-[#F4F9FC] ring-1 ring-white/25">Theo thời lượng</li>
              <li className="his-chip-glass inline-flex min-h-[36px] items-center rounded-full bg-white/10 px-3 py-1 text-[13px] font-semibold text-[#F4F9FC] ring-1 ring-white/25">Dữ liệu thật qua API gốc</li>
            </ul>
          </div>
          {/* dot-3321 premium đợt 5: thẻ kính phạm vi thật của màn. */}
          <aside aria-label="Tóm tắt phạm vi màn hình" className="min-w-0 rounded-2xl bg-white/10 p-4 shadow-lg shadow-[#04263B]/20 ring-1 ring-white/25 backdrop-blur-sm">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#C7DFEE]">Phạm vi màn hình</p>
            <ul className="mt-3 space-y-3">
              <li className="flex min-w-0 items-start gap-2.5"><span aria-hidden="true" className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#9CC6DE] ring-4 ring-[#9CC6DE]/20" /><span className="min-w-0"><span className="block text-[11px] font-bold uppercase tracking-[0.14em] text-[#C7DFEE]">Phân loại</span><span className="mt-0.5 block break-words text-sm font-semibold leading-snug text-white">Theo phân loại phí phục hồi</span></span></li>
              <li className="flex min-w-0 items-start gap-2.5"><span aria-hidden="true" className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#9CC6DE] ring-4 ring-[#9CC6DE]/20" /><span className="min-w-0"><span className="block text-[11px] font-bold uppercase tracking-[0.14em] text-[#C7DFEE]">Cách tính</span><span className="mt-0.5 block break-words text-sm font-semibold leading-snug text-white">Số lần dịch vụ hoặc thời lượng</span></span></li>
              <li className="flex min-w-0 items-start gap-2.5"><span aria-hidden="true" className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#9CC6DE] ring-4 ring-[#9CC6DE]/20" /><span className="min-w-0"><span className="block text-[11px] font-bold uppercase tracking-[0.14em] text-[#C7DFEE]">Thao tác</span><span className="mt-0.5 block break-words text-sm font-semibold leading-snug text-white">Tạo mới và sửa như màn gốc</span></span></li>
            </ul>
          </aside>
        </div>
      </header>

      {/* dot-3321 premium đợt 5: thẻ hướng dẫn thao tác thật của màn. */}
      <section aria-label="Cách làm việc với hạng mục phí phục hồi" className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <article className="group relative min-w-0 overflow-hidden rounded-2xl border border-[#E3F0F7] bg-gradient-to-b from-white to-[#F4F9FC]/70 p-4 shadow-sm transition duration-200 hover:border-[#C7DFEE] hover:shadow-md motion-safe:hover:-translate-y-0.5 sm:p-5">
          <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#0A4D73] via-[#1283C3] to-[#5FA8CF]" />
          <p aria-hidden="true" className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#0A5C8C] to-[#062F49] text-base font-extrabold text-white shadow-md shadow-[#062F49]/20 ring-1 ring-[#C7DFEE]">1</p>
          <h2 className="mt-3 text-base font-bold leading-snug text-slate-900">Chọn phân loại trước</h2>
          <p className="mt-1 text-sm leading-relaxed text-slate-600">Hạng mục thuộc một phân loại phí; tạo phân loại trước nếu chưa có.</p>
        </article>
        <article className="group relative min-w-0 overflow-hidden rounded-2xl border border-[#E3F0F7] bg-gradient-to-b from-white to-[#F4F9FC]/70 p-4 shadow-sm transition duration-200 hover:border-[#C7DFEE] hover:shadow-md motion-safe:hover:-translate-y-0.5 sm:p-5">
          <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#0A4D73] via-[#1283C3] to-[#5FA8CF]" />
          <p aria-hidden="true" className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#0A5C8C] to-[#062F49] text-base font-extrabold text-white shadow-md shadow-[#062F49]/20 ring-1 ring-[#C7DFEE]">2</p>
          <h2 className="mt-3 text-base font-bold leading-snug text-slate-900">Chọn phương thức tính phí</h2>
          <p className="mt-1 text-sm leading-relaxed text-slate-600">Tính theo số lần dịch vụ hoặc theo thời lượng, đúng cách thu của hạng mục.</p>
        </article>
        <article className="group relative min-w-0 overflow-hidden rounded-2xl border border-[#E3F0F7] bg-gradient-to-b from-white to-[#F4F9FC]/70 p-4 shadow-sm transition duration-200 hover:border-[#C7DFEE] hover:shadow-md motion-safe:hover:-translate-y-0.5 sm:p-5">
          <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#0A4D73] via-[#1283C3] to-[#5FA8CF]" />
          <p aria-hidden="true" className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#0A5C8C] to-[#062F49] text-base font-extrabold text-white shadow-md shadow-[#062F49]/20 ring-1 ring-[#C7DFEE]">3</p>
          <h2 className="mt-3 text-base font-bold leading-snug text-slate-900">Không xóa hạng mục</h2>
          <p className="mt-1 text-sm leading-relaxed text-slate-600">Màn gốc chỉ tạo mới và sửa; hạng mục không dùng nữa thì tắt hiệu lực.</p>
        </article>
      </section>
      <BaseCrudClient config={{ title: "Hạng mục phí phục hồi", keywordPlaceholder: 'Tên/Mã/Mã đầu chữ', description: "Hạng mục phí phục hồi: danh mục hạng mục thu phí phục hồi chức năng theo phân loại phí. Dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc.", listAction: 'RehabChargeItem_GetRehabChargeItemList', idField: 'sfxmId', fields: [{ name: 'Name', label: 'Tên', hideInForm: true }, { name: 'Code', label: 'Mã', hideInForm: true }, { name: 'sfflName', label: 'Phân loại', hideInForm: true }, { name: 'py', label: 'Mã đầu chữ', hideInForm: true }, { name: 'CollectionMethod', label: 'Phương thức tính phí', hideInForm: true, options: [{ value: '1', label: 'Số lần dịch vụ' }, { value: '2', label: 'Thời lượng' }] }, { name: 'zt', label: 'Hiệu lực', hideInForm: true }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }, { name: 'px', label: 'Thứ tự', hideInForm: true }, { name: 'Name', label: 'Tên', required: true, hideInTable: true, placeholder: '' }, { name: 'Code', label: 'Mã', required: true, hideInTable: true, placeholder: '' }, { name: 'py', label: 'Mã đầu chữ', required: true, hideInTable: true, placeholder: '' }, { name: 'CollectionMethod', label: 'Phương thức tính phí', type: 'select', required: true, hideInTable: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '1', label: 'Số lần dịch vụ' }, { value: '2', label: 'Thời lượng' }] }, { name: 'sfflCode', label: 'Phân loại', type: 'select', required: true, hideInTable: true, optionsAction: 'RehabChargeItem_GetsfflBindSelect' }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1', hideInTable: true, placeholder: '' }, { name: 'zt', label: 'Hiệu lực', hideInTable: true }], formAction: 'RehabChargeItem_GetFormJson', submitAction: 'RehabChargeItem_SubmitForm' }} />
    </Shell>
  );
}
