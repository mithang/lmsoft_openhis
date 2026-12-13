import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';
import { BlockedActionForm } from '@/components/BlockedActionForm';

export const dynamic = 'force-dynamic';

/**
 * /trang-dau-benh-an/chan-doan — Chẩn đoán trang đầu bệnh án (.NET: xem ROUTE-INVENTORY.md).
 * Dữ liệu: DB MRMS nội bộ (MainRecordDmnService.GetDiagLsit / ZdListSubmit — chỉ MRMS Web 5232 đọc/ghi được) — BLOCKED-NO-API.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Chẩn đoán trang đầu bệnh án</h1>
      <p className="mt-1 text-sm text-slate-600">Danh sách chẩn đoán của bệnh án (MainDiag — GetZdGridList / SubmitZdList). Lưu danh sách chẩn đoán chỉ ghi được khi có đường API thật.</p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chẩn đoán trang đầu bệnh án chưa kết nối được"
        endpoint="DB MRMS nội bộ (MainRecordDmnService.GetDiagLsit / ZdListSubmit — chỉ MRMS Web 5232 đọc/ghi được)"
        unlock="Chạy lại MRMS Web 5232 (quyết RAM/shed) hoặc thêm endpoint hồ sơ vào MRMS.API 5332."
      />
      <BlockedActionForm
        fields={[
          { name: 'zyh', label: 'Số nhập viện (zyh)' },
          { name: 'bah', label: 'Số bệnh án (bah)' },
          { name: 'code', label: 'Mã chẩn đoán (Code)' },
        ]}
        submitLabel="Lưu danh sách chẩn đoán"
        kind="BLOCKED-NO-API"
        endpoint="DB MRMS nội bộ (MainRecordDmnService.ZdListSubmit — chỉ MRMS Web 5232 ghi được)"
        unlock="Chạy lại MRMS Web 5232 (quyết RAM/shed) hoặc thêm endpoint hồ sơ vào MRMS.API 5332."
        hint="Các trường đúng tên field gốc .NET (SubmitZdList). Bấm lưu chỉ hiển thị trạng thái chặn thật — không ghi dữ liệu giả."
      />
    </Shell>
  );
}
