import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /cai-dat — Cài đặt hệ thống (.NET: xem ROUTE-INVENTORY.md).
 * Dữ liệu: POST api/Default/Query (port 5332) — BLOCKED-NO-API.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Cài đặt hệ thống</h1>
      <p className="mt-1 text-sm text-slate-600">Cài đặt hệ thống (Sys_Config qua MRMS.API Default/Query). MRMS.API 5332 đã chạy nhưng trang này chưa nối endpoint cấu hình.</p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Cài đặt hệ thống chưa kết nối được"
        endpoint="POST api/Default/Query (port 5332)"
        unlock="Nối endpoint cấu hình vào MRMS.API 5332 (đang chạy)."
      />

    </Shell>
  );
}
