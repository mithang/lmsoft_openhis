import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Quan hệ ủy quyền thuốc (SysMedicineAuthorityRelation) — dot-147 Base parity: trang thật đọc/ghi qua BFF /api/base
 * ← BaseController trên HOSP.API (bọc controller gốc .NET Base), thay stub
 * MasterDataPage/BlockedPanel cũ. Không nút giả: action backend không phủ
 * thì không hiện (xem note trên trang nếu có).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Quan hệ ủy quyền thuốc</h1>
      <BaseCrudClient config={{ title: "Quan hệ ủy quyền thuốc", description: "Quan hệ ủy quyền thuốc (SysMedicineAuthorityRelation): gán ủy quyền thuốc cho nhân viên theo chức vụ. Dữ liệu thật qua BaseController (SysMedicineAuthorityRelation) trên HOSP.API — đọc/ghi đúng action gốc.", listAction: 'SysMedicineAuthorityRelation_GetGridJson', idField: 'Id', fields: [{ name: 'qxCode', label: 'Mã ủy quyền' }, { name: 'gh', label: 'Mã bác sĩ' }, { name: 'zt', label: 'Trạng thái' }], formAction: 'SysMedicineAuthorityRelation_GetFormJson', submitAction: 'SysMedicineAuthorityRelation_SubmitForm', rowActions: [{ label: 'Cập nhật ủy quyền', action: 'SysMedicineAuthorityRelation_UpdateAuthority', params: { keyValue: 'Id' } }] }} />
    </Shell>
  );
}
