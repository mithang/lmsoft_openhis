import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';
import { Mau3Scope } from '../../thanh-toan/ThanhToanFinanceScope';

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
      {/* Mẫu 3 (S5): đầu trang trắng nghiêm túc một màu xanh biển
          đậm, nhãn nhóm và phạm vi thật của màn,
          thay h1 trần; chỉ trình bày, config/API giữ nguyên. */}
      <header className="w-full max-w-none rounded-lg border border-slate-200 border-t-4 border-t-[#003087] bg-white p-4 sm:p-6">
        <div className="grid w-full gap-5 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-wider text-[#003087]"><span aria-hidden="true" className="mr-1.5 inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-[#003087] align-middle" />
              Danh mục sản phẩm · Base HOSP
            </p>
            <h1 className="mt-2 text-2xl font-bold leading-tight tracking-tight text-slate-900">
              Loại sản phẩm
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-[15px]">
              Cây loại sản phẩm dùng chung cho toàn hệ thống: chọn cấp trên từ cây đang hiệu lực, giữ thứ tự hiển thị và trạng thái hiệu lực rõ ràng trước khi lưu.
            </p>
            <ul aria-label="Điểm chính của màn Loại sản phẩm" className="mt-4 flex flex-wrap gap-2">
              <li className="inline-flex min-h-[32px] items-center rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[13px] font-medium text-slate-700">Cây cấp trên hiệu lực</li>
              <li className="inline-flex min-h-[32px] items-center rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[13px] font-medium text-slate-700">Thứ tự hiển thị</li>
              <li className="inline-flex min-h-[32px] items-center rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[13px] font-medium text-slate-700">Hiệu lực rõ ràng</li>
              <li className="inline-flex min-h-[32px] items-center rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[13px] font-medium text-slate-700">Dữ liệu thật qua API gốc</li>
            </ul>
          </div>
          {/* Mẫu 3 (S5): khung phạm vi thật của màn. */}
          <aside aria-label="Tóm tắt phạm vi màn hình" className="min-w-0 rounded-lg border border-slate-200 bg-slate-50 p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#003087]">Phạm vi màn hình</p>
            <ul className="mt-3 space-y-3">
              <li className="flex min-w-0 items-start gap-2.5"><span aria-hidden="true" className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#003087]" /><span className="min-w-0"><span className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">Cấu trúc</span><span className="mt-0.5 block break-words text-sm font-semibold leading-snug text-slate-900">Cây cấp trên đang hiệu lực</span></span></li>
              <li className="flex min-w-0 items-start gap-2.5"><span aria-hidden="true" className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#003087]" /><span className="min-w-0"><span className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">Trường chính</span><span className="mt-0.5 block break-words text-sm font-semibold leading-snug text-slate-900">Tên, thứ tự và ghi chú</span></span></li>
              <li className="flex min-w-0 items-start gap-2.5"><span aria-hidden="true" className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#003087]" /><span className="min-w-0"><span className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">Hiệu lực</span><span className="mt-0.5 block break-words text-sm font-semibold leading-snug text-slate-900">Theo trạng thái từng loại</span></span></li>
            </ul>
          </aside>
        </div>
      </header>

      {/* Mẫu 3 (S5): hướng dẫn thao tác thật của màn. */}
      <Mau3Scope>
      <section aria-label="Cách làm việc với loại sản phẩm" className="mt-4 grid w-full grid-cols-1 gap-3 sm:grid-cols-3">
        <article className="min-w-0 rounded-lg border border-slate-200 bg-white p-4 sm:p-5">
          <p aria-hidden="true" className="flex h-9 w-9 items-center justify-center rounded-md bg-[#003087] text-base font-bold text-white">1</p>
          <h2 className="mt-3 text-base font-bold leading-snug text-slate-900">Chọn cấp trên từ cây</h2>
          <p className="mt-1 text-sm leading-relaxed text-slate-600">Cấp trên chỉ chọn từ cây loại đang hiệu lực, không nhập mã tay; để trống khi là loại gốc.</p>
        </article>
        <article className="min-w-0 rounded-lg border border-slate-200 bg-white p-4 sm:p-5">
          <p aria-hidden="true" className="flex h-9 w-9 items-center justify-center rounded-md bg-[#003087] text-base font-bold text-white">2</p>
          <h2 className="mt-3 text-base font-bold leading-snug text-slate-900">Đặt tên và thứ tự</h2>
          <p className="mt-1 text-sm leading-relaxed text-slate-600">Tên loại bắt buộc; thứ tự quyết định vị trí hiển thị trong cây danh mục.</p>
        </article>
        <article className="min-w-0 rounded-lg border border-slate-200 bg-white p-4 sm:p-5">
          <p aria-hidden="true" className="flex h-9 w-9 items-center justify-center rounded-md bg-[#003087] text-base font-bold text-white">3</p>
          <h2 className="mt-3 text-base font-bold leading-snug text-slate-900">Kiểm tra hiệu lực</h2>
          <p className="mt-1 text-sm leading-relaxed text-slate-600">Loại tắt hiệu lực không còn xuất hiện ở ô chọn cấp trên của loại khác.</p>
        </article>
      </section>
      <BaseCrudClient config={{ title: "Loại sản phẩm", keywordPlaceholder: 'Tên', description: "Loại sản phẩm: cây loại sản phẩm dùng chung. Dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc.", listAction: 'ProductType_GetTypeGridJson', idField: 'Id', fields: [{ name: 'parentId', label: 'Cấp trên', type: 'select', optionsAction: 'ProductType_GetPatientTreeSelectJson', hideInTable: true }, { name: 'name', label: 'Tên loại', required: true, placeholder: 'Vui lòng nhập tên' }, { name: 'remark', label: 'Ghi chú', placeholder: '' }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1', placeholder: 'Vui lòng nhập thứ tự', hideInTable: true }, { name: 'zt', label: 'Hiệu lực' }, { name: 'CreatorCode', label: 'Người tạo', hideInForm: true }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'ProductType_GetFormJson', submitAction: 'ProductType_SubmitForm', deleteAction: 'ProductType_DeleteForm' }} />
      </Mau3Scope>
    </Shell>
  );
}
