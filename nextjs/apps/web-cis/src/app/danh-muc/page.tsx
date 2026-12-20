import { Shell } from '@/components/Shell';
import { BaseCatalogHub } from '@/components/BaseCatalogHub';
import { CisWorkspace } from '@/components/CisWorkspace';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /danh-muc — Hub danh mục nền CIS chỉ-đọc (dot-128 #141, research-16 16h).
 * Tab khoa / chức vụ nhân viên / dân tộc / quốc tịch / khu bệnh qua BaseAPI
 * catalog app-token His.NextJS (probe-gate 2026-12-14: khoa 18→17 lọc org,
 * chức vụ 10, dân tộc 71, quốc tịch 262, khu 3) + gom link trang danh mục/
 * từ điển CIS đã có. Phần thêm thật: dân tộc/quốc tịch/chức vụ.
 * Chỉ đọc — thêm/sửa danh mục là ghi, chờ quyết #1.
 * dot-161: cài đặt bác sĩ ra khám (VisitDeptSet) đọc thật qua workspace
 * IVisitDeptSetDmnService.SelectVisitDeptSet.
 * dot-2006 (verify28): quản lý đặt lịch + loại xét nghiệm đọc thật qua
 * workspace gốc (SelectSysBespeakregister / GetListByOrg); lưu/hủy hẹn
 * đã ở /dang-ky-kham (dot-149), thêm/sửa/xóa danh mục là ghi chờ quyết.
 */
export default async function DanhMucPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Danh mục nền CIS</h1>
      <p className="mt-1 text-sm text-slate-600">
        Danh mục nền dùng chung khi khám chữa bệnh: khoa/phòng, chức vụ nhân viên, dân tộc, quốc tịch,
        khu bệnh — dữ liệu thật từ hệ thống gốc qua máy chủ, chỉ đọc. Thêm/sửa danh mục là thao tác ghi, chờ
        quyết mở khóa ghi.
      </p>
      <div className="mt-4">
        <BaseCatalogHub />
      </div>
      <CisWorkspace slug="danh-muc" />
      <h2 className="mt-6 text-lg font-semibold text-slate-900">Loại xét nghiệm</h2>
      <p className="mt-1 text-sm text-slate-600">
        Danh mục loại xét nghiệm của cơ sở, dữ liệu thật từ hệ thống gốc, chỉ đọc.
        Thêm/sửa/xóa loại xét nghiệm là thao tác ghi, chờ quyết mở khóa ghi.
      </p>
      <CisWorkspace slug="loai-xet-nghiem" />
      <h2 className="mt-6 text-lg font-semibold text-slate-900">Quản lý đặt lịch khám</h2>
      <p className="mt-1 text-sm text-slate-600">
        Lịch đăng ký khám theo khoa/bác sĩ, dữ liệu thật từ hệ thống gốc, chỉ đọc.
        Lưu/hủy hẹn khám đã có ở trang Đăng ký khám; xếp lịch mới là thao tác ghi, chờ quyết mở khóa ghi.
      </p>
      <CisWorkspace slug="quan-ly-dat-lich" />
    </Shell>
  );
}
