import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /trang-dau-benh-an/tra-cuu-xuat-vien — Tra cứu bệnh nhân xuất viện (.NET: xem ROUTE-INVENTORY.md).
 * Dữ liệu: DB MRMS nội bộ (EMRDmnService.GetPatList — chỉ MRMS Web 5232 đọc được) — BLOCKED-NO-API.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Tra cứu bệnh nhân xuất viện</h1>
      <p className="mt-1 text-sm text-slate-600">Tra cứu bệnh nhân đã xuất viện theo dữ liệu EMR (OutHosPatQuery — GetEMRPatGridList).</p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Tra cứu bệnh nhân xuất viện chưa kết nối được"
        endpoint="DB MRMS nội bộ (EMRDmnService.GetPatList — chỉ MRMS Web 5232 đọc được)"
        unlock="Chạy lại MRMS Web 5232 (quyết RAM/shed) hoặc thêm endpoint hồ sơ vào MRMS.API 5332."
      />

    </Shell>
  );
}
