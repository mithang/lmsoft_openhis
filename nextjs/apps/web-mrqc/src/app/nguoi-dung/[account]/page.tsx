import type { Metadata } from 'next';
import { requireOperator } from '@/lib/require-operator';
import { decodeAccountParam } from '@/lib/account-param';
import { Shell } from '@/components/Shell';
import { UserDetailClient } from './UserDetailClient';

export const dynamic = 'force-dynamic';

/**
 * Chi tiết người dùng chỉ-đọc (dot-111 #120, MRQC — copy mẫu dot-56 #61 Base Web).
 * Hồ sơ đầy đủ từ row thật qua BFF GET /api/nguoi-dung/[account].
 * Role qua #62, session không có endpoint — cả hai mục ghi rõ chưa có dữ liệu.
 */
export const metadata: Metadata = {
  title: 'Chi tiết người dùng — MRQC | Viet HIS',
};

export default async function UserDetailPage({ params }: { params: Promise<{ account: string }> }) {
  const operator = await requireOperator();
  const { account } = await params;
  // dot-1799: '%' trần trong segment ném URIError vỡ trang 500 —
  // decodeAccountParam giữ nguyên segment thô khi giải mã lỗi.
  const decoded = decodeAccountParam(account);
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">
        Người dùng: <span className="font-mono text-[22px] break-all">{decoded}</span>
      </h1>
      <p className="mt-1 text-sm text-slate-600">
        Hồ sơ người dùng — dữ liệu thật từ hệ thống gốc.
      </p>
      <p
        className="mt-2 rounded-md border border-[#D0D7DE] border-l-4 border-l-[#003087] bg-white px-3 py-2 text-sm text-slate-800"
        data-testid="readonly-note"
      >
        Hồ sơ chỉ đọc — tạo/sửa người dùng, đặt lại mật khẩu, mở khóa tài khoản là ghi, chờ quyết mở khóa ghi; gán/đổi vai trò thực hiện ở chi tiết người dùng (mục Gán vai trò).
      </p>
      <div className="mt-4">
        <UserDetailClient account={decoded} />
      </div>
    </Shell>
  );
}
