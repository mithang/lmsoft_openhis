import Link from 'next/link';
import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /sso-index — Giao diện cổng SSO (Home/SSOIndex .NET).
 * Gốc là 1 trong 2 shell portal của SSO (cùng Home/Index, khác file view):
 * sidebar + iframe từng portal, drawer điều hướng. Ở Next.js, shell này hợp
 * nhất vào cổng ứng dụng ở `/` (cùng 1 layout Shell) nên trang này chỉ ghi rõ
 * quan hệ đó và dẫn về cổng chính — không làm 1 shell rỗng thứ hai.
 * Menu trong shell gốc nạp qua GetModuleDataJson → GetMenuList (cần JWT).
 */
export default async function SsoIndexPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Cổng SSO (giao diện cũ)</h1>
      <p className="mt-1 text-sm text-slate-600">
        Bản .NET có 2 shell cổng SSO (`Home/Index` và `Home/SSOIndex`) với cùng nội dung điều hướng,
        khác nhau ở file view. Ở portal Next.js này, 2 shell hợp nhất thành 1 cổng ứng dụng duy nhất
        ở trang chủ — trang này giữ lại để đối chiếu route, không phải 1 trang trống.
      </p>
      <div className="mt-4">
        <Link href="/" className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800">
          Về cổng ứng dụng
        </Link>
      </div>
      <BlockedPanel
        kind="BLOCKED-JWT"
        title="Menu trong shell gốc chưa tải được"
        endpoint="ClientsData/GetModuleDataJson → POST api/system/GetMenuList (BaseAPI, cần JWT)"
        unlock="Cần JWT BaseAPI: user quyết credential app nội bộ + chạy lại AuthCenter (8015/8016)."
      />
    </Shell>
  );
}
