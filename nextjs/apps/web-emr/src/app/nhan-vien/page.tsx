import Link from 'next/link';
import { Shell } from '@/components/Shell';
import { SysStaffClient } from '@/components/SysStaffClient';
import { requireOperator } from '@/lib/require-operator';
import { StaffClient } from './StaffClient';

export const dynamic = 'force-dynamic';

/**
 * /nhan-vien — Nhân viên EMR (dot-131 #144, research-17): dữ liệu thật
 * chỉ-đọc từ API.Manage HisDoctorQuery (bác sĩ/nhân viên LIS theo chức vụ,
 * probe-gate 14 dòng / 6 người duy nhất).
 *
 * dot-162: thêm section nhân viên hiệu lực Sys_Staff thật qua EMR.API
 * GetStaffList (chỉ đọc). Thêm/sửa nhân viên chưa mở. Mỗi dòng HisDoctor
 * một chức vụ. Tên/chức vụ nguyên văn, không dịch.
 */
export default async function StaffPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Nhân viên</h1>
      <p className="mt-1 text-sm text-slate-600">
        Nhân viên theo chức vụ (dữ liệu thật, chỉ đọc) — bác sĩ, điều dưỡng. Danh mục bác sĩ cùng
        nguồn xem ở{' '}
        <Link prefetch={false} href="/danh-muc/bac-si" className="font-medium text-teal-800 underline">
          Danh mục bác sĩ
        </Link>
        .
      </p>
      <p className="mb-4 mt-2 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">
        Lưu ý: bảng đầu là bác sĩ/nhân viên LIS theo chức vụ (HisDoctor) — mỗi dòng một chức vụ,
        cùng một người có thể xuất hiện nhiều dòng. Danh sách nhân viên hiệu lực Sys_Staff thật ở
        section bên dưới. Thêm/sửa nhân viên chưa mở. Tên và chức vụ hiển thị nguyên văn như hệ
        thống gốc.
      </p>
      <StaffClient />
      <h2 className="mt-8 text-lg font-bold text-slate-900">Nhân viên hiệu lực (Sys_Staff)</h2>
      <p className="mt-1 text-sm text-slate-600">
        Danh sách nhân viên hiệu lực của tổ chức từ EMR.API GetStaffList (nguồn gốc
        MedRecordTemplateController.GetSysStaff) — chỉ đọc.
      </p>
      <SysStaffClient />
    </Shell>
  );
}
