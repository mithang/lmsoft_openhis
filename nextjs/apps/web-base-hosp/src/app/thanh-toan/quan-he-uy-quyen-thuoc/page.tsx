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
      <BaseCrudClient config={{ title: "Quan hệ ủy quyền thuốc", description: "Hệ ủy quyền thuốc: gán ủy quyền thuốc cho nhân viên theo chức vụ. Dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc.", listAction: 'SysMedicineAuthorityRelation_GetGridJson', idField: 'Id', fields: [{ name: 'Name', label: 'Nhân viên' }, { name: 'gh', label: 'Mã bác sĩ' }, { name: 'DepartmentName', label: 'Khoa' }, { name: 'DepartmentCode', label: 'Mã khoa' }, { name: 'zt', label: 'Trạng thái' }], formAction: 'SysMedicineAuthorityRelation_GetFormJson', submitAction: 'SysMedicineAuthorityRelation_SubmitForm', rowActions: [{ label: 'Cập nhật ủy quyền', action: 'SysMedicineAuthorityRelation_UpdateAuthority', params: { gh: 'gh' }, promptField: { name: 'AuthorityList', label: 'Mã quyền ủy quyền (phân tách dấu phẩy; để trống = xóa hết ủy quyền)' } }] }} />
    </Shell>
  );
}
