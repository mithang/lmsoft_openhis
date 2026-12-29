import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Khoản thu phục hồi (RehabChargeItem) — dot-147 Base parity: trang thật đọc/ghi qua BFF /api/base
 * ← BaseController trên HOSP.API (bọc controller gốc .NET Base), thay stub
 * MasterDataPage/BlockedPanel cũ. Không nút giả: action backend không phủ
 * thì không hiện (xem note trên trang nếu có).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <header className="mb-6 overflow-hidden rounded-2xl border border-[var(--his-ocean-border)] bg-[image:var(--his-gradient-sidebar)] p-5 shadow-[var(--his-shadow-md)] sm:p-6">
        <p className="text-xs font-semibold uppercase tracking-wide text-[var(--his-ocean-accent-soft)]">Hệ thống thông tin bệnh viện — Base Web · Phục hồi chức năng</p>
        <h1 className="mt-1 text-2xl font-bold text-white">Khoản thu phục hồi</h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[var(--his-ocean-tint)]">Khoản thu phục hồi chức năng: mã, tên, mã vần và phân loại phí gắn kèm.</p>
        <ul aria-label="Điểm chính" className="mt-4 flex flex-wrap gap-2">
          <li className="rounded-full border border-white/30 bg-white/10 px-3 py-1 text-xs font-medium text-white">Dữ liệu thật qua API gốc</li>
          <li className="rounded-full border border-white/30 bg-white/10 px-3 py-1 text-xs font-medium text-white">Đọc và ghi đúng thao tác gốc</li>
          <li className="rounded-full border border-white/30 bg-white/10 px-3 py-1 text-xs font-medium text-white">Tính phí theo số lần hoặc thời lượng</li>
        </ul>
      </header>
      <BaseCrudClient config={{ title: "Khoản thu phục hồi", description: "Khoản thu phục hồi chức năng: mã + tên + mã vần + phân loại phí gắn kèm. Dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc.", listAction: 'RehabChargeItem_GetRehabChargeItemList', idField: 'sfxmId', keywordPlaceholder: 'Tên/Mã/Mã đầu chữ', fields: [{ name: 'Code', label: 'Mã khoản thu' , required: true}, { name: 'Name', label: 'Tên khoản thu' , required: true}, { name: 'py', label: 'Mã vần' , required: true, autoFrom: 'Name' }, { name: 'CollectionMethod', label: 'Phương thức tính phí', type: 'select', required: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '1', label: 'Số lần dịch vụ' }, { value: '2', label: 'Thời lượng' }], valueLabels: { '1': 'Số lần dịch vụ', '2': 'Thời lượng', '0': 'Thời lượng' } }, { name: 'sfflCode', label: 'Phân loại phí', type: 'select', required: true, codeSelector: { action: 'RehabChargeItem_GetsfflBindSelect', valueFields: ['id', 'value'], labelFields: ['text'], tree: true } }, { name: 'sfflName', label: 'Tên phân loại phí', hideInForm: true }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1' }, { name: 'zt', label: 'Trạng thái' }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'RehabChargeItem_GetFormJson', submitAction: 'RehabChargeItem_SubmitForm', deleteAction: 'RehabChargeItem_DeleteForm' }} />
    </Shell>
  );
}
