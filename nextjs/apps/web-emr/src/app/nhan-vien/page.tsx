import Link from 'next/link';
import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';
import { findBlocked } from '@/lib/blocked';
import { StaffClient } from './StaffClient';

export const dynamic = 'force-dynamic';

/**
 * /nhan-vien — Nhân viên EMR (dot-131 #144, research-17): dữ liệu thật
 * chỉ-đọc từ API.Manage HisDoctorQuery (bác sĩ/nhân viên LIS theo chức vụ,
 * probe-gate 14 dòng / 6 người duy nhất).
 *
 * Giới hạn trung thực: KHÔNG phải hồ sơ SysStaff đầy đủ, KHÔNG dùng để
 * chọn nhân viên ký bệnh án — phần đó vẫn BLOCKED (DB EMR nội bộ + chờ
 * quyết ghi #1). Mỗi dòng một chức vụ. Tên/chức vụ nguyên văn, không dịch.
 */
export default async function StaffPage() {
  const operator = await requireOperator();
  const blocked = findBlocked('emr-staff');
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Nhân viên</h1>
      <p className="mt-1 text-sm text-slate-600">
        Nhân viên theo chức vụ (dữ liệu thật, chỉ đọc) — bác sĩ, điều dưỡng. Danh mục bác sĩ cùng
        nguồn xem ở{' '}
        <Link href="/danh-muc/bac-si" className="font-medium text-teal-800 underline">
          Danh mục bác sĩ
        </Link>
        .
      </p>
      <p className="mb-4 mt-2 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">
        Lưu ý: nguồn là danh sách bác sĩ/nhân viên LIS theo chức vụ (HisDoctor) — mỗi dòng một chức
        vụ, cùng một người có thể xuất hiện nhiều dòng. Đây không phải hồ sơ nhân viên SysStaff đầy
        đủ; chọn nhân viên ký bệnh án và thêm/sửa nhân viên chưa mở. Tên và chức vụ hiển thị nguyên
        văn như hệ thống gốc.
      </p>
      <StaffClient />
      <BlockedPanel
        kind={blocked?.kind ?? 'BLOCKED-NO-API'}
        title="Chưa mở: chọn nhân viên ký bệnh án / hồ sơ SysStaff"
        endpoint={blocked?.endpoint ?? ''}
        unlock={blocked?.unlock}
      />
    </Shell>
  );
}
