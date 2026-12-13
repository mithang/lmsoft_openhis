import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';
import { BlockedActionForm } from '@/components/BlockedActionForm';

export const dynamic = 'force-dynamic';

/**
 * /trang-dau-benh-an/sua-phau-thuat — Sửa phẫu thuật (.NET: xem ROUTE-INVENTORY.md).
 * Dữ liệu: DB MRMS nội bộ (MainRecordDmnService.OpListSubmit — chỉ MRMS Web 5232 ghi được) — BLOCKED-NO-API.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Sửa phẫu thuật</h1>
      <p className="mt-1 text-sm text-slate-600">Sửa danh sách phẫu thuật của bệnh án (MainOpEdit — SubmitOpList). Lưu chỉ ghi được khi có đường API thật.</p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Sửa phẫu thuật chưa kết nối được"
        endpoint="DB MRMS nội bộ (MainRecordDmnService.OpListSubmit — chỉ MRMS Web 5232 ghi được)"
        unlock="Chạy lại MRMS Web 5232 (quyết RAM/shed) hoặc thêm endpoint hồ sơ vào MRMS.API 5332."
      />
      <BlockedActionForm
        fields={[
          { name: 'zyh', label: 'Số nhập viện (zyh)' },
          { name: 'bah', label: 'Số bệnh án (bah)' },
        ]}
        submitLabel="Lưu danh sách phẫu thuật"
        kind="BLOCKED-NO-API"
        endpoint="DB MRMS nội bộ (MainRecordDmnService.OpListSubmit — chỉ MRMS Web 5232 ghi được)"
        unlock="Chạy lại MRMS Web 5232 (quyết RAM/shed) hoặc thêm endpoint hồ sơ vào MRMS.API 5332."
        hint="Các trường đúng tên field gốc .NET (SubmitOpList). Bấm lưu chỉ hiển thị trạng thái chặn thật — không ghi dữ liệu giả."
      />
    </Shell>
  );
}
