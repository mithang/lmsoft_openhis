import { requireOperator } from '@/lib/require-operator';
import { Shell } from '@/components/Shell';
import { UserDetailClient } from './UserDetailClient';

export const dynamic = 'force-dynamic';

/**
 * Chi tiết người dùng chỉ-đọc (dot-111 #120, MRQC — copy mẫu dot-56 #61 Base Web).
 * Hồ sơ đầy đủ từ row thật qua BFF GET /api/nguoi-dung/[account].
 * Role qua #62, session không có endpoint — cả hai mục ghi rõ chưa có dữ liệu.
 */
export default async function UserDetailPage({ params }: { params: Promise<{ account: string }> }) {
  const operator = await requireOperator();
  const { account } = await params;
  const decoded = decodeURIComponent(account);
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">
        Người dùng: <span className="font-mono text-[22px]">{decoded}</span>
      </h1>
      <p className="mt-1 text-sm text-slate-600">
        Hồ sơ người dùng — dữ liệu thật qua BFF GET /api/nguoi-dung/[account].
      </p>
      <p
        className="mt-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900"
        data-testid="readonly-note"
      >
        Chỉ đọc — tạo/sửa user, gán/đổi role, reset mật khẩu, mở khóa tài khoản là ghi, chờ quyết #1.
      </p>
      <div className="mt-4">
        <UserDetailClient account={decoded} />
      </div>
    </Shell>
  );
}
