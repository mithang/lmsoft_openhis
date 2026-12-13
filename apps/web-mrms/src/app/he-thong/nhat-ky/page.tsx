import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /he-thong/nhat-ky — Nhật ký hệ thống (.NET: xem ROUTE-INVENTORY.md).
 * Dữ liệu: DB MRMS nội bộ — nhật ký chỉ MRMS Web 5232 đọc được; MRMS.API 5332 không có endpoint — BLOCKED-NO-API.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Nhật ký hệ thống</h1>
      <p className="mt-1 text-sm text-slate-600">Nhật ký hệ thống (SysLog/Index). Trang gốc trên MRMS chỉ là thông báo — không có trang tương đương trên cổng SSO, không có dữ liệu giả.</p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Nhật ký hệ thống chưa kết nối được"
        endpoint="DB MRMS nội bộ — nhật ký chỉ MRMS Web 5232 đọc được; MRMS.API 5332 không có endpoint"
        unlock="Chạy lại MRMS Web 5232 (quyết RAM/shed) hoặc thêm endpoint nhật ký vào MRMS.API 5332."
      />

    </Shell>
  );
}
