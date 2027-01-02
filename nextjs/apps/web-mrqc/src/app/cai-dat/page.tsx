import type { Metadata } from 'next';
import { ContentLink } from '@/components/ContentLink';
import { Shell } from '@/components/Shell';
import { SysConfigClient } from '@/components/SysConfigClient';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /cai-dat — Cài đặt hệ thống MRQC (dot-160): Sys_Config thật qua MRQC.API
 * Default/SysConfigList + SysConfigSubmit (BFF /api/qc/cai-dat, allowlist cố định).
 * dot-1550: trống/lỗi do kết quả tải thật quyết định, không khẳng định tĩnh
 * dữ liệu mẫu có 0 dòng trên giao diện.
 */
export const metadata: Metadata = {
  title: 'Cài đặt hệ thống — MRQC | Viet HIS',
};

export default async function SettingsPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Cài đặt hệ thống</h1>
      <p className="mt-1 text-sm text-slate-600">
        Cấu hình hệ thống kiểm soát chất lượng hồ sơ bệnh án từ hệ thống gốc — đọc và sửa giá trị thật. <ContentLink className="inline-flex min-h-[44px] items-center font-medium text-[#003087] underline hover:text-[#00215C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] min-w-[44px] max-w-full break-words [overflow-wrap:anywhere]" href="/nhat-ky">Nhật ký hệ thống</ContentLink>
      </p>
      <SysConfigClient />
    </Shell>
  );
}
