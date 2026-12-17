import Link from 'next/link';
import { Shell } from '@/components/Shell';
import { CommonCatalog } from '@/components/CommonCatalog';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /danh-muc/bac-si — Bác sĩ (dot-120 #132): HisDoctorQuery thật, chỉ đọc.
 * Nút "Tạo mô tả nguồn dữ liệu" (toCS) của hệ gốc là HARD-BAN (ghi file
 * xuống đĩa máy chủ) — không có trong trang này.
 */
export default async function BlysPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Bác sĩ</h1>
      <p className="mt-1 text-sm text-slate-600">
        Danh mục bác sĩ theo chức vụ, dữ liệu thật, chỉ đọc. Quay lại{' '}
        <Link prefetch={false} href="/danh-muc" className="font-medium text-teal-800 underline">
          Danh mục dùng chung
        </Link>
        .
      </p>
      <CommonCatalog fixedKind="bac-si" />
    </Shell>
  );
}
