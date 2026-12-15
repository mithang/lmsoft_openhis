import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /he-thong/tham-so — Tham số hệ thống (.NET: xem ROUTE-INVENTORY.md).
 * Dữ liệu: DB MRMS nội bộ (Sys_Config — chỉ MRMS Web 5232 đọc được); MRMS.API 5332 đã có endpoint parity (dot-153) nhưng chưa có endpoint Sys_Config — BLOCKED-NO-API.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Tham số hệ thống</h1>
      <p className="mt-1 text-sm text-slate-600">Tham số hệ thống (SysConfig/Index, TemplateIndex/TemplateForm). Trang gốc trên MRMS chỉ là thông báo — không có trang tương đương trên cổng SSO.</p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Tham số hệ thống chưa kết nối được"
        endpoint="DB MRMS nội bộ (Sys_Config — chỉ MRMS Web 5232 đọc được); MRMS.API 5332 chưa có endpoint Sys_Config"
        unlock="Chạy lại MRMS Web 5232 / MRMS.API 5332 (quyết RAM/shed) + token MRMS.API."
      />

    </Shell>
  );
}
