import { Shell } from '@/components/Shell';
import { friendlyErrorMessage } from '@his-next/i18n';
import { requireOperator } from '@/lib/require-operator';
import { callSsoAdmin, normalizeShortcutMenu } from '@/lib/sso-admin';
import { WorkspaceClient } from './WorkspaceClient';

export const dynamic = 'force-dynamic';

/**
 * /workspace — Bàn làm việc (Home/WorkSpace .NET), dot-142 đóng giống gốc:
 * menu phím tắt (GetShortcutMenuList/SaveShortcutMenu), vị trí đăng nhập
 * (GetUserDutyList), thống kê theo vai trò (GetDutyTotalList) qua BaseAPI
 * api/ssoadmin bọc IShortcutMenuDmnService/ISysUserStaffDutyDmnService gốc.
 */
export default async function WorkspacePage() {
  const operator = await requireOperator();
  const [shortcutRes, dutyRes] = await Promise.allSettled([
    callSsoAdmin<unknown[]>(operator, 'GetShortcutMenuList', {}),
    callSsoAdmin<Array<{ id: string; text: string }>>(operator, 'GetUserDutyList', {}),
  ]);
  const shortcuts = shortcutRes.status === 'fulfilled' ? (shortcutRes.value ?? []).map(normalizeShortcutMenu) : [];
  const duties = dutyRes.status === 'fulfilled' ? dutyRes.value ?? [] : [];
  const loadError = [shortcutRes, dutyRes]
    .filter((r) => r.status === 'rejected')
    .map((r) => friendlyErrorMessage((r as PromiseRejectedResult).reason, 'Không rõ lỗi'))
    .join(' | ');
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Bàn làm việc</h1>
      <p className="mt-1 text-sm text-slate-600">
        Truy cập nhanh + thống kê theo vai trò đăng nhập (thu ngân / bác sĩ / điều dưỡng) —
        dữ liệu thật từ dịch vụ nghiệp vụ gốc.
      </p>
      {loadError ? (
        <p className="mt-4 rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-900" data-testid="workspace-load-error">
          Không tải được dữ liệu bàn làm việc: {loadError}
        </p>
      ) : null}
      <WorkspaceClient initialShortcuts={shortcuts} duties={duties} />
    </Shell>
  );
}
