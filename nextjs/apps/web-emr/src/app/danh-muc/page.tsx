import Link from 'next/link';
import { Shell } from '@/components/Shell';
import { CommonCatalog } from '@/components/CommonCatalog';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /danh-muc — Danh mục dùng chung EMR (dot-120 #132): dữ liệu thật chỉ-đọc
 * qua BFF /api/danh-muc (BaseAPI catalog + API.Manage). Thay stub BLOCKED.
 */
export default async function CommonPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Danh mục dùng chung</h1>
      <p className="mt-1 text-sm text-slate-600">
        Danh mục nền của EMR: khoa, khu bệnh, dân tộc, quốc tịch, chức vụ, bác sĩ, loại bệnh án, chẩn đoán,
        phẫu thuật — dữ liệu thật, chỉ đọc. Trang riêng:{' '}
        <Link prefetch={false} href="/danh-muc/bac-si" className="font-medium text-teal-800 underline">
          Bác sĩ
        </Link>{' '}
        ·{' '}
        <Link prefetch={false} href="/danh-muc/loai-benh-an" className="font-medium text-teal-800 underline">
          Loại bệnh án
        </Link>
        .
      </p>
      <CommonCatalog />
    </Shell>
  );
}
