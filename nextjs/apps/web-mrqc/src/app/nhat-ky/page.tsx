import type { Metadata } from 'next';
import { ContentLink } from '@/components/ContentLink';
import { Shell } from '@/components/Shell';
import { SysLogGrid } from '@/components/SsoAdminGrids';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /nhat-ky — Nhật ký hệ thống MRQC (dot-193): lưới Sys_Log thật qua BaseAPI
 * api/ssoadmin/GetSysLogGridJson (BFF /api/sso-admin, lọc TopOrganizeId của
 * phiên, che secret trong Description). Mẫu web-emr dot-162.
 */
export const metadata: Metadata = {
  title: 'Nhật ký hệ thống — MRQC | Viet HIS',
};

export default async function LogPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Nhật ký hệ thống</h1>
      <p className="mt-1 text-sm text-slate-600">
        Nhật ký đăng nhập/thao tác của tổ chức, mới nhất trước. Tìm theo tài khoản,
        phân trang phía máy chủ. <ContentLink className="inline-flex min-h-[44px] items-center font-medium text-[#003087] underline hover:text-[#00215C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] min-w-[44px] max-w-full break-words [overflow-wrap:anywhere]" href="/cai-dat">Cài đặt hệ thống</ContentLink>
      </p>
      <div className="mt-4">
        <SysLogGrid />
      </div>
    </Shell>
  );
}
