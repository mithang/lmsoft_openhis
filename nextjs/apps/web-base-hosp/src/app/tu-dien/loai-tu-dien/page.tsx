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
          (gradient teal, eyebrow, chip tai khoan + pham vi), chi trinh bay. */}
      <header className="his-hero relative overflow-hidden">
        <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-20 h-48 w-48 rounded-full bg-teal-300/20 blur-3xl" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-24 right-40 h-40 w-40 rounded-full bg-cyan-200/10 blur-3xl" />
        <div className="relative">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-teal-200">
            Từ điển · Base HOSP
          </p>
          <h1 className="mt-1 text-[clamp(1.5rem,6vw,2rem)] font-extrabold leading-tight tracking-tight">
            Loại từ điển
          </h1>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-teal-50 sm:text-[15px]">
            Loại từ điển (SysItemsType) nhóm các mục từ điển dùng chung: danh sách loại kèm số mục con, mã loại là mã hệ thống hiển thị nguyên văn (ví dụ OrganizeType, DoctorTitle). Dữ liệu thật từ BaseAPI qua máy chủ, phần ghi ở mục quản trị bên dưới. Vài loại hiện 0 mục hoặc là loại test của hệ thống gốc, hiển thị đúng dữ liệu, không lọc bỏ.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <p className="inline-flex min-h-[44px] max-w-full flex-wrap items-center gap-x-2 gap-y-1 rounded-full bg-white/10 px-3 py-1.5 text-sm text-teal-50 ring-1 ring-white/25">
              Tài khoản hiện tại:{' '}
              <strong className="break-all text-white">{operator.userCode ?? operator.userName ?? ''}</strong>
            </p>
            <p className="inline-flex min-h-[44px] items-center rounded-full bg-teal-300/15 px-3 py-1.5 text-sm font-medium text-teal-50 ring-1 ring-teal-200/30">
              Danh sách loại · Số mục con
            </p>
          </div>
        </div>
      </header>
      <SysDictionary />
      <BaseCrudClient config={{ title: "Quản trị loại từ điển", keywordPlaceholder: 'Tên/Mã', description: "Đọc/ghi thật qua API gốc, đúng thao tác của hệ thống Base gốc. Phần đọc phía trên giữ nguyên.", listAction: 'ItemsType_GetTreeGridJson', idField: 'Id', fields: [{ name: 'ParentId', label: 'Cấp trên', type: 'select', optionsAction: 'ItemsType_GetTreeSelectJson', hideInTable: true }, { name: 'Name', label: 'Tên', required: true, placeholder: 'Vui lòng nhập tên' }, { name: 'Code', label: 'Mã', required: true, placeholder: 'Vui lòng nhập mã' }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1', placeholder: '' }, { name: 'Description', label: 'Ghi chú', type: 'textarea', placeholder: '' }, { name: 'zt', label: 'Hiệu lực' }, { name: 'CreatorCode', label: 'Người tạo', hideInForm: true }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'ItemsType_GetFormJson', submitAction: 'ItemsType_SubmitForm' }} />
    </Shell>
  );
}
