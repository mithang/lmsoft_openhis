import type { Metadata } from 'next';
import { ContentLink } from '@/components/ContentLink';
import { requireOperator } from '@/lib/require-operator';
import { Shell } from '@/components/Shell';
import { UsersClient } from './UsersClient';

export const dynamic = 'force-dynamic';

/**
 * /nguoi-dung — Người dùng hệ thống (SysUser/Index), MRQC — dot-111 #120
 * (copy mẫu dot-56 #61 Base Web; thay stub BlockedPanel BLOCKED-JWT).
 * Dữ liệu thật qua BFF GET /api/nguoi-dung (BaseAPI POST
 * api/sysuser/GetSysUserPage bằng JWT theo user thật; demo 6 user khi khóa
 * theo OrganizeId của phiên — BFF khóa org theo session).
 * Gốc .NET không có view vendor nào cho 4 action (Index/PersonalInfo/Roles/
 * Selector đều trả SysManageNotice) — trang này gộp cả 4: danh sách + thông tin
 * cá nhân + vai trò. KHÔNG có form đổi mật khẩu (RevisePassword không có trong MRQC).
 * KHÔNG có nút tạo/sửa/xóa/reset mật khẩu/mở khóa — đó là thao tác ghi, chờ quyết #1.
 * Cây chọn người dùng theo tổ chức/khoa (mục 32+34) ở /nguoi-dung/chon
 * từ vòng 18: GetOrgUserTreeWithDept trả data=null (probe dot-56) nên
 * dùng endpoint sẵn có ssoadmin/GetSysUserSelectorTree (logic Selector
 * gốc), xem lib/user-selector.ts.
 */
export const metadata: Metadata = {
  title: 'Người dùng hệ thống — MRQC | Viet HIS',
};

export default async function UsersPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Người dùng hệ thống</h1>
      <p className="mt-1 text-sm text-slate-600">
        Danh sách người dùng của tổ chức hiện tại — dữ liệu thật từ hệ thống gốc. Bấm mã tài khoản hoặc “Xem chi tiết” để mở hồ sơ người dùng.
      </p>
      <p className="mt-1 text-sm text-slate-600">
        Trang gốc không có biểu mẫu riêng cho các mục này — trang này gộp
        danh sách, vai trò và thông tin cá nhân.
      </p>
      <p
        className="mt-2 rounded-md border border-[#D0D7DE] border-l-4 border-l-[#003087] bg-white px-3 py-2 text-sm text-slate-800"
        data-testid="readonly-note"
      >
        Hồ sơ chỉ đọc — tạo/sửa người dùng, đặt lại mật khẩu, mở khóa tài khoản là ghi, chờ quyết mở khóa ghi; gán/đổi vai trò thực hiện ở chi tiết người dùng (mục Gán vai trò).
      </p>
      {/* vòng 26 S2: liên kết điều hướng theo chuẩn mẫu 3 của
          portal — đích chạm 44px, gạch chân thường trực, vòng
          focus #003087 (trước đây chỉ gạch chân khi di chuột). */}
      <p className="mt-2 text-sm">
        <ContentLink
          href="/nguoi-dung/chon"
          className="inline-flex min-h-[44px] max-w-full items-center break-words font-medium text-[#003087] underline hover:text-[#00215C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]"
        >
          Mở cây chọn người dùng theo tổ chức/khoa
        </ContentLink>
      </p>
      <div className="mt-4">
        <UsersClient />
      </div>
    </Shell>
  );
}
