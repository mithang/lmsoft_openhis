import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';

import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /phuong-thuc-xuat-nhap — Phương thức xuất / nhập.
 * Gốc .NET: MedicineStorageIOModeController (1 action) — MedicineStorageIOModeList

 */
export default async function IOModePage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Phương thức xuất / nhập</h1>
      <p className="mt-1 text-sm text-slate-600">
        Phương thức xuất/nhập kho: danh mục các hình thức nhập/xuất dùng cho chứng từ kho.
      </p>

      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="DB PDS nội bộ — MedicineStorageIOModeList (chỉ PDS Web 5237 đọc được)"
        unlock="Chạy lại PDS Web 5237 (quyết RAM/shed) hoặc thêm endpoint dược vào PDS.API 5337."
      />
      <BlockedActionForm
        hint='Form lọc đúng trường gốc. Bấm tìm khi chưa mở khóa chỉ hiện trạng thái chặn — không trả danh mục giả.'
        fields={[
          { name: 'keyword', label: 'Từ khóa (keyword)', placeholder: 'Tên phương thức' },
        ]}
        submitLabel='Tìm phương thức'
        kind="BLOCKED-NO-API"
        endpoint="DB PDS nội bộ — MedicineStorageIOModeList (chỉ PDS Web 5237 đọc được)"
        unlock="Chạy lại PDS Web 5237 (quyết RAM/shed) hoặc thêm endpoint dược vào PDS.API 5337."
      />

    </Shell>
  );
}
