import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /quan-tri/nguoi-dung/chon — Chọn người dùng (SysManage/User/Selector).
 * Picker chọn người dùng theo cây tổ chức + khoa (GetSysUserSelectorTree).
 * Gốc đọc trực tiếp domain service của SSO Web (ISysOrgDmnService,
 * ISysDepartmentDmnService, ISysUserDmnService) → BLOCKED-NO-API.
 * BaseAPI có endpoint tương đương (GetOrgUserTreeWithDept) nhưng cũng cần JWT.
 * Không có cây giả.
 */
export default async function UserSelectorPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Chọn người dùng</h1>
      <p className="mt-1 text-sm text-slate-600">
        Picker chọn người dùng theo cây tổ chức + khoa — dùng khi gán vai trò, chọn người nhận
        thông báo, chọn bác sĩ. Cây tổ chức + người dùng lấy qua BaseAPI, đang chờ JWT.
      </p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được cây tổ chức / người dùng"
        endpoint="SysManage/User/GetSysUserSelectorTree (domain service SSO Web 5208)"
        unlock="Cần thêm endpoint cho cây tổ chức/người dùng, hoặc giữ ở bản .NET. Endpoint BaseAPI tương đương (GetOrgUserTreeWithDept) cũng cần JWT."
      />
    </Shell>
  );
}
