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
      {/* dot-3306 premium he thong/tu dien: hero dong bo trang chu/thong bao
          (gradient xanh biển, eyebrow, chip tai khoan + pham vi), chi trinh bay. */}
      <header className="his-hero relative overflow-hidden">
        <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-20 h-48 w-48 rounded-full bg-[#9CC6DE]/20 blur-3xl" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-24 right-40 h-40 w-40 rounded-full bg-[#C7DFEE]/10 blur-3xl" />
        <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 hidden w-1/2 bg-[radial-gradient(circle_at_top_right,rgba(199,223,238,0.22),transparent_62%)] sm:block" />
        <div className="relative grid gap-5 lg:grid-cols-[minmax(0,1fr)_17rem] lg:items-end">
          <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#C7DFEE]">
            Từ điển · Base HOSP
          </p>
          <h1 className="mt-1 text-[clamp(1.5rem,6vw,2rem)] font-extrabold leading-tight tracking-tight">
            Loại từ điển
          </h1>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#F4F9FC] sm:text-[15px]">
            Loại từ điển (SysItemsType) nhóm các mục từ điển dùng chung: danh sách loại kèm số mục con, mã loại là mã hệ thống hiển thị nguyên văn (ví dụ OrganizeType, DoctorTitle). Dữ liệu thật từ BaseAPI qua máy chủ, phần ghi ở mục quản trị bên dưới. Vài loại hiện 0 mục hoặc là loại test của hệ thống gốc, hiển thị đúng dữ liệu, không lọc bỏ.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <p className="inline-flex min-h-[44px] max-w-full flex-wrap items-center gap-x-2 gap-y-1 rounded-full bg-white/10 px-3 py-1.5 text-sm text-[#F4F9FC] ring-1 ring-white/25">
              Tài khoản hiện tại:{' '}
              <strong className="break-all text-white">{operator.userCode ?? operator.userName ?? ''}</strong>
            </p>
            <p className="inline-flex min-h-[44px] items-center rounded-full bg-[#9CC6DE]/15 px-3 py-1.5 text-sm font-medium text-[#F4F9FC] ring-1 ring-[#C7DFEE]/30">
              Danh sách loại · Số mục con
            </p>
          </div>
          </div>
          {/* dot-3315 premium đợt 4: thẻ kính tóm tắt phạm vi thật của màn hình trong hero. */}
          <aside aria-label="Tóm tắt phạm vi màn hình" className="min-w-0 rounded-2xl bg-white/10 p-4 shadow-lg shadow-[#04263B]/20 ring-1 ring-white/25 backdrop-blur-sm">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#C7DFEE]">Phạm vi màn hình</p>
            <ul className="mt-3 space-y-3">
              <li className="flex min-w-0 items-start gap-2.5"><span aria-hidden="true" className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#9CC6DE] ring-4 ring-[#9CC6DE]/20" /><span className="min-w-0"><span className="block text-[11px] font-bold uppercase tracking-[0.14em] text-[#C7DFEE]">Danh sách loại</span><span className="mt-0.5 block break-words text-sm font-semibold leading-snug text-white">Kèm số mục con</span></span></li>
              <li className="flex min-w-0 items-start gap-2.5"><span aria-hidden="true" className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#9CC6DE] ring-4 ring-[#9CC6DE]/20" /><span className="min-w-0"><span className="block text-[11px] font-bold uppercase tracking-[0.14em] text-[#C7DFEE]">Mã loại</span><span className="mt-0.5 block break-words text-sm font-semibold leading-snug text-white">Nguyên văn hệ thống</span></span></li>
              <li className="flex min-w-0 items-start gap-2.5"><span aria-hidden="true" className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#9CC6DE] ring-4 ring-[#9CC6DE]/20" /><span className="min-w-0"><span className="block text-[11px] font-bold uppercase tracking-[0.14em] text-[#C7DFEE]">Quản trị loại</span><span className="mt-0.5 block break-words text-sm font-semibold leading-snug text-white">Mục quản trị bên dưới</span></span></li>
            </ul>
          </aside>
        </div>
      </header>

      {/* dot-3315 premium đợt 4: thẻ hướng dẫn thao tác thật của màn hình, chỉ trình bày. */}
      <section aria-label="Cách làm việc với loại từ điển" className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <article className="group relative min-w-0 overflow-hidden rounded-2xl border border-[#E3F0F7] bg-gradient-to-b from-white to-[#F4F9FC]/70 p-4 pt-5 shadow-sm transition duration-200 before:absolute before:inset-x-0 before:top-0 before:h-1 before:bg-gradient-to-r before:from-[#0A4D73] before:via-[#1283C3] before:to-[#5FA8CF] hover:border-[#C7DFEE] hover:shadow-md motion-safe:hover:-translate-y-0.5 sm:p-5 sm:pt-6">
          <p aria-hidden="true" className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#0A5C8C] to-[#062F49] text-base font-extrabold text-white shadow-md shadow-[#062F49]/20 ring-1 ring-[#C7DFEE]">1</p>
          <h2 className="mt-3 text-base font-bold leading-snug text-slate-900">Xem loại và số mục con</h2>
          <p className="mt-1 text-sm leading-relaxed text-slate-600">Số mục con cho biết loại đang chứa bao nhiêu mục từ điển dùng chung.</p>
        </article>
        <article className="group relative min-w-0 overflow-hidden rounded-2xl border border-[#E3F0F7] bg-gradient-to-b from-white to-[#F4F9FC]/70 p-4 pt-5 shadow-sm transition duration-200 before:absolute before:inset-x-0 before:top-0 before:h-1 before:bg-gradient-to-r before:from-[#0A4D73] before:via-[#1283C3] before:to-[#5FA8CF] hover:border-[#C7DFEE] hover:shadow-md motion-safe:hover:-translate-y-0.5 sm:p-5 sm:pt-6">
          <p aria-hidden="true" className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#0A5C8C] to-[#062F49] text-base font-extrabold text-white shadow-md shadow-[#062F49]/20 ring-1 ring-[#C7DFEE]">2</p>
          <h2 className="mt-3 text-base font-bold leading-snug text-slate-900">Mở mục của từng loại</h2>
          <p className="mt-1 text-sm leading-relaxed text-slate-600">Xem mục con ngay tại chỗ để đối chiếu tên, mã và trạng thái.</p>
        </article>
        <article className="group relative min-w-0 overflow-hidden rounded-2xl border border-[#E3F0F7] bg-gradient-to-b from-white to-[#F4F9FC]/70 p-4 pt-5 shadow-sm transition duration-200 before:absolute before:inset-x-0 before:top-0 before:h-1 before:bg-gradient-to-r before:from-[#0A4D73] before:via-[#1283C3] before:to-[#5FA8CF] hover:border-[#C7DFEE] hover:shadow-md motion-safe:hover:-translate-y-0.5 sm:p-5 sm:pt-6">
          <p aria-hidden="true" className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#0A5C8C] to-[#062F49] text-base font-extrabold text-white shadow-md shadow-[#062F49]/20 ring-1 ring-[#C7DFEE]">3</p>
          <h2 className="mt-3 text-base font-bold leading-snug text-slate-900">Quản trị ở mục bên dưới</h2>
          <p className="mt-1 text-sm leading-relaxed text-slate-600">Thêm hoặc sửa loại ở phần quản trị, gồm cấp trên, thứ tự, ghi chú và hiệu lực.</p>
        </article>
      </section>

      <SysDictionary />
      <BaseCrudClient config={{ title: "Quản trị loại từ điển", keywordPlaceholder: 'Tên/Mã', description: "Đọc/ghi thật qua API gốc, đúng thao tác của hệ thống Base gốc. Phần đọc phía trên giữ nguyên.", listAction: 'ItemsType_GetTreeGridJson', idField: 'Id', fields: [{ name: 'ParentId', label: 'Cấp trên', type: 'select', optionsAction: 'ItemsType_GetTreeSelectJson', hideInTable: true }, { name: 'Name', label: 'Tên', required: true, placeholder: 'Vui lòng nhập tên' }, { name: 'Code', label: 'Mã', required: true, placeholder: 'Vui lòng nhập mã' }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1', placeholder: '' }, { name: 'Description', label: 'Ghi chú', type: 'textarea', placeholder: '' }, { name: 'zt', label: 'Hiệu lực' }, { name: 'CreatorCode', label: 'Người tạo', hideInForm: true }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'ItemsType_GetFormJson', submitAction: 'ItemsType_SubmitForm' }} />
    </Shell>
  );
}
