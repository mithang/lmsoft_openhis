import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';
import { StaffClient } from './StaffClient';

export const dynamic = 'force-dynamic';

/**
 * /to-chuc/nhan-vien — Nhân viên Base HOSP (dot-131 #144, research-17):
 * dữ liệu thật chỉ-đọc từ API.Manage HisDoctorQuery (bác sĩ/nhân viên LIS
 * theo chức vụ, probe-gate 14 dòng / 6 người duy nhất).
 *
 * Giới hạn trung thực: KHÔNG phải hồ sơ SysStaff đầy đủ — hồ sơ nhân viên,
 * khoa, giường phụ trách, hội chẩn và xuất Excel (OutpatientExport) vẫn
 * BLOCKED-NO-API (Staff/GetGridJson + GetFormJson + SubmitForm → Base HOSP
 * .NET 5233 đọc DB trực tiếp). Mỗi dòng một chức vụ; thêm/sửa chờ ghi #1.
 * Tên/chức vụ nguyên văn hệ thống gốc, không tự dịch.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Nhân viên</h1>
      <p className="mt-1 text-sm text-slate-600">
        Nhân viên bệnh viện theo chức vụ (dữ liệu thật, chỉ đọc).
      </p>
      <p className="mb-4 mt-2 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">
        Lưu ý: nguồn là danh sách bác sĩ/nhân viên LIS theo chức vụ (HisDoctor) — mỗi dòng một chức
        vụ, cùng một người có thể xuất hiện nhiều dòng. Đây không phải hồ sơ nhân viên SysStaff đầy
        đủ (khoa, giường phụ trách, hội chẩn, xuất Excel vẫn chưa có API). Chỉ đọc: thêm/sửa nhân
        viên chưa mở. Tên và chức vụ hiển thị nguyên văn như hệ thống gốc.
      </p>
      <StaffClient />
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa mở: hồ sơ SysStaff đầy đủ / xuất Excel"
        endpoint="Staff/GetGridJson + GetFormJson + SubmitForm + OutpatientExport → repository/domain service (Base HOSP 5233)"
        unlock="Dữ liệu nằm trong DB qua repository/domain service của Base HOSP .NET 5233, không có endpoint API cho BFF. Cần thêm endpoint (BaseAPI hoặc HOSP.API) hoặc giữ phần này ở bản .NET."
      />
    </Shell>
  );
}
