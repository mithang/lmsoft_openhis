import Link from 'next/link';
import { Shell } from '@/components/Shell';
import { SysConfigClient } from '@/components/SysConfigClient';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /cai-dat — Cài đặt hệ thống MRQC (dot-160): Sys_Config thật qua MRQC.API
 * Default/SysConfigList + SysConfigSubmit (BFF /api/qc/cai-dat, allowlist cố định).
 * DB demo có 0 dòng nên danh sách rỗng là đúng, không phải lỗi.
 */
export default async function SettingsPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Cài đặt hệ thống</h1>
      <p className="mt-1 text-sm text-slate-600">
        Cấu hình hệ thống MRQC (bảng Sys_Config, DB Newtouch_MRQC) qua MRQC.API — đọc và sửa giá trị thật. <Link prefetch={false} className="underline" href="/nhat-ky">Nhật ký hệ thống</Link>
      </p>
      <SysConfigClient />
    </Shell>
  );
}
