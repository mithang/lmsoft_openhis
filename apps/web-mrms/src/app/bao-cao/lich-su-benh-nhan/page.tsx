import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /bao-cao/lich-su-benh-nhan — Lịch sử bệnh nhân (.NET: xem ROUTE-INVENTORY.md).
 * Dữ liệu: DB MRMS nội bộ (PatientHistoryDmnService / MrbasyRepo — chỉ MRMS Web 5232 đọc được) — BLOCKED-NO-API.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Lịch sử bệnh nhân</h1>
      <p className="mt-1 text-sm text-slate-600">Lịch sử bệnh nhân (PatientHistory) — danh sách nằm viện, chẩn đoán ngoại trú / nội trú, phẫu thuật theo mã bệnh nhân.</p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Lịch sử bệnh nhân chưa kết nối được"
        endpoint="DB MRMS nội bộ (PatientHistoryDmnService / MrbasyRepo — chỉ MRMS Web 5232 đọc được)"
        unlock="Chạy lại MRMS Web 5232 (quyết RAM/shed) hoặc thêm endpoint lịch sử vào MRMS.API 5332."
      />

    </Shell>
  );
}
