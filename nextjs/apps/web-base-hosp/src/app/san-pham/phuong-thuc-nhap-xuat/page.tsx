import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';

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
      {/* dot-3307 premium phụ: hero đầu trang như trang chủ/thông báo
          (gradient teal, eyebrow nhóm, chip điểm chính thật của màn),
          thay h1 trần; chỉ trình bày, config/API giữ nguyên. */}
      <header className="his-hero relative overflow-hidden">
        <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-20 h-48 w-48 rounded-full bg-teal-300/20 blur-3xl" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-24 left-1/3 h-40 w-40 rounded-full bg-emerald-300/10 blur-3xl" />
        <div className="relative">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-teal-200">
            Danh mục sản phẩm · Base HOSP
          </p>
          <h1 className="mt-1 text-[clamp(1.5rem,6vw,2rem)] font-extrabold leading-tight tracking-tight">
            Phương thức nhập/xuất
          </h1>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-teal-50 sm:text-[15px]">
            Danh mục phương thức nhập kho và xuất kho sản phẩm, phân biệt rõ cờ xuất/nhập kho để nghiệp vụ kho dùng đúng chiều giao dịch.
          </p>
          <ul aria-label="Điểm chính của màn Phương thức nhập/xuất" className="mt-4 flex flex-wrap gap-2">
            <li className="inline-flex min-h-[36px] items-center rounded-full bg-white/10 px-3 py-1 text-[13px] font-semibold text-teal-50 ring-1 ring-white/25">Nhập kho</li>
            <li className="inline-flex min-h-[36px] items-center rounded-full bg-white/10 px-3 py-1 text-[13px] font-semibold text-teal-50 ring-1 ring-white/25">Xuất kho</li>
            <li className="inline-flex min-h-[36px] items-center rounded-full bg-white/10 px-3 py-1 text-[13px] font-semibold text-teal-50 ring-1 ring-white/25">Hiệu lực rõ ràng</li>
            <li className="inline-flex min-h-[36px] items-center rounded-full bg-white/10 px-3 py-1 text-[13px] font-semibold text-teal-50 ring-1 ring-white/25">Dữ liệu thật qua API gốc</li>
          </ul>
        </div>
      </header>
      <BaseCrudClient config={{ title: "Phương thức nhập/xuất", keywordPlaceholder: 'Tên', description: "Phương thức nhập/xuất sản phẩm: danh mục phương thức nhập/xuất kho sản phẩm. Dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc.", listAction: 'ProductCrkfs_GetCrkfsGridJson', idField: 'Id', fields: [{ name: 'crkbz', label: 'Cờ xuất/nhập kho', type: 'select', required: true, defaultValue: '0', options: [{ value: '0', label: 'Nhập kho' }, { value: '1', label: 'Xuất kho' }] }, { name: 'crkfsmc', label: 'Tên phương thức', required: true, placeholder: 'Vui lòng nhập tên' }, { name: 'zt', label: 'Hiệu lực' }, { name: 'CreatorCode', label: 'Người tạo', hideInForm: true }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'ProductCrkfs_GetFormJson', submitAction: 'ProductCrkfs_SubmitForm', deleteAction: 'ProductCrkfs_DeleteForm' }} />
    </Shell>
  );
}
