import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /nhan-ho-so/xem-truoc — Xem trước bệnh án (.NET: xem ROUTE-INVENTORY.md).
 * Dữ liệu: DB MRMS nội bộ (RecordDmnService.GetMedicalRecord — chỉ MRMS Web 5232 đọc được) — BLOCKED-NO-API.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Xem trước bệnh án</h1>
      <p className="mt-1 text-sm text-slate-600">Xem trước nội dung bệnh án (PreView — LoadMedicalRecordHtml / GetMedicalRecord). Trình soạn thảo DCSoft.Writer không khả dụng trên bản .NET Core (xem ghi chú bên dưới).</p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Xem trước bệnh án chưa kết nối được"
        endpoint="DB MRMS nội bộ (RecordDmnService.GetMedicalRecord — chỉ MRMS Web 5232 đọc được)"
        unlock="Chạy lại MRMS Web 5232 (quyết RAM/shed) hoặc thêm endpoint nhận hồ sơ vào MRMS.API 5332."
      />
      <BlockedPanel
        kind="HARD-BAN"
        title="Trình soạn thảo DCSoft.Writer không khả dụng"
        endpoint="RecordManage/Record/HandleDCWriterServicePage — DCSoft.Writer (ActiveX, Windows/IE-only)"
        unlock="Không mở được: bản .NET cũng trả lỗi tường minh “Trang dịch vụ DCSoft Writer không khả dụng trên .NET Core/Linux”."
      />
    </Shell>
  );
}
