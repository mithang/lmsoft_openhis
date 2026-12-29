import { requireOperator } from '@/lib/require-operator';
import { Shell } from '@/components/Shell';
import { UserDetailClient } from './UserDetailClient';

export const dynamic = 'force-dynamic';

/**
 * Chi tiết người dùng chỉ-đọc (dot-56 #61, Base Web).
 * Hồ sơ đầy đủ từ row thật qua BFF GET /api/nguoi-dung/[account].
 * Role qua #62, session không có endpoint — cả hai mục ghi rõ chưa có dữ liệu.
 */
export default async function UserDetailPage({ params }: { params: Promise<{ account: string }> }) {
  const operator = await requireOperator();
  const { account } = await params;
  const decoded = decodeURIComponent(account);
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      {/* dot-3363 slice 2/6 vòng 4: hero premium ocean (#073B5C/#0A5C8C + trắng sạch, token vòng 3), chỉ trình bày — không đổi logic/API/route. */}
      <div className="min-w-0 max-w-full space-y-5">
        <section className="relative overflow-hidden rounded-2xl bg-[image:var(--his-gradient-sidebar)] px-5 py-6 text-white shadow-[var(--his-shadow-md)] sm:px-7 sm:py-7">
        <span aria-hidden="true" className="pointer-events-none absolute -right-10 -top-16 h-48 w-48 rounded-full border border-white/15" />
        <span aria-hidden="true" className="pointer-events-none absolute -bottom-24 right-24 h-48 w-48 rounded-full border border-white/10" />
        <div className="relative min-w-0">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[var(--his-sidebar-group)]">Quản trị nền tảng · Người dùng</p>
          <h1 className="mt-2 break-words text-2xl font-extrabold tracking-tight text-white sm:text-3xl">Người dùng: <span className="break-all font-mono text-[0.82em] font-bold">{decoded}</span></h1>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-[var(--his-sidebar-text)]">Hồ sơ người dùng — dữ liệu thật từ hệ thống gốc.</p>
          <ul className="mt-4 flex flex-wrap gap-2" aria-label="Phạm vi trang">
            <li className="inline-flex min-h-[28px] items-center rounded-full border border-white/25 bg-white/10 px-3 py-1 text-xs font-semibold text-white">Dữ liệu thật từ hệ thống gốc</li>
            <li className="inline-flex min-h-[28px] items-center rounded-full border border-white/25 bg-white/10 px-3 py-1 text-xs font-semibold text-white">Vai trò đang giữ: chỉ đọc</li>
            <li className="inline-flex min-h-[28px] items-center rounded-full border border-white/25 bg-white/10 px-3 py-1 text-xs font-semibold text-white">Phiên đang mở: chưa có dữ liệu</li>
          </ul>
        </div>
        </section>
        <p
          className="rounded-xl border border-amber-200 border-l-4 border-l-amber-500 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-900 shadow-[var(--his-shadow-sm)]"
          data-testid="readonly-note"
        >
          Tạo/sửa người dùng và khóa/mở khóa tài khoản ở trang danh sách người dùng.
        </p>
        <div className="min-w-0 max-w-full">
          <UserDetailClient account={decoded} />
        </div>
      </div>
    </Shell>
  );
}
