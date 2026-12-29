import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';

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
      {/* dot-3307 premium phụ: hero đầu trang như trang chủ/thông báo
          (gradient teal, eyebrow nhóm, chip điểm chính thật của màn),
          thay h1 trần; chỉ trình bày, config/API giữ nguyên. */}
      <header className="his-hero relative overflow-hidden">
        <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-20 h-48 w-48 rounded-full bg-teal-300/20 blur-3xl" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-24 left-1/3 h-40 w-40 rounded-full bg-emerald-300/10 blur-3xl" />
        <div className="relative">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-teal-200">
            Phục hồi chức năng · Base HOSP
          </p>
          <h1 className="mt-1 text-[clamp(1.5rem,6vw,2rem)] font-extrabold leading-tight tracking-tight">
            Phân loại phí phục hồi
          </h1>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-teal-50 sm:text-[15px]">
            Phân loại phí phục hồi chức năng theo mã, tên và mã đầu chữ, giúp tìm nhanh khi lập hạng mục thu phí cho người bệnh.
          </p>
          <ul aria-label="Điểm chính của màn Phân loại phí phục hồi" className="mt-4 flex flex-wrap gap-2">
            <li className="inline-flex min-h-[36px] items-center rounded-full bg-white/10 px-3 py-1 text-[13px] font-semibold text-teal-50 ring-1 ring-white/25">Mã và tên</li>
            <li className="inline-flex min-h-[36px] items-center rounded-full bg-white/10 px-3 py-1 text-[13px] font-semibold text-teal-50 ring-1 ring-white/25">Mã đầu chữ</li>
            <li className="inline-flex min-h-[36px] items-center rounded-full bg-white/10 px-3 py-1 text-[13px] font-semibold text-teal-50 ring-1 ring-white/25">Thứ tự hiển thị</li>
            <li className="inline-flex min-h-[36px] items-center rounded-full bg-white/10 px-3 py-1 text-[13px] font-semibold text-teal-50 ring-1 ring-white/25">Hiệu lực rõ ràng</li>
          </ul>
        </div>
      </header>
      <BaseCrudClient config={{ title: "Phân loại phí phục hồi", keywordPlaceholder: 'Tên/Mã/Mã đầu chữ', description: "Phân loại phí phục hồi chức năng: danh mục phân loại phí phục hồi. Dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc.", listAction: 'RehabChargeClassification_GetRehabChargeClassificationList', idField: 'sfflId', fields: [{ name: 'Code', label: 'Mã', hideInForm: true }, { name: 'Name', label: 'Tên', required: true, placeholder: '' }, { name: 'Code', label: 'Mã', required: true, hideInTable: true, placeholder: '' }, { name: 'py', label: 'Mã đầu chữ' , required: true, placeholder: ''}, { name: 'px', label: 'Thứ tự', type: 'number', step: '1', hideInTable: true, placeholder: '' }, { name: 'zt', label: 'Hiệu lực' }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }, { name: 'px', label: 'Thứ tự', hideInForm: true }], formAction: 'RehabChargeClassification_GetFormJson', submitAction: 'RehabChargeClassification_SubmitForm', deleteAction: 'RehabChargeClassification_DeleteForm' }} />
    </Shell>
  );
}
