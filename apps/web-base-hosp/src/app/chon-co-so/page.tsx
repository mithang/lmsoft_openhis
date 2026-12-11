import { requireOperator } from '@/lib/require-operator';
import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';

export const dynamic = 'force-dynamic';

/**
 * Chọn cơ sở y tế (Home/UserOrgChoose + SwithOrg .NET).
 * Dữ liệu gốc: ISysOrganizeDmnService.GetMedicalOrganizeListByUserId (đọc DB
 * trực tiếp trong Base HOSP 5233) — BLOCKED-NO-API. Chuyển cơ sở (SwithOrg)
 * cần session + vai trò đầy đủ nên cũng BLOCKED-NO-API (BFF không tự viết
 * lại session OperatorModel). Trang hiển thị đúng trạng thái chặn, không liệt
 * kê cơ sở giả, form chọn chỉ hiện chặn thật.
 */
export default async function ChooseOrgPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Chọn cơ sở y tế</h1>
      <p className="mt-1 text-sm text-slate-600">
        Bản .NET liệt kê các cơ sở y tế của tài khoản rồi chuyển phiên sang cơ sở đã chọn
        (Home/UserOrgChoose → Home/SwithOrg). Người dùng không phải root/admin mới thấy danh sách này.
      </p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được danh sách cơ sở"
        endpoint="Home/UserOrgChoose → ISysOrganizeDmnService.GetMedicalOrganizeListByUserId (Base HOSP 5233)"
        unlock="Dữ liệu nằm trong DB qua domain service của Base HOSP .NET 5233, không có endpoint API cho BFF. Cần thêm endpoint hoặc giữ bước chọn cơ sở ở bản .NET."
      />
      <BlockedActionForm
        fields={[{ name: 'dstnOrgId', label: 'Cơ sở đích', placeholder: 'Id cơ sở y tế đích' }]}
        submitLabel="Chuyển cơ sở"
        kind="BLOCKED-NO-API"
        endpoint="Home/SwithOrg?dstnOrgId → ISysUserDmnService.GetStaffListByUserId + IUserRoleAuthDmnService (Base HOSP 5233)"
        unlock="Chuyển cơ sở cần session OperatorModel đầy đủ (vai trò theo cơ sở đích) — session BFF hiện chỉ có danh tính CheckPwd. Cần thêm endpoint hoặc giữ ở bản .NET."
        hint="Form gốc (Home/SwithOrg) chỉ có đúng trường trên; nút chuyển ở portal mới chỉ hiện trạng thái chặn, không chuyển giả."
      />
    </Shell>
  );
}
