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
      {/* dot-3306 premium he thong/tu dien: hero dong bo trang chu/thong bao
          (gradient teal, eyebrow, chip tai khoan + pham vi), chi trinh bay. */}
      <header className="his-hero relative overflow-hidden">
        <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-20 h-48 w-48 rounded-full bg-teal-300/20 blur-3xl" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-24 right-40 h-40 w-40 rounded-full bg-cyan-200/10 blur-3xl" />
        <div className="relative">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-teal-200">
            Hệ thống · Base HOSP
          </p>
          <h1 className="mt-1 text-[clamp(1.5rem,6vw,2rem)] font-extrabold leading-tight tracking-tight">
            Cấu hình toàn cục
          </h1>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-teal-50 sm:text-[15px]">
            Các tham số cấu hình hệ thống theo mã, áp dụng toàn cục cho cổng quản trị. Dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <p className="inline-flex min-h-[44px] max-w-full flex-wrap items-center gap-x-2 gap-y-1 rounded-full bg-white/10 px-3 py-1.5 text-sm text-teal-50 ring-1 ring-white/25">
              Tài khoản hiện tại:{' '}
              <strong className="break-all text-white">{operator.userCode ?? operator.userName ?? ''}</strong>
            </p>
            <p className="inline-flex min-h-[44px] items-center rounded-full bg-teal-300/15 px-3 py-1.5 text-sm font-medium text-teal-50 ring-1 ring-teal-200/30">
              Ghi nhạy cảm · Chỉ tài khoản quản trị nên sửa
            </p>
          </div>
        </div>
      </header>
      <BaseCrudClient config={{ title: "Cấu hình toàn cục", keywordPlaceholder: 'Tên/Mã', description: "Cấu hình toàn cục: các tham số cấu hình hệ thống theo mã. Dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc.", listAction: 'SysGlobalConfig_GetGridJson', idField: 'Id', fields: [{ name: 'Name', label: 'Tên', required: true, placeholder: 'Vui lòng nhập tên' }, { name: 'Code', label: 'Mã', required: true, placeholder: 'Vui lòng nhập mã' }, { name: 'Value', label: 'Giá trị', required: true, placeholder: 'Vui lòng nhập giá trị' }, { name: 'Memo', label: 'Mô tả', placeholder: '' }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1', placeholder: '' }, { name: 'zt', label: 'Hiệu lực' }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'SysGlobalConfig_GetFormJson', submitAction: 'SysGlobalConfig_SubmitForm', note: "Cấu hình toàn cục là ghi nhạy cảm — chỉ tài khoản quản trị nên sửa." }} />
    </Shell>
  );
}
