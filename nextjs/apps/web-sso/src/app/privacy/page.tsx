import Link from 'next/link';
import { Shell } from '@/components/Shell';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /privacy — "Cổng công việc" (Home/Privacy .NET).
 * Lưu ý đối chiếu: dù tên action là Privacy, view .NET thực chất là trang tĩnh
 * "cổng công việc" (title `cổng công việc`, layout Bootstrap, không có dữ liệu
 * máy chủ, không có chính sách bảo mật nào trong view). Vì vậy trang Next.js
 * này là trang tĩnh tương đương — DONE, không cần dữ liệu máy chủ.
 */
export default async function PrivacyPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Cổng công việc</h1>
      <p className="mt-1 text-sm text-slate-600">
        Trang tĩnh của cổng SSO (đối chiếu `Home/Privacy` .NET — view tĩnh, không dữ liệu máy chủ).
        Từ đây mở cổng ứng dụng hoặc bàn làm việc.
      </p>
      <div className="mt-6 flex flex-wrap gap-2">
        <Link prefetch={false} href="/" className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800">
          Cổng ứng dụng
        </Link>
        <Link prefetch={false} href="/workspace" className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-100">
          Bàn làm việc (đang chờ API)
        </Link>
      </div>
      <p className="mt-6 text-sm text-slate-600">
        Phiên đăng nhập hiện tại có hiệu lực 30 phút (trượt theo thao tác). Hết phiên sẽ tự quay về
        trang đăng nhập. Đăng xuất ở đây chỉ hết phiên portal này.
      </p>
    </Shell>
  );
}
