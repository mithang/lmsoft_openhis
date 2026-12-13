import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';
import { BlockedActionForm } from '@/components/BlockedActionForm';

export const dynamic = 'force-dynamic';

/**
 * /trang-dau-benh-an/chinh-sua — Chỉnh sửa trang đầu bệnh án (.NET: xem ROUTE-INVENTORY.md).
 * Dữ liệu: DB MRMS nội bộ (MainRecordDmnService.PatBasicSubmit — chỉ MRMS Web 5232 ghi được) — BLOCKED-NO-API.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Chỉnh sửa trang đầu bệnh án</h1>
      <p className="mt-1 text-sm text-slate-600">Sửa thông tin cơ bản của trang đầu bệnh án (MainEdit — SubmitPatBasic). Lưu chỉ ghi được khi có đường API thật.</p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chỉnh sửa trang đầu bệnh án chưa kết nối được"
        endpoint="DB MRMS nội bộ (MainRecordDmnService.PatBasicSubmit — chỉ MRMS Web 5232 ghi được)"
        unlock="Chạy lại MRMS Web 5232 (quyết RAM/shed) hoặc thêm endpoint hồ sơ vào MRMS.API 5332."
      />
      <BlockedActionForm
        fields={[
          { name: 'keyValue', label: 'Mã trang đầu (keyValue)' },
          { name: 'zyh', label: 'Số nhập viện (zyh)' },
          { name: 'bah', label: 'Số bệnh án (bah)' },
          { name: 'xm', label: 'Họ tên (xm)' },
        ]}
        submitLabel="Lưu thông tin cơ bản"
        kind="BLOCKED-NO-API"
        endpoint="DB MRMS nội bộ (MainRecordDmnService.PatBasicSubmit — chỉ MRMS Web 5232 ghi được)"
        unlock="Chạy lại MRMS Web 5232 (quyết RAM/shed) hoặc thêm endpoint hồ sơ vào MRMS.API 5332."
        hint="Các trường đúng tên field gốc .NET (SubmitPatBasic). Bấm lưu chỉ hiển thị trạng thái chặn thật — không ghi dữ liệu giả."
      />
    </Shell>
  );
}
