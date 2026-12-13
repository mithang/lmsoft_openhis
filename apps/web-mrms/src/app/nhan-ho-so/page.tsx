import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';
import { ReceiveSearch } from '@/components/ReceiveSearch';

export const dynamic = 'force-dynamic';

/**
 * /nhan-ho-so — Ký nhận bệnh án (.NET: xem ROUTE-INVENTORY.md).
 * Dữ liệu: DB MRMS nội bộ (EMRDmnService.GetPagintionList — chỉ MRMS Web 5232 đọc được) — BLOCKED-NO-API.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Ký nhận bệnh án</h1>
      <p className="mt-1 text-sm text-slate-600">Mượn / trả hồ sơ: danh sách hồ sơ chờ ký nhận sau xuất viện — tìm theo từ khóa, số nhập viện, loại, trạng thái rồi ký nhận. Xem trước và khóa / mở khóa bệnh án ở các trang con.</p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Ký nhận bệnh án chưa kết nối được"
        endpoint="DB MRMS nội bộ (EMRDmnService.GetPagintionList — chỉ MRMS Web 5232 đọc được)"
        unlock="Chạy lại MRMS Web 5232 (quyết RAM/shed) hoặc thêm endpoint nhận hồ sơ vào MRMS.API 5332."
      />
      <ReceiveSearch />
    </Shell>
  );
}
