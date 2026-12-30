import type { Metadata } from 'next';
import { requireOperator } from '@/lib/require-operator';
import { ToChucHero } from '../../ToChucPremium';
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
      {/* Mẫu 3 S3: đầu trang trắng nghiêm túc (chỉ trình bày). */}
      <ToChucHero
        icon="nguoi-dung"
        description="Hồ sơ người dùng — dữ liệu thật từ hệ thống gốc, hiển thị chỉ đọc tại trang này."
        chips={['Hồ sơ chỉ đọc', 'Dữ liệu thật từ hệ thống gốc']}
      >
        <h1 className="text-2xl font-bold text-slate-900">
          Người dùng: <span className="break-all font-mono text-[0.82em]">{decoded}</span>
        </h1>
      </ToChucHero>
      {/* Mẫu 3 S3: phạm vi full màn hình riêng nhóm Tổ chức. */}
      <div className="tc5-scope w-full max-w-none">
      <p
        className="mb-4 rounded-lg border border-slate-200 border-l-4 border-l-[#003087] bg-white px-4 py-3 text-sm leading-relaxed text-slate-900 shadow-sm"
        data-testid="readonly-note"
      >
        Tạo/sửa người dùng và khóa/mở khóa tài khoản ở trang danh sách người dùng.
      </p>
      <div className="mt-4">
        <UserDetailClient account={decoded} />
      </div>
    </div>
    </Shell>
  );
}
