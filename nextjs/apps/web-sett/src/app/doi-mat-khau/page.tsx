import { Shell } from '@/components/Shell';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /doi-mat-khau — Đổi mật khẩu.
 * Gốc .NET: UserController.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Đổi mật khẩu</h1>
      <p className="mt-1 text-sm text-slate-600">Đổi mật khẩu tài khoản (User/RevisePassword — action có thật trong Sett, các portal khác không có).</p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="DB Sett nội bộ — User.RevisePassword (đổi mật khẩu) (chỉ Sett Web 5221 đọc được)"
        unlock="Chạy lại Sett Web 5221 (quyết RAM/shed) hoặc thêm endpoint viện phí vào Sett.API 7002."
      />
      <BlockedActionForm
        fields={[{"name": "oldPassword", "label": "Mật khẩu cũ (oldPassword)", "type": "password"}, {"name": "newPassword", "label": "Mật khẩu mới (newPassword)", "type": "password"}, {"name": "confirmPassword", "label": "Nhập lại mật khẩu mới (confirmPassword)", "type": "password"}]}
        submitLabel="Đổi mật khẩu"
        kind="BLOCKED-NO-API"
        endpoint="DB Sett nội bộ — User.RevisePassword (đổi mật khẩu) (chỉ Sett Web 5221 đọc được)"
        unlock="Chạy lại Sett Web 5221 (quyết RAM/shed) hoặc thêm endpoint viện phí vào Sett.API 7002."
        hint="Form nhập đúng tên field gốc .NET; submit chỉ hiển thị trạng thái chặn thật, không gửi dữ liệu đi đâu."
      />
    </Shell>
  );
}
