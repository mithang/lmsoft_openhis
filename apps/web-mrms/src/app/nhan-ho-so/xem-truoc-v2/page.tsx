import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /nhan-ho-so/xem-truoc-v2 — Xem trước bệnh án (v2) (.NET: xem ROUTE-INVENTORY.md).
 * Dữ liệu: DB MRMS nội bộ (RecordDmnService.GetMedicalRecord — chỉ MRMS Web 5232 đọc được) — BLOCKED-NO-API.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Xem trước bệnh án (v2)</h1>
      <p className="mt-1 text-sm text-slate-600">Xem trước bệnh án, giao diện v2 (PreViewV2) — cùng dữ liệu với trang xem trước v1.</p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Xem trước bệnh án (v2) chưa kết nối được"
        endpoint="DB MRMS nội bộ (RecordDmnService.GetMedicalRecord — chỉ MRMS Web 5232 đọc được)"
        unlock="Chạy lại MRMS Web 5232 (quyết RAM/shed) hoặc thêm endpoint nhận hồ sơ vào MRMS.API 5332."
      />

    </Shell>
  );
}
