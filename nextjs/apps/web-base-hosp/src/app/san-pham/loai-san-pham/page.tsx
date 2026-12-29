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
            Loại sản phẩm
          </h1>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-teal-50 sm:text-[15px]">
            Cây loại sản phẩm dùng chung cho toàn hệ thống: chọn cấp trên từ cây đang hiệu lực, giữ thứ tự hiển thị và trạng thái hiệu lực rõ ràng trước khi lưu.
          </p>
          <ul aria-label="Điểm chính của màn Loại sản phẩm" className="mt-4 flex flex-wrap gap-2">
            <li className="his-chip-glass inline-flex min-h-[36px] items-center rounded-full bg-white/10 px-3 py-1 text-[13px] font-semibold text-teal-50 ring-1 ring-white/25">Cây cấp trên hiệu lực</li>
            <li className="his-chip-glass inline-flex min-h-[36px] items-center rounded-full bg-white/10 px-3 py-1 text-[13px] font-semibold text-teal-50 ring-1 ring-white/25">Thứ tự hiển thị</li>
            <li className="his-chip-glass inline-flex min-h-[36px] items-center rounded-full bg-white/10 px-3 py-1 text-[13px] font-semibold text-teal-50 ring-1 ring-white/25">Hiệu lực rõ ràng</li>
            <li className="his-chip-glass inline-flex min-h-[36px] items-center rounded-full bg-white/10 px-3 py-1 text-[13px] font-semibold text-teal-50 ring-1 ring-white/25">Dữ liệu thật qua API gốc</li>
          </ul>
        </div>
      </header>
      <BaseCrudClient config={{ title: "Loại sản phẩm", keywordPlaceholder: 'Tên', description: "Loại sản phẩm: cây loại sản phẩm dùng chung. Dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc.", listAction: 'ProductType_GetTypeGridJson', idField: 'Id', fields: [{ name: 'parentId', label: 'Cấp trên', type: 'select', optionsAction: 'ProductType_GetPatientTreeSelectJson', hideInTable: true }, { name: 'name', label: 'Tên loại', required: true, placeholder: 'Vui lòng nhập tên' }, { name: 'remark', label: 'Ghi chú', placeholder: '' }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1', placeholder: 'Vui lòng nhập thứ tự', hideInTable: true }, { name: 'zt', label: 'Hiệu lực' }, { name: 'CreatorCode', label: 'Người tạo', hideInForm: true }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'ProductType_GetFormJson', submitAction: 'ProductType_SubmitForm', deleteAction: 'ProductType_DeleteForm' }} />
    </Shell>
  );
}
