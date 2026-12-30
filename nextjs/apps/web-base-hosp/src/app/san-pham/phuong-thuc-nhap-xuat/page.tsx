import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';
import { Mau3Scope } from '../../thanh-toan/ThanhToanFinanceScope';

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
              Phương thức nhập/xuất
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-[15px]">
              Danh mục phương thức nhập kho và xuất kho sản phẩm, phân biệt rõ cờ xuất/nhập kho để nghiệp vụ kho dùng đúng chiều giao dịch.
            </p>
            <ul aria-label="Điểm chính của màn Phương thức nhập/xuất" className="mt-4 flex flex-wrap gap-2">
              <li className="inline-flex min-h-[32px] items-center rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[13px] font-medium text-slate-700">Nhập kho</li>
              <li className="inline-flex min-h-[32px] items-center rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[13px] font-medium text-slate-700">Xuất kho</li>
              <li className="inline-flex min-h-[32px] items-center rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[13px] font-medium text-slate-700">Hiệu lực rõ ràng</li>
              <li className="inline-flex min-h-[32px] items-center rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[13px] font-medium text-slate-700">Dữ liệu thật qua API gốc</li>
            </ul>
          </div>
          {/* Mẫu 3 (S5): khung phạm vi thật của màn. */}
          <aside aria-label="Tóm tắt phạm vi màn hình" className="min-w-0 rounded-lg border border-slate-200 bg-slate-50 p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#003087]">Phạm vi màn hình</p>
            <ul className="mt-3 space-y-3">
              <li className="flex min-w-0 items-start gap-2.5"><span aria-hidden="true" className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#003087]" /><span className="min-w-0"><span className="block text-[11px] font-bold uppercase tracking-wider text-slate-600">Chiều giao dịch</span><span className="mt-0.5 block break-words text-sm font-semibold leading-snug text-slate-900">Nhập kho hoặc xuất kho</span></span></li>
              <li className="flex min-w-0 items-start gap-2.5"><span aria-hidden="true" className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#003087]" /><span className="min-w-0"><span className="block text-[11px] font-bold uppercase tracking-wider text-slate-600">Cờ phân biệt</span><span className="mt-0.5 block break-words text-sm font-semibold leading-snug text-slate-900">Cờ xuất/nhập kho bắt buộc</span></span></li>
              <li className="flex min-w-0 items-start gap-2.5"><span aria-hidden="true" className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#003087]" /><span className="min-w-0"><span className="block text-[11px] font-bold uppercase tracking-wider text-slate-600">Hiệu lực</span><span className="mt-0.5 block break-words text-sm font-semibold leading-snug text-slate-900">Theo trạng thái từng phương thức</span></span></li>
            </ul>
          </aside>
        </div>
      </header>

      {/* Mẫu 3 (S5): hướng dẫn thao tác thật của màn. */}
      <Mau3Scope>
      <section aria-label="Cách làm việc với phương thức nhập xuất" className="mt-4 grid w-full grid-cols-1 gap-3 sm:grid-cols-3">
        <article className="min-w-0 rounded-lg border border-slate-200 bg-white p-4 sm:p-5">
          <p aria-hidden="true" className="flex h-9 w-9 items-center justify-center rounded-md bg-[#003087] text-base font-bold text-white">1</p>
          <h2 className="mt-3 text-base font-bold leading-snug text-slate-900">Chọn đúng chiều kho</h2>
          <p className="mt-1 text-sm leading-relaxed text-slate-600">Cờ xuất/nhập kho quyết định phương thức dùng cho nhập hay xuất; chọn sai chiều sẽ lệch nghiệp vụ kho.</p>
        </article>
        <article className="min-w-0 rounded-lg border border-slate-200 bg-white p-4 sm:p-5">
          <p aria-hidden="true" className="flex h-9 w-9 items-center justify-center rounded-md bg-[#003087] text-base font-bold text-white">2</p>
          <h2 className="mt-3 text-base font-bold leading-snug text-slate-900">Đặt tên rõ ràng</h2>
          <p className="mt-1 text-sm leading-relaxed text-slate-600">Tên phương thức bắt buộc và là nhãn người dùng kho nhìn thấy khi giao dịch.</p>
        </article>
        <article className="min-w-0 rounded-lg border border-slate-200 bg-white p-4 sm:p-5">
          <p aria-hidden="true" className="flex h-9 w-9 items-center justify-center rounded-md bg-[#003087] text-base font-bold text-white">3</p>
          <h2 className="mt-3 text-base font-bold leading-snug text-slate-900">Kiểm tra hiệu lực</h2>
          <p className="mt-1 text-sm leading-relaxed text-slate-600">Phương thức tắt hiệu lực không nên dùng cho giao dịch mới.</p>
        </article>
      </section>
      <BaseCrudClient config={{ title: "Phương thức nhập/xuất", keywordPlaceholder: 'Tên', description: "Phương thức nhập/xuất sản phẩm: danh mục phương thức nhập/xuất kho sản phẩm. Dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc.", listAction: 'ProductCrkfs_GetCrkfsGridJson', idField: 'Id', fields: [{ name: 'crkbz', label: 'Cờ xuất/nhập kho', type: 'select', required: true, defaultValue: '0', options: [{ value: '0', label: 'Nhập kho' }, { value: '1', label: 'Xuất kho' }] }, { name: 'crkfsmc', label: 'Tên phương thức', required: true, placeholder: 'Vui lòng nhập tên' }, { name: 'zt', label: 'Hiệu lực' }, { name: 'CreatorCode', label: 'Người tạo', hideInForm: true }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'ProductCrkfs_GetFormJson', submitAction: 'ProductCrkfs_SubmitForm', deleteAction: 'ProductCrkfs_DeleteForm' }} />
      </Mau3Scope>
    </Shell>
  );
}
