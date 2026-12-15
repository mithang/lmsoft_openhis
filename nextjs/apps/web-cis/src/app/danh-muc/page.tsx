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
 * IVisitDeptSetDmnService.SelectVisitDeptSet. Quản lý đặt lịch
 * (BespeakRegisterManage — ghi SaveYy/CancelYy đã ở /dang-ky-kham dot-149)
 * và loại xét nghiệm (InspectionCategory) chưa nối workspace riêng.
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
      <CisWorkspace slug="danh-muc" />
      <p className="mt-3 text-sm text-slate-600">
        Còn lại chưa nối workspace riêng: quản lý đặt lịch (BespeakRegisterManage — lưu/hủy hẹn
        SaveYy/CancelYy đã có ở trang Đăng ký khám) và loại xét nghiệm (InspectionCategory).
        Thêm/sửa cài đặt ra khám là thao tác ghi (SubmitForm), chờ quyết mở khóa ghi (#1).
      </p>
    </Shell>
  );
}
