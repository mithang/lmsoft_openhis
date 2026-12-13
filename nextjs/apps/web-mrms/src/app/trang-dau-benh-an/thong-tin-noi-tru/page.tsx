import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /trang-dau-benh-an/thong-tin-noi-tru — Thông tin nội trú (.NET: xem ROUTE-INVENTORY.md).
 * Dữ liệu: DB MRMS nội bộ (MainRecordDmnService.GetMainRecord — chỉ MRMS Web 5232 đọc được) — BLOCKED-NO-API.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Thông tin nội trú</h1>
      <p className="mt-1 text-sm text-slate-600">Thông tin nội trú của bệnh án (MainZyInfo) — khoa, giường, ngày vào / ra viện.</p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Thông tin nội trú chưa kết nối được"
        endpoint="DB MRMS nội bộ (MainRecordDmnService.GetMainRecord — chỉ MRMS Web 5232 đọc được)"
        unlock="Chạy lại MRMS Web 5232 (quyết RAM/shed) hoặc thêm endpoint hồ sơ vào MRMS.API 5332."
      />

    </Shell>
  );
}
