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
          (gradient teal, eyebrow nhóm, chip điểm chính thật của màn),
          thay h1 trần; chỉ trình bày, config/API giữ nguyên. */}
      <header className="his-hero relative overflow-hidden">
        <div aria-hidden="true" className="his-hero-shade" />
        <div aria-hidden="true" className="his-hero-rings -right-20 -top-24 h-56 w-56" />
        <div className="relative">
          <p className="his-eyebrow-pill"><span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-amber-300" />
            Danh mục sản phẩm · Base HOSP
          </p>
          <h1 className="mt-3 text-[clamp(1.5rem,6vw,2rem)] font-extrabold leading-tight tracking-tight text-white drop-shadow-sm">
            Đơn vị sản phẩm
          </h1>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-teal-50 sm:text-[15px]">
            Danh mục đơn vị tính của sản phẩm; panel đối chiếu bên dưới cho xem trước các đơn vị đang hiệu lực mà biểu mẫu sản phẩm gốc sẽ điền.
          </p>
          <ul aria-label="Điểm chính của màn Đơn vị sản phẩm" className="mt-4 flex flex-wrap gap-2">
            <li className="his-chip-glass inline-flex min-h-[36px] items-center rounded-full bg-white/10 px-3 py-1 text-[13px] font-semibold text-teal-50 ring-1 ring-white/25">Tên đơn vị</li>
            <li className="his-chip-glass inline-flex min-h-[36px] items-center rounded-full bg-white/10 px-3 py-1 text-[13px] font-semibold text-teal-50 ring-1 ring-white/25">Ghi chú</li>
            <li className="his-chip-glass inline-flex min-h-[36px] items-center rounded-full bg-white/10 px-3 py-1 text-[13px] font-semibold text-teal-50 ring-1 ring-white/25">Panel đối chiếu chỉ đọc</li>
            <li className="his-chip-glass inline-flex min-h-[36px] items-center rounded-full bg-white/10 px-3 py-1 text-[13px] font-semibold text-teal-50 ring-1 ring-white/25">Dữ liệu thật qua API gốc</li>
          </ul>
        </div>
      </header>
      <BaseCrudClient config={{ title: "Đơn vị sản phẩm", keywordPlaceholder: 'Tên', description: "Đơn vị sản phẩm: danh mục đơn vị tính của sản phẩm. Dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc.", listAction: 'ProductUnit_GetUnitGridJson', idField: 'Id', fields: [{ name: 'name', label: 'Tên đơn vị', required: true, placeholder: 'Vui lòng nhập tên' }, { name: 'remark', label: 'Ghi chú', placeholder: '' }, { name: 'zt', label: 'Hiệu lực' }, { name: 'CreatorCode', label: 'Người tạo', hideInForm: true }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'ProductUnit_GetFormJson', submitAction: 'ProductUnit_SubmitForm', deleteAction: 'ProductUnit_DeleteForm' }} />
      <ProductUnitSelectClient />
    </Shell>
  );
}
