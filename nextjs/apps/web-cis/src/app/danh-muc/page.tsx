import { Shell } from '@/components/Shell';
import { BaseCatalogHub } from '@/components/BaseCatalogHub';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /danh-muc — Hub danh mục nền CIS chỉ-đọc (dot-128 #141, research-16 16h).
 * Tab khoa / chức vụ nhân viên / dân tộc / quốc tịch / khu bệnh qua BaseAPI
 * catalog app-token His.NextJS (probe-gate 2026-12-14: khoa 18→17 lọc org,
 * chức vụ 10, dân tộc 71, quốc tịch 262, khu 3) + gom link trang danh mục/
 * từ điển CIS đã có. Phần thêm thật: dân tộc/quốc tịch/chức vụ.
 * Chỉ đọc — thêm/sửa danh mục là ghi, chờ quyết #1.
 * Cài đặt khoa khám (VisitDeptSet), quản lý đặt lịch (BespeakRegisterManage),
 * loại xét nghiệm (InspectionCategory) vẫn ở DB CIS nội bộ — blocked thật
 * bên dưới, không nút giả.
 */
export default async function DanhMucPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Danh mục nền CIS</h1>
      <p className="mt-1 text-sm text-slate-600">
        Danh mục nền dùng chung khi khám chữa bệnh: khoa/phòng, chức vụ nhân viên, dân tộc, quốc tịch,
        khu bệnh — dữ liệu thật từ BaseAPI qua BFF, chỉ đọc. Thêm/sửa danh mục là thao tác ghi, chờ
        quyết mở khóa ghi (#1).
      </p>
      <div className="mt-4">
        <BaseCatalogHub />
      </div>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Cài đặt khoa khám / đặt lịch chưa mở"
        endpoint="DB CIS nội bộ — VisitDeptSet / BespeakRegisterManage / InspectionCategory (chỉ CIS Web 5234 đọc được)"
        unlock="Chạy lại CIS Web 5234 (quyết RAM/shed) hoặc thêm endpoint vào CIS.API 5334; thao tác ghi chờ quyết #1."
      />
    </Shell>
  );
}
