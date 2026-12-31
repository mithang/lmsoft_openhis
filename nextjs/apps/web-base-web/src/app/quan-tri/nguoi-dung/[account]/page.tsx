import type { Metadata } from 'next';
import { requireOperator } from '@/lib/require-operator';
import { Shell } from '@/components/Shell';
import { UserDetailClient } from './UserDetailClient';

export const metadata: Metadata = {
  title: 'Hồ sơ người dùng | Base Web',
};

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
      {/* Vòng 37 S4 mẫu 3: tiêu đề trắng, viền xám, xanh #003087 duy nhất, full màn hình — chỉ trình bày, không đổi logic/API/route. */}
      <div className="w-full min-w-0 max-w-none space-y-4">
        <section className="w-full max-w-none rounded-sm border border-[#D0D7DE] bg-white px-4 py-5 text-[#1F2A33] shadow-none sm:px-5">
        <div className="relative min-w-0">
          <p className="text-sm font-bold uppercase tracking-[0.14em] text-[#003087]">Quản trị nền tảng · Người dùng</p>
          <h1 className="mt-2 break-words text-2xl font-bold tracking-tight text-[#1F2A33] sm:text-3xl">Người dùng: <span className="break-all font-mono text-[0.82em] font-bold">{decoded}</span></h1>
          <p className="mt-2 max-w-none text-sm leading-6 text-[#42525E]">Hồ sơ người dùng — dữ liệu thật từ hệ thống gốc.</p>
          <ul className="mt-4 flex flex-wrap gap-2" aria-label="Phạm vi trang">
            <li className="flex min-h-[44px] w-full min-w-0 max-w-none items-center gap-2 break-words rounded-sm border border-[#D0D7DE] border-l-4 border-l-[#003087] bg-white px-4 py-2 text-left text-sm font-semibold text-[#1F2A33] shadow-none">Dữ liệu thật từ hệ thống gốc</li>
            <li className="flex min-h-[44px] w-full min-w-0 max-w-none items-center gap-2 break-words rounded-sm border border-[#D0D7DE] border-l-4 border-l-[#003087] bg-white px-4 py-2 text-left text-sm font-semibold text-[#1F2A33] shadow-none">Vai trò đang giữ: chỉ đọc</li>
            <li className="flex min-h-[44px] w-full min-w-0 max-w-none items-center gap-2 break-words rounded-sm border border-[#D0D7DE] border-l-4 border-l-[#003087] bg-white px-4 py-2 text-left text-sm font-semibold text-[#1F2A33] shadow-none">Phiên đang mở: chưa có dữ liệu</li>
          </ul>
        </div>
        </section>
        <p
          className="rounded-sm border border-[#D0D7DE] border-l-4 border-l-[#003087] bg-white px-4 py-3 text-sm leading-6 text-[#1F2A33] shadow-none"
          data-testid="readonly-note"
        >
          Tạo/sửa người dùng và khóa/mở khóa tài khoản ở trang danh sách người dùng.
        </p>

        {/* Thẻ hướng dẫn trắng viền xám + mục đánh số: chỉ trình bày, không đổi logic/API/route/testid. */}
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-3" aria-label="Hướng dẫn sử dụng trang">
          <li className="rounded-sm border border-[#D0D7DE] bg-white p-4 shadow-none">
            <p className="text-sm font-bold uppercase tracking-[0.14em] text-[#003087]">Hồ sơ ở mục 01</p>
            <p className="mt-1.5 text-sm leading-6 text-[#1F2A33]">Tài khoản, khoa, tổ chức và trạng thái khóa lấy trực tiếp từ dữ liệu gốc.</p>
          </li>
          <li className="rounded-sm border border-[#D0D7DE] bg-white p-4 shadow-none">
            <p className="text-sm font-bold uppercase tracking-[0.14em] text-[#003087]">Vai trò chỉ đọc</p>
            <p className="mt-1.5 text-sm leading-6 text-[#1F2A33]">Vai trò đang giữ được tra thật; gán hoặc bỏ vai trò không thực hiện tại trang này.</p>
          </li>
          <li className="rounded-sm border border-[#D0D7DE] bg-white p-4 shadow-none">
            <p className="text-sm font-bold uppercase tracking-[0.14em] text-[#003087]">Phiên đăng nhập</p>
            <p className="mt-1.5 text-sm leading-6 text-[#1F2A33]">Hệ thống gốc chưa trả thông tin phiên đang mở nên mục này ghi rõ chưa có dữ liệu.</p>
          </li>
        </ul>
        <div className="flex min-w-0 items-start gap-3">
          <span aria-hidden="true" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-sm border border-[#D0D7DE] bg-white text-sm font-bold text-[#003087] shadow-none">01</span>
          <div className="min-w-0">
            <h2 className="text-lg font-bold tracking-tight text-[#1F2A33]">Hồ sơ và quyền của người dùng</h2>
            <p className="mt-0.5 text-sm leading-6 text-[#5A6B76]">Thông tin định danh, vai trò đang giữ và tình trạng phiên đăng nhập.</p>
          </div>
        </div>
        <div className="w-full min-w-0 max-w-none">
          <UserDetailClient account={decoded} />
        </div>
      </div>
    </Shell>
  );
}
