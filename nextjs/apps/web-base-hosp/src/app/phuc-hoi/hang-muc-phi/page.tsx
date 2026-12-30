import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';
import { Mau3Scope } from '../../thanh-toan/ThanhToanFinanceScope';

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
      {/* Mẫu 3 (S5): đầu trang trắng nghiêm túc một màu xanh biển
          đậm, nhãn nhóm và phạm vi thật của màn,
          thay h1 trần; chỉ trình bày, config/API giữ nguyên. */}
      <header className="w-full max-w-none rounded-lg border border-slate-200 border-t-4 border-t-[#003087] bg-white p-4 sm:p-6">
        <div className="grid w-full gap-5 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-wider text-[#003087]"><span aria-hidden="true" className="mr-1.5 inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-[#003087] align-middle" />
              Phục hồi chức năng · Base HOSP
            </p>
            <h1 className="mt-2 text-2xl font-bold leading-tight tracking-tight text-slate-900">
              Hạng mục phí phục hồi
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-[15px]">
              Hạng mục thu phí phục hồi chức năng theo phân loại phí, tính theo số lần dịch vụ hoặc theo thời lượng, đúng thao tác tạo mới và sửa của màn gốc.
            </p>
            <ul aria-label="Điểm chính của màn Hạng mục phí phục hồi" className="mt-4 flex flex-wrap gap-2">
              <li className="inline-flex min-h-[32px] items-center rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[13px] font-medium text-slate-700">Theo phân loại phí</li>
              <li className="inline-flex min-h-[32px] items-center rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[13px] font-medium text-slate-700">Số lần dịch vụ</li>
              <li className="inline-flex min-h-[32px] items-center rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[13px] font-medium text-slate-700">Theo thời lượng</li>
              <li className="inline-flex min-h-[32px] items-center rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[13px] font-medium text-slate-700">Dữ liệu thật qua API gốc</li>
            </ul>
          </div>
          {/* Mẫu 3 (S5): khung phạm vi thật của màn. */}
          <aside aria-label="Tóm tắt phạm vi màn hình" className="min-w-0 rounded-lg border border-slate-200 bg-slate-50 p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#003087]">Phạm vi màn hình</p>
            <ul className="mt-3 space-y-3">
              <li className="flex min-w-0 items-start gap-2.5"><span aria-hidden="true" className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#003087]" /><span className="min-w-0"><span className="block text-[11px] font-bold uppercase tracking-wider text-slate-600">Phân loại</span><span className="mt-0.5 block break-words text-sm font-semibold leading-snug text-slate-900">Theo phân loại phí phục hồi</span></span></li>
              <li className="flex min-w-0 items-start gap-2.5"><span aria-hidden="true" className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#003087]" /><span className="min-w-0"><span className="block text-[11px] font-bold uppercase tracking-wider text-slate-600">Cách tính</span><span className="mt-0.5 block break-words text-sm font-semibold leading-snug text-slate-900">Số lần dịch vụ hoặc thời lượng</span></span></li>
              <li className="flex min-w-0 items-start gap-2.5"><span aria-hidden="true" className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#003087]" /><span className="min-w-0"><span className="block text-[11px] font-bold uppercase tracking-wider text-slate-600">Thao tác</span><span className="mt-0.5 block break-words text-sm font-semibold leading-snug text-slate-900">Tạo mới và sửa như màn gốc</span></span></li>
            </ul>
          </aside>
        </div>
      </header>

      {/* Mẫu 3 (S5): hướng dẫn thao tác thật của màn. */}
      <Mau3Scope>
      <section aria-label="Cách làm việc với hạng mục phí phục hồi" className="mt-4 grid w-full grid-cols-1 gap-3 sm:grid-cols-3">
        <article className="min-w-0 rounded-lg border border-slate-200 bg-white p-4 sm:p-5">
          <p aria-hidden="true" className="flex h-9 w-9 items-center justify-center rounded-md bg-[#003087] text-base font-bold text-white">1</p>
          <h2 className="mt-3 text-base font-bold leading-snug text-slate-900">Chọn phân loại trước</h2>
          <p className="mt-1 text-sm leading-relaxed text-slate-600">Hạng mục thuộc một phân loại phí; tạo phân loại trước nếu chưa có.</p>
        </article>
        <article className="min-w-0 rounded-lg border border-slate-200 bg-white p-4 sm:p-5">
          <p aria-hidden="true" className="flex h-9 w-9 items-center justify-center rounded-md bg-[#003087] text-base font-bold text-white">2</p>
          <h2 className="mt-3 text-base font-bold leading-snug text-slate-900">Chọn phương thức tính phí</h2>
          <p className="mt-1 text-sm leading-relaxed text-slate-600">Tính theo số lần dịch vụ hoặc theo thời lượng, đúng cách thu của hạng mục.</p>
        </article>
        <article className="min-w-0 rounded-lg border border-slate-200 bg-white p-4 sm:p-5">
          <p aria-hidden="true" className="flex h-9 w-9 items-center justify-center rounded-md bg-[#003087] text-base font-bold text-white">3</p>
          <h2 className="mt-3 text-base font-bold leading-snug text-slate-900">Không xóa hạng mục</h2>
          <p className="mt-1 text-sm leading-relaxed text-slate-600">Màn gốc chỉ tạo mới và sửa; hạng mục không dùng nữa thì tắt hiệu lực.</p>
        </article>
      </section>
      <BaseCrudClient config={{ title: "Hạng mục phí phục hồi", keywordPlaceholder: 'Tên/Mã/Mã đầu chữ', description: "Hạng mục phí phục hồi: danh mục hạng mục thu phí phục hồi chức năng theo phân loại phí. Dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc.", listAction: 'RehabChargeItem_GetRehabChargeItemList', idField: 'sfxmId', fields: [{ name: 'Name', label: 'Tên', hideInForm: true }, { name: 'Code', label: 'Mã', hideInForm: true }, { name: 'sfflName', label: 'Phân loại', hideInForm: true }, { name: 'py', label: 'Mã đầu chữ', hideInForm: true }, { name: 'CollectionMethod', label: 'Phương thức tính phí', hideInForm: true, options: [{ value: '1', label: 'Số lần dịch vụ' }, { value: '2', label: 'Thời lượng' }] }, { name: 'zt', label: 'Hiệu lực', hideInForm: true }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }, { name: 'px', label: 'Thứ tự', hideInForm: true }, { name: 'Name', label: 'Tên', required: true, hideInTable: true, placeholder: '' }, { name: 'Code', label: 'Mã', required: true, hideInTable: true, placeholder: '' }, { name: 'py', label: 'Mã đầu chữ', required: true, hideInTable: true, placeholder: '' }, { name: 'CollectionMethod', label: 'Phương thức tính phí', type: 'select', required: true, hideInTable: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '1', label: 'Số lần dịch vụ' }, { value: '2', label: 'Thời lượng' }] }, { name: 'sfflCode', label: 'Phân loại', type: 'select', required: true, hideInTable: true, optionsAction: 'RehabChargeItem_GetsfflBindSelect' }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1', hideInTable: true, placeholder: '' }, { name: 'zt', label: 'Hiệu lực', hideInTable: true }], formAction: 'RehabChargeItem_GetFormJson', submitAction: 'RehabChargeItem_SubmitForm' }} />
      </Mau3Scope>
    </Shell>
  );
}
