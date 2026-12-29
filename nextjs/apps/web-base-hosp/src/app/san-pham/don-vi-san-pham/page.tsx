import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';
import { ProductUnitSelectClient } from './ProductUnitSelectClient';

// dot-2603 (review102 X-21): title riêng từng trang (WCAG 2.4.2),
// tên trang khớp h1/menu gốc + hậu tố portal như forbidden/page.tsx.
export const metadata: Metadata = {
  title: 'Đơn vị sản phẩm | Base HOSP',
};

export const dynamic = 'force-dynamic';

/**
 * Đơn vị sản phẩm (ProductUnit) — dot-147 Base parity: trang thật đọc/ghi qua BFF /api/base
 * ← BaseController trên HOSP.API (bọc controller gốc .NET Base), thay stub
 * MasterDataPage/BlockedPanel cũ. dot-2600 review101 X-02:
 * placeholder name "Vui lòng nhập tên" nguyên văn ProductUnit/Form
 * gốc, remark gốc không thuộc tính placeholder nên rỗng (keyword
 * Index "Tên" đã đúng). Không nút giả: action backend không phủ
 * thì không hiện (xem note trên trang nếu có).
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
              Danh mục sản phẩm · Base HOSP
            </p>
            <h1 className="mt-3 text-[clamp(1.5rem,6vw,2rem)] font-extrabold leading-tight tracking-tight text-white drop-shadow-sm">
              Đơn vị sản phẩm
            </h1>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#F4F9FC] sm:text-[15px]">
              Danh mục đơn vị tính của sản phẩm; panel đối chiếu bên dưới cho xem trước các đơn vị đang hiệu lực mà biểu mẫu sản phẩm gốc sẽ điền.
            </p>
            <ul aria-label="Điểm chính của màn Đơn vị sản phẩm" className="mt-4 flex flex-wrap gap-2">
              <li className="his-chip-glass inline-flex min-h-[36px] items-center rounded-full bg-white/10 px-3 py-1 text-[13px] font-semibold text-[#F4F9FC] ring-1 ring-white/25">Tên đơn vị</li>
              <li className="his-chip-glass inline-flex min-h-[36px] items-center rounded-full bg-white/10 px-3 py-1 text-[13px] font-semibold text-[#F4F9FC] ring-1 ring-white/25">Ghi chú</li>
              <li className="his-chip-glass inline-flex min-h-[36px] items-center rounded-full bg-white/10 px-3 py-1 text-[13px] font-semibold text-[#F4F9FC] ring-1 ring-white/25">Panel đối chiếu chỉ đọc</li>
              <li className="his-chip-glass inline-flex min-h-[36px] items-center rounded-full bg-white/10 px-3 py-1 text-[13px] font-semibold text-[#F4F9FC] ring-1 ring-white/25">Dữ liệu thật qua API gốc</li>
            </ul>
          </div>
          {/* dot-3321 premium đợt 5: thẻ kính phạm vi thật của màn. */}
          <aside aria-label="Tóm tắt phạm vi màn hình" className="min-w-0 rounded-2xl bg-white/10 p-4 shadow-lg shadow-[#04263B]/20 ring-1 ring-white/25 backdrop-blur-sm">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#C7DFEE]">Phạm vi màn hình</p>
            <ul className="mt-3 space-y-3">
              <li className="flex min-w-0 items-start gap-2.5"><span aria-hidden="true" className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#9CC6DE] ring-4 ring-[#9CC6DE]/20" /><span className="min-w-0"><span className="block text-[11px] font-bold uppercase tracking-[0.14em] text-[#C7DFEE]">Phạm vi</span><span className="mt-0.5 block break-words text-sm font-semibold leading-snug text-white">Đơn vị tính của sản phẩm</span></span></li>
              <li className="flex min-w-0 items-start gap-2.5"><span aria-hidden="true" className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#9CC6DE] ring-4 ring-[#9CC6DE]/20" /><span className="min-w-0"><span className="block text-[11px] font-bold uppercase tracking-[0.14em] text-[#C7DFEE]">Đối chiếu</span><span className="mt-0.5 block break-words text-sm font-semibold leading-snug text-white">Panel chỉ đọc bên dưới</span></span></li>
              <li className="flex min-w-0 items-start gap-2.5"><span aria-hidden="true" className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#9CC6DE] ring-4 ring-[#9CC6DE]/20" /><span className="min-w-0"><span className="block text-[11px] font-bold uppercase tracking-[0.14em] text-[#C7DFEE]">Ô chọn gốc</span><span className="mt-0.5 block break-words text-sm font-semibold leading-snug text-white">Chỉ đơn vị đang hiệu lực</span></span></li>
            </ul>
          </aside>
        </div>
      </header>

      {/* dot-3321 premium đợt 5: thẻ hướng dẫn thao tác thật của màn. */}
      <section aria-label="Cách làm việc với đơn vị sản phẩm" className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <article className="group relative min-w-0 overflow-hidden rounded-2xl border border-[#E3F0F7] bg-gradient-to-b from-white to-[#F4F9FC]/70 p-4 shadow-sm transition duration-200 hover:border-[#C7DFEE] hover:shadow-md motion-safe:hover:-translate-y-0.5 sm:p-5">
          <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#0A4D73] via-[#1283C3] to-[#5FA8CF]" />
          <p aria-hidden="true" className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#0A5C8C] to-[#062F49] text-base font-extrabold text-white shadow-md shadow-[#062F49]/20 ring-1 ring-[#C7DFEE]">1</p>
          <h2 className="mt-3 text-base font-bold leading-snug text-slate-900">Nhập tên đơn vị</h2>
          <p className="mt-1 text-sm leading-relaxed text-slate-600">Tên đơn vị bắt buộc; ghi chú giúp phân biệt các đơn vị gần giống nhau.</p>
        </article>
        <article className="group relative min-w-0 overflow-hidden rounded-2xl border border-[#E3F0F7] bg-gradient-to-b from-white to-[#F4F9FC]/70 p-4 shadow-sm transition duration-200 hover:border-[#C7DFEE] hover:shadow-md motion-safe:hover:-translate-y-0.5 sm:p-5">
          <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#0A4D73] via-[#1283C3] to-[#5FA8CF]" />
          <p aria-hidden="true" className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#0A5C8C] to-[#062F49] text-base font-extrabold text-white shadow-md shadow-[#062F49]/20 ring-1 ring-[#C7DFEE]">2</p>
          <h2 className="mt-3 text-base font-bold leading-snug text-slate-900">Bật hiệu lực đúng lúc</h2>
          <p className="mt-1 text-sm leading-relaxed text-slate-600">Chỉ đơn vị đang hiệu lực mới vào danh sách chọn của biểu mẫu sản phẩm gốc.</p>
        </article>
        <article className="group relative min-w-0 overflow-hidden rounded-2xl border border-[#E3F0F7] bg-gradient-to-b from-white to-[#F4F9FC]/70 p-4 shadow-sm transition duration-200 hover:border-[#C7DFEE] hover:shadow-md motion-safe:hover:-translate-y-0.5 sm:p-5">
          <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#0A4D73] via-[#1283C3] to-[#5FA8CF]" />
          <p aria-hidden="true" className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#0A5C8C] to-[#062F49] text-base font-extrabold text-white shadow-md shadow-[#062F49]/20 ring-1 ring-[#C7DFEE]">3</p>
          <h2 className="mt-3 text-base font-bold leading-snug text-slate-900">Đối chiếu ở panel dưới</h2>
          <p className="mt-1 text-sm leading-relaxed text-slate-600">Tải panel đối chiếu để xem trước đúng danh sách ô chọn sẽ điền, panel không ghi dữ liệu.</p>
        </article>
      </section>
      <BaseCrudClient config={{ title: "Đơn vị sản phẩm", keywordPlaceholder: 'Tên', description: "Đơn vị sản phẩm: danh mục đơn vị tính của sản phẩm. Dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc.", listAction: 'ProductUnit_GetUnitGridJson', idField: 'Id', fields: [{ name: 'name', label: 'Tên đơn vị', required: true, placeholder: 'Vui lòng nhập tên' }, { name: 'remark', label: 'Ghi chú', placeholder: '' }, { name: 'zt', label: 'Hiệu lực' }, { name: 'CreatorCode', label: 'Người tạo', hideInForm: true }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'ProductUnit_GetFormJson', submitAction: 'ProductUnit_SubmitForm', deleteAction: 'ProductUnit_DeleteForm' }} />
      <ProductUnitSelectClient />
    </Shell>
  );
}
