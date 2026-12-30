import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';

// dot-2603 (review102 X-21): title riêng từng trang (WCAG 2.4.2),
// tên trang khớp h1/menu gốc + hậu tố portal như forbidden/page.tsx.
export const metadata: Metadata = {
  title: 'Cấu hình toàn cục | Base HOSP',
};

export const dynamic = 'force-dynamic';

/**
 * Cấu hình toàn cục (SysGlobalConfig) — dot-147 Base parity: trang thật đọc/ghi qua BFF /api/base
 * ← BaseController trên HOSP.API (bọc controller gốc .NET Base), thay stub
 * MasterDataPage/BlockedPanel cũ. Không nút giả: action backend không phủ
 * thì không hiện (xem note trên trang nếu có).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      {/* Mẫu 3: đầu trang trắng nghiêm túc, xanh biển đậm một màu,
          trải hết chiều ngang; chỉ trình bày. */}
      <header className="w-full border border-[#D7E6F0] border-t-4 border-t-[#073B5C] bg-white px-4 py-5 text-slate-900 shadow-sm sm:px-6">
        <div className="grid w-full gap-5 lg:grid-cols-[minmax(0,1fr)_17rem] lg:items-end">
          <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#073B5C]">
            Hệ thống · Base HOSP
          </p>
          <h1 className="mt-1 text-[clamp(1.5rem,6vw,2rem)] font-extrabold leading-tight tracking-tight text-[#073B5C]">
            Cấu hình toàn cục
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-[15px]">
            Các tham số cấu hình hệ thống theo mã, áp dụng toàn cục cho cổng quản trị. Dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <p className="inline-flex min-h-[44px] max-w-full flex-wrap items-center gap-x-2 gap-y-1 rounded-full bg-[#F4F9FC] px-3 py-1.5 text-sm text-slate-600 ring-1 ring-[#C7DFEE]">
              Tài khoản hiện tại:{' '}
              <strong className="break-all text-[#073B5C]">{operator.userCode ?? operator.userName ?? ''}</strong>
            </p>
            <p className="inline-flex min-h-[44px] items-center rounded-full bg-[#F4F9FC] px-3 py-1.5 text-sm font-medium text-slate-600 ring-1 ring-[#C7DFEE]">
              Ghi nhạy cảm · Chỉ tài khoản quản trị nên sửa
            </p>
          </div>
          </div>
          {/* Mẫu 3: hộp tóm tắt phạm vi thật của màn hình, nền xanh nhạt một màu. */}
          <aside aria-label="Tóm tắt phạm vi màn hình" className="min-w-0 rounded-lg bg-[#F4F9FC] p-4 border border-[#D7E6F0] shadow-none ring-1 ring-[#C7DFEE] ">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#073B5C]">Phạm vi màn hình</p>
            <ul className="mt-3 space-y-3">
              <li className="flex min-w-0 items-start gap-2.5"><span aria-hidden="true" className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#073B5C] ring-4 ring-[#E3F0F7]" /><span className="min-w-0"><span className="block text-[11px] font-bold uppercase tracking-[0.14em] text-[#073B5C]">Phạm vi</span><span className="mt-0.5 block break-words text-sm font-semibold leading-snug text-slate-900">Áp dụng toàn cục</span></span></li>
              <li className="flex min-w-0 items-start gap-2.5"><span aria-hidden="true" className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#073B5C] ring-4 ring-[#E3F0F7]" /><span className="min-w-0"><span className="block text-[11px] font-bold uppercase tracking-[0.14em] text-[#073B5C]">Trường chính</span><span className="mt-0.5 block break-words text-sm font-semibold leading-snug text-slate-900">Tên, mã và giá trị</span></span></li>
              <li className="flex min-w-0 items-start gap-2.5"><span aria-hidden="true" className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#073B5C] ring-4 ring-[#E3F0F7]" /><span className="min-w-0"><span className="block text-[11px] font-bold uppercase tracking-[0.14em] text-[#073B5C]">Mức thận trọng</span><span className="mt-0.5 block break-words text-sm font-semibold leading-snug text-slate-900">Ghi nhạy cảm</span></span></li>
            </ul>
          </aside>
        </div>
      </header>

      {/* dot-3315 premium đợt 4: thẻ hướng dẫn thao tác thật của màn hình, chỉ trình bày. */}
      <section aria-label="Cách làm việc với cấu hình toàn cục" className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <article className="group relative min-w-0 overflow-hidden rounded-lg border border-[#E3F0F7] bg-white p-4 pt-5 shadow-sm transition duration-200 before:absolute before:inset-x-0 before:top-0 before:h-1 before:bg-[#073B5C] hover:border-[#C7DFEE] hover:shadow-md  sm:p-5 sm:pt-6">
          <p aria-hidden="true" className="flex h-10 w-10 items-center justify-center rounded-md bg-[#073B5C] text-base font-extrabold text-white shadow-sm ring-1 ring-[#C7DFEE]">1</p>
          <h2 className="mt-3 text-base font-bold leading-snug text-slate-900">Tra theo tên hoặc mã</h2>
          <p className="mt-1 text-sm leading-relaxed text-slate-600">Tìm đúng tham số trước khi mở biểu mẫu để tránh sửa nhầm cấu hình đang dùng.</p>
        </article>
        <article className="group relative min-w-0 overflow-hidden rounded-lg border border-[#E3F0F7] bg-white p-4 pt-5 shadow-sm transition duration-200 before:absolute before:inset-x-0 before:top-0 before:h-1 before:bg-[#073B5C] hover:border-[#C7DFEE] hover:shadow-md  sm:p-5 sm:pt-6">
          <p aria-hidden="true" className="flex h-10 w-10 items-center justify-center rounded-md bg-[#073B5C] text-base font-extrabold text-white shadow-sm ring-1 ring-[#C7DFEE]">2</p>
          <h2 className="mt-3 text-base font-bold leading-snug text-slate-900">Kiểm tra giá trị trước khi lưu</h2>
          <p className="mt-1 text-sm leading-relaxed text-slate-600">Giá trị mới áp dụng toàn cục cho cổng quản trị, không chỉ riêng một khoa hay một cơ sở.</p>
        </article>
        <article className="group relative min-w-0 overflow-hidden rounded-lg border border-[#E3F0F7] bg-white p-4 pt-5 shadow-sm transition duration-200 before:absolute before:inset-x-0 before:top-0 before:h-1 before:bg-[#073B5C] hover:border-[#C7DFEE] hover:shadow-md  sm:p-5 sm:pt-6">
          <p aria-hidden="true" className="flex h-10 w-10 items-center justify-center rounded-md bg-[#073B5C] text-base font-extrabold text-white shadow-sm ring-1 ring-[#C7DFEE]">3</p>
          <h2 className="mt-3 text-base font-bold leading-snug text-slate-900">Chỉ tài khoản quản trị nên sửa</h2>
          <p className="mt-1 text-sm leading-relaxed text-slate-600">Mô tả và thứ tự giúp người sau hiểu tham số; thay đổi cần có lý do rõ ràng.</p>
        </article>
      </section>

      <BaseCrudClient config={{ title: "Cấu hình toàn cục", keywordPlaceholder: 'Tên/Mã', description: "Cấu hình toàn cục: các tham số cấu hình hệ thống theo mã. Dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc.", listAction: 'SysGlobalConfig_GetGridJson', idField: 'Id', fields: [{ name: 'Name', label: 'Tên', required: true, placeholder: 'Vui lòng nhập tên' }, { name: 'Code', label: 'Mã', required: true, placeholder: 'Vui lòng nhập mã' }, { name: 'Value', label: 'Giá trị', required: true, placeholder: 'Vui lòng nhập giá trị' }, { name: 'Memo', label: 'Mô tả', placeholder: '' }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1', placeholder: '' }, { name: 'zt', label: 'Hiệu lực' }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'SysGlobalConfig_GetFormJson', submitAction: 'SysGlobalConfig_SubmitForm', note: "Cấu hình toàn cục là ghi nhạy cảm — chỉ tài khoản quản trị nên sửa." }} />
    </Shell>
  );
}
