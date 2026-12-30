import type { Metadata } from 'next';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { Shell } from '@/components/Shell';
import { SysDictionary } from '@/components/SysDictionary';
import { requireOperator } from '@/lib/require-operator';

// dot-2603 (review102 X-21): title riêng từng trang (WCAG 2.4.2),
// tên trang khớp h1/menu gốc + hậu tố portal như forbidden/page.tsx.
export const metadata: Metadata = {
  title: 'Loại từ điển | Base HOSP',
};

export const dynamic = 'force-dynamic';

/**
 * /tu-dien/loai-tu-dien — Loại từ điển (dot-127 #140, lấp stub ItemsType DB
 * Base HOSP nội bộ). Danh sách loại chỉ-đọc qua BFF /api/tu-dien ← BaseAPI
 * `POST api/system/GetItemDetailsList` (app-token His.NextJS, probe-gate
 * 2026-12-14: code 10000, 72 loại / 388 mục) — dùng chung component
 * SysDictionary với /tu-dien: mức 1 là danh sách loại kèm số mục, bấm
 * "Xem mục" xem mục con tại chỗ, không nhân bản logic.
 * Giới hạn trung thực: tên loại là mã hệ thống hiển thị nguyên văn, không tự
 * dịch; vài loại 0 mục hoặc loại test (test1803151207…) hiện đúng dữ liệu
 * gốc; cây cha–con của ItemsType gốc không có trong dữ liệu GetItemDetailsList
 * nên không vẽ cây giả. dot-2394 A091: ô Cấp trên trong form quản trị
 * là select ItemsType_GetTreeSelectJson như ItemsType/Form gốc
 * (bindSelect ParentId); dot-2450 review50: nhãn/thứ tự cột
 * Tên/Mã/Thứ tự/Ghi chú/Hiệu lực đúng Areas/Sys ItemsType
 * Index/Form gốc (trước Tên loại/Mã loại/Mô tả/Trạng thái,
 * Description trước px). dot-2609 review104 X-02: placeholder
 * Name/Code "Vui lòng nhập tên/mã" nguyên văn Areas/Sys
 * ItemsType/Form gốc (Views/ItemsType/Form gốc là stub rỗng);
 * px/Description gốc không thuộc tính placeholder nên rỗng.
 * A090 GetTreeJson là cây trái ItemsData/Index
 * gốc, đã nối ở /tu-dien (ItemsDataByType) nên không nhân bản tại đây.
 */
export default async function DictionaryTypesPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      {/* dot-3306 premium hệ thống/từ điển: hero đồng bộ trang chủ/thông báo
          (phẳng một màu xanh biển, eyebrow, chip tài khoản + phạm vi), chỉ trình bày. */}
      <header className="his-hero relative w-full rounded-lg border border-[#D7E6EF] border-l-4 border-l-[#003087] bg-white p-4 text-slate-900 shadow-none [background-image:none] sm:p-6">
        <div className="relative grid w-full gap-4 lg:grid-cols-[minmax(0,1fr)_17rem] lg:items-start">
          <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#003087]">
            Từ điển · Base HOSP
          </p>
          <h1 className="mt-1 text-2xl font-extrabold leading-tight tracking-tight text-[#003087] sm:text-3xl">
            Loại từ điển
          </h1>
          <p className="mt-2 w-full text-sm leading-relaxed text-slate-700 sm:text-[15px]">
            Loại từ điển (SysItemsType) nhóm các mục từ điển dùng chung: danh sách loại kèm số mục con, mã loại là mã hệ thống hiển thị nguyên văn (ví dụ OrganizeType, DoctorTitle). Dữ liệu thật từ BaseAPI qua máy chủ, phần ghi ở mục quản trị bên dưới. Vài loại hiện 0 mục hoặc là loại test của hệ thống gốc, hiển thị đúng dữ liệu, không lọc bỏ.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <p className="inline-flex min-h-[44px] max-w-full flex-wrap items-center gap-x-2 gap-y-1 rounded-full bg-[#E8F3F9] px-3 py-1.5 text-sm text-[#003087] ring-1 ring-[#B9D6E6]">
              Tài khoản hiện tại:{' '}
              <strong className="break-all text-[#003087]">{operator.userCode ?? operator.userName ?? ''}</strong>
            </p>
            <p className="inline-flex min-h-[44px] items-center rounded-full bg-white px-3 py-1.5 text-sm font-medium text-[#003087] ring-1 ring-[#B9D6E6]">
              Danh sách loại · Số mục con
            </p>
          </div>
          </div>
          {/* dot-3315 premium đợt 4: thẻ kính tóm tắt phạm vi thật của màn hình trong hero. */}
          <aside aria-label="Tóm tắt phạm vi màn hình" className="min-w-0 rounded-lg border border-[#D7E6EF] bg-white p-4">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#003087]">Phạm vi màn hình</p>
            <ul className="mt-3 space-y-3">
              <li className="flex min-w-0 items-start gap-2.5"><span aria-hidden="true" className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#003087]" /><span className="min-w-0"><span className="block text-[11px] font-bold uppercase tracking-[0.14em] text-slate-600">Danh sách loại</span><span className="mt-0.5 block break-words text-sm font-semibold leading-snug text-[#003087]">Kèm số mục con</span></span></li>
              <li className="flex min-w-0 items-start gap-2.5"><span aria-hidden="true" className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#003087]" /><span className="min-w-0"><span className="block text-[11px] font-bold uppercase tracking-[0.14em] text-slate-600">Mã loại</span><span className="mt-0.5 block break-words text-sm font-semibold leading-snug text-[#003087]">Nguyên văn hệ thống</span></span></li>
              <li className="flex min-w-0 items-start gap-2.5"><span aria-hidden="true" className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#003087]" /><span className="min-w-0"><span className="block text-[11px] font-bold uppercase tracking-[0.14em] text-slate-600">Quản trị loại</span><span className="mt-0.5 block break-words text-sm font-semibold leading-snug text-[#003087]">Mục quản trị bên dưới</span></span></li>
            </ul>
          </aside>
        </div>
      </header>

      {/* dot-3315 premium đợt 4: thẻ hướng dẫn thao tác thật của màn hình, chỉ trình bày. */}
      <section aria-label="Cách làm việc với loại từ điển" className="mt-4 grid w-full grid-cols-1 gap-3 sm:grid-cols-3">
        <article className="relative min-w-0 overflow-hidden rounded-lg border border-[#D7E6EF] bg-white p-4 before:absolute before:inset-x-0 before:top-0 before:h-1 before:bg-[#003087] sm:p-6">
          <p aria-hidden="true" className="flex h-10 w-10 items-center justify-center rounded-md bg-[#003087] text-base font-extrabold text-white">1</p>
          <h2 className="mt-3 text-base font-bold leading-snug text-slate-900">Xem loại và số mục con</h2>
          <p className="mt-1 text-sm leading-relaxed text-slate-600">Số mục con cho biết loại đang chứa bao nhiêu mục từ điển dùng chung.</p>
        </article>
        <article className="relative min-w-0 overflow-hidden rounded-lg border border-[#D7E6EF] bg-white p-4 before:absolute before:inset-x-0 before:top-0 before:h-1 before:bg-[#003087] sm:p-6">
          <p aria-hidden="true" className="flex h-10 w-10 items-center justify-center rounded-md bg-[#003087] text-base font-extrabold text-white">2</p>
          <h2 className="mt-3 text-base font-bold leading-snug text-slate-900">Mở mục của từng loại</h2>
          <p className="mt-1 text-sm leading-relaxed text-slate-600">Xem mục con ngay tại chỗ để đối chiếu tên, mã và trạng thái.</p>
        </article>
        <article className="relative min-w-0 overflow-hidden rounded-lg border border-[#D7E6EF] bg-white p-4 before:absolute before:inset-x-0 before:top-0 before:h-1 before:bg-[#003087] sm:p-6">
          <p aria-hidden="true" className="flex h-10 w-10 items-center justify-center rounded-md bg-[#003087] text-base font-extrabold text-white">3</p>
          <h2 className="mt-3 text-base font-bold leading-snug text-slate-900">Quản trị ở mục bên dưới</h2>
          <p className="mt-1 text-sm leading-relaxed text-slate-600">Thêm hoặc sửa loại ở phần quản trị, gồm cấp trên, thứ tự, ghi chú và hiệu lực.</p>
        </article>
      </section>

      <SysDictionary />
      <BaseCrudClient config={{ title: "Quản trị loại từ điển", keywordPlaceholder: 'Tên/Mã', description: "Đọc/ghi thật qua API gốc, đúng thao tác của hệ thống Base gốc. Phần đọc phía trên giữ nguyên.", listAction: 'ItemsType_GetTreeGridJson', idField: 'Id', fields: [{ name: 'ParentId', label: 'Cấp trên', type: 'select', optionsAction: 'ItemsType_GetTreeSelectJson', hideInTable: true }, { name: 'Name', label: 'Tên', required: true, placeholder: 'Vui lòng nhập tên' }, { name: 'Code', label: 'Mã', required: true, placeholder: 'Vui lòng nhập mã' }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1', placeholder: '' }, { name: 'Description', label: 'Ghi chú', type: 'textarea', placeholder: '' }, { name: 'zt', label: 'Hiệu lực' }, { name: 'CreatorCode', label: 'Người tạo', hideInForm: true }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'ItemsType_GetFormJson', submitAction: 'ItemsType_SubmitForm' }} />
    </Shell>
  );
}
