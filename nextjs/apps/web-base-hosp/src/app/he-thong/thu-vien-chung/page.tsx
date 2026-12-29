import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { CommonLibraryTabs } from '@/components/CommonLibraryTabs';
import { commonLibraryMedicineGridColumns } from '@/lib/common-library-grid-columns';
import { requireOperator } from '@/lib/require-operator';

// dot-2603 (review102 X-21): title riêng từng trang (WCAG 2.4.2),
// tên trang khớp h1/menu gốc + hậu tố portal như forbidden/page.tsx.
export const metadata: Metadata = {
  title: 'Thư viện dùng chung | Base HOSP',
};

export const dynamic = 'force-dynamic';

/**
 * Thư viện dùng chung (CommonLibrary) — dot-147 Base parity: trang thật đọc/ghi qua BFF /api/base
 * ← BaseController trên HOSP.API (bọc controller gốc .NET Base), thay stub
 * MasterDataPage/BlockedPanel cũ. Không nút giả: action backend không phủ
 * thì không hiện (xem note trên trang nếu có).
 * dot-1477: đủ 5 tab gốc (Thuốc/Nhóm thu phí lớn/Vật tư/Hạng mục thu
 * phí/Tần suất y lệnh) qua CommonLibraryTabs; config tab Thuốc (yp)
 * giữ inline tại trang này, 4 tab còn lại trong component.
 * dot-1480: Thêm/Sửa bản ghi thư viện chung đúng form SysCommon*
 * orgId="*" gốc ở cả 5 tab (libraryScope + formAction/submitAction,
 * dot-1759: tab yp thêm tab kháng sinh isKss/subfield + medicineAntibiotic
 * đúng SysCommonMedicineAdd gốc, exact yp 52->65 có chủ đích;
 * BFF cấp orgScope="*", backend ghi bảng Base/xt_yzpc "*"); Đồng bộ
 * vẫn ghi vào tổ chức session. Chi tiết ở CommonLibraryTabs.
 */
export default async function Page() {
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
            Hệ thống · Base HOSP
          </p>
          <h1 className="mt-1 text-[clamp(1.5rem,6vw,2rem)] font-extrabold leading-tight tracking-tight">
            Thư viện dùng chung
          </h1>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#F4F9FC] sm:text-[15px]">
            Năm tab danh mục dùng chung: thuốc, nhóm thu phí lớn, vật tư, hạng mục thu phí và tần suất y lệnh. Đọc thư viện chung rồi đồng bộ mục đã chọn vào cơ sở hiện tại, đúng trang gốc.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <p className="inline-flex min-h-[44px] max-w-full flex-wrap items-center gap-x-2 gap-y-1 rounded-full bg-white/10 px-3 py-1.5 text-sm text-[#F4F9FC] ring-1 ring-white/25">
              Tài khoản hiện tại:{' '}
              <strong className="break-all text-white">{operator.userCode ?? operator.userName ?? ''}</strong>
            </p>
            <p className="inline-flex min-h-[44px] items-center rounded-full bg-[#9CC6DE]/15 px-3 py-1.5 text-sm font-medium text-[#F4F9FC] ring-1 ring-[#C7DFEE]/30">
              Đồng bộ vào cơ sở hiện tại
            </p>
          </div>
          </div>
          {/* dot-3315 premium đợt 4: thẻ kính tóm tắt phạm vi thật của màn hình trong hero. */}
          <aside aria-label="Tóm tắt phạm vi màn hình" className="min-w-0 rounded-2xl bg-white/10 p-4 shadow-lg shadow-[#04263B]/20 ring-1 ring-white/25 backdrop-blur-sm">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#C7DFEE]">Phạm vi màn hình</p>
            <ul className="mt-3 space-y-3">
              <li className="flex min-w-0 items-start gap-2.5"><span aria-hidden="true" className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#9CC6DE] ring-4 ring-[#9CC6DE]/20" /><span className="min-w-0"><span className="block text-[11px] font-bold uppercase tracking-[0.14em] text-[#C7DFEE]">Danh mục dùng chung</span><span className="mt-0.5 block break-words text-sm font-semibold leading-snug text-white">Năm tab danh mục</span></span></li>
              <li className="flex min-w-0 items-start gap-2.5"><span aria-hidden="true" className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#9CC6DE] ring-4 ring-[#9CC6DE]/20" /><span className="min-w-0"><span className="block text-[11px] font-bold uppercase tracking-[0.14em] text-[#C7DFEE]">Đích đồng bộ</span><span className="mt-0.5 block break-words text-sm font-semibold leading-snug text-white">Cơ sở hiện tại</span></span></li>
              <li className="flex min-w-0 items-start gap-2.5"><span aria-hidden="true" className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#9CC6DE] ring-4 ring-[#9CC6DE]/20" /><span className="min-w-0"><span className="block text-[11px] font-bold uppercase tracking-[0.14em] text-[#C7DFEE]">Thêm mới hoặc sửa</span><span className="mt-0.5 block break-words text-sm font-semibold leading-snug text-white">Ghi vào thư viện chung</span></span></li>
            </ul>
          </aside>
        </div>
      </header>

      {/* dot-3315 premium đợt 4: thẻ hướng dẫn thao tác thật của màn hình, chỉ trình bày. */}
      <section aria-label="Cách làm việc với thư viện dùng chung" className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <article className="group relative min-w-0 overflow-hidden rounded-2xl border border-[#E3F0F7] bg-gradient-to-b from-white to-[#F4F9FC]/70 p-4 pt-5 shadow-sm transition duration-200 before:absolute before:inset-x-0 before:top-0 before:h-1 before:bg-gradient-to-r before:from-[#0A4D73] before:via-[#1283C3] before:to-[#5FA8CF] hover:border-[#C7DFEE] hover:shadow-md motion-safe:hover:-translate-y-0.5 sm:p-5 sm:pt-6">
          <p aria-hidden="true" className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#0A5C8C] to-[#062F49] text-base font-extrabold text-white shadow-md shadow-[#062F49]/20 ring-1 ring-[#C7DFEE]">1</p>
          <h2 className="mt-3 text-base font-bold leading-snug text-slate-900">Chọn đúng tab danh mục</h2>
          <p className="mt-1 text-sm leading-relaxed text-slate-600">Thuốc, nhóm thu phí lớn, vật tư, hạng mục thu phí hoặc tần suất y lệnh.</p>
        </article>
        <article className="group relative min-w-0 overflow-hidden rounded-2xl border border-[#E3F0F7] bg-gradient-to-b from-white to-[#F4F9FC]/70 p-4 pt-5 shadow-sm transition duration-200 before:absolute before:inset-x-0 before:top-0 before:h-1 before:bg-gradient-to-r before:from-[#0A4D73] before:via-[#1283C3] before:to-[#5FA8CF] hover:border-[#C7DFEE] hover:shadow-md motion-safe:hover:-translate-y-0.5 sm:p-5 sm:pt-6">
          <p aria-hidden="true" className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#0A5C8C] to-[#062F49] text-base font-extrabold text-white shadow-md shadow-[#062F49]/20 ring-1 ring-[#C7DFEE]">2</p>
          <h2 className="mt-3 text-base font-bold leading-snug text-slate-900">Tích mục cần đồng bộ</h2>
          <p className="mt-1 text-sm leading-relaxed text-slate-600">Chỉ các mục đã chọn mới được đồng bộ vào cơ sở hiện tại, đúng thao tác gốc.</p>
        </article>
        <article className="group relative min-w-0 overflow-hidden rounded-2xl border border-[#E3F0F7] bg-gradient-to-b from-white to-[#F4F9FC]/70 p-4 pt-5 shadow-sm transition duration-200 before:absolute before:inset-x-0 before:top-0 before:h-1 before:bg-gradient-to-r before:from-[#0A4D73] before:via-[#1283C3] before:to-[#5FA8CF] hover:border-[#C7DFEE] hover:shadow-md motion-safe:hover:-translate-y-0.5 sm:p-5 sm:pt-6">
          <p aria-hidden="true" className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#0A5C8C] to-[#062F49] text-base font-extrabold text-white shadow-md shadow-[#062F49]/20 ring-1 ring-[#C7DFEE]">3</p>
          <h2 className="mt-3 text-base font-bold leading-snug text-slate-900">Cân nhắc khi ghi thư viện chung</h2>
          <p className="mt-1 text-sm leading-relaxed text-slate-600">Thêm mới hoặc sửa tại đây ảnh hưởng thư viện dùng cho mọi cơ sở.</p>
        </article>
      </section>

      <p className="mt-4 flex items-start gap-3 rounded-2xl border border-amber-200 border-l-4 border-l-amber-500 bg-gradient-to-br from-amber-50 to-white px-4 py-3 text-sm leading-relaxed text-amber-900 shadow-sm"><span aria-hidden="true" className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500 text-white shadow-sm"><svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 9v4" /><path d="M12 17h.01" /><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" /></svg></span><span className="min-w-0">
        Năm tab dưới đây đọc thư viện chung và đồng bộ mục đã chọn vào cơ sở hiện tại, đúng trang gốc.
        Thêm mới/Sửa tại đây ghi thẳng vào thư viện chung dùng cho mọi cơ sở — cân nhắc trước khi lưu;
        quản trị danh mục riêng của cơ sở hiện tại dùng các trang danh mục tương ứng.</span>
      </p>
      <CommonLibraryTabs medicineConfig={{ title: "Thư viện dùng chung", description: "Thuốc trong thư viện dùng chung + đồng bộ các thuốc đã chọn vào cơ sở hiện tại. Dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc.", listAction: 'CommonLibrary_GetGridJson', libraryScope: true, formAction: 'CommonLibrary_GetFormJson', submitAction: 'SysMedicine_SubmitForm', medicineAntibiotic: true, idField: 'ypId', fields: [...commonLibraryMedicineGridColumns, { name: 'ypmc', label: 'Tên thuốc', required: true, hideInTable: true, placeholder: '' }, { name: 'ypCode', label: 'Mã thuốc', required: true, hideInTable: true, placeholder: '' }, { name: 'py', label: 'Mã đầu chữ', required: true, hideInTable: true, placeholder: '' }, { name: 'ypgg', label: 'Quy cách', required: true, hideInTable: true, placeholder: '' }, { name: 'ycmc', label: 'Nhà sản xuất', hideInTable: true, placeholder: '' }, { name: 'sfdlMc', label: 'Nhóm lớn', hideInTable: true, placeholder: '' }, { name: 'ypflMc', label: 'Phân loại', hideInTable: true, placeholder: '' }, { name: 'ypflCode', label: 'Phân loại thuốc', type: 'select', hideInTable: true, optionsAction: 'SysMedicineClassification_GetListSelectJson', optionsValueField: 'ypflCode', optionsLabelField: 'ypflmc' }, { name: 'lsj', label: 'Giá bán', type: 'number', step: 'any', required: true, hideInTable: true, placeholder: '' }, { name: 'jzlx', label: 'Loại ghi sổ khu bệnh', type: 'select', required: true, hideInTable: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '1', label: 'Làm tròn theo ngày' }, { value: '2', label: 'Làm tròn theo lần' }] }, { name: 'jybz', label: 'Cờ thuốc cơ bản', type: 'select', required: true, hideInTable: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '1', label: 'Thuốc cơ bản quốc gia' }, { value: '2', label: 'Thuốc cơ bản bổ sung Quý An' }, { value: '3', label: 'Thuốc không cơ bản' }, { value: '4', label: 'Không thuộc các loại trên' }] }, { name: 'zt', label: 'Trạng thái', hideInTable: true }, { name: 'dlCode', label: 'Nhóm lớn', type: 'select', optionsAction: 'ChargeCategory_GetTreeSelectJson', required: true, hideInTable: true }, { name: 'bzdw', label: 'Đơn vị đóng gói', required: true, hideInTable: true, placeholder: 'Đơn vị kho thuốc', suggestionsAction: 'SysMedicineUnit_GetListSelectJson', optionsValueField: 'ypdwmc', optionsLabelField: 'ypdwmc' }, { name: 'jldw', label: 'Đơn vị liều', required: true, hideInTable: true, suggestionsAction: 'SysMedicineUnit_GetListSelectJson', optionsValueField: 'ypdwmc', optionsLabelField: 'ypdwmc', placeholder: '' }, { name: 'jl', label: 'Hệ số chuyển đổi liều', type: 'number', required: true, hideInTable: true, placeholder: '' }, { name: 'ybbz', label: 'Cờ BHYT', type: 'select', required: true, hideInTable: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '1', label: 'Có' }, { value: '0', label: 'Không' }] }, { name: 'zfxz', label: 'Tính chất tự trả', type: 'select', required: true, hideInTable: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '1', label: 'Tự trả' }, { value: '4', label: 'Loại A' }, { value: '5', label: 'Loại B' }, { value: '6', label: 'Loại C' }] }, { name: 'zycldw', label: 'Đơn vị nội trú', required: true, hideInTable: true, placeholder: 'Đơn vị nội trú', suggestionsAction: 'SysMedicineUnit_GetListSelectJson', optionsValueField: 'ypdwmc', optionsLabelField: 'ypdwmc' }, { name: 'mzcldw', label: 'Đơn vị ngoại trú', required: true, hideInTable: true, placeholder: 'Đơn vị ngoại trú', suggestionsAction: 'SysMedicineUnit_GetListSelectJson', optionsValueField: 'ypdwmc', optionsLabelField: 'ypdwmc' }, { name: 'jx', label: 'Dạng bào chế', type: 'select', hideInTable: true, required: true, optionsAction: 'SysMedicineFormulation_GetListSelectJson', optionsValueField: 'jxCode', optionsLabelField: 'jxmc' }, { name: 'zbbz', label: 'Hình thức đấu thầu', type: 'select', hideInTable: true, dictCode: 'MedicineTenderMethod' }, { name: 'yptssx', label: 'Thuộc tính thuốc', type: 'select', hideInTable: true, dictCode: 'XT_YP_TSSX' }, { name: 'tsypbz', label: 'Cờ thuốc đặc biệt', type: 'select', hideInTable: true, dictCode: 'tsypbz' }, { name: 'spm', label: 'Tên thương mại', hideInTable: true, placeholder: '' }, { name: 'pzwh', label: 'Số đăng ký', hideInTable: true, placeholder: '' }, { name: 'mrjl', label: 'Liều dùng mặc định', type: 'number', step: 'any', hideInTable: true, placeholder: '' }, { name: 'mrpc', label: 'Tần suất mặc định', type: 'select', hideInTable: true, optionsAction: 'CommonLibrary_GetPcSelectJson' }, { name: 'mryf', label: 'Cách dùng mặc định', type: 'select', hideInTable: true, optionsAction: 'SysMedicine_GetUsageFloat', optionsValueField: 'yfCode', optionsLabelField: 'yfmc' }, { name: 'gjybdm', label: 'Mã BHYT quốc gia', hideInTable: true, placeholder: '' }, { name: 'gjybmc', label: 'Tên BHYT quốc gia', hideInTable: true, placeholder: '' }, { name: 'ybdm', label: 'Mã BHYT', hideInTable: true, placeholder: '' }, { name: 'ybgg', label: 'Quy cách BHYT', hideInTable: true, placeholder: '' }, { name: 'zfbl', label: 'Tỷ lệ tự trả', type: 'number', step: 'any', hideInTable: true, placeholder: '' }, { name: 'bz', label: 'Ghi chú', type: 'textarea', hideInTable: true, placeholder: '' }, { name: 'pfj', label: 'Giá bán buôn', type: 'number', step: 'any', hideInTable: true, placeholder: '' }, { name: 'zxdw', label: 'Đơn vị nhỏ nhất', hideInTable: true, suggestionsAction: 'SysMedicineUnit_GetListSelectJson', optionsValueField: 'ypdwmc', optionsLabelField: 'ypdwmc', placeholder: '' }, { name: 'zycls', label: 'Số lượng lẻ nội trú', type: 'number', step: '1', required: true, hideInTable: true, placeholder: 'Hệ số chuyển đổi nội trú' }, { name: 'mzcls', label: 'Số lượng lẻ ngoại trú', type: 'number', step: '1', required: true, hideInTable: true, placeholder: 'Hệ số chuyển đổi ngoại trú' }, { name: 'bzs', label: 'Hệ số chuyển đổi kho thuốc', type: 'number', step: '1', hideInTable: true, required: true, placeholder: 'Hệ số chuyển đổi kho thuốc' }, { name: 'dcxl', label: 'Giới hạn một lần', type: 'number', step: 'any', hideInTable: true, placeholder: '' }, { name: 'mbxl', label: 'Giới hạn bệnh mạn tính', type: 'number', step: 'any', hideInTable: true, placeholder: '' }, { name: 'isKss', label: 'Kháng sinh', type: 'select', hideInTable: true, defaultValue: '0', options: [{ value: '1', label: 'Có' }, { value: '0', label: 'Không' }] }, { name: 'kssType1', label: 'Phân loại kháng sinh cấp 1', type: 'select', required: true, hideInTable: true, showWhen: { field: 'isKss', equals: '1' }, submitExclude: true, optionsAction: 'AntibioticType_GetSelectJson', optionsParams: { parentId: '' } }, { name: 'kssType2', label: 'Phân loại kháng sinh cấp 2', type: 'select', hideInTable: true, showWhen: { field: 'isKss', equals: '1' }, submitExclude: true, optionsAction: 'AntibioticType_GetSelectJson', optionsDependsOn: 'kssType1', optionsDependsOnParam: 'parentId', optionsDependsOnSplit: '|' }, { name: 'qxjb', label: 'Cấp quyền kháng sinh', type: 'select', hideInTable: true, defaultValue: '0', showWhen: { field: 'isKss', equals: '1' }, submitExclude: true, options: [{ value: '0', label: 'Thuốc dùng không hạn chế' }, { value: '1', label: 'Thuốc dùng hạn chế' }, { value: '2', label: 'Thuốc sử dụng đặc biệt' }] }, { name: 'jlfwks', label: 'Liều một lần từ', type: 'number', step: 'any', hideInTable: true, showWhen: { field: 'isKss', equals: '1' }, submitExclude: true }, { name: 'jlfwjs', label: 'Liều một lần đến', type: 'number', step: 'any', hideInTable: true, showWhen: { field: 'isKss', equals: '1' }, submitExclude: true }, { name: 'pcfwks', label: 'Phạm vi tần suất từ (lần/giờ)', type: 'number', step: 'any', hideInTable: true, showWhen: { field: 'isKss', equals: '1' }, submitExclude: true }, { name: 'pcfwjs', label: 'Phạm vi tần suất đến (lần/giờ)', type: 'number', step: 'any', hideInTable: true, showWhen: { field: 'isKss', equals: '1' }, submitExclude: true }, { name: 'DDDnum', label: 'Giá trị DDD', type: 'number', step: 'any', hideInTable: true, showWhen: { field: 'isKss', equals: '1' }, submitExclude: true }, { name: 'DDDdw', label: 'Đơn vị DDD', hideInTable: true, showWhen: { field: 'isKss', equals: '1' }, submitExclude: true }, { name: 'kssjldw', label: 'Đơn vị liều kháng sinh (g)', hideInTable: true, showWhen: { field: 'isKss', equals: '1' }, submitExclude: true }, { name: 'xj', label: 'Hiệu giá (mg)', type: 'number', step: 'any', hideInTable: true, showWhen: { field: 'isKss', equals: '1' }, submitExclude: true }, { name: 'kp', label: 'Bình rỗng', type: 'select', hideInTable: true, defaultValue: '0', showWhen: { field: 'isKss', equals: '1' }, submitExclude: true, options: [{ value: '1', label: 'Có' }, { value: '0', label: 'Không' }] }, { name: 'CreatorCode', label: 'Người tạo', hideInForm: true }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1', hideInForm: true }], note: "Tích chọn nhiều thuốc rồi bấm Đồng bộ: hệ thống gửi kèm danh sách mã thuốc đã chọn vào cơ sở hiện tại, đúng nút Đồng bộ của mục Thuốc cơ bản gốc; thuốc đã đồng bộ sẽ bị từ chối. Thêm mới/Sửa ghi thẳng vào thư viện chung như biểu mẫu gốc. Đồng bộ toàn bộ danh mục BHYT (SyncYbyp) không mở — máy chủ chặn, cần quyết định riêng.", toolbarActions: [{ label: 'Đồng bộ thuốc đã chọn', action: 'CommonLibrary_Sync', params: { Type: '=yp' }, selectedIdsParam: 'idList', confirm: 'Đồng bộ các thuốc đã chọn từ thư viện chung vào cơ sở hiện tại?' }] }} />
    </Shell>
  );
}
