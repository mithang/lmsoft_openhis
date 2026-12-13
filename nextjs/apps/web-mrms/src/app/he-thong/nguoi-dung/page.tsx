import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /he-thong/nguoi-dung — Người dùng hệ thống (.NET: xem ROUTE-INVENTORY.md).
 * Dữ liệu: POST api/sysuser/GetSysUserPage (BaseAPI, cần JWT) — BLOCKED-JWT.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Người dùng hệ thống</h1>
      <p className="mt-1 text-sm text-slate-600">Người dùng hệ thống (SysUser/Index). Trang gốc trên MRMS chỉ là thông báo trỏ sang cổng SSO — dữ liệu người dùng thật cần JWT BaseAPI.</p>
      <BlockedPanel
        kind="BLOCKED-JWT"
        title="Người dùng hệ thống chưa kết nối được"
        endpoint="POST api/sysuser/GetSysUserPage (BaseAPI, cần JWT)"
        unlock="Cần JWT BaseAPI: user quyết credential app nội bộ + chạy lại AuthCenter (8015/8016). Trang tương đương trên cổng SSO: /SysManage/User/Index."
      />

    </Shell>
  );
}
