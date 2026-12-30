import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';
import { Mau3Scope } from '../../thanh-toan/ThanhToanFinanceScope';

// dot-2603 (review102 X-21): title riêng từng trang (WCAG 2.4.2),
// tên trang khớp h1/menu gốc + hậu tố portal như forbidden/page.tsx.
export const metadata: Metadata = {
  title: 'Đối chiếu hạng mục | Base HOSP',
};

export const dynamic = 'force-dynamic';

/**
 * Đối chiếu hạng mục (RehabChargeItemComparison) — dot-147 Base parity: trang thật đọc/ghi qua BFF /api/base
 * ← BaseController trên HOSP.API (bọc controller gốc .NET Base), thay stub
 * MasterDataPage/BlockedPanel cũ. Không nút giả: action backend không phủ
 * thì không hiện (xem note trên trang nếu có).
 *
 * dot-2397 (A180/A182/A183/A185): form đúng Form.cshtml gốc — tên
 * hạng mục phục hồi/HIS required làm ô chọn (trước hideInForm nên
 * chỉ gõ mã mù; entity xt_kf_sfxmdz chỉ lưu mã+zt, tên là VO join
 * nên submitExclude, không gửi tên giả vào entity), floating
 * selector GetRehabBindSelect
 * (Code/Name/py) + GetHisBindSelect (sfxmCode/sfxmmc/py, nhãn kèm
 * dj/duration) gõ >=2 ký tự chọn dòng điền mã (dot-2423: value
 * gợi ý chứa tên+mã+py như cột lưới gốc, trùng tên chọn đúng dòng),
 * zt checkbox Hiệu lực. Cột bảng theo Index gốc: mã/tên phục hồi, mã/tên HIS, đơn
 * giá, thời lượng, hiệu lực (dj/duration cột join chỉ đọc; list/
 * form SQL gốc không select zt nên checkbox mặc định 1 như gốc).
 *
 * dot-2513 review72 (A180/A185): Form gốc hàng Tên (kfsfxmName |
 * xtsfxmName) trước hàng Mã (kfsfxmCode | xtsfxmCode), Index gốc
 * cột mã→tên — một mảng fields dùng chung làm form mã→tên xen kẽ.
 * Tách bản cột-only hideInForm giữ thứ tự Index + bản form-only
 * hideInTable đúng thứ tự Form (lookup/required/submitExclude ở
 * bản form), zt dùng chung cuối như gốc.
 *
 * dot-2550 review84 (A180/A183/A185): Index gốc chỉ Tạo mới +
 * Sửa, không nút Xóa — bỏ deleteAction (trước hiện nút Xóa phá
 * hủy không có ở gốc); DeleteForm action gốc vẫn qua BFF với
 * khóa fail-closed, lookup keyword >=2 ký tự như minlength gốc.
 *
 * dot-2583 review95 (A180 Form/A183 lookup/A185 Index): 4 input
 * Form gốc không placeholder — placeholder rỗng thay nhãn trùng
 * (lookup tên phục hồi/HIS + 2 mã); cột Index/thứ tự form/lookup
 * Code-Name-py/minlength 2/keyword Tên-Mã-Mã đầu chữ đã khớp gốc,
 * giữ nguyên. Lưới zt — (SQL list không select zt) thay Có của
 * formatter gốc khi cell undefined: residual component chung.
 *
 * dot-2638 review113 (A183): lookup tên phục hồi/HIS bỏ
 * datalist (mobile không chọn đáng tin, lỗi/0 dòng nuốt lặng)
 * sang combobox/listbox APG chạm chọn >=40px + aria-live
 * loading/empty/error/ready; seed kf_sfxm rỗng vẫn hiện rõ
 * "Không có gợi ý" thay inconclusive, gõ tay tên+mã giữ nguyên.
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
              Đối chiếu hạng mục
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-[15px]">
              Liên hệ hạng mục phục hồi với hạng mục HIS: gõ từ 2 ký tự để chọn từ danh mục gốc, mã được điền tự động, đơn giá và thời lượng HIS hiện rõ để đối chiếu.
            </p>
            <ul aria-label="Điểm chính của màn Đối chiếu hạng mục" className="mt-4 flex flex-wrap gap-2">
              <li className="inline-flex min-h-[32px] items-center rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[13px] font-medium text-slate-700">Chọn từ danh mục gốc</li>
              <li className="inline-flex min-h-[32px] items-center rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[13px] font-medium text-slate-700">Tự điền mã</li>
              <li className="inline-flex min-h-[32px] items-center rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[13px] font-medium text-slate-700">Đơn giá HIS</li>
              <li className="inline-flex min-h-[32px] items-center rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[13px] font-medium text-slate-700">Thời lượng HIS</li>
            </ul>
          </div>
          {/* Mẫu 3 (S5): khung phạm vi thật của màn. */}
          <aside aria-label="Tóm tắt phạm vi màn hình" className="min-w-0 rounded-lg border border-slate-200 bg-slate-50 p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#003087]">Phạm vi màn hình</p>
            <ul className="mt-3 space-y-3">
              <li className="flex min-w-0 items-start gap-2.5"><span aria-hidden="true" className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#003087]" /><span className="min-w-0"><span className="block text-[11px] font-bold uppercase tracking-wider text-slate-600">Liên hệ</span><span className="mt-0.5 block break-words text-sm font-semibold leading-snug text-slate-900">Hạng mục phục hồi với hạng mục HIS</span></span></li>
              <li className="flex min-w-0 items-start gap-2.5"><span aria-hidden="true" className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#003087]" /><span className="min-w-0"><span className="block text-[11px] font-bold uppercase tracking-wider text-slate-600">Chọn danh mục</span><span className="mt-0.5 block break-words text-sm font-semibold leading-snug text-slate-900">Gõ từ hai ký tự để chọn</span></span></li>
              <li className="flex min-w-0 items-start gap-2.5"><span aria-hidden="true" className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#003087]" /><span className="min-w-0"><span className="block text-[11px] font-bold uppercase tracking-wider text-slate-600">Đối chiếu</span><span className="mt-0.5 block break-words text-sm font-semibold leading-snug text-slate-900">Đơn giá và thời lượng HIS</span></span></li>
            </ul>
          </aside>
        </div>
      </header>

      {/* Mẫu 3 (S5): hướng dẫn thao tác thật của màn. */}
      <Mau3Scope>
      <section aria-label="Cách đối chiếu hạng mục phục hồi" className="mt-4 grid w-full grid-cols-1 gap-3 sm:grid-cols-3">
        <article className="min-w-0 rounded-lg border border-slate-200 bg-white p-4 sm:p-5">
          <p aria-hidden="true" className="flex h-9 w-9 items-center justify-center rounded-md bg-[#003087] text-base font-bold text-white">1</p>
          <h2 className="mt-3 text-base font-bold leading-snug text-slate-900">Chọn hạng mục phục hồi</h2>
          <p className="mt-1 text-sm leading-relaxed text-slate-600">Gõ tên, mã hoặc mã đầu chữ từ hai ký tự rồi chọn đúng dòng trong danh mục gốc.</p>
        </article>
        <article className="min-w-0 rounded-lg border border-slate-200 bg-white p-4 sm:p-5">
          <p aria-hidden="true" className="flex h-9 w-9 items-center justify-center rounded-md bg-[#003087] text-base font-bold text-white">2</p>
          <h2 className="mt-3 text-base font-bold leading-snug text-slate-900">Chọn hạng mục HIS</h2>
          <p className="mt-1 text-sm leading-relaxed text-slate-600">Mã HIS được điền tự động sau khi chọn; kiểm tra đơn giá và thời lượng hiện kèm.</p>
        </article>
        <article className="min-w-0 rounded-lg border border-slate-200 bg-white p-4 sm:p-5">
          <p aria-hidden="true" className="flex h-9 w-9 items-center justify-center rounded-md bg-[#003087] text-base font-bold text-white">3</p>
          <h2 className="mt-3 text-base font-bold leading-snug text-slate-900">Kiểm tra trước khi lưu</h2>
          <p className="mt-1 text-sm leading-relaxed text-slate-600">Hai mã phải khớp đúng cặp hạng mục; tên chỉ để đối chiếu, hệ thống lưu mã và hiệu lực.</p>
        </article>
      </section>
      <BaseCrudClient config={{ title: "Đối chiếu hạng mục", keywordPlaceholder: 'Tên/Mã/Mã đầu chữ', description: "Đối chiếu hạng mục phục hồi: liên hệ hạng mục phục hồi với hạng mục hệ thống. Gõ tên/mã/mã đầu chữ hạng mục (từ 2 ký tự) để chọn từ danh mục gốc và tự điền mã. Dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc.", listAction: 'RehabChargeItemComparison_GetRehabChargeItemComparisonList', idField: 'sfxmdzId', fields: [{ name: 'kfsfxmCode', label: 'Mã hạng mục phục hồi chức năng', hideInForm: true }, { name: 'kfsfxmName', label: 'Tên hạng mục phục hồi chức năng', hideInForm: true }, { name: 'xtsfxmCode', label: 'HIS Mã hạng mục', hideInForm: true }, { name: 'xtsfxmName', label: 'HIS Tên hạng mục', hideInForm: true }, { name: 'dj', label: 'HIS Đơn giá hạng mục', type: 'number', step: 'any', hideInForm: true }, { name: 'xtsfxm_duration', label: 'HIS Thời lượng hạng mục', type: 'number', hideInForm: true }, { name: 'kfsfxmName', placeholder: '', label: 'Tên hạng mục phục hồi chức năng', required: true, hideInTable: true, lookupAction: 'RehabChargeItemComparison_GetRehabBindSelect', lookupNameField: 'Name', lookupCodeField: 'Code', lookupTargetField: 'kfsfxmCode', lookupExtraFields: ['py'], submitExclude: true }, { name: 'xtsfxmName', placeholder: '', label: 'HIS Tên hạng mục', required: true, hideInTable: true, lookupAction: 'RehabChargeItemComparison_GetHisBindSelect', lookupNameField: 'sfxmmc', lookupCodeField: 'sfxmCode', lookupTargetField: 'xtsfxmCode', lookupExtraFields: ['py', 'dj', 'duration'], submitExclude: true }, { name: 'kfsfxmCode', placeholder: '', label: 'Mã hạng mục phục hồi chức năng', required: true, hideInTable: true }, { name: 'xtsfxmCode', placeholder: '', label: 'HIS Mã hạng mục', required: true, hideInTable: true }, { name: 'zt', label: 'Hiệu lực' }], formAction: 'RehabChargeItemComparison_GetFormJson', submitAction: 'RehabChargeItemComparison_SubmitForm' }} />
      </Mau3Scope>
    </Shell>
  );
}
