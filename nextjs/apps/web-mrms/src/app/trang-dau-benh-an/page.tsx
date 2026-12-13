import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';
import { RecordSearch } from '@/components/RecordSearch';
import { ExportButton } from '@/components/ExportButton';

export const dynamic = 'force-dynamic';

/**
 * /trang-dau-benh-an — Danh sách trang đầu bệnh án (.NET: xem ROUTE-INVENTORY.md).
 * Dữ liệu: DB MRMS nội bộ (MainRecordDmnService.PatMainList — chỉ MRMS Web 5232 đọc được) — BLOCKED-NO-API.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Danh sách trang đầu bệnh án</h1>
      <p className="mt-1 text-sm text-slate-600">Lưu trữ hồ sơ: danh sách trang đầu bệnh án nội trú — tìm theo ngày, trạng thái, từ khóa, CMND/CCCD, khoa xuất viện. Chọn một hồ sơ để xem / sửa thông tin, chẩn đoán, phẫu thuật, phí rồi lưu trữ.</p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Danh sách trang đầu bệnh án chưa kết nối được"
        endpoint="DB MRMS nội bộ (MainRecordDmnService.PatMainList — chỉ MRMS Web 5232 đọc được)"
        unlock="Chạy lại MRMS Web 5232 (quyết RAM/shed) hoặc thêm endpoint hồ sơ vào MRMS.API 5332."
      />
      <RecordSearch />
      <ExportButton />
    </Shell>
  );
}
