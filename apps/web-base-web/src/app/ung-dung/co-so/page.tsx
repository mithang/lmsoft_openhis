import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /ung-dung/co-so — Cơ sở của ứng dụng (Application/Organizes).
 * Cấp / hủy cấp quyền cơ sở cho một ứng dụng:
 * Application/UpdateAuthOrganizeList + AuthAllOrganize + AuthCancelAllOrganize
 * → ISysApplicationDmnService — BLOCKED-NO-API (ghi DB, không ghi giả).
 */
export default async function ApplicationOrganizesPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Cơ sở của ứng dụng</h1>
      <p className="mt-1 text-sm text-slate-600">
        Cấp quyền cơ sở cho một ứng dụng (Application/Organizes): chọn ứng dụng, chọn các cơ sở được phép dùng ứng dụng đó.
        Mọi thao tác ghi đều qua domain service của Base Web .NET 5238 — không ghi giả.
      </p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải / chưa cấp được quyền cơ sở"
        endpoint="Application/UpdateAuthOrganizeList + AuthAllOrganize + AuthCancelAllOrganize → ISysApplicationDmnService (Base Web 5238)"
        unlock="Dữ liệu nằm trong DB qua domain service của Base Web .NET 5238, không có endpoint API cho BFF. Cần thêm endpoint hoặc giữ trang này ở bản .NET."
      />
      <BlockedActionForm
        fields={[
          { name: 'keyValue', label: 'Id ứng dụng (keyValue)', placeholder: 'Id ứng dụng cần cấp quyền' },
          { name: 'orgList', label: 'Danh sách cơ sở (orgList)', placeholder: 'Danh sách Id cơ sở, phân tách bằng dấu phẩy' },
        ]}
        submitLabel="Lưu phân quyền cơ sở"
        kind="BLOCKED-NO-API"
        endpoint="Application/UpdateAuthOrganizeList → ISysApplicationDmnService (Base Web 5238)"
        unlock="Dữ liệu nằm trong DB qua domain service của Base Web .NET 5238, không có endpoint API cho BFF."
        hint="Form gốc (Application/Organizes) có đúng các trường trên; nút lưu ở portal mới chỉ hiện trạng thái chặn, không ghi phân quyền giả."
      />
    </Shell>
  );
}
