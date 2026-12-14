import Link from 'next/link';
import { Shell } from '@/components/Shell';
import { requireOperator } from '@/lib/require-operator';
import { StaffClient } from './StaffClient';

export const dynamic = 'force-dynamic';

/**
 * /nhan-vien — Nhân viên phòng mổ (dot-125 #137): dữ liệu thật chỉ-đọc từ
 * API.Manage HisDoctorQuery (nhân viên/bác sĩ LIS theo chức vụ).
 *
 * Giới hạn trung thực: đây KHÔNG phải danh mục nhân viên phòng mổ
 * OPStaff/GetFloatStaffList của OR Web 5231 (DB OR nội bộ, vẫn
 * BLOCKED-NO-API — cần chạy lại 5231 hoặc thêm endpoint vào OR.API 5331).
 * Mỗi dòng là một chức vụ của một người (demo: 14 dòng / 6 người, mã
 * 000000 lặp 8 dòng). Chỉ đọc — thêm/sửa nhân viên chờ quyết ghi #1.
 * Tên/chức vụ nguyên văn hệ thống gốc, không tự dịch.
 */
export default async function StaffPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Nhân viên phòng mổ</h1>
      <p className="mt-1 text-sm text-slate-600">
        Nhân viên theo chức vụ (dữ liệu thật, chỉ đọc) — phẫu thuật viên, bác sĩ gây mê, điều dưỡng.
        Phân công ekip xem ở trang{' '}
        <Link href="/sap-xep" className="font-medium text-teal-800 underline">
          Sắp xếp ca mổ
        </Link>
        ; danh bạ người dùng hệ thống xem ở{' '}
        <Link href="/nguoi-dung" className="font-medium text-teal-800 underline">
          Người dùng
        </Link>
        .
      </p>
      <p className="mb-4 mt-2 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">
        Lưu ý: nguồn là danh sách nhân viên/bác sĩ LIS theo chức vụ (HisDoctor) — mỗi dòng một chức
        vụ, cùng một người có thể xuất hiện nhiều dòng. Danh mục nhân viên phòng mổ gốc
        (OPStaff/GetFloatStaffList) vẫn chưa có API. Chỉ đọc: thêm/sửa nhân viên chưa mở (chờ mở
        khóa ghi dữ liệu). Tên và chức vụ hiển thị nguyên văn như hệ thống gốc.
      </p>
      <StaffClient />
    </Shell>
  );
}
