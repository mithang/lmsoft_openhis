import Link from 'next/link';
import { Shell } from '@/components/Shell';
import { CommonCatalog } from '@/components/CommonCatalog';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /danh-muc/loai-benh-an — Loại bệnh án (dot-120 #132): MedicalbllxRecord +
 * MedicalbllxTreeRecord thật, chỉ đọc. Thêm/sửa loại bệnh án chờ mở khóa
 * ghi dữ liệu — không có form lưu giả.
 */
export default async function RecordTypePage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Loại bệnh án</h1>
      <p className="mt-1 text-sm text-slate-600">
        Cây loại văn bản bệnh án, dữ liệu thật, chỉ đọc — thêm/sửa chưa mở. Quay lại{' '}
        <Link prefetch={false} href="/danh-muc" className="font-medium text-teal-800 underline">
          Danh mục dùng chung
        </Link>
        .
      </p>
      <CommonCatalog fixedKind="loai-benh-an" />
    </Shell>
  );
}
