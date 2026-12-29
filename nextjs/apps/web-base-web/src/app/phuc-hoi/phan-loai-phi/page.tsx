import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Phân loại phí phục hồi (RehabChargeClassification) — dot-147 Base parity: trang thật đọc/ghi qua BFF /api/base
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
        <h1 className="mt-1 text-2xl font-bold text-white">Phân loại phí phục hồi</h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[var(--his-ocean-tint)]">Phân loại phí phục hồi chức năng: mã, tên và mã vần. Dùng để nhóm các khoản thu phục hồi.</p>
        <ul aria-label="Điểm chính" className="mt-4 flex flex-wrap gap-2">
          <li className="rounded-full border border-white/30 bg-white/10 px-3 py-1 text-xs font-medium text-white">Dữ liệu thật qua API gốc</li>
          <li className="rounded-full border border-white/30 bg-white/10 px-3 py-1 text-xs font-medium text-white">Đọc và ghi đúng thao tác gốc</li>
          <li className="rounded-full border border-white/30 bg-white/10 px-3 py-1 text-xs font-medium text-white">Nhóm các khoản thu phục hồi</li>
        </ul>
      </header>
      <BaseCrudClient config={{ title: "Phân loại phí phục hồi", description: "Phân loại phí phục hồi chức năng: mã + tên + mã vần. Dùng để nhóm các khoản thu phục hồi. Dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc.", listAction: 'RehabChargeClassification_GetRehabChargeClassificationList', idField: 'sfflId', keywordPlaceholder: 'Tên/Mã/Mã đầu chữ', fields: [{ name: 'Code', label: 'Mã phân loại' , required: true}, { name: 'Name', label: 'Tên phân loại' , required: true}, { name: 'py', label: 'Mã vần' , required: true, autoFrom: 'Name' }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1' }, { name: 'zt', label: 'Trạng thái' }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'RehabChargeClassification_GetFormJson', submitAction: 'RehabChargeClassification_SubmitForm', deleteAction: 'RehabChargeClassification_DeleteForm' }} />
    </Shell>
  );
}
