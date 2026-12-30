import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';
import { Mau3Scope } from '../../thanh-toan/ThanhToanFinanceScope';

// dot-2603 (review102 X-21): title riêng từng trang (WCAG 2.4.2),
// tên trang khớp h1/menu gốc + hậu tố portal như forbidden/page.tsx.
export const metadata: Metadata = {
  title: 'Phân loại phí phục hồi | Base HOSP',
};

export const dynamic = 'force-dynamic';

/**
 * Phân loại phí phục hồi (RehabChargeClassification) — dot-147 Base parity: trang thật đọc/ghi qua BFF /api/base
 * ← BaseController trên HOSP.API (bọc controller gốc .NET Base), thay stub
 * MasterDataPage/BlockedPanel cũ. Không nút giả: action backend không phủ
 * thì không hiện (xem note trên trang nếu có).
 * dot-2579 review94 slice1 (A428 Index): lưới đúng Index gốc
 * Mã/Tên/Mã đầu chữ/Hiệu lực/audit/Thứ tự cuối, form giữ
 * Tên/Mã/Mã đầu chữ/px/zt đúng Form gốc bằng field cột-only/
 * form-only (tiền lệ dot-2502/2503); Form gốc không thuộc tính
 * placeholder nên placeholder rỗng thay trùng nhãn mặc định.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      {/* Mẫu 3 (S5): đầu trang trắng nghiêm túc một màu xanh biển
          đậm, nhãn nhóm và phạm vi thật của màn,
          thay h1 trần; chỉ trình bày, config/API giữ nguyên. */}
      <header className="w-full max-w-none rounded-lg border border-slate-200 border-t-4 border-t-[#073B5C] bg-white p-4 sm:p-6">
        <div className="grid w-full gap-5 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-wider text-[#073B5C]"><span aria-hidden="true" className="mr-1.5 inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-[#073B5C] align-middle" />
              Phục hồi chức năng · Base HOSP
            </p>
            <h1 className="mt-2 text-2xl font-bold leading-tight tracking-tight text-slate-900">
              Phân loại phí phục hồi
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-[15px]">
              Phân loại phí phục hồi chức năng theo mã, tên và mã đầu chữ, giúp tìm nhanh khi lập hạng mục thu phí cho người bệnh.
            </p>
            <ul aria-label="Điểm chính của màn Phân loại phí phục hồi" className="mt-4 flex flex-wrap gap-2">
              <li className="inline-flex min-h-[32px] items-center rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[13px] font-medium text-slate-700">Mã và tên</li>
              <li className="inline-flex min-h-[32px] items-center rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[13px] font-medium text-slate-700">Mã đầu chữ</li>
              <li className="inline-flex min-h-[32px] items-center rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[13px] font-medium text-slate-700">Thứ tự hiển thị</li>
              <li className="inline-flex min-h-[32px] items-center rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[13px] font-medium text-slate-700">Hiệu lực rõ ràng</li>
            </ul>
          </div>
          {/* Mẫu 3 (S5): khung phạm vi thật của màn. */}
          <aside aria-label="Tóm tắt phạm vi màn hình" className="min-w-0 rounded-lg border border-slate-200 bg-slate-50 p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#073B5C]">Phạm vi màn hình</p>
            <ul className="mt-3 space-y-3">
              <li className="flex min-w-0 items-start gap-2.5"><span aria-hidden="true" className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#073B5C]" /><span className="min-w-0"><span className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">Trường chính</span><span className="mt-0.5 block break-words text-sm font-semibold leading-snug text-slate-900">Mã, tên và mã đầu chữ</span></span></li>
              <li className="flex min-w-0 items-start gap-2.5"><span aria-hidden="true" className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#073B5C]" /><span className="min-w-0"><span className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">Tìm nhanh</span><span className="mt-0.5 block break-words text-sm font-semibold leading-snug text-slate-900">Theo tên, mã hoặc mã đầu chữ</span></span></li>
              <li className="flex min-w-0 items-start gap-2.5"><span aria-hidden="true" className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#073B5C]" /><span className="min-w-0"><span className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">Thứ tự</span><span className="mt-0.5 block break-words text-sm font-semibold leading-snug text-slate-900">Vị trí hiển thị danh mục</span></span></li>
            </ul>
          </aside>
        </div>
      </header>

      {/* Mẫu 3 (S5): hướng dẫn thao tác thật của màn. */}
      <Mau3Scope>
      <section aria-label="Cách làm việc với phân loại phí phục hồi" className="mt-4 grid w-full grid-cols-1 gap-3 sm:grid-cols-3">
        <article className="min-w-0 rounded-lg border border-slate-200 bg-white p-4 sm:p-5">
          <p aria-hidden="true" className="flex h-9 w-9 items-center justify-center rounded-md bg-[#073B5C] text-base font-bold text-white">1</p>
          <h2 className="mt-3 text-base font-bold leading-snug text-slate-900">Đặt mã và tên</h2>
          <p className="mt-1 text-sm leading-relaxed text-slate-600">Mã, tên và mã đầu chữ đều bắt buộc để tìm nhanh khi lập hạng mục thu phí.</p>
        </article>
        <article className="min-w-0 rounded-lg border border-slate-200 bg-white p-4 sm:p-5">
          <p aria-hidden="true" className="flex h-9 w-9 items-center justify-center rounded-md bg-[#073B5C] text-base font-bold text-white">2</p>
          <h2 className="mt-3 text-base font-bold leading-snug text-slate-900">Giữ mã đầu chữ đúng</h2>
          <p className="mt-1 text-sm leading-relaxed text-slate-600">Mã đầu chữ là chữ cái đầu của tên, dùng cho tìm kiếm gõ tắt.</p>
        </article>
        <article className="min-w-0 rounded-lg border border-slate-200 bg-white p-4 sm:p-5">
          <p aria-hidden="true" className="flex h-9 w-9 items-center justify-center rounded-md bg-[#073B5C] text-base font-bold text-white">3</p>
          <h2 className="mt-3 text-base font-bold leading-snug text-slate-900">Sắp thứ tự hiển thị</h2>
          <p className="mt-1 text-sm leading-relaxed text-slate-600">Thứ tự quyết định vị trí phân loại trong danh sách chọn của hạng mục phí.</p>
        </article>
      </section>
      <BaseCrudClient config={{ title: "Phân loại phí phục hồi", keywordPlaceholder: 'Tên/Mã/Mã đầu chữ', description: "Phân loại phí phục hồi chức năng: danh mục phân loại phí phục hồi. Dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc.", listAction: 'RehabChargeClassification_GetRehabChargeClassificationList', idField: 'sfflId', fields: [{ name: 'Code', label: 'Mã', hideInForm: true }, { name: 'Name', label: 'Tên', required: true, placeholder: '' }, { name: 'Code', label: 'Mã', required: true, hideInTable: true, placeholder: '' }, { name: 'py', label: 'Mã đầu chữ' , required: true, placeholder: ''}, { name: 'px', label: 'Thứ tự', type: 'number', step: '1', hideInTable: true, placeholder: '' }, { name: 'zt', label: 'Hiệu lực' }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }, { name: 'px', label: 'Thứ tự', hideInForm: true }], formAction: 'RehabChargeClassification_GetFormJson', submitAction: 'RehabChargeClassification_SubmitForm', deleteAction: 'RehabChargeClassification_DeleteForm' }} />
      </Mau3Scope>
    </Shell>
  );
}
