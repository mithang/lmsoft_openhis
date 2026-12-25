import type { Metadata } from 'next';
import { requireOperator } from '@/lib/require-operator';
import { Shell } from '@/components/Shell';
import { UserDetailClient } from './UserDetailClient';

// dot-2603 (review102 X-21): title riêng từng trang (WCAG 2.4.2),
// tên trang khớp h1/menu gốc + hậu tố portal như forbidden/page.tsx.
export const metadata: Metadata = {
  title: 'Chi tiết người dùng | Base HOSP',
};

export const dynamic = 'force-dynamic';

/**
 * Chi tiết người dùng chỉ-đọc (dot-114 #126 — copy mẫu dot-56 #61 Base Web).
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
        Hồ sơ người dùng — dữ liệu thật từ hệ thống gốc.
      </p>
      <p
        className="mt-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900"
        data-testid="readonly-note"
      >
        Tạo/sửa người dùng và khóa/mở khóa tài khoản ở trang danh sách người dùng.
      </p>
      <div className="mt-4">
        <UserDetailClient account={decoded} />
      </div>
    </Shell>
  );
}
