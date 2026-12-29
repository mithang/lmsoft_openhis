import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';

// dot-2603 (review102 X-21): title riêng từng trang (WCAG 2.4.2),
// tên trang khớp h1/menu gốc + hậu tố portal như forbidden/page.tsx.
export const metadata: Metadata = {
  title: 'Loại sản phẩm | Base HOSP',
};

export const dynamic = 'force-dynamic';

/**
 * Loại sản phẩm (ProductType) — dot-147 Base parity: trang thật đọc/ghi qua BFF /api/base
 * ← BaseController trên HOSP.API (bọc controller gốc .NET Base), thay stub
 * MasterDataPage/BlockedPanel cũ. Không nút giả: action backend không phủ
 * thì không hiện (xem note trên trang nếu có).
 * dot-2395 A142: ô Cấp trên là select cây ProductType_GetPatientTreeSelectJson
 * (chỉ loại zt=1, Node id/text) như ProductType/Form gốc bindSelect parentId
 * + option rỗng "==Vui lòng chọn=="; trước đây là ô text nhập GUID tay và
 * hiện cột bảng mà grid gốc không có.
 * dot-2448 review48 A417/A418: nhãn zt "Hiệu lực" đúng Index/Form
 * gốc (trước "Trạng thái"); BFF ép Tên loại bắt buộc + chặn
 * tự-làm-cha/px/zt lệch (product-type-submit.ts), lưới TreeRow +
 * select Node typed fail-closed (base-api.ts).
 * dot-2600 review101 X-02: placeholder name "Vui lòng nhập tên" +
 * px "Vui lòng nhập thứ tự" nguyên văn ProductType/Form gốc,
 * remark gốc không thuộc tính placeholder nên placeholder rỗng
 * (keyword Index "Tên" đã đúng). dot-2609 review104 X-02: px chỉ
 * là ô Form gốc, treeGrid Index không cột px nên hideInTable
 * (vẫn ở form/payload như parentId) — gỡ residual review101.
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
              Loại sản phẩm
            </h1>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#F4F9FC] sm:text-[15px]">
              Cây loại sản phẩm dùng chung cho toàn hệ thống: chọn cấp trên từ cây đang hiệu lực, giữ thứ tự hiển thị và trạng thái hiệu lực rõ ràng trước khi lưu.
            </p>
            <ul aria-label="Điểm chính của màn Loại sản phẩm" className="mt-4 flex flex-wrap gap-2">
              <li className="his-chip-glass inline-flex min-h-[36px] items-center rounded-full bg-white/10 px-3 py-1 text-[13px] font-semibold text-[#F4F9FC] ring-1 ring-white/25">Cây cấp trên hiệu lực</li>
              <li className="his-chip-glass inline-flex min-h-[36px] items-center rounded-full bg-white/10 px-3 py-1 text-[13px] font-semibold text-[#F4F9FC] ring-1 ring-white/25">Thứ tự hiển thị</li>
              <li className="his-chip-glass inline-flex min-h-[36px] items-center rounded-full bg-white/10 px-3 py-1 text-[13px] font-semibold text-[#F4F9FC] ring-1 ring-white/25">Hiệu lực rõ ràng</li>
              <li className="his-chip-glass inline-flex min-h-[36px] items-center rounded-full bg-white/10 px-3 py-1 text-[13px] font-semibold text-[#F4F9FC] ring-1 ring-white/25">Dữ liệu thật qua API gốc</li>
            </ul>
          </div>
          {/* dot-3321 premium đợt 5: thẻ kính phạm vi thật của màn. */}
          <aside aria-label="Tóm tắt phạm vi màn hình" className="min-w-0 rounded-2xl bg-white/10 p-4 shadow-lg shadow-[#04263B]/20 ring-1 ring-white/25 backdrop-blur-sm">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#C7DFEE]">Phạm vi màn hình</p>
            <ul className="mt-3 space-y-3">
              <li className="flex min-w-0 items-start gap-2.5"><span aria-hidden="true" className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#9CC6DE] ring-4 ring-[#9CC6DE]/20" /><span className="min-w-0"><span className="block text-[11px] font-bold uppercase tracking-[0.14em] text-[#C7DFEE]">Cấu trúc</span><span className="mt-0.5 block break-words text-sm font-semibold leading-snug text-white">Cây cấp trên đang hiệu lực</span></span></li>
              <li className="flex min-w-0 items-start gap-2.5"><span aria-hidden="true" className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#9CC6DE] ring-4 ring-[#9CC6DE]/20" /><span className="min-w-0"><span className="block text-[11px] font-bold uppercase tracking-[0.14em] text-[#C7DFEE]">Trường chính</span><span className="mt-0.5 block break-words text-sm font-semibold leading-snug text-white">Tên, thứ tự và ghi chú</span></span></li>
              <li className="flex min-w-0 items-start gap-2.5"><span aria-hidden="true" className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#9CC6DE] ring-4 ring-[#9CC6DE]/20" /><span className="min-w-0"><span className="block text-[11px] font-bold uppercase tracking-[0.14em] text-[#C7DFEE]">Hiệu lực</span><span className="mt-0.5 block break-words text-sm font-semibold leading-snug text-white">Theo trạng thái từng loại</span></span></li>
            </ul>
          </aside>
        </div>
      </header>

      {/* dot-3321 premium đợt 5: thẻ hướng dẫn thao tác thật của màn. */}
      <section aria-label="Cách làm việc với loại sản phẩm" className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <article className="group relative min-w-0 overflow-hidden rounded-2xl border border-[#E3F0F7] bg-gradient-to-b from-white to-[#F4F9FC]/70 p-4 shadow-sm transition duration-200 hover:border-[#C7DFEE] hover:shadow-md motion-safe:hover:-translate-y-0.5 sm:p-5">
          <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#0A4D73] via-[#1283C3] to-[#5FA8CF]" />
          <p aria-hidden="true" className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#0A5C8C] to-[#062F49] text-base font-extrabold text-white shadow-md shadow-[#062F49]/20 ring-1 ring-[#C7DFEE]">1</p>
          <h2 className="mt-3 text-base font-bold leading-snug text-slate-900">Chọn cấp trên từ cây</h2>
          <p className="mt-1 text-sm leading-relaxed text-slate-600">Cấp trên chỉ chọn từ cây loại đang hiệu lực, không nhập mã tay; để trống khi là loại gốc.</p>
        </article>
        <article className="group relative min-w-0 overflow-hidden rounded-2xl border border-[#E3F0F7] bg-gradient-to-b from-white to-[#F4F9FC]/70 p-4 shadow-sm transition duration-200 hover:border-[#C7DFEE] hover:shadow-md motion-safe:hover:-translate-y-0.5 sm:p-5">
          <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#0A4D73] via-[#1283C3] to-[#5FA8CF]" />
          <p aria-hidden="true" className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#0A5C8C] to-[#062F49] text-base font-extrabold text-white shadow-md shadow-[#062F49]/20 ring-1 ring-[#C7DFEE]">2</p>
          <h2 className="mt-3 text-base font-bold leading-snug text-slate-900">Đặt tên và thứ tự</h2>
          <p className="mt-1 text-sm leading-relaxed text-slate-600">Tên loại bắt buộc; thứ tự quyết định vị trí hiển thị trong cây danh mục.</p>
        </article>
        <article className="group relative min-w-0 overflow-hidden rounded-2xl border border-[#E3F0F7] bg-gradient-to-b from-white to-[#F4F9FC]/70 p-4 shadow-sm transition duration-200 hover:border-[#C7DFEE] hover:shadow-md motion-safe:hover:-translate-y-0.5 sm:p-5">
          <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#0A4D73] via-[#1283C3] to-[#5FA8CF]" />
          <p aria-hidden="true" className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#0A5C8C] to-[#062F49] text-base font-extrabold text-white shadow-md shadow-[#062F49]/20 ring-1 ring-[#C7DFEE]">3</p>
          <h2 className="mt-3 text-base font-bold leading-snug text-slate-900">Kiểm tra hiệu lực</h2>
          <p className="mt-1 text-sm leading-relaxed text-slate-600">Loại tắt hiệu lực không còn xuất hiện ở ô chọn cấp trên của loại khác.</p>
        </article>
      </section>
      <BaseCrudClient config={{ title: "Loại sản phẩm", keywordPlaceholder: 'Tên', description: "Loại sản phẩm: cây loại sản phẩm dùng chung. Dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc.", listAction: 'ProductType_GetTypeGridJson', idField: 'Id', fields: [{ name: 'parentId', label: 'Cấp trên', type: 'select', optionsAction: 'ProductType_GetPatientTreeSelectJson', hideInTable: true }, { name: 'name', label: 'Tên loại', required: true, placeholder: 'Vui lòng nhập tên' }, { name: 'remark', label: 'Ghi chú', placeholder: '' }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1', placeholder: 'Vui lòng nhập thứ tự', hideInTable: true }, { name: 'zt', label: 'Hiệu lực' }, { name: 'CreatorCode', label: 'Người tạo', hideInForm: true }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'ProductType_GetFormJson', submitAction: 'ProductType_SubmitForm', deleteAction: 'ProductType_DeleteForm' }} />
    </Shell>
  );
}
