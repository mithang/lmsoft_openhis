import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';
import { BlockedActionForm } from '@/components/BlockedActionForm';

export const dynamic = 'force-dynamic';

/**
 * /danh-muc/khoa — Danh mục khoa (.NET: xem ROUTE-INVENTORY.md).
 * Dữ liệu: DB MRMS nội bộ (MrDept domain service — chỉ MRMS Web 5232 đọc/ghi được) — BLOCKED-NO-API.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Danh mục khoa</h1>
      <p className="mt-1 text-sm text-slate-600">Đối chiếu khoa HIS với khoa lưu trữ bệnh án (MrDept — GetPagintionList / GetDicDeptList / SubmitForm / SubmitDicDept).</p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Danh mục khoa chưa kết nối được"
        endpoint="DB MRMS nội bộ (MrDept domain service — chỉ MRMS Web 5232 đọc/ghi được)"
        unlock="Chạy lại MRMS Web 5232 (quyết RAM/shed) hoặc thêm endpoint danh mục vào MRMS.API 5332."
      />
      <BlockedActionForm
        fields={[
          { name: 'hisdept', label: 'Mã khoa HIS (hisdept)' },
          { name: 'hisdeptname', label: 'Tên khoa HIS (hisdeptname)' },
          { name: 'baksId', label: 'Mã khoa lưu trữ (baksId)' },
        ]}
        submitLabel="Lưu khoa"
        kind="BLOCKED-NO-API"
        endpoint="DB MRMS nội bộ (MrDept domain service — chỉ MRMS Web 5232 ghi được)"
        unlock="Chạy lại MRMS Web 5232 (quyết RAM/shed) hoặc thêm endpoint danh mục vào MRMS.API 5332."
        hint="Các trường đúng tên field gốc .NET (SubmitForm). Bấm lưu chỉ hiển thị trạng thái chặn thật — không ghi dữ liệu giả."
      />
    </Shell>
  );
}
