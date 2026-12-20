import { requireOperator } from '@/lib/require-operator';
import { Shell } from '@/components/Shell';
import { operatorShellText } from '@/lib/or-lookup';
import { UserDetailClient } from './UserDetailClient';

export const dynamic = 'force-dynamic';

/**
 * Chi tiết người dùng chỉ-đọc (dot-111 #120, OR — copy mẫu dot-56 #61 Base Web).
 * Hồ sơ đầy đủ từ row thật qua BFF GET /api/nguoi-dung/[account].
 * Role qua #62, session không có endpoint — cả hai mục ghi rõ chưa có dữ liệu.
 */
export default async function UserDetailPage({ params }: { params: Promise<{ account: string }> }) {
  const operator = await requireOperator();
  const { account } = await params;
  // dot-1873: cung loi giai ma hai lan nhu BFF chi tiet (params Next
  // da giai ma; giai ma them hong %XX / nem URIError % tran -> 500)
  // va ban sao sot trim cua BFF: account dem khoang trang hien tieu
  // de dem + gui fetch dem du BFF trim tim thay. Chi trim.
  const decoded = account.trim();
  return (
    <Shell userCode={operatorShellText(operator.userCode, operator.userName)}>
      <h1 className="text-2xl font-bold text-slate-900">
        Người dùng: <span className="font-mono text-[22px]">{decoded}</span>
      </h1>
      <p className="mt-1 text-sm text-slate-600">
        Hồ sơ người dùng — dữ liệu thật từ hệ thống gốc.
      </p>
      <p
        className="mt-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900"
        data-testid="readonly-note"
      >
        Chỉ đọc — tạo/sửa người dùng, gán/đổi role, reset mật khẩu, mở khóa tài khoản là ghi, chờ quyết mở khóa ghi.
      </p>
      <div className="mt-4">
        <UserDetailClient account={decoded} />
      </div>
    </Shell>
  );
}
