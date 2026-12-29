import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';

// dot-2603 (review102 X-21): title riêng từng trang (WCAG 2.4.2),
// tên trang khớp h1/menu gốc + hậu tố portal như forbidden/page.tsx.
export const metadata: Metadata = {
  title: 'Phương thức nhập/xuất | Base HOSP',
};

export const dynamic = 'force-dynamic';

/**
 * Phương thức nhập/xuất (ProductCrkfs) — dot-147 Base parity: trang thật đọc/ghi qua BFF /api/base
 * ← BaseController trên HOSP.API (bọc controller gốc .NET Base), thay stub
 * MasterDataPage/BlockedPanel cũ. dot-2449 review49: nhãn crkbz
 * "Cờ xuất/nhập kho" + zt "Hiệu lực" đúng Index/Form gốc, crkbz
 * required như dấu * form gốc. dot-2600 review101 X-02: placeholder
 * crkfsmc "Vui lòng nhập tên" nguyên văn ProductCrkfs/Form gốc
 * (keyword Index "Tên" đã đúng). Không nút giả: action backend không phủ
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
              Phương thức nhập/xuất
            </h1>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#F4F9FC] sm:text-[15px]">
              Danh mục phương thức nhập kho và xuất kho sản phẩm, phân biệt rõ cờ xuất/nhập kho để nghiệp vụ kho dùng đúng chiều giao dịch.
            </p>
            <ul aria-label="Điểm chính của màn Phương thức nhập/xuất" className="mt-4 flex flex-wrap gap-2">
              <li className="his-chip-glass inline-flex min-h-[36px] items-center rounded-full bg-white/10 px-3 py-1 text-[13px] font-semibold text-[#F4F9FC] ring-1 ring-white/25">Nhập kho</li>
              <li className="his-chip-glass inline-flex min-h-[36px] items-center rounded-full bg-white/10 px-3 py-1 text-[13px] font-semibold text-[#F4F9FC] ring-1 ring-white/25">Xuất kho</li>
              <li className="his-chip-glass inline-flex min-h-[36px] items-center rounded-full bg-white/10 px-3 py-1 text-[13px] font-semibold text-[#F4F9FC] ring-1 ring-white/25">Hiệu lực rõ ràng</li>
              <li className="his-chip-glass inline-flex min-h-[36px] items-center rounded-full bg-white/10 px-3 py-1 text-[13px] font-semibold text-[#F4F9FC] ring-1 ring-white/25">Dữ liệu thật qua API gốc</li>
            </ul>
          </div>
          {/* dot-3321 premium đợt 5: thẻ kính phạm vi thật của màn. */}
          <aside aria-label="Tóm tắt phạm vi màn hình" className="min-w-0 rounded-2xl bg-white/10 p-4 shadow-lg shadow-[#04263B]/20 ring-1 ring-white/25 backdrop-blur-sm">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#C7DFEE]">Phạm vi màn hình</p>
            <ul className="mt-3 space-y-3">
              <li className="flex min-w-0 items-start gap-2.5"><span aria-hidden="true" className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#9CC6DE] ring-4 ring-[#9CC6DE]/20" /><span className="min-w-0"><span className="block text-[11px] font-bold uppercase tracking-[0.14em] text-[#C7DFEE]">Chiều giao dịch</span><span className="mt-0.5 block break-words text-sm font-semibold leading-snug text-white">Nhập kho hoặc xuất kho</span></span></li>
              <li className="flex min-w-0 items-start gap-2.5"><span aria-hidden="true" className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#9CC6DE] ring-4 ring-[#9CC6DE]/20" /><span className="min-w-0"><span className="block text-[11px] font-bold uppercase tracking-[0.14em] text-[#C7DFEE]">Cờ phân biệt</span><span className="mt-0.5 block break-words text-sm font-semibold leading-snug text-white">Cờ xuất/nhập kho bắt buộc</span></span></li>
              <li className="flex min-w-0 items-start gap-2.5"><span aria-hidden="true" className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#9CC6DE] ring-4 ring-[#9CC6DE]/20" /><span className="min-w-0"><span className="block text-[11px] font-bold uppercase tracking-[0.14em] text-[#C7DFEE]">Hiệu lực</span><span className="mt-0.5 block break-words text-sm font-semibold leading-snug text-white">Theo trạng thái từng phương thức</span></span></li>
            </ul>
          </aside>
        </div>
      </header>

      {/* dot-3321 premium đợt 5: thẻ hướng dẫn thao tác thật của màn. */}
      <section aria-label="Cách làm việc với phương thức nhập xuất" className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <article className="group relative min-w-0 overflow-hidden rounded-2xl border border-[#E3F0F7] bg-gradient-to-b from-white to-[#F4F9FC]/70 p-4 shadow-sm transition duration-200 hover:border-[#C7DFEE] hover:shadow-md motion-safe:hover:-translate-y-0.5 sm:p-5">
          <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#0A4D73] via-[#1283C3] to-[#5FA8CF]" />
          <p aria-hidden="true" className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#0A5C8C] to-[#062F49] text-base font-extrabold text-white shadow-md shadow-[#062F49]/20 ring-1 ring-[#C7DFEE]">1</p>
          <h2 className="mt-3 text-base font-bold leading-snug text-slate-900">Chọn đúng chiều kho</h2>
          <p className="mt-1 text-sm leading-relaxed text-slate-600">Cờ xuất/nhập kho quyết định phương thức dùng cho nhập hay xuất; chọn sai chiều sẽ lệch nghiệp vụ kho.</p>
        </article>
        <article className="group relative min-w-0 overflow-hidden rounded-2xl border border-[#E3F0F7] bg-gradient-to-b from-white to-[#F4F9FC]/70 p-4 shadow-sm transition duration-200 hover:border-[#C7DFEE] hover:shadow-md motion-safe:hover:-translate-y-0.5 sm:p-5">
          <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#0A4D73] via-[#1283C3] to-[#5FA8CF]" />
          <p aria-hidden="true" className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#0A5C8C] to-[#062F49] text-base font-extrabold text-white shadow-md shadow-[#062F49]/20 ring-1 ring-[#C7DFEE]">2</p>
          <h2 className="mt-3 text-base font-bold leading-snug text-slate-900">Đặt tên rõ ràng</h2>
          <p className="mt-1 text-sm leading-relaxed text-slate-600">Tên phương thức bắt buộc và là nhãn người dùng kho nhìn thấy khi giao dịch.</p>
        </article>
        <article className="group relative min-w-0 overflow-hidden rounded-2xl border border-[#E3F0F7] bg-gradient-to-b from-white to-[#F4F9FC]/70 p-4 shadow-sm transition duration-200 hover:border-[#C7DFEE] hover:shadow-md motion-safe:hover:-translate-y-0.5 sm:p-5">
          <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#0A4D73] via-[#1283C3] to-[#5FA8CF]" />
          <p aria-hidden="true" className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#0A5C8C] to-[#062F49] text-base font-extrabold text-white shadow-md shadow-[#062F49]/20 ring-1 ring-[#C7DFEE]">3</p>
          <h2 className="mt-3 text-base font-bold leading-snug text-slate-900">Kiểm tra hiệu lực</h2>
          <p className="mt-1 text-sm leading-relaxed text-slate-600">Phương thức tắt hiệu lực không nên dùng cho giao dịch mới.</p>
        </article>
      </section>
      <BaseCrudClient config={{ title: "Phương thức nhập/xuất", keywordPlaceholder: 'Tên', description: "Phương thức nhập/xuất sản phẩm: danh mục phương thức nhập/xuất kho sản phẩm. Dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc.", listAction: 'ProductCrkfs_GetCrkfsGridJson', idField: 'Id', fields: [{ name: 'crkbz', label: 'Cờ xuất/nhập kho', type: 'select', required: true, defaultValue: '0', options: [{ value: '0', label: 'Nhập kho' }, { value: '1', label: 'Xuất kho' }] }, { name: 'crkfsmc', label: 'Tên phương thức', required: true, placeholder: 'Vui lòng nhập tên' }, { name: 'zt', label: 'Hiệu lực' }, { name: 'CreatorCode', label: 'Người tạo', hideInForm: true }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'ProductCrkfs_GetFormJson', submitAction: 'ProductCrkfs_SubmitForm', deleteAction: 'ProductCrkfs_DeleteForm' }} />
    </Shell>
  );
}
