import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /he-thong/chon-nhan-vien — Chọn nhân viên (.NET: xem ROUTE-INVENTORY.md).
 * Dữ liệu: DB MRMS nội bộ (CommonDmnService.GetStaffListByDutyCode — chỉ MRMS Web 5232 đọc được) — BLOCKED-NO-API.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Chọn nhân viên</h1>
      <p className="mt-1 text-sm text-slate-600">Chọn nhân viên (SysStaff/Selector). Trang gốc trên MRMS chỉ là thông báo — không có trang tương đương trên cổng SSO.</p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chọn nhân viên chưa kết nối được"
        endpoint="DB MRMS nội bộ (CommonDmnService.GetStaffListByDutyCode — chỉ MRMS Web 5232 đọc được)"
        unlock="Chạy lại MRMS Web 5232 (quyết RAM/shed) hoặc thêm endpoint danh mục chung vào MRMS.API 5332."
      />

    </Shell>
  );
}
