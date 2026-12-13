import { Shell } from '@/components/Shell';
import { ChargeFeeBrowse } from '@/components/ChargeFeeBrowse';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /danh-muc-thu-phi — Danh mục thu phí thật (dot-62 #81).
 * (a) 57 nhóm thu phí (`GetChargeCategory`); bấm 1 nhóm → (b) hạng mục của nhóm
 * (`GetChargeItemPage` với `code=sfdlCode`, phân trang server — tổng 23949).
 * Bấm 1 hạng mục → trang chi tiết `/danh-muc-thu-phi/[sfxmCode]`. Chỉ đọc.
 * Vật tư DỪNG (probe FAIL: 0 dòng demo sfdlCode='18') — không có trang vật tư.
 */
export default async function ChargeFeeListPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Danh mục thu phí</h1>
      <p className="mt-1 text-sm text-slate-600">
        Nhóm + hạng mục thu phí thật từ WebAPI.Manage (cổng 8016) qua app-token AuthCenter — tổ chức demo, 57
        nhóm / 23949 hạng mục (đơn giá <code>dj</code> / mã BHYT <code>ybdm</code> có trong dữ liệu trả về).
        Tên hạng mục còn tiếng Trung gốc trong dữ liệu demo — hiển thị đúng như API trả, không tự dịch.
      </p>
      <p className="mt-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
        Chỉ đọc — thêm/sửa/khóa danh mục là thao tác ghi, chờ quyết #1.
      </p>
      <ChargeFeeBrowse />
    </Shell>
  );
}
